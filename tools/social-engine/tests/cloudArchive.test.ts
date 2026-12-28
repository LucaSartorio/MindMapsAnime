/** Cloud layer, copies kept on Google Drive: once each, checked, tried again; never a reason to touch a video. No network. */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ARCHIVE_LIMITS, archiveItem, enqueue, enqueueFile, runArchive, waiting, type ArchiveItem, type NewItem } from '../cloud/archive';
import { Drive, DriveError, driveIdentity } from '../cloud/drive';
import { TemporaryError } from '../cloud/errors';
import { FolderStore } from '../cloud/store';
import { sha256 } from '../pipeline/storyOutputs';
import { fakeDrive } from './cloudFixtures';
import { rejects, section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-archive-test-'));
const drive = await fakeDrive();
const { control, files, seen } = drive;
const ID = 'character-journey:naruto:itachi-uchiha@en';
let time = Date.parse('2026-12-28T10:00:00Z');
const world = async () => {
  files.clear();
  control.fail = () => undefined;
  control.damage = false;
  const store = new FolderStore(mkdtempSync(path.join(temp, 's-')));
  const lines: string[] = [];
  const add = async (body: string, more: Partial<NewItem> = {}): Promise<ArchiveItem> => {
    const name = `shadow/renders/x/${sha256(body).slice(0, 8)}.mp4`;
    await store.write(name, body);
    const item = archiveItem({ kind: 'video', area: 'production', subject: ID, date: '2026-12-28', source: name, sha256: sha256(body), bytes: body.length, now: new Date(time), ...more });
    await enqueue(store, item);
    return item;
  };
  const run = () => runArchive({ store, drive: drive.client(), owner: 'test', log: (l) => lines.push(l), now: () => new Date(time), pause: async () => undefined });
  const state = async (id: string) => JSON.parse((await store.read(`archive/done/${id}.json`) ?? await store.read(`archive/pending/${id}.json`))!.text) as ArchiveItem;
  return { store, lines, add, run, state };
};

section('cloud: copies on Google Drive');
await test('each file goes in the folder of its month and kind, checked, with its address kept', async () => {
  const w = await world();
  const video = await w.add('video');
  await w.add('subtitled', { kind: 'subtitled' });
  await w.add('trial', { area: 'test' });
  const report = await w.run();
  assert.deepEqual([report.archived, report.failed, report.needsPerson], [3, 0, null]);
  assert.deepEqual(drive.stored(), [
    'AniMapVerse Social/2026-12/Reels with subtitles (not distributed)/2026-12-28_naruto_itachi-uchiha_character-journey_en.subtitled.mp4',
    'AniMapVerse Social/2026-12/Reels/2026-12-28_naruto_itachi-uchiha_character-journey_en.mp4',
    'AniMapVerse Social/Test/2026-12/Reels/2026-12-28_naruto_itachi-uchiha_character-journey_en.mp4',
  ]);
  const kept = (await w.state(video.id)).drive!;
  assert.match(kept.url!, /^https:\/\/drive\.google\.com\//);
  assert.deepEqual([files.get(kept.fileId)!.sha256Checksum, Boolean(kept.md5), (await waiting(w.store)).total], [sha256('video'), true, 0]);
  assert.equal((await w.store.list('archive/reports/')).length, 1);
});
await test('again, or asked again: nothing is uploaded twice, folders neither', async () => {
  const w = await world();
  await w.add('video');
  await w.run();
  const before = files.size;
  assert.equal(await enqueue(w.store, archiveItem({ kind: 'video', area: 'production', subject: ID, date: '2026-12-29', source: 'a/b.mp4', sha256: sha256('video'), bytes: 5 })), false, 'same video, other day');
  await w.run();
  assert.equal(files.size, before);
  // Another version of the same video is another item.
  await w.add('video, second version');
  await w.run();
  assert.equal(drive.stored().length, 2);
  assert.equal([...files.values()].filter((f) => f.name === 'Reels').length, 1);
});
await test('stopped after the upload and before writing it down: found again, not copied again', async () => {
  const w = await world();
  const item = await w.add('video');
  const { write } = w.store;
  w.store.write = async (name, ...rest) => {
    if (name.startsWith('archive/done/')) throw new Error('machine lost');
    return write.call(w.store, name, ...rest);
  };
  assert.equal((await w.run()).failed, 1);
  w.store.write = write;
  time += ARCHIVE_LIMITS.firstPauseMs;
  assert.deepEqual((({ archived, existing }) => [archived, existing])(await w.run()), [0, 1]);
  assert.equal(drive.stored().length, 1);
  assert.equal((await w.state(item.id)).drive!.existing, true);
});
await test('in Drive but never written down, whatever fails: every record, then the removal, then the pause itself', async () => {
  const w = await world();
  const item = await w.add('video');
  const { write, remove } = w.store;
  const broken = (what: string) => async () => { throw new Error(`${what}: storage does not answer`); };
  // From the moment the upload is done nothing can be saved, not even the failure.
  w.store.write = async (name, ...rest) => (drive.stored().length && !name.includes('lock') ? broken('write')() : write.call(w.store, name, ...rest));
  for (let i = 0; i < 3; i++) assert.equal((await w.run()).archived, 0);
  assert.equal(drive.stored().length, 1);
  assert.equal((await w.state(item.id)).attempts, 0, 'the failure could not be saved either');
  // Written down, but the waiting record stays: it is finished again without an upload.
  w.store.write = write;
  w.store.remove = async (name, ...rest) => (name.startsWith('archive/pending/') ? broken('remove')() : remove.call(w.store, name, ...rest));
  await w.run();
  w.store.remove = remove;
  time += ARCHIVE_LIMITS.longestPauseMs;
  assert.equal((await w.run()).existing, 1);
  assert.deepEqual([drive.stored().length, (await waiting(w.store)).total, seen.filter((s) => s.startsWith('POST /upload/')).length >= 1], [1, 0, true]);
  assert.equal((await w.state(item.id)).drive!.fileId, [...files.values()].find((f) => f.body)!.id);
});
await test('two runs that upload the same item at the same moment: one file', async () => {
  const w = await world();
  const item = await w.add('video');
  const file = path.join(temp, 'same.mp4');
  writeFileSync(file, 'video');
  const put = () => drive.client().put({ itemId: item.id, name: item.name, mimeType: item.mimeType, file, sha256: item.sha256, folder: ['Test'] }, 'id-same');
  await put();
  files.get('id-same')!.appProperties.animapverse = 'not indexed yet';
  assert.equal((await put()).file.id, 'id-same');
  assert.equal(drive.stored().length, 1);
});
await test('deleted by the owner before it was written down: made again with a new id, not refused for ever', async () => {
  const w = await world();
  const item = await w.add('video');
  const { write } = w.store;
  w.store.write = async (name, ...rest) => (name.startsWith('archive/done/') ? Promise.reject(new Error('lost')) : write.call(w.store, name, ...rest));
  await w.run();
  w.store.write = write;
  const first = [...files.values()].find((f) => f.body)!;
  first.trashed = true;
  time += ARCHIVE_LIMITS.longestPauseMs;
  assert.match((await w.run()).items[0].error!, /was deleted/);
  time += ARCHIVE_LIMITS.longestPauseMs;
  assert.equal((await w.run()).archived, 1);
  assert.notEqual((await w.state(item.id)).drive!.fileId, first.id);
});
await test('answers lost at every step: one file, one folder of each', async () => {
  const w = await world();
  await w.add('video');
  const lost = new Set<string>();
  control.fail = (req) => {
    const key = `${req.method} ${req.url!.split('?')[0]}`;
    if (req.method === 'GET' || lost.has(key)) return undefined;
    lost.add(key);
    return 'after';
  };
  const report = await w.run();
  assert.equal(report.failed, 0, w.lines.join('\n'));
  assert.ok(lost.size >= 3);
  assert.deepEqual([drive.stored().length, files.size], [1, 4]);
});
await test('Drive out of order: the item waits longer each time, then a person; the video stays as it is', async () => {
  const w = await world();
  const item = await w.add('video');
  control.fail = () => ({ status: 503 });
  const waits: number[] = [];
  for (let i = 0; i < ARCHIVE_LIMITS.attempts; i++) {
    assert.equal((await w.run()).failed, 1);
    const { notBefore } = await w.state(item.id);
    waits.push((Date.parse(notBefore!) - time) / 60_000);
    assert.equal((await w.run()).items.length, 0, 'not before its time');
    time = Date.parse(notBefore!);
  }
  assert.deepEqual([waits[0], waits[1], waits.at(-1)], [15, 30, 1440]);
  const left = await waiting(w.store, new Date(time));
  assert.deepEqual([left.total, left.due, left.stuck.length], [1, 0, 1]);
  assert.equal((await w.store.read(item.source))!.text, 'video');
});
await test('"slower, please" is waited for; "no" and "full" need a person and use up no attempt', async () => {
  const w = await world();
  const item = await w.add('video');
  await w.add('another');
  let slow = 0;
  control.fail = () => (slow++ < 2 ? { status: 403, reason: 'userRateLimitExceeded' } : undefined);
  assert.equal((await w.run()).archived, 2);
  const x = await world();
  const second = await x.add('video');
  await x.add('another');
  for (const [reason, text] of [['storageQuotaExceeded', /no space left/], ['insufficientFilePermissions', /refused/]] as const) {
    control.fail = () => ({ status: 403, reason });
    const report = await x.run();
    assert.match(report.needsPerson!, text);
    assert.equal(report.items.length, 1, 'the next ones would only fail the same way');
  }
  assert.equal((await x.state(second.id)).attempts, 0);
  assert.equal((await w.state(item.id)).attempts, 0);
});
await test('a different file in Drive, or one that left the store, is never taken for the copy', async () => {
  const w = await world();
  const item = await w.add('video');
  control.damage = true;
  assert.match((await w.run()).items[0].error!, /holds a different file/);
  assert.equal((await w.state(item.id)).drive, null);
  const x = await world();
  const gone = await x.add('video');
  await x.store.remove(gone.source);
  assert.match((await x.run()).items[0].error!, /no longer in the store/);
});
await test('covers, image posts and receipts made elsewhere are kept too, whatever their name', async () => {
  const w = await world();
  const image = path.join(temp, "strange 'name'.JPG");
  writeFileSync(image, 'image');
  for (let i = 0; i < 2; i++) await enqueueFile(w.store, image, { kind: 'post', area: 'production', subject: '2026-12-28', date: '2026-12-28' });
  await enqueueFile(w.store, image, { kind: 'cover', area: 'production', subject: ID, date: '2026-12-28' });
  await w.run();
  assert.deepEqual(drive.stored(), ['AniMapVerse Social/2026-12/Covers/2026-12-28_naruto_itachi-uchiha_character-journey_en.cover.jpg', 'AniMapVerse Social/2026-12/Image posts/2026-12-28_image-post.jpg']);
});
await test('one run at a time', async () => {
  const w = await world();
  await w.add('video');
  await w.store.write('archive/lock.json', JSON.stringify({ owner: 'other', attempt: 0, expiresAt: new Date(Date.now() + 300_000).toISOString() }));
  let turns = 0;
  const alive = runArchive({ store: w.store, drive: drive.client(), owner: 'second', log: () => undefined, pause: async () => void (await w.store.write('archive/lock.json', JSON.stringify({ owner: 'other', attempt: 0, turn: ++turns, expiresAt: new Date(Date.now() + 300_000).toISOString() }))) });
  await rejects(() => alive, /other is working/, TemporaryError);
  assert.equal(drive.stored().length, 0);
});
await test('credentials: missing or damaged is said clearly, and no part of them is ever in a message', async () => {
  const file = path.join(temp, 'credentials.json');
  await rejects(() => driveIdentity({})(), /not connected/, DriveError);
  for (const text of ['{"client_secret":"SECRET"', '{"client_id":"a","client_secret":"SECRET"}']) {
    writeFileSync(file, text);
    await rejects(async () => {
      try {
        await driveIdentity({ SOCIAL_DRIVE_CREDENTIALS: file })();
      } catch (err) {
        assert.doesNotMatch((err as Error).message, /SECRET/);
        throw err;
      }
    }, /connect Drive again/, DriveError);
  }
  assert.ok(seen.every((s) => !/token|secret/i.test(s)));
});
await test('no permission: a person is told at the first request, and no attempt is used up', async () => {
  const w = await world();
  const item = await w.add('video');
  const warnings: string[] = [];
  const client = new Drive({ authorize: driveIdentity({}), log: (l) => warnings.push(l), pause: async () => undefined });
  const report = await runArchive({ store: w.store, drive: client, owner: 'x', log: () => undefined, pause: async () => undefined });
  assert.match(report.needsPerson!, /not connected/);
  assert.deepEqual([warnings, (await w.state(item.id)).attempts], [[], 0]);
});
drive.close();
rmSync(temp, { recursive: true, force: true });
assert.ok(!existsSync(temp));
