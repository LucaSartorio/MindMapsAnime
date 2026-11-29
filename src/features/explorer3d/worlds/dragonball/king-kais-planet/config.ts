import type { SceneDefinition, Vec3 } from '../../../types';

/**
 * King Kai's Planet (Dragon Ball) — scene DATA. Pure TypeScript, no three.js: imported by the scene builder and by
 * `npm run validate:3d`. Units: metres; +Y = up, the planet's centre at the origin, its "north pole" (where the
 * house stands) at +Y.
 *
 * Layout from the visual references (docs/explorer3d/dragonball-king-kais-planet.md; anime frames of DBZ 18-20 and
 * DBS 5): a tiny grassy sphere with darker grass strokes, a pale road band circling it, round dark-green trees, a
 * domed house with a bench outside, a car on the road; it floats in Other World's pink sky above a sea of golden
 * clouds. The walkable area is the top cap of the sphere (gravity is "down" in the explorer, so walking is limited to
 * where the surface is not too steep); the rest of the planet is seen in observation mode.
 *
 * Hotspots only point at existing, verified dataset ids tied to `loc-dbz-kaio-planet` (characterIds, arcIds, events
 * with `locationId: 'loc-dbz-kaio-planet'`). Their PLACEMENT on the planet is a reconstruction choice.
 */

/**
 * Planet radius. No official size: ~63 m of diameter is a fan estimate (the car ≈ 8 % of the diameter), consistent
 * with the frames where the house and the car cover a small arc of the horizon. Interpretive.
 */
export const R = 32;
/** Walkable cap: polar angle limit (radians) of the surface the player can walk on (≈ 20.6 m around the pole). */
export const WALK_ANGLE = (40 * Math.PI) / 180;
export const WALK_RADIUS = R * Math.sin(WALK_ANGLE);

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

/** Ground height of the walkable cap at (x, z) — the same formula as the dome floor collider. */
export function groundY(x: number, z: number): number {
  return Math.sqrt(Math.max(0, R * R - x * x - z * z));
}

/** Feet position on the cap at (x, z). */
const feet = (x: number, z: number): Vec3 => [x, groundY(x, z), z];

/** Placement of a surface object: polar angle, azimuth, spin around the local normal (radians). */
export interface SurfaceSpot {
  theta: number;
  phi: number;
  spin: number;
}

/**
 * Plan shared by the builder, the colliders, the zones and the tests (single source of truth). Every object stands
 * along the local normal (radially), as in the anime frames.
 */
export const PLAN = {
  /** Domed house: drum wall + dome; door towards +X (the open field and the pole). */
  house: { theta: deg(8), phi: deg(180), spin: 0, radius: 4.0, wallH: 3.3, domeH: 3.4 } as const,
  /** Small domed outbuilding (a "small building" is mentioned by the sources; shape interpretive). */
  shed: { theta: deg(15), phi: deg(232), spin: deg(40), radius: 1.9, wallH: 1.9, domeH: 1.6 } as const,
  /** Stone well (mentioned by the sources; shape interpretive). */
  well: { theta: deg(15.5), phi: deg(140), spin: 0, radius: 0.9 } as const,
  /** Bench and table in front of the door (anime: meals outside the house). */
  bench: { theta: deg(6.3), phi: deg(43), spin: deg(-45) } as const,
  /**
   * Road: a great circle whose closest point to the pole is at `theta` towards +Z (azimuth 90°). Width from the car
   * (≈ two car widths); the band rises a few centimetres above the grass.
   */
  road: { theta: deg(26), width: 4.6 } as const,
  /** Car parked on the road at its highest point, along the road (local +X = road tangent there). */
  car: { theta: deg(26), phi: deg(90), spin: 0, length: 5.0, width: 2.0 } as const,
  /** Trees: (theta, phi, canopy scale). Some on the walkable cap, the rest around the sphere for the silhouette. */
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
    [74, 20, 1.15],
    [85, 150, 1.3],
    [96, 240, 1.2],
    [104, 330, 1.1],
    [118, 80, 1.25],
    [128, 190, 1.2],
    [44, 228, 1.0],
    [47, 300, 0.95],
    [62, 345, 1.05],
    [80, 95, 1.1],
    [90, 205, 1.0],
    [110, 15, 1.15],
    [140, 300, 1.2],
    [150, 60, 1.1],
    [160, 230, 1.2],
  ] as ReadonlyArray<readonly [number, number, number]>,
  /** Golden cloud sea under the planet (Other World). */
  cloudSeaY: -58,
} as const;

