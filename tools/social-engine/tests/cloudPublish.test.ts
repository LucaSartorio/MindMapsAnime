/** Cloud layer, publishing: manifest, one post per slot and network whatever goes wrong, who owns a slot. Planners are simulated. */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import type { ArchiveItem } from '../cloud/archive';
import { decisionOf, manifestErrors, manifestSchema, romeIso, type Manifest } from '../cloud/publish/manifest';
import { MetricoolApi, parseAccount } from '../cloud/publish/metricool';
import { NETWORKS, planPosts, reelTexts, RULES } from '../cloud/publish/networks';
import { ProviderError } from '../cloud/publish/provider';
import { exportReceipts, PUBLISHER_LIMITS } from '../cloud/publish/publisher';
import { FolderStore } from '../cloud/store';
import { PUBLICATION_SCHEMA_FILE } from '../pipeline/schemaFiles';
import { planReceipts, parseReceipt } from '../pipeline/publication';
import { sha256 } from '../pipeline/storyOutputs';
import { section, test } from './harness';
import { cleanPublishing, CrashError, DAY, historyOf, METADATA, MORNING, publishWorld, recordOf, RENDER, scheduledAll } from './publishFixtures';

const ALL = { instagram: 'scheduled', facebook: 'scheduled', youtube: 'scheduled', tiktok: 'scheduled', threads: 'scheduled' };
/** 07:55 in Rome: cover time is over, publication at 09:00. */
const T = `${DAY}T06:55:00Z`;
const manifestOf = async (w: ReturnType<typeof publishWorld>, id: string, mode = 'production') => JSON.parse((await w.store.read(`handoff/${mode}/manifests/${id}.json`))!.text) as Manifest;

section('publishing: networks and manifest');
await test('as few posts as possible: same words and settings together, everything else apart', () => {
  const { posts, skipped } = planPosts({ slot: MORNING, content: RENDER, kind: 'reel', texts: reelTexts(METADATA), networks: NETWORKS });
  assert.deepEqual(posts.map((p) => p.networks), [['instagram', 'threads'], ['facebook'], ['youtube'], ['tiktok']]);
  assert.deepEqual(skipped, []);
  assert.deepEqual(posts[2].settings.youtubeData, { title: METADATA.youtubeTitle, type: 'short', privacy: 'public', category: 'FILM_ANIMATION', madeForKids: false, isAiGeneratedContent: true });
  assert.deepEqual([posts[0].settings.instagramData.showReelOnFeed, posts[3].settings.tiktokData.isAigc, posts[3].settings.tiktokData.autoAddMusic], [true, true, false]);
  assert.equal(new Set(posts.flatMap((p) => Object.values(p.idempotencyKeys))).size, 5);
});
await test('a caption too long for Threads: the first one that fits, else Threads is left out and it is said', () => {
  const long = 'x'.repeat(501);
  assert.equal(reelTexts({ ...METADATA, instagramCaption: long }).threads, METADATA.facebookCaption);
  const { skipped } = planPosts({ slot: MORNING, content: RENDER, kind: 'reel', texts: reelTexts({ ...METADATA, instagramCaption: long, facebookCaption: long, tiktokCaption: long }), networks: NETWORKS });
  assert.deepEqual(skipped, [{ network: 'threads', reason: 'no ready text fits' }]);
});
await test('image posts: only where Metricool has them', () => {
  const texts = { instagram: 'a', facebook: 'a', threads: 'a', youtube: 'a', tiktok: 'a', youtubeTitle: null };
  const { posts, skipped } = planPosts({ slot: `${DAY}-image`, content: 'x', kind: 'image', texts, networks: NETWORKS });
  assert.deepEqual([posts.map((p) => p.networks), skipped.map((s) => s.network)], [[['instagram', 'facebook', 'threads']], ['youtube', 'tiktok']]);
});
await test('the hour of Rome with its offset, winter, summer and the night the clocks change', () => {
  for (const [at, rome] of [['2027-01-15T08:00:00Z', '2027-01-15T09:00:00+01:00'], ['2026-07-01T18:00:00Z', '2026-07-01T20:00:00+02:00'], ['2027-03-28T07:00:00Z', '2027-03-28T09:00:00+02:00'], ['2026-10-25T00:30:00Z', '2026-10-25T02:30:00+02:00'], ['2026-10-25T01:30:00Z', '2026-10-25T02:30:00+01:00']]) assert.equal(romeIso(new Date(at)), rome);
});
await test('the published schema is the one of the code (npm run social:schema)', () => {
  assert.deepEqual(JSON.parse(readFileSync(PUBLICATION_SCHEMA_FILE, 'utf8')), JSON.parse(JSON.stringify(manifestSchema())));
});
await test('a manifest says everything, and one that was touched is refused', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  await w.archived('video');
  await w.archived('engineCover');
  await w.tick(T);
  const m = await manifestOf(w, `${MORNING}.r1`);
  assert.deepEqual(manifestErrors(m), []);
  assert.deepEqual([m.publishable, m.publishAtRome, m.notAfter, m.renderId, m.media.sha256, m.media.durationSeconds, m.media.driveFileId], [true, `${DAY}T09:00:00+01:00`, `${DAY}T07:55:00.000Z`, RENDER, w.video.sha256, 21, 'drive-video']);
  assert.deepEqual([m.cover.status, m.cover.file!.name, m.cover.folder, m.cover.fallback!.driveFileId], ['expected', `${DAY}_attackontitan_mikasa-ackerman_guess-character_en.cover.png`, '2027-01/Covers', 'drive-engineCover']);
  assert.deepEqual(m.receipts.map((r) => r.network), ['instagram', 'facebook', 'youtube', 'tiktok']);
  // The agent only adds what Metricool answered.
  for (const r of m.receipts) assert.ok(parseReceipt({ ...r.body, recordedAt: `${DAY}T07:20:00+01:00`, providerPostId: '1', providerPostUuid: '-1' }).ok);
  const wrong = (change: (x: Manifest) => void) => {
    const x = structuredClone(m);
    change(x);
    return manifestErrors(x).join('; ');
  };
  assert.match(wrong((x) => (x.posts[0].text = '')), /too short/);
  assert.match(wrong((x) => void ((x as Record<string, unknown>).extra = 1)), /extra is not known/);
  assert.match(wrong((x) => (x.media.sha256 = 'abc')), /wrong form/);
  assert.match(wrong((x) => (x.publishAtRome = `${DAY}T10:00:00+01:00`)), /different moments/);
  assert.match(wrong((x) => (x.media.width = 1920)), /9:16/);
  assert.match(wrong((x) => (x.media.originalAudio = false)), /with its sound/);
  assert.match(wrong((x) => x.posts[1].networks.push('instagram')), /in two posts/);
  assert.match(wrong((x) => (x.renderId = 'guess-character:bleach:rukia-kuchiki@en')), /idempotency/);
  assert.match(wrong((x) => (x.mode = 'shadow')), /only a production manifest/);
  assert.match(wrong((x) => x.blockedBy.push('x')), /disagree/);
  assert.equal(decisionOf(m), decisionOf({ ...m, revision: 9, id: 'x' }));
});

