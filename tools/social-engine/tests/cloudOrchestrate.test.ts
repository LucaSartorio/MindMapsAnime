/** Cloud layer, the two daily videos: hours of Rome, one choice, one execution, recovery, nothing written in the repository. */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Orchestrator, ORCHESTRATOR_LIMITS, type SlotRecord } from '../cloud/orchestrate';
import { recentSlots, romeInstant, romeTime, slotOf } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { PLATFORMS } from '../pipeline/history';
import { sha256 } from '../pipeline/storyOutputs';
import { COMMIT, fakeGoogle } from './cloudFixtures';
import { section, test } from './harness';
import { MIKASA } from './mediaFixtures';

section('cloud: hours of Rome');
await test('09:00 and 20:00 stay 09:00 and 20:00, summer and winter and on the days the clocks change', () => {
  for (const [date, morning, evening] of [['2026-12-28', '08:00', '19:00'], ['2026-07-01', '07:00', '18:00'], ['2026-03-28', '08:00', '19:00'], ['2026-03-29', '07:00', '18:00'], ['2026-10-24', '07:00', '18:00'], ['2026-10-25', '08:00', '19:00'], ['2027-03-28', '07:00', '18:00']]) {
    assert.equal(slotOf(date, 'morning').publish.toISOString(), `${date}T${morning}:00.000Z`);
    assert.equal(slotOf(date, 'evening').publish.toISOString(), `${date}T${evening}:00.000Z`);
  }
  assert.deepEqual(romeTime(new Date('2026-12-31T23:30:00Z')), { date: '2027-01-01', time: '00:30' });
  for (let h = 0; h < 24 * 400; h++) {
    const at = new Date(Date.UTC(2026, 0, 1, h));
    const { date, time } = romeTime(at);
    // The hour that happens twice in October has two right answers, an hour apart.
    assert.ok([0, 3_600_000].includes(Math.abs(romeInstant(date, time).getTime() - at.getTime())), at.toISOString());
  }
});
await test('the days looked at are days of Rome, in order', () => {
  assert.deepEqual(recentSlots(new Date('2026-12-28T23:30:00Z'), 1).map((s) => s.id), ['2026-12-28-morning', '2026-12-28-evening', '2026-12-29-morning', '2026-12-29-evening']);
});

const temp = mkdtempSync(path.join(tmpdir(), 'social-orchestrate-'));
const RENDER = 'guess-character:attackontitan:mikasa-ackerman@en';
const OTHER = { template: 'guessCharacter', anime: 'bleach', subject: 'rukia-kuchiki' };
let count = 0;
/** `notes` and `selection` are of the real plan; the content is one every test uses. */
const world = (next: Record<string, unknown> = { status: 'ready', request: { ...MIKASA, locale: 'en' } }, history: Record<string, unknown> = {}) => {
  const root = path.join(temp, `p${++count}`);
  const dirs = pipelineDirs(root);
  for (const d of [dirs.catalog, dirs.queue, dirs.rendered, dirs.history]) mkdirSync(d, { recursive: true });
  const state = (n: Record<string, unknown>, h: Record<string, unknown> = {}) => {
    writeFileSync(path.join(dirs.catalog, 'next.json'), JSON.stringify(n));
    writeFileSync(dirs.historyFile, JSON.stringify({ schemaVersion: 1, records: h }));
  };
  state(next, history);
  const g = fakeGoogle();
  g.addJob('social-media', 1, { labels: { 'source-commit': COMMIT } });
  const store = new FolderStore(path.join(root, 'store'));
  const log: string[] = [];
  const tick = (at: string, extra: Partial<ConstructorParameters<typeof Orchestrator>[0]> = {}) => new Orchestrator({ mode: 'shadow', dirs, commit: COMMIT, store, google: g.google, log: (l) => log.push(l), now: () => new Date(at), ...extra }).tick();
  const record = async (slot: string) => JSON.parse((await store.read(`orchestration/shadow/${slot}.json`))!.text) as SlotRecord;
  /** What the worker leaves when all went well. */
  const finish = async (slot: string) => {
    const { results, renderId, requestId } = await record(slot);
    const files: Record<string, { sha256: string; bytes: number }> = {};
    for (const rel of ['source/a.mp4', 'source/a.cover.png', 'media/derivatives/video-narrated.mp4', 'media/derivatives/video-final.mp4']) {
      await store.write(`${results}/${rel}`, rel);
      files[rel] = { sha256: sha256(rel), bytes: rel.length };
    }
    const one = (name: string, distributionEnabled: boolean) => ({ file: `derivatives/${name}.mp4`, sha256: files[`media/derivatives/${name}.mp4`].sha256, status: 'SUCCESS', distributionEnabled });
    await store.write(`${results}/result.json`, JSON.stringify({ contract: 'cloud-result/1', status: 'SUCCESS', lane: 'shadow', renderId, requestId, imageCommit: COMMIT, files, derivatives: { narrated: one('video-narrated', true), subtitled: one('video-final', false) } }));
  };
  const outcome = async (slot: string, exitCode: number, error: string) => {
    const { results, requestId } = await record(slot);
    await store.write(`${results}/state.json`, JSON.stringify({ version: 1, files: {}, attempts: { [requestId!]: 3 }, last: { requestId, imageCommit: COMMIT, exitCode, error } }));
  };
  const end = (n: number) => void Object.assign([...g.executions.values()][n], { completionTime: 'x', failedCount: 1 });
  return { ...g, dirs, root, state, store, tick, record, finish, outcome, end, log };
};
const MORNING = '2026-12-28-morning';
const EVENING = '2026-12-28-evening';

