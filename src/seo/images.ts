import type { WorldDataset } from '@/types';

/**
 * Immagine della mappa principale di un mondo (se il livello ha un asset con
 * `url`), con dimensioni intrinseche note: serve all'anteprima della landing,
 * all'anteprima statica della rotta /map (candidata LCP, precaricata dal
 * pre-rendering) e alle dimensioni esplicite anti-CLS.
 */
export function worldMapImage(
  dataset: WorldDataset,
): { url: string; width: number; height: number } | undefined {
  const levelId = dataset.world.defaultMapLevelId ?? dataset.mapLevels[0]?.id;
  const level = dataset.mapLevels.find((l) => l.id === levelId);
  if (!level?.backgroundAssetId) return undefined;
  const asset = dataset.assets.find((a) => a.id === level.backgroundAssetId);
  if (!asset?.url) return undefined;
  return { url: asset.url, width: Math.round(level.width), height: Math.round(level.height) };
}

/**
 * Anteprime ridotte delle mappe raster (PERF-07), generate da `python3 scripts/map-previews.py` in
 * `src/assets/worlds/map-previews/<stem>-<w>w.webp` e trovate qui per nome: un mondo senza anteprima usa
 * l'originale. Landing del mondo (anteprima) e primo fotogramma di /map (`mapViewImage`); lo zoom di /map usa sempre
 * il raster completo.
 */
const MAP_PREVIEWS = import.meta.glob('../assets/worlds/map-previews/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/** `srcset` dell'anteprima della mappa `url` (originale incluso come candidato più largo), o `undefined`. */
export function worldMapPreviewSrcSet(image: { url: string; width: number }): string | undefined {
  const stem = image.url.slice(image.url.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
  const candidates: [number, string][] = [];
  for (const [path, url] of Object.entries(MAP_PREVIEWS)) {
    const m = /\/([^/]+)-(\d+)w\.webp$/.exec(path);
    if (m && m[1] === stem) candidates.push([Number(m[2]), url]);
  }
  if (!candidates.length) return undefined;
  candidates.sort((a, b) => a[0] - b[0]);
  // The original is the widest candidate (its exact pixel width only matters for the choice above the previews).
  const original = Math.max(image.width, candidates[candidates.length - 1][0] + 1);
  return [...candidates.map(([w, url]) => `${url} ${w}w`), `${image.url} ${original}w`].join(', ');
}

/**
 * Initial view of the map on `/map` (F-10): the image candidates for the first paint, sized to the viewport.
 *
 * The prerendered static preview (`MapPage`), its `<link rel="preload">` (`scripts/prerender.ts`) and the preview
 * layer of the React Flow background (`WorldMapBackground`) use EXACTLY these `srcSet`/`sizes`, so the browser picks
 * the same candidate three times and downloads it once. The full-resolution raster (needed for zoom) loads after
 * hydration, behind that preview, and replaces it only once it has loaded: the map is never blank and zoom keeps full
 * quality. `undefined` = the map has no previews (SVG maps, small rasters): the original is used as before.
 *
 * `sizes` is an upper bound of the CSS width of the map in its first view: the map plane is fitted in the frame with
 * padding 0.18 (→ at most 100vw / 1.18 ≈ 85vw), but never below the minimum zoom 0.2 (→ `0.2 × plane width` px, the
 * size on narrow phones). Same constants as `src/lib/mapViewport.ts` and `.map-preview-img` in globals.css (not
 * imported: that module must stay in the map chunk); an over-estimate only picks a larger candidate.
 */
export type MapViewImage = typeof mapViewImage;

export function mapViewImage(image: {
  url: string;
  width: number;
}): { srcSet: string; sizes: string } | undefined {
  const srcSet = worldMapPreviewSrcSet(image);
  if (!srcSet) return undefined;
  const minWidth = Math.round(image.width * 0.2);
  const breakpoint = Math.ceil(minWidth * 1.18);
  return { srcSet, sizes: `(max-width: ${breakpoint}px) ${minWidth}px, 85vw` };
}
