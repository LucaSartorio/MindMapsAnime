/**
 * Dinosauri di profilo e navi in linea anime, nel riquadro ±120 dei simboli di `glyphs.ts`.
 * `dino/<specie>` (allo, spino, brachio, pachy, tri, ptera) e `ship/<marchio della vela>`.
 */
import { C, El, F, L, dark, light, mix } from './draw';
import { INK, at, cel, col, col2, emblemMark, tube, wood, type Glyph } from './glyphs';

const eye = (x: number, y: number, s = 1) => at(x, y, s, cel('M-15 -8 C-4 -13 10 -9 16 4 C6 11 -10 9 -15 -8Z', '#ffd84a', { k: 0, w: 4, hi: 0, inside: El(1, 0, 3, 9, INK) }) + L('M-20 -13 C-6 -20 10 -15 20 -2', INK, 6));
const teeth = (pts: [number, number, number, number][], n: number) => pts.map(([x0, y0, x1, y1]) => Array.from({ length: n }, (_, i) => { const t = i / n, u = (i + 1) / n, dir = y1 >= 0 && y0 > 14 ? -1 : 1; const ax = x0 + (x1 - x0) * t, ay = y0 + (y1 - y0) * t, bx = x0 + (x1 - x0) * u, by = y0 + (y1 - y0) * u; return F(`M${ax.toFixed(1)} ${ay.toFixed(1)}L${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 + dir * 11).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}Z`, '#fffdf4') + L(`M${ax.toFixed(1)} ${ay.toFixed(1)}L${((ax + bx) / 2).toFixed(1)} ${((ay + by) / 2 + dir * 11).toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}`, INK, 2); }).join('')).join('');
const skin = (c: string) => L('M44 -30 C36 -20 34 -8 38 4 M62 2 C54 12 52 24 56 36 M74 44 C66 54 64 66 68 78 M40 60 C34 70 34 82 38 92', dark(c, 0.36), 7) + L('M-6 104 C4 100 18 100 28 104 M-2 118 C10 114 24 114 36 118', dark(c, 0.3), 4);
const jaws = (c: string, long = 0) => cel(`M${-110 - long} -14 C${-112 - long} -40 -84 -52 -58 -58 C-42 -84 -8 -88 12 -72 C54 -60 78 -20 86 40 L104 126 H-10 C-14 96 -22 74 -36 62 L${-92 - long} 54 C${-106 - long} 50 ${-108 - long} 36 ${-96 - long} 30 L-40 12 L${-102 - long} 6 C${-110 - long} 2 ${-112 - long} -6 ${-110 - long} -14Z`, c, { inside: F('M-34 62 C-20 76 -14 100 -10 128 H20 C20 96 4 66 -34 62Z', light(c, 0.5)) + skin(c) })
  + cel(`M${-101 - long} 6 L-26 8 L${-94 - long} 31Z`, '#8a2030', { k: 0, hi: 0, w: 4 }) + teeth([[-98 - long, 6, -38, 8], [-90 - long, 30, -40, 15]], 5)
  + El(-94 - long, -20, 5, 3.4, INK) + L(`M${-84 - long} -34 C-70 -40 -58 -40 -46 -34`, dark(c, 0.4), 4) + eye(-28, -44);
const stud = (x: number, y: number, r: number, c: string) => C(x, y, r, c, 1, ` stroke="${INK}" stroke-width="3.5"`);
const horn = (d: string) => cel(d, '#f6eed8', { k: 5, w: 4.5, hi: 3 });

