import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { SUBTITLED_DISTRIBUTION_ENABLED } from '../../media/config';
import { STAGES } from '../../media/pipeline';
import type { PipelineDirs } from '../../pipeline/dirs';
import { loadHistory, type History } from '../../pipeline/history';
import { socialMetaFor } from '../../pipeline/content';
import { sha256 } from '../../pipeline/storyOutputs';
import { archiveFolder, archiveItem, doneName, enqueue, enqueueDocument, enqueueFile, pendingName, type ArchiveItem, type ArchiveReport } from '../archive';
import { testExecutionName } from '../config';
import { installedIn } from '../deploy';
import { SLOT_REQUEST } from '../fault';
import type { GoogleCloud, RunJob } from '../google';
import type { JobReport } from '../job';
import { HANDOFF_CONTRACT, ORCHESTRATOR_LIMITS, usedThisMonth, verifyResult, type Handoff } from '../orchestrate';
import { requestForContent, runKey, stemOf, type JobRequest } from '../request';
import { romeTime, TIME_ZONE } from '../schedule';
import { objectName, type ObjectStore } from '../store';
import { readReports } from '../summary';
import { inspect, type Check } from './checks';
import { cleanTests } from './clean';
import { E2E_CONTRACT, E2E_LIMITS, noteName, reportName, SCENARIOS, type E2eRequest, type Scenario, type TestNote } from './config';
import { simulate, type Simulation } from './publication';
import { attemptOf, leaks, PHASES, redact, redactAll, scenarioOf, usageOf, type DriveFileLine, type E2eReport, type ExecutionLine, type Phase, type PhaseId, type Status } from './report';
import { select, type Selected } from './select';
import { TestStore } from './store';

export type E2eOptions = {
  request: E2eRequest;
  /** Code and data of the installed image, social state of today (infra/at-installed.sh). */
  dirs: PipelineDirs;
  commit: string;
  store: ObjectStore;
  google: Pick<GoogleCloud, 'job' | 'start' | 'execution' | 'cloud'>;
  log: (line: string) => void;
  /** Empty folder of this machine. */
  work: string;
  github?: string | null;
  monthlyVcpuSeconds?: number;
  now?: () => Date;
  pause?: (ms: number) => Promise<void>;
};
type Verified = Awaited<ReturnType<typeof verifyResult>>;
type Execution = { line: ExecutionLine; reports: JobReport[] };
/** Folders of the repository a test must leave as they are. */
const STATE = ['queue', 'rendered', 'failed', 'catalog', 'history', 'publicationPending', 'publicationApplied', 'publicationFailed'] as const;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));
const short = (name: string) => name.split('/').at(-1)!;
const r1 = (n: number) => Math.round(n * 10) / 10;
const REMAINING = [
  'Social Image Agent V2: disegnare la copertina artistica dal brief',
  'Social Image Post Agent V2: disegnare l’immagine delle 14:00 dal brief',
  'Social Publishing Agent V2: programmare i post con il connettore Metricool e scrivere le receipt',
];

/**
 * One end-to-end test, from the choice of the content to the report. The job, the bucket and the archive are the real ones;
 * the video goes in the lane `benchmark`, which nobody publishes from, and every write passes through `TestStore`.
 */
export class E2eTest {
  private readonly now: () => Date;
  private readonly pause: (ms: number) => Promise<void>;
  private readonly store: TestStore;
  private readonly scenario: Scenario;
  private readonly phases = new Map<PhaseId, Phase>();
  private readonly executions: ExecutionLine[] = [];
  private readonly attempts: JobReport[] = [];
  private readonly lines: string[] = [];
  private readonly drive: DriveFileLine[] = [];
  private driveFolder: string | null = null;
  private toGitHubBytes = 0;
  private toDriveBytes = 0;
  private storedBytes = 0;
  private selected: Selected | null = null;
  private sent: JobRequest | null = null;
  private image: string | null = null;
  private simulation: Simulation | null = null;

  constructor(private readonly o: E2eOptions) {
    this.now = o.now ?? (() => new Date());
    this.pause = o.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.store = new TestStore(o.store, o.request.run);
    this.scenario = SCENARIOS[o.request.scenario];
  }
  private log(line: string): void {
    this.lines.push(line);
    this.o.log(redact(line));
  }

