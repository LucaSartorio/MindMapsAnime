import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { status } from '../cloud/deploy';
import { cloudFromEnv, GoogleCloud } from '../cloud/google';
import { Orchestrator, RUN_MODES, type RunMode } from '../cloud/orchestrate';
import { openStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, stringFlag } from './common';

const HELP = `
The two daily videos on Cloud Run (used by the workflow "Social cloud orchestrate"; docs/SOCIAL_CLOUD.md › Orchestration).

  npm run social:cloud:orchestrate -- <command>

  installed   commit of the installed image (the checkout must be on it: cloud/infra/at-installed.sh)
  tick        the next step of each slot: --mode ${RUN_MODES.join('|')} [--archive]
              dry-run writes and starts nothing. Again = goes on; nothing is done twice

Environment: PROJECT (needed), REGION, JOB, BUCKET as in cloud/infra/settings.sh; SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS.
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
  if (command !== 'tick') fail(`unknown command "${command}" (--help lists them)`, 2);
  const mode = stringFlag(flags, 'mode') as RunMode;
  if (!RUN_MODES.includes(mode)) fail(`--mode must be ${RUN_MODES.join(' | ')}`, 2);
  const limit = process.env.SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS;
  if (limit && !/^[1-9]\d{0,7}$/.test(limit)) fail('SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS must be a number', 2);
  const report = await new Orchestrator({
    mode,
    dirs: pipelineDirs(),
    commit: spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).stdout.trim(),
    store: openStore(`gs://${process.env.BUCKET || `${cloud.project}-social-media`}`, { log: say }),
    google,
    log: say,
    archive: Boolean(flags.archive),
    monthlyVcpuSeconds: limit ? Number(limit) : undefined,
  }).tick();
  console.log(JSON.stringify(report, null, 2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = report.slots.map((s) => `| ${s.slot} | ${s.status} | ${s.renderId ?? ''} | ${s.detail.replace(/[|\n]/g, ' ')} |`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, [`**${mode}**, ${report.rome} (Rome)`, '', '| Slot | Status | Video | |', '| --- | --- | --- | --- |', ...rows, '', report.archive ? `Archive: ${report.archive}` : '', '', report.cleanup ? `Cleanup: ${report.cleanup}` : '', ...report.alerts.map((a) => `- ⚠ ${a}`), ''].join('\n'));
  }
  if (report.alerts.length) fail(report.alerts.join('\n  '));
}

main().catch((err: unknown) => fail(err instanceof Error ? err.message : String(err)));
