import { createHash, randomBytes } from 'node:crypto';
import { createWriteStream, openSync, readSync, closeSync, statSync } from 'node:fs';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileSha256, produceFile } from '../media/files';
import { IntegrityError, objectName, PreconditionError, StoreError, type ObjectStore, type StoredObject } from './store';

/**
 * Cloud Storage through its JSON API: no SDK, no key file. The token comes from the metadata server of Cloud Run (the
 * job's service account); on a developer machine from CLOUDSDK_AUTH_ACCESS_TOKEN (`gcloud auth print-access-token`).
 * Temporary failures are repeated with growing pauses; everything else is an error at once.
 */
type Options = { bucket: string; prefix: string; env?: NodeJS.ProcessEnv; fetch?: typeof fetch; pause?: (ms: number) => Promise<void>; log?: (line: string) => void };
type Resource = { name: string; size?: string; generation: string; md5Hash?: string; metadata?: { sha256?: string } };

const ATTEMPTS = 6;
const CHUNK = 8 * 1024 * 1024; // multiple of 256 KiB, as the resumable protocol asks
const METADATA = 'http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token';
const temporary = (status: number) => status === 408 || status === 429 || status >= 500;
const mime = (name: string) => ({ json: 'application/json', mp4: 'video/mp4', m4a: 'audio/mp4', wav: 'audio/wav', png: 'image/png' })[name.split('.').pop()!] ?? 'text/plain; charset=utf-8';

function fileMd5(file: string): string {
  const hash = createHash('md5');
  const fd = openSync(file, 'r');
  const block = Buffer.allocUnsafe(1024 * 1024);
  try {
    for (let n = readSync(fd, block, 0, block.length, null); n > 0; n = readSync(fd, block, 0, block.length, null)) hash.update(block.subarray(0, n));
  } finally {
    closeSync(fd);
  }
  return hash.digest('base64');
}

export class GcsStore implements ObjectStore {
  private token: { value: string; until: number } | null = null;
  private readonly origin: string;
  private readonly emulator: boolean;
  private readonly fetch: typeof fetch;
  private readonly pause: (ms: number) => Promise<void>;

  constructor(private readonly options: Options) {
    const env = options.env ?? process.env;
    this.emulator = Boolean(env.STORAGE_EMULATOR_HOST);
    this.origin = (env.STORAGE_EMULATOR_HOST ?? 'https://storage.googleapis.com').replace(/\/$/, '');
    this.fetch = options.fetch ?? fetch;
    this.pause = options.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
  }
  get location(): string {
    return `gs://${this.options.bucket}/${this.options.prefix}`;
  }
  private full(name: string): string {
    return this.options.prefix + objectName(name);
  }
  private object(name: string): string {
    return `${this.origin}/storage/v1/b/${this.options.bucket}/o/${encodeURIComponent(this.full(name))}`;
  }

  /** The token never goes to an emulator and never to a log. */
  private async authorization(fresh = false): Promise<Record<string, string>> {
    if (this.emulator) return {};
    const own = (this.options.env ?? process.env).CLOUDSDK_AUTH_ACCESS_TOKEN;
    if (own) return { authorization: `Bearer ${own}` };
    if (fresh || !this.token || this.token.until < Date.now()) {
      const res = await this.fetch(METADATA, { headers: { 'metadata-flavor': 'Google' }, signal: AbortSignal.timeout(10_000) }).catch(() => null);
      if (!res) throw new StoreError('no Google credentials: not on Google Cloud and CLOUDSDK_AUTH_ACCESS_TOKEN is not set');
      if (!res.ok) throw new StoreError(`the metadata server answered ${res.status} to the token request`);
      const body = (await res.json()) as { access_token: string; expires_in: number };
      this.token = { value: body.access_token, until: Date.now() + (body.expires_in - 120) * 1000 };
    }
    return { authorization: `Bearer ${this.token.value}` };
  }

