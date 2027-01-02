/**
 * My Universe (M7-B) — validazione di dati NON fidati (preferiti, cronologia, backup). Modulo separato dal core perché
 * serve solo quando si legge il localStorage o si importa un file: si carica in modo lazy, fuori dal JS critico.
 *
 * `sanitizeData` costruisce SEMPRE oggetti nuovi dai soli campi noti (mai un merge dell'input: nessun rischio di
 * prototype pollution) ed è usato sia per i dati salvati (che possono essere corrotti) sia, con controlli aggiuntivi,
 * per l'import del backup (`myUniverse.ts`).
 */
import {
  FAV_CATEGORIES,
  FAV_MAX,
  HISTORY_KINDS,
  HISTORY_MAX,
  cleanName,
  historyId,
  emptyData,
  type FavCategory,
  type HistoryItem,
  type HistoryKind,
  type MyUniverseData,
} from '@/lib/myUniverseCore';

/** Id e slug: kebab-case ASCII minuscolo. */
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const isId = (v: unknown): v is string => typeof v === 'string' && v.length <= 100 && ID.test(v);

/** Chiave preferito ben formata per la categoria (non verifica che esista). */
export function isFavKey(category: FavCategory, v: unknown): v is string {
  if (typeof v !== 'string' || v.length > 201) return false;
  if (category === 'worlds') return isId(v);
  const i = v.indexOf('/');
  return i > 0 && isId(v.slice(0, i)) && isId(v.slice(i + 1));
}

/** Percorso relativo del sito: `/lang/world[/category/slug]`, solo caratteri kebab (nessun query, hash, schema, `//`). */
const PATH = /^\/(?:it|en|es|fr|de|ja)(?:\/[a-z0-9]+(?:-[a-z0-9]+)*){1,3}$/;
export const isRelativePath = (v: unknown): v is string => typeof v === 'string' && v.length <= 240 && PATH.test(v);

const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export interface SanitizeOptions {
  /** Controllo aggiuntivo (import): la chiave esiste davvero? Default: solo il formato. */
  knownFav?: (category: FavCategory, key: string) => boolean;
  /** Controllo aggiuntivo (import) di una voce di cronologia già ben formata. */
  knownHistory?: (item: HistoryItem) => boolean;
}

export interface SanitizeResult {
  data: MyUniverseData;
  /** Preferiti e voci di cronologia accettati / scartati (formato, sconosciuti, doppioni, oltre i limiti). */
  accepted: number;
  skipped: number;
}

function sanitizeHistoryItem(raw: unknown): HistoryItem | null {
  if (!isObj(raw)) return null;
  const { path, kind, worldId, slug, name } = raw;
  if (!isRelativePath(path) || !(HISTORY_KINDS as readonly unknown[]).includes(kind) || !isId(worldId)) return null;
  const k = kind as HistoryKind;
  if (k === 'world' ? slug !== '' : !isId(slug)) return null;
  return { path, kind: k, worldId, slug: slug as string, name: cleanName(name) };
}

/**
 * Costruisce `MyUniverseData` da un valore non fidato. Mai eccezioni: ciò che non è valido viene scartato e contato.
 * Limiti: `FAV_MAX` per categoria, `HISTORY_MAX` di cronologia (le più recenti, in ordine), nessun doppione.
 */
export function sanitizeData(raw: unknown, opts: SanitizeOptions = {}): SanitizeResult {
  const data = emptyData();
  let accepted = 0;
  let skipped = 0;
  if (!isObj(raw)) return { data, accepted, skipped };

  const favs = own(raw, 'favourites') ? raw.favourites : undefined;
  for (const category of FAV_CATEGORIES) {
    const list = isObj(favs) && own(favs, category) ? favs[category] : [];
    if (!Array.isArray(list)) {
      skipped += 1;
      continue;
    }
    const seen = new Set<string>();
    for (const key of list) {
      if (!isFavKey(category, key) || seen.has(key) || seen.size >= FAV_MAX || (opts.knownFav && !opts.knownFav(category, key))) {
        skipped += 1;
        continue;
      }
      seen.add(key);
      data.favourites[category].push(key);
      accepted += 1;
    }
  }

  const hist = own(raw, 'history') ? raw.history : [];
  if (Array.isArray(hist)) {
    const seen = new Set<string>();
    for (const r of hist) {
      const item = sanitizeHistoryItem(r);
      if (!item || seen.has(historyId(item)) || data.history.length >= HISTORY_MAX || (opts.knownHistory && !opts.knownHistory(item))) {
        skipped += 1;
        continue;
      }
      seen.add(historyId(item));
      data.history.push(item);
      accepted += 1;
    }
  } else skipped += 1;

  const settings = own(raw, 'settings') ? raw.settings : undefined;
  if (isObj(settings) && own(settings, 'historyEnabled') && typeof settings.historyEnabled === 'boolean') {
    data.historyEnabled = settings.historyEnabled;
  } else if (own(raw, 'historyEnabled') && typeof raw.historyEnabled === 'boolean') {
    data.historyEnabled = raw.historyEnabled;
  }
  return { data, accepted, skipped };
}

