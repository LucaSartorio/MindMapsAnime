import { createHash, randomBytes } from 'node:crypto';
import { closeSync, createWriteStream, mkdirSync, openSync, readSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileSha256 } from '../media/files';
import { backoff, GoogleHttp, googleIdentity, reason, temporary, TIMEOUT, type Authorize } from './http';
import { sendFile } from './resumable';
import { IntegrityError, objectName, PreconditionError, StoreError, type ObjectStore, type Progress, type StoredObject } from './store';

/**
 * Cloud Storage through its JSON API: on Cloud Run with the identity of the job, on a person's machine after
 * `gcloud auth application-default login` (http.ts).
 */
type Options = { bucket: string; prefix: string; env?: NodeJS.ProcessEnv; fetch?: typeof fetch; pause?: (ms: number) => Promise<void>; authorize?: Authorize; log?: (line: string) => void; idleMs?: number };
type Resource = { name: string; size?: string; generation: string; timeCreated: string; md5Hash?: string; metadata?: { sha256?: string } };

/** Broken connections accepted for one file (three in a row without a single new byte are enough to stop). */
const DOWNLOAD_ATTEMPTS = 12;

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

/** What has arrived of a file, under a name that says which file it must become. */
export const partialOf = (file: string, digest: string): string => `${file}.${digest.slice(0, 12)}.partial`;

export class GcsStore implements ObjectStore {
  private readonly origin: string;
  private readonly http: GoogleHttp;

