import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { status } from '../cloud/deploy';
import { cloudFromEnv, GoogleCloud } from '../cloud/google';
import { lastRuns } from '../cloud/monitor/github';
import { Monitor, watchMarkdown, type Watch } from '../cloud/monitor/monitor';
import { annotation, awaitingRepositoryState, noticeText, type Notice } from '../cloud/monitor/notices';
import { Batches } from '../cloud/batch';
import { follow } from '../cloud/follow';
import { Orchestrator, OtherImageError, REPOSITORY, RUN_MODES, type RunMode, type TickReport } from '../cloud/orchestrate';
import { Briefs } from '../cloud/publish/briefs';
import { MetricoolApi } from '../cloud/publish/metricool';
import { exportReceipts, Publisher, PUBLISHERS, type PublisherName } from '../cloud/publish/publisher';
import { isDay, romeTime, type BatchDays } from '../cloud/schedule';
import { openStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { loadHistory } from '../pipeline/history';
import { ENGINE_DIR, REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, stringFlag } from './common';

const HELP = `
The two daily videos on Cloud Run (used by the workflow "Social cloud orchestrate"; docs/SOCIAL_CLOUD.md › Orchestration).

  npm run social:cloud:orchestrate -- <command>

  installed   commit of the installed image (the checkout must be on it: cloud/infra/at-installed.sh)
  tick        the next step of each slot: --mode ${RUN_MODES.join('|')} [--archive]
              dry-run writes and starts nothing. Again = goes on; nothing is done twice
  receipts    copies the receipts written by "metricool-api" that the repository does not have into
              publication/pending/ of this checkout, for a pull request

Environment: PROJECT (needed), REGION, JOB, BUCKET as in cloud/infra/settings.sh; SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS;
  SOCIAL_CLOUD_PUBLISH       ${PUBLISHERS.join(' | ')} (default off; docs/SOCIAL_CLOUD_PUBLISHING.md)
  SOCIAL_CLOUD_PUBLISH_FROM  first slot of the new publisher, for example 2027-01-15-morning
  SOCIAL_CLOUD_BRIEFS        on: asks for the covers and the image post of the day (docs/SOCIAL_CLOUD_AGENTS.md); needs --archive
  SOCIAL_CLOUD_BATCH_FROM    first day made as a daily batch, for example 2027-01-15 (empty = slot by slot, V2;
                             docs/SOCIAL_CLOUD_BATCH.md). The run then goes on until only others have something to do
  SOCIAL_CLOUD_BATCH_ONLY    a day to come, only with --mode shadow: rehearsal of that batch, now, nothing published
  SOCIAL_CLOUD_MONITOR       on: exit 1 only for what is new, worse or still open after a day (docs/SOCIAL_CLOUD_READINESS.md)
  SOCIAL_CLOUD_MONTHLY_BUDGET_USD, SOCIAL_CLOUD_MAX_BUCKET_GIB  limits of its warnings; they stop nothing
Exit 1 = something needs a person (a slot failed or was missed, nothing valid to make, a refusal).
`;
const SPEC: FlagSpec = { mode: 'string', archive: 'boolean', help: 'boolean' };

async function main(): Promise<void> {
  const [command = '', ...rest] = process.argv.slice(2);
  const { flags, errors } = parseArgs(command.startsWith('--') ? [command, ...rest] : rest, SPEC);
  if (flags.help || !command) return console.log(HELP);
  if (errors.length) fail(errors.join('\n  '), 2);
  const cloud = cloudFromEnv();
  const say = (line: string) => console.error(line);
  const google = new GoogleCloud(cloud, { log: say });
  if (command === 'installed') {
    const { commit } = await status({ google, store: null, log: say });
    if (!commit) fail('the installed job does not say its commit yet: run the workflow "Social cloud deploy" once');
    return console.log(commit);
  }
  const store = openStore(`gs://${process.env.BUCKET || `${cloud.project}-social-media`}`, { log: say });
  if (command === 'receipts') {
    const dirs = pipelineDirs();
    const written = await exportReceipts(store, 'production', loadHistory(dirs), dirs.publicationPending);
    return console.log(written.length ? written.join('\n') : 'nothing: the repository knows them all');
  }
  if (command !== 'tick') fail(`unknown command "${command}" (--help lists them)`, 2);
  const mode = stringFlag(flags, 'mode') as RunMode;
  if (!RUN_MODES.includes(mode)) fail(`--mode must be ${RUN_MODES.join(' | ')}`, 2);
  const limit = process.env.SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS;
  if (limit && !/^[1-9]\d{0,7}$/.test(limit)) fail('SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS must be a number', 2);
  const publisher = (process.env.SOCIAL_CLOUD_PUBLISH || 'off') as PublisherName;
  if (!PUBLISHERS.includes(publisher)) fail(`SOCIAL_CLOUD_PUBLISH must be ${PUBLISHERS.join(' | ')}`, 2);
  const dirs = pipelineDirs();
  const from = process.env.SOCIAL_CLOUD_PUBLISH_FROM || null;
  const amount = (key: string): number | undefined => {
    const value = process.env[key];
    if (value && !/^(?=.*[1-9])\d{1,5}(\.\d{1,2})?$/.test(value)) fail(`${key} must be a number greater than 0`, 2);
    return value ? Number(value) : undefined;
  };
  // A rehearsal is watched by who asked for it, and leaves no note for the days after.
  const watched = process.env.SOCIAL_CLOUD_MONITOR === 'on' && !process.env.SOCIAL_CLOUD_BATCH_ONLY;
  const budgetUsd = amount('SOCIAL_CLOUD_MONTHLY_BUDGET_USD');
  const bucketGib = amount('SOCIAL_CLOUD_MAX_BUCKET_GIB');
  const day = (key: string): string | null => {
    const value = process.env[key] || null;
    if (value && !isDay(value)) fail(`${key} must be a day, for example 2027-01-15`, 2);
    return value;
  };
  const only = day('SOCIAL_CLOUD_BATCH_ONLY');
  if (only && (mode === 'production' || only <= romeTime(new Date()).date)) fail('SOCIAL_CLOUD_BATCH_ONLY is a rehearsal: a day to come, and never --mode production', 2);
  const batchFrom = day('SOCIAL_CLOUD_BATCH_FROM');
  const batch: BatchDays | undefined = only ? { from: null, only } : batchFrom ? { from: batchFrom } : undefined;
  const commit = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).stdout.trim();
  const archive = Boolean(flags.archive);

  /** One look at everything, as a run of its own would do. */
  const tick = (): Promise<TickReport> => new Orchestrator({
    mode,
    dirs,
    commit,
    store,
    google,
    batch,
    batches: batch && new Batches({ mode, dirs, store, log: say, archive }),
    briefs: process.env.SOCIAL_CLOUD_BRIEFS === 'on' ? new Briefs({ mode, dirs, store, log: say, publisher, from, batch }) : undefined,
    publisher: new Publisher({
      mode,
      publisher: mode === 'production' || publisher === 'off' ? publisher : 'dry-run', // outside production nothing real, whatever the variable says
      from,
      dirs,
      store,
      // The account is read at the first call: only a slot of metricool-api makes one, also after it was switched off.
      provider: mode === 'production' ? new MetricoolApi({ account: () => google.secret('social-metricool'), store, log: say }) : null,
      log: say,
      owner: process.env.GITHUB_RUN_ID ? `run-${process.env.GITHUB_RUN_ID}-${process.env.GITHUB_RUN_ATTEMPT}` : undefined,
    }),
    log: say,
    archive,
    monthlyVcpuSeconds: limit ? Number(limit) : undefined,
  }).tick();
  const { GITHUB_REPOSITORY: repository, GITHUB_TOKEN: token } = process.env;
  const told: Notice[] = [];
  const alerts = new Set<string>();
  let broken: string | null = null;
  let report = null as TickReport | null;
  let watch = null as Watch | null;
  const refresh = () => {
    const fresh = spawnSync('bash', [path.join(ENGINE_DIR, 'cloud/infra/refresh-state.sh')], { encoding: 'utf8', timeout: 120_000 });
    say(fresh.status === 0 ? fresh.stdout.trim() : `the state of the repository could not be read again, the one of before is used: ${(fresh.stderr || String(fresh.error ?? '')).trim().slice(-300)}`);
  };
  const monitor = async (repositoryPending: boolean): Promise<void> => {
    watch = await new Monitor({
      mode, publisher, dirs, store, google, log: say, archive, batch,
      workflows: repository && token ? () => lastRuns({ repository, token }) : null,
      limits: { monthlyVcpuSeconds: limit ? Number(limit) : undefined, budgetUsd, bucketGib },
    }).run(report, broken, repositoryPending).catch((err: unknown) => fail([`the monitor broke: ${err instanceof Error ? err.message : String(err)}`, ...alerts].join('\n  ')));
    told.push(...watch.due);
  };
  const look = async (n: number): Promise<TickReport | null> => {
    try {
      report = await tick();
    } catch (err) {
      if (!watched || (n && err instanceof OtherImageError)) throw err;
      broken = err instanceof Error ? err.message : String(err);
      report = null;
    }
    for (const text of [...(broken ? [broken] : []), ...(report?.alerts ?? [])]) {
      if (!alerts.has(text)) say(`⚠ ${text}`);
      alerts.add(text);
    }
    if (!watched) return report;
    // Keep every real, one-time finding, but let the state workflow finish before
    // notifying a missing history entry or a just-queued stale selection. The final look (or timeout) reports a genuine block.
    await monitor(Boolean(batch && mode !== 'dry-run' && report?.busy.includes(REPOSITORY)));
    return report;
  };
  if (batch && mode !== 'dry-run') {
    const result = await follow({ look, refresh, log: say });
    if (watched && result === 'time' && watch?.found.some(awaitingRepositoryState)) await monitor(false);
  } else await look(0);
  if (report) {
    console.log(JSON.stringify(report, null, 2));
    summary(report);
  }
  if (!watched) return alerts.size ? fail([...alerts].join('\n  ')) : undefined;
  if (watch && process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${watchMarkdown({ ...watch, due: told }).join('\n')}\n`);
  if (!told.length) return;
  // A failed run is the notice: GitHub writes to the owner by itself.
  if (process.env.GITHUB_ACTIONS) for (const n of told) console.log(annotation(n));
  fail(told.map(noticeText).join('\n  '));
}

function summary(report: TickReport): void {
  if (process.env.GITHUB_STEP_SUMMARY) {
    const published = report.publishing?.slots.map((s) => `| ${s.slot} | ${s.publisher} | ${s.status} | ${s.detail.replace(/[|\n]/g, ' ')} |`) ?? [];
    const rows = report.slots.map((s) => `| ${s.slot} | ${s.status} | ${s.renderId ?? ''} | ${s.detail.replace(/[|\n]/g, ' ')} |`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`**${report.mode}**, ${report.rome} (Rome)`, '', '| Slot | Status | Video | |', '| --- | --- | --- | --- |', ...rows, '', ...(published.length ? ['| Slot | Publisher | Status | |', '| --- | --- | --- | --- |', ...published, ''] : []), ...report.batches.flatMap((b) => [`Batch **${b.id}**: ${b.status}, ${b.outlook}, publication ${b.publication}`, ...b.missing.map((m) => `- ${m}`), '']), report.briefs.length ? `Pictures asked for: ${report.briefs.join(', ')}` : '', '', report.archive ? `Archive: ${report.archive}` : '', '', report.cleanup ? `Cleanup: ${report.cleanup}` : '', ...report.alerts.map((a) => `- ⚠ ${a}`), ''].join('\n'));
  }
}

main().catch((err: unknown) => fail(err instanceof Error ? err.message : String(err)));
