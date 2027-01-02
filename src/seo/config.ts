import type { AnimeWorld } from '@/types';
import { SOURCE_LOCALES, LOCALE_FALLBACKS, type SupportedLocale } from '@/types/i18n';

/**
 * Configurazione SEO centralizzata di AniMapVerse.
 *
 * È l'UNICA fonte di verità condivisa da:
 *  - il client (`<Seo>` → `applyHead`), per la navigazione SPA;
 *  - il pre-rendering statico (`src/entry-server.tsx` + `scripts/prerender.ts`);
 *  - sitemap, robots e test (`scripts/test-seo.ts`, `scripts/seo-check.ts`).
 *
 * Vedi `docs/SEO.md` per l'architettura completa.
 */

export const SITE = {
  /** Origine canonica: HTTPS, dominio apex, senza slash finale. */
  origin: 'https://animapverse.com',
  /** Nome del sito (brand). Usato ovunque: title, og:site_name, JSON-LD. */
  name: 'AniMapVerse',
  /** Separatore fra titolo di pagina e brand. */
  titleSeparator: ' | ',
  /**
   * Lunghezza massima del `<title>` completo (brand incluso). Oltre, le pagine
   * entità usano la forma compatta `entityCompact` (`buildPageMeta`) e
   * `seo:check` avvisa se resta comunque più lungo.
   */
  titleMaxLength: 110,
  /** Immagine social di default (1200×630). */
  ogImage: '/og-image.png',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  /** Logo JSON-LD (Organization): «Sigillo kira» 512×512 PNG su fondo pieno (≥ 112 px, PNG, stesso
   *  origin). `icon-512.png` (vecchio marchio) resta solo al social engine. */
  logo: '/app-icon-512.png',
  themeColor: '#070709',
  author: 'Luca Sartorio',
  /**
   * Profili ufficiali REALI del progetto (gli stessi linkati nel footer).
   * Finiscono in `Organization.sameAs`: non aggiungere profili inesistenti.
   */
  sameAs: [
    'https://www.instagram.com/ani_map_verse',
    'https://www.youtube.com/@AnimeInteractiveWorlds',
    'https://x.com/animapverse',
  ],
} as const;

/**
 * Lingue con URL propri (`/it/...`, `/en/...`, `/es/...`, `/fr/...`, `/de/...`, `/jp/...`).
 *
 * - `it`/`en` sono le lingue SORGENTE dei dataset (`SOURCE_LOCALES`): ogni
 *   mondo esiste in entrambe.
 * - Le lingue aggiuntive (`es`, `fr`, `de`, `ja`) hanno home e pagine informative proprie
 *   (l'interfaccia è tradotta), ma un MONDO esiste in quella lingua solo se il
 *   suo dataset è tradotto (`AnimeWorld.translatedLocales` + overlay
 *   `src/data/<slug>/i18n/<lingua>.ts`). Per gli altri mondi i link ricadono
 *   sulla lingua sorgente della catena di fallback (`/en`): niente pagine
 *   quasi-duplicate con contenuti solo inglesi sotto `/es`.
 * - Il PRIMO SEGMENTO dell'URL non è sempre il codice lingua: vedi `SEO_URL_SEGMENT`.
 */
export const SEO_LOCALES = ['it', 'en', 'es', 'fr', 'de', 'ja'] as const satisfies readonly SupportedLocale[];
export type SeoLocale = (typeof SEO_LOCALES)[number];

/** Lingua `x-default` (fallback internazionale). */
export const X_DEFAULT_LOCALE: SeoLocale = 'en';

