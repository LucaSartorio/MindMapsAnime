/**
 * Dati della home generati al build (M3). Eseguito UNA volta per processo Vite da `scripts/vite/homeDataPlugin.ts`:
 *
 *   tsx --tsconfig scripts/tsconfig.json scripts/home-data.ts --day YYYY-MM-DD
 *
 * Stampa su stdout un JSON `{ data: HomeData, pool: DiscoverPool }` (nient'altro). Carica i dataset dei mondi
 * disponibili come `validate-data.ts` (registro + overlay es/fr) e non scrive nulla.
 */
import { existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Character, Location, WorldDataset } from '../src/types';
import { SUPPORTED_LOCALES, type SupportedLocale } from '../src/types/i18n';
import { animeWorlds } from '../src/data/worlds';
import { hasWorldDataset, loadWorldDatasetWithTranslations } from '../src/data/registry';
import { getEntityDisplayName, getLocalizedText } from '../src/utils/localization';
import { entitySlug } from '../src/seo/slug';
import { SEO_LOCALES, worldHasSeoLocale } from '../src/seo/config';
import { entityPath } from '../src/seo/paths';
import { isIndexable, resolveSeoPath } from '../src/seo/metadata';
import type { AnimeWorld } from '../src/types';
import {
  pickDiscoverToday,
  pickHeroWorldId,
  type DiscoverEntry,
  type DiscoverPool,
  type DiscoverTrivia,
  type HomeData,
  type NameMap,
} from '../src/lib/homeDiscovery';

const PER_KIND_CAP = 24;
/** Tetto della variante Hero (elemento LCP della home: misura M3, 54 KB → +0,7 s di LCP mobile reale). */
const HERO_MAX_BYTES = 16 * 1024;
const HERO_WIDTH = 640;
const PREVIEW_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'worlds', 'map-previews');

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

function pickPreview(dataset: WorldDataset): HomeData['heroPreview'] {
  // Stessa regola di `worldMapImage` (src/seo/images.ts, che usa `import.meta.glob` e non gira in Node).
  const levelId = dataset.world.defaultMapLevelId ?? dataset.mapLevels[0]?.id;
  const level = dataset.mapLevels.find((l) => l.id === levelId);
  const asset = level?.backgroundAssetId ? dataset.assets.find((a) => a.id === level.backgroundAssetId) : undefined;
  if (!level || !asset?.url || !(level.width > 0)) return null;
  const stem = asset.url.slice(asset.url.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
  // Solo la variante attenuata della Hero (`scripts/map-previews.py` → `map-previews/hero/<stem>.webp`, 640 px):
  // è l'elemento LCP della home, quindi resta leggera (≤ HERO_MAX_BYTES); senza variante → gradiente + logo.
  const file = join(PREVIEW_DIR, 'hero', `${stem}.webp`);
  if (!existsSync(file)) return null;
  const size = statSync(file).size;
  if (size > HERO_MAX_BYTES) {
    throw new Error(`home-data: ${stem} hero preview is ${size} B (> ${HERO_MAX_BYTES}); regenerate it lighter`);
  }
  return { file: stem, width: HERO_WIDTH, height: Math.round((HERO_WIDTH * level.height) / level.width) };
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

  const stats = { worlds: worlds.length, characters: 0, locations: 0, arcs: 0, events: 0 };
  const counts: HomeData['counts'] = {};
  const pool: DiscoverPool = { worldIds: worlds.map((w) => w.id), characters: [], locations: [], trivia: [] };

  for (const w of worlds) {
    const d = datasets.get(w.id)!;
    stats.characters += d.characters.length;
    stats.locations += d.locations.length;
    stats.arcs += d.arcs.length;
    stats.events += d.events.length;
    counts[w.id] = { characters: d.characters.length, locations: d.locations.length };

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

    const entry = (kind: DiscoverEntry['kind'], e: Character | Location): DiscoverEntry => ({
      worldId: w.id,
      kind,
      id: e.id,
      slug: entitySlug(d, kind === 'character' ? 'characters' : 'locations', e.id)!,
      names: nameMap((l) => getEntityDisplayName(e, l)),
    });
    for (const c of chars) {
      const e = entry('character', c);
      pool.characters.push(e);
      for (const t of c.trivia ?? []) {
        const text = nameMap((l) => getLocalizedText(t, l));
        if (!text.en) continue;
        pool.trivia.push({ worldId: w.id, characterId: c.id, slug: e.slug, names: e.names, text } satisfies DiscoverTrivia);
      }
    }
    for (const l of locs) pool.locations.push(entry('location', l));
  }

  const heroWorldId = pickHeroWorldId(pool.worldIds, day);
  const data: HomeData = {
    buildDay: day,
    stats,
    counts,
    heroWorldId,
    heroPreview: pickPreview(datasets.get(heroWorldId)!),
    discoverToday: pickDiscoverToday(pool, day),
  };
  process.stdout.write(JSON.stringify({ data, pool }));
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack ?? err.message : err);
  process.exit(1);
});
