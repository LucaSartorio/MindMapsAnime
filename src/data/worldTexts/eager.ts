import type { WorldTextLocale, WorldTexts } from './types';
import { worldTextsDe } from './de';
import { worldTextsEs } from './es';
import { worldTextsFr } from './fr';
import { worldTextsJa } from './ja';

/**
 * Tutte le lingue extra del registro mondi, applicate subito da `src/data/worlds.ts`: così Node, SSR,
 * prerender, script e social engine vedono il registro completo come prima.
 *
 * Nel bundle **client** (dev e build) `vite.config.ts` sostituisce questo modulo con `./eager.client.ts`
 * (vuoto): lì ogni lingua arriva col proprio chunk (`ensureWorldTexts`, chiamata da `ensureLocaleResources`)
 * e il bundle iniziale porta solo IT/EN.
 */
export const EAGER_WORLD_TEXTS: Partial<Record<WorldTextLocale, WorldTexts>> = {
  ja: worldTextsJa,
  fr: worldTextsFr,
  de: worldTextsDe,
  es: worldTextsEs,
};
