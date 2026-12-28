/**
 * social:media:test — the whole voice & subtitle engine on a real MP4 with real FFmpeg (needs ffmpeg with libass and
 * libx264; slower than social:validate, so not part of it). The voice is a test tone; with `--voice` one more run uses
 * the installed Kokoro model (`npm run social:media -- setup`).
 */
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { mediaSettings } from '../media/config';
import { fileSha256 } from '../media/files';
import { BlockedError, MEDIA_FILES, runMedia, type MediaOptions } from '../media/pipeline';
import { probeMedia, streamHash } from '../media/probe';
import { ProcessError, run } from '../media/process';
import { SourceError } from '../media/source';
import { checkNarrated, checkSubtitled } from '../media/validate';
import { loadSource } from '../media/source';
import { placeLines } from '../media/audio';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { pipelineDirs } from '../pipeline/dirs';
import { report, section, test } from './harness';
import { cleanSandboxes, fakeVoice, MIKASA, rendered, sandbox } from './mediaFixtures';

const dirs = sandbox();
const settings = { ...mediaSettings(pipelineDirs().cache), timeoutMs: 120_000 };
const ff = (args: string[]) => run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-y', ...args], settings);
/** A moving picture: a lost, repeated or shifted frame is visible. */
const draw = async (p: { resolved: { story: { totalFrames: number } } }, out: string) => {
  const frames = p.resolved.story.totalFrames;
  mkdirSync(path.dirname(out), { recursive: true });
  await ff(['-f', 'lavfi', '-i', `color=c=0x1b2d3f:s=1080x1920:r=30,drawbox=x=100:y=400:w=300:h=900:color=0x607890:t=fill`, '-f', 'lavfi', '-i', 'color=c=white:s=160x160:r=30', '-filter_complex', "[0][1]overlay=x='mod(n*24,900)':y='300+mod(n*7,1100)'", '-frames:v', String(frames), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '20', '-pix_fmt', 'yuv420p', out]);
  return { width: 1080, height: 1920, fps: 30, durationInFrames: frames };
};
const files = await rendered(dirs, MIKASA, draw);
const originalSha = fileSha256(files.video);
const voice = fakeVoice();
const base: MediaOptions = { outRoot: path.join(dirs.output, 'media'), cacheDir: path.join(dirs.cache, 'media'), settings, startVoice: voice.start };
const dir = path.join(base.outRoot, files.stem);
const at = (name: string) => path.join(dir, name);
const json = (name: string) => JSON.parse(readFileSync(at(name), 'utf8')) as Record<string, any>;
const ran = (r: Awaited<ReturnType<typeof runMedia>>) => r.stages.filter((s) => !s.cached).map((s) => s.stage);

