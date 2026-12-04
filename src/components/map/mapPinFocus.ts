import { createContext, useContext } from 'react';
import { useStore } from 'zustand';
import { createStore, type StoreApi } from 'zustand/vanilla';

/**
 * Stato di selezione/focus dei pin, FUORI dai `data` dei nodi React Flow (PERF, INP
 * del click su un pin). Se `selected`/`dimmed` stessero nei `data`, ogni selezione
 * cambierebbe il flag su quasi tutti i pin → nuovi oggetti nodo → React Flow
 * ricreerebbe i nodi interni azzerandone `measured` (nessun `onNodesChange`) e li
 * rimisurerebbe tutti. Qui ogni pin si iscrive con un selettore che restituisce un
 * primitivo: si ri-renderizza solo il pin il cui stato cambia davvero, e i nodi
 * React Flow restano identici.
 */
export interface MapPinFocusState {
  /** Luogo selezionato (pin in evidenza). */
  selectedId: string | null;
  /** Focus mode: luoghi collegati alla selezione; `null` = nessun focus (mappa piena). */
  relatedIds: ReadonlySet<string> | null;
}

export type MapPinFocusStore = StoreApi<MapPinFocusState>;

export function createMapPinFocusStore(): MapPinFocusStore {
  return createStore<MapPinFocusState>(() => ({ selectedId: null, relatedIds: null }));
}

export const MapPinFocusContext = createContext<MapPinFocusStore | null>(null);

/** Store di riserva per pin resi fuori da una mappa (nessun focus). */
const EMPTY_STORE = createMapPinFocusStore();

export type PinFocus = 'selected' | 'dimmed' | 'none';

/** Stato di focus del pin `id`: ri-renderizza il chiamante solo quando cambia. */
export function usePinFocus(id: string): PinFocus {
  const store = useContext(MapPinFocusContext) ?? EMPTY_STORE;
  return useStore(store, (s) =>
    s.selectedId === id
      ? 'selected'
      : s.relatedIds && !s.relatedIds.has(id)
        ? 'dimmed'
        : 'none',
  );
}
