/**
 * Test SEO sulle SORGENTI (`npm run test:seo`): invarianti del layer
 * `src/seo/` verificati su TUTTI i dataset registrati, senza framework di test
 * (node:assert). Complementare a `scripts/seo-check.ts`, che verifica invece
 * l'HTML generato in `dist/`.
 *
 *  - slugify: spazi, apostrofi, diacritici, unicode, simboli, riservati;
 *  - ogni entità con pagina ha uno slug unico e risolvibile (id ↔ slug);
 *  - parse/costruzione URL: ogni pagina enumerata si risolve in se stessa;
 *  - metadati: title/description/canonical presenti, title unici, canonical
 *    assoluta, hreflang reciproci e solo verso pagine indicizzabili;
 *  - sitemap: nessun duplicato, niente noindex/route tecniche, copertura;
 *  - slug stabili: tutte le entità nel lock pubblicato (`npm run seo:slugs`),
 *    stesso slug in ogni lingua, redirect verso slug vivi;
 *  - localizzazione: nessun testo narrativo senza `{ it, en }`;
 *  - canonical verso altra risorsa (percorsi derivati): destinazione
 *    indicizzabile, niente noindex/hreflang/sitemap sulla pagina;
 *  - lingue aggiuntive (es): pagine solo per i mondi tradotti, link che
 *    ricadono su `/en` per gli altri;
 *  - landing / mappa / indice archi: title distinti (niente cannibalizzazione),
 *    description della landing dai dati (mai lore troncata);
 *  - indice delle traduzioni (`npm run i18n:index`) allineato ai dati;
 *  - parità prerender ↔ idratazione: con il solo overlay della lingua URL (come
 *    nel browser) title, description, canonical, robots e hreflang non cambiano;
 *  - link fra mondi (SEO-05): solo mappe pubblicate, indicizzabili, nella lingua
 *    della pagina, mai la pagina stessa;
 *  - immagini delle mappe (PERF-02): ogni map level punta a un file esistente in
 *    `public/` con le proporzioni del suo viewBox, un WebP ricavato da un originale
 *    ne conserva le dimensioni in pixel, la mappa principale (precaricata, LCP della
 *    `/map`) resta sotto il budget di peso;
 *  - baseline SEO (`scripts/seo-baseline.ts`): gruppi per URL, regressioni di massa
 *    bloccanti (categoria sparita, noindex in massa, testo/link del template
 *    dimezzati), crescite improvvise come avviso, variazioni minime ignorate;
 *  - analisi export Search Console (`scripts/seo-gsc-report.ts`): intestazioni
 *    it/en, modalità confronto, numeri localizzati, template per URL;
 *  - banner cookie pre-renderizzato: lo script di `<head>` che lo nasconde prima
 *    del paint applica le stesse regole del consenso dello store (chiave,
 *    versione, scadenza), eseguito in una sandbox.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { imageSize } from './image-size';
import { runInNewContext } from 'node:vm';
import { COOKIE_CONSENT_MAX_AGE_DAYS, COOKIE_CONSENT_STORAGE_KEY, COOKIE_CONSENT_VERSION } from '../src/store/useCookieConsent';
import { buildBaseline, compareBaseline, groupOf, type PageSample } from './seo-baseline';
import { cannibalization, isoDate, mapHeaders, normalizePath, parseCount, parseNumber, readDetailRows, readUiExport, templateOf } from './seo-gsc-report';
import type { WorldDataset } from '../src/types';
import { animeWorlds } from '../src/data/worlds';
import {
  ensureWorldTranslation,
  hasWorldDataset,
  loadWorldDataset,
  loadWorldDatasetWithTranslations,
  worldTranslationLocales,
} from '../src/data/registry';
import { SEO_CATEGORIES, categoryEntities } from '../src/seo/categories';
import { getSlugIndex, slugify, RESERVED_SLUGS } from '../src/seo/slug';
import { INFO_HUB_PAGES, STATIC_PAGES, absoluteUrl, homePath, langFromPath, mapPath, parseSeoPath, staticPagePath, swapLangInPath, worldPath } from '../src/seo/paths';
import { UPDATES } from '../src/data/updates';
import { UPDATE_TEXTS } from '../src/pages/updatesTexts';
import { SUPPORTED_LOCALES } from '../src/types/i18n';
import { otherWorldMaps, worldsWithMap } from '../src/seo/worldLinks';
import { organizationLd } from '../src/seo/schema';
import { buildPageMeta, canonicalTargetPath, getSeoEntity, resolveSeoPath, isIndexable } from '../src/seo/metadata';
import {
  DESCRIPTION_SOFT_MAX,
  DESCRIPTION_SOFT_MAX_CJK,
  clipAtBoundary,
  composeDescription,
  endSentence,
  splitSentences,
  isCjk,
} from '../src/seo/description';
import { getLocalizedText } from '../src/utils/localization';
import { enumeratePages } from '../src/seo/routes';
import { buildSitemaps } from '../src/seo/sitemap';
import { SEO_LOCALES, SEO_URL_SEGMENT, SITE, isTechnicalPath, seoLocaleFor, worldHasSeoLocale, type SeoLocale } from '../src/seo/config';
import { auditLocalizable } from '../src/utils/localizableFields';
import { getFactionTypeLabel } from '../src/utils/localization';
import { TRANSLATION_GAPS } from '../src/data/translationIndex';
import { computeTranslationGaps, publishedTranslationLocales } from '../src/seo/translationIndexBuild';

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`✓ ${name}`);
  } catch (e) {
    console.error(`✗ ${name}\n  ${(e as Error).message}`);
    process.exitCode = 1;
  }
}

/**
 * Mondi su cui si simula il client (parità prerender ↔ idratazione): i più
 * grandi, pubblicati in tutte le lingue URL.
 */
const CLIENT_PARITY_WORLDS = ['naruto', 'onepiece'];

/** I campi della head che l'idratazione riscrive (vedi `src/seo/head.ts`). */
const headFields = (m: ReturnType<typeof buildPageMeta>) =>
  JSON.stringify([m.title, m.description, m.canonical, m.robots, m.indexable, m.alternates]);

/**
 * Metadati come li calcola il BROWSER dopo `hydrateRoot`: il client applica
 * solo l'overlay della lingua dell'URL (`preloadRoute` / `WorldRoute` →
 * `ensureWorldTranslation`), il prerender tutti. Gli overlay si applicano IN
 * PLACE sugli stessi oggetti del registry (i nomi tradotti dipendono da
 * WeakSet di modulo: un `structuredClone` non sarebbe fedele), quindi i
 * metadati si fotografano in sequenza: /it e /en senza overlay, /es con il
 * solo overlay es, /fr con es+fr, e così via (unica approssimazione: un overlay
 * non influisce sui testi e sui nomi delle altre lingue).
 */
async function captureClientHeads(): Promise<Map<string, string>> {
  const raw = new Map<string, WorldDataset>();
  for (const slug of CLIENT_PARITY_WORLDS) {
    const d = await loadWorldDataset(slug);
    if (d) raw.set(slug, d);
  }
  const out = new Map<string, string>();
  const snap = (langs: readonly SeoLocale[]) => {
    for (const r of enumeratePages(raw)) {
      if (!langs.includes(r.lang) || !('dataset' in r.page) || !r.page.dataset) continue;
      if (!CLIENT_PARITY_WORLDS.includes(r.page.dataset.world.slug)) continue;
      out.set(r.path, headFields(buildPageMeta(r)));
    }
  };
  snap(['it', 'en']);
  for (const lang of ['es', 'fr', 'de', 'ja'] as const) {
    for (const slug of raw.keys()) await ensureWorldTranslation(slug, lang);
    snap([lang]);
  }
  return out;
}

