import type {
  AnimeWorld,
  Character,
  Faction,
  Localizable,
  Location,
  Route,
  WorldDataset,
} from '@/types';
import { SOURCE_LOCALES } from '@/types/i18n';
import { findWorldByUrlSlug, getWorldUrlSlug } from '@/data/worlds';
import { isEntityFullyTranslated } from './translationIndex';
import { composeDescription } from './description';
import { getFactionTypeLabel, getLocalizedText, getLocationTypeLabel } from '@/utils/localization';
import { getAbilityTerm, humanizeId } from '@/lib/worldConfig';
import {
  ROBOTS_INDEX,
  ROBOTS_NOINDEX,
  SEO_LOCALES,
  SEO_LOCALE_META,
  SITE,
  X_DEFAULT_LOCALE,
  worldHasSeoLocale,
  type SeoLocale,
} from './config';
import { categoryEntities, type SeoCategory } from './categories';
import { absoluteUrl, entityPath, swapLangInPath } from './paths';
import { isDerivedJourney } from '@/data/shared/autoJourneys';
import { entityQuality } from './quality';
import { SEO_STRINGS } from './strings';
import {
  breadcrumbLd,
  creativeWorkLd,
  organizationLd,
  thingLd,
  webPageLd,
  websiteLd,
} from './schema';
import {
  arcMedia,
  breadcrumbTrail,
  categoryLabel,
  getSeoEntity,
  mapFacts,
  seoEntityName,
  worldFacts,
  type ResolvedPage,
} from './pages';

/* Pagine risolte, nomi, breadcrumb e fatti: vivono in `pages.ts` (rimesse in export qui per i consumatori server). */
export * from './pages';

function seoCatLabel(world: AnimeWorld, category: SeoCategory | 'timeline' | 'map', lang: SeoLocale): string {
  const s = SEO_STRINGS[lang].cat;
  return categoryLabel(world, category, lang, { ...s, abilities: getAbilityTerm(world, lang) });
}

/* ------------------------------------------------------------------ */
/* Metadati                                                              */
/* ------------------------------------------------------------------ */

export interface HreflangAlternate {
  hreflang: string;
  href: string;
}

export interface PageMeta {
  lang: SeoLocale;
  path: string;
  /** Titolo completo (brand incluso). */
  title: string;
  description: string;
  canonical: string;
  robots: string;
  indexable: boolean;
  alternates: HreflangAlternate[];
  ogType: 'website' | 'article';
  image: string;
  imageAlt: string;
  jsonLd: Record<string, unknown>[];
}

export function withBrand(title: string): string {
  return title.includes(SITE.name) ? title : `${title}${SITE.titleSeparator}${SITE.name}`;
}

/** Taglia un testo al confine di parola, senza spezzare a metà. */
export function clip(text: string, max: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const at = cut.lastIndexOf(' ');
  return `${(at > max * 0.6 ? cut.slice(0, at) : cut).replace(/[\s,;:.–—-]+$/, '')}…`;
}

/**
 * Descrizione = testo reale dell'entità, tagliato solo a fine frase, + coda
 * contestuale se c'è spazio (completa o breve). Vedi `src/seo/description.ts`.
 */
function describe(summary: string, tail: string, shortTail: string): string {
  return composeDescription(summary, { long: tail, short: shortTail });
}

const summaryOf = (e: { shortDescription?: Localizable; description?: Localizable }, lang: SeoLocale) =>
  getLocalizedText(e.shortDescription ?? e.description, lang);

/** Immagine social della pagina (scalabile: in futuro card per-entità). */
function ogImageFor(): { image: string; alt: string } {
  return { image: SITE.ogImage, alt: SITE.name };
}

/**
 * Lingua in cui sono scritte le stringhe `Localizable` SEMPLICI (non oggetto)
 * dei dataset: il progetto è nato in italiano, quindi una `string` è testo
 * italiano non ancora tradotto (vedi `src/types/i18n.ts`).
 */
const PLAIN_STRING_LOCALE: SeoLocale = 'it';

/**
 * Il testo dell'entità esiste DAVVERO in questa lingua (non per fallback)?
 *
 * - Lingue sorgente (it/en): basta il testo principale (descrizione breve).
 * - Lingue aggiuntive (es): OGNI campo `Localizable` dell'entità deve essere
 *   tradotto — una pagina spagnola con metà dei testi in inglese non è una
 *   pagina spagnola. La disponibilità è letta dall'indice condiviso
 *   prerender/client (`npm run i18n:index`): un'entità aggiunta senza
 *   traduzione resta `noindex` in `/es` finché l'overlay non la copre e
 *   l'indice non viene rigenerato (`test:seo` fallisce se è obsoleto).
 */
