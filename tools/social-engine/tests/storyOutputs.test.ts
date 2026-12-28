/** Text outputs next to a video: files, manifest, artifact, idempotence, partial failures. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { assembleArtifact } from '../pipeline/artifact';
import { runBatch, type ItemRenderer, type RendererFactory } from '../pipeline/batch';
import { parseContentRequest, planContent, type PlannedContent } from '../pipeline/content';
import { pipelineDirs, type PipelineDirs } from '../pipeline/dirs';
import { enqueueMany } from '../pipeline/enqueue';
import { loadHistory, saveHistory } from '../pipeline/history';
import { writeTextAtomic } from '../pipeline/fs';
import { writeManifest, type RenderManifest } from '../pipeline/manifest';
import { buildRunSummary } from '../pipeline/runSummary';
import { STORY_KINDS, buildStoryOutputs, scriptChecksum, sha256, storyFiles, writeStoryOutputs } from '../pipeline/storyOutputs';
import { section, test } from './harness';

const roots: string[] = [];
const sandbox = (): PipelineDirs => {
  const root = mkdtempSync(path.join(tmpdir(), 'social-story-'));
  roots.push(root);
  return pipelineDirs(root);
};
const now = () => '2026-10-01T12:00:00.000Z';
const plan = async (dirs: PipelineDirs, input: Record<string, unknown>): Promise<PlannedContent> => {
  const parsed = parseContentRequest({ anime: 'naruto', ...input });
  assert.ok(parsed.ok);
  return planContent(dirs, parsed.request);
};
const ITACHI = { template: 'characterJourney', anime: 'naruto', subject: 'itachi-uchiha' };
const STEM = 'naruto_itachi-uchiha_character-journey_en';
const read = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
let renders = 0;
const renderer = (over: Partial<ItemRenderer> = {}): RendererFactory => async () => ({
  async render(p, out) {
    renders++;
    mkdirSync(path.dirname(out), { recursive: true });
    writeFileSync(out, `video ${p.renderId}`);
    return { width: 1080, height: 1920, fps: 30, durationInFrames: p.resolved.story.totalFrames };
  },
  async renderCover(_p, out) {
    writeFileSync(out, 'cover');
  },
  ...over,
});

section('story outputs');
await test('batch: script, timeline and prompt belong to the video and match the manifest', async () => {
  const dirs = sandbox();
  await enqueueMany(dirs, [ITACHI, { template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman' }], { now });
  const result = await runBatch({ dirs, createRenderer: renderer(), now });
  assert.equal(result.rendered.length, 2);
  const video = path.join(dirs.output, `${STEM}.mp4`);
  const files = storyFiles(video);
  const manifest = read(path.join(dirs.output, `${STEM}.manifest.json`)) as RenderManifest;
  const script = read(files.script);
  const timeline = read(files.timeline);
  for (const kind of STORY_KINDS) {
    const ref = manifest.outputs![kind]!;
    assert.equal(path.basename(ref.file), path.basename(files[kind]));
    assert.equal(ref.sha256, sha256(readFileSync(files[kind])), kind);
  }
  assert.equal(manifest.outputs!.cover!.sha256, sha256('cover'));
  assert.equal(manifest.schemaVersion, 1);
  assert.deepEqual(Object.keys(manifest.versions!), ['rendering', 'remotion', 'branding', 'narration', 'coverPrompt']);
  assert.equal(manifest.versions!.branding, 'v15');
  assert.equal(manifest.narrative!.status, 'valid');
  assert.equal(manifest.narrative!.scriptChecksum, script.checksum);
  for (const doc of [script, timeline]) assert.equal(doc.renderId, manifest.renderId);
  assert.deepEqual(script.video, { file: `videos/${STEM}.mp4`, sha256: manifest.sha256 });
  assert.equal(script.checksum, scriptChecksum('en', script.segments));
  assert.equal(readFileSync(files.scriptText, 'utf8'), `${script.segments.map((s: { tts: string }) => s.tts).join('\n')}\n`);
  assert.equal(timeline.durationSeconds, manifest.durationSeconds);
  assert.equal(timeline.narration.scriptChecksum, script.checksum);
  assert.equal(timeline.subtitles.status, 'awaiting-audio');

  const summary = buildRunSummary(dirs, result, now());
  const artifact = path.join(dirs.cache, 'artifact');
  assert.deepEqual(assembleArtifact(dirs, summary, artifact).missing, []);
  assert.deepEqual(readdirSync(artifact).sort(), ['covers', 'creative', 'manifests', 'render-summary.json', 'scripts', 'timelines', 'videos']);
  for (const item of summary.rendered) for (const rel of [item.video, item.manifest, item.cover, ...STORY_KINDS.map((k) => item[k])]) assert.ok(rel && existsSync(path.join(artifact, rel)), String(rel));
  // An altered script must not travel with the video.
  writeFileSync(files.script, '{}');
  const again = assembleArtifact(dirs, summary, artifact);
  assert.equal(again.missing.length, 1);
  assert.ok(!existsSync(path.join(artifact, summary.rendered[0].script!)));
});
await test('unavailable narration: the video is kept, the reason is in the manifest, no stale script', async () => {
  const dirs = sandbox();
  const video = path.join(dirs.output, 'v.mp4');
  mkdirSync(dirs.output, { recursive: true });
  writeFileSync(video, 'x');
  const info = { width: 1080, height: 1920, fps: 30, durationInFrames: 810 };
  writeManifest(dirs, await plan(dirs, ITACHI), video, info, now(), {});
  assert.ok(existsSync(storyFiles(video).script));
  writeManifest(dirs, await plan(dirs, { ...ITACHI, locale: 'it' }), video, info, now(), {});
  const m = read(path.join(dirs.output, 'v.manifest.json')) as RenderManifest;
  assert.equal(m.narrative!.status, 'unavailable');
  assert.deepEqual(m.narrative!.issues.map((i) => i.code), ['unsupported-language']);
  assert.equal(m.outputs!.script, null);
  assert.ok(!existsSync(storyFiles(video).script) && !existsSync(storyFiles(video).scriptText));
  assert.equal(read(storyFiles(video).timeline).subtitles, null);
});
await test('same plan → same bytes; an unchanged file is not rewritten, a damaged one is repaired', async () => {
  const dirs = sandbox();
  const p = await plan(dirs, ITACHI);
  assert.deepEqual(buildStoryOutputs(p, null), buildStoryOutputs(await plan(dirs, ITACHI), null));
  assert.ok(!Object.values(buildStoryOutputs(p, null).contents).some((c) => /20\d\d-\d\d-\d\dT/.test(c)), 'no timestamps');
  const video = path.join(dirs.output, 'v.mp4');
  const first = writeStoryOutputs(dirs, p, video, null);
  const files = storyFiles(video);
  const mtime = statSync(files.script).mtimeMs;
  writeFileSync(files.timeline, 'broken');
  const second = writeStoryOutputs(dirs, p, video, null);
  assert.deepEqual(second.outputs, first.outputs);
  assert.equal(statSync(files.script).mtimeMs, mtime);
  assert.ok(read(files.timeline).scenes.length > 0);
});
await test('a failure leaves no partial file; a retry of an interrupted run reuses the verified MP4', async () => {
  const dirs = sandbox();
  await enqueueMany(dirs, [ITACHI], { now });
  const failed = await runBatch({
    dirs,
    now,
    createRenderer: renderer({
      async render(_p, out) {
        mkdirSync(path.dirname(out), { recursive: true });
        writeFileSync(out, 'half');
        writeFileSync(out.replace('.mp4', '.script.json'), '{}');
        throw new Error('crash');
      },
    }),
  });
  assert.equal(failed.failed.length, 1);
  assert.deepEqual(readdirSync(dirs.output), []);

  const box = sandbox();
  await enqueueMany(box, [ITACHI], { now });
  const queued = readFileSync(path.join(box.queue, readdirSync(box.queue)[0]), 'utf8');
  const name = readdirSync(box.queue)[0];
  renders = 0;
  await runBatch({ dirs: box, createRenderer: renderer(), now });
  const interrupt = () => {
    // Process killed after the manifest, before the state was saved.
    writeFileSync(path.join(box.queue, name), queued);
    rmSync(path.join(box.rendered, name), { force: true });
    const h = loadHistory(box);
    h.records['character-journey:naruto:itachi-uchiha@en'].renderStatus = 'rendering';
    saveHistory(box, h);
  };
  const manifestFile = path.join(box.output, `${STEM}.manifest.json`);
  const before = readFileSync(manifestFile, 'utf8');
  interrupt();
  const later = await runBatch({ dirs: box, createRenderer: renderer(), now: () => '2026-10-02T00:00:00.000Z' });
  assert.equal(later.rendered.length, 1, JSON.stringify(later));
  assert.equal(renders, 1, 'not rendered twice');
  assert.equal(readFileSync(manifestFile, 'utf8'), before);
  interrupt();
  writeFileSync(path.join(box.output, `${STEM}.mp4`), 'damaged');
  await runBatch({ dirs: box, createRenderer: renderer(), now });
  assert.equal(renders, 2, 'a damaged MP4 is rendered again');
  // Made by older drawing code → not reused.
  interrupt();
  const m = read(manifestFile);
  writeFileSync(manifestFile, JSON.stringify({ ...m, inputDigest: 'other' }));
  await runBatch({ dirs: box, createRenderer: renderer(), now });
  assert.equal(renders, 3);
});
await test('manifests written before the narration engine still work', async () => {
  const dirs = sandbox();
  await enqueueMany(dirs, [ITACHI], { now });
  const result = await runBatch({ dirs, createRenderer: renderer(), now });
  const file = path.join(dirs.output, `${STEM}.manifest.json`);
  const { versions: _v, narrative: _n, outputs: _o, inputDigest: _d, ...legacy } = read(file);
  writeFileSync(file, JSON.stringify(legacy));
  const summary = buildRunSummary(dirs, result, now());
  assert.deepEqual([summary.rendered[0].script, summary.rendered[0].timeline, summary.rendered[0].narrationStatus], [null, null, null]);
  assert.deepEqual(assembleArtifact(dirs, summary, path.join(dirs.cache, 'artifact')).missing, []);
});
await test('paths cannot leave the output or artifact folder', async () => {
  const dirs = sandbox();
  await enqueueMany(dirs, [ITACHI], { now });
  const result = await runBatch({ dirs, createRenderer: renderer(), now });
  const summary = buildRunSummary(dirs, result, now());
  summary.rendered[0].script = '../../escape.script.json';
  writeFileSync(path.join(dirs.output, 'escape.script.json'), 'x');
  const manifestFile = path.join(dirs.output, `${STEM}.manifest.json`);
  const m = read(manifestFile);
  m.outputs.script.sha256 = sha256('x');
  writeFileSync(manifestFile, JSON.stringify(m));
  assert.throws(() => assembleArtifact(dirs, summary, path.join(dirs.cache, 'artifact')), /escapes/);
  assert.ok(!existsSync(path.join(dirs.root, 'escape.script.json')));
  assert.throws(() => writeTextAtomic(dirs.output, 'x'));
  assert.ok(!readdirSync(dirs.root).some((f) => f.endsWith('.tmp')), 'no temp file left');
});
for (const r of roots) rmSync(r, { recursive: true, force: true });
