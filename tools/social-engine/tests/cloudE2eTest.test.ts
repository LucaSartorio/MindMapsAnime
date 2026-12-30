/**
 * Cloud layer, the end-to-end test people start by hand: what it must never do, and what it must never say. The whole
 * cycles, with real videos, are in run-e2e.ts. No network, no cloud.
 */
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { archiveItem, enqueue, NewItem, runArchive, type ArchiveItem } from '../cloud/archive';
import { cleanup } from '../cloud/cleanup';
import { LANES, testExecutionName } from '../cloud/config';
import { syncCheck } from '../cloud/e2e/checks';
import { cleanTests } from '../cloud/e2e/clean';
import { CONTENT_TYPES, E2E_LIMITS, noteName, parseE2eRequest, SCENARIO_NAMES, SCENARIOS, type ScenarioName } from '../cloud/e2e/config';
import { launch, RUNNER, titleOf } from '../cloud/e2e/launch';
import { drawFixture } from '../cloud/e2e/picture';
import type { SimulatedPublication } from '../cloud/e2e/publication';
import { leaks, markdown, PHASES, redact, usageOf, type ExecutionLine } from '../cloud/e2e/report';
import { E2eTest, type E2eOptions } from '../cloud/e2e/run';
import { select } from '../cloud/e2e/select';
import { NotOursError, TestStore } from '../cloud/e2e/store';
import { faultFor, SLOT_REQUEST } from '../cloud/fault';
import { Publisher } from '../cloud/publish/publisher';
import { SimulatedPlanner } from '../cloud/publish/simulated';
import { manifestErrors } from '../cloud/publish/manifest';
import { FolderStore, type ObjectStore } from '../cloud/store';
import { IMPLEMENTED_CONTENT_TYPES } from '../growth/contentTypes';
import { STAGES } from '../media/pipeline';
import { pipelineDirs } from '../pipeline/dirs';
import { loadHistory } from '../pipeline/history';
import { parseReceipt } from '../pipeline/publication';
import { sha256 } from '../pipeline/storyOutputs';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { COMMIT, fakeDrive, fakeGoogle } from './cloudFixtures';
import { section, test } from './harness';

const drives: { close: () => void }[] = [];
const openDrive = async () => {
  const drive = await fakeDrive();
  drives.push(drive);
  return drive;
};
const temp = mkdtempSync(path.join(tmpdir(), 'social-e2e-test-'));
const MIKASA = 'guess-character:attackontitan:mikasa-ackerman@en';
const RUN = 'e2e-7-1';
let count = 0;
/** The real catalog, an empty history, a bucket that is a folder. */
function world(history: Record<string, unknown> = {}) {
  const root = path.join(temp, `w${++count}`);
  const dirs = pipelineDirs(path.join(root, 'project'));
  cpSync(pipelineDirs().catalog, dirs.catalog, { recursive: true });
  for (const d of [dirs.queue, dirs.rendered, dirs.history, dirs.publicationPending]) mkdirSync(d, { recursive: true });
  writeFileSync(dirs.historyFile, JSON.stringify({ schemaVersion: 1, records: history }));
  const g = fakeGoogle();
  g.addJob('social-media', 1, { labels: { 'source-commit': COMMIT } });
  g.addJob('social-archive', 1);
  const bucket = path.join(root, 'bucket');
  const store = new FolderStore(bucket);
  const log: string[] = [];
  const start = (scenario: ScenarioName, extra: Partial<E2eOptions> = {}, asked: Partial<Parameters<typeof parseE2eRequest>[0]> = {}) =>
    new E2eTest({ request: parseE2eRequest({ run: RUN, scenario, renderId: MIKASA, ...asked }), dirs, commit: COMMIT, store, google: g.google, log: (l) => log.push(l), work: path.join(root, `work-${++count}`), pause: async () => undefined, ...extra }).run();
  const names = async () => (await store.list('')).map((o) => o.name);
  return { root, dirs, bucket, store, log, start, names, ...g };
}

