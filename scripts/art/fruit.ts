import type { FruitLook } from '../../src/types';
import { C, L, dark, light, mix, poly, spiral } from './draw';
import { INK, at, cel, tube, two, around } from './glyphs';

/**
 * Frutti del Diavolo che la serie mostra: forme proprie costruite dalla descrizione testuale
 * (`src/data/onepiece/fruitLooks.ts`). I frutti mai mostrati usano una riga simbolica in `art.ts`.
 */
const swirlAt = (x: number, y: number, r: number, c: string, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot})">${L(spiral(0, 0, r, 1.7), c, 5.4)}</g>`;
/** Spirali in griglia, ritagliate nella forma. */
const swirls = (c: string, half = false) => { let s = ''; for (let j = 0; j < (half ? 3 : 6); j += 1) for (let i = 0; i < 6; i += 1) s += swirlAt(-125 + i * 50 + (j % 2) * 25, -112 + j * 46, 19, c, (i * 70 + j * 130) % 360); return s; };
const petalish = (k: number, d: string, c: string, sw: string, r: number) => around(k, () => cel(d, c, { k: 8 }) + swirlAt(0, -r, 15, sw));

const BODY: Record<string, string> = {
  round: 'M0 -92 C70 -94 104 -40 102 14 C100 78 56 118 0 118 C-56 118 -100 78 -102 14 C-104 -40 -70 -94 0 -92Z',
  pear: 'M0 -104 C36 -104 50 -72 54 -40 C60 -8 102 14 102 60 C102 104 56 124 0 124 C-56 124 -102 104 -102 60 C-102 14 -60 -8 -54 -40 C-50 -72 -36 -104 0 -104Z',
  heart: 'M0 122 C-60 80 -116 30 -110 -34 C-104 -88 -36 -100 0 -60 C36 -100 104 -88 110 -34 C116 30 60 80 0 122Z',
  apple: 'M0 -70 C30 -100 104 -90 106 -16 C108 60 60 122 26 116 C10 112 -10 112 -26 116 C-60 122 -108 60 -106 -16 C-104 -90 -30 -100 0 -70Z',
  mochi: 'M0 -96 C64 -96 92 -54 86 -6 C80 40 60 62 66 84 C76 100 108 100 108 116 H-108 C-108 100 -76 100 -66 84 C-60 62 -80 40 -86 -6 C-92 -54 -64 -96 0 -96Z',
  skull: 'M0 -96 C70 -96 104 -46 98 14 C94 44 78 56 64 64 L62 112 C56 124 34 124 30 110 L24 88 L18 112 C12 124 -12 124 -18 112 L-24 88 L-30 110 C-34 124 -56 124 -62 112 L-64 64 C-78 56 -94 44 -98 14 C-104 -46 -70 -96 0 -96Z',
  paw: 'M0 118 C-60 118 -104 84 -100 34 C-98 8 -84 -6 -86 -30 C-88 -74 -36 -78 -32 -40 C-34 -100 34 -100 32 -40 C36 -78 88 -74 86 -30 C84 -6 98 8 100 34 C104 84 60 118 0 118Z',
  cactus: 'M0 -84 C34 -84 52 -70 66 -54 C66 -84 78 -106 96 -100 C116 -90 104 -50 92 -22 C108 10 106 118 0 118 C-106 118 -108 10 -92 -22 C-104 -50 -116 -90 -96 -100 C-78 -106 -66 -84 -66 -54 C-52 -70 -34 -84 0 -84Z',
  peach: 'M0 -88 C50 -104 108 -66 106 0 C104 60 50 100 0 126 C-50 100 -104 60 -106 0 C-108 -66 -50 -104 0 -88Z',
  weight: 'M-60 -86 C-30 -96 30 -96 60 -86 L70 -40 H96 L104 110 C60 124 -60 124 -104 110 L-96 -40 H-70Z',
  mango: 'M20 -100 C90 -80 112 0 84 62 C60 118 -40 130 -84 84 C-124 40 -84 -30 -40 -60 C-20 -76 -8 -106 20 -100Z',
  banana: 'M70 -106 C96 -50 90 60 -20 108 C-60 124 -106 100 -104 76 C-40 78 30 10 38 -96Z',
  mushroom: 'M0 -104 C74 -104 118 -50 116 4 C90 24 56 26 40 22 C44 60 52 90 46 116 H-46 C-52 90 -44 60 -40 22 C-56 26 -90 24 -116 4 C-118 -50 -74 -104 0 -104Z',
};
const composite = (l: FruitLook, sw: string): string | null => {
  const c = l.color, c2 = l.color2 ?? light(c, 0.3), c3 = l.color3 ?? dark(c, 0.3);
  const balls = (P: number[][], tone = c) => P.map(([x, y, r]) => cel(poly(x, y, r, 26), tone, { k: r * 0.24 }) + swirlAt(x, y, r * 0.56, sw, x * 3)).join('');
  switch (l.body) {
    case 'flames': return [[-62, 40, -30, 0.8], [62, 40, 30, 0.8], [-34, -6, -14, 0.9], [36, -6, 14, 0.9], [0, 34, 0, 1.12]].map(([x, y, a, s]) => at(x, y, s, cel('M0 78 C-50 78 -62 30 -44 -4 C-36 -26 -12 -40 2 -92 C16 -40 40 -26 46 0 C62 34 48 78 0 78Z', c, { k: 9 }) + swirlAt(0, 34, 25, sw), a)).join('');
    case 'cloud': return balls([[-66, 34, 48], [66, 36, 48], [-40, -34, 46], [44, -36, 46], [0, 74, 50], [0, 8, 54]]);
    case 'tears': return [[-60, 30, -22], [60, 30, 22], [-32, -20, -12], [32, -20, 12], [-32, 78, -8], [32, 78, 8], [0, 36, 0]].map(([x, y, a]) => at(x, y, 0.62, cel('M0 -112 C22 -58 74 -14 74 36 C74 80 40 110 0 110 C-40 110 -74 80 -74 36 C-74 -14 -22 -58 0 -112Z', c, { k: 13, w: 7 }) + swirlAt(0, 34, 40, sw), a)).join('');
    case 'berry': case 'grapes': return balls([[0, 96, 34], [-34, 58, 36], [36, 58, 36], [-68, 14, 36], [0, 18, 38], [68, 14, 36], [-40, -32, 36], [40, -32, 36], [0, -60, 34]]);
    case 'flower': return petalish(6, 'M0 6 C-52 -20 -54 -104 0 -112 C54 -104 52 -20 0 6Z', c, sw, 66) + cel(poly(0, 0, 32, 26), c2, { k: 7 });
    case 'twin_hearts': return at(-54, 24, 0.66, cel(BODY.heart, c, { k: 14, w: 7 }) + [[-40, -20], [40, -20], [0, 50]].map(([x, y]) => at(x, y, 0.22, cel(BODY.heart, c3, { w: 12 }))).join(''), 12) + at(56, 30, 0.66, cel(BODY.heart, c2, { k: 14, w: 7 }) + [[-40, -20], [40, -20], [0, 50]].map(([x, y]) => at(x, y, 0.22, cel(BODY.heart, c3, { w: 12 }))).join(''), -12);
    case 'ghosts': return [[-80, 0.74, -16], [80, 0.74, 16], [-42, 0.9, -8], [42, 0.9, 8], [0, 1.06, 0]].map(([x, s, a]) => at(x, 24, s, cel('M-30 90 C-40 20 -40 -70 0 -100 C40 -70 40 20 30 90Z', c, { k: 8 }), a)).join('') + C(-13, -20, 8, INK) + C(13, -20, 8, INK) + swirlAt(0, 40, 21, sw);
    case 'jaws': return cel(BODY.round, c, { k: 14, inside: swirls(sw) }) + cel('M-104 14 L-76 -10 L-50 18 L-24 -8 L2 20 L28 -8 L54 18 L78 -10 L104 14 L100 40 L76 20 L52 48 L28 22 L2 50 L-24 22 L-50 48 L-76 20 L-100 40Z', c2, { k: 5 });
    case 'blades': return [-46, -23, 0, 23, 46].map((a) => at(a * 0.5, 40, 1, cel('M-16 66 C-34 0 -26 -90 10 -132 C24 -80 26 10 16 66Z', c, { k: 0, inside: `<path d="M-4 66 C-10 0 -6 -80 10 -132 C24 -80 26 10 16 66Z" fill="${c2}"/>` }) + swirlAt(7, 6, 9, sw), a)).join('');
    case 'twin': return at(-52, 30, 0.72, cel(BODY.round, c, { k: 14, w: 7, inside: L('M-60 -100 C-90 0 -80 60 -50 124 M0 -100 V124 M60 -100 C90 0 80 60 50 124', c2, 17) }) + swirlAt(0, 6, 40, sw)) + at(58, 40, 0.72, cel(BODY.round, c, { k: 14, w: 7, inside: L('M-60 -100 C-90 0 -80 60 -50 124 M0 -100 V124 M60 -100 C90 0 80 60 50 124', c2, 17) }) + swirlAt(0, 6, 40, sw));
    case 'segments': return cel(BODY.round, c, { k: 12, inside: `<path d="M-40 -100 C-60 0 -60 60 -30 124 H30 C60 60 60 0 40 -100Z" fill="${c2}"/><path d="M40 -100 C60 0 60 60 30 124 H120 V-100Z" fill="${c3}"/>` }) + two(L('M36 -88 C58 0 56 60 32 112', INK, 4) + [-60, -30, 0, 30, 60, 88].map((y) => L(`M${36 + (60 - Math.abs(y)) / 6} ${y} l18 6`, INK, 4)).join(''));
    case 'wheel': return cel(poly(0, 14, 104, 40), c, { k: 14, inside: swirls(sw) }) + cel(poly(0, 14, 48, 30), c2, { k: 9 }) + swirlAt(0, 14, 32, dark(c2, 0.45));
    case 'scales': case 'pineapple': case 'fruitlets': {
      const d = l.body === 'scales' ? 'M0 -100 C70 -96 96 -30 92 20 C88 80 50 122 0 124 C-50 122 -88 80 -92 20 C-96 -30 -70 -96 0 -100Z' : BODY.round;
      const spiky = l.body === 'fruitlets';
      let q = '';
      for (let j = 0; j < 7; j += 1) for (let i = 0; i < 6; i += 1) { const x = -115 + i * 46 + (j % 2) * 23, y = -100 + j * 37; q += at(x, y, 1, cel(spiky ? 'M0 -30 L25 6 C18 28 -18 28 -25 6Z' : 'M-24 -20 H24 C26 6 14 22 0 30 C-14 22 -26 6 -24 -20Z', l.body === 'scales' && (i + j) % 2 ? mix(c, '#ffffff', 0.12) : c, { k: 5, w: 3.4 }) + swirlAt(0, 2, 10, l.body === 'scales' ? c2 : sw, i * 50)); }
      return cel(d, dark(c, 0.3), { k: 13, inside: q });
    }
    case 'persimmon': return cel('M0 -66 C76 -76 122 -30 118 26 C112 84 60 108 0 108 C-60 108 -112 84 -118 26 C-122 -30 -76 -76 0 -66Z', c, { k: 14, inside: swirls(sw, true) });
    case 'bananas': return two([[86, 26], [44, 12]].map(([a, x]) => at(x, 40, 0.9, cel('M-14 60 C-34 0 -22 -100 14 -140 C34 -120 28 10 18 60Z', c, { k: 7, inside: swirlAt(4, 10, 13, sw) + swirlAt(6, -40, 11, sw) }), a * 0.62)).join('')) + at(0, 40, 0.96, cel('M-18 60 C-34 0 -26 -110 0 -146 C26 -110 34 0 18 60Z', c, { k: 8, inside: swirlAt(0, 16, 15, sw) + swirlAt(0, -36, 13, sw) + swirlAt(0, -84, 10, sw) }));
    case 'strawberry': return cel('M0 -84 C60 -104 112 -60 98 0 C84 60 40 106 0 124 C-40 106 -84 60 -98 0 C-112 -60 -60 -104 0 -84Z', c, { k: 13, inside: swirls(sw) }) + cel('M0 -70 C-20 -50 -50 -56 -66 -76 C-40 -96 -16 -92 0 -86 C16 -92 40 -96 66 -76 C50 -56 20 -50 0 -70Z', '#5a9a3a', { k: 4, w: 4.4 });
    default: return null;
  }
};
const STEM: Record<string, (c: string) => string> = {
  curl: (c) => tube('M0 -84 C-6 -124 40 -140 48 -112 C52 -92 26 -90 28 -106', c, 11),
  T: (c) => tube('M0 -84 V-122 M-30 -118 C-46 -118 -46 -138 -30 -136 M-30 -120 C-10 -128 10 -128 30 -120 C46 -118 46 -138 30 -136', c, 11),
  leaves: (c) => [-56, -28, 0, 28, 56].map((a) => at(0, -78, 1, cel('M0 6 C-20 -16 -14 -46 0 -66 C14 -46 20 -16 0 6Z', c, { k: 5, w: 4 }), a)).join(''),
  bush: (c) => [-70, -46, -22, 0, 22, 46, 70].map((a) => at(0, -74, 1, cel('M0 6 C-20 -16 -14 -46 0 -66 C14 -46 20 -16 0 6Z', c, { k: 5, w: 4 }), a)).join(''),
  crown: (c) => [-50, -25, 25, 50, 0].map((a, i) => at(0, -70, 1, cel('M0 8 C-22 -14 -10 -40 -4 -74 C14 -50 24 -16 0 8Z', i % 2 ? '#f2d040' : c, { k: 5, w: 4.4 }), a)).join(''),
  fuse: (c) => tube('M0 -70 C0 -110 34 -104 34 -132', c, 9) + L('M34 -132 L24 -148 M34 -132 L38 -152 M34 -132 L52 -144', '#ffd23a', 5),
  zigzag: (c) => L('M0 -80 L16 -100 L-6 -112 L14 -140', INK, 18) + L('M0 -80 L16 -100 L-6 -112 L14 -140', c, 9),
  needle: () => cel('M-5 -70 L-2 -148 H2 L5 -70Z', '#c6cdd9', { k: 3, w: 4 }),
  drip: (c) => tube('M0 -88 V-128', c, 13) + cel('M-20 -128 H20 V-112 C20 -98 10 -98 8 -112 C4 -90 -8 -92 -8 -112 C-12 -100 -20 -102 -20 -112Z', '#ffffff', { k: 3, w: 4 }),
  heart: (c) => tube('M-46 -30 C-60 -90 -20 -130 0 -96 C20 -130 60 -90 50 -26', c, 10),
  twin: (c) => tube('M-50 -28 C-46 -80 -20 -100 0 -112 C24 -100 50 -76 58 -18', c, 11),
  eight: (c) => tube('M0 -88 V-108 C-20 -140 -60 -130 -44 -112 C-30 -100 -10 -110 0 -118 C10 -126 30 -136 44 -124 C60 -106 20 -96 0 -108', c, 9),
  /** Sette steli con le estremità a triangolo. */
  seven: (c) => [-66, -44, -22, 0, 22, 44, 66].map((a) => at(0, -66, 1, tube('M0 0 V-46', c, 6) + cel('M0 -82 L13 -46 H-13Z', c, { k: 3, w: 4 }), a)).join(''),
  double: (c) => tube('M0 -84 C-4 -116 -40 -128 -44 -106 M0 -84 C4 -116 40 -128 44 -106', c, 10),
  base: (c) => cel('M-26 88 H26 L18 124 H-18Z', c, { k: 5 }),
  none: () => '',
};
export function fruit(l: FruitLook): string {
  const c = l.color, sw = l.swirl ?? dark(c, 0.45), f = new Set(l.features ?? []);
  const stem = (STEM[l.stem ?? 'curl'] ?? STEM.curl)(l.stemColor ?? (l.body === 'fruitlets' ? l.color2 : undefined) ?? (l.body === 'persimmon' ? '#8a6038' : '#5a9a3a'));
  const inside = l.body === 'segments' ? '' : swirls(sw, f.has('half_swirls'));
  const ribs = f.has('ribs') || l.body === 'melon' ? L('M-60 -100 C-96 0 -80 70 -50 126 M0 -100 V126 M60 -100 C96 0 80 70 50 126', dark(c, 0.28), 8) : '';
  const stripes = f.has('stripes') ? L('M-120 -40 L120 -80 M-120 10 L120 -30 M-120 60 L120 20 M-120 110 L120 70', l.color2 ?? light(c, 0.4), 13) : '';
  const base = composite(l, sw) ?? cel(BODY[l.body] ?? BODY.round, c, { k: 15, w: 5.4, inside: ribs + stripes + inside });
  let s = (l.stem === 'base' ? base + stem : stem + base);
  if (f.has('collar')) s = two(cel('M20 -80 C70 -130 130 -90 112 -10 C90 -50 60 -60 20 -80Z', l.color2 ?? '#3f6a3a', { k: 8 })) + s;
  if (f.has('cracks')) s += L('M-96 60 L-66 40 L-48 70 L-18 44 L2 78 L28 48 L48 76 L72 46 L96 66 M-48 70 L-40 108 M2 78 L6 116 M48 76 L44 108', INK, 5);
  if (f.has('sparks')) s += two(L('M108 -30 L130 -46 L124 -26 L146 -36 M112 50 L136 48 L124 62 L146 66', INK, 9) + L('M108 -30 L130 -46 L124 -26 L146 -36 M112 50 L136 48 L124 62 L146 66', '#ffe45a', 4.4));
  if (f.has('drips')) s += cel('M-52 -52 C-50 -100 50 -100 52 -52 C50 -20 40 -20 36 -44 C30 0 14 0 10 -40 C4 -10 -10 -12 -14 -42 C-22 -8 -36 -10 -38 -44 C-42 -26 -52 -30 -52 -52Z', '#ffffff', { k: 5, w: 4.4 });
  if (f.has('vine')) s += tube('M-90 -10 C-40 30 40 -20 92 30 C50 70 -30 50 -56 90', l.stemColor ?? '#e8c84a', 7);
  if (f.has('ears')) s = two(cel('M36 -70 L74 -132 L98 -48Z', c, { k: 7 })) + s;
  if (f.has('horns')) s = two(cel('M40 -70 C60 -130 100 -130 112 -104 C90 -104 84 -80 78 -46Z', '#f4ead2', { k: 6 })) + s;
  if (f.has('rings')) s += [[-50, 0, 25], [44, -20, 21], [30, 60, 25], [-40, 70, 17]].map(([x, y, r]) => C(x, y, r, l.color2 ?? '#fff') + C(x, y, r * 0.48, l.color3 ?? '#000')).join('');
  if (f.has('spots')) s += [[-50, 0, 17], [40, -30, 13], [56, 50, 19], [-20, 70, 15], [-6, -40, 11]].map(([x, y, r]) => C(x, y, r, l.color2 ?? dark(c, 0.35), 0.9)).join('');
  return s;
}
