import type { TFunction } from 'i18next';
import { getLoadedWorldDataset } from '@/data/registry';
import type { SupportedLocale } from '@/types/i18n';
import { buildPageMeta, notFoundMeta, resolveSeoPath, type ResolvedPage } from './metadata';
import { applyHead } from './head';
import { buildTabTitle } from './tabTitle';
import type { SeoLocale } from './config';

/**
 * Runtime client del `<head>` (chunk separato, caricato da `<Seo>` con `import()` dopo l'idratazione): tiene
 * `buildPageMeta`, gli indici di traduzione e i builder di testo fuori dall'entry. Stessa logica di prima, spostata:
 * l'HTML pre-renderizzato ha già il suo `<head>`, qui si aggiorna solo durante la navigazione SPA.
 */
export interface SeoSyncInput {
  pathname: string;
  lang: SeoLocale;
  uiLocale: SupportedLocale;
  htmlLang: string;
  t: TFunction;
  resolved?: ResolvedPage | null;
  notFound?: boolean;
  /** Primo caricamento nella lingua dell'URL: resta il title SEO dell'HTML, niente titolo breve (vedi `<Seo>`). */
  keepSeoTitle: boolean;
}

export function syncHead({ pathname, lang, uiLocale, htmlLang, t, resolved, notFound, keepSeoTitle }: SeoSyncInput): void {
  const page = notFound ? null : resolved === undefined ? resolveSeoPath(pathname, getLoadedWorldDataset) : resolved;
  const meta = page ? buildPageMeta(page) : notFoundMeta(lang);
  // Titolo della scheda del browser: breve, per sezione, nella lingua UI.
  const tabTitle = page && !keepSeoTitle ? buildTabTitle(page, uiLocale, t) : null;
  // `lang` dell'<html>: la lingua in cui l'utente legge l'interfaccia.
  applyHead(meta, htmlLang, tabTitle);
}
