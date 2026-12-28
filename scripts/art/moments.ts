import { portraitColor } from './palette';
import { C, F, L, clip, dark, light, rays, resetIds, rng, star } from './draw';
import { draw, mount, scenery, smallItems, type Ctx, type Sketch } from './compose';
import { INK, at, cel } from './glyphs';

/**
 * Eventi e percorsi: nessuna riga a mano, la scena nasce dai dati del mondo. Un evento mostra il luogo in cui accade
 * (il suo disegno, da un'inquadratura diversa) e chi vi partecipa; un percorso mostra le tappe sulla carta e chi viaggia.
 */
export interface Backdrop { id: string; sketch: Sketch }
export interface Moment {
  place: Backdrop;
  /** Id dei personaggi con un aspetto, in ordine di importanza nell'evento. */
  cast: string[];
  /** Schieramenti di uno scontro: le due parti stanno una di fronte all'altra. Chi vince non si vede. */
  sides?: [string[], string[]];
  /** Simboli della tecnica citata nel testo dell'evento. */
  power?: string[];
  mourning?: boolean;
}

const W = 480, H = 360;
const frame = (body: string) => mount(W, H, body);
/** Il busto di un personaggio (riquadro 400 × 500 centrato), con i piedi fuori dal bordo inferiore. */
const bust = (id: string, x: number, k: number, ctx: Ctx, key: string, sad = false) => at(x, H - 262 * k, k, draw(`who/${id}${sad && HAPPY.has(ctx.looks.get(id)?.face?.mouth ?? '') ? '{mouth=frown}' : ''}@0,0,1`, ctx, key));
/** Bocche che stonano in un lutto. */
const HAPPY = new Set(['smile', 'grin', 'biggrin', 'smirk', 'open', 'wide', 'teeth', 'cat']);

const SOLO: [number, number][] = [[240, 0.68]];
const DUO: [number, number][] = [[162, 0.6], [324, 0.56]];
const TRIO: [number, number][] = [[240, 0.6], [112, 0.47], [368, 0.47]];
const CAST = [SOLO, SOLO, DUO, TRIO];

