import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileSha256 } from '../media/files';
import { fileStemFor, parseRenderId } from '../pipeline/ids';
import { sha256 } from '../pipeline/storyOutputs';
import type { Drive } from './drive';
import { DriveError, LostIdError } from './drive';
import { Lease } from './lease';
import { ABSENT, objectName, PreconditionError, StoreError, type ObjectStore } from './store';

/**
 * Finished files copied to Google Drive, to be kept. Cloud Storage stays the place the work happens in; this only reads
 * from it. Each file is one item, named after its content: `archive/pending/<id>.json` until it is in Drive and checked,
 * then `archive/done/<id>.json` with the address. An error here leaves the item pending and touches nothing else.
 */
export const ARCHIVE_CONTRACT = 'cloud-archive/1';
export const KINDS = {
  /** The version meant to be distributed: original frames, voice added. */
  video: { folder: 'Reels', suffix: '.mp4', mimeType: 'video/mp4' },
  /** Validated, kept apart. Being here does not allow its publication. */
  subtitled: { folder: 'Reels with subtitles (not distributed)', suffix: '.subtitled.mp4', mimeType: 'video/mp4' },
  /** Artistic cover, made outside the engine. */
  cover: { folder: 'Covers', suffix: '.cover', mimeType: 'image/png' },
  /** Cover drawn by the engine: what a publisher uses when the artistic one is not there. */
  engineCover: { folder: 'Covers', suffix: '.engine-cover', mimeType: 'image/png' },
  /** Daily image post of 14:00, made outside the engine. */
  post: { folder: 'Image posts', suffix: '', mimeType: 'image/png' },
  /** What the platforms answered. */
  receipts: { folder: 'Receipts', suffix: '.receipts.json', mimeType: 'application/json' },
  /** What an agent reads to publish a slot (publish/manifest.ts). */
  manifest: { folder: 'Publishing', suffix: '.publication.json', mimeType: 'application/json' },
  /** The whole day in one file, for the agents of V3 (batch.ts). */
  batch: { folder: 'Publishing', suffix: '.json', mimeType: 'application/json' },
  /** What an agent reads to make a cover or the image post (publish/briefs.ts). */
  brief: { folder: 'Publishing', suffix: '.brief.json', mimeType: 'application/json' },
  /** How the publication of a slot went. */
  report: { folder: 'Publishing', suffix: '.report.json', mimeType: 'application/json' },
  /** Only of an end-to-end test (e2e/run.ts): what was said, how it was checked, how it would have been published. */
  script: { folder: 'E2E', suffix: '.script.txt', mimeType: 'text/plain' },
  validation: { folder: 'E2E', suffix: '.validation.json', mimeType: 'application/json' },
  simulated: { folder: 'E2E', suffix: '.simulated-publication.json', mimeType: 'application/json' },
} as const;
export type Kind = keyof typeof KINDS;
/** Somebody waits for these: they do not wait for the next round of the archive. */
const URGENT: readonly Kind[] = ['manifest', 'brief', 'batch'];
/** Named after a slot, not after a content: `2027-01-15-morning.r1`, `….scheduled`. */
const OF_A_SLOT: readonly Kind[] = ['manifest', 'brief', 'batch', 'report'];
const OF_A_TEST: readonly Kind[] = ['script', 'validation', 'simulated'];
/** Test results never mix with the real archive. */
export type Area = 'production' | 'test';
/** Name of an end-to-end test: also its folder in Drive, so nothing else is accepted. */
export const TEST_RUN = /^e2e-[a-z0-9]+(-[a-z0-9]+)*$/;
export type ArchiveItem = {
  contract: typeof ARCHIVE_CONTRACT;
  id: string;
  kind: Kind;
  area: Area;
  /** End-to-end test it belongs to: a folder of its own, and a name no agent looks for. */
  run?: string;
  /** Render id, the date of an image post, or a slot and its revision. */
  subject: string;
  date: string;
  name: string;
  /** Object in the store. */
  source: string;
  sha256: string;
  bytes: number;
  mimeType: string;
  createdAt: string;
  attempts: number;
  lastError: string | null;
  notBefore: string | null;
  driveId: string | null;
  drive: { fileId: string; folderId: string; url: string | null; md5: string | null; archivedAt: string; seconds: number; existing: boolean } | null;
};
export const ARCHIVE_LIMITS = { attempts: 10, perRun: 20, firstPauseMs: 15 * 60_000, longestPauseMs: 24 * 3_600_000 } as const;
export const pendingName = (id: string) => objectName(`archive/pending/${id}.json`);
export const doneName = (id: string) => objectName(`archive/done/${id}.json`);
const text = (item: ArchiveItem) => `${JSON.stringify(item, null, 2)}\n`;

