/**
 * Risoluzione delle pagine SEO e etichette leggere (`resolveSeoPath`, `breadcrumbTrail`, fatti del mondo…): ciò che
 * serve al primo render e all'idratazione delle pagine dei mondi. I builder del `<head>` (`buildPageMeta`, stringhe,
 * descrizioni, schema) restano in `metadata.ts`, che riesporta questo modulo: server, prerender e test non cambiano;
 * nel client finiscono solo nel chunk lazy di `src/seo/runtime.ts`.
 */
import type {
  AnimeWorld,
  Character,
  Faction,
  Jutsu,
  Location,
  Nation,
  Route,
  StoryArc,
  WorldDataset,
} from '@/types';
import type { SupportedLocale } from '@/types/i18n';
import { getEntityDisplayName, getLocalizedText } from '@/utils/localization';
import { getAbilityTerm, getFactionsTerm, humanizeId } from '@/lib/worldConfig';
import { DIRECTORY_PAGE_SIZE, worldHasSeoLocale, type SeoLocale } from './config';
import {
  PAGINATED_CATEGORIES,
  categoryEntities,
  seoLocations,
  worldHasCategory,
  type SeoCategory,
} from './categories';
import {
  categoryPath,
  entityPath,
  homePath,
  mapPath,
  parseSeoPath,
  staticPagePath,
  timelinePath,
  worldPath,
  type StaticPage,
} from './paths';
import { entityIdFromSlug, getSlugIndex } from './slug';
import type { ArcMedia, MapFacts, WorldFacts } from './strings';
import type { Crumb } from './schema';

/**
 * Risoluzione dei path e dati di pagina usati dall'interfaccia al primo render (WorldRoute, breadcrumb, pagine SEO):
 * nessun builder di `<head>`, testi SEO o schema JSON-LD. Quelli stanno in `metadata.ts`, raggiunto dal client solo
 * tramite il runtime caricato dopo l'idratazione (`runtime.ts`).
 */

/* ------------------------------------------------------------------ */
/* Pagine risolte                                                       */
/* ------------------------------------------------------------------ */

/** Una pagina pubblica, già validata contro i dati (slug esistente, pagina in range). */
export type SeoPage =
  | { kind: 'home' }
  | { kind: 'static'; page: StaticPage }
  | { kind: 'world'; world: AnimeWorld; dataset?: WorldDataset }
  | { kind: 'map'; dataset: WorldDataset }
  | { kind: 'timeline'; dataset: WorldDataset; page: number; pageCount: number }
  | { kind: 'category'; dataset: WorldDataset; category: SeoCategory; page: number; pageCount: number }
  | { kind: 'entity'; dataset: WorldDataset; category: SeoCategory; id: string };

export interface ResolvedPage {
  lang: SeoLocale;
  page: SeoPage;
  /** Path canonico (senza query/hash). */
  path: string;
}

export function pageCountFor(dataset: WorldDataset, category: SeoCategory | 'timeline'): number {
  if (category === 'timeline') return Math.max(1, Math.ceil(dataset.events.length / DIRECTORY_PAGE_SIZE));
  if (!PAGINATED_CATEGORIES.includes(category)) return 1;
  return Math.max(1, Math.ceil(categoryEntities(dataset, category).length / DIRECTORY_PAGE_SIZE));
}

// `worldHasCategory` vive in `categories.ts` (leggero: l'header lo usa senza trascinare questo modulo nell'entry).
export { worldHasCategory };

/** Path canonico di una pagina risolta. */
export function pathOf(lang: SeoLocale, page: SeoPage): string {
  switch (page.kind) {
    case 'home':
      return homePath(lang);
    case 'static':
      return staticPagePath(lang, page.page);
    case 'world':
      return worldPath(lang, page.world);
    case 'map':
      return mapPath(lang, page.dataset);
    case 'timeline':
      return timelinePath(lang, page.dataset, page.page);
    case 'category':
      return categoryPath(lang, page.dataset, page.category, page.page);
    case 'entity':
      return entityPath(lang, page.dataset, page.category, page.id)!;
  }
}

/**
 * Risolve un pathname in una pagina esistente, oppure `null` (→ 404 reale).
 * `getDataset` restituisce il dataset GIÀ caricato per un mondo disponibile.
 */
