import type { PipelineDirs } from '../../pipeline/dirs';
import { isRegularFile, readJsonFile, safeJoin } from '../../pipeline/fs';
import { loadHistory } from '../../pipeline/history';
import type { NextPlan } from '../../growth/plan';
import { enqueueDocument, waiting, type ArchiveReport } from '../archive';
import { LIMITS, testExecutionName } from '../config';
import { monthlyReport } from '../costs';
import type { GoogleCloud } from '../google';
import { areaOf, laneOf, ORCHESTRATOR_LIMITS, recordName, type Handoff, type RunMode, type SlotRecord, type TickReport } from '../orchestrate';
import { stateName, type PublisherName, type PublishingState } from '../publish/publisher';
import { batchLine, batchName, type BatchLine, type BatchState } from '../batch';
import { inBatch, romeTime, slotsAt, type BatchDays } from '../schedule';
import { ABSENT, objectName, PreconditionError, type ObjectStore } from '../store';
import { readReports } from '../summary';
import { findings, MONITOR, type Facts, type Finding, type SlotFacts, type Usage } from './checks';
import type { WorkflowRun } from './github';
import { advance, awaitingRepositoryState, keyOf, table, type Entry, type Notice } from './notices';

/**
 * Looks at everything after each run of the orchestrator, in the same job: no other machine, no other schedule, no agent.
 * It changes nothing but its own notes, in a folder the orchestrator may already write. Who watches the watcher, if GitHub
 * itself is silent, is Cloud Monitoring (infra/setup-alerts.sh).
 */
export const MONITOR_CONTRACT = 'social-monitor/1';
export const DAILY_CONTRACT = 'social-daily-report/1';
/** From this hour of Rome the day is summed up. If that run is lost, the first one after it does it. */
const DAY_ENDS = '21:00';
export type MonitorState = { contract: typeof MONITOR_CONTRACT; lastTickAt: string; summedUp: string | null; entries: Record<string, Entry>; resolvedToday: string[]; bucket: Record<string, number>; usage: (Usage & { at: string }) | null };
export const monitorName = (mode: RunMode) => objectName(`handoff/${mode}/monitor/state.json`);

export type MonitorOptions = {
  mode: RunMode;
  publisher: PublisherName;
  archive: boolean;
  dirs: PipelineDirs;
  store: ObjectStore;
  google: Pick<GoogleCloud, 'job' | 'cloud'>;
  /** Null = not inside GitHub. */
  workflows: (() => Promise<WorkflowRun[]>) | null;
  batch?: BatchDays;
  limits?: { monthlyVcpuSeconds?: number; budgetUsd?: number; bucketGib?: number; runsPerDay?: number };
  log: (line: string) => void;
  now?: () => Date;
};
export type Watch = { found: Finding[]; due: Notice[]; resolved: string[]; daily: Daily | null };
export type Daily = { contract: typeof DAILY_CONTRACT; date: string; mode: RunMode; /** Only of a day made as a batch. */ batch?: BatchLine; slots: { slot: string; video: string | null; made: string; published: string | null; networks: Record<string, string> }[]; open: Pick<Finding, 'code' | 'subject' | 'severity' | 'recovery' | 'cause' | 'action'>[]; resolved: string[]; archive: { waiting: number; stuck: number }; usage: Usage | null; notKnown: string[] };

const message = (err: unknown) => (err instanceof Error ? err.message : String(err));

export class Monitor {
  private readonly now: () => Date;
  constructor(private readonly o: MonitorOptions) {
    this.now = o.now ?? (() => new Date());
  }

