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
 * l'originale. Servono alla landing del mondo e al primo paint della rotta /map (`worldMapProgressive`).
 */
const MAP_PREVIEWS = import.meta.glob('../assets/worlds/map-previews/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

/**
 * Larghezza massima delle anteprime nel `srcset` della landing. La 2048 (dove esiste, ≤ 400 KB) è per la mappa
 * interattiva: la sceglie il telefono in verticale (piano a tutta altezza) e, per lo stesso `srcset`, anche uno schermo
 * desktop ad alta densità, dove sostituisce l'avvio con 1280w + raster completo.
 */
const LANDING_MAX_PREVIEW_WIDTH = 1280;

/**
 * Stessa query di `PHONE_PORTRAIT_QUERY` (`mapViewport.ts`) e di `.map-preview-img` in globals.css. Ripetuta qui perché
 * `mapViewport.ts` è importabile solo dal chunk della mappa (un import da MapPage creerebbe un chunk condiviso).
 */
const PHONE_PORTRAIT_SIZES_QUERY = '(max-width: 767.98px) and (orientation: portrait)';
/**
 * Su telefono in verticale il piano riempie l'altezza dell'area mappa (≈ 93 % del viewport: header sticky sopra, la
 * barra inferiore non toglie altezza). 90 % è prudente: meglio un'anteprima un po' più piccola che una più grande.
 */
const PHONE_FILL_HEIGHT_VH = 90;

/** Anteprime `[larghezza px, url]` della mappa `url`, dalla più stretta alla più larga (vuoto se non ne ha). */
function previewCandidates(url: string): [number, string][] {
  const stem = url.slice(url.lastIndexOf('/') + 1).replace(/\.[^.]+$/, '');
  const candidates: [number, string][] = [];
  for (const [path, previewUrl] of Object.entries(MAP_PREVIEWS)) {
    const m = /\/([^/]+)-(\d+)w\.webp$/.exec(path);
    if (m && m[1] === stem) candidates.push([Number(m[2]), previewUrl]);
  }
  return candidates.sort((a, b) => a[0] - b[0]);
}

/** `srcset` dell'anteprima della mappa `url` (originale incluso come candidato più largo), o `undefined`. */
export function worldMapPreviewSrcSet(image: { url: string; width: number }): string | undefined {
  const candidates = previewCandidates(image.url).filter(([w]) => w <= LANDING_MAX_PREVIEW_WIDTH);
  if (!candidates.length) return undefined;
  // The original is the widest candidate (its exact pixel width only matters for the choice above the previews).
  const original = Math.max(image.width, candidates[candidates.length - 1][0] + 1);
  return [...candidates.map(([w, u]) => `${u} ${w}w`), `${image.url} ${original}w`].join(', ');
}

/**
 * Caricamento progressivo della mappa raster (F-10, LCP di /map): il primo fotogramma usa l'anteprima ridotta
 * adatta al viewport (`srcSet` + `sizes`), il raster completo arriva solo quando serve (la mappa interattiva
 * lo carica allo zoom che supera la larghezza dell'anteprima o al primo gesto sulla mappa). Stesse proporzioni
 * del raster: niente CLS. Condiviso da `MapPage` (anteprima statica pre-renderizzata), dal `<link rel="preload">`
 * di `scripts/prerender.ts` e da `WorldMapBackground`: devono usare le STESSE stringhe, così il browser sceglie
 * lo stesso file e lo scarica una volta sola. `undefined` = mondo senza anteprime (o mappa SVG): nessun cambio.
 */
export interface MapRasterPreview {
  /** Solo le anteprime (l'originale NON è un candidato: arriva con l'upgrade). */
  srcSet: string;
  /** Larghezza a schermo del piano inquadrato, in unità viewport (vedi `mapViewport.ts`: piano / 1.18; telefono: altezza piena). */
  sizes: string;
  /** Larghezza in pixel dell'anteprima più grande: oltre, la mappa serve il raster completo. */
  maxWidth: number;
}

export function worldMapProgressive(image: { url: string; width: number; height: number }): MapRasterPreview | undefined {
  const candidates = previewCandidates(image.url);
  // Dimensioni arrotondate come in `worldMapImage`: preload, anteprima statica e mappa interattiva devono
  // produrre la STESSA stringa `sizes` (altrimenti il browser può scegliere due file diversi).
  const width = Math.round(image.width);
  const height = Math.round(image.height);
  if (!candidates.length || !(width > 0) || !(height > 0)) return undefined;
  // Il piano è inquadrato con padding 0.18 (`MAP_FIT_PADDING`): larghezza ≈ min(100vw, 100vh · w/h) / 1.18.
  const vw = 100 / 1.18;
  const vh = (vw * width) / height;
  // Telefono in verticale: larghezza = altezza · proporzione del piano (non limitata dal viewport: il resto è pan).
  const phoneVh = (PHONE_FILL_HEIGHT_VH * width) / height;
  return {
    srcSet: candidates.map(([w, u]) => `${u} ${w}w`).join(', '),
    sizes: `${PHONE_PORTRAIT_SIZES_QUERY} ${phoneVh.toFixed(1)}vh, min(${vw.toFixed(1)}vw, ${vh.toFixed(1)}vh)`,
    maxWidth: candidates[candidates.length - 1][0],
  };
}
