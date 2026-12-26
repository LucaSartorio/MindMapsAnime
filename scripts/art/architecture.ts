/**
 * Edifici e paesaggi abitati che cambiano da luogo a luogo: stesso nome in `art.ts` (`houses`, `castle`, `island`…), ma
 * forma, altezze, tetti e colori scelti dal mondo e dall'id. Appoggiano a terra (y = 120), riquadro circa ±140.
 */
import { C, F, L, dark, light, mix } from './draw';
import { GLYPHS, INK, at, cel, col, col2, gold, tube, two, wood, type GlyphCtx } from './glyphs';
import { PLACES } from './places';

export interface Site { world: string; night: boolean; r: () => number }
export type Build = (k: GlyphCtx, s: Site) => string;
export const q = Math.round;
export const none: GlyphCtx = { c: '', c2: '', has: false, has2: false, arg: '' };
export const pick = <T,>(r: () => number, list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(r() * list.length))];
export const box = (x: number, y: number, w: number, h: number) => `M${q(x)} ${q(y)} h${q(w)} v${q(h)} h${-q(w)}Z`;
export const plant = (name: string, x: number, y: number, s: number, c = '') => at(x, y - 120 * s, s, (PLACES[name] ?? GLYPHS[name])({ ...none, c, has: Boolean(c) }));

/* ------------------------------------------------------------- dettagli */
export const glass = (s: Site) => (s.night ? '#ffe48a' : '#a8dcf4');
/** Finestra con telaio, croce e davanzale. */
export const pane = (x: number, y: number, w: number, h: number, g: string, arch = false) => {
  const d = arch ? `M${q(x - w / 2)} ${q(y + h)} V${q(y + w * 0.4)} C${q(x - w / 2)} ${q(y - w * 0.25)} ${q(x + w / 2)} ${q(y - w * 0.25)} ${q(x + w / 2)} ${q(y + w * 0.4)} V${q(y + h)}Z` : box(x - w / 2, y, w, h);
  return F(d, g) + L(`M${q(x)} ${q(y + 2)} V${q(y + h)} M${q(x - w / 2)} ${q(y + h * 0.5)} h${q(w)}`, INK, 2) + L(d, INK, 3.4) + L(`M${q(x - w / 2 - 2)} ${q(y + h + 2)} h${q(w + 4)}`, INK, 5) + L(`M${q(x - w / 2 - 1)} ${q(y + h + 2)} h${q(w + 2)}`, '#f4ecd8', 2);
};
export const door = (x: number, y: number, w: number, h: number, c = wood) => cel(`M${q(x - w / 2)} ${q(y)} V${q(y - h * 0.65)} C${q(x - w / 2)} ${q(y - h * 1.08)} ${q(x + w / 2)} ${q(y - h * 1.08)} ${q(x + w / 2)} ${q(y - h * 0.65)} V${q(y)}Z`, c, { k: 3, w: 3.6, hi: 3, inside: L(`M${q(x)} ${q(y)} V${q(y - h)}`, dark(c, 0.5), 2.4) }) + C(q(x + w * 0.24), q(y - h * 0.4), 2, gold);
export const flag = (x: number, y: number, c: string, h = 26) => L(`M${q(x)} ${q(y)} v${-h}`, INK, 5) + L(`M${q(x)} ${q(y)} v${-h}`, '#d8c8a0', 2) + cel(`M${q(x + 1)} ${q(y - h)} c8 -5 14 5 24 0 v13 c-10 5 -16 -5 -24 0Z`, c, { k: 2, w: 3, hi: 2 });
const smoke = (x: number, y: number) => [[0, 0, 5], [5, -9, 7], [0, -21, 9]].map(([a, b, e]) => C(q(x + a), q(y + b), e, '#ffffff', 0.75)).join('');
/** Filari di tegole dentro un tetto alto `h` che parte da y. */
export const tiles = (x0: number, x1: number, y: number, h: number, c: string) => { let d = ''; const rows = Math.max(1, q(h / 11)); for (let i = 1; i <= rows; i += 1) { const yy = q(y - h + (i * h) / (rows + 0.2)); d += `M${q(x0)} ${yy}`; for (let x = x0; x < x1; x += 10) d += 'q5 5 10 0'; } return L(d, dark(c, 0.42), 2.2); };
export const bricks = (x: number, y: number, w: number, h: number, c: string, r: () => number) => { let d = ''; const n = Math.max(2, q((w * h) / 900)); for (let i = 0; i < n; i += 1) d += `M${q(x + 5 + r() * (w - 20))} ${q(y + 6 + r() * (h - 12))} h${q(7 + r() * 5)} v5`; return L(d, dark(c, 0.3), 2.2); };