  /** `error`: why the tick broke, when there is no report. */
  async run(tick: TickReport | null, error: string | null = null, repositoryPending = false): Promise<Watch> {
    const { mode, store, log } = this.o;
    const now = this.now();
    const saved = mode === 'dry-run' ? null : await store.read(monitorName(mode));
    const before = saved ? (JSON.parse(saved.text) as MonitorState) : null;
    const { date, time } = romeTime(now);
    // Reads every report of the month: twice a day is enough.
    const known = before?.usage;
    const usage = known && now.getTime() - Date.parse(known.at) < 10 * 3_600_000 && known.at.slice(0, 7) === now.toISOString().slice(0, 7) ? { ...known, ...this.limits() } : await this.usage(now);
    const bucket = Object.fromEntries(Object.entries({ ...before?.bucket, [date]: usage.bucketGib }).sort(([a], [b]) => a.localeCompare(b)).slice(-31));
    const facts = await this.facts(now, tick, error, before?.lastTickAt ?? null, usage, bucket);
    const found = findings(facts);
    // Nothing is remembered in a dry run, so nothing is repeated either: it is shown, and only a broken tick is told.
    if (mode === 'dry-run') return { found, due: advance({}, found.filter((x) => x.code === 'orchestrator-failed'), now).due, resolved: [], daily: null };

    const { entries, due, resolved } = advance(before?.entries ?? {}, found, now, repositoryPending ? awaitingRepositoryState : undefined);
    const day = time >= DAY_ENDS ? date : new Date(Date.parse(`${date}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    const resolvedToday = [...(before?.resolvedToday ?? []), ...resolved.filter((r) => !r.once).map(keyOf)].slice(-50);
    const sumUp = (before?.summedUp ?? (time >= DAY_ENDS ? '' : day)) < day;
    const daily = sumUp ? this.daily(day, facts, found, resolvedToday) : null;
    const state: MonitorState = { contract: MONITOR_CONTRACT, lastTickAt: now.toISOString(), summedUp: sumUp ? day : (before?.summedUp ?? day), entries, resolvedToday: sumUp ? [] : resolvedToday, bucket, usage };
    try {
      await store.write(monitorName(mode), `${JSON.stringify(state, null, 2)}\n`, saved?.generation ?? ABSENT);
    } catch (err) {
      if (!(err instanceof PreconditionError)) throw err;
      log('monitor: another run has just looked');
      return { found, due: [], resolved: [], daily: null };
    }
    if (daily && this.o.archive) await enqueueDocument(store, `${JSON.stringify(daily, null, 2)}\n`, { kind: 'report', area: areaOf(mode), subject: `${day}-day.summary`, date: day, now });
    return { found, due, resolved: resolved.filter((r) => !r.once).map(keyOf), daily };
  }

  private async usage(now: Date): Promise<Usage & { at: string }> {
    const { store, mode } = this.o;
    const month = await monthlyReport(store, laneOf(mode), now.toISOString().slice(0, 7), now);
    return {
      at: now.toISOString(),
      vcpuSeconds: month.cost.compute.vcpuSeconds,
      projectedUsd: month.cost.month.projectedListUsd,
      bucketGib: month.cost.storageNow.gib,
      ...this.limits(),
    };
  }
  private limits(): Pick<Usage, 'vcpuLimit' | 'budgetUsd' | 'bucketLimitGib'> {
    const { limits = {} } = this.o;
    return { vcpuLimit: limits.monthlyVcpuSeconds ?? ORCHESTRATOR_LIMITS.monthlyVcpuSeconds, budgetUsd: limits.budgetUsd ?? MONITOR.budgetUsd, bucketLimitGib: limits.bucketGib ?? MONITOR.bucketGib };
  }

  private async facts(now: Date, tick: TickReport | null, tickError: string | null, lastTickAt: string | null, usage: Usage, bucket: Record<string, number>): Promise<Facts> {
    const { mode, store, google, dirs, archive, publisher, limits = {} } = this.o;
    const read = async <T>(name: string): Promise<T | null> => {
      const found = await store.read(name);
      return found ? (JSON.parse(found.text) as T) : null;
    };
    const slots = await Promise.all(slotsAt(now, ORCHESTRATOR_LIMITS.days, this.o.batch).map(async (slot): Promise<SlotFacts> => {
      const record = await read<SlotRecord>(recordName(mode, slot.id));
      const made = record !== null && ['ready', 'scheduled', 'published'].includes(record.status);
      return { slot, record, handoff: made ? await read<Handoff>(objectName(`handoff/${mode}/${slot.id}.json`)) : null, publishing: made ? await read<PublishingState>(stateName(mode, slot.id)) : null };
    }));
    const days = [...new Set(slots.map((s) => s.slot.date))].filter((d) => inBatch(d, this.o.batch));
    const batches = (await Promise.all(days.map((d) => read<BatchState>(batchName(mode, d))))).flatMap((b): BatchLine[] => (b ? [batchLine(b.batch)] : []));
    const { cloud } = google;
    const jobs = (await Promise.all([cloud.job, cloud.archiveJob].map((name) => google.job(name, { mayBeHidden: true }).then(async (job) => {
      const execution = (job?.latestCreatedExecution as { name?: string } | undefined)?.name?.split('/').at(-1);
      return [{ name, job, ofTest: execution ? (await store.read(objectName(testExecutionName(execution)))) !== null : false }];
    }, () => [])))).flat();
    const last = archive ? (await store.list('archive/reports/')).map((o) => o.name).sort().at(-1) : undefined;
    const archiveReport = last ? await read<ArchiveReport>(last) : null;
    let workflowsError: string | null = null;
    const workflows = this.o.workflows ? await this.o.workflows().catch((err) => ((workflowsError = message(err)), [])) : [];
    const plan = safeJoin(dirs.catalog, 'next.json');
    const week = romeTime(new Date(now.getTime() - 7 * 86_400_000)).date;
    return {
      now, mode, publisher, archiveOn: archive, slots, batches, history: loadHistory(dirs), tick, tickError, lastTickAt, jobs,
      archive: archive ? await waiting(store, now) : { total: 0, due: 0, urgent: false, videos: false, stuck: [], oldest: null },
      archiveReport,
      reportsToday: await readReports(store, laneOf(mode), now.toISOString().slice(0, 10)),
      runsPerDay: limits.runsPerDay ?? LIMITS.runsPerDay,
      backlog: isRegularFile(plan) ? ((readJsonFile(plan, 4 * 1024 * 1024) as NextPlan).backlog?.unpublished.length ?? 0) : 0,
      usage, bucketGibBefore: bucket[week] ?? null, drive: archiveReport?.space ?? null, workflows, workflowsError,
    };
  }

  private daily(date: string, f: Facts, found: Finding[], resolved: string[]): Daily {
    return {
      contract: DAILY_CONTRACT, date, mode: this.o.mode,
      ...(f.batches?.some((b) => b.date === date) && { batch: f.batches.find((b) => b.date === date) }),
      slots: f.slots.filter((s) => s.slot.date === date).map(({ slot, record, publishing }) => ({ slot: slot.id, video: record?.renderId ?? null, made: record ? record.status : 'nothing', published: publishing?.status ?? null, networks: Object.fromEntries(Object.entries(publishing?.targets ?? {}).map(([n, t]) => [n, t.status])) })),
      open: found.map(({ code, subject, severity, recovery, cause, action }) => ({ code, subject, severity, recovery, cause, action })),
      resolved,
      archive: { waiting: f.archive.total, stuck: f.archive.stuck.length },
      usage: f.usage,
      notKnown: ['whether the ChatGPT automations are on or ran: only what they leave is seen', ...(f.batches?.some((b) => b.date === date) ? [] : ['the image post of the day: it leaves no receipt']), 'what Google really billed'],
    };
  }
}

/** For the page of the run. */
export function watchMarkdown(w: Watch): string[] {
  const { daily } = w;
  return [
    '', `**Monitor**: ${w.found.length ? `${w.found.length} open, ${w.due.length} told now` : 'nothing wrong'}${w.resolved.length ? `; no longer there: ${w.resolved.join(', ')}` : ''}`, '', ...table(w.found), '',
    ...(daily ? [`**${daily.date}**${daily.batch ? `: batch ${daily.batch.status}, ${daily.batch.outlook}, publication ${daily.batch.publication}` : ''}`, '', '| Slot | Video | Made | Published |', '| --- | --- | --- | --- |', ...daily.slots.map((s) => `| ${s.slot} | ${s.video ?? ''} | ${s.made} | ${s.published ?? ''} |`), '', daily.usage ? `Month: ${Math.round(daily.usage.vcpuSeconds)} vCPU seconds of ${daily.usage.vcpuLimit}, about $${daily.usage.projectedUsd.toFixed(2)} at list price by its end (an estimate, not a bill); bucket ${daily.usage.bucketGib.toFixed(2)} GiB; ${daily.archive.waiting} files wait for Drive`: '', ''] : []),
  ];
}
