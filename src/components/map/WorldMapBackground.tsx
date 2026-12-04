import { useState } from 'react';
import type { MapLevel, WorldDataset } from '@/types';
import type { MapViewImage } from '@/seo/images';

interface WorldMapBackgroundProps {
  level: MapLevel;
  dataset: WorldDataset;
  /**
   * `mapViewImage` from `@/seo/images`, passed down by `MapPage` (type-only import here: importing the module would
   * split it into a shared chunk requested by every world page). Absent → the original only, as before.
   */
  mapViewImage?: MapViewImage;
}

/**
 * Sfondo della mappa.
 *
 * 1. Map level con asset `url` (es. world map PNG di riferimento) → <img>.
 *    Se esistono anteprime ridotte (`mapViewImage`), l'anteprima resta sotto
 *    finché il raster completo non è caricato. Se l'immagine non è ancora stata copiata nel repo, `onError` mostra
 *    uno stato neutro (niente icona rotta).
 * 2. Sotto-mappa senza immagine → placeholder generico di sotto-mappa.
 * 3. Fallback → placeholder generico.
 *
 * Tutti i mondi disponibili hanno un'immagine per ogni livello: dove l'opera
 * non offre una mappa utilizzabile, è un SVG originale generato da
 * `scripts/mapgen/` (o `scripts/bleach-maps.py`). I placeholder restano per i
 * mondi futuri finché non ricevono le loro mappe.
 */
export function WorldMapBackground({ level, dataset, mapViewImage }: WorldMapBackgroundProps) {
  const asset = level.backgroundAssetId
    ? dataset.assets.find((a) => a.id === level.backgroundAssetId)
    : undefined;

  const [imgFailed, setImgFailed] = useState(false);
  // F-10: the full raster (up to 1 MB) is needed only for zoom. Until it has loaded, the same viewport-sized preview
  // painted by the static page (`mapViewImage`, already in the cache: same srcSet/sizes → same candidate) stays
  // underneath, so the map is never blank and the LCP is the preview. Keyed on the URL: a sub-map starts over.
  const preview = asset?.url && mapViewImage ? mapViewImage({ url: asset.url, width: level.width }) : undefined;
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const fullReady = !preview || loadedUrl === asset?.url;
  // Chrome down-weights an LCP image whose natural PIXEL area is smaller than its LAYOUT box ("upscaled"). Here the
  // layout box is the map plane (e.g. 1500×1057) and React Flow shrinks it only with a transform, so a 1280-px preview
  // counted ×0.73 and the full raster, arriving seconds later in the same rectangle, became a new, later LCP
  // (Black Clover, applied throttling: 5.4 → 10.9 s). The preview is therefore laid out at `k` × the plane (no larger
  // than its smallest candidate) and scaled back with a transform: same pixels on screen, no "upscaled" penalty.
  // Sub-pixel rounding can still leave the preview a few px² smaller than the full raster (35 px² of 86 000 on Black
  // Clover mobile), enough for the full raster to be reported again. LCP order: static preview (bleed 0.2 % per side,
  // `MapPage`) > this preview layer (PREVIEW_BLEED) > full raster (exact plane, pins unchanged); margins ≈ 10× the
  // rounding.
  const previewScale = preview ? Math.min(1, (0.98 * smallestCandidate(preview.srcSet)) / level.width) : 1;
  const bleed = 1 + 2 * PREVIEW_BLEED;

  if (asset?.url && !imgFailed) {
    const url = asset.url;
    const cls = 'absolute inset-0 h-full w-full object-contain select-none pointer-events-none';
    return (
      <>
        {!fullReady && preview && (
          <img
            src={url}
            srcSet={preview.srcSet}
            sizes={preview.sizes}
            alt=""
            aria-hidden
            data-map-image="preview"
            loading="eager"
            decoding="async"
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            className="absolute left-0 top-0 max-w-none object-contain select-none pointer-events-none"
            style={{
              width: level.width * previewScale,
              height: level.height * previewScale,
              transform: `translate(${-PREVIEW_BLEED * level.width}px, ${-PREVIEW_BLEED * level.height}px) scale(${bleed / previewScale})`,
              transformOrigin: '0 0',
            }}
            draggable={false}
          />
        )}
        <img
          src={url}
          alt={`Map · ${level.name}`}
          data-map-image="full"
          // Without a preview this is the LCP element of /map: no lazy-load, high priority (same URL as the
          // preload of the static HTML). With a preview it loads at the default priority, hidden until complete.
          loading="eager"
          decoding="async"
          {...(preview ? {} : ({ fetchpriority: 'high' } as Record<string, string>))}
          className={cls}
          style={fullReady ? undefined : { opacity: 0 }}
          draggable={false}
          // Swap only once decoded: removing the preview before the 4096-px raster is decoded would flash a blank map.
          onLoad={(e) => {
            const img = e.currentTarget;
            void img
              .decode()
              .catch(() => undefined)
              .then(() => setLoadedUrl(url));
          }}
          onError={() => setImgFailed(true)}
        />
      </>
    );
  }

  // Immagine attesa ma non presente → stato neutro con istruzioni
  if (asset?.url && imgFailed) {
    return <MissingImagePlaceholder level={level} url={asset.url} />;
  }

  if (level.parentLevelId) {
    return <VillageSubmapPlaceholder level={level} />;
  }
  return <GenericPlaceholder level={level} />;
}

