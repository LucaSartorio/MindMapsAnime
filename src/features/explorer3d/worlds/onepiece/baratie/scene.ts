import { BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, Group, LineSegments, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace, Vector3, type Object3D } from 'three';
import { GeometryBatch, SOURCE_COLORS, batchToMesh, type ColorSpec } from '../../../engine/batch';
import type { FloorRect, WallBox } from '../../../engine/collision';
import type { BuildContext, ColliderSet, SceneBuild, SceneModule, ZoneBuild } from '../../../engine/sceneModule';
import {
  chamferedPlan,
  hipRoof,
  latticeBand,
  openLoop,
  planFloors,
  planHalfZ,
  railing,
  segmentWall,
  slab,
  spiralStairs,
  stairs,
  type Batches,
  type Plan,
  type SegmentOpening,
} from '../../../primitives/architecture';
import { createClouds, createDaylight, createOcean, createSky } from '../../../primitives/environment';
import { chairGeometry, chairsAround, instanced, roundTableGeometry, type Placement } from '../../../primitives/furniture';
import { PartBuilder, type XYZ } from '../../../primitives/parts';
import {
  deckFloorSlices,
  deckOutline,
  ellipsoidRings,
  extrudedSilhouette,
  flatPolygon,
  flatShape,
  hullRings,
  loftGeometry,
  sailGeometry,
  type HullProfile,
} from '../../../primitives/ships';
import { definition, DECK_Y, FIN_Y, PLAN, T1_TOP, T2_TOP, T3_TOP } from './config';

/**
 * Baratie — procedural builder (reference-driven, see docs/explorer3d/onepiece-baratie.md). Everything is generated
 * from numbers: no model, no image file. Plan (metres): hull x −26 … 17.5 (round orange bowl), white fish head to
 * x ≈ 30; T1 oval dining hall (x −18 … 12), T2 octagonal kitchen, T3 hip-roofed quarters; two masts with striped
 * sails; wooden battle fins deployed on both sides.
 */
const C = {
  hull: '#e8706a',
  hullPlank: '#de6660',
  hullTrim: '#f6f2ea',
  hullWater: '#b9484a',
  head: '#f7f4ee',
  headShade: '#dcd6cc',
  lips: '#f26a36',
  lipsDark: '#d4502a',
  mouth: '#1e1416',
  iron: '#34383e',
  gold: '#e9b83b',
  eye: '#141414',
  eyeRing: '#1a1a1a',
  wall: '#a3dcc6',
  wallLow: '#86c9b1',
  wallIn: '#efc6df',
  wainscot: '#e0b0d2',
  kitchenIn: '#eef1ec',
  kitchenLow: '#cfa04a',
  quartersIn: '#f6d98e',
  trim: '#f4efe2',
  lattice: '#6e5266',
  latticeGap: '#d6ece2',
  frame: '#f0c44a',
  glass: '#5b96cc',
  glassWarm: '#ffd88a',
  deck: '#ecdcb8',
  seam: '#c9b48a',
  stairTread: '#f2ead8',
  door: '#dd6158',
  signBlue: '#3f8fb2',
  fin: '#e6d2a2',
  finRim: '#d9706a',
  roof: '#cf4a42',
  roofTop: '#f2efe6',
  chimney: '#d24a2a',
  mast: '#6cc095',
  mastBand: '#a8e0c2',
  ratline: '#3a3236',
  sailY: '#ee9f45',
  sailW: '#fbf5e6',
  flag: '#d9452b',
  flagStripe: '#fbf7ee',
  tail: '#d9564c',
  tailTrim: '#f0c44a',
  tailPanel: '#f4f0e6',
  floorHall: '#d3e5ef',
  floorSeam: '#b4cedd',
  ceiling: '#fff8dc',
  cloth: '#fbf7ef',
  cushion: '#b8423a',
  wood: '#7a4a2a',
  stove: '#2d2f33',
  flame: '#ff8a2a',
  steel: '#b8c0c8',
  brass: '#c9a14a',
  tile: '#dfeaf0',
  tile2: '#c2d5df',
  plant: '#3f9b55',
  plantDark: '#2d7a45',
  terracotta: '#b86b3c',
  carpet: '#9c2f35',
  carpetDark: '#7a2228',
  slate: '#2f4a3f',
  woodLight: '#d6ad6c',
  woodDark: '#573320',
  cold: '#9fdcf0',
  mirror: '#cfe6ee',
  bulb: '#fff0c4',
  brick: '#dc8c50',
  brickDark: '#c4733f',
  mortar: '#f1d9b4',
  stairBlue: '#cddbe8',
  stairRail: '#6b3a4c',
  pilaster: '#f0c859',
  curtain: '#a9e2c6',
  chairFrame: '#e9c25a',
  chairBack: '#3fa7a0',
  barTop: '#a9a35a',
  copper: '#c77d45',
  cockpit: '#c9503f',
  awningR: '#e0475a',
  awningY: '#f3cf55',
};

/** Round, slightly egg-shaped hull (wider at mid-length); in the anime only a coral band shows above the water. */
const HULL: HullProfile = {
  xStern: -26,
  // The blunt bow ends inside the head collar: nothing of the hull shows inside the lounge.
  xBow: 15.4,
  halfWidth: (t) => 13 * Math.pow(Math.sin(Math.PI * (0.03 + 0.94 * t)), 0.5),
  deckY: () => DECK_Y,
  keelY: (t) => -3.6 + 0.9 * t * t * t,
  fullness: 0.62,
  stations: 52,
  sectionPoints: 24,
};
const hullW = (x: number) => HULL.halfWidth(Math.min(1, Math.max(0, (x - HULL.xStern) / (HULL.xBow - HULL.xStern))));

/** Fish head (anime): an elongated white dome riding low, lips at the water line, a red planked collar behind it. */
const HEAD = { ...PLAN.head, ry: 4.3, rz: 5.0, cy: DECK_Y - 0.7 };
const headR = (t: number) => (t < 0.12 ? 0.94 + 0.06 * (t / 0.12) : Math.pow(Math.max(0, 1 - ((t - 0.12) / 0.88) ** 2.2), 1 / 2.2));
/** Open mouth: the head shell stops at `xFront`; the rolled lips frame the opening (a window on the sea from inside). */
const MOUTH = { x: PLAN.lounge.xFront, y: HEAD.cy };
const LIPS = { radius: 1.6, tube: 0.45, sz: 1.25, sy: 1.1 };
/** Head section radii at world x (outer shell). */
const headRadii = (x: number): [number, number] => {
  const k = headR((x - HEAD.x0) / (HEAD.x1 - HEAD.x0));
  return [HEAD.ry * k, HEAD.rz * k];
};
/** Lounge inside the head: floor, doorway in the collar, ramp from the bow porch. */
const LOUNGE = { ...PLAN.lounge, x0: HEAD.x0 + 1.0, inner: 0.95, door: 0.7, rampX0: HEAD.x0 - 0.9, rampX1: HEAD.x0 + 1.9 };
const COLLAR = { x0: HEAD.x0 - 0.35, x1: HEAD.x0 + 0.9, top: HEAD.cy + HEAD.ry + 0.25, bottom: 0.2, hz: 5.4, doorTop: LOUNGE.floorY + 3.0 };

/** Deployed fin deck: between the hull side and this ellipse, cut at `xMax` (the head collar). */
const FIN = { ...PLAN.fins, x0: PLAN.fins.cx - PLAN.fins.rx };
const finOuterZ = (x: number) => FIN.rz * Math.sqrt(Math.max(0, 1 - ((x - FIN.cx) / FIN.rx) ** 2));

const tmp = new Color();
const linear = (hex: string): Color => new Color(hex);

/** T1 outline: an ellipse with a segment straddling each axis (front door, back door, side door). */
function t1Plan(): Plan {
  const { cx, cz, rx, rz, segments } = PLAN.t1;
  const out: Plan = [];
  for (let i = 0; i < segments; i++) {
    const a = ((i + 0.5) / segments) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]);
  }
  return out;
}
const t2Plan = (): Plan => chamferedPlan(PLAN.t2.cx, PLAN.t2.cz, PLAN.t2.hx, PLAN.t2.hz, PLAN.t2.chamfer);
const t3Plan = (): Plan => chamferedPlan(PLAN.t3.cx, PLAN.t3.cz, PLAN.t3.hx, PLAN.t3.hz, 0.001);
const rectPlan = (r: { minX: number; maxX: number; minZ: number; maxZ: number }): Plan => [
  [r.minX, r.minZ],
  [r.maxX, r.minZ],
  [r.maxX, r.maxZ],
  [r.minX, r.maxZ],
];

type Rect = { minX: number; maxX: number; minZ: number; maxZ: number };
/** `r` minus the axis-aligned rectangle `h` (0–4 rectangles). */
function subtractRect(r: Rect, h: Rect): Rect[] {
  if (r.maxX <= h.minX || r.minX >= h.maxX || r.maxZ <= h.minZ || r.minZ >= h.maxZ) return [r];
  const out: Rect[] = [];
  if (r.minX < h.minX) out.push({ ...r, maxX: h.minX });
  if (r.maxX > h.maxX) out.push({ ...r, minX: h.maxX });
  const x0 = Math.max(r.minX, h.minX);
  const x1 = Math.min(r.maxX, h.maxX);
  if (r.minZ < h.minZ) out.push({ minX: x0, maxX: x1, minZ: r.minZ, maxZ: h.minZ });
  if (r.maxZ > h.maxZ) out.push({ minX: x0, maxX: x1, minZ: h.maxZ, maxZ: r.maxZ });
  return out;
}

/**
 * Two-tone walls in one call: faces whose normal points away from the building centre get the outside colours,
 * faces pointing inwards the interior ones (with a wainscot band). Free: just a colour function per vertex.
 */
function twoTone(cx: number, cz: number, outside: [string, string, number], inside: [string, string, number]): ColorSpec {
  const o0 = linear(outside[0]);
  const o1 = linear(outside[1]);
  const i0 = linear(inside[0]);
  const i1 = linear(inside[1]);
  return (p, n) => {
    const inward = n.x * (p.x - cx) + n.z * (p.z - cz) < 0;
    if (inward) return p.y < inside[2] ? i1 : i0;
    return p.y < outside[2] ? o1 : o0;
  };
}

function hullColor(p: Vector3): Color {
  if (p.y > DECK_Y - 0.32) return tmp.set(C.hullTrim);
  if (p.y < 0.15) return tmp.set(C.hullWater);
  return tmp.set(Math.floor((p.y + 10) / 0.5) % 2 === 0 ? C.hull : C.hullPlank);
}

function headColor(p: Vector3): Color {
  return tmp.set((p.y - HEAD.cy) / HEAD.ry < -0.45 ? C.headShade : C.head);
}

function splitOutline(points: Array<[number, number]>, gap: (x: number, z: number) => boolean): Array<Array<[number, number]>> {
  const out: Array<Array<[number, number]>> = [];
  let cur: Array<[number, number]> = [];
  const n = points.length;
  const start = points.findIndex(([x, z]) => !gap(x, z));
  for (let k = 0; k <= n; k++) {
    const p = points[(start + k) % n];
    if (gap(p[0], p[1])) {
      if (cur.length > 1) out.push(cur);
      cur = [];
    } else cur.push(p);
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

/** Cylinder from A to B (rigging, rails). */
function strut(pb: PartBuilder, b: GeometryBatch, A: XYZ, B: XYZ, r: number, color: string, segments = 5): void {
  const d = new Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const len = d.length();
  d.normalize();
  const rotX = Math.atan2(d.z, d.y);
  const rotZ = -Math.asin(Math.max(-1, Math.min(1, d.x)));
  pb.cylinder(b, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2], r, len, color, { segments, rot: [rotX, 0, rotZ] });
}

/** Rope ladder (ratlines) from A down to B, `width` wide, rungs every `step`. */
function ratlines(pb: PartBuilder, b: GeometryBatch, A: XYZ, B: XYZ, width: number, step: number, rungs: boolean): void {
  const dir = new Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]);
  const side = new Vector3(dir.z, 0, -dir.x).normalize().multiplyScalar(width / 2);
  for (const s of [-1, 1]) {
    strut(pb, b, [A[0] + side.x * s * 0.4, A[1], A[2] + side.z * s * 0.4], [B[0] + side.x * s, B[1], B[2] + side.z * s], 0.05, C.ratline, 4);
  }
  if (!rungs) return;
  const n = Math.floor(dir.length() / step);
  for (let k = 1; k < n; k++) {
    const t = k / n;
    const w = 0.4 + 0.6 * t;
    const cx = A[0] + dir.x * t;
    const cy = A[1] + dir.y * t;
    const cz = A[2] + dir.z * t;
    strut(pb, b, [cx - side.x * w, cy, cz - side.z * w], [cx + side.x * w, cy, cz + side.z * w], 0.03, C.ratline, 3);
  }
}

function mergeColliders(...sets: Array<{ floors?: FloorRect[]; walls?: WallBox[] }>): ColliderSet {
  return { floors: sets.flatMap((s) => s.floors ?? []), walls: sets.flatMap((s) => s.walls ?? []) };
}

/* ------------------------------------------------------------------------------------------ hull, head, tail, fins */

/**
 * Plank seams as ink lines following the hull curvature (one LineSegments, shares the ink material): vertex colours
 * on a sparse hull mesh blur thin bands, lines keep the drawn "anime" plank look at any distance.
 */
function hullSeams(ctx: BuildContext): Object3D | null {
  if (!ctx.quality.outlines) return null;
  const pos: number[] = [];
  const top = DECK_Y;
  const samples = 56;
  for (let y = DECK_Y - 0.55; y > 0.3; y -= 0.45) {
    for (const side of [-1, 1]) {
      let prev: [number, number, number] | null = null;
      for (let i = 0; i <= samples; i++) {
        const t = i / samples;
        const x = HULL.xStern + (HULL.xBow - HULL.xStern) * t;
        if (x > HEAD.x0 - 0.2) break;
        const keel = HULL.keelY(t);
        const r = (top - y) / (top - keel);
        if (r <= 0 || r >= 1) {
          prev = null;
          continue;
        }
        const a = Math.asin(Math.pow(r, 1 / HULL.fullness));
        const z = side * HULL.halfWidth(t) * Math.cos(a) * 1.004;
        const p: [number, number, number] = [x, y, z];
        if (prev) pos.push(...prev, ...p);
        prev = p;
      }
    }
  }
  const g = ctx.tracker.track(new BufferGeometry());
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  const lines = new LineSegments(g, ctx.materials.ink);
  lines.name = 'hull:seams:ink';
  return lines;
}

/** Ramps from the main deck down to the fin deck (one per side), through a gap in the deck balustrade. */
const FIN_RAMP = { x0: -6, x1: -2, run: 2.4 };