  async run(): Promise<E2eReport> {
    const { request, dirs } = this.o;
    const started = this.now();
    const before = this.fingerprint();
    const history = loadHistory(dirs);
    mkdirSync(this.o.work, { recursive: true });

    await this.phase('growth', async () => {
      const chosen = await select({ dirs, history, now: this.now(), contentType: request.contentType, renderId: request.renderId });
      this.selected = chosen;
      return [
        { what: 'contenuto', ok: true, detail: `${chosen.renderId}: ${chosen.how}` },
        ...(chosen.reasons.length ? [{ what: 'motivi', ok: true, detail: chosen.reasons.slice(0, 3).join('; ') }] : []),
        { what: 'regole della coda ed editoriali', ok: true, detail: 'stessi controlli di una pull request della coda, senza accodare' },
      ];
    });
    const verified = this.scenario.video ? await this.video() : null;
    if (this.selected && !this.scenario.blocked && request.scenario !== 'archive-recovery') await this.publishing(verified, history);
    await this.archive(verified);
    await this.phase('security', () => this.security(before));

    for (const [id] of PHASES) if (!this.phases.has(id)) this.skip(id, this.whySkipped(id));
    const finished = this.now();
    let report = this.report(started, finished);
    // The report itself is looked at, with everything that was said on the way.
    const found = redactAll(report).found + this.lines.reduce((t, l) => t + leaks(l), 0);
    if (found) {
      const security = this.phases.get('security')!;
      security.checks.push({ what: 'segreti nel report o nei log', ok: false, detail: `${found} rimossi` });
      Object.assign(security, { status: 'FAIL', detail: 'qualcosa che somiglia a un segreto è stato trovato e rimosso' });
      report = redactAll(this.report(started, finished)).clean;
    }
    await this.store.write(reportName(request.run), `${JSON.stringify(report, null, 2)}\n`).catch((err: unknown) => this.log(`⚠ il report non è stato salvato nel bucket: ${message(err)}`));
    await cleanTests({ store: this.o.store, now: finished, current: request.run, log: (l) => this.log(l) }).catch((err: unknown) => this.log(`⚠ pulizia dei test vecchi: ${message(err)}`));
    return report;
  }

  // --- phases ---------------------------------------------------------------------------
  /** A phase says PASS only if it was carried out and everything it looked at was right. */
  private close(id: PhaseId, checks: Check[], seconds: number | null, status?: Status): Phase {
    const known = PHASES.find(([x]) => x === id);
    const failed = checks.filter((c) => !c.ok);
    const phase: Phase = {
      id, name: known?.[1] ?? 'Scenario', mode: known?.[2] ?? 'Reale', seconds, checks,
      status: status ?? (checks.length && !failed.length ? 'PASS' : 'FAIL'),
      detail: failed.length ? failed.map((c) => `${c.what}: ${c.detail}`).join('; ') : checks.length ? checks.slice(0, 3).map((c) => `${c.what}: ${c.detail}`).join('; ') : 'nessun controllo eseguito',
    };
    this.phases.set(id, phase);
    if (phase.status !== 'SKIPPED') this.log(`${phase.status === 'PASS' ? '✔' : '✖'} ${phase.name}: ${phase.status} · ${phase.detail}`);
    return phase;
  }
  private async phase(id: PhaseId, work: () => Promise<Check[]> | Check[]): Promise<void> {
    const from = this.now().getTime();
    let checks: Check[];
    try {
      checks = await work();
    } catch (err) {
      checks = [{ what: 'errore', ok: false, detail: message(err) }];
    }
    this.close(id, checks, r1((this.now().getTime() - from) / 1000));
  }
  private skip(id: PhaseId, why: string): void {
    this.close(id, [], null, 'SKIPPED').detail = why;
  }
  private whySkipped(id: PhaseId): string {
    if ([...this.phases.values()].some((p) => p.status === 'FAIL')) return 'non eseguita: una fase precedente è fallita';
    if (id === 'drive') return this.o.request.archive ? 'non prevista da questo scenario' : 'archive_to_drive disattivato';
    return 'non prevista da questo scenario';
  }