export function isTranslatedIn(dataset: WorldDataset, category: SeoCategory, id: string, lang: SeoLocale): boolean {
  const e = getSeoEntity(dataset, category, id) as
    | { shortDescription?: Localizable; description?: Localizable }
    | undefined;
  // Lingue aggiuntive: dall'indice generato (`npm run i18n:index`), MAI dagli
  // overlay caricati — il browser ha solo quello della lingua dell'URL, il
  // prerender tutti: calcolarlo sul dataset darebbe hreflang diversi prima e
  // dopo l'idratazione (SEO-01). Vedi `src/seo/translationIndex.ts`.
  if (!(SOURCE_LOCALES as readonly string[]).includes(lang)) {
    return !!e && isEntityFullyTranslated(dataset, category, id, lang);
  }
  const v = e?.shortDescription ?? e?.description;
  if (v == null) return lang === PLAIN_STRING_LOCALE;
  if (typeof v === 'string') return lang === PLAIN_STRING_LOCALE;
  const exact = (v as Partial<Record<SeoLocale, string>>)[lang];
  return !!exact && exact.trim() !== '';
}

/** La pagina esiste in questa lingua URL? (pagine di mondo: solo se il mondo è tradotto). */
export function pageExistsIn(resolved: ResolvedPage, lang: SeoLocale): boolean {
  const p = resolved.page;
  if (p.kind === 'home' || p.kind === 'static') return true;
  return worldHasSeoLocale(p.kind === 'world' ? p.world : p.dataset.world, lang);
}

/**
 * Indicizzabilità di una pagina risolta (strategia in docs/SEO.md).
 * Una pagina entità è indicizzabile in una lingua solo se (1) ha abbastanza
 * contenuto reale e (2) il suo testo è davvero scritto in quella lingua: una
 * pagina `/en` che mostrerebbe la descrizione italiana resta `noindex` (niente
 * finti duplicati "tradotti") finché il dataset non riceve la traduzione.
 */
export function isIndexable(resolved: ResolvedPage): boolean {
  return noindexReason(resolved) === null && canonicalTargetPath(resolved) === null;
}

/**
 * Pagine che sono una proiezione di un'altra risorsa: restano raggiungibili e
 * `index, follow` (niente segnali contraddittori noindex + canonical), ma la
 * loro `rel=canonical` punta alla risorsa principale e sono escluse da sitemap
 * e hreflang. Oggi: i percorsi DERIVATI (`isDerivedJourney`) → la pagina del
 * loro protagonista, che mostra gli stessi eventi e luoghi in ordine — solo se
 * quella pagina è a sua volta indicizzabile nella stessa lingua (una canonical
 * verso una pagina noindex è un errore). `null` = la pagina è canonica di sé.
 */
export function canonicalTargetPath(resolved: ResolvedPage): string | null {
  const { page, lang } = resolved;
  if (page.kind !== 'entity' || page.category !== 'journeys') return null;
  const route = page.dataset.routes.find((r) => r.id === page.id);
  if (!route || !isDerivedJourney(route)) return null;
  const characterId = route.protagonistCharacterIds[0];
  const target = characterId ? entityPath(lang, page.dataset, 'characters', characterId) : undefined;
  if (!target) return null;
  const targetPage: ResolvedPage = {
    lang,
    path: target,
    page: { kind: 'entity', dataset: page.dataset, category: 'characters', id: characterId },
  };
  return noindexReason(targetPage) === null ? target : null;
}

/** Perché una pagina è `noindex` (per report e test); `null` = indicizzabile. */
export type NoindexReason = 'legal_page' | 'coming_soon' | 'thin_content' | 'not_translated';

export function noindexReason(resolved: ResolvedPage): NoindexReason | null {
  const { page, lang } = resolved;
  switch (page.kind) {
    case 'static':
      return page.page === 'privacy' || page.page === 'cookie-policy' ? 'legal_page' : null;
    case 'world':
      return page.dataset ? null : 'coming_soon'; // i mondi "in arrivo" non hanno ancora contenuto
    case 'entity':
      // Soglia sul testo SORGENTE (it/en): una traduzione più lunga non deve
      // rendere indicizzabile una pagina povera di contenuto.
      if (!SOURCE_LOCALES.some((l) => entityQuality(page.dataset, page.category, page.id, l as SeoLocale).indexable)) {
        return 'thin_content';
      }
      return isTranslatedIn(page.dataset, page.category, page.id, lang) ? null : 'not_translated';
    default:
      return null;
  }
}

