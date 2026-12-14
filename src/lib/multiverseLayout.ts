/**
 * Layout puro del Multiverso (home V15): orbite ELLITTICHE calcolate in pixel sul riquadro misurato, centrate in (0,0)
 * (`x ∈ [-width/2, width/2]`). I mondi disponibili stanno su un'ellisse interna (~58% dello spazio), quelli in arrivo
 * (`locked`) su una o più ellissi esterne vicino al bordo (~90%); più anelli quando i mondi crescono, poi i nodi
 * si rimpiccioliscono fino ai minimi (disponibili 44 px, in arrivo 24 px) e, solo oltre, il contenuto si allarga
 * oltre il riquadro (`width`/`height` restituiti > riquadro: la vista lo adatta, ricerca/zoom fanno il resto).
 * Le orbite sono solo grafiche, non relazioni canoniche.
 *
 * Le etichette (pillole) sono posizionate qui con un passaggio di collisione: sotto / sopra / a lato del nodo, la prima
 * posizione che non tocca nessun nodo né altra etichetta già piazzata e resta nel riquadro; altrimenti `visible=false`
 * (la vista la mostra solo su hover, focus, selezione, ricerca o zoom, con `anchor` già calcolata).
 *
 * Nessuna dipendenza da DOM/React: deterministico (nodi ordinati per `id`; le posizioni dei nodi non dipendono dal testo
 * delle etichette) e testato in `scripts/multiverse-layout.test.ts`.
 */

export interface LayoutInput {
  id: string;
  locked: boolean;
  /** Testo dell'etichetta (titolo localizzato); senza, si stima su `id`. */
  label?: string;
}

export type LabelAnchor = 'below' | 'above' | 'right' | 'left';

/** Pillola dell'etichetta: rettangolo (angolo in alto a sinistra) in pixel del riquadro, a zoom 1. */
export interface LabelBox {
  /** Angolo in alto a sinistra, in unità di contenuto. */
  x: number;
  y: number;
  /** Dimensioni in pixel di schermo (la pillola non scala con lo zoom): in contenuto valgono `w * labelScale`. */
  w: number;
  h: number;
  anchor: LabelAnchor;
  visible: boolean;
}

export interface LayoutNode {
  id: string;
  x: number;
  y: number;
  r: number;
  /** Indice dell'anello in `rings` (0 = più interno). */
  ring: number;
  locked: boolean;
  label: LabelBox;
}

export interface LayoutRing {
  rx: number;
  ry: number;
  locked: boolean;
}

export interface MultiverseLayout {
  nodes: LayoutNode[];
  rings: LayoutRing[];
  /** Ellisse interna tenue (solo decorativa). */
  inner: { rx: number; ry: number };
  /** Raggi dal centro a ogni mondo disponibile. */
  spokes: { id: string; x: number; y: number }[];
  /** Dimensione del contenuto: uguale al riquadro, oppure maggiore se i nodi minimi non ci stanno. */
  width: number;
  height: number;
  /** Raggio riservato al simbolo centrale (simbolo + scritta). */
  centerR: number;
  /** Raggio del simbolo centrale. */
  markR: number;
  availableR: number;
  lockedR: number;
  /**
   * Unità di contenuto per pixel di schermo alla vista iniziale (1, oppure > 1 se il contenuto supera il riquadro).
   * Le pillole hanno dimensioni in pixel di schermo (`label.w/h`); in unità di contenuto occupano `w * labelScale`.
   */
  labelScale: number;
}

export interface LayoutOptions {
  width: number;
  height: number;
  /** Spazio minimo tra due nodi. */
  gap?: number;
  margin?: number;
}

export const LABEL_FONT = 12;
export const LABEL_H = 20;
const LABEL_PAD_X = 8;
export const LABEL_GAP = 8;

/** Larghezza stimata (per eccesso) di una scritta: tabella per classi di caratteri, deterministica. */
export function estimateTextWidth(text: string, font: number = LABEL_FONT): number {
  let em = 0;
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    if (c >= 0x2e80) em += 1;
    else if ('MW@%'.includes(ch)) em += 0.92;
    else if ('mw'.includes(ch)) em += 0.86;
    else if (ch >= 'A' && ch <= 'Z') em += 0.72;
    else if ('il.,:;!|\'`'.includes(ch)) em += 0.32;
    else if (ch === ' ') em += 0.32;
    else if (ch >= '0' && ch <= '9') em += 0.64;
    else em += 0.62;
  }
  return em * font;
}

