/**
 * My Universe (M7-B) — backup JSON: esportazione e import validato. Vive nel chunk lazy del pannello (mai nel bundle
 * iniziale). Funzioni pure, senza DOM: testate da `scripts/test-my-universe.ts`.
 *
 * L'import è input NON fidato: dimensione massima controllata PRIMA di leggere, `JSON.parse` in try/catch, schema e
 * versione esatti, tipo di ogni campo, limiti, id nel charset kebab e CONOSCIUTI (indice di ricerca della lingua), percorsi
 * di cronologia relativi, ricostruibili con gli helper SEO e coerenti con la voce; chiavi sconosciute ignorate; gli
 * oggetti dell'input non vengono mai fusi in altri (si costruiscono oggetti nuovi). Il testo è sempre reso come testo React.
 */
import { animeWorlds } from '@/data/worlds';
import { categoryPath, parseSeoPath, worldPath } from '@/seo/paths';
import type { SeoCategory } from '@/seo/categories';
import type { IndexKind, PreparedIndex } from '@/lib/searchIndex';
import {
  FAV_CATEGORIES,
  FAV_MAX,
  HISTORY_MAX,
  emptyData,
  historyId,
  type FavCategory,
  type HistoryItem,
  type HistoryKind,
  type MyUniverseData,
} from '@/lib/myUniverseCore';
import { sanitizeData } from '@/lib/myUniverseSanitize';

export const BACKUP_APP = 'animapverse';
export const BACKUP_SCHEMA = 'my-universe';
export const BACKUP_VERSION = 1;
export const BACKUP_MAX_BYTES = 256 * 1024;

export type ImportErrorCode = 'tooLarge' | 'malformed' | 'schema' | 'version';

export interface ImportOk {
  ok: true;
  data: MyUniverseData;
  imported: number;
  skipped: number;
}
export interface ImportFail {
  ok: false;
  error: ImportErrorCode;
}

/** Cosa sa l'indice della lingua: chiavi preferito e voci di cronologia che ESISTONO. */
export interface Known {
  fav(category: FavCategory, key: string): boolean;
  history(item: HistoryItem): boolean;
}

const CATEGORY_KIND: Record<FavCategory, IndexKind> = {
  worlds: 'world',
  characters: 'character',
  locations: 'location',
  factions: 'faction',
  abilities: 'jutsu',
};
const HISTORY_INDEX_KIND: Record<HistoryKind, IndexKind> = {
  world: 'world',
  character: 'character',
  location: 'location',
  faction: 'faction',
  ability: 'jutsu',
};

/** Chiave `kind|worldId|slug` di una pagina dell'indice. */
export const entryKey = (kind: IndexKind, worldId: string, slug: string) => `${kind}|${worldId}|${slug}`;

export interface IndexLookup {
  /** `kind|worldId|slug` → nome e href nella lingua dell'indice. */
  byKey: Map<string, { name: string; href: string }>;
  known: Known;
}

/**
 * Tabella di ricerca dall'indice di ricerca della lingua. È la fonte degli id conosciuti: contiene già nome, href e
 * tutte le pagine che esistono (`resolveSeoPath` al build) senza scaricare né importare alcun dataset.
 */
export function buildLookup(index: PreparedIndex): IndexLookup {
  const byKey = new Map<string, { name: string; href: string }>();
  for (const e of index.entries) {
    byKey.set(entryKey(e.kind, index.worlds[e.worldIdx].id, e.slug), { name: e.name, href: e.href });
  }
  const worldIds = new Set(animeWorlds.map((w) => w.id));
  return {
    byKey,
    known: {
      fav: (category, key) => {
        const i = key.indexOf('/');
        const worldId = i < 0 ? key : key.slice(0, i);
        return worldIds.has(worldId) && byKey.has(entryKey(CATEGORY_KIND[category], worldId, i < 0 ? '' : key.slice(i + 1)));
      },
      history: (item) => historyPathOk(item) && byKey.has(entryKey(HISTORY_INDEX_KIND[item.kind], item.worldId, item.slug)),
    },
  };
}

const HISTORY_CATEGORY: Record<Exclude<HistoryKind, 'world'>, SeoCategory> = {
  character: 'characters',
  location: 'locations',
  faction: 'factions',
  ability: 'abilities',
};

/**
 * Il percorso di una voce è quello che gli helper SEO costruirebbero: lingua valida, mondo noto, categoria e slug
 * coerenti con `kind`/`worldId`/`slug` (nessun percorso arbitrario, nessun altro schema o dominio).
 */
