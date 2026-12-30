import { GROWTH_CONFIG } from '../growth/config';
import { buildFeed, feedItemFromSocial } from '../growth/feed';
import type { PlatformMetadata } from '../growth/metadata';
import type { NextPlan } from '../growth/plan';
import { ruleViolations } from '../growth/rules';
import { parseContentRequest, planContent, socialMetaFor } from '../pipeline/content';
import type { PipelineDirs } from '../pipeline/dirs';
import { enqueueMany } from '../pipeline/enqueue';
import { isRegularFile, readJsonFile, safeJoin } from '../pipeline/fs';
import { loadHistory, PLATFORMS, platformState, type History } from '../pipeline/history';
import { sha256 } from '../pipeline/storyOutputs';
import { archiveItem, enqueue, waiting, type Area } from './archive';
import type { FileEntry, RunState } from './checkpoint';
import { LANES, RESULT_CONTRACT, isPermanent, mediaValidationPassed, type Lane } from './config';
import { CLEANUP, cleanup } from './cleanup';
import { installedIn } from './deploy';
import { SLOT_REQUEST } from './fault';
import type { BriefReport, Chosen } from './publish/briefs';
import type { PublishReport } from './publish/publisher';
import { ChangedError, type GoogleCloud, type RunJob } from './google';
import { requestForContent, runKey, stemOf, type JobRequest } from './request';
import { recentSlots, romeTime, TIME_ZONE, type Slot } from './schedule';
import { ABSENT, objectName, PreconditionError, StoreError, type ObjectStore } from './store';
import { readReports, summarize } from './summary';

/**
 * The two daily videos made on Cloud Run without anybody watching. A tick looks at what is there, does the next step of
 * each slot and ends: nothing waits, nothing is always on, a tick that is late or lost is made up by the next one.
 *
 * It decides nothing editorial. WHAT comes next is `catalog/next.json`, written by the growth engine: the same answer the
 * daily agent gets. It never writes queue, history, catalog or receipts, and never publishes: a finished video is
 * described in a hand-off document, and `scheduled` / `published` are only read from the receipts of the repository.
 * From there on it is the business of the publisher (publish/publisher.ts).
 */
export const RUN_MODES = ['dry-run', 'shadow', 'production'] as const;
/**
 * dry-run: says what it would do · shadow: makes the videos, next to today's production and without touching it ·
 * production: the same, and the videos may be published. What is published, and by whom, is decided in publish/.
 */
export type RunMode = (typeof RUN_MODES)[number];
export const SLOT_CONTRACT = 'cloud-slot/1';
export const HANDOFF_CONTRACT = 'cloud-handoff/1';

export type SlotStatus = 'planned' | 'running' | 'rendered' | 'ready' | 'scheduled' | 'published' | 'failed' | 'missed';
/** Nothing more will happen by itself. */
const FINAL: readonly SlotStatus[] = ['published', 'failed', 'missed'];
const LIVE: readonly SlotStatus[] = ['planned', 'running', 'rendered', 'ready', 'scheduled', 'published'];
export type SlotRecord = {
  contract: typeof SLOT_CONTRACT;
  slot: string;
  mode: RunMode;
  publishAt: string;
  timeZone: typeof TIME_ZONE;
  status: SlotStatus;
  detail: string;
  /** Which decision of the growth engine this is: a new selection, or a video chosen before and not published yet. */
  chosenFrom: 'selection' | 'backlog' | null;
  content: Record<string, unknown> | null;
  renderId: string | null;
  requestId: string | null;
  sourceCommit: string | null;
  /** Folder of the results in the store. */
  results: string | null;
  /** Executions asked to Cloud Run. `name` null = asked, and the answer was lost. */
  executions: { name: string | null; askedAt: string }[];
  /** Attempts of the requests this one replaced: the limit of the worker is for the video, not for the request. */
  attemptsBefore?: number;
  history: { status: SlotStatus; at: string; detail: string }[];
};
type StoredFile = FileEntry & { object: string };
/** A finished video: what may be published, when, and with which words. */
export type Handoff = {
  contract: typeof HANDOFF_CONTRACT;
  mode: RunMode;
  /** True only in production: a test video is not for the public, whatever its checks say. */
  publishable: boolean;
  slot: string;
  publishAt: string;
  timeZone: typeof TIME_ZONE;
  renderId: string;
  requestId: string;
  imageCommit: string;
  video: StoredFile & { kind: 'narrated'; validation: string; distributionEnabled: boolean };
  cover: StoredFile | null;
  durationSeconds: number;
  platformMetadata: PlatformMetadata;
  contentType: string;
};
export const ORCHESTRATOR_LIMITS = {
  /** Executions of one slot: Cloud Run already repeats each one twice. */
  executions: 2,
  /** After a lost answer, how long to wait for a sign of the execution before asking for another one. */
  lostAnswerMs: 10 * 60_000,
  /** Days a slot is followed after its date (receipts arrive later). */
  days: 3,
  /** vCPU seconds in a month, all lanes: about twice the plan of two videos a day. Reached = nothing new starts. */
  monthlyVcpuSeconds: 60_000,
} as const;