const DINO: Record<string, (c: string, c2: string) => string> = {
  allo: (c) => cel('M-52 -62 L-44 -88 L-30 -70Z M-22 -80 L-6 -104 L6 -78Z', dark(c, 0.2), { k: 4 }) + jaws(c),
  spino: (c, c2) => cel('M10 -66 C14 -116 40 -128 60 -122 C96 -112 118 -60 120 10 C122 50 116 90 110 126 L70 90 L30 -20Z', c2, { inside: L('M24 -40 L46 -122 M40 -14 L80 -112 M56 20 L106 -64 M68 60 L120 0 M80 92 L120 56', dark(c2, 0.4), 6) }) + jaws(c, 8),
  brachio: (c) => cel('M-100 -78 C-104 -96 -84 -106 -66 -106 C-56 -126 -28 -126 -14 -110 C14 -92 22 -50 28 -8 C36 40 66 78 118 96 V126 H-74 C-48 92 -36 44 -40 -6 C-42 -32 -50 -52 -64 -58 C-84 -56 -98 -62 -100 -78Z', c, { inside: F('M-40 -20 C-34 40 -48 92 -78 128 H-34 C-14 90 -14 30 -24 -20Z', light(c, 0.5)) + L('M4 -70 C-2 -60 -2 -48 2 -38 M16 -20 C10 -8 10 4 14 14 M34 44 C26 52 24 64 28 74 M66 86 C58 92 56 102 60 112', dark(c, 0.36), 7) }) + L('M-98 -78 C-84 -72 -72 -72 -60 -78', INK, 4) + El(-86, -92, 3.6, 2.6, INK) + eye(-42, -98, 0.72),
  pachy: (c, c2) => cel('M-100 14 C-104 -8 -84 -20 -58 -28 L56 -30 C66 0 70 20 78 48 L104 126 H-14 C-16 96 -26 76 -42 62 C-70 62 -96 44 -100 14Z', c, { inside: skin(c) + F('M-40 62 C-24 76 -16 100 -14 128 H16 C16 96 0 66 -40 62Z', light(c, 0.5)) }) + cel('M-60 -24 C-74 -84 -30 -118 10 -116 C52 -114 78 -74 62 -20 C40 -40 -30 -44 -60 -24Z', c2, { k: 14 }) + [[-52, -20], [-24, -32], [6, -34], [36, -30], [60, -14], [72, 10]].map(([x, y]) => stud(x, y, 9, light(c2, 0.35))).join('') + [[-84, -14], [-72, -24]].map(([x, y]) => stud(x, y, 6, light(c2, 0.35))).join('') + L('M-98 22 C-80 34 -56 36 -34 26', INK, 5) + El(-88, 2, 4, 3, INK) + eye(-24, -4),
  tri: (c, c2) => cel('M-20 -56 C-10 -112 60 -132 98 -88 C132 -40 122 40 78 78 C50 90 10 60 0 20Z', c2, { inside: L('M10 -30 L56 -96 M24 -6 L104 -46 M30 20 L112 26 M24 44 L78 72', dark(c2, 0.32), 7) }) + [[4, -98], [40, -116], [80, -104], [108, -66], [118, -20], [110, 26], [86, 66]].map(([x, y]) => stud(x, y, 9.5, '#f6eed8')).join('')
    + cel('M-116 48 C-112 20 -92 -6 -62 -18 C-40 -48 10 -46 26 -14 C44 20 52 60 66 126 H-26 C-28 102 -36 88 -52 78 C-72 84 -92 84 -104 78 L-96 66 C-108 64 -114 58 -116 48Z', c, { inside: F('M-50 78 C-34 88 -28 104 -26 128 H4 C4 102 -14 80 -50 78Z', light(c, 0.5)) + L('M10 40 C2 50 2 62 6 72 M30 70 C22 80 22 92 26 102', dark(c, 0.36), 6) }) + F('M-114 48 C-110 34 -100 24 -90 20 C-88 40 -90 56 -98 64 C-108 62 -114 56 -114 48Z', mix('#f6eed8', c, 0.25)) + L('M-96 66 C-80 66 -64 62 -52 54', INK, 5)
    + horn('M-84 -2 C-92 -20 -92 -32 -88 -44 C-74 -34 -66 -24 -60 -14Z') + horn('M-34 -34 C-54 -60 -72 -76 -102 -88 C-70 -98 -30 -80 -8 -44Z') + horn('M4 -34 C-2 -66 -14 -92 -34 -116 C-2 -108 24 -76 28 -30Z') + eye(-30, -4, 0.94),
  ptera: (c, c2) => cel('M-122 18 L-46 -20 C-34 -50 4 -56 26 -36 L122 -104 C112 -60 84 -14 56 6 C56 50 66 90 86 126 H-22 C-14 92 -18 62 -36 44 L-120 32 C-126 30 -128 22 -122 18Z', c, { inside: F('M26 -36 L122 -104 C112 -60 84 -14 56 6Z', c2) + F('M-34 44 C-20 60 -16 96 -20 128 H8 C12 92 0 56 -34 44Z', light(c, 0.5)) + skin(c) }) + L('M-120 25 L-42 18 C-34 16 -26 10 -22 2', INK, 5) + L('M36 -34 L104 -84', dark(c2, 0.4), 5) + eye(-18, -20, 0.92),
};