export function labelWidth(text: string): number {
  return Math.ceil(estimateTextWidth(text) + 2 * LABEL_PAD_X);
}

interface Profile {
  rA: number;
  minA: number;
  rL: number;
  minL: number;
  markR: number;
}
const COMPACT: Profile = { rA: 26, minA: 22, rL: 12, minL: 12, markR: 24 };
const WIDE: Profile = { rA: 36, minA: 22, rL: 15, minL: 12, markR: 30 };
const COMPACT_BELOW = 600;
const FA = 0.58; // ellisse disponibili / spazio utile (desktop); su mobile 0,62 per dare più perimetro ai nodi grandi
const FA_COMPACT = 0.62;
const FL = 0.9; // ellisse in arrivo più esterna / spazio utile

const round = (v: number) => Math.round(v * 1000) / 1000;
const byId = (a: LayoutInput, b: LayoutInput) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

/** Perimetro di un'ellisse (Ramanujan). */
const perimeter = (rx: number, ry: number) => {
  const h = ((rx - ry) * (rx - ry)) / ((rx + ry) * (rx + ry));
  return Math.PI * (rx + ry) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
};
const capacity = (rx: number, ry: number, minD: number) => Math.max(1, Math.floor(perimeter(rx, ry) / (minD * 1.08)));