export type OrchestratorOptions = {
  mode: RunMode;
  /** State of the repository as it is on `main`, on top of the code and data of the installed image. */
  dirs: PipelineDirs;
  /** Commit of that code and data. */
  commit: string;
  store: ObjectStore;
  google: Pick<GoogleCloud, 'job' | 'start' | 'execution' | 'cloud'>;
  log: (line: string) => void;
  now?: () => Date;
  archive?: boolean;
  /** Asks for the pictures that are made outside the engine. They travel through the archive: without it nothing is asked. */
  briefs?: { tick(chosen: readonly Chosen[], history: History, now: Date): Promise<BriefReport> };
  /** Goes on with what is ready. Without it nothing is published. */
  publisher?: { tick(slots: readonly Slot[], history: History, now: Date): Promise<PublishReport> };
  monthlyVcpuSeconds?: number;
};
export type TickReport = { mode: RunMode; at: string; rome: string; slots: { slot: string; status: SlotStatus | 'waiting' | 'would-start'; renderId: string | null; detail: string }[]; alerts: string[]; briefs: string[]; publishing: PublishReport | null; archive: string | null; cleanup: string | null };

type Choice = { kind: 'content'; from: 'selection' | 'backlog'; content: Record<string, unknown>; renderId: string } | { kind: 'wait' | 'blocked'; reason: string };
/** Everything that is not production stays in the test lane and in the test folder of the archive. */
export const laneOf = (mode: RunMode): Lane => (mode === 'production' ? 'production' : 'shadow');
export const areaOf = (mode: RunMode): Area => (mode === 'production' ? 'production' : 'test');
export const recordName = (mode: RunMode, id: string) => objectName(`orchestration/${mode}/${id}.json`);
/** Sorts slots by time: morning before evening. */
const orderOf = (slot: string) => `${slot.slice(0, 10)}${slot.includes('morning') ? 0 : 1}`;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

/** What the growth engine says to make now. A video already chosen comes first, exactly as for the daily agent. */
export async function choose(dirs: PipelineDirs, history: History, now: Date): Promise<Choice> {
  const plan = readJsonFile(safeJoin(dirs.catalog, 'next.json'), 4 * 1024 * 1024) as NextPlan;
  if (plan.status === 'blocked') return { kind: 'blocked', reason: `the growth engine has no valid content: ${plan.reason ?? 'no reason given'}` };
  if (plan.status === 'backlog') {
    const { unpublished, inProgress } = plan.backlog;
    const first = unpublished[0]?.renderId ?? inProgress[0]?.id;
    if (!first) return { kind: 'wait', reason: 'backlog without a video' };
    const file = /\.json$/.test(first) ? first : history.records[first]?.sourceFile;
    const where = file && [dirs.rendered, dirs.queue].map((d) => safeJoin(d, file)).find((f) => isRegularFile(f));
    if (!where) return { kind: 'wait', reason: `the content file of ${first} is not here yet` };
    const parsed = parseContentRequest(readJsonFile(where));
    if (!parsed.ok) return { kind: 'blocked', reason: `${file}: ${parsed.errors.join('; ')}` };
    const content = readJsonFile(where) as Record<string, unknown>;
    // Already accepted by the checks of its own pull request; the rules look at videos that come after it.
    return { kind: 'content', from: 'backlog', content, renderId: (await planContent(dirs, parsed.request)).renderId };
  }
  if (!plan.request) return { kind: 'blocked', reason: 'catalog/next.json has no request' };
  // The same checks as a pull request of the daily agent: schema, data, duplicates, editorial rules.
  const [result] = await enqueueMany(dirs, [plan.request], { dryRun: true, now: () => now.toISOString() });
  if (!result.ok) return { kind: 'blocked', reason: `the selected content is refused: ${result.errors.join('; ')}` };
  const at = now.toISOString();
  const broken = ruleViolations(feedItemFromSocial(result.renderId, result.plan.contentId, socialMetaFor(result.plan), at), buildFeed(history, at), GROWTH_CONFIG);
  if (broken.length) return { kind: 'blocked', reason: `editorial rules: ${broken.map((v) => v.code).join(', ')}` };
  return { kind: 'content', from: 'selection', content: result.entry, renderId: result.renderId };
}

