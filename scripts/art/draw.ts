/**
 * Primitive del disegno in stile anime (linea nera, tinte piatte a due toni). Nessun DOM: tutto è stringa SVG,
 * deterministica, prodotta al build da `scripts/vite/entityArtPlugin.ts`. Geometria originale, mai artwork ufficiale.
 */
export type Pt = [number, number];

let uid = 0;
export const resetIds = () => { uid = 0; };
export const nextId = () => `i${(uid += 1)}`;

/** Generatore pseudo-casuale con seme testuale: stesso id → stesso disegno. */
export function rng(seed: string): () => number {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

const n = (v: number) => String(Math.round(v * 10) / 10);
const hex = (c: string) => { const s = c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c; return [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)); };
export const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return `#${A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
export const lum = (c: string) => { const [r, g, b] = hex(c); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
export const colorDistance = (a: string, b: string) => { const A = hex(a), B = hex(b); return Math.hypot(...A.map((v, i) => v - B[i])); };
/** Ombra da cartone animato: più scura e leggermente virata al viola-rosso; luce virata al giallo. */
export const dark = (c: string, t = 0.34) => mix(c, lum(c) > 0.8 ? '#6d6a9c' : '#2a0f35', t);
export const light = (c: string, t = 0.4) => mix(c, '#fff6d8', t);

export const F = (d: string, fill: string, op = 1) => `<path d="${d}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}/>`;
export const L = (d: string, s: string, w = 2, op = 1) => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${n(w)}" stroke-linecap="round" stroke-linejoin="round"${op < 1 ? ` opacity="${op}"` : ''}/>`;
export const C = (x: number, y: number, r: number, fill: string, op = 1, extra = '') => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}"${op < 1 ? ` opacity="${op}"` : ''}${extra}/>`;
export const El = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}"${extra}/>`;
export const G = (t: string, body: string) => `<g transform="${t}">${body}</g>`;
/** Specchia rispetto all'asse del volto (x = 200). */
export const flip = (body: string) => G('translate(400 0) scale(-1 1)', body);
export const clip = (d: string, body: string) => { const id = nextId(); return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${body}</g>`; };

export interface ShapeOpts { fill: string; line: string; w?: number; inside?: string }
/** Forma piena + contenuto ritagliato dentro + contorno. */
export const shape = (d: string, { fill, line, w = 2.6, inside = '' }: ShapeOpts) => `${F(d, fill)}${inside ? clip(d, inside) : ''}${w ? L(d, line, w) : ''}`;

/** Punti alternati valle/punta → ciocche curve. */
export function locks(pts: Pt[], b1 = 0.1, b2 = -0.1, close = ''): string {
  let d = `M${pts[0].join(' ')}`;
  for (let i = 1; i < pts.length; i += 1) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], dx = x1 - x0, dy = y1 - y0, b = i % 2 ? b1 : b2;
    d += ` Q${n(x0 + dx / 2 + dy * b)} ${n(y0 + dy / 2 - dx * b)} ${n(x1)} ${n(y1)}`;
  }
  return d + close;
}

export interface HairTone { base: string; light: string; dark: string; line: string }
export const hairTone = (c: string): HairTone => {
  const l = lum(c);
  if (l < 0.16) return { base: mix(c, '#15151d', 0.55), light: mix(c, '#7f89b8', 0.42), dark: mix(c, '#08080d', 0.75), line: '#08080d' };
  if (l > 0.8) return { base: c, light: '#ffffff', dark: mix(c, '#7f86b4', 0.42), line: '#2a2536' };
  return { base: c, light: mix(c, '#fff4c4', 0.48), dark: mix(c, '#5a1038', l > 0.55 ? 0.3 : 0.36), line: mix(c, '#12060f', 0.86) };
};

export interface SpikeOpts { b1?: number; b2?: number; close?: string; w?: number; sign?: 1 | -1; inner?: number; lt?: number; dk?: number; lines?: boolean; outline?: string }
/**
 * Capelli a ciocche: ogni ciocca ha un lato in luce, uno in ombra e una linea interna che entra nella massa.
 * `sign = 1` se i punti girano in senso orario (massa dietro la testa), `-1` per le frange.
 */
export function spikes(pts: Pt[], root: Pt, t: HairTone, o: SpikeOpts = {}): string {
  const { b1 = 0.1, b2 = -0.1, close = ' Z', w = 2.8, sign = 1, inner = 0.42, lt = 0.24, dk = 0.48, lines = true, outline } = o;
  const main = locks(pts, b1, b2, close);
  const q = (a: Pt, b: Pt, k: number): Pt => [(a[0] + b[0]) / 2 + (b[1] - a[1]) * k, (a[1] + b[1]) / 2 - (b[0] - a[0]) * k];
  const to = (a: Pt, b: Pt, k: number): Pt => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const P = (p: Pt) => `${n(p[0])} ${n(p[1])}`;
  const dot = (a: Pt, b: Pt) => (sign * ((b[1] - a[1]) * -0.55 - (b[0] - a[0]) * -0.85)) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
  let s = '', l = '';
  for (let i = 1; i < pts.length - 1; i += 2) {
    const v0 = pts[i - 1], tip = pts[i], v1 = pts[i + 1];
    const A = { v: v0, c: q(v0, tip, b1), o: v1 }, B = { v: v1, c: q(tip, v1, b2), o: v0 };
    // Il lato che guarda in alto a sinistra è in luce.
    const [li, sh] = dot(v0, tip) < dot(tip, v1) ? [B, A] : [A, B];
    const side = (e: typeof A, k: number, deep: number, fill: string) => {
      const m = to(e.v, root, deep), b = to(m, to(e.o, root, deep), k), c = to(e.c, to(li.c, sh.c, 0.5), Math.min(1, k * 2));
      return `<path d="M${P(tip)}Q${P(e.c)} ${P(e.v)}L${P(m)} ${P(b)}Q${P(c)} ${P(tip)}Z" fill="${fill}"/>`;
    };
    s += side(sh, dk, inner, t.dark) + side(li, lt, 0.16, t.light);
  }
  if (lines) for (let i = 2; i < pts.length - 1; i += 2) {
    const v = pts[i], m = to(v, root, inner), c = q(v, m, i % 4 ? 0.12 : -0.12);
    l += `<path d="M${n(v[0] - 1.6)} ${n(v[1])}Q${P(c)} ${P(m)}Q${n(c[0] + 2)} ${n(c[1] + 1.4)} ${n(v[0] + 1.8)} ${n(v[1] + 0.6)}Z" fill="${t.line}"/>`;
  }
  return `${F(main, t.base)}${clip(main, s + l)}<path d="${outline ?? main}" fill="none" stroke="${t.line}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

/** Massa di capelli liscia: ombra a destra, riflesso e linee di ciocca. */
export function smooth(d: string, t: HairTone, { shade = '', shine = [], lines = [], w = 2.8 }: { shade?: string; shine?: [string, number][]; lines?: [string, number][]; w?: number } = {}): string {
  return shape(d, { fill: t.base, line: t.line, w, inside: (shade ? F(shade, t.dark) : '') + shine.map(([p, k]) => L(p, t.light, k)).join('') + lines.map(([p, k]) => L(p, t.line, k, 0.85)).join('') });
}

export const star = (x: number, y: number, r: number, k = 0.42, points = 5, rot = -90) => {
  let d = '';
  for (let i = 0; i < points * 2; i += 1) { const a = ((rot + (i * 180) / points) * Math.PI) / 180, q = i % 2 ? r * k : r; d += `${i ? 'L' : 'M'}${n(x + Math.cos(a) * q)} ${n(y + Math.sin(a) * q)}`; }
  return `${d}Z`;
};
export const rays = (cx: number, cy: number, count: number, r: number, w: number, fill: string, op: number) =>
  `<path d="${Array.from({ length: count }, (_, i) => { const a = (i / count) * Math.PI * 2 + 0.13, b = a + w * (i % 3 ? 1 : 1.7); return `M${cx} ${cy}L${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}L${n(cx + Math.cos(b) * r)} ${n(cy + Math.sin(b) * r)}Z`; }).join('')}" fill="${fill}" opacity="${op}"/>`;
export const spiral = (cx: number, cy: number, r: number, turns: number) => { let d = ''; const N = Math.round(turns * 20); for (let i = 0; i <= N; i += 1) { const a = (i / 20) * Math.PI * 2, k = (r * i) / N; d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * k)} ${n(cy + Math.sin(a) * k)}`; } return d; };
export const poly = (cx: number, cy: number, r: number, sides: number, rot = -90) => { let d = ''; for (let i = 0; i < sides; i += 1) { const a = ((rot + (i * 360) / sides) * Math.PI) / 180; d += `${i ? 'L' : 'M'}${n(cx + Math.cos(a) * r)} ${n(cy + Math.sin(a) * r)}`; } return `${d}Z`; };
