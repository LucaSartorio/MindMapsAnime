import { animeWorlds } from '@/data/worlds';
import type { SupportedLocale } from '@/types/i18n';
import { applyWorldTexts, type WorldTextLocale, type WorldTexts } from './types';

const LOADERS: Record<WorldTextLocale, () => Promise<WorldTexts>> = {
  ja: () => import('./ja').then((m) => m.worldTextsJa),
  fr: () => import('./fr').then((m) => m.worldTextsFr),
  de: () => import('./de').then((m) => m.worldTextsDe),
  es: () => import('./es').then((m) => m.worldTextsEs),
};

const loaded = new Map<WorldTextLocale, Promise<void>>();

/**
 * Carica (una volta) i testi del registro mondi di una lingua e li applica. Risolve subito per IT/EN e
 * fuori dal browser, dove `./eager.ts` li ha già applicati tutti (riapplicarli è innocuo).
 */
export function ensureWorldTexts(locale: SupportedLocale): Promise<void> {
  if (locale === 'it' || locale === 'en') return Promise.resolve();
  let pending = loaded.get(locale);
  if (!pending) {
    pending = LOADERS[locale]().then((texts) => applyWorldTexts(animeWorlds, locale, texts));
    pending.catch(() => loaded.delete(locale));
    loaded.set(locale, pending);
  }
  return pending;
}
