import type { Look } from './looks';
import { portraitColor } from './palette';
import { F, G, L, clip, dark, light, lum, mix, resetIds, shape, hairTone } from './draw';
import { INK, FACES, brow, ears, eye, facePath, faceSkin, mouth, nose } from './face';
import { resolveHair } from './hair';
import { BEHIND_MARKS, BODY_MARKS, OVER_MARKS, SKIN_MARKS, type MarkCtx } from './marks';
import { CLOTHES } from './body';
import { BEASTS, defaultBelly } from './beast';
import { backdrop, pickTint } from './backdrop';

export interface PortraitSpec { world: string; id: string; look: Look; /** Segno del gruppo (`crest`), dietro la testa. */ crest?: () => string }

const FLAGS = new Set(['pointy_ears', 'cyclops', 'child', 'slim', 'big_body', 'cards', 'dropped']);
/** Controllo dei dati: un nome sbagliato in `looks.ts` ferma il build, mai un ritratto incompleto. */
function check(world: string, id: string, look: Look) {
  const bad = (what: string, v: string) => { throw new Error(`entity-art: ${world}/${id}: ${what} sconosciuto "${v}"`); };
  for (const m of (look.marks ?? []).map((x) => x.split(':')[0])) if (!FLAGS.has(m) && !SKIN_MARKS[m] && !OVER_MARKS[m] && !BODY_MARKS[m] && !BEHIND_MARKS[m]) bad('segno', m);
  if (look.clothes && !CLOTHES[look.clothes]) bad('abito', look.clothes);
  const s = look.face?.shape;
  if (look.species === 'beast' ? !(s && BEASTS[s]) : s && !FACES[s]) bad('volto', String(s));
}

/** `segno:colore` colora il singolo accessorio; senza colore vale `accent`. */
const drawer = (marks: string[], ctx: MarkCtx) => (m: Record<string, (c: MarkCtx) => string>) => marks.map((mark) => {
  const [k, tint] = mark.split(':');
  return m[k]?.(tint ? { ...ctx, accent: portraitColor(tint, 'red'), hasAccent: true } : ctx) ?? '';
}).join('');

export function portrait(spec: PortraitSpec): string {
  resetIds();
  const { world, id, look } = spec;
  const sign = spec.crest?.() ?? '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${backdrop(world, pickTint(world, id, [portraitColor(look.hair, 'black'), portraitColor(look.outfit, '#2b2f3d')]), id)}${sign && G('translate(318 96) rotate(8) scale(.5)', sign)}${figure(spec)}</svg>`;
}

