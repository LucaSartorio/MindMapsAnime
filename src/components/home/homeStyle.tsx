/**
 * Pezzi di stile condivisi dalla home V15. Valori una tantum (filtri, gradienti) come `style` inline e trattini come
 * elementi reali: il CSS bloccante (budget 13 KiB brotli, `scripts/perf-budget.mjs`) resta fatto solo di utility
 * riusate. Gli attributi `style` sono ammessi dalla CSP (`style-src 'unsafe-inline'`).
 */
import type { CSSProperties } from 'react';

/** Leggibilità dei loghi su fondo scuro senza regole per mondo: contorno chiaro sottile + alone + ombra. */
export const LOGO_LEGIBILITY: CSSProperties = {
  filter:
    'drop-shadow(0 0 1px rgb(255 255 255 / 0.9)) drop-shadow(0 0 8px rgb(255 255 255 / 0.35)) drop-shadow(0 2px 10px rgb(0 0 0 / 0.6))',
};

/** Trattino decorativo degli eyebrow (V15). */
export function Dash({ className = 'w-6' }: { className?: string }) {
  return <span aria-hidden className={`h-px shrink-0 bg-current ${className}`} />;
}
