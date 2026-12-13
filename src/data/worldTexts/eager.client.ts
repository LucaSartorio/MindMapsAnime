import type { WorldTextLocale, WorldTexts } from './types';

/**
 * Sostituto client di `./eager.ts` (alias in `vite.config.ts`): nel browser nessuna lingua extra è nel
 * bundle iniziale; ognuna arriva col chunk della lingua (`ensureWorldTexts`).
 */
export const EAGER_WORLD_TEXTS: Partial<Record<WorldTextLocale, WorldTexts>> = {};
