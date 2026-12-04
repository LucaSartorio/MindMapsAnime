import { createContext, useCallback, useContext, useLayoutEffect, useRef } from 'react';
import { useStoreApi } from '@xyflow/react';

/**
 * Contro-scala dei pin e dei cluster (dimensione costante a schermo) senza passare da React.
 *
 * Prima ogni pin leggeva lo zoom quantizzato con `useStore` e si ri-renderizzava a ogni passo (0.02) di
 * zoom: con qualche centinaio di pin, un'animazione di zoom (pulsanti, pinch, centratura su un pin) era
 * dominata da render React. Ora il wrapper di ogni pin/cluster si registra qui (ref callback) e a ogni passo
 * di zoom quantizzato riceve `transform: scale(1/zoom)` direttamente sul DOM: nessun render, e l'invalidazione
 * di stile resta sul singolo wrapper. (Una variabile CSS sul contenitore costava meno JS ma invalidava lo stile
 * di tutto il sottoalbero — SVG dei confini e label inclusi: misurato, +100 ms di style recalc per click su un
 * pin, nessun guadagno netto.) Stesso passo di quantizzazione di prima (0.02 → ±1 % di errore, già coperto dai
 * 2 px di margine dell'area cliccabile di `MapNode`). Il wrapper NON ha `style.transform` nel JSX: React non lo
 * riscrive mai.
 */
export interface MapZoomScale {
  /** Registra il wrapper di un pin/cluster; applica subito la scala corrente. Restituisce la deregistrazione. */
  register(el: HTMLElement): () => void;
  /** Nuovo zoom di React Flow: tocca il DOM solo se lo zoom quantizzato cambia. */
  setZoom(zoom: number): void;
}

const quantize = (zoom: number) => Math.round(zoom * 50) / 50 || 1;

export function createMapZoomScale(): MapZoomScale {
  const els = new Set<HTMLElement>();
  let transform = 'scale(1)';
  let last = 0;
  return {
    register(el) {
      els.add(el);
      el.style.transform = transform;
      return () => void els.delete(el);
    },
    setZoom(zoom) {
      const q = quantize(zoom);
      if (q === last) return;
      last = q;
      transform = `scale(${1 / q})`;
      for (const el of els) el.style.transform = transform;
    },
  };
}

export const MapZoomScaleContext = createContext<MapZoomScale | null>(null);

/** Store di riserva per pin resi fuori da una mappa: scala 1. */
const FALLBACK = createMapZoomScale();

/** Ref callback (stabile) per il wrapper contro-scalato di un pin o cluster. */
export function useMapZoomScaleRef(): (el: HTMLElement | null) => void {
  const scale = useContext(MapZoomScaleContext) ?? FALLBACK;
  const off = useRef<(() => void) | null>(null);
  return useCallback(
    (el) => {
      off.current?.();
      off.current = el ? scale.register(el) : null;
    },
    [scale],
  );
}

/**
 * Tiene `scale` allineato allo zoom di React Flow. Da chiamare nel componente DENTRO il `ReactFlowProvider`
 * che possiede la mappa; `initialZoom` (la vista iniziale, nota prima del primo paint) evita un fotogramma a
 * `scale(1)` prima che lo store di React Flow riceva il viewport.
 */
export function useMapZoomScale(scale: MapZoomScale, initialZoom: number | undefined) {
  const store = useStoreApi();
  useLayoutEffect(() => {
    if (initialZoom === undefined) return;
    scale.setZoom(initialZoom);
    // Lo store notifica a ogni frame di pan/zoom: il confronto con il trasform precedente costa un confronto di riferimenti.
    let prevTransform = store.getState().transform;
    return store.subscribe((state) => {
      if (state.transform === prevTransform) return;
      prevTransform = state.transform;
      scale.setZoom(state.transform[2]);
    });
  }, [store, scale, initialZoom]);
}
