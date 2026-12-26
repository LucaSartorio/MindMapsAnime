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

/**
 * Scrim V15 (stile inline: valori una tantum, fuori dal CSS bloccante). Fino a lg (tablet in verticale compreso): testo
 * in basso → gradiente dal basso. Da lg: testo a sinistra → gradiente da sinistra + base scura. A 768 px il layout da
 * sinistra copriva quasi tutta la larghezza, oltre la parte scura del velo: misurato 2,7:1 sugli artwork reali.
 */
export const SCRIM_MOBILE =
  'linear-gradient(0deg, rgb(var(--c-page) / 0.98) 0%, rgb(var(--c-page) / 0.9) 45%, rgb(var(--c-page) / 0.8) 80%, rgb(var(--c-page) / 0.4) 100%)';
export const SCRIM_DESKTOP =
  'linear-gradient(90deg, rgb(var(--c-page) / 0.96) 0%, rgb(var(--c-page) / 0.86) 28%, rgb(var(--c-page) / 0.35) 65%, rgb(var(--c-page) / 0.08) 100%), linear-gradient(0deg, rgb(var(--c-page)) 0%, transparent 45%)';
