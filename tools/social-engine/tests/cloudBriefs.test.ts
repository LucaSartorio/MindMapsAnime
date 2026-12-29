/** Cloud layer, pictures made outside: what the agents are asked, what they hand in, and the prompts they work with. */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { ArchiveItem } from '../cloud/archive';
import { briefErrors, Briefs, briefSchema, deliver, imageSize, type BriefState, type Chosen } from '../cloud/publish/briefs';
import type { PublisherName } from '../cloud/publish/publisher';
import { slotOf } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { planImagePost } from '../growth/imagePost';
import { buildPerformance } from '../growth/performance';
import type { FeedItem } from '../growth/feed';
import { emptyMetrics } from '../pipeline/analytics';
import type { Catalog } from '../pipeline/catalog';
import { pipelineDirs } from '../pipeline/dirs';
import { loadHistory } from '../pipeline/history';
import { BRIEF_SCHEMA_FILE } from '../pipeline/schemaFiles';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { section, test } from './harness';
import { MIKASA } from './mediaFixtures';
import { cleanPublishing, DAY, METADATA, MORNING, publishWorld, RENDER } from './publishFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-briefs-'));
const real = pipelineDirs();
const history = loadHistory(real);
const catalog = JSON.parse(readFileSync(path.join(real.catalog, 'catalog.json'), 'utf8')) as Catalog;
let count = 0;
const world = () => {
  const root = path.join(temp, `b${++count}`);
  const dirs = pipelineDirs(root);
  mkdirSync(path.dirname(dirs.catalog), { recursive: true });
  cpSync(real.catalog, dirs.catalog, { recursive: true });
  const store = new FolderStore(path.join(root, 'store'));
  const chosen: Chosen[] = [{ slot: slotOf(DAY, 'morning'), content: { ...MIKASA, locale: 'en' }, renderId: RENDER }];
  const tick = (at: string, { mode = 'production' as 'production' | 'shadow', publisher = 'connector' as PublisherName, from = MORNING as string | null, videos = chosen } = {}) => new Briefs({ mode, dirs, store, log: () => undefined, publisher, from }).tick(videos, history, new Date(at));
  const state = async (slot: string, mode = 'production') => JSON.parse((await store.read(`handoff/${mode}/briefs/${slot}.json`))!.text) as BriefState;
  const items = async () => Promise.all((await store.list('archive/pending/')).map(async (o) => JSON.parse((await store.read(o.name))!.text) as ArchiveItem));
  return { store, tick, state, items };
};
const png = (width: number, height: number) => {
  const b = Buffer.alloc(33);
  b.write('\x89PNG\r\n\x1a\n', 0, 'latin1');
  b.writeUInt32BE(13, 8);
  b.write('IHDR', 12, 'latin1');
  b.writeUInt32BE(width, 16);
  b.writeUInt32BE(height, 20);
  return b;
};
const picture = (name: string, body: Buffer) => {
  const file = path.join(temp, name);
  writeFileSync(file, body);
  return file;
};

