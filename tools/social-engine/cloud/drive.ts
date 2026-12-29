import { readFileSync, statSync } from 'node:fs';
import { TemporaryError } from './errors';
import { GoogleHttp, type Authorize, type HttpOptions } from './http';
import { sendFile } from './resumable';
import { IntegrityError, StoreError } from './store';

/**
 * Google Drive as an archive, with the identity of a PERSON (OAuth): a service account has no space of its own in Drive,
 * and sharing a folder with it does not change who owns, and pays for, the files it uploads. The permission asked is
 * `drive.file`: this program sees the files it created and nothing else of the owner's Drive.
 */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';
const FOLDER = 'application/vnd.google-apps.folder';
/** Written on every file and folder: found again by this, whatever the owner renames or moves. */
const KEY = 'animapverse';
const FIELDS = 'id,name,size,sha256Checksum,md5Checksum,webViewLink,trashed';
export type DriveFile = { id: string; name: string; size?: string; sha256Checksum?: string; md5Checksum?: string; webViewLink?: string; trashed?: boolean };
export type DriveUpload = { itemId: string; name: string; mimeType: string; file: string; sha256: string; folder: string[]; description?: string };
/** Needs a person: permission withdrawn, or no space left. A `StoreError` that asking again does not change. */
export class DriveError extends StoreError {}
/** The id is spent (its file was put in the bin or deleted by the owner): the next attempt needs a new one. */
export class LostIdError extends IntegrityError {}

/** Credentials written once by `social:cloud:drive-login`, given to the archive job by Secret Manager as a file. */
export function driveIdentity(env: NodeJS.ProcessEnv = process.env): () => Promise<Authorize> {
  return async () => {
    const file = env.SOCIAL_DRIVE_CREDENTIALS;
    if (!file) throw new DriveError('SOCIAL_DRIVE_CREDENTIALS is not set: Google Drive is not connected (docs/SOCIAL_CLOUD.md › Archive on Google Drive)');
    let saved: { client_id?: string; client_secret?: string; refresh_token?: string };
    try {
      saved = JSON.parse(readFileSync(file, 'utf8')) as typeof saved;
    } catch {
      throw new DriveError('the Google Drive credentials can not be read: connect Drive again');
    }
    if (!saved.client_id || !saved.client_secret || !saved.refresh_token) throw new DriveError('the Google Drive credentials are not complete: connect Drive again');
    const { UserRefreshClient } = await import('google-auth-library');
    const client = new UserRefreshClient({ clientId: saved.client_id, clientSecret: saved.client_secret, refreshToken: saved.refresh_token });
    return async () => {
      try {
        return Object.fromEntries(await client.getRequestHeaders());
      } catch (err) {
        const text = (err as Error).message;
        if (/invalid_grant|invalid_client|unauthorized_client/.test(text)) throw new DriveError(`Google no longer accepts the permission given to Drive (${text}): connect Drive again`);
        throw new TemporaryError(`Google sign-in: ${text}`);
      }
    };
  };
}

export type DriveOptions = Partial<HttpOptions> & { origin?: string; root?: string };
export class Drive {
  private readonly http: GoogleHttp;
  private readonly origin: string;
  private readonly root: string;
  private readonly folders = new Map<string, string>();

  constructor({ origin = 'https://www.googleapis.com', root = 'AniMapVerse Social', ...options }: DriveOptions = {}) {
    this.http = new GoogleHttp({ authorize: driveIdentity(), ...options });
    this.origin = origin;
    this.root = root;
  }

  /** Drive answers 403 both to "slower, please" and to "no": only the reason tells them apart. */
  private async ask<T>(what: string, url: string, init: RequestInit & { headers?: Record<string, string> } = {}, accept: number[] = []): Promise<{ status: number; body: T; headers: Headers }> {
    for (let turn = 1; ; turn++) {
      const { res } = await this.http.call(what, url, init, { accept: [403, ...accept] });
      const text = await res.text();
      if (res.status !== 403) return { status: res.status, body: (text && res.ok ? JSON.parse(text) : null) as T, headers: res.headers };
      const why = /"reason":\s*"([A-Za-z]+)"/.exec(text)?.[1] ?? 'forbidden';
      if (/quotaExceeded/i.test(why) && /storage/i.test(why)) throw new DriveError(`${what}: no space left in Google Drive`);
      if (!/rateLimit|dailyLimit|sharingRate/i.test(why)) throw new DriveError(`${what}: refused by Google Drive (${why})`);
      if (turn >= 5) throw new StoreError(`${what}: Google Drive asks to slow down (${why})`, true);
      await this.http.pause(2000 * 2 ** turn);
    }
  }