export const SEO_LOCALE_META: Record<SeoLocale, { hreflang: string; ogLocale: string; htmlLang: string }> = {
  it: { hreflang: 'it', ogLocale: 'it_IT', htmlLang: 'it' },
  en: { hreflang: 'en', ogLocale: 'en_US', htmlLang: 'en' },
  es: { hreflang: 'es', ogLocale: 'es_ES', htmlLang: 'es' },
  fr: { hreflang: 'fr', ogLocale: 'fr_FR', htmlLang: 'fr' },
  de: { hreflang: 'de', ogLocale: 'de_DE', htmlLang: 'de' },
  ja: { hreflang: 'ja', ogLocale: 'ja_JP', htmlLang: 'ja' },
};

/**
 * Segmento URL di ogni lingua. Coincide con il codice, tranne il giapponese: URL `/jp/...`, mentre `hreflang`,
 * `<html lang>` e `inLanguage` restano `ja` (il codice ISO 639-1: `jp` non è una lingua valida per i motori).
 * `/ja/...` è rediretto a `/jp/...` da vercel.json. Mai scrivere `/${lang}` a mano: `homePath(lang)` e gli altri
 * helper di `paths.ts`.
 */
export const SEO_URL_SEGMENT: Record<SeoLocale, string> = { it: 'it', en: 'en', es: 'es', fr: 'fr', de: 'de', ja: 'jp' };

/** Alternativa regex dei segmenti di lingua validi (`it|en|es|fr|de|jp`). */
export const SEO_SEGMENT_PATTERN = SEO_LOCALES.map((l) => SEO_URL_SEGMENT[l]).join('|');

/** Lingua corrispondente al primo segmento di un URL (`jp` → `ja`), se valido. */
export function seoLocaleOfSegment(segment: string | undefined | null): SeoLocale | undefined {
  return SEO_LOCALES.find((l) => SEO_URL_SEGMENT[l] === segment);
}

export function isSeoLocale(value: string | undefined | null): value is SeoLocale {
  return !!value && (SEO_LOCALES as readonly string[]).includes(value);
}

/** Il mondo ha pagine in questa lingua URL? (sorgenti sempre, le altre se tradotto). */
export function worldHasSeoLocale(world: Pick<AnimeWorld, 'translatedLocales'>, lang: SeoLocale): boolean {
  return (SOURCE_LOCALES as readonly string[]).includes(lang) || !!world.translatedLocales?.includes(lang);
}

/**
 * Lingua URL corrispondente a una lingua UI: la lingua stessa se ha URL
 * propri (e, se è indicato un mondo, se quel mondo è tradotto), altrimenti la
 * prima della sua catena di fallback che li ha (es/fr/de/ja su un mondo non
 * tradotto → en).
 */
export function seoLocaleFor(ui: SupportedLocale, world?: Pick<AnimeWorld, 'translatedLocales'>): SeoLocale {
  const ok = (l: SupportedLocale): l is SeoLocale => isSeoLocale(l) && (!world || worldHasSeoLocale(world, l));
  const fallbacks: readonly SupportedLocale[] = LOCALE_FALLBACKS[ui];
  if (ok(ui)) return ui;
  for (const l of fallbacks) if (ok(l)) return l;
  return X_DEFAULT_LOCALE;
}

/** Direttive robots. */
export const ROBOTS_INDEX =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
/** Pagine utili agli utenti ma non da indicizzare: i link vanno comunque seguiti. */
export const ROBOTS_NOINDEX = 'noindex, follow';

/**
 * Prefissi riservati a route TECNICHE (future social card, share preview,
 * render video). Non sono mai indicizzabili: robots.txt le esclude, vercel.json
 * aggiunge `X-Robots-Tag: noindex` e la sitemap le ignora.
 */
export const TECHNICAL_PATH_PREFIXES = ['/og/', '/share/', '/social/', '/render/'] as const;

export function isTechnicalPath(path: string): boolean {
  return TECHNICAL_PATH_PREFIXES.some((p) => path === p.slice(0, -1) || path.startsWith(p));
}

/** Voci per pagina nelle directory paginate (luoghi, timeline). */
export const DIRECTORY_PAGE_SIZE = 180;
