import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileSha256 } from '../media/files';
import { safeJoin } from '../pipeline/fs';
import type { ExitCode } from './config';
import type { Lease } from './lease';
import { ABSENT, IntegrityError, objectName, type ObjectStore } from './store';

/**
 * The files of one render, kept in the store after every finished stage and brought back by the next run. `state.json`
 * is written after the files it lists, so it never promises something that is not there; a file that is missing or
 * damaged is forgotten and its stage is done again by the engine, which checks its own hashes.
 */
export type FileEntry = { sha256: string; bytes: number };
export type RunState = {
  version: 1;
  renderId: string;
  /** `source/…` = original video and its files · `media/…` = voice, subtitles, derivatives, reports. */
  files: Record<string, FileEntry>;
  attempts: Record<string, number>;
  last: { requestId: string; imageCommit: string; exitCode: ExitCode; error: string | null } | null;
  /** The same unexplained failure again and again (`LIMITS.sameError`). */
  trouble?: { requestId: string; imageCommit: string; error: string; times: number } | null;
};
export type Transfer = { uploadedFiles: number; uploadedBytes: number; downloadedFiles: number; downloadedBytes: number; unchangedFiles: number; seconds: number };
/** Local folder of each part of the tree, and which of its files belong to this render. */
export type Trees = Record<'source' | 'media', { dir: string; owns: (rel: string) => boolean }>;

const PARALLEL = 4;
async function each<T>(items: T[], work: (item: T) => Promise<void>): Promise<void> {
  const queue = [...items];
  await Promise.all(Array.from({ length: Math.min(PARALLEL, queue.length) }, async () => {
    for (let next = queue.shift(); next !== undefined; next = queue.shift()) await work(next);
  }));
}

export class Checkpoint {
  state: RunState;
  readonly transfer: Transfer = { uploadedFiles: 0, uploadedBytes: 0, downloadedFiles: 0, downloadedBytes: 0, unchangedFiles: 0, seconds: 0 };
  private generation = ABSENT;

  constructor(private readonly store: ObjectStore, readonly base: string, renderId: string, private readonly trees: Trees, private readonly lease: Pick<Lease, 'assertHeld'>) {
    this.state = { version: 1, renderId, files: {}, attempts: {}, last: null };
  }
  name(rel: string): string {
    return objectName(`${this.base}/${rel}`);
  }
  private local(rel: string): string {
    const [tree, ...rest] = rel.split('/');
    return safeJoin(this.trees[tree as keyof Trees].dir, ...rest);
  }
  private async timed<T>(work: () => Promise<T>): Promise<T> {
    const from = performance.now();
    try {
      return await work();
    } finally {
      this.transfer.seconds = Math.round((this.transfer.seconds + (performance.now() - from) / 1000) * 100) / 100;
    }
  }

  async load(): Promise<void> {
    const saved = await this.store.read(this.name('state.json'));
    if (!saved) return;
    this.generation = saved.generation;
    try {
      const state = JSON.parse(saved.text) as RunState;
      if (state.version === 1 && state.renderId === this.state.renderId) this.state = state;
    } catch {
      /* unreadable: start again */
    }
  }

  private async writeState(): Promise<void> {
    this.lease.assertHeld();
    this.generation = await this.store.write(this.name('state.json'), `${JSON.stringify(this.state, null, 2)}\n`, this.generation);
  }
  async update(change: (state: RunState) => void): Promise<void> {
    change(this.state);
    await this.writeState();
  }

  has(tree: keyof Trees): boolean {
    return Object.keys(this.state.files).some((f) => f.startsWith(`${tree}/`));
  }

  /** Brings the finished files back. Returns the ones that were lost or damaged. */
  restore(tree: keyof Trees): Promise<string[]> {
    return this.timed(async () => {
      const lost: string[] = [];
      await each(Object.entries(this.state.files).filter(([rel]) => rel.startsWith(`${tree}/`)), async ([rel, entry]) => {
        try {
          if (!(await this.store.download(this.name(rel), this.local(rel), entry.sha256))) throw new IntegrityError(`${rel} is missing`);
          this.transfer.downloadedFiles++;
          this.transfer.downloadedBytes += entry.bytes;
        } catch (err) {
          if (!(err instanceof IntegrityError)) throw err;
          lost.push(rel);
          delete this.state.files[rel];
        }
      });
      return lost.sort();
    });
  }

  /** Saves the files that changed, forgets the ones the engine removed, then writes the state. */
  save(tree: keyof Trees): Promise<void> {
    return this.timed(async () => {
      this.lease.assertHeld();
      const { dir, owns } = this.trees[tree];
      const files = (existsSync(dir) ? (readdirSync(dir, { recursive: true }) as string[]) : [])
        .map((f) => f.split(path.sep).join('/'))
        .filter((f) => owns(f) && !/(^|\/)work\/|\.tmp$|\.part-\d+|\.partial$/.test(f) && statSync(path.join(dir, f)).isFile());
      const now = new Set(files.map((f) => `${tree}/${f}`));
      // Listed only when all of them have arrived: half a render in the state would look like a finished one.
      const saved: Record<string, FileEntry> = {};
      await each([...now], async (rel) => {
        const file = this.local(rel);
        const sha256 = fileSha256(file);
        if (this.state.files[rel]?.sha256 === sha256) return void this.transfer.unchangedFiles++;
        const { size } = statSync(file);
        await this.store.upload(this.name(rel), file, sha256);
        saved[rel] = { sha256, bytes: size };
        this.transfer.uploadedFiles++;
        this.transfer.uploadedBytes += size;
      });
      Object.assign(this.state.files, saved);
      // An outdated derivative must not stay next to the new ones. Originals are never deleted.
      const gone = tree === 'media' ? Object.keys(this.state.files).filter((rel) => rel.startsWith('media/') && !now.has(rel)) : [];
      gone.forEach((rel) => delete this.state.files[rel]);
      await this.writeState();
      await each(gone, (rel) => this.store.remove(this.name(rel)));
    });
  }
}