  private async find(value: string): Promise<DriveFile[]> {
    const q = `appProperties has { key='${KEY}' and value='${value.replace(/[\\']/g, '\\$&')}' } and trashed=false`;
    const { body } = await this.ask<{ files?: DriveFile[] }>('search in Drive', `${this.origin}/drive/v3/files?q=${encodeURIComponent(q)}&orderBy=createdTime&pageSize=10&spaces=drive&fields=${encodeURIComponent(`files(${FIELDS})`)}`);
    return body.files ?? [];
  }

  /** Id chosen before the upload and kept with the item: the same id can not be created twice. */
  async newId(): Promise<string> {
    const { body } = await this.ask<{ ids: string[] }>('ask Drive for an id', `${this.origin}/drive/v3/files/generateIds?count=1&space=drive&type=files`);
    return body.ids[0];
  }

  private async folder(parts: string[]): Promise<string> {
    const key = parts.join('/');
    const known = this.folders.get(key);
    if (known) return known;
    const parent = parts.length > 1 ? await this.folder(parts.slice(0, -1)) : null;
    const [found] = await this.find(`folder:${key}`);
    let id = found?.id;
    if (!id) {
      id = await this.newId();
      const body = JSON.stringify({ id, name: parts.at(-1), mimeType: FOLDER, appProperties: { [KEY]: `folder:${key}` }, ...(parent ? { parents: [parent] } : {}) });
      // 409 = our own first request, whose answer was lost.
      await this.ask(`create folder ${key}`, `${this.origin}/drive/v3/files?fields=id`, { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body }, [409]);
    }
    this.folders.set(key, id);
    return id;
  }

  async get(id: string): Promise<DriveFile | null> {
    const { status, body } = await this.ask<DriveFile>('read from Drive', `${this.origin}/drive/v3/files/${encodeURIComponent(id)}?fields=${encodeURIComponent(FIELDS)}`, {}, [404]);
    return status === 404 ? null : body;
  }

  /** Space of the whole account, as Drive counts it. `limitBytes` null = no limit. */
  async space(): Promise<{ usedBytes: number; limitBytes: number | null }> {
    const { body } = await this.ask<{ storageQuota: { usage: string; limit?: string } }>('ask Drive for its space', `${this.origin}/drive/v3/about?fields=storageQuota(limit,usage)`);
    return { usedBytes: Number(body.storageQuota.usage), limitBytes: body.storageQuota.limit ? Number(body.storageQuota.limit) : null };
  }

  /** Permission, space and hash with a file of a few bytes; it stays, one for all the checks. */
  async check(file: string, digest: string): Promise<DriveFile> {
    return (await this.put({ itemId: `check:${digest.slice(0, 32)}`, name: 'connection check.txt', mimeType: 'text/plain', file, sha256: digest, folder: ['Test'] }, await this.newId())).file;
  }

  /** The file is in Drive, once, with that content. Safe to repeat after any interruption. */
  async put(upload: DriveUpload, id: string): Promise<{ file: DriveFile; folderId: string; existing: boolean }> {
    const same = (f: DriveFile | null): f is DriveFile => Boolean(f && !f.trashed && f.sha256Checksum === upload.sha256);
    const folderId = await this.folder([this.root, ...upload.folder]);
    const known = await this.get(id);
    const before = [known, ...(await this.find(upload.itemId))].find(same);
    if (before) return { file: before, folderId, existing: true };
    const deleted = () => new LostIdError(`${upload.name}: the copy in Drive was deleted, the next attempt makes it again`);
    if (known?.trashed) throw deleted();
    const bytes = statSync(upload.file).size;
    const start = await this.ask<unknown>(`upload ${upload.name}`, `${this.origin}/upload/drive/v3/files?uploadType=resumable&fields=${encodeURIComponent(FIELDS)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json; charset=utf-8', 'x-upload-content-type': upload.mimeType, 'x-upload-content-length': String(bytes) },
      body: JSON.stringify({ id, name: upload.name, mimeType: upload.mimeType, parents: [folderId], description: upload.description, appProperties: { [KEY]: upload.itemId, sha256: upload.sha256 } }),
    }, [409]);
    let conflict = start.status === 409;
    if (!conflict) {
      const session = start.headers.get('location');
      if (!session || new URL(session).origin !== new URL(this.origin).origin) throw new StoreError(`upload ${upload.name}: no usable upload address`);
      // 409 at the end: another run has just finished the same upload, or the id is spent. What Drive holds decides.
      await sendFile<DriveFile>(this.http, `upload ${upload.name}`, session, upload.file).catch((err: Error) => {
        if (!(err instanceof StoreError) || !err.message.includes(': 409 ')) throw err;
        conflict = true;
      });
    }
    // Read again: what counts is what Drive holds, not what it answered.
    const after = await this.get(id);
    if (conflict && (!after || after.trashed)) throw deleted();
    const holds = after ? `${after.size} bytes${after.trashed ? ', in the bin' : ''}` : 'nothing';
    if (!same(after)) throw new IntegrityError(`${upload.name}: Drive holds a different file (${holds})`);
    return { file: after, folderId, existing: false };
  }
}
