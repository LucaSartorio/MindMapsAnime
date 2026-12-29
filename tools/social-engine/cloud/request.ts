import { statSync } from 'node:fs';
import path from 'node:path';
import { Collector, isObj } from '../config/schema';
import { fileSha256 } from '../media/files';
import { loadSource, SourceError, type SourceFiles, type SourceIssue } from '../media/source';
import { parseContentRequest, planContent, type PlannedContent } from '../pipeline/content';
import type { PipelineDirs } from '../pipeline/dirs';
import { isRegularFile, safeJoin } from '../pipeline/fs';
import { fileStemFor, isSafeSegment, parseContentId, parseRenderId } from '../pipeline/ids';
import { inputDigest } from '../pipeline/manifest';
import { buildStoryOutputs, sha256 } from '../pipeline/storyOutputs';
import { DEFAULT_PROFILE, JOB_CONTRACT, LANES, MODES, PROFILES, type JobMode, type Lane, type Profile } from './config';
import { SLOT_REQUEST } from './fault';

/**
 * A job request: an immutable description of ONE video, written by whoever asks for it and only read by the worker.
 * It says what must come out (hashes of the data drawn and of the words said), so a worker whose image holds other
 * data refuses it instead of making a different video. It carries no path, no command, no destination and no secret.
 */
export type ContentSource = { type: 'content'; content: Record<string, unknown>; inputDigest: string; assetsSha256: string; scriptChecksum: string; timelineSha256: string };
/** Hashes that identify a video before it exists: data and versions drawn, map and logo files, words, scenes. */
const EXPECTED = ['inputDigest', 'assetsSha256', 'scriptChecksum', 'timelineSha256'] as const;
export type ArtifactFile = { path: string; sha256: string; bytes: number };
export type ArtifactSource = { type: 'artifact'; files: ArtifactFile[] };
export type JobRequest = {
  contract: typeof JOB_CONTRACT;
  /** `job-` + hash of everything below: a changed or damaged request no longer matches its id. */
  requestId: string;
  /** Free name of the caller's own run, to find it in the logs. */
  correlationId: string;
  createdAt: string;
  mode: JobMode;
  lane: Lane;
  profile: Profile;
  dryRun: boolean;
  renderId: string;
  contentId: string;
  locale: string;
  template: string;
  /** Commit whose data and code the request was written with. */
  sourceCommit: string;
  source: ContentSource | ArtifactSource;
};

export class RequestError extends SourceError {
  constructor(code: string, messages: string[]) {
    super(messages.map((message): SourceIssue => ({ code, message })));
  }
}

const KEYS = ['contract', 'requestId', 'correlationId', 'createdAt', 'mode', 'lane', 'profile', 'dryRun', 'renderId', 'contentId', 'locale', 'template', 'sourceCommit', 'source'];
const SHA = /^[0-9a-f]{64}$/;
const COMMIT = /^[0-9a-f]{40}$/;
export const REQUEST_ID = /^job-[0-9a-f]{32}$/;
/** Files of a render, flat (`output/`) or in the folders of a CI artifact. Every name starts with the file stem. */
const FOLDERS: Record<string, string> = { '.mp4': 'videos', '.manifest.json': 'manifests', '.script.json': 'scripts', '.script.txt': 'scripts', '.timeline.json': 'timelines', '.cover.png': 'covers', '.cover-prompt.txt': 'creative' };
/** Without these a render is not finished. */
export const REQUIRED = ['.mp4', '.manifest.json', '.script.json', '.timeline.json'];
const MAX_FILE = 200 * 1024 * 1024;

/** JSON with sorted keys: the same request always has the same id. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`;
  if (isObj(value)) return `{${Object.keys(value).filter((k) => value[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`;
  return JSON.stringify(value);
}
const idOf = (request: Omit<JobRequest, 'requestId'>): string => {
  const { requestId: _own, ...body } = request as JobRequest;
  return `job-${sha256(canonical(body)).slice(0, 32)}`;
};

export const stemOf = (request: Pick<JobRequest, 'renderId'>): string => fileStemFor(parseRenderId(request.renderId));

/** Name of the results of this exact input. Requests for the same input share it, and what is already done. */
export function runKey(request: JobRequest): string {
  const { source } = request;
  const input = source.type === 'content' ? EXPECTED.map((k) => source[k]) : source.files.map((f) => [f.path, f.sha256]).sort();
  // A benchmark must start from nothing: each one has its own folder.
  return sha256(JSON.stringify([request.renderId, source.type, input, request.lane === 'benchmark' ? request.requestId : null])).slice(0, 20);
}

