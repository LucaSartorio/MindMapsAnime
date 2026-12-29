import { rmSync } from 'node:fs';
import { hostname, tmpdir } from 'node:os';
import path from 'node:path';
import { mediaSettings, VERSIONS, type MediaSettings } from '../media/config';
import { BlockedError, MEDIA_FILES, runMedia, type MediaOptions } from '../media/pipeline';
import { stopChildren } from '../media/process';
import { findSource, SourceError } from '../media/source';
import { pipelineDirs } from '../pipeline/dirs';
import { isRegularFile, readJsonFile, safeJoin, writeJsonAtomic } from '../pipeline/fs';
import { Checkpoint, type FileEntry, type RunState, type Transfer } from './checkpoint';
import { EXIT, isPermanent, LIMITS, PROFILES, REPORT_CONTRACT, RESULT_CONTRACT, type ExitCode } from './config';
import { classify, type ErrorClass } from './errors';
import { faultFor } from './fault';
import { Lease } from './lease';
import { createLog, severityOf, type Fields, type Log } from './log';
import { memoryLimitMiB, Meter, type Usage } from './metrics';
import { renderVideo, type RenderVideo } from './render';
import { REQUIRED, RequestError, runKey, stemOf, verifyPlan, type JobRequest } from './request';
import type { ObjectStore } from './store';

/**
 * One request, from start to finish: check it, take the lock, bring back what is already done, render, voice, subtitles,
 * checks, save. Every finished stage is in the store before the next one starts, so the same request goes on from there.
 * It never chooses a content, never writes the social state and never publishes.
 */
export type Phase = Usage & { name: string; cached: boolean };
export type JobStatus = 'RUNNING' | 'SUCCESS' | 'ERROR' | 'REJECTED' | 'BLOCKED' | 'INVALID' | 'INTERRUPTED';
export type JobReport = {
  contract: typeof REPORT_CONTRACT;
  requestId: string;
  correlationId: string;
  renderId: string;
  runKey: string;
  lane: string;
  mode: string;
  profile: string;
  execution: string;
  attempt: number;
  sourceCommit: string;
  imageCommit: string;
  /** Versions of the voice and subtitle engine. */
  engine: typeof VERSIONS;
  startedAt: string;
  finishedAt: string | null;
  status: JobStatus;
  exitCode: ExitCode | null;
  /** Another attempt may succeed. */
  retryable: boolean;
  error: string | null;
  errorClass: ErrorClass | null;
  /** Attempts of this request so far, this one included, over all its executions. */
  attemptsOfRequest: number | null;
  /** Seconds waited before starting, because of the failure before. */
  waitedSeconds: number;
  /** Test fault armed for this attempt (`fault.ts`). */
  fault: string | null;
  warnings: string[];
  phases: Phase[];
  cache: { hits: number; misses: number };
  transfer: Transfer | null;
  total: Usage | null;
  memoryLimitMiB: number | null;
  /** Lifetime of the process × size of the machine; Cloud Run also bills the start of the container. */
  billable: { seconds: number; vcpuSeconds: number; gibSeconds: number } | null;
  /** Folder of the results in the store (`result.json` exists only when they are complete and valid). */
  results: string;
};

export type JobOptions = {
  store: ObjectStore;
  env?: NodeJS.ProcessEnv;
  now?: () => Date;
  write?: (line: string) => void;
  render?: RenderVideo;
  startVoice?: MediaOptions['startVoice'];
  settings?: MediaSettings;
  /** Tests: stop as if the machine disappeared after this phase. */
  onPhase?: (name: string) => void | Promise<void>;
  pause?: (ms: number) => Promise<void>;
  /** Attempts already made for the same video by a request this one replaces (new image): they count too. */
  attemptsBefore?: number;
};

const STATUS: Record<ExitCode, JobStatus> = { 0: 'SUCCESS', 1: 'ERROR', 2: 'REJECTED', 3: 'REJECTED', 4: 'BLOCKED', 5: 'INVALID', 143: 'INTERRUPTED' };
const positive = (raw: string | undefined, fallback: number): number => (raw && Number.isInteger(Number(raw)) && Number(raw) > 0 ? Number(raw) : fallback);
const message = (err: unknown): string => (err instanceof Error ? err.message : String(err));