  // --- the video ------------------------------------------------------------------------
  private async video(): Promise<Verified | null> {
    const { selected } = this;
    if (!selected) return null;
    const { request } = this.o;
    const runs: Execution[] = [];
    let from = this.now().getTime();
    try {
      const job = await this.ready();
      this.sent = await requestForContent(this.o.dirs, selected.content, { mode: 'full', lane: 'benchmark', correlationId: request.run, sourceCommit: this.o.commit, now: this.now().toISOString() });
      const { requestId } = this.sent;
      this.store.allowRequest(requestId);
      await this.store.write(objectName(`requests/${requestId}.json`), `${JSON.stringify(this.sent, null, 2)}\n`);
      const note: TestNote = { contract: E2E_CONTRACT, run: request.run, startedAt: this.now().toISOString(), scenario: request.scenario, renderId: selected.renderId, requestId, results: this.results };
      await this.store.write(noteName(request.run), `${JSON.stringify(note, null, 2)}\n`);
      for (let i = 0; i < (this.scenario.executions ?? 1); i++) {
        const current = i ? (await this.o.google.job(this.o.google.cloud.job))! : job;
        const env = this.scenario.fault && !i ? { SOCIAL_CLOUD_FAULT: this.scenario.fault } : undefined;
        const line = await this.execute(current, { args: ['run', '--request', requestId], ...(env && { env }) }, E2E_LIMITS.workerMs);
        const reports = (await this.reportsOf(requestId)).filter((r) => r.execution === line.name);
        this.attempts.push(...reports);
        runs.push({ line, reports });
        if (!line.succeeded) break;
      }
    } catch (err) {
      this.close('render', [{ what: 'Cloud Run', ok: false, detail: message(err) }], r1((this.now().getTime() - from) / 1000));
      return null;
    }
    const expected = this.asExpected(runs);
    if (this.scenario.blocked) expected.push({ what: 'nessun video consegnato', ok: (await this.o.store.read(`${this.results}/result.json`)) === null, detail: 'senza result.json nessun passo successivo può usarlo' });
    this.close('scenario', expected, null);
    if (this.scenario.blocked) {
      const first = runs[0].reports[0];
      this.close('render', [{ what: 'video originale', ok: Boolean(first?.phases.some((p) => p.name === 'save render')), detail: 'renderizzato una volta sola, poi l’errore permanente provocato' }], this.secondsOf(['render', 'save render']));
      return null;
    }
    const failed = runs.find((r) => !r.line.succeeded);
    if (failed) {
      const end = failed.reports.at(-1);
      this.close('render', [{ what: 'worker', ok: false, detail: `${failed.line.name}: ${end?.error ?? (failed.line.succeeded === null ? 'non è terminato in tempo' : 'terminato senza un motivo')}` }], this.secondsOf(['render', 'save render']));
      return null;
    }

    // The files as they are in the bucket, not as the worker says they are.
    from = this.now().getTime();
    let verified: Verified;
    const storage: Check[] = [];
    try {
      verified = await this.verify(selected);
      this.storedBytes = Object.values(verified.files).reduce((t, f) => t + f.bytes, 0);
      storage.push(...(await this.stored(verified)));
      const found = await inspect({ files: verified.files, read: async (rel) => (await this.o.store.read(objectName(`${this.results}/${rel}`)))!.text, plan: verified.plan, stem: stemOf(this.sent!), commit: this.o.commit, imageCommit: verified.document.imageCommit });
      this.close('render', found.render, this.secondsOf(['render', 'save render']));
      this.close('voice', found.voice, this.secondsOf(['voice', 'audio', 'narrated']));
      this.close('subtitles', [...found.subtitles, { what: 'distribuzione dei sottotitoli', ok: verified.derivatives.subtitled?.distributionEnabled === SUBTITLED_DISTRIBUTION_ENABLED && verified.document.video.kind === (SUBTITLED_DISTRIBUTION_ENABLED ? 'subtitled' : 'narrated'), detail: 'derivata selezionata dalla configurazione di produzione' }], this.secondsOf(['subtitles', 'final', 'validate']));
      this.texts = { script: found.script, validation: found.report };
    } catch (err) {
      storage.push({ what: 'risultati', ok: false, detail: message(err) });
      this.close('storage', storage, r1((this.now().getTime() - from) / 1000));
      return null;
    }
    this.close('storage', storage, r1((this.now().getTime() - from) / 1000 + (this.secondsOf(['download', 'download results', 'save results']) ?? 0)));
    return verified;
  }
  private texts: { script: string; validation: unknown } | null = null;

