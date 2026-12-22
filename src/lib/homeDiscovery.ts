import type { SupportedLocale } from '../types/i18n';

/**
 * Tipi e selezione PURA dei dati della home generati al build (`virtual:home-data`, `virtual:home-discovery`).
 * Nessun import di dataset: condiviso da plugin/script (Node), home (bundle iniziale) e chunk lazy.
 */

/** Testo per lingua: `en` sempre presente, le altre lingue solo se diverse dall'inglese. */
export type NameMap = { en: string } & Partial<Record<Exclude<SupportedLocale, 'en'>, string>>;

/**
 * Immagine di una tessera Discover. `src` è un URL già risolto da Vite (nello script di build è il percorso del
 * file su disco: `scripts/vite/homeDataPlugin.ts` lo trasforma in import `?url`).
 *  - `image`: immagine reale esistente (drop-in del luogo/personaggio o artwork del mondo), intera;
 *  - `map`: anteprima della mappa del mondo, ritagliata attorno a `focus` (frazioni 0–1 del piano del luogo);
 *  - `placeholder`: segnaposto SVG del progetto (ritratto composto o motivo del mondo), generato al build.
 */
export interface DiscoverImage {
  kind: 'image' | 'map' | 'placeholder';
  src: string;
  focus?: { x: number; y: number };
}

export interface DiscoverEntry {
  worldId: string;
  kind: 'character' | 'location';
  id: string;
  /** Slug pubblicato (segmento finale di `/{lang}/{world}/{characters|locations}/{slug}`). */
  slug: string;
  names: NameMap;
  image?: DiscoverImage;
}

export interface DiscoverTrivia {
  worldId: string;
  characterId: string;
  slug: string;
  names: NameMap;
  text: NameMap;
}

export interface DiscoverPool {
  /** Mondi disponibili, ordinati per id. */
  worldIds: string[];
  /** Immagine della tessera mondo (artwork 960 px o anteprima mappa ≤ 64 KiB), solo per i mondi che ne hanno una. */
  worldImages: Record<string, DiscoverImage>;
  characters: DiscoverEntry[];
  locations: DiscoverEntry[];
  trivia: DiscoverTrivia[];
}

export interface DiscoverToday {
  worldId: string;
  worldImage: DiscoverImage | null;
  character: DiscoverEntry | null;
  place: DiscoverEntry | null;
  curiosity: DiscoverTrivia | null;
}

export interface HomeStats {
  worlds: number;
  characters: number;
  locations: number;
  /**
   * Mappe interattive: livelli di mappa (mappa del mondo + sotto-mappe navigabili) con uno sfondo e almeno un luogo
   * collocato. Non è il numero di mondi: un mondo ha di norma più mappe.
   */
  maps: number;
}

/** Varianti WebP di un artwork del mondo (`scripts/world-art.py`): URL risolti da Vite. */
export interface WorldArt {
  /** Hero mobile 4:5, 640×800. */
  heroMobile: string;
  /** Hero 21:9, 1280×550 e 1920×820. */
  hero1280: string;
  hero1920: string;
  /** Card 16:9, 480×270 e 960×540 (card in evidenza e Discover). */
  card480: string;
  card960: string;
}

export interface HomeData {
  /** Data UTC del build, `YYYY-MM-DD`. */
  buildDay: string;
  stats: HomeStats;
  /** Conteggi per mondo (chiave: `AnimeWorld.id`), per le card del catalogo. */
  counts: Record<string, { characters: number; locations: number; maps: number }>;
  /** Artwork del restyling, solo per i mondi che li hanno (tutte e cinque le varianti, entro i tetti di peso). */
  art: Record<string, WorldArt>;
  heroWorldId: string;
  /**
   * Variabili CSS dell'accento del mondo della Hero (`worldAccentVars`, calcolate al build): la card in evidenza del
   * catalogo le usa senza portare nella home l'intera tabella degli accenti. `null` se il mondo non ha accento.
   */
  heroAccent: Record<string, string> | null;
  /**
   * Colore d'accento per interfaccia (`--wa-d-ui` tema scuro, `--wa-l-ui` chiaro) di ogni mondo disponibile, per il
   * bordo dei Portali: solo le due variabili usate, stesso motivo di `heroAccent`.
   */
  portalAccents: Record<string, Record<string, string>>;
  /** Anteprima attenuata della mappa del mondo della Hero (≤ 16 KiB, ripiego senza artwork): URL e dimensioni. */
  heroPreview: { src: string; width: number; height: number } | null;
  discoverToday: DiscoverToday;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Giorni dal 1970-01-01 (UTC) di una data `YYYY-MM-DD`. */
export function dayIndex(day: string): number {
  if (!DAY_RE.test(day)) throw new Error(`Invalid day "${day}" (expected YYYY-MM-DD)`);
  const ms = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(ms)) throw new Error(`Invalid day "${day}"`);
  return Math.floor(ms / 86_400_000);
}

/** Data UTC `YYYY-MM-DD` di un istante. */
export function utcDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

const mod = (n: number, m: number) => ((n % m) + m) % m;

/** Mondo della Hero: indice = giorni dall'epoca % n sui mondi ordinati per id. */
export function pickHeroWorldId(sortedWorldIds: readonly string[], day: string): string {
  if (!sortedWorldIds.length) throw new Error('No available worlds');
  return sortedWorldIds[mod(dayIndex(day), sortedWorldIds.length)];
}

/** Mondo di Discover: sfasato di 3 rispetto alla Hero (diverso da essa se i mondi sono più di 3). */
export function pickDiscoverWorldId(sortedWorldIds: readonly string[], day: string): string {
  if (!sortedWorldIds.length) throw new Error('No available worlds');
  return sortedWorldIds[mod(dayIndex(day) + 3, sortedWorldIds.length)];
}

/** FNV-1a 32 bit: hash deterministico di `day|salt`. */
export function dayHash(day: string, salt: string): number {
  let h = 0x811c9dc5;
  const s = `${day}|${salt}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pickFrom<T>(list: readonly T[], day: string, salt: string): T | null {
  return list.length ? list[dayHash(day, salt) % list.length] : null;
}

/**
 * Scelte del giorno. Personaggio e luogo: dall'intero pool (sale diverso). Curiosità: solo se il mondo del giorno
 * ha trivia nel pool, altrimenti `null`.
 */
export function pickDiscoverToday(pool: DiscoverPool, day: string): DiscoverToday {
  const worldId = pickDiscoverWorldId(pool.worldIds, day);
  return {
    worldId,
    worldImage: pool.worldImages[worldId] ?? null,
    character: pickFrom(pool.characters, day, 'character'),
    place: pickFrom(pool.locations, day, 'place'),
    curiosity: pickFrom(
      pool.trivia.filter((t) => t.worldId === worldId),
      day,
      'curiosity',
    ),
  };
}

/** Testo nella lingua UI (`en` come ripiego: le altre lingue sono memorizzate solo se diverse). */
export function pickName(names: NameMap, locale: SupportedLocale): string {
  return names[locale as keyof NameMap] ?? names.en;
}
