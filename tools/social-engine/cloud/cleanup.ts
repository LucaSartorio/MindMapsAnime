import { PLATFORMS, platformState, type History } from '../pipeline/history';
import { archiveItem, type ArchiveItem } from './archive';
import { E2E_FOLDER, LANES, RESULT_CONTRACT, mediaValidationPassed } from './config';
import { Lease, LeaseError } from './lease';
import type { Handoff, SlotRecord } from './orchestrate';
import { objectName, PreconditionError, type ObjectStore, type StoredObject } from './store';

/**
 * Who deletes videos from the bucket. Not the lifecycle rules: they know how old a file is, not whether it is in Drive, so
 * they only cover small records (infra/lifecycle.json). A video goes when ALL of this is true: nothing in its folder has
 * changed for 30 days, every validated version is in Drive with its hash checked for at least a week, no slot is working on
 * it, and, if it was handed over to be published, the receipts say it is published on every platform. A doubt keeps it.
 * If this never runs, nothing is ever deleted.
 */
export const CLEANUP = { afterDays: 30, archivedForDays: 7, foldersPerRun: 20 } as const;
export type Kept = { folder: string; bytes: number; since: string; why: string };
export type CleanupReport = { deleted: { folder: string; files: number; bytes: number }[]; kept: Kept[]; recent: number };
export type CleanupOptions = { store: ObjectStore; history: History; now: Date; log: (line: string) => void; dryRun?: boolean };

const DAY = 86_400_000;
const parse = <T>(found: { text: string } | null): T | null => (found ? (JSON.parse(found.text) as T) : null);
const sum = (list: StoredObject[]) => list.reduce((t, o) => t + o.bytes, 0);
const newest = (list: StoredObject[]) => list.reduce((t, o) => (o.createdAt > t ? o.createdAt : t), '');
type Derivative = { sha256: string; status: string } | null;
type Result = { contract: string; renderId: string; derivatives: { narrated: Derivative; subtitled: Derivative } | null };

