/**
 * Accenti di mondo accessibili (UX-01), funzioni pure condivise da:
 * - `scripts/world-accents.ts` (genera `worldAccents.generated.ts`);
 * - `scripts/validate-data.ts` (verifica che il file generato sia allineato ad `AnimeWorld.theme` e alle soglie).
 *
 * L'accento grezzo (`theme.primary`) resta decorativo; testo, controlli e link usano le varianti derivate qui,
 * schiarite (tema scuro) o scurite (tema chiaro) quanto basta a superare le soglie WCAG 2.2 AA su TUTTE le
 * superfici reali del tema. Nessun dato del dataset cambia.
 */

export type Hex = `#${string}`;

/** Superfici reali su cui un accento può comparire (token `page/surface/surface-raised` + sfondi di mondo). */
export const ACCENT_SURFACES = {
  d: ['#0A1018', '#142332', '#1B2D3F', '#070709', '#0C0D11', '#13151B'],
  l: ['#F4F6F8', '#FFFFFF', '#E8F0F3', '#EBF1F4'],
} as const satisfies Record<'d' | 'l', readonly Hex[]>;

/** Verso cui si sposta l'accento finché non è leggibile: bianco sul tema scuro, inchiostro sul chiaro. */
const MIX_TOWARD = { d: '#FFFFFF', l: '#0B1620' } as const;
/** Testo sopra un riempimento d'accento: il primo dei due che raggiunge 4.5:1. */
const ON_CANDIDATES: readonly Hex[] = ['#FFFFFF', '#0A1018'];

export const TEXT_MIN = 4.5;
export const UI_MIN = 3;

export interface AccentSet {
  /** Testo e link (≥ 4.5:1 su ogni superficie del tema). */
  text: Hex;
  /** Bordi, icone, indicatori, focus (≥ 3:1 su ogni superficie del tema). */
  ui: Hex;
  /** Riempimento di pulsanti/badge (≥ 3:1 sulle superfici, così il controllo resta visibile). */
  fill: Hex;
  /** Testo sopra `fill` (≥ 4.5:1). */
  on: Hex;
}

export interface WorldAccent {
  /** `theme.primary` da cui il set è derivato: il validator rifiuta un file non più allineato. */
  src: Hex;
  d: AccentSet;
  l: AccentSet;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export function isHex6(value: string): value is Hex {
  return HEX_RE.test(value);
}

function rgb(hex: Hex): [number, number, number] {
  if (!isHex6(hex)) throw new Error(`colore non valido (atteso #rrggbb): ${hex}`);
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: readonly number[]): Hex {
  return `#${[r, g, b].map((c) => Math.round(c).toString(16).padStart(2, '0')).join('').toUpperCase()}` as Hex;
}

/** Luminanza relativa WCAG 2.x. */
export function luminance(hex: Hex): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: Hex, b: Hex): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function minContrast(color: Hex, surfaces: readonly Hex[]): number {
  return Math.min(...surfaces.map((s) => contrast(color, s)));
}

function mix(a: Hex, b: Hex, t: number): Hex {
  const ca = rgb(a);
  const cb = rgb(b);
  return toHex(ca.map((c, i) => c + (cb[i] - c) * t));
}

/** Primo passo (1%) di miscela verso il bianco/inchiostro che raggiunge `min` su tutte le superfici. */
function reach(primary: Hex, mode: 'd' | 'l', min: number): Hex {
  for (let step = 0; step <= 100; step += 1) {
    const c = mix(primary, MIX_TOWARD[mode], step / 100);
    if (minContrast(c, ACCENT_SURFACES[mode]) >= min) return c;
  }
  throw new Error(`nessuna variante di ${primary} raggiunge ${min}:1 sul tema ${mode}`);
}

function onFor(fill: Hex): Hex | null {
  return ON_CANDIDATES.find((c) => contrast(c, fill) >= TEXT_MIN) ?? null;
}

function deriveSet(primary: Hex, mode: 'd' | 'l'): AccentSet {
  const text = reach(primary, mode, TEXT_MIN);
  const ui = reach(primary, mode, UI_MIN);
  // Il riempimento parte dall'accento UI e si sposta finché uno dei due colori di testo lo legge a 4.5:1.
  let fill = ui;
  for (let step = 0; step <= 100 && !onFor(fill); step += 1) {
    fill = mix(ui, MIX_TOWARD[mode], step / 100);
  }
  const on = onFor(fill);
  if (!on) throw new Error(`nessun testo leggibile su un riempimento derivato da ${primary} (${mode})`);
  return { text, ui, fill, on };
}

export function deriveWorldAccent(primary: string): WorldAccent {
  const src = primary.toUpperCase() as Hex;
  if (!isHex6(src)) throw new Error(`theme.primary non è un #rrggbb: ${primary}`);
  return { src, d: deriveSet(src, 'd'), l: deriveSet(src, 'l') };
}

/** Elenco leggibile delle soglie violate (vuoto = conforme). Usato dal validator, indipendente da `derive*`. */
export function accentViolations(accent: WorldAccent): string[] {
  const out: string[] = [];
  for (const mode of ['d', 'l'] as const) {
    const set = accent[mode];
    const surfaces = ACCENT_SURFACES[mode];
    const checks: [string, number, number][] = [
      ['text', minContrast(set.text, surfaces), TEXT_MIN],
      ['ui', minContrast(set.ui, surfaces), UI_MIN],
      ['fill', minContrast(set.fill, surfaces), UI_MIN],
      ['on/fill', contrast(set.on, set.fill), TEXT_MIN],
    ];
    for (const [name, value, min] of checks) {
      if (value < min) out.push(`${mode}.${name} ${value.toFixed(2)}:1 < ${min}:1`);
    }
  }
  return out;
}

/** `#RRGGBB` → `"r g b"`, il formato delle variabili CSS lette da Tailwind (`rgb(var(--x) / <alpha-value>)`). */
export function hexToTriplet(hex: Hex): string {
  return rgb(hex).join(' ');
}
