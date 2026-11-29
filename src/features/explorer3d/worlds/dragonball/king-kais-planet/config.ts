import type { SceneDefinition, Vec3 } from '../../../types';

/**
 * King Kai's Planet (Dragon Ball) — scene DATA. Pure TypeScript, no three.js: imported by the scene builder and by
 * `npm run validate:3d`. Units: metres; +Y = up, the planet's centre at the origin, its "north pole" (where the
 * house stands) at +Y.
 *
 * Layout from the visual references (docs/explorer3d/dragonball-king-kais-planet.md; anime frames of DBZ 18-20 and
 * DBS 5): a tiny grassy sphere with darker grass strokes, a pale road band circling it, round dark-green trees, a
 * dome house of pale yellow bricks with a bench outside, a car on the road; it floats in Other World's pink sky above
 * a sea of golden clouds. The whole sphere is walkable (radial gravity, `SceneBuild.sphereGround`); the house doorway
 * is open and leads into an interpretive interior (kitchen, table, bed).
 *
 * Hotspots only point at existing, verified dataset ids tied to `loc-dbz-kaio-planet` (characterIds, arcIds, events
 * with `locationId: 'loc-dbz-kaio-planet'`). Their PLACEMENT on the planet is a reconstruction choice.
 */

/**
 * Planet radius. No official size: ~63 m of diameter is a fan estimate (the car ≈ 8 % of the diameter), consistent
 * with the frames where the house and the car cover a small arc of the horizon. Interpretive.
 */
export const R = 32;
/** "Grounds" zone: the top of the planet around the house (polar angle limit, radians). The whole sphere is walkable. */
export const GROUNDS_ANGLE = (40 * Math.PI) / 180;
export const GROUNDS_RADIUS = R * Math.sin(GROUNDS_ANGLE);

const deg = (d: number) => (d * Math.PI) / 180;

