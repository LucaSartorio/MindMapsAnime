import { rng } from './draw';
import type { Sketch } from './compose';

/** Disegni di riserva per le entità senza una riga dedicata in `art.ts`: sempre simbolici, scelti da tipo e nome. */
export interface AutoInfo { id: string; name: string; type: string }
const pick = <T,>(list: readonly T[], id: string, salt: string): T => list[Math.floor(rng(id + salt)() * list.length)];
const sketch = (bg: string, body: string): Sketch => { const [fx, tint] = bg.split(' '); return { fx, tint, items: body.split(' '), symbolic: true }; };

/** Parole nel nome inglese o nell'id → scena; vince la prima. */
const WORDS: [RegExp, readonly string[], readonly string[]][] = [
  [/kingdom|castle|palace|empire/, ['sea/day', 'field/day', 'field/sunset', 'mountains/day'], ['castle@c houses@ll houses@rr', 'castle_white@c tree@ll tree@rr', 'fortress@c houses@rr tree@ll', 'palace_dome@c palmtree@ll palmtree@rr']],
  [/village|town|city/, ['field/day', 'shore/day', 'field/sunset', 'forest/day'], ['houses@c tree@ll windmill@rr', 'houses@l house_big@r tree@ll', 'house_small@l houses@r pine@rr', 'windmill@l houses@r tree@ll']],
  [/island|isle/, ['sea/day', 'sea/sunset', 'sea/dawn', 'sea/gold'], ['island@c*1.2 houses@0,-14,.4', 'island@c*1.2 mountain@0,-20,.5', 'island@c*1.2 lighthouse@10,-40,.5', 'island@c*1.15 ship@rr', 'island@c*1.2 tree@0,-36,.5 ship@ll', 'island@c*1.2 castle@4,-40,.46']],
  [/forest|wood|jungle/, ['forest/day', 'forest/green'], ['bigtrees@c', 'pines@l tree@r']],
  [/mountain|mount |peak|hill/, ['mountains/day', 'mountains/dawn'], ['mountain@c*1.2 pine@ll pine@rr']],
  [/desert/, ['desert/day'], ['dunes@c sun@tr']],
  [/temple|shrine|church/, ['field/dawn', 'forest/day'], ['temple@c torch@ll torch@rr', 'shrine@c pine@ll pine@rr']],
  [/base|headquarters|hq|fort/, ['rocks/day', 'mountains/day'], ['fortress@c']],
];
const TYPES: Record<string, [readonly string[], readonly string[]]> = {
  village: [['field/day', 'field/sunset', 'shore/day'], ['houses@c tree@ll windmill@rr', 'houses@l house_big@r']],
  city: [['city/day', 'city/night'], ['building@c houses@ll', 'house_big@l building@r']],
  nation: [['field/day', 'sea/day'], ['castle@c houses@ll houses@rr']],
  region: [['mountains/day', 'field/day'], ['hill@l mountain@r', 'river@c tree@ll pine@rr']],
  forest: [['forest/day'], ['bigtrees@c']], mountain: [['mountains/day'], ['mountain@c*1.2']],
  cave: [['cave/dark'], ['torch@l torch@r rubble@c']], bridge: [['rocks/day'], ['bridge_stone@c*1.3']],
  ruins: [['field/mist', 'desert/sunset'], ['ruins@c*1.1']], sacred_place: [['forest/dawn'], ['temple@c torch@ll torch@rr']],
  hideout: [['rocks/night', 'cave/dark'], ['house_small@c torch@ll', 'crates@l barrel@r torch@tr']],
  battlefield: [['war/red', 'war/storm'], ['swords_crossed@c crater@ll']], training_area: [['field/day'], ['dojo@c target@rr']],
  planet: [['space/night'], ['planet@c*1.2']], dimension: [['rift/purple'], ['orb@c*1.2']],
};
export function autoPlace({ id, name, type }: AutoInfo): Sketch {
  const text = `${name} ${id}`.toLowerCase();
  const word = ['planet', 'dimension', 'cave', 'bridge', 'battlefield'].includes(type) ? undefined : WORDS.find(([re]) => re.test(text));
  const [scenes, bodies] = word ? [word[1], word[2]] : TYPES[type] ?? [['field/day', 'shore/day', 'mountains/day'], ['houses@l tree@r', 'hill@c tree@rr', 'lighthouse@c']];
  return sketch(pick(scenes, id, 's'), pick(bodies, id, 'b'));
}
/** Targa con l'iniziale del nome. */
export const autoEmblem = ({ id, name }: AutoInfo): Sketch => sketch(pick(['disc', 'shield', 'banner', 'hex', 'diamond'], id, 'p'), `letter/${/[a-z]/i.exec(name)?.[0].toUpperCase() ?? 'A'}:white@c`);
/** Bagliore generico con una forma scelta dall'id. */
export const autoAbility = ({ id }: AutoInfo): Sketch => sketch(pick(['aura', 'rays', 'speed'], id, 'f'), `${pick(['orb', 'star', 'impact', 'swirl'], id, 'g')}@c`);
export const autoArc = ({ id }: AutoInfo): Sketch => sketch(pick(['field/sunset', 'mountains/dawn', 'sea/sunset'], id, 's'), pick(['swords_crossed@c', 'flagpole@c', 'book@c'], id, 'b'));
