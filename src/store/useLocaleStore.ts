import { createSnapshotStore } from './snapshotStore';
import i18n, { ensureLocaleResources, persistLocale } from '@/i18n';
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from '@/types/i18n';

/**
 * Store della lingua UI.
 *
 * - Mantiene `locale` in sincrono con `i18next`.
 * - `setLocale` = scelta esplicita dell'utente: carica le risorse se servono
 *   (le lingue non-IT/EN sono chunk lazy) e persiste in localStorage.
 * - `syncLocale` = allineamento alla lingua dell'URL (`/it`, `/en`): NON
 *   persiste, così un link in un'altra lingua non cambia la preferenza salvata.
 * - La lingua iniziale la decide `src/main.tsx` (URL + preferenza salvata)
 *   prima del primo render; il pre-rendering usa `setLocaleNow`.
 */
interface LocaleState {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
  syncLocale: (locale: SupportedLocale) => void;
  availableLocales: readonly SupportedLocale[];
  isLocaleSupported: (locale: string) => locale is SupportedLocale;
}

/** Applica una lingua le cui risorse sono GIÀ caricate (sincrono). */
export function setLocaleNow(locale: SupportedLocale): void {
  if (i18n.language !== locale) void i18n.changeLanguage(locale);
  if (useLocaleStore.getState().locale !== locale) useLocaleStore.setState({ locale });
}

/**
 * Ultime richieste: `latestRequest` decide la lingua mostrata (anche l'allineamento all'URL), `latestChoice` la
 * preferenza salvata (solo le scelte esplicite). Una risposta lenta non sovrascrive una richiesta successiva, e un
 * allineamento all'URL non annulla il salvataggio di una scelta esplicita.
 */
let latestRequest = 0;
let latestChoice = 0;

/**
 * Carica le risorse e poi cambia lingua. Se il chunk non arriva (dopo il nuovo tentativo di
 * `ensureLocaleResources`) resta attiva la lingua precedente, già caricata: mai chiavi al posto dei testi, nessun
 * retry automatico. La scelta successiva dell'utente (o la prossima navigazione verso un URL in quella lingua)
 * riprova. La preferenza si salva solo a caricamento riuscito.
 */
async function applyLocale(locale: SupportedLocale, persist: boolean): Promise<void> {
  const request = ++latestRequest;
  const choice = persist ? ++latestChoice : 0;
  try {
    await ensureLocaleResources(locale);
  } catch {
    return;
  }
  if (persist && choice === latestChoice) persistLocale(locale);
  if (request === latestRequest) setLocaleNow(locale);
}

/**
 * Scelta esplicita di una lingua le cui risorse sono GIÀ caricate (selettore, dopo `ensureLocaleResources`): la
 * applica e la salva subito, nello stesso tick della navigazione verso il prefisso giusto, e invalida le richieste
 * ancora in corso. Con `setLocale` (asincrono) la navigazione poteva arrivare prima della lingua: la nuova pagina
 * `/en` riallineava allora l'interfaccia all'URL e la scelta (ja, de) andava persa.
 */
export function chooseLoadedLocale(locale: SupportedLocale): void {
  ++latestRequest;
  ++latestChoice;
  persistLocale(locale);
  setLocaleNow(locale);
}

// Snapshot SSR = stato corrente: la lingua è impostata prima del primo render
// (pre-rendering e main.tsx), vedi `createSnapshotStore`.
export const useLocaleStore = createSnapshotStore<LocaleState>(() => ({
  locale: DEFAULT_LOCALE,
  availableLocales: SUPPORTED_LOCALES,
  setLocale: (locale) => {
    void applyLocale(locale, true);
  },
  syncLocale: (locale) => {
    void applyLocale(locale, false);
  },
  isLocaleSupported: (locale): locale is SupportedLocale =>
    (SUPPORTED_LOCALES as readonly string[]).includes(locale),
}));

// Mantieni lo store in sync quando i18next cambia lingua per altre vie.
i18n.on('languageChanged', (lng) => {
  if ((SUPPORTED_LOCALES as readonly string[]).includes(lng)) {
    const current = useLocaleStore.getState().locale;
    if (current !== lng) {
      useLocaleStore.setState({ locale: lng as SupportedLocale });
    }
  }
});
