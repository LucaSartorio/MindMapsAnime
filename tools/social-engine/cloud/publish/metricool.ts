import { createHash } from 'node:crypto';
import { closeSync, mkdtempSync, openSync, readSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { backoff, reason, temporary } from '../http';
import { romeTime, TIME_ZONE } from '../schedule';
import type { ObjectStore } from '../store';
import type { FileRef } from './manifest';
import { ProviderError, type NewPost, type PlannedPost, type PostStatus, type PublishingProvider, type RemoteMedia } from './provider';

/**
 * Metricool's REST API, as documented in https://app.metricool.com/api/swagger.json on 2026-12-29. The only file of the
 * repository that knows it (tests/publication.test.ts). It needs a plan with API access (Advanced or Custom) and a token:
 * without them it is never built, and the ChatGPT connector goes on doing this work. Checked here against a simulated
 * server only: never against the real one.
 */
export type MetricoolAccount = { token: string; userId: string; blogId: string };
/** `account` is asked for when it is needed, so that a missing secret stops the publishing and nothing else. */
export type MetricoolOptions = { account: () => Promise<string>; store: ObjectStore; fetch?: typeof fetch; pause?: (ms: number) => Promise<void>; log?: (line: string) => void; now?: () => Date };

const API = 'https://app.metricool.com/api';
const PART = 8 * 1024 * 1024;
/** Below this size Metricool wants the file in one piece. */
const SIMPLE = 5 * 1024 * 1024;
const TRIES = 4;
/** Presigned addresses that end sooner than this are asked for again. */
const MARGIN_MS = 60_000;
const STATUS: Record<string, PostStatus> = { PENDING: 'scheduled', PUBLISHING: 'scheduled', PUBLISHED: 'published', ERROR: 'failed', AWAITING_CONFIRMATION: 'review', DRAFT: 'review' };

export function parseAccount(text: string): MetricoolAccount {
  const wrong = new Error('the Metricool secret must be {"token": "…", "userId": "123", "blogId": "456"}');
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw wrong; // without the text: it is a secret
  }
  const { token, userId, blogId } = raw ?? {};
  if (typeof token !== 'string' || !/^[\x21-\x7e]{16,500}$/.test(token) || !/^\d{1,15}$/.test(String(userId)) || !/^\d{1,15}$/.test(String(blogId))) throw wrong;
  return { token, userId: String(userId), blogId: String(blogId) };
}

type Raw = { id?: number | string; uuid?: string; text?: string; draft?: boolean; autoPublish?: boolean; media?: unknown[]; videoThumbnailUrl?: string | null; publicationDate?: { dateTime?: string; timezone?: string }; providers?: { network?: string; status?: string; publicUrl?: string; detailedStatus?: string }[] };
type Upload = { key: string; bucket: string; expiresAt: string; uploadType: string; fileUrl?: string; presignedUrl?: string; uploadId?: string; parts?: { partNumber: number; presignedUrl: string }[] };

export class MetricoolApi implements PublishingProvider {
  readonly name = 'metricool-api';
  private readonly fetch: typeof fetch;
  private readonly pause: (ms: number) => Promise<void>;
  private readonly now: () => Date;
  private known: MetricoolAccount | null = null;
  constructor(private readonly o: MetricoolOptions) {
    this.fetch = o.fetch ?? fetch;
    this.pause = o.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    this.now = o.now ?? (() => new Date());
  }

  private async account(): Promise<MetricoolAccount> {
    try {
      return (this.known ??= parseAccount(await this.o.account()));
    } catch (err) {
      throw new ProviderError('credentials', `Metricool account: ${(err as Error).message}`);
    }
  }

  async planner(from: Date, to: Date): Promise<PlannedPost[]> {
    const { blogId } = await this.account();
    const local = (d: Date) => `${romeTime(d).date}T${romeTime(d).time}:00`;
    const { data } = await this.read<{ data?: Raw[] }>('planner', 'GET', '/v2/scheduler/posts', { start: local(from), end: local(to), timezone: TIME_ZONE });
    if (!Array.isArray(data)) throw new ProviderError('temporary', 'planner: the answer has no list of posts');
    return data.map((p) => this.post(p, blogId)).filter((p): p is PlannedPost => p !== null);
  }

