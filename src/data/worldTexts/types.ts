import type { AnimeWorld } from '@/types';
import type { LocalizedTextOptional, SupportedLocale } from '@/types/i18n';

/** Campi testuali del registro mondi divisi per lingua (IT/EN in `src/data/worlds.ts`, il resto qui). */
export type WorldTextField = 'title' | 'subtitle' | 'description';

/** Testi di una lingua: `slug` del mondo → campo → testo. */
export type WorldTexts = Record<string, Partial<Record<WorldTextField, string>>>;

/** Lingue i cui testi del registro mondi stanno in `src/data/worldTexts/<lang>.ts`. */
export type WorldTextLocale = Exclude<SupportedLocale, 'it' | 'en'>;

const FIELDS: WorldTextField[] = ['title', 'subtitle', 'description'];

/**
 * Aggiunge (idempotente) i testi di una lingua ai `Localizable` dei mondi. Muta il registro: tutti i lettori
 * (`getLocalizedText`) vedono la lingua senza cambiare nulla, e prima che arrivi ricadono su EN/IT.
 */
export function applyWorldTexts(worlds: AnimeWorld[], locale: WorldTextLocale, texts: WorldTexts): void {
  for (const world of worlds) {
    const entry = texts[world.slug];
    if (!entry) continue;
    for (const field of FIELDS) {
      const value = entry[field];
      const target = world[field];
      if (value && target && typeof target === 'object') (target as LocalizedTextOptional)[locale] = value;
    }
  }
}