/* ----------------------------------------------------------------- case */
/** Una casa larga `w`, alta `h` (muri), con base in (0, 0). */
type House = (w: number, h: number, wall: string, roof: string, s: Site) => string;
const gable = (timber: boolean, steep = 0.62): House => (w, h, wall, roof, s) => {
  const a = w / 2, g = w * steep, beam = '#6a4630', floors = h > 58;
  const lines = timber ? L(`M${q(-a)} ${q(-h)} H${q(a)} M${q(-a)} ${q(-h * 0.5)} H${q(a)} M0 ${q(-h - g)} V${q(-h)} M${q(-a + 3)} 0 V${q(-h)} M${q(a - 3)} 0 V${q(-h)} M${q(-a)} ${q(-h * 0.5)} L${q(-a * 0.4)} ${q(-h)} M${q(a)} ${q(-h * 0.5)} L${q(a * 0.4)} ${q(-h)}`, beam, 4.4) : bricks(-a, -h, w, h, wall, s.r);
  return (s.r() > 0.45 ? cel(box(a * 0.36, -h - g * 0.86, 11, g * 0.6), '#a86a5a', { k: 3, w: 3.4, hi: 2 }) + (s.r() > 0.5 ? smoke(a * 0.36 + 6, -h - g * 0.98) : '') : '')
    + cel(`M${q(-a)} 0 V${q(-h)} L0 ${q(-h - g)} L${q(a)} ${q(-h)} V0Z`, wall, { k: 7, w: 4, inside: lines })
    + L(`M${q(-a - 8)} ${q(-h + 7)} L0 ${q(-h - g - 3)} L${q(a + 8)} ${q(-h + 7)}`, INK, 15) + L(`M${q(-a - 8)} ${q(-h + 7)} L0 ${q(-h - g - 3)} L${q(a + 8)} ${q(-h + 7)}`, roof, 8.4) + L(`M${q(-a - 8)} ${q(-h + 5)} L0 ${q(-h - g - 5)}`, light(roof, 0.45), 2.4)
    + pane(0, -h - g * 0.42, w * 0.19, w * 0.2, glass(s), true) + door(floors ? 0 : -a * 0.42, 0, w * 0.25, Math.min(34, h * 0.6)) + (floors ? pane(-a * 0.5, -h * 0.9, w * 0.19, h * 0.24, glass(s)) + pane(a * 0.5, -h * 0.9, w * 0.19, h * 0.24, glass(s)) : pane(a * 0.4, -h * 0.72, w * 0.24, h * 0.34, glass(s)));
};
const side: House = (w, h, wall, roof, s) => {
  const a = w / 2, g = Math.min(40, w * 0.42);
  return (s.r() > 0.4 ? cel(box(-a * 0.55, -h - g - 11, 12, g), '#a86a5a', { k: 3, w: 3.4, hi: 2 }) + (s.r() > 0.5 ? smoke(-a * 0.55 + 6, -h - g - 18) : '') : '')
    + cel(box(-a, -h, w, h), wall, { k: 7, w: 4, inside: bricks(-a, -h, w, h, wall, s.r) })
    + cel(`M${q(-a - 9)} ${q(-h + 5)} L${q(-a + 9)} ${q(-h - g)} H${q(a - 9)} L${q(a + 9)} ${q(-h + 5)}Z`, roof, { k: 6, w: 4, inside: tiles(-a - 12, a + 12, -h + 5, g, roof) })
    + door(0, 0, w * 0.22, Math.min(34, h * 0.68)) + pane(-a * 0.6, -h * 0.74, w * 0.2, h * 0.32, glass(s)) + pane(a * 0.6, -h * 0.74, w * 0.2, h * 0.32, glass(s));
};
export const eaves = (y: number, w: number, h: number, c: string) => cel(`M${q(-w)} ${q(y + 4)} C${q(-w * 0.7)} ${q(y - 2)} ${q(-w * 0.55)} ${q(y - h * 0.5)} ${q(-w * 0.42)} ${q(y - h)} H${q(w * 0.42)} C${q(w * 0.55)} ${q(y - h * 0.5)} ${q(w * 0.7)} ${q(y - 2)} ${q(w)} ${q(y + 4)} C${q(w * 0.6)} ${q(y + 9)} ${q(-w * 0.6)} ${q(y + 9)} ${q(-w)} ${q(y + 4)}Z`, c, { k: 5, w: 4, inside: tiles(-w, w, y + 4, h, c) }) + cel(box(-w * 0.46, y - h - 5, w * 0.92, 7), dark(c, 0.25), { k: 2, w: 3.4, hi: 2 });
export const nihon: House = (w, h, wall, roof, s) => {
  const a = w / 2, tall = h > 50;
  const body = cel(box(-a, -h * (tall ? 0.56 : 1), w, h * (tall ? 0.56 : 1)), wall, { k: 6, w: 4, inside: L(`M${q(-a + 3)} 0 V${q(-h)} M${q(a - 3)} 0 V${q(-h)} M${q(-a)} -5 H${q(a)}`, wood, 5) });
  const shoji = (x: number, y: number, ww: number, hh: number) => cel(box(x - ww / 2, y, ww, hh), s.night ? '#ffe48a' : '#fbf6e8', { k: 0, w: 3.4, hi: 2 }) + L(`M${q(x)} ${q(y)} v${q(hh)} M${q(x - ww / 2)} ${q(y + hh / 2)} h${q(ww)}`, wood, 2.4);
  if (!tall) return body + eaves(-h, a + 15, 24, roof) + shoji(0, -h * 0.68, w * 0.36, h * 0.68) + pane(-a * 0.66, -h * 0.66, w * 0.17, h * 0.3, glass(s)) + pane(a * 0.66, -h * 0.66, w * 0.17, h * 0.3, glass(s));
  return cel(box(-a * 0.72, -h - 6, w * 0.72, h * 0.5), wall, { k: 5, w: 4, inside: L(`M${q(-a * 0.72 + 3)} ${q(-h)} v${q(h * 0.5)} M${q(a * 0.72 - 3)} ${q(-h)} v${q(h * 0.5)}`, wood, 4.4) }) + shoji(0, -h * 0.92, w * 0.4, h * 0.2) + body + eaves(-h * 0.56, a + 15, 17, roof) + eaves(-h - 5, a * 0.72 + 15, 24, roof) + shoji(0, -h * 0.4, w * 0.34, h * 0.4) + pane(-a * 0.66, -h * 0.4, w * 0.16, h * 0.17, glass(s)) + pane(a * 0.66, -h * 0.4, w * 0.16, h * 0.17, glass(s));
};
export const flat: House = (w, h, wall, roof, s) => {
  const a = w / 2, floors = Math.max(1, q(h / 26)), step = h / floors; let o = '';
  for (let i = 0; i < floors; i += 1) { const y = -h + i * step + step * 0.22; for (const x of [-0.62, 0.02, 0.66]) if (i < floors - 1 || x) o += pane(a * x, y, w * 0.2, step * 0.42, glass(s)); if (i < floors - 1 && s.r() > 0.45) o += cel(box(-a * 0.98, y + step * 0.42, w * 0.46, 7), light(roof, 0.4), { k: 2, w: 3, hi: 2 }); }
  return (s.r() > 0.5 ? cel(box(a * 0.2, -h - 17, 17, 17), '#b8c0cc', { k: 3, w: 3.4, hi: 2 }) : L(`M${q(-a * 0.4)} ${q(-h)} v-22 m-8 5 h16`, INK, 3.4)) + cel(box(-a, -h, w, h), wall, { k: 7, w: 4 }) + cel(box(-a - 5, -h - 5, w + 10, 9), roof, { k: 3, w: 3.6, hi: 3 }) + o + door(0, 0, w * 0.24, step * 0.7, '#5a7a94');
};
/** Casa a capsula: cupola liscia con oblò, fascia e antenna. */
export const capsule: House = (w, h, wall, roof, s) => {
  const a = w / 2, t = h * 1.24;
  return L(`M${q(a * 0.3)} ${q(-t * 0.9)} v-20`, INK, 4) + C(q(a * 0.3), q(-t * 0.9 - 21), 4, '#e8503a', 1, ` stroke="${INK}" stroke-width="2.6"`) + cel(`M${q(-a)} 0 C${q(-a * 1.12)} ${q(-t * 1.28)} ${q(a * 1.12)} ${q(-t * 1.28)} ${q(a)} 0Z`, wall, { k: 9, w: 4.4, inside: F(box(-a * 1.2, -13, w * 1.2, 13), roof) + L(`M${q(-a * 1.2)} -13 H${q(a * 1.2)}`, INK, 3) })
    + [-0.52, 0.52].map((x) => C(q(a * x), q(-t * 0.52), w * 0.1, glass(s), 1, ` stroke="${INK}" stroke-width="3.6"`)).join('') + cel(`M${q(-w * 0.14)} 0 V${q(-t * 0.42)} C${q(-w * 0.14)} ${q(-t * 0.62)} ${q(w * 0.14)} ${q(-t * 0.62)} ${q(w * 0.14)} ${q(-t * 0.42)} V0Z`, light(roof, 0.35), { k: 3, w: 3.6, hi: 3 });
};
/** Casa d'argilla: cupola con porta, feritoie e pali. */
export const clay: House = (w, h, wall, _roof, s) => {
  const a = w / 2, t = h * 1.3;
  return cel(`M${q(-a)} 0 V${q(-t * 0.5)} C${q(-a)} ${q(-t * 1.16)} ${q(a)} ${q(-t * 1.16)} ${q(a)} ${q(-t * 0.5)} V0Z`, wall, { k: 9, w: 4.4, inside: L(`M${q(-a)} ${q(-t * 0.5)} C${q(-a * 0.5)} ${q(-t * 0.42)} ${q(a * 0.5)} ${q(-t * 0.42)} ${q(a)} ${q(-t * 0.5)}`, dark(wall, 0.3), 3.4) }) + L([-0.66, -0.3, 0.3, 0.66].map((x) => `M${q(a * x)} ${q(-t * 0.56)} v9`).join(' '), INK, 6)
    + [-0.42, 0, 0.42].map((x) => F(`M${q(a * x - 4)} ${q(-t * 0.66)} v-9 a4 4 0 0 1 8 0 v9Z`, s.night ? '#ffe48a' : dark(wall, 0.72))).join('') + L(`M0 ${q(-t * 0.99)} v-11`, INK, 6) + cel(`M${q(-w * 0.13)} 0 V${q(-t * 0.26)} a${q(w * 0.13)} ${q(w * 0.13)} 0 0 1 ${q(w * 0.26)} 0 V0Z`, dark(wall, 0.62), { k: 0, w: 3.6, hi: 0 });
};
interface Style { kinds: House[]; walls: string[]; roofs: string[]; tree: string }
const timbered = gable(true, 0.72), plainGable = gable(false), steep = gable(true, 0.95);
const WARM = ['#f0e2c8', '#e8d4b0', '#f4ead8', '#dcc8a8'];
const STYLES: Record<string, Style> = {
  naruto: { kinds: [nihon, nihon, side], walls: ['#f0e2c8', '#e8d0a4', '#f4ead8', '#d8c4a0'], roofs: ['#c0503a', '#4a8a7a', '#c88a3a', '#5a6a9a', '#8a4a5a'], tree: 'tree' },
  onepiece: { kinds: [plainGable, timbered, side], walls: ['#f4e6c8', '#f0c8a0', '#e0ecd8', '#f4d0c4', '#d8e4f0'], roofs: ['#d8603a', '#3a7ab0', '#c84a4a', '#5a9a5a', '#e0a03a'], tree: 'palmtree' },
  hunterxhunter: { kinds: [side, plainGable, flat], walls: WARM, roofs: ['#a8503a', '#5a7a5a', '#7a5a8a', '#c07a3a'], tree: 'tree' },
  dragonball: { kinds: [capsule, capsule, side], walls: ['#f4f0e0', '#f0d8a0', '#d8e8f0', '#f4c8b0'], roofs: ['#e8783a', '#4a8ac8', '#d84a4a', '#6aa84a'], tree: 'tree' },
  bleach: { kinds: [flat, nihon, side], walls: ['#e8e4dc', '#d8dce4', '#f0e4d0'], roofs: ['#4a5a78', '#6a5a6a', '#3a6a7a', '#8a4a4a'], tree: 'tree' },
  attackontitan: { kinds: [steep, timbered, side], walls: ['#ecdcbc', '#d8c4a0', '#e4d4b4'], roofs: ['#b8583a', '#a04a34', '#c8703a', '#8a4a3a'], tree: 'pine' },
  fullmetalalchemist: { kinds: [side, plainGable, flat], walls: ['#e4d4b4', '#d0b894', '#e8e0cc', '#c8a888'], roofs: ['#8a4a3a', '#4a5a6a', '#6a6a4a', '#a8603a'], tree: 'tree' },
  jujutsukaisen: { kinds: [flat, nihon, flat], walls: ['#dcdce4', '#c8ccd8', '#e8e0d4'], roofs: ['#4a4a6a', '#5a6a7a', '#6a4a5a'], tree: 'tree' },
  blackclover: { kinds: [timbered, gable(false, 0.8), steep], walls: ['#e8d8b4', '#d0c0a0', '#ecdcc0', '#c8b898'], roofs: ['#c8984a', '#a85a3a', '#5a7a9a', '#7a8a4a'], tree: 'tree' },
  sololeveling: { kinds: [flat, flat, side], walls: ['#d8dce4', '#c4ccd8', '#e4dcd0'], roofs: ['#4a5a7a', '#5a5a6a', '#3a6a8a'], tree: 'tree' },
};
export const style = (s: Site) => STYLES[s.world] ?? STYLES.hunterxhunter;
export const haze = (c: string, s: Site) => mix(c, s.night ? '#1c2040' : '#cfe4f4', 0.28);
/** Gruppo di case su due file, tutte diverse. */
export const village = (k: GlyphCtx, s: Site, kinds = style(s).kinds): string => {
  const st = style(s), r = s.r, wall = () => (k.has ? mix(k.c, pick(r, ['#ffffff', '#c8b898', '#fff4dc']), 0.12 + r() * 0.2) : pick(r, st.walls)), roof = () => (k.has2 ? mix(k.c2, pick(r, ['#ffffff', '#2a1a2a']), r() * 0.2) : pick(r, st.roofs));
  const back = [-52, 44].map((x) => at(x + r() * 14 - 7, 104, 0.92, pick(r, kinds)(62 + r() * 14, 62 + r() * 22, haze(wall(), s), haze(roof(), s), s))).join('');
  const front = [-94, 92, 0].map((x, i) => at(x + r() * 8 - 4, i === 2 ? 122 : 116, 1, pick(r, kinds)(i === 2 ? 82 : 66 + r() * 8, i === 2 ? 48 + r() * 24 : 34 + r() * 18, wall(), roof(), s))).join('');
  return back + front;
};

