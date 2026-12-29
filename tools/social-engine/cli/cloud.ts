import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { enqueueFile, runArchive, type Area } from '../cloud/archive';
import type { FileEntry } from '../cloud/checkpoint';
import { cleanup } from '../cloud/cleanup';
import { compareRenders } from '../cloud/compare';
import { DEFAULT_PROFILE, EXIT, LANES, LIMITS, MODES, PROFILES, type JobMode, type Lane, type Profile } from '../cloud/config';
import { Drive } from '../cloud/drive';
import { diagnose, fetchFiles, fetchPlan, mib, PARALLEL, speed } from '../cloud/fetch';
import { runJob } from '../cloud/job';
import { parseJobRequest, REQUEST_ID, requestForArtifact, requestForContent, runKey, stemOf, type JobRequest } from '../cloud/request';
import { objectName, openStore, PreconditionError, type ObjectStore } from '../cloud/store';
import { deliver } from '../cloud/publish/briefs';
import { monthlyReport } from '../cloud/costs';
import { mediaSettings } from '../media/config';
import { fileSha256 } from '../media/files';
import { findSource, SourceError } from '../media/source';
import { pipelineDirs } from '../pipeline/dirs';
import { readJsonFile, safeJoin, writeJsonAtomic } from '../pipeline/fs';
import { loadHistory } from '../pipeline/history';
import { REPO_ROOT } from '../render/paths';
import { parseArgs, type FlagSpec } from './args';
import { fail, numberFlag, setupLogs, stringFlag } from './common';

const HELP = `
Cloud worker of the social engine: one request, one video.

  npm run social:cloud -- <command> --store <gs://bucket | /absolute/folder> [options]

  submit    write a request (and upload an existing video); prints its id. Starts nothing
              --content <file.json>                     a content to render, as in content/queue/
              --render-id <id> --source <folder>        a video already rendered (output/ or an unpacked CI artifact)
              --mode ${MODES.join('|')}   (default full, or media for an existing video)
              --lane ${LANES.join('|')}   --profile ${Object.keys(PROFILES).join('|')}   --correlation <name>   --dry-run
  run       do it: --request <id> (or SOCIAL_CLOUD_REQUEST). Again = goes on from the last finished stage
              --attempts-before <n>   attempts already made by a request this one replaces
  fetch     download the finished files of a request, each checked: --request <id> --out <folder> [--parallel ${PARALLEL.default}]
              Interrupted? The same command goes on from the last byte; files already complete are not downloaded again
  diagnose  time of identity, answers and one download from this machine: --request <id>
  report    runs, consumption and cost of a month: --month 2026-12 [--lane shadow]
  archive   copy to Google Drive what waits (the job "social-archive"); --check only tries the connection
  archive-add   keep a file made outside the engine: --kind cover|post|receipts --file <file> --date YYYY-MM-DD
              --render-id <id> (not for post)  --area production|test (default test)
  deliver       hand in a picture that a brief asked for: --mode production|shadow --slot 2027-01-15-morning|evening|image
              --file <png or jpg>   checked, archived, and (cover) used by the publisher from then on
  cleanup --dry-run   videos older than 30 days: which could go, which stay and why. The orchestrator is the one that deletes
  compare   the same video from two folders: --render-id <id> --reference <folder> --candidate <folder>
              (each with the video files and media/<name>/, as made by the engine or by fetch) [--out <file.json>]

SOCIAL_CLOUD_STORE can replace --store. Exit codes: 0 done · 1 malfunction (try again) · 2 wrong usage · 3 request rejected
4 content blocked · 5 checks failed · 143 stopped
Docs: docs/SOCIAL_CLOUD.md
`;
const SPEC: FlagSpec = { store: 'string', content: 'string', 'render-id': 'string', source: 'string', mode: 'string', lane: 'string', profile: 'string', correlation: 'string', 'dry-run': 'boolean', request: 'string', out: 'string', month: 'string', reference: 'string', candidate: 'string', parallel: 'string', check: 'boolean', 'attempts-before': 'string', owner: 'string', kind: 'string', file: 'string', slot: 'string', date: 'string', area: 'string', help: 'boolean' };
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

/** Progress and warnings: apart from the output for a person, one more event (with its own severity) for the worker. */
const say = (line: string) => (process.env.SOCIAL_LOG_FORMAT === 'json' ? console.log(line) : console.error(line));

type Results = { stem: string; base: string; doc: { files: Record<string, FileEntry> } };
async function readResults(store: ObjectStore, flags: Record<string, string | boolean>): Promise<Results> {
  const request = await readRequest(store, stringFlag(flags, 'request'));
  const base = `${request.lane}/renders/${stemOf(request)}/${runKey(request)}`;
  const result = await store.read(objectName(`${base}/result.json`));
  if (!result) fail('no complete and valid result yet for this request', EXIT.invalid);
  return { stem: stemOf(request), base, doc: JSON.parse(result.text) as Results['doc'] };
}