export class Orchestrator {
  private readonly now: () => Date;
  private history: History;
  private job: RunJob | null = null;
  private readonly alerts: string[] = [];
  constructor(private readonly o: OrchestratorOptions) {
    this.now = o.now ?? (() => new Date());
    this.history = loadHistory(o.dirs);
  }

  async tick(): Promise<TickReport> {
    const now = this.now();
    const { mode, google, store, log } = this.o;
    const rome = romeTime(now);
    const report: TickReport = { mode, at: now.toISOString(), rome: `${rome.date} ${rome.time}`, slots: [], alerts: this.alerts, briefs: [], publishing: null, archive: null, cleanup: null };
    this.job = await google.job(google.cloud.job);
    if (!this.job) throw new Error(`there is no Cloud Run job ${google.cloud.job}`);
    const { commit } = installedIn(this.job);
    // The contract of every request: it is written with the data and code that will carry it out.
    if (commit !== this.o.commit) throw new Error(`the installed image is of commit ${commit ?? 'unknown'}, this checkout is ${this.o.commit}: requests must be written from the installed commit (cloud/infra/at-installed.sh)`);

    const names = (await store.list(`orchestration/${mode}/`)).map((x) => x.name);
    const slots = recentSlots(now, ORCHESTRATOR_LIMITS.days);
    const records = new Map<string, { record: SlotRecord; generation: string }>();
    for (const slot of slots) {
      const name = recordName(mode, slot.id);
      const saved = names.includes(name) ? await store.read(name) : null;
      if (saved) records.set(slot.id, { record: JSON.parse(saved.text) as SlotRecord, generation: saved.generation });
    }
    const oldest = names.map((n) => orderOf(n.split('/').at(-1)!)).sort()[0];
    for (const slot of slots) {
      const saved = records.get(slot.id);
      if (!saved && now < slot.from) continue;
      // Over and never seen: missed, also days later when GitHub was silent. Before the first record this was not switched on.
      if (!saved && now > slot.lastStart && (!oldest || orderOf(slot.id) < oldest)) continue;
      try {
        const others = [...records].filter(([id, r]) => id !== slot.id && LIVE.includes(r.record.status)).map(([id, r]) => ({ id, renderId: r.record.renderId }));
        const line = await this.advance(slot, saved ?? null, others, (r) => records.set(slot.id, { record: r, generation: '' }));
        if (line) report.slots.push({ slot: slot.id, ...line });
      } catch (err) {
        if (err instanceof PreconditionError) log(`${slot.id}: another run is taking care of it`);
        else {
          this.alerts.push(`${slot.id}: ${message(err)}`);
          report.slots.push({ slot: slot.id, status: records.get(slot.id)?.record.status ?? 'waiting', renderId: null, detail: message(err) });
        }
      }
    }
    if (this.o.briefs && this.o.archive && mode !== 'dry-run') {
      const chosen = slots.flatMap((slot): Chosen[] => {
        const r = records.get(slot.id)?.record;
        return r?.content && r.renderId && !['failed', 'missed'].includes(r.status) ? [{ slot, content: r.content, renderId: r.renderId }] : [];
      });
      const made = await this.o.briefs.tick(chosen, this.history, now).catch((err): BriefReport => ({ made: [], alerts: [`briefs: ${message(err)}`] }));
      report.briefs = made.made;
      this.alerts.push(...made.alerts);
    }
    if (this.o.publisher && mode !== 'dry-run')
      report.publishing = await this.o.publisher.tick(slots, this.history, now).then(
        (r) => (this.alerts.push(...r.alerts), r),
        (err) => (this.alerts.push(`publishing: ${message(err)}`), null),
      );
    if (this.o.archive && mode !== 'dry-run') report.archive = await this.archive(now).catch((err) => (this.alerts.push(`archive: ${message(err)}`), message(err)));
    // Between the two videos, never next to one. Only when there is an archive: what is not in Drive is not deleted.
    if (this.o.archive && mode !== 'dry-run' && !(rome.time < '09:00' || (rome.time >= '16:00' && rome.time < '20:00')))
      report.cleanup = await cleanup({ store, history: this.history, now, log }).then(
        ({ deleted, kept, recent }) => `${deleted.length} deleted, ${kept.length} older than ${CLEANUP.afterDays} days kept${kept.length ? ` (${kept[0].folder}: ${kept[0].why})` : ''}, ${recent} recent`,
        (err) => (this.alerts.push(`cleanup: ${message(err)}`), message(err)),
      );
    return report;
  }