export function moment(id: string, m: Moment, ctx: Ctx): string {
  resetIds();
  const r = rng(id);
  r(); r(); r();
  // Stesso luogo, inquadratura diversa da evento a evento: si avvicina e si sposta, senza specchiare insegne e numeri.
  const zoom = 1 + Math.round(r() * 5) * 0.07, [px, py] = pan(smallItems(m.place.id, m.place.sketch), zoom, r(), r());
  const view = `<g transform="translate(${-px} ${-py}) scale(${zoom.toFixed(2)})">${scenery(m.place.id, m.place.sketch, ctx)}</g>`;
  const veil = m.mourning ? F(`M0 0H${W}V${H}H0Z`, '#1c1a44', 0.34) + L('M60 40 l-10 34 M150 20 l-10 34 M250 54 l-10 34 M340 18 l-10 34 M430 60 l-10 34 M110 120 l-10 34 M400 140 l-10 34', '#cfd8ff', 3, 0.5) : '';
  const power = (at0: string) => (m.power?.length ? G2(at0, m.power.map((t) => draw(t, ctx, id)).join('')) : '');
  if (m.sides) {
    const [a, b] = m.sides.map((s) => s.slice(0, 2));
    const clash = CLASH[Math.floor(r() * CLASH.length)](m.power?.length ? 1 : 0.8);
    const group = (ids: string[], x: number, out: number) => ids.map((c, i) => (i ? bust(c, x + out * 78, 0.42, ctx, id) : '')).join('') + (ids[0] ? bust(ids[0], x, 0.6, ctx, id) : '');
    return frame(view + veil + clash + power('translate(240 128) scale(.56)') + group(a, 132, -1) + group(b, 348, 1));
  }
  const cast = m.cast.slice(0, 3), spots = CAST[cast.length] ?? [];
  const glow = m.power?.length ? rays(cast.length === 1 ? 352 : 240, 120, 16, 260, 0.1, '#ffffff', 0.35) : '';
  return frame(view + veil + glow + power(`translate(${cast.length > 1 ? 240 : cast.length ? 362 : 240} ${cast.length ? 112 : 170}) scale(${cast.length ? 0.5 : 0.8})`) + [...cast.keys()].reverse().map((i) => bust(cast[i], cast.length === 1 && m.power?.length ? 176 : spots[i][0], spots[i][1], ctx, id, m.mourning)).join(''));
}
/** Spostamento dell'inquadratura: tra nove possibili, partendo da quello estratto, il primo che taglia meno simboli piccoli. */
function pan(marks: number[][], zoom: number, u: number, v: number): [number, number] {
  let best: [number, number] = [0, 0], least = Infinity;
  for (let i = 0; i < 9; i += 1) {
    const px = Math.round((W * zoom - W) * ((u + (i % 3) / 3) % 1)), py = Math.round((H * zoom - H) * ((v + Math.floor(i / 3) / 3) % 1) * 0.8);
    const cost = marks.reduce((sum, q) => {
      const [x0, y0, x1, y1] = [q[0] * zoom - px, q[1] * zoom - py, q[2] * zoom - px, q[3] * zoom - py];
      const seen = Math.max(0, Math.min(x1, W) - Math.max(x0, 0)) * Math.max(0, Math.min(y1, H) - Math.max(y0, 0)) / ((x1 - x0) * (y1 - y0));
      return sum + (seen > 0.04 && seen < 0.96 ? 1 - seen : 0);
    }, 0);
    if (cost < least - 0.001) { least = cost; best = [px, py]; }
  }
  return best;
}
/** Fondali degli scontri: lampo d'impatto, campo diviso dal fulmine, colpi incrociati. */
const CLASH: ((k: number) => string)[] = [
  (k) => at(240, 146, k, C(0, 0, 112, '#fff6d8', 0.35) + F(star(0, 0, 150, 0.44, 13, -76), '#ffd24a', 0.95) + L(star(0, 0, 150, 0.44, 13, -76), INK, 5) + F(star(0, 0, 92, 0.46, 11, -60), '#ffffff')),
  () => {
    const bolt = 'M262 -10 L224 88 L256 98 L212 196 L250 206 L196 372';
    return F(`${bolt} H-10 V-10Z`, '#ff7a3a', 0.26) + F(`${bolt} H490 V-10Z`, '#3a6aff', 0.28) + L(bolt, INK, 22) + L(bolt, '#ffe45a', 13) + L(bolt, '#ffffff', 5);
  },
  (k) => at(240, 140, k, F('M-196 118 C-90 40 60 -60 190 -128 C90 -26 -60 76 -196 118Z M196 118 C90 40 -60 -60 -190 -128 C-90 -26 60 76 196 118Z', '#ffffff', 0.96) + L('M-196 118 C-90 40 60 -60 190 -128 C90 -26 -60 76 -196 118Z M196 118 C90 40 -60 -60 -190 -128 C-90 -26 60 76 196 118Z', INK, 6) + F(star(0, 0, 66, 0.4, 9, -40), '#ffd24a') + L(star(0, 0, 66, 0.4, 9, -40), INK, 5)),
];
const G2 = (t: string, s: string) => `<g transform="${t}">${s}</g>`;

export interface Journey { stops: Backdrop[]; travellers: string[]; color?: string }

const SPOTS: Record<number, [number, number, number][]> = {
  1: [[240, 128, 88]], 2: [[150, 124, 72], [336, 116, 72]], 3: [[118, 142, 58], [244, 92, 58], [368, 146, 58]],
};

