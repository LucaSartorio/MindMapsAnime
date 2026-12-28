import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { Plugin } from 'vite';
import { toModule } from './homeDataPlugin';

/**
 * `virtual:search-index` (M7-A): URL degli indici di ricerca per lingua, generati al build da `scripts/search-index.ts`
 * (un sottoprocesso per processo Vite, in cache). Il modulo contiene SOLO URL: ogni indice è un asset con hash in
 * `dist/assets`, scaricato all'apertura della ricerca e mai incluso in un chunk JS. Se la generazione fallisce il build
 * fallisce.
 */
const ID = 'virtual:search-index';

export function searchIndex(options: { root: string }): Plugin {
  let cache: Record<string, string> | undefined;
  const compute = () => {
    if (cache) return cache;
    const tsx = resolve(options.root, 'node_modules/.bin/tsx');
    let out: string;
    try {
      out = execFileSync(tsx, ['--tsconfig', 'scripts/tsconfig.json', 'scripts/search-index.ts'], {
        cwd: options.root,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'inherit'],
        env: { PATH: process.env.PATH },
      });
    } catch (err) {
      throw new Error(`[search-index] generation failed (scripts/search-index.ts): ${err instanceof Error ? err.message : String(err)}`);
    }
    try {
      cache = JSON.parse(out.trim().split('\n').pop() ?? '') as Record<string, string>;
    } catch {
      throw new Error('[search-index] scripts/search-index.ts did not print valid JSON');
    }
    return cache;
  };
  return {
    name: 'animapverse-search-index',
    resolveId: (id) => (id === ID ? `\0${id}` : undefined),
    load: (id) => (id === `\0${ID}` ? toModule(compute()) : undefined),
  };
}
