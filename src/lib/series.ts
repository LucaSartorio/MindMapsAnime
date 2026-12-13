import type {
  CanonStatus,
  Character,
  Faction,
  Jutsu,
  Location,
  Series,
  SeriesConfig,
  StoryArc,
  Team,
  TimelineEvent,
  WorldConfig,
  WorldDataset,
} from '@/types';

/**
 * Filtro "Serie": blocchi narrativi di un'opera (es. Naruto: Parte 1 ·
 * Shippuden · Boruto · Film). Il codice è mondo-agnostico: fasce di archi,
 * eccezioni e tag vivono in `WorldConfig.series` (Naruto:
 * `src/data/naruto/config.ts`).
 *
 * Un mondo senza `series` non ha il filtro: le funzioni qui sotto
 * restituiscono `null` ("non applicabile") e `matchesSelectedSeries` lascia
 * passare tutto, anche se un filtro Serie è rimasto attivo da un altro mondo.
 */
type WorldWithConfig = { config?: WorldConfig };

function seriesConfigOf(world: WorldWithConfig): SeriesConfig | undefined {
  return world.config?.series;
}

/** Opzioni del filtro Serie per un mondo (vuoto = niente filtro). */
export function worldSeriesOptions(world: WorldWithConfig): Series[] {
  return seriesConfigOf(world)?.options ?? [];
}

function arcSeriesFor(
  arc: Pick<StoryArc, 'id' | 'order' | 'canonStatus' | 'canon'>,
  cfg: SeriesConfig,
): Series[] {
  const override = cfg.arcOverrides?.[arc.id];
  if (override) return override;
  const set: Series[] = [];
  const band = cfg.arcOrder.find((b) => b.maxOrder === undefined || arc.order <= b.maxOrder);
  if (band) set.push(band.series);
  const status = arc.canonStatus ?? arc.canon;
  if (status === 'movie' && cfg.movieSeries && !set.includes(cfg.movieSeries)) set.push(cfg.movieSeries);
  return set;
}

/** Serie di un singolo arco (`null` se il mondo non ha il filtro Serie). */
export function arcSeries(
  arc: Pick<StoryArc, 'id' | 'order' | 'canonStatus' | 'canon'>,
  dataset: WorldDataset,
): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  return cfg ? arcSeriesFor(arc, cfg) : null;
}

/**
 * Cache per mappa `arcId → Series[]` di un dataset.
 * Costruita lazy nelle funzioni di filtraggio.
 */
function buildArcSeriesIndex(dataset: WorldDataset, cfg: SeriesConfig): Map<string, Series[]> {
  const index = new Map<string, Series[]>();
  for (const arc of dataset.arcs) {
    index.set(arc.id, arcSeriesFor(arc, cfg));
  }
  return index;
}

/** Cache WeakMap così l'indice viene riusato senza ricalcolarlo. */
const arcIndexCache = new WeakMap<WorldDataset, Map<string, Series[]>>();
function arcIndexFor(dataset: WorldDataset, cfg: SeriesConfig): Map<string, Series[]> {
  let idx = arcIndexCache.get(dataset);
  if (!idx) {
    idx = buildArcSeriesIndex(dataset, cfg);
    arcIndexCache.set(dataset, idx);
  }
  return idx;
}

/** Tag dell'entità che aggiungono una serie (`SeriesConfig.tagSeries`). */
function addTagSeries(set: Set<Series>, tags: string[] | undefined, cfg: SeriesConfig): void {
  if (!cfg.tagSeries) return;
  for (const tag of tags ?? []) {
    const s = cfg.tagSeries[tag];
    if (s) set.add(s);
  }
}

/**
 * Deduce le serie di un'entità con `arcIds` (Character, Location, Team, Faction).
 *  - se `series` è già impostato a mano, vince
 *  - altrimenti unione delle serie dei suoi `arcIds` (+ `tagSeries`)
 *  - se `canonStatus === 'movie'` aggiunge `movieSeries`
 *  - se nulla è inferibile → tutte le serie (entità trasversale: non viene mai filtrata via)
 */