  // --- one slot -------------------------------------------------------------------
  private async advance(slot: Slot, saved: { record: SlotRecord; generation: string } | null, others: { id: string; renderId: string | null }[], keep: (r: SlotRecord) => void): Promise<Omit<TickReport['slots'][number], 'slot'> | null> {
    const { mode, dirs, store, log } = this.o;
    const now = this.now();
    if (saved && FINAL.includes(saved.record.status)) return null;
    let generation = saved?.generation ?? ABSENT;
    let record: SlotRecord = saved?.record ?? { contract: SLOT_CONTRACT, slot: slot.id, mode, publishAt: slot.publish.toISOString(), timeZone: TIME_ZONE, status: 'planned', detail: '', chosenFrom: null, content: null, renderId: null, requestId: null, sourceCommit: null, results: null, executions: [], history: [] };
    const line = () => ({ status: record.status, renderId: record.renderId, detail: record.detail });
    const save = async (status: SlotStatus, detail: string, change: Partial<SlotRecord> = {}) => {
      const at = this.now().toISOString();
      record = { ...record, ...change, status, detail, history: status === record.history.at(-1)?.status ? record.history : [...record.history, { status, at, detail }] };
      generation = await store.write(recordName(mode, slot.id), `${JSON.stringify(record, null, 2)}\n`, generation);
      keep(record);
      log(`${slot.id}: ${status} · ${detail}`);
      if (status === 'failed' || status === 'missed') this.alerts.push(`${slot.id}: ${status}, ${detail}`);
    };

    // 1. Which video. Chosen once: from here on the slot never changes its content.
    if (!saved) {
      const choice = now > slot.lastStart ? { kind: 'wait' as const, reason: 'nothing could be started in time' } : await choose(dirs, this.history, now);
      const twice = choice.kind === 'content' && others.find((x) => x.renderId === choice.renderId);
      const why = choice.kind !== 'content' ? choice.reason : twice ? `${choice.renderId} is already the video of ${twice.id}: waiting for the next selection` : null;
      if (choice.kind !== 'content' || why) {
        if (mode === 'dry-run') return { status: 'waiting', renderId: null, detail: why! };
        if (now <= slot.lastStart) {
          if (choice.kind === 'blocked') this.alerts.push(`${slot.id}: ${why}`);
          return { status: 'waiting', renderId: null, detail: why! };
        }
        await save('missed', why!);
        return line();
      }
      const request = await this.request(slot, choice.content);
      if (mode === 'dry-run') return { status: 'would-start', renderId: request.renderId, detail: `${choice.from}: ${request.requestId} on ${this.o.commit.slice(0, 12)}, to publish at ${slot.publish.toISOString()}` };
      await this.writeRequest(request);
      await save('planned', `${choice.from}: ${request.renderId}`, { chosenFrom: choice.from, content: choice.content, ...identity(request) });
    }

    // 2. Is it made? The results say so, whoever made them.
    if (record.status === 'planned' || record.status === 'running') {
      const found = await store.read(objectName(`${record.results}/result.json`));
      if (found) await save('rendered', 'the worker has finished and all its checks passed');
      else {
        await this.run(slot, record, save);
        if ((record as SlotRecord).status !== 'rendered') return line();
      }
    }
    // 3. Is everything really there? Then it can be handed over.
    if (record.status === 'rendered') {
      const handoff = await this.verify(record);
      await store.write(objectName(`handoff/${mode}/${slot.id}.json`), `${JSON.stringify(handoff.document, null, 2)}\n`);
      if (this.o.archive) for (const item of handoff.archive) await enqueue(store, item);
      await save('ready', `${Object.keys(handoff.files).length} files verified`);
    }
    // 4. What the receipts say. Written by the publishing side, only read here.
    const now4 = this.history.records[record.renderId!];
    if (now4 && (record.status === 'ready' || record.status === 'scheduled')) {
      const states = PLATFORMS.map((p) => platformState(now4, p));
      const count = (s: string) => states.filter((x) => x === s).length;
      if (count('published') === PLATFORMS.length) await save('published', 'on all platforms, from the receipts');
      else if (count('scheduled') + count('published') > 0 && record.status === 'ready') await save('scheduled', `${count('scheduled')} scheduled, ${count('published')} published, from the receipts`);
      if (this.o.archive && count('scheduled') + count('published') === PLATFORMS.length) await this.archiveReceipts(slot, record.renderId!);
    }
    return line();
  }

