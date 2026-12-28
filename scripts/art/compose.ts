import type { FruitLook } from '../../src/types';
import type { Look } from './looks';
import { portraitColor } from './palette';
import { C, F, G, L, clip, dark, light, rays, resetIds, rng, spiral, star } from './draw';
import { backdrop, pickTint } from './backdrop';
import { BEASTS, defaultBelly } from './beast';
import { CREATURES } from './creatures';
import { figure } from './portrait';
import { GLYPHS, INK, at, cel, tube, type Glyph } from './glyphs';
import { ARCHITECTURE } from './architecture';
import { ICONIC } from './iconic';
import { LANDMARKS } from './landmarks';
import { PLACES } from './places';
import { PROPS } from './props';
import { SCENES } from './scene';
import { fruit } from './fruit';

/**
 * Tecniche, stemmi, luoghi e archi descritti in poche parole (`src/data/<mondo>/art.ts`), una riga per entità:
 *
 *   id | sfondo tinta | simbolo simbolo …
 *
 * - id senza prefisso (`?` finale = resa simbolica: l'opera non mostra un aspetto preciso).
 * - sfondo: effetto delle tecniche (`FX`), targa degli stemmi (`PLATES`) o scena di luoghi e archi (`SCENES`).
 * - simbolo: `nome[/variante][:colore[:colore2]][@posizione]`; posizione = ancora (`c l r t b tl tr bl br bg`), con
 *   `*scala` facoltativa, oppure `x,y[,scala[,rotazione]]`. Senza posizione vale l'ordine: centro, poi gli angoli.
 * - `who/<personaggio>` disegna un personaggio del mondo, con varianti: `who/dbz-goku{hair=yellow;style=super;+aura}`.
 * - `beast/<forma>:<pelo>[:<occhi>]` disegna una creatura.
 */
export interface Sketch { fx: string; tint?: string; items: string[]; symbolic: boolean }
export type Sketches = Map<string, Sketch>;

export function parseSketches(text: string, prefix: string): Sketches {
  const out: Sketches = new Map();
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const [key, bg = '', body = ''] = line.split('|').map((x) => x.trim());
    const symbolic = key.endsWith('?'), name = symbolic ? key.slice(0, -1) : key;
    const id = name.startsWith('=') ? name.slice(1) : prefix + name;
    if (out.has(id)) throw new Error(`entity-art: disegno doppio "${id}"`);
    const [fx, tint] = bg.split(/\s+/);
    if (!fx) throw new Error(`entity-art: riga incompleta "${line}"`);
    out.set(id, { fx, tint, items: body.split(/\s+/).filter(Boolean), symbolic });
  }
  return out;
}

const ANCHORS: Record<string, [number, number, number]> = { c: [0, 0, 1.28], l: [-72, 6, 1.02], r: [72, 6, 1.02], t: [0, -112, 0.56], b: [0, 118, 0.56], tl: [-118, -112, 0.5], tr: [118, -112, 0.5], bl: [-116, 116, 0.52], br: [116, 114, 0.52], bg: [0, 0, 1.74] };
const ORDER = ['c', 'br', 'tl', 'tr', 'bl', 't', 'b'];
const GROUND: Record<string, [number, number, number]> = { c: [0, 0, 1.16], l: [-134, 8, 0.86], r: [134, 8, 0.86], t: [0, -96, 0.5], b: [0, 74, 0.46], tl: [-168, -104, 0.46], tr: [168, -104, 0.46], bl: [-166, 58, 0.46], br: [166, 58, 0.46], bg: [0, -24, 1.5], ll: [-186, 14, 0.6], rr: [186, 14, 0.6], wc: [0, 14, 0.94], wl: [-104, 18, 0.88], wr: [104, 18, 0.88], w1: [-158, 30, 0.78], w2: [158, 30, 0.78], up: [0, -88, 0.72], ul: [-130, -84, 0.72], ur: [130, -84, 0.72] };
const GROUND_ORDER = ['c', 'll', 'rr', 'tr', 'bl', 'br', 'tl'];

export interface Ctx { /** Finestre accese (scene notturne). */ night?: boolean; world: string; prefix: string; looks: Map<string, Look>; fruits?: Record<string, FruitLook> }
const color = (v: string | undefined) => (v ? portraitColor(v, 'red') : '');

