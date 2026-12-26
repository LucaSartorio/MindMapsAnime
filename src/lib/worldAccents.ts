import type { CSSProperties } from 'react';
import { hexToTriplet, type AccentSet } from './accentContrast';
import { WORLD_ACCENTS } from './worldAccents.generated';

const ROLES: readonly (keyof AccentSet)[] = ['text', 'ui', 'fill', 'on'];

/**
 * Variabili CSS dell'accento di un mondo (`--wa-d-*` tema scuro, `--wa-l-*` tema chiaro, triplette RGB) da mettere
 * sull'elemento con `data-world-accent`; `globals.css` sceglie la serie del tema attivo in `--wa-text/ui/fill/on`
 * (classi Tailwind `text-wa-text`, `border-wa-ui`, `bg-wa-fill text-wa-on`). Valori generati al build e verificati
 * da `validate:data`: deterministici, identici tra SSR e client. Mondo sconosciuto → nessuna variabile.
 */
export function worldAccentVars(worldSlug: string): CSSProperties | undefined {
  const accent = WORLD_ACCENTS[worldSlug];
  if (!accent) return undefined;
  const vars: Record<string, string> = {};
  for (const mode of ['d', 'l'] as const) {
    for (const role of ROLES) vars[`--wa-${mode}-${role}`] = hexToTriplet(accent[mode][role]);
  }
  return vars as CSSProperties;
}