  private async run(slot: Slot, record: SlotRecord, save: (status: SlotStatus, detail: string, change?: Partial<SlotRecord>) => Promise<void>): Promise<void> {
    const { store, google } = this.o;
    const now = this.now();
    if (record.executions.some((e) => !e.name)) {
      // The answer was lost, but the worker writes a report as soon as it starts, with the name of its execution.
      const found = await this.startedFor(record);
      if (found.length) {
        const executions = record.executions.map((e) => (e.name ? e : { ...e, name: found.shift() ?? null }));
        await save('running', 'execution found by its report', { executions });
        record = { ...record, executions };
      }
    }
    const last = record.executions.at(-1);
    let state: RunState | null = null;
    if (last) {
      const saved = await store.read(objectName(`${record.results}/state.json`));
      state = saved ? (JSON.parse(saved.text) as RunState) : null;
      const outcome = state?.last?.requestId === record.requestId ? state!.last : null;
      // What can not change is final at once; the attempts of Cloud Run that follow only repeat the answer.
      if (outcome && isPermanent(outcome.exitCode)) return save('failed', `exit ${outcome.exitCode}: ${outcome.error}`);
      // All of them, not only the last: after a lost answer an earlier one may be the one at work.
      for (const { name } of record.executions) {
        const execution = name && (await google.execution(google.cloud.job, name));
        if (execution && !execution.completionTime) return now > slot.publish ? save('missed', `${name} is still running after the hour of publication`) : save('running', name);
      }
      if (!last.name && now.getTime() - Date.parse(last.askedAt) < ORCHESTRATOR_LIMITS.lostAnswerMs) return save('running', 'waiting for a sign of the execution');
      const why = outcome?.error ?? 'no outcome was written';
      if (record.executions.length >= ORCHESTRATOR_LIMITS.executions) return save('failed', `${record.executions.length} executions without a result: ${why}`);
      if (now > slot.lastStart) return save('failed', `too late for another execution: ${why}`);
      this.o.log(`${slot.id}: ${last.name ?? 'the execution without a name'} left no result (${why}): one more, from the last finished stage`);
    } else if (now > slot.lastStart) return save('missed', 'nothing could be started in time');

    const limit = this.o.monthlyVcpuSeconds ?? ORCHESTRATOR_LIMITS.monthlyVcpuSeconds;
    const used = await usedThisMonth(this.o.store, now);
    if (used >= limit) throw new Error(`${used} vCPU seconds used this month, the limit is ${limit}: nothing starts until it is raised (SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS)`);
    // A new image since the request was written: same content, written again with the data it holds now.
    let requestId = record.requestId!;
    let attemptsBefore = record.attemptsBefore ?? 0;
    if (record.sourceCommit !== this.o.commit) {
      const request = await this.request(slot, record.content!);
      await this.writeRequest(request);
      attemptsBefore = Math.max(attemptsBefore, state?.attempts[requestId] ?? 0);
      requestId = request.requestId;
      await save(record.status, `request written again for commit ${this.o.commit.slice(0, 12)}`, { ...identity(request), attemptsBefore });
      if (await store.read(objectName(`${request.lane}/renders/${stemOf(request)}/${runKey(request)}/result.json`))) return save('rendered', 'already made');
    }
    // Written down before asking: if the answer is lost, the next tick knows that something may be running.
    const askedAt = now.toISOString();
    const before = record.executions;
    await save('running', 'asking Cloud Run', { executions: [...before, { name: null, askedAt }] });
    try {
      const name = await google.start(this.job!, { args: ['run', '--request', requestId, ...(attemptsBefore ? ['--attempts-before', String(attemptsBefore)] : [])] });
      await save('running', name, { executions: [...before, { name, askedAt }] });
    } catch (err) {
      // Refused: surely nothing is running. Anything else could have started, and stays written as such.
      if (err instanceof ChangedError || (err instanceof StoreError && !err.temporary)) await save('planned', message(err), { executions: before });
      if (!(err instanceof ChangedError)) throw err;
    }
  }