/* -------------------------------------------------------------- castelli */
export const merlons = (x0: number, x1: number, y: number, c: string, n = 5) => { const w = (x1 - x0) / (n * 2 - 1); let d = `M${q(x0)} ${q(y + 16)}`; for (let i = 0; i < n * 2 - 1; i += 1) d += ` V${q(i % 2 ? y : y - 10)} H${q(x0 + (i + 1) * w)}`; return cel(`${d} V${q(y + 16)}Z`, c, { k: 3, w: 4, hi: 3 }); };
type Cap = (x: number, y: number, w: number, c: string) => string;
export const CAPS: Record<string, Cap> = {
  cone: (x, y, w, c) => cel(`M${q(x - w * 0.68)} ${q(y + 5)} C${q(x - w * 0.3)} ${q(y - w * 0.7)} ${q(x - w * 0.1)} ${q(y - w * 1.2)} ${q(x)} ${q(y - w * 1.7)} C${q(x + w * 0.1)} ${q(y - w * 1.2)} ${q(x + w * 0.3)} ${q(y - w * 0.7)} ${q(x + w * 0.68)} ${q(y + 5)}Z`, c, { k: w * 0.16, w: 4, inside: tiles(x - w, x + w, y + 5, w * 1.7, c) }),
  onion: (x, y, w, c) => cel(`M${q(x - w * 0.5)} ${q(y + 4)} C${q(x - w)} ${q(y - w * 0.6)} ${q(x - w * 0.2)} ${q(y - w * 0.8)} ${q(x)} ${q(y - w * 1.5)} C${q(x + w * 0.2)} ${q(y - w * 0.8)} ${q(x + w)} ${q(y - w * 0.6)} ${q(x + w * 0.5)} ${q(y + 4)}Z`, c, { k: w * 0.18, w: 4 }) + L(`M${q(x)} ${q(y - w * 1.45)} v-9`, INK, 4),
  crown: (x, y, w, _c) => merlons(x - w * 0.62, x + w * 0.62, y - 4, '#b8bccc', 3),
  dome: (x, y, w, c) => cel(`M${q(x - w * 0.58)} ${q(y + 4)} C${q(x - w * 0.62)} ${q(y - w * 0.9)} ${q(x + w * 0.62)} ${q(y - w * 0.9)} ${q(x + w * 0.58)} ${q(y + 4)}Z`, c, { k: w * 0.17, w: 4, inside: L(`M${q(x)} ${q(y - w)} V${q(y + 4)} M${q(x - w * 0.3)} ${q(y - w * 0.6)} V${q(y + 4)} M${q(x + w * 0.3)} ${q(y - w * 0.6)} V${q(y + 4)}`, dark(c, 0.35), 2.4) }) + L(`M${q(x)} ${q(y - w * 0.66)} v-12`, INK, 4),
};
export const turret = (x: number, w: number, top: number, cap: string, wall: string, roof: string, s: Site, foot = 120) => {
  const h = foot - top;
  return cel(box(x - w / 2, top, w, h), wall, { k: w * 0.2, w: 4, inside: bricks(x - w / 2, top, w, h, wall, s.r) }) + cel(box(x - w / 2 - 4, top - 2, w + 8, 9), light(wall, 0.25), { k: 2, w: 3.6, hi: 2 }) + (CAPS[cap] ?? CAPS.cone)(x, top - 3, w, roof) + pane(x, top + h * 0.16, w * 0.32, Math.min(24, h * 0.2), glass(s), true) + (h > 110 ? pane(x, top + h * 0.46, w * 0.32, 20, glass(s), true) : '');
};
export const gate = (x: number, y: number, w: number, h: number) => cel(`M${q(x - w / 2 - 6)} ${q(y)} V${q(y - h * 0.6)} C${q(x - w / 2 - 6)} ${q(y - h * 1.2)} ${q(x + w / 2 + 6)} ${q(y - h * 1.2)} ${q(x + w / 2 + 6)} ${q(y - h * 0.6)} V${q(y)}Z`, '#d8d0bc', { k: 4, w: 4 }) + door(x, y, w, h) + L(`M${q(x - w / 2)} ${q(y - h * 0.34)} h${q(w)}`, INK, 2.4);
export const STONE = ['#a8b0c4', '#d8ccb0', '#c4b8a8', '#e4e0d4', '#b0a4b8', '#c8b090', '#9ab0b4'];
const SLATE = ['#4a5a9a', '#b8483a', '#3a7a6a', '#6a4a8a', '#c8823a', '#3a6a9a', '#8a3a4a'];
export const castle: Build = (k, s) => {
  const r = s.r, w = col(k, pick(r, STONE)), f = col2(k, pick(r, SLATE)), ban = pick(r, ['#d83a3a', '#e8b53c', '#3a6ad0', '#3a9a5a']), wide = 1 + r() * 0.2;
  const layout = Math.floor(r() * 4), cap = s.world === 'onepiece' ? pick(r, ['cone', 'onion', 'dome', 'cone']) : pick(r, ['cone', 'cone', 'crown', 'dome']);
  if (layout === 0) { // cinque torri a ventaglio
    return two(turret(104, 32, -14 - r() * 16, cap, w, f, s)) + two(turret(56, 34, -50 - r() * 20, cap, w, f, s)) + turret(0, 44, -84, 'cone', w, f, s) + cel(box(-76, 46, 152, 74), w, { k: 8, w: 4.4, inside: bricks(-76, 46, 152, 74, w, r) }) + merlons(-80, 80, 40, w, 7) + gate(0, 120, 36, 48) + pane(-48, 66, 15, 24, glass(s), true) + pane(48, 66, 15, 24, glass(s), true) + flag(0, -156, ban, 14);
  }
  if (layout === 1) { // mastio asimmetrico su roccia
    const a = r() > 0.5 ? 1 : -1;
    return cel('M-140 122 C-124 88 -84 92 -70 70 H76 C90 92 126 84 140 122Z', '#8a7a6c', { k: 10, w: 4.4, inside: L('M-100 100 l20 -8 M-30 96 l24 10 M50 90 l26 12', dark('#8a7a6c', 0.4), 3) }) + turret(a * 82, 38, -48, cap, w, f, s, 96) + turret(a * -84, 30, 4, 'cone', w, f, s, 96) + cel(box(-62, -28, 124, 108), w, { k: 10, w: 4.4, inside: bricks(-62, -28, 124, 108, w, r) }) + merlons(-68, 68, -32, w, 6) + turret(a * 22, 40, -92, 'cone', w, f, s, -30) + gate(a * -20, 80, 32, 44) + [-40, 40].map((x) => pane(x, -8, 15, 24, glass(s), true)).join('') + flag(a * 82, cap === 'crown' ? -62 : -112, ban, 20) + L(`M${a * -20} 82 C${a * -30} 100 ${a * 10} 104 ${a * -4} 122`, '#e8d8b0', 15);
  }
  if (layout === 2) { // reggia con corpo centrale a mansarda
    return two(cel(box(44, 14, 82 * wide, 106), w, { k: 9, w: 4.4 }) + cel(`M36 18 L52 -26 H${q(114 * wide)} L${q(134 * wide)} 18Z`, f, { k: 6, w: 4, inside: tiles(30, 160, 18, 44, f) }) + pane(70, 36, 15, 26, glass(s), true) + pane(100, 36, 15, 26, glass(s), true) + pane(70, 80, 15, 24, glass(s)) + pane(100, 80, 15, 24, glass(s))) + cel(box(-48, -22, 96, 142), light(w, 0.18), { k: 10, w: 4.6 }) + CAPS[r() > 0.5 ? 'dome' : 'onion'](0, -24, 92, f) + L('M-30 20 V96 M30 20 V96', dark(w, 0.35), 7) + pane(0, -8, 26, 38, glass(s), true) + pane(-30, -6, 13, 24, glass(s), true) + pane(30, -6, 13, 24, glass(s), true) + gate(0, 106, 34, 50) + cel('M-44 106 H44 L58 122 H-58Z', '#e8e0d0', { k: 3, w: 4, inside: L('M-50 113 H50', INK, 2.4) }) + flag(0, -84, ban, 24);
  }
  // cinta muraria con quattro torri e mastio merlato
  return turret(-44, 34, -60 - r() * 20, 'cone', haze(w, s), haze(f, s), s) + turret(40, 36, -84, cap, haze(w, s), haze(f, s), s) + cel(box(-34, -26, 68, 100), w, { k: 8, w: 4.4, inside: bricks(-34, -26, 68, 100, w, r) }) + CAPS.cone(0, -28, 66, f) + pane(0, -6, 17, 28, glass(s), true) + two(turret(112, 38, 14, cap, w, f, s)) + cel(box(-96, 54, 192, 66), w, { k: 8, w: 4.4, inside: bricks(-96, 54, 192, 66, w, r) }) + merlons(-96, 96, 48, w, 9) + gate(0, 120, 38, 50) + two(cel('M52 66 h22 v40 l-11 -9 l-11 9Z', ban, { k: 3, w: 3.4, hi: 3 })) + flag(0, -132, ban, 16);
};
/** Castello giapponese: basamento di pietra e piani con tetti sovrapposti. */
const donjon = (w: string, f: string, s: Site) => cel('M-104 122 C-94 100 -84 84 -78 66 H78 C84 84 94 100 104 122Z', '#a8a49c', { k: 9, w: 4.4, inside: bricks(-100, 66, 200, 56, '#a8a49c', s.r) + bricks(-90, 66, 180, 56, '#a8a49c', s.r) }) + [[68, 66, 40], [22, 50, 36], [-20, 34, 34]].map(([y, a, h]) => cel(box(-a, y - h, a * 2, h), w, { k: 7, w: 4 }) + [-0.5, 0, 0.5].map((x) => pane(a * x, y - h * 0.62, a * 0.2, h * 0.36, glass(s))).join('') + eaves(y - h, a + 24, 18, f)).join('') + two(cel('M20 -80 C24 -92 36 -94 38 -106 C28 -104 14 -96 10 -80Z', gold, { k: 2, w: 3.4 }));

