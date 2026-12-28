import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';

/** SHA-256 of a file read in blocks: a video is never held in memory. */
export function fileSha256(file: string): string {
  const hash = createHash('sha256');
  const block = Buffer.allocUnsafe(1024 * 1024);
  const fd = openSync(file, 'r');
  try {
    for (let n = readSync(fd, block, 0, block.length, null); n > 0; n = readSync(fd, block, 0, block.length, null)) hash.update(block.subarray(0, n));
  } finally {
    closeSync(fd);
  }
  return hash.digest('hex');
}

/** Name an external program writes to before the file is complete; keeps the extension (FFmpeg reads it). */
const partName = (file: string) => {
  const ext = path.extname(file);
  return `${path.basename(file, ext)}.part-${process.pid}${ext}`;
};

/** Runs `write(temporary path)` and shows the result under its final name only if it succeeded. */
export async function produceFile(file: string, write: (tmp: string) => Promise<void>): Promise<void> {
  mkdirSync(path.dirname(file), { recursive: true });
  const tmp = path.join(path.dirname(file), partName(file));
  try {
    await write(tmp);
    if (!existsSync(tmp) || statSync(tmp).size === 0) throw new Error(`${path.basename(file)} was not written`);
    renameSync(tmp, file);
  } finally {
    rmSync(tmp, { force: true });
  }
}

/** Removes what an interrupted run left (`*.part-<pid>.*`, `*.tmp`) under `dir`; finished files are kept. */
export function removeUnfinished(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const removed: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) removed.push(...removeUnfinished(file));
    else if (entry.isFile() && (/\.part-\d+\.\w+$/.test(entry.name) || entry.name.endsWith('.tmp'))) {
      rmSync(file, { force: true });
      removed.push(file);
    }
  }
  return removed;
}