  /** Executions that have begun to work on this request and are not written in the record yet, oldest first. */
  private async startedFor({ requestId, executions }: SlotRecord): Promise<string[]> {
    const days = new Set([executions[0].askedAt.slice(0, 10), this.now().toISOString().slice(0, 10)]);
    const found = (await Promise.all([...days].map((d) => this.o.store.list(`${laneOf(this.o.mode)}/executions/${d}/${requestId}.`)))).flat().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const names = found.map((o) => /\.([a-z0-9-]+)\.\d+\.json$/.exec(o.name)?.[1]).filter((n): n is string => Boolean(n));
    return [...new Set(names)].filter((n) => !executions.some((e) => e.name === n));
  }

  private request(slot: Slot, content: Record<string, unknown>): Promise<JobRequest> {
    return requestForContent(this.o.dirs, content, { mode: 'full', lane: laneOf(this.o.mode), correlationId: `${SLOT_REQUEST}${slot.id}`, sourceCommit: this.o.commit, now: this.now().toISOString() });
  }
  private async writeRequest(request: JobRequest): Promise<void> {
    await this.o.store.write(objectName(`requests/${request.requestId}.json`), `${JSON.stringify(request, null, 2)}\n`);
  }

  private verify(record: SlotRecord) {
    const { store, dirs, mode } = this.o;
    return verifyResult({ store, dirs, mode, lane: laneOf(mode), record, now: this.now() });
  }

  // --- archive --------------------------------------------------------------------
  private async archiveReceipts(slot: Slot, renderId: string): Promise<void> {
    const { platforms } = this.history.records[renderId];
    const body = `${JSON.stringify({ renderId, platforms }, null, 2)}\n`;
    const digest = sha256(body);
    const name = `archive/files/${digest}.json`;
    const item = archiveItem({ kind: 'receipts', area: areaOf(this.o.mode), subject: renderId, date: slot.date, source: name, sha256: digest, bytes: Buffer.byteLength(body), now: this.now() });
    if (await this.o.store.read(objectName(`archive/done/${item.id}.json`))) return;
    await this.o.store.write(name, body);
    await enqueue(this.o.store, item);
  }

  /** Starts the archive job when something waits. It is apart from the videos: what happens there never touches a slot. */
  private async archive(now: Date): Promise<string> {
    const { google, store } = this.o;
    const left = await waiting(store, now);
    // Once a day is enough (the run of 09:41, even if it is late): the files are still in the store.
    const { time } = romeTime(now);
    if (left.stuck.length && time >= '09:00' && time < '16:00') this.alerts.push(`archive: ${left.stuck.length} files given up after many attempts, the first: ${left.stuck[0].name} (${left.stuck[0].lastError})`);
    if (!left.due) return left.total ? `${left.total} waiting, none due now` : 'nothing to do';
    const job = await google.job(google.cloud.archiveJob, { mayBeHidden: true });
    if (!job) return `${left.due} to do, but there is no job ${google.cloud.archiveJob}, or no role on it (infra/setup-automation.sh)`;
    const last = job.latestCreatedExecution as { createTime?: string; completionTime?: string } | undefined;
    if (last?.createTime && (!last.completionTime || (!left.urgent && now.getTime() - Date.parse(last.createTime) < 30 * 60_000))) return `${left.due} to do, an archive run is recent`;
    return `${left.due} to do: ${await google.start(job)}`;
  }
}

