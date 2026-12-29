import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { sha256 } from '../pipeline/storyOutputs';

/**
 * What a video depends on, as one hash. It answers "does the installed image already hold this commit?" without a list of
 * folders to keep up to date: the files are the ones the Dockerfile lets in (Dockerfile.dockerignore is read, not
 * copied), and of `src/` only what the engine reaches by following the imports. A page or a component of the site changes
 * nothing here; a character, a map, a slug, a helper three imports away does.
 *
 * It decides when to build, never whether a video is right: that stays with the hashes in each request (`request.ts`).
 */
type Entry = { file: string; mode: string; blob: string };
export type Fingerprint = { fingerprint: string; files: string[] };

export const IGNORE_FILE = 'tools/social-engine/cloud/Dockerfile.dockerignore';
/** In the image, but read by people only. */
const NOT_RUN = /\.md$|^tools\/social-engine\/cloud\/infra\//;
const SOURCE = /\.(tsx?|mts|cts)$/;

/** The patterns Docker reads, as far as this file uses them: `*`, `**`, `!` and folders. The last match wins. */
export function contextFilter(ignore: string): (file: string) => boolean {
  const rules = ignore.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((line) => {
    const body = line.replace(/^!/, '');
    if (/[?[\]\\]/.test(body)) throw new Error(`${IGNORE_FILE}: pattern "${line}" is not supported by the fingerprint`);
    const re = body.split(/(\*\*\/|\*\*|\*)/).map((part) => (part === '**/' ? '(?:.*/)?' : part === '**' ? '.*' : part === '*' ? '[^/]*' : part.replace(/[.+^${}()|]/g, '\\$&'))).join('');
    return { keep: line.startsWith('!'), re: new RegExp(`^${re}(?:/.*)?$`) };
  });
  return (file) => rules.reduce((kept, r) => (r.re.test(file) ? r.keep : kept), true);
}

/** Files reached from `entries` through imports. One that can't be found is an error: guessing would hide a dependency. */
export function importGraph(entries: string[], exists: (file: string) => boolean, read: (file: string) => string): Set<string> {
  const seen = new Set<string>();
  const queue = [...entries];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    const style = file.endsWith('.css');
    if (!style && !SOURCE.test(file)) continue;
    const text = read(file);
    if (/import\.meta\.glob\w*\s*[(<]/.test(text)) throw new Error(`${file} uses import.meta.glob: the fingerprint can't follow it`);
    // A dynamic import whose name is made at run time.
    if (/\bimport\(\s*[`\w$]/.test(text)) throw new Error(`${file} has an import whose name is not written out: the fingerprint can't follow it`);
    const names = style ? [...text.matchAll(/(?:@import\s+(?:url\()?|url\()\s*['"]?([^'")]+)/g)].map((m) => m[1]) : ts.preProcessFile(text, true, true).importedFiles.map((i) => i.fileName);
    for (const name of names) {
      const base = name.startsWith('@/') ? `src/${name.slice(2)}` : name.startsWith('.') ? path.posix.join(path.posix.dirname(file), name) : null;
      if (!base) continue; // a package: package-lock.json stands for it
      const found = ['', '.ts', '.tsx', '.json', '.css', '/index.ts', '/index.tsx'].map((e) => base.split('?')[0] + e).find(exists);
      if (!found) throw new Error(`${file} imports "${name}", which is not in this commit`);
      queue.push(found);
    }
  }
  return seen;
}

const git = (root: string, args: string[]): string => {
  const { status, stdout, stderr } = spawnSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (status !== 0) throw new Error(`git ${args[0]}: ${stderr.trim()}`);
  return stdout;
};

/** Fingerprint of the commit that is checked out in `root`. Changes not committed are an error: no image can come from them. */
export function fingerprintOf(root: string): Fingerprint {
  const inContext = contextFilter(readFileSync(path.join(root, IGNORE_FILE), 'utf8'));
  const entries: Entry[] = git(root, ['ls-tree', '-r', '-z', 'HEAD']).split('\0').filter(Boolean).map((line) => {
    const [meta, file] = line.split('\t');
    const [mode, , blob] = meta.split(' ');
    return { file, mode, blob };
  }).filter((e) => inContext(e.file) && !NOT_RUN.test(e.file));
  const changed = git(root, ['status', '--porcelain', '-z', '--untracked-files=no']).split('\0').map((l) => l.slice(3)).filter((f) => f && inContext(f) && !NOT_RUN.test(f));
  if (changed.length) throw new Error(`changes not committed in files of the image: ${changed.slice(0, 5).join(', ')}`);
  const all = new Map(entries.map((e) => [e.file, e]));
  const engine = entries.map((e) => e.file).filter((f) => f.startsWith('tools/social-engine/') && SOURCE.test(f));
  const reached = importGraph(engine, (f) => all.has(f), (f) => readFileSync(path.join(root, f), 'utf8'));
  const used = entries.filter((e) => !e.file.startsWith('src/') || reached.has(e.file)).sort((a, b) => (a.file < b.file ? -1 : 1));
  return { fingerprint: sha256(used.map((e) => `${e.mode} ${e.blob} ${e.file}\n`).join('')).slice(0, 40), files: used.map((e) => e.file) };
}

export const isAncestor = (root: string, older: string, newer: string): boolean => {
  const { status, stderr } = spawnSync('git', ['merge-base', '--is-ancestor', older, newer], { cwd: root, encoding: 'utf8' });
  if (status !== 0 && status !== 1) throw new Error(`can't compare ${older.slice(0, 12)} and ${newer.slice(0, 12)}: ${stderr.trim()} (is the history complete?)`);
  return status === 0;
};