/** Unit normal of the sphere at polar angle `theta` (from +Y) and azimuth `phi` (from +X towards +Z). */
export function surfaceNormal(theta: number, phi: number): Vec3 {
  return [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
}

/** Point `lift` metres above the surface at (theta, phi). */
export function surfacePoint(theta: number, phi: number, lift = 0): Vec3 {
  const n = surfaceNormal(theta, phi);
  return [n[0] * (R + lift), n[1] * (R + lift), n[2] * (R + lift)];
}

/** Height of the upper hemisphere at (x, z). */
export function groundY(x: number, z: number): number {
  return Math.sqrt(Math.max(0, R * R - x * x - z * z));
}

/** Feet position on the upper hemisphere at (x, z). */
const feet = (x: number, z: number): Vec3 => [x, groundY(x, z), z];

/** Placement of a surface object: polar angle, azimuth, spin around the local normal (radians). */
export interface SurfaceSpot {
  theta: number;
  phi: number;
  spin: number;
}

/**
 * Plan shared by the builder, the obstacles, the zones and the tests (single source of truth). Every object stands
 * along the local normal (radially), as in the anime frames. Local frames: +Y = the surface normal, the house door
 * towards local +X.
 */
export const PLAN = {
  /**
   * King Kai's house (DBZ frames): one igloo-like dome of pale yellow bricks with an arched doorway (curtain), a white
   * shuttered window and a small antenna on top. Here the doorway is open and leads inside (interior interpretive).
   */
  house: {
    theta: deg(8),
    phi: deg(180),
    spin: 0,
    /** Outer dome: radius at the ground and height; wall thickness. */
    radius: 4.8,
    height: 4.4,
    wall: 0.3,
    /** Doorway (local +X): clear width, height of the straight jambs (the arch adds width/2 on top). */
    door: { width: 1.4, height: 1.9 },
    /** Entrance arch protruding from the dome (igloo porch) from `x0` to `x1` (local). */
    porch: { x0: 3.4, x1: 5.5 },
  },
  /** Small domed outbuilding (a "small building" is mentioned by the sources; shape interpretive). Unchanged. */
  shed: { theta: deg(15), phi: deg(232), spin: deg(40), radius: 1.9, wallH: 1.9, domeH: 1.6 } as const,
  /** Stone well (mentioned by the sources; shape interpretive). */
  well: { theta: deg(15.5), phi: deg(140), spin: 0, radius: 0.9 } as const,
  /** Bench and table in front of the door (anime: meals outside the house). */
  bench: { theta: deg(7.2), phi: deg(48), spin: deg(-45) } as const,
  /**
   * Road: a great circle whose closest point to the pole is at `theta` towards +Z (azimuth 90°). Width from the car
   * (≈ two car widths).
   */
  road: { theta: deg(26), width: 4.6 } as const,
  /**
   * King Kai's car (sources: a red 1957 Chevrolet Bel Air; DBS ep. 5 shows it with a roof, the owner asked for the
   * convertible version) parked on the road at its highest point, along the road (local +X = road tangent there).
   */
  car: { theta: deg(26), phi: deg(90), spin: 0, length: 5.0, width: 1.95 } as const,
  /**
   * King Kai, Bubbles and Gregory (owner request), all with the halo of the dead, standing between the car and the
   * bench and facing `face` (a world direction, projected on the ground). Stylized figures built from primitives.
   */
  characters: {
    kingKai: { theta: deg(15.4), phi: deg(83), radius: 0.65 },
    bubbles: { theta: deg(17.3), phi: deg(96), radius: 0.6 },
    gregory: { theta: deg(18.4), phi: deg(74), radius: 0.3 },
    face: [1, 0, 0.75] as Vec3,
  },
  /** Trees: (theta, phi, canopy scale), kept off the road (crown clear of its edge). */
  trees: [
    [26, 205, 1.0],
    [31, 165, 1.15],
    [34, 252, 0.9],
    [24, 318, 1.05],
    [37, 332, 0.95],
    [40, 15, 1.1],
    [52, 118, 1.2],
    [58, 200, 1.1],
    [66, 285, 1.25],
    [70, 38, 1.15],
    [85, 150, 1.3],
    [96, 240, 1.2],
    [104, 330, 1.1],
    [118, 80, 1.25],
    [124, 234, 1.2],
    [44, 228, 1.0],
    [47, 300, 0.95],
    [62, 345, 1.05],
    [80, 95, 1.1],
    [90, 205, 1.0],
    [110, 15, 1.15],
    [146, 2, 1.2],
    [150, 60, 1.1],
    [166, 252, 1.2],
  ] as ReadonlyArray<readonly [number, number, number]>,
  /** Golden cloud sea under the planet (Other World). */
  cloudSeaY: -58,
} as const;

/** Normal of the road's great-circle plane (unit), so that its closest point to the pole is `road.theta` towards +Z. */
export function roadPlaneNormal(): Vec3 {
  const a = Math.PI / 2 - PLAN.road.theta; // angle between the plane normal and +Y
  return [0, Math.cos(a), -Math.sin(a)];
}

/** House centre on the surface (world). The house is tilted by `theta` (8°): its local +X points to the pole side. */
export const HOUSE_CENTER = surfacePoint(PLAN.house.theta, PLAN.house.phi);
/** Interior: walkable radius (body clear of the inner dome at chest height). */
export const HOUSE_INNER = PLAN.house.radius - PLAN.house.wall - 0.45;
const porchOut = HOUSE_CENTER[0] + PLAN.house.porch.x1;
const roadTop = surfacePoint(PLAN.road.theta, Math.PI / 2);
const far = surfacePoint(deg(150), deg(0));
const hx = HOUSE_CENTER[0];
const hy = HOUSE_CENTER[1];

export const definition: SceneDefinition = {
  id: 'dragonball-king-kais-planet',
  worldId: 'world-dragonball',
  locationId: 'loc-dbz-kaio-planet',
  seed: 0x4a10,
  camera: { position: [62, 46, 70], target: [0, 10, 0], minDistance: 40, maxDistance: 190 },
  bounds: { min: [-160, -70, -160], max: [160, 140, 160] },
  zones: [
    { id: 'exterior', kind: 'exterior', interior: false, reconstruction: 'canon', bounds: { min: [-160, -70, -160], max: [160, 140, 160] } },
    {
      id: 'grounds',
      kind: 'grounds',
      interior: false,
      reconstruction: 'canon',
      footprint: 'ellipse',
      bounds: { min: [-GROUNDS_RADIUS - 0.5, R * Math.cos(GROUNDS_ANGLE) - 1, -GROUNDS_RADIUS - 0.5], max: [GROUNDS_RADIUS + 0.5, R + 4, GROUNDS_RADIUS + 0.5] },
    },
    {
      id: 'road',
      kind: 'road',
      interior: false,
      reconstruction: 'canon',
      // The stretch of the road near the house (the band goes on around the whole planet).
      bounds: { min: [-GROUNDS_RADIUS, roadTop[1] - 6, roadTop[2] - 3.2], max: [GROUNDS_RADIUS, roadTop[1] + 3, roadTop[2] + 3.4] },
    },
    {
      // Inside the dome: interpretive (no reference shows it).
      id: 'house',
      kind: 'home',
      interior: true,
      reconstruction: 'interpretive',
      footprint: 'ellipse',
      bounds: { min: [hx - HOUSE_INNER - 0.3, hy - 1, -HOUSE_INNER - 0.3], max: [hx + HOUSE_INNER + 0.3, hy + PLAN.house.height, HOUSE_INNER + 0.3] },
    },
  ],
  spawns: [
    // Open field between the house and the road side, facing the house (−X).
    { id: 'field', zone: 'grounds', position: feet(10.5, -3), yaw: Math.PI / 2 },
    // In front of the open doorway, facing it.
    { id: 'house-door', zone: 'grounds', position: feet(porchOut + 2.2, 0), yaw: Math.PI / 2 },
    // Inside, just past the doorway, facing the back of the room.
    { id: 'house', zone: 'house', position: feet(hx + 1.8, 0), yaw: Math.PI / 2 },
    // On the road's outer lane behind the car, facing along the road (+X): walking straight from here passes beside
    // the car and goes all the way round the planet on the road (the loop of the browser test).
    { id: 'road', zone: 'road', position: feet(-6.34, 15.22), yaw: -Math.PI / 2 },
    { id: 'well', zone: 'grounds', position: feet(-4.5, 9.5), yaw: 0.69 },
    // Underneath the planet (radial gravity: the sky is "below" the cloud sea from here).
    { id: 'far-side', zone: 'exterior', position: far, yaw: Math.PI / 2 },
  ],
  defaultSpawn: 'field',
  hotspots: [
    { id: 'saiyan-arc', entity: { type: 'arc', id: 'arc-dbz-saiyan-saga' }, position: [0, R + 14, 0], zone: 'exterior' },
    { id: 'king-kai', entity: { type: 'character', id: 'char-dbz-king-kai' }, position: surfacePoint(PLAN.characters.kingKai.theta, PLAN.characters.kingKai.phi, 2.6), zone: 'grounds' },
    { id: 'goku', entity: { type: 'character', id: 'char-dbz-goku' }, position: [12.5, groundY(12.5, -6) + 2.0, -6], zone: 'grounds' },
    { id: 'training', entity: { type: 'event', id: 'evt-dbz-king-kai-training' }, position: [4, groundY(4, -12) + 2.2, -12], zone: 'grounds' },
    { id: 'beerus', entity: { type: 'event', id: 'evt-dbz-beerus-awakens' }, position: [roadTop[0] + 3.5, roadTop[1] + 3.2, roadTop[2] + 0.8], zone: 'road' },
    { id: 'cell-sacrifice', entity: { type: 'event', id: 'evt-dbz-goku-sacrifice-cell' }, position: surfacePoint((70 * Math.PI) / 180, (330 * Math.PI) / 180, 6), zone: 'exterior' },
  ],
  provenance: {
    method: 'procedural',
    author: 'AniMapVerse',
    license: 'Original procedural code, part of the AniMapVerse repository',
    sources: [
      { kind: 'manga', label: 'Dragon Ball, ch. ~210-215 (dataset evt-dbz-king-kai-training): Goku trains on North Kaiō\'s tiny planet with 10× gravity' },
      { kind: 'reference', label: 'Kanzenshuu wiki, "North Kaiō\'s Planet": grassy fields and roads; the current planet is a leftover fragment whittled into a sphere with a new road' },
      { kind: 'reference', label: 'Fan wiki summaries via search: grass, a half dozen trees, a road around the planet, the house, the car, a well and a small building; ~63 m diameter (fan estimate)' },
      { kind: 'anime', label: 'Dragon Ball Super ep. 5 frames published on the Kanzenshuu episode page: golden clouds under a magenta sky (Other World)' },
      { kind: 'anime', label: 'Public YouTube video thumbnails of DBZ ep. 18-20 and DBS clips, looked at only (list in docs/explorer3d/dragonball-king-kais-planet.md): sphere, road band, trees, house, bench, palette' },
    ],
    // Published on the owner's explicit request. This is NOT a verified rights clearance: see `unresolved`.
    rights: 'owner-approved',
    publication: {
      approvedBy: 'owner',
      date: '2026-11-29',
      reference: 'Owner request ("mettilo disponibile") after reviewing the prototype renders; docs/explorer3d/dragonball-king-kais-planet.md',
      unresolved: [
        'No licence or permission from the rights holders of Dragon Ball has been requested or verified.',
        "No legal review of whether a recognizable 3D reconstruction of the setting fits the site's fan-reference use.",
        'The fan wikis could not be read (HTTP 403): elements and the ~63 m size rely on search summaries and a fan estimate.',
        'Anime references are fan-uploaded video thumbnails and Kanzenshuu frames, looked at only; no official production material was consulted.',
        'Since 2026-11-29 the scene also shows stylized figures of King Kai, Bubbles and Gregory (owner request): recognizable characters add their own rights question.',
      ],
    },
    notes: [
      'Shapes are stylized and built only from code; no official artwork, model or texture was embedded, traced or distributed. Reference images were only looked at.',
      'Canon (anime frames): a tiny green sphere with darker grass strokes, a pale white-blue road band circling it, round dark-green trees on short trunks, King Kai\'s house as an igloo-like dome of pale yellow bricks with an arched doorway and a lilac curtain, a white shuttered window and a small antenna, a white bench outside, a red car, Other World pink/lilac sky and golden clouds.',
      'Interpretive: the planet radius (fan estimate of ~63 m diameter), the road tilt and curbs, every object position, the house proportions, the brick porch over the doorway, the car shape, the shape of the well and of the small outbuilding (the separate small dome; DBZ frames show a smaller dome next to the house), the number of trees.',
      'Interpretive (owner request): the doorway is open (curtains drawn aside) and the house has an interior — kitchen counter with stove and sink, round table with stools, bed, rug, hanging lamp. No reference frame of the inside was found in accessible sources.',
      'Walking covers the whole planet with radial gravity (owner request); the far side looks up at the golden cloud sea.',
      'Car (owner request: a sports convertible): a red 1957 Chevrolet Bel Air per the sources (fan wiki, Jalopnik), modelled with the top down; DBS ep. 5 shows it with a roof.',
      'Characters (owner request): stylized figures of King Kai, Bubbles and Gregory with the halo of the dead, from the owner\'s reference image and DBZ/DBS frames, built only from primitives; poses and positions interpretive.',
      'Hotspot placement is interpretive; each hotspot links an entity the dataset already ties to loc-dbz-kaio-planet.',
    ],
  },
};
