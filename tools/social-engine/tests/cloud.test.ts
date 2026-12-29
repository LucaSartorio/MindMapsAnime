/** Cloud layer: contract, identity, storage, lock, checkpoints, configuration. No network, no FFmpeg, no model. */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Checkpoint } from '../cloud/checkpoint';
import { EXIT, isPermanent, LANES, LIMITS, PROFILES } from '../cloud/config';
import { GcsStore } from '../cloud/gcs';
import { runJob, type JobReport } from '../cloud/job';
import { Lease, LeaseError } from '../cloud/lease';
import { createLog } from '../cloud/log';
import { parseJobRequest, requestForArtifact, requestForContent, RequestError, runKey, verifyPlan, type ContentSource, type JobRequest } from '../cloud/request';
import { ABSENT, FolderStore, IntegrityError, objectName, openStore, PreconditionError, StoreError, type ObjectStore } from '../cloud/store';
import { summarize } from '../cloud/summary';
import { MODEL } from '../media/config';
import { fileSha256 } from '../media/files';
import { pipelineDirs } from '../pipeline/dirs';
import { sha256 } from '../pipeline/storyOutputs';
import { ENGINE_DIR } from '../render/paths';
import { COMMIT, fakeBucket } from './cloudFixtures';
import { rejects, section, test } from './harness';
import { MIKASA, rendered, sandbox } from './mediaFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-cloud-'));
const dirs = pipelineDirs(path.join(temp, 'project'));
const options = { mode: 'full', lane: 'shadow', correlationId: 'test', sourceCommit: COMMIT, now: '2026-12-28T10:00:00.000Z' } as const;
const request = await requestForContent(dirs, MIKASA, options);
const refused = (input: unknown, pattern: RegExp) => assert.throws(() => parseJobRequest(input), (err: unknown) => err instanceof RequestError && pattern.test(err.message));