export async function runJob(request: JobRequest, options: JobOptions): Promise<JobReport> {
  const env = options.env ?? process.env;
  const now = options.now ?? (() => new Date());
  const { store } = options;
  const profile = PROFILES[request.profile];
  const key = runKey(request);
  const stem = stemOf(request);
  const execution = env.CLOUD_RUN_EXECUTION || `local-${hostname().toLowerCase().replace(/[^a-z0-9-]/g, '-')}-${process.pid}`;
  const started = now();
  const meter = new Meter();
  let phaseName = 'start';
  const report: JobReport = {
    contract: REPORT_CONTRACT,
    requestId: request.requestId,
    correlationId: request.correlationId,
    renderId: request.renderId,
    runKey: key,
    lane: request.lane,
    mode: request.mode,
    profile: request.profile,
    execution,
    attempt: positive(env.CLOUD_RUN_TASK_ATTEMPT, 0),
    sourceCommit: request.sourceCommit,
    imageCommit: env.SOCIAL_IMAGE_COMMIT || 'unknown',
    engine: VERSIONS,
    startedAt: started.toISOString(),
    finishedAt: null,
    status: 'RUNNING',
    exitCode: null,
    retryable: false,
    error: null,
    errorClass: null,
    attemptsOfRequest: null,
    waitedSeconds: 0,
    fault: null,
    warnings: [],
    phases: [],
    cache: { hits: 0, misses: 0 },
    transfer: null,
    total: null,
    memoryLimitMiB: memoryLimitMiB(),
    billable: null,
    results: `${request.lane}/renders/${stem}/${key}`,
  };
  const context = (): Fields => ({ job: env.CLOUD_RUN_JOB, execution, attempt: report.attempt, requestId: request.requestId, correlationId: request.correlationId, renderId: request.renderId, commit: request.sourceCommit, imageCommit: report.imageCommit, lane: request.lane, phase: phaseName });
  const log: Log = createLog(context, env, options.write);
  const reportName = `${request.lane}/executions/${report.startedAt.slice(0, 10)}/${request.requestId}.${execution}.${report.attempt}.json`;

  const root = path.resolve(env.SOCIAL_CLOUD_WORK || path.join(tmpdir(), 'social-cloud'), key);
  const dirs = pipelineDirs(root);
  const mediaDir = path.join(dirs.output, 'media');
  const listed = request.source.type === 'artifact' ? new Set(request.source.files.map((f) => f.path)) : null;
  // `as`: assigned inside the functions below, which TypeScript does not follow.
  let lease = null as Lease | null;
  let checkpoint = null as Checkpoint | null;
  let interrupted = false;
  let failure: ErrorClass = 'unknown';

  /** Measures a phase, logs it and makes it durable. */
  const phase = async <T>(name: string, work: () => Promise<T>): Promise<T> => {
    phaseName = name;
    const close = meter.phase();
    log('INFO', `${name} started`, { status: 'started' });
    const value = await work();
    done(name, close(), false);
    await options.onPhase?.(name);
    if (name === 'save render') fault?.after('render');
    return value;
  };
  const done = (name: string, usage: Usage, cached: boolean) => {
    report.phases.push({ name, cached, ...usage });
    report.cache[cached ? 'hits' : 'misses']++;
    log('INFO', cached ? `${name}: already done` : `${name} finished`, { phase: name, status: cached ? 'cached' : 'finished', cache: cached ? 'hit' : 'miss', seconds: usage.seconds, cpuSeconds: usage.cpuSeconds, peakMemoryMiB: usage.peakMemoryMiB });
  };
  const { fault, warning: faultWarning } = faultFor(request, report.attempt, env);
  report.fault = fault?.text ?? null;
  const pause = options.pause ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  const none: Usage = { seconds: 0, cpuSeconds: 0, peakMemoryMiB: null };

  /** Ends the report. Written last: whoever reads a finished status can trust the rest. */
  const finish = async (code: ExitCode, error: string | null): Promise<JobReport> => {
    const seconds = Math.ceil(process.uptime() * 10) / 10;
    const billed = Math.max(60, seconds);
    Object.assign(report, { finishedAt: now().toISOString(), status: STATUS[code], exitCode: code, error, retryable: code === EXIT.error || code === EXIT.interrupted, errorClass: code === EXIT.ok ? null : code === EXIT.error ? failure : code === EXIT.interrupted ? 'temporary' : 'permanent', transfer: checkpoint?.transfer ?? null, total: meter.total(), billable: { seconds: billed, vcpuSeconds: Math.round(billed * profile.cpus), gibSeconds: Math.round((billed * profile.memoryMiB) / 1024) } } satisfies Partial<JobReport>);
    phaseName = 'end';
    log(code === EXIT.ok ? 'INFO' : 'ERROR', `${report.status}${error ? `: ${error}` : ''}`, { status: report.status, exitCode: code, seconds: report.total?.seconds, cpuSeconds: report.total?.cpuSeconds, peakMemoryMiB: report.total?.peakMemoryMiB, cacheHits: report.cache.hits, cacheMisses: report.cache.misses, uploadedBytes: report.transfer?.uploadedBytes, downloadedBytes: report.transfer?.downloadedBytes });
    if (!request.dryRun) await store.write(reportName, `${JSON.stringify(report, null, 2)}\n`);
    return report;
  };

  // Cloud Run gives 10 seconds: stop the programs, free the lock, say it.
  const onSignal = () => {
    if (interrupted) return;
    interrupted = true;
    stopChildren();
    const end = async () => {
      if (checkpoint) await checkpoint.update((s) => void (s.last = { requestId: request.requestId, imageCommit: report.imageCommit, exitCode: EXIT.interrupted, error: 'interrupted' })).catch(() => undefined);
      await lease?.release();
      await finish(EXIT.interrupted, 'interrupted: the finished stages are saved, the same request goes on from there');
    };
    void Promise.race([end().catch(() => undefined), new Promise((r) => setTimeout(r, 8000))]).then(() => process.exit(EXIT.interrupted));
  };
  process.on('SIGTERM', onSignal); // a second signal must not kill the report
  process.on('SIGINT', onSignal);

  let outcome: { code: ExitCode; error: string | null };
  try {
    outcome = await work();
  } catch (err) {
    if (interrupted) return await new Promise<never>(() => undefined);
    const code: ExitCode = err instanceof SourceError ? EXIT.input : err instanceof BlockedError ? EXIT.blocked : EXIT.error;
    failure = classify(err);
    outcome = { code, error: message(err) };
  }
  try {
    if (interrupted) return await new Promise<never>(() => undefined);
    if (checkpoint && lease) {
      const { code, error } = outcome;
      await checkpoint.update((s) => {
        s.last = { requestId: request.requestId, imageCommit: report.imageCommit, exitCode: code, error };
        s.trouble = code === EXIT.error && failure === 'unknown' ? again(s, error!) : null;
      }).catch((err: unknown) => log('WARNING', `the outcome was not saved: ${message(err)}`));
      await lease.release();
    }
    return await finish(outcome.code, outcome.error);
  } finally {
    process.removeListener('SIGTERM', onSignal);
    process.removeListener('SIGINT', onSignal);
    meter.stop();
    // Without the lock the folder may belong to another run on this machine.
    if (lease) rmSync(root, { recursive: true, force: true });
  }

  /** Counts the same unexplained failure of this request with this image; another failure starts from one. */
  function again(state: RunState, error: string): NonNullable<RunState['trouble']> {
    const same = error.replace(/\d+/g, '#').slice(0, 500);
    const { trouble } = state;
    const times = trouble && trouble.requestId === request.requestId && trouble.imageCommit === report.imageCommit && trouble.error === same ? trouble.times : 0;
    return { requestId: request.requestId, imageCommit: report.imageCommit, error: same, times: times + 1 };
  }

  async function work(): Promise<{ code: ExitCode; error: string | null }> {
    log('INFO', `request ${request.requestId}: ${request.mode}${request.dryRun ? ' (dry run)' : ''}, ${request.profile}`, { mode: request.mode, profile: request.profile });
    if (faultWarning) log('WARNING', faultWarning);
    if (report.memoryLimitMiB !== null && report.memoryLimitMiB < profile.memoryMiB * 0.95) throw new RequestError('machine', [`this container has ${report.memoryLimitMiB} MiB, ${request.profile} needs ${profile.memoryMiB}`]);
    // Cheap checks first: nothing is downloaded or rendered for a request that can't succeed.
    const plan = await verifyPlan(dirs, request);
    if (plan) log('INFO', `content verified: ${plan.resolved.story.scenes.length} scenes, ${plan.resolved.durationSeconds}s`);

    const held: Pick<Lease, 'assertHeld'> = { assertHeld: () => lease?.assertHeld() };
    const current = new Checkpoint(store, report.results, request.renderId, {
      source: { dir: dirs.output, owns: (rel) => (listed ? listed.has(rel) : rel.startsWith(`${stem}.`)) },
      media: { dir: safeJoin(mediaDir, stem), owns: () => true },
    }, held);
    if (request.dryRun) {
      await current.load();
      if (request.source.type === 'artifact') {
        const there = new Set((await store.list(`${report.results}/source/`)).map((o) => o.name));
        const missing = request.source.files.filter((f) => !there.has(current.name(`source/${f.path}`)));
        if (missing.length) throw new RequestError('artifact', [`missing in the store: ${missing.map((f) => f.path).join(', ')}`]);
      }
      const files = Object.keys(current.state.files);
      log('INFO', `valid. Already done: ${files.length ? `${files.length} files` : 'nothing'}. Nothing was written.`);
      return { code: EXIT.ok, error: null };
    }

    const today = await store.list(`${request.lane}/executions/${report.startedAt.slice(0, 10)}/`);
    const max = positive(env.SOCIAL_CLOUD_MAX_RUNS_PER_DAY, LIMITS.runsPerDay);
    if (today.length >= max) throw new Error(`daily limit reached: ${today.length} runs in lane "${request.lane}" today, the limit is ${max} (SOCIAL_CLOUD_MAX_RUNS_PER_DAY). Nothing was produced for ${request.renderId}`);
    await store.write(reportName, `${JSON.stringify(report, null, 2)}\n`);

    await current.load();
    const before = current.state.last;
    // Only after a failure that may pass: an answer that can't change is given again without waiting.
    if (report.attempt > 0 && !(before?.requestId === request.requestId && isPermanent(before.exitCode))) {
      const wait = Math.round(Math.min(LIMITS.retryPauseMaxMs, LIMITS.retryPauseMs * 2 ** (report.attempt - 1)) * (0.75 + Math.random() / 2));
      log('INFO', `attempt ${report.attempt + 1} of this execution after: ${before?.error ?? 'no word from the previous one'}. Waiting ${Math.round(wait / 1000)}s`, { status: 'waiting' });
      report.waitedSeconds = Math.round(wait / 1000);
      await pause(wait);
    }
    lease = await Lease.acquireOrWait(store, current.name('lock.json'), { owner: execution, attempt: report.attempt }, pause, (line) => log('WARNING', line));
    checkpoint = current;
    await current.load();
    const { last, attempts } = current.state;
    // Cloud Run repeats every failed task: what can't change is answered again without doing the work.
    if (last && last.requestId === request.requestId && last.imageCommit === report.imageCommit && isPermanent(last.exitCode)) return { code: last.exitCode, error: `same request, same image, same result: ${last.error}` };
    const tries = Math.max(attempts[request.requestId] ?? 0, options.attemptsBefore ?? 0);
    const allowed = positive(env.SOCIAL_CLOUD_MAX_ATTEMPTS, LIMITS.attempts);
    // The state still shows an attempt that began and wrote no outcome: it was killed, usually for lack of memory.
    const silent = last === null && tries > 0;
    const trouble = silent ? again(current.state, 'stopped without a word, maybe out of memory') : current.state.trouble;
    const repeated = trouble?.requestId === request.requestId && trouble.imageCommit === report.imageCommit && trouble.times >= LIMITS.sameError;
    if (last?.exitCode !== EXIT.ok && (repeated || tries >= allowed)) throw new RequestError('attempts', [`${tries} attempts already failed${repeated ? `, the last ${trouble.times} in the same way` : ''} (the last one: ${last?.error ?? 'stopped without a word, maybe out of memory'}). Find the cause, then send a new request`]);
    await current.update((s) => {
      s.attempts[request.requestId] = report.attemptsOfRequest = (last?.exitCode === EXIT.ok ? 0 : tries) + 1;
      s.last = null;
      s.trouble = trouble ?? null;
    });

    // Before any file changes, the published result goes: it would no longer describe them.
    let published = true;
    const unpublish = async () => {
      if (!published) return;
      lease?.assertHeld();
      await store.remove(current.name('result.json'));
      published = false;
    };

    // --- the original video ---------------------------------------------------------
    rmSync(root, { recursive: true, force: true });
    if (request.source.type === 'artifact') {
      // Uploaded by whoever wrote the request: the request itself says what they must be.
      for (const f of request.source.files) current.state.files[`source/${f.path}`] = { sha256: f.sha256, bytes: f.bytes };
      const lost = await phase('download', () => current.restore('source'));
      if (lost.length) throw new RequestError('artifact', [`missing or different in the store: ${lost.join(', ')}`]);
    } else {
      const complete = REQUIRED.every((ext) => current.state.files[`source/${stem}${ext}`]);
      const lost = complete ? await phase('download', () => current.restore('source')) : [];
      if (lost.length) log('WARNING', `lost or damaged in the store: ${lost.join(', ')}`);
      if (complete && !lost.length) done('render', none, true);
      else {
        // All or nothing: what is left of a damaged render must not be taken for a finished one later.
        for (const rel of Object.keys(current.state.files)) if (rel.startsWith('source/')) delete current.state.files[rel];
        if (request.mode === 'media' || request.mode === 'validate') throw new RequestError('no-render', ['this video has not been rendered yet: send a "full" or "render" request first']);
        await unpublish();
        await phase('render', () => (options.render ?? renderVideo)(request, dirs, { tabs: profile.cpus, log }));
        await phase('save render', () => current.save('source'));
      }
    }
    const files = findSource(dirs.output, request.renderId);
    if (request.mode === 'render') return { code: EXIT.ok, error: null };

    // --- voice, subtitles, checks -----------------------------------------------------
    if (current.has('media')) {
      const lost = await phase('download results', () => current.restore('media'));
      if (lost.length) log('WARNING', `lost or damaged in the store: ${lost.join(', ')}; made again`);
    }
    if (request.mode === 'validate') forgetValidation(safeJoin(mediaDir, stem));
    const settings = options.settings ?? mediaSettings(dirs.cache, { SOCIAL_MEDIA_THREADS: String(profile.cpus), ...env });
    let close: (() => Usage) | null = null;
    try {
      const result = await runMedia(files, {
        outRoot: mediaDir,
        cacheDir: path.join(dirs.cache, 'media'),
        settings,
        startVoice: options.startVoice,
        log: (line) => log(severityOf(line), line),
        onStage: async (stage, step) => {
          phaseName = stage;
          if (step === 'start') {
            await unpublish();
            close = meter.phase();
            return;
          }
          done(stage, close!(), false);
          await current.save('media');
          await options.onPhase?.(stage);
          fault?.after(stage);
        },
      });
      for (const s of result.stages.filter((x) => x.cached)) done(s.stage, none, true);
      report.warnings = result.warnings;
      result.warnings.forEach((w) => log('WARNING', w));
      if (result.status !== 'SUCCESS') {
        const failed = [...result.checks.narrated, ...result.checks.subtitled].filter((c) => !c.ok);
        return { code: EXIT.invalid, error: `checks failed: ${failed.map((c) => `${c.id} (${c.detail})`).join('; ')}` };
      }
    } finally {
      // Also after a failure: the engine has removed what is no longer true.
      if (!interrupted) await phase('save results', () => current.save('media'));
    }
    const verdict = readJsonFile(safeJoin(mediaDir, stem, MEDIA_FILES.report), 4 * 1024 * 1024) as { derivatives: unknown };
    await store.write(current.name('result.json'), `${JSON.stringify(resultOf(request, report, current.state.files, verdict.derivatives), null, 2)}\n`);
    return { code: EXIT.ok, error: null };
  }
}

/** What a later step may rely on: every file with its hash, and which derivative may be distributed. */
const resultOf = (request: JobRequest, report: JobReport, files: Record<string, FileEntry>, derivatives: unknown) => ({
  contract: RESULT_CONTRACT,
  status: 'SUCCESS',
  /** Only `production` may be published; that this version is approved is said by `distributionEnabled`. */
  lane: request.lane,
  requestId: request.requestId,
  renderId: request.renderId,
  contentId: request.contentId,
  locale: request.locale,
  sourceCommit: request.sourceCommit,
  imageCommit: report.imageCommit,
  finishedAt: new Date().toISOString(),
  derivatives,
  files: Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b))),
});

/** The checks run again on the files that are there. */
function forgetValidation(dir: string): void {
  const file = safeJoin(dir, 'reports', 'stages.json');
  if (!isRegularFile(file)) throw new RequestError('no-results', ['nothing to validate: send a "media" or "full" request first']);
  const state = readJsonFile(file, 4 * 1024 * 1024) as Record<string, unknown>;
  delete state.validate;
  writeJsonAtomic(file, state);
}