function buildHull(ctx: BuildContext, pb: PartBuilder, smooth: GeometryBatch, solid: GeometryBatch, detail: GeometryBatch): ColliderSet {
  const low = ctx.level === 'low';
  const hull = loftGeometry(
    ctx.tracker,
    hullRings({ ...HULL, stations: low ? 30 : HULL.stations, sectionPoints: low ? 14 : HULL.sectionPoints }),
    { closed: false, capStart: true, flip: true },
  );
  pb.custom(smooth, hull, [0, 0, 0], hullColor);
  pb.custom(solid, flatPolygon(ctx.tracker, deckOutline(HULL, 0.05, 48), DECK_Y), [0, 0, 0], C.deck);

  // Bulwark: the see-through X lattice of the anime (dark boards on the pale gap colour), open at the two fin ramps
  // and where the head joins the hull.
  const walls: WallBox[] = [];
  const floors: FloorRect[] = [];
  const outline = deckOutline(HULL, 0.28, 48);
  const lattice = { boardColor: low ? C.lattice : C.latticeGap, crossColor: C.lattice, railColor: C.lattice, crosses: !low };
  for (const line of splitOutline(outline, (x) => (x > FIN_RAMP.x0 - 0.2 && x < FIN_RAMP.x1 + 0.2) || x > HEAD.x0 - 0.4)) {
    walls.push(...latticeBand(pb, solid, { points: line, y: DECK_Y, height: 1.0, panel: 0.9, ...lattice, collide: true }));
  }

  // Ramps (three treads each) from the deck edge down to the fin deck.
  for (const s of [-1, 1]) {
    const zIn = Math.min(hullW(FIN_RAMP.x0), hullW(FIN_RAMP.x1)) - 0.5;
    const zOut = zIn + FIN_RAMP.run;
    const rise = (DECK_Y - FIN_Y) / 3;
    for (let k = 0; k < 3; k++) {
      const z0 = zIn + 0.3 + (k * (FIN_RAMP.run - 0.3)) / 3;
      const z1 = zIn + 0.3 + ((k + 1) * (FIN_RAMP.run - 0.3)) / 3;
      const top = DECK_Y - (k + 1) * rise;
      pb.boxMinMax(solid, [FIN_RAMP.x0, top - 0.25, s < 0 ? -z1 : z0], [FIN_RAMP.x1, top, s < 0 ? -z0 : z1], C.deck);
    }
    floors.push(
      s > 0
        ? { minX: FIN_RAMP.x0, maxX: FIN_RAMP.x1, minZ: zIn, maxZ: zOut, y: DECK_Y, ramp: { axis: 'z', y1: FIN_Y } }
        : { minX: FIN_RAMP.x0, maxX: FIN_RAMP.x1, minZ: -zOut, maxZ: -zIn, y: FIN_Y, ramp: { axis: 'z', y1: DECK_Y } },
    );
    for (const x of [FIN_RAMP.x0 - 0.1, FIN_RAMP.x1 + 0.1]) {
      pb.box(solid, [x, DECK_Y + 0.1, s * (zIn + FIN_RAMP.run / 2)], [0.12, 0.1, FIN_RAMP.run], C.lattice, [-s * Math.atan2(DECK_Y - FIN_Y, FIN_RAMP.run), 0, 0]);
      walls.push({ minX: x - 0.06, maxX: x + 0.06, minY: FIN_Y, maxY: DECK_Y + 1, minZ: s < 0 ? -zOut : zIn, maxZ: s < 0 ? -zIn : zOut });
    }
  }

  // Cannon ports along both sides ("a small array of cannons lined on the sides"), in the coral band.
  for (let x = -18; x <= 10; x += 4) {
    if (x > FIN_RAMP.x0 - 1 && x < FIN_RAMP.x1 + 1) continue;
    for (const s of [-1, 1]) {
      const w = hullW(x) * 0.985;
      const slope = (hullW(x + 0.5) - hullW(x - 0.5)) / 1;
      const yaw = s * Math.atan(slope);
      pb.box(solid, [x, DECK_Y - 0.75, s * w], [0.62, 0.48, 0.3], C.iron, [0, yaw, 0]);
      if (!low) pb.cylinder(detail, [x, DECK_Y - 0.75, s * (w + 0.35)], 0.12, 0.7, C.iron, { segments: 8, rot: [Math.PI / 2, 0, 0] });
    }
  }

  // Head collar: solid except the doorway to the lounge; a ramp leads down from the bow porch into the head.
  for (const [z0, z1] of [[-7, -LOUNGE.door], [LOUNGE.door, 7]]) walls.push({ minX: COLLAR.x0, maxX: HEAD.x0 + 1.1, minY: DECK_Y - 1.6, maxY: DECK_Y + 6, minZ: z0, maxZ: z1 });
  walls.push({ minX: COLLAR.x0, maxX: HEAD.x0 + 1.1, minY: COLLAR.doorTop, maxY: DECK_Y + 6, minZ: -LOUNGE.door, maxZ: LOUNGE.door });
  floors.push({ minX: LOUNGE.rampX0, maxX: LOUNGE.rampX1, minZ: -LOUNGE.door + 0.05, maxZ: LOUNGE.door - 0.05, y: DECK_Y, ramp: { axis: 'x', y1: LOUNGE.floorY } });
  for (const z of [-LOUNGE.door, LOUNGE.door]) walls.push({ minX: LOUNGE.rampX0, maxX: HEAD.x0 - 0.35, minY: DECK_Y - 0.6, maxY: DECK_Y + 1, minZ: z - 0.05, maxZ: z + 0.05 });
  floors.push(...deckFloorSlices(HULL, DECK_Y, { inset: 0.45, slices: 40, xMax: HEAD.x0 - 0.35 }));
  return { floors, walls };
}

/** Planked colour across a flat face: alternating bands every `w` along x (vertical planks). */
const planks = (a: string, b: string, w: number): ColorSpec => {
  const ca = linear(a);
  const cb = linear(b);
  return (p) => (Math.floor((p.x + p.z + 100) / w) % 2 === 0 ? ca : cb);
};

function buildHead(ctx: BuildContext, pb: PartBuilder, smooth: GeometryBatch, solid: GeometryBatch, cabin: GeometryBatch): FloorRect[] {
  const low = ctx.level === 'low';
  // Outer shell up to the mouth plane, open at the front: nothing crosses the mouth, so from inside it is a window.
  const span = MOUTH.x - HEAD.x0;
  const outer = ellipsoidRings(HEAD.x0, MOUTH.x, low ? 20 : 36, low ? 20 : 36, (t) => headRadii(HEAD.x0 + t * span)[0], (t) => headRadii(HEAD.x0 + t * span)[1], () => HEAD.cy);
  pb.custom(smooth, loftGeometry(ctx.tracker, outer, { closed: true, capStart: true, capEnd: false, flip: true }), [0, 0, 0], headColor);
  // Inner shell (normals inwards, no shadows): the lounge walls, always present so the head never looks hollow.
  const iSpan = MOUTH.x - 0.12 - (COLLAR.x1 + 0.02);
  const inner = ellipsoidRings(COLLAR.x1 + 0.02, MOUTH.x - 0.12, low ? 14 : 28, low ? 18 : 32, (t) => headRadii(COLLAR.x1 + 0.02 + t * iSpan)[0] * LOUNGE.inner, (t) => headRadii(COLLAR.x1 + 0.02 + t * iSpan)[1] * LOUNGE.inner, () => HEAD.cy);
  const cream = linear('#f4e8cf');
  const panel = linear('#e9d6b2');
  pb.custom(cabin, loftGeometry(ctx.tracker, inner, { closed: true, capStart: false, capEnd: false, flip: false }), [0, 0, 0], (p) => (p.y < LOUNGE.floorY + 1.0 ? panel : cream));

  // Red planked collar where the detachable head meets the hull, framed in yellow, with the doorway to the lounge.
  const red = planks(C.cockpit, '#b9443a', 0.45);
  const { x0, x1, top, bottom, hz, doorTop } = COLLAR;
  const d = LOUNGE.door;
  pb.boxMinMax(solid, [x0, bottom, -hz], [x1, top, -d], red);
  pb.boxMinMax(solid, [x0, bottom, d], [x1, top, hz], red);
  pb.boxMinMax(solid, [x0, doorTop, -d], [x1, top, d], red);
  pb.boxMinMax(solid, [x0, bottom, -d], [x1, LOUNGE.floorY - 0.05, d], red);
  // Yellow trim: a border on the head side (sides + top), never across the doorway.
  for (const z of [-hz - 0.15, hz]) pb.boxMinMax(solid, [x0 - 0.1, bottom, z], [x1 + 0.15, top + 0.12, z + 0.15], C.frame);
  pb.boxMinMax(solid, [x0 - 0.1, top, -hz - 0.15], [x1 + 0.15, top + 0.18, hz + 0.15], C.frame);
  for (const z of [-d - 0.1, d]) pb.boxMinMax(solid, [x0 - 0.12, DECK_Y - 0.4, z], [x0 + 0.02, doorTop + 0.1, z + 0.1], C.frame);
  pb.boxMinMax(solid, [x0 - 0.12, doorTop, -d - 0.1], [x0 + 0.02, doorTop + 0.14, d + 0.1], C.frame);
  // Ramp treads from the porch down into the head.
  const steps = 5;
  for (let k = 0; k < steps; k++) {
    const xa = LOUNGE.rampX0 + ((LOUNGE.rampX1 - LOUNGE.rampX0) * k) / steps;
    const xb = xa + (LOUNGE.rampX1 - LOUNGE.rampX0) / steps;
    const yTop = DECK_Y - ((DECK_Y - LOUNGE.floorY) * (k + 0.5)) / steps;
    pb.boxMinMax(solid, [xa, yTop - 0.3, -d + 0.02], [xb + 0.02, yTop, d - 0.02], C.woodLight);
  }

  // Rolled lips (anime): a thick glossy orange-red ring around the wide, gaping mouth; a one-sided dark disc reads as
  // the open throat from outside and is culled from inside (the sea shows through).
  pb.torus(smooth, [MOUTH.x + 0.1, MOUTH.y, 0], LIPS.radius, LIPS.tube, C.lips, { segments: 36, rot: [0, Math.PI / 2, 0], scale: [LIPS.sz, LIPS.sy, 1.15] });
  pb.torus(smooth, [MOUTH.x + 0.5, MOUTH.y, 0], LIPS.radius - LIPS.tube * 0.6, 0.14, C.lipsDark, { segments: 32, rot: [0, Math.PI / 2, 0], scale: [LIPS.sz, LIPS.sy, 0.6] });
  const throat = ctx.tracker.track(new CircleGeometry(1, low ? 18 : 32));
  const innerZ = (LIPS.radius - LIPS.tube * 0.7) * LIPS.sz;
  const innerY = (LIPS.radius - LIPS.tube * 0.7) * LIPS.sy;
  pb.custom(solid, throat, [MOUTH.x + 0.06, MOUTH.y, 0], C.mouth, [0, Math.PI / 2, 0], [innerZ, innerY, 1]);

  // Round eyes: white disc, black pupil, black outline, set on the upper flanks.
  const ex = HEAD.x0 + (HEAD.x1 - HEAD.x0) * 0.58;
  const ey = HEAD.cy + 1.9;
  const t = (ex - HEAD.x0) / (HEAD.x1 - HEAD.x0);
  const k = headR(t);
  const yRel = (ey - HEAD.cy) / (HEAD.ry * k);
  const ez = HEAD.rz * k * Math.sqrt(Math.max(0, 1 - yRel * yRel));
  for (const s of [-1, 1]) {
    const tilt = -s * 0.5;
    // Thin discs: they must not poke through the lounge shell inside the head.
    pb.sphere(smooth, [ex, ey, s * (ez + 0.01)], [0.95, 0.95, 0.09], '#ffffff', 16, [tilt, 0, 0]);
    pb.torus(smooth, [ex, ey, s * (ez + 0.02)], 0.95, 0.08, C.eyeRing, { segments: 22, rot: [tilt, 0, 0] });
    pb.sphere(smooth, [ex + 0.05, ey + 0.05, s * (ez + 0.09)], [0.44, 0.48, 0.06], C.eye, 12, [tilt, 0, 0]);
  }

  // Cockpit on the crown (episode 25): yellow riveted rim, red planks inside, striped scalloped awning on four poles.
  const cx = HEAD.x0 + (HEAD.x1 - HEAD.x0) * 0.32;
  const crown = HEAD.cy + HEAD.ry * headR((cx - HEAD.x0) / (HEAD.x1 - HEAD.x0));
  pb.cylinder(solid, [cx, crown - 0.05, 0], 1.7, 0.6, planks(C.cockpit, '#b9443a', 0.35), { segments: 18 });
  pb.torus(smooth, [cx, crown + 0.25, 0], 1.75, 0.16, C.frame, { segments: 24, rot: [Math.PI / 2, 0, 0] });
  const awY = crown + 2.4;
  for (const [dx, dz] of [[-1.5, -1.5], [-1.5, 1.5], [1.3, -1.5], [1.3, 1.5]] as const) pb.cylinder(solid, [cx + dx, crown + 1.15, dz], 0.05, 2.5, C.steel, { segments: 5 });
  const stripes = 8;
  for (let i = 0; i < stripes; i++) {
    const z0 = -1.9 + (3.8 * i) / stripes;
    const col = i % 2 === 0 ? C.awningR : C.awningY;
    pb.box(solid, [cx - 0.1, awY, z0 + 3.8 / stripes / 2], [3.3, 0.1, 3.8 / stripes + 0.01], col, [0, 0, -0.12]);
    if (!low) pb.cylinder(solid, [cx + 1.55, awY - 0.38, z0 + 3.8 / stripes / 2], 0.24, 0.05, col, { segments: 10, rot: [0, 0, Math.PI / 2], arc: { start: Math.PI, length: Math.PI } });
  }

  // Lounge floor (wood) inside the shell: the plan is the shell section at floor height.
  const plan = loungePlan(0);
  pb.custom(cabin, flatShape(ctx.tracker, plan, [], LOUNGE.floorY, 'up'), [0, 0, 0], C.woodLight);
  return planFloors(loungePlan(0.55), LOUNGE.floorY, { slices: 16, inset: 0.3 }).map((f) => ({ ...f }));
}

/** Plan of the lounge floor: the inner shell cut at floor height, pulled in by `inset` (m). */
function loungePlan(inset: number): Plan {
  const xs: number[] = [];
  const x0 = COLLAR.x1 + 0.05;
  const x1 = MOUTH.x - 0.2;
  for (let i = 0; i <= 18; i++) xs.push(x0 + ((x1 - x0) * i) / 18);
  const half = (x: number) => {
    const [ry, rz] = headRadii(x);
    const yr = (LOUNGE.floorY - HEAD.cy) / (ry * LOUNGE.inner);
    return Math.max(0.3, rz * LOUNGE.inner * Math.sqrt(Math.max(0, 1 - yr * yr)) - inset);
  };
  return [...xs.map((x): [number, number] => [x, -half(x)]), ...xs.reverse().map((x): [number, number] => [x, half(x)])];
}