  /** One request, repeated while the failure is temporary. `accept` = statuses the caller handles. */
  private async call(what: string, url: string, init: RequestInit & { headers?: Record<string, string> } = {}, accept: number[] = []): Promise<{ res: Response; attempt: number }> {
    let why = '';
    let renewed = false;
    for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
      const auth = await this.authorization(renewed);
      try {
        const res = await this.fetch(url, { ...init, headers: { ...init.headers, ...auth }, signal: AbortSignal.timeout(300_000) });
        if (res.ok || accept.includes(res.status)) return { res, attempt };
        why = `${res.status} ${(await res.text()).replace(/\s+/g, ' ').slice(0, 200)}`;
        if (res.status === 401 && !renewed) {
          renewed = true;
          continue;
        }
        if (!temporary(res.status)) throw new StoreError(`${what}: ${why}`);
      } catch (err) {
        if (err instanceof StoreError) throw err;
        why = (err as Error).cause ? String(((err as Error).cause as Error).message ?? (err as Error).cause) : (err as Error).message;
      }
      if (attempt < ATTEMPTS) {
        this.options.log?.(`⚠ ${what}: ${why}; attempt ${attempt} of ${ATTEMPTS}`);
        await this.pause(Math.min(30_000, 500 * 2 ** attempt) * (0.5 + Math.random() / 2));
      }
    }
    throw new StoreError(`${what}: no success after ${ATTEMPTS} attempts (${why})`);
  }

  async read(name: string): Promise<{ text: string; generation: string } | null> {
    const { res } = await this.call(`read ${name}`, `${this.object(name)}?alt=media`, {}, [404]);
    if (res.status === 404) return null;
    const generation = res.headers.get('x-goog-generation');
    if (!generation) throw new StoreError(`read ${name}: no generation in the answer`);
    return { text: await res.text(), generation };
  }

  async write(name: string, text: string, ifGeneration?: string): Promise<string> {
    const condition = ifGeneration === undefined ? '' : `&ifGenerationMatch=${encodeURIComponent(ifGeneration)}`;
    const url = `${this.origin}/upload/storage/v1/b/${this.options.bucket}/o?uploadType=multipart${condition}`;
    const boundary = randomBytes(16).toString('hex');
    const resource = JSON.stringify({ name: this.full(name), contentType: mime(name) });
    const body = `--${boundary}\r\ncontent-type: application/json; charset=utf-8\r\n\r\n${resource}\r\n--${boundary}\r\ncontent-type: ${mime(name)}\r\n\r\n${text}\r\n--${boundary}--`;
    const { res, attempt } = await this.call(`write ${name}`, url, { method: 'POST', body, headers: { 'content-type': `multipart/related; boundary=${boundary}` } }, [412]);
    if (res.status === 412) {
      // After a lost answer the refusal may be caused by our own first write.
      const now = attempt > 1 ? await this.read(name) : null;
      if (now?.text === text) return now.generation;
      throw new PreconditionError(name);
    }
    return ((await res.json()) as Resource).generation;
  }

  /** Resumable upload; the MD5 sent first makes Cloud Storage refuse a file that arrived different. */
  async upload(name: string, file: string, digest: string): Promise<void> {
    const total = statSync(file).size;
    const md5 = fileMd5(file);
    const start = await this.call(`upload ${name}`, `${this.origin}/upload/storage/v1/b/${this.options.bucket}/o?uploadType=resumable&name=${encodeURIComponent(this.full(name))}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-upload-content-type': mime(name), 'x-upload-content-length': String(total) },
      body: JSON.stringify({ md5Hash: md5, contentType: mime(name), metadata: { sha256: digest } }),
    });
    const session = start.res.headers.get('location');
    if (!session) throw new StoreError(`upload ${name}: no upload session`);
    if (new URL(session).origin !== new URL(this.origin).origin) throw new StoreError(`upload ${name}: unexpected upload address`);
    const fd = openSync(file, 'r');
    try {
      let failures = 0;
      for (let at = 0; ; ) {
        const chunk = Buffer.allocUnsafe(Math.min(CHUNK, total - at));
        readSync(fd, chunk, 0, chunk.length, at);
        let res: Response | null = null;
        let why = '';
        try {
          res = await this.fetch(session, { method: 'PUT', body: chunk, headers: { 'content-range': `bytes ${at}-${at + chunk.length - 1}/${total}` }, signal: AbortSignal.timeout(300_000) });
          if (res.status !== 200 && res.status !== 201 && res.status !== 308) why = `${res.status} ${(await res.text()).slice(0, 200)}`;
        } catch (err) {
          why = (err as Error).message;
        }
        if (why) {
          if ((res && !temporary(res.status)) || ++failures >= ATTEMPTS) throw new StoreError(`upload ${name}: ${why}`);
          this.options.log?.(`⚠ upload ${name}: ${why}; continuing from what has arrived`);
          await this.pause(Math.min(30_000, 500 * 2 ** failures));
          // Ask how much is already there and go on from that byte.
          res = await this.fetch(session, { method: 'PUT', headers: { 'content-range': `bytes */${total}` }, signal: AbortSignal.timeout(60_000) }).catch(() => null);
          if (!res || (res.status !== 308 && !res.ok)) continue;
        }
        if (res!.ok) {
          const done = (await res!.json()) as Resource;
          if (done.md5Hash !== md5 || Number(done.size) !== total) throw new IntegrityError(`${name}: Cloud Storage holds a different file`);
          return;
        }
        const range = /bytes=0-(\d+)/.exec(res!.headers.get('range') ?? '');
        at = range ? Number(range[1]) + 1 : 0;
      }
    } finally {
      closeSync(fd);
    }
  }

  async download(name: string, file: string, digest: string): Promise<true | null> {
    for (let attempt = 1; ; attempt++) {
      const { res } = await this.call(`download ${name}`, `${this.object(name)}?alt=media`, {}, [404]);
      if (res.status === 404) return null;
      try {
        await produceFile(file, async (tmp) => {
          await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), createWriteStream(tmp));
          if (fileSha256(tmp) !== digest) throw new IntegrityError(`${name}: unexpected SHA-256`);
        });
        return true;
      } catch (err) {
        // A cut connection can be repeated; a file that stays different can't.
        if (attempt >= 3) throw err;
        this.options.log?.(`⚠ download ${name}: ${(err as Error).message}; trying again`);
        await this.pause(1000 * attempt);
      }
    }
  }

  async list(prefix: string): Promise<StoredObject[]> {
    const found: StoredObject[] = [];
    let page = '';
    do {
      const url = `${this.origin}/storage/v1/b/${this.options.bucket}/o?prefix=${encodeURIComponent(this.options.prefix + prefix)}&fields=${encodeURIComponent('nextPageToken,items(name,size,generation,metadata)')}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`;
      const body = (await (await this.call(`list ${prefix}`, url)).res.json()) as { items?: Resource[]; nextPageToken?: string };
      for (const o of body.items ?? []) found.push({ name: o.name.slice(this.options.prefix.length), bytes: Number(o.size), generation: o.generation, sha256: o.metadata?.sha256 ?? null });
      page = body.nextPageToken ?? '';
    } while (page);
    return found;
  }

  async remove(name: string, ifGeneration?: string): Promise<void> {
    const condition = ifGeneration === undefined ? '' : `?ifGenerationMatch=${encodeURIComponent(ifGeneration)}`;
    const { res } = await this.call(`delete ${name}`, `${this.object(name)}${condition}`, { method: 'DELETE' }, [404, 412]);
    if (res.status === 412) throw new PreconditionError(name);
  }
}