/** Checks an untrusted request (shape only: the data are checked by `verifyPlan`). Throws with every problem. */
export function parseJobRequest(input: unknown): JobRequest {
  if (!isObj(input)) throw new RequestError('request', ['must be a JSON object']);
  const c = new Collector();
  for (const k of Object.keys(input)) if (!KEYS.includes(k)) c.push(k, 'unknown field');
  const one = (k: string, allowed: readonly string[]) => {
    if (!allowed.includes(input[k] as string)) c.push(k, `must be ${allowed.join(' | ')}`);
  };
  const match = (k: string, re: RegExp, what: string) => {
    if (typeof input[k] !== 'string' || !re.test(input[k] as string)) c.push(k, what);
  };
  one('contract', [JOB_CONTRACT]);
  one('mode', MODES);
  one('lane', LANES);
  one('profile', Object.keys(PROFILES));
  match('requestId', REQUEST_ID, 'must be job-<32 hex digits>');
  match('sourceCommit', COMMIT, 'must be a full commit SHA');
  match('createdAt', /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/, 'must be a UTC timestamp');
  if (typeof input.correlationId !== 'string' || !isSafeSegment(input.correlationId)) c.push('correlationId', 'must be a lowercase name (a-z, 0-9, "-")');
  if (input.lane === 'production' && !String(input.correlationId).startsWith(SLOT_REQUEST)) c.push('lane', 'production is only for the videos of the day, written by the orchestrator');
  if (typeof input.dryRun !== 'boolean') c.push('dryRun', 'must be true or false');
  let stem = '';
  try {
    const key = parseRenderId(String(input.renderId));
    stem = fileStemFor(key);
    if (input.contentId !== key.contentId) c.push('contentId', `must be "${key.contentId}", the content of the render id`);
    if (input.locale !== key.locale) c.push('locale', `must be "${key.locale}", the language of the render id`);
    if (input.template !== parseContentId(key.contentId).template) c.push('template', 'must be the template of the render id');
  } catch (err) {
    c.push('renderId', (err as Error).message);
  }
  const source = input.source;
  const hash = (owner: Record<string, unknown>, k: string, at: string) => {
    if (typeof owner[k] !== 'string' || !SHA.test(owner[k] as string)) c.push(`${at}${k}`, 'must be a SHA-256');
  };
  if (!isObj(source)) c.push('source', 'must be an object');
  else if (source.type === 'content') {
    for (const k of Object.keys(source)) if (!['type', 'content', ...EXPECTED].includes(k)) c.push(`source.${k}`, 'unknown field');
    for (const k of EXPECTED) hash(source, k, 'source.');
    const parsed = parseContentRequest(source.content);
    if (!parsed.ok) parsed.errors.forEach((e) => c.push('source.content', e));
  } else if (source.type === 'artifact') {
    for (const k of Object.keys(source)) if (!['type', 'files'].includes(k)) c.push(`source.${k}`, 'unknown field');
    if (input.mode === 'full' || input.mode === 'render') c.push('mode', 'an existing video is not rendered again: use media or validate');
    const files = Array.isArray(source.files) ? source.files : [];
    const allowed = new Set(Object.entries(FOLDERS).flatMap(([ext, folder]) => [`${stem}${ext}`, `${folder}/${stem}${ext}`]));
    const seen = new Set<string>();
    files.forEach((f: unknown, i: number) => {
      const at = `source.files[${i}]`;
      if (!isObj(f) || Object.keys(f).some((k) => !['path', 'sha256', 'bytes'].includes(k))) return c.push(at, 'must be { path, sha256, bytes }');
      hash(f, 'sha256', `${at}.`);
      if (typeof f.path !== 'string' || !allowed.has(f.path)) c.push(`${at}.path`, 'is not a file of this render');
      if (seen.has(path.posix.basename(String(f.path)))) c.push(`${at}.path`, 'listed twice');
      seen.add(path.posix.basename(String(f.path)));
      if (!Number.isInteger(f.bytes) || (f.bytes as number) < 1 || (f.bytes as number) > MAX_FILE) c.push(`${at}.bytes`, `must be 1..${MAX_FILE}`);
    });
    for (const ext of REQUIRED) if (!seen.has(`${stem}${ext}`)) c.push('source.files', `${stem}${ext} is missing`);
  } else c.push('source.type', 'must be content | artifact');
  if (c.errors.length) throw new RequestError('request', c.errors);
  const request = input as JobRequest;
  if (idOf(request) !== request.requestId) throw new RequestError('request-id', ['the request was changed after it was written: its id does not match']);
  if (request.mode !== 'media' && request.mode !== 'validate' && !PROFILES[request.profile].renders) throw new RequestError('profile', [`${request.profile} has not enough memory to render`]);
  return request;
}

