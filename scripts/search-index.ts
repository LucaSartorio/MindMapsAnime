/**
 * Indice di ricerca globale (M7-A), generato al build da `scripts/vite/searchIndexPlugin.ts`:
 *
 *   tsx --tsconfig scripts/tsconfig.json scripts/search-index.ts [--stats]
 *
 * Scrive un JSON per lingua SEO in `node_modules/.cache/animapverse/search-index/` (mai committato) e stampa su
 * stdout, come ultima riga, `{ it: "asset:<path>", en: ..., es: ..., fr: ... }`. Con `--stats` stampa invece su stderr
 * le dimensioni e i conteggi per tipo.
 *
 * Contenuto: nomi, alias (tutte le lingue + nome giapponese) e tipo; NESSUNA descrizione. Solo mondi `available`.
 * Ogni URL nasce dagli helper di `src/seo/paths.ts` e deve risolvere con `resolveSeoPath` (le pagine che non esistono
 * vengono scartate e contate, mai linkate).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, gzipSync } from 'node:zlib';
import type { Localizable, WorldDataset } from '../src/types';
import { SUPPORTED_LOCALES } from '../src/types/i18n';
import { animeWorlds } from '../src/data/worlds';
import { hasWorldDataset, loadWorldDatasetWithTranslations } from '../src/data/registry';
import { getEntityDisplayName, getLocalizedText } from '../src/utils/localization';
import { SEO_LOCALES, type SeoLocale } from '../src/seo/config';
import { categoryEntities, type SeoCategory } from '../src/seo/categories';
import { entityPath, worldPath } from '../src/seo/paths';
import { isIndexable, resolveSeoPath } from '../src/seo/metadata';
import { getAbilityTerm } from '../src/lib/worldConfig';
import { slugify } from '../src/seo/slug';
import { INDEX_CATEGORY, SURPRISE_KINDS, decodeSlug, INDEX_KINDS, foldText, type IndexEntryRaw, type IndexKind, type SearchIndexFile } from '../src/lib/searchIndex';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(ROOT, 'node_modules', '.cache', 'animapverse', 'search-index');

const CATEGORY_KIND: { category: SeoCategory; kind: IndexKind }[] = [
  { category: 'characters', kind: 'character' },
  { category: 'locations', kind: 'location' },
  { category: 'factions', kind: 'faction' },
  { category: 'abilities', kind: 'jutsu' },
  { category: 'arcs', kind: 'arc' },
  { category: 'journeys', kind: 'route' },
];

/** Come `strings`, ma di una mappa per lingua tiene solo le lingue `keep` (le altre non servono a questo indice). */
function pick(v: unknown, keep: readonly string[]): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap((x) => pick(x, keep));
  if (v && typeof v === 'object') {
    return Object.entries(v as Record<string, unknown>).flatMap(([k, x]) => (keep.includes(k) ? pick(x, keep) : []));
  }
  return [];
}

function strings(v: unknown): string[] {
  if (typeof v === 'string') return [v];
  if (Array.isArray(v)) return v.flatMap(strings);
  if (v && typeof v === 'object') return Object.values(v as Record<string, unknown>).flatMap(strings);
  return [];
}

type NameFields = { name?: Localizable; localizedName?: Localizable; title?: Localizable; nameLocal?: Localizable; japaneseName?: string; aliases?: unknown };

/**
 * Alias dell'indice `lang`: nome nella lingua dell'indice, inglese, nome originale (`name` stringa), `nameLocal`,
 * giapponese e alias dichiarati. L'indice `en` (usato anche da de/ja) aggiunge i nomi de/ja se diversi. Si scartano i
 * doppioni dopo il folding e gli alias che sono prefisso di un altro nome/alias (il prefisso li trova comunque).
 */
function aliasesOf(e: NameFields, primary: string, lang: SeoLocale): string[] {
  const keep = lang === 'en' ? ['en', 'de', 'ja'] : [lang, 'en', 'ja'];
  const sources: unknown[] = [getEntityDisplayName(e, lang), getEntityDisplayName(e, 'en'), typeof e.name === 'string' ? e.name : undefined, pick(e.nameLocal, keep), e.japaneseName, pick(e.aliases, keep)];
  if (lang === 'en') sources.push(getEntityDisplayName(e, 'de'), getEntityDisplayName(e, 'ja'));
  const main = foldText(primary);
  const seen = new Set([main]);
  const cand: { raw: string; f: string }[] = [];
  for (const raw of sources.flatMap(strings)) {
    const f = foldText(raw);
    if (!f || seen.has(f)) continue;
    seen.add(f);
    cand.push({ raw: raw.trim(), f });
  }
  const all = [main, ...cand.map((c) => c.f)];
  return cand.filter((c) => !all.some((o) => o !== c.f && o.startsWith(c.f))).map((c) => c.raw);
}

