import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { Plugin } from 'vite';

/**
 * Disegni delle entità come file SVG autonomi: `/assets/art/<versione>/<mondo>/<entityId>.svg`.
 *
 * Li genera `scripts/entity-art.ts` in un sottoprocesso, una volta sola per contenuto dei sorgenti (cache in
 * `node_modules/.cache/animapverse/entity-art/<chiave>`): la build client li copia in `dist/`, quella SSR riusa la
 * stessa cache e quindi la stessa versione. La versione è l'hash di tutti i disegni: gli URL sono immutabili e il
 * client conosce solo questa stringa (`virtual:entity-art`), nessun elenco di file e nessun codice di disegno.
 * Se la generazione fallisce, fallisce il build. In dev i file sono serviti dalla cache; dopo una modifica ai dati
 * delle immagini basta riavviare il server.
 */
export const ART_DIR = 'assets/art';
const CACHE = 'node_modules/.cache/animapverse/entity-art';
const MODULE = 'virtual:entity-art';
const URL_RE = /^\/assets\/art\/[^/]+\/([a-z0-9-]+)\/([a-z0-9][a-z0-9._-]*)\.svg$/i;

export interface EntityArtOptions {
  root: string;
  /** `vite build` (true) o dev server (false). */
  build: boolean;
  ssr: boolean;
}

/** Tutto ciò che può cambiare un disegno: motore, generatore e dati dei mondi (id, nomi, aspetti). */
function sourceKey(root: string): string {
  const hash = createHash('sha256');
  const add = (dir: string) => {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) { if (entry.name !== 'i18n') add(path); } else if (entry.name.endsWith('.ts')) hash.update(path).update('\0').update(readFileSync(join(root, path)));
    }
  };
  add('scripts/art');
  add('src/data');
  hash.update(readFileSync(join(root, 'scripts/entity-art.ts')));
  return hash.digest('hex').slice(0, 16);
}

function generate(root: string): { dir: string; version: string } {
  const base = resolve(root, CACHE), dir = join(base, sourceKey(root)), stamp = join(dir, 'version.json');
  if (!existsSync(stamp)) {
    const tmp = `${dir}.${process.pid}.tmp`;
    rmSync(tmp, { recursive: true, force: true });
    mkdirSync(tmp, { recursive: true });
    const out = execFileSync(resolve(root, 'node_modules/.bin/tsx'), ['--tsconfig', 'scripts/tsconfig.json', 'scripts/entity-art.ts', '--out', join(tmp, 'files')], {
      cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH },
    });
    writeFileSync(join(tmp, 'version.json'), out.trim().split('\n').pop() ?? '');
    // Si tiene solo l'ultima generazione: le altre cartelle della cache (~170 MB l'una) sono di questo plugin.
    for (const old of readdirSync(base)) if (join(base, old) !== tmp && !old.endsWith('.tmp')) rmSync(join(base, old), { recursive: true, force: true });
    renameSync(tmp, dir);
  }
  const { version } = JSON.parse(readFileSync(stamp, 'utf8')) as { version?: string };
  if (!version || !/^[0-9a-f]{10}$/.test(version)) throw new Error('[entity-art] scripts/entity-art.ts did not print a version');
  return { dir: join(dir, 'files'), version };
}

export function entityArt({ root, build, ssr }: EntityArtOptions): Plugin {
  let cache: ReturnType<typeof generate> | undefined;
  const art = () => (cache ??= generate(root));
  return {
    name: 'animapverse-entity-art',
    resolveId: (id) => (id === MODULE ? `\0${MODULE}` : undefined),
    load: (id) => (id === `\0${MODULE}` ? `export const ART_BASE = ${JSON.stringify(`/${ART_DIR}/${art().version}`)};` : undefined),
    // Copia diretta e non `emitFile`: oltre 5.000 file riempirebbero il manifest e il log di Vite.
    writeBundle(options) {
      if (!build || ssr) return;
      const out = join(options.dir ?? dirname(options.file ?? resolve(root, 'dist/x')), ART_DIR, art().version);
      cpSync(art().dir, out, { recursive: true });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const m = URL_RE.exec((req.url ?? '').split('?')[0]);
        const file = m && join(art().dir, m[1], `${m[2]}.svg`);
        if (!file || !existsSync(file)) return next();
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'no-cache');
        res.end(readFileSync(file));
      });
    },
  };
}