/** Veliero a tre alberi: scafo a due ponti, castello di poppa, vele gonfie col marchio della ciurma. */
const galleon: Glyph = (k) => {
  const h = col(k, '#8a5a34'), v = col2(k, '#fbf6e8'), sail = (x: number, y: number, w: number, t: number) => cel(`M${x - w} ${y} C${x - w * 0.4} ${y + 6} ${x + w * 0.4} ${y + 6} ${x + w} ${y} C${x + w * 1.2} ${y + t * 0.5} ${x + w * 1.1} ${y + t * 0.85} ${x + w * 0.96} ${y + t} C${x + w * 0.4} ${y + t * 0.86} ${x - w * 0.4} ${y + t * 0.86} ${x - w * 0.96} ${y + t} C${x - w * 0.78} ${y + t * 0.8} ${x - w * 0.8} ${y + t * 0.4} ${x - w} ${y}Z`, v, { k: 8, w: 4.5, inside: L(`M${x - w * 0.5} ${y} C${x - w * 0.36} ${y + t * 0.4} ${x - w * 0.38} ${y + t * 0.7} ${x - w * 0.46} ${y + t} M${x + w * 0.5} ${y} C${x + w * 0.64} ${y + t * 0.4} ${x + w * 0.6} ${y + t * 0.7} ${x + w * 0.5} ${y + t}`, dark(v, 0.16), 3) }) + tube(`M${x - w * 1.06} ${y} H${x + w * 1.06}`, wood, 4);
  const flag = (x: number, y: number) => cel(`M${x} ${y} C${x + 10} ${y - 5} ${x + 18} ${y + 5} ${x + 30} ${y} V${y + 16} C${x + 18} ${y + 21} ${x + 10} ${y + 11} ${x} ${y + 16}Z`, '#26242e', { k: 3, w: 3.5 });
  return L('M-68 -84 L-108 26 M0 -124 L-60 26 M0 -124 L62 26 M64 -84 L112 30', INK, 2.6) + tube('M-68 -88 V40', wood, 7) + tube('M64 -88 V40', wood, 7) + tube('M0 -124 V40', wood, 9) + flag(0, -124) + sail(-68, -72, 28, 38) + sail(-68, -28, 32, 46) + sail(64, -72, 28, 38) + sail(64, -28, 32, 46) + sail(0, -98, 36, 38) + sail(0, -54, 48, 78) + (k.arg ? at(3, -18, 0.42, emblemMark(k.arg, INK)) : '')
    + tube('M92 36 L124 8', wood, 6) + cel('M-122 6 L-84 10 L-80 34 H60 L64 26 L116 24 C112 56 98 84 76 104 H-78 C-100 88 -116 54 -122 6Z', h, { k: 12, inside: L('M-116 52 H112 M-104 76 H98', dark(h, 0.36), 4) + L('M-118 34 H-82 L-78 46 H62 L68 38 H112', light(h, 0.45), 6) })
    + [-52, -20, 12, 44].map((x) => cel(`M${x - 9} 56 h18 v14 h-18Z`, '#2a1c1a', { k: 0, hi: 0, w: 3.5 }) + C(x, 63, 4.4, '#8a92a0')).join('') + cel('M-110 16 h18 v14 h-18Z', '#ffd87a', { k: 0, hi: 0, w: 3.5 })
    + L('M-124 104 C-108 92 -92 92 -76 104 C-60 116 -44 116 -28 104 C-12 92 4 92 20 104 C36 116 52 116 68 104 C84 92 104 92 122 104', '#ffffff', 7);
};

export const CREATURES: Record<string, Glyph> = {
  dino: (k) => { const c = col(k, '#6a8a4a'); return (DINO[k.arg] ?? DINO.allo)(c, col2(k, mix(c, '#e8a04a', 0.5))); },
  ship: galleon,
  shipskull: (k) => galleon({ ...k, arg: 'skull' }),
};
