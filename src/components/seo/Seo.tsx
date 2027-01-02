import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLocaleStore } from '@/store/useLocaleStore';
import { LOCALE_META } from '@/types/i18n';
import type { ResolvedPage } from '@/seo/metadata';
import { langFromPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface SeoProps {
  /** Pagina già risolta (le pagine di mondo la passano); altrimenti dal pathname. */
  resolved?: ResolvedPage | null;
  /** Forza i metadati 404 (noindex, nessuna canonical). */
  notFound?: boolean;
}

type Runtime = typeof import('@/seo/runtime');
type SyncInput = Parameters<Runtime['syncHead']>[0];
type SyncRequest = Omit<SyncInput, 'keepSeoTitle'>;

const RETRY_MS = [600, 3000];
let cached: Promise<Runtime> | null = null;
let ticket = 0;
let retryLater: (() => void) | null = null;
let listening = false;
/** Pagina del primo caricamento; '' dopo la prima navigazione interna (anche se poi ci si torna). */
let entryPath: string | null = null;

const loadRuntime = () =>
  (cached ??= import('@/seo/runtime').catch((e) => {
    cached = null; // un import() fallito va richiesto da capo
    throw e;
  }));

function requestSync(request: SyncRequest) {
  const mine = ++ticket;
  entryPath ??= request.pathname;
  if (request.pathname !== entryPath) entryPath = '';
  // Lingua del PATH, non `lang` (lingua dei link: su un mondo non tradotto resta quella dell'interfaccia).
  const urlLang = langFromPath(request.pathname) ?? request.lang;
  const input: SyncInput = { ...request, keepSeoTitle: entryPath !== '' && request.uiLocale === urlLang };
  if (!listening) {
    listening = true;
    window.addEventListener('online', () => retryLater?.());
  }
  const run = async () => {
    retryLater = null;
    for (let i = 0; mine === ticket; i++) {
      let m: Runtime;
      try {
        m = await loadRuntime();
      } catch {
        // Solo il caricamento si ritenta; un errore di `syncHead` risale come prima.
        if (i >= RETRY_MS.length) break;
        await new Promise((r) => setTimeout(r, RETRY_MS[i]));
        continue;
      }
      if (mine === ticket) m.syncHead(input);
      return;
    }
    if (mine === ticket) retryLater = run;
  };
  void run();
}

/**
 * Sincronizza il `<head>` con la pagina corrente durante la navigazione SPA.
 *
 * NON contiene logica SEO propria: i metadati arrivano da `buildPageMeta`
 * (`src/seo/metadata.ts`), la stessa funzione che il pre-rendering usa per
 * scrivere l'HTML statico — quindi title/canonical/hreflang coincidono sempre
 * fra HTML iniziale e DOM renderizzato. Non renderizza nulla.
 *
 * Il runtime (`src/seo/runtime.ts`) è un chunk separato caricato nell'effetto: non serve al primo render (il `<head>`
 * è già nell'HTML) e resta fuori dal JavaScript critico. Se il caricamento fallisce (rete) si riprova con attese
 * crescenti (600 ms, 3 s), poi alla navigazione successiva e al ritorno online. Ogni richiesta prende un ticket: solo
 * l'ultima può scrivere il `<head>`, quindi un caricamento lento, un retry tardivo o uno smontaggio non applicano
 * mai metadati obsoleti. L'HTML servito ai crawler non dipende da questo modulo.
 *
 * Al primo caricamento il `<title>` resta quello SEO dell'HTML (Google legge anche il title dopo il JS, e apre ogni URL
 * come primo caricamento): il titolo breve della scheda (`buildTabTitle`) vale solo dopo una navigazione interna, o
 * quando la lingua dell'interfaccia non è quella dell'URL (mondo non tradotto, servito su `/en`).
 */
export function Seo({ resolved, notFound }: SeoProps) {
  const { pathname } = useLocation();
  const lang = useSeoLang();
  const uiLocale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();

  useEffect(() => {
    requestSync({ pathname, lang, uiLocale, htmlLang: LOCALE_META[uiLocale].htmlLang, t, resolved, notFound });
    return () => {
      ticket++;
      retryLater = null;
    };
  }, [pathname, lang, uiLocale, t, resolved, notFound]);

  return null;
}