/** Lounge furniture (zone-loaded): curved sofas along the shell, a round low table, rug, lamps, a drinks trolley. */
function buildLounge(ctx: BuildContext): ZoneBuild {
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const b: Batches = { solid: new GeometryBatch(), glow: new GeometryBatch() };
  const walls: WallBox[] = [];
  const y = LOUNGE.floorY;
  const tx = 20.2;
  // Rug + round low table.
  pb.cylinder(b.solid, [tx, y + 0.015, 0], 2.3, 0.03, '#3fa7a0', { segments: 28, scaleZ: 0.72 });
  pb.cylinder(b.solid, [tx, y + 0.02, 0], 1.9, 0.03, '#f2d36b', { segments: 28, scaleZ: 0.72 });
  pb.cylinder(b.solid, [tx, y + 0.42, 0], 0.75, 0.06, C.woodLight, { segments: 20 });
  pb.cylinder(b.solid, [tx, y + 0.2, 0], 0.12, 0.4, C.wood, { segments: 8 });
  walls.push({ minX: tx - 0.8, maxX: tx + 0.8, minY: y, maxY: y + 0.5, minZ: -0.8, maxZ: 0.8 });
  if (!low) {
    pb.cylinder(b.solid, [tx + 0.2, y + 0.5, 0.15], 0.12, 0.1, C.cloth, { segments: 10, taper: 1.4 });
    bottle(pb, b.solid, tx - 0.25, y + 0.45, -0.2, '#4fa866');
  }
  // Two curved banquettes facing the table (back against the shell), cushions alternating red / teal.
  for (const s of [-1, 1]) {
    const n = low ? 5 : 9;
    for (let i = 0; i < n; i++) {
      const x = 17.2 + (5.6 * (i + 0.5)) / n;
      const [ry, rz] = headRadii(x);
      const yr = (y + 0.45 - HEAD.cy) / (ry * LOUNGE.inner);
      const zWall = rz * LOUNGE.inner * Math.sqrt(Math.max(0, 1 - yr * yr));
      const zSeat = zWall - 1.0;
      const w = 5.6 / n + 0.03;
      pb.boxMinMax(b.solid, [x - w / 2, y, s < 0 ? -zSeat - 0.35 : zSeat - 0.35], [x + w / 2, y + 0.42, s < 0 ? -zSeat + 0.35 : zSeat + 0.35], C.wood);
      pb.boxMinMax(b.solid, [x - w / 2 + 0.02, y + 0.42, s < 0 ? -zSeat - 0.33 : zSeat - 0.33], [x + w / 2 - 0.02, y + 0.56, s < 0 ? -zSeat + 0.33 : zSeat + 0.33], i % 2 ? C.cushion : C.chairBack);
      const zb = s * (zSeat + 0.42);
      pb.box(b.solid, [x, y + 0.85, zb], [w - 0.04, 0.75, 0.18], i % 2 ? C.cushion : C.chairBack, [s * 0.18, 0, 0]);
      walls.push({ minX: x - w / 2, maxX: x + w / 2, minY: y, maxY: y + 0.6, minZ: s < 0 ? -zSeat - 0.5 : zSeat - 0.38, maxZ: s < 0 ? -zSeat + 0.38 : zSeat + 0.5 });
    }
  }
  // Floor lamps with warm shades, a hanging lantern over the table.
  for (const [x, z] of [[17.9, -2.6], [17.9, 2.6], [23.3, -1.6], [23.3, 1.6]] as const) {
    pb.cylinder(b.solid, [x, y + 0.03, z], 0.18, 0.06, C.brass, { segments: 10 });
    pb.cylinder(b.solid, [x, y + 0.8, z], 0.025, 1.6, C.brass, { segments: 5 });
    pb.cylinder(b.solid, [x, y + 1.7, z], 0.28, 0.32, '#f6e2b0', { segments: 12, taper: 0.6 });
    pb.sphere(b.glow, [x, y + 1.62, z], 0.12, C.bulb, 8);
    walls.push({ minX: x - 0.22, maxX: x + 0.22, minY: y, maxY: y + 1.9, minZ: z - 0.22, maxZ: z + 0.22 });
  }
  pb.cylinder(b.solid, [tx, y + 3.3, 0], 0.015, 1.2, C.iron, { segments: 4 });
  pb.cylinder(b.solid, [tx, y + 2.6, 0], 0.32, 0.4, C.brass, { segments: 10, taper: 0.7 });
  pb.sphere(b.glow, [tx, y + 2.5, 0], 0.18, C.glassWarm, 10);
  // Drinks trolley by the entrance.
  pb.boxMinMax(b.solid, [16.4, y + 0.15, 1.5], [17.2, y + 0.2, 2.1], C.brass);
  pb.boxMinMax(b.solid, [16.4, y + 0.75, 1.5], [17.2, y + 0.8, 2.1], C.brass);
  for (const [x, z] of [[16.45, 1.55], [17.15, 1.55], [16.45, 2.05], [17.15, 2.05]] as const) pb.cylinder(b.solid, [x, y + 0.45, z], 0.02, 0.9, C.brass, { segments: 4 });
  if (!low) for (let k = 0; k < 4; k++) bottle(pb, b.solid, 16.55 + k * 0.2, y + 0.8, 1.8, ['#b8503a', '#e3b94f', '#4e86c4', '#d8e6e0'][k]);
  walls.push({ minX: 16.35, maxX: 17.25, minY: y, maxY: y + 1.0, minZ: 1.45, maxZ: 2.15 });
  return { object: interiorMeshes(ctx, 'lounge', b), colliders: { floors: [], walls } };
}

function buildTail(ctx: BuildContext, pb: PartBuilder, smooth: GeometryBatch, solid: GeometryBatch): WallBox[] {
  // Tall stern plate (anime: red planks, thick yellow frame, two wooden cross bars).
  const body: Array<[number, number]> = [[0, 0], [3.4, 0], [4.2, 0.8], [4.2, 7.6], [3.4, 8.6], [0.6, 8.6], [0, 7.8]];
  const rim: Array<[number, number]> = [[-0.3, -0.2], [3.65, -0.2], [4.55, 0.7], [4.55, 7.8], [3.65, 8.95], [0.5, 8.95], [-0.3, 8.0]];
  const x0 = -22.2;
  const y0 = DECK_Y - 0.6;
  const yaw: XYZ = [0, Math.PI, 0];
  pb.custom(smooth, extrudedSilhouette(ctx.tracker, rim, 0.55, 0.05, 2), [x0, y0, 0], C.tailTrim, yaw);
  pb.custom(smooth, extrudedSilhouette(ctx.tracker, body, 0.8, 0.06, 2), [x0, y0, 0], planks(C.tail, '#c84a42', 0.6), yaw);
  for (const y of [2.6, 5.6]) pb.box(solid, [x0 - 2.1, y0 + y, 0], [4.9, 0.42, 1.0], C.woodLight);
  return [{ minX: x0 - 4.6, maxX: x0 + 0.3, minY: DECK_Y - 1, maxY: DECK_Y + 8, minZ: -0.6, maxZ: 0.6 }];
}

/** x of the hull stern at half-width `z` (numerical: hullW grows monotonically over the stern half). */
function hullSternX(z: number): number {
  let lo = HULL.xStern;
  let hi = -4;
  if (hullW(hi) < z) return NaN;
  for (let i = 0; i < 30; i++) {
    const m = (lo + hi) / 2;
    if (hullW(m) < z) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

function buildFins(ctx: BuildContext, pb: PartBuilder, smooth: GeometryBatch, detail: GeometryBatch): FloorRect[] {
  const low = ctx.level === 'low';
  const samples = low ? 22 : 44;
  // Half platform (z ≥ 0): outer ellipse from the collar to the stern axis, then back along the hull side.
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= samples; i++) {
    const x = FIN.xMax - ((FIN.xMax - FIN.x0) * i) / samples;
    pts.push([x, finOuterZ(x)]);
  }
  pts.push([HULL.xStern - 0.2, 0]);
  for (let i = 0; i <= samples; i++) {
    const x = HULL.xStern + ((FIN.xMax - HULL.xStern) * i) / samples;
    pts.push([x, Math.max(0, hullW(x) - 0.3)]);
  }
  const geo = extrudedSilhouette(ctx.tracker, pts.reverse(), 0.45, 0.06, 2);
  const yC = FIN_Y - 0.285; // slab centred on yC: 0.45 thick + 0.06 bevel → top face at FIN_Y
  const floors: FloorRect[] = [];
  const rimColor = linear(C.finRim);
  const deckColor = linear(C.fin);
  // Plank colour on the flat faces, coral on the edge faces (episode 25 aerial: a pink rim with visible thickness).
  const finColor: ColorSpec = (_p, n) => (Math.abs(n.y) > 0.7 ? deckColor : rimColor);
  for (const s of [-1, 1]) {
    // Shape Y → world ±Z (outwards), extrusion → world Y.
    pb.custom(smooth, geo, [0, yC, 0], finColor, [(s * Math.PI) / 2, 0, 0]);
    // Coral rim band along the outer edge, on top of the planks.
    for (let i = 0; i < samples; i++) {
      const [ax, az] = pts[pts.length - 1 - i];
      const [bx, bz] = pts[pts.length - 2 - i];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05 || az < 0.5 || bz < 0.5) continue;
      pb.box(smooth, [(ax + bx) / 2, FIN_Y + 0.04, s * ((az + bz) / 2 - 0.22)], [len + 0.06, 0.1, 0.44], C.finRim, [0, Math.atan2(-(s * (bz - az)), bx - ax), 0]);
    }
    // Planks parallel to the ship (episode 25 aerial): seams along x, interrupted by the hull.
    if (!low) {
      for (let z = 1.1; z < FIN.rz - 0.6; z += 1.1) {
        const xa = FIN.cx - FIN.rx * Math.sqrt(Math.max(0, 1 - (z / FIN.rz) ** 2)) + 0.4;
        const xOuterMax = Math.min(FIN.xMax - 0.2, FIN.cx + FIN.rx * Math.sqrt(Math.max(0, 1 - (z / FIN.rz) ** 2)) - 0.4);
        const xs = hullSternX(z);
        const segs: Array<[number, number]> = Number.isNaN(xs) ? [[xa, xOuterMax]] : [[xa, xs - 0.3]];
        for (const [x0, x1] of segs) if (x1 - x0 > 0.5) pb.box(detail, [(x0 + x1) / 2, FIN_Y + 0.01, s * z], [x1 - x0, 0.02, 0.05], C.seam);
      }
    }
    // Walkable slices from the hull side (or the stern axis) to the rim.
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a = FIN.x0 + ((FIN.xMax - FIN.x0) * i) / n;
      const b = FIN.x0 + ((FIN.xMax - FIN.x0) * (i + 1)) / n;
      const zin = a < HULL.xStern && b < HULL.xStern ? 0 : Math.max(0, Math.max(hullW(a), hullW(b), hullW((a + b) / 2)) - 0.55);
      const zout = Math.min(finOuterZ(a), finOuterZ(b)) - 0.45;
      if (zout - zin < 0.6) continue;
      floors.push({ minX: a, maxX: b, minZ: s < 0 ? -zout : zin, maxZ: s < 0 ? -zin : zout, y: FIN_Y });
    }
  }
  return floors;
}

/* ------------------------------------------------------------------------------------------ the restaurant tiers */

function t1Openings(i: number, len: number): SegmentOpening[] {
  const n = PLAN.t1.segments;
  if (i === n - 1) return [{ at: len / 2, width: 2.1, bottom: 0, top: 3.5, kind: 'door', arched: true }]; // front
  if (i === 0 || i === n - 2) return []; // portholes beside the main door
  if (i === n / 2 - 1) return [{ at: len / 2, width: 1.6, bottom: 0, top: 3.0, kind: 'door', arched: true }]; // back
  if (i === Math.round(n / 4) - 1) return [{ at: len / 2, width: 1.6, bottom: 0, top: 3.0, kind: 'door', arched: true }]; // starboard
  if (len < 2.2) return [];
  return [{ at: len / 2, width: Math.min(1.5, len - 1), bottom: 1.15, top: 3.75, kind: 'arch' }];
}

/**
 * Corner posts: thick walls built segment by segment leave a wedge-shaped slit at every convex corner (wider the
 * sharper the turn: invisible on the 26-gon, a visible gap on the octagon and the rectangle). One post per vertex
 * closes it, two-tone like the walls.
 */
function cornerPosts(pb: PartBuilder, b: GeometryBatch, plan: Plan, cx: number, cz: number, y0: number, h: number, size: number, color: ColorSpec): void {
  for (const [x, z] of plan) pb.box(b, [x, y0 + h / 2, z], [size, h, size], color, [0, Math.atan2(x - cx, z - cz), 0]);
}

/** Anime X lattice: dark boards over the pale gap colour (on low quality a plain dark band). */
const latticeColors = (low: boolean) => ({ boardColor: low ? C.lattice : C.latticeGap, crossColor: C.lattice, railColor: C.lattice, crosses: !low });

/** Round porthole with a thick yellow rim on a wall whose outward normal is (sin θ, 0, cos θ). */
function porthole(pb: PartBuilder, b: GeometryBatch, at: XYZ, theta: number, r: number): void {
  pb.torus(b, at, r, r * 0.22, C.frame, { segments: 18, rot: [0, theta, 0] });
  pb.sphere(b, at, [r * 0.95, r * 0.95, 0.05], C.glass, 14, [0, theta, 0]);
}