/**
 * Alternative hreflang: SOLO le versioni linguistiche indicizzabili della
 * stessa pagina (reciprocità garantita: ogni versione calcola lo stesso
 * insieme). Una pagina noindex non dichiara alternative. `x-default` → la
 * versione inglese, o la prima disponibile.
 */
function alternatesFor(resolved: ResolvedPage, indexable: boolean): HreflangAlternate[] {
  if (!indexable) return [];
  const langs = SEO_LOCALES.filter((l) => pageExistsIn(resolved, l) && isIndexable({ ...resolved, lang: l }));
  const xDefault = langs.includes(X_DEFAULT_LOCALE) ? X_DEFAULT_LOCALE : langs[0];
  return [
    ...langs.map((l) => ({ hreflang: SEO_LOCALE_META[l].hreflang, href: absoluteUrl(swapLangInPath(resolved.path, l)) })),
    { hreflang: 'x-default', href: absoluteUrl(swapLangInPath(resolved.path, xDefault)) },
  ];
}

export function buildPageMeta(resolved: ResolvedPage): PageMeta {
  const { lang, page, path } = resolved;
  const S = SEO_STRINGS[lang];
  const crumbs = breadcrumbTrail(resolved, lang, {
    home: S.crumbHome,
    category: (w, c) => seoCatLabel(w, c, lang),
    page: S.page,
  });
  const indexable = isIndexable(resolved);
  const og = ogImageFor();
  let title = '';
  let description = '';
  let ogType: PageMeta['ogType'] = 'website';
  const jsonLd: Record<string, unknown>[] = [];
  const pageSuffix = (n: number) => (n > 1 ? ` — ${S.page(n)}` : '');

  const worldName = (w: AnimeWorld) => getLocalizedText(w.title, lang);

  switch (page.kind) {
    case 'home': {
      title = S.home.title;
      description = S.home.description;
      jsonLd.push(websiteLd(lang, description), organizationLd());
      break;
    }
    case 'static': {
      const key = page.page === 'cookie-policy' ? 'cookies' : page.page === 'whats-new' ? 'whatsNew' : page.page;
      title = S[key].title;
      description = S[key].description;
      jsonLd.push(
        webPageLd({ type: page.page === 'about' ? 'AboutPage' : 'WebPage', path, name: title, description, lang }),
      );
      break;
    }
    case 'world': {
      const w = worldName(page.world);
      if (page.dataset) {
        title = S.world(w);
        description = S.worldDesc(w, worldFacts(page.dataset, lang));
      } else {
        title = S.worldSoon(w);
        description = S.worldSoonDesc(w);
      }
      jsonLd.push(
        webPageLd({ type: 'CollectionPage', path, name: title, description, lang, about: creativeWorkLd(page.world, lang) }),
      );
      break;
    }
    case 'map': {
      const w = worldName(page.dataset.world);
      const facts = mapFacts(page.dataset, lang);
      title = S.map(w, facts.places);
      description = S.mapDesc(w, facts);
      jsonLd.push(
        webPageLd({ type: 'WebPage', path, name: title, description, lang, about: creativeWorkLd(page.dataset.world, lang) }),
      );
      break;
    }
    case 'timeline': {
      const w = worldName(page.dataset.world);
      title = S.timeline(w) + pageSuffix(page.page);
      description = S.timelineDesc(w, page.dataset.events.length) + pageSuffix(page.page);
      jsonLd.push(webPageLd({ type: 'CollectionPage', path, name: title, description, lang, about: creativeWorkLd(page.dataset.world, lang) }));
      break;
    }
    case 'category': {
      const { dataset, category } = page;
      const w = worldName(dataset.world);
      const n = categoryEntities(dataset, category).length;
      const term = seoCatLabel(dataset.world, category, lang);
      const t: Record<SeoCategory, [string, string]> = {
        characters: [S.characters(w), S.charactersDesc(w, n)],
        locations: [S.locations(w), S.locationsDesc(w, n)],
        factions: [S.factions(w, term), S.factionsDesc(w, term, n)],
        arcs: [S.arcs(w, n), S.arcsDesc(w, n, arcMedia(dataset))],
        journeys: [S.journeys(w), S.journeysDesc(w, n)],
        abilities: [S.abilities(w, term), S.abilitiesDesc(w, term, n)],
        regions: [S.regions(w), S.regionsDesc(w, n)],
      };
      title = t[category][0] + pageSuffix(page.page);
      description = t[category][1] + pageSuffix(page.page);
      jsonLd.push(webPageLd({ type: 'CollectionPage', path, name: title, description, lang, about: creativeWorkLd(dataset.world, lang) }));
      break;
    }
    case 'entity': {
      const { dataset, category, id } = page;
      const e = getSeoEntity(dataset, category, id)!;
      const w = worldName(dataset.world);
      const fullName = seoEntityName(dataset, category, id, lang);
      // "Dragon Ball · Fusion Reborn" → "Fusion Reborn" nel title: il mondo
      // compare già nel template, ripeterlo allunga senza aggiungere senso.
      const escaped = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const name = fullName.replace(new RegExp(`^${escaped}\\s*[·:—–-]\\s*`, 'i'), '') || fullName;
      const summary = summaryOf(e as { shortDescription?: Localizable; description?: Localizable }, lang);
      let typeLabel = '';
      ogType = 'article';
      switch (category) {
        case 'characters': {
          const c = e as Character;
          const hasJourney =
            (c.routeIds?.length ?? 0) > 0 ||
            dataset.routes.some((r) => r.protagonistCharacterIds.includes(c.id) || r.primaryCharacterIds?.includes(c.id));
          title = S.character(name, w, hasJourney);
          description = describe(summary, S.characterTail(name, w), S.shortTail(w));
          break;
        }
        case 'locations': {
          const l = e as Location;
          typeLabel = getLocationTypeLabel(l.type, lang) || humanizeId(l.type);
          title = S.location(name, typeLabel, w);
          description = describe(summary, S.locationTail(name, w), S.shortTail(w));
          break;
        }
        case 'factions': {
          const f = e as Faction;
          typeLabel = getFactionTypeLabel(String(f.type), lang) || humanizeId(String(f.type));
          title = S.faction(name, typeLabel, w);
          description = describe(summary, S.factionTail(name, w), S.shortTail(w));
          break;
        }
        case 'arcs':
          title = S.arc(name, w);
          description = describe(summary, S.arcTail(name, w), S.shortTail(w));
          break;
        case 'journeys':
          title = S.journey(name, w);
          description = describe(summary, S.journeyTail((e as Route).steps.length, w), S.shortTail(w));
          break;
        case 'abilities':
          title = S.ability(name, getAbilityTerm(dataset.world, lang), w);
          description = describe(summary, S.abilityTail(name, w), S.shortTail(w));
          break;
        case 'regions':
          title = S.region(name, w);
          description = describe(summary, S.regionTail(name, w), S.shortTail(w));
          break;
      }
      // Nomi lunghi: il template completo supererebbe il limite e verrebbe
      // troncato in SERP proprio sulla parte descrittiva. La forma compatta
      // localizzata (`entityCompact`: "Nome (tipo) — mappa di Mondo", poi senza tipo)
      // tiene le parole chiave entità + mondo, unica per lingua; intento resta in
      // description e breadcrumb. Vale per ogni lingua, nessun testo per pagina.
      if (withBrand(title).length > SITE.titleMaxLength) {
        const typed = typeLabel ? S.entityCompact(`${name} (${typeLabel})`, w) : '';
        title = typed && withBrand(typed).length <= SITE.titleMaxLength ? typed : S.entityCompact(name, w);
      }
      jsonLd.push(
        webPageLd({
          type: 'WebPage',
          path,
          name: title,
          description,
          lang,
          about: [thingLd(fullName, clip(summary, 300)), creativeWorkLd(dataset.world, lang)],
        }),
      );
      break;
    }
  }

  if (crumbs.length > 1) jsonLd.push(breadcrumbLd(crumbs));

  return {
    lang,
    path,
    title: withBrand(title),
    description,
    canonical: absoluteUrl(canonicalTargetPath(resolved) ?? path),
    // Una pagina canonicalizzata altrove resta `index`: è la canonical a
    // consolidare i segnali, non un noindex (vedi `canonicalTargetPath`).
    robots: noindexReason(resolved) === null ? ROBOTS_INDEX : ROBOTS_NOINDEX,
    indexable,
    alternates: alternatesFor(resolved, indexable),
    ogType,
    image: absoluteUrl(og.image),
    imageAlt: og.alt,
    jsonLd,
  };
}

/** Metadati della pagina 404 (mai indicizzabile, nessuna canonical/hreflang). */
export function notFoundMeta(lang: SeoLocale): PageMeta {
  const S = SEO_STRINGS[lang];
  return {
    lang,
    path: '',
    title: withBrand(S.notFound.title),
    description: S.notFound.description,
    canonical: '',
    robots: 'noindex, follow',
    indexable: false,
    alternates: [],
    ogType: 'website',
    image: absoluteUrl(SITE.ogImage),
    imageAlt: SITE.name,
    jsonLd: [],
  };
}

/** Risolve un mondo dallo slug URL (re-export comodo per i consumer). */
export { findWorldByUrlSlug, getWorldUrlSlug };
