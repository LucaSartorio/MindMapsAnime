import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@xyflow/react';
import type { MapLevel, WorldDataset } from '@/types';
import { worldMapProgressive } from '@/seo/images';
import { isPhonePortrait } from '@/lib/mapViewport';

/**
 * Quanto si può ingrandire l'anteprima (rispetto al DPR considerato) prima di scaricare il raster completo.
 * Telefono in verticale: fino a 1.75× la mappa illustrata resta leggibile (verificato a schermo su DPR 3; pin ed
 * etichette sono vettoriali sopra) e la vista iniziale non paga 0.7-1 MB, che diventava il candidato LCP finale.
 * Altrove (desktop, tablet, orizzontale) si guarda più da vicino: al massimo 1.5× (copre il retina 1440×900 con la
 * 2048w e i monitor 2560×1440 a DPR 1 con la 1280w, che prima restavano sull'anteprima per via di `naturalWidth`),
 * oltre il raster completo parte subito. Al primo gesto il completo arriva comunque (priorità bassa).
 */
const PHONE_MAX_UPSCALE = 1.75;
const OTHER_MAX_UPSCALE = 1.5;
/** DPR massimo considerato per questa decisione: a 3× i pixel in più non si vedono su un'illustrazione. */
const DECISION_MAX_DPR = 2;

/**
 * Larghezza in pixel REALI del file che il browser ha scelto dal `srcset`. `naturalWidth` non va bene: con i
 * descrittori `w` + `sizes` vale larghezza-file / densità (in pixel CSS, es. 1481 per un file da 2048), e
 * sottostimerebbe l'anteprima facendo scaricare subito il raster completo.
 */
function chosenPreviewWidth(img: HTMLImageElement, srcSet: string | undefined, fallback: number): number {
  for (const entry of (srcSet ?? '').split(',')) {
    const [href, desc] = entry.trim().split(/\s+/);
    if (href && desc?.endsWith('w') && new URL(href, document.baseURI).href === img.currentSrc) return parseInt(desc, 10) || fallback;
  }
  return img.naturalWidth || fallback;
}

interface WorldMapBackgroundProps {
  level: MapLevel;
  dataset: WorldDataset;
}

/**
 * Sfondo della mappa.
 *
 * 1. Map level con asset `url` (es. world map PNG di riferimento) → <img>.
 *    Se l'immagine non è ancora stata copiata nel repo, `onError` mostra
 *    uno stato neutro (niente icona rotta).
 * 2. Sotto-mappa senza immagine → placeholder generico di sotto-mappa.
 * 3. Fallback → placeholder generico.
 *
 * Tutti i mondi disponibili hanno un'immagine per ogni livello: dove l'opera
 * non offre una mappa utilizzabile, è un SVG originale generato da
 * `scripts/mapgen/` (o `scripts/bleach-maps.py`). I placeholder restano per i
 * mondi futuri finché non ricevono le loro mappe.
 */
export function WorldMapBackground({ level, dataset }: WorldMapBackgroundProps) {
  const asset = level.backgroundAssetId
    ? dataset.assets.find((a) => a.id === level.backgroundAssetId)
    : undefined;

  if (asset?.url) {
    return <RasterBackground key={asset.url} level={level} url={asset.url} />;
  }

  if (level.parentLevelId) {
    return <VillageSubmapPlaceholder level={level} />;
  }
  return <GenericPlaceholder level={level} />;
}

/**
 * Mappa raster con caricamento progressivo (F-10, LCP di /map). Se esistono anteprime ridotte
 * (`worldMapProgressive`) il primo fotogramma usa quella adatta al viewport — la stessa dell'anteprima
 * statica pre-renderizzata (stesse stringhe `srcset`/`sizes`: il browser sceglie lo stesso file, una sola
 * richiesta) — e il raster completo sostituisce l'anteprima quando serve:
 *  - lo zoom richiede molti più pixel di quelli dell'anteprima (`zoom · larghezza piano · min(DPR, 2) >
 *    k · larghezza anteprima`, k = 1.75 su telefono in verticale, 1.5 altrove: la vista iniziale su telefono e sul
 *    retina comune resta sull'anteprima);
 *  - oppure al primo gesto sulla mappa (puntatore, rotella, tastiera), l'indizio più forte di uno zoom
 *    imminente: il raster è già pronto quando serve, ma chi guarda soltanto non lo scarica.
 * Lo scambio avviene a immagine scaricata e decodificata (nessun lampeggio) sullo stesso elemento <img>: stessa
 * posizione, nessun nuovo candidato LCP. Niente anteprime (mondi senza `map-previews`, mappe SVG) → <img>
 * identica a prima. Coordinate, pin e clustering non dipendono dal raster: il piano è `level.width/height`.
 */
