import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import type { Plugin } from 'vite';
import type { DiscoverPool, HomeData } from '../../src/lib/homeDiscovery';
import { utcDay } from '../../src/lib/homeDiscovery';

/**
 * Dati della home generati al build (M3): `virtual:home-data` (piccolo, nel bundle della home) e
 * `virtual:home-discovery` (pool completo, chunk lazy). Niente file committati, nessun dataset importato dalla home.
 *
 * Il calcolo gira in UN sottoprocesso Node per processo Vite (`scripts/home-data.ts`, risultato in cache nella
 * closure); se fallisce il build fallisce, mai un ripiego silenzioso.
 *
 * `buildDay` (data UTC `YYYY-MM-DD`) deve essere identico nella build client e in quella SSR (due processi Vite
 * separati in `npm run build`). Scelta: la build client lo calcola e lo scrive in `BUILD_DAY_FILE`; la build SSR
 * (che gira subito dopo) lo rilegge, così non esiste una corsa a mezzanotte. Se il file manca o è più vecchio di
 * `BUILD_DAY_MAX_AGE_MS` (SSR lanciata da sola) si usa il giorno corrente. In dev vale sempre oggi.
 */
export const BUILD_DAY_FILE = 'node_modules/.cache/animapverse/home-build-day.json';
const BUILD_DAY_MAX_AGE_MS = 2 * 60 * 60 * 1000;

/**
 * Un valore `asset:<percorso assoluto>` nel JSON di `scripts/home-data.ts` diventa un import `?url&no-inline` (file
 * con hash in `dist/assets`, mai un data URI dentro il JS): il modulo virtuale contiene solo URL.
 */
const ASSET_PREFIX = 'asset:';

export function toModule(value: unknown): string {
  const imports: string[] = [];
  const ids = new Map<string, string>();
  const json = JSON.stringify(value, (_key, v: unknown) => {
    if (typeof v !== 'string' || !v.startsWith(ASSET_PREFIX)) return v;
    const file = v.slice(ASSET_PREFIX.length);
    let id = ids.get(file);
    if (!id) {
      id = `__home_asset_${ids.size}`;
      ids.set(file, id);
      imports.push(`import ${id} from ${JSON.stringify(`${file}?url&no-inline`)};`);
    }
    return `\u0000${id}\u0000`;
  });
  return `${imports.join('\n')}\nexport default ${json.replace(/"\\u0000(__home_asset_\d+)\\u0000"/g, '$1')};`;
}

const HOME_DATA = 'virtual:home-data';
const HOME_DISCOVERY = 'virtual:home-discovery';

export interface HomeDataOptions {
  root: string;
  /** `vite build` (true) o dev server (false). */
  build: boolean;
  /** Build SSR (legge il giorno fissato dalla build client). */
  ssr: boolean;
}

function resolveBuildDay({ root, build, ssr }: HomeDataOptions): string {
  const today = utcDay(new Date());
  if (!build) return today;
  const file = resolve(root, BUILD_DAY_FILE);
  if (!ssr) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify({ day: today }));
    return today;
  }
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < BUILD_DAY_MAX_AGE_MS) {
    const day = (JSON.parse(readFileSync(file, 'utf8')) as { day?: string }).day;
    if (typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day)) return day;
  }
  return today;
}

export function homeData(options: HomeDataOptions): Plugin {
  let cache: { data: HomeData; pool: DiscoverPool } | undefined;
  const compute = () => {
    if (cache) return cache;
    const day = resolveBuildDay(options);
    const tsx = resolve(options.root, 'node_modules/.bin/tsx');
    let out: string;
    try {
      out = execFileSync(
        tsx,
        ['--tsconfig', 'scripts/tsconfig.json', 'scripts/home-data.ts', '--day', day],
        { cwd: options.root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, stdio: ['ignore', 'pipe', 'inherit'], env: { PATH: process.env.PATH } },
      );
    } catch (err) {
      throw new Error(`[home-data] generation failed (scripts/home-data.ts): ${err instanceof Error ? err.message : String(err)}`);
    }
    const last = out.trim().split('\n').pop() ?? '';
    try {
      cache = JSON.parse(last) as { data: HomeData; pool: DiscoverPool };
    } catch {
      throw new Error('[home-data] scripts/home-data.ts did not print valid JSON');
    }
    return cache;
  };

  return {
    name: 'animapverse-home-data',
    resolveId(id) {
      if (id === HOME_DATA || id === HOME_DISCOVERY) return `\0${id}`;
      return undefined;
    },
    load(id) {
      if (id === `\0${HOME_DATA}`) return toModule(compute().data);
      if (id === `\0${HOME_DISCOVERY}`) return toModule(compute().pool);
      return undefined;
    },
  };
}