  private post(p: Raw, blogId: string): PlannedPost | null {
    const { dateTime, timezone } = p.publicationDate ?? {};
    if (!dateTime) return null;
    const uuid = p.uuid ?? null;
    return {
      id: p.id === undefined ? null : String(p.id),
      uuid,
      at: instant(dateTime, timezone ?? TIME_ZONE).toISOString(),
      text: p.text ?? '',
      plannerUrl: uuid && `https://app.metricool.com/planner/calendar?blogId=${blogId}&openWithPostUuid=${uuid}`,
      hasMedia: Boolean(p.media?.length),
      hasCover: Boolean(p.videoThumbnailUrl),
      networks: (p.providers ?? []).map((x) => ({
        network: String(x.network ?? '').toLowerCase(),
        // An unknown state is not a success.
        status: p.draft || p.autoPublish === false ? 'review' : (STATUS[String(x.status ?? 'PENDING')] ?? 'review'),
        publicUrl: x.publicUrl || null,
        detail: x.detailedStatus || null,
      })),
    };
  }

  /** The official way in: the file goes from the private bucket to the storage of Metricool, no address of ours is public. */
  async upload(file: FileRef): Promise<RemoteMedia> {
    if (!file.object || !file.sha256) throw new ProviderError('rejected', `${file.name} is not in the store`);
    const dir = mkdtempSync(path.join(tmpdir(), 'social-publish-'));
    const local = path.join(dir, 'media');
    try {
      if (!(await this.o.store.download(file.object, local, file.sha256))) throw new ProviderError('rejected', `${file.object} is no longer in the store`);
      const size = statSync(local).size;
      const step = size < SIMPLE ? size : PART;
      const pieces: { start: number; end: number; body: Buffer; hash: string }[] = [];
      const fd = openSync(local, 'r');
      try {
        for (let start = 0; start < size; start += step) {
          const body = Buffer.alloc(Math.min(step, size - start));
          readSync(fd, body, 0, body.length, start);
          pieces.push({ start, end: start + body.length, body, hash: createHash('sha256').update(body).digest('base64') });
        }
      } finally {
        closeSync(fd);
      }
      // A transaction that ends half way is begun again once, with new addresses.
      for (let turn = 1; ; turn++) {
        const { data: t } = await this.read<{ data: Upload }>('upload', 'PUT', '/v2/media/s3/upload-transactions', {}, { resourceType: 'planner', contentType: file.mimeType, fileExtension: file.mimeType === 'video/mp4' ? 'mp4' : file.mimeType === 'image/jpeg' ? 'jpg' : 'png', parts: pieces.map((p) => ({ size: p.body.length, startByte: p.start, endByte: p.end, hash: p.hash })) });
        const simple = t.uploadType === 'SIMPLE';
        const tags: { partNumber: number; etag: string }[] = [];
        let again = false;
        for (const [i, p] of pieces.entries()) {
          if (Date.parse(t.expiresAt) - this.now().getTime() < MARGIN_MS) {
            again = true;
            break;
          }
          const part = t.parts?.[i];
          const address = simple ? t.presignedUrl : part?.presignedUrl;
          if (!address) throw new ProviderError('temporary', 'upload: the answer has no address for a part');
          // Here it is the storage that answers, not Metricool: a refusal is about this address, never about the account or the post.
          const res = await this.send('upload of a part', address, { method: 'PUT', body: new Uint8Array(p.body), headers: { 'content-type': file.mimeType, 'x-amz-checksum-sha256': p.hash } }, true).catch((err: ProviderError) => {
            if (err.kind === 'temporary') throw err;
            if (turn > 1) throw new ProviderError('temporary', err.message);
            return null;
          });
          if (!res) {
            again = true;
            break;
          }
          tags.push({ partNumber: part?.partNumber ?? i + 1, etag: res.headers.get('etag') ?? '' });
        }
        if (again) {
          if (turn > 1) throw new ProviderError('temporary', 'upload: the addresses of Metricool end before the file is there');
          continue;
        }
        const { data } = await this.read<{ data: { fileUrl: string; convertedFileUrl?: string } }>('end of the upload', 'PATCH', '/v2/media/s3/upload-transactions', {}, simple ? { simple: { fileUrl: t.fileUrl } } : { multipart: { uploadId: t.uploadId, key: t.key, parts: tags } });
        const url = data.convertedFileUrl ?? data.fileUrl;
        if (!url) throw new ProviderError('temporary', 'end of the upload: no address in the answer');
        return { url, expiresAt: null };
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }

  async create({ post, at, media, cover }: NewPost): Promise<void> {
    const { date, time } = romeTime(new Date(at));
    const body = {
      text: post.text,
      publicationDate: { dateTime: `${date}T${time}:00`, timezone: TIME_ZONE },
      providers: post.networks.map((network) => ({ network })),
      media: [media.url],
      saveExternalMediaFiles: true,
      autoPublish: true,
      draft: false,
      ...(cover ? { videoThumbnailUrl: cover.url } : {}),
      ...post.settings,
    };
    await this.once('create', 'POST', '/v2/scheduler/posts', {}, body);
  }

  // --- requests -------------------------------------------------------------------
  private async url(route: string, query: Record<string, string>): Promise<string> {
    const { userId, blogId } = await this.account();
    return `${API}${route}?${new URLSearchParams({ ...query, userId, blogId })}`;
  }
  private async init(method: string, body?: unknown): Promise<RequestInit> {
    return { method, headers: { 'X-Mc-Auth': (await this.account()).token, ...(body ? { 'content-type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) };
  }
  /** Requests that may be repeated without consequences. */
  private async read<T>(what: string, method: string, route: string, query: Record<string, string>, body?: unknown): Promise<T> {
    const res = await this.send(what, await this.url(route, query), await this.init(method, body), true);
    return this.json<T>(what, res);
  }
  /** One request and no more: what fails after leaving may have been done. */
  private async once(what: string, method: string, route: string, query: Record<string, string>, body: unknown): Promise<void> {
    await this.send(what, await this.url(route, query), await this.init(method, body), false);
  }
  private async json<T>(what: string, res: Response): Promise<T> {
    try {
      return (await res.json()) as T;
    } catch {
      throw new ProviderError('temporary', `${what}: the answer is not JSON`);
    }
  }

  private async send(what: string, url: string, init: RequestInit, again: boolean): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
      let failure: ProviderError;
      try {
        const res = await this.fetch(url, { ...init, signal: AbortSignal.timeout(init.body instanceof Uint8Array ? 300_000 : 60_000) });
        if (res.ok) return res;
        failure = await this.refusal(what, res, again);
      } catch (err) {
        if (err instanceof ProviderError) throw err;
        failure = new ProviderError(again ? 'temporary' : 'unknown', `${what}: ${this.clean(reason(err))}`);
      }
      if (!again || failure.kind !== 'temporary' || attempt >= TRIES) throw failure;
      this.o.log?.(`⚠ ${failure.message}; attempt ${attempt} of ${TRIES}`);
      await this.pause(Math.max(backoff(attempt + 1), Math.min(failure.retryAfterMs ?? 0, 60_000)));
    }
  }
  private async refusal(what: string, res: Response, again: boolean): Promise<ProviderError> {
    const text = `${what}: ${res.status} ${this.clean(await res.text().catch(() => ''))}`;
    if (res.status === 401) return new ProviderError('credentials', text);
    if (res.status === 403) return new ProviderError('plan', `${text} (token refused, or a plan without this function)`);
    if (res.status === 429) {
      const after = Number(res.headers.get('retry-after'));
      return new ProviderError('temporary', text, Number.isFinite(after) && after > 0 ? after * 1000 : null);
    }
    // An error of the server while it creates does not say how far it went.
    if (temporary(res.status)) return new ProviderError(again ? 'temporary' : 'unknown', text);
    return new ProviderError('rejected', text);
  }
  /** Never the token, nor addresses that carry their own permission. */
  private clean(text: string): string {
    return (this.known ? text.split(this.known.token).join('***') : text).replace(/\s+/g, ' ').replace(/(https?:\/\/[^\s?"]+)\?[^\s"]*/g, '$1').slice(0, 300);
  }
}

/** The moment when the clocks of that zone show that date and time. */
function instant(dateTime: string, zone: string): Date {
  const wanted = Date.parse(`${dateTime.slice(0, 19)}Z`);
  const format = new Intl.DateTimeFormat('en-CA', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
  let at = wanted;
  for (let i = 0; i < 2; i++) {
    const p = Object.fromEntries(format.formatToParts(new Date(at)).map((x) => [x.type, x.value]));
    at += wanted - Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
  }
  return new Date(at);
}