/** Carta con le tappe principali in tondo, il sentiero tratteggiato e chi viaggia in primo piano. */
export function journey(id: string, j: Journey, ctx: Ctx): string {
  resetIds();
  const r = rng(id);
  r(); r(); r();
  const paper = '#ead2a0', ink = '#a8844e', c = j.color ? portraitColor(j.color, 'red') : '#d8433a';
  const sheet = `<rect width="${W}" height="${H}" fill="${paper}"/>` + F(`M0 0H${W}V${H}H0Z M18 16 C120 26 220 10 330 20 C400 26 440 14 464 18 C458 120 470 230 462 342 C330 350 210 336 120 346 C80 350 40 340 16 344 C24 230 10 120 18 16Z`, dark(paper, 0.22), 0.8).replace('<path ', '<path fill-rule="evenodd" ')
    + L('M120 0 V360 M240 0 V360 M360 0 V360 M0 120 H480 M0 240 H480', dark(paper, 0.16), 2, 0.7);
  let relief = '';
  for (let i = 0; i < 9; i += 1) { const x = Math.round(30 + r() * 420), y = Math.round(30 + r() * 230); relief += r() > 0.5 ? L(`M${x - 16} ${y + 9} L${x - 4} ${y - 9} L${x + 4} ${y + 2} L${x + 11} ${y - 6} L${x + 20} ${y + 9}`, ink, 3, 0.75) : L(`M${x - 18} ${y} q6 -7 12 0 t12 0 t12 0`, ink, 3, 0.75); }
  const rose = at(430, 52, 1, C(0, 0, 21, light(paper, 0.4), 1, ` stroke="${ink}" stroke-width="3"`) + F('M0 -26 L6 0 L0 26 L-6 0Z', c) + F('M0 26 L6 0 H-6Z', '#f8f2e0') + L('M0 -26 L6 0 L0 26 L-6 0Z', INK, 2));
  const spots = SPOTS[j.stops.length] ?? [];
  const pts = [[14, 268], ...spots.map(([x, y]) => [x, y]), [472, 262]];
  const way = pts.slice(1).map(([x, y], i) => { const [a, b] = pts[i]; return `${i ? '' : `M${a} ${b}`} Q${Math.round((a + x) / 2 + (i % 2 ? 14 : -14))} ${Math.round((b + y) / 2 + (i % 2 ? -40 : 46))} ${x} ${y}`; }).join('');
  const dash = (k: string, w: number) => L(way, k, w).replace('<path ', '<path stroke-dasharray="20 15" ');
  const seals = spots.map(([x, y, d], i) => {
    const hole = `M${x - d} ${y} a${d} ${d} 0 1 1 ${2 * d} 0 a${d} ${d} 0 1 1 ${-2 * d} 0Z`, k = (2 * d) / H;
    return C(x, y + 5, d + 8, '#5a3a1a', 0.35) + clip(hole, `<g transform="translate(${(x - (W * k) / 2).toFixed(1)} ${y - d}) scale(${k.toFixed(3)})">${scenery(j.stops[i].id, j.stops[i].sketch, ctx)}</g>`)
      + C(x, y, d, 'none', 1, ` stroke="${INK}" stroke-width="12"`) + C(x, y, d, 'none', 1, ` stroke="${light(c, 0.25)}" stroke-width="6"`);
  }).join('');
  const last = spots[spots.length - 1];
  const pin = last ? at(last[0], last[1] - last[2] - 10, 0.5, cel('M0 40 C-34 -4 -36 -44 0 -48 C36 -44 34 -4 0 40Z', c, { k: 8, hi: 6, w: 7 }) + C(0, -14, 13, '#ffffff', 1, ` stroke="${INK}" stroke-width="5"`)) : '';
  const people = j.travellers.slice(0, 3), row: [number, number][] = people.length > 2 ? [[240, 0.46], [150, 0.4], [330, 0.4]] : people.length > 1 ? [[190, 0.46], [296, 0.44]] : [[240, 0.5]];
  return frame(sheet + relief + rose + dash(INK, 13) + dash(c, 7) + seals + pin + [...people.keys()].reverse().map((i) => bust(people[i], row[i][0], row[i][1], ctx, id)).join(''));
}
