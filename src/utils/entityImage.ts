import { WORLD_LOGO_SIZES } from '../assets/worlds/logos/sizes.generated';
import type { ChakraNature } from '@/types';

export type EntityImageKind =
  | 'character'
  | 'jutsu'
  | 'clan'
  | 'location'
  | 'arc'
  | 'nation'
  | 'event'
  | 'route'
  /** Copertina di un mondo in arrivo: `worldSlug="worlds"`, `id` = slug del mondo. */
  | 'world';

const KIND_FOLDER: Record<EntityImageKind, string> = {
  character: 'characters',
  jutsu: 'jutsu',
  clan: 'clans',
  location: 'locations',
  arc: 'arcs',
  nation: 'nations',
  event: 'events',
  route: 'routes',
  world: 'covers',
};

/**
 * Drop-in images, per QUALSIASI mondo. Per mostrare un'immagine reale
 * (licenziata) di un'entità, aggiungi un file `<entityId>.<ext>` sotto
 * `src/assets/worlds/<slug>/<folder>/`, es.
 * `src/assets/worlds/<slug>/characters/<id>.jpg` o
 * `src/assets/worlds/hunterxhunter/clans/faction-hxh-zoldyck.png`.
 * Viene scoperto a build time e sostituisce il disegno generato al build (`scripts/art/`).
 * Gli id sono prefissati per mondo, quindi non collidono tra anime.
 */
const DROP_IN = import.meta.glob(
  '../assets/worlds/*/{characters,jutsu,clans,locations,arcs,nations,events,routes,covers}/*.{jpg,jpeg,png,webp,avif,svg}',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

export function resolveDropInImage(
  kind: EntityImageKind,
  id: string,
): string | null {
  const folder = `/${KIND_FOLDER[kind]}/`;
  for (const [path, url] of Object.entries(DROP_IN)) {
    if (!path.includes(folder)) continue;
    const file = path.slice(path.lastIndexOf('/') + 1);
    const base = file.slice(0, file.lastIndexOf('.'));
    if (base === id) return url;
  }
  return null;
}

/**
 * Logo del mondo/manga. Aggiungi un file `src/assets/worlds/logos/<slug>.<ext>`
 * (es. `naruto.png`) e verrà mostrato sulla card della homepage al posto del
 * placeholder generato.
 */
const WORLD_LOGOS = import.meta.glob(
  '../assets/worlds/logos/*.{jpg,jpeg,png,webp,avif,svg}',
  { eager: true, query: '?url', import: 'default' },
) as Record<string, string>;

/** Varianti ridotte dei loghi (`scripts/logo-variants.py`): `variants/<slug>-<w>w.webp`. */
const WORLD_LOGO_VARIANTS = import.meta.glob('../assets/worlds/logos/variants/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/**
 * `srcset` del logo: varianti ridotte + originale (con la sua larghezza reale). `undefined` se non ci sono
 * varianti (resta il solo `src`).
 */
export function resolveWorldLogoSrcSet(slug: string): string | undefined {
  const size = WORLD_LOGO_SIZES[slug];
  const original = resolveWorldLogo(slug);
  if (!size || !original) return undefined;
  const entries: [number, string][] = [];
  for (const [path, url] of Object.entries(WORLD_LOGO_VARIANTS)) {
    const m = /\/([^/]+)-(\d+)w\.webp$/.exec(path);
    if (m && m[1] === slug) entries.push([Number(m[2]), url]);
  }
  if (entries.length === 0) return undefined;
  entries.sort((a, b) => a[0] - b[0]);
  entries.push([size[0], original]);
  return entries.map(([w, url]) => `${url} ${w}w`).join(', ');
}

/** Larghezza massima del logo nella card (px CSS) per `sizes`: larghezza massima 86% dell'area interna (card - 56 px). */
export const WORLD_LOGO_SIZES_ATTR = '(min-width: 1024px) 255px, (min-width: 640px) 36vw, calc(86vw - 89px)';

/** Dimensioni intrinseche del logo (da `scripts/world-logo-sizes.ts`), per width/height sull'`<img>`. */
export function resolveWorldLogoSize(slug: string): { width: number; height: number } | null {
  const size = WORLD_LOGO_SIZES[slug];
  return size ? { width: size[0], height: size[1] } : null;
}

export function resolveWorldLogo(slug: string): string | null {
  for (const [path, url] of Object.entries(WORLD_LOGOS)) {
    const file = path.slice(path.lastIndexOf('/') + 1);
    const base = file.slice(0, file.lastIndexOf('.'));
    if (base === slug) return url;
  }
  return null;
}

/* ------------------------------ Palette ------------------------------ */

export const CHAKRA_COLORS: Record<ChakraNature, string> = {
  fire: '#e8633a',
  water: '#3a9ae8',
  earth: '#b08d57',
  lightning: '#e8c84a',
  wind: '#7fce95',
  yin: '#6b5b95',
  yang: '#e8a13a',
  yin_yang: '#b07ac0',
  wood: '#5a9050',
  ice: '#a8d8e8',
  lava: '#d2602a',
  boil: '#d88a8a',
  magnet: '#9a8ab0',
  explosion: '#e85a5a',
  storm: '#5ab0c8',
  dust: '#c8b89a',
  scorch: '#e87a4a',
  crystal: '#b0e0e8',
  dark: '#54546a',
  swift: '#8ad0a0',
  steel: '#9aa0aa',
  shadow: '#4a4a5a',
  sand: '#d4be78',
};