section('cloud: end-to-end test, what is asked');
await test('the form: only known values, and a name nobody else uses', () => {
  assert.deepEqual(parseE2eRequest({ run: RUN }), { run: RUN, scenario: 'full', contentType: 'auto', renderId: null, archive: true });
  for (const wrong of [{ run: '' }, { run: 'slot-2026-12-30' }, { run: 'e2e-../x' }, { run: 'e2e-A' }, { run: `e2e-${'a'.repeat(60)}` }, { run: RUN, scenario: 'all' }, { run: RUN, scenario: 'constructor' }, { run: RUN, scenario: 'archive-recovery', archive: false }, { run: RUN, contentType: 'reel' }, { run: RUN, renderId: '../../x' }, { run: RUN, renderId: `${MIKASA}#v2` }]) assert.throws(() => parseE2eRequest(wrong), JSON.stringify(wrong));
  // Its requests can't be taken for one of the day, whose faults are ignored and whose video is published.
  assert.ok(!RUN.startsWith(SLOT_REQUEST));
});
await test('every scenario asks for a fault the worker knows', () => {
  for (const s of SCENARIO_NAMES) {
    const { fault } = SCENARIOS[s] as { fault?: string };
    if (fault) assert.ok(faultFor({ lane: 'benchmark', correlationId: RUN }, 0, { SOCIAL_CLOUD_FAULT: fault }).fault, fault);
  }
  assert.ok(STAGES.length > 0);
});
await test('the choice is the one of the growth engine; a wish narrows it, never goes round its rules', async () => {
  const w = world();
  const history = loadHistory(w.dirs);
  const now = new Date();
  const next = JSON.parse(readFileSync(path.join(w.dirs.catalog, 'next.json'), 'utf8')) as { status: string };
  writeFileSync(path.join(w.dirs.catalog, 'next.json'), JSON.stringify({ ...next, status: 'ready', request: { template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', locale: 'en' } }));
  assert.equal((await select({ dirs: w.dirs, history, now, contentType: 'auto', renderId: null })).renderId, MIKASA);
  for (const type of IMPLEMENTED_CONTENT_TYPES) assert.equal((await select({ dirs: w.dirs, history, now, contentType: type, renderId: null })).contentType, type);
  await assert.rejects(select({ dirs: w.dirs, history, now, contentType: 'auto', renderId: 'guess-character:naruto:nobody-at-all@en' }), /non è nel catalogo/);
  const record = Object.values(loadHistory(pipelineDirs()).records).find((r) => r.renderStatus === 'rendered')!;
  await assert.rejects(select({ dirs: w.dirs, history: { ...history, records: { [record.renderId]: record } }, now, contentType: 'auto', renderId: record.renderId }), /history\.json/);
  assert.deepEqual([readdirSync(w.dirs.queue), JSON.parse(readFileSync(w.dirs.historyFile, 'utf8')).records], [[], {}]);
});

section('cloud: end-to-end test, protections');
await test('it writes only what is its own: no slot, no hand-off, no manifest, no receipt, no lane', async () => {
  const w = world();
  const s = new TestStore(w.store, RUN);
  await w.store.write('archive/pending/theirs.json', JSON.stringify({ area: 'production' }));
  await w.store.write('archive/done/other-test.json', JSON.stringify({ area: 'test', run: 'e2e-8-1' }));
  for (const name of ['orchestration/production/2026-12-30-morning.json', 'orchestration/shadow/2026-12-30-morning.json', 'orchestration/e2e/e2e-7-11/state.json', 'handoff/production/manifests/x.json', 'handoff/production/2026-12-30-morning.json', 'handoff/shadow/x.json', 'requests/job-1.json', 'deployments/current.json', 'benchmark/renders/a/b/result.json', `${testExecutionName('x-1')}`, 'archive/files/x.json', 'archive/done/x.json']) await assert.rejects(s.write(name, '{}'), NotOursError, name);
  await assert.rejects(s.write('archive/pending/x.json', JSON.stringify({ area: 'production', run: RUN })), NotOursError);
  await assert.rejects(s.write('archive/pending/x.json', JSON.stringify({ area: 'test', run: 'e2e-8-1' })), NotOursError);
  for (const name of ['archive/pending/theirs.json', 'archive/done/other-test.json', 'archive/done/nothing.json', 'requests/job-1.json']) await assert.rejects(s.remove(name), NotOursError, name);
  await assert.rejects(s.upload('production/renders/a.mp4', 'x', 'a'.repeat(64)), NotOursError);
  s.allowRequest('job-1');
  await s.write('requests/job-1.json', '{}');
  await s.write(noteName(RUN), '{}');
  await assert.rejects(s.write('requests/job-2.json', '{}'), NotOursError);
  assert.deepEqual([...s.written], ['requests/job-1.json', noteName(RUN)]);
});
await test('no way to the real Metricool: the program of the test cannot even load it', () => {
  const seen = new Set<string>();
  const visit = (file: string): void => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const [, spec] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) {
      const base = path.resolve(path.dirname(file), spec);
      const found = [base, `${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((f) => existsSync(f) && /\.tsx?$/.test(f));
      if (found) visit(found);
    }
  };
  visit(path.join(ENGINE_DIR, 'cli', 'e2e.ts'));
  assert.ok(seen.has(path.join(ENGINE_DIR, 'cloud', 'publish', 'publisher.ts')), 'the real publisher is what is tested');
  assert.ok(seen.size > 30);
  assert.ok(!seen.has(path.join(ENGINE_DIR, 'cloud', 'publish', 'metricool.ts')));
  assert.ok(!seen.has(path.join(ENGINE_DIR, 'cli', 'orchestrate.ts')));
});
await test('the simulated planner and the real bucket refuse each other', () => {
  const w = world();
  const real = Object.create(w.store, { location: { value: 'gs://bucket' } }) as ObjectStore;
  const options = { mode: 'production', publisher: 'metricool-api', from: '2026-12-31-morning', dirs: w.dirs, provider: new SimulatedPlanner(), log: () => undefined } as const;
  assert.throws(() => new Publisher({ ...options, store: real }), /only on a folder/);
  assert.ok(new Publisher({ ...options, store: w.store }));
});
await test('a whole simulation: nothing in the bucket, nothing in the project, a document nobody can publish', async () => {
  const w = world();
  const inside: SimulatedPublication[] = [];
  const work = path.join(w.root, 'look');
  const { simulate } = await import('../cloud/e2e/publication');
  const network = globalThis.fetch;
  globalThis.fetch = (() => assert.fail('the test asked something to the network')) as typeof fetch;
  try {
    const report = await w.start('publishing');
    assert.equal(report.outcome, 'PASS', JSON.stringify(report.phases.filter((p) => p.status === 'FAIL')));
    assert.deepEqual([await w.names(), w.executions.size, report.publishable], [[`orchestration/e2e/${RUN}/report.json`], 0, false]);
    const chosen = await select({ dirs: w.dirs, history: loadHistory(w.dirs), now: new Date(), contentType: 'auto', renderId: MIKASA });
    mkdirSync(work);
    const file = { object: 'benchmark/x.mp4', sha256: sha256('x'), bytes: 1 };
    const { contentType, platformMetadata } = chosen.plan && (await import('../pipeline/content')).socialMetaFor(chosen.plan);
    const made = await simulate({ run: RUN, dirs: w.dirs, plan: chosen.plan, content: chosen.content, history: loadHistory(w.dirs), now: new Date(), work, log: () => undefined, cover: null, handoff: { contract: 'cloud-handoff/1', timeZone: 'Europe/Rome', renderId: MIKASA, requestId: 'x', imageCommit: COMMIT, video: { ...file, kind: 'narrated', validation: 'SUCCESS', distributionEnabled: true }, cover: null, durationSeconds: 20, platformMetadata: platformMetadata!, contentType } as never });
    inside.push(made.document);
  } finally {
    globalThis.fetch = network;
  }
  const [d] = inside;
  assert.deepEqual([d.simulated, d.publishable, d.receipts.length > 0], [true, false, true]);
  for (const m of [d.reel, d.imagePost!]) {
    assert.deepEqual([m.publishable, m.mode, m.receipts, m.confirm], [false, 'shadow', [], []]);
    assert.match(m.blockedBy[0], /^end-to-end test: never publish/);
    assert.deepEqual(manifestErrors(m), [], 'still a manifest an agent can read, to be told no');
  }
  assert.ok(manifestErrors(d).length, 'the document is not a manifest');
  // Copied by mistake among the receipts of production, all of them are refused.
  for (const r of d.receipts) for (const text of [r, { ...r, receiptVersion: 1 }]) assert.equal(parseReceipt(text).ok, false);
});
await test('nothing starts on a wrong image, without a job, or with a month nearly used up', async () => {
  for (const [how, prepare, extra] of [
    ['image', (w: ReturnType<typeof world>) => void w.addJob('social-media', 1, { labels: { 'source-commit': 'b'.repeat(40) } }), {}],
    ['job', (w: ReturnType<typeof world>) => void w.jobs.delete('social-media'), {}],
    ['month', (w: ReturnType<typeof world>) => void w.store.write(`production/executions/${new Date().toISOString().slice(0, 10)}/r.x.0.json`, JSON.stringify({ status: 'SUCCESS', billable: { vcpuSeconds: 80 }, phases: [], cache: {} })), { monthlyVcpuSeconds: 100 }],
  ] as const) {
    const w = world();
    prepare(w);
    await new Promise((r) => setImmediate(r));
    const report = await w.start('full', extra);
    assert.deepEqual([report.outcome, w.executions.size], ['FAIL', 0], how);
    for (const id of ['voice', 'subtitles', 'storage', 'drive', 'cover', 'image', 'metricool'] as const) assert.equal(report.phases.find((p) => p.id === id)!.status, 'SKIPPED', `${how}: ${id}`);
    assert.ok(!(await w.names()).some((n) => n.startsWith('requests/')), how);
  }
});
await test('a worker that fails: the test fails, says why, and prepares nothing to publish', async () => {
  const w = world();
  const report = await w.start('full', { pause: async () => { for (const e of w.executions.values()) Object.assign(e, { completionTime: new Date().toISOString(), failedCount: 1 }); } });
  assert.equal(report.outcome, 'FAIL');
  assert.deepEqual([w.executions.size, report.phases.find((p) => p.id === 'metricool')!.status, report.phases.find((p) => p.id === 'drive')!.status], [1, 'SKIPPED', 'SKIPPED']);
  const names = await w.names();
  assert.deepEqual([...new Set(names.map((n) => n.split('/')[0]))].sort(), ['orchestration', 'requests']);
  // The request is for the lane of the tests, and carries the name of this one.
  const request = JSON.parse(readFileSync(path.join(w.bucket, names.find((n) => n.startsWith('requests/'))!), 'utf8')) as { lane: string; correlationId: string };
  assert.deepEqual([request.lane, request.correlationId], ['benchmark', RUN]);
  assert.ok((LANES as readonly string[]).includes(request.lane));
});
await test('an execution that never ends is not waited for for ever, and is not a pass', async () => {
  const w = world();
  let at = Date.now();
  const report = await w.start('full', { now: () => new Date(at), pause: async (ms) => void (at += ms * 20) });
  assert.equal(report.outcome, 'FAIL');
  assert.deepEqual([report.executions[0].succeeded, report.usage.notMeasured], [null, ['social-media-1']]);
});
await test('secrets: recognised, removed, and the test does not pass', async () => {
  const secrets = [`ya29.${'a'.repeat(40)}`, `ghs_${'A1'.repeat(18)}`, `github_pat_${'a'.repeat(30)}`, `Authorization: Bearer ${'x'.repeat(30)}`, `AIza${'B'.repeat(35)}`, '-----BEGIN PRIVATE KEY-----', `"refresh_token": "1//0${'c'.repeat(30)}"`, `eyJ${'a'.repeat(12)}.eyJ${'b'.repeat(12)}.${'c'.repeat(12)}`];
  for (const s of secrets) assert.deepEqual([leaks(s), leaks(redact(`before ${s} after`))], [1, 0], s.slice(0, 12));
  for (const s of [sha256('x'), COMMIT, 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUv/view', MIKASA, 'job-73b7ae1ba6d5cc646dd533acecee3dd8']) assert.equal(leaks(s), 0, s);
  const w = world();
  w.control.before = (c) => (c.endsWith(':run') ? 500 : undefined);
  const broken = { ...w.google, cloud: w.google.cloud, job: async () => Promise.reject(new Error(`401 with ${secrets[0]} and {"refresh_token": "abcdefghijk\\"} refresh_token=abcdefghijk"`)) } as unknown as E2eOptions['google'];
  const report = await w.start('full', { google: broken });
  const all = [JSON.stringify(report), markdown(report), ...w.log, readFileSync(path.join(w.bucket, `orchestration/e2e/${RUN}/report.json`), 'utf8')].join('\n');
  assert.deepEqual([report.outcome, report.phases.find((p) => p.id === 'security')!.status, leaks(all)], ['FAIL', 'FAIL', 0]);
});
await test('changed while the test ran: the queue or the history are noticed', async () => {
  const w = world();
  const report = await w.start('full', { pause: async () => { writeFileSync(path.join(w.dirs.queue, 'x.json'), '{}'); for (const e of w.executions.values()) Object.assign(e, { completionTime: 'x', failedCount: 1 }); } });
  assert.match(report.phases.find((p) => p.id === 'security')!.detail, /coda, storico/);
});

await test('Drive: a short trouble is passed, a permission taken away is said', async () => {
  const w = world();
  const drive = await openDrive();
  let n = 0;
  const broken = (how: () => { status: number; reason?: string } | undefined) => {
    drive.control.fail = how;
    return w.start('archive-recovery', {
      pause: async () => {
        for (const e of w.executions.values()) {
          if (e.completionTime) continue;
          n++;
          const { failed, needsPerson } = await runArchive({ store: w.store, drive: drive.client(), owner: e.name, log: () => undefined, pause: async () => undefined });
          Object.assign(e, { completionTime: new Date().toISOString(), ...(failed || needsPerson ? { failedCount: 1 } : {}) });
        }
      },
    });
  };
  const passed = await broken(() => (n === 2 ? { status: 400 } : undefined));
  assert.equal(passed.outcome, 'PASS', JSON.stringify(passed.phases.find((p) => p.id === 'drive')));
  assert.deepEqual([n, drive.stored().length], [4, 1]);
  const refused = await broken(() => (n > 5 ? { status: 403, reason: 'forbidden' } : undefined));
  assert.equal(refused.outcome, 'FAIL');
  assert.match(refused.phases.find((p) => p.id === 'drive')!.detail, /bisogno di una persona/);
});

section('cloud: end-to-end test, beside production');
const TODAY = new Date().toISOString().slice(0, 10);
const item = (run: string, name = 'x'): NewItem => ({ kind: 'validation', area: 'test', run, subject: MIKASA, date: TODAY, source: `archive/files/${sha256(name)}.json`, sha256: sha256(name), bytes: name.length });
await test('the archive: a folder per test, never the one of production, and a name that says it', async () => {
  const w = world();
  const drive = await openDrive();
  for (const run of ['e2e-7-1', 'e2e-7-2']) {
    await w.store.write(`archive/files/${sha256('x')}.json`, 'x').catch(() => undefined);
    await enqueue(w.store, archiveItem(item(run)));
  }
  await runArchive({ store: w.store, drive: drive.client(), owner: 'a', log: () => undefined, pause: async () => undefined });
  assert.deepEqual(drive.stored().map((p) => p.split('/').slice(0, -1).join('/')), ['AniMapVerse Social/Test/E2E/e2e-7-1', 'AniMapVerse Social/Test/E2E/e2e-7-2']);
  assert.ok(drive.stored().every((p) => p.split('/').at(-1)!.startsWith('E2E-TEST_')));
  assert.throws(() => archiveItem({ ...item('e2e-7-1'), area: 'production' }));
  for (const run of ['x', 'e2e-../../Production', 'e2e-']) assert.throws(() => archiveItem(item(run)), run);
  assert.throws(() => archiveItem({ ...item('e2e-7-1'), run: undefined }), 'the kinds of a test exist only in a test');
  // Items without a test keep the id they had: the archive of production does not start again.
  const video = { kind: 'video', area: 'production', subject: MIKASA, date: TODAY, source: 'a', sha256: sha256('v'), bytes: 1 } as const;
  assert.notEqual(archiveItem({ ...video, area: 'test' }).id, archiveItem({ ...video, area: 'test', run: 'e2e-7-1' }).id);
});
await test('cleaning: only old tests, only what the note and the request both call theirs', async () => {
  const w = world();
  const old = new Date(Date.now() - (E2E_LIMITS.keepDays + 1) * 86_400_000);
  const put = async (name: string, body: unknown, at = old) => {
    await w.store.write(name, JSON.stringify(body));
    utimesSync(path.join(w.bucket, name), at, at);
  };
  const id = (n: number) => `job-${String(n).repeat(32)}`;
  const folder = (n: number, lane = 'benchmark') => `${lane}/renders/a/${String(n).repeat(20)}`;
  const one = async (n: number, { at = old, lane = 'benchmark', correlationId = `e2e-${n}-1`, results = folder(n, lane) } = {}) => {
    await put(`orchestration/e2e/e2e-${n}-1/state.json`, { contract: 'social-e2e/1', run: `e2e-${n}-1`, requestId: id(n), results, startedAt: at.toISOString() }, at);
    await put(`requests/${id(n)}.json`, { lane, correlationId }, at);
    for (const f of ['result.json', 'media/a.mp4']) await put(`${results}/${f}`, {}, at);
  };
  await one(1);
  await one(2, { at: new Date() });
  await one(3, { lane: 'production' });
  await one(4, { correlationId: 'slot-2026-12-30-morning' });
  await one(5, { results: folder(5, 'shadow') });
  await one(6);
  await put('archive/pending/x.json', { source: `${folder(6)}/media/a.mp4` });
  await put(`${folder(9)}/result.json`, {}); // a measure somebody made by hand
  await put(testExecutionName('social-media-1'), {});
  const report = await cleanTests({ store: w.store, now: new Date(), current: RUN, log: () => undefined });
  assert.deepEqual(report.deleted, [folder(1)]);
  const names = await w.names();
  assert.ok(!names.some((n) => n.includes(folder(1)) || n.includes('e2e-1-1') || n === `requests/${id(1)}.json` || n === testExecutionName('social-media-1')));
  for (const n of [2, 3, 4, 6]) assert.ok(names.includes(`${folder(n, n === 3 ? 'production' : 'benchmark')}/media/a.mp4`), String(n));
  assert.ok(names.includes(`${folder(5, 'shadow')}/media/a.mp4`) && names.includes(`${folder(9)}/result.json`));
});
await test('the daily cleanup leaves the videos of a test to the test', async () => {
  const w = world();
  const results = 'benchmark/renders/a/11111111111111111111';
  const at = new Date(Date.now() - 90 * 86_400_000);
  const video = archiveItem({ kind: 'video', area: 'test', run: 'e2e-1-1', subject: MIKASA, date: TODAY, source: `${results}/media/derivatives/video.mp4`, sha256: sha256('video'), bytes: 5 });
  await w.store.write(`${results}/result.json`, JSON.stringify({ contract: 'cloud-result/1', renderId: MIKASA, derivatives: { narrated: { sha256: sha256('video'), status: 'SUCCESS' } } }));
  utimesSync(path.join(w.bucket, results, 'result.json'), at, at);
  await w.store.write(`archive/done/${video.id}.json`, JSON.stringify({ ...video, drive: { fileId: 'f', archivedAt: at.toISOString() } } as ArchiveItem));
  await w.store.write('orchestration/e2e/e2e-1-1/state.json', JSON.stringify({ contract: 'social-e2e/1', run: 'e2e-1-1', results, startedAt: at.toISOString() }));
  assert.deepEqual((await cleanup({ store: w.store, history: loadHistory(w.dirs), now: new Date(), log: () => undefined, dryRun: true })).deleted, []);
});

section('cloud: end-to-end test, report and start');
await test('a warning of the voice is told and is no failure, an error is one', () => {
  const issue = (level: 'error' | 'warning') => ({ id: 'hook', level, message: 'longer than its scene' });
  assert.deepEqual([syncCheck([], []).ok, syncCheck([], [issue('warning')]).ok, syncCheck([], [issue('warning'), issue('error')]).ok, syncCheck(['hook'], []).ok], [true, true, false, false]);
  assert.match(syncCheck([], [issue('warning')]).detail, /longer than its scene/);
});
await test('a phase that was not carried out is never a pass, and every line asked for is there', async () => {
  const w = world();
  w.jobs.delete('social-media');
  const report = await w.start('full');
  const text = markdown(report);
  for (const [id, name] of PHASES) {
    const p = report.phases.find((x) => x.id === id)!;
    assert.ok(p.status !== 'PASS' || p.checks.length > 0, id);
    assert.match(text, new RegExp(`^\\| ${name} \\| ${p.status} \\| .* \\| ${p.mode} \\|`, 'm'));
  }
  assert.match(text, /Test automatico: FAIL/);
  assert.match(text, /non è verificata/);
  assert.match(text, /Generazione reale\*\* \(Cloud Run\): nessuna/);
});
await test('text from outside cannot break the page', async () => {
  const w = world();
  const report = await w.start('publishing', {}, { renderId: MIKASA });
  report.phases[0].detail = 'a | b\n<img src=x>';
  assert.match(markdown(report), /a \\\| b \\<img src=x\\>/);
});
await test('costs: at least a minute for each execution, list price apart from the free quota', () => {
  const line = (seconds: number | null, cpu: number, memoryGib: number): ExecutionLine => ({ job: 'j', name: 'n', url: '', seconds, succeeded: true, cpu, memoryGib });
  const u = usageOf({ executions: [line(240, 2, 4), line(5, 1, 1), line(null, 2, 4)], attempts: [], toGitHubBytes: 1024 ** 3 / 10, toDriveBytes: 0, storedBytes: 0 });
  assert.deepEqual([u.vcpuSeconds, u.gibSeconds, u.notMeasured], [540, 1020, ['n']]);
  assert.ok(u.cost.listUsd > u.cost.afterFreeQuotaUsd && u.cost.afterFreeQuotaUsd > 0, 'traffic has no free quota');
});
await test('the picture of the test is a real one, always the same', () => {
  const [a, b] = ['a.png', 'b.png'].map((n) => path.join(temp, n));
  drawFixture(a, 1080, 1350);
  drawFixture(b, 1080, 1350);
  const data = readFileSync(a);
  assert.ok(data.equals(readFileSync(b)) && data.subarray(1, 4).toString() === 'PNG');
  assert.deepEqual([data.readUInt32BE(16), data.readUInt32BE(20)], [1080, 1350]);
});

/** GitHub as far as the start uses it. */
function github({ title = titleOf(RUN), conclusion = 'success', dispatch = 204 as number | 'lost', broken = 0 } = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  let n = 0;
  let clock = 0;
  const run = (status: string) => ({ id: 42, html_url: 'https://github.com/o/r/actions/runs/42', display_title: title, status, conclusion: status === 'completed' ? conclusion : null, event: 'workflow_dispatch' });
  const ask = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    if (init.method === 'POST') {
      if (dispatch === 'lost') throw new TypeError('fetch failed');
      return new Response(null, { status: dispatch });
    }
    if (++n <= broken) return new Response('no', { status: 502 });
    if (url.includes('/workflows/')) return Response.json({ workflow_runs: [{ ...run('queued'), id: 1, display_title: 'Social cloud orchestrate' }, run('queued')] });
    return Response.json(run(n > broken + 3 ? 'completed' : 'in_progress'));
  }) as typeof fetch;
  const options = { repository: 'o/r', token: 'secret-token', log: () => undefined, fetch: ask, now: () => clock, pause: async (ms: number) => void (clock += ms) };
  return { calls, options };
}
await test('the start: one run asked for, found by its name, waited for', async () => {
  const g = github({ broken: 2 });
  assert.deepEqual(await launch(parseE2eRequest({ run: RUN, scenario: 'cache', archive: false }), g.options), { id: 42, url: 'https://github.com/o/r/actions/runs/42', conclusion: 'success' });
  const posts = g.calls.filter((c) => c.init.method === 'POST');
  assert.equal(posts.length, 1);
  assert.match(posts[0].url, new RegExp(`/actions/workflows/${RUNNER}/dispatches$`));
  assert.deepEqual(JSON.parse(String(posts[0].init.body)), { ref: 'main', inputs: { e2e: RUN, e2e_scenario: 'cache', e2e_content_type: 'auto', e2e_render_id: '', e2e_archive: 'false' } });
});
await test('the start: a lost answer asks nothing twice, a refusal ends, somebody else’s run is not ours', async () => {
  const lost = github({ dispatch: 'lost' });
  assert.equal((await launch(parseE2eRequest({ run: RUN }), lost.options)).id, 42);
  assert.equal(lost.calls.filter((c) => c.init.method === 'POST').length, 1);
  await assert.rejects(launch(parseE2eRequest({ run: RUN }), github({ dispatch: 403 }).options), /403/);
  await assert.rejects(launch(parseE2eRequest({ run: RUN }), github({ title: titleOf('e2e-7-10') }).options), /non risulta avviato/);
  assert.equal((await launch(parseE2eRequest({ run: RUN }), github({ conclusion: 'failure' }).options)).conclusion, 'failure');
});

section('cloud: end-to-end test, workflows');
const workflow = (name: string) => readFileSync(path.join(REPO_ROOT, '.github/workflows', name), 'utf8');
const orchestrate = workflow(RUNNER);
const start = workflow('social-cloud-e2e.yml');
await test('"Social cloud E2E test": by hand only, from main, no identity at Google, no secret, nothing written in the repository', () => {
  assert.match(start, /^name: Social cloud E2E test$/m);
  assert.match(start, /^on:\n {2}workflow_dispatch:\n/m);
  assert.doesNotMatch(start, /schedule:|cron:|pull_request|\n {2}push:|workflow_call|id-token|google-github-actions|secrets\.|contents: write|continue-on-error|\|\| true/);
  assert.match(start, /if: github\.ref == 'refs\/heads\/main'/);
  assert.deepEqual([...start.matchAll(/^ +([a-z-]+): (read|write)$/gm)].map((m) => `${m[1]}:${m[2]}`), ['contents:read', 'contents:read', 'actions:write']);
  assert.equal(start.match(/uses: actions\/checkout/g)!.length, start.match(/persist-credentials: false/g)!.length);
  for (const [, ref] of start.matchAll(/uses: (\S+)/g)) assert.match(ref, /^actions\/[a-z-]+@[0-9a-f]{40}$/);
  for (const [, line] of start.matchAll(/run: (.*)/g)) assert.match(line, /^npm (ci --no-audit --no-fund --ignore-scripts|run --silent social:cloud:e2e -- [^${]*(\$(\w+|\{\w+\})[^${]*)*)$/);
});
await test('the choices of the form are the ones of the program', () => {
  const options = (input: string) => new RegExp(`\\n {6}${input}:\\n(?: {8}.*\\n)*? {8}options: \\[(.*)\\]`).exec(start)![1].split(', ');
  assert.deepEqual(options('scenario'), SCENARIO_NAMES);
  assert.deepEqual(options('content_type'), [...CONTENT_TYPES]);
  assert.match(start, /archive_to_drive:\n {8}description: .*\n {8}type: boolean\n {8}default: true/);
  assert.match(start, /options: \[full,.*\n {8}default: full/);
});
await test('in "Social cloud orchestrate": either the daily videos or a test, each in its own queue, without the switches of publishing', () => {
  const [head, tick, e2e] = [orchestrate.split('\n  tick:')[0], orchestrate.split('\n  tick:')[1].split('\n  e2e:')[0], orchestrate.split('\n  e2e:\n')[1]];
  assert.ok(head && tick && e2e);
  assert.match(tick, /if: .*&& !inputs\.e2e &&/);
  assert.match(e2e, /if: github\.ref == 'refs\/heads\/main' && github\.event_name == 'workflow_dispatch' && inputs\.e2e != ''/);
  assert.match(head, /group: \$\{\{ inputs\.e2e && 'social-cloud-e2e' \|\| .+ \|\| 'social-cloud-orchestrate' \}\}\n {2}cancel-in-progress: false/);
  assert.match(head, /run-name: \$\{\{ inputs\.e2e && format\('E2E test \{0\}', inputs\.e2e\)/);
  assert.equal(titleOf('x'), 'E2E test x');
  assert.doesNotMatch(e2e, /SOCIAL_CLOUD_(PUBLISH|ORCHESTRATE|ARCHIVE|BRIEFS|MONITOR|PRODUCTION)|METRICOOL|GITHUB_TOKEN|actions: |contents: write/);
  assert.match(e2e, /-- access --task orchestrate\n/);
  // Without inputs, as when the clock starts it, everything is as before.
  assert.match(head, /e2e:\n {8}description: .*\n {8}type: string\n {8}default: ''/);
});
await test('no video leaves for a public place: the artifact is the report and nothing else', () => {
  for (const text of [orchestrate, start]) for (const [, file] of text.matchAll(/upload-artifact@[\s\S]*?path: (\S+(?: \S+)*)/g)) assert.match(file, /\/social-e2e\/social-e2e-report\.json$/);
});

for (const d of drives) d.close();
rmSync(temp, { recursive: true, force: true });