/** Bleed of the transient preview layer past the map plane, per side, as a fraction of the plane (see above). */
const PREVIEW_BLEED = 0.001;

/** Width of the narrowest `<url> <n>w` candidate of a srcset. */
function smallestCandidate(srcSet: string): number {
  const widths = [...srcSet.matchAll(/\s(\d+)w(?:,|$)/g)].map((m) => Number(m[1]));
  return widths.length ? Math.min(...widths) : Infinity;
}

function MissingImagePlaceholder({
  level,
  url,
}: {
  level: MapLevel;
  url: string;
}) {
  return (
    <svg
      viewBox={`0 0 ${level.width} ${level.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <radialGradient id="missing-bg" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#13151b" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
      </defs>
      <rect width={level.width} height={level.height} fill="url(#missing-bg)" />
      <rect
        x="30"
        y="30"
        width={level.width - 60}
        height={level.height - 60}
        rx="24"
        fill="none"
        stroke="rgba(212,190,120,0.2)"
        strokeWidth="1.5"
        strokeDasharray="8 10"
      />
      <text
        x={level.width / 2}
        y={level.height / 2 - 14}
        textAnchor="middle"
        fontSize="26"
        fontFamily="Cinzel, serif"
        fill="rgba(255,255,255,0.45)"
      >
        {level.name}
      </text>
      <text
        x={level.width / 2}
        y={level.height / 2 + 22}
        textAnchor="middle"
        fontSize="15"
        fontFamily="JetBrains Mono, monospace"
        fill="rgba(255,255,255,0.32)"
      >
        map image not found · copy: {url}
      </text>
    </svg>
  );
}

function GenericPlaceholder({ level }: { level: MapLevel }) {
  return (
    <svg
      viewBox={`0 0 ${level.width} ${level.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <radialGradient id="bg-radial" cx="50%" cy="50%" r="65%">
          <stop offset="0%" stopColor="#13151b" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
      </defs>
      <rect width={level.width} height={level.height} fill="url(#bg-radial)" />
    </svg>
  );
}

function VillageSubmapPlaceholder({ level }: { level: MapLevel }) {
  return (
    <svg
      viewBox={`0 0 ${level.width} ${level.height}`}
      preserveAspectRatio="xMidYMid meet"
      className="absolute inset-0 h-full w-full"
      aria-hidden
    >
      <defs>
        <radialGradient id={`vbg-${level.id}`} cx="50%" cy="45%" r="70%">
          <stop offset="0%" stopColor="#161a22" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
        <pattern
          id={`vgrid-${level.id}`}
          width="56"
          height="56"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M56 0 H0 V56"
            fill="none"
            stroke="rgba(255,255,255,0.04)"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width={level.width} height={level.height} fill={`url(#vbg-${level.id})`} />
      <rect width={level.width} height={level.height} fill={`url(#vgrid-${level.id})`} />
      {/* Cinta muraria stilizzata */}
      <ellipse
        cx={level.width / 2}
        cy={level.height / 2}
        rx={level.width / 2 - 60}
        ry={level.height / 2 - 50}
        fill="rgba(180,140,80,0.05)"
        stroke="rgba(212,190,120,0.35)"
        strokeWidth="2"
        strokeDasharray="10 8"
      />
      <text
        x="40"
        y={level.height - 26}
        fill="rgba(255,255,255,0.3)"
        fontSize="14"
        fontFamily="JetBrains Mono, monospace"
      >
        ※ {level.name} · schema concettuale · posizioni indicative
      </text>
    </svg>
  );
}
