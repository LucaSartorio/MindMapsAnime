/**
 * Ricerca globale (M7-A): formato dell'indice sintetico per lingua e motore di ranking locale.
 *
 * L'indice è generato al BUILD (`scripts/search-index.ts`), uno per lingua SEO, e scaricato solo all'apertura della
 * ricerca. Contiene SOLO nomi, alias e tipo (+ mondo e URL): niente descrizioni, quindi pochi spoiler. Modulo puro e
 * deterministico (nessun DOM, nessuno stato): condiviso da script di build, chunk lazy della ricerca e test.
 */

import { slugify } from '@/seo/slug';

export const INDEX_KINDS = ['world', 'character', 'location', 'faction', 'jutsu', 'arc', 'route'] as const;
export type IndexKind = (typeof INDEX_KINDS)[number];

/** Segmento URL della categoria per ogni tipo (da `SEO_CATEGORIES`); l'indice conserva solo lo slug. */
export const INDEX_CATEGORY: Record<IndexKind, string> = {
  world: '',
  character: 'characters',
  location: 'locations',
  faction: 'factions',
  jutsu: 'abilities',
  arc: 'arcs',
  route: 'journeys',
};

/**
 * `[kind, worldIdx, name, slug, aliases?]` — l'URL è `base + '/' + INDEX_CATEGORY[kind] + '/' + slug` (mondo: `base`).
 * `slug` è compatto: `''` = `slugify(name)`, un numero `i` = `slugify(aliases[i])` (di solito il nome inglese), una
 * stringa = lo slug letterale (override, lock, disambiguazione).
 */
export type IndexEntryRaw = [number, number, string, string | number, string[]?];

/** Slug di un'entrata (inverso della codifica del generatore). */
export function decodeSlug(slug: string | number, name: string, aliases?: string[]): string {
  if (typeof slug === 'number') return slugify(aliases?.[slug] ?? '');
  return slug === '' ? slugify(name) : slug;
}

/** Tipi proponibili da "Sorprendimi" (M7-B): mondi, personaggi, luoghi, abilità. */
export const SURPRISE_KINDS: readonly IndexKind[] = ['world', 'character', 'location', 'jutsu'];

export interface SearchIndexWorld {
  id: string;
  title: string;
  /** Termine delle abilità del mondo (es. "Nen"), per l'etichetta del tipo. */
  term: string;
  /** Percorso della landing del mondo nella lingua dell'indice (da `worldPath`). */
  base: string;
}

export interface SearchIndexFile {
  v: 1;
  lang: string;
  worlds: SearchIndexWorld[];
  e: IndexEntryRaw[];
  /**
   * Pagine di `SURPRISE_KINDS` ESCLUSE da "Sorprendimi" perché non `isIndexable` nella lingua dell'indice (deciso al
   * build, mai a runtime): indici di `e` crescenti, codificati a differenze dal precedente. Assente = nessuna esclusa.
   */
  x?: number[];
}

interface PreparedKey {
  raw: string;
  text: string;
  tokens: string[];
  weight: number;
}

interface PreparedEntry {
  kind: IndexKind;
  worldIdx: number;
  name: string;
  href: string;
  /** Slug pubblicato dell'entità (`''` per un mondo). */
  slug: string;
  /** Pagina indicizzabile e di un tipo di `SURPRISE_KINDS` (complemento del marcatore `x` dell'indice). */
  eligible: boolean;
  keys: PreparedKey[];
}

export interface PreparedIndex {
  worlds: SearchIndexWorld[];
  entries: PreparedEntry[];
}

export interface IndexHit {
  kind: IndexKind;
  worldId: string;
  worldTitle: string;
  term: string;
  name: string;
  href: string;
  /** Alias (testo originale) che ha prodotto il match, se diverso dal nome. */
  matchedAlias?: string;
  score: number;
}

export interface IndexGroup {
  kind: IndexKind;
  hits: IndexHit[];
}

const SPECIAL: Record<string, string> = { ß: 'ss', ø: 'o', æ: 'ae', œ: 'oe', đ: 'd', ł: 'l' };

/** Minuscolo, senza accenti latini (NFD), punteggiatura → spazio. Kana/kanji restano intatti. */
export function foldText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]+/g, '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[ßøæœđł]/g, (c) => SPECIAL[c] ?? c)
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Distanza Damerau-Levenshtein (trasposizione adiacente = 1); `max + 1` appena supera `max`. */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const n = a.length;
  const m = b.length;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: m + 1 }, (_, j) => j);
  for (let i = 1; i <= n; i += 1) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= m; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[m];
}

/** Errori ammessi: nessuno sotto 4 caratteri, 1 da 4, 2 da 8. */
const maxTypos = (len: number) => (len >= 8 ? 2 : len >= 4 ? 1 : 0);

const CJK = /[\u3040-\u30ff\u3400-\u9fff]/;

function tokenScore(q: string, t: string): number {
  if (q === t) return 1;
  if (t.startsWith(q)) return 0.85;
  // Giapponese: nome e cognome sono una parola sola senza spazi (孫悟空) e il nome proprio ne è la parte finale,
  // spesso di 2 caratteri: conta quasi come un prefisso.
  if (q.length >= 2 && CJK.test(q)) {
    if (t.endsWith(q)) return 0.8;
    if (t.includes(q)) return 0.45;
  }
  if (q.length >= 3 && t.includes(q)) return 0.45;
  const max = maxTypos(q.length);
  if (max === 0) return 0;
  const d = editDistance(q, t, max);
  if (d <= max) return 0.7 - 0.1 * (d - 1);
  // Refuso mentre si digita: confronto con il prefisso di pari lunghezza.
  if (t.length > q.length && editDistance(q, t.slice(0, q.length), max) <= max) return 0.5;
  return 0;
}

