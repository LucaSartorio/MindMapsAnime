/** Shared by the cloud tests: a small Cloud Storage that lives in this process and can misbehave on request. */
import { createHash } from 'node:crypto';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { GcsStore } from '../cloud/gcs';

type Stored = { body: Buffer; generation: number; metadata?: Record<string, string> };
export const COMMIT = 'a'.repeat(40);

export async function fakeBucket(prefix = '') {
  const objects = new Map<string, Stored>();
  const sessions = new Map<string, { name: string; info: { md5Hash?: string; metadata?: Record<string, string> }; got: Buffer; total: number }>();
  /** Called before every request; a returned status is sent instead of the real answer, `cut` drops the connection. */
  const control: { fail: (req: IncomingMessage) => number | 'cut' | 'after' | undefined; damage: boolean } = { fail: () => undefined, damage: false };
  const seen: string[] = [];
  let generation = 1000;
  const body = (req: IncomingMessage) => new Promise<Buffer>((resolve) => {
    const parts: Buffer[] = [];
    req.on('data', (c: Buffer) => parts.push(c)).on('end', () => resolve(Buffer.concat(parts)));
  });
  const resource = (name: string) => {
    const o = objects.get(name)!;
    return { name, size: String(o.body.length), generation: String(o.generation), md5Hash: createHash('md5').update(o.body).digest('base64'), metadata: o.metadata };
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
        sessions.set(id, { name, info: JSON.parse(data.toString()) as { md5Hash?: string }, got: Buffer.alloc(0), total: 0 });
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
      return void res.writeHead(200, { 'x-goog-generation': String(found.generation) }).end(found.body);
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
    control,
    seen,
    origin,
    store: new GcsStore({ bucket: 'bucket', prefix, env: { STORAGE_EMULATOR_HOST: origin }, pause: async () => undefined }),
    close: () => void (server.closeAllConnections(), server.close()),
  };
}
