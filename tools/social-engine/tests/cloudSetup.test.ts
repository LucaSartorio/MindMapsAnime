/** Cloud layer, scripts and workflows: what they may touch, what they never do. The commands of Google are recorded, not run. */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { KEPT_TAGS } from '../cloud/deploy';
import { contextFilter, IGNORE_FILE } from '../cloud/fingerprint';
import { cloudFromEnv } from '../cloud/google';
import { SLOTS } from '../cloud/schedule';
import { REPO_ROOT } from '../render/paths';
import { section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-setup-'));
const infra = path.join(REPO_ROOT, 'tools/social-engine/cloud/infra');
const bin = path.join(temp, 'bin');
mkdirSync(bin);
/** Answers `describe` like a project where only the names listed in FAKE_THERE exist. */
writeFileSync(path.join(bin, 'gcloud'), `#!/usr/bin/env bash
printf '%s\\n' "$*" >>"$FAKE_LOG"
has() { [[ " $FAKE_THERE " == *" $1 "* ]]; }
case "$*" in
  'projects describe'*) echo 1234 ;;
  *'repositories describe'*) printf '%s' "$FAKE_REGISTRY" ;;
  *'buckets describe'*) printf '%s' "$FAKE_BUCKET" ;;
  *'jobs describe social-media '*managed-by*) echo social-engine-cloud ;;
  *'jobs describe social-media '*fingerprint*) has deployed && echo ${'a'.repeat(40)} ;;
  *'jobs describe social-media '*image*) echo registry/worker@sha256:1 ;;
  *'secrets versions list'*) has connected && echo 1 ;;
  *' describe '*) has all ;;
esac
exit $?
`);
chmodSync(path.join(bin, 'gcloud'), 0o755);
let runs = 0;
const setup = (args: string[], { there = '', registry = '{}', bucket = '{}', env = {} as Record<string, string> } = {}) => {
  const log = path.join(temp, `log-${++runs}`);
  writeFileSync(log, '');
  const r = spawnSync(path.join(infra, 'setup-automation.sh'), args, { encoding: 'utf8', env: { PATH: `${bin}:${process.env.PATH}`, HOME: temp, PROJECT: 'proj-test', FAKE_LOG: log, FAKE_THERE: there, FAKE_REGISTRY: registry, FAKE_BUCKET: bucket, ...env } });
  const calls = readFileSync(log, 'utf8').trim().split('\n');
  return { ...r, calls, changes: calls.filter((c) => !/ (describe|list) /.test(`${c} `)) };
};

section('cloud: setup of the automation');
await test('without --apply nothing is changed, and every command is shown', () => {
  const { status, stdout, stderr, changes } = setup([]);
  assert.equal(status, 0, stderr);
  assert.deepEqual(changes, []);
  assert.match(stdout, /nothing was done: add --apply/);
});
await test('only our names; no scheduler, no key, no role in the project, no other job', () => {
  const { status, stderr, changes } = setup(['--apply'], { there: 'deployed connected' });
  assert.equal(status, 0, stderr);
  assert.ok(changes.length > 20);
  for (const c of changes) {
    assert.doesNotMatch(c, /scheduler|keys create|projects add-iam|delete|remove|roles\/(owner|editor)|run\.admin|storage\.admin|media-engine-trigger/, c);
    const job = /run jobs \S+ (\S+)/.exec(c)?.[1];
    assert.ok(!job || job === 'social-media' || job === 'social-archive', c);
  }
  const provider = changes.find((c) => c.includes('create-oidc'))!;
  for (const part of ["assertion.repository_id == '1244257144'", "assertion.ref == 'refs/heads/main'", "social-cloud-deploy.yml@refs/heads/main' ? 'deploy'"]) assert.ok(provider.includes(part), part);
  // Every write in the bucket by the new identities is limited to some folders.
  for (const c of changes.filter((x) => x.includes('storage.objectUser'))) assert.match(c, /--condition=title=[a-z-]+,expression=resource\.name\.startsWith\('projects\/_\/buckets\/proj-test-social-media\/objects\/[a-z]+(\/renders)?\/'\)/);
  // The secret: one reader; and who starts the job that holds it can not change its variables or arguments.
  assert.deepEqual(changes.filter((c) => c.includes('secretAccessor')).map((c) => /serviceAccount:([a-z-]+)/.exec(c)![1]), ['social-archiver']);
  assert.deepEqual(changes.filter((c) => /jobs add-iam-policy-binding social-archive .*social-orchestrator/.test(c)).map((c) => c.split('--role=')[1]), ['roles/run.jobsExecutor', 'roles/run.viewer']);
  assert.ok(changes.filter((c) => c.includes('workloadIdentityUser')).every((c) => /attribute\.task\/(deploy|orchestrate) /.test(c)));
});
await test('again: what exists is left alone', () => {
  const { status, changes } = setup(['--apply'], { there: 'all deployed connected', bucket: JSON.stringify({ lifecycle_config: JSON.parse(readFileSync(path.join(infra, 'lifecycle.json'), 'utf8')) as unknown }) });
  assert.equal(status, 0);
  assert.deepEqual(changes.filter((c) => !/add-iam-policy-binding|services enable|set-cleanup-policies/.test(c)), []);
});
await test('the archive job waits for an image that knows it and for the permission on Drive', () => {
  for (const [there, why] of [['', /first the workflow/], ['deployed', /first connect Google Drive/]] as const) {
    const { status, stderr, changes } = setup(['--apply'], { there });
    assert.equal(status, 0);
    assert.match(stderr, why);
    assert.ok(!changes.some((c) => c.includes('social-archive ')));
  }
});
await test('rules of others stay: deletion rules of the bucket, cleanup of the shared registry, trial mode', () => {
  const bucket = JSON.stringify({ lifecycle_config: { rule: [{ action: { type: 'Delete' }, condition: { age: 7 } }] } });
  const kept = setup(['--apply'], { bucket });
  assert.match(kept.stderr, /other rules, not touched/);
  assert.ok(!kept.changes.some((c) => c.includes('buckets update')));
  assert.deepEqual([kept.status, /do not switch on/.test(kept.stderr)], [1, true], 'a rule by age on everything would delete videos');
  assert.ok(setup(['--apply'], { bucket, env: { REPLACE_LIFECYCLE: 'yes' } }).changes.some((c) => c.includes('buckets update')));
  const rule = (condition: object, type = 'Delete') => setup(['--apply'], { bucket: JSON.stringify({ lifecycle_config: { rule: [{ action: { type }, condition }] } }) });
  for (const c of [{ age: 30, matchesPrefix: ['shadow/'] }, { age: 30, matchesPrefix: ['shadow/renders/naruto'] }, { age: 90, matchesPrefix: ['x/', 'archive/files/'] }]) assert.equal(rule(c).status, 1, JSON.stringify(c));
  for (const c of [{ age: 30, matchesPrefix: ['other/'] }, { daysSinceNoncurrentTime: 3 }, { age: 3, isLive: false }]) assert.equal(rule(c).status, 0, JSON.stringify(c));
  assert.equal(rule({ age: 30 }, 'SetStorageClass').status, 0);
  // The one an earlier setup.sh could write is ours: replaced without asking, because the new one deletes less.
  const former = rule({ age: 30, matchesPrefix: ['shadow/', 'benchmark/', 'requests/'] });
  assert.deepEqual([former.status, former.changes.some((c) => c.includes('buckets update'))], [0, true]);
  const theirs = { 'delete-after-thirty-days': { id: 'delete-after-thirty-days', action: 'DELETE', condition: { olderThan: '2592000s' } }, theirs: { id: 'theirs', action: 'DELETE', condition: { olderThan: '100s', packageNamePrefixes: ['other'] } }, 'social-media-worker-keep-last-five': { id: 'x', action: 'KEEP', mostRecentVersions: { keepCount: 1 } } };
  const run = setup(['--apply'], { registry: JSON.stringify({ cleanupPolicies: theirs, cleanupPolicyDryRun: true }) });
  const policy = run.changes.find((c) => c.includes('set-cleanup-policies'))!;
  assert.ok(!policy.includes('--no-dry-run'));
  const written = JSON.parse(readFileSync(/--policy=(\S+)/.exec(policy)![1], 'utf8')) as { name: string; action: { type: string }; mostRecentVersions?: { keepCount: number } }[];
  assert.deepEqual(written.map((p) => p.name).sort(), ['social-media-worker-delete-after-14-days', 'social-media-worker-keep-installed-and-rollback', 'social-media-worker-keep-last-five', 'theirs']);
  assert.deepEqual([written.find((p) => p.name === 'theirs')!.action, written.find((p) => p.name.endsWith('five'))!.mostRecentVersions!.keepCount], [{ type: 'DELETE' }, 5]);
  assert.ok(setup(['--apply']).changes.find((c) => c.includes('set-cleanup-policies'))!.includes('--no-dry-run'));
});
await test('cleanup rules: only our images, and the tags of the deployment are the ones that are kept', () => {
  const rules = JSON.parse(readFileSync(path.join(infra, 'cleanup-policy.json'), 'utf8')) as { action: { type: string }; condition?: { tagPrefixes?: string[]; packageNamePrefixes: string[] }; mostRecentVersions?: { packageNamePrefixes: string[] } }[];
  for (const r of rules) assert.deepEqual((r.condition ?? r.mostRecentVersions)!.packageNamePrefixes, [cloudFromEnv({ PROJECT: 'x-y' }).image]);
  const [prefix] = rules.find((r) => r.condition?.tagPrefixes)!.condition!.tagPrefixes!;
  assert.ok(Object.values(KEPT_TAGS).every((t) => t.startsWith(prefix)));
  const { rule } = JSON.parse(readFileSync(path.join(infra, 'lifecycle.json'), 'utf8')) as { rule: { condition: { age: number; matchesPrefix: string[] } }[] };
  // Age does not say whether a video is in Drive: videos, files to archive and what says which image is installed are never in a rule.
  for (const p of ['shadow/renders/', 'benchmark/renders/', 'production/renders/', 'archive/files/', 'archive/pending/', 'archive/done/', 'deployments/']) assert.ok(!rule.some((r) => r.condition.matchesPrefix.some((m) => p.startsWith(m) || m.startsWith(p))), p);
  assert.ok(rule.every((r) => r.condition.age >= 365));
});
await test('scripts and code use the same names', () => {
  const r = spawnSync('bash', ['-c', `source ${path.join(infra, 'settings.sh')}; echo "$REGION $REPOSITORY $IMAGE_NAME $JOB $ARCHIVE_JOB"`], { encoding: 'utf8', env: { PATH: process.env.PATH, PROJECT: 'proj-test' } });
  const c = cloudFromEnv({ PROJECT: 'proj-test' });
  assert.equal(r.stdout.trim(), [c.region, c.repository, c.image, c.job, c.archiveJob].join(' '));
});

section('cloud: workflows');
const workflow = (name: string) => readFileSync(path.join(REPO_ROOT, '.github/workflows', name), 'utf8');
const files = ['social-cloud-deploy.yml', 'social-cloud-orchestrate.yml'];
await test('off by default, only from main, no secret, no key, read-only in the repository, actions pinned', () => {
  for (const f of files) {
    const text = workflow(f);
    assert.match(text, /if: .*vars\.SOCIAL_CLOUD_(DEPLOY|ORCHESTRATE) == /);
    assert.match(text, /github\.ref == 'refs\/heads\/main'/);
    assert.doesNotMatch(text, /pull_request|secrets\.|secrets: inherit|credentials_json|contents: write|continue-on-error|\|\| true|git push/);
    assert.match(text, /^permissions:\n {2}contents: read\n/m);
    assert.match(text, /cancel-in-progress: false/);
    for (const [, ref] of text.matchAll(/uses: (\S+)/g)) assert.match(ref, /^(actions\/[a-z/-]+|google-github-actions\/auth)@[0-9a-f]{40}$/);
    assert.equal(text.match(/uses: actions\/checkout/g)!.length, text.match(/persist-credentials: false/g)!.length);
    // No install script of a package runs in a job that can ask for an identity.
    for (const job of text.split(/\n(?= {2}[a-z]+:\n)/)) if (job.includes('id-token: write')) assert.doesNotMatch(job, /npm ci(?!.*--ignore-scripts)/);
    // Values typed by a person reach a script only as variables.
    for (const [, line] of text.matchAll(/run: (.*(?:\n {10,}.*)*)/g)) assert.doesNotMatch(line, /\$\{\{/);
  }
});
await test('the checks of a deployment run without access to Google Cloud', () => {
  const [, check] = /\n {2}check:\n([\s\S]*?)\n {2}deploy:/.exec(workflow(files[0]))!;
  assert.doesNotMatch(check, /id-token|google-github-actions/);
});
await test('the identity comes from the official action, is checked before it is used, and its file stays out of image and repository', () => {
  for (const f of files) {
    const jobs = workflow(f).split(/\n(?= {2}[a-z]+:\n)/).filter((j) => j.includes('id-token: write'));
    assert.ok(jobs.length);
    for (const job of jobs) {
      const steps = job.split(/\n(?= {6}- name: )/).slice(1);
      const at = steps.findIndex((s) => s.includes('google-github-actions/auth@'));
      assert.ok(at > 0 && steps.findIndex((s) => s.includes('actions/checkout@')) < at, 'a checkout after it would delete the file');
      for (const input of ['project_id: ${{ vars.GCP_PROJECT }}', 'workload_identity_provider: ${{ vars.GCP_WORKLOAD_PROVIDER }}', 'service_account: ${{ env.SERVICE_ACCOUNT }}']) assert.ok(steps[at].includes(input), input);
      assert.doesNotMatch(steps[at], /token_format|audience|cleanup_credentials/);
      assert.match(steps[at + 1], f.includes('orchestrate') ? /-- access --task orchestrate/ : /-- access --task deploy/);
      assert.ok(!steps.slice(0, at).some((s) => s.includes('social:cloud')));
    }
  }
  assert.equal(contextFilter(readFileSync(path.join(REPO_ROOT, IGNORE_FILE), 'utf8'))('gha-creds-0123456789abcdef.json'), false);
  assert.equal(spawnSync('git', ['check-ignore', '-q', 'gha-creds-0123456789abcdef.json'], { cwd: REPO_ROOT }).status, 0);
});
await test('there is a run between the first moment and the last start of each video, in the time of Rome', () => {
  const lines = [...workflow(files[1]).matchAll(/cron: '([\d,]+) ([\d,-]+) \* \* \*'\n\s+timezone: 'Europe\/Rome'/g)];
  const times = lines.flatMap(([, minutes, hours]) => hours.split(',').flatMap((h) => {
    const [a, b = a] = h.split('-').map(Number);
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }).flatMap((h) => minutes.split(',').map((m) => `${String(h).padStart(2, '0')}:${m.padStart(2, '0')}`)));
  for (const { from, lastStart, publish } of Object.values(SLOTS)) assert.ok(times.filter((t) => t >= from && t <= lastStart).length >= 6 && times.some((t) => t > lastStart && t < publish));
  assert.ok(times.every((t) => !t.endsWith(':00')));
});
section('cloud: the checkout of the installed commit');
await test('code and data of the installed commit, social state of today', () => {
  const repo = path.join(temp, 'repo');
  mkdirSync(repo);
  const git = (...a: string[]) => {
    const r = spawnSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { cwd: repo, encoding: 'utf8' });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout.trim();
  };
  const put = (list: Record<string, string>) => {
    for (const [f, t] of Object.entries(list)) {
      mkdirSync(path.dirname(path.join(repo, f)), { recursive: true });
      writeFileSync(path.join(repo, f), t);
    }
    git('add', '-A');
    git('commit', '-qm', 'x');
    return git('rev-parse', 'HEAD');
  };
  const E = 'tools/social-engine';
  git('init', '-q', '-b', 'main');
  const old = put({ 'package-lock.json': '{}', 'src/data.ts': 'old', [`${E}/history/history.json`]: 'old', [`${E}/catalog/next.json`]: 'old', [`${E}/content/queue/1.json`]: 'old', [`${E}/publication/a.json`]: 'old', [`${E}/analytics/metrics.json`]: 'old' });
  rmSync(path.join(repo, E, 'content/queue/1.json'));
  put({ 'src/data.ts': 'new', [`${E}/history/history.json`]: 'new', [`${E}/content/rendered/1.json`]: 'new', [`${E}/catalog/next.json`]: 'new' });
  const run = (...a: string[]) => spawnSync(path.join(infra, 'at-installed.sh'), a, { cwd: repo, encoding: 'utf8' });
  assert.notEqual(run('HEAD').status, 0);
  assert.notEqual(run('f'.repeat(40)).status, 0);
  const r = run(old);
  assert.equal(r.status, 0, r.stderr);
  const read = (f: string) => readFileSync(path.join(repo, f), 'utf8');
  assert.deepEqual([git('rev-parse', 'HEAD'), read('src/data.ts'), read(`${E}/history/history.json`), read(`${E}/catalog/next.json`), read(`${E}/content/rendered/1.json`)], [old, 'old', 'new', 'new', 'new']);
  assert.ok(!existsSync(path.join(repo, E, 'content/queue/1.json')), 'what has left the queue is not there');
  assert.notEqual(run(old).status, 0, 'a checkout with changes is not touched');
  assert.ok(readdirSync(repo).length > 0);
});
rmSync(temp, { recursive: true, force: true });