/** Ripartisce `n` nodi sugli anelli in proporzione alla capacità (densità uniforme), mai oltre la capacità. */
function distribute(n: number, caps: number[]): number[] {
  const total = caps.reduce((a, b) => a + b, 0);
  const exact = caps.map((c) => (n * c) / total);
  const counts = exact.map(Math.floor);
  let left = n - counts.reduce((a, b) => a + b, 0);
  const order = exact.map((e, i) => ({ i, frac: e - Math.floor(e) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; left > 0; k = (k + 1) % order.length) {
    const { i } = order[k];
    if (counts[i] < caps[i]) {
      counts[i] += 1;
      left -= 1;
    }
  }
  return counts;
}

/** `count` punti equidistanti (a lunghezza d'arco) su un'ellisse, dal punto più alto, sfasati di `phase` passi. */
function arcPoints(rx: number, ry: number, count: number, phase: number): { x: number; y: number }[] {
  const M = 720;
  const px: number[] = [];
  const py: number[] = [];
  const cum: number[] = [0];
  for (let i = 0; i <= M; i++) {
    const t = -Math.PI / 2 + (2 * Math.PI * i) / M;
    px.push(rx * Math.cos(t));
    py.push(ry * Math.sin(t));
    if (i > 0) cum.push(cum[i - 1] + Math.hypot(px[i] - px[i - 1], py[i] - py[i - 1]));
  }
  const total = cum[M];
  const out: { x: number; y: number }[] = [];
  let seg = 0;
  for (let j = 0; j < count; j++) {
    const s = (((j + phase) / count) % 1) * total;
    while (seg < M - 1 && cum[seg + 1] < s) seg += 1;
    const f = (s - cum[seg]) / Math.max(1e-9, cum[seg + 1] - cum[seg]);
    out.push({ x: px[seg] + (px[seg + 1] - px[seg]) * f, y: py[seg] + (py[seg + 1] - py[seg]) * f });
  }
  return out;
}

interface Plan {
  rA: number;
  rL: number;
  rings: LayoutRing[];
  counts: number[];
}

/** Prova a sistemare `nA` + `nL` mondi in W×H coi raggi dati; `null` se non ci stanno. */
function plan(W0: number, W: number, H: number, nA: number, nL: number, rA: number, rL: number, gap: number, margin: number, centerR: number): Plan | null {
  const rings: LayoutRing[] = [];
  const counts: number[] = [];
  const minDA = 2 * rA + gap;
  const minDL = 2 * rL + gap;
  const stepA = minDA * 1.06 + 2;
  const stepL = minDL * 1.06 + 2;
  const exA = W / 2 - margin - rA;
  const eyA = H / 2 - margin - rA;
  const exL = W / 2 - margin - rL;
  const eyL = H / 2 - margin - rL;
  if (exA <= 0 || eyA <= 0 || exL <= 0 || eyL <= 0) return null;

  let outerAx = 0;
  let outerAy = 0;
  if (nA > 0) {
    const fa = W0 < COMPACT_BELOW ? FA_COMPACT : FA;
    const rx0 = fa * exA;
    const ry0 = Math.max(fa * eyA, centerR + rA + gap);
    const radii: { rx: number; ry: number; cap: number }[] = [];
    let total = 0;
    for (let j = 0; total < nA; j++) {
      const rx = rx0 + j * stepA;
      const ry = ry0 + j * stepA;
      if (rx > exA + 1e-6 || ry > eyA + 1e-6) return null;
      const cap = capacity(rx, ry, minDA);
      radii.push({ rx, ry, cap });
      total += cap;
    }
    const dist = distribute(nA, radii.map((r) => r.cap));
    radii.forEach((r, j) => {
      if (dist[j] === 0) return;
      rings.push({ rx: r.rx, ry: r.ry, locked: false });
      counts.push(dist[j]);
      outerAx = r.rx;
      outerAy = r.ry;
    });
  }

  if (nL > 0) {
    const radii: { rx: number; ry: number; cap: number }[] = [];
    let total = 0;
    for (let j = 0; total < nL; j++) {
      const rx = FL * exL - j * stepL;
      const ry = FL * eyL - j * stepL;
      // Separazione dal gruppo interno (o dal simbolo centrale se non ci sono mondi disponibili).
      const sep = nA > 0 ? rA + rL + gap + 2 : 0;
      if (nA > 0 ? rx < outerAx + sep || ry < outerAy + sep : ry < centerR + rL + gap || rx < centerR + rL + gap) return null;
      const cap = capacity(rx, ry, minDL);
      radii.push({ rx, ry, cap });
      total += cap;
    }
    const dist = distribute(nL, radii.map((r) => r.cap));
    // Dal più interno al più esterno (l'indice di anello cresce verso il bordo).
    for (let j = radii.length - 1; j >= 0; j--) {
      if (dist[j] === 0) continue;
      rings.push({ rx: radii[j].rx, ry: radii[j].ry, locked: true });
      counts.push(dist[j]);
    }
  }
  return { rA, rL, rings, counts };
}

export function layoutMultiverse(inputs: LayoutInput[], opts: LayoutOptions): MultiverseLayout {
  const gap = opts.gap ?? 6;
  const margin = opts.margin ?? 10;
  const W0 = Math.max(1, Math.round(opts.width));
  const H0 = Math.max(1, Math.round(opts.height));
  const prof = W0 < COMPACT_BELOW ? COMPACT : WIDE;
  const centerR = prof.markR + 22;

  const sorted = [...inputs].sort(byId);
  const avail = sorted.filter((n) => !n.locked);
  const locked = sorted.filter((n) => n.locked);

  let W = W0;
  let H = H0;
  let chosen: Plan | null = null;
  if (sorted.length) {
    const levels = Math.max(Math.ceil((prof.rA - prof.minA) / 2), prof.rL - prof.minL);
    for (let s = 1, guard = 0; !chosen && guard < 400; s += 0.1, guard++) {
      W = Math.round(W0 * s);
      H = Math.round(H0 * s);
      for (let i = 0; i <= levels && !chosen; i++) {
        chosen = plan(W0, W, H, avail.length, locked.length, Math.max(prof.minA, prof.rA - 2 * i), Math.max(prof.minL, prof.rL - i), gap, margin, centerR);
      }
    }
  }
  const rA = chosen?.rA ?? prof.rA;
  const rL = chosen?.rL ?? prof.rL;
  const rings = chosen?.rings ?? [];

  // Nodi: anelli disponibili poi in arrivo, ognuno con gli id nell'ordine ordinato.
  const nodes: LayoutNode[] = [];
  const queueA = [...avail];
  const queueL = [...locked];
  rings.forEach((ring, k) => {
    const count = chosen!.counts[k];
    const src = ring.locked ? queueL : queueA;
    const pts = arcPoints(ring.rx, ring.ry, count, (k % 2) * 0.5);
    pts.forEach((p) => {
      const inp = src.shift()!;
      const box: LabelBox = { x: 0, y: 0, w: labelWidth(inp.label ?? inp.id), h: LABEL_H, anchor: 'below', visible: false };
      nodes.push({ id: inp.id, x: round(p.x), y: round(p.y), r: ring.locked ? rL : rA, ring: k, locked: ring.locked, label: box });
    });
  });

  // Le etichette sono disegnate a dimensione di schermo costante: se il contenuto supera il riquadro (scala < 1),
  // in unità di contenuto occupano di più, e le collisioni vanno calcolate così.
  const labelScale = Math.max(W / W0, H / H0);
  placeLabels(nodes, W, H, centerR, labelScale);

  return {
    nodes,
    rings: rings.map((r) => ({ rx: round(r.rx), ry: round(r.ry), locked: r.locked })),
    inner: { rx: round(Math.max(centerR + 8, 0.3 * (W / 2))), ry: round(Math.max(centerR + 8, 0.3 * (H / 2))) },
    spokes: nodes.filter((n) => !n.locked).map((n) => ({ id: n.id, x: n.x, y: n.y })),
    width: W,
    height: H,
    centerR,
    markR: prof.markR,
    availableR: rA,
    lockedR: rL,
    labelScale,
  };
}

const rectsOverlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }, pad: number) =>
  a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