/* --------------------------------------------------------- ville e forti */
const mansion: Build = (k, s) => {
  const r = s.r, w = col(k, pick(r, style(s).walls)), f = col2(k, pick(r, style(s).roofs));
  if (['naruto', 'bleach', 'jujutsukaisen'].includes(s.world)) return cel(box(-124, 70, 248, 50), '#f0ece0', { k: 6, w: 4.4, inside: F(box(-130, 104, 260, 20), '#b8a890') }) + at(0, 104, 1.12, nihon(150, 74, w, f, s)) + two(eaves(72, 0, 0, f) && cel(box(48, 82, 78, 38), '#f4f0e4', { k: 5, w: 4 }) + cel('M42 86 H132 L124 70 H50Z', f, { k: 4, w: 4 })) + cel(box(-34, 74, 68, 46), wood, { k: 5, w: 4.2, inside: L('M0 70 V122', INK, 3.4) }) + cel('M-54 78 C-40 72 -34 64 -30 58 H30 C34 64 40 72 54 78Z', dark(f, 0.2), { k: 4, w: 4 });
  const v = r();
  const wing = (x: number) => cel(box(x - 40, 22, 80, 98), w, { k: 7, w: 4.4 }) + cel(`M${x - 50} 26 L${x - 34} -10 H${x + 34} L${x + 50} 26Z`, f, { k: 6, w: 4, inside: tiles(x - 60, x + 60, 26, 36, f) }) + [-18, 18].map((d) => pane(x + d, 38, 16, 22, glass(s)) + pane(x + d, 80, 16, 24, glass(s))).join('');
  const mid = cel(box(-46, -8, 92, 128), light(w, 0.15), { k: 9, w: 4.6 }) + (v > 0.5 ? cel('M-58 -4 L0 -56 L58 -4Z', f, { k: 7, w: 4.4 }) + C(0, -22, 10, glass(s), 1, ` stroke="${INK}" stroke-width="3.6"`) : cel('M-56 -4 L-38 -46 H38 L56 -4Z', f, { k: 7, w: 4.4, inside: tiles(-60, 60, -4, 42, f) }) + pane(0, -36, 16, 22, glass(s), true));
  return cel(box(70, -40, 15, 40), '#a86a5a', { k: 3, w: 3.6 }) + cel(box(-86, -34, 15, 40), '#a86a5a', { k: 3, w: 3.6 }) + wing(-84) + wing(84) + mid + [-28, 0, 28].map((x) => pane(x, 10, 16, 26, glass(s), true)).join('') + cel('M-36 58 H36 L42 70 H-42Z', f, { k: 3, w: 4 }) + tube('M-32 72 V118 M32 72 V118', '#f4f0e4', 5) + door(0, 120, 28, 42);
};
const fortress: Build = (k, s) => {
  const r = s.r, w = col(k, pick(r, ['#9aa0ac', '#b0a48c', '#8a8a94', '#a89478'])), ban = col2(k, pick(r, ['#c83a3a', '#3a6ab0', '#d8a03a']));
  const gun = (x: number, y: number, a: number) => cel(`M${x} ${y - 6} h${a * 26} v11 h${a * -26}Z`, '#3a3e4a', { k: 3, w: 3.6, hi: 3 }) + C(x, y, 8, '#4a4e5c', 1, ` stroke="${INK}" stroke-width="3.6"`);
  if (r() > 0.5) return two(turret(104, 46, -22, 'crown', w, ban, s) + gun(118, 24, 1)) + cel(box(-84, 26, 168, 94), w, { k: 9, w: 4.6, inside: bricks(-84, 26, 168, 94, w, r) }) + merlons(-86, 86, 20, w, 8) + turret(0, 60, -58, 'crown', light(w, 0.15), ban, s, 28) + gate(0, 120, 44, 56) + two(cel('M50 44 h24 v44 l-12 -10 l-12 10Z', ban, { k: 3, w: 3.6, hi: 3 })) + flag(0, -68, ban, 34);
  return cel('M-140 122 L-118 52 H118 L140 122Z', w, { k: 10, w: 4.8, inside: bricks(-120, 52, 240, 68, w, r) }) + merlons(-120, 120, 48, w, 9) + cel('M-88 44 L-74 -14 H74 L88 44Z', light(w, 0.12), { k: 9, w: 4.6, inside: bricks(-78, -14, 156, 58, w, r) }) + merlons(-76, 76, -18, light(w, 0.12), 7) + turret(0, 44, -78, 'crown', w, ban, s, -18) + [-46, 46].map((x) => gun(x, 18, Math.sign(x)) + gun(x * 1.9, 84, Math.sign(x))).join('') + gate(0, 122, 40, 52) + flag(0, -88, ban, 30);
};
const towerB: Build = (k, s) => {
  const r = s.r, w = col(k, pick(r, STONE)), f = col2(k, pick(r, SLATE)), v = Math.floor(r() * 3);
  const windows = [-40, 0, 40].map((y, i) => pane(i % 2 ? 12 : -12, y, 17, 25, glass(s), true)).join('');
  if (v === 0) return cel('M-40 -66 H40 L56 122 H-56Z', w, { k: 12, w: 4.8, inside: bricks(-50, -66, 100, 186, w, r) + L('M-60 -26 H60 M-60 28 H60 M-60 78 H60', dark(w, 0.3), 4) }) + cel(box(-58, -82, 116, 20), light(w, 0.2), { k: 5, w: 4.4 }) + merlons(-58, 58, -88, light(w, 0.2), 5) + windows + gate(0, 122, 32, 42) + flag(0, -96, f, 34);
  if (v === 1) return cel('M-42 -44 H42 L52 122 H-52Z', w, { k: 12, w: 4.8, inside: bricks(-46, -44, 92, 164, w, r) }) + cel(box(-56, -62, 112, 24), light(w, 0.2), { k: 5, w: 4.4 }) + CAPS.cone(0, -64, 90, f).replace('stroke-width="4"', 'stroke-width="4.6"') + windows + gate(0, 122, 32, 42) + turret(66, 26, 34, 'cone', w, f, s);
  return [[62, 58, 58], [6, 46, 56], [-44, 34, 50]].map(([y, a, h]) => cel(box(-a, y, a * 2, h), w, { k: 9, w: 4.6, inside: bricks(-a, y, a * 2, h, w, r) }) + cel(box(-a - 8, y - 6, a * 2 + 16, 11), f, { k: 3, w: 4, hi: 3 }) + [-0.45, 0.45].map((x) => pane(a * x, y + 16, a * 0.3, h * 0.42, glass(s), true)).join('')).join('') + CAPS.dome(0, -50, 62, f) + gate(0, 121, 30, 38) + flag(0, -100, f, 20);
};

