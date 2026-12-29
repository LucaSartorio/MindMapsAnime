/** Cloud layer, second attempts: what is worth one, how long to wait, how many in all, faults made on purpose. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { LANES, LIMITS } from '../cloud/config';
import { classify, TemporaryError } from '../cloud/errors';
import { faultFor, FaultError } from '../cloud/fault';
import { runJob, type JobReport } from '../cloud/job';
import { Lease, LeaseError } from '../cloud/lease';
import { requestForContent, RequestError, runKey, stemOf } from '../cloud/request';
import { FolderStore, StoreError } from '../cloud/store';
import { BlockedError } from '../media/pipeline';
import { ProcessError } from '../media/process';
import { pipelineDirs } from '../pipeline/dirs';
import { COMMIT } from './cloudFixtures';
import { rejects, section, test } from './harness';
import { MIKASA } from './mediaFixtures';

const temp = mkdtempSync(path.join(tmpdir(), 'social-retry-'));
const request = await requestForContent(pipelineDirs(path.join(temp, 'project')), MIKASA, { mode: 'full', lane: 'shadow', correlationId: 'test', sourceCommit: COMMIT, now: '2026-12-28T10:00:00.000Z' });
const base = `shadow/renders/${stemOf(request)}/${runKey(request)}`;
let run = 0;
/** One attempt; every fourth belongs to a new execution, as with two retries on Cloud Run and a second start by hand. */
const attempt = async (store: FolderStore, n: number, fail: () => Error, extra: Partial<Parameters<typeof runJob>[1]> = {}): Promise<{ report: JobReport; pauses: number[]; lines: string }> => {
  const pauses: number[] = [];
  const lines: string[] = [];
  const env = { SOCIAL_CLOUD_WORK: path.join(temp, `w${++run}`), SOCIAL_IMAGE_COMMIT: COMMIT, CLOUD_RUN_EXECUTION: `exec-${Math.floor(n / 3)}`, CLOUD_RUN_TASK_ATTEMPT: String(n % 3), ...extra.env };
  const report = await runJob(request, { store, now: () => new Date('2026-12-28T12:00:00Z'), write: (l) => lines.push(l), pause: async (ms) => void pauses.push(ms), render: async () => { throw fail(); }, ...extra, env });
  return { report, pauses, lines: lines.join('\n') };
};