function deriveFromArcs(
  entity: {
    series?: Series[];
    arcIds?: string[];
    canonStatus?: CanonStatus;
    tags?: string[];
  },
  dataset: WorldDataset,
  cfg: SeriesConfig,
): Series[] {
  if (entity.series && entity.series.length > 0) return entity.series;
  const arcIndex = arcIndexFor(dataset, cfg);
  const set = new Set<Series>();
  for (const arcId of entity.arcIds ?? []) {
    const s = arcIndex.get(arcId);
    if (s) s.forEach((x) => set.add(x));
  }
  addTagSeries(set, entity.tags, cfg);
  if (entity.canonStatus === 'movie' && cfg.movieSeries) set.add(cfg.movieSeries);
  // Fallback: trasversale → tutte le serie (non viene filtrato via).
  if (set.size === 0) return [...cfg.options];
  return Array.from(set);
}

/** Serie di un personaggio. */
export function characterSeries(
  character: Character,
  dataset: WorldDataset,
): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  if (!cfg) return null;
  if (character.series && character.series.length > 0) return character.series;
  const override = dataset.seriesOverrides?.characters?.[character.id];
  if (override) return override;
  return deriveFromArcs(character, dataset, cfg);
}

/** Serie di una location. */
export function locationSeries(
  location: Location,
  dataset: WorldDataset,
): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  if (!cfg) return null;
  return deriveFromArcs(
    {
      series: location.series,
      arcIds: location.arcIds,
      canonStatus: location.canonStatus,
      tags: location.tags,
    },
    dataset,
    cfg,
  );
}

/** Serie di un evento. */
export function eventSeries(
  event: TimelineEvent,
  dataset: WorldDataset,
): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  if (!cfg) return null;
  if (event.series && event.series.length > 0) return event.series;
  const arcIds = event.arcId ? [event.arcId] : [];
  return deriveFromArcs(
    {
      series: undefined,
      arcIds,
      canonStatus: event.canonStatus ?? event.canon,
      tags: event.tags,
    },
    dataset,
    cfg,
  );
}

/** Serie di un jutsu. Deduce dai personaggi che lo usano. */
export function jutsuSeries(jutsu: Jutsu, dataset: WorldDataset): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  if (!cfg) return null;
  if (jutsu.series && jutsu.series.length > 0) return jutsu.series;
  const set = new Set<Series>();
  for (const cid of jutsu.characterIds ?? []) {
    const ch = dataset.characters.find((c) => c.id === cid);
    if (!ch) continue;
    for (const s of deriveFromArcs(ch, dataset, cfg)) set.add(s);
  }
  addTagSeries(set, jutsu.tags, cfg);
  if (jutsu.canonStatus === 'movie' && cfg.movieSeries) set.add(cfg.movieSeries);
  if (set.size === 0) return [...cfg.options];
  return Array.from(set);
}

/** Serie di una fazione/clan. */
export function factionSeries(
  faction: Faction,
  dataset: WorldDataset,
): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  return cfg ? deriveFromArcs(faction, dataset, cfg) : null;
}

/** Serie di un team. */
export function teamSeries(team: Team, dataset: WorldDataset): Series[] | null {
  const cfg = seriesConfigOf(dataset.world);
  if (!cfg) return null;
  return deriveFromArcs(
    {
      series: team.series,
      arcIds: team.arcIds,
      canonStatus: team.canonStatus,
      tags: team.tags,
    },
    dataset,
    cfg,
  );
}

/**
 * `selected` è il filtro UI (vuoto = nessun filtro).
 * Restituisce true se `entitySeries` interseca `selected` (o se è `null`).
 */
export function matchesSelectedSeries(
  entitySeries: Series[] | null,
  selected: Series[],
): boolean {
  // `null`: il mondo non ha il filtro Serie → nessuna entità viene esclusa.
  if (selected.length === 0 || entitySeries === null) return true;
  return entitySeries.some((s) => selected.includes(s));
}