section('publishing: from the video to the planner');
await test('each post once, seen in the planner, receipts in the format of the repository; then nothing more', async () => {
  const w = publishWorld();
  await w.ready();
  await w.artistic();
  const r = await w.tick(`${DAY}T06:15:00Z`);
  assert.deepEqual([r.alerts, r.slots[0].status, await w.networks()], [[], 'scheduled', ALL]);
  assert.deepEqual(w.planner.calls.filter((c) => c.startsWith('create')), ['create instagram+threads', 'create facebook', 'create youtube', 'create tiktok']);
  assert.equal(w.planner.calls.filter((c) => c.startsWith('upload')).length, 2, 'the video and the cover, once each');
  assert.ok(w.planner.posts.every((p) => p.at === `${DAY}T08:00:00.000Z`));
  // The existing pipeline accepts what was written, unchanged.
  assert.equal((await exportReceipts(w.store, 'production', w.history, w.dirs.publicationPending)).length, 4);
  const plan = planReceipts(w.dirs, structuredClone(w.history), `${DAY}T07:00:00.000Z`);
  assert.deepEqual([plan.valid, plan.items.map((i) => i.ok && i.to)], [true, ['scheduled', 'scheduled', 'scheduled', 'scheduled']]);
  for (const at of ['06:35', '06:55', '07:15', '08:30']) await w.tick(`${DAY}T${at}:00Z`);
  assert.equal(w.planner.created, 4);
  // And in the evening, once they are out.
  w.planner.publish();
  w.history = plan.history;
  const after = await w.tick(`${DAY}T10:00:00Z`);
  assert.equal(after.slots[0].status, 'published');
  assert.equal(after.receiptsWaiting.length, 4);
  rmSync(w.dirs.publicationPending, { recursive: true });
  await exportReceipts(w.store, 'production', w.history, w.dirs.publicationPending);
  const live = planReceipts(w.dirs, w.history, `${DAY}T10:05:00.000Z`);
  assert.deepEqual([live.valid, live.items.map((i) => i.ok && i.to)], [true, ['published', 'published', 'published', 'published']]);
});
await test('an accepted request is not a scheduled post: not in the planner = asked again later, three times at most', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onCreate = (_, x) => (x.post.key === 'facebook' ? 'ignored' : undefined);
  const first = await w.tick(`${DAY}T07:00:00Z`);
  assert.equal(first.slots[0].status, 'open');
  assert.equal((await w.networks()).facebook, 'asking');
  await w.tick(`${DAY}T07:02:00Z`);
  assert.equal(w.planner.created, 4, 'the planner has some minutes to show it');
  await w.tick(`${DAY}T07:10:00Z`);
  await w.tick(`${DAY}T07:20:00Z`);
  const last = await w.tick(`${DAY}T07:30:00Z`);
  assert.equal(w.planner.calls.filter((c) => c === 'create facebook').length, PUBLISHER_LIMITS.attempts);
  assert.deepEqual([last.slots[0].status, (await w.networks()).facebook, w.planner.posts.length], ['attention', 'rejected', 3]);
  assert.match(last.alerts.join(), /3 requests without a post in the planner/);
});
await test('the answer is lost: the post is found in the planner and not created twice', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onCreate = (n) => (n === 1 ? 'lost' : undefined);
  await w.tick(T);
  assert.deepEqual([await w.networks(), w.planner.posts.length], [ALL, 4]);
});
await test('killed before or after the request: the next run looks first, and asks only for what is not there', async () => {
  for (const [how, requests] of [['crash-after', 4], ['crash-before', 5]] as const) {
    const w = publishWorld();
    await w.ready();
    w.planner.onCreate = (n) => (n === 1 ? how : undefined);
    assert.match((await w.tick(T)).alerts.join(), /killed/);
    assert.equal((await w.networks()).instagram, 'asking');
    await w.tick(`${DAY}T07:15:00Z`);
    assert.deepEqual([await w.networks(), w.planner.posts.length, w.planner.created], [ALL, 4, requests], how);
  }
});
await test('killed during the upload: nothing was created, the next run does it all', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onUpload = () => new CrashError('killed');
  await w.tick(T);
  assert.equal(w.planner.created, 0);
  w.planner.onUpload = () => undefined;
  await w.tick(`${DAY}T07:15:00Z`);
  assert.deepEqual([await w.networks(), w.planner.created], [ALL, 4]);
});
await test('part of it is already in the planner: only the missing networks are asked for', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.add(['instagram'], `${DAY}T08:00:00.000Z`, METADATA.instagramCaption);
  w.planner.add(['tiktok'], `${DAY}T08:00:00.000Z`, METADATA.tiktokCaption);
  await w.tick(T);
  assert.deepEqual(w.planner.calls.filter((c) => c.startsWith('create')), ['create threads', 'create facebook', 'create youtube']);
  assert.deepEqual(await w.networks(), ALL);
});
await test('already published, or scheduled by the receipts: not asked for again', async () => {
  const w = publishWorld({ history: historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`))) });
  await w.ready();
  await w.tick(T);
  assert.deepEqual(w.planner.calls.filter((c) => c.startsWith('create')), ['create threads']);
  const old = publishWorld({ history: historyOf(recordOf(RENDER, scheduledAll('2027-01-10T09:00:00+01:00'))) });
  await old.ready();
  assert.match((await old.tick(T)).alerts.join(), /never published twice/);
  assert.equal(old.planner.created, 0);
});
await test('refused for good (400): one attempt, the others go on, a person is told', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onCreate = (_, x) => (x.post.key === 'youtube' ? new ProviderError('rejected', 'create: 400 title') : undefined);
  const r = await w.tick(T);
  await w.tick(`${DAY}T07:15:00Z`);
  assert.deepEqual([await w.networks(), w.planner.calls.filter((c) => c === 'create youtube').length], [{ ...ALL, youtube: 'rejected' }, 1]);
  assert.match(r.alerts.join(), /youtube: rejected, create: 400 title/);
});
await test('too many requests (429): surely not done, tried at the next run, no alarm', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onCreate = (n) => (n === 2 ? new ProviderError('temporary', 'create: 429', 60_000) : undefined);
  const r = await w.tick(T);
  assert.deepEqual([r.alerts.filter((a) => !a.includes('cover')), (await w.networks()).facebook], [[], 'waiting']);
  await w.tick(`${DAY}T07:15:00Z`);
  assert.deepEqual([await w.networks(), w.planner.posts.length], [ALL, 4]);
});
await test('token expired or plan without the API: everything stops, no attempt is used up, it goes on once it is fixed', async () => {
  for (const kind of ['credentials', 'plan'] as const) {
    const w = publishWorld();
    await w.ready();
    w.planner.onCreate = () => new ProviderError(kind, 'create: refused');
    const r = await w.tick(T);
    assert.deepEqual([r.stopped, (await w.state()).targets.instagram!.attempts], ['create: refused', 0]);
    w.planner.onCreate = () => undefined;
    await w.tick(`${DAY}T07:15:00Z`);
    assert.deepEqual(await w.networks(), ALL);
  }
});
await test('the planner does not answer: nothing is created', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onPlanner = () => new ProviderError('temporary', 'planner: 503');
  assert.match((await w.tick(T)).alerts.join(), /planner: 503/);
  assert.equal(w.planner.created, 0);
});
await test('in the planner but not going out by itself, without video or without cover: never called scheduled in silence', async () => {
  const w = publishWorld();
  await w.ready();
  const { onCreate } = w.planner;
  w.planner.onCreate = (n, x) => {
    if (n > 3) return onCreate(n, x);
    const post = w.planner.add(x.post.networks, x.at, x.post.text);
    if (n === 1) post.networks[0].status = 'review';
    if (n === 2) post.hasMedia = false;
    if (n === 3) post.hasCover = false;
    return 'ignored';
  };
  const r = await w.tick(T);
  assert.deepEqual(await w.networks(), { instagram: 'review', threads: 'scheduled', facebook: 'review', youtube: 'scheduled', tiktok: 'scheduled' });
  assert.match(r.alerts.join(), /youtube: the planner does not show the cover/);
  assert.match(r.alerts.join(), /instagram: review.*facebook: review, in the planner without its video/);
});
await test('the network refuses at the hour of publication: a receipt says failed, nothing is published late', async () => {
  const w = publishWorld();
  await w.ready();
  await w.tick(T);
  w.planner.publish(['tiktok']);
  const r = await w.tick(`${DAY}T08:31:00Z`);
  assert.deepEqual([await w.networks(), w.planner.created], [{ instagram: 'published', threads: 'published', facebook: 'published', youtube: 'published', tiktok: 'failed' }, 4]);
  assert.match(r.alerts.join(), /tiktok: failed, the network refused it/);
  assert.ok((await w.names('handoff/production/receipts/')).some((n) => /tiktok\.failed/.test(n)));
});
await test('refused by a network after its receipt was applied: one receipt says failed, not one at every run', async () => {
  const w = publishWorld();
  await w.ready();
  await w.tick(T);
  const { uuid, id } = (await w.state()).targets.tiktok!;
  w.history = historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`, uuid!).map((p) => ({ ...p, providerPostUuid: uuid!, providerPostId: id! })).filter((p) => p.platform === 'tiktok')));
  w.planner.publish(['tiktok']);
  for (const time of ['08:41', '16:11', '16:31']) await w.tick(`${DAY}T${time}:00Z`);
  assert.equal((await w.names('handoff/production/receipts/')).filter((n) => /tiktok\.failed/.test(n)).length, 1);
  assert.equal((await w.networks()).tiktok, 'failed');
});
await test('taken away from the planner by a person: not put back', async () => {
  const w = publishWorld();
  await w.ready();
  await w.tick(T);
  w.planner.posts.shift();
  const r = await w.tick(`${DAY}T07:15:00Z`);
  assert.equal(w.planner.created, 4);
  assert.match(r.alerts.join(), /no longer in the planner/);
});
await test('a receipt that was not saved is written again, the same', async () => {
  const w = publishWorld();
  await w.ready();
  await w.tick(T);
  const before = await w.names('handoff/production/receipts/');
  for (const n of before) await w.store.remove(`handoff/production/receipts/${n}`);
  await w.tick(`${DAY}T07:15:00Z`);
  assert.deepEqual([before.length, await w.names('handoff/production/receipts/')], [4, before]);
});
await test('two runs at once: one publishes, the other leaves', async () => {
  const w = publishWorld();
  await w.ready();
  await Promise.all([w.tick(T, { owner: 'a' }), w.tick(T, { owner: 'b' })]);
  assert.deepEqual([w.planner.created, await w.networks()], [4, ALL]);
  assert.match(w.log.join('\n'), /another run is publishing it/);
});
await test('the artistic cover is waited for, then the one of the engine is used and it is said once', async () => {
  const w = publishWorld();
  await w.ready();
  assert.equal((await w.tick(`${DAY}T06:15:00Z`)).slots[0].detail, 'waiting for the artistic cover');
  assert.equal(w.planner.created, 0);
  const r = await w.tick(T);
  assert.match(r.alerts.join(), /no artistic cover/);
  assert.ok(w.planner.calls.includes(`upload ${DAY}_attackontitan_mikasa-ackerman_guess-character_en.engine-cover.png`));
  assert.deepEqual((await w.tick(`${DAY}T07:15:00Z`)).alerts, []);
});
await test('a video that did not pass its checks, or a version not approved: never published', async () => {
  for (const change of [{ validation: 'FAILED' }, { validation: 'FAIL' }, { validation: 'UNKNOWN' }, { validation: undefined }, { distributionEnabled: false }]) {
    const w = publishWorld();
    Object.assign(w.handoff.video, change);
    await w.ready();
    const r = await w.tick(T);
    assert.deepEqual([r.slots[0].status, w.planner.created], ['blocked', 0]);
  }
});
await test('legacy PASS remains accepted; real SUCCESS is exercised by the other publishing tests', async () => {
  const w = publishWorld();
  w.handoff.video.validation = 'PASS';
  await w.ready();
  await w.tick(T);
  assert.equal(w.planner.created, 4);
});
await test('part 2 waits for part 1 on each platform', async () => {
  const [one, two] = ['part-01', 'part-02'].map((p) => `character-journey:naruto:sakura-haruno:${p}@en`);
  const w = publishWorld({ renderId: two, history: historyOf(recordOf(two), recordOf(one, scheduledAll('2027-01-14T09:00:00+01:00').filter((p) => p.platform !== 'tiktok'))) });
  await w.ready();
  const r = await w.tick(T);
  assert.match(r.alerts.join(), /tiktok: waits for .*part-01/);
  assert.deepEqual(w.planner.calls.filter((c) => c.startsWith('create')), ['create instagram+threads', 'create facebook', 'create youtube']);
});
await test('part 1 is out nowhere: part 2 is blocked, then missed, never called published', async () => {
  const [one, two] = ['part-01', 'part-02'].map((p) => `character-journey:naruto:sakura-haruno:${p}@en`);
  const w = publishWorld({ renderId: two, history: historyOf(recordOf(two), recordOf(one)) });
  await w.ready();
  assert.deepEqual([(await w.tick(T)).slots[0].status, w.planner.created], ['blocked', 0]);
  const late = await w.tick(`${DAY}T08:31:00Z`);
  assert.deepEqual([late.slots[0].status, w.planner.created], ['missed', 0]);
  assert.match(late.alerts.join(), /the part before is not out/);
  assert.deepEqual(await w.names('handoff/production/receipts/'), []);
});

