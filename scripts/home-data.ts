/**
 * Dati della home generati al build (M3). Eseguito UNA volta per processo Vite da `scripts/vite/homeDataPlugin.ts`:
 *
 *   tsx --tsconfig scripts/tsconfig.json scripts/home-data.ts --day YYYY-MM-DD
 *
 * Stampa su stdout un JSON `{ data: HomeData, pool: DiscoverPool }` (nient'altro). Carica i dataset dei mondi
 * disponibili come `validate-data.ts` (registro + overlay es/fr).
 *
 * Immagini: ogni campo immagine contiene `asset:<percorso assoluto>`; il plugin lo trasforma in un import `?url`
 * (file con hash in `dist/assets`, scaricato solo da chi lo mostra). L'unica scrittura su disco sono i segnaposto SVG
 * delle tessere Discover (`node_modules/.cache/animapverse/discover-art/<sha>.svg`): lo stesso `EntityImage` delle
 * schede, reso al build con un server Vite in-process (serve `import.meta.glob`), così la home non carica il codice
 * dei ritratti.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Character, Location, WorldDataset } from '../src/types';
import { SUPPORTED_LOCALES, type SupportedLocale } from '../src/types/i18n';
import { animeWorlds } from '../src/data/worlds';
import { hasWorldDataset, loadWorldDatasetWithTranslations } from '../src/data/registry';
import { getEntityDisplayName, getLocalizedText } from '../src/utils/localization';
import { entitySlug } from '../src/seo/slug';
import { worldAccentVars } from '../src/lib/worldAccents';
import { imageSize } from './image-size';
import { SEO_LOCALES, worldHasSeoLocale } from '../src/seo/config';
import { entityPath } from '../src/seo/paths';
import { isIndexable, resolveSeoPath } from '../src/seo/metadata';
import type { AnimeWorld } from '../src/types';
import {
  pickDiscoverToday,
  pickHeroWorldId,
  type DiscoverEntry,
  type DiscoverImage,
  type DiscoverPool,
  type DiscoverTrivia,
  type HomeData,
  type NameMap,
  type WorldArt,
} from '../src/lib/homeDiscovery';

const PER_KIND_CAP = 24;
/** Tetto della variante Hero (elemento LCP della home: misura M3, 54 KB → +0,7 s di LCP mobile reale). */
const HERO_MAX_BYTES = 16 * 1024;
const HERO_WIDTH = 640;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORLD_ASSETS = join(ROOT, 'src', 'assets', 'worlds');
const PREVIEW_DIR = join(WORLD_ASSETS, 'map-previews');
/** Artwork del restyling V15 (`scripts/world-art.py`): `src/assets/worlds/art/<slug>/<variante>.avif`. */
const ART_DIR = join(WORLD_ASSETS, 'art');
const ART_SPEC = JSON.parse(readFileSync(join(ROOT, 'scripts', 'world-art-variants.json'), 'utf8')) as {
  variants: { key: keyof WorldArt; file: string; width: number; height: number; maxBytes: number }[];
};
/** Tetto di ogni immagine linkata dalla home (budget immagini esistente, `scripts/perf-budget.mjs`). */
const IMAGE_MAX_BYTES = 64 * 1024;
const PREVIEW_WIDTHS = [1280, 800, 480];
const DROP_IN_EXT = ['webp', 'avif', 'jpg', 'jpeg', 'png', 'svg'];
const PLACEHOLDER_DIR = join(ROOT, 'node_modules', '.cache', 'animapverse', 'discover-art');
const asset = (file: string) => `asset:${file}`;

/**
 * La home linka solo pagine indicizzabili: l'entità deve esistere ed essere `isIndexable` in ogni lingua SEO in cui
 * il mondo ha pagine (es/fr solo se tradotto; altrimenti i link ricadono su /en tramite `worldPath`).
 */