function buildTiers(ctx: BuildContext, pb: PartBuilder, b: Batches, detail: GeometryBatch): ColliderSet {
  const low = ctx.level === 'low';
  const walls: WallBox[] = [];
  const floors: FloorRect[] = [];
  const p1 = t1Plan();
  const p2 = t2Plan();
  const p3 = t3Plan();
  const { cx, cz } = PLAN.t1;
  // Anime stills: yellow frames with leaded diamond panes; doors are red-orange leaves with a porthole.
  const glassFrame = { frameColor: C.frame, glassColor: C.glass, glazing: 'diamond' as const, detail: !low, doorLeaf: { color: C.door, side: 1 as const, porthole: C.glass } };

  // ---- T1: oval dining hall walls (mint outside, cream + wood wainscot inside).
  const t1Color = twoTone(cx, cz, [C.wall, C.wallLow, DECK_Y + 0.55], [C.wallIn, C.wainscot, DECK_Y + 1.05]);
  for (let i = 0; i < p1.length; i++) {
    const a = p1[i];
    const c = p1[(i + 1) % p1.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    walls.push(...segmentWall(pb, b, { a, b: c, y0: DECK_Y, height: T1_TOP - DECK_Y, thickness: 0.3, color: t1Color, ...glassFrame, openings: t1Openings(i, len) }));
    // White fascia under the terrace, slightly proud of the wall, carried by white corbels (episode 21).
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    pb.box(b.solid, [(a[0] + c[0]) / 2, T1_TOP - 0.2, (a[1] + c[1]) / 2], [len + 0.1, 0.4, 0.62], C.trim, [0, yaw, 0]);
    if (!low) {
      const nx = (a[0] - cx) / PLAN.t1.rx;
      const nz = (a[1] - cz) / PLAN.t1.rz;
      const l = Math.hypot(nx, nz);
      pb.box(b.solid, [a[0] + (nx / l) * 0.3, T1_TOP - 0.75, a[1] + (nz / l) * 0.3], [0.22, 0.7, 0.3], C.trim, [0, Math.atan2(nx, nz), 0]);
    }
  }
  // Main entrance (bow face): thick yellow arch with the name band, a yellow-rimmed porthole each side, a wooden step.
  {
    const x = cx + PLAN.t1.rx + 0.22;
    for (const z of [-1.27, 1.27]) pb.boxMinMax(b.solid, [x - 0.2, DECK_Y, z - 0.2], [x + 0.12, DECK_Y + 2.45, z + 0.2], C.frame);
    pb.torus(b.solid, [x - 0.04, DECK_Y + 2.45, 0], 1.27, 0.21, C.frame, { segments: 20, arc: Math.PI, rot: [0, Math.PI / 2, 0], scale: [1, 1, 1.6] });
    pb.boxMinMax(b.solid, [x - 0.1, DECK_Y, -1.4], [x + 0.85, DECK_Y + 0.12, 1.4], C.woodLight);
    for (const i of [0, PLAN.t1.segments - 2]) {
      const m0 = p1[i];
      const m1 = p1[i + 1];
      const mx = (m0[0] + m1[0]) / 2;
      const mz = (m0[1] + m1[1]) / 2;
      const nx = (mx - cx) / PLAN.t1.rx ** 2;
      const nz = (mz - cz) / PLAN.t1.rz ** 2;
      const l = Math.hypot(nx, nz);
      porthole(pb, b.solid, [mx + (nx / l) * 0.17, DECK_Y + 2.0, mz + (nz / l) * 0.17], Math.atan2(nx, nz), 0.42);
    }
  }
  cornerPosts(pb, b.solid, p1, cx, cz, DECK_Y, T1_TOP - DECK_Y - 0.4, 0.34, t1Color);
  // T1 roof = terrace ring (around T2) + ceiling of the hall (with the stairwell).
  pb.custom(b.solid, flatShape(ctx.tracker, p1, [p2], T1_TOP, 'up'), [0, 0, 0], C.deck);
  // Terrace balustrade, open where the outer stairs arrive (−z side, x ≈ −5.8).
  const gapIdx = p1.findIndex((p, i) => {
    const q = p1[(i + 1) % p1.length];
    const mx = (p[0] + q[0]) / 2;
    return mx > -7.6 && mx < -4.4 && (p[1] + q[1]) / 2 < 0;
  });
  walls.push(...latticeBand(pb, b.solid, { points: p1, closed: true, gaps: [gapIdx], y: T1_TOP, height: 0.95, panel: 0.9, ...latticeColors(low), collide: true }));

  // ---- T2: octagonal kitchen (canon: middle level), sign band on the bow face.
  const t2Color = twoTone(PLAN.t2.cx, PLAN.t2.cz, [C.wall, C.wallLow, T1_TOP + 0.5], [C.kitchenIn, C.kitchenLow, T1_TOP + 1.0]);
  const t2Openings: SegmentOpening[][] = p2.map((a, i) => {
    const c = p2[(i + 1) % p2.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    // Bow face: two windows and the kitchen door to the terrace (below the name band), its leaf open outwards.
    if (i === 0) return [...[0.24, 0.76].map((f) => ({ at: len * f, width: 1.1, bottom: 0.9, top: 2.4, kind: 'arch' as const })), { at: len / 2, width: 1.7, bottom: 0, top: 2.2, kind: 'door' as const }];
    if (i === 6) return [{ at: 2, width: 1.1, bottom: 0.9, top: 2.4, kind: 'arch' as const }, { at: len / 2, width: 1.5, bottom: 0, top: 2.7, kind: 'door' as const, arched: true }, { at: len - 2, width: 1.1, bottom: 0.9, top: 2.4, kind: 'arch' as const }];
    if (i === 2) return [0.2, 0.5, 0.8].map((f) => ({ at: len * f, width: 1.1, bottom: 0.9, top: 2.4, kind: 'arch' as const }));
    if (i === 4) return [];
    return [{ at: len / 2, width: 0.9, bottom: 1.0, top: 2.3, kind: 'arch' as const }];
  });
  for (let i = 0; i < p2.length; i++) {
    const a = p2[i];
    const c = p2[(i + 1) % p2.length];
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]);
    const yaw = Math.atan2(-(c[1] - a[1]), c[0] - a[0]);
    const leaf = i === 0 ? { doorLeaf: { ...glassFrame.doorLeaf, side: -1 as const } } : {};
    walls.push(...segmentWall(pb, b, { a, b: c, y0: T1_TOP, height: T2_TOP - T1_TOP, thickness: 0.3, color: t2Color, ...glassFrame, ...leaf, openings: t2Openings[i] }));
    pb.box(b.solid, [(a[0] + c[0]) / 2, T2_TOP - 1.0, (a[1] + c[1]) / 2], [len + 0.12, 0.62, 0.42], C.trim, [0, yaw, 0]);
  }
  cornerPosts(pb, b.solid, p2, PLAN.t2.cx, PLAN.t2.cz, T1_TOP, T2_TOP - T1_TOP - 0.05, 0.4, t2Color);
  latticeBand(pb, b.solid, { points: p2, closed: true, y: T2_TOP - 0.68, height: 0.62, panel: 0.75, ...latticeColors(low), collide: false, thickness: 0.4 });
  // T2 roof: upper terrace ring around T3; its balustrade opens where the upper stairs arrive (+z face).
  pb.custom(b.solid, flatShape(ctx.tracker, p2, [p3], T2_TOP, 'up'), [0, 0, 0], C.deck);
  const t2Rail = openLoop(p2, 2, [0.95, PLAN.t2.cz + PLAN.t2.hz], [-1.05, PLAN.t2.cz + PLAN.t2.hz]);
  walls.push(...latticeBand(pb, b.solid, { points: t2Rail, y: T2_TOP, height: 0.9, panel: 0.8, ...latticeColors(low), collide: true }));

  // ---- T3: the cooks' quarters, hip roof with a white lantern top and a small chimney.
  const t3Color = twoTone(PLAN.t3.cx, PLAN.t3.cz, [C.wall, C.wallLow, T2_TOP + 0.4], [C.quartersIn, C.wood, T2_TOP + 0.9]);
  const t3Openings: SegmentOpening[][] = [
    [{ at: PLAN.t3.hz, width: 1.3, bottom: 0, top: 2.45, kind: 'door', arched: true }],
    [1.8, 5.4].map((at) => ({ at, width: 0.9, bottom: 1.0, top: 2.2, kind: 'arch' as const })),
    [{ at: PLAN.t3.hz, width: 1.0, bottom: 1.0, top: 2.2, kind: 'arch' }],
    [1.8, 5.4].map((at) => ({ at, width: 0.9, bottom: 1.0, top: 2.2, kind: 'arch' as const })),
  ];
  const t3Faces = [[0, 1], [2, 3], [4, 5], [6, 7]] as const;
  t3Faces.forEach(([i0], f) => {
    const a = p3[i0];
    const c = p3[(i0 + 2) % p3.length];
    walls.push(...segmentWall(pb, b, { a, b: c, y0: T2_TOP, height: T3_TOP - T2_TOP, thickness: 0.28, color: t3Color, ...glassFrame, openings: t3Openings[f] }));
  });
  cornerPosts(pb, b.solid, [p3[1], p3[3], p3[5], p3[7]], PLAN.t3.cx, PLAN.t3.cz, T2_TOP, T3_TOP - T2_TOP, 0.42, t3Color);
  hipRoof(pb, b.solid, { cx: PLAN.t3.cx, cz: PLAN.t3.cz, hx: PLAN.t3.hx, hz: PLAN.t3.hz, y: T3_TOP, rise: 2.3, topRatio: 0.42, overhang: 0.5, color: C.roof, topColor: C.roofTop });
  pb.box(b.solid, [PLAN.t3.cx + 1.2, T3_TOP + 2.0, -1.4], [0.7, 1.2, 0.7], C.chimney);
  pb.box(b.solid, [PLAN.t3.cx + 1.2, T3_TOP + 2.65, -1.4], [0.85, 0.15, 0.85], C.trim);
  // Scalloped yellow/white trim under the eaves and a red/white striped arch over the top-house door (episodes 25, 30).
  {
    const { hx, hz } = PLAN.t3;
    const fx = PLAN.t3.cx + hx + 0.16;
    if (!low) for (let k = -6; k <= 6; k++) pb.cylinder(detail, [fx + 0.06, T3_TOP - 0.12, (k * hz) / 6.6], 0.27, 0.05, k % 2 ? C.trim : C.frame, { segments: 10, rot: [0, 0, Math.PI / 2], arc: { start: Math.PI, length: Math.PI } });
    const stripe = (p: Vector3): Color => {
      const a = Math.atan2(p.y - (T2_TOP + 1.8), p.z - PLAN.t3.cz);
      return tmp.set(Math.floor((a / Math.PI) * 9) % 2 === 0 ? C.flag : C.trim);
    };
    pb.torus(b.solid, [fx, T2_TOP + 1.8, PLAN.t3.cz], 0.84, 0.2, stripe, { segments: 24, arc: Math.PI, rot: [0, Math.PI / 2, 0] });
  }

  // ---- Stairs: deck → T1 terrace (outside, −z), T1 → T2 terrace (outside, +z).
  const s1 = stairs(pb, b.solid, { axis: 'x', uBottom: 1.5, uTop: -5, c0: -11.6, c1: -10.45, yBottom: DECK_Y, yTop: T1_TOP, steps: 15, color: C.stairTread, stringerColor: C.lattice, sides: true });
  floors.push(s1.floor);
  walls.push(...s1.walls);
  floors.push(slab(pb, b.solid, { minX: -6.6, maxX: -5, minZ: -11.6, maxZ: -9.3, y: T1_TOP, thickness: 0.3, color: C.deck })!);
  walls.push(...latticeBand(pb, b.solid, { points: [[-5, -11.55], [-6.55, -11.55], [-6.55, -10.1]], y: T1_TOP, height: 0.95, panel: 0.8, ...latticeColors(low), collide: true }));
  pb.box(b.solid, [-5.8, (DECK_Y + T1_TOP) / 2, -11.5], [0.3, T1_TOP - DECK_Y, 0.3], C.lattice);

  const s2 = stairs(pb, b.solid, { axis: 'x', uBottom: -7, uTop: -1, c0: 6.4, c1: 7.6, yBottom: T1_TOP, yTop: T2_TOP, steps: 13, color: C.stairTread, stringerColor: C.lattice, sides: true });
  floors.push(s2.floor);
  walls.push(...s2.walls);
  floors.push(slab(pb, b.solid, { minX: -1, maxX: 0.95, minZ: 5.3, maxZ: 7.6, y: T2_TOP, thickness: 0.3, color: C.deck })!);
  walls.push(...latticeBand(pb, b.solid, { points: [[-1, 7.55], [0.9, 7.55], [0.9, 6.1]], y: T2_TOP, height: 0.9, panel: 0.8, ...latticeColors(low), collide: true }));

  // Stairwell edges between the hall ceiling and the kitchen floor (no see-through slit around the hole).
  {
    const h = PLAN.hallStairs;
    const y0 = T1_TOP - 0.36;
    pb.boxMinMax(b.solid, [h.minX - 0.04, y0, h.minZ - 0.04], [h.maxX + 0.04, T1_TOP + 0.01, h.minZ], C.stairBlue);
    pb.boxMinMax(b.solid, [h.minX - 0.04, y0, h.maxZ], [h.maxX + 0.04, T1_TOP + 0.01, h.maxZ + 0.04], C.stairBlue);
    pb.boxMinMax(b.solid, [h.minX - 0.04, y0, h.minZ], [h.minX, T1_TOP + 0.01, h.maxZ], C.stairBlue);
    pb.boxMinMax(b.solid, [h.maxX, y0, h.minZ], [h.maxX + 0.04, T1_TOP + 0.01, h.maxZ], C.stairBlue);
  }

  // ---- Walkable floors: T1 roof (terrace + kitchen floor, minus the hall stairwell), T2 roof (+ quarters floor).
  floors.push(...planFloors(p1, T1_TOP, { slices: 34, inset: 0.35, holes: [PLAN.hallStairs] }));
  floors.push(...planFloors(p2, T2_TOP, { slices: 18, inset: 0.3 }));
  return { floors, walls };
}

function buildMasts(ctx: BuildContext, pb: PartBuilder, solid: GeometryBatch, cloth: GeometryBatch, detail: GeometryBatch): WallBox[] {
  const low = ctx.level === 'low';
  const walls: WallBox[] = [];
  const sailY = linear(C.sailY);
  const sailW = linear(C.sailW);
  const stripes = (u: number): [number, number, number] => {
    const c = Math.floor(u * 9) % 2 === 0 ? sailY : sailW;
    return [c.r, c.g, c.b];
  };
  // Anime proportions: masts only a few metres above the top house; two yards each with short, wide striped sails.
  const masts = [
    { x: 7.6, base: T1_TOP, top: T1_TOP + 14, sails: [{ y: T1_TOP + 8.2, w: 12, h: 3.6 }, { y: T1_TOP + 12.0, w: 9.5, h: 2.8 }] },
    { x: -14.2, base: T1_TOP, top: T1_TOP + 13, sails: [{ y: T1_TOP + 7.6, w: 11, h: 3.4 }, { y: T1_TOP + 11.2, w: 8.5, h: 2.6 }] },
  ];
  for (const m of masts) {
    const h = m.top - m.base;
    pb.cylinder(solid, [m.x, m.base + h / 2, 0], 0.4, h, C.mast, { segments: 12, taper: 0.7 });
    for (let y = m.base + 1.0; y < m.top - 1; y += 1.25) pb.cylinder(solid, [m.x, y, 0], 0.44, 0.22, C.mastBand, { segments: 12 });
    // Mushroom crow's nest (green cap over a red collar) and a red flag on top.
    const nest = m.top - 1.6;
    pb.cylinder(solid, [m.x, nest, 0], 1.05, 0.5, C.mast, { segments: 16, taper: 0.55 });
    pb.cylinder(solid, [m.x, nest - 0.35, 0], 0.62, 0.22, C.flag, { segments: 14 });
    pb.box(solid, [m.x - 0.9, m.top + 0.35, 0], [1.6, 0.9, 0.06], C.flag);
    pb.box(solid, [m.x - 0.9, m.top + 0.35, 0], [1.62, 0.18, 0.08], C.flagStripe);
    for (const s of m.sails) {
      // Yard + billowed sail (bulging towards the bow: wind from astern).
      pb.cylinder(solid, [m.x + 0.4, s.y, 0], 0.13, s.w + 0.8, C.wood, { segments: 8, rot: [Math.PI / 2, 0, 0] });
      const geo = sailGeometry(ctx.tracker, s.w, s.h, s.h * 0.35, low ? 6 : 12, low ? 3 : 6, stripes);
      pb.custom(cloth, geo, [m.x + 0.55, s.y - 0.1, 0], SOURCE_COLORS, [0, Math.PI / 2, 0]);
    }
    // Ratlines from the mast down to the terrace edge (port and starboard).
    const edgeZ = PLAN.t1.rz * Math.sqrt(Math.max(0, 1 - ((m.x - PLAN.t1.cx) / PLAN.t1.rx) ** 2)) - 0.4;
    for (const s of [-1, 1]) ratlines(pb, low ? solid : detail, [m.x, m.top - 3, s * 0.3], [m.x - 0.8, m.base + 0.3, s * edgeZ], 1.6, 0.55, !low);
    walls.push({ minX: m.x - 0.45, maxX: m.x + 0.45, minY: m.base, maxY: m.top, minZ: -0.45, maxZ: 0.45 });
  }
  // Red/white pennant line from the fore mast down to the head collar (episodes 21, 29).
  if (!low) {
    const A: XYZ = [masts[0].x, masts[0].top - 0.4, 0];
    const B: XYZ = [HEAD.x0 + 0.3, DECK_Y + 3.2, 0];
    strut(pb, detail, A, B, 0.025, C.ratline, 3);
    const n = 14;
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const at: XYZ = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t - 0.28, 0];
      pb.box(detail, at, [0.34, 0.5, 0.03], k % 2 ? C.flag : C.flagStripe, [0, 0, 0.6]);
    }
  }
  return walls;
}