  /** The installed job, if a test may use it now. */
  private async ready(): Promise<RunJob> {
    const { google, commit, store } = this.o;
    const job = await google.job(google.cloud.job);
    if (!job) throw new Error(`non c’è il job Cloud Run ${google.cloud.job}`);
    this.image = installedIn(job).commit;
    if (this.image !== commit) throw new Error(`l’immagine installata è del commit ${this.image ?? 'sconosciuto'}, questo codice è ${commit}: la richiesta va scritta dal commit installato`);
    const limit = Math.floor((this.o.monthlyVcpuSeconds ?? ORCHESTRATOR_LIMITS.monthlyVcpuSeconds) * E2E_LIMITS.shareOfMonth);
    const used = await usedThisMonth(store, this.now());
    if (used >= limit) throw new Error(`usati ${Math.round(used)} vCPU-secondi questo mese: oltre ${limit} i test si fermano, il resto è per i video giornalieri`);
    return job;
  }
  private get results(): string {
    return `benchmark/renders/${stemOf(this.sent!)}/${runKey(this.sent!)}`;
  }
  private verify(selected: Selected): Promise<Verified> {
    const { request, dirs, store } = this.o;
    const now = this.now();
    const record = { slot: `${romeTime(now).date}-morning`, publishAt: now.toISOString(), timeZone: TIME_ZONE, results: this.results, renderId: selected.renderId, requestId: this.sent!.requestId, content: selected.content } as const;
    return verifyResult({ store, dirs, mode: 'shadow', lane: 'benchmark', record, run: request.run, now });
  }

  /** Starts a job once and waits for its end. */
  private async execute(job: RunJob, override: { args: string[]; env?: Record<string, string> } | undefined, limitMs: number): Promise<ExecutionLine> {
    const { google } = this.o;
    const jobName = short(job.name);
    const name = await google.start(job, override);
    const { project, region } = google.cloud;
    const limits = (job.template.template.containers[0] as { resources?: { limits?: { cpu?: string; memory?: string } } }).resources?.limits ?? {};
    const memory = /^(\d+(?:\.\d+)?)(Gi|Mi)$/.exec(limits.memory ?? '');
    const line: ExecutionLine = { job: jobName, name, url: `https://console.cloud.google.com/run/jobs/executions/details/${region}/${name}?project=${project}`, seconds: null, succeeded: null, cpu: Number(limits.cpu ?? 1), memoryGib: memory ? Number(memory[1]) / (memory[2] === 'Mi' ? 1024 : 1) : 1 };
    this.executions.push(line);
    this.log(`${jobName}: ${name} avviata${override?.env ? ` con ${Object.entries(override.env).map(([k, v]) => `${k}=${v}`).join(' ')}` : ''}`);
    this.store.allowExecution(name);
    await this.store.write(objectName(testExecutionName(name)), `${JSON.stringify({ run: this.o.request.run })}\n`);
    const from = this.now().getTime();
    for (let turn = 0; ; turn++) {
      const now = await google.execution(jobName, name);
      if (now?.completionTime) {
        line.succeeded = !now.failedCount;
        line.seconds = r1((Date.parse(now.completionTime) - Date.parse(now.startTime ?? now.completionTime)) / 1000);
        this.log(`${name}: ${line.succeeded ? 'terminata' : 'terminata con errore'} in ${line.seconds} s`);
        return line;
      }
      const waited = this.now().getTime() - from;
      if (waited >= limitMs) {
        this.log(`⚠ ${name}: ancora in corso dopo ${Math.round(limitMs / 60_000)} minuti, il test non aspetta oltre`);
        return line;
      }
      if (turn && turn % 8 === 0) this.log(`${name}: in corso da ${Math.round(waited / 1000)} s`);
      await this.pause(E2E_LIMITS.pollMs);
    }
  }
  private async reportsOf(requestId: string): Promise<JobReport[]> {
    const days = [...new Set([this.sent!.createdAt.slice(0, 10), this.now().toISOString().slice(0, 10)])];
    const found = (await Promise.all(days.map((day) => readReports(this.o.store, 'benchmark', `${day}/${requestId}.`)))).flat();
    return found.sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  }
  private secondsOf(names: string[]): number | null {
    const phases = this.attempts.flatMap((r) => r.phases.filter((p) => names.includes(p.name)));
    return phases.length ? r1(phases.reduce((t, p) => t + p.seconds, 0)) : null;
  }