const identity = (request: JobRequest): Pick<SlotRecord, 'requestId' | 'renderId' | 'sourceCommit' | 'results'> => ({
  requestId: request.requestId,
  renderId: request.renderId,
  sourceCommit: request.sourceCommit,
  results: `${request.lane}/renders/${stemOf(request)}/${runKey(request)}`,
});

/** `run`: an end-to-end test (e2e/run.ts), with its own lane and its own folder in Drive. */
export type ToVerify = { store: ObjectStore; dirs: PipelineDirs; mode: RunMode; lane: Lane; record: Pick<SlotRecord, 'slot' | 'publishAt' | 'timeZone' | 'results' | 'renderId' | 'requestId' | 'content'>; run?: string; now: Date };
/** Every file of the result is in the store with the size and hash it should have. */
export async function verifyResult({ store, dirs, mode, lane, record, run, now }: ToVerify) {
  const result = JSON.parse((await store.read(objectName(`${record.results}/result.json`)))!.text) as { contract: string; status: string; renderId: string; lane: string; imageCommit: string; files: Record<string, FileEntry>; derivatives: Record<string, { file: string; sha256: string; status: string; distributionEnabled: boolean } | null> };
  if (result.contract !== RESULT_CONTRACT || result.status !== 'SUCCESS' || result.renderId !== record.renderId || result.lane !== lane) throw new Error(`${record.results}/result.json is not the result of ${record.renderId}`);
  const there = new Map((await store.list(`${record.results}/`)).map((x) => [x.name, x]));
  const wrong = Object.entries(result.files).filter(([rel, f]) => {
    const x = there.get(`${record.results}/${rel}`);
    return !x || x.bytes !== f.bytes || (x.sha256 !== null && x.sha256 !== f.sha256);
  });
  if (wrong.length) throw new Error(`missing or different in the store: ${wrong.map(([rel]) => rel).join(', ')}`);
  const { narrated, subtitled } = result.derivatives;
  const at = (d: { file: string }) => `media/${d.file}`;
  if (!narrated || result.files[at(narrated)]?.sha256 !== narrated.sha256) throw new Error('the video with voice is not among the results');
  if (subtitled && mediaValidationPassed(subtitled.status) && result.files[at(subtitled)]?.sha256 !== subtitled.sha256) throw new Error('the validated video with subtitles is not among the results');
  const parsed = parseContentRequest(record.content);
  if (!parsed.ok) throw new Error(parsed.errors.join('; '));
  const plan = await planContent(dirs, parsed.request);
  const { platformMetadata, contentType } = socialMetaFor(plan);
  const cover = Object.keys(result.files).find((f) => f.endsWith('.cover.png'));
  const ref = (rel: string) => ({ object: `${record.results}/${rel}`, ...result.files[rel] });
  const area = areaOf(mode);
  const date = record.slot.slice(0, 10);
  const item = (kind: 'video' | 'subtitled' | 'engineCover', rel: string) => archiveItem({ kind, area, run, subject: record.renderId!, date, source: `${record.results}/${rel}`, sha256: result.files[rel].sha256, bytes: result.files[rel].bytes, now });
  return {
    files: result.files,
    derivatives: result.derivatives,
    plan,
    archive: [item('video', at(narrated)), ...(subtitled && mediaValidationPassed(subtitled.status) ? [item('subtitled', at(subtitled))] : []), ...(cover ? [item('engineCover', cover)] : [])],
    document: <Handoff>{
      contract: HANDOFF_CONTRACT,
      mode,
      publishable: mode === 'production',
      slot: record.slot,
      publishAt: record.publishAt,
      timeZone: record.timeZone,
      renderId: record.renderId,
      requestId: record.requestId,
      imageCommit: result.imageCommit,
      video: { ...ref(at(narrated)), kind: 'narrated', validation: narrated.status, distributionEnabled: narrated.distributionEnabled },
      cover: cover ? ref(cover) : null,
      durationSeconds: plan.resolved.durationSeconds,
      platformMetadata,
      contentType,
    },
  };
}

/** vCPU seconds of all lanes: the tests count too. */
export async function usedThisMonth(store: ObjectStore, now: Date): Promise<number> {
  const month = now.toISOString().slice(0, 7);
  let used = 0;
  for (const lane of LANES) used += summarize(await readReports(store, lane, `${month}-`)).billable.vcpuSeconds;
  return used;
}