function buildProps(ctx: BuildContext, pb: PartBuilder, glow: GeometryBatch, detail: GeometryBatch): WallBox[] {
  const walls: WallBox[] = [];
  const rnd = ctx.random;
  // Barrels and crates on the stern deck (seeded layout, never on the walkway centre line).
  for (let i = 0; i < 8; i++) {
    const x = -24 + rnd() * 4.5;
    const z = (rnd() > 0.5 ? 1 : -1) * (2.2 + rnd() * 3.2);
    if (rnd() > 0.4) {
      pb.cylinder(detail, [x, DECK_Y + 0.5, z], 0.42, 1, '#9a5a2e', { segments: 10, taper: 0.9 });
      pb.cylinder(detail, [x, DECK_Y + 0.55, z], 0.44, 0.08, C.iron, { segments: 10 });
    } else {
      const s = 0.7 + rnd() * 0.4;
      pb.box(detail, [x, DECK_Y + s / 2, z], [s, s, s], '#b8924f', [0, rnd() * 1.2, 0]);
    }
    walls.push({ minX: x - 0.55, maxX: x + 0.55, minY: DECK_Y, maxY: DECK_Y + 1.1, minZ: z - 0.55, maxZ: z + 0.55 });
  }
  // Barrels with a white rope band and crates by the front door (anime still, episode 21).
  for (const [x, z] of [[13.4, -3.4], [13.4, 3.6]] as const) {
    pb.cylinder(detail, [x, DECK_Y + 0.5, z], 0.42, 1, '#b07a45', { segments: 12, taper: 0.9 });
    pb.cylinder(detail, [x, DECK_Y + 0.55, z], 0.445, 0.16, '#f4efe2', { segments: 12 });
    walls.push({ minX: x - 0.5, maxX: x + 0.5, minY: DECK_Y, maxY: DECK_Y + 1.1, minZ: z - 0.5, maxZ: z + 0.5 });
  }
  pb.box(detail, [12.9, DECK_Y + 0.35, -4.4], [0.8, 0.7, 0.8], '#d8b77c', [0, 0.3, 0]);
  walls.push({ minX: 12.4, maxX: 13.4, minY: DECK_Y, maxY: DECK_Y + 0.8, minZ: -4.9, maxZ: -3.9 });
  // Lanterns on the terrace balustrade and by the front door.
  for (const [x, z] of [[11.2, -2.6], [11.2, 2.6]] as const) {
    pb.cylinder(detail, [x, DECK_Y + 1.8, z], 0.05, 1.6, C.iron, { segments: 4 });
    pb.sphere(glow, [x, DECK_Y + 2.7, z], 0.24, C.glassWarm, 10);
  }
  for (const a of [0.6, 2.5, 3.8, 5.7]) {
    const x = PLAN.t1.cx + Math.cos(a) * (PLAN.t1.rx - 0.3);
    const z = PLAN.t1.cz + Math.sin(a) * (PLAN.t1.rz - 0.3);
    pb.cylinder(detail, [x, T1_TOP + 1.4, z], 0.05, 1.0, C.iron, { segments: 4 });
    pb.sphere(glow, [x, T1_TOP + 2.0, z], 0.2, C.glassWarm, 8);
  }
  return walls;
}

function canvasQuad(ctx: BuildContext, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, size: [number, number], at: XYZ, rotY: number, name: string): Object3D {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!, w, h);
  const tex = ctx.tracker.track(new CanvasTexture(canvas));
  tex.colorSpace = SRGBColorSpace; // canvas pixels are sRGB: without this they render washed out
  tex.anisotropy = 4;
  const geo = ctx.tracker.track(new PlaneGeometry(size[0], size[1]));
  // Signs keep their painted colours (no tone mapping), like the rest of the cel-shaded palette reads.
  const mat = ctx.tracker.track(new MeshBasicMaterial({ map: tex, fog: true, toneMapped: false }));
  const mesh = new Mesh(geo, mat);
  mesh.position.set(...at);
  mesh.rotation.y = rotY;
  mesh.name = name;
  return mesh;
}

function signs(ctx: BuildContext): Object3D[] {
  const ring = (g: CanvasRenderingContext2D, x: number, y: number, r: number) => {
    for (let k = 0; k < 8; k++) {
      g.beginPath();
      g.moveTo(x, y);
      g.arc(x, y, r, (k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2);
      g.fillStyle = k % 2 ? '#ffffff' : '#d9452b';
      g.fill();
    }
    g.beginPath();
    g.arc(x, y, r * 0.55, 0, Math.PI * 2);
    g.fillStyle = '#f4efe2';
    g.fill();
  };
  const name = canvasQuad(
    ctx,
    (g, w, h) => {
      g.fillStyle = '#f4efe2';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#6a2c22';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 10, w, 10);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      // Anime stills: light-blue capitals with a dark outline on the white band.
      g.font = '800 108px Cinzel, Georgia, "Times New Roman", serif';
      g.lineWidth = 9;
      g.strokeStyle = '#1f3550';
      g.strokeText(ctx.locationName.toUpperCase(), w / 2, h / 2 + 4, w - 260);
      g.fillStyle = C.signBlue;
      g.fillText(ctx.locationName.toUpperCase(), w / 2, h / 2 + 4, w - 260);
      ring(g, 70, h / 2, 46);
      ring(g, w - 70, h / 2, 46);
    },
    1024,
    160,
    [6.6, 1.03],
    [PLAN.t2.cx + PLAN.t2.hx + 0.23, T2_TOP - 1.0, 0],
    Math.PI / 2,
    'sign',
  );
  // Top-house gable plate (episodes 20-30: a white plate with the generic word, not a logo) and the name band on the
  // main entrance arch.
  const plate = (text: string, bg: string, fg: string, edge: string) => (g: CanvasRenderingContext2D, w: number, h: number) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = edge;
    g.lineWidth = 8;
    g.strokeRect(4, 4, w - 8, h - 8);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '700 74px Georgia, "Times New Roman", serif';
    g.fillStyle = fg;
    g.fillText(text, w / 2, h / 2 + 4, w - 40);
  };
  const restaurant = canvasQuad(ctx, plate('RESTAURANT', '#d9f0e4', '#4a6a5e', '#f0c44a'), 512, 112, [2.9, 0.63], [PLAN.t3.cx + PLAN.t3.hx + 0.17, T3_TOP - 0.62, 0], Math.PI / 2, 'sign:restaurant');
  const doorBand = canvasQuad(ctx, plate(ctx.locationName.toUpperCase(), '#f6efdc', '#55708a', '#f0c44a'), 512, 96, [2.2, 0.41], [PLAN.t1.cx + PLAN.t1.rx + 0.58, DECK_Y + 3.62, 0], Math.PI / 2, 'sign:door');
  return [name, restaurant, doorBand];
}

/* ------------------------------------------------------------------------------------------ interiors (zone loaded) */

function interiorMeshes(ctx: BuildContext, name: string, b: Batches, extra: Object3D[] = []): Group {
  const group = new Group();
  group.name = `interior:${name}`;
  const solid = batchToMesh(b.solid, ctx.tracker, { name: `${name}:solid`, material: ctx.materials.toon, receiveShadow: false, inkMaterial: ctx.quality.outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 });
  const glow = batchToMesh(b.glow, ctx.tracker, { name: `${name}:glow`, material: ctx.materials.glow });
  if (solid) group.add(solid);
  if (glow) group.add(glow);
  if (extra.length) group.add(...extra);
  return group;
}

const insideEllipse = (x: number, z: number, margin: number) =>
  ((x - PLAN.t1.cx) / (PLAN.t1.rx - margin)) ** 2 + ((z - PLAN.t1.cz) / (PLAN.t1.rz - margin)) ** 2 <= 1;

/** Local frame on a wall: `at(u, y, w)` = u along the wall, w out of the wall into the room; `yaw` turns +z into the room. */
interface WallFrame {
  yaw: number;
  at: (u: number, y: number, w: number) => XYZ;
}
function wallFrame(x: number, z: number, nx: number, nz: number): WallFrame {
  return { yaw: Math.atan2(nx, nz), at: (u, y, w) => [x + nz * u + nx * w, y, z - nx * u + nz * w] };
}
/** Inner-wall frame at vertex `i` of the T1 plan (the piers between two windows), pulled `inset` into the room. */
function t1Pier(p1: Plan, i: number, inset: number): WallFrame {
  const { cx, cz, rx, rz } = PLAN.t1;
  const [x, z] = p1[i];
  let nx = -(x - cx) / (rx * rx);
  let nz = -(z - cz) / (rz * rz);
  const l = Math.hypot(nx, nz);
  nx /= l;
  nz /= l;
  return wallFrame(x + nx * inset, z + nz * inset, nx, nz);
}
/** Vertices of the T1 plan next to a door (no decoration there). */
const DOOR_PIERS = new Set([25, 0, 12, 13, 6, 7]);

/** Brass wall sconce with a warm glass shade. */
function sconce(pb: PartBuilder, b: Batches, f: WallFrame, y: number): void {
  const rot: XYZ = [0, f.yaw, 0];
  pb.box(b.solid, f.at(0, y, 0.03), [0.2, 0.5, 0.06], C.brass, rot);
  pb.box(b.solid, f.at(0, y - 0.1, 0.16), [0.05, 0.05, 0.22], C.brass, rot);
  pb.cylinder(b.solid, f.at(0, y - 0.04, 0.27), 0.1, 0.06, C.brass, { segments: 8, taper: 1.3 });
  pb.sphere(b.glow, f.at(0, y + 0.08, 0.27), [0.12, 0.17, 0.12], C.glassWarm, 8);
}

/** Wall picture (frame + flat canvas with a sun disc and a wave strip), no text. */
function framedPicture(pb: PartBuilder, b: Batches, f: WallFrame, y: number, canvas: string, accent: string): void {
  const rot: XYZ = [0, f.yaw, 0];
  pb.box(b.solid, f.at(0, y, 0.03), [1.0, 0.78, 0.05], C.wood, rot);
  pb.box(b.solid, f.at(0, y, 0.06), [0.84, 0.62, 0.02], canvas, rot);
  pb.cylinder(b.solid, f.at(-0.18, y + 0.1, 0.075), 0.13, 0.02, accent, { segments: 10, rot: [Math.PI / 2, f.yaw, 0] });
  pb.box(b.solid, f.at(0, y - 0.22, 0.075), [0.84, 0.16, 0.012], C.trim, rot);
}

/** Potted floor plant (pot, stem, two foliage blobs). */
function pottedPlant(pb: PartBuilder, b: GeometryBatch, x: number, y: number, z: number, scale = 1): void {
  pb.cylinder(b, [x, y + 0.22 * scale, z], 0.28 * scale, 0.44 * scale, C.terracotta, { segments: 10, taper: 1.25 });
  pb.cylinder(b, [x, y + 0.7 * scale, z], 0.04 * scale, 0.6 * scale, C.woodDark, { segments: 5 });
  pb.sphere(b, [x, y + 1.2 * scale, z], [0.42 * scale, 0.5 * scale, 0.42 * scale], C.plant, 9);
  pb.sphere(b, [x + 0.12 * scale, y + 1.65 * scale, z - 0.06 * scale], [0.28 * scale, 0.32 * scale, 0.28 * scale], C.plantDark, 8);
}

function bottle(pb: PartBuilder, b: GeometryBatch, x: number, y: number, z: number, color: string): void {
  pb.cylinder(b, [x, y + 0.14, z], 0.065, 0.28, color, { segments: 6 });
  pb.cylinder(b, [x, y + 0.36, z], 0.028, 0.16, color, { segments: 5 });
  pb.cylinder(b, [x, y + 0.45, z], 0.032, 0.03, C.brass, { segments: 5 });
}

