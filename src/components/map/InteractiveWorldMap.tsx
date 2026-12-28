import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  useReactFlow,
  useStore,
  getViewportForBounds,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
  type Viewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import '@/styles/map-canvas.css';
import type { Location, Route, WorldDataset } from '@/types';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { selectVisibleLocations } from '@/lib/filters';
import { clusterLocations, spreadOverlappingPins } from '@/lib/clusterPins';
import { buildWorldGraph, relatedPlaceIds } from '@/lib/graph';
import { MapRelationsOverlay } from './MapRelationsOverlay';
import { worldShowsBoundaryHighlight } from '@/lib/worldMapPrefs';
import {
  MapNode,
  MapLayerNode,
  type MapNodeData,
  type MapLayerNodeData,
} from './MapNode';
import { MapClusterNode, type MapClusterNodeData } from './MapClusterNode';
import { MapEdge, type MapEdgeData } from './MapEdge';
import { WorldMapBackground } from './WorldMapBackground';
import { MapBoundaryOverlay } from './MapBoundaryOverlay';
import { MapLabelsLayer } from './MapLabelsLayer';
import { MapFitButton } from './MapFitButton';
import { MapFullscreenButton } from './MapFullscreenButton';
import { MapMiniMap, minimapImageUrl } from './MapMiniMap';
import { markedPlaceIds } from '@/lib/mapMarkers';
import { afterNextPaint } from '@/lib/afterNextPaint';
import { MapPinFocusContext, createMapPinFocusStore } from './mapPinFocus';
import { MapZoomScaleContext, createMapZoomScale, useMapZoomScale } from './mapZoomScale';
import {
  MAP_BACKGROUND_NODE_ID,
  MAP_FIT_PADDING,
  MAP_MAX_ZOOM,
  MAP_MIN_ZOOM,
  fillHeightViewport,
  isPhonePortrait,
  phonePortraitMinZoom,
} from '@/lib/mapViewport';

const NODE_TYPES: NodeTypes = {
  'map-node': MapNode,
  'map-layer': MapLayerNode,
  'map-cluster': MapClusterNode,
};
const EDGE_TYPES: EdgeTypes = { 'map-edge': MapEdge };

interface InteractiveWorldMapProps {
  dataset: WorldDataset;
}

/**
 * Inquadratura = il PIANO della mappa (nodo di sfondo), non l'ingombro di tutti i
 * nodi: i wrapper dei pin, contro-scalati, hanno un layout box molto più grande del
 * pin visibile e spostavano l'inquadratura. Stessa geometria della vista iniziale
 * (`initialViewport`) e dell'anteprima statica (`src/lib/mapViewport.ts`).
 */
const FIT_VIEW_OPTIONS = {
  padding: MAP_FIT_PADDING,
  duration: 600,
  nodes: [{ id: MAP_BACKGROUND_NODE_ID }],
};

/**
 * Oltre questo zoom il clustering si scioglie del tutto: a zoom (quasi) massimo
 * si vedono SEMPRE tutti i pin, così i gruppi di luoghi troppo vicini per
 * separarsi con la griglia (es. Cocoyashi/Arlong in One Piece) non restano mai
 * "intrappolati" in un badge che non si apre. `maxZoom` del canvas è 3.
 */
const CLUSTER_OFF_ZOOM = 2.6;

type PinOrClusterNode = Node<MapNodeData | MapClusterNodeData>;

/**
 * Stesso contenuto visivo (posizione, nome accessibile, `data`)? Serve a riusare
 * l'oggetto nodo precedente: React Flow confronta i nodi per identità e, per un
 * oggetto nuovo, ricrea il nodo interno azzerandone la misura (→ rimisura). Le
 * chiavi di `data` sono primitive, tranne `bbox` dei cluster (confrontato per campi).
 */
function samePinNode(a: PinOrClusterNode, b: PinOrClusterNode): boolean {
  if (
    a.type !== b.type ||
    a.position.x !== b.position.x ||
    a.position.y !== b.position.y ||
    a.ariaLabel !== b.ariaLabel
  )
    return false;
  const da = a.data as Record<string, unknown>;
  const db = b.data as Record<string, unknown>;
  const keys = Object.keys(da);
  if (keys.length !== Object.keys(db).length) return false;
  for (const k of keys) {
    const va = da[k];
    const vb = db[k];
    if (va === vb) continue;
    if (k === 'bbox') {
      const ba = va as MapClusterNodeData['bbox'];
      const bb = vb as MapClusterNodeData['bbox'];
      if (ba.x === bb.x && ba.y === bb.y && ba.width === bb.width && ba.height === bb.height) continue;
    }
    return false;
  }
  return true;
}

