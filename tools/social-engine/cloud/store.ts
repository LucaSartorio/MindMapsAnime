import { copyFileSync, existsSync, linkSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileSha256, produceFile } from '../media/files';
import { safeJoin } from '../pipeline/fs';
import { sha256 } from '../pipeline/storyOutputs';
import { GcsStore } from './gcs';

/**
 * Where requests, checkpoints and results live. Two implementations: a Cloud Storage bucket and a local folder (tests,
 * or a mounted volume). `generation` changes at every write: a conditional write is the base of the lock.
 */
/** `createdAt`: when this content was written (a new content is a new object). */
export type StoredObject = { name: string; bytes: number; generation: string; sha256: string | null; createdAt: string };
/** Generation of an object that does not exist: "write only if nobody has". */
export const ABSENT = '0';
export class PreconditionError extends Error {}
export class IntegrityError extends Error {}
/** Google refused (`temporary` false: asking again changes nothing) or stayed unreachable after every attempt. */
export class StoreError extends Error {
  constructor(message: string, readonly temporary = false) {
    super(message);
  }
}
/** Bytes of a file that have arrived so far (the ones already on disk included). */
export type Progress = (bytes: number) => void;
export type StoreOptions = { env?: NodeJS.ProcessEnv; log?: (line: string) => void };

export interface ObjectStore {
  readonly location: string;
  read(name: string): Promise<{ text: string; generation: string } | null>;
  /** With `ifGeneration`, writes only if the object still is at that generation (else PreconditionError). */
  write(name: string, text: string, ifGeneration?: string): Promise<string>;
  upload(name: string, file: string, digest: string): Promise<void>;
  /** Writes `file` only if the content has that SHA-256 (else IntegrityError); null = the object does not exist. */
  download(name: string, file: string, digest: string, progress?: Progress): Promise<true | null>;
  list(prefix: string): Promise<StoredObject[]>;
  remove(name: string, ifGeneration?: string): Promise<void>;
}

const NAME = /^[A-Za-z0-9][A-Za-z0-9._+-]*(\/[A-Za-z0-9][A-Za-z0-9._+-]*)*$/;
export function objectName(name: string): string {
  if (name.length > 900 || !NAME.test(name) || name.includes('..')) throw new Error(`Unsafe object name "${name}"`);
  return name;
}

export class FolderStore implements ObjectStore {
  constructor(private readonly root: string) {
    mkdirSync(root, { recursive: true });
  }
  get location(): string {
    return this.root;
  }
  private at(name: string): string {
    return safeJoin(this.root, objectName(name));
  }
  private generationOf(file: string): string {
    return existsSync(file) ? sha256(readFileSync(file)).slice(0, 24) : ABSENT;
  }
  async read(name: string) {
    const file = this.at(name);
    if (!existsSync(file)) return null;
    const text = readFileSync(file, 'utf8');
    return { text, generation: sha256(text).slice(0, 24) };
  }
  async write(name: string, text: string, ifGeneration?: string): Promise<string> {
    const file = this.at(name);
    mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}-${Math.random().toString(36).slice(2)}.tmp`;
    writeFileSync(tmp, text);
    try {
      if (ifGeneration === ABSENT) {
        try {
          linkSync(tmp, file); // atomic: fails if somebody was faster
        } catch (err) {
          if ((err as NodeJS.ErrnoException).code === 'EEXIST') throw new PreconditionError(name);
          throw err;
        }
      } else {
        if (ifGeneration !== undefined && this.generationOf(file) !== ifGeneration) throw new PreconditionError(name);
        renameSync(tmp, file);
      }
    } finally {
      rmSync(tmp, { force: true });
    }
    return sha256(text).slice(0, 24);
  }
  async upload(name: string, file: string, digest: string): Promise<void> {
    const target = this.at(name);
    await produceFile(target, async (tmp) => copyFileSync(file, tmp));
    if (fileSha256(target) !== digest) throw new IntegrityError(`${name}: the copy differs from the original`);
  }
  async download(name: string, file: string, digest: string): Promise<true | null> {
    const from = this.at(name);
    if (!existsSync(from)) return null;
    await produceFile(file, async (tmp) => {
      copyFileSync(from, tmp);
      if (fileSha256(tmp) !== digest) throw new IntegrityError(`${name}: unexpected SHA-256`);
    });
    return true;
  }
  async list(prefix: string): Promise<StoredObject[]> {
    const found = (readdirSync(this.root, { recursive: true }) as string[]).map((f) => f.split(path.sep).join('/'));
    return found
      .filter((f) => f.startsWith(prefix) && !/\.tmp$|\.part-/.test(f) && statSync(path.join(this.root, f)).isFile())
      .sort()
      .map((name) => ({ name, bytes: statSync(this.at(name)).size, generation: this.generationOf(this.at(name)), sha256: null, createdAt: statSync(this.at(name)).mtime.toISOString() }));
  }
  async remove(name: string, ifGeneration?: string): Promise<void> {
    const file = this.at(name);
    if (ifGeneration !== undefined && this.generationOf(file) !== ifGeneration) throw new PreconditionError(name);
    rmSync(file, { force: true });
  }
}

/** `gs://bucket[/prefix]` or an absolute folder. */
export function openStore(where: string, { env = process.env, log }: StoreOptions = {}): ObjectStore {
  const gs = /^gs:\/\/([a-z0-9][a-z0-9._-]{1,220}[a-z0-9])(?:\/(.+?))?\/?$/.exec(where);
  if (gs) return new GcsStore({ bucket: gs[1], prefix: gs[2] ? `${objectName(gs[2])}/` : '', env, log });
  if (path.isAbsolute(where)) return new FolderStore(where);
  throw new Error(`store "${where}" must be gs://<bucket> or an absolute folder`);
}