/** Il rettangolo tocca il cerchio (centro `cx,cy`, raggio `r`) a meno di `pad`? */
function rectHitsCircle(b: { x: number; y: number; w: number; h: number }, cx: number, cy: number, r: number, pad: number): boolean {
  const nx = Math.max(b.x, Math.min(cx, b.x + b.w));
  const ny = Math.max(b.y, Math.min(cy, b.y + b.h));
  return Math.hypot(nx - cx, ny - cy) < r + pad;
}

/** Riquadro dell'etichetta in unità di contenuto (`f` = unità di contenuto per pixel di schermo). */
function boxFor(n: LayoutNode, anchor: LabelAnchor, f: number): { x: number; y: number; w: number; h: number } {
  const w = n.label.w * f;
  const h = n.label.h * f;
  const g = LABEL_GAP * f;
  switch (anchor) {
    case 'below':
      return { x: n.x - w / 2, y: n.y + n.r + g, w, h };
    case 'above':
      return { x: n.x - w / 2, y: n.y - n.r - g - h, w, h };
    case 'right':
      return { x: n.x + n.r + g, y: n.y - h / 2, w, h };
    default:
      return { x: n.x - n.r - g - w, y: n.y - h / 2, w, h };
  }
}

/** Posizioni candidate in ordine di preferenza: sotto, sopra, poi verso l'esterno e verso l'interno. */
function candidates(n: LayoutNode): LabelAnchor[] {
  const out: LabelAnchor[] = ['below', 'above'];
  return n.x >= 0 ? [...out, 'right', 'left'] : [...out, 'left', 'right'];
}

function placeLabels(nodes: LayoutNode[], W: number, H: number, centerR: number, f: number) {
  const placed: { x: number; y: number; w: number; h: number }[] = [];
  const inside = (b: { x: number; y: number; w: number; h: number }) =>
    b.x >= -W / 2 + 2 && b.x + b.w <= W / 2 - 2 && b.y >= -H / 2 + 2 && b.y + b.h <= H / 2 - 2;
  const order = [...nodes.filter((n) => !n.locked), ...nodes.filter((n) => n.locked)];
  for (const n of order) {
    let fallback: LabelAnchor | null = null;
    let done = false;
    for (const anchor of candidates(n)) {
      const b = boxFor(n, anchor, f);
      if (!inside(b)) continue;
      fallback ??= anchor;
      if (rectHitsCircle(b, 0, 0, centerR, 2)) continue;
      if (nodes.some((o) => rectHitsCircle(b, o.x, o.y, o.r, 3))) continue;
      if (placed.some((o) => rectsOverlap(b, o, 3))) continue;
      n.label = { ...n.label, x: round(b.x), y: round(b.y), anchor, visible: true };
      placed.push(b);
      done = true;
      break;
    }
    if (!done) {
      const anchor = fallback ?? 'below';
      const p = boxFor(n, anchor, f);
      n.label = { ...n.label, x: round(p.x), y: round(p.y), anchor, visible: false };
    }
  }
}
