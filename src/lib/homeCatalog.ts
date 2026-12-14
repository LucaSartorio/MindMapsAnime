/**
 * Logica PURA del catalogo della home (nessun import di dataset né di React): ordinamento, filtri e "12 + Mostra altri".
 * Testata in `scripts/home-catalog.test.ts`.
 */

/** Numero di card visibili senza filtri; le altre sono nell'HTML con `hidden` finché non si preme "Mostra altri". */
export const CATALOG_INITIAL_VISIBLE = 12;

/** Vocabolario ristretto di tag genere/target usabili come filtro (valori dei `tags` dei mondi, mai tradotti). */
export const CATALOG_GENRE_TAGS = [
  'shonen',
  'seinen',
  'shojo',
  'josei',
  'azione',
  'fantasy',
  'avventura',
  'horror',
  'commedia',
  'sport',
] as const;

export interface CatalogWorld {
  id: string;
  tags: readonly string[];
}

/** Tag del vocabolario presenti su almeno un mondo, nell'ordine del vocabolario. */
export function availableGenreTags(worlds: readonly CatalogWorld[], vocabulary: readonly string[] = CATALOG_GENRE_TAGS): string[] {
  return vocabulary.filter((tag) => worlds.some((w) => w.tags.includes(tag)));
}

export interface CatalogFilters {
  /** Generi scelti: un mondo passa se ha ALMENO UNO dei generi (OR); vuoto = nessun vincolo. */
  genres: readonly string[];
  /** Solo mondi con almeno una scena 3D (AND con i generi). */
  only3d: boolean;
}

export function filterCatalog<T extends CatalogWorld>(
  worlds: readonly T[],
  filters: CatalogFilters,
  sceneCount: (worldId: string) => number,
): T[] {
  return worlds.filter(
    (w) =>
      (filters.genres.length === 0 || filters.genres.some((g) => w.tags.includes(g))) &&
      (!filters.only3d || sceneCount(w.id) > 0),
  );
}

/** Ordine alfabetico per titolo localizzato; il mondo in evidenza (se presente) va in testa. Non muta l'input. */
export function orderCatalog<T extends CatalogWorld>(
  worlds: readonly T[],
  titleOf: (w: T) => string,
  locale: string,
  featuredId?: string,
): T[] {
  const sorted = [...worlds].sort((a, b) => titleOf(a).localeCompare(titleOf(b), locale) || a.id.localeCompare(b.id));
  const i = featuredId ? sorted.findIndex((w) => w.id === featuredId) : -1;
  if (i > 0) sorted.unshift(...sorted.splice(i, 1));
  return sorted;
}

export interface CatalogSlice {
  /** Card con indice >= `visibleCount` vanno rese con `hidden`. */
  visibleCount: number;
  hiddenCount: number;
  /** Mostra il pulsante "Mostra altri". */
  canExpand: boolean;
}

/**
 * Quante card mostrare. Con filtri/ricerca attivi (`filtering`) o dopo l'espansione: tutte. Il primo render usa
 * sempre `expanded = false, filtering = false`, uguale su server e client.
 */
export function sliceCatalog(
  total: number,
  opts: { expanded: boolean; filtering: boolean; limit?: number },
): CatalogSlice {
  const limit = opts.limit ?? CATALOG_INITIAL_VISIBLE;
  const showAll = opts.filtering || opts.expanded || total <= limit;
  const visibleCount = showAll ? total : limit;
  const hiddenCount = total - visibleCount;
  return { visibleCount, hiddenCount, canExpand: !opts.filtering && hiddenCount > 0 };
}