function indexableEverywhere(w: AnimeWorld, d: WorldDataset, category: 'characters' | 'locations', id: string): boolean {
  for (const lang of SEO_LOCALES) {
    if (!worldHasSeoLocale(w, lang)) continue;
    const path = entityPath(lang, d, category, id);
    const resolved = path ? resolveSeoPath(path, (slug) => (slug === w.slug ? d : undefined)) : null;
    if (!resolved || !isIndexable(resolved)) return false;
  }
  return true;
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

function nameMap(resolve: (locale: SupportedLocale) => string): NameMap {
  const en = resolve('en');
  const out: NameMap = { en };
  for (const l of SUPPORTED_LOCALES) {
    if (l === 'en') continue;
    const v = resolve(l);
    if (v && v !== en) out[l] = v;
  }
  return out;
}

/** Rango del primo arco in cui compare l'entità (ordine degli archi del mondo); `undefined` se senza `arcIds`. */
function earliestArcRank(arcIds: string[] | undefined, rank: Map<string, number>): number | undefined {
  let best: number | undefined;
  for (const id of arcIds ?? []) {
    const r = rank.get(id);
    if (r !== undefined && (best === undefined || r < best)) best = r;
  }
  return best;
}

function isSafe(
  e: { arcIds?: string[]; canonStatus?: string; referenceStatus?: string },
  rank: Map<string, number>,
  safeCount: number,
): boolean {
  if (e.referenceStatus === 'needs_verification') return false;
  if (e.canonStatus !== undefined && e.canonStatus !== 'canon') return false;
  const first = earliestArcRank(e.arcIds, rank);
  return first !== undefined && first < safeCount;
}

/** Livello della mappa principale e nome base del suo raster (stessa regola di `worldMapImage`, src/seo/images.ts). */
function mainMap(dataset: WorldDataset) {
  const levelId = dataset.world.defaultMapLevelId ?? dataset.mapLevels[0]?.id;
  const level = dataset.mapLevels.find((l) => l.id === levelId);
  const bg = level?.backgroundAssetId ? dataset.assets.find((a) => a.id === level.backgroundAssetId) : undefined;
  if (!level || !bg?.url || !(level.width > 0) || !(level.height > 0)) return null;
  return { level, stem: bg.url.slice(bg.url.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '') };
}

/** Anteprima della mappa principale più larga entro `IMAGE_MAX_BYTES` (`scripts/map-previews.py`), se esiste. */
function previewFile(stem: string): string | null {
  for (const w of PREVIEW_WIDTHS) {
    const file = join(PREVIEW_DIR, `${stem}-${w}w.webp`);
    if (existsSync(file) && statSync(file).size <= IMAGE_MAX_BYTES) return file;
  }
  return null;
}

/**
 * Artwork del mondo: tutte le varianti o nessuna (una serie incompleta o troppo pesante ferma il build: meglio un
 * errore che una Hero senza immagine o un LCP fuori controllo).
 */
function worldArt(slug: string): Record<keyof WorldArt, string> | null {
  const files = ART_SPEC.variants.map((v) => ({ ...v, path: join(ART_DIR, slug, v.file) }));
  const present = files.filter((f) => existsSync(f.path));
  if (!present.length) return null;
  if (present.length < files.length) {
    const missing = files.filter((f) => !existsSync(f.path)).map((f) => f.file);
    throw new Error(`home-data: incomplete artwork for ${slug} (missing ${missing.join(', ')}); run scripts/world-art.py`);
  }
  for (const f of files) {
    const size = statSync(f.path).size;
    if (size > f.maxBytes || size > IMAGE_MAX_BYTES) {
      throw new Error(`home-data: ${slug}/${f.file} is ${size} B (> ${Math.min(f.maxBytes, IMAGE_MAX_BYTES)}); regenerate it`);
    }
    // width/height dei tag sono quelli della specifica: un file di altre misure verrebbe solo ritagliato.
    const dim = imageSize(readFileSync(f.path));
    if (dim?.format !== 'avif' || dim.width !== f.width || dim.height !== f.height) {
      const got = dim ? `${dim.format} ${dim.width}×${dim.height}` : 'unreadable';
      throw new Error(`home-data: ${slug}/${f.file} is ${got}, expected avif ${f.width}×${f.height}; run scripts/world-art.py`);
    }
  }
  return Object.fromEntries(files.map((f) => [f.key, f.path])) as Record<keyof WorldArt, string>;
}

/** Immagine drop-in già esistente di un'entità (`src/assets/worlds/<slug>/<folder>/<id>.<ext>`), entro il tetto. */
function dropIn(slug: string, folder: 'characters' | 'locations', id: string): string | null {
  for (const ext of DROP_IN_EXT) {
    const file = join(WORLD_ASSETS, slug, folder, `${id}.${ext}`);
    if (existsSync(file)) return statSync(file).size <= IMAGE_MAX_BYTES ? file : null;
  }
  return null;
}

type Renderer = (props: Record<string, unknown>) => string;
let renderer: Promise<{ render: Renderer; close: () => Promise<void> }> | undefined;

/** `EntityImage` caricato con un server Vite in-process (risolve `import.meta.glob` e l'alias `@/`). */
function getRenderer() {
  renderer ??= (async () => {
    const { createServer } = await import('vite');
    const vite = await createServer({
      root: ROOT,
      configFile: false,
      logLevel: 'error',
      appType: 'custom',
      server: { middlewareMode: true, hmr: false, watch: null },
      resolve: { alias: { '@': join(ROOT, 'src') } },
      esbuild: { jsx: 'automatic' },
      optimizeDeps: { noDiscovery: true, include: [] },
    });
    const mod = (await vite.ssrLoadModule('/src/components/common/EntityImage.tsx')) as {
      EntityImage: (p: Record<string, unknown>) => unknown;
    };
    return {
      render: (props) => renderToStaticMarkup(createElement(mod.EntityImage as never, props as never)),
      close: () => vite.close(),
    };
  })();
  return renderer;
}

/** Segnaposto SVG autonomo (stesso disegno delle schede), scritto una volta per contenuto in `PLACEHOLDER_DIR`. */
async function placeholder(props: Record<string, unknown>): Promise<DiscoverImage> {
  const { render } = await getRenderer();
  const svg = render(props).replace(
    /^<svg ([^>]*?)class="[^"]*" role="img" aria-label="[^"]*">/,
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" $1>',
  );
  if (!svg.startsWith('<svg xmlns=')) throw new Error(`home-data: unexpected EntityImage markup for ${String(props.id)}`);
  const file = join(PLACEHOLDER_DIR, `${createHash('sha256').update(svg).digest('hex').slice(0, 16)}.svg`);
  if (!existsSync(file)) {
    mkdirSync(PLACEHOLDER_DIR, { recursive: true });
    writeFileSync(file, svg);
  }
  return { kind: 'placeholder', src: asset(file) };
}

function pickPreview(dataset: WorldDataset): HomeData['heroPreview'] {
  const main = mainMap(dataset);
  if (!main) return null;
  const { level, stem } = main;
  // Solo la variante attenuata della Hero (`scripts/map-previews.py` → `map-previews/hero/<stem>.webp`, 640 px):
  // è l'elemento LCP della home, quindi resta leggera (≤ HERO_MAX_BYTES); senza variante → gradiente + logo.
  const file = join(PREVIEW_DIR, 'hero', `${stem}.webp`);
  if (!existsSync(file)) return null;
  const size = statSync(file).size;
  if (size > HERO_MAX_BYTES) {
    throw new Error(`home-data: ${stem} hero preview is ${size} B (> ${HERO_MAX_BYTES}); regenerate it lighter`);
  }
  return { src: asset(file), width: HERO_WIDTH, height: Math.round((HERO_WIDTH * level.height) / level.width) };
}

async function main() {
  const day = arg('--day');
  if (!day) throw new Error('home-data: missing --day YYYY-MM-DD');

  const worlds = animeWorlds.filter((w) => w.status === 'available').sort((a, b) => (a.id < b.id ? -1 : 1));
  if (!worlds.length) throw new Error('home-data: no available worlds');

  const datasets = new Map<string, WorldDataset>();
  for (const w of worlds) {
    if (!hasWorldDataset(w.slug)) throw new Error(`home-data: world ${w.slug} is available but has no loader`);
    const d = await loadWorldDatasetWithTranslations(w.slug);
    if (!d) throw new Error(`home-data: dataset ${w.slug} failed to load`);
    datasets.set(w.id, d);
  }

  const stats = { worlds: worlds.length, characters: 0, locations: 0, maps: 0 };
  const counts: HomeData['counts'] = {};
  const art: Record<string, WorldArt> = {};
  const pool: DiscoverPool = {
    worldIds: worlds.map((w) => w.id),
    worldImages: {},
    characters: [],
    locations: [],
    trivia: [],
  };

  for (const w of worlds) {
    const d = datasets.get(w.id)!;
    // Mappe interattive = livelli con uno sfondo e almeno un luogo collocato (mappa del mondo + sotto-mappe).
    const pinned = new Set(d.locations.map((l) => l.mapLevelId));
    const maps = d.mapLevels.filter((l) => l.backgroundAssetId && pinned.has(l.id)).length;
    stats.characters += d.characters.length;
    stats.locations += d.locations.length;
    stats.maps += maps;
    counts[w.id] = { characters: d.characters.length, locations: d.locations.length, maps };

    const main = mainMap(d);
    const preview = main ? previewFile(main.stem) : null;
    const worldArtFiles = worldArt(w.slug);
    if (worldArtFiles) {
      art[w.id] = Object.fromEntries(Object.entries(worldArtFiles).map(([k, f]) => [k, asset(f)])) as unknown as WorldArt;
      pool.worldImages[w.id] = { kind: 'image', src: asset(worldArtFiles.card960) };
    } else if (preview) {
      pool.worldImages[w.id] = { kind: 'map', src: asset(preview) };
    }

    // Anti-spoiler: primi 3 archi o primo 20% (il maggiore), nell'ordine degli archi del mondo.
    const ordered = [...d.arcs].sort((a, b) => a.order - b.order);
    const rank = new Map(ordered.map((a, i) => [a.id, i]));
    const safeCount = Math.max(3, Math.ceil(ordered.length * 0.2));

    const chars: Character[] = d.characters
      .filter((c) => isSafe(c, rank, safeCount) && entitySlug(d, 'characters', c.id) && indexableEverywhere(w, d, 'characters', c.id))
      // Cap deterministico: prima chi ha curiosità (altrimenti Discover non le mostrerebbe mai), poi per id.
      .sort((a, b) => Number(!a.trivia?.length) - Number(!b.trivia?.length) || (a.id < b.id ? -1 : 1))
      .slice(0, PER_KIND_CAP)
      .sort((a, b) => (a.id < b.id ? -1 : 1));
    const locs: Location[] = d.locations
      .filter((l) => isSafe(l, rank, safeCount) && entitySlug(d, 'locations', l.id) && indexableEverywhere(w, d, 'locations', l.id))
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .slice(0, PER_KIND_CAP);

    const entry = (kind: DiscoverEntry['kind'], e: Character | Location, image: DiscoverImage): DiscoverEntry => ({
      worldId: w.id,
      kind,
      id: e.id,
      slug: entitySlug(d, kind === 'character' ? 'characters' : 'locations', e.id)!,
      names: nameMap((l) => getEntityDisplayName(e, l)),
      image,
    });
    // Personaggio: immagine reale esistente, altrimenti il segnaposto delle schede (ritratto composto se ha `appearance`).
    const characterImage = async (c: Character): Promise<DiscoverImage> => {
      const real = dropIn(w.slug, 'characters', c.id);
      if (real) return { kind: 'image', src: asset(real) };
      return placeholder({
        kind: 'character',
        id: `${c.id}~home`,
        name: getEntityDisplayName(c, 'en'),
        worldSlug: w.slug,
        villageId: c.villageLocationId,
        appearance: c.appearance,
      });
    };
    // Luogo: immagine reale esistente → ritaglio della mappa principale attorno al pin → segnaposto delle schede.
    const locationImage = async (l: Location): Promise<DiscoverImage> => {
      const real = dropIn(w.slug, 'locations', l.id);
      if (real) return { kind: 'image', src: asset(real) };
      if (main && preview && l.mapLevelId === main.level.id) {
        const x = l.x / main.level.width;
        const y = l.y / main.level.height;
        if (x >= 0 && x <= 1 && y >= 0 && y <= 1) {
          return { kind: 'map', src: asset(preview), focus: { x: Math.round(x * 1000) / 1000, y: Math.round(y * 1000) / 1000 } };
        }
      }
      // Id con suffisso: `EntityImage` non deve riprendere un drop-in scartato perché oltre il tetto di peso.
      return placeholder({ kind: 'location', id: `${l.id}~home`, name: getEntityDisplayName(l, 'en'), worldSlug: w.slug, locationType: l.type });
    };
    for (const c of chars) {
      const e = entry('character', c, await characterImage(c));
      pool.characters.push(e);
      for (const t of c.trivia ?? []) {
        const text = nameMap((l) => getLocalizedText(t, l));
        if (!text.en) continue;
        pool.trivia.push({ worldId: w.id, characterId: c.id, slug: e.slug, names: e.names, text } satisfies DiscoverTrivia);
      }
    }
    for (const l of locs) pool.locations.push(entry('location', l, await locationImage(l)));
  }
  if (renderer) await (await renderer).close();

  const heroWorldId = pickHeroWorldId(pool.worldIds, day);
  const data: HomeData = {
    buildDay: day,
    stats,
    counts,
    art,
    heroWorldId,
    heroAccent: (worldAccentVars(animeWorlds.find((w) => w.id === heroWorldId)?.slug ?? '') as Record<string, string> | undefined) ?? null,
    portalAccents: Object.fromEntries(
      animeWorlds
        .filter((w) => w.status === 'available')
        .map((w) => [w.id, Object.fromEntries(Object.entries(worldAccentVars(w.slug) ?? {}).filter(([k]) => k.endsWith('-ui')))]),
    ),
    heroPreview: pickPreview(datasets.get(heroWorldId)!),
    discoverToday: pickDiscoverToday(pool, day),
  };
  process.stdout.write(JSON.stringify({ data, pool }));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack ?? err.message : err);
  process.exit(1);
});
