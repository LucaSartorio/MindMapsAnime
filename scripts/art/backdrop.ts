import { C, F, L, colorDistance, light, dark, mix, rays, rng } from './draw';

/** Sfondi leggeri per mondo: gradiente + un motivo grafico, mai un simbolo ufficiale. */
const petal = (x: number, y: number, r: number, a: number, f: string, o: number) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${r})" d="M0 -1 C.8 -.6 .7 .6 0 1 C-.7 .6 -.8 -.6 0 -1Z" fill="${f}" opacity="${o}"/>`;
type Motif = (c: string, r: () => number) => string;
const scatter = (r: () => number, k: number, f: (x: number, y: number, i: number) => string) => Array.from({ length: k }, (_, i) => f(Math.round(r() * 400), Math.round(r() * 330), i)).join('');
const MOTIFS: Record<string, Motif> = {
  naruto: (c, r) => L('M-20 330 C60 300 60 200 150 210 C230 220 230 120 330 130 C390 136 410 90 420 60', light(c, 0.5), 20, 0.22) + scatter(r, 9, (x, y, i) => petal(x, y, 8 + (i % 3) * 3, i * 47, '#c8f07a', 0.5)),
  onepiece: (c) => C(312, 96, 62, '#fff2b8', 0.55) + F('M-10 330 C30 300 60 300 100 326 C140 352 170 300 210 300 C250 300 280 350 320 330 C360 310 390 310 420 336 V510 H-10Z', light(c, 0.35), 0.34) + F('M-10 380 C40 350 80 360 120 380 C170 404 210 350 260 360 C310 372 350 390 420 366 V510 H-10Z', light(c, 0.6), 0.3),
  dragonball: (c) => rays(200, 210, 16, 480, 0.12, '#fff6c4', 0.34),
  hunterxhunter: (c) => L('M200 -10 L390 100 V320 L200 430 L10 320 V100Z', light(c, 0.6), 5, 0.4) + L('M200 40 L346 124 V296 L200 380 L54 296 V124Z', light(c, 0.6), 3, 0.3) + C(200, 210, 148, light(c, 0.7), 0.16),
  blackclover: (c, r) => C(200, 190, 178, 'none', 1, ` stroke="${light(c, 0.6)}" stroke-width="5" opacity=".42"`) + C(200, 190, 152, 'none', 1, ` stroke="${light(c, 0.6)}" stroke-width="2.4" stroke-dasharray="20 9" opacity=".55"`) + scatter(r, 9, (x, y) => C(x, y, 3.4, '#fff2b8', 0.6)),
  bleach: (c) => F('M-20 300 L420 40 V78 L-20 352Z', '#ffffff', 0.24) + F('M-20 200 L420 -30 V-14 L-20 226Z', '#ffffff', 0.16) + F('M-20 430 L420 190 V202 L-20 450Z', '#ffffff', 0.16),
  attackontitan: (c) => F('M-10 250 H50 V226 H90 V250 H140 V226 H180 V250 H230 V226 H270 V250 H320 V226 H360 V250 H410 V510 H-10Z', dark(c, 0.45), 0.6) + L('M-10 300 H410 M-10 350 H410 M60 250 V300 M150 250 V300 M250 250 V300 M340 250 V300 M20 300 V350 M110 300 V350 M300 300 V350 M380 300 V350', light(c, 0.3), 2, 0.28) + F('M250 60 C300 40 340 70 400 50 V90 C340 106 300 80 250 92Z', '#fff', 0.18),
  jujutsukaisen: (c) => F('M-10 420 C70 380 20 300 90 280 C60 220 130 190 110 120 C170 170 150 60 220 10 C210 90 290 90 270 170 C330 140 320 230 330 260 C390 250 370 350 420 380 V510 H-10Z', dark(c, 0.5), 0.55) + L('M40 120 C90 80 70 40 120 0 M320 30 C300 90 380 110 360 170', light(c, 0.6), 5, 0.3),
  fullmetalalchemist: (c) => C(200, 190, 172, 'none', 1, ` stroke="${light(c, 0.7)}" stroke-width="4" opacity=".5"`) + C(200, 190, 150, 'none', 1, ` stroke="${light(c, 0.7)}" stroke-width="2" opacity=".5"`) + L('M200 40 L330 265 H70Z M200 340 L70 115 H330Z', light(c, 0.7), 2.6, 0.38),
  sololeveling: (c, r) => scatter(r, 16, (x, y, i) => F(`M${x} ${y} l${5 + (i % 3) * 3} ${-20 - (i % 4) * 9} l${5 + (i % 3) * 3} ${20 + (i % 4) * 9} l${-5 - (i % 3) * 3} 12Z`, light(c, 0.5), 0.36)) + L('M30 60 H120 M280 90 H380 M20 300 H90 M310 320 H390', light(c, 0.7), 2.4, 0.45),
};
export function backdrop(world: string, tint: string, seed: string, w = 400, h = 500): string {
  const r = rng(seed), t = mix(tint, '#ffffff', 0.04);
  return `<defs><linearGradient id="bg" x1="0" y1="0" x2=".35" y2="1"><stop offset="0" stop-color="${light(t, 0.42)}"/><stop offset=".55" stop-color="${t}"/><stop offset="1" stop-color="${dark(t, 0.62)}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#bg)"/>${(MOTIFS[world] ?? ((c: string) => rays(200, 200, 12, 480, 0.12, light(c, 0.6), 0.25)))(t, r)}`;
}

/** Tinte di sfondo per mondo: si sceglie quella che stacca di più dai colori della figura. */
const TINTS: Record<string, string[]> = {
  naruto: ['#e0702c', '#2f6fb0', '#3f8f5a', '#a8383a', '#6a55a8'],
  onepiece: ['#2f86cc', '#e0953a', '#2aa59a', '#d0504a', '#5a66b8'],
  dragonball: ['#e8902c', '#3a86d0', '#4fa85a', '#c84a4a', '#7a5ab8'],
  hunterxhunter: ['#2f9a6a', '#d08a2c', '#3a78b8', '#a84a7a', '#7060b0'],
  blackclover: ['#5a3f9a', '#2f7a5a', '#a83a3a', '#c08a2c', '#2f62a0'],
  bleach: ['#3a5a98', '#c0643a', '#5a8a9a', '#7a4a8a', '#8a8a3a'],
  attackontitan: ['#a0744a', '#5a7a4a', '#4a6a8a', '#8a4a3a', '#7a7466'],
  jujutsukaisen: ['#4a4a9a', '#8a3a5a', '#2f7a8a', '#a8682f', '#5a8a4a'],
  fullmetalalchemist: ['#a8402e', '#3a5a90', '#b08a34', '#4a7a5a', '#6a4a80'],
  sololeveling: ['#3f46b0', '#6a3aa8', '#2f7ab0', '#a03a5a', '#2f8a7a'],
};
export function pickTint(world: string, id: string, avoid: string[]): string {
  const list = TINTS[world] ?? ['#4c7dd9', '#c9843a', '#8a6fd0', '#3f8f5a'];
  const r = rng(id);
  let best = list[0], score = -1;
  for (const t of list) { const s = Math.min(...avoid.map((a) => colorDistance(a, t)), 150) + r() * 60; if (s > score) { score = s; best = t; } }
  return best;
}