export type NewItem = { kind: Kind; area: Area; run?: string; subject: string; date: string; source: string; sha256: string; bytes: number; extension?: string; now?: Date };
export function archiveItem({ kind, area, run, subject, date, source, sha256: digest, bytes, extension, now = new Date() }: NewItem): ArchiveItem {
  if (!/^\d{4}-\d\d-\d\d$/.test(date)) throw new Error(`date "${date}" must be YYYY-MM-DD`);
  if (!/^[0-9a-f]{64}$/.test(digest)) throw new Error('the SHA-256 of the file is needed');
  checkRun(area, run);
  if (OF_A_TEST.includes(kind) && !run) throw new Error(`a ${kind} belongs to an end-to-end test`);
  const { suffix, mimeType } = KINDS[kind];
  const image = extension === '.jpg' || extension === '.jpeg' ? { ext: '.jpg', type: 'image/jpeg' } : { ext: '.png', type: 'image/png' };
  const isImage = mimeType.startsWith('image/');
  const own = OF_A_SLOT.includes(kind);
  if (own && !/^\d{4}-\d\d-\d\d-[a-z]+\.[a-z0-9]+$/.test(subject)) throw new Error(`"${subject}" is not the name of a ${kind}`);
  const stem = `${run ? 'E2E-TEST_' : ''}${own ? subject : `${date}_${kind === 'post' ? 'image-post' : fileStemFor(parseRenderId(subject))}`}`;
  return {
    contract: ARCHIVE_CONTRACT,
    id: `${kind}-${sha256(JSON.stringify([kind, area, subject, digest, ...(run ? [run] : [])])).slice(0, 32)}`,
    kind, area, ...(run && { run }), subject, date,
    name: `${stem}${suffix}${isImage ? image.ext : ''}`,
    source: objectName(source),
    sha256: digest, bytes,
    mimeType: isImage ? image.type : mimeType,
    createdAt: now.toISOString(),
    attempts: 0, lastError: null, notBefore: null, driveId: null, drive: null,
  };
}

function checkRun(area: Area, run: string | undefined): void {
  if (run !== undefined && (area !== 'test' || !TEST_RUN.test(run) || run.length > 64)) throw new Error(`"${run}" is not the name of an end-to-end test`);
}
/** Everything of an end-to-end test is in one folder: `Test/E2E/<run>`. */
export function archiveFolder(kind: Kind, date: string, area: Area, run?: string): string[] {
  checkRun(area, run);
  return run ? ['Test', 'E2E', run] : [...(area === 'test' ? ['Test'] : []), date.slice(0, 7), KINDS[kind].folder];
}

/** Adds an item if it is new. True = there is something to do. */
export async function enqueue(store: ObjectStore, item: ArchiveItem): Promise<boolean> {
  if (await store.read(doneName(item.id))) return false;
  try {
    await store.write(pendingName(item.id), text(item), ABSENT);
  } catch (err) {
    if (!(err instanceof PreconditionError)) throw err; // already waiting
  }
  return true;
}

/** Keeps a small document: in the store under its hash, then in the archive. */
export async function enqueueDocument(store: ObjectStore, body: string, item: Omit<NewItem, 'source' | 'sha256' | 'bytes'>): Promise<ArchiveItem> {
  const digest = sha256(body);
  const source = `archive/files/${digest}.json`;
  const made = archiveItem({ ...item, source, sha256: digest, bytes: Buffer.byteLength(body) });
  await store.write(source, body);
  await enqueue(store, made);
  return made;
}

/** Copies a file made outside the engine (cover, image post, receipts) next to the others and adds it. */
export async function enqueueFile(store: ObjectStore, file: string, item: Omit<NewItem, 'source' | 'sha256' | 'bytes'>): Promise<ArchiveItem> {
  const digest = fileSha256(file);
  const extension = path.extname(file).toLowerCase();
  const name = `archive/files/${digest}${/^\.[a-z0-9]{1,5}$/.test(extension) ? extension : ''}`;
  const made = archiveItem({ ...item, source: name, sha256: digest, bytes: statSync(file).size, extension });
  if (!(await store.read(doneName(made.id)))) {
    await store.upload(name, file, digest);
    await enqueue(store, made);
  }
  return made;
}

export type Waiting = { total: number; due: number; urgent: boolean; /** Videos due: in a daily batch nothing goes on until they are in Drive. */ videos: boolean; stuck: ArchiveItem[]; oldest: string | null };
const readItems = async (store: ObjectStore): Promise<{ item: ArchiveItem; generation: string }[]> => {
  const found: { item: ArchiveItem; generation: string }[] = [];
  for (const o of await store.list('archive/pending/')) {
    const saved = await store.read(o.name);
    if (saved) found.push({ item: JSON.parse(saved.text) as ArchiveItem, generation: saved.generation });
  }
  return found.sort((a, b) => a.item.createdAt.localeCompare(b.item.createdAt));
};
const isDue = (item: ArchiveItem, now: Date) => item.attempts < ARCHIVE_LIMITS.attempts && (!item.notBefore || Date.parse(item.notBefore) <= now.getTime());

/** What waits for the archive. `stuck` = given up: the file is still in the store, a person must look. */
export async function waiting(store: ObjectStore, now = new Date()): Promise<Waiting> {
  const items = (await readItems(store)).map((x) => x.item);
  return { total: items.length, due: items.filter((i) => isDue(i, now)).length, urgent: items.some((i) => URGENT.includes(i.kind) && isDue(i, now)), videos: items.some((i) => i.kind === 'video' && isDue(i, now)), stuck: items.filter((i) => i.attempts >= ARCHIVE_LIMITS.attempts), oldest: items[0]?.createdAt ?? null };
}