section('cloud: the two daily videos');
await test('from the choice of the growth engine to a video ready to be handed over, one step per tick', async () => {
  const w = world();
  assert.deepEqual((await w.tick('2026-12-28T04:00:00Z')).slots, [], 'before 05:30 nothing happens');
  assert.equal((await w.tick('2026-12-28T04:40:00Z')).slots[0].status, 'running');
  const first = await w.record(MORNING);
  assert.deepEqual([first.renderId, first.chosenFrom, first.sourceCommit, first.executions.length, first.publishAt], [RENDER, 'selection', COMMIT, 1, '2026-12-28T08:00:00.000Z']);
  assert.deepEqual([...w.executions.values()].map((e) => e.args), [['run', '--request', first.requestId]]);
  // Still running: nothing new, however many ticks.
  for (const m of ['05', '25', '45']) await w.tick(`2026-12-28T05:${m}:00Z`);
  assert.equal(w.executions.size, 1);
  await w.finish(MORNING);
  assert.equal((await w.tick('2026-12-28T06:05:00Z')).slots[0].status, 'ready');
  assert.deepEqual((await w.record(MORNING)).history.map((h) => h.status), ['planned', 'running', 'rendered', 'ready']);
  const doc = JSON.parse((await w.store.read(`handoff/shadow/${MORNING}.json`))!.text) as Record<string, never> & { video: Record<string, unknown>; platformMetadata: Record<string, string> };
  assert.deepEqual([doc.publishable, doc.video.kind, doc.video.distributionEnabled, doc.publishAt], [false, 'subtitled', true, '2026-12-28T08:00:00.000Z']);
  assert.match(String(doc.video.object), /video-final\.mp4$/); // valid cached result, even if its old distribution flag was false
  assert.ok(doc.platformMetadata.instagramCaption.length > 20);
});
await test('a missing subtitled derivative never falls back to the narrated video', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.finish(MORNING);
  const { results } = await w.record(MORNING);
  const name = `${results}/result.json`;
  const found = (await w.store.read(name))!;
  const result = JSON.parse(found.text);
  result.derivatives.subtitled = null;
  await w.store.write(name, JSON.stringify(result), found.generation);
  const bad = await w.tick('2026-12-28T05:05:00Z');
  assert.match(bad.alerts.join(), /required video with subtitles is missing/);
  assert.equal(await w.store.read(`handoff/shadow/${MORNING}.json`), null);
  await w.finish(MORNING);
  await w.tick('2026-12-28T05:25:00Z');
  const h = JSON.parse((await w.store.read(`handoff/shadow/${MORNING}.json`))!.text);
  assert.equal(h.video.kind, 'subtitled');
});
await test('dry run: says what it would do, writes nothing, starts nothing', async () => {
  const w = world();
  const report = await w.tick('2026-12-28T04:40:00Z', { mode: 'dry-run', archive: true });
  assert.deepEqual([report.slots[0].status, report.slots[0].renderId, w.executions.size, (await w.store.list('')).length], ['would-start', RENDER, 0, 0]);
  assert.ok(w.calls.every((c) => c.startsWith('GET ')));
});
await test('the state of the repository is only read', async () => {
  const w = world();
  const picture = () => (readdirSync(w.root, { recursive: true }) as string[]).filter((f) => !f.startsWith('store') && statSync(path.join(w.root, f)).isFile()).sort().map((f) => [f, readFileSync(path.join(w.root, f), 'utf8')]);
  const before = picture();
  for (const at of ['04:40', '05:00', '15:10', '18:40']) await w.tick(`2026-12-28T${at}:00Z`);
  await w.finish(MORNING);
  await w.tick('2026-12-28T06:05:00Z');
  assert.deepEqual(picture(), before);
});
await test('two ticks at once: one record, one execution', async () => {
  const w = world();
  await Promise.all([w.tick('2026-12-28T04:40:00Z'), w.tick('2026-12-28T04:40:00Z')]);
  assert.equal(w.executions.size, 1);
  assert.match(w.log.join('\n'), /another run is taking care/);
});
await test('the same video is never in two slots: the second waits for the next selection', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.finish(MORNING);
  await w.tick('2026-12-28T06:05:00Z');
  const wait = (await w.tick('2026-12-28T15:10:00Z')).slots.find((s) => s.slot === EVENING)!;
  assert.deepEqual([wait.status, w.executions.size], ['waiting', 1]);
  assert.match(wait.detail, new RegExp(`already the video of ${MORNING}`));
  w.state({ status: 'ready', request: OTHER });
  await w.tick('2026-12-28T15:30:00Z');
  assert.equal((await w.record(EVENING)).renderId, 'guess-character:bleach:rukia-kuchiki@en');
});
await test('backlog first, as for the daily agent: a queued or rendered video that is not published yet', async () => {
  const w = world({ status: 'backlog', backlog: { unpublished: [], unfinished: [], inProgress: [{ id: '0001-x.json', state: 'queue-file' }] } });
  writeFileSync(path.join(w.dirs.queue, '0001-x.json'), JSON.stringify(MIKASA));
  await w.tick('2026-12-28T04:40:00Z');
  assert.deepEqual((({ renderId, chosenFrom }) => [renderId, chosenFrom])(await w.record(MORNING)), [RENDER, 'backlog']);
  const none = world({ status: 'backlog', backlog: { unpublished: [], unfinished: [], inProgress: [{ id: '0002-y.json', state: 'queue-file' }] } });
  assert.equal((await none.tick('2026-12-28T04:40:00Z')).slots[0].status, 'waiting');
});
await test('nothing valid to make: it says so, chooses nothing else, and in the end the slot is missed', async () => {
  for (const next of [{ status: 'blocked', reason: 'no candidate' }, { status: 'ready', request: { template: 'characterJourney', anime: 'naruto', subject: 'nobody-at-all' } }]) {
    const w = world(next);
    // An earlier slot: the orchestrator was already at work.
    await w.store.write('orchestration/shadow/2026-12-27-evening.json', JSON.stringify({ status: 'published', renderId: 'x' }));
    const report = await w.tick('2026-12-28T04:40:00Z');
    assert.deepEqual([report.slots[0].status, report.alerts.length, w.executions.size], ['waiting', 1, 0]);
    assert.equal((await w.tick('2026-12-28T07:45:00Z')).slots[0].status, 'missed');
    assert.deepEqual((await w.tick('2026-12-28T08:45:00Z')).slots, []);
  }
});
await test('switched on in the middle of a day: slots already over are not counted as missed', async () => {
  const w = world();
  assert.deepEqual((await w.tick('2026-12-28T12:00:00Z')).slots, []);
});