  /** Did the worker behave as this scenario wants? Read from the reports of its attempts. */
  private asExpected(runs: Execution[]): Check[] {
    const all = runs.flatMap((r) => r.reports);
    const end = all.at(-1);
    const did = (r: JobReport | undefined, name: string) => Boolean(r?.phases.some((p) => p.name === name && !p.cached));
    const kept = (r: JobReport | undefined, name: string) => Boolean(r?.phases.some((p) => p.name === name && p.cached));
    const times = (name: string) => all.filter((r) => did(r, name)).length;
    const count: Check = { what: 'tentativi', ok: all.length > 0, detail: `${all.length} in ${runs.length} esecuzion${runs.length === 1 ? 'e' : 'i'}: ${all.map((r) => r.status).join(', ') || 'nessun report'}` };
    const success: Check = { what: 'esito', ok: end?.status === 'SUCCESS' && runs.every((r) => r.line.succeeded === true), detail: end?.error ?? end?.status ?? 'nessun report' };
    // An attempt that was killed has no phases in its report: that it had done this is said by the checkpoint it left.
    const killed = all.filter((r) => r.status === 'RUNNING').length;
    const once = (name: string, what: string): Check => ({ what, ok: times(name) === (killed ? 0 : 1) && kept(end, name), detail: kept(end, name) ? `prodotto una volta, ripreso dal checkpoint${killed ? ' lasciato dal tentativo interrotto' : ''}` : 'non ripreso dal checkpoint' });
    const { scenario } = this.o.request;
    if (scenario === 'failure') {
      const [first, ...others] = all;
      return [
        count,
        { what: 'errore permanente', ok: first?.status === 'BLOCKED' && first.fault === this.scenario.fault, detail: first?.error ?? 'nessun report' },
        { what: 'nessuna elaborazione ripetuta', ok: others.every((r) => r.phases.length === 0 && r.status === 'BLOCKED') && times('render') === 1, detail: `${others.length} tentativi successivi, senza lavoro` },
        { what: 'nessun risultato e nessun ripiego', ok: runs[0].line.succeeded === false && !this.executions.some((e) => e.job === this.o.google.cloud.archiveJob), detail: 'nulla è stato archiviato o preparato per la pubblicazione' },
      ];
    }
    if (scenario === 'retry') return [count, { what: 'errore temporaneo', ok: all[0]?.status === 'ERROR' && all[0].retryable && all[0].fault === this.scenario.fault, detail: all[0]?.error ?? 'nessun report' }, once('render', 'render'), success];
    if (scenario === 'resume' || scenario === 'resume-voice')
      return [count, { what: 'interruzione', ok: all[0]?.status === 'RUNNING' && all[0].fault === this.scenario.fault, detail: 'processo ucciso senza preavviso, come una macchina persa' }, once('render', 'render'), ...(scenario === 'resume-voice' ? [once('voice', 'voce')] : []), success];
    if (scenario === 'cache') {
      const again = runs[1]?.reports ?? [];
      const work = ['render', ...STAGES];
      return [count, { what: 'seconda esecuzione', ok: again.length > 0 && again.every((r) => work.every((s) => !did(r, s)) && r.transfer?.uploadedFiles === 0) && work.every((s) => kept(again.at(-1), s)), detail: `${again.at(-1)?.cache.hits ?? 0} fasi riusate, ${again.at(-1)?.transfer?.uploadedFiles ?? '?'} file caricati` }, success];
    }
    return [count, success];
  }

  /** The bytes themselves are read again for the video and the cover; the others by size and hash of the store. */
  private async stored(v: Verified): Promise<Check[]> {
    const { video, cover } = v.document;
    for (const [file, name] of [[video, 'video.mp4'], [cover, 'cover.png']] as const) {
      if (!file) continue;
      if (!(await this.o.store.download(file.object, path.join(this.o.work, name), file.sha256))) throw new Error(`${file.object} non c’è`);
      this.toGitHubBytes += file.bytes;
    }
    const state = JSON.parse((await this.o.store.read(`${this.results}/state.json`))!.text) as { files: Record<string, unknown>; last: { exitCode: number } | null };
    return [
      { what: 'file', ok: true, detail: `${Object.keys(v.files).length} file in ${this.results}, dimensione e SHA-256 verificati` },
      { what: 'contenuto riletto', ok: true, detail: `video e copertina scaricati di nuovo, SHA-256 uguale (${video.sha256.slice(0, 12)})` },
      { what: 'manifest dei risultati', ok: Object.keys(v.files).length > 15, detail: `corsia benchmark, richiesta ${this.sent!.requestId}` },
      { what: 'checkpoint', ok: state.last?.exitCode === 0 && Object.keys(v.files).every((f) => state.files[f]), detail: `${Object.keys(state.files).length} file registrati` },
    ];
  }

