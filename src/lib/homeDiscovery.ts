import type { SupportedLocale } from '../types/i18n';

/**
 * Tipi e selezione PURA dei dati della home generati al build (`virtual:home-data`, `virtual:home-discovery`).
 * Nessun import di dataset: condiviso da plugin/script (Node), home (bundle iniziale) e chunk lazy.
 */

/** Testo per lingua: `en` sempre presente, le altre lingue solo se diverse dall'inglese. */
export type NameMap = { en: string } & Partial<Record<Exclude<SupportedLocale, 'en'>, string>>;

export interface DiscoverEntry {
  worldId: string;
  kind: 'character' | 'location';
  id: string;
  /** Slug pubblicato (segmento finale di `/{lang}/{world}/{characters|locations}/{slug}`). */
  slug: string;
  names: NameMap;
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
  characters: DiscoverEntry[];
  locations: DiscoverEntry[];
  trivia: DiscoverTrivia[];
}

export interface DiscoverToday {
  worldId: string;
  character: DiscoverEntry | null;
  place: DiscoverEntry | null;
  curiosity: DiscoverTrivia | null;
}

export interface HomeStats {
  worlds: number;
  characters: number;
  locations: number;
  arcs: number;
  events: number;
}

export interface HomeData {
  /** Data UTC del build, `YYYY-MM-DD`. */
  buildDay: string;
  stats: HomeStats;
  /** Conteggi per mondo (chiave: `AnimeWorld.id`), per le card del catalogo. */
  counts: Record<string, { characters: number; locations: number }>;
  heroWorldId: string;
  /** Anteprima mappa del mondo della Hero (file ≤ 64 KiB), se esiste: `file` = nome senza estensione. */
  heroPreview: { file: string; width: number; height: number } | null;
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
