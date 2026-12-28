import { create } from 'zustand';
import {
  emptyData,
  pushHistory,
  setHistoryEnabled,
  toggleFav,
  type FavCategory,
  type HistoryItem,
  type MyUniverseData,
} from '@/lib/myUniverseCore';

/**
 * Store di My Universe (preferiti + cronologia), solo browser. Chiave versionata: un cambio di formato = nuova chiave.
 *
 * SSR/idratazione: lo stato iniziale è VUOTO e `loaded` è `false` sia sul server sia nel primo render del client
 * (zustand usa lo stato iniziale per entrambi); `load()` legge il localStorage solo in un effect, dopo l'idratazione,
 * quindi i pulsanti mostrano uno stato neutro (non premuto, stessa dimensione) finché `loaded` non diventa `true`.
 * Storage non disponibile / quota piena: errori ignorati (i dati restano in memoria per la sessione). JSON corrotto: reset.
 */
export const MY_UNIVERSE_KEY = 'animapverse.myUniverse.v1';

interface MyUniverseState extends MyUniverseData {
  loaded: boolean;
  load: () => void;
  toggle: (category: FavCategory, key: string) => void;
  remove: (category: FavCategory, key: string) => void;
  visit: (item: HistoryItem) => void;
  clearHistory: () => void;
  setHistoryEnabled: (enabled: boolean) => void;
  /** Sostituisce i dati (import già validato e fuso) e li salva. */
  replace: (data: MyUniverseData) => void;
}

const pick = (s: MyUniverseData): MyUniverseData => ({
  favourites: s.favourites,
  history: s.history,
  historyEnabled: s.historyEnabled,
});

/**
 * Legge e valida i dati salvati; il validatore è un chunk lazy (nessun byte nel JS critico finché non serve).
 * `null` = dati NON leggibili ora (chunk del validatore non scaricato, formato di una versione più recente): lo store
 * resta non caricato e non scrive nulla, così i dati salvati non vengono mai sovrascritti; il prossimo `load()` riprova.
 * Solo dati davvero corrotti (JSON non valido, formato sconosciuto) ripartono da vuoto.
 */
async function read(): Promise<MyUniverseData | null> {
  let parsed: unknown;
  try {
    const raw = localStorage.getItem(MY_UNIVERSE_KEY);
    if (!raw) return emptyData();
    parsed = JSON.parse(raw);
  } catch {
    return emptyData();
  }
  const v = typeof parsed === 'object' && parsed !== null ? (parsed as { v?: unknown }).v : undefined;
  if (typeof v === 'number' && v > 1) return null;
  if (v !== 1) return emptyData();
  try {
    return (await import('@/lib/myUniverseSanitize')).sanitizeData(parsed).data;
  } catch {
    return null;
  }
}

function write(data: MyUniverseData) {
  try {
    localStorage.setItem(MY_UNIVERSE_KEY, JSON.stringify({ v: 1, ...data }));
  } catch {
    /* storage non disponibile o quota piena: si resta in memoria */
  }
}

let listening = false;
let loading = false;

export const useMyUniverse = create<MyUniverseState>()((set, get) => {
  const commit = (data: MyUniverseData) => {
    set(data);
    write(data);
  };
  return {
    ...emptyData(),
    loaded: false,
    load: () => {
      if (get().loaded || loading) return;
      loading = true;
      void read().then((data) => {
        loading = false;
        // Un'azione già avvenuta nel frattempo non può esistere: i pulsanti sono neutri finché `loaded` è false.
        if (data) set({ ...data, loaded: true });
      });
      if (!listening && typeof window !== 'undefined') {
        listening = true;
        // Altre schede: stato sempre allineato (nessuna scrittura di ritorno).
        window.addEventListener('storage', (e) => {
          if (e.storageArea !== localStorage || (e.key !== MY_UNIVERSE_KEY && e.key !== null)) return;
          void read().then((d) => {
            if (d) set(d);
          });
        });
      }
    },
    toggle: (category, key) => {
      if (!get().loaded) return;
      const cur = pick(get());
      const next = toggleFav(cur, category, key);
      if (next !== cur) commit(next);
    },
    remove: (category, key) => {
      if (!get().loaded) return;
      const cur = pick(get());
      if (cur.favourites[category].includes(key)) commit(toggleFav(cur, category, key));
    },
    visit: (item) => {
      if (!get().loaded) return;
      const cur = pick(get());
      const next = pushHistory(cur, item);
      if (next !== cur && cur.history[0]?.path !== item.path) commit(next);
    },
    clearHistory: () => {
      if (get().loaded) commit({ ...pick(get()), history: [] });
    },
    setHistoryEnabled: (enabled) => {
      if (get().loaded) commit(setHistoryEnabled(pick(get()), enabled));
    },
    replace: (data) => {
      if (get().loaded) commit(data);
    },
  };
});