  constructor(private readonly options: Options) {
    const env = options.env ?? process.env;
    this.origin = (env.STORAGE_EMULATOR_HOST ?? 'https://storage.googleapis.com').replace(/\/$/, '');
    // An emulator gets no identity.
    const authorize = env.STORAGE_EMULATOR_HOST ? null : async () => options.authorize ?? (await googleIdentity('https://www.googleapis.com/auth/devstorage.read_write'));
    this.http = new GoogleHttp({ authorize, fetch: options.fetch, pause: options.pause, log: options.log });
  }
  private get idleMs(): number {
    return this.options.idleMs ?? TIMEOUT.idle;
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

  async read(name: string): Promise<{ text: string; generation: string } | null> {
    const { res } = await this.http.call(`read ${name}`, `${this.object(name)}?alt=media`, {}, { accept: [404] });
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
    const { res, attempt } = await this.http.call(`write ${name}`, url, { method: 'POST', body, headers: { 'content-type': `multipart/related; boundary=${boundary}` } }, { accept: [412] });
    if (res.status === 412) {
      // After a lost answer the refusal may be caused by our own first write.
      const now = attempt > 1 ? await this.read(name) : null;
      if (now?.text === text) return now.generation;
      throw new PreconditionError(name);
    }
    return ((await res.json()) as Resource).generation;
  }

  /** Why nothing can be written in a folder, or null. An upload is opened and cancelled: no object is ever made. */
  async canWrite(folder: string): Promise<string | null> {
    const name = this.full(`${folder}/access-check`);
    const { res } = await this.http.call(`open an upload in ${folder}/`, `${this.origin}/upload/storage/v1/b/${this.options.bucket}/o?uploadType=resumable&name=${encodeURIComponent(name)}`, { method: 'POST' }, { accept: [401, 403, 404] });
    if (!res.ok) return `${res.status} ${(await res.text()).replace(/\s+/g, ' ').slice(0, 200)}`;
    const session = res.headers.get('location');
    // Not cancelled = it ends by itself after a week, empty.
    if (session && new URL(session).origin === new URL(this.origin).origin) await this.http.once(session, { method: 'DELETE', signal: AbortSignal.timeout(TIMEOUT.small) }, { anonymous: true }).catch(() => undefined);
    return null;
  }

  /** Resumable upload; the MD5 sent first makes Cloud Storage refuse a file that arrived different. */
  async upload(name: string, file: string, digest: string): Promise<void> {
    const total = statSync(file).size;
    const md5 = fileMd5(file);
    const start = await this.http.call(`upload ${name}`, `${this.origin}/upload/storage/v1/b/${this.options.bucket}/o?uploadType=resumable&name=${encodeURIComponent(this.full(name))}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-upload-content-type': mime(name), 'x-upload-content-length': String(total) },
      body: JSON.stringify({ md5Hash: md5, contentType: mime(name), metadata: { sha256: digest } }),
    });
    const session = start.res.headers.get('location');
    if (!session) throw new StoreError(`upload ${name}: no upload session`);
    if (new URL(session).origin !== new URL(this.origin).origin) throw new StoreError(`upload ${name}: unexpected upload address`);
    const done = await sendFile<Resource>(this.http, `upload ${name}`, session, file);
    if (done.md5Hash !== md5 || Number(done.size) !== total) throw new IntegrityError(`${name}: Cloud Storage holds a different file`);
  }

  /**
   * There is no limit on how long a file may take, only on how long nothing arrives: a slow line finishes. What has
   * arrived stays in `<file>.<hash>.partial`, and both a broken connection and the next run go on from its last byte.
   */
  async download(name: string, file: string, digest: string, progress: Progress = () => undefined): Promise<true | null> {
    mkdirSync(path.dirname(file), { recursive: true });
    const partial = partialOf(file, digest);
    const size = () => statSync(partial, { throwIfNoEntry: false })?.size ?? 0;
    const url = `${this.object(name)}?alt=media`;
    let idle = 0;
    let damaged = false;
    for (let failures = 0; ; ) {
      const from = size();
      let why: string;
      const stop = new AbortController();
      const alive = () => {
        clearTimeout(timer);
        timer = setTimeout(() => stop.abort(new Error(`nothing arrived for ${this.idleMs / 1000}s`)), this.idleMs);
      };
      let timer = setTimeout(() => undefined, 0);
      alive();
      try {
        const res = await this.http.once(url, { headers: from ? { range: `bytes=${from}-` } : {}, signal: stop.signal }, { fresh: failures > 0 });
        if (res.status === 404) return null;
        if (res.ok) {
          // 200 = the whole file from its first byte, whatever was asked.
          let at = res.status === 206 ? from : 0;
          progress(at);
          const count = new Transform({
            transform(block: Buffer, _encoding, next) {
              alive();
              progress((at += block.length));
              next(null, block);
            },
          });
          await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), count, createWriteStream(partial, { flags: at ? 'a' : 'w' }), { signal: stop.signal });
        } else if (res.status !== 416) {
          why = `${res.status} ${(await res.text()).replace(/\s+/g, ' ').slice(0, 200)}`;
          if (!temporary(res.status) && !(res.status === 401 && !failures)) throw new StoreError(`download ${name}: ${why}`);
          throw new Error(why);
        }
        // 416 = nothing after the last byte we have: complete, or not this file.
        if (size() > 0 && fileSha256(partial) === digest) {
          renameSync(partial, file);
          return true;
        }
        rmSync(partial, { force: true });
        // Once: what was on disk may have been of another version. Twice: the store holds something else.
        if (damaged || !from) throw new IntegrityError(`${name}: unexpected SHA-256`);
        damaged = true;
        why = 'the part already here does not belong to this file, from the start';
      } catch (err) {
        if (err instanceof StoreError || err instanceof IntegrityError) throw err;
        why = reason(stop.signal.aborted ? (stop.signal.reason as Error) : err);
      } finally {
        clearTimeout(timer);
      }
      failures++;
      idle = size() > from ? 0 : idle + 1;
      if (idle >= 3 || failures >= DOWNLOAD_ATTEMPTS) throw new StoreError(`download ${name}: ${why} (${size()} bytes are kept, the same command goes on from there)`, true);
      this.http.log(`⚠ download ${name}: ${why}; going on from byte ${size()}`);
      await this.http.pause(backoff(idle + 1));
    }
  }

  async list(prefix: string): Promise<StoredObject[]> {
    const found: StoredObject[] = [];
    let page = '';
    do {
      const url = `${this.origin}/storage/v1/b/${this.options.bucket}/o?prefix=${encodeURIComponent(this.options.prefix + prefix)}&fields=${encodeURIComponent('nextPageToken,items(name,size,generation,timeCreated,metadata)')}${page ? `&pageToken=${encodeURIComponent(page)}` : ''}`;
      const body = (await (await this.http.call(`list ${prefix}`, url)).res.json()) as { items?: Resource[]; nextPageToken?: string };
      for (const o of body.items ?? []) found.push({ name: o.name.slice(this.options.prefix.length), bytes: Number(o.size), generation: o.generation, sha256: o.metadata?.sha256 ?? null, createdAt: o.timeCreated });
      page = body.nextPageToken ?? '';
    } while (page);
    return found;
  }

  async remove(name: string, ifGeneration?: string): Promise<void> {
    const condition = ifGeneration === undefined ? '' : `?ifGenerationMatch=${encodeURIComponent(ifGeneration)}`;
    const { res } = await this.http.call(`delete ${name}`, `${this.object(name)}${condition}`, { method: 'DELETE' }, { accept: [404, 412] });
    if (res.status === 412) throw new PreconditionError(name);
  }
}
