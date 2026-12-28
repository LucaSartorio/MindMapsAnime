import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileSha256, removeUnfinished } from '../media/files';
import { safeJoin } from '../pipeline/fs';
import type { FileEntry } from './checkpoint';
import { partialOf } from './gcs';
import { objectName, StoreError, type ObjectStore } from './store';

/**
 * Finished files brought to a folder, some at a time, each checked. What is already there and has the right SHA-256 is not
 * downloaded again; what an interrupted run left is used if it belongs to the same file, removed otherwise.
 */
export type FetchItem = FileEntry & { name: string; target: string };
export type FetchedFile = { name: string; bytes: number; seconds: number; cached: boolean };
export type FetchOptions = { parallel: number; log: (line: string) => void; every?: number; now?: () => number };
export const PARALLEL = { default: 4, max: 8 } as const;

export const mib = (bytes: number): string => (bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KiB` : `${(bytes / 1024 / 1024).toFixed(1)} MiB`);
export const speed = (bytes: number, seconds: number): string => `${mib(bytes / Math.max(seconds, 0.001))}/s`;

/** Same layout the engine writes: the video files, and `media/<video name>/`. */
export function fetchPlan(out: string, stem: string, base: string, files: Record<string, FileEntry>): FetchItem[] {
  return Object.entries(files).map(([rel, entry]) => {
    const [tree, ...rest] = objectName(rel).split('/');
    return { ...entry, name: `${base}/${rel}`, target: tree === 'media' ? safeJoin(out, 'media', stem, ...rest) : safeJoin(out, ...rest) };
  });
}

/** Parts of files that nobody is going to finish: other versions, and names used before the download could go on. */
function removeLeftovers(items: FetchItem[]): number {
  const wanted = new Set(items.map((i) => partialOf(i.target, i.sha256)));
  let removed = 0;
  for (const dir of new Set(items.map((i) => path.dirname(i.target)))) {
    if (!existsSync(dir)) continue;
    const names = new Set(items.filter((i) => path.dirname(i.target) === dir).map((i) => path.basename(i.target)));
    for (const entry of readdirSync(dir)) {
      const file = path.join(dir, entry);
      const owner = /^(.+)\.[0-9a-f]{12}\.partial$/.exec(entry)?.[1];
      if (!owner || !names.has(owner) || wanted.has(file)) continue;
      rmSync(file, { force: true });
      removed++;
    }
    removed += removeUnfinished(dir).length;
  }
  return removed;
}

export async function fetchFiles(store: ObjectStore, items: FetchItem[], { parallel, log, every = 5000, now = Date.now }: FetchOptions): Promise<FetchedFile[]> {
  const removed = removeLeftovers(items);
  if (removed) log(`${removed} unfinished files of an earlier run removed`);
  const total = items.reduce((t, i) => t + i.bytes, 0);
  const arrived = new Map<string, number>();
  const done: FetchedFile[] = [];
  const started = now();
  let resumed = 0;
  const progress = () => {
    const bytes = [...arrived.values()].reduce((a, b) => a + b, 0);
    log(`… ${done.length}/${items.length} files, ${mib(bytes)} of ${mib(total)} (${speed(bytes - resumed, (now() - started) / 1000)})`);
  };
  const timer = setInterval(progress, every);
  timer.unref();
  const queue = [...items];
  const failures: Error[] = [];
  const worker = async () => {
    // The first failure stops new files, not the ones under way: what they bring is not lost.
    for (let item = queue.shift(); item && !failures.length; item = queue.shift()) {
      const from = now();
      const label = path.basename(item.target);
      try {
        const { size } = statSync(item.target, { throwIfNoEntry: false }) ?? { size: -1 };
        if (size === item.bytes && fileSha256(item.target) === item.sha256) {
          resumed += item.bytes;
          arrived.set(item.name, item.bytes);
          done.push({ name: item.name, bytes: item.bytes, seconds: 0, cached: true });
          log(`= ${label}: already here, SHA-256 checked`);
          continue;
        }
        let first = true;
        const found = await store.download(item.name, item.target, item.sha256, (bytes) => {
          if (first && bytes) resumed += bytes;
          first = false;
          arrived.set(item.name, bytes);
        });
        if (!found) throw new StoreError(`${label} is missing in the store`);
        arrived.set(item.name, item.bytes);
        const seconds = Math.round((now() - from) / 100) / 10;
        done.push({ name: item.name, bytes: item.bytes, seconds, cached: false });
        log(`✔ ${label}: ${mib(item.bytes)} in ${seconds}s (${speed(item.bytes, seconds)}), SHA-256 checked`);
      } catch (err) {
        failures.push(err as Error);
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.min(parallel, items.length) }, worker));
  } finally {
    clearInterval(timer);
  }
  if (failures.length) throw new StoreError(`${failures[0].message}. ${done.length} of ${items.length} files are complete: the same command goes on from here`, true);
  return done;
}

/** Where the time goes on this machine: identity, one small answer, a stream. Only numbers come out. */
export async function diagnose(store: ObjectStore, item: FetchItem, small: string, log: (line: string) => void, now: () => number = () => performance.now()): Promise<{ identityAndFirstAnswerMs: number; answersMs: number[]; bytes: number; seconds: number; bytesPerSecond: number }> {
  const timed = async (work: () => Promise<unknown>) => {
    const from = now();
    await work();
    return Math.round(now() - from);
  };
  const identityAndFirstAnswerMs = await timed(() => store.read(small));
  const answersMs: number[] = [];
  for (let i = 0; i < 5; i++) answersMs.push(await timed(() => store.read(small)));
  const middle = [...answersMs].sort((a, b) => a - b)[2];
  log(`identity and first answer ${identityAndFirstAnswerMs} ms, then ${middle} ms per answer`);
  rmSync(item.target, { force: true });
  const ms = await timed(() => store.download(item.name, item.target, item.sha256));
  rmSync(item.target, { force: true });
  const seconds = Math.max(1, ms) / 1000;
  log(`one stream: ${mib(item.bytes)} in ${seconds.toFixed(1)}s (${speed(item.bytes, seconds)})`);
  return { identityAndFirstAnswerMs, answersMs, bytes: item.bytes, seconds, bytesPerSecond: Math.round(item.bytes / seconds) };
}