section('cloud: job request');
await test('a request is complete, stable and reads back identical', async () => {
  assert.deepEqual(parseJobRequest(JSON.parse(JSON.stringify(request))), request);
  assert.equal((await requestForContent(dirs, MIKASA, options)).requestId, request.requestId);
  assert.deepEqual([request.renderId, request.contentId, request.locale, request.template, request.profile], ['guess-character:attackontitan:mikasa-ackerman@en', 'guess-character:attackontitan:mikasa-ackerman', 'en', 'guess-character', 'cpu2-mem4']);
  assert.ok((await verifyPlan(dirs, request))?.renderId === request.renderId);
});
await test('any change after writing is noticed; unknown fields, commands and destinations are refused', () => {
  refused({ ...request, mode: 'media' }, /id does not match/);
  refused({ ...request, sourceCommit: 'b'.repeat(40) }, /id does not match/);
  refused({ ...request, command: 'rm -rf /' }, /command: unknown field/);
  refused({ ...request, output: 'gs://elsewhere' }, /output: unknown field/);
  refused({ ...request, lane: 'live' }, /lane: must be shadow \| benchmark \| production/);
  refused({ ...request, lane: 'production' }, /lane: production is only for the videos of the day/);
  refused({ ...request, profile: 'cpu8-mem32' }, /profile: must be/);
  refused({ ...request, contract: 'cloud-job/2' }, /contract/);
  refused({ ...request, correlationId: '../../x' }, /correlationId/);
  refused({ ...request, renderId: 'guess-character:../../etc:passwd@en' }, /renderId/);
  refused({ ...request, contentId: 'guess-character:attackontitan:levi' }, /contentId: must be/);
  refused({ ...request, source: { ...request.source, content: { ...MIKASA, template: 'shell' } } }, /source\.content/);
  refused('x', /JSON object/);
});
await test('other data or another content than the one asked for: refused, never replaced', async () => {
  const source = request.source as ContentSource;
  const forged = (change: Partial<ContentSource>): JobRequest => ({ ...request, source: { ...source, ...change } });
  await rejects(() => verifyPlan(dirs, forged({ inputDigest: '0'.repeat(64) })), /does not hold the data or code of commit aaaaaaaaaaaa \(inputDigest differ\)/, RequestError);
  await rejects(() => verifyPlan(dirs, forged({ scriptChecksum: '0'.repeat(64), assetsSha256: '0'.repeat(64) })), /assetsSha256, scriptChecksum/, RequestError);
  await rejects(() => verifyPlan(dirs, forged({ content: { ...MIKASA, subject: 'levi-ackerman' } })), /the content describes/, RequestError);
});
await test('results of the same input are shared, a benchmark always starts from nothing', async () => {
  const again = await requestForContent(dirs, MIKASA, { ...options, correlationId: 'second', now: '2026-12-29T10:00:00.000Z' });
  assert.notEqual(again.requestId, request.requestId);
  assert.equal(runKey(again), runKey(request));
  const [a, b] = [await requestForContent(dirs, MIKASA, { ...options, lane: 'benchmark' }), await requestForContent(dirs, MIKASA, { ...options, lane: 'benchmark', correlationId: 'second' })];
  assert.notEqual(runKey(a), runKey(b));
});
const box = sandbox();
const files = await rendered(box, MIKASA, async (p, out) => {
  mkdirSync(path.dirname(out), { recursive: true });
  writeFileSync(out, 'not a real video');
  return { width: 1080, height: 1920, fps: 30, durationInFrames: p.resolved.story.totalFrames };
});
const artifact = requestForArtifact(files, { ...options, mode: 'media' });
await test('an existing video is described file by file; other names, sizes and modes are refused', () => {
  const source = artifact.request.source;
  assert.ok(source.type === 'artifact');
  assert.deepEqual(source.files.map((f) => f.path.replace(files.stem, '')).sort(), ['.cover-prompt.txt', '.cover.png', '.manifest.json', '.mp4', '.script.json', '.script.txt', '.timeline.json']);
  assert.equal(source.files.find((f) => f.path.endsWith('.mp4'))!.sha256, fileSha256(files.video));
  const withFiles = (list: unknown[]) => ({ ...artifact.request, source: { type: 'artifact', files: list } });
  refused(withFiles([...source.files, { path: '../../etc/passwd', sha256: '0'.repeat(64), bytes: 1 }]), /is not a file of this render/);
  refused(withFiles([...source.files, source.files[0]]), /listed twice/);
  refused(withFiles(source.files.slice(1)), /is missing/);
  refused({ ...artifact.request, mode: 'full' }, /not rendered again/);
});

section('cloud: storage');
const bucket = await fakeBucket('social/');
const stores: [string, ObjectStore][] = [['folder', new FolderStore(path.join(temp, 'store'))], ['bucket', bucket.store]];
const local = path.join(temp, 'file.mp4');
const big = Buffer.alloc(20 * 1024 * 1024 + 123, 7);
writeFileSync(local, big);
const digest = fileSha256(local);
const back = path.join(temp, 'back.mp4');
for (const [name, store] of stores)
  await test(`${name}: conditional writes, checked transfers, list and delete`, async () => {
    assert.equal(await store.read('a/state.json'), null);
    const first = await store.write('a/state.json', '1', ABSENT);
    await rejects(() => store.write('a/state.json', '2', ABSENT), /a\/state/, PreconditionError);
    const second = await store.write('a/state.json', '2', first);
    await rejects(() => store.write('a/state.json', '3', first), /a\/state/, PreconditionError);
    assert.deepEqual(await store.read('a/state.json'), { text: '2', generation: second });
    await store.upload('a/file.mp4', local, digest);
    assert.equal(await store.download('a/file.mp4', back, digest), true);
    assert.equal(fileSha256(back), digest);
    rmSync(back);
    await rejects(() => store.download('a/file.mp4', back, '0'.repeat(64)), /unexpected SHA-256/, IntegrityError);
    assert.equal(existsSync(back), false, 'a wrong file is never left behind');
    assert.equal(await store.download('a/none.mp4', back, digest), null);
    for (const n of ['a/1', 'a/2', 'a/3']) await store.write(n, n);
    assert.deepEqual((await store.list('a/')).map((o) => o.name), ['a/1', 'a/2', 'a/3', 'a/file.mp4', 'a/state.json']);
    await rejects(() => store.remove('a/state.json', first), /a\/state/, PreconditionError);
    await store.remove('a/state.json', second);
    await store.remove('a/state.json');
    assert.equal(await store.read('a/state.json'), null);
  });
