/**
 * social:cloud:test — whole jobs on this machine: real FFmpeg, a Cloud Storage that lives in this process, a test tone as
 * voice and a drawn video in place of the browser render. No cloud resource is used. The real container has its own
 * check: tools/social-engine/cloud/smoke.sh.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { compareRenders } from '../cloud/compare';
import { runJob, type JobOptions, type JobReport } from '../cloud/job';
import { checkRendered, type RenderVideo } from '../cloud/render';
import { requestForArtifact, requestForContent, runKey, stemOf, type JobRequest } from '../cloud/request';
import { FolderStore, type ObjectStore } from '../cloud/store';
import { mediaSettings } from '../media/config';
import { fileSha256 } from '../media/files';
import { MEDIA_FILES } from '../media/pipeline';
import { run } from '../media/process';
import { findSource } from '../media/source';
import { runBatch, type ItemRenderer } from '../pipeline/batch';
import { pipelineDirs } from '../pipeline/dirs';
import { readJsonFile, writeJsonAtomic } from '../pipeline/fs';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { COMMIT, fakeBucket } from './cloudFixtures';
import { report as summary, section, test } from './harness';
import { cleanSandboxes, fakeVoice, MIKASA, sandbox } from './mediaFixtures';

const settings = { ...mediaSettings(pipelineDirs().cache), timeoutMs: 120_000 };
const work = sandbox().root;
let renders = 0;
const render: RenderVideo = async (request, dirs) => {
  renders++;
  // Same files as the real renderer (cloud/render.ts), with a drawn picture.
  writeJsonAtomic(path.join(dirs.queue, `0001-${stemOf(request)}.json`), (request.source as { content: Record<string, unknown> }).content);
  const draw: ItemRenderer['render'] = async (p, out) => {
    const frames = p.resolved.story.totalFrames;
    mkdirSync(path.dirname(out), { recursive: true });
    await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30', '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '30', '-pix_fmt', 'yuv420p', out], settings);
    return { width: 1080, height: 1920, fps: 30, durationInFrames: frames };
  };
  const result = await runBatch({ dirs, createRenderer: async () => ({ render: draw, renderCover: async (_p, out) => writeFileSync(out, 'cover') }) });
  assert.equal(result.rendered.length, 1, JSON.stringify(result.failed));
  checkRendered(request, readJsonFile(path.join(dirs.output, `${stemOf(request)}.manifest.json`)) as Parameters<typeof checkRendered>[1]);
};
let voice = fakeVoice();
let execution = 0;
const job = async (request: JobRequest, store: ObjectStore, extra: Partial<JobOptions> & { env?: NodeJS.ProcessEnv } = {}): Promise<{ report: JobReport; did: string[]; kept: string[]; lines: string[] }> => {
  const lines: string[] = [];
  const env = { SOCIAL_CLOUD_WORK: path.join(work, `machine-${++execution}`), SOCIAL_IMAGE_COMMIT: COMMIT, CLOUD_RUN_EXECUTION: `exec-${execution}`, ...extra.env };
  const report = await runJob(request, { store, render, startVoice: voice.start, settings, pause: async () => undefined, write: (l) => lines.push(l), ...extra, env });
  return { report, lines, did: report.phases.filter((p) => !p.cached).map((p) => p.name), kept: report.phases.filter((p) => p.cached).map((p) => p.name) };
};
const options = { mode: 'full', lane: 'shadow', correlationId: 'test', sourceCommit: COMMIT } as const;
const STAGES = ['voice', 'audio', 'narrated', 'subtitles', 'final', 'validate'];
const queue = () => readdirSync(path.join(ENGINE_DIR, 'content'), { recursive: true }).length;
const queued = queue();

const bucket = await fakeBucket('social/');
const request = await requestForContent(pipelineDirs(), MIKASA, options);
const base = `social/shadow/renders/${stemOf(request)}/${runKey(request)}`;
const has = (name: string) => bucket.objects.has(`${base}/${name}`);

section('cloud: whole jobs');
await test('from the request to the finished videos, each file saved with its hash', async () => {
  const { report, did } = await job(request, bucket.store);
  assert.equal(report.status, 'SUCCESS', report.error ?? '');
  assert.deepEqual(did, ['render', 'save render', ...STAGES, 'save results']);
  const result = JSON.parse(bucket.objects.get(`${base}/result.json`)!.body.toString()) as { files: Record<string, { sha256: string }>; derivatives: { subtitled: { distributionEnabled: boolean } }; lane: string };
  assert.deepEqual([result.lane, result.derivatives.subtitled.distributionEnabled], ['shadow', false]);
  for (const name of Object.values(MEDIA_FILES)) assert.ok(result.files[`media/${name}`], name);
  for (const [name, f] of Object.entries(result.files)) assert.equal(bucket.objects.get(`${base}/${name}`)?.metadata?.sha256, f.sha256, name);
  assert.ok(report.total!.seconds > 0 && report.billable!.vcpuSeconds >= 120);
  assert.equal(has('lock.json'), false);
  assert.equal([...bucket.objects.keys()].filter((k) => k.startsWith('social/shadow/executions/')).length, 1);
});
await test('the same request again: nothing is rendered, said or uploaded twice', async () => {
  const [before, said] = [renders, voice.said.length];
  const { report, did, kept } = await job(request, bucket.store);
  assert.deepEqual([report.status, renders - before, voice.said.length - said], ['SUCCESS', 0, 0]);
  assert.deepEqual([did, kept], [['download', 'download results', 'save results'], ['render', ...STAGES]]);
  assert.equal(report.transfer!.uploadedFiles, 0);
});
await test('a damaged result is made again from the stage that made it, nothing else', async () => {
  const name = `${base}/media/${MEDIA_FILES.final}`;
  bucket.objects.get(name)!.body = Buffer.from('damaged');
  const { report, did, lines } = await job(request, bucket.store);
  assert.equal(report.status, 'SUCCESS');
  // The checks run again only if the new file is not byte for byte the one already validated.
  assert.deepEqual(did.filter((s) => s !== 'validate'), ['download', 'download results', 'final', 'save results']);
  assert.match(lines.join('\n'), /lost or damaged in the store: media\/derivatives\/video-final\.mp4/);
  assert.ok(bucket.objects.get(name)!.body.length > 10_000);
});
await test('"validate" runs only the checks again', async () => {
  const again = await requestForContent(pipelineDirs(), MIKASA, { ...options, mode: 'validate' });
  const { report, did } = await job(again, bucket.store);
  assert.equal(report.status, 'SUCCESS', report.error ?? '');
  assert.deepEqual(did, ['download', 'download results', 'validate', 'save results']);
});
const fresh = (correlationId: string) => requestForContent(pipelineDirs(), MIKASA, { ...options, lane: 'benchmark', correlationId });
await test('a machine lost half way: the next attempt goes on, even in another place', async () => {
  const lost = await fresh('lost');
  voice = fakeVoice();
  const gone = await job(lost, bucket.store, {
    onPhase: (name) => {
      if (name === 'narrated') throw new Error('machine lost');
    },
  });
  assert.equal(gone.report.status, 'ERROR');
  const key = `social/benchmark/renders/${stemOf(lost)}/${runKey(lost)}`;
  assert.equal(bucket.objects.has(`${key}/result.json`), false, 'an unfinished video is never published');
  const said = voice.said.length;
  const { report, did } = await job(lost, bucket.store, { env: { CLOUD_RUN_TASK_ATTEMPT: '1' } });
  assert.equal(report.status, 'SUCCESS', report.error ?? '');
  assert.deepEqual(did, ['download', 'download results', 'subtitles', 'final', 'validate', 'save results']);
  assert.equal(voice.said.length, said);
});
await test('a fault made on purpose after the render is saved: the next attempt finds the video and finishes', async () => {
  const broken = await fresh('fault');
  const env = { CLOUD_RUN_EXECUTION: 'exec-fault', SOCIAL_CLOUD_FAULT: 'error@render' };
  const before = renders;
  const first = await job(broken, bucket.store, { env });
  assert.deepEqual([first.report.status, first.report.exitCode, first.report.retryable, first.report.errorClass, first.report.fault], ['ERROR', 1, true, 'temporary', 'error@render']);
  // Cloud Run gives the same variables to the second attempt.
  const second = await job(broken, bucket.store, { env: { ...env, CLOUD_RUN_TASK_ATTEMPT: '1' } });
  assert.equal(second.report.status, 'SUCCESS', second.report.error ?? '');
  assert.deepEqual([renders - before, second.report.fault, second.report.attemptsOfRequest], [1, null, 2]);
  assert.deepEqual([second.kept, second.did[0]], [['render'], 'download']);
});
await test('a permanent error after the render: the attempts that follow do no work', async () => {
  const blocked = await fresh('blocked');
  const env = { CLOUD_RUN_EXECUTION: 'exec-blocked', SOCIAL_CLOUD_FAULT: 'permanent@render' };
  const before = renders;
  assert.equal((await job(blocked, bucket.store, { env })).report.exitCode, 4);
  for (const n of ['1', '2']) {
    const { report, did } = await job(blocked, bucket.store, { env: { ...env, CLOUD_RUN_TASK_ATTEMPT: n } });
    assert.deepEqual([report.exitCode, report.waitedSeconds, did], [4, 0, []]);
  }
  assert.equal(renders - before, 1);
});
await test('storage that fails: short problems are absorbed, long ones end in an error that can be tried again', async () => {
  const cut = await fresh('cut');
  let n = 0;
  bucket.control.fail = () => (++n % 4 === 0 ? (n % 8 === 0 ? 'cut' : 503) : undefined);
  const { report } = await job(cut, bucket.store);
  assert.equal(report.status, 'SUCCESS', report.error ?? '');
  const down = await fresh('down');
  bucket.control.fail = (req) => (req.method === 'PUT' ? 503 : undefined);
  const failed = await job(down, bucket.store);
  assert.deepEqual([failed.report.status, failed.report.retryable, /upload/.test(failed.report.error!)], ['ERROR', true, true]);
  bucket.control.fail = () => undefined;
  assert.equal((await job(down, bucket.store)).report.status, 'SUCCESS');
});
await test('a render saved only in part is made again, not taken for a finished one', async () => {
  const half = await fresh('half');
  // Every file arrives but the video.
  const only: ObjectStore = Object.create(bucket.store, { upload: { value: async (name: string, file: string, digest: string) => {
    if (name.endsWith('.mp4')) return new Promise((_, no) => setTimeout(() => no(new Error('upload lost')), 300));
    return bucket.store.upload(name, file, digest);
  } } }) as ObjectStore;
  const before = renders;
  const { report } = await job(half, only);
  assert.deepEqual([report.status, report.error], ['ERROR', 'upload lost']);
  assert.ok([...bucket.objects.keys()].some((k) => k.includes(runKey(half)) && k.endsWith('.manifest.json')));
  const again = await job(half, bucket.store);
  assert.deepEqual([again.report.status, renders - before], ['SUCCESS', 2], again.report.error ?? '');
});
await test('a content that can not be told is blocked: no silent video, no second try', async () => {
  const slowVoice = fakeVoice({ speed: 1.9 });
  const slow = await fresh('slow');
  const { report } = await job(slow, bucket.store, { startVoice: slowVoice.start });
  assert.deepEqual([report.status, report.exitCode, report.retryable], ['BLOCKED', 4, false]);
  assert.equal(bucket.objects.has(`social/benchmark/renders/${stemOf(slow)}/${runKey(slow)}/result.json`), false);
  const said = slowVoice.said.length;
  assert.equal((await job(slow, bucket.store, { startVoice: slowVoice.start })).report.exitCode, 4);
  assert.equal(slowVoice.said.length, said);
});

section('cloud: existing videos, stop, comparison');
const folder = path.join(work, 'artifact');
await test('a video already rendered gets its voice, and stays byte for byte the same', async () => {
  const out = sandbox();
  await render(request, out, { tabs: 1, log: () => undefined });
  // The folders of the CI artifact.
  const files = findSource(out.output, request.renderId);
  for (const f of readdirSync(out.output)) {
    const sub = { mp4: 'videos', 'manifest.json': 'manifests', 'script.json': 'scripts', 'timeline.json': 'timelines' }[f.slice(files.stem.length + 1)];
    if (!sub) continue;
    mkdirSync(path.join(folder, sub), { recursive: true });
    copyFileSync(path.join(out.output, f), path.join(folder, sub, f));
  }
  const store = new FolderStore(path.join(work, 'store'));
  const made = requestForArtifact(findSource(folder, request.renderId), { ...options, mode: 'media' });
  assert.ok(made.request.source.type === 'artifact');
  const prefix = `shadow/renders/${files.stem}/${runKey(made.request)}`;
  for (const f of made.request.source.files) await store.upload(`${prefix}/source/${f.path}`, path.join(made.root, f.path), f.sha256);
  const { report, did } = await job(made.request, store);
  assert.equal(report.status, 'SUCCESS', report.error ?? '');
  assert.deepEqual(did, ['download', ...STAGES, 'save results']);
  const state = JSON.parse((await store.read(`${prefix}/state.json`))!.text) as { files: Record<string, { sha256: string }> };
  assert.equal(state.files[`source/videos/${files.stem}.mp4`].sha256, fileSha256(files.video));
  assert.equal(fileSha256(path.join(work, 'store', prefix, 'source/videos', `${files.stem}.mp4`)), fileSha256(files.video));
  // Two folders to compare: the second with one word moved.
  for (const side of ['a', 'b']) for (const o of await store.list(`${prefix}/media/`)) {
    const to = path.join(work, side, o.name.slice(prefix.length + 7));
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(path.join(work, 'store', o.name), to);
  }
});
await test('comparison: the same video is identical, a moved word is reported', async () => {
  const files = findSource(folder, request.renderId);
  const same = await compareRenders({ files, mediaDir: path.join(work, 'a') }, { files, mediaDir: path.join(work, 'b') }, settings);
  assert.deepEqual(same.filter((c) => c.verdict !== 'identical'), []);
  assert.ok(same.length >= 12);
  const none = path.join(work, 'none');
  const incomplete = await compareRenders({ files, mediaDir: path.join(work, 'a') }, { files, mediaDir: none }, settings);
  assert.deepEqual(incomplete.filter((c) => c.verdict === 'different').map((c) => c.id), ['voice and subtitles']);
  assert.ok((await compareRenders({ files, mediaDir: none }, { files, mediaDir: none }, settings)).every((c) => c.verdict === 'identical'));
  const words = path.join(work, 'b', MEDIA_FILES.words);
  const doc = JSON.parse(readFileSync(words, 'utf8')) as { words: { start: number }[] };
  doc.words[3].start += 0.2;
  writeFileSync(words, JSON.stringify(doc));
  const moved = await compareRenders({ files, mediaDir: path.join(work, 'a') }, { files, mediaDir: path.join(work, 'b') }, settings);
  assert.deepEqual(moved.filter((c) => c.verdict !== 'identical').map((c) => [c.id, c.verdict]), [['word times', 'different']]);
});
await test('stopped by Cloud Run (SIGTERM): exit 143, lock freed, report written, no program left', async () => {
  const root = path.join(work, 'stop');
  const store = new FolderStore(root);
  await store.write(`requests/${request.requestId}.json`, JSON.stringify(request));
  const child = spawn(process.execPath, ['--import', 'tsx', path.join(ENGINE_DIR, 'cli', 'cloud.ts'), 'run', '--store', root, '--request', request.requestId], {
    cwd: REPO_ROOT,
    env: { ...process.env, TSX_TSCONFIG_PATH: path.join(ENGINE_DIR, 'tsconfig.json'), SOCIAL_CLOUD_WORK: path.join(work, 'stop-work'), CLOUD_RUN_EXECUTION: 'exec-stop' },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const closed = new Promise<number | null>((resolve) => child.on('close', resolve)); // also waits for the render process, which shares nothing after it ends
  let text = '';
  child.stdout.on('data', (d: Buffer) => {
    text += d.toString();
    if (text.includes('bundling')) child.kill('SIGTERM');
  });
  assert.equal(await closed, 143);
  const names = (await store.list('')).map((o) => o.name);
  assert.ok(!names.some((n) => n.endsWith('lock.json')));
  const report = JSON.parse((await store.read(names.find((n) => n.includes('/executions/'))!))!.text) as JobReport;
  assert.deepEqual([report.status, report.exitCode, report.retryable], ['INTERRUPTED', 143, true]);
});
await test('the queue of the project was never touched', () => assert.equal(queue(), queued));

bucket.close();
cleanSandboxes();
summary();