function buildHall(ctx: BuildContext): ZoneBuild {
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const b: Batches = { solid: new GeometryBatch(), glow: new GeometryBatch() };
  const walls: WallBox[] = [];
  const floors: FloorRect[] = [];
  const p1 = t1Plan();
  // Wooden floor with plank seams, cream ceiling (stairwell left open) with beams.
  pb.custom(b.solid, flatShape(ctx.tracker, p1, [], DECK_Y + 0.02, 'up'), [0, 0, 0], C.floorHall);
  if (!low) {
    for (let x = PLAN.t1.cx - PLAN.t1.rx + 0.9; x < PLAN.t1.cx + PLAN.t1.rx - 0.5; x += 0.9) {
      const span = planHalfZ(p1, x);
      if (span) pb.box(b.solid, [x, DECK_Y + 0.03, (span[0] + span[1]) / 2], [0.05, 0.01, span[1] - span[0] - 0.4], C.floorSeam);
    }
  }
  pb.custom(b.solid, flatShape(ctx.tracker, p1, [rectPlan(PLAN.hallStairs)], T1_TOP - 0.35, 'down'), [0, 0, 0], C.ceiling);
  // Faceted ceiling radiating from the brick column (episodes 21-23): seams from the stairwell to the oval wall.
  const sp = PLAN.spiral;
  for (let k = 0; k < (low ? 8 : 16); k++) {
    const a = (k / (low ? 8 : 16)) * Math.PI * 2 + 0.2;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    // Ray from the column centre to the T1 ellipse.
    const ox = sp.cx - PLAN.t1.cx;
    const oz = sp.cz - PLAN.t1.cz;
    const A = (dx / PLAN.t1.rx) ** 2 + (dz / PLAN.t1.rz) ** 2;
    const B = 2 * ((ox * dx) / PLAN.t1.rx ** 2 + (oz * dz) / PLAN.t1.rz ** 2);
    const Cq = (ox / PLAN.t1.rx) ** 2 + (oz / PLAN.t1.rz) ** 2 - 1;
    const tEnd = (-B + Math.sqrt(B * B - 4 * A * Cq)) / (2 * A) - 0.4;
    const tStart = 3.6;
    if (tEnd <= tStart) continue;
    const tm = (tStart + tEnd) / 2;
    pb.box(b.solid, [sp.cx + dx * tm, T1_TOP - 0.4, sp.cz + dz * tm], [tEnd - tStart, 0.1, 0.14], C.pilaster, [0, -a, 0]);
  }

  // Tables in rings around a central aisle (door → bar), avoiding the stairs.
  const tables: Placement[] = [];
  const chairs: Placement[] = [];
  for (const x of [-10.5, -7, -3.5, 0, 3.5, 7.5]) {
    for (const z of [-7, -3.6, 3.6, 7]) {
      const nearColumn = Math.hypot(x - PLAN.spiral.cx, z - PLAN.spiral.cz) < 4.6;
      if (nearColumn || !insideEllipse(x, z, 2.2)) continue;
      tables.push({ x, y: DECK_Y, z, yaw: 0 });
      chairs.push(...chairsAround(x, DECK_Y, z, 4, 0.95, Math.PI / 4));
      walls.push({ minX: x - 0.62, maxX: x + 0.62, minY: DECK_Y, maxY: DECK_Y + 1, minZ: z - 0.62, maxZ: z + 0.62 });
    }
  }
  // Wine cabinet on the back wall: tall cabinet with a mirror, three lit shelves of bottles, menu slate on top.
  pb.boxMinMax(b.solid, [-14.95, DECK_Y, -5.2], [-14.6, DECK_Y + 1.05, -2.8], C.wood);
  pb.boxMinMax(b.solid, [-14.95, DECK_Y + 1.05, -5.2], [-14.82, DECK_Y + 3.0, -2.8], C.wood);
  pb.boxMinMax(b.solid, [-14.82, DECK_Y + 1.2, -5.05], [-14.8, DECK_Y + 2.9, -2.95], C.mirror);
  pb.boxMinMax(b.solid, [-14.98, DECK_Y + 2.98, -5.3], [-14.5, DECK_Y + 3.08, -2.7], C.brass);
  const bottleColors = ['#4fa866', '#b8503a', '#e3b94f', '#4e86c4', '#d8e6e0', '#8a5a9a'];
  for (let s = 0; s < 3; s++) {
    const sy = DECK_Y + 1.3 + s * 0.6;
    pb.boxMinMax(b.solid, [-14.82, sy, -5.15], [-14.32, sy + 0.05, -2.85], C.wood);
    pb.boxMinMax(b.glow, [-14.8, sy - 0.02, -5.0], [-14.55, sy, -3.0], C.glassWarm);
    if (low && s !== 1) continue;
    for (let k = 0; k < 7; k++) bottle(pb, b.solid, -14.55, sy + 0.05, -4.85 + k * 0.32 + (s % 2) * 0.05, bottleColors[(k + s * 2) % bottleColors.length]);
  }
  // Menu slate above the shelves (cream "lines", no text).
  pb.boxMinMax(b.solid, [-14.95, DECK_Y + 3.12, -5.0], [-14.8, DECK_Y + 3.82, -3.0], C.wood);
  pb.boxMinMax(b.solid, [-14.8, DECK_Y + 3.18, -4.94], [-14.77, DECK_Y + 3.76, -3.06], C.slate);
  if (!low) {
    for (let k = 0; k < 4; k++) pb.boxMinMax(b.solid, [-14.77, DECK_Y + 3.6 - k * 0.12, -4.8], [-14.755, DECK_Y + 3.64 - k * 0.12, -4.8 + 1.5 - k * 0.22], C.trim);
    pb.boxMinMax(b.solid, [-14.77, DECK_Y + 3.24, -4.0], [-14.755, DECK_Y + 3.3, -3.2], C.gold);
  }
  walls.push({ minX: -15, maxX: -14.3, minY: DECK_Y, maxY: DECK_Y + 3.1, minZ: -5.3, maxZ: -2.7 });
  // Chandeliers (brass rings with warm bulbs).
  for (const x of [-10, -5.5, 7.6]) {
    pb.cylinder(b.solid, [x, T1_TOP - 0.85, 0], 0.025, 0.5, C.brass, { segments: 4 });
    pb.torus(b.solid, [x, T1_TOP - 1.1, 0], 0.6, 0.04, C.brass, { segments: 16, rot: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      pb.sphere(b.glow, [x + Math.cos(a) * 0.6, T1_TOP - 1.0, Math.sin(a) * 0.6], 0.09, C.glassWarm, 8);
    }
  }
  // Potted plants by the front door.
  for (const z of [-2.2, 2.2]) {
    pb.cylinder(b.solid, [10.6, DECK_Y + 0.35, z], 0.35, 0.7, '#b86b3c', { segments: 10, taper: 1.2 });
    pb.sphere(b.solid, [10.6, DECK_Y + 1.1, z], [0.55, 0.6, 0.55], C.plant, 10);
    walls.push({ minX: 10.2, maxX: 11, minY: DECK_Y, maxY: DECK_Y + 1.5, minZ: z - 0.4, maxZ: z + 0.4 });
  }

  // Host lectern near the front door: slanted desk, reservation book, small brass lamp.
  pb.boxMinMax(b.solid, [9.4, DECK_Y, -3.25], [10.0, DECK_Y + 0.95, -2.75], C.wood);
  pb.box(b.solid, [9.7, DECK_Y + 1.04, -3.0], [0.74, 0.05, 0.6], C.woodLight, [0, 0, 0.28]);
  pb.box(b.solid, [9.68, DECK_Y + 1.1, -3.0], [0.34, 0.03, 0.44], C.cloth, [0, 0, 0.28]);
  pb.boxMinMax(b.solid, [9.38, DECK_Y + 0.9, -3.28], [10.02, DECK_Y + 0.96, -2.72], C.brass);
  pb.cylinder(b.solid, [9.95, DECK_Y + 1.35, -3.15], 0.012, 0.4, C.brass, { segments: 4 });
  pb.sphere(b.glow, [9.95, DECK_Y + 1.6, -3.15], 0.09, C.bulb, 8);
  walls.push({ minX: 9.35, maxX: 10.05, minY: DECK_Y, maxY: DECK_Y + 1.3, minZ: -3.3, maxZ: -2.7 });

  // Yellow pilasters on the piers and mint curtains either side of each window (episodes 21-22, 30).
  for (let i = 0; i < p1.length; i++) {
    if (!DOOR_PIERS.has(i)) {
      const f = t1Pier(p1, i, 0.16);
      pb.box(b.solid, f.at(0, (DECK_Y + T1_TOP - 0.35) / 2, 0), [0.42, T1_TOP - 0.35 - DECK_Y, 0.08], C.pilaster, [0, f.yaw, 0]);
    }
    const q = p1[(i + 1) % p1.length];
    const len = Math.hypot(q[0] - p1[i][0], q[1] - p1[i][1]);
    if (t1Openings(i, len).some((o) => o.kind !== 'arch') || t1Openings(i, len).length === 0) continue;
    const mx = (p1[i][0] + q[0]) / 2;
    const mz = (p1[i][1] + q[1]) / 2;
    let nx = -(mx - PLAN.t1.cx) / PLAN.t1.rx ** 2;
    let nz = -(mz - PLAN.t1.cz) / PLAN.t1.rz ** 2;
    const l = Math.hypot(nx, nz);
    nx /= l;
    nz /= l;
    const f = wallFrame(mx + nx * 0.2, mz + nz * 0.2, nx, nz);
    for (const u of [-0.95, 0.95]) pb.box(b.solid, f.at(u, DECK_Y + 2.45, 0.05), [0.36, 3.0, 0.08], C.curtain, [0, f.yaw, 0]);
    if (!low) pb.box(b.solid, f.at(0, DECK_Y + 3.98, 0.05), [2.3, 0.07, 0.07], C.brass, [0, f.yaw, 0]);
  }

  // Wall sconces + framed pictures on the piers between the windows, a few potted plants at the foot of the bare ones.
  const picColors: Array<[string, string]> = [['#6fb7d9', '#fbe9a0'], ['#f2a54a', '#fff3d6'], ['#8fd1b0', '#f7d36a'], ['#e48b86', '#fff3d6']];
  for (let i = 0; i < p1.length; i++) {
    if (DOOR_PIERS.has(i)) continue;
    if (low && i % 2) continue;
    const f = t1Pier(p1, i, 0.19);
    if (i % 2 === 0) {
      sconce(pb, b, f, DECK_Y + 2.95);
      if (!low) framedPicture(pb, b, f, DECK_Y + 1.8, picColors[(i / 2) % picColors.length][0], picColors[(i / 2) % picColors.length][1]);
    } else {
      sconce(pb, b, f, DECK_Y + 2.45);
      if (!low && [3, 9, 15, 19, 23].includes(i)) {
        const q = t1Pier(p1, i, 0.65);
        const [px, , pz] = q.at(0, 0, 0);
        pottedPlant(pb, b.solid, px, DECK_Y, pz);
        walls.push({ minX: px - 0.35, maxX: px + 0.35, minY: DECK_Y, maxY: DECK_Y + 1.9, minZ: pz - 0.35, maxZ: pz + 0.35 });
      }
    }
  }

  // Brick column in the middle of the hall with the spiral stair to the kitchen (episodes 20-23).
  const brickTop = T1_TOP - 0.35;
  pb.cylinder(b.solid, [sp.cx, (DECK_Y + brickTop) / 2, sp.cz], sp.rColumn - 0.04, brickTop - DECK_Y, low ? C.brick : C.mortar, { segments: 16 });
  if (!low) {
    const rowH = 0.34;
    const per = 11;
    for (let row = 0; DECK_Y + (row + 1) * rowH <= brickTop + 0.01; row++) {
      for (let k = 0; k < per; k++) {
        const a = ((k + (row % 2) * 0.5) / per) * Math.PI * 2;
        const w = 2 * sp.rColumn * Math.sin(Math.PI / per) - 0.05;
        pb.box(b.solid, [sp.cx + Math.cos(a) * (sp.rColumn - 0.06), DECK_Y + row * rowH + rowH / 2, sp.cz + Math.sin(a) * (sp.rColumn - 0.06)], [0.14, rowH - 0.045, w], (row + k) % 3 === 0 ? C.brickDark : C.brick, [0, -a, 0]);
      }
    }
  }
  walls.push({ minX: sp.cx - 0.85, maxX: sp.cx + 0.85, minY: DECK_Y, maxY: T1_TOP, minZ: sp.cz - 0.85, maxZ: sp.cz + 0.85 });
  const spiral = spiralStairs(pb, b.solid, { cx: sp.cx, cz: sp.cz, rInner: sp.rColumn, rOuter: sp.rOuter, yBottom: DECK_Y, yTop: T1_TOP, steps: sp.steps, startAngle: 0, turns: 1, color: C.stairBlue, railColor: C.stairRail, openTop: 1, tag: 'hall' });
  floors.push(...spiral.floors);
  walls.push(...spiral.walls);
  // Landing at the top: the last tread continues onto the kitchen floor (+x).
  floors.push({ minX: sp.cx + sp.rColumn, maxX: sp.cx + sp.rOuter + 0.65, minZ: sp.cz - 0.95, maxZ: sp.cz + 0.12, y: T1_TOP, tag: 'hall' });
  pb.boxMinMax(b.solid, [sp.cx + sp.rColumn, T1_TOP - 0.2, sp.cz - 0.95], [sp.cx + sp.rOuter + 0.1, T1_TOP, sp.cz + 0.12], C.stairBlue);
  // Slender white pole beside the stair (episodes 22-23).
  const poleA = 2.3;
  const [px, pz] = [sp.cx + Math.cos(poleA) * (sp.rOuter + 0.25), sp.cz + Math.sin(poleA) * (sp.rOuter + 0.25)];
  pb.cylinder(b.solid, [px, (DECK_Y + T1_TOP) / 2, pz], 0.09, T1_TOP - DECK_Y, C.trim, { segments: 8 });
  walls.push({ minX: px - 0.12, maxX: px + 0.12, minY: DECK_Y, maxY: T1_TOP, minZ: pz - 0.12, maxZ: pz + 0.12 });

  // Round bar: a drum of vertical planks with an olive counter top around the column foot, on the side where the
  // stair already passes overhead; stools outside, bottles on top.
  const barR0 = sp.rOuter + 0.45;
  const barR1 = barR0 + 0.45;
  const barA0 = 2.7;
  const barA1 = 4.6;
  const segs = low ? 8 : 16;
  for (let k = 0; k < segs; k++) {
    const a = barA0 + ((barA1 - barA0) * (k + 0.5)) / segs;
    const w = 2 * barR1 * Math.sin((barA1 - barA0) / segs / 2) + 0.03;
    const rm = (barR0 + barR1) / 2;
    const x = sp.cx + Math.cos(a) * rm;
    const z = sp.cz + Math.sin(a) * rm;
    pb.box(b.solid, [x, DECK_Y + 0.53, z], [barR1 - barR0, 1.06, w], k % 2 ? C.wood : C.woodLight, [0, -a, 0]);
    pb.box(b.solid, [sp.cx + Math.cos(a) * (rm + 0.05), DECK_Y + 1.11, sp.cz + Math.sin(a) * (rm + 0.05)], [barR1 - barR0 + 0.25, 0.1, w + 0.02], C.barTop, [0, -a, 0]);
    walls.push({ minX: x - 0.4, maxX: x + 0.4, minY: DECK_Y, maxY: DECK_Y + 1.15, minZ: z - 0.4, maxZ: z + 0.4 });
    if (!low && k % 2 === 0) bottle(pb, b.solid, sp.cx + Math.cos(a) * (rm - 0.1), DECK_Y + 1.16, sp.cz + Math.sin(a) * (rm - 0.1), bottleColors[k % bottleColors.length]);
    if (k % 3 === 1) {
      const sx = sp.cx + Math.cos(a) * (barR1 + 0.55);
      const sz = sp.cz + Math.sin(a) * (barR1 + 0.55);
      pb.cylinder(b.solid, [sx, DECK_Y + 0.74, sz], 0.22, 0.09, C.chairBack, { segments: 10 });
      pb.cylinder(b.solid, [sx, DECK_Y + 0.36, sz], 0.04, 0.7, C.chairFrame, { segments: 5 });
      walls.push({ minX: sx - 0.25, maxX: sx + 0.25, minY: DECK_Y, maxY: DECK_Y + 0.8, minZ: sz - 0.25, maxZ: sz + 0.25 });
    }
  }

  const chairGeo = chairGeometry(pb, ctx.tracker, C.chairFrame, C.chairBack);
  const tableGeo = roundTableGeometry(pb, ctx.tracker, C.wood, C.cloth, 0.62);
  const group = interiorMeshes(ctx, 'hall', b, [instanced('chairs', chairGeo, ctx.materials.toon, chairs), instanced('tables', tableGeo, ctx.materials.toon, tables)]);
  return { object: group, colliders: { floors, walls } };
}

function buildKitchen(ctx: BuildContext): ZoneBuild {
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const b: Batches = { solid: new GeometryBatch(), glow: new GeometryBatch() };
  const walls: WallBox[] = [];
  const p2 = t2Plan();
  const y = T1_TOP;
  const hs = PLAN.hallStairs;
  // Plain floor under the whole octagon (no gap near the walls or the stairwell), checker tiles on top, clipped
  // around the stairwell.
  pb.custom(b.solid, flatShape(ctx.tracker, p2, [rectPlan(hs)], y + 0.005, 'up'), [0, 0, 0], C.tile);
  const step = low ? 1.6 : 0.8;
  for (let x = PLAN.t2.cx - PLAN.t2.hx; x < PLAN.t2.cx + PLAN.t2.hx; x += step) {
    for (let z = PLAN.t2.cz - PLAN.t2.hz; z < PLAN.t2.cz + PLAN.t2.hz; z += step) {
      const mx = x + step / 2;
      const mz = z + step / 2;
      const span = planHalfZ(p2, mx);
      if (!span || mz < span[0] + 0.2 || mz > span[1] - 0.2) continue;
      const odd = (Math.round(x / step) + Math.round(z / step)) % 2 !== 0;
      for (const r of subtractRect({ minX: x, maxX: x + step, minZ: z, maxZ: z + step }, hs)) {
        pb.boxMinMax(b.solid, [r.minX, y, r.minZ], [r.maxX, y + 0.03, r.maxZ], odd ? C.tile2 : C.tile);
      }
    }
  }
  pb.custom(b.solid, flatShape(ctx.tracker, p2, [], T2_TOP - 0.3, 'down'), [0, 0, 0], C.ceiling);
  // Stove range along the back face with flames and pots, steel hood above.
  pb.boxMinMax(b.solid, [-10.15, y, -3.2], [-9.1, y + 0.95, 3.2], C.stove);
  for (let i = 0; i < 6; i++) {
    const z = -2.7 + i * 1.08;
    pb.cylinder(b.glow, [-9.6, y + 0.98, z], 0.28, 0.04, C.flame, { segments: 10 });
    if (i % 2 === 0) {
      // Stock pot with lid, knob and two side handles.
      pb.cylinder(b.solid, [-9.6, y + 1.3, z], 0.36, 0.6, C.steel, { segments: 12 });
      pb.cylinder(b.solid, [-9.6, y + 1.12, z], 0.37, 0.05, C.iron, { segments: 12 });
      pb.cylinder(b.solid, [-9.6, y + 1.62, z], 0.38, 0.05, C.steel, { segments: 12 });
      pb.sphere(b.solid, [-9.6, y + 1.69, z], 0.05, C.brass, 6);
      if (!low) for (const s of [-1, 1]) pb.box(b.solid, [-9.6, y + 1.5, z + s * 0.41], [0.1, 0.04, 0.09], C.iron);
    } else {
      // Frying pan with a long handle pointing along the range (kept clear of the aisle).
      pb.cylinder(b.solid, [-9.6, y + 1.06, z], 0.42, 0.1, C.iron, { segments: 12 });
      pb.cylinder(b.solid, [-9.6, y + 1.1, z], 0.34, 0.03, C.stove, { segments: 12 });
      pb.box(b.solid, [-9.6, y + 1.08, z + 0.62], [0.07, 0.04, 0.4], C.woodDark);
    }
  }
  pb.boxMinMax(b.solid, [-10.2, y + 2.35, -3.4], [-8.8, y + 3.0, 3.4], C.steel);
  walls.push({ minX: -10.2, maxX: -9.05, minY: y, maxY: y + 1.2, minZ: -3.25, maxZ: 3.25 });
  // Range front: oven doors with handles, knobs; tiled backsplash, utensil rail, flue, warm light under the hood.
  for (const z of [-2.1, 0, 2.1]) {
    pb.boxMinMax(b.solid, [-9.12, y + 0.08, z - 0.45], [-9.08, y + 0.62, z + 0.45], C.steel);
    pb.boxMinMax(b.solid, [-9.1, y + 0.55, z - 0.35], [-9.04, y + 0.6, z + 0.35], C.brass);
  }
  for (let i = 0; i < 6; i++) pb.cylinder(b.solid, [-9.1, y + 0.8, -2.7 + i * 1.08], 0.045, 0.05, C.steel, { segments: 6, rot: [0, 0, Math.PI / 2] });
  pb.boxMinMax(b.solid, [-10.34, y + 0.95, -3.7], [-10.2, y + 2.35, 3.7], C.tile);
  pb.boxMinMax(b.glow, [-9.7, y + 2.32, -3.1], [-9.5, y + 2.35, 3.1], C.bulb);
  pb.boxMinMax(b.solid, [-9.85, y + 3.0, -0.45], [-9.25, y + 3.5, 0.45], C.steel);
  if (!low) {
    for (let k = 1; k < 4; k++) pb.boxMinMax(b.solid, [-10.2, y + 0.95 + k * 0.35, -3.7], [-10.19, y + 0.97 + k * 0.35, 3.7], C.tile2);
    pb.cylinder(b.solid, [-10.1, y + 1.95, 0], 0.02, 6.0, C.iron, { segments: 5, rot: [Math.PI / 2, 0, 0] });
    for (let k = 0; k < 10; k++) {
      const z = -2.7 + k * 0.6;
      pb.cylinder(b.solid, [-10.1, y + 1.7, z], 0.018, 0.45, k % 2 ? C.woodDark : C.iron, { segments: 5 });
      if (k % 3 === 0) pb.sphere(b.solid, [-10.1, y + 1.44, z], [0.07, 0.04, 0.07], C.steel, 7);
      else if (k % 3 === 1) pb.box(b.solid, [-10.1, y + 1.5, z], [0.015, 0.16, 0.11], C.steel);
      else pb.cylinder(b.solid, [-10.1, y + 1.46, z], 0.045, 0.18, C.steel, { segments: 6, taper: 0.4 });
    }
  }
  // Counter with sink along the −z face, island with a hanging pot rack, shelves along +z.
  pb.boxMinMax(b.solid, [-8.1, y, -5.75], [-4.5, y + 0.92, -4.95], C.wood);
  pb.boxMinMax(b.solid, [-8.15, y + 0.92, -5.8], [-4.45, y + 1.0, -4.9], C.steel);
  walls.push({ minX: -8.15, maxX: -4.45, minY: y, maxY: y + 1, minZ: -5.8, maxZ: -4.9 });
  // Sink basin + gooseneck tap, drawer fronts, dish rack with plates, bowl stack.
  pb.boxMinMax(b.solid, [-6.85, y + 1.0, -5.65], [-5.95, y + 1.012, -5.05], '#6e7f8a');
  pb.cylinder(b.solid, [-6.4, y + 1.2, -5.7], 0.03, 0.4, C.steel, { segments: 6 });
  pb.cylinder(b.solid, [-6.4, y + 1.4, -5.57], 0.03, 0.28, C.steel, { segments: 6, rot: [Math.PI / 2, 0, 0] });
  pb.box(b.solid, [-6.4, y + 1.1, -5.7], [0.2, 0.05, 0.05], C.brass);
  for (const x of [-7.6, -7.15]) {
    pb.cylinder(b.solid, [x, y + 1.06, -5.4], 0.2, 0.12, C.cloth, { segments: 10, taper: 1.5 });
    pb.cylinder(b.solid, [x, y + 1.17, -5.4], 0.19, 0.1, C.cloth, { segments: 10, taper: 1.5 });
  }
  if (!low) {
    for (let k = 0; k < 3; k++) {
      const x = -7.55 + k * 1.15;
      if (Math.abs(x + 6.4) < 0.6) continue;
      pb.boxMinMax(b.solid, [x - 0.45, y + 0.5, -4.96], [x + 0.45, y + 0.82, -4.93], C.woodLight);
      pb.sphere(b.solid, [x, y + 0.66, -4.9], 0.035, C.brass, 6);
    }
    pb.boxMinMax(b.solid, [-6.85, y + 0.12, -4.96], [-5.95, y + 0.82, -4.93], C.woodLight);
    pb.sphere(b.solid, [-6.4, y + 0.5, -4.9], 0.035, C.brass, 6);
    // Dish rack on the counter (wire frame, plates standing on edge).
    pb.boxMinMax(b.solid, [-5.55, y + 1.0, -5.62], [-4.6, y + 1.03, -5.2], C.steel);
    for (const z of [-5.6, -5.22]) pb.boxMinMax(b.solid, [-5.55, y + 1.03, z], [-4.6, y + 1.07, z + 0.02], C.steel);
    for (let k = 0; k < 6; k++) pb.cylinder(b.solid, [-5.45 + k * 0.15, y + 1.2, -5.41], 0.16, 0.025, C.cloth, { segments: 10, rot: [0, 0, Math.PI / 2] });
  }
  pb.boxMinMax(b.solid, [-6.9, y, -1.2], [-4.6, y + 0.9, 1.2], C.wood);
  pb.boxMinMax(b.solid, [-7.0, y + 0.9, -1.3], [-4.5, y + 1.0, 1.3], C.deck);
  pb.cylinder(b.solid, [-5.4, y + 1.35, 0.4], 0.45, 0.6, C.steel, { segments: 14 });
  pb.boxMinMax(b.solid, [-6.3, y + 1.0, -0.7], [-5.4, y + 1.06, -0.1], '#e0c08a');
  walls.push({ minX: -7.0, maxX: -4.5, minY: y, maxY: y + 1, minZ: -1.3, maxZ: 1.3 });
  // Island: butcher block with a cleaver, knives on the board, vegetables, a knife block, drawer fronts.
  pb.boxMinMax(b.solid, [-6.85, y + 1.0, 0.45], [-6.25, y + 1.2, 1.1], C.woodLight);
  pb.boxMinMax(b.solid, [-6.85, y + 1.1, 0.45], [-6.25, y + 1.115, 1.1], C.wood);
  pb.box(b.solid, [-6.55, y + 1.33, 0.78], [0.2, 0.15, 0.014], C.steel, [0, 0, 0.12]);
  pb.box(b.solid, [-6.55, y + 1.45, 0.78], [0.035, 0.14, 0.03], C.woodDark, [0, 0, 0.12]);
  for (let k = 0; k < 3; k++) {
    const z = -0.62 + k * 0.17;
    pb.box(b.solid, [-6.03, y + 1.075, z], [0.34, 0.014, 0.05 - k * 0.006], C.steel);
    pb.box(b.solid, [-5.76, y + 1.085, z], [0.14, 0.03, 0.03], C.woodDark);
  }
  pb.boxMinMax(b.solid, [-4.95, y + 1.0, -0.95], [-4.65, y + 1.3, -0.6], C.woodDark);
  if (!low) {
    for (let k = 0; k < 4; k++) pb.box(b.solid, [-4.85 + (k % 2) * 0.1, y + 1.32, -0.84 + (k >> 1) * 0.12], [0.03, 0.1, 0.03], k % 2 ? C.iron : C.woodLight);
    for (let k = 0; k < 3; k++) pb.cylinder(b.solid, [-6.1, y + 1.09, 0.45 + k * 0.1], 0.025, 0.22, '#e8892a', { segments: 6, taper: 0.5, rot: [0, 0, Math.PI / 2] });
    pb.sphere(b.solid, [-6.1, y + 1.12, 0.95], 0.11, C.plant, 8);
    pb.sphere(b.solid, [-5.85, y + 1.1, 0.75], 0.07, '#d9452b', 7);
    pb.sphere(b.solid, [-5.98, y + 1.09, 0.65], 0.06, '#d9452b', 7);
    for (let k = 0; k < 3; k++) pb.boxMinMax(b.solid, [-6.94, y + 0.25, -1.0 + k * 0.7], [-6.9, y + 0.8, -0.4 + k * 0.7], C.woodLight);
  }
  for (const [x0, x1] of [[-8.2, -3.8]] as const) {
    for (const yy of [y + 1.5, y + 2.2]) pb.boxMinMax(b.solid, [x0, yy, 5.25], [x1, yy + 0.06, 5.75], C.wood);
    for (let i = 0; i < 8; i++) pb.cylinder(b.solid, [x0 + 0.4 + i * 0.55, y + 1.72, 5.5], 0.15, 0.36, ['#d9c27a', '#b86b3c', C.steel][i % 3], { segments: 8 });
  }
  // Balustrade around the stairwell of the spiral stair, open where the top landing arrives (+x, z ≈ −0.95 … 0.12).
  const exit0 = PLAN.spiral.cz - 0.95;
  const exit1 = PLAN.spiral.cz + 0.12;
  const rails: Array<Array<[number, number]>> = [
    [[hs.maxX, exit1], [hs.maxX, hs.maxZ], [hs.minX, hs.maxZ], [hs.minX, hs.minZ], [hs.maxX, hs.minZ], [hs.maxX, exit0]],
  ];
  for (const pts of rails) {
    railing(pb, b.solid, { points: pts, y, height: 1.0, postSpacing: 0.9, color: C.stairRail });
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1];
      const [bx, bz] = pts[i];
      walls.push({ minX: Math.min(ax, bx) - 0.06, maxX: Math.max(ax, bx) + 0.06, minY: y, maxY: y + 1.0, minZ: Math.min(az, bz) - 0.06, maxZ: Math.max(az, bz) + 0.06 });
    }
  }
  // Copper pipes along the ceiling and steel flues down to the hoods (episodes 21, 25 and the kitchen frames).
  for (const z of [-4.2, 3.9]) {
    pb.cylinder(b.solid, [-3.2, T2_TOP - 0.55, z], 0.12, 12.4, C.copper, { segments: 8, rot: [0, 0, Math.PI / 2] });
    if (!low) for (const x of [-8.6, -4.2, 0.4]) pb.torus(b.solid, [x, T2_TOP - 0.55, z], 0.15, 0.05, C.brass, { segments: 8, rot: [0, Math.PI / 2, 0] });
  }
  pb.cylinder(b.solid, [-9.6, T2_TOP - 0.55, 0], 0.12, 7.6, C.copper, { segments: 8, rot: [Math.PI / 2, 0, 0] });
  // Pyramid steel hood over the island, with its flue to the roof.
  pb.squareFrustum(b.solid, [-5.75, T2_TOP - 1.45, 0], [1.4, 0.75, 1.5], C.steel, 0.35);
  pb.cylinder(b.solid, [-5.75, T2_TOP - 0.7, 0], 0.25, 0.9, C.steel, { segments: 10 });
  // Warm light: flat dome lamps on the ceiling + copper pendants over the counter.
  for (const [x, z] of [[-4, -3], [-4, 3], [0.5, -3], [0.5, 2.2], [-8, -3.6], [-8, 3.6]] as const) {
    pb.torus(b.solid, [x, T2_TOP - 0.34, z], 0.3, 0.03, C.brass, { segments: 12, rot: [Math.PI / 2, 0, 0] });
    pb.sphere(b.glow, [x, T2_TOP - 0.4, z], [0.28, 0.12, 0.28], C.glassWarm, 10);
  }
  for (const x of [-7.3, -6.2, -5.1]) {
    pb.cylinder(b.solid, [x, T2_TOP - 0.7, -4.5], 0.012, 0.6, C.iron, { segments: 4 });
    pb.cylinder(b.solid, [x, T2_TOP - 1.08, -4.5], 0.24, 0.2, C.terracotta, { segments: 10, taper: 0.35 });
    pb.sphere(b.glow, [x, T2_TOP - 1.2, -4.5], 0.09, C.bulb, 8);
  }
  // Crates, sacks and a barrel along the −z wall, clear of the stairwell exit and of the door to the terrace (+x).
  if (!low) {
    for (const x of [0.4, 1.4]) {
      const z = -5.1;
      pb.boxMinMax(b.solid, [x - 0.32, y, z - 0.3], [x + 0.32, y + 0.55, z + 0.3], C.wood);
      for (const dyy of [0.12, 0.42]) pb.boxMinMax(b.solid, [x - 0.33, y + dyy, z - 0.31], [x + 0.33, y + dyy + 0.07, z + 0.31], C.woodLight);
      walls.push({ minX: x - 0.36, maxX: x + 0.36, minY: y, maxY: y + 0.6, minZ: z - 0.34, maxZ: z + 0.34 });
    }
    pb.sphere(b.solid, [0.4, y + 0.72, -5.1], [0.3, 0.17, 0.26], C.tile, 8);
    pb.sphere(b.solid, [1.4, y + 0.68, -5.1], [0.26, 0.15, 0.24], C.woodLight, 8);
    pb.cylinder(b.solid, [-0.8, y + 0.4, 5.1], 0.3, 0.8, C.wood, { segments: 10, taper: 0.92 });
    pb.torus(b.solid, [-0.8, y + 0.55, 5.1], 0.31, 0.02, C.iron, { segments: 10, rot: [Math.PI / 2, 0, 0] });
    walls.push({ minX: -1.15, maxX: -0.45, minY: y, maxY: y + 0.8, minZ: 4.75, maxZ: 5.45 });
  }
  return { object: interiorMeshes(ctx, 'kitchen', b), colliders: { floors: [], walls } };
}