section('publishing: whose slot is it');
await test('off by default, nothing real outside production, no start without a first slot', async () => {
  const off = publishWorld({ publisher: 'off' });
  await off.ready();
  assert.deepEqual([(await off.tick(T)).slots, await off.names('handoff/production/publishing/')], [[], []]);
  for (const publisher of ['connector', 'metricool-api'] as const) {
    assert.throws(() => publishWorld({ mode: 'shadow', publisher }).make(T), /only in mode production/);
    assert.throws(() => publishWorld({ publisher, from: null }).make(T), /two publishers/);
  }
  assert.throws(() => publishWorld({ from: 'tomorrow' }).make(T), /is not a slot/);
});
await test('a slot before the agreed one belongs to the previous publisher', async () => {
  const w = publishWorld({ from: `${DAY}-evening` });
  await w.ready();
  assert.deepEqual([(await w.tick(T)).slots, w.planner.calls], [[], []]);
});
await test('the previous publisher is still at work: seen in history, in a receipt on its way or in the planner, and the slot is left alone', async () => {
  const other = 'guess-character:bleach:rukia-kuchiki@en';
  const history = publishWorld({ history: historyOf(recordOf(RENDER), recordOf(other, scheduledAll(`${DAY}T09:00:00+01:00`))) });
  const pending = publishWorld();
  pending.receipt('a.json', { receiptVersion: 1, renderId: other, platform: 'instagram', provider: 'metricool', status: 'scheduled', recordedAt: `${DAY}T07:20:00+01:00`, scheduledFor: `${DAY}T09:00:00+01:00` });
  const planner = publishWorld();
  planner.planner.add(['instagram'], `${DAY}T08:15:00.000Z`, 'something else');
  for (const [w, why] of [[history, /already used by .*rukia/], [pending, /already used by .*rukia/], [planner, /previous publisher still at work/]] as const) {
    await w.ready();
    const r = await w.tick(T);
    assert.match(r.alerts.join(), why);
    assert.deepEqual([r.slots[0].status, w.planner.created], ['blocked', 0]);
  }
});
await test('a video the repository does not know: its receipts would be refused, so it is not published', async () => {
  const w = publishWorld({ history: historyOf() });
  await w.ready();
  assert.match((await w.tick(T)).alerts.join(), /not in history\.json/);
  assert.equal(w.planner.created, 0);
});
await test('too late: nothing goes out without a person', async () => {
  const w = publishWorld();
  await w.ready();
  const r = await w.tick(`${DAY}T07:56:00Z`);
  assert.deepEqual([r.slots[0].status, w.planner.created], ['missed', 0]);
  assert.deepEqual((await w.tick(`${DAY}T09:00:00Z`)).alerts, [], 'said once');
});
await test('switched off: what is scheduled stays and is followed, the rest is not asked for; switched on again it goes on', async () => {
  const w = publishWorld();
  await w.ready();
  w.planner.onCreate = (n) => (n === 3 ? new ProviderError('temporary', 'create: 503') : undefined);
  await w.tick(T);
  const off = await w.tick(`${DAY}T07:15:00Z`, { publisher: 'off' });
  assert.deepEqual([off.slots[0].status, w.planner.posts.length], ['withdrawn', 2]);
  assert.equal((await w.tick(`${DAY}T07:20:00Z`, { publisher: 'dry-run' })).slots[0].status, 'withdrawn', 'a trial does not touch it either');
  await w.tick(`${DAY}T07:35:00Z`);
  assert.deepEqual([await w.networks(), w.planner.posts.length], [ALL, 4]);
});
await test('a slot begun by one publisher is finished by it, also if the variable changes', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  await w.archived('video');
  await w.tick(T);
  await w.tick(`${DAY}T07:15:00Z`, { publisher: 'metricool-api' });
  assert.deepEqual([w.planner.calls, (await w.state()).publisher], [[], 'connector']);
});
await test('dry run and shadow: the manifest can be read, says it is not for use, and no provider is asked to write', async () => {
  const w = publishWorld({ mode: 'shadow', publisher: 'dry-run', from: null });
  await w.ready();
  const r = await w.tick(T);
  assert.deepEqual([r.slots[0].status, w.planner.created], ['would-publish', 0]);
  assert.match(r.slots[0].detail, /4 posts for instagram, threads, facebook, youtube, tiktok; not for use/);
  const m = await manifestOf(w, `${MORNING}.r1`, 'shadow');
  assert.deepEqual([m.publishable, m.posts.length], [false, 4]);
  const real = publishWorld({ publisher: 'dry-run', from: null });
  await real.ready();
  assert.equal((await real.tick(T)).slots[0].status, 'would-publish');
  assert.deepEqual((await real.names('handoff/production/')).filter((n) => n.includes('/')), []);
});

