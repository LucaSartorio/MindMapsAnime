import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/types/i18n';
import { ensureWorldTexts } from '@/data/worldTexts/load';

/**
 * Setup i18n per Mappe Interattive.
 *
 * - Lingue: italiano (default), inglese, giapponese, francese, tedesco, spagnolo.
 * - Persistenza: `localStorage` chiave `animeInteractiveMaps.locale`.
 * - Detection: prima localStorage, poi browser language se supportata,
 *   altrimenti default italiano.
 *
 * Aggiungere una lingua = aggiungere il codice in `SUPPORTED_LOCALES`
 * (`src/types/i18n.ts`), il file `resources/<code>.ts` e la voce qui sotto.
 */

export const I18N_STORAGE_KEY = 'animeInteractiveMaps.locale';

function isSupported(value: string): value is SupportedLocale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

function readStoredLocale(): SupportedLocale | null {
  try {
    const raw = localStorage.getItem(I18N_STORAGE_KEY);
    if (!raw) return null;
    if (isSupported(raw)) return raw;
  } catch {
    // localStorage non disponibile (es. SSR)
  }
  return null;
}

/**
 * Prima lingua supportata fra quelle preferite dal browser. Confronta sia il
 * tag completo (`fr-CA`) sia il codice base (`fr`), così ogni variante
 * regionale ricade sulla lingua giusta.
 */
function detectBrowserLocale(): SupportedLocale | null {
  if (typeof navigator === 'undefined') return null;
  const langs = navigator.languages ?? [navigator.language];
  for (const lang of langs) {
    if (!lang) continue;
    const base = lang.toLowerCase().split('-')[0];
    if (isSupported(base)) return base;
  }
  return null;
}

export function initialLocale(): SupportedLocale {
  return readStoredLocale() ?? detectBrowserLocale() ?? DEFAULT_LOCALE;
}

/**
 * Risorse UI: ogni lingua è un chunk separato, caricato da `ensureLocaleResources` prima del primo render
 * (`src/main.tsx`). Il pre-rendering mette in `<head>` un `modulepreload` del chunk della lingua della pagina
 * (`scripts/prerender.ts`, contato da `perf:budget`): chi naviga in una lingua scarica solo quella.
 * Il server (`src/entry-server.tsx`) le carica tutte prima di renderizzare.
 */
type ResourceModule = Record<string, unknown>;
const LAZY_RESOURCES: Record<SupportedLocale, () => Promise<ResourceModule>> = {
  it: () => import('./resources/it').then((m) => m.it),
  en: () => import('./resources/en').then((m) => m.en),
  ja: () => import('./resources/ja').then((m) => m.ja),
  fr: () => import('./resources/fr').then((m) => m.fr),
  de: () => import('./resources/de').then((m) => m.de),
  es: () => import('./resources/es').then((m) => m.es),
};

/** Attesa prima del secondo tentativo: un errore di rete appena avvenuto si ripete se si riprova subito. */
const RETRY_DELAY_MS = 600;
/** Caricamenti in corso: chiamate concorrenti (cambio lingua + allineamento all'URL) condividono la stessa richiesta. */
const inflight = new Map<SupportedLocale, Promise<void>>();

function loadBundle(locale: SupportedLocale): Promise<ResourceModule> {
  const load = LAZY_RESOURCES[locale];
  // Un solo nuovo tentativo, poi l'errore risale al chiamante: nessun retry infinito qui. Un `import()` fallito
  // viene richiesto di nuovo dal browser (specifica HTML, verificato in Chromium dopo 503 e dopo errore di rete).
  return load().catch(
    () => new Promise<ResourceModule>((resolve, reject) => setTimeout(() => load().then(resolve, reject), RETRY_DELAY_MS)),
  );
}

/** Le stringhe UI di `locale` sono già disponibili (nessuna richiesta di rete). */
export function hasLocaleResources(locale: SupportedLocale): boolean {
  return i18n.hasResourceBundle(locale, 'translation');
}

/**
 * Carica (una volta) le risorse UI di una lingua e i testi del registro mondi in quella lingua
 * (`src/data/worldTexts/`). Rifiuta se le risorse UI non arrivano (dopo un nuovo tentativo): il chiamante tiene la
 * lingua precedente (`useLocaleStore`) o l'HTML pre-renderizzato (`src/main.tsx`), mai le chiavi al posto dei testi.
 * Dopo un errore la chiamata successiva riprova da capo.
 */
export async function ensureLocaleResources(locale: SupportedLocale): Promise<void> {
  const worldTexts = ensureWorldTexts(locale);
  if (!hasLocaleResources(locale)) {
    let pending = inflight.get(locale);
    if (!pending) {
      pending = loadBundle(locale)
        .then((bundle) => {
          i18n.addResourceBundle(locale, 'translation', bundle, true, true);
        })
        .finally(() => inflight.delete(locale));
      inflight.set(locale, pending);
    }
    await pending;
  }
  // Testi del registro non bloccanti: se il chunk non arriva, `getLocalizedText` ricade su EN.
  await worldTexts.catch(() => undefined);
}

void i18n.use(initReactI18next).init({
  resources: {},
  // La lingua reale viene impostata in `src/main.tsx` dopo aver caricato le
  // risorse e allineato la lingua all'URL; nessun testo viene renderizzato prima.
  lng: DEFAULT_LOCALE,
  partialBundledLanguages: true,
  fallbackLng: DEFAULT_LOCALE,
  supportedLngs: SUPPORTED_LOCALES,
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
});

export function persistLocale(locale: SupportedLocale): void {
  try {
    localStorage.setItem(I18N_STORAGE_KEY, locale);
  } catch {
    // ignore
  }
}

export default i18n;