const assetsSha256 = (dirs: PipelineDirs, plan: PlannedContent): string =>
  sha256(JSON.stringify([...new Set(plan.resolved.publicAssets)].sort().map((a) => [a, fileSha256(safeJoin(dirs.publicDir, a))])));

async function planOf(dirs: PipelineDirs, content: unknown): Promise<{ plan: PlannedContent; expected: Omit<ContentSource, 'type' | 'content'> }> {
  const parsed = parseContentRequest(content);
  if (!parsed.ok) throw new RequestError('content', parsed.errors);
  let plan: PlannedContent;
  try {
    plan = await planContent(dirs, parsed.request);
  } catch (err) {
    throw new RequestError('content-data', [(err as Error).message]);
  }
  if (plan.audio) throw new RequestError('content', ['a video with its own soundtrack is not supported']);
  const { checksum, narration, contents } = buildStoryOutputs(plan, null);
  if (!checksum) throw new RequestError('narration-unavailable', narration.issues.map((i) => `${i.code}: ${i.message}`));
  return { plan, expected: { inputDigest: inputDigest(plan), assetsSha256: assetsSha256(dirs, plan), scriptChecksum: checksum, timelineSha256: sha256(contents.timeline!) } };
}

/** The data inside this image give exactly the video that was asked for. */
export async function verifyPlan(dirs: PipelineDirs, request: JobRequest): Promise<PlannedContent | null> {
  const { source } = request;
  if (source.type !== 'content') return null;
  const { plan, expected } = await planOf(dirs, source.content);
  if (plan.renderId !== request.renderId) throw new RequestError('render-id', [`the content describes "${plan.renderId}", the request "${request.renderId}"`]);
  const different = EXPECTED.filter((k) => expected[k] !== source[k]);
  if (different.length) throw new RequestError('other-data', [`this image does not hold the data or code of commit ${request.sourceCommit.slice(0, 12)} (${different.join(', ')} differ): build it again from that commit`]);
  return plan;
}

export type RequestOptions = { mode: JobMode; lane: Lane; profile?: Profile; dryRun?: boolean; correlationId: string; sourceCommit: string; now?: string };
const base = (o: RequestOptions, renderId: string) => {
  const key = parseRenderId(renderId);
  return {
    contract: JOB_CONTRACT,
    correlationId: o.correlationId,
    createdAt: o.now ?? new Date().toISOString(),
    mode: o.mode,
    lane: o.lane,
    profile: o.profile ?? DEFAULT_PROFILE,
    dryRun: o.dryRun ?? false,
    renderId,
    contentId: key.contentId,
    locale: key.locale,
    template: parseContentId(key.contentId).template,
    sourceCommit: o.sourceCommit,
  } as const;
};
const signed = (body: Omit<JobRequest, 'requestId'>): JobRequest => parseJobRequest({ ...body, requestId: idOf(body) });

/** Request for a content to render (a queue file already approved by the usual checks). */
export async function requestForContent(dirs: PipelineDirs, content: Record<string, unknown>, options: RequestOptions): Promise<JobRequest> {
  const { plan, expected } = await planOf(dirs, content);
  return signed({ ...base(options, plan.renderId), source: { type: 'content', content, ...expected } });
}

/** Request for a video already rendered; the files listed must then be uploaded (`artifactFiles`). */
export function requestForArtifact(files: SourceFiles, options: RequestOptions): { request: JobRequest; root: string } {
  const { manifest } = loadSource(files);
  const root = path.basename(path.dirname(files.manifest)) === 'manifests' ? path.dirname(path.dirname(files.manifest)) : path.dirname(files.manifest);
  const nested = root !== path.dirname(files.manifest);
  const listed = Object.entries(FOLDERS).flatMap(([ext, folder]) => {
    const rel = nested ? `${folder}/${files.stem}${ext}` : `${files.stem}${ext}`;
    const file = safeJoin(root, rel);
    return isRegularFile(file) ? [{ path: rel, sha256: fileSha256(file), bytes: statSync(file).size }] : [];
  });
  return { request: signed({ ...base(options, manifest.renderId), source: { type: 'artifact', files: listed } }), root };
}
