import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLocaleStore } from '@/store/useLocaleStore';
import { LOCALE_META } from '@/types/i18n';
import type { ResolvedPage } from '@/seo/metadata';
import { useSeoLang } from '@/seo/useSeoLang';

interface SeoProps {
  /** Pagina già risolta (le pagine di mondo la passano); altrimenti dal pathname. */
  resolved?: ResolvedPage | null;
  /** Forza i metadati 404 (noindex, nessuna canonical). */
  notFound?: boolean;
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
 * è già nell'HTML) e resta fuori dal JavaScript critico. Un caricamento superato da una navigazione successiva
 * viene scartato. Se il chunk non arriva (rete), il `<head>` resta quello della pagina precedente fino alla
 * navigazione successiva, che lo richiede di nuovo: l'HTML servito ai crawler non ne dipende.
 */
export function Seo({ resolved, notFound }: SeoProps) {
  const { pathname } = useLocation();
  const lang = useSeoLang();
  const uiLocale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();

  useEffect(() => {
    let live = true;
    import('@/seo/runtime').then(
      (m) => {
        if (live) m.syncHead({ pathname, lang, uiLocale, htmlLang: LOCALE_META[uiLocale].htmlLang, t, resolved, notFound });
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [pathname, lang, uiLocale, t, resolved, notFound]);

  return null;
}