export async function cleanup({ store, history, now, log, dryRun = false }: CleanupOptions): Promise<CleanupReport> {
  const report: CleanupReport = { deleted: [], kept: [], recent: 0 };
  const old = (at: string, days: number) => Date.parse(at) <= now.getTime() - days * DAY;

  const folders = new Map<string, StoredObject[]>();
  for (const lane of LANES)
    for (const o of await store.list(`${lane}/renders/`)) {
      const folder = /^[^/]+\/renders\/[^/]+\/[^/]+(?=\/)/.exec(o.name)?.[0];
      if (folder) folders.set(folder, [...(folders.get(folder) ?? []), o]);
    }
  const files = await store.list('archive/files/');
  const due = [...folders].filter(([, list]) => old(newest(list), CLEANUP.afterDays));
  const dueFiles = files.filter((o) => old(o.createdAt, CLEANUP.afterDays));
  report.recent = folders.size - due.length;
  if (!due.length && !dueFiles.length) return report;

  const read = async <T>(prefix: string): Promise<{ name: string; doc: T }[]> => {
    const names = (await store.list(prefix)).map((o) => o.name);
    const all: { name: string; doc: T }[] = [];
    for (let i = 0; i < names.length; i += 8) for (const [j, found] of (await Promise.all(names.slice(i, i + 8).map((n) => store.read(n)))).entries()) if (found) all.push({ name: names[i + j], doc: JSON.parse(found.text) as T });
    return all;
  };
  const notes = await read<SlotRecord>('orchestration/');
  const slots = notes.filter((s) => !s.name.startsWith(E2E_FOLDER));
  // The end-to-end tests clean up after themselves (e2e/clean.ts).
  const ofTests = new Set(notes.filter((s) => s.name.startsWith(E2E_FOLDER)).map((s) => s.doc.results));
  const waiting = (await read<ArchiveItem>('archive/pending/')).map((x) => x.doc);

  const inDrive = async (kind: 'video' | 'subtitled', renderId: string, d: NonNullable<Derivative>): Promise<boolean> => {
    for (const area of ['test', 'production'] as const) {
      const { id } = archiveItem({ kind, area, subject: renderId, date: '2000-01-01', source: 'x', sha256: d.sha256, bytes: 0 });
      const item = parse<ArchiveItem>(await store.read(`archive/done/${id}.json`));
      if (item?.drive?.fileId && item.sha256 === d.sha256 && old(item.drive.archivedAt, CLEANUP.archivedForDays)) return true;
    }
    return false;
  };
  /** Why a folder must stay; null = it can go. */
  const reason = async (folder: string, list: StoredObject[]): Promise<string | null> => {
    const mine = slots.filter((s) => s.doc.results === folder);
    if (mine.some((s) => ['planned', 'running', 'rendered'].includes(s.doc.status))) return 'a slot is still working on it';
    if (waiting.some((i) => i.source.startsWith(`${folder}/`))) return 'it waits for the archive';
    const result = parse<Result>(await store.read(`${folder}/result.json`));
    if (!result) return list.some((o) => o.name.startsWith(`${folder}/media/derivatives/`)) ? 'it has finished videos and no result: a person must look' : null;
    const { narrated, subtitled } = result.derivatives ?? { narrated: null, subtitled: null };
    if (result.contract !== RESULT_CONTRACT || !narrated) return 'its result can not be read';
    if (!(await inDrive('video', result.renderId, narrated))) return 'not in Drive';
    if (subtitled) {
      if (mediaValidationPassed(subtitled.status)) {
        if (!(await inDrive('subtitled', result.renderId, subtitled))) return 'the version with subtitles is not in Drive';
      } else if (subtitled.status !== 'FAILED' && subtitled.status !== 'FAIL') return 'the status of the version with subtitles is unknown';
    }
    for (const { doc } of mine) {
      const handoff = parse<Handoff>(await store.read(objectName(`handoff/${doc.mode}/${doc.slot}.json`)));
      const states = history.records[result.renderId];
      if (handoff?.publishable !== false && !(states && PLATFORMS.every((p) => platformState(states, p) === 'published'))) return 'not published on every platform';
    }
    return null;
  };

  for (const [folder, list] of due) {
    if (ofTests.has(folder)) continue;
    if (report.deleted.length >= CLEANUP.foldersPerRun) break;
    const why = await reason(folder, list);
    if (why) {
      report.kept.push({ folder, bytes: sum(list), since: newest(list), why });
      continue;
    }
    if (!dryRun && !(await remove(folder))) continue;
    report.deleted.push({ folder, files: list.length, bytes: sum(list) });
    log(`${dryRun ? 'would delete' : 'deleted'} ${folder}: ${list.length} files`);
  }
  if (dueFiles.length) {
    // Covers and images made elsewhere: a copy brought here only to be archived.
    const done = (await read<ArchiveItem>('archive/done/')).map((x) => x.doc);
    for (const o of dueFiles) {
      const archived = done.some((i) => i.source === o.name && i.drive && old(i.drive.archivedAt, CLEANUP.archivedForDays));
      if (!archived || waiting.some((i) => i.source === o.name)) report.kept.push({ folder: o.name, bytes: o.bytes, since: o.createdAt, why: 'not in Drive' });
      else {
        if (!dryRun) await store.remove(o.name, o.generation).catch(changed);
        report.deleted.push({ folder: o.name, files: 1, bytes: o.bytes });
      }
    }
  }
  return report;

  /** With the lock of the render, so no worker is using it, and only the very objects that were judged. */
  async function remove(folder: string): Promise<boolean> {
    const lock = `${folder}/lock.json`;
    let lease: Lease;
    try {
      lease = await Lease.acquire(store, lock, { owner: `cleanup-${now.getTime()}`, attempt: 0 });
    } catch (err) {
      if (err instanceof LeaseError) return false;
      throw err;
    }
    try {
      const list = (await store.list(`${folder}/`)).filter((o) => o.name !== lock);
      if (!list.length || !old(newest(list), CLEANUP.afterDays)) return false;
      // The result last: stopped half way, the folder is still recognised and finished by the next run.
      const last = `${folder}/result.json`;
      for (const o of [...list.filter((x) => x.name !== last), ...list.filter((x) => x.name === last)]) {
        lease.assertHeld();
        await store.remove(o.name, o.generation);
      }
      return true;
    } catch (err) {
      return changed(err as Error);
    } finally {
      await lease.release();
    }
  }
}
const changed = (err: Error): false => {
  if (err instanceof PreconditionError) return false; // somebody wrote it again: it is in use
  throw err;
};