/* ------------------------------------------------------------------ città */
export const block = (x: number, w: number, h: number, c: string, s: Site) => {
  const r = s.r, y = 122 - h, top = Math.floor(r() * 5), lit = s.night ? '#ffe48a' : '#bfe4f8', off = s.night ? dark(c, 0.4) : dark(c, 0.22); let o = '';
  const cols = Math.max(2, q(w / 13)), rows = Math.floor((h - 14) / 17), cw = (w - 8) / cols, glassy = r() > 0.72; let on = '', no = '';
  for (let j = 0; j < rows; j += 1) for (let i = 0; i < cols; i += 1) { const d = `M${q(x + 6 + i * cw)} ${q(y + 10 + j * 17)}h${q(cw - 5)}v10h${-q(cw - 5)}Z`; if (r() > (s.night ? 0.35 : 0.2)) on += d; else no += d; }
  if (top === 0) o = L(`M${q(x + w / 2)} ${q(y)} v-30 M${q(x + w / 2 - 6)} ${q(y - 14)} h12`, INK, 4);
  if (top === 1) o = cel(box(x + w * 0.22, y - 17, w * 0.56, 18), c, { k: 4, w: 4, hi: 3 });
  if (top === 2) o = cel(`M${q(x)} ${q(y + 3)} L${q(x + w)} ${q(y - 20)} V${q(y + 3)}Z`, c, { k: 3, w: 4, hi: 3 });
  if (top === 3) o = L(`M${q(x + w * 0.35)} ${q(y)} v-9 M${q(x + w * 0.65)} ${q(y)} v-9`, INK, 4) + cel(box(x + w * 0.26, y - 25, w * 0.48, 17), '#a87a5a', { k: 3, w: 3.6, hi: 3 });
  if (top === 4) o = cel(box(x + w * 0.1, y - 24, w * 0.8, 20), pick(r, ['#e8503a', '#3a8ad0', '#e8b53c', '#4ab07a']), { k: 3, w: 3.6, hi: 3 }) + L(`M${q(x + w * 0.24)} ${q(y - 14)} h${q(w * 0.52)}`, '#ffffff', 4);
  return o + cel(box(x, y, w, h), c, { k: Math.min(10, w * 0.2), w: 4.2, inside: glassy ? L(Array.from({ length: Math.ceil(h / 13) }, (_, i) => `M${q(x)} ${q(y + 12 + i * 13)}h${q(w)}`).join(''), lit, 6) + L(`M${q(x + w / 2)} ${q(y)}v${q(h)}`, dark(c, 0.3), 3) : F(on, lit) + F(no || 'M0 0', off) });
};
export const skyline: Build = (k, s) => {
  const r = s.r, tone = () => (k.has ? mix(k.c, pick(r, ['#ffffff', '#2a2a4a', '#c8a88a']), r() * 0.24) : pick(r, ['#8a9ab8', '#a8b0c4', '#b8a898', '#7a8aa8', '#c4c0b8', '#9ab0b8']));
  const back = [-128, -74, -22, 34, 84].map((x) => block(x + r() * 8, 40 + r() * 8, 120 + r() * 100, haze(tone(), s), s)).join('');
  return back + [-140, -92, -34, 14, 62, 104].map((x) => block(x + r() * 6, 38 + r() * 12, 62 + r() * 86, tone(), s)).join('');
};