function buildQuarters(ctx: BuildContext): ZoneBuild {
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const b: Batches = { solid: new GeometryBatch(), glow: new GeometryBatch() };
  const walls: WallBox[] = [];
  const y = T2_TOP;
  const { cx, hx, hz } = PLAN.t3;
  const x0 = cx - hx; // back (−x) wall
  pb.boxMinMax(b.solid, [cx - hx + 0.15, y, -hz + 0.15], [cx + hx - 0.15, y + 0.03, hz - 0.15], C.floorHall);
  pb.custom(b.solid, flatShape(ctx.tracker, t3Plan(), [], T3_TOP - 0.1, 'down'), [0, 0, 0], C.ceiling);
  // Rug under the table.
  pb.cylinder(b.solid, [cx + 0.6, y + 0.04, 0], 1.6, 0.02, C.carpet, { segments: 20 });
  pb.cylinder(b.solid, [cx + 0.6, y + 0.05, 0], 1.3, 0.02, C.carpetDark, { segments: 20 });
  pb.cylinder(b.solid, [cx + 0.6, y + 0.06, 0], 1.05, 0.02, C.carpet, { segments: 20 });
  // Two bunk beds against the back wall, each bunk with its own blanket (cooks' quarters: interpretive layout).
  const blankets = ['#c8453a', '#3f74b8', '#4f9a5c', '#e0b13a'];
  let bed = 0;
  for (const z0 of [-3.1, 1.1]) {
    for (const lvl of [0.45, 1.55]) {
      pb.boxMinMax(b.solid, [x0 + 0.25, y + lvl, z0], [x0 + 2.15, y + lvl + 0.12, z0 + 2], C.wood);
      pb.boxMinMax(b.solid, [x0 + 0.3, y + lvl + 0.12, z0 + 0.05], [x0 + 2.1, y + lvl + 0.3, z0 + 1.95], C.cloth);
      pb.boxMinMax(b.solid, [x0 + 0.35, y + lvl + 0.3, z0 + 0.2], [x0 + 0.85, y + lvl + 0.45, z0 + 1.8], '#d8e3ea');
      const col = blankets[bed++ % blankets.length];
      pb.boxMinMax(b.solid, [x0 + 0.95, y + lvl + 0.3, z0 + 0.03], [x0 + 2.14, y + lvl + 0.38, z0 + 1.97], col);
      pb.boxMinMax(b.solid, [x0 + 2.14, y + lvl + 0.16, z0 + 0.03], [x0 + 2.19, y + lvl + 0.38, z0 + 1.97], col);
      if (!low) pb.boxMinMax(b.solid, [x0 + 1.45, y + lvl + 0.38, z0 + 0.03], [x0 + 1.6, y + lvl + 0.385, z0 + 1.97], C.trim);
    }
    for (const [dx, dz] of [[0.25, 0], [2.05, 0], [0.25, 1.9], [2.05, 1.9]] as const) {
      pb.boxMinMax(b.solid, [x0 + dx, y, z0 + dz], [x0 + dx + 0.1, y + 2.0, z0 + dz + 0.1], C.wood);
    }
    walls.push({ minX: cx - hx, maxX: cx - hx + 2.25, minY: y, maxY: y + 2.1, minZ: z0, maxZ: z0 + 2 });
  }
  // Round table with stools, a lamp, a mug and a deck of cards; hanging lantern above.
  pb.cylinder(b.solid, [cx + 0.6, y + 0.72, 0], 0.7, 0.06, C.wood, { segments: 14 });
  pb.cylinder(b.solid, [cx + 0.6, y + 0.36, 0], 0.08, 0.7, C.wood, { segments: 6 });
  for (const a of [0, 2.1, 4.2]) pb.cylinder(b.solid, [cx + 0.6 + Math.cos(a) * 1.0, y + 0.25, Math.sin(a) * 1.0], 0.22, 0.5, C.wood, { segments: 8 });
  walls.push({ minX: cx - 0.2, maxX: cx + 1.4, minY: y, maxY: y + 0.8, minZ: -0.8, maxZ: 0.8 });
  pb.cylinder(b.solid, [cx + 0.6, y + 0.78, 0.15], 0.08, 0.08, C.brass, { segments: 8 });
  pb.sphere(b.glow, [cx + 0.6, y + 0.9, 0.15], [0.07, 0.09, 0.07], C.glassWarm, 8);
  pb.cylinder(b.solid, [cx + 0.95, y + 0.81, -0.2], 0.05, 0.1, C.steel, { segments: 8, taper: 1.15 });
  pb.box(b.solid, [cx + 0.25, y + 0.77, -0.3], [0.14, 0.02, 0.2], C.cloth, [0, 0.4, 0]);
  pb.cylinder(b.solid, [cx + 0.6, T3_TOP - 0.45, 0], 0.012, 0.7, C.iron, { segments: 4 });
  pb.cylinder(b.solid, [cx + 0.6, T3_TOP - 0.72, 0], 0.12, 0.05, C.brass, { segments: 8, taper: 0.5 });
  pb.cylinder(b.glow, [cx + 0.6, T3_TOP - 0.92, 0], 0.13, 0.32, C.glassWarm, { segments: 8, taper: 0.85 });
  pb.cylinder(b.solid, [cx + 0.6, T3_TOP - 1.1, 0], 0.11, 0.05, C.brass, { segments: 8 });
  if (!low) for (let k = 0; k < 4; k++) pb.box(b.solid, [cx + 0.6 + Math.cos((k * Math.PI) / 2 + 0.78) * 0.125, T3_TOP - 0.92, Math.sin((k * Math.PI) / 2 + 0.78) * 0.125], [0.02, 0.34, 0.02], C.brass);
  // Bedside table with a lamp and books between the bunks, under the window.
  pb.boxMinMax(b.solid, [x0 + 0.1, y + 0.62, -0.45], [x0 + 0.7, y + 0.68, 0.45], C.woodLight);
  for (const [dx, dz] of [[0.14, -0.4], [0.66, -0.4], [0.14, 0.4], [0.66, 0.4]] as const) pb.boxMinMax(b.solid, [x0 + dx - 0.03, y, dz - 0.03], [x0 + dx + 0.03, y + 0.62, dz + 0.03], C.wood);
  pb.boxMinMax(b.solid, [x0 + 0.1, y + 0.4, -0.42], [x0 + 0.7, y + 0.6, 0.42], C.wood);
  pb.cylinder(b.solid, [x0 + 0.4, y + 0.71, 0.15], 0.09, 0.06, C.brass, { segments: 8 });
  pb.cylinder(b.solid, [x0 + 0.4, y + 0.88, 0.15], 0.015, 0.3, C.brass, { segments: 4 });
  pb.cylinder(b.solid, [x0 + 0.4, y + 1.08, 0.15], 0.2, 0.22, '#f3d9a0', { segments: 10, taper: 0.6 });
  pb.sphere(b.glow, [x0 + 0.4, y + 1.05, 0.15], 0.09, C.bulb, 8);
  pb.boxMinMax(b.solid, [x0 + 0.2, y + 0.68, -0.35], [x0 + 0.45, y + 0.74, -0.1], '#3f74b8');
  pb.boxMinMax(b.solid, [x0 + 0.2, y + 0.74, -0.34], [x0 + 0.44, y + 0.79, -0.12], '#c8453a');
  walls.push({ minX: x0, maxX: x0 + 0.75, minY: y, maxY: y + 0.75, minZ: -0.5, maxZ: 0.5 });
  // Sea chests at the foot of the bunks (half-cylinder lids, brass bands).
  for (const [z, col] of [[-1.55 - 0.7, C.woodDark], [1.55 + 0.7, C.wood]] as const) {
    const cxx = x0 + 2.55;
    pb.boxMinMax(b.solid, [cxx - 0.3, y, z - 0.5], [cxx + 0.3, y + 0.38, z + 0.5], col);
    pb.cylinder(b.solid, [cxx, y + 0.38, z], 0.22, 1.0, col, { segments: 10, scaleZ: 1.36, rot: [0, Math.PI / 2, Math.PI / 2], arc: { start: 0, length: Math.PI } });
    for (const dz of [-0.33, 0.33]) pb.boxMinMax(b.solid, [cxx - 0.31, y, z + dz - 0.04], [cxx + 0.31, y + 0.4, z + dz + 0.04], C.brass);
    pb.sphere(b.solid, [cxx + 0.31, y + 0.4, z], 0.045, C.brass, 6);
    walls.push({ minX: cxx - 0.3, maxX: cxx + 0.32, minY: y, maxY: y + 0.62, minZ: z - 0.5, maxZ: z + 0.5 });
  }
  // Hammock slung along the −z wall under the windows.
  const hxA = cx - 0.3;
  const hxB = cx + hx - 1.45;
  const hzc = -hz + 0.45;
  const segs = low ? 4 : 8;
  const sag = 0.35;
  const hy = (u: number) => y + 1.05 - sag * (1 - (2 * u - 1) ** 2);
  for (let k = 0; k < segs; k++) {
    const u0 = k / segs;
    const u1 = (k + 1) / segs;
    const xa = hxA + (hxB - hxA) * u0;
    const xb = hxA + (hxB - hxA) * u1;
    pb.box(b.solid, [(xa + xb) / 2, (hy(u0) + hy(u1)) / 2, hzc], [Math.hypot(xb - xa, hy(u1) - hy(u0)) + 0.01, 0.06, 0.62], k % 2 ? '#e8d9b0' : '#d9c590', [0, 0, Math.atan2(hy(u1) - hy(u0), xb - xa)]);
    if (k >= 1 && k <= segs - 3) pb.box(b.solid, [(xa + xb) / 2, (hy(u0) + hy(u1)) / 2 + 0.05, hzc], [Math.hypot(xb - xa, hy(u1) - hy(u0)) + 0.01, 0.05, 0.5], '#c8453a', [0, 0, Math.atan2(hy(u1) - hy(u0), xb - xa)]);
  }
  for (const [px, dir] of [[hxA - 0.08, 1], [hxB + 0.08, -1]] as const) {
    pb.boxMinMax(b.solid, [px - 0.05, y, hzc - 0.05], [px + 0.05, y + 1.5, hzc + 0.05], C.wood);
    pb.box(b.solid, [px + dir * 0.06, y + 1.05, hzc], [0.14, 0.03, 0.03], C.brass);
  }
  walls.push({ minX: hxA - 0.15, maxX: hxB + 0.15, minY: y, maxY: y + 1.1, minZ: hzc - 0.35, maxZ: hzc + 0.35 });
  // Coat rails beside the door (+x wall): toques, jackets, an apron. Wall-hung, kept clear of the doorway.
  const wx = cx + hx - 0.22;
  for (const s of [1, -1]) {
    pb.boxMinMax(b.solid, [wx - 0.03, y + 1.7, s > 0 ? 1.0 : -3.0], [wx + 0.05, y + 1.78, s > 0 ? 3.0 : -1.0], C.wood);
    for (let k = 0; k < 4; k++) pb.sphere(b.solid, [wx - 0.06, y + 1.66, s * (1.25 + k * 0.5)], 0.035, C.brass, 6);
    walls.push({ minX: wx - 0.3, maxX: wx + 0.1, minY: y + 0.7, maxY: y + 1.85, minZ: s > 0 ? 1.0 : -3.0, maxZ: s > 0 ? 3.0 : -1.0 });
  }
  pb.box(b.solid, [wx - 0.12, y + 1.2, 1.75], [0.12, 0.8, 0.4], '#3f74b8');
  pb.box(b.solid, [wx - 0.1, y + 1.28, 2.25], [0.06, 0.8, 0.42], C.cloth);
  pb.box(b.solid, [wx - 0.12, y + 1.2, -2.75], [0.12, 0.8, 0.4], '#c8453a');
  for (const z of [1.25, 2.75, -2.25]) {
    pb.cylinder(b.solid, [wx - 0.14, y + 1.5, z], 0.12, 0.2, C.cloth, { segments: 10 });
    pb.sphere(b.solid, [wx - 0.14, y + 1.64, z], [0.16, 0.12, 0.16], C.cloth, 9);
  }
  pb.sphere(b.solid, [wx - 0.14, y + 1.1, -1.25], [0.15, 0.2, 0.15], '#a8794a', 8);
  // Locker doors on the +z wall.
  pb.boxMinMax(b.solid, [cx + 0.2, y, hz - 0.65], [cx + 2.8, y + 2.0, hz - 0.15], '#5f8fa3');
  walls.push({ minX: cx + 0.2, maxX: cx + 2.8, minY: y, maxY: y + 2, minZ: hz - 0.7, maxZ: hz });
  if (!low) {
    for (const x of [cx + 1.07, cx + 1.93]) pb.boxMinMax(b.solid, [x - 0.015, y + 0.05, hz - 0.67], [x + 0.015, y + 1.95, hz - 0.65], C.iron);
    for (const x of [cx + 0.9, cx + 1.1, cx + 1.76, cx + 1.96]) pb.box(b.solid, [x, y + 1.0, hz - 0.68], [0.04, 0.2, 0.03], C.brass);
    pb.boxMinMax(b.solid, [cx + 0.2, y + 2.0, hz - 0.65], [cx + 2.8, y + 2.06, hz - 0.15], C.trim);
  }
  return { object: interiorMeshes(ctx, 'quarters', b), colliders: { floors: [], walls } };
}

