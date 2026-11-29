import type { SceneDefinition, Vec3 } from '../../../types';

/**
 * Ichiraku Ramen (Naruto) — scene DATA. Pure TypeScript, no three.js: imported by the scene builder, by
 * `npm run validate:3d` and by the browser tests. Units: metres; +Y = up; the shop front stands on the line z = 0 and
 * faces the street (+Z); x runs along the street.
 *
 * Layout from the visual references (docs/explorer3d/naruto-ichiraku-ramen.md; anime frames of Naruto ep. 1 and
 * Part I/Shippuden scenes at the counter; the officially licensed replica at Nijigen no Mori as supplementary
 * reference): a small street-front ramen shop in the ground floor of a two-storey Konoha house. The front is open
 * over the whole width; a row of cream noren with red lettering hangs under a sloping metal canopy; customers sit on
 * stools at a red-topped counter, Teuchi's kitchen (stock pots, stove, hood, menu tags) is right behind it.
 *
 * Hotspots only point at existing, verified dataset ids tied to `loc-konoha-ichiraku` (characterIds, events with
 * `locationId: 'loc-konoha-ichiraku'`). Their PLACEMENT is a reconstruction choice.
 */

/**
 * Plan shared by the builder, the colliders, the zones and the tests (single source of truth). Proportions are
 * human-scale (counter 1 m high, stools 0.72 m), the building widths interpretive.
 */
export const PLAN = {
  /** The shop building: outer walls, ground floor (shop) height, upper storey over the back part only. */
  shop: {
    x0: -4,
    x1: 4,
    z0: -5.2,
    z1: 0,
    wall: 0.2,
    /** Top of the ground floor (fascia above the open front). */
    groundH: 3.0,
    /** Upper storey (living quarters, closed; interpretive) from `upperZ0` to `upperZ1`. */
    upperZ0: -5.2,
    upperZ1: -2.2,
    upperH: 2.6,
    roofRise: 1.25,
  },
  /** Open shop front: clear from x0 to x1 below the lintel. */
  front: { x0: -3.8, x1: 3.8, lintelY: 2.2 },
  /** Customer counter: red top, wooden front. The gap from `x1` to the side wall is the staff passage. */
  counter: { x0: -3.8, x1: 2.7, zFront: -1.05, zBack: -1.6, top: 1.0 },
  /** Round stools (red seats) in front of the counter. */
  stools: { xs: [-3.1, -2.0, -0.9, 0.2, 1.3, 2.3] as readonly number[], z: -0.72, seat: 0.72, radius: 0.19 },
  /** Noren curtain row (one character per panel) hanging from the lintel, just outside the front line. */
  noren: { x0: -3.6, x1: 3.6, top: 2.2, bottom: 1.42, z: 0.05, panels: 6 },
  /** Sloping metal canopy over the front: from (`y0`, z = 0) down to (`y1`, z = `depth`). */
  canopy: { x0: -4.35, x1: 4.35, y0: 3.05, y1: 2.62, depth: 1.55 },
  /** Big paper lantern hanging under the left end of the canopy. */
  lantern: { x: -4.05, z: 0.75, y: 1.75, radius: 0.36, height: 1.05 },
  /** Kitchen: back wall fixtures (stove with stock pots, sink + shelf), extractor hood. */
  kitchen: {
    stove: { x0: -3.4, x1: 0.6, z0: -5.0, z1: -4.25, top: 0.9 },
    sink: { x0: 1.6, x1: 3.8, z0: -5.0, z1: -4.4, top: 0.9 },
    /** Prep table on the left wall. */
    table: { x0: -3.8, x1: -3.1, z0: -3.9, z1: -2.2, top: 0.9 },
  },
  /** Roof terrace over the front part of the upper floor, with two water tanks. */
  terrace: { tanks: [[2.35, -1.05], [3.25, -1.6]] as ReadonlyArray<readonly [number, number]>, tankR: 0.42, tankH: 1.15 },
  /** The village street in front of the shop (packed earth), walkable. */
  street: { x0: -26, x1: 26, z0: 0, z1: 11 },
  /** Neighbouring houses: left/right of the shop and across the street (closed facades, interpretive). */
  neighbours: [
    { x0: -13.5, x1: -4.15, z0: -6.5, z1: -0.2, h: 5.2, roof: 'gable' },
    { x0: 4.15, x1: 12.5, z0: -6.0, z1: -0.3, h: 6.0, roof: 'flat' },
    { x0: 12.7, x1: 21, z0: -6.5, z1: -0.2, h: 4.6, roof: 'gable' },
    { x0: -22, x1: -13.7, z0: -6.0, z1: -0.3, h: 6.4, roof: 'flat' },
    { x0: -21, x1: -11.5, z0: 11.4, z1: 17.5, h: 5.6, roof: 'gable' },
    { x0: -11.3, x1: -2.5, z0: 11.3, z1: 17, h: 6.8, roof: 'flat' },
    { x0: -2.3, x1: 3.2, z0: 11.4, z1: 17.5, h: 5.0, roof: 'gable' },
    // Open lot opposite the shop (x 3.2 → 12): the default camera looks at the shop front from there.
    { x0: 12.2, x1: 21, z0: 11.3, z1: 17, h: 6.2, roof: 'flat' },
  ] as ReadonlyArray<{ x0: number; x1: number; z0: number; z1: number; h: number; roof: 'gable' | 'flat' }>,
  /** Street lamps / utility poles on the far side of the street. */
  poles: [-9.5, 3.5, 15.5] as readonly number[],
  poleZ: 10.6,
} as const;

