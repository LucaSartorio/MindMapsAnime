/**
 * social:cloud:e2e:test — the end-to-end test itself, whole, on this machine: the real program of the test with a Cloud Run,
 * a Cloud Storage and a Drive that live in this process, and videos made with real FFmpeg (tests/cloudWorker.ts).
 * It shows that the test tells the truth; it says nothing about the real cloud. `-- <scenario>…` runs only those.
 */
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { runArchive } from '../cloud/archive';
import { parseE2eRequest, SCENARIO_NAMES, SCENARIOS, type ScenarioName } from '../cloud/e2e/config';
import { markdown, type E2eReport, type PhaseId } from '../cloud/e2e/report';
import { E2eTest } from '../cloud/e2e/run';
import type { JobRequest } from '../cloud/request';
import { FolderStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { COMMIT, fakeDrive, fakeGoogle } from './cloudFixtures';
import { job, machine, work } from './cloudWorker';
import { report as summary, section, test } from './harness';
import { cleanSandboxes } from './mediaFixtures';

const MIKASA = 'guess-character:attackontitan:mikasa-ackerman@en';
const closers: (() => void)[] = [];

async function cycle(scenario: ScenarioName, { archive = true, contentType = 'auto' } = {}) {
  const root = mkdtempSync(path.join(work, `${scenario}-`));
  const dirs = pipelineDirs(path.join(root, 'project'));
  cpSync(pipelineDirs().catalog, dirs.catalog, { recursive: true });
  for (const d of [dirs.queue, dirs.rendered, dirs.history, dirs.publicationPending]) mkdirSync(d, { recursive: true });
  writeFileSync(dirs.historyFile, JSON.stringify({ schemaVersion: 1, records: {} }));
  const g = fakeGoogle();
  g.addJob('social-media', 1, { labels: { 'source-commit': COMMIT } });
  g.addJob('social-archive', 1);
  const store = new FolderStore(path.join(root, 'bucket'));
  const drive = await fakeDrive();
  closers.push(drive.close);
  const log: string[] = [];
  /** What Cloud Run does while the test waits: three attempts, a killed one leaves its lock and says nothing. */
  const cloudRun = async () => {
    for (const e of g.executions.values()) {
      if (e.completionTime) continue;
      let ok = true;
      if (e.job === 'social-archive') ok = (await runArchive({ store, drive: drive.client(), owner: e.name, log: (l) => log.push(l), pause: async () => undefined })).failed === 0;
      else {
        const request = JSON.parse((await store.read(`requests/${e.args[2]}.json`))!.text) as JobRequest;
        const crash = /^crash@(\w+)$/.exec(e.env.SOCIAL_CLOUD_FAULT ?? '')?.[1];
        for (let attempt = 0; attempt < 3; attempt++) {
          let killed = () => undefined as void;
          const kill = new Promise<null>((r) => (killed = () => r(null)));
          const onPhase = crash && !attempt ? (name: string): Promise<void> | void => (name === (crash === 'render' ? 'save render' : crash) ? (killed(), new Promise<void>(() => undefined)) : undefined) : undefined;
          const done = await Promise.race([kill, job(request, store, { onPhase, env: { ...e.env, CLOUD_RUN_EXECUTION: e.name, CLOUD_RUN_TASK_ATTEMPT: String(attempt) } })]);
          ok = done?.report.exitCode === 0;
          if (ok) break;
        }
      }
      Object.assign(e, { completionTime: new Date().toISOString(), ...(ok ? {} : { failedCount: 1 }) });
    }
  };
  const request = parseE2eRequest({ run: 'e2e-1-1', scenario, archive, ...(contentType === 'auto' ? { renderId: MIKASA } : { contentType }) });
  const before = machine.renders;
  const report = await new E2eTest({ request, dirs, commit: COMMIT, store, google: g.google, log: (l) => log.push(l), work: path.join(root, 'work'), pause: cloudRun }).run();
  const phase = (id: PhaseId) => report.phases.find((p) => p.id === id);
  const names = (await store.list('')).map((o) => o.name);
  return { report, phase, names, store, drive, log, renders: machine.renders - before, ...g, root };
}
const said = (r: E2eReport) => JSON.stringify(r.phases.filter((p) => p.status === 'FAIL').map((p) => [p.name, p.checks.filter((c) => !c.ok)]));
const attempts = (r: E2eReport) => r.attempts.map((a) => a.status);
const VIDEO: PhaseId[] = ['growth', 'render', 'voice', 'subtitles', 'storage', 'drive', 'cover', 'image', 'metricool', 'security', 'scenario'];

const cases: Record<ScenarioName, () => Promise<void>> = {
  full: () =>
    test('full: one video, one archive, everything in its own place', async () => {
      const c = await cycle('full');
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      for (const id of VIDEO) assert.equal(c.phase(id)?.status, 'PASS', id);
      assert.deepEqual([c.renders, attempts(c.report), c.executions.size], [1, ['SUCCESS'], 2]);
      // Nothing where the daily videos, the hand-offs and the agents live.
      assert.deepEqual([...new Set(c.names.map((n) => n.split('/')[0]))].sort(), ['archive', 'benchmark', 'orchestration', 'requests']);
      assert.ok(c.names.filter((n) => n.startsWith('orchestration/')).every((n) => n.startsWith('orchestration/e2e/')));
      const stored = c.drive.stored();
      assert.ok(stored.every((p) => p.startsWith('AniMapVerse Social/Test/E2E/e2e-1-1/')), stored.join('\n'));
      const kinds = stored.map((p) => p.split('/').at(-1)!).map((n) => /_en\.(.*)$|_([^_]*)$/.exec(n)?.slice(1).find(Boolean));
      assert.equal(stored.length, 7, kinds.join(', '));
      for (const end of ['.mp4', '.script.txt', '.validation.json', '.simulated-publication.json', '.png']) assert.ok(stored.some((p) => p.endsWith(end)), end);
      assert.equal(c.report.drive.files.length, 7);
      assert.ok(c.report.usage.vcpuSeconds >= 120 && c.report.usage.storedBytes > 100_000 && c.report.usage.cost.listUsd > 0);
      const text = markdown(c.report);
      for (const name of ['Growth Engine', 'Render', 'Voce', 'Sottotitoli', 'Storage', 'Google Drive', 'Copertina artistica', 'Post immagine', 'Metricool', 'Sicurezza']) assert.match(text, new RegExp(`^\\| ${name} \\| PASS \\|`, 'm'));
      assert.match(text, /\*\*non è verificata\*\*/);
      if (process.env.E2E_SHOW) console.log(text);
    }),
  retry: () =>
    test('retry: a temporary error, one more attempt by itself, one render', async () => {
      const c = await cycle('retry', { archive: false });
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([attempts(c.report), c.renders, c.phase('drive')?.status], [['ERROR', 'SUCCESS'], 1, 'SKIPPED']);
      assert.equal(c.executions.get('social-media-1')?.env.SOCIAL_CLOUD_FAULT, 'error@render');
    }),
  resume: () =>
    test('resume: killed after the render, the next attempt goes on', async () => {
      const c = await cycle('resume', { archive: false, contentType: 'character-journey' });
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([attempts(c.report), c.renders, c.report.usage.interrupted], [['RUNNING', 'SUCCESS'], 1, 1]);
    }),
  'resume-voice': () =>
    test('resume-voice: killed after the voice, which is not said again', async () => {
      const before = machine.voice.said.length;
      const c = await cycle('resume-voice', { archive: false });
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([attempts(c.report), c.renders], [['RUNNING', 'SUCCESS'], 1]);
      assert.equal(new Set(machine.voice.said.slice(before)).size, machine.voice.said.length - before, 'a line said twice');
    }),
  cache: () =>
    test('cache: the second execution makes nothing', async () => {
      const c = await cycle('cache', { archive: false, contentType: 'character-versus' });
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([attempts(c.report), c.renders, c.executions.size], [['SUCCESS', 'SUCCESS'], 1, 2]);
    }),
  failure: () =>
    test('failure: an error that will not pass is not worked on again, and nothing follows it', async () => {
      const c = await cycle('failure');
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([attempts(c.report), c.renders, c.executions.size], [['BLOCKED', 'BLOCKED', 'BLOCKED'], 1, 1]);
      for (const id of ['voice', 'subtitles', 'storage', 'drive', 'cover', 'image', 'metricool'] as const) assert.equal(c.phase(id)?.status, 'SKIPPED', id);
      assert.ok(!c.names.some((n) => n.endsWith('/result.json') || n.startsWith('archive/')));
    }),
  'archive-recovery': () =>
    test('archive-recovery: a file that is missing and comes back, one copy in Drive', async () => {
      const c = await cycle('archive-recovery');
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([c.renders, c.drive.stored().length, c.phase('drive')?.checks.length], [0, 1, 6]);
      assert.equal(c.phase('render')?.status, 'SKIPPED');
      assert.ok(!c.names.some((n) => n.startsWith('archive/pending/')));
    }),
  publishing: () =>
    test('publishing: no job, no bucket, the whole simulation', async () => {
      const c = await cycle('publishing');
      assert.equal(c.report.outcome, 'PASS', said(c.report));
      assert.deepEqual([c.executions.size, c.names], [0, ['orchestration/e2e/e2e-1-1/report.json']]);
      for (const id of ['cover', 'image', 'metricool'] as const) assert.equal(c.phase(id)?.status, 'PASS');
    }),
};

section('cloud: the end-to-end test, whole');
const asked = process.argv.slice(2) as ScenarioName[];
assert.ok(asked.every((a) => a in SCENARIOS), 'unknown scenario');
for (const name of asked.length ? asked : SCENARIO_NAMES) await cases[name]();
for (const close of closers) close();
cleanSandboxes();
summary();