function who(arg: string, ctx: Ctx, id: string): string {
  const m = /^([^{]+)(?:\{(.*)\})?$/.exec(arg);
  if (!m) throw new Error(`entity-art: ${id}: personaggio "${arg}" illeggibile`);
  const base = ctx.looks.get(m[1].startsWith('char-') ? m[1] : ctx.prefix + m[1]);
  if (!base) throw new Error(`entity-art: ${id}: personaggio sconosciuto "${m[1]}"`);
  const look: Look = { ...base, face: { ...base.face }, marks: [...(base.marks ?? [])] };
  for (const part of (m[2] ?? '').split(';').filter(Boolean)) {
    if (part.startsWith('+')) { look.marks?.push(part.slice(1)); continue; }
    if (part === '-') { look.marks = []; continue; }
    if (part.startsWith('-')) { look.marks = look.marks?.filter((x) => x.split(':')[0] !== part.slice(1)); continue; }
    const eq = part.indexOf('='), k = part.slice(0, eq), v = part.slice(eq + 1);
    if (k === 'style') look.hairStyle = v;
    else if (['shape', 'brows', 'mouth', 'nose', 'eyeL', 'eyeR'].includes(k)) look.face = { ...look.face, [k]: v };
    else if (k === 'look') look.face = { ...look.face, eyes: v };
    else if (['hair', 'hair2', 'eyes', 'eyes2', 'skin', 'outfit', 'outfit2', 'outfit3', 'clothes', 'accent', 'sclera', 'fur'].includes(k)) (look as unknown as Record<string, string>)[k] = v;
    else throw new Error(`entity-art: ${id}: variante sconosciuta "${k}"`);
  }
  return G('translate(-200 -214)', figure({ world: ctx.world, id, look }));
}

/** Simboli della riga: quelli senza posizione prendono centro, poi gli angoli. */
function items(sketch: Sketch, ctx: Ctx, id: string, ground: boolean, only?: (t: string) => boolean): string {
  let free = 0;
  return sketch.items.filter(only ?? (() => true)).map((t) => item(t, t.lastIndexOf('@') < 0 ? free++ : 0, ctx, id, ground)).join('');
}

/** Nome e posizione di un simbolo della riga (`i` = posto automatico quando la riga non dà la posizione). */
function locate(token: string, i: number, id: string, ground: boolean): { head: string; name0: string; placed: boolean; x: number; y: number; s: number; rot: number } {
  const cut = token.lastIndexOf('@');
  const own = cut < 0 ? /\*([\d.]+)$/.exec(token) : null;
  const head = cut >= 0 ? token.slice(0, cut) : own ? token.slice(0, own.index) : token;
  const pos = cut >= 0 ? token.slice(cut + 1) : (ground ? GROUND_ORDER : ORDER)[Math.min(i, 6)] + (own?.[0] ?? '');
  const table = ground ? GROUND : ANCHORS;
  const [name0, mul] = pos.split('*');
  if (table[name0]) { const [x, y, s] = table[name0]; return { head, name0, placed: cut >= 0, x, y, s: s * (mul ? Number(mul) : 1), rot: 0 }; }
  const p = pos.split(',').map(Number);
  if (p.some(Number.isNaN)) throw new Error(`entity-art: ${id}: posizione "${pos}" sconosciuta`);
  return { head, name0, placed: cut >= 0, x: p[0], y: p[1], s: p[2] ?? 1, rot: p[3] ?? 0 };
}

/** Riquadri [x0, y0, x1, y1] dei simboli piccoli di un luogo: un'inquadratura ravvicinata non deve tagliarli a metà. */
export function smallItems(id: string, sketch: Sketch): number[][] {
  let free = 0;
  return sketch.items.filter((t) => !t.startsWith('who/')).map((t) => locate(t, t.lastIndexOf('@') < 0 ? free++ : 0, id, true)).filter((q) => q.s < 0.6)
    .map(({ x, y, s }) => [240 + x - 74 * s, 196 + y - 96 * s, 240 + x + 74 * s, 196 + y + 96 * s]);
}

/** Un simbolo della riga, già posizionato. */
function item(token: string, i: number, ctx: Ctx, id: string, ground: boolean): string {
  const { head, name0, placed, x, y, s, rot } = locate(token, i, id, ground);
  const brace = head.indexOf('{');
  const flat = brace < 0 ? head : head.slice(0, brace);
  const [nameArg, c1, c2] = flat.split(':');
  const slash = nameArg.indexOf('/'), name = slash < 0 ? nameArg : nameArg.slice(0, slash), arg = slash < 0 ? '' : nameArg.slice(slash + 1);
  if (name === 'who') {
    // Il busto deve uscire dal bordo inferiore del riquadro.
    const k = !placed || ANCHORS[name0] || GROUND[name0] ? s * (ground ? 0.72 : 0.68) : s;
    return at(x, y + (ground ? 18 : 22), k, who(head.slice(4), ctx, id), rot);
  }
  if (name === 'beast') {
    if (!BEASTS[arg]) throw new Error(`entity-art: ${id}: creatura sconosciuta "${arg}"`);
    const fur = portraitColor(c1, 'brown');
    return at(x, y + 16, s * 0.72, G('translate(-200 -220)', BEASTS[arg]({ fur, belly: defaultBelly(fur), iris: portraitColor(c2, 'amber'), accent: '#c8303a', hasAccent: false })), rot);
  }
  const build = ground ? ICONIC[name] ?? ARCHITECTURE[name] : undefined;
  const g: Glyph | undefined = build ? (k) => build(k, { world: ctx.world, night: ctx.night ?? false, r: seeded(`${id}${name}${x}`) }) : CREATURES[name] ?? LANDMARKS[name] ?? PROPS[name] ?? PLACES[name] ?? GLYPHS[name];
  if (!g) throw new Error(`entity-art: ${id}: simbolo sconosciuto "${name}"`);
  const body = g({ c: color(c1), c2: color(c2), has: Boolean(c1), has2: Boolean(c2), arg });
  if (arg === 'upside') return at(x, y, s, G('rotate(180)', body), rot);
  return at(x, y, s, WRECKABLE.has(name) && (arg === 'broken' || arg === 'ruin') ? wreck(body) : body, rot);
}
/** Il primo valore di `rng` è simile per id simili: si scartano i primi tre. */
const seeded = (id: string) => { const r = rng(id); r(); r(); r(); return r; };
/** Edifici distrutti (`/broken`, `/ruin`): inclinati, con una crepa, macerie e fumo. */
const WRECKABLE = new Set(['houses', 'building', 'skyline', 'castle', 'school', 'tower', 'fortress', 'house_big', 'house_small']);
const plain = { c: '', c2: '', has: false, has2: false, arg: '' };
const wreck = (body: string) => at(40, -78, 0.6, GLYPHS.smoke({ ...plain, c: '#6a6474', has: true })) + at(0, 14, 1, body, -7) + L('M10 -50 L-14 -16 L16 4 L-10 34 L8 60', INK, 9) + at(-74, 88, 0.34, GLYPHS.rock({ ...plain, c: '#8a8a94', has: true })) + at(60, 92, 0.3, GLYPHS.rock({ ...plain, c: '#9a9aa4', has: true })) + at(-6, 100, 0.24, GLYPHS.rock({ ...plain, c: '#7a7a84', has: true }));

/* ------------------------------------------------- effetti delle tecniche */
const speed = (t: string, id: string) => { const r = rng(id + 's'); let s = ''; for (let i = 0; i < 46; i += 1) { const a = (i / 46) * Math.PI * 2 + r() * 0.1, d = 128 + r() * 60, w = 0.012 + r() * 0.03; s += `M${Math.round(200 + Math.cos(a) * d)} ${Math.round(200 + Math.sin(a) * d)}L${Math.round(200 + Math.cos(a - w) * 330)} ${Math.round(200 + Math.sin(a - w) * 330)}L${Math.round(200 + Math.cos(a + w) * 330)} ${Math.round(200 + Math.sin(a + w) * 330)}Z`; } return F(s, light(t, 0.75), 0.85); };
const FX: Record<string, (t: string, id: string) => string> = {
  plain: (t) => C(200, 200, 150, light(t, 0.5), 0.35),
  rays: (t) => rays(200, 200, 18, 330, 0.13, light(t, 0.7), 0.5) + C(200, 200, 120, light(t, 0.7), 0.35),
  speed,
  aura: (t) => C(200, 200, 178, light(t, 0.45), 0.35) + C(200, 200, 138, light(t, 0.6), 0.45) + C(200, 200, 98, light(t, 0.8), 0.4),
  impact: (t) => F(star(200, 200, 260, 0.52, 14, -80), light(t, 0.55), 0.7) + F(star(200, 200, 186, 0.56, 14, -70), light(t, 0.85), 0.75),
  dark: (t) => F('M0 0H400V400H0Z', '#0f0c18', 0.62) + C(200, 200, 160, t, 0.5) + C(200, 200, 110, light(t, 0.25), 0.4),
  waves: (t) => [60, 100, 140, 180].map((r) => C(200, 200, r, 'none', 1, ` stroke="${light(t, 0.6)}" stroke-width="7" opacity=".5"`)).join(''),
  split: (t) => F('M-10 410 L410 -10 V410Z', dark(t, 0.45), 0.8) + L('M-10 410 L410 -10', '#ffffff', 7, 0.8),
  dots: (t) => { let s = ''; for (let y = 10; y < 400; y += 26) for (let x = (y / 26) % 2 > 1 ? 10 : 23; x < 400; x += 26) { const d = Math.hypot(x - 200, y - 200); if (d > 120) s += C(x, y, Math.min(9, (d - 110) / 16), light(t, 0.6), 0.55); } return s; },
};

/** Frutto mai mostrato dalla serie: solo una sagoma generica a spirali dietro al simbolo del potere. */
FX.fruit = (t) => { const c = light(t, 0.5); let sw = ''; for (let j = 0; j < 6; j += 1) for (let i = 0; i < 6; i += 1) sw += at(-140 + i * 56 + (j % 2) * 28, -130 + j * 54, 1, L(spiral(0, 0, 20, 1.6), dark(t, 0.1), 6), i * 60); const d = 'M0 -140 C96 -146 162 -80 160 14 C158 110 88 172 0 172 C-88 172 -158 110 -160 14 C-162 -80 -96 -146 0 -140Z'; return G('translate(200 204)', tube('M0 -136 C-6 -178 50 -196 58 -166 C62 -146 34 -146 38 -160', light(t, 0.3), 13) + F(d, c) + clip(d, sw) + L(d, INK, 5)); };

const svg = (w: number, h: number, body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body}</svg>`;
const firstColor = (k: Sketch) => { const c = /:([^:@]+)/.exec(k.items[0] ?? '')?.[1]; return c ? portraitColor(c, 'red') : '#8a8a8a'; };

export function ability(id: string, sketch: Sketch | undefined, ctx: Ctx): string {
  resetIds();
  const seen = ctx.fruits?.[id];
  if (seen) return svg(400, 400, `${backdrop(ctx.world, pickTint(ctx.world, id, [seen.color]), id, 400, 400)}${FX.aura('#f4e6b0', id)}${G('translate(200 208)', fruit(seen))}`);
  if (!sketch) throw new Error(`entity-art: tecnica senza disegno "${id}"`);
  const tint = sketch.tint ? portraitColor(sketch.tint, 'red') : sketch.fx === 'fruit' ? firstColor(sketch) : pickTint(ctx.world, id, [firstColor(sketch)]);
  const fx = FX[sketch.fx];
  if (!fx) throw new Error(`entity-art: ${id}: effetto sconosciuto "${sketch.fx}"`);
  return svg(400, 400, `${backdrop(ctx.world, tint, id, 400, 400)}${fx(tint, id)}${G('translate(200 200)', items(sketch, ctx, id, false))}`);
}

/* ------------------------------------------------------- targhe degli stemmi */
const PLATES: Record<string, (c: string) => string> = {
  none: () => '',
  disc: (c) => at(0, 0, 1, cel('M-150 0 A150 150 0 1 1 150 0 A150 150 0 1 1 -150 0Z', c, { k: 16, hi: 8, w: 7 })) + C(0, 0, 126, 'none', 1, ` stroke="${light(c, 0.55)}" stroke-width="5"`),
  shield: (c) => cel('M0 -164 C46 -138 96 -130 144 -130 C150 20 100 116 0 170 C-100 116 -150 20 -144 -130 C-96 -130 -46 -138 0 -164Z', c, { k: 17, hi: 8, w: 7 }) + at(0, 0, 0.86, L('M0 -164 C46 -138 96 -130 144 -130 C150 20 100 116 0 170 C-100 116 -150 20 -144 -130 C-96 -130 -46 -138 0 -164Z', light(c, 0.55), 6)),
  banner: (c) => cel('M-126 -170 H126 V150 L0 96 L-126 150Z', c, { k: 15, hi: 7, w: 7 }) + cel('M-156 -184 H156 V-160 H-156Z', '#8a5a34', { k: 6 }) + L('M-108 -146 H108 V120 L0 74 L-108 120Z', light(c, 0.55), 5),
  hex: (c) => cel('M0 -164 L142 -82 V82 L0 164 L-142 82 V-82Z', c, { k: 16, hi: 8, w: 7 }) + L('M0 -138 L120 -69 V69 L0 138 L-120 69 V-69Z', light(c, 0.55), 5),
  diamond: (c) => cel('M0 -176 L160 0 L0 176 L-160 0Z', c, { k: 16, hi: 8, w: 7 }) + L('M0 -146 L132 0 L0 146 L-132 0Z', light(c, 0.55), 5),
  flag: (c) => cel('M-160 -120 C-80 -160 60 -80 164 -124 V104 C60 150 -80 70 -160 112Z', c, { k: 17, hi: 8, w: 7 }),
  cloth: (c) => cel('M-150 -150 H150 V150 H-150Z', c, { k: 14, hi: 7, w: 7 }) + L('M-128 -128 H128 V128 H-128Z', light(c, 0.55), 5),
};
export function emblem(id: string, sketch: Sketch | undefined, ctx: Ctx): string {
  resetIds();
  if (!sketch) throw new Error(`entity-art: stemma senza disegno "${id}"`);
  const plate = PLATES[sketch.fx];
  if (!plate) throw new Error(`entity-art: ${id}: targa sconosciuta "${sketch.fx}"`);
  const c = sketch.tint ? portraitColor(sketch.tint, 'red') : pickTint(ctx.world, id, []);
  const bg = pickTint(ctx.world, id, [sketch.fx === 'none' ? firstColor(sketch) : c]);
  return svg(400, 400, `${backdrop(ctx.world, sketch.fx === 'none' && sketch.tint ? c : bg, id, 400, 400)}${sketch.fx === 'none' ? FX.rays(c, id) : ''}${G('translate(200 202)', plate(c) + sketch.items.map((t, i) => item(t.includes('@') || t.startsWith('who/') ? t : `${t}@${['c*.86', 'b*.8', 't*.8', 'tl*.7', 'tr*.7'][i] ?? 'c'}`, i, ctx, id, false)).join(''))}`);
}

/** Solo targa e simboli, senza volti né numeri secondari: è il segno del gruppo dietro i ritratti. Vuoto se lo stemma è fatto di persone. */
export function crest(id: string, sketch: Sketch, ctx: Ctx): string {
  const marks = sketch.items.map((t, i) => [t, i] as const).filter(([t, i]) => !t.startsWith('who/') && !t.startsWith('person') && !(i && t.startsWith('num/')));
  if (!marks.length || marks[0][1] > 0) return '';
  return PLATES[sketch.fx](sketch.tint ? portraitColor(sketch.tint, 'red') : pickTint(ctx.world, id, [])) + marks.map(([t, i]) => item(t.includes('@') ? t : `${t}@${['c*.86', 'b*.8', 't*.8', 'tl*.7', 'tr*.7'][i] ?? 'c'}`, i, ctx, id, false)).join('');
}

/** Paesaggio di un luogo (480 × 360) senza personaggi: fondale di eventi e percorsi. Non azzera gli id. */
export const scenery = (id: string, sketch: Sketch, ctx: Ctx): string => landscape(id, sketch, ctx, false);
export const mount = svg;
/** Un simbolo o un personaggio con posizione esplicita, nel sistema dei luoghi. */
export const draw = (token: string, ctx: Ctx, id: string): string => item(token, 0, ctx, id, false);

function landscape(id: string, sketch: Sketch, ctx0: Ctx, people: boolean): string {
  const [name, time = 'day'] = sketch.fx.split('/');
  const scene = SCENES[name];
  if (!scene) throw new Error(`entity-art: ${id}: scena sconosciuta "${name}"`);
  const { back, front } = scene(time, sketch.tint ? portraitColor(sketch.tint, 'red') : undefined, rng(id));
  const ctx = { ...ctx0, night: ['night', 'dark', 'purple', 'storm'].includes(time) };
  const who = (t: string) => t.startsWith('who/'), bg = (t: string) => /@bg\b/.test(t);
  // I personaggi stanno davanti al primo piano, altrimenti erba e onde coprono i volti.
  return `${back}${G('translate(240 196)', items(sketch, ctx, id, true, bg) + items(sketch, ctx, id, true, (t) => !who(t) && !bg(t)))}${front}${people ? G('translate(240 196)', items(sketch, ctx, id, true, who)) : ''}`;
}

/** Luoghi, nazioni, archi e copertine: scena con orizzonte (480 × 360), i simboli poggiano a terra. */
export function place(id: string, sketch: Sketch | undefined, ctx: Ctx): string {
  resetIds();
  if (!sketch) throw new Error(`entity-art: scena senza disegno "${id}"`);
  return svg(480, 360, landscape(id, sketch, ctx, true));
}
