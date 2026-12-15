import { memo } from 'react';
import { useTranslation } from 'react-i18next';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { useMapZoomScaleRef } from './mapZoomScale';
import { cn } from '@/lib/cn';
import { LOCATION_TYPE_COLOR, LOCATION_TYPE_ICON } from '@/lib/locationTypes';
import type { Importance, LocationType } from '@/types';
import { usePinFocus } from './mapPinFocus';

export interface MapNodeData {
  label: string;
  type: LocationType;
  importance: Importance;
  highlighted?: boolean;
  /**
   * Luogo evidenziato in rosso da un filtro: un Poneglyph (One Piece) o un
   * marcatore di mondo (`WorldConfig.mapMarkers`, es. desideri del Drago).
   */
  marked?: boolean;
  hasSubMap?: boolean;
  // Selezione e focus mode (attenuazione) NON stanno nei `data`: li legge il pin
  // da `usePinFocus` (vedi `mapPinFocus.ts`), così i nodi restano stabili.
  [key: string]: unknown;
}

const IMPORTANCE_SIZE: Record<Importance, string> = {
  main: 'w-4 h-4',
  secondary: 'w-3.5 h-3.5',
  minor: 'w-2.5 h-2.5',
};

const IMPORTANCE_TEXT: Record<Importance, string> = {
  main: 'text-sm font-semibold',
  secondary: 'text-xs font-medium',
  minor: 'text-[10px] font-medium',
};

/** Raggio (px) del pallino per importanza: serve ad ancorarne il centro. */
const IMPORTANCE_DOT_RADIUS: Record<Importance, number> = {
  main: 8,
  secondary: 7,
  minor: 5,
};