async function fetchResults(store: ObjectStore, flags: Record<string, string | boolean>): Promise<number> {
  const out = path.resolve(stringFlag(flags, 'out') ?? fail('--out <folder> is needed', EXIT.usage));
  const parallel = numberFlag(flags, 'parallel') ?? PARALLEL.default;
  if (!Number.isInteger(parallel) || parallel < 1 || parallel > PARALLEL.max) fail(`--parallel must be 1..${PARALLEL.max}`, EXIT.usage);
  const { stem, base, doc } = await readResults(store, flags);
  const from = Date.now();
  const files = await fetchFiles(store, fetchPlan(out, stem, base, doc.files), { parallel, log: say });
  writeJsonAtomic(safeJoin(out, 'media', stem, 'reports', 'cloud-result.json'), doc);
  const moved = files.filter((f) => !f.cached).reduce((t, f) => t + f.bytes, 0);
  const seconds = (Date.now() - from) / 1000;
  console.log(`✔ ${files.length} files, every SHA-256 checked → ${out}  (${mib(moved)} downloaded in ${seconds.toFixed(1)}s, ${speed(moved, seconds)}; ${files.filter((f) => f.cached).length} already here)`);
  return EXIT.ok;
}

/** Downloads the smallest file of at least 1 MiB (or the largest there is) and throws it away. */
async function diagnoseStore(store: ObjectStore, flags: Record<string, string | boolean>): Promise<number> {
  const { stem, base, doc } = await readResults(store, flags);
  const dir = mkdtempSync(path.join(tmpdir(), 'social-diagnose-'));
  try {
    const items = fetchPlan(dir, stem, base, doc.files).sort((a, b) => a.bytes - b.bytes);
    const item = items.find((i) => i.bytes >= 1024 * 1024) ?? items[items.length - 1];
    console.log(JSON.stringify(await diagnose(store, item, `${base}/result.json`, say), null, 2));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  return EXIT.ok;
}

async function archive(store: ObjectStore, flags: Record<string, string | boolean>): Promise<number> {
  const drive = new Drive({ log: say });
  if (flags.check) {
    const dir = mkdtempSync(path.join(tmpdir(), 'social-drive-'));
    try {
      const file = path.join(dir, 'check.txt');
      writeFileSync(file, 'AniMapVerse social archive: this program can write here.\n');
      const found = await drive.check(file, fileSha256(file));
      console.log(`✔ Google Drive answers, the SHA-256 is right: ${found.webViewLink ?? found.id}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
    return EXIT.ok;
  }
  const report = await runArchive({ store, drive, log: say, owner: stringFlag(flags, 'owner') ?? process.env.CLOUD_RUN_EXECUTION ?? `local-${process.pid}` });
  console.log(`${report.archived} archived, ${report.existing} already there, ${report.failed} not: they are tried again later${report.needsPerson ? `. A person is needed: ${report.needsPerson}` : ''}`);
  return report.failed ? EXIT.error : EXIT.ok;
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
    store = openStore(where, { log: say });
  } catch (err) {
    fail((err as Error).message, EXIT.usage);
  }
  if (command === 'submit') return submit(store, flags);
  if (command === 'fetch') return fetchResults(store, flags);
  if (command === 'diagnose') return diagnoseStore(store, flags);
  if (command === 'run') {
    const request = await readRequest(store, stringFlag(flags, 'request') ?? process.env.SOCIAL_CLOUD_REQUEST);
    const attemptsBefore = numberFlag(flags, 'attempts-before') ?? 0;
    if (!Number.isInteger(attemptsBefore) || attemptsBefore < 0) fail('--attempts-before must be a whole number', EXIT.usage);
    return (await runJob(request, { store, attemptsBefore })).exitCode ?? EXIT.error;
  }
  if (command === 'archive') return archive(store, flags);
  if (command === 'archive-add') {
    const kind = choice<'cover' | 'post' | 'receipts'>(flags, 'kind', ['cover', 'post', 'receipts'], 'cover');
    const date = stringFlag(flags, 'date') ?? '';
    const subject = kind === 'post' ? date : stringFlag(flags, 'render-id') ?? fail('--render-id is needed', EXIT.usage);
    const item = await enqueueFile(store, path.resolve(stringFlag(flags, 'file') ?? fail('--file is needed', EXIT.usage)), { kind, subject, date, area: choice<Area>(flags, 'area', ['production', 'test'], 'test') });
    console.log(item.id);
    return EXIT.ok;
  }
  if (command === 'deliver') {
    const need = (key: string) => stringFlag(flags, key) ?? fail(`--${key} is needed`, EXIT.usage);
    const { name, sha256 } = await deliver({ store, mode: choice(flags, 'mode', ['production', 'shadow'] as const, 'shadow'), slot: need('slot'), file: path.resolve(need('file')) });
    console.log(`${name} · SHA-256 ${sha256}`);
    return EXIT.ok;
  }
  if (command === 'cleanup') {
    if (!flags['dry-run']) fail('only with --dry-run', EXIT.usage);
    console.log(JSON.stringify(await cleanup({ store, history: loadHistory(pipelineDirs()), now: new Date(), log: say, dryRun: true }), null, 2));
    return EXIT.ok;
  }
  if (command === 'report') {
    const month = stringFlag(flags, 'month') ?? new Date().toISOString().slice(0, 7);
    if (!/^\d{4}-\d\d$/.test(month)) fail('--month must be YYYY-MM', EXIT.usage);
    const lane = choice<Lane>(flags, 'lane', LANES, 'shadow');
    console.log(JSON.stringify(await monthlyReport(store, lane, month), null, 2));
    return EXIT.ok;
  }
  return fail(`unknown command "${command}" (--help lists them)`, EXIT.usage);
}

main().then(
  (code) => process.exit(code),
  (err: unknown) => fail(err instanceof Error ? err.message : String(err), err instanceof SourceError ? EXIT.input : EXIT.error),
);