/* ------------------------------------------------------------------ isole */
const HILLS = [
  'M-142 94 C-124 52 -86 40 -62 6 C-36 -40 16 -42 44 -4 C70 26 122 46 144 94Z',
  'M-142 94 C-132 58 -112 40 -98 10 C-80 -34 -44 -38 -26 6 C-14 26 6 26 22 2 C40 -58 84 -56 98 4 C110 40 134 58 144 94Z',
  'M-140 94 C-130 60 -120 30 -108 -6 C-70 -26 60 -30 102 -10 C118 26 130 58 142 94Z',
  'M-142 94 C-116 70 -84 58 -62 40 L-30 -60 L-6 -88 L20 -52 L52 34 C80 60 120 66 144 94Z',
  'M-144 94 C-136 34 -96 4 -56 14 C-26 26 -18 58 0 62 C22 58 34 30 66 22 C108 14 136 50 146 94Z',
];
const island: Build = (k, s) => {
  const r = s.r, c = col(k, pick(r, ['#5aa84a', '#4a9a5a', '#7ab04a', '#6aa86a'])), n = Math.floor(r() * HILLS.length), d = HILLS[n], rock = pick(r, ['#a8886a', '#9a8a7a', '#b89868']);
  const palm = s.world === 'onepiece' ? r() > 0.3 : r() > 0.65, tree = palm ? 'palmtree' : r() > 0.5 ? 'pine' : 'tree', st = style(s);
  const seat = [[-70, 48, 72, 62], [-62, 24, 62, 20], [-60, 0, 56, -4], [-88, 74, 92, 76], [-84, 38, 88, 44]][n];
  const huts = r() > 0.35 ? [0, 1, 2].map((i) => at(q((seat[0] + seat[2]) / 2 - 34 + i * 34), q((seat[1] + seat[3]) / 2 + 28 + (i % 2) * 7), 0.52, pick(r, st.kinds)(58, 36, pick(r, st.walls), pick(r, st.roofs), s))).join('') : '';
  const bush = Array.from({ length: 7 }, () => { const x = q(-100 + r() * 200), y = q(58 + r() * 28); return cel(`M${x - 14} ${y + 8} c-6 -10 4 -18 11 -14 c4 -10 18 -8 18 2 c10 0 10 12 2 12Z`, mix(c, r() > 0.5 ? '#ffffff' : '#1a4a3a', 0.16), { k: 3, w: 3, hi: 3 }); }).join('');
  return cel('M-154 100 C-120 80 120 80 156 100 C120 124 -120 124 -154 100Z', '#f0dca0', { k: 5, w: 4.4 })
    + cel(d, c, { k: 13, w: 4.8, inside: n === 3 || n === 2 ? F(`M-150 100 C-90 ${n === 2 ? 40 : 60} -40 ${n === 2 ? 58 : 30} 0 ${n === 2 ? 44 : 20} C50 ${n === 2 ? 56 : 36} 90 ${n === 2 ? 38 : 70} 150 100Z`, rock) + L('M-90 74 l16 14 M-40 60 l10 22 M30 58 l-8 20 M84 70 l-14 16', dark(rock, 0.35), 3.4) : L('M-70 34 C-54 16 -40 10 -26 8 M30 24 C46 26 60 38 70 52', dark(c, 0.3), 3.6) })
    + (n === 3 ? cel('M-30 -60 L-6 -88 L20 -52 L10 -44 L0 -54 L-10 -42 L-20 -52Z', '#ffffff', { k: 3, w: 3.6 }) : '')
    + huts + plant(tree, seat[0], seat[1] + 14, 0.46) + plant(tree, seat[2], seat[3] + 14, 0.52) + (r() > 0.5 ? plant(tree, seat[2] - 26, seat[3] + 22, 0.36) : '') + bush
    + L('M-160 112 C-110 126 -60 122 -20 126 M40 126 C90 122 130 118 160 108', '#ffffff', 5, 0.85);
};

