import { spawnSync } from 'node:child_process';
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { cloudFromEnv, GoogleCloud } from '../cloud/google';
import { CONTENT_TYPES, parseE2eRequest, SCENARIO_NAMES, SCENARIOS, type E2eRequest } from '../cloud/e2e/config';
import { launch } from '../cloud/e2e/launch';
import { markdown, type E2eReport } from '../cloud/e2e/report';
import { E2eTest } from '../cloud/e2e/run';
import { status } from '../cloud/deploy';
import { openStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, stringFlag } from './common';

const HELP = `
End-to-end test of the social pipeline, by hand (workflow "Social cloud E2E test"; docs/SOCIAL_CLOUD_E2E.md).
Nothing is published, queued or written in the social state.

  npm run social:cloud:e2e -- <command>

  launch   asks GitHub to run the test in the workflow Google accepts, and waits for it
  ready    is this program in the installed image? (before cloud/infra/at-installed.sh)
  run      the test itself: --run e2e-<name> --out <folder> [--archive]
  show     adds the report in --out to the summary of the run; exit 1 if the test did not pass

  --scenario ${SCENARIO_NAMES.join('|')}
  --content-type ${CONTENT_TYPES.join('|')}   --render-id <contentId>@en

Environment: PROJECT, REGION, JOB, BUCKET as in cloud/infra/settings.sh (run, ready); GITHUB_REPOSITORY, GITHUB_TOKEN (launch).
`;
const SPEC: FlagSpec = { run: 'string', out: 'string', scenario: 'string', 'content-type': 'string', 'render-id': 'string', archive: 'boolean', help: 'boolean' };
const REPORT = 'social-e2e-report.json';
const say = (line: string) => console.error(line);
const git = (...args: string[]) => spawnSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' });

async function main(): Promise<void> {
  const [command = '', ...rest] = process.argv.slice(2);
  const { flags, errors } = parseArgs(command.startsWith('--') ? [command, ...rest] : rest, SPEC);
  if (flags.help || !command) return console.log(HELP);
  if (errors.length) fail(errors.join('\n  '), 2);
  const out = stringFlag(flags, 'out');
  if (command === 'show') return show(out ?? fail('--out is needed', 2));
  if (command === 'ready') {
    const { commit } = await status({ google: new GoogleCloud(cloudFromEnv(), { log: say }), store: null, log: say });
    if (!commit || !git('ls-tree', '--name-only', '--full-tree', commit, 'tools/social-engine/cli/e2e.ts').stdout.trim()) fail(`l’immagine installata (${commit?.slice(0, 12) ?? 'sconosciuta'}) non contiene ancora il test E2E: aspetta la fine del workflow "Social cloud deploy" sull’ultimo commit di main, poi riprova`);
    return console.log(`✔ installed commit ${commit}`);
  }
  let request: E2eRequest;
  try {
    // Another attempt of the same run is another test, with its own folder.
    const again = Number(process.env.GITHUB_RUN_ATTEMPT ?? 1);
    request = parseE2eRequest({ run: `${stringFlag(flags, 'run') ?? ''}${command === 'run' && again > 1 ? `-r${again}` : ''}`, scenario: stringFlag(flags, 'scenario'), contentType: stringFlag(flags, 'content-type'), renderId: stringFlag(flags, 'render-id')?.trim(), archive: Boolean(flags.archive) });
  } catch (err) {
    return fail((err as Error).message, 2);
  }
  const { GITHUB_REPOSITORY: repository, GITHUB_TOKEN: token, GITHUB_OUTPUT: output } = process.env;
  if (command === 'launch') {
    if (!repository || !token) fail('GITHUB_REPOSITORY and GITHUB_TOKEN are needed', 2);
    say(`${request.run}: ${SCENARIOS[request.scenario].title}`);
    const { id, url, conclusion } = await launch(request, { repository, token, log: say });
    if (output) appendFileSync(output, `run_id=${id}\n`);
    return console.log(`${conclusion}: ${url}`);
  }
  if (command !== 'run') fail(`unknown command "${command}" (--help lists them)`, 2);
  if (!out) fail('--out is needed', 2);
  const cloud = cloudFromEnv();
  const limit = process.env.SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS;
  if (limit && !/^[1-9]\d{0,7}$/.test(limit)) fail('SOCIAL_CLOUD_MONTHLY_VCPU_SECONDS must be a number', 2);
  const work = mkdtempSync(path.join(tmpdir(), 'social-e2e-'));
  try {
    const report = await new E2eTest({
      request, work,
      dirs: pipelineDirs(),
      commit: git('rev-parse', 'HEAD').stdout.trim(),
      store: openStore(`gs://${process.env.BUCKET || `${cloud.project}-social-media`}`, { log: say }),
      google: new GoogleCloud(cloud, { log: say }),
      log: say,
      github: repository && process.env.GITHUB_RUN_ID ? `https://github.com/${repository}/actions/runs/${process.env.GITHUB_RUN_ID}` : null,
      monthlyVcpuSeconds: limit ? Number(limit) : undefined,
    }).run();
    mkdirSync(out, { recursive: true });
    writeFileSync(path.join(out, REPORT), `${JSON.stringify(report, null, 2)}\n`);
    console.log(`${report.outcome}: ${report.phases.map((p) => `${p.name} ${p.status}`).join(' · ')}`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function show(out: string): void {
  let report: E2eReport;
  try {
    report = JSON.parse(readFileSync(path.join(out, REPORT), 'utf8')) as E2eReport;
  } catch {
    return fail('nessun report: il test si è fermato prima di scriverlo, guarda i log dell’esecuzione collegata');
  }
  const text = markdown(report);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
  else console.log(text);
  if (report.outcome !== 'PASS') fail(`test E2E ${report.outcome}: ${report.phases.filter((p) => p.status === 'FAIL').map((p) => `${p.name}: ${p.detail}`).join('; ')}`);
}

main().catch((err: unknown) => fail(err instanceof Error ? err.message : String(err)));