export function resolveSeoPath(
  pathname: string,
  getDataset: (slug: string) => WorldDataset | undefined,
): ResolvedPage | null {
  const parsed = parseSeoPath(pathname);
  if (parsed.kind === 'unknown') return null;
  const { lang } = parsed;
  const wrap = (page: SeoPage): ResolvedPage => ({ lang, page, path: pathOf(lang, page) });

  if (parsed.kind === 'home') return wrap({ kind: 'home' });
  if (parsed.kind === 'static') return wrap({ kind: 'static', page: parsed.page });

  const world = parsed.world;
  // Un mondo non tradotto non ha pagine nelle lingue aggiuntive (`/es/...`).
  if (!worldHasSeoLocale(world, lang)) return null;
  const dataset = world.status === 'available' ? getDataset(world.slug) : undefined;
  if (parsed.kind === 'world') return wrap({ kind: 'world', world, dataset });
  // Le sottopagine esistono solo per i mondi con dataset.
  if (!dataset) return null;

  switch (parsed.kind) {
    case 'map':
      return wrap({ kind: 'map', dataset });
    case 'timeline': {
      if (dataset.events.length === 0) return null;
      const pageCount = pageCountFor(dataset, 'timeline');
      if (parsed.page > pageCount) return null;
      return wrap({ kind: 'timeline', dataset, page: parsed.page, pageCount });
    }
    case 'category': {
      if (!worldHasCategory(dataset, parsed.category)) return null;
      const pageCount = pageCountFor(dataset, parsed.category);
      if (parsed.page > pageCount) return null;
      return wrap({ kind: 'category', dataset, category: parsed.category, page: parsed.page, pageCount });
    }
    case 'entity': {
      const idx = getSlugIndex(dataset);
      const current = idx.redirects[parsed.category].get(parsed.slug) ?? parsed.slug;
      const id = entityIdFromSlug(dataset, parsed.category, current);
      if (!id) return null;
      const page: SeoPage = { kind: 'entity', dataset, category: parsed.category, id };
      // Uno slug precedente risolve l'entità ma il path canonico è quello attuale.
      return wrap(page);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Nomi & etichette                                                     */
/* ------------------------------------------------------------------ */

type AnyEntity = Character | Location | Faction | StoryArc | Route | Jutsu | Nation;

export function getSeoEntity(dataset: WorldDataset, category: SeoCategory, id: string): AnyEntity | undefined {
  return (categoryEntities(dataset, category) as AnyEntity[]).find((e) => e.id === id);
}

const dupCache = new WeakMap<WorldDataset, Map<string, Set<string>>>();

/** Nomi duplicati (stessa categoria, stessa lingua): servono a disambiguare i titoli. */
function duplicateNames(dataset: WorldDataset, category: SeoCategory, locale: SupportedLocale): Set<string> {
  let per = dupCache.get(dataset);
  if (!per) {
    per = new Map();
    dupCache.set(dataset, per);
  }
  const key = `${category}:${locale}`;
  const hit = per.get(key);
  if (hit) return hit;
  const seen = new Set<string>();
  const dups = new Set<string>();
  for (const e of categoryEntities(dataset, category) as AnyEntity[]) {
    const n = getEntityDisplayName(e, locale).toLowerCase();
    if (seen.has(n)) dups.add(n);
    seen.add(n);
  }
  per.set(key, dups);
  return dups;
}

/** Nome visualizzato di un'entità, disambiguato se un'altra della stessa categoria ha lo stesso nome. */
export function seoEntityName(
  dataset: WorldDataset,
  category: SeoCategory,
  id: string,
  locale: SupportedLocale,
): string {
  const e = getSeoEntity(dataset, category, id);
  if (!e) return id;
  const name = getEntityDisplayName(e, locale);
  if (!duplicateNames(dataset, category, locale).has(name.toLowerCase())) return name;
  let hint = '';
  if (category === 'locations') {
    const level = dataset.mapLevels.find((l) => l.id === (e as Location).mapLevelId);
    hint = level ? getLocalizedText(level.localizedName, locale) || level.name : '';
  }
  if (!hint) hint = humanizeId(getSlugIndex(dataset).byId[category].get(id)?.split('-').slice(-1)[0] ?? id);
  return `${name} (${hint})`;
}

/** Etichetta di una categoria nella lingua richiesta (usa i termini per-mondo). */
export function categoryLabel(
  world: AnimeWorld,
  category: SeoCategory | 'timeline' | 'map',
  locale: SupportedLocale,
  fallbacks: Record<SeoCategory | 'timeline' | 'map', string>,
): string {
  if (category === 'factions') return getFactionsTerm(world, locale, fallbacks.factions);
  if (category === 'abilities') return getAbilityTerm(world, locale);
  return fallbacks[category];
}


/* ------------------------------------------------------------------ */
/* Breadcrumb                                                            */
/* ------------------------------------------------------------------ */

export interface CrumbLabels {
  home: string;
  category: (world: AnimeWorld, category: SeoCategory | 'timeline' | 'map') => string;
  page: (n: number) => string;
}

/**
 * Traccia di breadcrumb di una pagina. Condivisa da JSON-LD (etichette nella
 * lingua dell'URL) e dal componente visibile `<Breadcrumbs>` (lingua UI).
 */
export function breadcrumbTrail(
  resolved: ResolvedPage,
  locale: SupportedLocale,
  labels: CrumbLabels,
): Crumb[] {
  const { lang, page } = resolved;
  const trail: Crumb[] = [{ name: labels.home, path: homePath(lang) }];
  const worldCrumb = (world: AnimeWorld) => ({
    name: getLocalizedText(world.title, locale),
    path: worldPath(lang, world),
  });
  switch (page.kind) {
    case 'home':
      return trail;
    case 'static':
      return trail;
    case 'world':
      return [...trail, worldCrumb(page.world)];
    case 'map':
      return [...trail, worldCrumb(page.dataset.world), { name: labels.category(page.dataset.world, 'map'), path: mapPath(lang, page.dataset) }];
    case 'timeline': {
      const t = [...trail, worldCrumb(page.dataset.world), { name: labels.category(page.dataset.world, 'timeline'), path: timelinePath(lang, page.dataset) }];
      if (page.page > 1) t.push({ name: labels.page(page.page), path: resolved.path });
      return t;
    }
    case 'category': {
      const t = [
        ...trail,
        worldCrumb(page.dataset.world),
        { name: labels.category(page.dataset.world, page.category), path: categoryPath(lang, page.dataset, page.category) },
      ];
      if (page.page > 1) t.push({ name: labels.page(page.page), path: resolved.path });
      return t;
    }
    case 'entity':
      return [
        ...trail,
        worldCrumb(page.dataset.world),
        { name: labels.category(page.dataset.world, page.category), path: categoryPath(lang, page.dataset, page.category) },
        { name: seoEntityName(page.dataset, page.category, page.id, locale), path: resolved.path },
      ];
  }
}

/* ------------------------------------------------------------------ */
/* Fatti dei mondi (landing, mappa, archi)                               */
/* ------------------------------------------------------------------ */

/**
 * Regioni (nazioni) ordinate per numero di luoghi con pagina, poi ordine del
 * dataset. Condiviso da description della landing e sezioni delle pagine, così
 * metadati e contenuto visibile citano le stesse regioni.
 */
export function regionsByPlaceCount(dataset: WorldDataset): Nation[] {
  const count = new Map<string, number>();
  for (const l of seoLocations(dataset)) if (l.nationId) count.set(l.nationId, (count.get(l.nationId) ?? 0) + 1);
  return dataset.nations
    .map((n, i) => ({ n, i, c: count.get(n.id) ?? 0 }))
    .filter((x) => x.c > 0)
    .sort((a, b) => b.c - a.c || a.i - b.i)
    .map((x) => x.n);
}

/** Sottomappe del mondo (ogni livello tranne la mappa principale), in ordine di dataset. */
export function subMapLevels(dataset: WorldDataset) {
  const main = dataset.world.defaultMapLevelId ?? dataset.mapLevels[0]?.id;
  return dataset.mapLevels.filter((l) => l.id !== main);
}

export function worldFacts(dataset: WorldDataset, locale: SupportedLocale): WorldFacts {
  const regions = regionsByPlaceCount(dataset);
  return {
    regions: regions.slice(0, 3).map((n) => getEntityDisplayName(n, locale)),
    moreRegions: regions.length > 3,
    places: seoLocations(dataset).length,
    characters: dataset.characters.length,
    arcs: dataset.arcs.length,
    journeys: dataset.routes.length,
  };
}

export function mapFacts(dataset: WorldDataset, locale: SupportedLocale): MapFacts {
  return {
    subMaps: subMapLevels(dataset).map((l) => getLocalizedText(l.localizedName, locale) || l.name),
    places: seoLocations(dataset).length,
    journeys: dataset.routes.length,
  };
}

/** Capitoli/episodi citati solo se presenti su almeno metà degli archi (niente promesse vuote). */
export function arcMedia(dataset: WorldDataset): ArcMedia {
  const half = dataset.arcs.length / 2;
  return {
    chapters: dataset.arcs.length > 0 && dataset.arcs.filter((a) => a.mangaChapters?.length).length >= half,
    episodes: dataset.arcs.length > 0 && dataset.arcs.filter((a) => a.animeEpisodes?.length).length >= half,
  };
}
