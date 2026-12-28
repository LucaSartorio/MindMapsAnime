import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { compareRenders } from '../cloud/compare';
import { DEFAULT_PROFILE, EXIT, LANES, LIMITS, MODES, PROFILES, type JobMode, type Lane, type Profile } from '../cloud/config';
import { runJob, type JobReport } from '../cloud/job';
import { parseJobRequest, REQUEST_ID, requestForArtifact, requestForContent, runKey, stemOf, type JobRequest } from '../cloud/request';
import { objectName, openStore, PreconditionError, type ObjectStore } from '../cloud/store';
import { summarize } from '../cloud/summary';
import { mediaSettings } from '../media/config';
import { findSource, SourceError } from '../media/source';
import { pipelineDirs } from '../pipeline/dirs';
import { readJsonFile, safeJoin, writeJsonAtomic } from '../pipeline/fs';
import { REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, setupLogs, stringFlag } from './common';

const HELP = `
Cloud worker of the social engine: one request, one video.

  npm run social:cloud -- <command> --store <gs://bucket | /absolute/folder> [options]

  submit    write a request (and upload an existing video); prints its id. Starts nothing
              --content <file.json>                     a content to render, as in content/queue/
              --render-id <id> --source <folder>        a video already rendered (output/ or an unpacked CI artifact)
              --mode ${MODES.join('|')}   (default full, or media for an existing video)
              --lane ${LANES.join('|')}   --profile ${Object.keys(PROFILES).join('|')}   --correlation <name>   --dry-run
  run       do it: --request <id> (or SOCIAL_CLOUD_REQUEST). Again = goes on from the last finished stage
  fetch     download the finished files of a request, each checked: --request <id> --out <folder>
  report    totals of the runs: --month 2026-12 [--lane shadow]
  compare   the same video from two folders: --render-id <id> --reference <folder> --candidate <folder>
              (each with the video files and media/<name>/, as made by the engine or by fetch) [--out <file.json>]

SOCIAL_CLOUD_STORE can replace --store. Exit codes: 0 done · 1 malfunction (try again) · 2 wrong usage · 3 request rejected
4 content blocked · 5 checks failed · 143 stopped
Docs: docs/SOCIAL_CLOUD.md
`;
const SPEC: FlagSpec = { store: 'string', content: 'string', 'render-id': 'string', source: 'string', mode: 'string', lane: 'string', profile: 'string', correlation: 'string', 'dry-run': 'boolean', request: 'string', out: 'string', month: 'string', reference: 'string', candidate: 'string', help: 'boolean' };
const requestName = (id: string) => objectName(`requests/${id}.json`);

function choice<T extends string>(flags: Record<string, string | boolean>, key: string, allowed: readonly T[], fallback: T): T {
  const value = stringFlag(flags, key) ?? fallback;
  if (!allowed.includes(value as T)) fail(`--${key} must be ${allowed.join(' | ')}`, EXIT.usage);
  return value as T;
}

function currentCommit(): string {
  const git = spawnSync('git', ['rev-parse', 'HEAD'], { cwd: REPO_ROOT, encoding: 'utf8' });
  const sha = git.status === 0 ? git.stdout.trim() : process.env.SOCIAL_IMAGE_COMMIT ?? '';
  if (!/^[0-9a-f]{40}$/.test(sha)) fail('the commit of this code is unknown (not a git checkout)', EXIT.usage);
  return sha;
}

async function readRequest(store: ObjectStore, id: string | undefined): Promise<JobRequest> {
  if (!id || !REQUEST_ID.test(id)) fail('--request must be the id printed by submit (job-…)', EXIT.usage);
  const found = await store.read(requestName(id));
  if (!found) fail(`no request ${id} in ${store.location}`, EXIT.input);
  if (found.text.length > LIMITS.requestBytes) fail(`request ${id} is too large`, EXIT.input);
  let body: unknown;
  try {
    body = JSON.parse(found.text);
  } catch {
    fail(`request ${id} is not JSON`, EXIT.input);
  }
  const request = parseJobRequest(body);
  if (request.requestId !== id) fail(`the file of ${id} holds another request (${request.requestId})`, EXIT.input);
  return request;
}