async function main() {
  // Prima che `loadWorldDatasetWithTranslations` applichi tutti gli overlay.
  const clientHeads = await captureClientHeads();

  const datasets = new Map<string, WorldDataset>();
  for (const w of animeWorlds) {
    if (w.status === 'available' && hasWorldDataset(w.slug)) {
      const d = await loadWorldDatasetWithTranslations(w.slug);
      if (d) datasets.set(w.slug, d);
    }
  }

  test('slugify: casi limite', () => {
    assert.equal(slugify('Itachi Uchiha'), 'itachi-uchiha');
    assert.equal(slugify("Goku's House"), 'gokus-house');
    assert.equal(slugify('Jinchūriki'), 'jinchuriki');
    assert.equal(slugify('Konohagakure (Hidden Leaf)'), 'konohagakure-hidden-leaf');
    assert.equal(slugify('Clans & Factions'), 'clans-and-factions');
    assert.equal(slugify('  --Mera Mera no Mi!!-- '), 'mera-mera-no-mi');
    assert.equal(slugify('ナルト'), '');
    assert.equal(slugify('Rufy «Cappello di Paglia» · Monkey D.'), 'rufy-cappello-di-paglia-monkey-d');
    assert.equal(slugify('Kurapika’s Vengeance'), 'kurapikas-vengeance');
    assert.ok(!RESERVED_SLUGS.has(slugify('Naruto')));
  });

  test('lingua URL per lingua UI (se stessa; es/fr/de/ja → en sui mondi non tradotti) e segmento /jp del giapponese', () => {
    assert.equal(seoLocaleFor('it'), 'it');
    assert.equal(seoLocaleFor('en'), 'en');
    assert.equal(seoLocaleFor('es'), 'es');
    assert.equal(seoLocaleFor('fr'), 'fr');
    assert.equal(seoLocaleFor('de'), 'de');
    assert.equal(seoLocaleFor('ja'), 'ja');
    // Giapponese: URL /jp, lingua ja. /ja non è una pagina (redirect di vercel.json).
    assert.equal(homePath('ja'), '/jp');
    assert.equal(langFromPath('/jp/naruto/map'), 'ja');
    assert.equal(langFromPath('/ja/naruto/map'), undefined);
    assert.equal(swapLangInPath('/jp/naruto/map', 'de'), '/de/naruto/map');
    assert.equal(swapLangInPath('/de/naruto/map', 'ja'), '/jp/naruto/map');
    assert.equal(swapLangInPath('/it/naruto/map', 'en'), '/en/naruto/map');
    assert.equal(swapLangInPath('/es/naruto/map', 'it'), '/it/naruto/map');
    assert.equal(swapLangInPath('/fr/naruto/map', 'es'), '/es/naruto/map');
    assert.equal(swapLangInPath('/en', 'it'), '/it');
    for (const w of animeWorlds) {
      for (const lang of ['es', 'fr', 'de', 'ja'] as const) {
        const has = worldHasSeoLocale(w, lang);
        assert.equal(seoLocaleFor(lang, w), has ? lang : 'en', `${w.slug} ${lang}`);
        // I link costruiti da una pagina tradotta non puntano mai a un mondo non tradotto in quella lingua.
        assert.ok(worldPath(lang, w).startsWith(has ? `${homePath(lang)}/` : '/en/'), `${w.slug}: ${worldPath(lang, w)}`);
        if (!has) assert.equal(resolveSeoPath(`${homePath(lang)}/${w.urlSlug ?? w.slug}`, (s) => datasets.get(s)), null, `${w.slug}: /${lang} senza traduzione`);
      }
    }
  });

  test('parser: forme non canoniche e route sconosciute', () => {
    assert.equal(parseSeoPath('/').kind, 'unknown');
    assert.equal(parseSeoPath('/ja/naruto').kind, 'unknown');
    assert.equal(parseSeoPath('/en/naruto/unknown-section').kind, 'unknown');
    assert.equal(parseSeoPath('/en/naruto/locations/page/1').kind, 'unknown');
    assert.equal(parseSeoPath('/en/naruto/locations/page/abc').kind, 'unknown');
    assert.equal(parseSeoPath('/en/about').kind, 'static');
    assert.ok(isTechnicalPath('/og/naruto.png') && isTechnicalPath('/share/x') && !isTechnicalPath('/en/naruto'));
  });

  test('slug: unici, risolvibili, non riservati (tutti i mondi e categorie)', () => {
    for (const d of datasets.values()) {
      const idx = getSlugIndex(d);
      for (const c of SEO_CATEGORIES) {
        const entities = categoryEntities(d, c);
        assert.equal(idx.byId[c].size, entities.length, `${d.world.slug}/${c}: entità senza slug`);
        const slugs = new Set(idx.byId[c].values());
        assert.equal(slugs.size, entities.length, `${d.world.slug}/${c}: slug duplicati`);
        for (const [id, slug] of idx.byId[c]) {
          assert.match(slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, `${d.world.slug}/${c}/${id}: slug non valido "${slug}"`);
          assert.ok(!RESERVED_SLUGS.has(slug), `${slug} riservato`);
          assert.equal(idx.bySlug[c].get(slug), id);
        }
      }
    }
  });

  test('slug stabili: ogni entità è nel lock pubblicato, i redirect puntano a slug vivi', () => {
    for (const d of datasets.values()) {
      assert.ok(d.seoSlugs, `${d.world.slug}: seoSlugs mancante (npm run seo:slugs)`);
      const idx = getSlugIndex(d);
      assert.equal(idx.unlocked.length, 0, `${d.world.slug}: slug non congelati ${idx.unlocked.slice(0, 5).join(', ')} → npm run seo:slugs`);
      for (const c of SEO_CATEGORIES) {
        for (const [from, to] of idx.redirects[c]) {
          assert.ok(idx.bySlug[c].has(to), `${d.world.slug}/${c}: redirect ${from} → ${to} non è uno slug vivo`);
          assert.notEqual(from, to, `${d.world.slug}/${c}: redirect su se stesso ${from}`);
          assert.ok(!idx.bySlug[c].has(from), `${d.world.slug}/${c}: ${from} è sia slug vivo sia redirect`);
        }
      }
    }
  });

  test('slug indipendenti dalla lingua: la stessa entità ha lo stesso slug in ogni lingua URL', () => {
    for (const r of enumeratePages(datasets)) {
      if (r.page.kind !== 'entity' || r.lang !== 'it') continue;
      for (const lang of ['en', 'es', 'fr', 'de', 'ja'] as const) {
        if (!worldHasSeoLocale(r.page.dataset.world, lang)) continue;
        const other = resolveSeoPath(swapLangInPath(r.path, lang), (s) => datasets.get(s));
        assert.ok(other && other.page.kind === 'entity' && other.page.id === r.page.id, `${r.path}: controparte /${lang} diversa`);
      }
    }
  });

  test('localizzazione: nessun testo narrativo in stringa semplice o senza IT/EN', () => {
    for (const d of datasets.values()) {
      const errors = auditLocalizable(d).filter((i) => i.severity === 'error');
      assert.equal(
        errors.length,
        0,
        `${d.world.slug}: ${errors.length} campi non localizzati, es. ${errors.slice(0, 3).map((e) => `${e.kind}/${e.id}.${e.field} (${e.code})`).join('; ')} → npm run validate:i18n`,
      );
    }
  });

  const pages = enumeratePages(datasets);
  const getDs = (slug: string) => datasets.get(slug);

  test('canonical verso altra risorsa: destinazione indicizzabile e auto-canonica, mai in sitemap/hreflang', () => {
    const sitemapUrls = new Set(buildSitemaps(pages).flatMap((s) => s.urls));
    let n = 0;
    for (const r of pages) {
      const target = canonicalTargetPath(r);
      if (!target) continue;
      n++;
      const meta = buildPageMeta(r);
      assert.equal(meta.canonical, absoluteUrl(target));
      assert.ok(!/noindex/.test(meta.robots), `${r.path}: noindex + canonical altrove (segnali contraddittori)`);
      assert.equal(meta.alternates.length, 0, `${r.path}: hreflang su pagina canonicalizzata`);
      assert.ok(!sitemapUrls.has(absoluteUrl(r.path)), `${r.path}: canonicalizzata ma in sitemap`);
      const t = resolveSeoPath(target, getDs);
      assert.ok(t && isIndexable(t) && buildPageMeta(t).canonical === absoluteUrl(target), `${r.path}: destinazione ${target} non indicizzabile`);
    }
    assert.ok(n > 0, 'nessuna pagina canonicalizzata: i percorsi derivati dovrebbero esserlo');
  });

  test(`round-trip URL: ${pages.length} pagine si risolvono in se stesse`, () => {
    const seen = new Set<string>();
    for (const r of pages) {
      assert.ok(!seen.has(r.path), `path duplicato ${r.path}`);
      assert.ok(r.path === homePath(r.lang) || r.path.startsWith(`${homePath(r.lang)}/`), `lingua del path ≠ ${r.lang}: ${r.path}`);
      seen.add(r.path);
      assert.equal(r.path, r.path.toLowerCase(), `path non minuscolo ${r.path}`);
      assert.ok(!/\/$/.test(r.path) && !/[?#]/.test(r.path), `path non canonico ${r.path}`);
      const again = resolveSeoPath(r.path, getDs);
      assert.ok(again, `non risolvibile: ${r.path}`);
      assert.equal(again!.path, r.path);
    }
  });

  test('metadati: title/description/canonical per ogni pagina, title unici tra le indicizzabili', () => {
    const titles = new Map<string, string>();
    for (const r of pages) {
      const m = buildPageMeta(r);
      assert.ok(m.title.trim().length > SITE.name.length, `title vuoto ${r.path}`);
      assert.ok(m.title.includes(SITE.name), `title senza brand ${r.path}`);
      assert.ok(m.description.trim().length >= 40, `description troppo corta ${r.path}: "${m.description}"`);
      assert.equal(m.canonical, absoluteUrl(canonicalTargetPath(r) ?? r.path));
      assert.ok(m.canonical.startsWith('https://animapverse.com/'));
      assert.ok(m.jsonLd.every((j) => j['@context'] === 'https://schema.org'));
      if (m.indexable) {
        const dup = titles.get(m.title);
        assert.ok(!dup, `title duplicato "${m.title}": ${dup} / ${r.path}`);
        titles.set(m.title, r.path);
      }
    }
  });

  test('title delle fazioni: tipo nella lingua dell\'URL (mai l\'id inglese umanizzato)', () => {
    for (const r of pages) {
      const p = r.page;
      if (p.kind !== 'entity' || p.category !== 'factions') continue;
      const f = p.dataset.factions.find((x) => x.id === p.id)!;
      const label = getFactionTypeLabel(String(f.type), r.lang);
      const title = buildPageMeta(r).title;
      // Senza tipo solo nella forma compatta `entityCompact`, usata quando anche
      // la sua variante con "(tipo)" supererebbe il limite (test sui title lunghi).
      const compact = title.length <= SITE.titleMaxLength && !title.includes(' (');
      if (label && !compact) assert.ok(title.includes(`(${label})`), `${r.path}: tipo "${f.type}" non localizzato nel title`);
    }
  });

  test('title lunghi: ogni pagina entità indicizzabile resta entro SITE.titleMaxLength (forma compatta)', () => {
    for (const r of pages) {
      if (r.page.kind !== 'entity') continue;
      const m = buildPageMeta(r);
      if (m.indexable) assert.ok(m.title.length <= SITE.titleMaxLength, `${r.path}: title lungo (${m.title.length}) "${m.title}"`);
    }
  });

  test('landing, mappa e indice archi: intenti distinti, metadati derivati dai dati', () => {
    for (const r of pages) {
      const p = r.page;
      if (p.kind === 'world' && p.dataset) {
        const m = buildPageMeta(r);
        const places = categoryEntities(p.dataset, 'locations').length;
        // Niente lore tagliata a metà: la description è costruita dai conteggi e dalle regioni reali.
        assert.ok(!m.description.includes('…'), `${r.path}: description della landing troncata "${m.description}"`);
        assert.ok(m.description.includes(String(places)), `${r.path}: description senza il numero di luoghi`);
        assert.ok(m.description.length <= 200, `${r.path}: description della landing troppo lunga (${m.description.length})`);
      }
      if (p.kind === 'map') {
        const m = buildPageMeta(r);
        const landing = buildPageMeta({ ...r, path: worldPath(r.lang, p.dataset.world), page: { kind: 'world', world: p.dataset.world, dataset: p.dataset } });
        // La mappa possiede "<mondo> map": title diverso dalla landing e con il numero reale di luoghi.
        assert.notEqual(m.title, landing.title, `${r.path}: title uguale alla landing`);
        assert.ok(m.title.includes(String(categoryEntities(p.dataset, 'locations').length)), `${r.path}: title della mappa senza conteggio luoghi`);
        assert.ok(m.description.length <= 200, `${r.path}: description della mappa troppo lunga (${m.description.length})`);
      }
      if (p.kind === 'category' && p.category === 'arcs') {
        assert.ok(buildPageMeta(r).title.includes(String(p.dataset.arcs.length)), `${r.path}: title degli archi senza conteggio`);
      }
    }
  });

  test('hreflang: self + x-default, reciproci, solo verso versioni indicizzabili', () => {
    const byPath = new Map(pages.map((r) => [r.path, r]));
    for (const r of pages) {
      const m = buildPageMeta(r);
      if (!m.indexable) {
        assert.equal(m.alternates.length, 0, `noindex con hreflang ${r.path}`);
        continue;
      }
      assert.ok(m.alternates.some((a) => a.hreflang === r.lang && a.href === m.canonical), `self mancante ${r.path}`);
      assert.ok(m.alternates.some((a) => a.hreflang === 'x-default'), `x-default mancante ${r.path}`);
      for (const a of m.alternates) {
        const other = byPath.get(a.href.replace(SITE.origin, ''));
        assert.ok(other, `alternate verso pagina inesistente ${a.href}`);
        assert.ok(isIndexable(other!), `alternate verso noindex ${a.href}`);
        if (a.hreflang !== 'x-default') {
          const back = buildPageMeta(other!).alternates;
          assert.ok(back.some((b) => b.href === m.canonical), `non reciproco: ${a.href} ↛ ${r.path}`);
        }
      }
    }
  });

  test('indice delle traduzioni (es/fr/de/ja) allineato ai dati con tutti gli overlay', () => {
    // Da questo indice dipendono hreflang e noindex `not_translated` in prerender
    // E nel browser: se non corrisponde ai dati, una pagina /es con testi in
    // inglese verrebbe dichiarata indicizzabile (o viceversa).
    const expected: Record<string, unknown> = {};
    for (const [slug, d] of datasets) {
      const locales = publishedTranslationLocales(d.world);
      if (locales.length) expected[slug] = computeTranslationGaps(d, locales);
    }
    assert.deepEqual(
      JSON.parse(JSON.stringify(TRANSLATION_GAPS)),
      JSON.parse(JSON.stringify(expected)),
      'src/data/translationIndex.ts obsoleto → npm run i18n:index',
    );
  });

  test('idratazione: il client (solo l\'overlay della lingua URL) produce gli stessi metadati del prerender', () => {
    // Regressione SEO-01: dopo `hydrateRoot`, <Seo> riapplica buildPageMeta con il
    // dataset del browser. Title, description, canonical, robots, hreflang (e
    // og:locale:alternate, derivato dagli hreflang) devono coincidere con
    // l'HTML statico, altrimenti Google, che legge il DOM renderizzato, vede
    // cluster linguistici diversi e non reciproci.
    const mismatches: string[] = [];
    let compared = 0;
    for (const r of pages) {
      const onClient = clientHeads.get(r.path);
      if (onClient === undefined) continue;
      compared++;
      const prerender = buildPageMeta(r);
      if (onClient !== headFields(prerender)) {
        const alts = (j: string) => (JSON.parse(j)[5] as { hreflang: string }[]).map((x) => x.hreflang).join(',');
        mismatches.push(`${r.path} (prerender: ${alts(headFields(prerender))} · client: ${alts(onClient)})`);
      }
    }
    assert.equal(compared, clientHeads.size, 'pagine del client senza corrispettivo nel prerender');
    assert.ok(compared > 6000, `troppe poche pagine confrontate (${compared})`);
    assert.equal(
      mismatches.length,
      0,
      `${mismatches.length}/${compared} pagine con metadati diversi dopo l'idratazione, es.:\n    ${mismatches.slice(0, 5).join('\n    ')}`,
    );
  });

  test('link fra mondi (SEO-05): solo mappe pubblicate e indicizzabili, nella lingua della pagina, mai se stessa', () => {
    const published = worldsWithMap();
    assert.ok(published.length >= 2, 'servono almeno 2 mondi con mappa');
    // Pubblicato = disponibile E con dataset: i mondi "in arrivo" non compaiono mai.
    for (const w of animeWorlds) {
      assert.equal(
        published.some((p) => p.id === w.id),
        w.status === 'available' && datasets.has(w.slug),
        `worldsWithMap() incoerente per ${w.slug} (${w.status})`,
      );
    }
    const byPath = new Map(pages.map((r) => [r.path, r]));
    for (const lang of SEO_LOCALES) {
      for (const w of published) {
        const others = otherWorldMaps(w.id);
        assert.equal(others.length, published.length - 1, `mappe proposte da ${w.slug}`);
        assert.ok(!others.some((o) => o.id === w.id), `${w.slug} linka se stesso`);
        for (const o of others) {
          const path = mapPath(lang, o);
          assert.ok(!path.includes('?') && !path.endsWith('/'), `URL non canonico ${path}`);
          const target = byPath.get(path);
          assert.ok(target, `link a pagina inesistente ${path}`);
          assert.equal(target!.page.kind, 'map', `${path} non è una mappa`);
          assert.ok(isIndexable(target!), `link a mappa noindex ${path}`);
          // Stessa lingua della pagina; altrimenti la lingua di fallback del mondo.
          assert.equal(langFromPath(path), worldHasSeoLocale(o, lang) ? lang : seoLocaleFor(lang, o), `lingua di ${path}`);
        }
        // CTA della home: mappa del mondo stesso, nella lingua della home.
        const home = mapPath(lang, w);
        assert.ok(byPath.get(home)?.page.kind === 'map' && isIndexable(byPath.get(home)!), `CTA home rotta ${home}`);
      }
    }
  });

  test('description (SEO-04): segmentazione in frasi e taglio di ultima risorsa', () => {
    // Iniziali, abbreviazioni e decimali non chiudono la frase.
    assert.deepEqual(splitSentences('Monkey D. Luffy is the captain. He wants the One Piece.'), [
      'Monkey D. Luffy is the captain.',
      'He wants the One Piece.',
    ]);
    assert.deepEqual(splitSentences('Goku vs. Vegeta, round 2.5 of the fight. Then Gohan arrives!'), [
      'Goku vs. Vegeta, round 2.5 of the fight.',
      'Then Gohan arrives!',
    ]);
    assert.deepEqual(splitSentences('Kakashi, Gai, ecc. sono jōnin. Il Team 7 parte.'), ['Kakashi, Gai, ecc. sono jōnin.', 'Il Team 7 parte.']);
    assert.deepEqual(splitSentences('Il dit : « Dépasse tes limites. » Puis il part.'), ['Il dit : « Dépasse tes limites. »', 'Puis il part.']);
    assert.deepEqual(splitSentences('¿Quién es? ¡Es Luffy!'), ['¿Quién es?', '¡Es Luffy!']);
    assert.deepEqual(splitSentences('nessuna punteggiatura finale qui'), ['nessuna punteggiatura finale qui']);
    // Mai dentro una citazione o una parentesi aperta (il prefisso lascerebbe « o ( aperti).
    assert.deepEqual(splitSentences('Gli dice: «Tu sei forte. Aiuta gli altri.» Poi muore.'), [
      'Gli dice: «Tu sei forte. Aiuta gli altri.»',
      'Poi muore.',
    ]);
    assert.deepEqual(splitSentences('Rare (par ex. Izanagi). Puis la suite.'), ['Rare (par ex. Izanagi).', 'Puis la suite.']);
    assert.deepEqual(splitSentences('Tecniche rare (es. Izanagi). Altro testo.'), ['Tecniche rare (es. Izanagi).', 'Altro testo.']);
    assert.deepEqual(splitSentences("Il tesoro della gente. In seguito parte."), ['Il tesoro della gente.', 'In seguito parte.']);
    assert.equal(endSentence('Elenco:'), 'Elenco.');
    // Tedesco: ordinali e virgolette „…“.
    assert.deepEqual(splitSentences('Hauptmann der 4. Division und Heilerin. Sie stirbt.'), ['Hauptmann der 4. Division und Heilerin.', 'Sie stirbt.']);
    assert.deepEqual(splitSentences('Die erste Mission von Team 7. Dort wird Zabuza besiegt.'), ['Die erste Mission von Team 7.', 'Dort wird Zabuza besiegt.']);
    assert.deepEqual(splitSentences('Die 4. Division heilt. Sie ist schnell.'), ['Die 4. Division heilt.', 'Sie ist schnell.']);
    // Una parola giapponese citata non rende "giapponese" un testo latino.
    assert.equal(isCjk("The vial labelled 'Armor Braun' (ヨロイ・ブラウン) in Rod Reiss's bag"), false);
    assert.equal(composeDescription('The vial (ヨロイ) of Rod. It hardens the skin.', { long: 'See the map.', short: 'Map.' }), 'The vial (ヨロイ) of Rod. It hardens the skin. See the map.');
    assert.deepEqual(splitSentences('Er sagt: „Lauf. Sofort.“ Dann fällt er.'), ['Er sagt: „Lauf. Sofort.“', 'Dann fällt er.']);
    // Giapponese: 。 chiude senza spazio, mai dentro 「…」; limite di lunghezza ridotto.
    assert.deepEqual(splitSentences('海賊王を目指す少年。「行くぞ。今だ」と叫ぶ。'), ['海賊王を目指す少年。', '「行くぞ。今だ」と叫ぶ。']);
    assert.equal(endSentence('海賊王を目指す少年'), '海賊王を目指す少年。');
    assert.equal(composeDescription('海賊王を目指す少年', { long: '地図で紹介。', short: '地図。' }), '海賊王を目指す少年。地図で紹介。');
    assert.ok(composeDescription('仲間と海を渡り敵を倒す。'.repeat(40), { long: '地図で紹介。', short: '地図。' }).length <= DESCRIPTION_SOFT_MAX_CJK);
    assert.deepEqual(splitSentences('una frase. minuscola dopo il punto'), ['una frase. minuscola dopo il punto']);
    // Ultima risorsa: confine di proposizione o di parola, mai a metà parola, sempre entro il limite.
    const long = 'Una frase lunghissima senza alcun punto che continua, con molte proposizioni e dettagli, e ancora dettagli che non finiscono mai davvero';
    for (const max of [40, 60, 90, 120]) {
      const c = clipAtBoundary(long, max);
      assert.ok(c.length <= max, `clip oltre il limite (${max}): ${c}`);
      assert.ok(c.endsWith('…'), `clip senza ellissi: ${c}`);
      assert.ok(long.startsWith(c.slice(0, -1)), `clip non è un prefisso: ${c}`);
      assert.match(long[c.length - 1] ?? ' ', /[\s,;:—–)]/u, `clip a metà parola: ${c}`);
    }
    // Confine di proposizione più avanzato oltre metà del limite; mai doppia ellissi.
    assert.equal(clipAtBoundary('Prima parte lunga del testo; seconda parte, con una virgola e altro ancora qui', 60), 'Prima parte lunga del testo; seconda parte…');
    assert.equal(clipAtBoundary('Le bestie (Pecora, Gallo, Porcospino…) servono il principe e continuano a lungo', 40), 'Le bestie (Pecora, Gallo, Porcospino…)');
    assert.equal(clipAtBoundary('Goku affronta il capitano Ginyu sulle piane rocciose (compreso lo scambio dei corpi tra i due)', 70), 'Goku affronta il capitano Ginyu sulle piane rocciose…');
  });

  test('description (SEO-04): composizione — frasi intere, coda solo se ci sta', () => {
    const tails = { long: 'Discover X on the interactive Y map with all its places and arcs.', short: 'On the interactive Y map.' };
    // Testo breve: testo + coda completa; punto aggiunto se manca.
    assert.equal(composeDescription('Captain of the crew', tails), `Captain of the crew. ${tails.long}`);
    // Vuoto: solo la coda (mai una description vuota).
    assert.equal(composeDescription('   ', tails), tails.long);
    // Il caso dell'audit: prima "…" a metà frase, ora frasi intere + coda.
    const luffy =
      'Captain of the Straw Hats, gifted with the rubber powers of the Gum-Gum Fruit. He dreams of becoming Pirate King by finding the One Piece. His crew spans the whole Grand Line.';
    const d = composeDescription(luffy, tails);
    assert.ok(!d.includes('…'), d);
    assert.ok(d.startsWith('Captain of the Straw Hats, gifted with the rubber powers of the Gum-Gum Fruit.'), d);
    assert.ok(d.length <= DESCRIPTION_SOFT_MAX, d);
    // Frase unica troppo lunga: unico caso con "…", mai a metà parola.
    const one = `${'parola '.repeat(40)}fine`;
    const o = composeDescription(one, tails);
    assert.ok(o.endsWith('…') && o.length <= DESCRIPTION_SOFT_MAX, o);
  });

  test('description (SEO-04): nessuna pagina entità tagliata a metà frase se una frase intera ci sta', () => {
    // Regressione: il vecchio describe() riservava ~100 caratteri alla coda e
    // tagliava il testo dell'entità a metà frase su 7.889 pagine indicizzabili.
    const problems: string[] = [];
    let checked = 0;
    let lastResort = 0;
    for (const r of pages) {
      if (r.page.kind !== 'entity' || !isIndexable(r)) continue;
      const d = buildPageMeta(r).description;
      const e = getSeoEntity(r.page.dataset, r.page.category, r.page.id) as { shortDescription?: never; description?: never } | undefined;
      const summary = getLocalizedText(e?.shortDescription ?? e?.description, r.lang).replace(/\s+/g, ' ').trim();
      checked++;
      if (!d.trim()) problems.push(`vuota ${r.path}`);
      if (d.length > DESCRIPTION_SOFT_MAX) problems.push(`troppo lunga (${d.length}) ${r.path}`);
      if (/([.!?,;:])\s*\1|[.,;:]\s*…|…\s*[.,;:]|…["'»”’)\]]*…|\s,/.test(d)) problems.push(`punteggiatura ${r.path}: ${d}`);
      if (!summary) continue;
      // Bilanciamento: un taglio non lascia mai aperte parentesi o virgolette.
      // In tedesco „…“: lo stesso “ che altrove apre, lì chiude.
      for (const [o, c] of [['(', ')'], ['«', '»'], r.lang === 'de' ? ['„', '“'] : ['“', '”'], ['「', '」'], ['『', '』']]) {
        const balance = (x: string) => x.split(o).length - x.split(c).length;
        if (balance(d) !== balance(summary) && balance(d) !== 0) problems.push(`${o}${c} sbilanciate ${r.path}: ${d}`);
      }
      // La description deve iniziare con il testo intero o con frasi intere del
      // testo dell'entità (nella lingua della pagina), seguite da niente o da una
      // coda; altrimenti è un taglio di ultima risorsa, ammesso solo se la PRIMA
      // frase da sola supera il limite. Così anche un taglio a metà frase SENZA
      // ellissi viene rilevato.
      // Giapponese: frasi unite senza spazio e limite più basso (un carattere vale circa due lettere).
      const cjk = isCjk(summary);
      const space = cjk ? '' : ' ';
      const max = cjk ? DESCRIPTION_SOFT_MAX_CJK : DESCRIPTION_SOFT_MAX;
      if (d.length > max) problems.push(`troppo lunga (${d.length}) ${r.path}`);
      const sentences = splitSentences(summary);
      const allowed = [endSentence(summary), ...sentences.slice(0, -1).map((_, i) => endSentence(sentences.slice(0, i + 1).join(space)))];
      const whole = allowed.some((p) => d === p || d.startsWith(`${p}${space}`));
      if (!whole) {
        lastResort++;
        const first = sentences[0] ?? summary;
        const body = d.replace(/…["'»”’)\]]*$/, '');
        if (first.length <= max) problems.push(`tagliata a metà frase pur avendo una frase intera che ci sta ${r.path}: ${d}`);
        else if (!d.endsWith('…') && !/…["'»”’)\]]*$/.test(d)) problems.push(`taglio di ultima risorsa senza ellissi ${r.path}: ${d}`);
        else if (!first.startsWith(body.replace(/…$/, ''))) problems.push(`taglio che non è un prefisso della prima frase ${r.path}: ${d}`);
      }
    }
    assert.ok(checked > 13000, `troppe poche pagine entità (${checked})`);
    assert.equal(problems.length, 0, `${problems.length} description non valide, es.:\n    ${problems.slice(0, 5).join('\n    ')}`);
    // Ultima risorsa (prima frase > SOFT_MAX): tollerata, ma deve restare rara.
    assert.ok(lastResort / checked < 0.06, `troppe description di ultima risorsa: ${lastResort}/${checked}`);
  });

  test('hub Novità + Roadmap: URL riservati, risolvibili e indicizzabili in tutte le lingue SEO', () => {
    // Nomi riservati: nessun mondo può usare lo stesso segmento (slug o urlSlug) di una pagina statica, hub inclusi
    // (parseSeoPath risolve le pagine statiche prima dei mondi: la landing del mondo sparirebbe).
    for (const page of INFO_HUB_PAGES) assert.ok((STATIC_PAGES as readonly string[]).includes(page), `${page} non è una pagina statica`);
    for (const page of STATIC_PAGES) {
      for (const w of animeWorlds) {
        assert.notEqual(w.slug, page, `il mondo ${w.slug} collide con /${page}`);
        assert.notEqual(w.urlSlug ?? w.slug, page, `il mondo ${w.slug} ha urlSlug riservato /${page}`);
      }
    }
    const sitemap = new Set(buildSitemaps(pages).flatMap((f) => f.urls));
    for (const lang of SEO_LOCALES) {
      for (const page of INFO_HUB_PAGES) {
        const path = staticPagePath(lang, page);
        assert.equal(path, `/${SEO_URL_SEGMENT[lang]}/${page}`);
        const parsed = parseSeoPath(path);
        assert.ok(parsed.kind === 'static' && parsed.page === page && parsed.lang === lang, `parse ${path}`);
        const resolved = resolveSeoPath(path, (s) => datasets.get(s));
        assert.ok(resolved && resolved.path === path, `resolve ${path}`);
        assert.ok(isIndexable(resolved!), `${path} non indicizzabile`);
        const meta = buildPageMeta(resolved!);
        assert.equal(meta.canonical, absoluteUrl(path));
        assert.deepEqual(
          meta.alternates.map((a) => a.hreflang).sort(),
          [...SEO_LOCALES, 'x-default'].sort(),
          `hreflang di ${path}`,
        );
        assert.ok(sitemap.has(absoluteUrl(path)), `${path} manca dalla sitemap`);
      }
    }
    assert.equal(resolveSeoPath('/en/whats-new/extra', (s) => datasets.get(s)), null, 'sotto-percorso: 404 reale');
    assert.equal(resolveSeoPath('/ja/roadmap', (s) => datasets.get(s)), null, 'il giapponese vive sotto /jp');
  });

  test('Novità: id unici, date valide dalla più recente, mondi esistenti e disponibili, testi (updatesTexts) nelle 6 lingue', () => {
    assert.ok(UPDATES.length > 0);
    assert.equal(new Set(UPDATES.map((u) => u.id)).size, UPDATES.length, 'id duplicati');
    for (let i = 0; i < UPDATES.length; i++) {
      const u = UPDATES[i];
      assert.match(u.date, /^\d{4}-\d{2}-\d{2}$/, `${u.id}: data`);
      assert.ok(!Number.isNaN(Date.parse(`${u.date}T00:00:00Z`)), `${u.id}: data non valida`);
      if (i > 0) assert.ok(UPDATES[i - 1].date >= u.date, `${u.id}: non in ordine dalla più recente`);
      for (const id of u.worldIds ?? []) {
        const w = animeWorlds.find((x) => x.id === id);
        assert.ok(w, `${u.id}: mondo inesistente ${id}`);
        assert.equal(w!.status, 'available', `${u.id}: ${id} non è disponibile`);
      }
      for (const lang of SUPPORTED_LOCALES) {
        const item = UPDATE_TEXTS[lang][u.id];
        assert.ok(item?.title && item?.body, `${u.id}: testo mancante in ${lang}`);
      }
    }
    for (const lang of SUPPORTED_LOCALES) {
      assert.deepEqual(Object.keys(UPDATE_TEXTS[lang]).sort(), UPDATES.map((u) => u.id).sort(), `testi ${lang} senza dati`);
    }
  });

  test('sitemap: niente duplicati/noindex/route tecniche, copertura completa', () => {
    const files = buildSitemaps(pages);
    assert.equal(files[0].file, 'sitemap.xml');
    assert.ok(files[0].xml.includes('<sitemapindex'));
    const all = files.flatMap((f) => f.urls);
    assert.equal(new Set(all).size, all.length, 'URL duplicati in sitemap');
    const indexable = new Set(pages.filter((r) => isIndexable(r)).map((r) => absoluteUrl(r.path)));
    for (const u of all) {
      assert.ok(indexable.has(u), `URL non indicizzabile in sitemap: ${u}`);
      assert.ok(!isTechnicalPath(u.replace(SITE.origin, '')));
    }
    assert.equal(all.length, indexable.size, 'pagine indicizzabili mancanti dalla sitemap');
    for (const f of files.slice(1)) assert.ok(f.urls.length <= 50000);
  });

  test('ogni mondo disponibile ha landing, mappa e indici indicizzabili; i mondi "in arrivo" no', () => {
    for (const w of animeWorlds.filter((x) => x.status !== 'hidden')) {
      for (const lang of ['it', 'en'] as const) {
        const landing = pages.find((r) => r.lang === lang && r.page.kind === 'world' && r.page.world.id === w.id);
        assert.ok(landing, `landing mancante ${w.slug}/${lang}`);
        assert.equal(isIndexable(landing!), w.status === 'available' && datasets.has(w.slug));
      }
      if (!datasets.has(w.slug)) continue;
      for (const kind of ['map', 'timeline'] as const) {
        assert.ok(pages.some((r) => r.page.kind === kind && 'dataset' in r.page && r.page.dataset?.world.id === w.id), `${kind} mancante ${w.slug}`);
      }
      for (const c of ['characters', 'locations', 'arcs'] as const) {
        assert.ok(
          pages.some((r) => r.page.kind === 'category' && r.page.category === c && r.page.dataset.world.id === w.id),
          `indice ${c} mancante ${w.slug}`,
        );
      }
    }
  });


  // PERF-02 — immagini delle mappe. `public/` è servita alla root: `/assets/…` → `public/assets/…`.
  const PUBLIC_DIR = join(process.cwd(), 'public');
  /** Peso massimo dell'immagine della mappa principale (precaricata, candidata LCP della /map). */
  const WORLD_MAP_IMAGE_BUDGET = 1_200_000;
  const mapImages = [...datasets.values()].flatMap((d) =>
    d.mapLevels.flatMap((level) => {
      const asset = level.backgroundAssetId ? d.assets.find((a) => a.id === level.backgroundAssetId) : undefined;
      return asset?.url ? [{ d, level, url: asset.url, file: join(PUBLIC_DIR, asset.url) }] : [];
    }),
  );

  test('mappe: ogni map level ha un\'immagine esistente con le proporzioni del suo viewBox', () => {
    assert.ok(mapImages.length > 0);
    for (const { level, url, file } of mapImages) {
      assert.ok(url.startsWith('/assets/worlds/'), `${level.id}: url non locale ${url}`);
      assert.ok(existsSync(file), `${level.id}: immagine mancante ${url}`);
      const size = imageSize(readFileSync(file));
      assert.ok(size, `${level.id}: formato non riconosciuto ${url}`);
      const deviation = Math.abs(size!.width / size!.height / (level.width / level.height) - 1);
      // ±1 %: i file di oggi stanno entro lo 0,6 %; oltre, i pin si spostano a vista.
      assert.ok(deviation <= 0.01, `${level.id}: ${size!.width}×${size!.height} px contro viewBox ${level.width}×${level.height}`);
    }
  });

  test('mappe: un WebP ricavato da un originale ne conserva le dimensioni in pixel (pin allineati)', () => {
    let checked = 0;
    for (const { level, url, file } of mapImages) {
      if (!url.endsWith('.webp')) continue;
      for (const ext of ['.png', '.jpg', '.jpeg']) {
        const original = file.replace(/\.webp$/, ext);
        if (!existsSync(original)) continue;
        const a = imageSize(readFileSync(original));
        const b = imageSize(readFileSync(file));
        assert.deepEqual([b?.width, b?.height], [a?.width, a?.height], `${level.id}: ${url} ridimensionato rispetto a ${ext}`);
        assert.ok(statSync(file).size < statSync(original).size, `${level.id}: ${url} non è più leggero dell'originale`);
        checked++;
      }
    }
    // Gli originali di Dragon Ball e Black Clover restano accanto ai WebP finché la
    // versione WebP non è verificata in produzione. Quando verranno rimossi, sostituire
    // questo controllo con le dimensioni attese congelate (DB 1785×1261 = viewBox,
    // BC 2970×2100): il test sulle proporzioni (±1 %) da solo non vede un ridimensionamento.
    assert.ok(checked >= 2, 'attese almeno le world map di Dragon Ball e Black Clover');
  });

  test(`mappe: l'immagine della mappa principale di ogni mondo pesa al massimo ${WORLD_MAP_IMAGE_BUDGET.toLocaleString('en')} byte`, () => {
    for (const d of datasets.values()) {
      const defaultId = d.world.defaultMapLevelId ?? d.mapLevels[0]?.id;
      const main = mapImages.find((m) => m.d === d && m.level.id === defaultId);
      if (!main) continue;
      const bytes = statSync(main.file).size;
      assert.ok(bytes <= WORLD_MAP_IMAGE_BUDGET, `${d.world.slug}: ${main.url} pesa ${bytes} byte`);
    }
  });

  test('baseline SEO: gruppi derivati dall\'URL', () => {
    assert.equal(groupOf('/en'), 'en|-|static');
    assert.equal(groupOf('/it/about'), 'it|-|static');
    // Regressione M8: gli hub Novità/Roadmap (e ogni pagina statica) sono `static`, mai una landing di mondo.
    assert.equal(groupOf('/en/roadmap'), 'en|-|static');
    assert.equal(groupOf('/it/whats-new'), 'it|-|static');
    for (const page of STATIC_PAGES) for (const lang of SEO_LOCALES) assert.equal(groupOf(staticPagePath(lang, page)), `${SEO_URL_SEGMENT[lang]}|-|static`, page);
    assert.equal(groupOf('/en/naruto'), 'en|naruto|landing');
    assert.equal(groupOf('/en/naruto/map'), 'en|naruto|map');
    assert.equal(groupOf('/en/naruto/timeline/page/2'), 'en|naruto|timeline');
    assert.equal(groupOf('/fr/naruto/characters'), 'fr|naruto|characters:index');
    assert.equal(groupOf('/fr/naruto/characters/page/3'), 'fr|naruto|characters:index');
    assert.equal(groupOf('/es/naruto/characters/fukasaku'), 'es|naruto|characters');
    assert.equal(groupOf('/en/naruto/characters/page'), 'en|naruto|characters', 'uno slug "page" è un\'entità');
  });

  test('baseline SEO: regressioni di massa bloccanti, crescita improvvisa come avviso', () => {
    const page = (url: string, o: Partial<PageSample> = {}): PageSample => ({
      url, indexable: true, canonicalized: false, noindex: false, mainText: 900, mainLinks: 12, ...o,
    });
    const chars = (n: number, o: Partial<PageSample> = {}) =>
      Array.from({ length: n }, (_, i) => page(`/en/naruto/characters/c${i}`, o));
    const abil = Array.from({ length: 100 }, (_, i) => page(`/en/naruto/abilities/a${i}`));
    const base = buildBaseline([...chars(100), ...abil], 200);
    const same = compareBaseline(base, buildBaseline([...chars(100), ...abil], 200));
    assert.deepEqual([same.errors, same.warnings], [[], []], 'nessuna variazione → nessun segnale');
    const small = compareBaseline(base, buildBaseline([...chars(97), ...abil], 197));
    assert.deepEqual([small.errors, small.warnings], [[], []], 'un calo del 3 % è rumore');

    const gone = compareBaseline(base, buildBaseline(abil, 100));
    assert.ok(gone.errors.some((e) => e.includes('en|naruto|characters') && e.includes('sparito')), 'categoria sparita');
    assert.ok(gone.errors.some((e) => e.includes('indicizzabili totali')), 'calo totale');

    const noindex = compareBaseline(base, buildBaseline([...chars(60), ...chars(40, { indexable: false, noindex: true }).map((p, i) => ({ ...p, url: `/en/naruto/characters/n${i}` })), ...abil], 160));
    assert.ok(noindex.errors.some((e) => e.includes('quota noindex')), 'noindex in massa');
    assert.ok(noindex.errors.some((e) => e.includes('indicizzabili 100 → 60')), 'calo del gruppo');

    const thin = compareBaseline(base, buildBaseline([...chars(100, { mainText: 400 }), ...abil], 200));
    assert.ok(thin.errors.some((e) => e.includes('testo principale mediano 900 → 400')), 'template che perde testo');
    const nolinks = compareBaseline(base, buildBaseline([...chars(100, { mainLinks: 2 }), ...abil], 200));
    assert.ok(nolinks.errors.some((e) => e.includes('link contestuali')), 'navigazione contestuale persa');
    const canon = compareBaseline(base, buildBaseline([...chars(70), ...chars(30, { indexable: false, canonicalized: true }).map((p, i) => ({ ...p, url: `/en/naruto/characters/k${i}` })), ...abil], 170));
    assert.ok(canon.errors.some((e) => e.includes('canonical verso altre pagine 0 → 30')), 'canonical cambiate in massa');

    const growth = compareBaseline(base, buildBaseline([...chars(100), ...abil, ...Array.from({ length: 80 }, (_, i) => page(`/en/naruto/abilities/b${i}`))], 280));
    assert.deepEqual(growth.errors, [], 'la crescita non blocca');
    assert.ok(growth.warnings.some((w) => w.includes('en|naruto|abilities') && w.includes('qualità')), 'crescita improvvisa segnalata');
    const newWorld = compareBaseline(base, buildBaseline([...chars(100), ...abil, page('/en/bleach')], 201));
    assert.ok(newWorld.notes.some((n) => n.includes('en|bleach|landing')) && newWorld.errors.length === 0, 'nuovo mondo = nota');
  });

  test('export Search Console: intestazioni it/en, periodi, numeri localizzati, template', () => {
    assert.equal(parseNumber('11,1'), 11.1);
    assert.equal(parseNumber('0,52%'), 0.52);
    assert.equal(parseNumber('12.5%'), 12.5);
    assert.equal(parseNumber('1,234'), 1234);
    assert.equal(parseCount('1.234'), 1234);
    assert.equal(parseCount('18573'), 18573);
    // Interfaccia in italiano, confronto: GSC elenca prima il periodo recente.
    const it = mapHeaders(['Pagine principali', 'Ultimi 28 giorni Clic', 'Periodo precedente Clic', 'Ultimi 28 giorni Impressioni', 'Periodo precedente Impressioni', 'Ultimi 28 giorni Posizione', 'Periodo precedente Posizione']);
    assert.equal(it.dimension, 'page');
    assert.equal(it.labels.before, 'Periodo precedente');
    assert.equal(it.labels.after, 'Ultimi 28 giorni');
    // Intervalli personalizzati: il periodo "prima" è quello con la data di inizio minore.
    const custom = mapHeaders(['Top queries', '28/09/2026 - 25/10/2026 Clicks', '26/10/2026 - 22/11/2026 Clicks']);
    assert.equal(custom.dimension, 'query');
    assert.equal(custom.labels.before, '28/09/2026 - 25/10/2026');
    const ui = readUiExport('\uFEFFTop pages,Last 28 days Clicks,Previous 28 days Clicks,Last 28 days Impressions,Previous 28 days Impressions,Last 28 days Position,Previous 28 days Position\nhttps://animapverse.com/en/naruto/characters/fukasaku/,0,3,10,"1,200",55.2,11.4\n');
    assert.deepEqual(ui.rows[0].before, { clicks: 3, impressions: 1200, posSum: 11.4 * 1200 });
    assert.equal(ui.rows[0].after.impressions, 10);
    assert.equal(normalizePath(ui.rows[0].key), '/en/naruto/characters/fukasaku');
    assert.equal(templateOf('https://mind-maps-anime.vercel.app/it/naruto/characters/page/2?x=1'), 'it|naruto|characters:index');
    // Righe dettagliate (API): split per data e cannibalizzazione query × pagina.
    const rows = readDetailRows('date,query,page,clicks,impressions,position\n2026-10-20,naruto map,https://animapverse.com/en/naruto,5,300,4\n2026-10-21,naruto map,https://animapverse.com/en/naruto/map,2,200,8\n2026-10-27,naruto map,https://animapverse.com/en/naruto,0,20,40\n')!;
    assert.equal(rows.length, 3);
    const can = cannibalization(rows, '2026-10-26');
    assert.equal(can[0].query, 'naruto map');
    assert.deepEqual(can[0].pages.map((p) => p.page), ['/en/naruto', '/en/naruto/map']);
    assert.equal(readDetailRows('Top pages,Clicks\n/en,1\n'), null, 'un export UI non è un insieme di righe dettagliate');
    // Metrica in testa all'etichetta.
    const first = readUiExport('Pagine,Clic ultimi 28 giorni,Clic periodo precedente,Impressioni ultimi 28 giorni,Impressioni periodo precedente\n/en,1,4,10,90\n');
    assert.deepEqual([first.rows[0].before.impressions, first.rows[0].after.impressions, first.rows[0].before.clicks], [90, 10, 4]);
    // BigQuery bulk export: data_date, url, sum_top_position (0-based, sommato).
    const bq = readDetailRows('data_date,query,url,impressions,clicks,sum_top_position\n2026-10-20,naruto map,https://animapverse.com/en/naruto,100,5,300\n')!;
    assert.ok(bq, 'export BigQuery riconosciuto');
    assert.equal(bq[0].position, 4);
    assert.deepEqual([isoDate('20261026'), isoDate('26/10/2026'), isoDate('2026-10-26T00:00:00Z')], ['2026-10-26', '2026-10-26', '2026-10-26']);
  });

  test('banner cookie: lo script di <head> riconosce un consenso valido come lo store', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    const script = /<script>(try\{[\s\S]*?data-cookie-consent[\s\S]*?)<\/script>/.exec(html)?.[1];
    assert.ok(script, 'script anti-flash del banner assente da index.html');
    const run = (stored: unknown) => {
      const attrs: Record<string, string> = {};
      const store = new Map<string, string>(stored === undefined ? [] : [[COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(stored)]]);
      runInNewContext(script!, {
        localStorage: { getItem: (k: string) => store.get(k) ?? null },
        document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
        JSON, Date,
      });
      return 'data-cookie-consent' in attrs;
    };
    const day = 24 * 60 * 60 * 1000;
    const at = (daysAgo: number) => new Date(Date.now() - daysAgo * day).toISOString();
    assert.equal(run(undefined), false, 'nessun consenso → banner visibile');
    assert.equal(run({ necessary: true, analytics: false, timestamp: at(1), version: COOKIE_CONSENT_VERSION }), true, 'consenso valido → nascosto');
    assert.equal(run({ necessary: true, analytics: true, timestamp: at(COOKIE_CONSENT_MAX_AGE_DAYS - 1), version: COOKIE_CONSENT_VERSION }), true, 'non ancora scaduto');
    assert.equal(run({ necessary: true, analytics: true, timestamp: at(COOKIE_CONSENT_MAX_AGE_DAYS + 1), version: COOKIE_CONSENT_VERSION }), false, 'scaduto → banner');
    assert.equal(run({ necessary: true, analytics: true, timestamp: at(1), version: COOKIE_CONSENT_VERSION - 1 }), false, 'versione precedente → banner');
    assert.equal(run({ necessary: true, analytics: true, version: COOKIE_CONSENT_VERSION }), false, 'senza data → banner');
  });

  test('tema: lo script di <head> imposta data-theme prima del paint, coerente con la CSP', () => {
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    const inline = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)].filter(
      (m) => !/\bsrc=/.test(m[1]) && !/type="application\/ld\+json"/.test(m[1]),
    );
    assert.equal(inline.length, 1, 'un solo script inline eseguibile in index.html (un solo hash CSP)');
    const script = inline[0][2];
    assert.ok(script.includes('data-cookie-consent') && script.includes('data-theme'), 'consenso e tema nello stesso script');
    // Hash dello script = quello autorizzato in vercel.json (seo:check lo ricontrolla sull'HTML costruito).
    const vercel = JSON.parse(readFileSync(join(process.cwd(), 'vercel.json'), 'utf8')) as {
      headers: { source: string; headers: { key: string; value: string }[] }[];
    };
    const csp = vercel.headers.find((h) => h.source === '/(.*)')?.headers.find((h) => h.key.toLowerCase() === 'content-security-policy')?.value ?? '';
    const scriptSrc = csp.split(';').map((d) => d.trim()).find((d) => d.split(/\s+/)[0] === 'script-src') ?? '';
    assert.ok(scriptSrc.includes(`'sha256-${createHash('sha256').update(script).digest('base64')}'`), 'hash dello script in script-src');
    assert.ok(!scriptSrc.includes('unsafe-inline'), 'nessun unsafe-inline in script-src');

    const THEME_KEY = 'animeInteractiveMaps.theme';
    type Env = { stored?: string | null; throwOnGet?: string; systemLight?: boolean; noMatchMedia?: boolean; consent?: unknown };
    const run = (env: Env) => {
      const attrs: Record<string, string> = {};
      const store = new Map<string, string>();
      if (env.stored != null) store.set(THEME_KEY, env.stored);
      if (env.consent !== undefined) store.set(COOKIE_CONSENT_STORAGE_KEY, JSON.stringify(env.consent));
      const matchMedia = (q: string) => ({ matches: q === '(prefers-color-scheme: light)' && !!env.systemLight });
      runInNewContext(script, {
        localStorage: {
          getItem: (k: string) => {
            if (env.throwOnGet === k || env.throwOnGet === '*') throw new Error('storage blocked');
            return store.get(k) ?? null;
          },
        },
        document: { documentElement: { setAttribute: (k: string, v: string) => (attrs[k] = v) } },
        window: env.noMatchMedia ? {} : { matchMedia },
        ...(env.noMatchMedia ? {} : { matchMedia }),
        JSON, Date,
      });
      return attrs;
    };
    assert.equal(run({})['data-theme'], 'dark', 'nessuna preferenza, sistema scuro → dark');
    assert.equal(run({ systemLight: true })['data-theme'], 'light', 'nessuna preferenza, sistema chiaro → light');
    assert.equal(run({ stored: 'light' })['data-theme'], 'light', 'preferenza light');
    assert.equal(run({ stored: 'dark', systemLight: true })['data-theme'], 'dark', 'preferenza dark vince sul sistema');
    assert.equal(run({ stored: 'system', systemLight: true })['data-theme'], 'light', '"system" → segue il sistema');
    assert.equal(run({ stored: 'bogus' })['data-theme'], 'dark', 'valore non valido → sistema');
    assert.equal(run({ stored: '<img onerror=x>', systemLight: true })['data-theme'], 'light', 'valore ostile mai copiato nel DOM');
    assert.equal(run({ throwOnGet: THEME_KEY, systemLight: true })['data-theme'], 'light', 'getItem del tema che lancia → sistema');
    assert.equal(run({ noMatchMedia: true })['data-theme'], 'dark', 'senza matchMedia → dark');
    // Il consenso resta indipendente dal tema: un errore sullo storage del tema non lo impedisce, e viceversa.
    const consent = { necessary: true, analytics: false, timestamp: new Date().toISOString(), version: COOKIE_CONSENT_VERSION };
    const both = run({ consent, stored: 'light', throwOnGet: THEME_KEY });
    assert.ok('data-cookie-consent' in both, 'consenso valido letto anche se il tema lancia');
    const blocked = run({ throwOnGet: '*', systemLight: true });
    assert.ok(!('data-cookie-consent' in blocked) && blocked['data-theme'] === 'light', 'storage bloccato: niente consenso, tema dal sistema');
  });

  test('brand: logo JSON-LD, icone del manifest e favicon esistono, PNG alle dimensioni dichiarate', () => {
    const png = (url: string) => {
      const file = join(PUBLIC_DIR, url);
      assert.ok(url.startsWith('/') && existsSync(file), `icona mancante ${url}`);
      const size = imageSize(readFileSync(file));
      assert.equal(size?.format, 'png', `${url}: non è un PNG`);
      return size!;
    };
    // Organization.logo: Google chiede ≥ 112×112 e un URL scansionabile; width/height dichiarati = file reale.
    const logo = organizationLd().logo as { url: string; width: number; height: number };
    assert.equal(logo.url, absoluteUrl(SITE.logo));
    const l = png(SITE.logo);
    assert.ok(l.width === logo.width && l.height === logo.height && l.width >= 112, `logo ${l.width}×${l.height}`);
    // `icon-512.png` è il marchio dei video pubblicati prima del V15: deve restare per riprodurli (non va sovrascritto).
    assert.ok(existsSync(join(PUBLIC_DIR, 'icon-512.png')), 'icon-512.png (marchio storico dei video) rimosso');
    assert.notEqual(SITE.logo, '/icon-512.png', 'il logo JSON-LD deve usare il marchio attuale, non l\'asset del social engine');
    const manifest = JSON.parse(readFileSync(join(PUBLIC_DIR, 'manifest.webmanifest'), 'utf8')) as {
      icons: { src: string; sizes: string; purpose?: string }[];
    };
    for (const icon of manifest.icons) {
      const s = png(icon.src);
      assert.equal(`${s.width}x${s.height}`, icon.sizes, `${icon.src}: dimensioni diverse dal manifest`);
    }
    assert.ok(manifest.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512'), 'manca l\'icona maskable 512');
    const html = readFileSync(join(process.cwd(), 'index.html'), 'utf8');
    const links = [...html.matchAll(/<link\b[^>]*\brel="(?:icon|apple-touch-icon)"[^>]*>/g)].map((m) => m[0]);
    assert.ok(links.length >= 4, `favicon dichiarate in index.html: ${links.length}`);
    for (const tag of links) {
      const href = /\bhref="([^"]+)"/.exec(tag)?.[1] ?? '';
      const sizes = /\bsizes="(\d+)x(\d+)"/.exec(tag);
      assert.ok(href && existsSync(join(PUBLIC_DIR, href)), `favicon mancante ${href}`);
      if (href.endsWith('.png')) {
        const s = png(href);
        assert.equal(s.width, s.height, `${href}: non quadrata`);
        if (sizes) assert.equal(String(s.width), sizes[1], `${href}: dimensioni diverse da sizes`);
      }
    }
  });

  console.log(`\n${passed} test superati${process.exitCode ? ' — CI SONO FALLIMENTI' : ''}`);
}

void main();