const S = PLAN.shop;
const W = S.wall;

export const definition: SceneDefinition = {
  id: 'naruto-ichiraku-ramen',
  worldId: 'world-naruto',
  locationId: 'loc-konoha-ichiraku',
  seed: 0x1c4a,
  camera: { position: [3.8, 3.5, 10.2], target: [0, 1.9, -1.2], minDistance: 3, maxDistance: 45 },
  bounds: { min: [-30, -1, -24], max: [30, 30, 28] },
  zones: [
    { id: 'exterior', kind: 'exterior', interior: false, reconstruction: 'canon', bounds: { min: [-30, -1, -24], max: [30, 30, 28] } },
    {
      // The village street in front of the shop (its surroundings are interpretive, the street is canon).
      id: 'street',
      kind: 'road',
      interior: false,
      reconstruction: 'canon',
      bounds: { min: [PLAN.street.x0, -1, PLAN.street.z0], max: [PLAN.street.x1, 6, PLAN.street.z1] },
    },
    {
      // Under the noren, on the stools: the customers' side of the counter.
      id: 'counter',
      kind: 'counter',
      interior: false,
      reconstruction: 'canon',
      bounds: { min: [S.x0 + W, -1, PLAN.counter.zFront], max: [S.x1 - W, S.groundH, S.z1] },
    },
    {
      // Behind the counter (shown in the anime: pots, hood, menu tags); the fixtures' layout is interpretive.
      // Built with the exterior (it is visible through the open front), not zone-loaded.
      id: 'kitchen',
      kind: 'kitchen',
      interior: false,
      reconstruction: 'canon',
      bounds: { min: [S.x0 + W, -1, S.z0 + W], max: [S.x1 - W, S.groundH, PLAN.counter.zFront] },
    },
  ],
  spawns: [
    // In the street, facing the shop front (−Z).
    { id: 'street', zone: 'street', position: [0, 0, 6.5], yaw: 0 },
    // Further along the street, looking back at the shop (towards −X, slightly −Z).
    { id: 'street-east', zone: 'street', position: [13, 0, 5], yaw: Math.PI / 2 - 0.35 },
    // Sitting side of the counter, between two stools, facing the kitchen.
    { id: 'counter', zone: 'counter', position: [-1.45, 0, -0.3], yaw: 0 },
    // Behind the counter, facing the customers and the street (+Z).
    { id: 'kitchen', zone: 'kitchen', position: [0.2, 0, -3.1], yaw: Math.PI },
  ],
  defaultSpawn: 'street',
  hotspots: [
    { id: 'naruto', entity: { type: 'character', id: 'char-naruto' }, position: [-0.9, 1.75, -0.72], zone: 'counter' },
    { id: 'naruto-at-ichiraku', entity: { type: 'event', id: 'ev-naruto-meets-ichiraku' }, position: [1.0, 1.45, -1.32], zone: 'counter' },
    { id: 'teuchi', entity: { type: 'character', id: 'char-teuchi' }, position: [-1.4, 1.95, -3.3], zone: 'kitchen' },
    { id: 'ayame', entity: { type: 'character', id: 'char-ayame' }, position: [1.9, 1.85, -2.6], zone: 'kitchen' },
  ],
  provenance: {
    method: 'procedural',
    author: 'AniMapVerse',
    license: 'Original procedural code, part of the AniMapVerse repository',
    sources: [
      { kind: 'manga', label: 'Naruto, ch. 1 (dataset ev-naruto-meets-ichiraku): Iruka takes Naruto to Ichiraku; Teuchi and Ayame run the shop' },
      { kind: 'anime', label: 'Naruto ep. 1 frames (public YouTube clip thumbnails, looked at only): the shop at night from above, the noren with red lettering, the red counter' },
      { kind: 'anime', label: 'Naruto Part I and Shippuden counter scenes (public YouTube clip thumbnails, looked at only): red counter, cream walls, menu tags, kitchen hood, canopy and rooftop water tanks seen from below' },
      { kind: 'reference', label: 'Officially licensed replica storefront at Nijigen no Mori, Awaji Island (photo on the park operator\'s article): green metal canopy, cream noren with red ラーメン, big paper lantern with 一楽, red counter shelf, red lanterns' },
    ],
    // Published on the owner's explicit request. This is NOT a verified rights clearance: see `unresolved`.
    rights: 'owner-approved',
    publication: {
      approvedBy: 'owner',
      date: '2026-11-29',
      reference: 'Owner request with the creation command ("Mettilo già approvato, così nel caso ti correggo qualcosa, ma almeno è già rilasciato"); docs/explorer3d/naruto-ichiraku-ramen.md',
      unresolved: [
        'No licence or permission from the rights holders of Naruto has been requested or verified.',
        "No legal review of whether a recognizable 3D reconstruction of the setting fits the site's fan-reference use.",
        'The shop name and the word ramen are lettered on the noren and on the lantern (as in the anime): a trade-dress question.',
        'Anime references are fan-uploaded video thumbnails, looked at only; no official production material was consulted. The licensed replica is a later real-world build, used only as a supplementary reference.',
        'The scene was published without a prior owner review of the renders (owner decision: release first, correct later).',
      ],
    },
    notes: [
      'Shapes are stylized and built only from code; no official artwork, model or texture was embedded, traced or distributed. Reference images were only looked at. Lettering is drawn at run time with the system font.',
      'Canon (anime frames): an open shop front with a row of cream noren lettered in red (ラーメン 一楽), a red-topped counter with stools under the noren, cream/ochre walls with vertical menu tags and a price board, the kitchen right behind the counter with stock pots and a metal hood, a sloping metal canopy, rooftop water tanks, the shop in the ground floor of a two-storey village house with a dark tiled roof on a Konoha street.',
      'From the licensed replica (supplementary): the green-teal standing-seam canopy, the big white paper lantern with 一楽, the string of small red lanterns along the canopy.',
      'Interpretive: every dimension, the number of stools (6), the staff passage at the right end of the counter, the kitchen fixture layout, the upper storey and roof terrace arrangement, the neighbouring houses, the street furniture and the trees behind the village.',
      'Pre-Pain (Part I) look; the rebuilt shop of the Boruto era is not modelled. No character figures: Naruto, Teuchi and Ayame are hotspots only.',
      'Hotspot placement is interpretive; each hotspot links an entity the dataset already ties to loc-konoha-ichiraku.',
    ],
  },
};

/** Spawn lookup for the builder and the tests. */
export function spawnPosition(id: string): Vec3 {
  const sp = definition.spawns.find((s) => s.id === id);
  if (!sp) throw new Error(`spawn ${id} missing in ${definition.id}`);
  return sp.position;
}
