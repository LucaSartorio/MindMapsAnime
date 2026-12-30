/** Shared by the cloud tests: a small Cloud Storage that lives in this process and can misbehave on request. */
import { createHash } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Drive, type DriveFile } from '../cloud/drive';
import { GcsStore } from '../cloud/gcs';
import { GoogleCloud, type Cloud, type Execution, type RunJob } from '../cloud/google';

type Stored = { body: Buffer; generation: number; at?: string; metadata?: Record<string, string> };
export const COMMIT = 'a'.repeat(40);

export async function fakeBucket(prefix = '') {
  const objects = new Map<string, Stored>();
  const sessions = new Map<string, { name: string; info: { md5Hash?: string; metadata?: Record<string, string> }; got: Buffer; total: number }>();
  /** Called before every request; a returned status is sent instead of the real answer, `cut` drops the connection. */
  type Break = { after: number; how: 'cut' | 'stall' };
  /** `body`: the content of a file stops after some bytes, the connection cut or silent. */
  const control: { fail: (req: IncomingMessage) => number | 'cut' | 'after' | undefined; damage: boolean; body: (name: string) => Break | undefined } = { fail: () => undefined, damage: false, body: () => undefined };
  const seen: string[] = [];
  let generation = 1000;
  const body = (req: IncomingMessage) => new Promise<Buffer>((resolve) => {
    const parts: Buffer[] = [];
    req.on('data', (c: Buffer) => parts.push(c)).on('end', () => resolve(Buffer.concat(parts)));
  });
  const resource = (name: string) => {
    const o = objects.get(name)!;
    return { name, size: String(o.body.length), generation: String(o.generation), timeCreated: o.at ?? '2026-12-28T10:00:00.000Z', md5Hash: createHash('md5').update(o.body).digest('base64'), metadata: o.metadata };
  };
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url!, 'http://x');
    const data = await body(req);
    seen.push(`${req.method} ${url.pathname}${url.search}`);
    const failure = control.fail(req);
    if (failure === 'cut') return void req.socket.destroy();
    if (typeof failure === 'number') return void res.writeHead(failure).end('unavailable');
    const send = (status: number, json?: unknown, headers: Record<string, string> = {}) => {
      // The work is done but the answer is lost.
      if (failure === 'after') return void req.socket.destroy();
      res.writeHead(status, { 'content-type': 'application/json', ...headers }).end(json === undefined ? undefined : JSON.stringify(json));
    };
    const object = /^\/storage\/v1\/b\/bucket\/o\/(.+)$/.exec(url.pathname);
    const want = url.searchParams.get('ifGenerationMatch');
    const conflict = (name: string) => want !== null && want !== String(objects.get(name)?.generation ?? 0);
    if (url.pathname.startsWith('/session/')) {
      if (req.method === 'DELETE') return sessions.delete(url.pathname) ? send(499) : send(404);
      const session = sessions.get(url.pathname)!;
      const range = /^bytes (?:(\d+)-(\d+)|\*)\/(\d+)$/.exec(String(req.headers['content-range']))!;
      if (range[1] !== undefined) session.got = Buffer.concat([session.got.subarray(0, Number(range[1])), data]);
      if (session.got.length < Number(range[3])) return send(308, undefined, session.got.length ? { range: `bytes=0-${session.got.length - 1}` } : {});
      const stored = control.damage ? Buffer.from(session.got).fill(0, 0, 1) : session.got;
      if (session.info.md5Hash && session.info.md5Hash !== createHash('md5').update(stored).digest('base64')) return send(400, { error: 'md5 mismatch' });
      objects.set(session.name, { body: stored, generation: ++generation, metadata: session.info.metadata });
      return send(200, resource(session.name));
    }
    if (url.pathname === '/upload/storage/v1/b/bucket/o') {
      if (url.searchParams.get('uploadType') === 'resumable') {
        const name = url.searchParams.get('name')!;
        const id = `/session/${sessions.size + 1}`;
        sessions.set(id, { name, info: JSON.parse(data.toString() || '{}') as { md5Hash?: string }, got: Buffer.alloc(0), total: 0 });
        return send(200, {}, { location: `http://${req.headers.host}${id}` });
      }
      // multipart: a JSON part with the name, then the content.
      const [, info, content] = data.toString().split(`--${/boundary=(\S+)/.exec(String(req.headers['content-type']))![1]}`);
      const part = (text: string) => text.slice(text.indexOf('\r\n\r\n') + 4, -2);
      const { name } = JSON.parse(part(info)) as { name: string };
      if (conflict(name)) return send(412, {});
      objects.set(name, { body: Buffer.from(part(content)), generation: ++generation });
      return send(200, resource(name));
    }
    if (object) {
      const name = decodeURIComponent(object[1]);
      const found = objects.get(name);
      if (!found) return send(404, {});
      if (req.method === 'DELETE') return conflict(name) ? send(412, {}) : (objects.delete(name), send(204));
      const from = Number(/^bytes=(\d+)-$/.exec(String(req.headers.range))?.[1] ?? 0);
      if (from && from >= found.body.length) return void res.writeHead(416).end();
      const content = found.body.subarray(from);
      res.writeHead(from ? 206 : 200, { 'x-goog-generation': String(found.generation), 'content-length': content.length });
      const stop = control.body(name);
      if (!stop || stop.after >= content.length) return void res.end(content);
      return void res.write(content.subarray(0, stop.after), () => stop.how === 'cut' && setTimeout(() => req.socket.destroy(), 20));
    }
    if (url.pathname === '/storage/v1/b/bucket/o') {
      const names = [...objects.keys()].filter((n) => n.startsWith(url.searchParams.get('prefix') ?? '')).sort();
      const from = Number(url.searchParams.get('pageToken') ?? 0);
      return send(200, { items: names.slice(from, from + 3).map(resource), nextPageToken: from + 3 < names.length ? String(from + 3) : undefined });
    }
    return send(400, { error: 'unexpected request' });
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return {
    objects,
    sessions,
    control,
    seen,
    origin,
    store: new GcsStore({ bucket: 'bucket', prefix, env: { STORAGE_EMULATOR_HOST: origin }, pause: async () => undefined, idleMs: 150 }),
    close: () => void (server.closeAllConnections(), server.close()),
  };
}