/* ------------------------------------------------------------ altri luoghi */
const school: Build = (k, s) => { const r = s.r, w = col(k, pick(r, ['#ecdcc0', '#e4d0b0', '#e8e4dc'])), f = col2(k, pick(r, ['#a8483a', '#4a6a8a', '#5a7a5a'])); return two(cel(box(38, 4, 100, 116), w, { k: 9, w: 4.4 }) + cel(box(34, -4, 110, 11), f, { k: 3, w: 4, hi: 3 }) + [58, 86, 114].map((x) => [18, 54, 88].map((y) => pane(x, y, 17, 20, glass(s))).join('')).join('')) + cel(box(-42, -58, 84, 178), light(w, 0.18), { k: 10, w: 4.6 }) + cel('M-54 -54 L0 -100 L54 -54Z', f, { k: 7, w: 4.4 }) + C(0, -28, 18, '#ffffff', 1, ` stroke="${INK}" stroke-width="4"`) + L('M0 -28 V-40 M0 -28 L8 -24', INK, 3.6) + [-20, 20].map((x) => pane(x, 10, 17, 26, glass(s), true)).join('') + cel('M-40 66 H40 L46 76 H-46Z', f, { k: 3, w: 4 }) + door(-12, 120, 22, 40, '#7a5a4a') + door(12, 120, 22, 40, '#7a5a4a') + flag(0, -98, '#d83a3a', 26); };
const hospital: Build = (k, s) => { const w = col(k, '#f4f4f0'), a = s.r() > 0.5 ? 1 : -1; return at(0, 0, 1, cel(box(a > 0 ? 34 : -138, -6, 104, 126), w, { k: 8, w: 4.4 }) + [0, 1, 2].map((i) => [16, 50, 84].map((y) => pane((a > 0 ? 58 : -114) + i * 28, y, 17, 20, glass(s))).join('')).join('')) + cel(box(-66, -62, 124, 182), w, { k: 10, w: 4.6 }) + cel(box(-72, -70, 136, 12), '#5aa8c0', { k: 3, w: 4, hi: 3 }) + [-44, 36].map((x) => [-6, 28, 62].map((y) => pane(x, y, 19, 20, glass(s))).join('')).join('') + cel('M-15 -48 H7 V-32 H23 V-10 H7 V6 H-15 V-10 H-31 V-32 H-15Z', '#d8323a', { k: 4, w: 4.2 }) + cel('M-40 78 H32 L38 88 H-46Z', '#5aa8c0', { k: 3, w: 4 }) + cel(box(-22, 88, 36, 32), '#9ad0e8', { k: 3, w: 4, inside: L('M-4 88 V122', INK, 3) }); };
const domehouses: Build = (k, s) => village(k.has ? k : { ...k, c: '#e4c48c', has: true }, s, [clay]);
const market: Build = (k, s) => {
  const r = s.r, main = col(k, '#d84a3a'), goods = ['#e8503a', '#f0a030', '#7ab84a', '#f0d040', '#a85ac0'];
  const stall = (x: number, c: string) => tube(`M${x - 48} 34 V118 M${x + 48} 34 V118`, wood, 6) + cel(box(x - 54, 72, 108, 48), '#b8804a', { k: 6, w: 4.4, inside: L(`M${x - 54} 96 h108`, dark('#b8804a', 0.35), 3) }) + Array.from({ length: 8 }, (_, i) => C(x - 44 + i * 12.6, 68 - (i % 2) * 5, 8, pick(r, goods), 1, ` stroke="${INK}" stroke-width="3"`)).join('') + cel(`M${x - 64} 36 L${x - 50} 2 H${x + 50} L${x + 64} 36 ${[0, 1, 2, 3].map(() => `q-16 14 -32 0`).join(' ')}Z`, '#fbf6e8', { k: 5, w: 4.4, inside: [0, 1, 2, 3].map((i) => F(`M${x - 50 + i * 28} 2 h14 L${x - 40 + i * 32} 50 h-16Z`, c)).join('') });
  return at(-30, 104, 0.95, pick(r, style(s).kinds)(76, 66, haze(pick(r, style(s).walls), s), haze(pick(r, style(s).roofs), s), s)) + at(50, 104, 0.9, pick(r, style(s).kinds)(70, 78, haze(pick(r, style(s).walls), s), haze(pick(r, style(s).roofs), s), s)) + stall(-72, '#3a7ab0') + stall(72, main);
};
const palace: Build = (k, s) => {
  const r = s.r, w = col(k, '#ecd9a8'), f = col2(k, pick(r, ['#e8b53c', '#4a9ab0', '#d8783a'])), a = q(-60 - r() * 26);
  return two(turret(118, 22, a, 'onion', w, f, s) + cel(box(58, 34, 50, 86), w, { k: 7, w: 4.4 }) + CAPS.dome(83, 34, 50, f) + pane(83, 54, 17, 34, glass(s), true)) + cel(box(-62, 8, 124, 112), light(w, 0.15), { k: 10, w: 4.6 }) + CAPS.onion(0, 8, 104, f) + L('M-60 26 H60', dark(w, 0.3), 5) + pane(-40, 42, 18, 34, glass(s), true) + pane(40, 42, 18, 34, glass(s), true) + gate(0, 112, 34, 56) + cel('M-46 112 H46 L58 123 H-58Z', '#f4ecd8', { k: 3, w: 4 });
};

export const ARCHITECTURE: Record<string, Build> = {
  houses: village, castle: (k, s) => (['naruto', 'bleach'].includes(s.world) && !k.has2 && s.r() > 0.4 ? donjon(col(k, '#f0ece0'), pick(s.r, ['#4a5a78', '#3a6a5a', '#6a4a5a']), s) : castle(k, s)), donjon: (k, s) => donjon(col(k, '#f0ece0'), col2(k, '#4a5a78'), s),
  castle_dark: (k, s) => castle({ ...k, c: col(k, '#5a5270'), c2: col2(k, '#2f2540'), has: true, has2: true }, { ...s, night: true }),
  mansion, fortress, tower: towerB, skyline, island, school, hospital, domehouses, market, palace_dome: palace,
};