async function main() {
  const wantStats = process.argv.includes('--stats');
  const worlds = animeWorlds.filter((w) => w.status === 'available').sort((a, b) => (a.id < b.id ? -1 : 1));
  if (!worlds.length) throw new Error('search-index: no available worlds');
  const datasets = new Map<string, WorldDataset>();
  for (const w of worlds) {
    if (!hasWorldDataset(w.slug)) throw new Error(`search-index: world ${w.slug} is available but has no loader`);
    const d = await loadWorldDatasetWithTranslations(w.slug);
    if (!d) throw new Error(`search-index: dataset ${w.slug} failed to load`);
    datasets.set(w.id, d);
  }

  mkdirSync(OUT_DIR, { recursive: true });
  const manifest: Record<string, string> = {};
  const stats: Record<string, unknown> = {};

  for (const lang of SEO_LOCALES as readonly SeoLocale[]) {
    const file: SearchIndexFile = { v: 1, lang, worlds: [], e: [] };
    const counts: Record<string, number> = {};
    let skipped = 0;
    // Indici (in `file.e`) delle pagine di `SURPRISE_KINDS` NON `isIndexable` (stessa regola di sitemap/home:
    // contenuto sufficiente e testo davvero nella lingua della pagina): sono la minoranza, quindi l'elenco è corto.
    const excluded: number[] = [];
    let eligible = 0;
    const resolve = (path: string, d: WorldDataset | undefined) =>
      resolveSeoPath(path, (slug) => (d && slug === d.world.slug ? d : undefined));
    const exists = (path: string, d: WorldDataset | undefined) => !!resolve(path, d);
    const indexable = (path: string, d: WorldDataset | undefined) => {
      const r = resolve(path, d);
      return !!r && isIndexable(r);
    };

    worlds.forEach((w, wi) => {
      const d = datasets.get(w.id)!;
      const base = worldPath(lang, w);
      if (!/^\/(?:it|en|es|fr)\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(base)) throw new Error(`search-index: unexpected world url ${base}`);
      file.worlds.push({ id: w.id, title: getLocalizedText(w.title, lang), term: getAbilityTerm(w, lang), base });
      if (exists(base, d)) {
        const k = INDEX_KINDS.indexOf('world');
        if (indexable(base, d)) eligible += 1;
        else excluded.push(file.e.length);
        file.e.push([k, wi, getLocalizedText(w.title, lang), '', aliasesOf({ name: w.title, title: w.title }, getLocalizedText(w.title, lang), lang)]);
        counts.world = (counts.world ?? 0) + 1;
      } else skipped += 1;

      for (const { category, kind } of CATEGORY_KIND) {
        for (const ent of categoryEntities(d, category)) {
          const path = entityPath(lang, d, category, ent.id);
          // Il catalogo non linka mai a una pagina che non esiste (404): scartata e contata.
          if (!path || !exists(path, d)) {
            skipped += 1;
            continue;
          }
          const fields = ent as unknown as NameFields;
          const name = getEntityDisplayName(fields, lang);
          if (!name) {
            skipped += 1;
            continue;
          }
          const prefix = `${base}/${INDEX_CATEGORY[kind]}/`;
          if (INDEX_CATEGORY[kind] !== category || !path.startsWith(prefix)) throw new Error(`search-index: unexpected url ${path}`);
          const slug = path.slice(prefix.length);
          // Lo stesso controllo di `prepareIndex` (runtime): un override di slug fuori charset sparirebbe in silenzio.
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`search-index: slug outside the kebab-case charset ${path}`);
          const aliases = aliasesOf(fields, name, lang);
          const ai = aliases.findIndex((a) => slugify(a) === slug);
          const code: string | number = slugify(name) === slug ? '' : ai >= 0 ? ai : slug;
          const row: IndexEntryRaw = aliases.length ? [INDEX_KINDS.indexOf(kind), wi, name, code, aliases] : [INDEX_KINDS.indexOf(kind), wi, name, code];
          if (decodeSlug(code, name, aliases) !== slug) throw new Error(`search-index: slug codec mismatch for ${path}`);
          if ((SURPRISE_KINDS as readonly IndexKind[]).includes(kind)) {
            if (indexable(path, d)) eligible += 1;
            else excluded.push(file.e.length);
          }
          file.e.push(row);
          counts[kind] = (counts[kind] ?? 0) + 1;
        }
      }
    });

    // `x`: indici delle pagine NON candidate, a differenze (crescenti): compatto e senza ripetere i nomi.
    file.x = excluded.map((v, i) => v - (i ? excluded[i - 1] : 0));
    counts.surprise = eligible;
    const json = JSON.stringify(file);
    const path = join(OUT_DIR, `search-index.${lang}.json`);
    writeFileSync(path, json);
    manifest[lang] = `asset:${path}`;
    stats[lang] = {
      entries: file.e.length,
      byKind: counts,
      skipped,
      rawBytes: Buffer.byteLength(json),
      gzipBytes: gzipSync(json, { level: 9 }).length,
      brotliBytes: brotliCompressSync(json).length,
    };
  }

  if (wantStats) process.stderr.write(`${JSON.stringify(stats, null, 2)}\n`);
  else {
    const total = Object.values(stats as Record<string, { rawBytes: number; skipped: number }>);
    process.stderr.write(`[search-index] ${total.map((s) => `${s.rawBytes}B/${s.skipped} skipped`).join(', ')}\n`);
  }
  process.stdout.write(`${JSON.stringify(manifest)}\n`);
}

main().catch((err) => {
  process.stderr.write(`${err instanceof Error ? err.stack : String(err)}\n`);
  process.exit(1);
});
