import { PLATFORMS, platformState, type History } from '../../pipeline/history';
import { sha256 } from '../../pipeline/storyOutputs';
import type { ArchiveReport, Waiting } from '../archive';
import { LIMITS, mediaValidationPassed } from '../config';
import type { BatchLine } from '../batch';
import type { RunJob } from '../google';
import type { JobReport } from '../job';
import type { Handoff, RunMode, SlotRecord, TickReport } from '../orchestrate';
import type { PublisherName, PublishingState } from '../publish/publisher';
import { BATCH, romeInstant, type Slot } from '../schedule';
import type { WorkflowRun } from './github';

/**
 * What is wrong, worked out from facts already collected: no request leaves from here, the same facts always give the same
 * findings. `automatic` = the next runs repair it without anybody; `person` = nothing more will happen by itself.
 */
export type Severity = 'notice' | 'warning' | 'critical';
export type Finding = {
  code: string;
  subject: string;
  severity: Severity;
  recovery: 'automatic' | 'person';
  cause: string;
  action: string;
  /** It happened and can't be undone: said once, never repeated. */
  once?: true;
};
/** Limits of the monitor. They only warn: nothing here stops a video or changes its quality, its hour or its networks. */
export const MONITOR = {
  /** US dollars a month at list price (SOCIAL_CLOUD_MONTHLY_BUDGET_USD). */
  budgetUsd: 3,
  /** Size of the bucket (SOCIAL_CLOUD_MAX_BUCKET_GIB): about four times a normal month. */
  bucketGib: 10,
  /** Share of a limit from which it is said. */
  nearly: 0.8,
  /** Longest normal pause between two runs is the night, 8 hours. */
  idleHours: 14,
  /** After the hour of publication, for the confirmations of "published". */
  confirmHours: 48,
  /** Before the hour of publication: by then the posts are normally in the planner. */
  scheduledMinutes: 20,
  archiveHours: 24,
  backlogVideos: 4,
  /** Runs of one request that all failed on the same day. */
  sameRequest: 4,
} as const;

export type SlotFacts = { slot: Slot; record: SlotRecord | null; handoff: Handoff | null; publishing: PublishingState | null };
export type Usage = { vcpuSeconds: number; vcpuLimit: number; projectedUsd: number; budgetUsd: number; bucketGib: number; bucketLimitGib: number };
export type Facts = {
  now: Date;
  mode: RunMode;
  publisher: PublisherName;
  archiveOn: boolean;
  slots: SlotFacts[];
  /** Days made as a batch. */
  batches?: BatchLine[];
  history: History;
  /** Null = the tick itself broke, for `tickError`. */
  tick: Pick<TickReport, 'alerts' | 'publishing'> | null;
  tickError: string | null;
  lastTickAt: string | null;
  /** Null = not there. A job that could not be read is not in the list. */
  /** `ofTest`: its last execution was started by an end-to-end test, which says by itself how it went. */
  jobs: { name: string; job: RunJob | null; ofTest?: boolean }[];
  archive: Waiting;
  archiveReport: ArchiveReport | null;
  reportsToday: JobReport[];
  runsPerDay: number;
  backlog: number;
  usage: Usage | null;
  /** Bytes of the bucket a week ago. */
  bucketGibBefore: number | null;
  drive: { usedBytes: number; limitBytes: number | null } | null;
  workflows: WorkflowRun[];
  workflowsError: string | null;
};

const HOUR = 3_600_000;
const pct = (n: number) => `${Math.round(n * 100)}%`;
const AUTOMATIC = 'nothing: the next runs try again';