const KIND_WEIGHT: Record<IndexKind, number> = {
  world: 1.15,
  character: 1,
  jutsu: 0.95,
  location: 0.95,
  faction: 0.95,
  arc: 0.9,
  route: 0.85,
};
const ALIAS_WEIGHT = 0.85;
const MIN_SCORE = 0.3;
const BOOST = 1.25;

function prepKey(raw: string, weight: number): PreparedKey | null {
  const text = foldText(raw);
  return text ? { raw, text, tokens: text.split(' '), weight } : null;
}

/** Difesa in profondità: href solo interni (`/lingua/mondo…`, kebab-case), mai schema, `//`, query o hash. */
const SAFE_BASE = /^\/(?:it|en|es|fr|de|ja)\/[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Normalizza l'indice scaricato una volta sola (nomi e alias già piegati per il confronto). */
export function prepareIndex(file: SearchIndexFile): PreparedIndex {
  const entries: PreparedEntry[] = [];
  const excluded = new Set<number>();
  let acc = 0;
  for (const d of file.x ?? []) {
    acc += d;
    excluded.add(acc);
  }
  for (const [i, [k, w, name, slug, aliases]] of file.e.entries()) {
    const world = file.worlds[w];
    const kind = INDEX_KINDS[k];
    if (!world || !kind || typeof world.base !== 'string' || !SAFE_BASE.test(world.base)) continue;
    const keys: PreparedKey[] = [];
    const main = prepKey(name, 1);
    if (main) keys.push(main);
    for (const a of aliases ?? []) {
      const key = prepKey(a, ALIAS_WEIGHT);
      if (key && !keys.some((x) => x.text === key.text)) keys.push(key);
    }
    if (keys.length) {
      const slugText = kind === 'world' ? '' : decodeSlug(slug, name, aliases);
      if (kind !== 'world' && !SAFE_SLUG.test(slugText)) continue;
      entries.push({
        kind,
        worldIdx: w,
        name,
        href: kind === 'world' ? world.base : `${world.base}/${INDEX_CATEGORY[kind]}/${slugText}`,
        slug: slugText,
        eligible: SURPRISE_KINDS.includes(kind) && !excluded.has(i),
        keys,
      });
    }
  }
  return { worlds: file.worlds, entries };
}

function scoreKey(qTokens: string[], qText: string, key: PreparedKey): number {
  let sum = 0;
  for (const q of qTokens) {
    let best = 0;
    for (const t of key.tokens) {
      const s = tokenScore(q, t);
      if (s > best) best = s;
      if (best === 1) break;
    }
    if (best === 0) return 0;
    sum += best;
  }
  let s = sum / qTokens.length;
  if (key.text === qText) s += 0.5;
  else if (key.text.startsWith(qText)) s += 0.2;
  return s * key.weight;
}

export interface SearchIndexOptions {
  /** Mondo da omettere (già coperto dalla ricerca del suo dataset). */
  excludeWorldId?: string;
  /** Mondo i cui risultati salgono nell'ordine (a parità di gruppo). */
  boostWorldId?: string;
  perGroup?: number;
  limit?: number;
}

/** Cerca nell'indice: risultati raggruppati per categoria (ordine fisso di `INDEX_KINDS`), ranking deterministico. */
export function searchIndex(index: PreparedIndex, query: string, opts: SearchIndexOptions = {}): IndexGroup[] {
  const qText = foldText(query);
  if (!qText) return [];
  const qTokens = qText.split(' ');
  const hits: IndexHit[] = [];
  for (const e of index.entries) {
    const world = index.worlds[e.worldIdx];
    if (opts.excludeWorldId && world.id === opts.excludeWorldId) continue;
    let best = 0;
    let bestKey: PreparedKey | undefined;
    for (const key of e.keys) {
      const s = scoreKey(qTokens, qText, key);
      if (s > best) {
        best = s;
        bestKey = key;
      }
    }
    if (!bestKey) continue;
    let score = best * KIND_WEIGHT[e.kind];
    if (opts.boostWorldId && world.id === opts.boostWorldId) score *= BOOST;
    if (score < MIN_SCORE) continue;
    hits.push({
      kind: e.kind,
      worldId: world.id,
      worldTitle: world.title,
      term: world.term,
      name: e.name,
      href: e.href,
      matchedAlias: bestKey.raw !== e.name ? bestKey.raw : undefined,
      score,
    });
  }
  hits.sort(
    (a, b) =>
      b.score - a.score ||
      a.name.length - b.name.length ||
      (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
      (a.href < b.href ? -1 : a.href > b.href ? 1 : 0),
  );
  const perGroup = opts.perGroup ?? 5;
  let remaining = opts.limit ?? 30;
  const groups: IndexGroup[] = [];
  for (const kind of INDEX_KINDS) {
    const list = hits.filter((h) => h.kind === kind).slice(0, Math.min(perGroup, remaining));
    if (list.length === 0) continue;
    groups.push({ kind, hits: list });
    remaining -= list.length;
    if (remaining <= 0) break;
  }
  return groups;
}