section('cloud: second attempts');
await test('storage, network, a busy render and a full disk may pass; data and content can not; the rest is unknown', () => {
  const system = (code: string) => Object.assign(new Error('x'), { code });
  for (const err of [new StoreError('x', true), new LeaseError('x'), new FaultError('x'), new TemporaryError('x'), system('ENOSPC'), system('ECONNRESET')]) assert.equal(classify(err), 'temporary', err.constructor.name);
  for (const err of [new RequestError('a', ['b']), new BlockedError('a', 'b')]) assert.equal(classify(err), 'permanent');
  for (const err of [new Error('x'), new ProcessError('ffmpeg failed'), new StoreError('403'), new TypeError('x')]) assert.equal(classify(err), 'unknown');
});
await test('temporary errors: growing pauses, five attempts in all over two executions, then a person', async () => {
  const store = new FolderStore(path.join(temp, 'temporary'));
  let renders = 0;
  const seen: JobReport[] = [];
  const waits: number[] = [];
  for (let n = 0; n < 6; n++) {
    const { report, pauses } = await attempt(store, n, () => (renders++, new StoreError('upload x: 503', true)));
    seen.push(report);
    waits.push(pauses[0] ?? 0);
  }
  assert.equal(renders, LIMITS.attempts);
  assert.deepEqual(seen.map((r) => r.exitCode), [1, 1, 1, 1, 1, 3]);
  assert.deepEqual(seen.map((r) => r.attemptsOfRequest), [1, 2, 3, 4, 5, null]);
  assert.deepEqual(seen.map((r) => r.errorClass), [...Array(5).fill('temporary'), 'permanent']);
  assert.match(seen[5].error!, /5 attempts already failed \(the last one: upload x: 503\)/);
  assert.ok(waits[0] === 0 && waits[3] === 0, 'a new execution starts at once');
  assert.ok(waits[1] >= 7_500 && waits[1] <= 12_500 && waits[2] >= 15_000 && waits[2] <= 25_000, waits.join());
  assert.equal(seen[1].waitedSeconds, Math.round(waits[1] / 1000));
});
await test('a request written again for a new image does not start counting from nothing', async () => {
  const store = new FolderStore(path.join(temp, 'replaced'));
  let renders = 0;
  const reports: JobReport[] = [];
  for (let n = 0; n < 3; n++) reports.push((await attempt(store, n, () => (renders++, new StoreError('503', true)), { attemptsBefore: 3 })).report);
  assert.deepEqual([renders, reports.map((r) => r.attemptsOfRequest), reports[2].exitCode], [2, [4, 5, null], 3]);
});
await test('the same unexplained error three times is a defect, not bad luck; different ones are counted apart', async () => {
  const store = new FolderStore(path.join(temp, 'unknown'));
  let renders = 0;
  const texts = ['frame 10 failed', 'frame 11 failed', 'another', 'frame 12 failed', 'frame 13 failed'];
  for (let n = 0; n < 5; n++) assert.equal((await attempt(store, n, () => new Error(texts[renders++]))).report.exitCode, 1);
  const same = new FolderStore(path.join(temp, 'same'));
  renders = 0;
  for (let n = 0; n < 4; n++) await attempt(same, n, () => (renders++, new Error(`frame ${n} failed`)));
  assert.equal(renders, LIMITS.sameError);
  const last = await attempt(same, 4, () => (renders++, new Error('never')));
  assert.equal(last.pauses.length, 0, 'an answer that can not change is given at once');
  assert.match(last.report.error!, /same request, same image, same result.*3 attempts already failed, the last 3 in the same way/s);
  assert.equal(renders, 3);
  await attempt(same, 6, () => (renders++, new Error('x')), { env: { SOCIAL_IMAGE_COMMIT: 'b'.repeat(40) } });
  assert.equal(renders, 4, 'another image may have the cure');
});
await test('killed without a word three times (out of memory): no fourth render', async () => {
  const store = new FolderStore(path.join(temp, 'silent'));
  for (let n = 1; n <= 3; n++) {
    // What a killed attempt leaves: counted, no outcome.
    await attempt(store, 0, () => new StoreError('x', true));
    const state = JSON.parse((await store.read(`${base}/state.json`))!.text) as { last: unknown; attempts: Record<string, number> };
    await store.write(`${base}/state.json`, JSON.stringify({ ...state, last: null, trouble: n > 1 ? { requestId: request.requestId, imageCommit: COMMIT, error: 'stopped without a word, maybe out of memory', times: n - 1 } : null }));
  }
  let rendered = false;
  const { report } = await attempt(store, 3, () => ((rendered = true), new Error('x')));
  assert.deepEqual([report.exitCode, rendered], [3, false]);
  assert.match(report.error!, /the last 3 in the same way.*out of memory/);
});