await test('no run for a whole evening, or for days: the slots are said to be missed, and their video goes to the next one', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.finish(MORNING);
  await w.tick('2026-12-28T06:05:00Z');
  w.state({ status: 'ready', request: OTHER });
  // Nothing from the 28th at 07:05 to the 30th at 05:40 (Rome).
  const report = await w.tick('2026-12-30T04:40:00Z');
  assert.deepEqual(report.slots.map((s) => [s.slot, s.status]), [[MORNING, 'ready'], [EVENING, 'missed'], ['2026-12-29-morning', 'missed'], ['2026-12-29-evening', 'missed'], ['2026-12-30-morning', 'running']]);
  assert.equal(report.alerts.length, 3);
  assert.deepEqual([w.executions.size, (await w.tick('2026-12-30T05:00:00Z')).alerts], [2, []]);
});
await test('the nights the clocks change: both slots of the day once, at the right moment, however the runs fall', async () => {
  for (const [day, morningStart, eveningStart] of [['2026-03-29', '03:30', '14:00'], ['2026-10-25', '04:30', '15:00']]) {
    const w = world();
    // A run every 10 minutes for the whole day, in UTC.
    for (let t = Date.parse(`${day}T00:00:00Z`) - 3 * 3_600_000; t < Date.parse(`${day}T22:59:00Z`); t += 600_000) {
      if (t === Date.parse(`${day}T12:00:00Z`)) {
        await w.finish(`${day}-morning`);
        w.state({ status: 'ready', request: OTHER });
      }
      await w.tick(new Date(t).toISOString());
    }
    const asked = await Promise.all(['morning', 'evening'].map(async (s) => (await w.record(`${day}-${s}`)).executions.map((e) => e.askedAt.slice(11, 16))));
    assert.deepEqual(asked, [[morningStart], [eveningStart]], day);
  }
});