/** Solo la figura (riquadro 400 × 500), senza sfondo: usata anche dalle tecniche e dagli archi. */
export function figure({ world, id, look }: PortraitSpec): string {
  check(world, id, look);
  const hair = portraitColor(look.hair, 'black'), eyes = portraitColor(look.eyes, 'darkbrown');
  const accent = portraitColor(look.accent, '#c8303a'), hasAccent = Boolean(look.accent);
  const marks = look.marks ?? [];
  if (look.species === 'beast') {
    const fur = hair, belly = look.skin ? portraitColor(look.skin, 'light') : defaultBelly(fur);
    const tone = hairTone(fur);
    const ctx: MarkCtx = { skin: fur, hair: fur, tone, accent, hasAccent, outfit: portraitColor(look.outfit, '#2b2f3d'), ink: INK };
    const draw = drawer(marks, ctx);
    return G('translate(-20 -6) scale(1.1)', draw(BEHIND_MARKS) + BEASTS[look.face?.shape ?? 'fox']({ fur, belly, iris: portraitColor(look.eyes, 'amber'), accent, hasAccent }) + draw(SKIN_MARKS) + draw(BODY_MARKS) + draw(OVER_MARKS));
  }
  const skin = portraitColor(look.skin, 'light');
  const outfit = portraitColor(look.outfit, '#2b2f3d');
  const f = look.face ?? {};
  const shapeName = f.shape ?? 'male';
  const female = shapeName === 'female' || marks.includes('slim');
  const child = marks.includes('child') || (shapeName === 'round' && !marks.includes('big_body'));
  const tone = hairTone(hair), tone2 = look.hair2 ? hairTone(portraitColor(look.hair2, 'white')) : tone;
  const h = resolveHair(look.hairStyle);
  const two = look.hair2 ? (fn: typeof h.front) => fn(tone, tone2) + clip('M200 -80 H480 V520 H200Z', fn(tone2, tone)) : (fn: typeof h.front) => fn(tone, tone2);
  const ctx: MarkCtx = { skin, hair, tone, accent, hasAccent, outfit, ink: INK, shape: shapeName, fur: look.fur && portraitColor(look.fur, 'white') };
  const draw = drawer(marks, ctx);

  const b = look.outfit2 ? portraitColor(look.outfit2, 'white') : lum(outfit) > 0.7 ? '#2b2f3d' : '#f1f1f1';
  const c = look.outfit3 ? portraitColor(look.outfit3, 'gold') : hasAccent ? accent : lum(outfit) > 0.7 ? mix(outfit, INK, 0.3) : light(outfit, 0.45);
  const cloth = (CLOTHES[look.clothes ?? 'tshirt'])({ a: outfit, b, c, skin, hasB: Boolean(look.outfit2), female, fur: ctx.fur });
  const bodyW = child ? 0.74 : female ? 0.84 : shapeName === 'square' || shapeName === 'fat' ? 1.12 : shapeName === 'long' || shapeName === 'gaunt' ? 0.95 : 1;
  const dy = child ? -26 : shapeName === 'square' || shapeName === 'fat' ? -24 : shapeName === 'long' || shapeName === 'gaunt' ? -18 : -28;
  const body = (s: string) => (s ? G(`translate(${Math.round(200 * (1 - bodyW) * 10) / 10} ${dy}) scale(${bodyW} 1)`, s) : '');

  const soft = female || shapeName === 'round' || f.eyes === 'big';
  const sclera = look.sclera ? portraitColor(look.sclera, 'white') : '#ffffff';
  const eL = f.eyeL ?? f.eyes ?? 'round', eR = f.eyeR ?? f.eyes ?? 'round';
  const eyes2 = look.eyes2 ? portraitColor(look.eyes2, 'red') : eyes;
  const hiddenBrow = (e: string) => (e === 'hidden' && f.brows !== 'spiral' ? 'none' : f.brows);
  const bc = look.hairStyle === 'bald' && !look.hair ? '#4a3324' : hair;
  const mirror = (s: string) => `<g transform="translate(400 0) scale(-1 1)">${s}</g>`;
  const eyesArt = marks.includes('cyclops')
    ? G('translate(-86 -62) scale(1.25)', G('translate(60 0)', eye('round', eyes)))
    : eye(eL, eyes, sclera) + mirror(eye(eR, eyes2, sclera)) + brow(hiddenBrow(eL), bc) + mirror(brow(hiddenBrow(eR), bc));
  const d = facePath(shapeName, /^(none|mohawk|balding)|^bald$/.test(look.hairStyle ?? 'bald'));
  // L'ombra della frangia sul volto è la frangia stessa, tinta di pelle scura.
  const shadow = h.front(tone, tone2).match(/<path d="([^"]+)"/)?.[1] ?? '';
  const head = ears(skin, marks.includes('pointy_ears')) + faceSkin(d, skin, shadow ? F(shadow, mix(mix(skin, '#c0492f', 0.24), '#3a1030', 0.1)) : '')
    + draw(SKIN_MARKS) + nose(f.nose, skin, soft) + mouth(f.mouth) + eyesArt;
  const lidded = eL === 'patch' || eR === 'patch' ? L('M128 196 L272 188', INK, 3.4) : '';
  const wide = marks.some((m) => /hat|cowboy|sugegasa|mitre|crown|halo|horn|antlers|rabbit_ears|antennae_thin|steering|staff|spear/.test(m));
  const tall = ['spiky', 'saiyan', 'super', 'flame', 'goku', 'naruto', 'vegeta', 'hisoka', 'swept_up', 'crest', 'palm', 'topknot', 'mohawk', 'wild', 'afro'].some((k) => look.hairStyle?.includes(k));
  const headK = child ? 1.06 : 1;
  const body0 = draw(BEHIND_MARKS) + two(h.back) + body(cloth) + body(draw(BODY_MARKS)) + G(`translate(${200 - 200 * headK} ${316 - 316 * headK}) scale(${headK})`, head + two(h.front) + lidded + draw(OVER_MARKS));
  const k = tall || wide ? 1.12 : 1.3;
  // Il bordo inferiore del busto (y = 514 + dy) deve sempre uscire dal riquadro.
  return G(`translate(${200 - 200 * k} ${tall || wide ? -8 : -70}) scale(${k})`, body0);
}
export { dark, light, shape };