export function InteractiveWorldMap(props: InteractiveWorldMapProps) {
  return (
    <ReactFlowProvider>
      <InteractiveWorldMapInner {...props} />
    </ReactFlowProvider>
  );
}

function InteractiveWorldMapInner({ dataset }: InteractiveWorldMapProps) {
  const locale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();
  // Etichette dei controlli e della minimappa di React Flow nelle sei lingue (i default sono in inglese).
  const ariaLabelConfig = useMemo(
    () => ({
      'controls.ariaLabel': t('map.controls.zoomGroup'),
      'controls.zoomIn.ariaLabel': t('map.controls.zoomIn'),
      'controls.zoomOut.ariaLabel': t('map.controls.zoomOut'),
      'controls.fitView.ariaLabel': t('map.controls.fitView'),
      'minimap.ariaLabel': t('map.minimap.label'),
    }),
    [t],
  );
  const activeMapLevelId = useMapStore((s) => s.activeMapLevelId);
  const selectedLocationId = useMapStore((s) => s.selectedLocationId);
  const selectedRouteId = useMapStore((s) => s.selectedRouteId);
  const filters = useMapStore((s) => s.filters);
  const visibleLayers = useMapStore((s) => s.visibleLayers);
  const viewportResetKey = useMapStore((s) => s.viewportResetKey);
  const setActiveMapLevel = useMapStore((s) => s.setActiveMapLevel);
  const setSelectedLocation = useMapStore((s) => s.setSelectedLocation);
  const resetSelections = useMapStore((s) => s.resetSelections);
  const setHoveredBoundary = useMapStore((s) => s.setHoveredBoundary);
  const openLocationModal = useUiStore((s) => s.openLocationModal);
  const { fitView, setViewport, setCenter, getZoom, fitBounds } = useReactFlow();
  const containerRef = useRef<HTMLDivElement>(null);
  // Zoom corrente per il clustering. Quantizzato a passi di 0.05 così i cluster
  // si ricalcolano solo a soglie discrete (non a ogni frame di zoom/pinch). Il
  // selettore restituisce già il valore quantizzato: `useViewport` ri-renderizzava
  // tutto il canvas (e `<ReactFlow>` con le sue props) a OGNI frame di pan/zoom.
  const quantizedZoom = useStore((s) => Math.round(s.transform[2] * 20) / 20);

  const activeLevel = useMemo(
    () =>
      dataset.mapLevels.find((l) => l.id === activeMapLevelId) ??
      dataset.mapLevels[0],
    [dataset.mapLevels, activeMapLevelId],
  );

  // Locations del livello, filtrate + filtro layer (per importanza: principali /
  // secondari·speciali / minori). La distinzione è sull'`importance` così da
  // valere per ogni mondo (non solo dove i luoghi sono di tipo "village").
  const visibleLocations = useMemo<Location[]>(
    () => selectVisibleLocations(dataset, activeLevel.id, filters, visibleLayers),
    [dataset, activeLevel.id, filters, visibleLayers],
  );

  // Scosta i pin quasi sovrapposti così a zoom alto restano distinti/cliccabili.
  const spreadLocations = useMemo(
    () => spreadOverlappingPins(visibleLocations),
    [visibleLocations],
  );

  // Knowledge graph derivato del mondo (memoizzato per-dataset): motore unico
  // per le relazioni contestuali (focus mode + overlay).
  const graph = useMemo(() => buildWorldGraph(dataset), [dataset]);

  const route: Route | undefined = useMemo(
    () => dataset.routes.find((r) => r.id === selectedRouteId),
    [dataset.routes, selectedRouteId],
  );
  const highlightedLocationIds = useMemo(
    () => new Set(route?.steps.map((s) => s.locationId) ?? []),
    [route],
  );

  // Luoghi da tenere sempre come pin singoli (mai dentro un cluster): quello
  // selezionato e le tappe del percorso attivo (per non rompere gli archi).
  const keepIds = useMemo(() => {
    const s = new Set<string>(highlightedLocationIds);
    if (selectedLocationId) s.add(selectedLocationId);
    return s;
  }, [highlightedLocationIds, selectedLocationId]);

  const clusterEntries = useMemo(
    () =>
      quantizedZoom >= CLUSTER_OFF_ZOOM
        ? spreadLocations.map((location) => ({ kind: 'pin' as const, location }))
        : clusterLocations(spreadLocations, quantizedZoom, keepIds),
    [spreadLocations, quantizedZoom, keepIds],
  );

  // Focus mode: quando c'è una selezione (luogo o percorso), calcola i luoghi
  // "collegati" (stesso arco, stessi personaggi, stesso percorso). I pin non
  // collegati vengono attenuati (`dimmed`) per far risaltare il contesto.
  // `null` = nessun focus attivo (mappa piena).
  const focusRelatedIds = useMemo<Set<string> | null>(() => {
    if (!selectedLocationId && !selectedRouteId) return null;
    const set = new Set<string>();
    if (route) for (const s of route.steps) set.add(s.locationId);
    // Luoghi collegati derivati dal knowledge graph (stesso arco / personaggi /
    // rotta): un'unica sorgente invece del calcolo inline duplicato.
    if (selectedLocationId) {
      for (const id of relatedPlaceIds(graph, selectedLocationId)) set.add(id);
    }
    return set;
  }, [selectedLocationId, selectedRouteId, route, graph]);

  // Selezione e focus arrivano ai pin da uno store dedicato (non dai `data` dei
  // nodi): cliccare un pin ri-renderizza solo i pin il cui stato cambia, senza
  // ricreare (e far rimisurare a React Flow) tutti i nodi. Aggiornato in un layout
  // effect: stesso task del click, prima del paint → nessun fotogramma incoerente.
  const [pinFocusStore] = useState(createMapPinFocusStore);
  useLayoutEffect(() => {
    pinFocusStore.setState({ selectedId: selectedLocationId, relatedIds: focusRelatedIds });
  }, [pinFocusStore, selectedLocationId, focusRelatedIds]);

  // Layer nodi (sfondo, confini, labels): dipendono SOLO da livello+dataset,
  // non dalla selezione. Memoizzati a parte così cliccare un pin non
  // ricostruisce (né ri-renderizza) l'overlay confini SVG e le labels —
  // mantengono identità e i loro nodi memo vengono saltati da React Flow.
  const layerNodes = useMemo<Node<MapLayerNodeData>[]>(() => {
    return [
      {
        id: MAP_BACKGROUND_NODE_ID,
        type: 'map-layer',
        position: { x: 0, y: 0 },
        // Dimensioni note in anticipo: il livello è visibile già nel primo
        // fotogramma (React Flow nasconde i nodi finché non li ha misurati).
        initialWidth: activeLevel.width,
        initialHeight: activeLevel.height,
        data: {
          width: activeLevel.width,
          height: activeLevel.height,
          z: 0,
          content: (
            <div
              className="relative"
              style={{ width: activeLevel.width, height: activeLevel.height }}
            >
              <WorldMapBackground level={activeLevel} dataset={dataset} />
            </div>
          ),
        },
        draggable: false,
        selectable: false,
        deletable: false,
        focusable: false,
        zIndex: -10,
        style: { pointerEvents: 'none' as const },
      },
      {
        id: '__layer-boundaries',
        type: 'map-layer',
        position: { x: 0, y: 0 },
        initialWidth: activeLevel.width,
        initialHeight: activeLevel.height,
        data: {
          width: activeLevel.width,
          height: activeLevel.height,
          z: 1,
          content: <MapBoundaryOverlay dataset={dataset} level={activeLevel} />,
        },
        draggable: false,
        selectable: false,
        deletable: false,
        focusable: false,
        zIndex: -5,
        style: { pointerEvents: 'none' as const },
      },
      {
        id: '__layer-labels',
        type: 'map-layer',
        position: { x: 0, y: 0 },
        initialWidth: activeLevel.width,
        initialHeight: activeLevel.height,
        data: {
          width: activeLevel.width,
          height: activeLevel.height,
          z: 2,
          content: <MapLabelsLayer dataset={dataset} level={activeLevel} />,
        },
        draggable: false,
        selectable: false,
        deletable: false,
        focusable: false,
        zIndex: -1,
        style: { pointerEvents: 'none' as const },
      },
    ];
  }, [activeLevel, dataset]);

  // Luoghi con Poneglyph (One Piece): servono a colorare anche i cluster.
  const poneglyphIds = useMemo(
    () => new Set(dataset.locations.filter((l) => l.poneglyph).map((l) => l.id)),
    [dataset.locations],
  );
  // Luoghi accesi dai marcatori di mondo attivi (es. desideri del Drago).
  const markedIds = useMemo(
    () => markedPlaceIds(dataset, filters.highlightMarkers),
    [dataset, filters.highlightMarkers],
  );

  // Pin location + cluster: derivati dalle voci clusterizzate. Un nodo il cui
  // contenuto non cambia mantiene l'oggetto precedente (`samePinNode`): così una
  // selezione — che ricalcola i cluster per tenere fuori il pin selezionato —
  // non rinnova i nodi rimasti uguali.
  const pinNodeCache = useRef(new Map<string, PinOrClusterNode>());
  const pinNodes = useMemo<PinOrClusterNode[]>(() => {
    const prev = pinNodeCache.current;
    const next = new Map<string, PinOrClusterNode>();
    const out = clusterEntries.map((entry): PinOrClusterNode => {
      if (entry.kind === 'cluster') {
        const c = entry.cluster;
        return {
          id: c.id,
          type: 'map-cluster',
          position: { x: c.x, y: c.y },
          data: {
            count: c.count,
            bbox: c.bbox,
            marked: c.memberIds.some(
              (id) => markedIds.has(id) || (filters.highlightPoneglyphs && !!poneglyphIds?.has(id)),
            ),
          },
          draggable: false,
          selectable: false,
        };
      }
      const loc = entry.location;
      const label = getLocalizedText(loc.localizedName, locale) || loc.name;
      return {
        id: loc.id,
        type: 'map-node',
        position: { x: loc.x, y: loc.y },
        // Nome accessibile del nodo focusabile (role="group" di React Flow): senza,
        // il pin raggiunto con Tab veniva annunciato senza nome (UX-02).
        ariaLabel: label,
        data: {
          label,
          type: loc.type,
          importance: loc.importance,
          highlighted: highlightedLocationIds.has(loc.id),
          marked: (filters.highlightPoneglyphs && !!loc.poneglyph) || markedIds.has(loc.id),
          hasSubMap: !!loc.subMapLevelId,
        },
        draggable: false,
        selectable: true,
      };
    }).map((node) => {
      const old = prev.get(node.id);
      const stable = old && samePinNode(old, node) ? old : node;
      next.set(node.id, stable);
      return stable;
    });
    pinNodeCache.current = next;
    return out;
  }, [
    clusterEntries,
    highlightedLocationIds,
    filters.highlightPoneglyphs,
    markedIds,
    poneglyphIds,
    locale,
  ]);

  // Overlay dei connettori contestuali: presente solo quando un luogo è
  // selezionato (e ha collegati visibili). Sotto i pin, sopra lo sfondo.
  const relationsLayerNode = useMemo<Node<MapLayerNodeData> | null>(() => {
    if (!selectedLocationId || !focusRelatedIds) return null;
    return {
      id: '__layer-relations',
      type: 'map-layer',
      position: { x: 0, y: 0 },
      initialWidth: activeLevel.width,
      initialHeight: activeLevel.height,
      data: {
        width: activeLevel.width,
        height: activeLevel.height,
        z: 1,
        content: (
          <MapRelationsOverlay
            level={activeLevel}
            fromId={selectedLocationId}
            relatedIds={focusRelatedIds}
            locations={spreadLocations}
          />
        ),
      },
      draggable: false,
      selectable: false,
      deletable: false,
      focusable: false,
      zIndex: -2,
      style: { pointerEvents: 'none' as const },
    };
  }, [selectedLocationId, focusRelatedIds, spreadLocations, activeLevel]);

  const nodes = useMemo<Node<MapNodeData | MapLayerNodeData | MapClusterNodeData>[]>(
    () => [
      ...layerNodes,
      ...(relationsLayerNode ? [relationsLayerNode] : []),
      ...pinNodes,
    ],
    [layerNodes, relationsLayerNode, pinNodes],
  );

  const edges = useMemo<Edge<MapEdgeData>[]>(() => {
    if (!route || !filters.showRoutes) return [];
    // Canon check: usa `canonStatus` se presente, altrimenti `referenceStatus`
    // come proxy ("verified" → canon-like).
    const isCanonRoute = route.canonStatus
      ? route.canonStatus === 'canon'
      : route.referenceStatus === 'verified';
    if (isCanonRoute && !visibleLayers.routesCanon) return [];
    if (!isCanonRoute && !visibleLayers.routesNonCanon) return [];
    const steps = [...route.steps].sort((a, b) => a.order - b.order);
    const out: Edge<MapEdgeData>[] = [];
    for (let i = 0; i < steps.length - 1; i++) {
      const source = steps[i];
      const target = steps[i + 1];
      const sourceLoc = dataset.locations.find((l) => l.id === source.locationId);
      const targetLoc = dataset.locations.find((l) => l.id === target.locationId);
      if (!sourceLoc || !targetLoc) continue;
      if (
        sourceLoc.mapLevelId !== activeLevel.id ||
        targetLoc.mapLevelId !== activeLevel.id
      )
        continue;
      out.push({
        id: `${route.id}-${source.order}-${target.order}`,
        type: 'map-edge',
        source: sourceLoc.id,
        target: targetLoc.id,
        data: {
          color: route.color,
          label: getLocalizedText(target.label, locale) || undefined,
          order: target.order,
        },
      });
    }
    return out;
  }, [route, dataset.locations, activeLevel.id, filters.showRoutes, visibleLayers, locale]);

  // Inquadra il piano della mappa. Telefono in verticale: riempie l'altezza (vedi `fillHeightViewport`);
  // altrove (desktop, landscape) resta il fitView di React Flow, invariato.
  // Dimensioni del piano in un ref: `fitMap` resta stabile (gli effetti sotto non si rieseguono a ogni livello).
  const levelDims = useRef({ width: activeLevel.width, height: activeLevel.height });
  levelDims.current = { width: activeLevel.width, height: activeLevel.height };
  const fitMap = useCallback(() => {
    const el = containerRef.current;
    if (el && isPhonePortrait()) {
      const { width, height } = levelDims.current;
      void setViewport(
        fillHeightViewport(Math.round(width), Math.round(height), el.clientWidth, el.clientHeight),
        { duration: FIT_VIEW_OPTIONS.duration },
      );
      return;
    }
    void fitView(FIT_VIEW_OPTIONS);
  }, [fitView, setViewport]);

  // fit al cambio level. Telefono in verticale con un luogo selezionato in questo livello: vince la centratura sul
  // luogo (effetto più sotto), perché lì la mappa riempie l'altezza e il pin potrebbe restare fuori vista.
  const hasTarget = useRef(false);
  hasTarget.current = spreadLocations.some((l) => l.id === selectedLocationId);
  useEffect(() => {
    const id = setTimeout(() => {
      if (!(hasTarget.current && isPhonePortrait())) fitMap();
    }, 80);
    return () => clearTimeout(id);
  }, [activeLevel.id, fitMap]);

  // fit su reset esplicito
  useEffect(() => {
    fitMap();
  }, [viewportResetKey, fitMap]);

  // fitBounds sui nodi del percorso selezionato
  useEffect(() => {
    if (!route) return;
    const stepLocs = route.steps
      .map((s) => dataset.locations.find((l) => l.id === s.locationId))
      .filter((l): l is Location => !!l)
      .filter((l) => l.mapLevelId === activeLevel.id);
    if (stepLocs.length < 2) return;
    const xs = stepLocs.map((l) => l.x);
    const ys = stepLocs.map((l) => l.y);
    const minX = Math.min(...xs) - 80;
    const maxX = Math.max(...xs) + 220;
    const minY = Math.min(...ys) - 80;
    const maxY = Math.max(...ys) + 80;
    const id = setTimeout(
      () =>
        fitBounds(
          { x: minX, y: minY, width: maxX - minX, height: maxY - minY },
          { padding: 0.2, duration: 700 },
        ),
      80,
    );
    return () => clearTimeout(id);
  }, [route, dataset.locations, activeLevel.id, fitBounds]);

  // Centra sul luogo selezionato (coord. "spread", così centra sul pin renderizzato)
  useEffect(() => {
    if (!selectedLocationId) return;
    const loc = spreadLocations.find((l) => l.id === selectedLocationId);
    if (!loc) return;
    const id = setTimeout(() => {
      setCenter(loc.x + 40, loc.y, {
        zoom: Math.max(getZoom(), 1.1),
        duration: 700,
      });
    }, 50);
    return () => clearTimeout(id);
  }, [selectedLocationId, spreadLocations, setCenter, getZoom]);

  // Apertura della scheda rinviata a dopo il paint del click (vedi handleNodeClick).
  const cancelPendingOpen = useRef<(() => void) | null>(null);
  useEffect(() => () => cancelPendingOpen.current?.(), []);

  function handleNodeClick(_: unknown, node: Node) {
    // ignora layer
    if (node.id.startsWith('__layer-')) return;
    // Cluster: zoom sul bounding box dei membri → il cluster si "apre".
    if (node.id.startsWith('__cluster-')) {
      const { bbox } = node.data as MapClusterNodeData;
      const pad = 60;
      fitBounds(
        {
          x: bbox.x - pad,
          y: bbox.y - pad,
          width: bbox.width + pad * 2,
          height: bbox.height + pad * 2,
        },
        { padding: 0.2, duration: 500 },
      );
      return;
    }
    // INP: la selezione (pin evidenziato + focus mode) è il feedback immediato e
    // si dipinge nel fotogramma del click; la scheda — il montaggio più costoso —
    // si apre nel task subito dopo quel paint. Un nuovo click annulla l'apertura
    // ancora in attesa, così vince sempre l'ultimo pin scelto.
    setSelectedLocation(node.id);
    cancelPendingOpen.current?.();
    const id = node.id;
    cancelPendingOpen.current = afterNextPaint(() => {
      cancelPendingOpen.current = null;
      openLocationModal(id);
    });
  }
  // Click sullo sfondo mappa: esce dal focus (deseleziona). Con una scheda
  // aperta lo scrim la intercetta prima, quindi qui arriva solo a mappa "libera".
  function handlePaneClick() {
    cancelPendingOpen.current?.();
    cancelPendingOpen.current = null;
    if (selectedLocationId || selectedRouteId) resetSelections();
  }
  function handleNodeDoubleClick(_: unknown, node: Node) {
    if (node.id.startsWith('__layer-') || node.id.startsWith('__cluster-')) return;
    const loc = dataset.locations.find((l) => l.id === node.id);
    if (loc?.subMapLevelId) {
      setActiveMapLevel(loc.subMapLevelId);
    }
  }
  // Passando sopra un pin si rivela il confine della sua nazione/regione
  // (i confini minori sono nascosti finché non si passa sul loro POI).
  function handleNodeMouseEnter(_: unknown, node: Node) {
    if (node.id.startsWith('__layer-')) return;
    // Mondi con mappa illustrata (es. HxH) non usano l'overlay dei confini.
    if (!worldShowsBoundaryHighlight(dataset.world)) return;
    const loc = dataset.locations.find((l) => l.id === node.id);
    if (!loc?.boundaryId) return;
    // Solo i confini MINORI si rivelano passando sul POI; le grandi nazioni
    // si evidenziano passando sulla loro area (per non "allagare" la mappa
    // quando si scorre sui villaggi interni a una grande nazione).
    const b = dataset.boundaries?.find((x) => x.id === loc.boundaryId);
    if (b && b.type !== 'great_nation') setHoveredBoundary(loc.boundaryId);
  }
  function handleNodeMouseLeave(_: unknown, node: Node) {
    if (node.id.startsWith('__layer-')) return;
    setHoveredBoundary(null);
  }

  // Vista iniziale già inquadrata (PERF-03): senza, React Flow dipingeva il primo
  // fotogramma a `scale(1)` — un ritaglio della mappa a grandezza piena — e solo
  // dopo la misura dei nodi faceva il fitView animato. La dimensione del contenitore
  // si legge prima del primo paint (layout effect → re-render sincrono), poi si usa
  // la stessa funzione del fitView di React Flow. Piano arrotondato al pixel come la
  // misura DOM del nodo di sfondo (es. 882.2204 → 882): così il fitView successivo
  // ritrova la stessa vista e non anima uno spostamento sub-pixel.
  const [initialViewport, setInitialViewport] = useState<Viewport | null>(null);
  // Telefono in verticale al mount: niente `fitView` automatico di React Flow (adatterebbe la larghezza).
  const [portraitMount, setPortraitMount] = useState(false);
  // Zoom minimo: abbassato sotto MAP_MIN_ZOOM solo quanto serve a vedere per intero la mappa più larga
  // sul lato corto del contenitore (copre anche la rotazione dopo il mount). Desktop: resta MAP_MIN_ZOOM.
  const [minZoom, setMinZoom] = useState(MAP_MIN_ZOOM);
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || initialViewport) return;
    const widest = Math.max(...dataset.mapLevels.map((l) => Math.round(l.width)));
    setMinZoom(phonePortraitMinZoom(widest, Math.min(el.clientWidth, el.clientHeight)));
    if (isPhonePortrait()) {
      setPortraitMount(true);
      setInitialViewport(
        fillHeightViewport(
          Math.round(activeLevel.width),
          Math.round(activeLevel.height),
          el.clientWidth,
          el.clientHeight,
        ),
      );
      return;
    }
    setInitialViewport(
      getViewportForBounds(
        { x: 0, y: 0, width: Math.round(activeLevel.width), height: Math.round(activeLevel.height) },
        el.clientWidth,
        el.clientHeight,
        MAP_MIN_ZOOM,
        MAP_MAX_ZOOM,
        MAP_FIT_PADDING,
      ),
    );
  }, [initialViewport, activeLevel.width, activeLevel.height, dataset.mapLevels]);

  // Miniatura per la minimappa: raster del livello (la più piccola anteprima, se esiste); niente per i livelli senza immagine.
  const levelAssetUrl = activeLevel.backgroundAssetId
    ? dataset.assets.find((a) => a.id === activeLevel.backgroundAssetId)?.url
    : undefined;
  const minimapImage = useMemo(
    () => (levelAssetUrl ? minimapImageUrl(levelAssetUrl, activeLevel.width, activeLevel.height) : undefined),
    [levelAssetUrl, activeLevel.width, activeLevel.height],
  );

  // Contro-scala dei pin: scritta sul DOM dei wrapper a ogni passo di zoom, non un re-render per pin.
  const [zoomScale] = useState(createMapZoomScale);
  useMapZoomScale(zoomScale, initialViewport?.zoom);

  return (
    <MapPinFocusContext.Provider value={pinFocusStore}>
    <MapZoomScaleContext.Provider value={zoomScale}>
    <div ref={containerRef} className="relative h-full w-full">
      {initialViewport && (
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          onNodeClick={handleNodeClick}
          onNodeDoubleClick={handleNodeDoubleClick}
          onPaneClick={handlePaneClick}
          onNodeMouseEnter={handleNodeMouseEnter}
          onNodeMouseLeave={handleNodeMouseLeave}
          defaultViewport={initialViewport}
          fitView={!portraitMount}
          fitViewOptions={FIT_VIEW_OPTIONS}
          minZoom={minZoom}
          ariaLabelConfig={ariaLabelConfig}
          maxZoom={MAP_MAX_ZOOM}
          defaultEdgeOptions={{ type: 'map-edge' }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={false}
          elementsSelectable
          zoomOnScroll
          zoomOnPinch
          panOnDrag
          // Telefono in verticale: il piano riempie l'altezza e ~3/4 della larghezza resta fuori schermo, quindi si
          // montano solo i nodi visibili (One Piece all'avvio 97 → 26; zoom-in a CPU 4×: 176 → 136 ms mediana, 5×2 giri).
          // Desktop/landscape mostrano già quasi tutto il piano (80/80): lì il flag costerebbe solo il calcolo per fotogramma.
          onlyRenderVisibleElements={portraitMount}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={32}
            size={1}
            color="rgba(255,255,255,0.04)"
          />
          <Controls
            showInteractive={false}
            fitViewOptions={FIT_VIEW_OPTIONS}
            showFitView={false}
            position="top-left"
            className="!shadow-none"
            style={{ marginTop: 56 }}
          >
            <MapFitButton onFit={fitMap} />
            <MapFullscreenButton />
          </Controls>
          <MapMiniMap imageUrl={minimapImage} />
        </ReactFlow>
      )}
    </div>
    </MapZoomScaleContext.Provider>
    </MapPinFocusContext.Provider>
  );
}