section('cloud: when something goes wrong');
await test('requests come only from the commit of the installed image', async () => {
  const w = world();
  await assert.rejects(() => w.tick('2026-12-28T04:40:00Z', { commit: 'b'.repeat(40) }), /installed image is of commit a+, this checkout is b+/);
  assert.equal((await w.store.list('')).length, 0);
});
await test('an execution that ends without a result: one more, and not a third', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.outcome(MORNING, 1, 'upload: 503');
  assert.equal((await w.tick('2026-12-28T05:00:00Z')).slots[0].status, 'running');
  assert.equal(w.executions.size, 1, 'Cloud Run is still trying by itself');
  w.end(0);
  await w.tick('2026-12-28T05:20:00Z');
  assert.equal(w.executions.size, 2);
  const args = [...w.executions.values()].map((e) => e.args.join(' '));
  assert.equal(args[0], args[1], 'same request: it goes on from the last finished stage');
  w.end(1);
  const report = await w.tick('2026-12-28T05:40:00Z');
  assert.deepEqual([report.slots[0].status, w.executions.size], ['failed', ORCHESTRATOR_LIMITS.executions]);
  assert.match(report.alerts[0], /2 executions without a result: upload: 503/);
  assert.deepEqual((await w.tick('2026-12-28T06:00:00Z')).alerts, [], 'said once');
});
await test('an error that can not change ends the slot at once', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.outcome(MORNING, 4, 'the voice does not fit');
  assert.equal((await w.tick('2026-12-28T05:00:00Z')).slots[0].status, 'failed');
  assert.equal(w.executions.size, 1);
});
await test('the answer of Cloud Run is lost: nobody starts a second one before looking', async () => {
  const w = world();
  w.control.before = (call) => (call.endsWith(':run') ? 'lost' : undefined);
  assert.equal((await w.tick('2026-12-28T04:40:00Z')).alerts.length, 1);
  assert.equal((await w.record(MORNING)).executions[0].name, null);
  w.control.before = () => undefined;
  await w.tick('2026-12-28T04:45:00Z');
  assert.equal(w.executions.size, 1);
  await w.finish(MORNING);
  assert.equal((await w.tick('2026-12-28T05:05:00Z')).slots[0].status, 'ready');
  assert.equal(w.executions.size, 1);
});
await test('the answer is lost and the worker is slow: found by its report, never doubled, never given up while it works', async () => {
  const w = world();
  w.control.before = (call) => (call.endsWith(':run') ? 'lost' : undefined);
  await w.tick('2026-12-28T04:40:00Z');
  w.control.before = () => undefined;
  const { requestId } = await w.record(MORNING);
  await w.store.write(`shadow/executions/2026-12-28/${requestId}.social-media-1.0.json`, JSON.stringify({ status: 'RUNNING', cache: { hits: 0, misses: 0 }, billable: null }));
  // Long after the ten minutes of patience.
  const { slots } = await w.tick('2026-12-28T05:30:00Z');
  assert.deepEqual([slots[0].status, w.executions.size, (await w.record(MORNING)).executions[0].name], ['running', 1, 'social-media-1']);
  w.end(0);
  await w.tick('2026-12-28T05:50:00Z');
  assert.equal(w.executions.size, 2, 'ended without a result: one more');
  w.end(1);
  delete [...w.executions.values()][0].completionTime;
  assert.equal((await w.tick('2026-12-28T06:10:00Z')).slots[0].status, 'running', 'the first one is still at work');
});
await test('stopped between two steps, wherever: the next run goes on, one execution', async () => {
  for (let stop = 1; stop < 12; stop++) {
    const w = world();
    const { write } = w.store;
    let writes = 0;
    w.store.write = async (...args) => {
      if (++writes === stop) throw new Error('GitHub stopped the run');
      return write.apply(w.store, args);
    };
    await w.tick('2026-12-28T04:40:00Z').catch(() => undefined);
    w.store.write = write;
    // What a worker that has started leaves.
    const request = /^requests\/(job-\w+)\.json$/.exec((await w.store.list('requests/'))[0]?.name ?? '')?.[1];
    if (w.executions.size) await w.store.write(`shadow/executions/2026-12-28/${request}.social-media-1.0.json`, JSON.stringify({ status: 'RUNNING', cache: { hits: 0, misses: 0 }, billable: null }));
    for (const at of ['05:00', '05:20', '05:40']) await w.tick(`2026-12-28T${at}:00Z`);
    assert.equal(w.executions.size, 1, `stopped at write ${stop}`);
    await w.finish(MORNING);
    assert.equal((await w.tick('2026-12-28T06:05:00Z')).slots[0].status, 'ready', String(stop));
    if (writes < stop) break;
  }
});
await test('a new image after a failed execution: the attempts already made are passed on', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.outcome(MORNING, 1, 'upload: 503');
  w.end(0);
  const next = 'b'.repeat(40);
  w.jobs.get('social-media')!.labels!['source-commit'] = next;
  await w.tick('2026-12-28T05:20:00Z', { commit: next });
  const { requestId, attemptsBefore } = await w.record(MORNING);
  assert.deepEqual([[...w.executions.values()][1].args, attemptsBefore], [['run', '--request', requestId, '--attempts-before', '3'], 3]);
});
await test('refused by Cloud Run: nothing is counted as started, and the next tick tries again', async () => {
  const w = world();
  w.control.before = (call) => (call.endsWith(':run') ? 403 : undefined);
  assert.match((await w.tick('2026-12-28T04:40:00Z')).alerts[0], /403/);
  assert.deepEqual((({ status, executions }) => [status, executions.length])(await w.record(MORNING)), ['planned', 0]);
  w.control.before = () => undefined;
  assert.equal((await w.tick('2026-12-28T05:00:00Z')).slots[0].status, 'running');
});
await test('a new image between choice and start: same video, request written again for the new commit', async () => {
  const w = world();
  w.control.before = (call) => (call.endsWith(':run') ? 409 : undefined);
  assert.deepEqual((await w.tick('2026-12-28T04:40:00Z')).alerts, []);
  const before = await w.record(MORNING);
  w.control.before = () => undefined;
  const next = 'b'.repeat(40);
  w.jobs.get('social-media')!.labels!['source-commit'] = next;
  await w.tick('2026-12-28T05:00:00Z', { commit: next });
  const after = await w.record(MORNING);
  assert.deepEqual([after.renderId, after.sourceCommit, after.executions.length], [before.renderId, next, 1]);
  assert.notEqual(after.requestId, before.requestId);
  assert.deepEqual([...w.executions.values()][0].args, ['run', '--request', after.requestId]);
});
await test('a result with a missing or different file is never handed over', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z');
  await w.finish(MORNING);
  const { results } = await w.record(MORNING);
  await w.store.write(`${results}/source/a.mp4`, 'short');
  const report = await w.tick('2026-12-28T05:05:00Z');
  assert.match(report.alerts[0], /missing or different in the store: source\/a\.mp4/);
  assert.equal(await w.store.read(`handoff/shadow/${MORNING}.json`), null);
});
await test('monthly limit reached: nothing starts, and it is said', async () => {
  const w = world();
  await w.store.write('shadow/executions/2026-12-01/x.json', JSON.stringify({ status: 'SUCCESS', cache: { hits: 0, misses: 0 }, billable: { vcpuSeconds: 500, gibSeconds: 1000 } }));
  assert.match((await w.tick('2026-12-28T04:40:00Z', { monthlyVcpuSeconds: 500 })).alerts[0], /500 vCPU seconds used this month, the limit is 500/);
  assert.equal(w.executions.size, 0);
  assert.equal((await w.tick('2026-12-28T05:00:00Z', { monthlyVcpuSeconds: 501 })).slots[0].status, 'running');
});

