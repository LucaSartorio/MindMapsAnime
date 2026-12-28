import { deriveWorldAccent } from '@/lib/accentContrast';

/**
 * Brand tokens of the videos = the DARK theme of the AniMapVerse V15 design system
 * (`--c-*` in `src/styles/globals.css`, docs/redesign-v15/DESIGN-SYSTEM.md). Fixed values: a
 * video has no CSS variables; `social:validate` fails if they drift from the site's tokens.
 *
 *   brand        gold: kickers, route, pins, progress, CTA
 *   interactive  cyan: only what is "live" now (active pin, head of the route), as on the site
 *   ink-*        navy neutrals, darkest → lightest (950 page · 900 nav · 800 surface · 700 raised ·
 *                600 line · 200 muted text · 100 text; 500–300 are steps in between)
 */
export const COLORS = {
  ink950: '#0a1018',
  ink900: '#0b141f',
  ink800: '#142332',
  ink700: '#1b2d3f',
  ink600: '#263747',
  ink500: '#3d5368',
  ink400: '#607890',
  ink300: '#8ea1b4',
  ink200: '#a6b5c5',
  ink100: '#f1f5f9',
  white: '#ffffff',
  brand: '#e9c58f',
  /** Text on a gold fill (white on gold is unreadable). */
  onBrand: '#0a1018',
  interactive: '#83e5ed',
} as const;

/** Visual identity of a render, written in its manifest. Bump it when mark or palette change. */
export const BRANDING_VERSION = 'v15';

/**
 * The «Sigillo kira» mark on a transparent background, generated from the official shapes by
 * `node scripts/brand-icons.mjs --only social`. `icon-512.png` (the mark of the videos rendered
 * before V15) stays in `public/` for reference and must not be used by new renders.
 */
export const SOCIAL_MARK_ASSET = 'social-mark-512.png';
/** Brand files every render needs (staged next to the bundle through `publicAssets`). */
export const BRAND_ASSETS: readonly string[] = [SOCIAL_MARK_ASSET];

/** `#rrggbb` + opacity. */
export function alpha(hex: string, opacity: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${opacity})`;
}

/** A world's raw accent is decorative; as TEXT it uses the site's own AA-derived variant (dark theme). */
export const accentText = (accent: string): string => (/^#[0-9a-f]{6}$/i.test(accent) ? deriveWorldAccent(accent).d.text : accent);

export const FONTS = {
  display: '"Cinzel", Georgia, serif',
  sans: '"Inter", system-ui, sans-serif',
  mono: '"JetBrains Mono", monospace',
} as const;

/** Safe area for vertical platforms: their UI covers the top/bottom edges and the right rail. */
export const SAFE = { top: 150, bottom: 300, side: 72 } as const;
