/** Cloud layer, files that travel: slow or broken connections, downloads that go on, files already here. No network. */
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { diagnose, fetchFiles, fetchPlan, type FetchItem } from '../cloud/fetch';
import { partialOf } from '../cloud/gcs';
import { FolderStore, IntegrityError, StoreError } from '../cloud/store';
import { sha256 } from '../pipeline/storyOutputs';
import { fakeBucket } from './cloudFixtures';
import { rejects, section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-transfer-'));
const bucket = await fakeBucket();
const { control, objects, seen, store } = bucket;
const video = Buffer.from(Uint8Array.from({ length: 3 * 1024 * 1024 }, (_, i) => i % 251));
const digest = sha256(video);
objects.set('r/video.mp4', { body: video, generation: 1 });
const file = path.join(temp, 'video.mp4');
const partial = partialOf(file, digest);
const calm = () => {
  control.fail = () => undefined;
  control.body = () => undefined;
  seen.length = 0;
};

section('cloud: files that travel');
await test('a cut connection goes on from the last byte, as many times as bytes keep coming', async () => {
  let cuts = 0;
  control.body = () => (++cuts <= 5 ? { after: 300_000, how: 'cut' } : undefined);
  const heard: number[] = [];
  assert.equal(await store.download('r/video.mp4', file, digest, (n) => heard.push(n)), true);
  assert.equal(sha256(readFileSync(file)), digest);
  assert.equal(cuts, 6);
  assert.ok(heard.every((n, i) => !i || n >= heard[i - 1]) && heard.at(-1) === video.length, 'progress never goes back');
  assert.equal(existsSync(partial), false);
  calm();
});
await test('silence is noticed; a slow file has no other limit; without a new byte it stops soon', async () => {
  rmSync(file);
  let first = true;
  control.body = () => (first ? ((first = false), { after: 1000, how: 'stall' }) : undefined);
  assert.equal(await store.download('r/video.mp4', file, digest), true);
  rmSync(file);
  seen.length = 0;
  control.fail = () => 503;
  await rejects(() => store.download('r/video.mp4', file, digest), /503 unavailable \(0 bytes are kept/, StoreError);
  assert.equal(seen.length, 3, 'three requests in all, not retries of retries');
  assert.equal(existsSync(file), false);
  calm();
});
await test('stopped and started again: only the missing bytes are asked for', async () => {
  let n = 0;
  control.body = () => (++n === 1 ? { after: 2_000_000, how: 'cut' } : { after: 0, how: 'cut' });
  // Il socket può perdere parte dei byte ancora nel buffer quando viene chiuso.
  // Verifichiamo il prefisso realmente persistito e la ripresa da quel byte,
  // non quanti byte il server ha tentato di scrivere prima del taglio.
  try {
    await rejects(() => store.download('r/video.mp4', file, digest), /the same command goes on from there/, StoreError);
  } finally {
    calm();
  }
  const persisted = readFileSync(partial);
  assert.ok(persisted.length > 0 && persisted.length <= 2_000_000, 'a nonempty partial prefix was saved');
  assert.deepEqual(persisted, video.subarray(0, persisted.length), 'the persisted bytes are the actual prefix');
  const heard: number[] = [];
  await store.download('r/video.mp4', file, digest, (b) => heard.push(b));
  assert.equal(heard[0], persisted.length);
  assert.equal(sha256(readFileSync(file)), digest);
  assert.equal(seen.length, 1);
});
await test('a damaged part starts again once; a store that holds another file is refused', async () => {
  calm();
  rmSync(file, { force: true });
  writeFileSync(partial, 'something else');
  await store.download('r/video.mp4', file, digest);
  assert.equal(sha256(readFileSync(file)), digest);
  rmSync(file);
  await rejects(() => store.download('r/video.mp4', file, '0'.repeat(64)), /unexpected SHA-256/, IntegrityError);
  assert.deepEqual(readdirSync(temp), [], 'nothing wrong is left behind');
  // Larger than the real file: the store has nothing after its last byte.
  writeFileSync(partial, Buffer.alloc(video.length + 10));
  await store.download('r/video.mp4', file, digest);
  assert.equal(sha256(readFileSync(file)), digest);
  rmSync(file);
});

const names = ['source/a.mp4', 'source/a.manifest.json', 'media/audio/voice.wav', 'media/reports/r.json', 'media/x.srt'];
const entries = Object.fromEntries(names.map((n, i) => {
  const body = Buffer.from(`${n} `.repeat(2000 * (i + 1)));
  objects.set(`base/${n}`, { body, generation: 1 });
  return [n, { sha256: sha256(body), bytes: body.length }];
}));
const out = path.join(temp, 'out');
const plan = (): FetchItem[] => fetchPlan(out, 'a', 'base', entries);
await test('fetch: several at a time, never more than asked, each file with its time and size', async () => {
  let running = 0;
  let most = 0;
  const watched = Object.create(store, { download: { value: async (...args: Parameters<typeof store.download>) => {
    most = Math.max(most, ++running);
    await new Promise((r) => setTimeout(r, 10));
    return store.download(...args).finally(() => running--);
  } } }) as typeof store;
  const lines: string[] = [];
  const got = await fetchFiles(watched, plan(), { parallel: 3, log: (l) => lines.push(l) });
  assert.deepEqual([got.length, got.some((f) => f.cached), most], [5, false, 3]);
  assert.ok(existsSync(path.join(out, 'media', 'a', 'audio', 'voice.wav')) && existsSync(path.join(out, 'a.mp4')));
  assert.equal(lines.filter((l) => /^✔ \S+: [\d.]+ KiB in [\d.]+s \(.+\/s\), SHA-256 checked$/.test(l)).length, 5, lines.join('\n'));
});
await test('fetch again: files already here are checked, not downloaded; a changed one is', async () => {
  seen.length = 0;
  assert.ok((await fetchFiles(store, plan(), { parallel: 4, log: () => undefined })).every((f) => f.cached));
  assert.deepEqual(seen, []);
  // Same size, other content: only the hash tells.
  const target = path.join(out, 'a.mp4');
  writeFileSync(target, Buffer.alloc(readFileSync(target).length));
  const again = await fetchFiles(store, plan(), { parallel: 4, log: () => undefined });
  assert.deepEqual(again.filter((f) => !f.cached).map((f) => f.name), ['base/source/a.mp4']);
});
await test('fetch stopped half way: complete files stay, old leftovers go, foreign files are not touched', async () => {
  rmSync(out, { recursive: true });
  control.fail = (req) => (req.url!.includes('voice.wav') ? 503 : undefined);
  await rejects(() => fetchFiles(store, plan(), { parallel: 1, log: () => undefined }), /2 of 5 files are complete: the same command goes on from here/, StoreError);
  calm();
  for (const junk of ['a.part-377.mp4', 'a.mp4.000000000000.partial', 'mine.txt', 'mine.000000000000.partial']) writeFileSync(path.join(out, junk), 'x');
  const lines: string[] = [];
  const got = await fetchFiles(store, plan(), { parallel: 2, log: (l) => lines.push(l) });
  assert.equal(got.filter((f) => f.cached).length, 2);
  assert.match(lines[0], /^2 unfinished files/);
  assert.deepEqual(readdirSync(out).sort(), ['a.manifest.json', 'a.mp4', 'media', 'mine.000000000000.partial', 'mine.txt']);
});
await test('diagnose: numbers only, no address and no identity; the file it used is thrown away', async () => {
  objects.set('base/result.json', { body: Buffer.from('{}'), generation: 1 });
  const lines: string[] = [];
  const there = path.join(temp, 'probe');
  mkdirSync(there);
  const result = await diagnose(store, { ...plan()[2], target: path.join(there, 'x') }, 'base/result.json', (l) => lines.push(l));
  assert.deepEqual([result.answersMs.length, result.bytes, readdirSync(there).length], [5, entries[names[2]].bytes, 0]);
  assert.doesNotMatch(lines.join('\n') + JSON.stringify(result), /http|authorization|bearer/i);
});
await test('a folder in place of the bucket behaves the same', async () => {
  const folder = new FolderStore(path.join(temp, 'folder'));
  await folder.write('base/source/a.mp4', 'video');
  const item = { name: 'base/source/a.mp4', target: path.join(temp, 'copy', 'a.mp4'), sha256: sha256('video'), bytes: 5 };
  for (const cached of [false, true]) assert.equal((await fetchFiles(folder, [item], { parallel: 1, log: () => undefined }))[0].cached, cached);
});
bucket.close();
rmSync(temp, { recursive: true, force: true });