section('pictures: what is asked');
await test('one cover per video: prompt without the answer, shape, name and folder; asked once', async () => {
  const w = world();
  assert.deepEqual(await w.tick(`${DAY}T04:20:00Z`), { made: [`${MORNING}.r1`], alerts: [] });
  const { brief } = await w.state(MORNING);
  assert.deepEqual(briefErrors(brief), []);
  assert.deepEqual([brief.kind, brief.makeBy, brief.publication, brief.deliver], ['cover', `${DAY}T07:45:00+01:00`, null, { name: `${DAY}_attackontitan_mikasa-ackerman_guess-character_en.cover.png`, folder: '2027-01/Covers', mimeType: 'image/png', width: 1080, height: 1920 }]);
  assert.doesNotMatch(brief.prompt, /mikasa|ackerman|guess-character:/i);
  assert.match(brief.prompt, /^\[CONTENT\][^]*Vertical 9:16, 1080x1920[^]*The answer is secret/);
  assert.deepEqual((await w.tick(`${DAY}T04:25:00Z`)).made, []);
  assert.deepEqual((await w.items()).map((i) => [i.kind, i.name, i.area]), [['brief', `${MORNING}.r1.brief.json`, 'production']]);
});
await test('too late for a cover: nothing is asked', async () => {
  assert.deepEqual(await world().tick(`${DAY}T06:46:00Z`, { videos: [{ slot: slotOf(DAY, 'morning'), content: { ...MIKASA, locale: 'en' }, renderId: RENDER }] }).then((r) => r.made.filter((m) => m.startsWith(MORNING))), []);
});
await test('one image post a day: subject, words and settings decided; where Metricool has none, it says so', async () => {
  const w = world();
  const r = await w.tick(`${DAY}T05:00:00Z`);
  assert.deepEqual(r, { made: [`${MORNING}.r1`, `${DAY}-image.r1`], alerts: [] });
  const { brief, item } = await w.state(`${DAY}-image`);
  assert.deepEqual(briefErrors(brief), []);
  const p = brief.publication!;
  assert.deepEqual([p.publishable, p.publishAtRome, p.posts.map((x) => x.networks), p.skipped.map((s) => s.network), p.receipts], [true, `${DAY}T14:00:00+01:00`, [['instagram', 'threads'], ['facebook']], ['youtube'], []]);
  assert.deepEqual([brief.deliver.width, brief.deliver.height, brief.deliver.folder], [1080, 1350, '2027-01/Image posts']);
  assert.ok(['character-journey', 'character-versus'].includes(item!.contentType));
  assert.ok(!item!.animes.includes('attackontitan'), 'not the world of the video of the morning');
  assert.match(brief.prompt, /Vertical 4:5, 1080x1350[^]*"animapverse\.com"/);
  assert.doesNotMatch(`${brief.prompt}${p.posts.map((x) => x.text).join()}`, /\bpart \d/i);
  assert.deepEqual((await w.tick(`${DAY}T05:20:00Z`)).made, []);
});
await test('the image post is for the new agent only in production, with the connector, from the agreed slot; a change is a new revision', async () => {
  const day2 = '2027-01-16';
  const w = world();
  const why = async (extra: Parameters<typeof w.tick>[1]) => {
    await w.tick(`${DAY}T05:00:00Z`, { videos: [], ...extra });
    return (await w.state(`${DAY}-image`)).brief;
  };
  const off = await why({ publisher: 'off' });
  assert.deepEqual([off.publication!.publishable, off.publication!.blockedBy], [false, ['publishing through the connector is switched off']]);
  const later = await why({ from: `${day2}-morning` });
  assert.deepEqual([later.revision, later.publication!.blockedBy], [2, ['the slot belongs to the previous publisher']]);
  const on = await why({});
  assert.deepEqual([on.revision, on.publication!.publishable, on.prompt], [3, true, off.prompt]);
  await w.tick(`${DAY}T05:00:00Z`, { mode: 'shadow', videos: [] });
  const shadow = await w.state(`${DAY}-image`, 'shadow');
  assert.deepEqual([shadow.brief.publication!.blockedBy, shadow.brief.deliver.folder], [['mode shadow'], 'Test/2027-01/Image posts']);
});
await test('thirty days: never the same subject twice, never the same world three times in a row, always a text that fits', async () => {
  const past: FeedItem[] = [];
  const performance = buildPerformance(history, emptyMetrics());
  for (let d = 0; d < 30; d++) {
    const now = new Date(Date.UTC(2027, 0, 1 + d, 5)).toISOString();
    const pick = planImagePost({ catalog, history, performance, now, past, today: { animes: ['naruto'], characters: [] } })!;
    assert.deepEqual(planImagePost({ catalog, history, performance, now, past, today: { animes: ['naruto'], characters: [] } }), pick, 'the same question, the same answer');
    assert.ok(!history.records[pick.item.renderId], 'already a video');
    assert.ok(!['cj-challenge-2', 'cj-curiosity-2', 'cv-challenge-1'].includes(pick.item.hookId!));
    past.push(pick.item);
  }
  assert.equal(new Set(past.map((p) => p.renderId)).size, 30);
  assert.ok(past.every((p, i) => i < 2 || !p.animes.some((a) => past[i - 1].animes.includes(a) && past[i - 2].animes.includes(a))));
  assert.ok(new Set(past.map((p) => p.contentType)).size > 1);
});
await test('the published schema is the one of the code; a brief that was touched is refused', async () => {
  assert.deepEqual(JSON.parse(readFileSync(BRIEF_SCHEMA_FILE, 'utf8')), JSON.parse(JSON.stringify(briefSchema())));
  const w = world();
  await w.tick(`${DAY}T05:00:00Z`);
  const { brief } = await w.state(`${DAY}-image`);
  assert.match(briefErrors({ ...brief, prompt: '' }).join(), /too short/);
  assert.match(briefErrors({ ...brief, publication: null }).join(), /only an image post/);
  assert.match(briefErrors({ ...brief, deliver: { ...brief.deliver, name: 'x.png' } }).join(), /another file/);
});