  // --- publishing, simulated ---------------------------------------------------------------
  private async publishing(verified: Verified | null, history: History): Promise<void> {
    // Of a video that failed nothing is prepared: there is no second way to a post.
    if (this.scenario.video && !verified) return;
    const { selected } = this;
    const from = this.now().getTime();
    try {
      this.simulation = await simulate({
        run: this.o.request.run, dirs: this.o.dirs, plan: selected!.plan, content: selected!.content, history, now: this.now(), work: path.join(this.o.work, 'simulation'), log: (l) => this.log(`simulazione · ${l}`),
        handoff: verified?.document ?? this.withoutVideo(selected!), cover: verified?.document.cover ? path.join(this.o.work, 'cover.png') : null,
      });
    } catch (err) {
      this.close('metricool', [{ what: 'errore', ok: false, detail: message(err) }], r1((this.now().getTime() - from) / 1000));
      return;
    }
    const { cover, image, publishing } = this.simulation;
    this.close('cover', cover, null);
    this.close('image', image, null);
    this.close('metricool', publishing, r1((this.now().getTime() - from) / 1000));
  }
  /** Only for the scenario without a video: the publisher needs the description of one, not the file. */
  private withoutVideo({ plan, renderId }: Selected): Handoff {
    const { platformMetadata, contentType } = socialMetaFor(plan);
    if (!platformMetadata) throw new Error('questo contenuto non ha testi di pubblicazione');
    const file = (name: string) => ({ object: `benchmark/renders/none/${name}`, sha256: sha256(`${this.o.request.run} ${name}`), bytes: 1 });
    return { contract: HANDOFF_CONTRACT, mode: 'shadow', publishable: false, slot: '', publishAt: '', timeZone: TIME_ZONE, renderId, requestId: 'none', imageCommit: this.o.commit, video: { ...file('video.mp4'), kind: 'narrated', validation: 'SUCCESS', distributionEnabled: true }, cover: file('cover.png'), durationSeconds: plan.resolved.durationSeconds, platformMetadata, contentType };
  }