section('media engine, end to end');
let narratedSha = '';
await test('voice, both videos, subtitles, reports: valid, and the source is untouched', async () => {
  const r = await runMedia(files, base);
  assert.deepEqual([...r.checks.narrated, ...r.checks.subtitled].filter((c) => !c.ok), []);
  assert.equal(r.status, 'SUCCESS');
  for (const f of Object.values(MEDIA_FILES)) assert.ok(existsSync(at(f)), f);
  assert.equal(fileSha256(files.video), originalSha);
  assert.equal(await streamHash(files.video, 'v', settings), await streamHash(at(MEDIA_FILES.narrated), 'v', settings));
  narratedSha = fileSha256(at(MEDIA_FILES.narrated));
  const manifest = json(MEDIA_FILES.manifest);
  const verdict = json(MEDIA_FILES.report);
  assert.equal(manifest.source.sha256, originalSha);
  for (const d of [manifest.derivatives.narrated, manifest.derivatives.subtitled]) assert.equal(d.sha256, fileSha256(at(d.file)));
  assert.equal(manifest.validation.report.sha256, fileSha256(at(MEDIA_FILES.report)));
  assert.deepEqual([verdict.status, verdict.sourceSha256], ['SUCCESS', originalSha]);
  assert.deepEqual([verdict.derivatives.narrated.distributionEnabled, verdict.derivatives.subtitled.distributionEnabled], [true, false]);
  const aligned = json(MEDIA_FILES.timeline);
  assert.equal(aligned.subtitles.status, 'aligned');
  assert.equal(aligned.subtitles.timingSource, 'tts');
  assert.deepEqual(aligned.subtitles.hiddenUntil, JSON.parse(readFileSync(files.timeline, 'utf8')).subtitles.hiddenUntil);
  assert.ok(aligned.subtitles.segments.every((s: any) => s.sentences.every((x: any) => x.words.every((w: any) => w.endMs > w.startMs))));
  assert.equal(JSON.parse(readFileSync(files.timeline, 'utf8')).subtitles.status, 'awaiting-audio', 'the source timeline is not rewritten');
  assert.ok(!existsSync(at('work')));
});
await test('the same command again does nothing; a lost or damaged file is made again, identical', async () => {
  assert.deepEqual(ran(await runMedia(files, base)), []);
  assert.equal(voice.starts(), 1);
  assert.equal((await runMedia(files, { ...base, until: 'voice' })).status, 'PARTIAL');
  assert.ok(existsSync(at(MEDIA_FILES.report)) && existsSync(at(MEDIA_FILES.manifest)), 'a stage with nothing to do keeps the reports');
  writeFileSync(at(MEDIA_FILES.narrated), 'damaged');
  rmSync(at(MEDIA_FILES.srt));
  const r = await runMedia(files, base);
  assert.deepEqual(ran(r), ['narrated', 'subtitles']);
  assert.equal(r.status, 'SUCCESS');
  assert.equal(fileSha256(at(MEDIA_FILES.narrated)), narratedSha);
});
await test('a stage at a time gives the same files as one run', async () => {
  const outRoot = path.join(dirs.output, 'steps');
  for (const until of ['voice', 'audio', 'narrated'] as const) assert.deepEqual(ran(await runMedia(files, { ...base, outRoot, until })), [until]);
  assert.equal(fileSha256(path.join(outRoot, files.stem, MEDIA_FILES.narrated)), narratedSha);
  assert.ok(!existsSync(path.join(outRoot, files.stem, MEDIA_FILES.report)), 'no verdict before the validation');
});
await test('validation refuses the wrong picture, late audio and missing subtitles', async () => {
  const source = loadSource(files);
  const cues = json(MEDIA_FILES.cues);
  const { readWav } = await import('../media/audio');
  const track = placeLines(new Map(cues.cues.map((c: any) => [c.id, readWav(at(c.file))])), cues.cues, cues.durationSeconds);
  const workDir = path.join(dirs.root, 'work');
  mkdirSync(workDir, { recursive: true });
  const expected = { source, original: await probeMedia(files.video, settings), voice: track, settings, workDir };
  const failed = (checks: { id: string; ok: boolean }[]) => checks.filter((c) => !c.ok).map((c) => c.id);
  const bad = path.join(workDir, 'bad.mp4');
  // Voice 200 ms late.
  await ff(['-i', files.video, '-i', at(MEDIA_FILES.voice), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'adelay=200:all=1,atrim=end=' + cues.durationSeconds, '-c:a', 'aac', '-b:a', '192k', bad]);
  assert.deepEqual(failed(await checkNarrated(bad, expected)).sort(), ['audio-sync', 'container']);
  // No subtitles, one frame repeated at the start (every following one is shifted), re-encoded video.
  await ff(['-i', at(MEDIA_FILES.narrated), '-vf', 'tpad=start=1:start_mode=clone', '-frames:v', String(expected.original.video!.frames), '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '20', '-c:a', 'copy', '-movflags', '+faststart', bad]);
  assert.ok(failed(await checkNarrated(bad, expected)).includes('video-stream-identical'));
  const words = json(MEDIA_FILES.words);
  const placed = words.panels.map((p: any) => ({ segmentId: p.segmentId, start: p.start, end: p.end, y: p.centreY, height: 100, width: 400, lines: p.lines.map((l: string) => l.split(' ').map((text) => ({ text, start: p.start, end: p.end }))) }));
  const wrong = failed(await checkSubtitled(bad, at(MEDIA_FILES.narrated), placed, expected));
  assert.ok(wrong.includes('picture-outside-subtitles') && wrong.includes('subtitles-visible'), wrong.join());
});
await test('a video that is not what its manifest says, or already has sound, is refused', async () => {
  const other = sandbox();
  const muted = await rendered(other, MIKASA, async (p, out) => {
    await draw(p, `${out}.v.mp4`);
    await ff(['-i', `${out}.v.mp4`, '-f', 'lavfi', '-i', 'anullsrc', '-shortest', '-c:v', 'copy', '-c:a', 'aac', out]);
    return { width: 1080, height: 1920, fps: 30, durationInFrames: p.resolved.story.totalFrames };
  });
  await assert.rejects(() => runMedia(muted, base), (e: unknown) => e instanceof SourceError && /has-audio/.test(e.message));
});
await test('a voice that does not fit: no video, the reason, exit code 4 territory', async () => {
  const outRoot = path.join(dirs.output, 'slow');
  await assert.rejects(() => runMedia(files, { ...base, outRoot, cacheDir: path.join(dirs.cache, 'slow'), startVoice: fakeVoice({ speed: 1.9 }).start }), (e: unknown) => e instanceof BlockedError || (e as Error).message.includes('estimated'));
  assert.ok(!existsSync(path.join(outRoot, files.stem, 'derivatives')));
  // The same on top of a finished video: nothing of the old version is left to be taken for the new one.
  const cacheDir = path.join(dirs.cache, 'steps'); // no cached line: everything is said again
  const steps = path.join(dirs.output, 'steps');
  assert.equal((await runMedia(files, { ...base, outRoot: steps, cacheDir })).status, 'SUCCESS');
  const state = path.join(steps, files.stem, 'reports/stages.json');
  const doc = JSON.parse(readFileSync(state, 'utf8'));
  doc.voice.key = 'older';
  writeFileSync(state, JSON.stringify(doc));
  await assert.rejects(() => runMedia(files, { ...base, outRoot: steps, cacheDir, startVoice: fakeVoice({ speed: 1.9 }).start }));
  for (const f of [MEDIA_FILES.narrated, MEDIA_FILES.final, MEDIA_FILES.report, MEDIA_FILES.manifest]) assert.ok(!existsSync(path.join(steps, files.stem, f)), f);
});
await test('words that cannot be aligned block the subtitles only', async () => {
  const r = await runMedia(files, { ...base, outRoot: path.join(dirs.output, 'scrambled'), cacheDir: path.join(dirs.cache, 'scrambled'), startVoice: fakeVoice({ scramble: true }).start });
  assert.equal(r.status, 'FAILED');
  assert.ok(r.checks.narrated.every((c) => c.ok));
  assert.match(r.checks.subtitled[0].detail, /hook: .*phonemes do not match/);
  const partial = await runMedia(files, { ...base, outRoot: path.join(dirs.output, 'scrambled'), cacheDir: path.join(dirs.cache, 'scrambled'), until: 'final', startVoice: fakeVoice({ scramble: true }).start });
  assert.equal(partial.status, 'FAILED', 'also when only the subtitled video was asked for');
  assert.ok(existsSync(path.join(r.dir, MEDIA_FILES.narrated)) && !existsSync(path.join(r.dir, MEDIA_FILES.final)));
});
await test('external programs: time limit, missing program, error text', async () => {
  await assert.rejects(() => run('sleep', ['5'], { timeoutMs: 100 }), /no result after 0.1s/);
  await assert.rejects(() => run('no-such-program', [], { timeoutMs: 100 }), ProcessError);
  await assert.rejects(() => ff(['-i', '/nowhere.mp4', '-f', 'null', '-']), /No such file/);
});

const cli = (...args: string[]) =>
  spawnSync(process.execPath, ['--import', 'tsx', path.join(ENGINE_DIR, 'cli', 'media.ts'), ...args], { cwd: REPO_ROOT, encoding: 'utf8', env: { ...process.env, SOCIAL_PIPELINE_ROOT: dirs.root, TSX_TSCONFIG_PATH: path.join(ENGINE_DIR, 'tsconfig.json'), SOCIAL_MEDIA_MODEL_DIR: path.join(dirs.root, 'no-model') } });
await test('CLI: exit codes, dry run that writes nothing, resume from finished stages without the model', async () => {
  const id = loadSource(files).manifest.renderId;
  assert.equal(cli('--help').status, 0);
  assert.equal(cli('run').status, 2);
  assert.equal(cli('run', '--render-id', id, '--nope').status, 2);
  assert.equal(cli('dance', '--all').status, 2);
  assert.equal(cli('run', '--render-id', 'guess-character:x:y@en').status, 3);
  const fresh = path.join(dirs.root, 'dry');
  const dry = cli('run', '--all', '--dry-run', '--out', fresh);
  assert.equal(dry.status, 0, dry.stderr);
  assert.match(dry.stdout, /input valid: 9 lines/);
  assert.ok(!existsSync(fresh));
  const resumed = cli('run', '--render-id', id);
  assert.equal(resumed.status, 0, resumed.stderr);
  assert.match(resumed.stdout, /SUCCESS/);
  // Interrupted: the finished stages stay, the lock does not.
  const slow = path.join(dirs.root, 'slow-ffprobe');
  writeFileSync(slow, '#!/bin/sh\nexec sleep 20\n', { mode: 0o755 });
  const child = spawn(process.execPath, ['--import', 'tsx', path.join(ENGINE_DIR, 'cli', 'media.ts'), 'run', '--render-id', id], { cwd: REPO_ROOT, stdio: 'ignore', env: { ...process.env, SOCIAL_PIPELINE_ROOT: dirs.root, TSX_TSCONFIG_PATH: path.join(ENGINE_DIR, 'tsconfig.json'), SOCIAL_MEDIA_FFPROBE: slow } });
  const lock = path.join(dirs.cache, 'media', 'locks', `${files.stem}.lock`);
  for (let i = 0; i < 200 && !existsSync(lock); i++) await new Promise((r) => setTimeout(r, 50));
  assert.ok(existsSync(lock));
  child.kill('SIGTERM');
  assert.equal(await new Promise((r) => child.once('close', r)), 143);
  assert.ok(!existsSync(lock), 'the lock is released');
  const missing = cli('voice', '--render-id', id, '--fresh');
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /setup/);
});

if (process.argv.includes('--voice')) {
  await test('Kokoro: real voice, real word times, same result twice', async () => {
    const options = { ...base, outRoot: path.join(dirs.output, 'kokoro'), startVoice: undefined };
    const first = await runMedia(files, { ...options, cacheDir: path.join(dirs.cache, 'k1') });
    assert.equal(first.status, 'SUCCESS', JSON.stringify(first.checks));
    const soundtrack = fileSha256(path.join(first.dir, MEDIA_FILES.voice));
    copyFileSync(path.join(first.dir, MEDIA_FILES.words), path.join(dirs.root, 'words.json'));
    const second = await runMedia(files, { ...options, fresh: true, cacheDir: path.join(dirs.cache, 'k2') });
    assert.equal(fileSha256(path.join(second.dir, MEDIA_FILES.voice)), soundtrack);
    assert.equal(fileSha256(path.join(second.dir, MEDIA_FILES.words)), fileSha256(path.join(dirs.root, 'words.json')));
  });
}
await test('nothing unfinished is left behind', () => {
  assert.deepEqual((readdirSync(dirs.root, { recursive: true }) as string[]).filter((f) => /\.part-|\.tmp$|\.lock$|(^|\/)work$/.test(f) && !f.startsWith('work')), []);
});
cleanSandboxes();
report();
