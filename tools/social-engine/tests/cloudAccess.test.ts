/**
 * Cloud layer, who we are for Google: the real library of Google against a Google that lives in this process, one refusal
 * at a time. No network, no credential.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { checkAccess, type Task } from '../cloud/access';
import { release } from '../cloud/deploy';
import { googleIdentity, identityError } from '../cloud/http';
import { StoreError } from '../cloud/store';
import { COMMIT, fakeBucket, fakeGoogle } from './cloudFixtures';
import { rejects, section, test } from './harness';

const temp = mkdtempSync(path.join(tmpdir(), 'social-access-'));
type Step = 'github' | 'sts' | 'impersonation' | 'project';
const SECRETS = /REQUEST-TOKEN|GITHUB-JWT|FEDERATED|SERVICE-ACCOUNT-TOKEN/;
/** What the auth action writes, with every address on this machine, and the answers of Google as they are in reality. */
async function identity(refused: Step[], env: NodeJS.ProcessEnv) {
  const calls: Step[] = [];
  const denied = (message: string): [number, unknown] => [403, { error: { code: 403, message, status: 'PERMISSION_DENIED' } }];
  const server = createServer((req, res) => {
    const url = req.url!;
    const step: Step = url.startsWith('/github') ? 'github' : url === '/v1/token' ? 'sts' : url.endsWith(':generateAccessToken') ? 'impersonation' : 'project';
    calls.push(step);
    const answers: Record<Step, [[number, unknown], [number, unknown]]> = {
      github: [[200, { value: 'GITHUB-JWT' }], [400, { message: 'no token' }]],
      sts: [[200, { access_token: 'FEDERATED', token_type: 'Bearer', expires_in: 3600, issued_token_type: 'x' }], [401, { error: 'unauthorized_client', error_description: 'The given credential is rejected by the attribute condition.' }]],
      impersonation: [[200, { accessToken: 'SERVICE-ACCOUNT-TOKEN', expireTime: new Date(Date.now() + 3_600_000).toISOString() }], denied("Permission 'iam.serviceAccounts.getAccessToken' denied on resource (or it may not exist).")],
      project: [[200, { projectId: 'proj' }], denied('The caller does not have permission')],
    };
    const [status, body] = answers[step][refused.includes(step) ? 1 : 0];
    res.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const file = path.join(temp, 'gha-creds.json');
  writeFileSync(file, JSON.stringify({
    type: 'external_account', audience: '//iam.googleapis.com/projects/1234/locations/global/workloadIdentityPools/github/providers/mindmapsanime', subject_token_type: 'urn:ietf:params:oauth:token-type:jwt',
    token_url: `${origin}/v1/token`, service_account_impersonation_url: `${origin}/v1/projects/-/serviceAccounts/social-deployer@proj.iam.gserviceaccount.com:generateAccessToken`, cloud_resource_manager_url: `${origin}/v1/projects/`,
    credential_source: { url: `${origin}/github?api-version=2&audience=x`, headers: { Authorization: 'Bearer REQUEST-TOKEN' }, format: { type: 'json', subject_token_field_name: 'value' } },
  }));
  // The library reads these itself.
  const names = ['GOOGLE_APPLICATION_CREDENTIALS', 'GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT', 'NO_PROXY', 'no_proxy', 'PATH', 'CLOUDSDK_CONFIG', 'METADATA_SERVER_DETECTION'];
  const before = Object.fromEntries(names.map((n) => [n, process.env[n]]));
  for (const n of ['GOOGLE_CLOUD_PROJECT', 'GCLOUD_PROJECT']) delete process.env[n];
  // Neither the gcloud of this machine nor the machine itself knows a project.
  Object.assign(process.env, { GOOGLE_APPLICATION_CREDENTIALS: file, NO_PROXY: '127.0.0.1', no_proxy: '127.0.0.1', PATH: temp, CLOUDSDK_CONFIG: temp, METADATA_SERVER_DETECTION: 'none' });
  try {
    const headers = await (await googleIdentity('https://www.googleapis.com/auth/cloud-platform', env))();
    return { calls, headers, error: '' };
  } catch (err) {
    return { calls, headers: null, error: (err as Error).message };
  } finally {
    for (const [n, v] of Object.entries(before)) if (v === undefined) delete process.env[n]; else process.env[n] = v;
    server.close();
  }
}

section('cloud: who we are for Google');
await test('an account without roles in the project gets its token: the name of the project is given, not asked', async () => {
  for (const env of [{ PROJECT: 'proj' }, { GOOGLE_CLOUD_PROJECT: 'proj' }]) {
    const { calls, headers, error } = await identity(['project'], env);
    assert.equal(error, '');
    assert.deepEqual(calls, ['github', 'sts', 'impersonation']);
    assert.equal(headers!.authorization, 'Bearer SERVICE-ACCOUNT-TOKEN');
  }
});
await test('without it, this is the failure seen on GitHub: identity accepted, name of the project refused', async () => {
  const { calls, error } = await identity(['project'], {});
  assert.deepEqual([...new Set(calls)], ['github', 'sts', 'impersonation', 'project']);
  assert.match(error, /step "name of the project \(Cloud Resource Manager\)", 403: The caller does not have permission.*identity was accepted/);
});
await test('each refusal says its step and where to look, and never shows a token', async () => {
  const cases: [Step, RegExp][] = [
    ['github', /step "GitHub token \(OIDC\)", 400: .*id-token: write/],
    ['sts', /step "STS \(Workload Identity Federation\)", 401: .*rejected by the attribute condition.*provider/],
    ['impersonation', /step "impersonation of the service account", 403: .*getAccessToken.*workloadIdentityUser/],
  ];
  for (const [step, expected] of cases) {
    const { error, calls } = await identity([step], { PROJECT: 'proj' });
    assert.match(error, expected);
    assert.equal(calls.at(-1), step);
    assert.doesNotMatch(error, SECRETS);
  }
  const noisy = identityError(Object.assign(new Error('GET https://x.example/a?token=abc Bearer abc.def ya29.a0Af eyJhbGci.eyJzdWIi.sig'), { config: { url: 'https://sts.googleapis.com/v1/token', headers: { Authorization: 'Bearer REQUEST-TOKEN' } } }));
  assert.doesNotMatch(`${noisy.message} ${noisy.stack} ${JSON.stringify(noisy)}`, /token=abc|abc\.def|a0Af|eyJ|REQUEST-TOKEN/);
  assert.match(identityError(new Error('Could not load the default credentials')).message, /^no Google identity: run on Google Cloud/);
});

section('cloud: what this identity may do');
const bucket = await fakeBucket();
const check = async (task: Task, prepare: (w: ReturnType<typeof fakeGoogle>) => void = () => undefined) => {
  const w = fakeGoogle();
  w.addJob('social-media', 1);
  prepare(w);
  const lines: string[] = [];
  return { w, missing: await checkAccess(w.google, bucket.store, task, (l) => lines.push(l)), lines: lines.join('\n') };
};
await test('everything there: said line by line, and nothing is changed anywhere', async () => {
  for (const task of ['deploy', 'orchestrate'] as const) {
    const { missing, lines, w } = await check(task, (x) => x.addJob('social-archive', 1));
    assert.deepEqual(missing, []);
    assert.doesNotMatch(lines, /⚠/);
    assert.ok(w.calls.every((c) => c.startsWith('GET ') || c === 'POST undefined' || c.endsWith(':testIamPermissions')), w.calls.join());
    assert.equal(w.executions.size, 0);
  }
  assert.deepEqual([bucket.objects.size, bucket.sessions.size], [0, 0]);
});
await test('a missing permission is named before anything is built; what only the archive needs does not stop a video', async () => {
  for (const [permission, expected] of [['run.jobs.update', /^job social-media: run\.jobs\.update$/], ['iam.serviceAccounts.actAs', /^act as worker@proj/], ['artifactregistry.repositories.uploadArtifacts', /^push to the registry media-engine/]] as const) {
    const { missing } = await check('deploy', (w) => void (w.control.denied = [permission]));
    assert.equal(missing.length, 1);
    assert.match(missing[0], expected);
  }
  const refuse = (folder: string) => void (bucket.control.fail = (req) => (decodeURIComponent(req.url!).includes(`name=${folder}/`) ? 403 : undefined));
  refuse('deployments');
  assert.match((await check('deploy')).missing.join(), /^write in deployments\/ of the bucket: 403/);
  refuse('archive');
  const apart = await check('orchestrate', (w) => void (w.addJob('social-archive', 1), (w.control.denied = ['run.jobs.run'])));
  assert.deepEqual(apart.missing, []);
  assert.match(apart.lines, /⚠ job social-archive: run\.jobs\.run missing[\s\S]*⚠ write in archive\//);
  bucket.control.fail = () => undefined;
});
await test('no answer about a permission is not a "no"; an identity that is refused is an error at once', async () => {
  const { missing, lines } = await check('deploy', (w) => void (w.control.before = (c) => (c.endsWith(':testIamPermissions') || c === 'POST undefined' ? 400 : undefined)));
  assert.deepEqual(missing, []);
  assert.match(lines, /can't be checked in advance/);
  const w = fakeGoogle();
  w.google.http.identify = async () => { throw identityError(new Error('x')); };
  await rejects(() => checkAccess(w.google, bucket.store, 'deploy', () => undefined), /no Google identity/, StoreError);
  assert.equal(w.calls.length, 0);
});
await test('the archive job is not there yet, and Google answers 403 instead of 404: the worker is installed all the same', async () => {
  const w = fakeGoogle();
  w.addJob('social-media', 1);
  w.control.before = (c) => (c.includes('/social-archive') ? 403 : undefined);
  assert.deepEqual(await checkAccess(w.google, bucket.store, 'deploy', () => undefined), []);
  const done = await release({ google: w.google, store: bucket.store, log: () => undefined }, { image: w.image(2), commit: COMMIT, fingerprint: 'f'.repeat(40) }, () => true);
  assert.equal(done.action, 'deploy');
  assert.equal(w.jobs.get('social-media')!.template.template.containers[0].image, w.image(2));
  assert.deepEqual([w.tags.get('keep-current'), [...bucket.objects.keys()].filter((k) => k.startsWith('deployments/')).length], [w.digest(2), 1]);
  w.control.before = (c) => (c.includes('/social-media') ? 403 : undefined);
  await rejects(() => w.google.job('social-media'), /403/, StoreError);
});
bucket.close();
rmSync(temp, { recursive: true, force: true });
