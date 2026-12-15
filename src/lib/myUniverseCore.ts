/**
 * My Universe (M7-B) — modello dei dati locali e validazione, parte MINIMA (nel bundle iniziale: store + pulsanti).
 *
 * Tutto vive nel browser (localStorage): preferiti in 5 categorie, cronologia (max 30, recente per primo, senza
 * doppioni per URL) e l'impostazione che la attiva. Modulo puro (nessun DOM): `sanitizeData` costruisce SEMPRE oggetti
 * nuovi dai soli campi noti (mai un merge dell'input: nessun rischio di prototype pollution) ed è usato sia per i dati
 * salvati (che possono essere corrotti) sia, con controlli aggiuntivi, per l'import del backup (`myUniverse.ts`, lazy).
 */

export const FAV_CATEGORIES = ['worlds', 'characters', 'locations', 'factions', 'abilities'] as const;
export type FavCategory = (typeof FAV_CATEGORIES)[number];

export const HISTORY_KINDS = ['world', 'character', 'location', 'faction', 'ability'] as const;
export type HistoryKind = (typeof HISTORY_KINDS)[number];

export const FAV_MAX = 500;
export const HISTORY_MAX = 30;
export const NAME_MAX = 80;

/** Una voce della cronologia: pagina visitata (percorso relativo, mai un URL assoluto) + chiavi stabili. */
export interface HistoryItem {
  path: string;
  kind: HistoryKind;
  worldId: string;
  /** Slug pubblicato dell'entità; `''` per la landing di un mondo. */
  slug: string;
  /** Nome breve al momento della visita (solo testo, mai HTML); la UI preferisce il nome dell'indice. */
  name: string;
}

export interface MyUniverseData {
  /** `worlds`: `worldId`; le altre categorie: `worldId/slug` (lo slug è permanente e uguale in tutte le lingue). */
  favourites: Record<FavCategory, string[]>;
  history: HistoryItem[];
  historyEnabled: boolean;
}

export const emptyData = (): MyUniverseData => ({
  favourites: { worlds: [], characters: [], locations: [], factions: [], abilities: [] },
  history: [],
  historyEnabled: true,
});

export const favKey = (category: FavCategory, worldId: string, slug = ''): string =>
  category === 'worlds' ? worldId : `${worldId}/${slug}`;

/** Nome breve inerte: stringa senza caratteri di controllo né `<`/`>` (altrimenti vuoto); mai interpretata come HTML. */
export function cleanName(v: unknown): string {
  if (typeof v !== 'string') return '';
  // eslint-disable-next-line no-control-regex
  if (/[<>\u0000-\u001f\u007f]/.test(v)) return '';
  return v.trim().slice(0, NAME_MAX);
}

/** Identità di una voce di cronologia: la stessa pagina in un'altra lingua (slug permanenti) è la STESSA voce. */
export const historyId = (h: Pick<HistoryItem, 'kind' | 'worldId' | 'slug'>): string => `${h.kind}|${h.worldId}|${h.slug}`;

/**
 * Aggiunge in testa `item` a `history` (senza doppioni per pagina, qualunque sia la lingua: resta il percorso più
 * recente; max `HISTORY_MAX`); no-op se la cronologia è spenta.
 */
export function pushHistory(data: MyUniverseData, item: HistoryItem): MyUniverseData {
  if (!data.historyEnabled) return data;
  const id = historyId(item);
  const history = [item, ...data.history.filter((h) => historyId(h) !== id)].slice(0, HISTORY_MAX);
  return { ...data, history };
}

/** Attiva/disattiva la cronologia: spegnerla la svuota. */
export function setHistoryEnabled(data: MyUniverseData, enabled: boolean): MyUniverseData {
  return { ...data, historyEnabled: enabled, history: enabled ? data.history : [] };
}

/** Aggiunge o toglie `key` dai preferiti della categoria (nuovo in testa; oltre `FAV_MAX` non aggiunge). */
export function toggleFav(data: MyUniverseData, category: FavCategory, key: string): MyUniverseData {
  const list = data.favourites[category];
  const next = list.includes(key) ? list.filter((k) => k !== key) : list.length >= FAV_MAX ? list : [key, ...list];
  return next === list ? data : { ...data, favourites: { ...data.favourites, [category]: next } };
}
