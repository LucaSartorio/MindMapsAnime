/** Cloud layer, what is deleted from the bucket: only videos that are safe elsewhere. Every doubt keeps them. No network. */
import assert from 'node:assert/strict';
import { readFileSync, utimesSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { archiveItem, enqueue, type ArchiveItem } from '../cloud/archive';
import { cleanup } from '../cloud/cleanup';
import { FolderStore } from '../cloud/store';
import { PLATFORMS, type History } from '../pipeline/history';
import { pipelineDirs } from '../pipeline/dirs';
import { sha256 } from '../pipeline/storyOutputs';
import { section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-cleanup-'));
const NOW = new Date();
const ID = 'character-journey:naruto:itachi-uchiha@en';
const FOLDER = 'shadow/renders/naruto_itachi/abc';
const daysAgo = (n: number) => new Date(NOW.getTime() - n * 86_400_000);
type Setup = { age?: number; archivedDaysAgo?: number | null; subtitled?: 'SUCCESS' | 'PASS' | 'FAILED' | 'FAIL' | 'UNKNOWN'; subtitledArchived?: boolean; result?: boolean; derivatives?: boolean; folder?: string };
const world = async () => {
  const root = mkdtempSync(path.join(temp, 'w-'));
  const store = new FolderStore(root);
  const put = async (name: string, text: string, age: number) => {
    await store.write(name, text);
    utimesSync(path.join(root, name), daysAgo(age), daysAgo(age));
  };
  const archived = async (item: ArchiveItem, days: number) => store.write(`archive/done/${item.id}.json`, JSON.stringify({ ...item, drive: { fileId: 'f', folderId: 'd', url: null, md5: null, archivedAt: daysAgo(days).toISOString(), seconds: 1, existing: false } }));
  const item = (kind: 'video' | 'subtitled', folder = FOLDER) => archiveItem({ kind, area: 'test', subject: ID, date: '2027-01-01', source: `${folder}/media/derivatives/${kind}.mp4`, sha256: sha256(kind), bytes: 5 });
  const video = async ({ age = 45, archivedDaysAgo = 40, subtitled = 'SUCCESS', subtitledArchived = true, result = true, derivatives = true, folder = FOLDER }: Setup = {}) => {
    await put(`${folder}/source/a.mp4`, 'source', age);
    await put(`${folder}/state.json`, '{}', age);
    if (derivatives) for (const k of ['video', 'subtitled']) await put(`${folder}/media/derivatives/${k}.mp4`, k, age);
    if (result) await put(`${folder}/result.json`, JSON.stringify({ contract: 'cloud-result/1', renderId: ID, derivatives: { narrated: { sha256: sha256('video'), status: 'SUCCESS' }, subtitled: { sha256: sha256('subtitled'), status: subtitled } } }), age);
    if (archivedDaysAgo !== null) {
      await archived(item('video'), archivedDaysAgo);
      if (subtitledArchived) await archived(item('subtitled'), archivedDaysAgo);
    }
  };
  const slot = async (status: string, publishable?: boolean, folder = FOLDER) => {
    await store.write('orchestration/shadow/2027-01-01-morning.json', JSON.stringify({ slot: '2027-01-01-morning', mode: 'shadow', status, renderId: ID, results: folder }));
    if (publishable !== undefined) await store.write('handoff/shadow/2027-01-01-morning.json', JSON.stringify({ publishable }));
  };
  const run = (history: Partial<History> = {}, dryRun = false) => cleanup({ store, history: { schemaVersion: 1, records: {}, ...history } as History, now: NOW, log: () => undefined, dryRun });
  const left = async () => (await store.list('shadow/renders/')).length;
  return { root, store, put, item, archived, video, slot, run, left };
};
const real = JSON.parse(readFileSync(pipelineDirs().historyFile, 'utf8')) as { records: Record<string, { platforms: { platform: string }[] }> };
const sample = Object.values(real.records).find((r) => r.platforms.length === PLATFORMS.length)!;
const history = (status: (i: number) => string) => ({ records: { [ID]: { ...sample, renderId: ID, platforms: sample.platforms.map((p, i) => ({ ...p, status: status(i) })) } } }) as unknown as Partial<History>;

section('cloud: what is deleted from the bucket');
await test('in Drive, checked, a month old, a test never meant for the public: the whole folder goes, nothing else', async () => {
  const w = await world();
  await w.video();
  await w.slot('ready', false);
  await w.put('shadow/renders/other/x/source/a.mp4', 'recent', 0);
  const report = await w.run();
  assert.deepEqual(report.deleted.map((d) => [d.folder, d.files]), [[FOLDER, 5]]);
  assert.deepEqual((await w.store.list('')).map((o) => o.name.split('/').slice(0, 3).join('/')), [...Array(2)].map((_, i) => (i ? 'archive/done/video' : 'archive/done/subtitled')).map((p) => `${p}-${w.item(p.endsWith('video') ? 'video' : 'subtitled').id.split('-')[1]}.json`).concat(['handoff/shadow/2027-01-01-morning.json', 'orchestration/shadow/2027-01-01-morning.json', 'shadow/renders/other']));
  assert.deepEqual((await w.run()).deleted, []);
});
await test('a validated video stays, however old, until it is archived AND, if it is for the public, published everywhere', async () => {
  const cases: [string, RegExp, (w: Awaited<ReturnType<typeof world>>) => Promise<unknown>, Partial<History>?][] = [
    ['never archived', /^not in Drive/, (w) => w.video({ age: 400, archivedDaysAgo: null })],
    ['still waiting', /waits for the archive/, async (w) => { await w.video({ age: 400, archivedDaysAgo: null }); await enqueue(w.store, w.item('video')); }],
    ['waiting, and its result was withdrawn', /waits for the archive/, async (w) => { await w.video({ result: false, archivedDaysAgo: null }); await enqueue(w.store, w.item('video')); }],
    ['archived yesterday', /^not in Drive/, (w) => w.video({ archivedDaysAgo: 1 })],
    ['one version missing', /subtitles is not in Drive/, (w) => w.video({ subtitledArchived: false })],
    ['legacy successful version missing', /subtitles is not in Drive/, (w) => w.video({ subtitled: 'PASS', subtitledArchived: false })],
    ['unknown subtitle status', /status of the version with subtitles is unknown/, (w) => w.video({ subtitled: 'UNKNOWN', subtitledArchived: false })],
    ['another content in Drive', /^not in Drive/, async (w) => { await w.video({ archivedDaysAgo: null }); await w.archived({ ...w.item('video'), sha256: 'f'.repeat(64) }, 40); }],
    ['for the public, no receipts', /not published/, async (w) => { await w.video(); await w.slot('ready', true); }],
    ['for the public, only scheduled', /not published/, async (w) => { await w.video(); await w.slot('scheduled', true); }, history(() => 'scheduled')],
    ['for the public, one platform missing', /not published/, async (w) => { await w.video(); await w.slot('scheduled', true); }, history((i) => (i ? 'published' : 'failed'))],
    ['hand-off lost', /not published/, async (w) => { await w.video(); await w.slot('ready'); }],
    ['a slot at work', /still working/, async (w) => { await w.video(); await w.slot('rendered'); }],
    ['finished videos without a result', /person must look/, (w) => w.video({ result: false })],
  ];
  for (const [name, why, prepare, h] of cases) {
    const w = await world();
    await prepare(w);
    const before = await w.left();
    const report = await w.run(h);
    assert.deepEqual([report.deleted.length, report.kept.length, await w.left()], [0, 1, before], name);
    assert.match(report.kept[0].why, why, name);
  }
  const w = await world();
  await w.video();
  await w.slot('published', true);
  assert.equal((await w.run(history(() => 'published'))).deleted.length, 1);
});
await test('a version that did not pass its checks does not keep the folder; an attempt abandoned for a month goes', async () => {
  const w = await world();
  await w.video({ subtitled: 'FAILED', subtitledArchived: false });
  await w.video({ folder: 'benchmark/renders/a/b', result: false, derivatives: false, archivedDaysAgo: null });
  assert.equal((await w.run()).deleted.length, 2);
});
await test('recent or in use: not touched; tried without doing: nothing deleted', async () => {
  const w = await world();
  await w.video({ age: 29 });
  assert.deepEqual((({ deleted, recent }) => [deleted.length, recent])(await w.run()), [0, 1]);
  const locked = await world();
  await locked.video();
  await locked.put(`${FOLDER}/lock.json`, JSON.stringify({ owner: 'worker', attempt: 0, expiresAt: new Date(Date.now() + 200_000).toISOString() }), 31);
  assert.equal((await locked.run()).deleted.length, 0);
  const dry = await world();
  await dry.video();
  const before = await dry.left();
  assert.deepEqual([(await dry.run({}, true)).deleted.length, await dry.left()], [1, before]);
});
await test('stopped half way: the rest goes at the next run; written again in the meantime: it stays', async () => {
  const w = await world();
  await w.video();
  const { remove } = w.store;
  let n = 0;
  w.store.remove = async (...args) => (++n === 3 ? Promise.reject(new Error('stopped')) : remove.apply(w.store, args));
  await assert.rejects(() => w.run(), /stopped/);
  w.store.remove = remove;
  assert.ok(await w.store.read(`${FOLDER}/result.json`));
  assert.equal((await w.run()).deleted.length, 1);
  assert.equal(await w.left(), 0);
  const used = await world();
  await used.video();
  const { list } = used.store;
  let looks = 0;
  used.store.list = async (prefix) => {
    if (prefix === `${FOLDER}/` && !looks++) await used.put(`${FOLDER}/source/new.mp4`, 'new', 0);
    return list.call(used.store, prefix);
  };
  const before = await used.left();
  assert.deepEqual([(await used.run()).deleted.length, await used.left()], [0, before + 1]);
});
await test('covers and images made elsewhere go only after they are in Drive', async () => {
  const w = await world();
  const add = async (text: string, archived: number | null) => {
    const name = `archive/files/${sha256(text)}.png`;
    await w.put(name, text, 200);
    const item = archiveItem({ kind: 'post', area: 'production', subject: 'x', date: '2027-01-01', source: name, sha256: sha256(text), bytes: 1, extension: '.png' });
    if (archived === null) await enqueue(w.store, item);
    else await w.archived(item, archived);
    return name;
  };
  const gone = await add('archived', 40);
  const waiting = await add('waiting', null);
  await w.put(`archive/files/${sha256('unknown')}.png`, 'unknown', 200);
  assert.deepEqual((await w.run()).deleted.map((d) => d.folder), [gone]);
  assert.deepEqual([await w.store.read(gone), Boolean(await w.store.read(waiting)), (await w.store.list('archive/files/')).length], [null, true, 2]);
});
rmSync(temp, { recursive: true, force: true });