export function historyPathOk(item: HistoryItem): boolean {
  const parsed = parseSeoPath(item.path);
  const world = animeWorlds.find((w) => w.id === item.worldId);
  if (!world) return false;
  if (item.kind === 'world') {
    return parsed.kind === 'world' && parsed.world.id === world.id && item.path === worldPath(parsed.lang, world);
  }
  const category = HISTORY_CATEGORY[item.kind];
  return (
    parsed.kind === 'entity' &&
    parsed.world.id === world.id &&
    parsed.category === category &&
    parsed.slug === item.slug &&
    item.path === `${categoryPath(parsed.lang, world, category)}/${item.slug}`
  );
}

/** Corpo del backup (oggetto semplice, serializzabile). */
export function buildBackup(data: MyUniverseData, now = new Date()) {
  return {
    app: BACKUP_APP,
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    favourites: Object.fromEntries(FAV_CATEGORIES.map((c) => [c, [...data.favourites[c]]])),
    history: data.history.map((h) => ({ path: h.path, kind: h.kind, worldId: h.worldId, slug: h.slug, name: h.name })),
    settings: { historyEnabled: data.historyEnabled },
  };
}

export const backupFileName = (now = new Date()) => `animapverse-my-universe-${now.toISOString().slice(0, 10)}.json`;

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/;
const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

/**
 * Valida il TESTO di un backup (la dimensione del file va controllata prima di leggerlo: `size` lo ripete come rete di
 * sicurezza). Non muta nulla: restituisce i dati puliti (da fondere con `mergeData`) oppure un codice d'errore.
 */
export function parseBackup(text: string, known: Known, size = text.length): ImportOk | ImportFail {
  if (size > BACKUP_MAX_BYTES || text.length > BACKUP_MAX_BYTES) return { ok: false, error: 'tooLarge' };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'malformed' };
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { ok: false, error: 'schema' };
  const o = raw as Record<string, unknown>;
  if (!own(o, 'app') || o.app !== BACKUP_APP || !own(o, 'schema') || o.schema !== BACKUP_SCHEMA) return { ok: false, error: 'schema' };
  if (!own(o, 'version') || o.version !== BACKUP_VERSION) return { ok: false, error: 'version' };
  if (!own(o, 'exportedAt') || typeof o.exportedAt !== 'string' || !ISO.test(o.exportedAt)) return { ok: false, error: 'schema' };
  if (!own(o, 'favourites') || typeof o.favourites !== 'object' || o.favourites === null || Array.isArray(o.favourites)) {
    return { ok: false, error: 'schema' };
  }
  if (!own(o, 'history') || !Array.isArray(o.history)) return { ok: false, error: 'schema' };
  if (!own(o, 'settings') || typeof o.settings !== 'object' || o.settings === null) return { ok: false, error: 'schema' };
  const { data, accepted, skipped } = sanitizeData(o, { knownFav: known.fav, knownHistory: known.history });
  return { ok: true, data, imported: accepted, skipped };
}

/**
 * Unione dell'import con i dati attuali: ciò che c'è resta e ha la precedenza, il nuovo si accoda senza doppioni
 * (preferiti ≤ `FAV_MAX` per categoria, cronologia ≤ `HISTORY_MAX`). L'impostazione "cronologia" NON cambia; con la
 * cronologia spenta la cronologia importata è ignorata. Conta quanto è stato davvero aggiunto.
 */
export function mergeData(current: MyUniverseData, incoming: MyUniverseData): { data: MyUniverseData; added: number } {
  const next = emptyData();
  let added = 0;
  for (const c of FAV_CATEGORIES) {
    const merged = [...new Set([...current.favourites[c], ...incoming.favourites[c]])].slice(0, FAV_MAX);
    added += merged.filter((k) => !current.favourites[c].includes(k)).length;
    next.favourites[c] = merged;
  }
  next.historyEnabled = current.historyEnabled;
  if (current.historyEnabled) {
    // Stessa identità di `pushHistory`: la stessa pagina in un'altra lingua non è una voce nuova.
    const known = new Set(current.history.map(historyId));
    const extra = incoming.history.filter((h) => !known.has(historyId(h)));
    next.history = [...current.history, ...extra].slice(0, HISTORY_MAX);
    added += next.history.length - current.history.length;
  }
  return { data: next, added };
}