async function submit(store: ObjectStore, flags: Record<string, string | boolean>): Promise<number> {
  const [content, renderId, source] = ['content', 'render-id', 'source'].map((k) => stringFlag(flags, k));
  if (Boolean(content) === Boolean(renderId && source)) fail('give --content <file.json>, or --render-id <id> with --source <folder>', EXIT.usage);
  const options = {
    mode: choice<JobMode>(flags, 'mode', MODES, content ? 'full' : 'media'),
    lane: choice<Lane>(flags, 'lane', LANES, 'shadow'),
    profile: choice<Profile>(flags, 'profile', Object.keys(PROFILES) as Profile[], DEFAULT_PROFILE),
    dryRun: Boolean(flags['dry-run']),
    correlationId: stringFlag(flags, 'correlation') ?? 'manual',
    sourceCommit: currentCommit(),
  };
  let request: JobRequest;
  if (content) request = await requestForContent(pipelineDirs(), readJsonFile(path.resolve(content)) as Record<string, unknown>, options);
  else {
    const made = requestForArtifact(findSource(path.resolve(source!), renderId!), options);
    request = made.request;
    if (request.source.type === 'artifact')
      for (const f of request.source.files) await store.upload(objectName(`${request.lane}/renders/${stemOf(request)}/${runKey(request)}/source/${f.path}`), safeJoin(made.root, f.path), f.sha256);
  }
  try {
    await store.write(requestName(request.requestId), `${JSON.stringify(request, null, 2)}\n`, '0');
  } catch (err) {
    if (!(err instanceof PreconditionError)) throw err; // already there: same id = same request
  }
  console.log(request.requestId);
  console.error(`✔ ${request.mode} request for ${request.renderId} in ${store.location}`);
  return EXIT.ok;
}

async function fetchResults(store: ObjectStore, flags: Record<string, string | boolean>): Promise<number> {
  const request = await readRequest(store, stringFlag(flags, 'request'));
  const base = `${request.lane}/renders/${stemOf(request)}/${runKey(request)}`;
  const result = await store.read(objectName(`${base}/result.json`));
  if (!result) fail('no complete and valid result yet for this request', EXIT.invalid);
  const doc = JSON.parse(result.text) as { files: Record<string, { sha256: string }> };
  const out = path.resolve(stringFlag(flags, 'out') ?? fail('--out <folder> is needed', EXIT.usage));
  // Same layout the engine writes: the video files, and media/<name>/.
  for (const [name, { sha256 }] of Object.entries(doc.files)) {
    const [tree, ...rest] = objectName(name).split('/');
    const target = tree === 'media' ? safeJoin(out, 'media', stemOf(request), ...rest) : safeJoin(out, ...rest);
    if (!(await store.download(`${base}/${name}`, target, sha256))) fail(`${name} is missing in the store`);
  }
  writeJsonAtomic(safeJoin(out, 'media', stemOf(request), 'reports', 'cloud-result.json'), doc);
  console.log(`✔ ${Object.keys(doc.files).length} files, every SHA-256 checked → ${out}`);
  return EXIT.ok;
}

async function main(): Promise<number> {
  setupLogs('social-cloud');
  const [command = '', ...rest] = process.argv.slice(2);
  const { flags, errors } = parseArgs(command.startsWith('--') ? [command, ...rest] : rest, SPEC);
  if (flags.help || !command || command.startsWith('--')) {
    console.log(HELP);
    return flags.help ? EXIT.ok : EXIT.usage;
  }
  if (errors.length) fail(errors.join('\n  '), EXIT.usage);

  if (command === 'compare') {
    const id = stringFlag(flags, 'render-id') ?? fail('--render-id is needed', EXIT.usage);
    const side = (key: string) => {
      const root = path.resolve(stringFlag(flags, key) ?? fail(`--${key} <folder> is needed`, EXIT.usage));
      const files = findSource(root, id);
      return { files, mediaDir: safeJoin(root, 'media', files.stem) };
    };
    const list = await compareRenders(side('reference'), side('candidate'), mediaSettings(pipelineDirs().cache));
    for (const c of list) console.log(`${c.verdict === 'different' ? '✖' : '✔'} ${c.verdict.padEnd(10)} ${c.id}: ${c.detail}`);
    const out = stringFlag(flags, 'out');
    if (out) writeJsonAtomic(path.resolve(out), { renderId: id, comparison: list });
    return list.some((c) => c.verdict === 'different') ? EXIT.invalid : EXIT.ok;
  }

  const where = stringFlag(flags, 'store') ?? process.env.SOCIAL_CLOUD_STORE;
  if (!where) fail('--store (or SOCIAL_CLOUD_STORE) is needed', EXIT.usage);
  let store: ObjectStore;
  try {
    store = openStore(where);
  } catch (err) {
    fail((err as Error).message, EXIT.usage);
  }
  if (command === 'submit') return submit(store, flags);
  if (command === 'fetch') return fetchResults(store, flags);
  if (command === 'run') {
    const request = await readRequest(store, stringFlag(flags, 'request') ?? process.env.SOCIAL_CLOUD_REQUEST);
    return (await runJob(request, { store })).exitCode ?? EXIT.error;
  }
  if (command === 'report') {
    const month = stringFlag(flags, 'month') ?? new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d\d$/.test(month)) fail('--month must be YYYY-MM', EXIT.usage);
    const reports: JobReport[] = [];
    for (const o of await store.list(`${choice<Lane>(flags, 'lane', LANES, 'shadow')}/executions/${month}-`)) reports.push(JSON.parse((await store.read(o.name))!.text) as JobReport);
    console.log(JSON.stringify(summarize(reports), null, 2));
    return EXIT.ok;
  }
  return fail(`unknown command "${command}" (--help lists them)`, EXIT.usage);
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => fail(err instanceof Error ? err.message : String(err), err instanceof SourceError ? EXIT.input : EXIT.error),
);