const DIGEST = (n: number) => `sha256:${String(n).padStart(64, '0')}`;
/** Cloud Run and Artifact Registry as far as the engine uses them, behind `fetch`. */
export function fakeGoogle() {
  const cloud: Cloud = { project: 'proj', region: 'europe-west1', repository: 'media-engine', image: 'worker', job: 'social-media', archiveJob: 'social-archive' };
  const image = (n: number) => `europe-west1-docker.pkg.dev/proj/media-engine/worker@${DIGEST(n)}`;
  type Job = RunJob & { version: number };
  const jobs = new Map<string, Job>();
  const executions = new Map<string, Execution & { args: string[]; env: Record<string, string>; job: string }>();
  /** tag → digest */
  const tags = new Map<string, string>();
  const calls: string[] = [];
  /** `lost`: the work is done and the answer never arrives. */
  const control: { before: (call: string) => number | 'lost' | undefined; steps: number; denied: string[]; /** An execution changes the version of its job. Not known whether Google does it. */ strict?: boolean } = { before: () => undefined, steps: 0, denied: [] };
  const addJob = (name: string, n: number, extra: Partial<RunJob> = {}) => {
    jobs.set(name, { name: `projects/proj/locations/europe-west1/jobs/${name}`, version: 1, etag: '"1"', template: { parallelism: 1, template: { maxRetries: 2, timeout: '2700s', serviceAccount: 'worker@proj', containers: [{ image: image(n), args: ['run'], resources: { limits: { cpu: '2', memory: '4Gi' } }, env: [{ name: 'A', value: 'b' }] } as { image: string }] } }, ...extra });
    return jobs.get(name)!;
  };
  const answer = (status: number, body: unknown = {}) => new Response(JSON.stringify(body), { status });
  const fetcher = async (input: string | URL | Request, init: RequestInit = {}): Promise<Response> => {
    const url = new URL(String(input));
    const method = init.method ?? 'GET';
    const what = `${method} ${url.pathname.split('/europe-west1/')[1]}`;
    calls.push(what);
    const failure = control.before(what);
    if (typeof failure === 'number') return answer(failure, { error: 'no' });
    const done = (status: number, body?: unknown) => {
      if (failure === 'lost') throw new TypeError('fetch failed');
      return answer(status, body);
    };
    const body = init.body ? (JSON.parse(String(init.body)) as Record<string, never>) : {};
    if (url.pathname.endsWith(':testIamPermissions')) return done(200, { permissions: (body as unknown as { permissions: string[] }).permissions.filter((p) => !control.denied.includes(p)) });
    const run = /\/jobs\/([a-z-]+)(?:(:run)|\/executions\/([\w-]+))?$/.exec(url.pathname);
    if (url.hostname === 'run.googleapis.com' && run) {
      const job = jobs.get(run[1]);
      if (!job) return done(404);
      if (run[3]) return executions.has(run[3]) ? done(200, executions.get(run[3])) : done(404);
      if (run[2]) {
        if (body.etag !== job.etag) return done(409);
        const name = `${run[1]}-${executions.size + 1}`;
        const override = (body as unknown as { overrides?: { containerOverrides: { args: string[]; env?: { name: string; value: string }[] }[] } }).overrides?.containerOverrides[0];
        executions.set(name, { name, job: run[1], startTime: new Date().toISOString(), args: override?.args ?? [], env: Object.fromEntries((override?.env ?? []).map((e) => [e.name, e.value])) });
        job.latestCreatedExecution = { name, createTime: new Date().toISOString() };
        // The job has changed: who starts another execution must have read it again.
        if (control.strict) job.etag = `"${job.version}.${executions.size}"`;
        return done(200, { metadata: { name: `projects/proj/locations/europe-west1/jobs/${run[1]}/executions/${name}` } });
      }
      if (method === 'PATCH') {
        if (body.etag !== job.etag) return done(409);
        const version = job.version + 1;
        jobs.set(run[1], { ...(body as unknown as RunJob), version, etag: `"${version}"`, terminalCondition: { state: 'CONDITION_SUCCEEDED' } });
        return done(200, { name: 'operations/1' });
      }
      return done(200, job);
    }
    const tag = /\/packages\/worker\/tags\/?([\w.-]*)$/.exec(url.pathname);
    const byDigest = /\/dockerImages\/worker@(sha256:\w+)$/.exec(url.pathname);
    if (byDigest) return done(200, { tags: [...tags].filter(([, d]) => d === byDigest[1]).map(([t]) => t) });
    if (tag && method === 'GET') return tags.has(tag[1]) ? done(200, { version: `x/versions/${tags.get(tag[1])}` }) : done(404);
    if (tag) {
      const name = tag[1] || url.searchParams.get('tagId')!;
      if (method === 'PATCH' && !tags.has(name)) return done(404);
      tags.set(name, String(body.version).split('/').at(-1)!);
      return done(200, {});
    }
    return answer(400, { error: `unexpected ${what}` });
  };
  const google = new GoogleCloud(cloud, { fetch: fetcher as typeof fetch, authorize: null, pause: async () => void control.steps++ });
  return { google, cloud, jobs, executions, tags, calls, control, addJob, image, digest: DIGEST };
}

