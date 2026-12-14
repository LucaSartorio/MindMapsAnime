/**
 * Layout puro del Multiverso (home V15): anelli concentrici attorno al simbolo centrale.
 * I mondi disponibili riempiono gli anelli interni, quelli in arrivo (`locked`) anelli esterni separati da un vuoto
 * visibile. Le orbite sono solo grafiche, non relazioni canoniche. Nessuna dipendenza da DOM/React: deterministico
 * (nodi ordinati per `id`, quindi identico in tutte le lingue e a ogni render) e testato in
 * `scripts/multiverse-layout.test.ts`.
 *
 * Compromesso di scala: il raggio dei nodi è costante fino a `SHRINK_FROM` mondi, poi scende di poco (mai sotto
 * `MIN_NODE_R`). Il `viewBox` cresce con il numero di anelli: con 33 mondi misura ~480 unità (a 320 px di viewport
 * un nodo di 44 unità resta ≥ 24 px); oltre ~45 mondi il fit iniziale su mobile scende sotto i 24 px per nodo e
 * l'uso passa da zoom (pulsanti/pinch) e ricerca; la lista testuale resta l'alternativa.
 */

export interface LayoutInput {
  id: string;
  locked: boolean;
}

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  r: number;
  /** Indice dell'anello in `rings` (0 = più interno). */
  ring: number;
  locked: boolean;
}

export interface LayoutRing {
  radius: number;
  locked: boolean;
}

export interface MultiverseLayout {
  nodes: LayoutNode[];
  rings: LayoutRing[];
  viewBox: { x: number; y: number; w: number; h: number };
  /** Raggio riservato al simbolo centrale. */
  centerR: number;
}

export interface LayoutOptions {
  nodeR?: number;
  /** Spazio minimo tra due nodi (unità del viewBox). */
  gap?: number;
  centerR?: number;
  /** Vuoto extra tra l'ultimo anello disponibile e il primo anello bloccato. */
  lockedGap?: number;
  margin?: number;
}

export const LAYOUT_DEFAULTS = {
  nodeR: 22,
  gap: 8,
  centerR: 56,
  lockedGap: 24,
  margin: 12,
} as const;

const SHRINK_FROM = 60;
const MIN_NODE_R = 18;

/** Raggio effettivo dei nodi per `n` mondi (costante fino a 60, poi cala di 0,1 per mondo, minimo 18). */
export function nodeRadiusFor(n: number, base: number = LAYOUT_DEFAULTS.nodeR): number {
  if (n <= SHRINK_FROM) return base;
  return Math.max(Math.min(base, MIN_NODE_R), base - (n - SHRINK_FROM) * 0.1);
}

/** Quanti nodi (distanza minima `minD` tra i centri) stanno su un anello di raggio `R`. */
function capacity(R: number, minD: number): number {
  const ratio = minD / (2 * R);
  if (ratio >= 1) return 1;
  return Math.max(1, Math.floor(Math.PI / Math.asin(ratio) + 1e-9));
}

/**
 * Sceglie quanti anelli usare per `n` nodi a partire da `base`: per ogni numero di anelli `k` cerca il raggio esterno
 * minimo che li contiene (anelli distanti `step`, il più interno ≥ `base`) e prende il `k` con l'estensione minore,
 * così il viewBox resta il più piccolo possibile (nodi più grandi a schermo). Parità → meno anelli.
 */
function planRings(n: number, base: number, step: number, minD: number): { radii: number[]; caps: number[] } {
  let best: { radii: number[]; caps: number[] } | null = null;
  for (let k = 1; k <= 24; k++) {
    let outer = base + (k - 1) * step;
    for (;;) {
      const radii = Array.from({ length: k }, (_, j) => outer - (k - 1 - j) * step);
      const caps = radii.map((R) => capacity(R, minD));
      if (caps.reduce((a, b) => a + b, 0) >= n) {
        if (!best || radii[k - 1] < best.radii[best.radii.length - 1] - 1e-9) best = { radii, caps };
        break;
      }
      outer += 1;
    }
    // Con più anelli l'estensione non può più scendere in modo utile: capacità >= n già con un solo anello piccolo.
    if (best && best.radii.length < k) break;
  }
  return best as { radii: number[]; caps: number[] };
}

/** Ripartisce `n` nodi sugli anelli in proporzione alla capacità (densità uniforme), mai oltre la capacità. */
function distribute(n: number, caps: number[]): number[] {
  const total = caps.reduce((a, b) => a + b, 0);
  const exact = caps.map((c) => (n * c) / total);
  const counts = exact.map(Math.floor);
  let left = n - counts.reduce((a, b) => a + b, 0);
  const order = exact
    .map((e, i) => ({ i, frac: e - Math.floor(e) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length) {
    const { i } = order[k];
    if (counts[i] < caps[i]) {
      counts[i] += 1;
      left -= 1;
    }
  }
  return counts;
}

export function layoutMultiverse(inputs: LayoutInput[], opts: LayoutOptions = {}): MultiverseLayout {
  const gap = opts.gap ?? LAYOUT_DEFAULTS.gap;
  const centerR = opts.centerR ?? LAYOUT_DEFAULTS.centerR;
  const margin = opts.margin ?? LAYOUT_DEFAULTS.margin;
  const r = nodeRadiusFor(inputs.length, opts.nodeR ?? LAYOUT_DEFAULTS.nodeR);
  const lockedGap = opts.lockedGap ?? LAYOUT_DEFAULTS.lockedGap;
  const minD = 2 * r + gap;
  // Distanza radiale minima tra anelli: nessuna sovrapposizione tra anelli vicini qualunque sia lo sfasamento.
  const step = minD + 4;

  const sorted = [...inputs].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const groups: { locked: boolean; ids: string[] }[] = [
    { locked: false, ids: sorted.filter((n) => !n.locked).map((n) => n.id) },
    { locked: true, ids: sorted.filter((n) => n.locked).map((n) => n.id) },
  ];

  const nodes: LayoutNode[] = [];
  const rings: LayoutRing[] = [];
  let radius = centerR + gap + r; // il primo anello lascia `gap` dal simbolo centrale
  let first = true;
  let lastRadius = 0;

  for (const group of groups) {
    if (group.ids.length === 0) continue;
    if (!first && group.locked) radius = lastRadius + step + lockedGap;
    const { radii, caps } = planRings(group.ids.length, radius, step, minD);
    const counts = distribute(group.ids.length, caps);
    let cursor = 0;
    radii.forEach((Rk, k) => {
      const count = counts[k];
      if (count === 0) return;
      const ringIndex = rings.length;
      rings.push({ radius: Rk, locked: group.locked });
      // Sfasamento per anello: partenza dall'alto + mezzo passo sugli anelli dispari + deriva costante.
      const offset = -Math.PI / 2 + (ringIndex % 2 ? Math.PI / count : 0) + ringIndex * 0.37;
      for (let j = 0; j < count; j++) {
        const a = offset + (2 * Math.PI * j) / count;
        nodes.push({
          id: group.ids[cursor++],
          x: round(Rk * Math.cos(a)),
          y: round(Rk * Math.sin(a)),
          r,
          ring: ringIndex,
          locked: group.locked,
        });
      }
      lastRadius = Rk;
    });
    first = false;
  }

  const extent = Math.ceil((rings.length ? lastRadius + r : centerR) + margin);
  return { nodes, rings, viewBox: { x: -extent, y: -extent, w: extent * 2, h: extent * 2 }, centerR };
}

const round = (v: number) => Math.round(v * 1000) / 1000;