await test('bucket: temporary failures are repeated, permanent ones are not, a lost answer is not a conflict', async () => {
  let left = 3;
  bucket.control.fail = () => (left-- > 0 ? 503 : undefined);
  await bucket.store.write('b/x', '1');
  left = 2;
  bucket.control.fail = () => (left-- > 0 ? 'cut' : undefined);
  assert.equal((await bucket.store.read('b/x'))?.text, '1');
  bucket.control.fail = () => 503;
  await rejects(() => bucket.store.read('b/x'), /no success after 6 attempts/, StoreError);
  bucket.seen.length = 0;
  bucket.control.fail = () => 403;
  await rejects(() => bucket.store.read('b/x'), /403/, StoreError);
  assert.equal(bucket.seen.length, 1);
  let once = true;
  bucket.control.fail = () => (once ? ((once = false), 'after') : undefined);
  assert.ok(await bucket.store.write('b/new', 'mine', ABSENT));
  bucket.control.fail = () => undefined;
});
await test('bucket: an interrupted upload goes on from the last byte; a damaged one is refused', async () => {
  bucket.objects.clear();
  bucket.seen.length = 0;
  let puts = 0;
  bucket.control.fail = (req) => (req.method === 'PUT' && ++puts === 2 ? 503 : undefined);
  await bucket.store.upload('c/file.mp4', local, digest);
  assert.equal(sha256(bucket.objects.get('social/c/file.mp4')!.body), digest);
  assert.equal(bucket.objects.get('social/c/file.mp4')!.metadata!.sha256, digest);
  assert.equal(puts, 5, 'three pieces, one repeated, one question');
  bucket.control.fail = () => undefined;
  const none = path.join(temp, 'empty');
  writeFileSync(none, '');
  await bucket.store.upload('c/empty.txt', none, fileSha256(none));
  assert.equal(bucket.objects.get('social/c/empty.txt')!.body.length, 0);
  bucket.control.damage = true;
  await rejects(() => bucket.store.upload('c/other.mp4', local, digest), /400/, StoreError);
  bucket.control.damage = false;
  assert.equal(bucket.objects.has('social/c/other.mp4'), false);
});
await test('names and addresses are checked; the identity is sent only to Google and never shown', async () => {
  for (const bad of ['../x', '/x', 'a//b', 'a/../b', 'a b', '', 'a/.env', 'a\\b']) assert.throws(() => objectName(bad), /Unsafe object name/);
  for (const bad of ['s3://x', 'relative', 'gs://', 'gs://b/../x']) assert.throws(() => openStore(bad));
  assert.equal(openStore('gs://my-bucket/social/').location, 'gs://my-bucket/social/');
  const calls: [string, string | undefined][] = [];
  const answer = (status: number) => (async (url: string, init: RequestInit) => (calls.push([url, (init.headers as Record<string, string>).authorization]), new Response('no', { status }))) as unknown as typeof fetch;
  const store = (status: number, env: NodeJS.ProcessEnv = {}) => new GcsStore({ bucket: 'b', prefix: '', env, fetch: answer(status), authorize: async () => ({ authorization: 'Bearer secret-token' }) });
  await store(404).read('x');
  assert.deepEqual(calls.pop(), ['https://storage.googleapis.com/storage/v1/b/b/o/x?alt=media', 'Bearer secret-token']);
  await store(404, { STORAGE_EMULATOR_HOST: 'http://127.0.0.1:1' }).read('x');
  assert.equal(calls.pop()![1], undefined);
  await assert.rejects(() => store(403).read('x'), (err: Error) => !err.message.includes('secret-token'));
  calls.length = 0;
  await assert.rejects(() => store(401).read('x'), StoreError);
  assert.equal(calls.length, 2, 'one more try with a new identity');
});