section('publishing: through the connector');
await test('one manifest in the archive, the receipts close the slot, Threads follows Instagram', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  assert.match((await w.tick(`${DAY}T05:31:00Z`)).slots[0].detail, /not in Drive yet/);
  await w.archived('video');
  const r = await w.tick(`${DAY}T05:51:00Z`);
  assert.deepEqual([r.slots[0].status, r.alerts, w.planner.calls], ['handed-over', [], []]);
  for (const at of ['06:11', '06:31']) await w.tick(`${DAY}T${at}:00Z`);
  const pending = await Promise.all((await w.names('archive/pending/')).map(async (n) => JSON.parse((await w.store.read(`archive/pending/${n}`))!.text) as ArchiveItem));
  assert.deepEqual(pending.map((p) => [p.kind, p.name, p.area]), [['manifest', `${MORNING}.r1.publication.json`, 'production']]);
  w.history = historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`)));
  const done = await w.tick(`${DAY}T06:51:00Z`);
  assert.deepEqual([done.slots[0].status, await w.networks(), (await w.state()).targets.threads!.source], ['scheduled', ALL, 'with instagram']);
});
await test('some networks are missing in the receipts: a new manifest with only those', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  await w.archived('video');
  await w.tick(`${DAY}T05:51:00Z`);
  w.history = historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`).filter((p) => p.platform !== 'youtube')));
  await w.tick(`${DAY}T06:51:00Z`);
  const m = await manifestOf(w, `${MORNING}.r2`);
  assert.deepEqual([m.publishable, m.posts.map((p) => p.networks), m.receipts.map((x) => x.network)], [true, [['youtube']], ['youtube']]);
});
await test('switched off with a manifest already handed over: a new revision takes it back', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  await w.archived('video');
  await w.tick(`${DAY}T05:51:00Z`);
  assert.equal((await w.tick(`${DAY}T06:11:00Z`, { publisher: 'off' })).slots[0].status, 'withdrawn');
  const m = await manifestOf(w, `${MORNING}.r2`);
  assert.deepEqual([m.publishable, m.blockedBy], [false, ['taken back: publishing is switched off']]);
  await w.tick(`${DAY}T06:31:00Z`, { publisher: 'off' });
  await w.tick(`${DAY}T06:51:00Z`);
  assert.equal((await manifestOf(w, `${MORNING}.r3`)).publishable, true);
});
await test('earlier posts without a confirmation are in the next manifest, only those of the new publisher', async () => {
  const evening = `${DAY}-evening`;
  const other = 'guess-character:bleach:rukia-kuchiki@en';
  const older = 'guess-character:onepiece:sanji@en';
  const w = publishWorld({ publisher: 'connector', slot: evening, history: historyOf(recordOf(RENDER), recordOf(other, scheduledAll(`${DAY}T09:00:00+01:00`, '-777')), recordOf(older, scheduledAll('2027-01-14T20:00:00+01:00'))) });
  await w.ready();
  await w.archived('video');
  await w.tick(`${DAY}T16:00:00Z`);
  const m = await manifestOf(w, `${evening}.r1`);
  assert.deepEqual([...new Set(m.confirm.map((c) => c.renderId))], [other]);
  assert.ok(parseReceipt({ ...m.confirm[0].receipt.body, recordedAt: `${DAY}T17:00:00+01:00`, publishedAt: `${DAY}T09:00:10+01:00` }).ok);
});
await test('no receipt before the hour: missed, said once, and closed if the receipts come later', async () => {
  const w = publishWorld({ publisher: 'connector' });
  await w.ready();
  await w.archived('video');
  await w.tick(`${DAY}T05:51:00Z`);
  assert.match((await w.tick(`${DAY}T07:57:00Z`)).alerts.join(), /missed: not scheduled in time/);
  assert.deepEqual((await w.tick(`${DAY}T08:31:00Z`)).alerts, []);
  w.history = historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`)));
  assert.equal((await w.tick(`${DAY}T08:51:00Z`)).slots[0].status, 'scheduled');
});

section('publishing: the Metricool API (simulated server)');
const TOKEN = 'secret-token-0123456789';
const ACCOUNT = JSON.stringify({ token: TOKEN, userId: '11', blogId: 22 });
type Call = { method: string; url: URL; headers: Record<string, string>; body: unknown; raw: Buffer | null };
function server(answer: (c: Call, n: number) => Response | 'cut' | undefined) {
  const calls: Call[] = [];
  const log: string[] = [];
  const store = new FolderStore(path.join(cleanPublishing(), `metricool-${Math.random().toString(36).slice(2)}`));
  const pauses: number[] = [];
  const fetcher = (async (input: string | URL, init: RequestInit = {}) => {
    const raw = init.body instanceof Uint8Array ? Buffer.from(init.body) : null;
    const call: Call = { method: init.method ?? 'GET', url: new URL(String(input)), headers: init.headers as Record<string, string>, body: raw || !init.body ? null : JSON.parse(String(init.body)), raw };
    calls.push(call);
    const res = answer(call, calls.length);
    if (res === 'cut') throw new TypeError('fetch failed', { cause: new Error('socket hang up') });
    return res ?? Response.json({ data: [] });
  }) as typeof fetch;
  const api = new MetricoolApi({ account: async () => ACCOUNT, store, fetch: fetcher, pause: async (ms) => void pauses.push(ms), log: (l) => log.push(l), now: () => new Date(T) });
  return { api, calls, log, store, pauses };
}
const post = () => planPosts({ slot: MORNING, content: RENDER, kind: 'reel', texts: reelTexts(METADATA), networks: NETWORKS }).posts;
await test('a post as the documentation wants it: identity in the header, local time and zone, settings per network', async () => {
  const s = server(() => Response.json({ data: { id: 1 } }));
  await s.api.create({ post: post()[0], at: `${DAY}T08:00:00.000Z`, media: { url: 'https://m/v.mp4', expiresAt: null }, cover: { url: 'https://m/c.png', expiresAt: null } });
  const [c] = s.calls;
  assert.deepEqual([c.method, c.url.pathname, c.url.searchParams.get('userId'), c.url.searchParams.get('blogId'), c.headers['X-Mc-Auth']], ['POST', '/api/v2/scheduler/posts', '11', '22', TOKEN]);
  assert.ok(!c.url.search.includes(TOKEN));
  const body = c.body as Record<string, unknown>;
  assert.deepEqual(body.publicationDate, { dateTime: `${DAY}T09:00:00`, timezone: 'Europe/Rome' });
  assert.deepEqual([body.providers, body.media, body.videoThumbnailUrl, body.saveExternalMediaFiles, body.autoPublish, body.draft], [[{ network: 'instagram' }, { network: 'threads' }], ['https://m/v.mp4'], 'https://m/c.png', true, true, false]);
  assert.deepEqual(body.instagramData, RULES.instagram.reel);
});
await test('the planner is read with the time zone of each post; unknown states and drafts are not successes', async () => {
  const at = { dateTime: `${DAY}T09:00:00`, timezone: 'Europe/Rome' };
  const s = server(() => Response.json({ data: [
    { id: 5, uuid: '-6', text: 'a', publicationDate: at, media: ['x'], videoThumbnailUrl: 'y', providers: [{ network: 'INSTAGRAM', status: 'PENDING' }, { network: 'threads', status: 'PUBLISHED', publicUrl: 'https://t/1' }, { network: 'tiktok', status: 'SOMETHING' }, { network: 'youtube', status: 'ERROR', detailedStatus: 'too long' }] },
    { id: 6, uuid: '7', text: 'b', draft: true, publicationDate: { dateTime: `${DAY}T03:00:00`, timezone: 'America/New_York' }, providers: [{ network: 'facebook', status: 'PENDING' }] },
  ] }));
  const [a, b] = await s.api.planner(new Date(`${DAY}T00:00:00Z`), new Date(`${DAY}T20:00:00Z`));
  assert.deepEqual([a.at, a.uuid, a.hasMedia, a.hasCover, a.networks.map((n) => n.status)], [`${DAY}T08:00:00.000Z`, '-6', true, true, ['scheduled', 'published', 'review', 'failed']]);
  assert.deepEqual([b.at, b.networks[0].status], [`${DAY}T08:00:00.000Z`, 'review']);
  assert.deepEqual([s.calls[0].url.searchParams.get('start'), s.calls[0].url.searchParams.get('timezone')], [`${DAY}T01:00:00`, 'Europe/Rome']);
});
await test('which errors are worth another request, and which could hide a post that exists', async () => {
  const kind = async (res: () => Response | 'cut', what: 'create' | 'planner') => {
    const s = server(res);
    const err = await (what === 'create' ? s.api.create({ post: post()[1], at: T, media: { url: 'https://m', expiresAt: null }, cover: null }) : s.api.planner(new Date(T), new Date(T))).then(() => null, (e: ProviderError) => e);
    return [err!.kind, s.calls.length] as const;
  };
  const status = (n: number, headers = {}) => () => new Response('{"m":"no"}', { status: n, headers });
  assert.deepEqual(await kind(status(400), 'create'), ['rejected', 1]);
  assert.deepEqual(await kind(status(401), 'create'), ['credentials', 1]);
  assert.deepEqual(await kind(status(403), 'create'), ['plan', 1]);
  assert.deepEqual(await kind(status(429, { 'retry-after': '30' }), 'create'), ['temporary', 1]);
  assert.deepEqual(await kind(status(500), 'create'), ['unknown', 1]);
  assert.deepEqual(await kind(() => 'cut', 'create'), ['unknown', 1]);
  assert.deepEqual(await kind(status(503), 'planner'), ['temporary', 4]);
  assert.deepEqual(await kind(() => 'cut', 'planner'), ['temporary', 4]);
});
await test('Retry-After is respected, the pauses grow', async () => {
  const s = server((_, n) => (n < 3 ? new Response('', { status: 429, headers: { 'retry-after': '20' } }) : undefined));
  await s.api.planner(new Date(T), new Date(T));
  assert.deepEqual(s.pauses, [20_000, 20_000]);
});
await test('the official upload: pieces with their hash, addresses without our identity, begun again if they end too soon', async () => {
  const s = server((c) => {
    if (c.method === 'PUT' && c.url.pathname.endsWith('/upload-transactions')) {
      const first = s.calls.filter((x) => x.url.pathname.endsWith('/upload-transactions') && x.method === 'PUT').length === 1;
      const { parts } = c.body as { parts: unknown[] };
      return Response.json({ data: { key: 'k', bucket: 'b', uploadId: 'u', uploadType: 'MULTIPART', expiresAt: first ? T : `${DAY}T08:00:00Z`, parts: parts.map((_, i) => ({ partNumber: i + 1, presignedUrl: `https://s3.example.com/k?partNumber=${i + 1}&X-Amz-Signature=abc` })) } });
    }
    if (c.url.hostname === 's3.example.com') return new Response('', { headers: { etag: `"${c.url.searchParams.get('partNumber')}"` } });
    return Response.json({ data: { fileUrl: 'https://metricool.example.com/v.mp4' } });
  });
  const bytes = Buffer.alloc(9 * 1024 * 1024, 7);
  await s.store.write('production/v.mp4', bytes.toString('latin1'));
  const digest = sha256(bytes.toString('latin1'));
  const { url } = await s.api.upload({ name: 'v.mp4', sha256: digest, bytes: bytes.length, mimeType: 'video/mp4', object: 'production/v.mp4', driveFileId: null, driveUrl: null });
  assert.equal(url, 'https://metricool.example.com/v.mp4');
  const pieces = s.calls.filter((c) => c.raw);
  assert.deepEqual([pieces.length, pieces.every((c) => !('X-Mc-Auth' in c.headers))], [2, true]);
  const asked = (s.calls[1].body as { parts: { hash: string; startByte: number; endByte: number }[] }).parts;
  assert.deepEqual(asked.map((p) => [p.startByte, p.endByte]), [[0, 8 * 1024 * 1024], [8 * 1024 * 1024, 9 * 1024 * 1024]]);
  assert.equal(asked[1].hash, createHash('sha256').update(pieces[1].raw!).digest('base64'));
  assert.deepEqual((s.calls.at(-1)!.body as { multipart: { parts: unknown[] } }).multipart.parts, [{ partNumber: 1, etag: '"1"' }, { partNumber: 2, etag: '"2"' }]);
});
await test('a part refused by the storage: new addresses once, then later; never a fault of the account or of the post', async () => {
  for (const [status, refusals, outcome] of [[403, 1, 'done'], [400, 1, 'done'], [403, 9, 'temporary'], [400, 9, 'temporary']] as const) {
    let refused = 0;
    const s = server((c) => {
      if (c.url.hostname === 's3.example.com') return refused++ < refusals ? new Response('no', { status }) : new Response('');
      return Response.json({ data: { key: 'k', bucket: 'b', uploadType: 'SIMPLE', expiresAt: `${DAY}T08:00:00Z`, presignedUrl: 'https://s3.example.com/k?X-Amz-Signature=abc', fileUrl: 'https://metricool.example.com/v.mp4' } });
    });
    await s.store.write('production/v.mp4', 'video');
    const file = { name: 'v.mp4', sha256: sha256('video'), bytes: 5, mimeType: 'video/mp4', object: 'production/v.mp4', driveFileId: null, driveUrl: null };
    assert.equal(await s.api.upload(file).then(() => 'done', (e: ProviderError) => e.kind), outcome, `${status} × ${refusals}`);
  }
});
await test('token and signed addresses never reach a message; a wrong secret is not repeated', async () => {
  const s = server(() => new Response(`token ${TOKEN} at https://s3.example.com/k?X-Amz-Signature=abc`, { status: 400 }));
  const err = await s.api.planner(new Date(T), new Date(T)).catch((e: Error) => e.message);
  assert.doesNotMatch(String(err), new RegExp(`${TOKEN}|Signature`));
  assert.throws(() => parseAccount(`{"token":"${TOKEN}"}`), (e: Error) => !e.message.includes(TOKEN));
  assert.throws(() => parseAccount(TOKEN), (e: Error) => !e.message.includes(TOKEN));
});

