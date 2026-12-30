import type { ArchiveItem } from '../archive';
import { E2E_FOLDER } from '../config';
import { Lease } from '../lease';
import type { JobRequest } from '../request';
import { PreconditionError, type ObjectStore } from '../store';
import { E2E_CONTRACT, E2E_LIMITS, type TestNote } from './config';

/**
 * Deletes what old tests left in the bucket, and only that: a folder goes if a note of a test names it, it is in the lane
 * of the tests, and the request that made it says the same test. The copies in Drive stay until a person deletes them.
 */
export async function cleanTests({ store, now, current, log }: { store: ObjectStore; now: Date; current: string; log: (line: string) => void }): Promise<{ deleted: string[]; bytes: number }> {
  const old = (at: string) => Date.parse(at) <= now.getTime() - E2E_LIMITS.keepDays * 86_400_000;
  const report = { deleted: [] as string[], bytes: 0 };
  /** Files still to be copied to Drive. */
  let waiting: string[] | null = null;
  const toArchive = async () => (waiting ??= (await Promise.all((await store.list('archive/pending/')).map((o) => store.read(o.name)))).flatMap((d) => (d ? [(JSON.parse(d.text) as ArchiveItem).source] : [])));
  const objects = (await store.list(E2E_FOLDER)).filter((o) => old(o.createdAt));
  const forget = (name: string, generation?: string) => store.remove(name, generation).catch((err: unknown) => {
    if (!(err instanceof PreconditionError)) throw err;
  });
  for (const o of objects) {
    if (o.name.startsWith(`${E2E_FOLDER}executions/`)) await forget(o.name, o.generation);
    if (!o.name.endsWith('/state.json')) continue;
    const saved = await store.read(o.name);
    const note = saved && (JSON.parse(saved.text) as TestNote);
    if (!note || note.contract !== E2E_CONTRACT || note.run === current || o.name !== `${E2E_FOLDER}${note.run}/state.json`) continue;
    const requestName = `requests/${note.requestId}.json`;
    const request = /^job-[0-9a-f]{32}$/.test(note.requestId) ? await store.read(requestName) : null;
    const asked = request && (JSON.parse(request.text) as JobRequest);
    // Without its request nothing proves whose the videos are: they stay.
    if (asked && /^benchmark\/renders\/[\w-]+\/[0-9a-f]{20}$/.test(note.results) && asked.lane === 'benchmark' && asked.correlationId === note.run) {
      if ((await toArchive()).some((s) => s.startsWith(`${note.results}/`))) continue; // the archive still needs them
      const files = (await store.list(`${note.results}/`)).filter((f) => !f.name.endsWith('/lock.json'));
      const lease = files.length ? await Lease.acquire(store, `${note.results}/lock.json`, { owner: current, attempt: 0 }).catch(() => null) : null;
      if (files.length && !lease) continue; // somebody is using it
      // The result first: without it nobody takes the rest for a finished video.
      for (const f of files.sort((a, b) => Number(b.name.endsWith('/result.json')) - Number(a.name.endsWith('/result.json')))) {
        await forget(f.name, f.generation);
        report.bytes += f.bytes;
      }
      await lease?.release();
      await forget(requestName);
      report.deleted.push(note.results);
      log(`test ${note.run}: ${files.length} old files deleted from the bucket`);
    }
    for (const f of await store.list(`${E2E_FOLDER}${note.run}/`)) await forget(f.name, f.generation);
  }
  return report;
}
