import type { SceneDefinition } from '../../../types';

/**
 * Baratie (One Piece) — scene DATA. Pure TypeScript, no three.js: imported by the scene builder and by
 * `npm run validate:3d`. Units: metres; +X = bow (fish head), +Y = up, water at y = 0, main deck at y = DECK_Y.
 *
 * Layout from the visual references (docs/explorer3d/onepiece-baratie.md; original anime, episodes 20-30): a low coral
 * hull; three stacked tiers — T1 oval dining hall on the main deck (brick column + spiral stair in the middle), T2
 * octagonal kitchen on the middle level, T3 top house — with ring terraces on the T1 and T2 roofs; two green masts;
 * the battle fins deployed as one oval plank platform around the hull.
 *
 * Hotspots only point at existing, verified dataset ids (location `loc-op-baratie`: characterIds, arcIds, events
 * with `locationId: 'loc-op-baratie'`). Their PLACEMENT inside the ship is a reconstruction choice; the link is canon.
 */
/**
 * Low freeboard (original anime, episodes 20-30): the coral hull shows only a band above the water; the mint tiers
 * dominate the silhouette.
 */
export const DECK_Y = 2.2;
/** T1 roof = terrace + kitchen floor. */
export const T1_TOP = DECK_Y + 4.5;
/** T2 roof = upper terrace + quarters floor. */
export const T2_TOP = T1_TOP + 3.8;
export const T3_TOP = T2_TOP + 3;
/** Fin deck (deployed): one oval plank platform just above the water; short ramps lead down from the main deck. */
export const FIN_Y = DECK_Y - 1.3;

/** Plan geometry shared by the builder and the zones below (single source of truth). */
export const PLAN = {
  t1: { cx: -3, cz: 0, rx: 15, rz: 10.2, segments: 26 },
  t2: { cx: -3, cz: 0, hx: 7.5, hz: 6, chamfer: 2.2 },
  t3: { cx: -4.5, cz: 0, hx: 3.6, hz: 3.4 },
  /** Brick column in the dining hall with a spiral stair (one turn, counter-clockwise seen from above) to the kitchen. */
  spiral: { cx: 0.5, cz: 0, rColumn: 1.05, rOuter: 2.35, steps: 20 },
  /** Stairwell through the kitchen floor: the square around the spiral (exit towards +x). */
  hallStairs: { minX: 0.5 - 2.45, maxX: 0.5 + 2.45, minZ: -2.45, maxZ: 2.45 },
  head: { x0: 14.6, x1: 25.6 },
  /** Lounge inside the fish head: floor height and the plane of the open mouth (the head shell ends there). */
  lounge: { floorY: 0.95, xFront: 25.0 },
  /** Deployed fin deck: an oval around the hull, open at the bow where the head sticks out. */
  fins: { cx: -4.5, rx: 30, rz: 23, xMax: 13.4 },
} as const;

/** Spiral stair foot: on the hall floor just before the first step, facing along the stair. */
const SPIRAL_FOOT_ANGLE = -0.3;
const spiralFoot = (): [number, number, number] => {
  const r = (PLAN.spiral.rColumn + PLAN.spiral.rOuter) / 2;
  return [PLAN.spiral.cx + r * Math.cos(SPIRAL_FOOT_ANGLE), DECK_Y, PLAN.spiral.cz + r * Math.sin(SPIRAL_FOOT_ANGLE)];
};
/** Yaw that walks along the tangent of a counter-clockwise circle at angle `a` (forward = (−sin yaw, −cos yaw)). */
const tangentYaw = (a: number) => Math.atan2(Math.sin(a), -Math.cos(a));