section('pictures: what is handed in');
await test('size read from the file, PNG and JPEG; anything else is refused', () => {
  assert.deepEqual(imageSize(picture('a.png', png(1080, 1920))), { width: 1080, height: 1920, type: 'image/png' });
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, 7, 128, 4, 56, 1, 1, 17, 0]);
  assert.deepEqual(imageSize(picture('a.jpg', jpeg)), { width: 1080, height: 1920, type: 'image/jpeg' });
  assert.throws(() => imageSize(picture('a.txt', Buffer.from('hello'))), /not a PNG or JPEG/);
});
await test('a cover that fits is archived and used by the publisher; a wrong one, or one nobody asked for, is not', async () => {
  const w = world();
  const hand = (name: string, body: Buffer, slot = MORNING) => deliver({ store: w.store, mode: 'production', slot, file: picture(name, body) });
  await assert.rejects(hand('c.png', png(1080, 1920)), /nothing was asked/);
  await w.tick(`${DAY}T04:20:00Z`);
  await assert.rejects(hand('c.png', png(1024, 1536)), /crop it, never stretch it/);
  await assert.rejects(hand('c.png', png(360, 640)), /only 360 pixels/);
  await assert.rejects(hand('c.jpg', png(1080, 1920)), /its name says \.jpg/);
  await assert.rejects(hand('c.png', png(1080, 1920), '../x'), /is not a slot/);
  const { name, sha256 } = await hand('c.png', png(1080, 1920));
  assert.equal(name, (await w.state(MORNING)).brief.deliver.name);
  const cover = JSON.parse((await w.store.read(`handoff/production/creative/${MORNING}.json`))!.text) as { sha256: string; object: string };
  assert.deepEqual([cover.sha256, cover.object], [sha256, `archive/files/${sha256}.png`]);
  assert.ok((await w.items()).some((i) => i.kind === 'cover' && i.sha256 === sha256));
});
await test('the brief and the manifest of the connector speak of the same file', async () => {
  const w = world();
  await w.tick(`${DAY}T04:20:00Z`);
  const p = publishWorld({ publisher: 'connector' });
  await p.ready();
  await p.archived('video');
  await p.tick(`${DAY}T05:51:00Z`);
  const m = JSON.parse((await p.store.read(`handoff/production/manifests/${MORNING}.r1.json`))!.text) as { cover: { file: { name: string }; folder: string } };
  const { deliver: asked } = (await w.state(MORNING)).brief;
  assert.deepEqual([m.cover.file.name, m.cover.folder], [asked.name, asked.folder]);
});
await test('a report for the archive at each step that matters, not at every run', async () => {
  const w = publishWorld();
  await w.ready();
  for (const at of ['06:55', '07:15', '07:35']) await w.tick(`${DAY}T${at}:00Z`);
  w.planner.publish();
  await w.tick(`${DAY}T10:00:00Z`);
  const items = await Promise.all((await w.names('archive/pending/')).map(async (n) => JSON.parse((await w.store.read(`archive/pending/${n}`))!.text) as ArchiveItem));
  assert.deepEqual(items.filter((i) => i.kind === 'report').map((i) => i.name).sort(), [`${MORNING}.published.report.json`, `${MORNING}.scheduled.report.json`]);
});

section('agents: the prompts');
const folder = path.join(ENGINE_DIR, 'agents');
const prompts = Object.fromEntries(readdirSync(folder).filter((f) => f.endsWith('.md')).map((f) => [f, readFileSync(path.join(folder, f), 'utf8')]));
await test('three prompts, short, with the folders and fields that really exist', () => {
  assert.deepEqual(Object.keys(prompts).sort(), ['image-agent.md', 'image-post-agent.md', 'publishing-agent.md']);
  for (const [name, text] of Object.entries(prompts)) {
    assert.ok(text.length < 6000, `${name}: ${text.length} characters`);
    assert.match(text, /AniMapVerse Social\/<YYYY-MM>\/Publishing/);
    // Private things have no place in a public repository, nor in a prompt.
    assert.doesNotMatch(text, /@gmail|blogId|userId|https:\/\/drive\.google\.com\/\S*\/[\w-]{20,}/);
  }
  const known = new Set([...JSON.stringify(briefSchema()).matchAll(/"(\w+)":/g)].map((m) => m[1]));
  for (const key of ['recordedAt', 'providerPostId', 'providerPostUuid', 'plannerUrl', 'publicUrl', 'publishedAt', 'videoThumbnailUrl', 'autoPublish']) known.add(key);
  for (const [name, text] of Object.entries(prompts)) for (const [, field] of text.matchAll(/`([a-z]\w*(?:\.\w+|\[\])*)`/g)) for (const part of /\.json$/.test(field) ? [] : field.split(/\.|\[\]/).filter(Boolean)) assert.ok(known.has(part) || ['false', 'true'].includes(part) || JSON.stringify(briefSchema()).includes(`"${part}"`), `${name}: \`${field}\` is not a field`);
});
await test('nobody chooses, writes captions or makes videos; the planner is read before anything is created', () => {
  for (const name of ['publishing-agent.md', 'image-post-agent.md']) assert.match(prompts[name], /planner[^]*before[^]*creat/i, name);
  assert.match(prompts['publishing-agent.md'], /never .*(rewrite|change).*text/i);
  assert.match(prompts['image-agent.md'], /do not (choose|publish)/i);
  const page = readFileSync(path.join(REPO_ROOT, 'docs', 'SOCIAL_CLOUD_AGENTS.md'), 'utf8');
  for (const name of Object.keys(prompts)) assert.ok(page.includes(name), name);
  assert.ok(METADATA.instagramCaption.length < 500);
});

rmSync(temp, { recursive: true, force: true });
rmSync(cleanPublishing(), { recursive: true, force: true });