/* ------------------------------------------------------------------------------------------ scene */

function build(ctx: BuildContext): SceneBuild {
  const root = new Group();
  root.name = 'baratie';
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const solid = new GeometryBatch();
  const smooth = new GeometryBatch();
  const cloth = new GeometryBatch();
  const glow = new GeometryBatch();
  const detail = new GeometryBatch();
  const cabin = new GeometryBatch();

  const hull = buildHull(ctx, pb, smooth, solid, detail);
  const loungeFloors = buildHead(ctx, pb, smooth, solid, cabin);
  const tail = buildTail(ctx, pb, smooth, solid);
  const finFloors = buildFins(ctx, pb, smooth, detail);
  const tiers = buildTiers(ctx, pb, { solid, glow }, detail);
  const mastWalls = buildMasts(ctx, pb, solid, cloth, detail);
  const propWalls = buildProps(ctx, pb, glow, detail);

  const outlines = ctx.quality.outlines;
  const add = (m: Object3D | null) => m && root.add(m);
  add(batchToMesh(solid, ctx.tracker, { name: 'exterior:solid', material: ctx.materials.toon, castShadow: true, receiveShadow: true, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 38 }));
  add(batchToMesh(smooth, ctx.tracker, { name: 'exterior:smooth', material: ctx.materials.toon, castShadow: true, receiveShadow: true, outlineMaterial: outlines ? ctx.materials.outline : undefined }));
  add(batchToMesh(cloth, ctx.tracker, { name: 'exterior:sails', material: ctx.materials.toon, castShadow: !low, receiveShadow: true }));
  add(batchToMesh(glow, ctx.tracker, { name: 'exterior:glow', material: ctx.materials.glow }));
  // Lounge shell + floor inside the head: never shadowed by the head itself.
  add(batchToMesh(cabin, ctx.tracker, { name: 'exterior:cabin', material: ctx.materials.toon, castShadow: false, receiveShadow: false }));
  const detailMesh = batchToMesh(detail, ctx.tracker, { name: 'exterior:detail', material: ctx.materials.toon, castShadow: ctx.level === 'high', receiveShadow: true });
  add(detailMesh);
  for (const s of signs(ctx)) root.add(s);
  add(hullSeams(ctx));

  // Environment: bright anime daylight, cyan sea with foam hugging the hull, puffy clouds.
  const sunDirection = new Vector3(0.5, 0.78, 0.36).normalize();
  const lights = createDaylight(ctx, sunDirection, 46);
  root.add(lights.group);
  root.add(createSky(ctx, { top: '#2b84da', horizon: '#c8eeff', sunDirection }));
  const ocean = createOcean(ctx, { radius: ctx.quality.fogFar * 1.2, deep: '#1c6fb3', shallow: '#4cb8df', foam: '#f4fbff', footprintCenter: [FIN.cx, 0], footprintRadii: [FIN.rx + 0.6, FIN.rz + 0.6] });
  root.add(ocean.object);
  const clouds = createClouds(ctx, low ? 6 : 12, [140, 300], [45, 95]);
  if (clouds) root.add(clouds);

  return {
    root,
    colliders: mergeColliders(hull, tiers, { floors: [...finFloors, ...loungeFloors], walls: [...tail, ...mastWalls, ...propWalls] }),
    details: detailMesh ? [{ object: detailMesh, center: new Vector3(-4, 8, 0) }] : [],
    interiors: {
      hall: { zones: ['dining-hall', 'hall-stairs'], build: () => buildHall(ctx) },
      kitchen: { zones: ['kitchen'], build: () => buildKitchen(ctx) },
      quarters: { zones: ['quarters'], build: () => buildQuarters(ctx) },
      lounge: { zones: ['head-lounge'], build: () => buildLounge(ctx) },
    },
    animate: ocean.update ? [ocean.update] : [],
    sunDirection,
  };
}

export const scene: SceneModule = { definition, build };