section('cloud: lock and checkpoints');
await test('one worker at a time; a dead one is replaced, and stops writing if it comes back', async () => {
  const store = new FolderStore(path.join(temp, 'lease'));
  let time = Date.parse('2026-12-28T10:00:00Z');
  let renew = () => {};
  const clock = { now: () => time, every: (_ms: number, run: () => void) => ((renew = run), () => undefined) };
  const settle = () => new Promise((r) => setTimeout(r, 20));
  const first = await Lease.acquire(store, 'l.json', { owner: 'run-1', attempt: 0 }, clock);
  const renewFirst = renew;
  await rejects(() => Lease.acquire(store, 'l.json', { owner: 'run-2', attempt: 0 }, clock), /run-1 is working on this render/, LeaseError);
  time += LIMITS.leaseMs - 1;
  renew();
  await settle();
  time += 1000;
  await rejects(() => Lease.acquire(store, 'l.json', { owner: 'run-2', attempt: 0 }, clock), /run-1/, LeaseError);
  time += LIMITS.leaseMs;
  const second = await Lease.acquire(store, 'l.json', { owner: 'run-2', attempt: 0 }, clock);
  renewFirst();
  await settle();
  assert.throws(() => first.assertHeld(), LeaseError);
  await first.release();
  assert.ok(await store.read('l.json'), 'the lock of the other worker stays');
  second.assertHeld();
  time += LIMITS.leaseMs;
  assert.throws(() => second.assertHeld(), /expired/, 'no renewal has arrived: somebody else may have it');
  const retry = await Lease.acquire(store, 'l.json', { owner: 'run-2', attempt: 1 }, clock);
  await retry.release();
  assert.equal(await store.read('l.json'), null);
  const both = await Promise.allSettled(['a', 'b'].map((owner) => Lease.acquire(store, 'l.json', { owner, attempt: 0 }, clock)));
  assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1);
});
await test('finished files come back checked; damaged ones are forgotten; originals are never deleted', async () => {
  const store = new FolderStore(path.join(temp, 'check'));
  const make = (name: string) => {
    const root = path.join(temp, name);
    return { root, point: new Checkpoint(store, 'shadow/renders/x/k', 'r', { source: { dir: path.join(root, 'out'), owns: (f) => f.startsWith('x.') }, media: { dir: path.join(root, 'media'), owns: () => true } }, { assertHeld: () => undefined }) };
  };
  const put = (root: string, rel: string, text: string) => {
    mkdirSync(path.dirname(path.join(root, rel)), { recursive: true });
    writeFileSync(path.join(root, rel), text);
  };
  const a = make('one');
  put(a.root, 'out/x.mp4', 'video');
  put(a.root, 'out/other.mp4', 'not mine');
  put(a.root, 'media/audio/voice.wav', 'v1');
  put(a.root, 'media/final.mp4', 'f1');
  put(a.root, 'media/work/tmp.wav', 'tmp');
  await a.point.save('source');
  await a.point.save('media');
  assert.deepEqual(Object.keys(a.point.state.files).sort(), ['media/audio/voice.wav', 'media/final.mp4', 'source/x.mp4']);
  put(a.root, 'media/audio/voice.wav', 'v2');
  rmSync(path.join(a.root, 'media/final.mp4'));
  rmSync(path.join(a.root, 'out/x.mp4'));
  await a.point.save('media');
  await a.point.save('source');
  assert.deepEqual((await store.list('')).map((o) => o.name.replace('shadow/renders/x/k/', '')), ['media/audio/voice.wav', 'source/x.mp4', 'state.json']);
  const b = make('two');
  await b.point.load();
  assert.deepEqual([await b.point.restore('source'), await b.point.restore('media')], [[], []]);
  assert.equal(readFileSync(path.join(b.root, 'media/audio/voice.wav'), 'utf8'), 'v2');
  writeFileSync(path.join(temp, 'check/shadow/renders/x/k/media/audio/voice.wav'), 'damaged');
  const c = make('three');
  await c.point.load();
  assert.deepEqual(await c.point.restore('media'), ['media/audio/voice.wav']);
  assert.equal(c.point.has('media'), false);
});