  // --- Google Drive ---------------------------------------------------------------------------
  private async archive(verified: Verified | null): Promise<void> {
    const { request } = this.o;
    const recovery = request.scenario === 'archive-recovery';
    if (!request.archive || !this.selected || (!verified && !recovery)) return;
    await this.phase('drive', async () => {
      const { google } = this.o;
      const job = await google.job(google.cloud.archiveJob, { mayBeHidden: true });
      if (!job) throw new Error(`non c’è il job ${google.cloud.archiveJob}, o non è visibile (infra/setup-automation.sh)`);
      const about = { area: 'test', run: request.run, subject: this.selected!.renderId, date: romeTime(this.now()).date, now: this.now() } as const;
      const checks: Check[] = [];
      let items: ArchiveItem[];
      if (recovery) items = [await this.breakAndRepair(job, about, checks)];
      else {
        const { script, validation } = this.texts!;
        items = [...verified!.archive];
        for (const item of items) await enqueue(this.store, item);
        items.push(await enqueueDocument(this.store, script, { kind: 'script', ...about }));
        items.push(await enqueueDocument(this.store, this.json({ run: request.run, media: validation, phases: [...this.phases.values()] }), { kind: 'validation', ...about }));
        if (this.simulation) {
          items.push(await enqueueDocument(this.store, this.json(this.simulation.document), { kind: 'simulated', ...about }));
          if (this.simulation.picture) items.push(await enqueueFile(this.store, this.simulation.picture, { kind: 'post', ...about }));
        }
      }
      const done = await this.untilArchived(job, items);
      const folder = `AniMapVerse Social/${archiveFolder('video', about.date, 'test', request.run).join('/')}`;
      this.driveFolder = done[0]?.drive?.folderId ?? null;
      const wrong = done.filter((d, i) => !d.drive?.fileId || d.sha256 !== items[i].sha256);
      checks.push({ what: 'file in Drive', ok: !wrong.length && done.length === items.length, detail: `${done.length} file in ${folder}, SHA-256 confrontato con quello calcolato da Drive` });
      const again = await Promise.all(items.map((i) => enqueue(this.store, i)));
      const ids = done.map((d) => d.drive!.fileId);
      checks.push({ what: 'nessun duplicato', ok: again.every((x) => !x) && new Set(ids).size === ids.length, detail: 'chiesti di nuovo: già archiviati, nulla da fare' });
      if (recovery) checks.push(await this.archivedTwice(job, items[0], done[0]));
      for (const d of done) {
        this.drive.push({ name: d.name, bytes: d.bytes, sha256: d.sha256, fileId: d.drive!.fileId, url: d.drive!.url });
        this.toDriveBytes += d.bytes;
      }
      checks.push({ what: 'stato di produzione', ok: done.every((d) => d.area === 'test' && d.run === request.run), detail: 'cartella solo di questo test, file privati del proprietario' });
      return checks;
    });
  }
  private json(doc: unknown): string {
    return `${JSON.stringify(redactAll(doc).clean, null, 2)}\n`;
  }
  /** Starts the archive job until every item is there. What else waits in the archive is done too, as at every run of it. */
  private async untilArchived(job: RunJob, items: ArchiveItem[]): Promise<ArchiveItem[]> {
    const { google, store } = this.o;
    const read = async (name: string) => {
      const found = await store.read(name);
      return found && (JSON.parse(found.text) as ArchiveItem);
    };
    const from = this.now().toISOString().replace(/[:.]/g, '-');
    let last = '';
    for (let turn = 0; turn < 3; turn++) {
      await this.execute(turn ? ((await google.job(google.cloud.archiveJob, { mayBeHidden: true })) ?? job) : job, undefined, E2E_LIMITS.archiveMs);
      const done = (await Promise.all(items.map((i) => read(doneName(i.id))))).flatMap((d) => (d ? [d] : []));
      if (done.length === items.length) return done;
      last = 'il job di archiviazione non li ha presi in carico';
      for (const { id } of items) {
        const found = await store.read(pendingName(id));
        const item = found && (JSON.parse(found.text) as ArchiveItem);
        if (!item?.lastError) continue;
        last = `${item.name}: ${item.lastError}`;
        // The archive would try again in a quarter of an hour: a short trouble is over before.
        if (turn < 2) await this.store.write(pendingName(id), `${JSON.stringify({ ...item, notBefore: null }, null, 2)}\n`, found!.generation).catch(() => undefined);
      }
      // A trouble of Drive itself (permission, space) is in no file: it is in the report of the archive.
      const report = (await store.list('archive/reports/')).map((o) => o.name).filter((n) => n >= `archive/reports/${from}`).sort().at(-1);
      const why = report && (JSON.parse((await store.read(report))!.text) as ArchiveReport).needsPerson;
      if (why) throw new Error(`Google Drive ha bisogno di una persona: ${why}`);
      this.log(`archivio: ${done.length} di ${items.length} file in Drive${turn < 2 ? ', un altro passaggio' : ''} (${last})`);
    }
    throw new Error(`dopo tre passaggi alcuni file non sono ancora in Drive (${last}); il job riproverà da solo`);
  }
  /** A file that is not in the bucket when the archive looks for it, and comes later. */
  private async breakAndRepair(job: RunJob, about: { area: 'test'; run: string; subject: string; date: string; now: Date }, checks: Check[]): Promise<ArchiveItem> {
    const { store } = this.o;
    const body = this.json({ run: about.run, what: 'archive recovery test', at: about.now.toISOString() });
    const digest = sha256(body);
    const source = `archive/files/${digest}.json`;
    const item = archiveItem({ kind: 'validation', ...about, source, sha256: digest, bytes: Buffer.byteLength(body) });
    await enqueue(this.store, item);
    const name = pendingName(item.id);
    try {
      await this.execute(job, undefined, E2E_LIMITS.archiveMs);
      const broken = await store.read(name);
      const state = broken && (JSON.parse(broken.text) as ArchiveItem);
      checks.push({ what: 'errore di archiviazione', ok: Boolean(state?.lastError && state.attempts > 0 && state.notBefore), detail: state?.lastError ?? 'nessun errore: il file mancante non è stato notato' });
      if (!state) throw new Error('il file senza sorgente risulta archiviato');
      await this.store.write(source, body);
      // The next try is due in a quarter of an hour: the test does not wait for it.
      await this.store.write(name, `${JSON.stringify({ ...state, notBefore: null, lastError: null }, null, 2)}\n`, broken!.generation);
      checks.push({ what: 'recupero', ok: true, detail: 'file rimesso a disposizione, stesso elemento e stesso identificativo' });
      return item;
    } catch (err) {
      await this.store.remove(name).catch(() => undefined);
      throw err;
    }
  }
  /** The bucket forgets that a file is in Drive: the archive must find it there, not upload a second one. */
  private async archivedTwice(job: RunJob, item: ArchiveItem, done: ArchiveItem): Promise<Check> {
    await this.store.remove(doneName(item.id));
    await enqueue(this.store, item);
    const [again] = await this.untilArchived((await this.o.google.job(this.o.google.cloud.archiveJob, { mayBeHidden: true })) ?? job, [item]);
    return { what: 'file già in Drive ritrovato', ok: again.drive!.existing && again.drive!.fileId === done.drive!.fileId, detail: `stesso file ${again.drive!.fileId}` };
  }