section('cloud: after the video');
await test('scheduled and published come from the receipts; the archive gets video, subtitled version, cover of the engine and receipts once', async () => {
  const real = JSON.parse(readFileSync(path.join(pipelineDirs().historyFile), 'utf8')) as { records: Record<string, { renderId: string; platforms: { platform: string; status: string }[] }> };
  const sample = Object.values(real.records).find((r) => r.platforms.length === PLATFORMS.length)!;
  const w = world();
  w.addJob('social-archive', 1);
  await w.tick('2026-12-28T04:40:00Z', { archive: true });
  await w.finish(MORNING);
  const ready = await w.tick('2026-12-28T05:05:00Z', { archive: true });
  assert.match(ready.archive!, /^3 to do: social-archive-/);
  assert.equal(JSON.parse((await w.store.read(`handoff/shadow/${MORNING}.json`))!.text).video.validation, 'SUCCESS');
  assert.equal((await w.tick('2026-12-28T05:25:00Z', { archive: true })).archive, '3 to do, an archive run is recent');
  const receipts = (status: string) => ({ [RENDER]: { ...sample, renderId: RENDER, contentId: RENDER.replace('@en', ''), template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', platforms: sample.platforms.map((p) => ({ ...p, status, publishedAt: status === 'published' ? '2026-12-28T08:00:00Z' : null })) } });
  w.state({ status: 'blocked' }, receipts('scheduled'));
  for (const at of ['06:05', '06:25']) assert.equal((await w.tick(`2026-12-28T${at}:00Z`, { archive: true })).slots[0].status, 'scheduled');
  w.state({ status: 'blocked' }, receipts('published'));
  assert.equal((await w.tick('2026-12-28T12:37:00Z', { archive: true })).slots[0].status, 'published');
  assert.deepEqual((await w.store.list('archive/pending/')).map((o) => o.name.split('/')[2].split('-')[0]), ['engineCover', 'receipts', 'receipts', 'subtitled', 'video']);
});
await test('production: a lane, a folder of the archive and records of its own; the hand-off may be published', async () => {
  const w = world();
  const seen: string[][] = [];
  const publisher = { tick: async (slots: readonly { id: string }[]) => (seen.push(slots.map((s) => s.id)), { publisher: 'off' as const, slots: [], alerts: ['said by the publisher'], receiptsWaiting: [], stopped: null }) };
  await w.tick('2026-12-28T04:40:00Z', { mode: 'production', archive: true, publisher });
  const name = `orchestration/production/${MORNING}.json`;
  const { results, renderId, requestId } = JSON.parse((await w.store.read(name))!.text) as SlotRecord;
  assert.match(results!, /^production\/renders\//);
  const files: Record<string, { sha256: string; bytes: number }> = {};
  for (const rel of ['source/a.cover.png', 'media/derivatives/video-narrated.mp4', 'media/derivatives/video-final.mp4']) {
    await w.store.write(`${results}/${rel}`, rel);
    files[rel] = { sha256: sha256(rel), bytes: rel.length };
  }
  const result = (lane: string) => JSON.stringify({ contract: 'cloud-result/1', status: 'SUCCESS', lane, renderId, requestId, imageCommit: COMMIT, files, derivatives: { narrated: { file: 'derivatives/video-narrated.mp4', sha256: files['media/derivatives/video-narrated.mp4'].sha256, status: 'SUCCESS', distributionEnabled: true }, subtitled: { file: 'derivatives/video-final.mp4', sha256: files['media/derivatives/video-final.mp4'].sha256, status: 'SUCCESS', distributionEnabled: true } } });
  await w.store.write(`${results}/result.json`, result('shadow'));
  assert.match((await w.tick('2026-12-28T05:05:00Z', { mode: 'production' })).alerts.join(), /is not the result of/, 'a test video never enters production');
  await w.store.write(`${results}/result.json`, result('production'));
  const report = await w.tick('2026-12-28T05:25:00Z', { mode: 'production', archive: true, publisher });
  const doc = JSON.parse((await w.store.read(`handoff/production/${MORNING}.json`))!.text) as { publishable: boolean; durationSeconds: number };
  assert.deepEqual([doc.publishable, doc.durationSeconds > 10, report.alerts, seen.at(-1)!.includes(MORNING)], [true, true, ['said by the publisher'], true]);
  const items = await Promise.all((await w.store.list('archive/pending/')).map(async (o) => JSON.parse((await w.store.read(o.name))!.text) as { area: string }));
  assert.ok(items.length === 3 && items.every((i) => i.area === 'production'));
  assert.equal((await w.store.list('orchestration/shadow/')).length, 0);
  // A dry run never reaches the publisher.
  await w.tick('2026-12-28T05:45:00Z', { mode: 'dry-run', publisher });
  assert.equal(seen.length, 2);
});
await test('briefs are asked for the videos chosen, only with an archive to carry them, and a failure stops nothing', async () => {
  const w = world();
  w.addJob('social-archive', 1);
  const seen: string[][] = [];
  const briefs = { tick: async (chosen: readonly { slot: { id: string }; renderId: string }[]) => (seen.push(chosen.map((c) => `${c.slot.id} ${c.renderId}`)), { made: ['x.r1'], alerts: [] }) };
  await w.tick('2026-12-28T04:40:00Z', { briefs });
  const report = await w.tick('2026-12-28T04:45:00Z', { briefs, archive: true });
  assert.deepEqual([seen, report.briefs], [[[`${MORNING} ${RENDER}`]], ['x.r1']]);
  const broken = await w.tick('2026-12-28T05:05:00Z', { briefs: { tick: async () => Promise.reject(new Error('no catalog')) }, archive: true });
  assert.deepEqual([broken.alerts, broken.slots[0].status], [['briefs: no catalog'], 'running']);
});
await test('an archive that does not work is said, and changes nothing for the video', async () => {
  const w = world();
  await w.tick('2026-12-28T04:40:00Z', { archive: true });
  await w.finish(MORNING);
  const report = await w.tick('2026-12-28T05:05:00Z', { archive: true });
  assert.deepEqual([report.slots[0].status, report.alerts], ['ready', []]);
  assert.match(report.archive!, /there is no job social-archive/);
});
rmSync(temp, { recursive: true, force: true });
