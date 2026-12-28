import { useId, useMemo, useState, useSyncExternalStore } from 'react';
import { MiniMap, Panel, type MiniMapNodeProps, type Node } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { MAP_BACKGROUND_NODE_ID } from '@/lib/mapViewport';
import { worldMapProgressive } from '@/seo/images';

// Solo schermi desktop: esclude i telefoni in orizzontale (larghi ≥ md ma bassi) e i tablet in verticale.
const DESKTOP_QUERY = '(min-width: 1024px) and (min-height: 600px)';
// Aperta all'avvio solo dove ha margine libero; sotto resta chiusa (si apre con il pulsante).
const ROOMY_QUERY = '(min-width: 1280px) and (min-height: 720px)';

function subscribe(onChange: () => void): () => void {
  const mq = window.matchMedia(DESKTOP_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}
const isDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;
const no = () => false;

/** Classe per nodo: solo CSS (token semantici, entrambi i temi), nessun calcolo per fotogramma. */
function nodeClass(node: Node): string {
  if (node.id === MAP_BACKGROUND_NODE_ID) return 'map-mm-layer';
  // Confini ed etichette hanno lo stesso rettangolo dello sfondo: sovrapposti scurirebbero il piano.
  if (node.id.startsWith('__layer-')) return 'map-mm-skip';
  return node.id.startsWith('__cluster-') ? 'map-mm-cluster' : 'map-mm-pin';
}

/** Url del file più piccolo da usare come miniatura: la prima anteprima del srcset, altrimenti l'immagine stessa. */
export function minimapImageUrl(url: string, width: number, height: number): string {
  const first = worldMapProgressive({ url, width, height })?.srcSet.split(',')[0]?.trim().split(' ')[0];
  return first || url;
}

/**
 * Minimappa React Flow, solo desktop (≥ 1024×600) e comprimibile; aperta all'avvio da 1280×720. Decisa dopo l'idratazione
 * (`getServerSnapshot` = false: il canvas è comunque solo-client). Lo stato aperto/chiuso vive qui.
 */
export function MapMiniMap({ imageUrl }: { imageUrl?: string }) {
  const { t } = useTranslation();
  const desktop = useSyncExternalStore(subscribe, isDesktop, no);
  // Componente solo-client (canvas lazy, `getServerSnapshot` = false): matchMedia nell'inizializzatore è sicuro.
  const [open, setOpen] = useState(() => window.matchMedia(ROOMY_QUERY).matches);
  const panelId = useId();
  // Lo sfondo del piano è la miniatura della mappa (un solo <image>); gli altri nodi non hanno forma propria.
  const nodeComponent = useMemo(
    () =>
      imageUrl
        ? function MapMiniNode({ id, x, y, width, height }: MiniMapNodeProps) {
            return id === MAP_BACKGROUND_NODE_ID ? (
              <image href={imageUrl} x={x} y={y} width={width} height={height} preserveAspectRatio="none" />
            ) : null;
          }
        : undefined,
    [imageUrl],
  );
  if (!desktop) return null;
  return (
    <Panel position="top-right" className="map-minimap-dock">
      <button
        type="button"
        className="map-minimap-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <rect x="3" y="4" width="18" height="16" rx="2" />
          <rect x="12" y="11" width="6" height="5" rx="1" />
        </svg>
        <span>{t('map.minimap.toggle')}</span>
        <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={open ? 'map-minimap-chevron is-open' : 'map-minimap-chevron'}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>
      <div id={panelId} hidden={!open}>
        {open && (
          <MiniMap
            pannable
            zoomable
            ariaLabel={t('map.minimap.label')}
            nodeComponent={nodeComponent}
            nodeClassName={nodeClass}
            nodeBorderRadius={2}
            nodeStrokeWidth={0}
            style={{ position: 'static', margin: 0, width: 200, height: 140 }}
          />
        )}
      </div>
    </Panel>
  );
}
