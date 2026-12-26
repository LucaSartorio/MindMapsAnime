import { useEffect, useState } from 'react';
import urls from 'virtual:search-index';
import { prepareIndex, type PreparedIndex, type SearchIndexFile } from '@/lib/searchIndex';
import type { SeoLocale } from '@/seo/config';

/**
 * Client dell'indice di ricerca globale. Vive SOLO nel chunk lazy della ricerca: l'indice (asset con hash, un file per
 * lingua) si scarica alla prima apertura (o al pointerenter/focus della lente) e resta in cache per la sessione.
 */
const cache = new Map<SeoLocale, Promise<PreparedIndex>>();

export function loadSearchIndex(lang: SeoLocale): Promise<PreparedIndex> {
  let p = cache.get(lang);
  if (!p) {
    p = fetch(urls[lang])
      .then((r) => {
        if (!r.ok) throw new Error(`search index ${r.status}`);
        return r.json() as Promise<SearchIndexFile>;
      })
      .then(prepareIndex);
    // Un errore non resta in cache: la prossima apertura riprova.
    p.catch(() => cache.delete(lang));
    cache.set(lang, p);
  }
  return p;
}

/** Avvia il download senza aspettare l'esito (prefetch dalla lente). */
export function prefetchSearchIndex(lang: SeoLocale): void {
  loadSearchIndex(lang).catch(() => undefined);
}

interface IndexState {
  lang?: SeoLocale;
  index?: PreparedIndex;
  error?: boolean;
}

export function useSearchIndex(lang: SeoLocale): { index?: PreparedIndex; error: boolean } {
  const [state, setState] = useState<IndexState>({});
  useEffect(() => {
    let live = true;
    loadSearchIndex(lang).then(
      (index) => live && setState({ lang, index }),
      () => live && setState({ lang, error: true }),
    );
    return () => {
      live = false;
    };
  }, [lang]);
  return state.lang === lang ? { index: state.index, error: !!state.error } : { error: false };
}