function RasterBackground({ level, url }: { level: MapLevel; url: string }) {
  const progressive = useMemo(
    () => worldMapProgressive({ url, width: level.width, height: level.height }),
    [url, level.width, level.height],
  );
  const [imgFailed, setImgFailed] = useState(false);
  const [full, setFull] = useState(!progressive);
  // Il raster completo non si è caricato/decodificato: si resta sull'anteprima (meglio sfocata che nessuna mappa).
  const [fullFailed, setFullFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  const [intent, setIntent] = useState(false);
  // Larghezza dell'anteprima davvero scelta dal browser (dipende da viewport e DPR): finché non è caricata,
  // la più grande del srcset (prudente: non scarica il raster prima del bisogno).
  const [previewWidth, setPreviewWidth] = useState(progressive?.maxWidth ?? 0);
  // Booleano: il componente si ri-renderizza solo quando lo zoom attraversa la soglia. Solo a `panZoom`
  // pronto: prima lo store ha il trasform di partenza (zoom 1), non la vista inquadrata, e farebbe
  // scaricare subito il raster completo. Copre anche gli zoom programmatici (ricerca, pannelli, fitBounds).
  // Componente solo-client (canvas lazy): matchMedia all'avvio è sicuro; una rotazione successiva non lo ricalcola.
  const maxUpscale = useMemo(() => (isPhonePortrait() ? PHONE_MAX_UPSCALE : OTHER_MAX_UPSCALE), []);
  const needsFull = useStore((s) =>
    progressive && s.panZoom
      ? s.transform[2] *
          level.width *
          Math.min(typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1, DECISION_MAX_DPR) >
        previewWidth * maxUpscale
      : false,
  );
  const wantFull = needsFull || intent;

  useEffect(() => {
    if (full || !progressive || intent) return;
    const root = imgRef.current?.closest('.react-flow');
    if (!root) return;
    const onIntent = () => setIntent(true);
    const opts = { once: true, passive: true } as const;
    const events = ['pointerdown', 'wheel', 'keydown'] as const;
    for (const e of events) root.addEventListener(e, onIntent, opts);
    return () => {
      for (const e of events) root.removeEventListener(e, onIntent);
    };
  }, [full, progressive, intent]);

  useEffect(() => {
    if (full || fullFailed || !wantFull) return;
    let cancelled = false;
    const probe = new Image();
    // Solo per l'indizio (nessuno zoom ancora): non deve competere con altro traffico.
    if (!needsFull) (probe as HTMLImageElement & { fetchPriority?: string }).fetchPriority = 'low';
    probe.src = url;
    // decode(): decodifica fuori dal main thread prima dello scambio. Se fallisce (file mancante, rete
    // interrotta) l'anteprima resta: niente scambio verso un'immagine rotta.
    probe.decode().then(
      () => {
        if (!cancelled) setFull(true);
      },
      () => {
        if (!cancelled) setFullFailed(true);
      },
    );
    return () => {
      cancelled = true;
      probe.src = ''; // interrompe il download se il livello cambia o la mappa si smonta
    };
  }, [full, fullFailed, wantFull, needsFull, url]);

  if (imgFailed) return <MissingImagePlaceholder level={level} url={url} />;
  return (
    <img
      ref={imgRef}
      src={url}
      srcSet={full ? undefined : progressive?.srcSet}
      sizes={full ? undefined : progressive?.sizes}
      alt={`Map · ${level.name}`}
      // È l'elemento più grande della rotta /map (LCP): niente lazy-load, e
      // priorità alta (è lo stesso file precaricato dall'HTML statico).
      loading="eager"
      decoding="async"
      {...({ fetchpriority: 'high' } as Record<string, string>)}
      className="absolute inset-0 h-full w-full object-contain select-none pointer-events-none"
      draggable={false}
      onLoad={(e) => {
        if (!full) setPreviewWidth(chosenPreviewWidth(e.currentTarget, progressive?.srcSet, progressive?.maxWidth ?? 0));
      }}
      // Anteprima rotta → si prova il raster completo; raster completo rotto → segnaposto.
      onError={() => (full || fullFailed ? setImgFailed(true) : setFull(true))}
    />
  );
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
