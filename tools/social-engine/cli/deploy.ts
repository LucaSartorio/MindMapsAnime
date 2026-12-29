import { spawnSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { checkAccess, type Task } from '../cloud/access';
import { decide, probe, release, rollback, status, type DeployContext, type Release } from '../cloud/deploy';
import { cloudFromEnv, GoogleCloud, imagePath } from '../cloud/google';
import { fingerprintOf, isAncestor } from '../cloud/fingerprint';
import { GcsStore } from '../cloud/gcs';
import { googleIdentity } from '../cloud/http';
import { requestForContent } from '../cloud/request';
import { openStore } from '../cloud/store';
import { pipelineDirs } from '../pipeline/dirs';
import { REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, stringFlag } from './common';

const HELP = `
Which image the Cloud Run worker uses (used by the workflow "Social cloud deploy"; docs/SOCIAL_CLOUD.md › Deployment).

  npm run social:cloud:deploy -- <command>

  access        is the identity accepted, and has it what the workflow needs? [--task deploy|orchestrate]  Changes nothing
  fingerprint   hash of what a video depends on in this commit  [--files lists them]
  plan          is a new image needed for this commit?  [--force]
  release       install the image already pushed: --digest sha256:…  [--force]
                then one dry run on Cloud Run; if it fails, the image before comes back
  rollback      back to the image before, or --to sha256:…
  status        what is installed
  docker-login  lets Docker push to our registry for an hour, with the identity of this process

Environment: PROJECT (needed), REGION, REPOSITORY, IMAGE_NAME, JOB, BUCKET as in cloud/infra/settings.sh.
`;
const SPEC: FlagSpec = { digest: 'string', to: 'string', task: 'string', force: 'boolean', files: 'boolean', help: 'boolean' };
/** A small content every image holds. Only checked, never rendered. */
const PROBE = { template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', variant: 'probe' };

const output = (values: Record<string, string>) => {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, Object.entries(values).map(([k, v]) => `${k}=${v.replace(/\s+/g, ' ')}\n`).join(''));
};
const summary = (text: string) => {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
};

async function main(): Promise<void> {
  const [command = '', ...rest] = process.argv.slice(2);
  const { flags, errors } = parseArgs(command.startsWith('--') ? [command, ...rest] : rest, SPEC);
  if (flags.help || !command) return console.log(HELP);
  if (errors.length) fail(errors.join('\n  '), 2);
  const force = Boolean(flags.force);
  const head = () => spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' }).stdout.trim();

  if (command === 'fingerprint') {
    const { fingerprint, files } = fingerprintOf(REPO_ROOT);
    return console.log(flags.files ? files.join('\n') : fingerprint);
  }
  const cloud = cloudFromEnv();
  if (command === 'access') {
    const task = (stringFlag(flags, 'task') ?? 'deploy') as Task;
    if (task !== 'deploy' && task !== 'orchestrate') fail('--task must be deploy or orchestrate', 2);
    const missing = await checkAccess(new GoogleCloud(cloud, { log: console.log }), new GcsStore({ bucket: process.env.BUCKET || `${cloud.project}-social-media`, prefix: '', log: console.log }), task, console.log);
    if (!missing.length) return console.log(`✔ everything "${task}" needs`);
    summary(['**The identity is accepted, but a permission is missing** (nothing was changed):', ...missing.map((m) => `- ${m}`)].join('\n'));
    fail(`the identity is accepted, but a permission is missing (roles: infra/setup-automation.sh):\n  ${missing.join('\n  ')}`);
  }
  const { GITHUB_SERVER_URL: server, GITHUB_REPOSITORY: repository, GITHUB_RUN_ID: id } = process.env;
  const context: DeployContext = {
    google: new GoogleCloud(cloud, { log: console.log }),
    store: openStore(`gs://${process.env.BUCKET || `${cloud.project}-social-media`}`, { log: console.log }),
    log: console.log,
    run: id ? `${server}/${repository}/actions/runs/${id}` : 'by hand',
  };
  const ancestor = (a: string, b: string) => isAncestor(REPO_ROOT, a, b);

  if (command === 'docker-login') {
    const { Authorization, authorization = Authorization } = (await (await googleIdentity('https://www.googleapis.com/auth/cloud-platform'))()) as Record<string, string>;
    // By stdin: never among the arguments, where other programs could read it, and never printed.
    const done = spawnSync('docker', ['login', '-u', 'oauth2accesstoken', '--password-stdin', `https://${cloud.region}-docker.pkg.dev`], { input: authorization.replace(/^Bearer /, ''), stdio: ['pipe', 'ignore', 'inherit'] });
    if (done.status !== 0) fail('Docker could not log in to the registry');
    return console.log(`✔ Docker can push to ${cloud.region}-docker.pkg.dev`);
  }
  if (command === 'status') return console.log(JSON.stringify(await status(context), null, 2));
  if (command === 'plan') {
    const { fingerprint } = fingerprintOf(REPO_ROOT);
    const decision = decide({ commit: head(), fingerprint }, await status(context), ancestor, force);
    output({ ...decision, fingerprint });
    summary(`**${decision.action}**: ${decision.reason}`);
    return console.log(`${decision.action}: ${decision.reason}`);
  }
  if (command === 'release') {
    const digest = stringFlag(flags, 'digest') ?? '';
    if (!/^sha256:[0-9a-f]{64}$/.test(digest)) fail('--digest sha256:… is needed', 2);
    const next: Release = { image: `${imagePath(cloud)}@${digest}`, commit: head(), fingerprint: fingerprintOf(REPO_ROOT).fingerprint };
    const decision = await release(context, next, ancestor, force);
    if (decision.action !== 'deploy') {
      summary(`**not installed**: ${decision.reason}`);
      return console.log(`not installed: ${decision.reason}`);
    }
    try {
      const request = await requestForContent(pipelineDirs(), PROBE, { mode: 'full', lane: 'shadow', dryRun: true, correlationId: 'deploy-probe', sourceCommit: next.commit });
      await context.store!.write(`requests/${request.requestId}.json`, `${JSON.stringify(request, null, 2)}\n`);
      await probe(context, request.requestId);
    } catch (err) {
      console.error(`✖ ${(err as Error).message}`);
      const back = (await status(context)).previous;
      if (!back) fail('the new image does not work and no earlier one is known: install one by hand');
      const { commit } = await rollback(context);
      summary(`**rolled back** to ${commit}: ${(err as Error).message}`);
      fail(`the new image does not work: back to commit ${commit}`);
    }
    summary(`**installed** commit \`${next.commit}\`, image \`${digest}\``);
    return;
  }
  if (command === 'rollback') {
    const { image, commit } = await rollback(context, stringFlag(flags, 'to'));
    summary(`**rolled back** to commit \`${commit}\`, \`${image}\``);
    return;
  }
  fail(`unknown command "${command}" (--help lists them)`, 2);
}

main().catch((err: unknown) => fail(err instanceof Error ? err.message : String(err)));