export const definition: SceneDefinition = {
  id: 'onepiece-baratie',
  worldId: 'world-onepiece',
  locationId: 'loc-op-baratie',
  seed: 0xba7a1e,
  camera: { position: [52, 24, 46], target: [-2, 6, 0], minDistance: 14, maxDistance: 140 },
  bounds: { min: [-70, -3, -70], max: [70, 60, 70] },
  zones: [
    { id: 'exterior', kind: 'exterior', interior: false, reconstruction: 'canon', bounds: { min: [-70, -3, -70], max: [70, 60, 70] } },
    { id: 'deck', kind: 'deck', interior: false, reconstruction: 'canon', bounds: { min: [-26, DECK_Y - 0.5, -13.2], max: [14.6, DECK_Y + 2, 13.2] } },
    { id: 'bow', kind: 'bow', interior: false, reconstruction: 'canon', bounds: { min: [13, DECK_Y - 0.5, -7], max: [28, DECK_Y + 7, 7] } },
    { id: 'stern', kind: 'stern', interior: false, reconstruction: 'canon', bounds: { min: [-27, DECK_Y - 0.5, -11], max: [-17, DECK_Y + 3, 11] } },
    { id: 'fin-port', kind: 'finDeck', interior: false, reconstruction: 'canon', bounds: { min: [-30, FIN_Y - 0.6, -23.5], max: [13.4, FIN_Y + 1.8, -13.2] } },
    { id: 'fin-starboard', kind: 'finDeck', interior: false, reconstruction: 'canon', bounds: { min: [-30, FIN_Y - 0.6, 13.2], max: [13.4, FIN_Y + 1.8, 23.5] } },
    { id: 'terrace', kind: 'terrace', interior: false, reconstruction: 'canon', bounds: { min: [-18.2, T1_TOP - 0.3, -10.5], max: [12.2, T1_TOP + 2.3, 10.5] } },
    { id: 'terrace-top', kind: 'terrace', interior: false, reconstruction: 'canon', bounds: { min: [-10.6, T2_TOP - 0.3, -6.2], max: [4.7, T2_TOP + 2.2, 6.2] } },
    { id: 'outer-stairs', kind: 'stairs', interior: false, reconstruction: 'interpretive', bounds: { min: [-6.6, DECK_Y - 0.5, -11.7], max: [1.6, T1_TOP + 0.7, -9.8] } },
    { id: 'upper-stairs', kind: 'stairs', interior: false, reconstruction: 'interpretive', bounds: { min: [-7.1, T1_TOP - 0.3, 5.6], max: [0.9, T2_TOP + 0.7, 7.7] } },
    { id: 'dining-hall', kind: 'diningHall', interior: true, reconstruction: 'canon', footprint: 'ellipse', bounds: { min: [-18, DECK_Y - 0.5, -10.2], max: [12, T1_TOP - 0.4, 10.2] } },
    { id: 'hall-stairs', kind: 'stairs', interior: true, reconstruction: 'canon', bounds: { min: [PLAN.hallStairs.minX, DECK_Y - 0.5, PLAN.hallStairs.minZ], max: [PLAN.hallStairs.maxX, T1_TOP - 0.1, PLAN.hallStairs.maxZ] } },
    { id: 'kitchen', kind: 'kitchen', interior: true, reconstruction: 'canon', bounds: { min: [-10.5, T1_TOP - 0.3, -6], max: [4.5, T2_TOP - 0.3, 6] } },
    { id: 'head-lounge', kind: 'lounge', interior: true, reconstruction: 'interpretive', bounds: { min: [15.3, 0.45, -4.6], max: [25.0, 4.4, 4.6] } },
    { id: 'quarters', kind: 'upperFloor', interior: true, reconstruction: 'interpretive', bounds: { min: [-8.1, T2_TOP - 0.3, -3.4], max: [-0.9, T3_TOP, 3.4] } },
  ],
  spawns: [
    { id: 'bow-porch', zone: 'deck', position: [13.6, DECK_Y, 0], yaw: Math.PI / 2 },
    { id: 'hall', zone: 'dining-hall', position: [8.5, DECK_Y, 0], yaw: Math.PI / 2 },
    { id: 'hall-stairs-bottom', zone: 'hall-stairs', position: spiralFoot(), yaw: tangentYaw(SPIRAL_FOOT_ANGLE) },
    { id: 'kitchen', zone: 'kitchen', position: [-2.8, T1_TOP, -3.4], yaw: Math.PI / 2 },
    { id: 'quarters', zone: 'quarters', position: [-2, T2_TOP, 0], yaw: Math.PI / 2 },
    { id: 'terrace', zone: 'terrace', position: [9.5, T1_TOP, 3], yaw: Math.PI / 2 },
    { id: 'outer-stairs-bottom', zone: 'deck', position: [3.2, DECK_Y, -11.0], yaw: Math.PI / 2 },
    { id: 'upper-stairs-bottom', zone: 'terrace', position: [-8.6, T1_TOP, 7.0], yaw: -Math.PI / 2 },
    { id: 'fin-port', zone: 'fin-port', position: [-3, FIN_Y, -16.5], yaw: Math.PI },
    { id: 'fin-starboard', zone: 'fin-starboard', position: [-3, FIN_Y, 16.5], yaw: 0 },
    { id: 'head-lounge', zone: 'head-lounge', position: [17.4, 0.95, 0], yaw: -Math.PI / 2 },
    { id: 'stern', zone: 'stern', position: [-21.5, DECK_Y, 4], yaw: -Math.PI / 2 },
  ],
  defaultSpawn: 'bow-porch',
  hotspots: [
    { id: 'arc', entity: { type: 'arc', id: 'arc-op-baratie' }, position: [5.4, T2_TOP + 1.3, 0], zone: 'exterior' },
    { id: 'luffy', entity: { type: 'character', id: 'char-op-luffy' }, position: [13.6, DECK_Y + 2.2, -2.4], zone: 'deck' },
    { id: 'zeff', entity: { type: 'character', id: 'char-op-zeff' }, position: [-12.4, DECK_Y + 2.1, -4.6], zone: 'dining-hall' },
    { id: 'sanji-intro', entity: { type: 'event', id: 'evt-op-baratie-sanji-intro' }, position: [4.4, DECK_Y + 2.2, -4.2], zone: 'dining-hall' },
    { id: 'sanji', entity: { type: 'character', id: 'char-op-sanji' }, position: [-8.4, T1_TOP + 2.2, 0], zone: 'kitchen' },
    { id: 'krieg-assault', entity: { type: 'event', id: 'evt-op-baratie-krieg' }, position: [-3, FIN_Y + 1.7, -19], zone: 'fin-port' },
    { id: 'zoro-mihawk', entity: { type: 'event', id: 'evt-op-zoro-vs-mihawk' }, position: [-3, FIN_Y + 1.7, 19], zone: 'fin-starboard' },
  ],
  provenance: {
    method: 'procedural',
    author: 'AniMapVerse',
    license: 'Original procedural code, part of the AniMapVerse repository',
    sources: [
      { kind: 'manga', label: 'One Piece, Baratie arc (dataset arc-op-baratie, ch. 43-68)' },
      { kind: 'reference', label: 'Ch. 53 "Mackerel Head": the fish-head prow is the detachable Sabagashira No. 1' },
      { kind: 'reference', label: 'Krieg battle: the chefs raise the two side fins as a battle platform' },
      { kind: 'reference', label: 'Fan wiki summaries via search: oval ship, round bottom, four levels (dining, kitchen, cooks\' quarters, fins), cannons in the mouth and along the sides' },
      { kind: 'reference', label: 'Bandai Grand Ship Collection #10 Baratie (official model, 2014): review photos, looked at only for shapes and colours (citation in docs/explorer3d/onepiece-baratie.md)' },
      { kind: 'anime', label: 'Official episode stills, episodes 19-30 (one-piece.com episode pages, viewed as a visitor): ep. 21, 25, 27, 30 show the deck, walls, doors, windows and the name band' },
      { kind: 'anime', label: 'Frames from the owner\'s own copies of episodes 19-30 (contact sheets + full frames), looked at only and never stored in the repository: proportions, palette, hall, kitchen, head, fins (episode/minute list in docs/explorer3d/onepiece-baratie.md)' },
    ],
    // Published on the owner's explicit request. This is NOT a verified rights clearance: see `unresolved`.
    rights: 'owner-approved',
    publication: {
      approvedBy: 'owner',
      date: '2026-11-27',
      reference: 'Owner request to make the Baratie 3D exploration public on animapverse.com; docs/explorer3d/onepiece-baratie.md',
      unresolved: [
        'No licence or permission from the rights holders of One Piece has been requested or verified.',
        'No legal review of whether a recognizable 3D reconstruction of the setting fits the site\'s fan-reference use.',
        'The primary wiki description could not be read (HTTP 402): proportions rely on secondary textual sources.',
        'The location name appears on the sign (generic font, dataset text, not the official logo).',
      ],
    },
    notes: [
      'Shapes are stylized and built only from code; no official artwork, model or texture was embedded, traced or distributed. Reference photos were only looked at.',
      'Canon (original anime, episodes 20-30): low coral hull with a white band, white fish head riding low with big rolled orange-red lips, a gaping mouth with a grey cannon block, a red planked collar and a cockpit under a red/yellow striped awning; mint tiers with grey-violet X-lattice rails, yellow-framed arched windows, white corbels; main entrance with a thick yellow arch, the name band and a porthole each side; top house with a red roof, scalloped trim, a striped arched door and a plate with the generic word RESTAURANT; green masts with mushroom crow\'s nests, orange/white striped sails and red/white pennants; red planked stern plate in a yellow frame; fins deployed as one oval plank platform with a coral rim.',
      'Canon interiors (anime): dining hall with pink-lilac walls, yellow pilasters, mint curtains, pale blue floor, a ceiling radiating from a brick column, a spiral stair (pale treads, maroon rail) around the column up to the kitchen, a round plank bar at its foot, yellow chairs with teal backs; kitchen with steel hoods, copper pipes and pale blue tiles.',
      'From the official model kit only (supplementary, stylized): the hip-roof shape of the top house, ring terraces.',
      'Interpretive: exact proportions (measured on frames, not on drawings), the column position (offset from the hall centre so the kitchen keeps its layout), the outer stair positions, the ramps from the deck to the fins, furniture layout, the top-house interior (bunks), fins shown deployed.',
      'Interpretive (owner request): the head is open as a lounge — the mouth is a window on the sea instead of the cannon block of the anime, sofas inside, a ramp from the bow porch through a door in the collar.',
      'Hotspot placement inside the ship is interpretive; each hotspot links an entity the dataset already ties to loc-op-baratie.',
      'The signs show the location name from the dataset and the generic word RESTAURANT in a generic font, not the logo of the work.',
    ],
  },
};
