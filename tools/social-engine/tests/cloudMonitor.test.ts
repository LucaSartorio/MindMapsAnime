/** Cloud layer, the monitor: what is wrong, who is told and how often, what it costs, and the watcher outside GitHub. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { runArchive, type ArchiveItem } from '../cloud/archive';
import { costBook, monthlyReport, NOT_KNOWN, PRICES } from '../cloud/costs';
import { findings, MONITOR, type Facts, type Finding, type SlotFacts } from '../cloud/monitor/checks';
import { lastRuns, WATCHED } from '../cloud/monitor/github';
import { Monitor, monitorName, watchMarkdown, type Daily, type MonitorState } from '../cloud/monitor/monitor';
import { advance, annotation, awaitingRepositoryState, keyOf, NOTICES, noticeText, type Entry } from '../cloud/monitor/notices';
import type { SlotRecord, TickReport } from '../cloud/orchestrate';
import type { PublishingState } from '../cloud/publish/publisher';
import { slotOf } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { sha256 } from '../pipeline/storyOutputs';
import { REPO_ROOT } from '../render/paths';
import { COMMIT, fakeDrive, fakeGoogle } from './cloudFixtures';
import { section, test } from './harness';
import { DAY, historyOf, recordOf, RENDER, scheduledAll } from './publishFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-monitor-'));
const M = `${DAY}-morning`;
const job = (name: string, completionStatus = 'EXECUTION_SUCCEEDED') => ({ name, job: { name, etag: '1', template: { template: { containers: [{ image: 'x' }] } }, latestCreatedExecution: { name: `${name}-1`, completionStatus } } });
const report = (requestId: string, status: string) => ({ requestId, status }) as Facts['reportsToday'][number];
const facts = (extra: Partial<Facts> = {}): Facts => ({
  now: new Date(`${DAY}T07:00:00Z`), mode: 'production', publisher: 'metricool-api', archiveOn: true, slots: [], history: historyOf(recordOf(RENDER)), tick: { alerts: [], publishing: null }, tickError: null, lastTickAt: `${DAY}T06:40:00Z`,
  jobs: [job('social-media'), job('social-archive')], archive: { total: 0, due: 0, urgent: false, videos: false, stuck: [], oldest: null }, archiveReport: null, reportsToday: [], runsPerDay: 20, backlog: 0,
  usage: { vcpuSeconds: 28_000, vcpuLimit: 60_000, projectedUsd: 1.3, budgetUsd: 3, bucketGib: 2.6, bucketLimitGib: 10 }, bucketGibBefore: 2.5, drive: { usedBytes: 5, limitBytes: 15 }, workflows: [], workflowsError: null, ...extra,
});
const slot = (record: Partial<SlotRecord> | null, publishing: Partial<PublishingState> | null = null, handoff: object | null = { video: { validation: 'SUCCESS' }, cover: {} }): SlotFacts => ({ slot: slotOf(DAY, 'morning'), record: record && ({ renderId: RENDER, detail: 'because', executions: [{}], ...record } as SlotRecord), handoff: handoff as SlotFacts['handoff'], publishing: publishing && ({ detail: 'because', publisher: 'metricool-api', receipts: [], targets: {}, manifest: null, alerted: [], ...publishing } as PublishingState) });
const seen = (extra: Partial<Facts>) => findings(facts(extra)).map((f) => `${f.code} ${f.severity} ${f.recovery}`);
const at = (time: string) => new Date(`${DAY}T${time}:00Z`);

section('monitor: what is wrong');
await test('nothing wrong: nothing said', () => {
  assert.deepEqual(seen({}), []);
  assert.deepEqual(seen({ slots: [slot({ status: 'running' }), slot(null)] }), []);
  assert.deepEqual(seen({ slots: [slot({ status: 'scheduled' }, { status: 'scheduled' })] }), []);
});
await test('worker SUCCESS and legacy PASS are valid; failures and unknown states still alert', () => {
  for (const validation of ['SUCCESS', 'PASS', 'FAILED', 'FAIL', 'UNKNOWN', undefined]) {
    const result = seen({ slots: [slot({ status: 'ready' }, { status: 'open' }, { video: { validation }, cover: {} })] });
    assert.equal(result.some((f) => f.startsWith('video-not-valid')), validation !== 'SUCCESS' && validation !== 'PASS', String(validation));
  }
});
await test('every trouble asked for has its finding, and says whether it repairs itself', () => {
  const cases: [string, Partial<Facts>, string][] = [
    ['slot missing', { slots: [slot({ status: 'missed' })] }, 'slot-missed critical person'],
    ['render failed', { slots: [slot({ status: 'failed', detail: '2 executions without a result: out of memory' })] }, 'render-failed critical person'],
    ['render repeated', { slots: [slot({ status: 'running', executions: [{ name: 'a', askedAt: '' }, { name: 'b', askedAt: '' }] })] }, 'render-repeated warning automatic'],
    ['late', { now: at('07:31'), slots: [slot({ status: 'running' })] }, 'video-late critical automatic'],
    ['video not valid', { slots: [slot({ status: 'failed', detail: 'exit 5: SOURCE_FRAMES' })] }, 'video-not-valid critical person'],
    ['video not valid, handed over', { slots: [slot({ status: 'ready' }, { status: 'open' }, { video: { validation: 'FAILED' }, cover: {} })] }, 'video-not-valid critical person'],
    ['no cover at all', { slots: [slot({ status: 'ready' }, { status: 'open' }, { video: { validation: 'SUCCESS' }, cover: null })] }, 'cover-missing warning person'],
    ['no artistic cover', { tick: { alerts: [`${M}: no artistic cover: the one of the engine is used`], publishing: null } }, 'cover-missing warning person'],
    ['nobody took it', { now: at('07:45'), slots: [slot({ status: 'ready' })] }, 'not-scheduled critical person'],
    ['still not scheduled', { now: at('07:45'), slots: [slot({ status: 'ready' }, { status: 'open' })] }, 'not-scheduled critical automatic'],
    ['blocked', { now: at('07:45'), slots: [slot({ status: 'ready' }, { status: 'blocked' })] }, 'not-scheduled critical person'],
    ['blocked early by another post', { now: at('05:31'), slots: [slot({ status: 'ready' }, { status: 'blocked', alerted: ['blocked: because'] })], tick: { alerts: [`${M}: blocked: because`], publishing: null } }, 'not-scheduled critical person'],
    ['perhaps two posts', { slots: [slot({ status: 'ready' }, { status: 'scheduled', alerted: ['two-tiktok'] })] }, 'duplicate critical person'],
    ['planner without cover', { tick: { alerts: [`${M}: instagram: the planner does not show the cover`], publishing: null } }, 'cover-missing warning person'],
    ['the part before is not out', { tick: { alerts: [`${M}: tiktok: waits for x, which is not out there`], publishing: null } }, 'orchestrator-alert warning person'],
    ['missed', { now: at('08:45'), slots: [slot({ status: 'ready' }, { status: 'missed' })] }, 'not-scheduled critical person'],
    ['publication failed', { slots: [slot({ status: 'ready' }, { status: 'attention' })] }, 'publication-failed critical person'],
    ['no receipt of the agent', { now: at('08:45'), slots: [slot({ status: 'ready' }, { status: 'missed', publisher: 'connector', manifest: `${M}.r1` })] }, 'receipts-missing critical person'],
    ['never confirmed', { now: new Date('2027-01-17T09:00:00Z'), lastTickAt: null, history: historyOf(recordOf(RENDER, scheduledAll(`${DAY}T09:00:00+01:00`))), slots: [slot({ status: 'scheduled' }, { status: 'scheduled' })] }, 'receipts-missing warning person'],
    ['receipts only in the bucket', { now: at('21:00'), lastTickAt: null, slots: [slot({ status: 'ready' }, { status: 'scheduled', receipts: ['r1'] })], tick: { alerts: [], publishing: { publisher: 'metricool-api', slots: [], alerts: [], receiptsWaiting: ['r1'], stopped: null } } }, 'receipts-missing warning person'],
    ['Metricool, passing', { tick: { alerts: [`${M}: publishing: planner: 503`], publishing: null } }, 'metricool-error warning automatic'],
    ['Metricool, token', { tick: { alerts: [`${M}: publishing: 401 token`], publishing: { publisher: 'metricool-api', slots: [], alerts: [], receiptsWaiting: [], stopped: '401 token' } } }, 'metricool-refused critical person'],
    ['Drive permission', { archiveReport: { needsPerson: 'Google no longer accepts the permission given to Drive' } as Facts['archiveReport'] }, 'drive-permission critical person'],
    ['Drive full', { archiveReport: { needsPerson: 'no space left in Google Drive' } as Facts['archiveReport'] }, 'drive-full critical person'],
    ['Drive nearly full', { drive: { usedBytes: 14, limitBytes: 15 } }, 'drive-nearly-full warning person'],
    ['files given up', { archive: { total: 1, due: 0, urgent: false, videos: false, stuck: [{ name: 'a', lastError: 'b' } as ArchiveItem], oldest: `${DAY}T06:00:00Z` } }, 'archive-stuck warning person'],
    ['files late', { archive: { total: 9, due: 9, urgent: false, videos: false, stuck: [], oldest: '2027-01-13T06:00:00Z' } }, 'archive-late warning automatic'],
    ['Cloud Run failed', { jobs: [job('social-media'), job('social-archive', 'EXECUTION_FAILED')] }, 'execution-failed warning automatic'],
    ['job gone', { jobs: [{ name: 'social-media', job: null }, job('social-archive')] }, 'job-missing critical person'],
    ['workflow failed', { workflows: [{ workflow: 'social-render.yml', conclusion: 'failure', at: 'x', url: 'https://github.com/x' }] }, 'workflow-failed warning person'],
    ['silent orchestrator', { lastTickAt: '2027-01-14T12:00:00Z' }, 'orchestrator-idle critical person'],
    ['broken orchestrator', { tick: null, tickError: 'the installed image is of commit x' }, 'orchestrator-failed critical person'],
    ['backlog', { backlog: 5 }, 'backlog warning person'],
    ['same request again and again', { reportsToday: ['ERROR', 'ERROR', 'ERROR', 'ERROR'].map((s) => report('r', s)) }, 'retry-loop warning automatic'],
    ['many runs', { reportsToday: Array.from({ length: 16 }, (_, i) => report(`r${i}`, 'SUCCESS')) }, 'runs-limit warning person'],
    ['computing', { usage: { ...facts().usage!, vcpuSeconds: 60_000 } }, 'compute-limit critical person'],
    ['budget', { usage: { ...facts().usage!, projectedUsd: 2.5 } }, 'budget warning person'],
    ['bucket', { usage: { ...facts().usage!, bucketGib: 8.5 } }, 'bucket-large warning person'],
    ['bucket grows', { usage: { ...facts().usage!, bucketGib: 6 }, bucketGibBefore: 3 }, 'bucket-grows warning person'],
    ['something else', { tick: { alerts: ['cleanup: 412 objects changed'], publishing: null } }, 'orchestrator-alert warning person'],
  ];
  for (const [what, extra, expected] of cases) assert.deepEqual(seen(extra), [expected], what);
  const twice = findings(facts({ slots: [slot({ status: 'scheduled' }, { status: 'scheduled' }), { ...slot({ status: 'ready' }, { status: 'open' }), slot: slotOf(DAY, 'evening') }] }));
  assert.deepEqual(twice.map(keyOf), [`duplicate:${RENDER}`]);
});
await test('outside production nobody waits for the video: never critical, and publishing is not looked at', () => {
  assert.deepEqual(seen({ mode: 'shadow', slots: [slot({ status: 'missed' })] }), ['slot-missed warning person']);
  assert.deepEqual(seen({ mode: 'shadow', now: at('07:45'), slots: [slot({ status: 'ready' })] }), []);
});
await test('no advice ever asks to lower quality, hours or networks', () => {
  const text = readFileSync(new URL('../cloud/monitor/checks.ts', import.meta.url), 'utf8');
  assert.doesNotMatch(text, /(lower|reduce).{0,30}(bitrate|resolution|quality|crf)/i);
});

section('monitor: who is told');
const F: Finding = { code: 'budget', subject: 'month', severity: 'warning', recovery: 'person', cause: 'c', action: 'a' };
const walk = (list: [hours: number, found: Finding[]][]) => {
  let entries: Record<string, Entry> = {};
  return list.map(([h, found]) => {
    const r = advance(entries, found, new Date(Date.parse(`${DAY}T00:00:00Z`) + h * 3_600_000));
    entries = r.entries;
    return r.due.map((d) => `${d.reason} ${d.level}`).join() + r.resolved.map((x) => `resolved ${x.code}`).join();
  });
};
await test('a pending repository history entry is not notified until the follow window ends', () => {
  const blocked = findings(facts({ now: at('07:45'), slots: [slot({ status: 'ready' }, { status: 'blocked', detail: 'the video is not in history.json: its receipts could not be applied (was it queued?)' })] }));
  assert.equal(blocked.length, 1);
  assert.equal(awaitingRepositoryState(blocked[0]), true);
  const first = advance({}, blocked, at('07:45'), awaitingRepositoryState);
  assert.equal(first.due.length, 0);
  assert.equal(first.entries[keyOf(blocked[0])].notifiedAt, null);
  const recovered = advance(first.entries, [], at('07:50'));
  assert.equal(recovered.due.length, 0);
  assert.equal(recovered.resolved.length, 1);
  const timeout = advance(first.entries, blocked, at('08:00'));
  assert.equal(timeout.due.length, 1);
  assert.equal(timeout.due[0].level, 'critical');
  for (const detail of ['the slot is already used by another video; the video is not in history.json: its receipts could not be applied (was it queued?)', 'history.json says failed, not rendered', 'provider refused']) {
    const [hard] = findings(facts({ now: at('07:45'), slots: [slot({ status: 'ready' }, { status: 'blocked', detail })] }));
    assert.equal(awaitingRepositoryState(hard), false, detail);
    assert.equal(advance({}, [hard], at('07:45'), awaitingRepositoryState).due.length, 1);
  }
  const missed = findings(facts({ now: at('08:45'), slots: [slot({ status: 'ready' }, { status: 'missed' })] }));
  assert.equal(advance({}, missed, at('08:45'), awaitingRepositoryState).due.length, 1);
});
await test('a stale selection already queued during repository persistence is deferred, not a real duplicate post', () => {
  const alert = `${DAY}-evening: the selected content is refused: duplicate: ${RENDER} is already queued (0121-video.json)`;
  const found = findings(facts({ tick: { alerts: [alert], publishing: null } }));
  assert.equal(found.length, 1);
  assert.equal(awaitingRepositoryState(found[0]), true);
  const first = advance({}, found, at('07:00'), awaitingRepositoryState);
  assert.equal(first.due.length, 0);
  assert.equal(advance(first.entries, [], at('07:05')).due.length, 0);
  assert.equal(advance(first.entries, found, at('07:15')).due.length, 1);
  const actual = findings(facts({ slots: [slot({ status: 'ready' }, { status: 'scheduled', alerted: ['two-tiktok'] })] }));
  assert.equal(awaitingRepositoryState(actual[0]), false);
  assert.equal(advance({}, actual, at('07:00'), awaitingRepositoryState).due.length, 1);
  const unrelated = findings(facts({ tick: { alerts: [`${alert}; invalid data`], publishing: null } }));
  assert.equal(awaitingRepositoryState(unrelated[0]), false);
});
await test('once, then worse after a day, then once a day, then every three days', () => {
  assert.deepEqual(walk([[0, [F]], [1, [F]], [23, [F]], [24, [F]], [30, [F]], [48, [F]], [73, [F]], [96, [F]], [121, [F]]]), ['new warning', '', '', 'worse critical', '', 'still open critical', '', '', 'still open critical']);
});
await test('what repairs itself is told only if it lasts; what is over is never repeated; a notice is only written down', () => {
  const own = { ...F, recovery: 'automatic' as const };
  assert.deepEqual(walk([[0, [own]], [1, [own]], [1.5, []]]), ['', '', 'resolved budget']);
  assert.deepEqual(walk([[0, [own]], [NOTICES.automaticHours, [own]]]), ['', 'new warning']);
  assert.deepEqual(walk([[0, [{ ...F, once: true }]], [30, [{ ...F, once: true }]], [70, [{ ...F, once: true }]]]), ['new warning', '', '']);
  assert.deepEqual(walk([[0, [{ ...F, severity: 'notice' }]], [90, [{ ...F, severity: 'notice' }]]]), ['', '']);
});
await test('something that comes and goes is not new every time; worse is told at once', () => {
  assert.deepEqual(walk([[0, [F]], [1, []], [2, [F]], [3, []], [10, []], [11, [F]]]), ['new warning', 'resolved budget', '', 'resolved budget', '', 'new warning']);
  assert.deepEqual(walk([[0, [F]], [1, [{ ...F, severity: 'critical' }]], [2, [F]]]), ['new warning', 'worse critical', '']);
});
await test('a notice has cause, recovery and what to do; the text of others can not become a command of GitHub', () => {
  const [due] = advance({}, [{ ...F, cause: 'first\n::add-mask::x 100%' }], at('07:00')).due;
  for (const part of ['WARNING', 'budget:month', 'first', 'needs a person', 'Do: a']) assert.ok(noticeText(due).includes(part));
  assert.doesNotMatch(annotation(due), /\n/);
  assert.match(annotation(due), /^::warning title=budget%3Amonth::WARNING .*%0A::add-mask::x 100%25/);
});

section('monitor: a run');
const world = () => {
  const root = mkdtempSync(path.join(temp, 'm'));
  const dirs = pipelineDirs(root);
  mkdirSync(dirs.catalog, { recursive: true });
  const g = fakeGoogle();
  g.addJob('social-media', 1);
  g.addJob('social-archive', 1);
  const store = new FolderStore(path.join(root, 'store'));
  const tick: TickReport = { mode: 'shadow', at: '', rome: '', slots: [], alerts: [], briefs: [], publishing: null, batches: [], archive: null, cleanup: null, busy: [] };
  const run = (when: string, extra: Partial<ConstructorParameters<typeof Monitor>[0]> = {}, alerts: string[] = [], error: string | null = null) => new Monitor({ mode: 'shadow', publisher: 'off', archive: true, dirs, store, google: g.google, workflows: async () => [], log: () => undefined, now: () => new Date(when), ...extra }).run(error ? null : { ...tick, alerts }, error);
  const state = async () => JSON.parse((await store.read(monitorName('shadow')))!.text) as MonitorState;
  return { ...g, store, run, state };
};
await test('the same trouble at every run of a day: one notice; notes only in its own file', async () => {
  const w = world();
  const due: string[] = [];
  for (const h of ['05:00', '05:20', '06:00', '15:00', '18:00']) due.push(...(await w.run(`${DAY}T${h}:00Z`, {}, ['cleanup: 3 broken'])).due.map((d) => d.reason));
  assert.deepEqual([due, (await w.store.list('')).map((o) => o.name)], [['new'], [monitorName('shadow')]]);
  assert.equal((await w.state()).lastTickAt, `${DAY}T18:00:00.000Z`);
});
await test('one summary a day, also when the last run of the evening was lost', async () => {
  const w = world();
  const daily: (string | undefined)[] = [];
  for (const t of [`${DAY}T06:00:00Z`, `${DAY}T18:00:00Z`, `${DAY}T20:41:00Z`, `${DAY}T21:30:00Z`, '2027-01-16T05:00:00Z', '2027-01-18T05:00:00Z', '2027-01-18T06:00:00Z']) daily.push((await w.run(t)).daily?.date);
  assert.deepEqual(daily, [undefined, undefined, DAY, undefined, undefined, '2027-01-17', undefined]);
  const items = await Promise.all((await w.store.list('archive/pending/')).map(async (o) => JSON.parse((await w.store.read(o.name))!.text) as ArchiveItem));
  assert.deepEqual(items.map((i) => i.name).sort(), [`${DAY}-day.summary.report.json`, '2027-01-17-day.summary.report.json']);
  const body = (await w.store.read(items.find((i) => i.date === DAY)!.source))!.text;
  assert.ok(body.length < 4000);
  assert.ok((JSON.parse(body) as Daily).notKnown.some((x) => x.includes('ChatGPT')));
});
await test('dry run: shown and not written, and only a broken tick is told', async () => {
  const w = world();
  assert.deepEqual([(await w.run(`${DAY}T05:00:00Z`, { mode: 'dry-run' }, ['x'])).due, (await w.store.list('')).length], [[], 0]);
  const broken = await w.run(`${DAY}T05:00:00Z`, { mode: 'dry-run' }, [], 'the installed image is of commit x');
  assert.deepEqual(broken.due.map((d) => d.code), ['orchestrator-failed']);
  assert.match(watchMarkdown(broken).join('\n'), /orchestrator-failed:tick/);
});
await test('what the publisher says once is not hidden by another trouble of the same slot', () => {
  const codes = findings(facts({ slots: [slot({ status: 'ready' }, { status: 'attention', alerted: ['two-tiktok'] })], tick: { alerts: [`${M}: instagram: the planner does not show the cover`, `${M}: attention: because`], publishing: null } })).map((f) => f.code);
  assert.deepEqual(codes, ['duplicate', 'publication-failed', 'cover-missing']);
});
await test('a limit that was changed counts at once; a job that can not be read is not a job that is gone', async () => {
  const w = world();
  await w.store.write('shadow/executions/2027-01-02/r.e.0.json', JSON.stringify({ requestId: 'r', status: 'SUCCESS', attempt: 0, cache: { hits: 0, misses: 0 }, total: { seconds: 9 }, billable: { seconds: 9, vcpuSeconds: 900, gibSeconds: 900 } }));
  assert.deepEqual((await w.run(`${DAY}T05:00:00Z`)).found, []);
  assert.deepEqual((await w.run(`${DAY}T05:20:00Z`, { limits: { monthlyVcpuSeconds: 1000 } })).found.map((f) => f.code), ['compute-limit']);
  assert.equal((await w.run('2027-02-01T00:00:00Z')).found.some((f) => f.code === 'compute-limit'), false);
  const unread = { cloud: w.cloud, job: async () => Promise.reject(new Error('503')) };
  assert.equal((await w.run(`${DAY}T05:40:00Z`, { google: unread })).found.some((f) => f.code === 'job-missing'), false);
});
await test('two monitors at once: one tells', async () => {
  const w = world();
  const both = await Promise.all([1, 2].map(() => w.run(`${DAY}T05:00:00Z`, {}, ['x'])));
  assert.equal(both.reduce((t, r) => t + r.due.length, 0), 1);
});
await test('GitHub: the last finished run counts, cancelled ones say nothing; no answer is a note, not an alarm', async () => {
  const asked: string[] = [];
  const answer = (list: string[], status = 200) => (async (url: string | URL | Request, init?: RequestInit) => {
    asked.push(`${init?.method ?? 'GET'} ${String(url)}`);
    return new Response(JSON.stringify({ workflow_runs: list.map((conclusion) => ({ conclusion, updated_at: 'x', html_url: 'https://github.com/r' })) }), { status });
  }) as typeof fetch;
  const runs = await lastRuns({ repository: 'a/b', token: 't', fetch: answer(['cancelled', 'failure', 'success']) });
  assert.deepEqual(runs.map((r) => r.conclusion), WATCHED.map(() => 'failure'));
  assert.ok(asked.every((a) => a.startsWith('GET https://api.github.com/repos/a/b/actions/workflows/')));
  const none = await world().run(`${DAY}T05:00:00Z`, { workflows: () => lastRuns({ repository: 'a/b', token: 't', fetch: answer([], 403) }) });
  assert.deepEqual([none.found.map((f) => f.code), none.due], [['workflows-unknown'], []]);
  for (const f of WATCHED) assert.ok(readFileSync(path.join(REPO_ROOT, '.github/workflows', f), 'utf8'));
});
await test('the archive writes how full Drive is, and works when Drive does not say', async () => {
  for (const known of [true, false]) {
    const w = world();
    const drive = await fakeDrive();
    const client = drive.client();
    await w.store.write('archive/files/x.json', '{}');
    const { archiveItem, enqueue } = await import('../cloud/archive');
    await enqueue(w.store, archiveItem({ kind: 'report', area: 'test', subject: `${DAY}-day.summary`, date: DAY, source: 'archive/files/x.json', sha256: sha256('{}'), bytes: 2, now: at('05:00') }));
    const space = async () => (known ? { usedBytes: 14, limitBytes: 15 } : Promise.reject(new Error('no')));
    const r = await runArchive({ store: w.store, drive: { newId: () => client.newId(), put: (u, id) => client.put(u, id), space }, owner: 'a', log: () => undefined, now: () => at('05:00') });
    assert.deepEqual([r.archived, r.space], [1, known ? { usedBytes: 14, limitBytes: 15 } : null]);
    assert.deepEqual((await w.run(`${DAY}T06:00:00Z`)).found.map((f) => f.code), known ? ['drive-nearly-full'] : []);
    drive.close();
  }
});

section('costs');
await test('list price, permanent free tier, and what nobody here can know are three different things', () => {
  const book = costBook({ vcpuSeconds: 14_000, gibSeconds: 28_000, archiveSeconds: 1_800, bucketGib: 2.6, elapsedDays: 15, daysInMonth: 30 });
  const videos = book.lines[0];
  assert.deepEqual([videos.quantity, videos.listUsd, videos.afterFreeUsd], ['28000 vCPU-s, 56000 GiB-s', 0.616, 0]);
  assert.ok(book.projectedListUsd > book.projectedAfterFreeUsd && book.projectedAfterFreeUsd > 0, 'never free');
  assert.ok(book.lines.every((l) => l.basis === 'measured' || l.basis === 'assumed'));
  assert.ok(['billed', 'promotional credits'].every((x) => NOT_KNOWN.some((n) => n.startsWith(x))));
  // One quota for all the uses together, not one each.
  const large = costBook({ vcpuSeconds: PRICES.run.free.vcpuSeconds, gibSeconds: 0, archiveSeconds: 10_000, bucketGib: 0, elapsedDays: 30, daysInMonth: 30 });
  assert.equal(large.lines[1].afterFreeUsd > 0, true);
  assert.ok(book.projectedListUsd < MONITOR.budgetUsd * MONITOR.nearly, 'a normal month gives no warning');
});
await test('the first hours of a month are not multiplied by thirty', async () => {
  const store = new FolderStore(path.join(temp, 'costs'));
  await store.write('production/executions/2027-01-01/r.e.0.json', JSON.stringify({ requestId: 'r', status: 'SUCCESS', attempt: 0, cache: { hits: 0, misses: 0 }, total: { seconds: 220 }, billable: { seconds: 220, vcpuSeconds: 440, gibSeconds: 880 } }));
  const first = await monthlyReport(store, 'production', '2027-01', new Date('2027-01-01T05:00:00Z'));
  assert.equal(first.cost.month.lines[0].quantity, `${440 * 31} vCPU-s, ${880 * 31} GiB-s`);
});

section('the watcher outside GitHub');
await test('alerts: printed without --apply, once each, the address not in the repository, nothing else touched', () => {
  const infra = path.join(REPO_ROOT, 'tools/social-engine/cloud/infra');
  const bin = path.join(temp, 'bin');
  mkdirSync(bin);
  writeFileSync(path.join(bin, 'gcloud'), `#!/usr/bin/env bash
printf '%s\\n' "$*" >>"$FAKE_LOG"
for a in "$@"; do case "$a" in --policy-from-file=*) jq -c .conditions "\${a#*=}" >>"$FAKE_LOG.policies" ;; esac; done
case "$*" in
  *'channels list'*) { [ -n "$FAKE_ALL" ] || grep -q 'channels create' "$FAKE_LOG"; } && echo channels/1 ;;
  *'policies list'*) [ -n "$FAKE_ALL" ] && echo policies/1 ;;
esac
exit 0
`);
  chmodSync(path.join(bin, 'gcloud'), 0o755);
  let n = 0;
  const run = (args: string[], env: Record<string, string> = {}) => {
    const log = path.join(temp, `alerts-${++n}`);
    writeFileSync(log, '');
    const r = spawnSync(path.join(infra, 'setup-alerts.sh'), args, { encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, PROJECT: 'proj-test', ALERT_EMAIL: 'a@example.com', FAKE_LOG: log, FAKE_ALL: '', ...env } });
    return { ...r, log, changes: readFileSync(log, 'utf8').trim().split('\n').filter((c) => !/ list /.test(c)) };
  };
  const dry = run([]);
  assert.deepEqual([dry.status, dry.changes.filter(Boolean)], [0, []], dry.stderr);
  const real = run(['--apply']);
  assert.equal(real.status, 0, real.stderr);
  assert.deepEqual(real.changes.map((c) => c.split(' ').slice(0, 4).join(' ')), ['services enable monitoring.googleapis.com', 'beta monitoring channels create', 'monitoring policies create', 'monitoring policies create'].map((x) => x.split(' ').slice(0, 4).join(' ')).map((x, i) => (i > 1 ? real.changes[i].split(' ').slice(0, 4).join(' ') : x)));
  assert.ok(real.changes.slice(2).every((c) => /^monitoring policies create --policy-from-file=\S+ --notification-channels=channels\/1$/.test(c)));
  const policies = readFileSync(`${real.log}.policies`, 'utf8');
  assert.ok(policies.includes('social-media') && policies.includes('social-archive') && !policies.includes('@'));
  // Google allows at most 23 hours and a half without data.
  assert.ok(Number(/"duration":"(\d+)s"/.exec(policies)![1]) <= 23.5 * 3600);
  assert.deepEqual(run(['--apply'], { FAKE_ALL: 'yes' }).changes, ['services enable monitoring.googleapis.com']);
  assert.notEqual(run(['--apply'], { ALERT_EMAIL: 'a@b.c,type=sms' }).status, 0);
});
await test('the workflow: monitor off by default, one more permission, to read', () => {
  const text = readFileSync(path.join(REPO_ROOT, '.github/workflows/social-cloud-orchestrate.yml'), 'utf8');
  assert.match(text, /SOCIAL_CLOUD_MONITOR: \$\{\{ vars\.SOCIAL_CLOUD_MONITOR \}\}/);
  assert.deepEqual([...text.matchAll(/^ +([a-z-]+): (read|write)$/gm)].map((m) => `${m[1]}:${m[2]}`), ['contents:read', 'contents:read', 'id-token:write', 'actions:read', 'contents:read', 'id-token:write']);
  assert.match(readFileSync(path.join(REPO_ROOT, 'tools/social-engine/cli/orchestrate.ts'), 'utf8'), /process\.env\.SOCIAL_CLOUD_MONITOR === 'on'/);
});
assert.equal(COMMIT.length, 40);
rmSync(temp, { recursive: true, force: true });