export type ArchiveReport = { contract: 'cloud-archive-report/1'; startedAt: string; endedAt: string; archived: number; existing: number; failed: number; bytes: number; seconds: number; needsPerson: string | null; /** Of the whole Drive; null = not known. */ space?: { usedBytes: number; limitBytes: number | null } | null; items: { id: string; name: string; outcome: 'archived' | 'existing' | 'failed'; bytes: number; seconds: number; error: string | null; url: string | null }[] };
export type ArchiveOptions = { store: ObjectStore; drive: Pick<Drive, 'newId' | 'put'> & Partial<Pick<Drive, 'space'>>; owner: string; log: (line: string) => void; now?: () => Date; pause?: (ms: number) => Promise<void> };

/** One run: every item that is due, one after the other. */
export async function runArchive({ store, drive, owner, log, now = () => new Date(), pause = (ms) => new Promise((r) => setTimeout(r, ms)) }: ArchiveOptions): Promise<ArchiveReport> {
  // One run at a time, or the same folder could be created twice.
  const lease = await Lease.acquireOrWait(store, 'archive/lock.json', { owner, attempt: 0 }, pause, log);
  const report: ArchiveReport = { contract: 'cloud-archive-report/1', startedAt: now().toISOString(), endedAt: '', archived: 0, existing: 0, failed: 0, bytes: 0, seconds: 0, needsPerson: null, items: [] };
  const dir = mkdtempSync(path.join(tmpdir(), 'social-archive-'));
  try {
    const due = (await readItems(store)).filter(({ item }) => isDue(item, now())).slice(0, ARCHIVE_LIMITS.perRun);
    for (const { item, generation: read } of due) {
      let generation = read;
      const from = performance.now();
      const seconds = () => Math.round((performance.now() - from) / 100) / 10;
      const save = async () => void (generation = await store.write(pendingName(item.id), text(item), generation));
      const file = path.join(dir, item.id);
      try {
        lease.assertHeld();
        if (!item.driveId) {
          item.driveId = await drive.newId();
          await save(); // before the upload: after a crash the same id is used again
        }
        if (!(await store.download(item.source, file, item.sha256))) throw new Error(`${item.source} is no longer in the store`);
        lease.assertHeld();
        const put = await drive.put({ itemId: item.id, name: item.name, mimeType: item.mimeType, file, sha256: item.sha256, folder: archiveFolder(item.kind, item.date, item.area, item.run), description: `${item.subject} · SHA-256 ${item.sha256}` }, item.driveId);
        item.drive = { fileId: put.file.id, folderId: put.folderId, url: put.file.webViewLink ?? null, md5: put.file.md5Checksum ?? null, archivedAt: now().toISOString(), seconds: seconds(), existing: put.existing };
        item.lastError = null;
        await store.write(doneName(item.id), text(item));
        await store.remove(pendingName(item.id));
        report[put.existing ? 'existing' : 'archived']++;
        report.bytes += put.existing ? 0 : item.bytes;
        report.items.push({ id: item.id, name: item.name, outcome: put.existing ? 'existing' : 'archived', bytes: item.bytes, seconds: seconds(), error: null, url: item.drive.url });
        log(`✔ ${item.name}: ${put.existing ? 'already in Drive' : `in Drive, ${item.bytes} bytes in ${seconds()}s`}, SHA-256 checked`);
      } catch (err) {
        const why = (err as Error).message;
        report.failed++;
        report.items.push({ id: item.id, name: item.name, outcome: 'failed', bytes: item.bytes, seconds: seconds(), error: why, url: null });
        log(`✖ ${item.name}: ${why}`);
        if (err instanceof DriveError) {
          // The same for every file, and not the fault of this one: no attempt is used up.
          report.needsPerson = why;
          break;
        }
        if (err instanceof LostIdError) item.driveId = null;
        item.attempts++;
        item.lastError = why;
        item.notBefore = new Date(now().getTime() + Math.min(ARCHIVE_LIMITS.longestPauseMs, ARCHIVE_LIMITS.firstPauseMs * 2 ** (item.attempts - 1))).toISOString();
        await save().catch((e: Error) => log(`⚠ ${item.id}: ${e.message}`));
        if (err instanceof StoreError && err.temporary) break; // the service is down: the others would only wait too
      } finally {
        rmSync(file, { force: true });
      }
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
    report.endedAt = now().toISOString();
    report.seconds = Math.round((Date.parse(report.endedAt) - Date.parse(report.startedAt)) / 100) / 10;
    if (report.items.length && drive.space && !report.needsPerson) report.space = await drive.space().catch(() => null);
    if (report.items.length) await store.write(objectName(`archive/reports/${report.startedAt.replace(/[:.]/g, '-')}.json`), `${JSON.stringify(report, null, 2)}\n`).catch((e: Error) => log(`⚠ report: ${e.message}`));
    await lease.release().catch((e: Error) => log(`⚠ ${e.message}`));
  }
  return report;
}
