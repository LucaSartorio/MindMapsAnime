import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

/**
 * Simbolo AniMapVerse «Sigillo kira» (viewBox 40×40), condiviso da `TopNav` e dal centro del Multiverso.
 * Rosa dei venti disegnata come scintilla anime (raggi concavi, facce in due toni) dentro un quadrante di linee
 * d'impatto manga; mondo in orbita in ciano; centro forato col colore della barra. Solo forme: nessun testo né
 * `id` (più istanze nella stessa pagina non collidono); i colori sono i token del tema, via `style` per non
 * generare classi nuove nel CSS.
 */
const C_BRAND: CSSProperties = { fill: 'rgb(var(--c-brand))' };
const C_BRAND_SHADE: CSSProperties = { fill: 'rgb(var(--c-brand))', opacity: 0.45 };
const C_LINES: CSSProperties = { stroke: 'rgb(var(--c-brand))' };
const C_HOLE: CSSProperties = { fill: 'rgb(var(--c-nav))' };
const C_WORLD: CSSProperties = { fill: 'rgb(var(--c-interactive))' };

/** Linee d'impatto del quadrante: 12 raggi (i 4 cardinali restano alle punte della stella), lunghezze alternate. */
const FOCUS_LINES =
  'M25.43 6.88L26.89 3.37M30.89 9.11L32.73 7.27M33.12 14.57L36.63 13.11M33.12 25.43L36.63 26.89M30.89 30.89' +
  'L32.73 32.73M25.43 33.12L26.89 36.63M14.57 33.12L13.11 36.63M9.11 30.89L7.27 32.73M6.88 25.43L3.37 26.89' +
  'M6.88 14.57L3.37 13.11M9.11 9.11L7.27 7.27M14.57 6.88L13.11 3.37';

/** Forme del simbolo, da usare dentro un `<svg viewBox="0 0 40 40">` o un `<g>` già scalato. */
export function BrandMarkShapes() {
  return (
    <>
      <path d={FOCUS_LINES} style={C_LINES} fill="none" strokeWidth={1.1} strokeLinecap="round" />
      <path d="M20 2Q21.3 18.7 34 20L20 20ZM6 20Q18.7 21.3 20 38L20 20Z" style={C_BRAND} />
      <path d="M34 20Q21.3 21.3 20 38L20 20ZM6 20Q18.7 18.7 20 2L20 20Z" style={C_BRAND_SHADE} />
      <circle cx="20" cy="20" r="2.2" style={C_HOLE} />
      <circle cx="32.7" cy="7.3" r="2.2" style={C_WORLD} />
    </>
  );
}

/** Parentesi giapponesi 「 」 della scritta, in oro (tratti, nessun font CJK richiesto). */
export function BrandBracket({ side, className }: { side: 'open' | 'close'; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 7 18" width={7} height={18} fill="none" className={cn('shrink-0', className)}>
      <path
        d={side === 'open' ? 'M6.3 1.5H1.5V11' : 'M.7 7H5.5V16.5'}
        style={C_LINES}
        strokeWidth={1.4}
        strokeLinecap="square"
      />
    </svg>
  );
}