/** Normal of the road's great-circle plane (unit), so that its closest point to the pole is `road.theta` towards +Z. */
export function roadPlaneNormal(): Vec3 {
  const a = Math.PI / 2 - PLAN.road.theta; // angle between the plane normal and +Y
  return [0, Math.cos(a), -Math.sin(a)];
}

const house = surfacePoint(PLAN.house.theta, PLAN.house.phi);
const doorX = house[0] + PLAN.house.radius + 1.6;
const roadTop = surfacePoint(PLAN.road.theta, Math.PI / 2);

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
      bounds: { min: [-WALK_RADIUS - 0.5, R * Math.cos(WALK_ANGLE) - 1, -WALK_RADIUS - 0.5], max: [WALK_RADIUS + 0.5, R + 4, WALK_RADIUS + 0.5] },
    },
    {
      id: 'road',
      kind: 'road',
      interior: false,
      reconstruction: 'canon',
      // Spans the whole walkable stretch of the road (the cap limit cuts it near x = ±15 m).
      bounds: { min: [-WALK_RADIUS, roadTop[1] - 6, roadTop[2] - 3.2], max: [WALK_RADIUS, roadTop[1] + 3, roadTop[2] + 3.4] },
    },
  ],
  spawns: [
    // Open field between the house and the edge of the cap, facing the house (−X).
    { id: 'field', zone: 'grounds', position: feet(10.5, -3), yaw: Math.PI / 2 },
    { id: 'house-door', zone: 'grounds', position: feet(doorX + 3.2, 0.8), yaw: Math.PI / 2 },
    // On the road, behind the car, facing along the road towards it (+X).
    { id: 'road', zone: 'road', position: feet(-6.5, roadTop[2] - 0.3), yaw: -Math.PI / 2 },
    { id: 'well', zone: 'grounds', position: feet(-4.5, 9.0), yaw: 0.69 },
  ],
  defaultSpawn: 'field',
  hotspots: [
    { id: 'saiyan-arc', entity: { type: 'arc', id: 'arc-dbz-saiyan-saga' }, position: [0, R + 14, 0], zone: 'exterior' },
    { id: 'king-kai', entity: { type: 'character', id: 'char-dbz-king-kai' }, position: [doorX + 0.4, groundY(doorX + 0.4, -1.6) + 2.0, -1.6], zone: 'grounds' },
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
      ],
    },
    notes: [
      'Shapes are stylized and built only from code; no official artwork, model or texture was embedded, traced or distributed. Reference images were only looked at.',
      'Canon (anime frames): a tiny green sphere with darker grass strokes, a pale road band circling it, round dark-green trees on short trunks, a domed cream house, a white bench outside, a car, Other World pink/lilac sky and golden clouds.',
      'Interpretive: the planet radius (fan estimate of ~63 m diameter), the road tilt, every object position, the house proportions and dome colour, the door and window layout, the car colour and shape, the shape of the well and of the small outbuilding, the number of trees.',
      'Interpretive: walking is limited to the top cap (40° from the pole) because the explorer has a single vertical gravity; the rest of the sphere is seen from orbit.',
      'Hotspot placement is interpretive; each hotspot links an entity the dataset already ties to loc-dbz-kaio-planet.',
    ],
  },
};