section('cloud: running a request');
const job = async (r: JobRequest, store: ObjectStore, env: NodeJS.ProcessEnv = {}, extra: Partial<Parameters<typeof runJob>[1]> = {}): Promise<{ report: JobReport; lines: string[] }> => {
  const lines: string[] = [];
  const report = await runJob(r, { store, pause: async () => undefined, write: (l) => lines.push(l), now: () => new Date('2026-12-28T12:00:00Z'), env: { SOCIAL_CLOUD_WORK: path.join(temp, 'work'), SOCIAL_LOG_FORMAT: 'json', SOCIAL_IMAGE_COMMIT: COMMIT, CLOUD_RUN_EXECUTION: 'exec-1', ...env }, ...extra });
  return { report, lines };
};
await test('dry run: everything is checked, nothing is written', async () => {
  const store = new FolderStore(path.join(temp, 'dry'));
  const { report } = await job(await requestForContent(dirs, MIKASA, { ...options, dryRun: true }), store);
  assert.deepEqual([report.status, report.exitCode], ['SUCCESS', 0]);
  assert.deepEqual(await store.list(''), []);
});
await test('a malfunction can be tried again, up to a limit; the lock is always freed', async () => {
  const store = new FolderStore(path.join(temp, 'retry'));
  let renders = 0;
  const render = async () => {
    renders++;
    throw new Error('the browser crashed');
  };
  for (let attempt = 0; attempt < 3; attempt++) {
    const { report } = await job(request, store, { CLOUD_RUN_TASK_ATTEMPT: String(attempt) }, { render });
    assert.deepEqual([report.status, report.exitCode, report.retryable, report.attempt], ['ERROR', 1, true, attempt]);
  }
  const { report } = await job(request, store, { CLOUD_RUN_EXECUTION: 'exec-2' }, { render });
  assert.match(report.error!, /3 attempts already failed.*browser crashed/);
  assert.deepEqual([report.exitCode, report.retryable], [EXIT.input, false]);
  assert.equal(renders, 3);
  const names = (await store.list('')).map((o) => o.name);
  assert.equal(names.filter((n) => n.includes('/executions/2026-12-28/')).length, 4, 'one report per attempt');
  assert.ok(!names.some((n) => /lock|result|\.mp4/.test(n)));
});
await test('what can not change is not tried again, unless the image changes', async () => {
  const store = new FolderStore(path.join(temp, 'permanent'));
  let renders = 0;
  const render = async () => {
    renders++;
    throw new RequestError('data', ['the subject does not exist']);
  };
  for (const attempt of ['0', '1']) assert.equal((await job(request, store, { CLOUD_RUN_TASK_ATTEMPT: attempt }, { render })).report.exitCode, EXIT.input);
  assert.equal(renders, 1);
  await job(request, store, { SOCIAL_IMAGE_COMMIT: 'c'.repeat(40) }, { render });
  assert.equal(renders, 2);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 143].filter(isPermanent), [2, 3, 4, 5]);
});
await test('the daily limit stops with a clear error and says which video is missing', async () => {
  const store = new FolderStore(path.join(temp, 'daily'));
  for (let i = 0; i < 2; i++) await store.write(`shadow/executions/2026-12-28/x${i}.json`, '{}');
  const { report } = await job(request, store, { SOCIAL_CLOUD_MAX_RUNS_PER_DAY: '2' });
  assert.deepEqual([report.status, report.exitCode], ['ERROR', 1]);
  assert.match(report.error!, /daily limit reached.*Nothing was produced for guess-character:attackontitan:mikasa-ackerman@en/);
});
await test('a busy render, a missing artifact and a missing video are refused before any work', async () => {
  const store = new FolderStore(path.join(temp, 'busy'));
  const other = await Lease.acquire(store, `shadow/renders/${files.stem}/${runKey(request)}/lock.json`, { owner: 'exec-9', attempt: 0 });
  const inUse = path.join(temp, 'work', runKey(request), 'in-use');
  mkdirSync(path.dirname(inUse), { recursive: true });
  writeFileSync(inUse, 'x');
  assert.match((await job(request, store)).report.error!, /exec-9 is working on this render/);
  assert.ok(existsSync(inUse), 'the files of the run that holds the lock stay');
  await other.release();
  const lost = await job(artifact.request, store);
  assert.match((await job(requestForArtifact(files, { ...options, mode: 'media', dryRun: true }).request, store)).report.error!, /missing in the store/);
  assert.deepEqual([lost.report.exitCode, /missing or different in the store/.test(lost.report.error!)], [EXIT.input, true]);
  assert.match((await job(await requestForContent(dirs, MIKASA, { ...options, mode: 'media' }), store)).report.error!, /has not been rendered yet/);
});
await test('logs: one JSON object per line, with the ids to find a run and no secret', async () => {
  const { lines } = await job(request, new FolderStore(path.join(temp, 'logs')), { SOME_SECRET: 'secret-token', CLOUD_RUN_JOB: 'social-media' }, { render: async () => { throw new Error('x'); } });
  for (const line of lines) {
    const event = JSON.parse(line) as Record<string, unknown>;
    assert.deepEqual([event.job, event.execution, event.requestId, event.renderId, event.commit], ['social-media', 'exec-1', request.requestId, request.renderId, COMMIT]);
    assert.ok(event.severity && event.message && event.phase);
  }
  assert.ok(!lines.join('').includes('secret-token'));
  const out: string[] = [];
  createLog(() => ({}), {}, (l) => out.push(l))('WARNING', 'late', { seconds: 2 });
  assert.deepEqual(out, ['⚠ late  (seconds=2)']);
});
await test('monthly totals count failures, retries and runs that never ended', () => {
  const one = (o: Partial<JobReport>): JobReport => ({ status: 'SUCCESS', attempt: 0, runKey: 'k', profile: 'cpu2-mem4', cache: { hits: 1, misses: 2 }, total: { seconds: 100, cpuSeconds: 150, peakMemoryMiB: 900 }, billable: { seconds: 100, vcpuSeconds: 200, gibSeconds: 400 }, transfer: null, error: null, startedAt: 'x', renderId: 'r', ...o }) as JobReport;
  const s = summarize([one({}), one({ attempt: 1, status: 'ERROR', error: 'upload x: 503' }), one({ status: 'RUNNING', total: null, billable: null })]);
  assert.deepEqual([s.runs, s.unfinished, s.renders, s.retries, s.uploadErrors], [3, 1, 1, 1, 1]);
  assert.deepEqual(s.billable, { vcpuSeconds: 400, gibSeconds: 800 });
});

section('cloud: container and configuration');
await test('the image installs exactly the model, FFmpeg and Node the engine expects', () => {
  const docker = readFileSync(path.join(ENGINE_DIR, 'cloud', 'Dockerfile'), 'utf8');
  for (const f of Object.values(MODEL.files)) assert.ok(docker.includes(f.url) && docker.includes(`sha256:${f.sha256}`), f.name);
  assert.ok(docker.includes("ffmpeg=7:6.1.1-"));
  assert.match(docker, /^FROM ubuntu:24\.04@sha256:/m);
  assert.match(docker, /^FROM node:22[^@\n]*@sha256:/m);
  assert.match(docker, /^USER worker$/m);
  assert.doesNotMatch(docker, /:latest|TOKEN|SECRET|PASSWORD|\bcurl\b[^\n]*\| *(ba)?sh/);
});
await test('lanes are known, and no machine too small to render', () => {
  assert.deepEqual([...LANES], ['shadow', 'benchmark', 'production']);
  assert.equal(PROFILES['cpu2-mem2'].renders, false);
  assert.ok(Object.values(PROFILES).every((p) => !p.renders || p.memoryMiB >= 4096));
});
bucket.close();
rmSync(temp, { recursive: true, force: true });