  // --- security -----------------------------------------------------------------------------------
  private fingerprint(): string {
    const { dirs } = this.o;
    const hash = createHash('sha256');
    for (const [key, root] of [...STATE.map((k) => [k, dirs[k]] as const), ['analytics', path.dirname(dirs.metricsFile)] as const]) {
      let files: string[] = [];
      try {
        files = (readdirSync(root, { recursive: true }) as string[]).sort();
      } catch {
        /* a folder that does not exist must not appear either */
      }
      for (const f of files) {
        const file = path.join(root, f);
        if (statSync(file).isFile()) hash.update(`${key}/${f}\0`).update(readFileSync(file)).update('\0');
      }
    }
    return hash.digest('hex');
  }
  private security(before: string): Check[] {
    const { request } = this.o;
    const written = [...this.store.written];
    const outside = written.filter((n) => /^(handoff|production|shadow|deployments)\//.test(n) || (n.startsWith('orchestration/') && !n.startsWith('orchestration/e2e/')));
    const checks: Check[] = [
      { what: 'coda, storico, catalogo e receipt', ok: this.fingerprint() === before, detail: 'identici prima e dopo' },
      { what: 'scritture nel bucket', ok: !outside.length, detail: outside.length ? outside.join(', ') : `${written.length} oggetti, tutti del test ${request.run}` },
    ];
    if (this.sent) checks.push({ what: 'corsia', ok: this.sent.lane === 'benchmark' && !this.sent.correlationId.startsWith(SLOT_REQUEST), detail: 'benchmark, separata dagli slot giornalieri' });
    if (this.simulation) {
      const { document, calls } = this.simulation;
      checks.push({ what: 'nessuna pubblicazione', ok: document.simulated && !document.publishable && !document.reel.publishable, detail: `planner simulato in memoria (${calls.length} chiamate), nessun indirizzo di Metricool contattato` });
    } else checks.push({ what: 'nessuna pubblicazione', ok: true, detail: 'nessun manifest preparato' });
    return checks;
  }

  // --- report --------------------------------------------------------------------------------------
  private report(started: Date, finished: Date): E2eReport {
    const { request } = this.o;
    const order: PhaseId[] = [...PHASES.map(([id]) => id), 'scenario'];
    const phases = order.flatMap((id) => (this.phases.has(id) ? [this.phases.get(id)!] : []));
    const attempts = this.attempts.map(attemptOf);
    const { selected } = this;
    return {
      contract: E2E_CONTRACT, run: request.run,
      outcome: phases.some((p) => p.status === 'FAIL') || !phases.some((p) => p.status === 'PASS') ? 'FAIL' : 'PASS',
      publishable: false,
      scenario: scenarioOf(request.scenario), asked: request,
      startedAt: started.toISOString(), finishedAt: finished.toISOString(), seconds: r1((finished.getTime() - started.getTime()) / 1000),
      commit: { source: this.o.commit, image: this.image },
      video: selected && { renderId: selected.renderId, contentType: selected.contentType, how: selected.how, results: this.sent && this.results },
      phases, executions: this.executions, attempts,
      drive: { folder: this.driveFolder && `Test/E2E/${request.run}`, folderUrl: this.driveFolder && `https://drive.google.com/drive/folders/${this.driveFolder}`, files: this.drive },
      usage: usageOf({ executions: this.executions, attempts, toGitHubBytes: this.toGitHubBytes, toDriveBytes: this.toDriveBytes, storedBytes: this.storedBytes }),
      links: { github: this.o.github ?? null, cloudRun: this.executions.map((e) => e.url) },
      remaining: REMAINING,
    };
  }
}