/** Google Drive as far as the archive uses it. */
export async function fakeDrive() {
  type File = DriveFile & { appProperties: Record<string, string>; parents: string[]; mimeType: string; body?: Buffer };
  const files = new Map<string, File>();
  const sessions = new Map<string, { info: File; got: Buffer }>();
  const seen: string[] = [];
  const control: { fail: (req: IncomingMessage) => { status: number; reason?: string } | 'cut' | 'after' | undefined; damage: boolean } = { fail: () => undefined, damage: false };
  let ids = 0;
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url!, 'http://x');
    const parts: Buffer[] = [];
    for await (const c of req) parts.push(c as Buffer);
    const data = Buffer.concat(parts);
    seen.push(`${req.method} ${url.pathname}`);
    const failure = control.fail(req);
    if (failure === 'cut') return void req.socket.destroy();
    if (failure && failure !== 'after') return void res.writeHead(failure.status).end(JSON.stringify({ error: { errors: [{ reason: failure.reason }] } }));
    const send = (status: number, json?: unknown, headers: Record<string, string> = {}) => {
      if (failure === 'after') return void req.socket.destroy();
      res.writeHead(status, headers).end(json === undefined ? undefined : JSON.stringify(json));
    };
    const add = (info: File, body?: Buffer) => {
      files.set(info.id, { ...info, trashed: false, webViewLink: `https://drive.google.com/file/d/${info.id}/view`, ...(body ? { body, size: String(body.length), sha256Checksum: createHash('sha256').update(body).digest('hex'), md5Checksum: createHash('md5').update(body).digest('hex') } : {}) });
      return files.get(info.id);
    };
    if (url.pathname.startsWith('/session/')) {
      const session = sessions.get(url.pathname)!;
      const range = /^bytes (?:(\d+)-(\d+)|\*)\/(\d+)$/.exec(String(req.headers['content-range']))!;
      if (range[1] !== undefined) session.got = Buffer.concat([session.got.subarray(0, Number(range[1])), data]);
      if (session.got.length < Number(range[3])) return send(308, undefined, session.got.length ? { range: `bytes=0-${session.got.length - 1}` } : {});
      return send(200, add(session.info, control.damage ? Buffer.from('damaged') : session.got));
    }
    if (url.pathname === '/drive/v3/files/generateIds') return send(200, { ids: [`id-${++ids}`] });
    if (url.pathname === '/drive/v3/files' && req.method === 'GET') {
      const value = /value='((?:[^'\\]|\\.)*)'/.exec(url.searchParams.get('q')!)![1].replace(/\\(.)/g, '$1');
      return send(200, { files: [...files.values()].filter((f) => !f.trashed && f.appProperties.animapverse === value) });
    }
    if (req.method === 'POST') {
      const info = JSON.parse(data.toString()) as File;
      if (files.has(info.id)) return send(409, {});
      if (!url.pathname.startsWith('/upload/')) return send(200, add(info));
      const id = `/session/${sessions.size + 1}`;
      sessions.set(id, { info, got: Buffer.alloc(0) });
      return send(200, undefined, { location: `http://${req.headers.host}${id}` });
    }
    const one = files.get(url.pathname.split('/').at(-1)!);
    return one ? send(200, { ...one, body: undefined }) : send(404, {});
  });
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const pathOf = (id: string): string => [...(files.get(id)!.parents ?? []).map(pathOf), files.get(id)!.name].join('/');
  return {
    files, seen, control, pathOf,
    /** A new client remembers no folder, like a new execution. */
    client: () => new Drive({ origin, authorize: null, pause: async () => undefined }),
    stored: () => [...files.values()].filter((f) => f.body).map((f) => pathOf(f.id)).sort(),
    close: () => void (server.closeAllConnections(), server.close()),
  };
}