export function findings(f: Facts): Finding[] {
  const out: Finding[] = [];
  const add = (code: string, subject: string, severity: Severity, recovery: Finding['recovery'], cause: string, action: string, once?: true) =>
    // Outside production nobody is waiting for the video.
    void out.push({ code, subject, severity: severity === 'critical' && f.mode !== 'production' ? 'warning' : severity, recovery, cause: cause.slice(0, 600), action, ...(once && { once }) });
  const now = f.now.getTime();

  if (f.tickError) add('orchestrator-failed', 'tick', 'critical', 'person', f.tickError, 'read the log of the run; no video was looked at. If it says "installed image", run the workflow "Social cloud deploy"');
  if (f.lastTickAt && now - Date.parse(f.lastTickAt) > MONITOR.idleHours * HOUR)
    add('orchestrator-idle', f.lastTickAt.slice(0, 10), 'critical', 'person', `no run between ${f.lastTickAt} and now`, 'look whether GitHub disabled the schedule or was down; slots of those hours are lost', true);

  for (const s of f.slots) slot(s);
  duplicates();
  for (const b of f.batches ?? []) batch(b);

  for (const { name, job, ofTest } of f.jobs) {
    if (!job) {
      if (f.archiveOn || !name.includes('archive')) add('job-missing', name, 'critical', 'person', `there is no Cloud Run job ${name}, or no role on it`, 'infra/setup.sh or infra/setup-automation.sh');
      continue;
    }
    const last = job.latestCreatedExecution as { name?: string; completionStatus?: string } | undefined;
    // A slot that failed has already said it.
    if (last?.completionStatus === 'EXECUTION_FAILED' && !ofTest && !(!name.includes('archive') && out.some((x) => x.code === 'render-failed' || x.code === 'video-not-valid'))) add('execution-failed', name, 'warning', 'automatic', `the last execution of ${name} failed (${last.name?.split('/').at(-1) ?? 'no name'})`, AUTOMATIC);
  }
  archive();
  limits();

  for (const w of f.workflows) if (w.conclusion !== 'success') add('workflow-failed', w.workflow, 'warning', 'person', `the last run of ${w.workflow} on main ended with "${w.conclusion}" on ${w.at}`, `open ${w.url} and run it again when the cause is gone`);
  if (f.workflowsError) add('workflows-unknown', 'github', 'notice', 'automatic', `the state of the workflows can't be read: ${f.workflowsError}`, AUTOMATIC);
  others();
  return out;

  // ----------------------------------------------------------------------------------
  function slot({ slot: { id, publish, lastStart }, record, handoff, publishing }: SlotFacts): void {
    if (!record) return;
    if (record.status === 'missed') return add('slot-missed', id, 'critical', 'person', record.detail, 'nothing goes out late by itself. The content is chosen again for the next slot', true);
    if (record.status === 'failed') {
      const invalid = /exit [345]\b/.test(record.detail);
      return add(invalid ? 'video-not-valid' : 'render-failed', id, 'critical', 'person', record.detail, invalid ? 'the checks refused the video or its data: correct the cause, never the check' : 'read the log of the last execution in Cloud Run', true);
    }
    if (record.status === 'planned' || record.status === 'running') {
      if (now > lastStart.getTime()) add('video-late', id, 'critical', 'automatic', `not ready at the last useful moment: ${record.detail}`, 'if it does not finish before the hour the slot is lost');
      else if (record.executions.length > 1) add('render-repeated', id, 'warning', 'automatic', `the first execution left no result: ${record.detail}`, AUTOMATIC);
      return;
    }
    if (handoff && !mediaValidationPassed(handoff.video.validation)) add('video-not-valid', id, 'critical', 'person', `the video is ${handoff.video.validation}`, 'it is not published; look at its validation report');
    if (handoff && !handoff.cover) add('cover-missing', id, 'warning', 'person', 'the video has no cover, not even the one of the engine', 'hand one in with "deliver", or choose a frame in Metricool');
    publication(id, publish, record, publishing);
  }

  function publication(id: string, publish: Date, record: SlotRecord, state: PublishingState | null): void {
    if (f.mode !== 'production') return;
    const states = f.history.records[record.renderId!];
    const unconfirmed = PLATFORMS.filter((p) => !states || platformState(states, p) !== 'published');
    if (!state) {
      if (f.publisher === 'off' || f.publisher === 'dry-run' || now < publish.getTime() - MONITOR.scheduledMinutes * 60_000) return;
      return add('not-scheduled', id, 'critical', 'person', 'the video is ready and no publisher took it', 'look at SOCIAL_CLOUD_PUBLISH_FROM; schedule it by hand only after reading the planner');
    }
    const two = state.alerted.filter((a) => a.startsWith('two-')).map((a) => a.slice(4));
    if (two.length) add('duplicate', id, 'critical', 'person', `the receipts and the planner name two different posts on ${two.join(', ')}`, 'look at the planner of Metricool and remove one of the two');
    // The hour is over and nobody wrote a receipt: from here the two cases look the same.
    if (state.status === 'missed' && state.publisher === 'connector' && state.manifest && !Object.keys(state.targets).length) return add('receipts-missing', id, 'critical', 'person', `${state.manifest} was handed over and no receipt came: not scheduled, or scheduled and not written down`, 'look at the planner. If the posts are there, run the publishing agent again: it only writes the receipts. If they are not, the slot is lost: nothing goes out late by itself');
    if (state.status === 'missed') return add('not-scheduled', id, 'critical', 'person', state.detail, 'decide in Metricool whether to publish it later: nothing does it by itself', true);
    if (state.status === 'attention') return add('publication-failed', id, 'critical', 'person', state.detail, 'look at the planner of Metricool for these networks; a post that is refused is not asked for again');
    if (state.status === 'withdrawn') return;
    const minutesLeft = (publish.getTime() - now) / 60_000;
    // The publisher says once, and early, that a person must free the slot (another post at that hour): it must not wait for the last minutes.
    const early = state.status === 'blocked' && state.alerted.includes(`blocked: ${state.detail}`.slice(0, 300));
    if ((state.status === 'open' || state.status === 'blocked') && (early || minutesLeft < MONITOR.scheduledMinutes)) return add('not-scheduled', id, 'critical', state.status === 'open' ? 'automatic' : 'person', `${state.status}: ${state.detail}`, state.status === 'open' ? AUTOMATIC : 'remove what blocks it, or let the slot go');
    if (state.status === 'scheduled' && -minutesLeft > MONITOR.confirmHours * 60 && unconfirmed.length) add('receipts-missing', id, 'warning', 'person', `scheduled, never confirmed as published: ${unconfirmed.join(', ')}`, 'the publishing agent writes the confirmations of the last three days; look at the planner if it can not');
    else if (state.publisher === 'metricool-api' && state.receipts.some((r) => f.tick?.publishing?.receiptsWaiting.includes(r)) && -minutesLeft > 12 * 60) add('receipts-missing', id, 'warning', 'person', 'the receipts are in the bucket and not in the repository', '"social:cloud:orchestrate -- receipts", then a pull request');
  }

  /** The day as a whole, once its last hour of preparation is over. The single contents have their own checks. */
  function batch(b: BatchLine): void {
    if (f.mode !== 'production' || now < romeInstant(b.date, BATCH.overdue).getTime()) return;
    const id = `${b.date}-batch`;
    const image = b.contents[`${b.date}-image`];
    const imageOver = now >= romeInstant(b.date, '14:00').getTime();
    if (imageOver && image !== 'scheduled' && image !== 'published') add('image-unverified', `${b.date}-image`, 'warning', 'person', 'the image post has no proof that it was in the planner', `look at the planner; if it is there, write publication/batch/${b.date}-image.json`, true);
    if (b.status === 'complete' || now >= romeInstant(b.date, '20:00').getTime()) return;
    const left = b.missing.filter((m) => !imageOver || !m.startsWith(`${b.date}-image`));
    if (b.outlook === 'blocked') add('batch-blocked', id, 'critical', 'person', `${b.status}: ${Object.entries(b.contents).filter(([, s]) => s === 'blocked').map(([s]) => s).join(', ') || 'see the file of the day'}`, 'open the file of the day in Google Drive, field "blocks"');
    else if (left.length) add('batch-late', id, 'warning', 'automatic', left.join('; '), 'the recovery agent does what is missing; without it, a person before each hour of publication');
  }

  function duplicates(): void {
    const seen = new Map<string, string>();
    for (const { slot: { id }, record } of f.slots) {
      if (!record?.renderId || record.status === 'failed' || record.status === 'missed') continue;
      const other = seen.get(record.renderId);
      if (other) add('duplicate', record.renderId, 'critical', 'person', `the same video is in ${other} and in ${id}`, 'remove one of the two in Metricool');
      else seen.set(record.renderId, id);
    }
  }

  function archive(): void {
    if (!f.archiveOn) return;
    const { stuck, oldest, total } = f.archive;
    const why = f.archiveReport?.needsPerson;
    if (why) add(/no space/i.test(why) ? 'drive-full' : /permission|connect/i.test(why) ? 'drive-permission' : 'drive-refused', 'drive', 'critical', 'person', why, /no space/i.test(why) ? 'free space in Google Drive; the files wait in the bucket and nothing is deleted' : 'connect Drive again (docs/SOCIAL_CLOUD.md › Archive on Google Drive); the files wait in the bucket');
    else if (stuck.length) add('archive-stuck', 'drive', 'warning', 'person', `${stuck.length} files given up, the first: ${stuck[0].name} (${stuck[0].lastError})`, 'the files are in the bucket; correct the cause and take their attempts back to 0');
    else if (oldest && now - Date.parse(oldest) > MONITOR.archiveHours * HOUR) add('archive-late', 'drive', 'warning', 'automatic', `${total} files wait, the oldest since ${oldest}`, AUTOMATIC);
    if (f.drive?.limitBytes && f.drive.usedBytes / f.drive.limitBytes > 0.9) add('drive-nearly-full', 'drive', 'warning', 'person', `Google Drive is ${pct(f.drive.usedBytes / f.drive.limitBytes)} full`, 'free space before the copies stop');
  }

  function limits(): void {
    if (f.backlog > MONITOR.backlogVideos) add('backlog', 'videos', 'warning', 'person', `${f.backlog} videos made and not published`, 'nothing new is chosen until they are out: look at why they are not');
    const failed = new Map<string, number>();
    for (const r of f.reportsToday) if (r.status !== 'SUCCESS') failed.set(r.requestId, (failed.get(r.requestId) ?? 0) + 1);
    for (const r of f.reportsToday) if (r.status === 'SUCCESS') failed.delete(r.requestId);
    for (const [request, n] of failed) if (n >= MONITOR.sameRequest) add('retry-loop', request, 'warning', 'automatic', `${n} runs of the same request failed today`, `it stops by itself after ${LIMITS.attempts}; read the error before asking for it again`);
    if (f.reportsToday.length >= f.runsPerDay * MONITOR.nearly) add('runs-limit', 'today', f.reportsToday.length >= f.runsPerDay ? 'critical' : 'warning', 'person', `${f.reportsToday.length} runs today, the limit is ${f.runsPerDay}`, 'find what repeats before raising SOCIAL_CLOUD_MAX_RUNS_PER_DAY: at the limit no video starts');
    const u = f.usage;
    if (!u) return;
    if (u.vcpuSeconds >= u.vcpuLimit * MONITOR.nearly) add('compute-limit', 'month', u.vcpuSeconds >= u.vcpuLimit ? 'critical' : 'warning', 'person', `${Math.round(u.vcpuSeconds)} vCPU seconds this month, ${pct(u.vcpuSeconds / u.vcpuLimit)} of the limit`, 'at the limit no new video starts: raise SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS, or find what repeats');
    if (u.projectedUsd >= u.budgetUsd * MONITOR.nearly) add('budget', 'month', 'warning', 'person', `about $${u.projectedUsd.toFixed(2)} at the end of the month at list price, the budget is $${u.budgetUsd}`, 'nothing is stopped by this. See the report of the month: "social:cloud -- report --month"');
    if (u.bucketGib >= u.bucketLimitGib * MONITOR.nearly) add('bucket-large', 'bucket', 'warning', 'person', `${u.bucketGib.toFixed(1)} GiB in the bucket, the limit for the warning is ${u.bucketLimitGib}`, 'look at what the cleanup keeps, and why ("social:cloud -- cleanup --dry-run")');
    else if (f.bucketGibBefore !== null && u.bucketGib > u.bucketLimitGib / 2 && u.bucketGib > f.bucketGibBefore * 1.5) add('bucket-grows', 'bucket', 'warning', 'person', `from ${f.bucketGibBefore.toFixed(1)} to ${u.bucketGib.toFixed(1)} GiB in a week`, 'look at what the cleanup keeps, and why');
  }

  /** What the orchestrator and the publisher said and no check above has already told. */
  function others(): void {
    if (f.tick?.publishing?.stopped) add('metricool-refused', 'metricool', 'critical', 'person', f.tick.publishing.stopped, 'renew the token or the plan of Metricool, or go back to SOCIAL_CLOUD_PUBLISH=connector for the next slots');
    const known = new Set(out.map((x) => x.subject));
    for (const text of f.tick?.alerts ?? []) {
      const [who] = text.split(': ');
      // Said by the publisher one time only: another trouble of the same slot must not hide it.
      const note = /: waits for |no artistic cover|does not show the cover/i.test(text);
      if ((known.has(who) && !note) || (who === 'archive' && known.has('drive')) || (f.tick?.publishing?.stopped && text.includes(f.tick.publishing.stopped))) continue;
      if (/does not show the cover/i.test(text)) {
        add('cover-missing', who, 'warning', 'person', text, 'look at the post in Metricool and add the cover before the hour', true);
        continue;
      }
      if (/no artistic cover/i.test(text)) {
        add('cover-missing', who, 'warning', 'person', text, 'look at the image agent: did it run, and could it save in Drive? The video goes out with the cover of the engine', true);
        continue;
      }
      // Only an error on the way is tried again by itself; what the publisher worked out needs a person.
      const metricool = /(^|: )publishing: /.test(text);
      // Without its numbers the same trouble is the same finding at every run.
      add(metricool ? 'metricool-error' : 'orchestrator-alert', sha256(text.replace(/\d+/g, '#')).slice(0, 10), 'warning', metricool ? 'automatic' : 'person', text, metricool ? 'look at the planner before doing anything by hand' : 'read the log of the run');
    }
  }
}
