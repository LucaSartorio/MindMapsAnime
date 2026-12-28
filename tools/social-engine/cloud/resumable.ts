import { closeSync, openSync, readSync, statSync } from 'node:fs';
import { ATTEMPTS, backoff, reason, temporary, TIMEOUT, type GoogleHttp } from './http';
import { StoreError } from './store';

/** Blocks are multiples of 256 KiB. One block in memory at a time, whatever the size of the file. */
export const CHUNK = 8 * 1024 * 1024;

/**
 * Sends a file to an upload session (Cloud Storage and Drive speak the same protocol) and gives back the final answer.
 * After an error it asks how much has arrived and goes on from there. The address of a session is a permission in itself:
 * it is never written in a log and never gets our identity.
 */
export async function sendFile<T>(http: GoogleHttp, what: string, session: string, file: string): Promise<T> {
  const total = statSync(file).size;
  const fd = openSync(file, 'r');
  try {
    let failures = 0;
    for (let at = 0; ; ) {
      const chunk = Buffer.allocUnsafe(Math.min(CHUNK, total - at));
      readSync(fd, chunk, 0, chunk.length, at);
      let res: Response | null = null;
      let why = '';
      try {
        res = await http.once(session, { method: 'PUT', body: chunk, headers: { 'content-range': total ? `bytes ${at}-${at + chunk.length - 1}/${total}` : 'bytes */0' }, signal: AbortSignal.timeout(TIMEOUT.block) }, { anonymous: true });
        if (res.status !== 200 && res.status !== 201 && res.status !== 308) why = `${res.status} ${(await res.text()).slice(0, 200)}`;
      } catch (err) {
        why = reason(err);
      }
      if (why) {
        if (res && !temporary(res.status)) throw new StoreError(`${what}: ${why}`);
        if (++failures >= ATTEMPTS) throw new StoreError(`${what}: ${why}`, true);
        http.log(`⚠ ${what}: ${why}; continuing from what has arrived`);
        await http.pause(backoff(failures));
        // Ask how much is already there and go on from that byte.
        res = await http.once(session, { method: 'PUT', headers: { 'content-range': `bytes */${total}` }, signal: AbortSignal.timeout(TIMEOUT.small) }, { anonymous: true }).catch(() => null);
        if (!res || (res.status !== 308 && !res.ok)) continue;
      }
      if (res!.ok) return (await res!.json()) as T;
      const range = /bytes=0-(\d+)/.exec(res!.headers.get('range') ?? '');
      const next = range ? Number(range[1]) + 1 : 0;
      if (next <= at && !why && ++failures >= ATTEMPTS) throw new StoreError(`${what}: it stopped at byte ${at}`, true);
      at = next;
    }
  } finally {
    closeSync(fd);
  }
}