function MapNodeBase({ id, data }: NodeProps) {
  const { t } = useTranslation();
  const d = data as MapNodeData;
  const focus = usePinFocus(id);
  const scaleRef = useMapZoomScaleRef();
  const selected = focus === 'selected';
  // React Flow posiziona il nodo dal suo angolo in alto a sinistra. Per far
  // combaciare il CENTRO del pallino con la coordinata (loc.x, loc.y) — quindi
  // con il puntino rosso della mappa — trasliamo la riga di mezza altezza e di
  // mezzo pallino in orizzontale.
  const dotRadius = IMPORTANCE_DOT_RADIUS[d.importance];
  // Colore di categoria del marker. Gli stati speciali (marcato / selezionato
  // / evidenziato) hanno la precedenza e usano le classi dedicate qui sotto.
  const categoryColor = LOCATION_TYPE_COLOR[d.type];
  const special = !!d.marked || selected || !!d.highlighted;
  // Focus mode (UX-02): si attenuano solo il pallino e l'icona di tipo; il testo
  // dell'etichetta resta a contrasto AA (WCAG 1.4.3) e il pin resta un nodo
  // focusabile e cliccabile con il suo nome. Hover e focus da tastiera
  // ripristinano l'enfasi piena (regole `.map-pin[data-dimmed]` in styles/map-canvas.css).
  const dimmed = focus === 'dimmed' && !d.highlighted;
  // Dimensione COSTANTE a schermo: React Flow scala i nodi con lo zoom, quindi
  // le etichette crescevano insieme allo zoom e si sovrapponevano sempre
  // (avvicinarsi non le separava). Contro-scalando di 1/zoom il fattore si
  // annulla → pin ed etichette restano della stessa dimensione a ogni zoom e
  // zoomando i pin si allontanano davvero. Il fattore NON passa da React: il wrapper
  // si registra in `mapZoomScale.ts`, che ne scrive il `transform` a ogni passo di zoom
  // quantizzato, quindi un cambio di zoom non ri-renderizza i (tanti) pin.
  // pointer-events-auto ripristina la cliccabilità solo sul contenuto visibile
  // (il wrapper del nodo è pointer-events:none in globals.css → vedi commento).
  return (
    <div
      ref={scaleRef}
      className="pointer-events-auto origin-top-left"
    >
    <div
      className={cn(
        // min-h-[26px]: area cliccabile alta ≥ 24px (WCAG 2.5.8) senza cambiare il disegno;
        // margine sopra 24 perché la contro-scala usa uno zoom quantizzato (±3 %).
        'map-pin group relative flex min-h-[26px] items-center gap-2 cursor-pointer select-none',
        d.marked
          ? 'drop-shadow-[0_0_10px_rgba(239,68,68,0.9)]'
          : d.highlighted && 'drop-shadow-[0_0_8px_rgba(255,131,17,0.7)]',
      )}
      data-dimmed={dimmed ? '' : undefined}
      data-marked={d.marked ? '' : undefined}
      style={{ transform: `translate(${-dotRadius}px, -50%)` }}
    >
      <Handle
        type="target"
        position={Position.Left}
        className="!opacity-0 !pointer-events-none"
      />
      <Handle
        type="source"
        position={Position.Right}
        className="!opacity-0 !pointer-events-none"
      />
      <span
        className={cn(
          'map-pin-dot rounded-full ring-2 transition',
          IMPORTANCE_SIZE[d.importance],
          d.marked
            ? 'bg-red-500 ring-red-300 shadow-[0_0_6px_rgba(239,68,68,0.9)]'
            : selected
              ? 'bg-ember-400 ring-ember-200 shadow-ember'
              : d.highlighted
                ? 'bg-ember-500 ring-ember-300/70'
                : 'ring-white/25 group-hover:ring-white/50',
        )}
        style={special ? undefined : { backgroundColor: categoryColor }}
        aria-hidden
      />
      <span
        className={cn(
          'map-pin-label whitespace-nowrap px-2 py-0.5 rounded-md backdrop-blur-sm border transition',
          IMPORTANCE_TEXT[d.importance],
          d.marked
            ? 'bg-red-950/80 border-red-500/70 text-red-100'
            : selected
              ? 'bg-ember-900/80 border-ember-500/70 text-ember-100'
              : d.highlighted
                ? 'bg-ember-900/40 border-ember-600/50 text-ember-100'
                : 'bg-ink-900/80 border-ink-600/60 text-ink-100 group-hover:border-chakra-500/60',
        )}
      >
        <span
          className={cn('map-pin-icon mr-1 transition-opacity', special && 'text-current')}
          style={special ? undefined : { color: categoryColor }}
          aria-hidden
        >
          {LOCATION_TYPE_ICON[d.type]}
        </span>
        {d.label}
        {d.hasSubMap && (
          <span
            className="ml-1.5 text-[10px] text-scroll-200 font-mono"
            aria-label={t('map.hasSubmapAria')}
          >
            ⤢
          </span>
        )}
      </span>
    </div>
    </div>
  );
}

export const MapNode = memo(MapNodeBase);

/**
 * Nodo "layer" che rende un'arbitraria slice JSX (SVG di sfondo, overlay
 * boundary, layer di labels) nello spazio coordinate React Flow.
 * - non draggable, non selectable, non zIndex-bound interattivo
 * - posizionato dal dataset
 */
export interface MapLayerNodeData {
  width: number;
  height: number;
  content: React.ReactNode;
  /** Z-index relativo a React Flow node container */
  z?: number;
  [key: string]: unknown;
}

function MapLayerNodeBase({ data }: NodeProps) {
  const d = data as MapLayerNodeData;
  // IMPORTANTE: pointer-events: none su tutto il container e sui figli,
  // così il pan/zoom di React Flow riceve gli eventi quando il cursore
  // è sull'SVG di sfondo. I singoli `<path>` cliccabili (boundary)
  // riattivano `pointer-events: auto` localmente.
  return (
    <div
      style={{
        width: d.width,
        height: d.height,
        pointerEvents: 'none',
        zIndex: d.z ?? 0,
      }}
    >
      {d.content}
    </div>
  );
}

export const MapLayerNode = memo(MapLayerNodeBase);