section('cloud: lock left by a dead worker');
const clockAt = (start: number) => {
  let time = start;
  return { now: () => time, every: () => () => undefined, pass: (ms: number) => void (time += ms) };
};
await test('without signs of life it is waited for and replaced, once', async () => {
  const store = new FolderStore(path.join(temp, 'dead'));
  const clock = clockAt(Date.parse('2026-12-28T10:00:00Z'));
  await Lease.acquire(store, 'l.json', { owner: 'dead', attempt: 0 }, clock);
  const said: string[] = [];
  const from = clock.now();
  const lease = await Lease.acquireOrWait(store, 'l.json', { owner: 'next', attempt: 0 }, async (ms) => clock.pass(ms), (l) => said.push(l), clock);
  lease.assertHeld();
  assert.ok(clock.now() - from >= LIMITS.leaseMs && clock.now() - from <= LIMITS.leaseMs + 70_000);
  assert.equal(said.length, 1);
});
await test('an owner that renews is alive: the second worker leaves after one look', async () => {
  const store = new FolderStore(path.join(temp, 'alive'));
  const clock = clockAt(Date.parse('2026-12-28T10:00:00Z'));
  await Lease.acquire(store, 'l.json', { owner: 'alive', attempt: 0 }, clock);
  let pauses = 0;
  const pause = async (ms: number) => {
    pauses++;
    clock.pass(ms);
    await store.write('l.json', JSON.stringify({ owner: 'alive', attempt: 0, expiresAt: new Date(clock.now() + LIMITS.leaseMs).toISOString() }));
  };
  await rejects(() => Lease.acquireOrWait(store, 'l.json', { owner: 'second', attempt: 0 }, pause, () => undefined, clock), /alive is working on this render/, LeaseError);
  assert.equal(pauses, 1);
});
await test('two that wait for the same dead worker: only one goes on', async () => {
  const store = new FolderStore(path.join(temp, 'race'));
  const clock = clockAt(Date.parse('2026-12-28T10:00:00Z'));
  await Lease.acquire(store, 'l.json', { owner: 'dead', attempt: 0 }, clock);
  const wait = (owner: string) => Lease.acquireOrWait(store, 'l.json', { owner, attempt: 0 }, async (ms) => {
    clock.pass(ms);
    await new Promise((r) => setTimeout(r, 1));
  }, () => undefined, clock);
  const both = await Promise.allSettled([wait('a'), wait('b')]);
  assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1);
});

section('cloud: faults made on purpose');
await test('off by default; never outside the test lanes; a wrong one does nothing and says so', () => {
  assert.deepEqual(faultFor({ lane: 'shadow', correlationId: 'test' }, 0, {}), { fault: null, warning: null });
  for (const lane of ['production', 'live', '']) {
    const { fault, warning } = faultFor({ lane, correlationId: 'test' }, 0, { SOCIAL_CLOUD_FAULT: 'error@render' });
    assert.equal(fault, null);
    assert.match(warning!, /ignored/);
  }
  for (const lane of LANES) assert.equal(faultFor({ lane, correlationId: 'slot-2026-12-28-morning' }, 0, { SOCIAL_CLOUD_FAULT: 'error@render' }).fault, null, 'a video of the day, with the variable left in the job');
  for (const lane of ['shadow', 'benchmark']) assert.ok(faultFor({ lane, correlationId: 'test' }, 0, { SOCIAL_CLOUD_FAULT: 'error@render' }).fault);
  for (const bad of ['error', 'error@upload', 'rm@render', 'error@render#0', 'error@render; x']) assert.deepEqual([faultFor({ lane: 'shadow', correlationId: 'test' }, 0, { SOCIAL_CLOUD_FAULT: bad }).fault, /ignored/.test(faultFor({ lane: 'shadow', correlationId: 'test' }, 0, { SOCIAL_CLOUD_FAULT: bad }).warning!)], [null, true], bad);
});
await test('each kind does its thing, at its point, for the attempts asked', () => {
  let killed = 0;
  const make = (text: string, n = 0) => faultFor({ lane: 'shadow', correlationId: 'test' }, n, { SOCIAL_CLOUD_FAULT: text }, () => killed++).fault;
  make('error@voice')!.after('render');
  assert.throws(() => make('error@voice')!.after('voice'), FaultError);
  assert.throws(() => make('permanent@final')!.after('final'), BlockedError);
  make('crash@render')!.after('render');
  assert.equal(killed, 1);
  assert.equal(make('error@voice', 1), null);
  assert.ok(make('error@voice#2', 1));
  assert.equal(make('error@voice#2', 2), null);
});
rmSync(temp, { recursive: true, force: true });
