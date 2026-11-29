import { BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Group, Matrix4, Mesh, MeshToonMaterial, Quaternion, RepeatWrapping, RingGeometry, SphereGeometry, SRGBColorSpace, Vector3, type Object3D } from 'three';
import { GeometryBatch, SOURCE_COLORS, batchToMesh } from '../../../engine/batch';
import type { BuildContext, SceneBuild, SceneModule, ZoneBuild } from '../../../engine/sceneModule';
import type { SphereObstacle, SphereShapeSegment } from '../../../engine/sphereWalk';
import { domeShellGeometry } from '../../../primitives/architecture';
import { createDaylight, createSky } from '../../../primitives/environment';
import { PartBuilder, type XYZ } from '../../../primitives/parts';
import { sphereBandGeometry, surfaceFrame } from '../../../primitives/planet';
import { definition, PLAN, R, roadPlaneNormal, type SurfaceSpot } from './config';

/**
 * King Kai's Planet — procedural builder (reference-driven, see docs/explorer3d/dragonball-king-kais-planet.md).
 * Everything is generated from numbers: no model, no image file. A grass sphere (canvas-painted strokes), a pale road
 * band on a tilted great circle, a domed house with a bench, a small outbuilding, a well, a car and round trees, all
 * standing along the local normal; Other World's pink sky above a golden cloud sea.
 */
const C = {
  grass: '#86cf5c',
  grassDark: '#5cab46',
  grassLight: '#a9e27c',
  road: '#eef2f6',
  roadLine: '#c6d3e0',
  curb: '#9db1c6',
  curbDark: '#7f93aa',
  brick: '#f2e2a4',
  brickLight: '#f8ecbd',
  mortar: '#c9ab62',
  porch: '#efdca0',
  antenna: '#7d8590',
  shutter: '#f4f4ef',
  shutterSlat: '#c9cdd2',
  floor: '#c99d63',
  rug: '#c75a3a',
  rugBorder: '#e9b84a',
  cabinet: '#f1e6cc',
  cabinetDoor: '#b98652',
  worktop: '#7d5a3c',
  stove: '#3a3d42',
  burner: '#1d1f22',
  pot: '#d0453b',
  steel: '#c4cbd2',
  jar: '#e7c66a',
  blanket: '#e2643f',
  blanketDark: '#b94a2e',
  sheet: '#f7f3ea',
  pillow: '#fdfbf4',
  bedWood: '#9b6a3f',
  lampShade: '#f0c75e',
  bulb: '#fff2c4',
  cold: '#a9d4ec',
  trunk: '#7a5032',
  leaf: '#2f8a3c',
  leafLight: '#45a650',
  wall: '#f6e7bb',
  trim: '#e2c88f',
  dome: '#ecb97c',
  domeTop: '#d9744e',
  doorFrame: '#d6b27a',
  door: '#9b5e3a',
  glass: '#40557e',
  curtain: '#c7a2de',
  white: '#f6f3ec',
  shed: '#efdcae',
  shedDome: '#d8a46c',
  stone: '#b8aea2',
  stoneDark: '#8f857a',
  water: '#2b3d55',
  roof: '#b9533f',
  wood: '#8a5a35',
  car: '#d6323a',
  carDark: '#8e1f27',
  carRoof: '#f3efe6',
  carCove: '#d9dde2',
  carTop: '#f2ead6',
  grille: '#3a3f46',
  seat: '#efe0c0',
  wheel: '#6b4a2e',
  windscreen: '#d9eef7',
  tailLight: '#ff4a3a',
  halo: '#fff1a8',
  robe: '#1c1f2b',
  gold: '#f0c23a',
  collar: '#cf3a4e',
  sleeve: '#d23b62',
  skin: '#9fd2ea',
  cap: '#15161c',
  lens: '#1d3b36',
  whisker: '#f2f4f6',
  mouth: '#c9415a',
  fur: '#4a3530',
  furSkin: '#e3ad8f',
  eye: '#121214',
  cricket: '#b3ad52',
  cricketDark: '#7d7a34',
  collarBrown: '#8a5a2e',
  wing: '#8f8a46',
  chrome: '#dfe3e8',
  tyre: '#24262b',
  carGlass: '#3d5470',
  lamp: '#fff3c2',
  skyTop: '#b866d6',
  skyHorizon: '#f6b9e8',
  fog: '#f2c3e7',
  fillSky: '#f7d4f1',
  fillGround: '#f2c45a',
  cloudLight: '#ffdc72',
  cloudShade: '#eeab3e',
  cloudSeaIn: '#efb642',
  cloudSeaOut: '#f9d482',
  contact: '#5aa645',
  roadShadow: '#b3a6c2',
};

const CENTER: XYZ = [0, 0, 0];
const rad = (d: number) => (d * Math.PI) / 180;
const frameAt = (s: SurfaceSpot, lift = 0): Matrix4 => surfaceFrame(CENTER, R, s.theta, s.phi, s.spin, lift);

/** Spin (around the local normal) that turns a figure's local +X towards the world direction `dir` on the ground. */
function spinToward(theta: number, phi: number, dir: readonly [number, number, number]): number {
  const f0 = surfaceFrame(CENTER, R, theta, phi, 0);
  const n = new Vector3(0, 1, 0).transformDirection(f0);
  const x = new Vector3(1, 0, 0).transformDirection(f0);
  const d = new Vector3(...dir);
  d.addScaledVector(n, -d.dot(n)).normalize();
  return Math.atan2(new Vector3().crossVectors(n, x).dot(d), x.dot(d));
}

/** Grass texture painted in code: base green, longitudinal bands and short brush strokes (anime planet look). */
function grassTexture(ctx: BuildContext): CanvasTexture {
  const low = ctx.level === 'low';
  const w = low ? 512 : 1024;
  const h = w / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = C.grass;
    g.fillRect(0, 0, w, h);
    const rnd = ctx.random;
    // Soft longitudinal bands (the "melon" stripes of the far shots).
    g.globalAlpha = 0.16;
    g.fillStyle = C.grassDark;
    const band = g.createLinearGradient(0, 0, 0, h);
    band.addColorStop(0, 'rgba(0,0,0,0)');
    band.addColorStop(0.3, C.grassDark);
    band.addColorStop(0.7, C.grassDark);
    band.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = band;
    for (let k = 0; k < 18; k++) {
      const x = (k / 18) * w + rnd() * 6;
      g.beginPath();
      for (let y = 0; y <= h; y += h / 16) g.lineTo(x + Math.sin(y * 0.05 + k) * 5, y);
      for (let y = h; y >= 0; y -= h / 16) g.lineTo(x + w / 60 + Math.sin(y * 0.05 + k) * 5, y);
      g.fill();
    }
    // Short brush strokes, fewer near the poles (equirectangular stretch).
    const strokes = low ? 900 : 2600;
    g.lineCap = 'round';
    for (let i = 0; i < strokes; i++) {
      const v = rnd();
      const lat = Math.sin(v * Math.PI);
      if (rnd() > lat) continue;
      const x = rnd() * w;
      const y = v * h;
      const len = (6 + rnd() * 14) * (w / 1024) / Math.max(0.25, lat);
      const dark = rnd() < 0.72;
      g.globalAlpha = dark ? 0.55 : 0.4;
      g.strokeStyle = dark ? C.grassDark : C.grassLight;
      g.lineWidth = (1.2 + rnd() * 1.4) * (w / 1024);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + len * 0.5, y - 1.5, x + len, y + (rnd() - 0.5) * 2);
      g.stroke();
    }
    g.globalAlpha = 1;
  }
  const tex = ctx.tracker.track(new CanvasTexture(canvas));
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.anisotropy = low ? 1 : 4;
  return tex;
}

function buildPlanet(ctx: BuildContext): Mesh {
  const low = ctx.level === 'low';
  const geo = ctx.tracker.track(new SphereGeometry(R, low ? 48 : 96, low ? 32 : 64));
  // Texture poles on the road's axis: the equirectangular pinch stays away from the walkable top, and the grass
  // strokes (painted along latitudes) run parallel to the road.
  geo.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...roadPlaneNormal())));
  const mat = ctx.tracker.track(new MeshToonMaterial({ map: grassTexture(ctx), gradientMap: ctx.materials.toon.gradientMap }));
  const mesh = new Mesh(geo, mat);
  mesh.name = 'planet';
  // No cast shadows on the sphere: at grazing light they smear into long stains across the far side. Objects get
  // anime-style contact shadows instead (groundPatch).
  mesh.receiveShadow = false;
  mesh.matrixAutoUpdate = false;
  if (ctx.quality.outlines) {
    const hull = new Mesh(geo, ctx.materials.outline);
    hull.name = 'planet:outline';
    hull.matrixAutoUpdate = false;
    mesh.add(hull);
  }
  return mesh;
}

/**
 * Road (anime far shots: a pale white-blue band with a thin darker edge): a band hugging the sphere along its great
 * circle, with low blue-grey curbs and a faint line inside each curb. Built as one indexed strip (vertex colours).
 */
function buildRoad(ctx: BuildContext, b: GeometryBatch): void {
  const h = PLAN.road.width / 2;
  const profile: Array<readonly [number, number, string]> = [
    [-h - 0.35, -0.06, C.curbDark],
    [-h - 0.25, 0.17, C.curb],
    [-h + 0.02, 0.17, C.curb],
    [-h + 0.08, 0.08, C.roadLine],
    [-h + 0.32, 0.08, C.roadLine],
    [-h + 0.4, 0.08, C.road],
    [0, 0.1, C.road],
    [h - 0.4, 0.08, C.road],
    [h - 0.32, 0.08, C.roadLine],
    [h - 0.08, 0.08, C.roadLine],
    [h - 0.02, 0.17, C.curb],
    [h + 0.25, 0.17, C.curb],
    [h + 0.35, -0.06, C.curbDark],
  ];
  const geo = ctx.tracker.track(sphereBandGeometry(CENTER, R, roadPlaneNormal(), profile, ctx.level === 'low' ? 128 : 256));
  b.add(geo, new Matrix4(), SOURCE_COLORS);
}

/** Anime tree: a short trunk under a big, round, lumpy crown (5-7 merged spheres). */
/** Contact shadow: a thin spherical patch hugging the ground around (theta, phi), slightly offset towards the sun side. */
function groundPatch(ctx: BuildContext, b: GeometryBatch, s: { theta: number; phi: number }, radius: number, lift = 0.035, color: string = C.contact): void {
  const angle = radius / R;
  const geo = ctx.tracker.track(new SphereGeometry(R + lift, ctx.level === 'low' ? 12 : 20, 3, 0, Math.PI * 2, 0, angle));
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(Math.sin(s.theta) * Math.cos(s.phi), Math.cos(s.theta), Math.sin(s.theta) * Math.sin(s.phi)));
  b.add(geo, new Matrix4().makeRotationFromQuaternion(q), color);
}

function tree(pb: PartBuilder, smooth: GeometryBatch, solid: GeometryBatch, scale: number, rnd: () => number): void {
  const t = 1.3 * scale;
  pb.cylinder(solid, [0, t / 2 - 0.3, 0], 0.42 * scale, t + 0.6, C.trunk, { segments: 8, taper: 0.7 });
  const cy = t + 1.9 * scale;
  pb.sphere(smooth, [0, cy, 0], [2.5 * scale, 2.1 * scale, 2.5 * scale], C.leaf, 12);
  const crown = 5 + Math.floor(rnd() * 3);
  for (let k = 0; k < crown; k++) {
    const a = (k / crown) * Math.PI * 2 + rnd() * 0.6;
    const r = 1.75 * scale;
    const s = (1.25 + rnd() * 0.45) * scale;
    pb.sphere(smooth, [Math.cos(a) * r, cy + (rnd() - 0.35) * 1.2 * scale, Math.sin(a) * r], s, k % 3 === 0 ? C.leafLight : C.leaf, 9);
  }
  pb.sphere(smooth, [0.3 * scale, cy + 1.6 * scale, -0.2 * scale], 1.45 * scale, C.leafLight, 9);
}

/** Round window on a drum wall at azimuth `a` (radians, 0 = local +X): glass, curtain, frame. */
function roundWindow(pb: PartBuilder, glow: GeometryBatch, solid: GeometryBatch, r: number, a: number, y: number, size: number): void {
  const at = (d: number): XYZ => [Math.cos(a) * (r + d), y, Math.sin(a) * (r + d)];
  pb.cylinder(glow, at(0.01), size, 0.08, C.glass, { segments: 16, rot: [0, -a, -Math.PI / 2] });
  pb.cylinder(glow, [Math.cos(a) * (r + 0.05), y + size * 0.35, Math.sin(a) * (r + 0.05)], size * 0.8, 0.04, C.curtain, { segments: 12, rot: [0, -a, -Math.PI / 2] });
  pb.torus(solid, at(0.04), size, 0.11, C.trim, { segments: 18, rot: [0, Math.PI / 2 - a, 0] });
}

function domedBuilding(
  pb: PartBuilder,
  solid: GeometryBatch,
  smooth: GeometryBatch,
  glow: GeometryBatch,
  o: { radius: number; wallH: number; domeH: number; wall: string; dome: string; door: [number, number]; windows: number[] },
): void {
  const { radius: r, wallH, domeH } = o;
  // Sunk plinth hides the curvature of the ground under the footprint.
  pb.cylinder(solid, [0, -0.25, 0], r + 0.18, 0.9, C.trim, { segments: 28 });
  pb.cylinder(solid, [0, wallH / 2, 0], r, wallH, o.wall, { segments: 28 });
  pb.torus(solid, [0, wallH, 0], r + 0.04, 0.14, C.trim, { segments: 32, rot: [Math.PI / 2, 0, 0] });
  pb.sphere(smooth, [0, wallH, 0], [r, domeH, r], o.dome, 28);
  pb.sphere(smooth, [0, wallH + domeH - 0.05, 0], 0.22 * (r / 3.6) + 0.06, C.domeTop, 10);
  // Arched door towards local +X: frame (box + disc) and leaf (box + disc).
  const [dw, dh] = o.door;
  pb.box(solid, [r + 0.02, dh / 2, 0], [0.12, dh + 0.1, dw + 0.36], C.doorFrame);
  const arch = { start: 0, length: Math.PI };
  pb.cylinder(solid, [r + 0.02, dh, 0], dw / 2 + 0.18, 0.12, C.doorFrame, { segments: 16, rot: [0, 0, Math.PI / 2], arc: arch });
  pb.box(solid, [r + 0.08, dh / 2, 0], [0.12, dh, dw], C.door);
  pb.cylinder(solid, [r + 0.08, dh, 0], dw / 2, 0.12, C.door, { segments: 16, rot: [0, 0, Math.PI / 2], arc: arch });
  pb.sphere(solid, [r + 0.18, dh * 0.5, dw * 0.3], 0.07, C.trim, 6);
  for (const a of o.windows) roundWindow(pb, glow, solid, r, a, wallH * 0.62, 0.48 * (r / 3.6) + 0.1);
}

function bench(pb: PartBuilder, b: GeometryBatch): void {
  // Bench (seat + legs) and a small table beside it, white as in the anime meal scene.
  pb.box(b, [0, 0.46, 0], [1.9, 0.1, 0.48], C.white);
  for (const x of [-0.8, 0.8]) for (const z of [-0.17, 0.17]) pb.box(b, [x, 0.21, z], [0.08, 0.5, 0.08], C.white);
  pb.box(b, [0, 0.78, 1.05], [1.3, 0.08, 0.85], C.white);
  for (const x of [-0.55, 0.55]) for (const z of [0.72, 1.38]) pb.box(b, [x, 0.37, z], [0.08, 0.8, 0.08], C.white);
}

function well(pb: PartBuilder, solid: GeometryBatch, smooth: GeometryBatch): void {
  const r = PLAN.well.radius;
  pb.cylinder(solid, [0, 0.25, 0], r, 1.1, C.stone, { segments: 18 });
  pb.torus(solid, [0, 0.8, 0], r - 0.06, 0.12, C.stoneDark, { segments: 20, rot: [Math.PI / 2, 0, 0] });
  pb.cylinder(solid, [0, 0.78, 0], r - 0.15, 0.04, C.water, { segments: 16 });
  for (const z of [-r + 0.1, r - 0.1]) pb.box(solid, [0, 1.35, z], [0.14, 1.5, 0.14], C.wood);
  pb.box(solid, [0, 1.95, 0], [0.1, 0.1, 2 * r], C.wood);
  pb.prism(smooth, [0, 2.05, 0], [1.5, 0.6, 2 * r + 0.5], C.roof);
}

/**
 * King Kai's car: a red 1957 Chevrolet Bel Air (sources) as a convertible with the top down (owner request; DBS ep. 5
 * shows it with a roof). Local +X = front, +Z = right side; ~5.0 × 1.95 m. Stylized: tail fins with tall chrome tail
 * lights, wide chrome grille and bumpers, a chrome side spear with the silver cove insert, whitewall tyres, cream
 * bench seats, a raked windscreen.
 */
function car(pb: PartBuilder, solid: GeometryBatch, smooth: GeometryBatch, glow: GeometryBatch): void {
  const L = PLAN.car.length;
  const W = PLAN.car.width;
  const hl = L / 2;
  const hw = W / 2;
  const cockpit = { x0: -1.3, x1: 0.85 };
  // Body: lower hull, front deck (hood) and rear deck around an open cockpit; door tops along the cockpit.
  pb.boxMinMax(solid, [-hl, 0.36, -hw], [hl, 0.9, hw], C.car);
  pb.boxMinMax(solid, [cockpit.x1, 0.9, -hw], [hl - 0.05, 1.02, hw], C.car);
  pb.boxMinMax(solid, [-hl + 0.05, 0.9, -hw], [cockpit.x0, 1.0, hw], C.car);
  for (const sz of [-1, 1]) pb.boxMinMax(solid, [cockpit.x0, 0.9, sz > 0 ? hw - 0.12 : -hw], [cockpit.x1, 1.0, sz > 0 ? hw : -hw + 0.12], C.car);
  // Hooded headlight fenders and the hood's centre ridge.
  for (const sz of [-1, 1]) pb.cylinder(smooth, [hl - 0.55, 0.96, sz * (hw - 0.28)], 0.24, 1.1, C.car, { segments: 12, rot: [0, 0, Math.PI / 2], scaleZ: 0.9 });
  pb.box(solid, [1.7, 1.04, 0], [1.4, 0.04, 0.16], C.carDark);
  // Tail fins rising towards the rear, tall chrome tail-light housings with red lamps.
  for (const sz of [-1, 1]) {
    pb.box(solid, [-hl + 0.62, 1.07, sz * (hw - 0.1)], [1.3, 0.14, 0.16], C.car, [0, 0, 0.14]);
    pb.box(solid, [-hl + 0.02, 0.92, sz * (hw - 0.12)], [0.08, 0.42, 0.22], C.chrome);
    pb.box(glow, [-hl - 0.03, 0.95, sz * (hw - 0.12)], [0.03, 0.28, 0.14], C.tailLight);
  }
  // Side: chrome spear + the silver cove insert on the rear quarter.
  for (const sz of [-1, 1]) {
    pb.box(solid, [0.15, 0.78, sz * (hw + 0.01)], [3.9, 0.04, 0.02], C.chrome);
    pb.boxMinMax(solid, [-hl + 0.25, 0.6, sz > 0 ? hw - 0.01 : -hw - 0.015], [-1.35, 0.76, sz > 0 ? hw + 0.015 : -hw + 0.01], C.carCove);
  }
  // Front: wide chrome grille with bars, bumper with two "bullets", headlights.
  pb.boxMinMax(solid, [hl - 0.02, 0.5, -hw + 0.25], [hl + 0.04, 0.78, hw - 0.25], C.grille);
  for (let k = 0; k < 4; k++) pb.box(solid, [hl + 0.05, 0.54 + k * 0.07, 0], [0.02, 0.02, W - 0.6], C.chrome);
  pb.boxMinMax(solid, [hl - 0.05, 0.3, -hw - 0.04], [hl + 0.14, 0.46, hw + 0.04], C.chrome);
  for (const sz of [-1, 1]) {
    pb.sphere(solid, [hl + 0.14, 0.52, sz * 0.42], [0.1, 0.09, 0.09], C.chrome, 8);
    pb.torus(solid, [hl + 0.03, 0.92, sz * (hw - 0.28)], 0.17, 0.035, C.chrome, { segments: 14, rot: [0, Math.PI / 2, 0] });
    pb.cylinder(glow, [hl + 0.02, 0.92, sz * (hw - 0.28)], 0.15, 0.03, C.lamp, { segments: 14, rot: [0, 0, Math.PI / 2] });
  }
  pb.boxMinMax(solid, [-hl - 0.14, 0.3, -hw - 0.04], [-hl + 0.05, 0.48, hw + 0.04], C.chrome);
  // Cockpit: floor, cream bench seats (front + rear), dashboard, steering wheel (driver on the left = −Z).
  pb.boxMinMax(solid, [cockpit.x0, 0.45, -hw + 0.12], [cockpit.x1, 0.5, hw - 0.12], C.carDark);
  for (const [x0, x1] of [[-0.05, 0.4], [-1.25, -0.8]] as const) {
    pb.boxMinMax(solid, [x0, 0.5, -hw + 0.14], [x1, 0.74, hw - 0.14], C.seat);
    pb.boxMinMax(solid, [x0 - 0.12, 0.6, -hw + 0.14], [x0 + 0.02, 1.15, hw - 0.14], C.seat);
  }
  pb.boxMinMax(solid, [cockpit.x1 - 0.12, 0.8, -hw + 0.12], [cockpit.x1, 1.05, hw - 0.12], C.carDark);
  pb.torus(solid, [cockpit.x1 - 0.3, 1.0, -0.42], 0.19, 0.025, C.wheel, { segments: 16, rot: [0, Math.PI / 2, 0.45] });
  // Raked windscreen: chrome frame posts + pale glass.
  for (const sz of [-1, 1]) pb.box(solid, [cockpit.x1 + 0.05, 1.25, sz * (hw - 0.14)], [0.05, 0.5, 0.05], C.chrome, [0, 0, 0.45]);
  pb.box(solid, [cockpit.x1 - 0.05, 1.47, 0], [0.05, 0.05, W - 0.26], C.chrome, [0, 0, 0.45]);
  pb.box(glow, [cockpit.x1 + 0.05, 1.25, 0], [0.02, 0.46, W - 0.32], C.windscreen, [0, 0, 0.45]);
  // Folded top behind the rear seat.
  pb.cylinder(smooth, [cockpit.x0 + 0.02, 1.02, 0], 0.13, W - 0.4, C.carTop, { segments: 10, rot: [Math.PI / 2, 0, 0] });
  // Wheels: black tyre, whitewall ring, chrome hubcap.
  for (const x of [-L * 0.3, L * 0.31]) {
    for (const z of [-hw + 0.08, hw - 0.08]) {
      const out = Math.sign(z);
      pb.cylinder(solid, [x, 0.38, z], 0.38, 0.26, C.tyre, { segments: 16, rot: [Math.PI / 2, 0, 0] });
      pb.cylinder(solid, [x, 0.38, z + out * 0.13], 0.29, 0.02, C.white, { segments: 16, rot: [Math.PI / 2, 0, 0] });
      pb.cylinder(solid, [x, 0.38, z + out * 0.145], 0.17, 0.02, C.chrome, { segments: 12, rot: [Math.PI / 2, 0, 0] });
    }
  }
}

/** Halo of the dead: a pale gold ring floating above the head (unlit, as drawn in the anime). */
function halo(pb: PartBuilder, glow: GeometryBatch, y: number, r: number): void {
  pb.torus(glow, [0, y, 0], r, r * 0.13, C.halo, { segments: 24, rot: [Math.PI / 2, 0, 0] });
}

/**
 * King Kai (stylized from DBZ/DBS frames and the owner's reference): a short, stout figure in a black robe with wide
 * padded shoulders edged in gold, a red collar under a gold collar ring, red sleeves with white cuffs, a gold emblem on
 * the chest; light-blue round head with a black skullcap, two long antennae, round dark glasses, whiskers, pointed
 * ears. Faces local +X. ~1.5 m with the halo.
 */
function kingKai(pb: PartBuilder, b: GeometryBatch, glow: GeometryBatch, fine: GeometryBatch = glow): void {
  // Robe: a bell, wide shoulders, gold trim.
  pb.cylinder(b, [0, 0.42, 0], 0.62, 0.84, C.robe, { segments: 18, taper: 0.82 });
  pb.sphere(b, [0, 0.9, 0], [0.62, 0.32, 0.56], C.robe, 16);
  for (const sz of [-1, 1]) {
    pb.sphere(b, [0, 0.98, sz * 0.5], [0.3, 0.16, 0.3], C.robe, 12);
    pb.torus(b, [0.02, 0.98, sz * 0.5], 0.27, 0.03, C.gold, { segments: 16, rot: [Math.PI / 2, 0, 0] });
  }
  pb.torus(b, [0, 0.02, 0], 0.6, 0.035, C.gold, { segments: 24, rot: [Math.PI / 2, 0, 0] });
  // Chest emblem: gold ring, white disc, black bars (a stylized kanji block).
  pb.cylinder(b, [0.56, 0.62, 0], 0.2, 0.03, C.gold, { segments: 18, rot: [0, 0, Math.PI / 2] });
  pb.cylinder(b, [0.575, 0.62, 0], 0.16, 0.02, C.white, { segments: 16, rot: [0, 0, Math.PI / 2] });
  for (const [y, w] of [[0.7, 0.18], [0.65, 0.22], [0.6, 0.18], [0.55, 0.14]] as const) pb.box(b, [0.59, y, 0], [0.01, 0.025, w], C.robe);
  pb.box(b, [0.59, 0.62, 0], [0.01, 0.2, 0.025], C.robe);
  // Collars and arms (red sleeves, white cuffs, blue hands folded in front).
  pb.torus(b, [0, 1.06, 0], 0.27, 0.06, C.gold, { segments: 18, rot: [Math.PI / 2, 0, 0] });
  pb.cylinder(b, [0, 1.08, 0], 0.25, 0.08, C.collar, { segments: 16 });
  for (const sz of [-1, 1]) {
    pb.cylinder(b, [0.25, 0.68, sz * 0.48], 0.13, 0.48, C.sleeve, { segments: 10, rot: [0, 0, -0.9] });
    pb.cylinder(b, [0.45, 0.55, sz * 0.4], 0.11, 0.08, C.white, { segments: 10, rot: [0, 0, -0.9] });
    pb.sphere(b, [0.52, 0.5, sz * 0.3], 0.1, C.skin, 8);
  }
  // Head.
  const hy = 1.34;
  pb.sphere(b, [0, hy, 0], [0.33, 0.3, 0.34], C.skin, 18);
  pb.sphere(b, [-0.04, hy + 0.12, 0], [0.3, 0.2, 0.31], C.cap, 14);
  for (const sz of [-1, 1]) {
    // Pointed ears, round dark glasses with a thin frame, whiskers, antennae.
    pb.box(b, [0.02, hy + 0.06, sz * 0.36], [0.06, 0.18, 0.12], C.skin, [sz * 0.5, 0, 0]);
    pb.cylinder(b, [0.31, hy + 0.02, sz * 0.12], 0.075, 0.03, C.lens, { segments: 12, rot: [0, 0, Math.PI / 2] });
    // Thin details go to the unlit batch: the outline shell would turn them into thick black blades.
    pb.torus(fine, [0.32, hy + 0.02, sz * 0.12], 0.075, 0.012, C.antenna, { segments: 12, rot: [0, Math.PI / 2, 0] });
    for (const dy of [-0.02, 0.02]) pb.box(fine, [0.29, hy - 0.08 + dy, sz * 0.36], [0.01, 0.012, 0.3], C.whisker, [sz * (dy > 0 ? 0.25 : 0.05), 0, 0]);
    pb.cylinder(fine, [-0.02, hy + 0.42, sz * 0.13], 0.01, 0.42, C.cap, { segments: 4, rot: [sz * 0.32, 0, 0.1] });
    pb.sphere(fine, [-0.06, hy + 0.62, sz * 0.2], 0.018, C.cap, 4);
  }
  pb.box(fine, [0.33, hy + 0.02, 0], [0.01, 0.012, 0.09], C.antenna);
  pb.box(b, [0.32, hy - 0.1, 0], [0.02, 0.03, 0.1], C.mouth);
  halo(pb, glow, hy + 0.78, 0.26);
}

/** Bubbles (owner reference + DBS frames): a big dark-brown monkey with a peach face, muzzle and large ears. ~1.6 m. */
function bubbles(pb: PartBuilder, b: GeometryBatch, glow: GeometryBatch, fine: GeometryBatch = glow): void {
  // Bigger than King Kai (owner reference): the whole figure is modelled at 1 m scale and enlarged by the frame.
  pb.sphere(b, [0, 0.82, 0], [0.48, 0.55, 0.52], C.fur, 16);
  pb.sphere(b, [0.05, 0.42, 0], [0.42, 0.35, 0.45], C.fur, 14);
  for (const sz of [-1, 1]) {
    // Long arms hanging to the ground, short legs.
    pb.sphere(b, [0.1, 0.66, sz * 0.56], [0.14, 0.5, 0.14], C.fur, 10, [sz * 0.15, 0, 0]);
    pb.sphere(b, [0.14, 0.14, sz * 0.58], [0.15, 0.1, 0.13], C.furSkin, 8);
    pb.cylinder(b, [0.05, 0.14, sz * 0.22], 0.13, 0.28, C.fur, { segments: 8 });
  }
  const hy = 1.38;
  pb.sphere(b, [0, hy, 0], [0.32, 0.3, 0.32], C.fur, 16);
  // Face (owner reference): a peach mask under a dark brow ridge, a wide muzzle; small features unlit (no outline).
  pb.sphere(b, [0.2, hy - 0.03, 0], [0.14, 0.24, 0.25], C.furSkin, 14);
  pb.sphere(b, [0.27, hy - 0.14, 0], [0.12, 0.1, 0.19], C.furSkin, 12);
  pb.sphere(b, [0.27, hy + 0.11, 0], [0.09, 0.05, 0.26], C.fur, 10);
  for (const sz of [-1, 1]) {
    pb.sphere(fine, [0.34, hy + 0.03, sz * 0.085], 0.028, C.eye, 6);
    pb.sphere(fine, [0.385, hy - 0.11, sz * 0.045], 0.02, C.eye, 6);
    pb.cylinder(b, [0, hy + 0.04, sz * 0.32], 0.12, 0.04, C.furSkin, { segments: 12, rot: [Math.PI / 2, 0, 0] });
  }
  pb.box(fine, [0.385, hy - 0.19, 0], [0.01, 0.014, 0.12], C.mouth);
  halo(pb, glow, hy + 0.48, 0.24);
}

/** Gregory (owner reference + DBS frames): a small olive-green cricket with huge black eyes, long antennae, a brown collar. ~1 m. */
function gregory(pb: PartBuilder, b: GeometryBatch, glow: GeometryBatch, fine: GeometryBatch = glow): void {
  pb.sphere(b, [0, 0.36, 0], [0.2, 0.28, 0.2], C.cricket, 12);
  pb.cylinder(b, [0, 0.62, 0], 0.15, 0.06, C.collarBrown, { segments: 12 });
  for (const sz of [-1, 1]) {
    pb.cylinder(b, [0.02, 0.1, sz * 0.1], 0.035, 0.22, C.cricketDark, { segments: 6 });
    pb.cylinder(b, [0.1, 0.42, sz * 0.2], 0.03, 0.26, C.cricketDark, { segments: 6, rot: [sz * 0.7, 0, -0.4] });
    pb.box(b, [-0.12, 0.42, sz * 0.12], [0.3, 0.04, 0.12], C.wing, [0, 0, 0.5]);
  }
  const hy = 0.82;
  pb.sphere(b, [0, hy, 0], [0.2, 0.19, 0.21], C.cricket, 14);
  for (const sz of [-1, 1]) {
    pb.sphere(b, [0.13, hy + 0.04, sz * 0.14], [0.08, 0.11, 0.1], C.eye, 12);
    pb.sphere(b, [0.19, hy + 0.08, sz * 0.15], 0.022, C.white, 6);
    pb.cylinder(fine, [0.0, hy + 0.42, sz * 0.08], 0.008, 0.6, C.eye, { segments: 4, rot: [sz * 0.3, 0, 0.3] });
  }
  pb.box(b, [0.19, hy - 0.08, 0], [0.02, 0.03, 0.06], C.mouth);
  halo(pb, glow, hy + 0.45, 0.17);
}

/**
 * Golden cloud sea of Other World: a radial-gradient disc (unlit) under lumpy, lit cloud mounds, so the sea reads
 * as a bumpy surface of clouds rather than a flat plain.
 */
function cloudSea(ctx: BuildContext): Object3D[] {
  const out: Object3D[] = [];
  const low = ctx.level === 'low';
  const radius = ctx.quality.fogFar * 1.3;
  const geo = ctx.tracker.track(new CircleGeometry(radius, 48));
  geo.rotateX(-Math.PI / 2);
  const inner = new Color(C.cloudSeaIn);
  const outer = new Color(C.cloudSeaOut);
  const pos = geo.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const d = Math.hypot(pos.getX(i), pos.getZ(i)) / radius;
    c.copy(inner).lerp(outer, Math.min(1, d * 1.6));
    colors.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new BufferAttribute(colors, 3));
  const disc = new GeometryBatch();
  disc.add(geo, new Matrix4().makeTranslation(0, PLAN.cloudSeaY - 2, 0), (_p, _n, src) => src ?? inner);
  const discMesh = batchToMesh(disc, ctx.tracker, { name: 'cloud-sea', material: ctx.materials.glow });
  if (discMesh) out.push(discMesh);

  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 0.75);
  const mounds = new GeometryBatch();
  const rnd = ctx.random;
  const count = low ? 45 : 120;
  const reach = ctx.quality.fogFar * 0.85;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 15 + Math.sqrt(rnd()) * reach;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const size = 7 + rnd() * 9 + r * 0.02;
    const puffs = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < puffs; k++) {
      const s = size * (0.6 + rnd() * 0.45);
      const ox = (rnd() - 0.5) * size * 1.6;
      const oz = (rnd() - 0.5) * size * 1.6;
      pb.sphere(mounds, [x + ox, PLAN.cloudSeaY + rnd() * size * 0.25, z + oz], [s, s * 0.62, s], k % 2 ? C.cloudLight : C.cloudShade, 10);
    }
  }
  const moundMesh = batchToMesh(mounds, ctx.tracker, { name: 'cloud-sea:mounds', material: ctx.materials.toon });
  if (moundMesh) out.push(moundMesh);
  return out;
}

/** Pale yellow bricks (DBZ frames: the whole dome is brickwork), painted in code; u wraps around the dome twice. */
function brickTexture(ctx: BuildContext): CanvasTexture {
  const w = ctx.level === 'low' ? 256 : 512;
  const h = w / 2;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) {
    g.fillStyle = C.mortar;
    g.fillRect(0, 0, w, h);
    const rows = 13;
    const perRow = 18;
    const rh = h / rows;
    const bw = w / perRow;
    const gap = Math.max(1, w / 256);
    for (let r = 0; r < rows; r++) {
      const off = r % 2 ? bw / 2 : 0;
      for (let k = -1; k < perRow; k++) {
        g.fillStyle = (r * 7 + k * 3) % 5 === 0 ? C.brickLight : C.brick;
        g.fillRect(k * bw + off + gap, r * rh + gap, bw - 2 * gap, rh - 2 * gap);
      }
    }
  }
  const tex = ctx.tracker.track(new CanvasTexture(canvas));
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.repeat.set(2, 1);
  return tex;
}

/** Open-ended cylinder arc (three.js angle convention: x = r·sin θ, z = r·cos θ), faces turned inwards when `inward`. */
function openCylinder(ctx: BuildContext, radius: number, length: number, segments: number, inward: boolean, start = 0, arc = Math.PI * 2): BufferGeometry {
  const g = new CylinderGeometry(radius, radius, length, segments, 1, true, start, arc);
  if (inward) {
    const idx = g.getIndex();
    if (idx) {
      const a = idx.array as Uint16Array | Uint32Array;
      for (let i = 0; i < a.length; i += 3) [a[i + 1], a[i + 2]] = [a[i + 2], a[i + 1]];
      idx.needsUpdate = true;
    }
    const n = g.getAttribute('normal');
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
  }
  return ctx.tracker.track(g);
}

/** Open-ended half cylinder (vault), axis along local Y before rotation. */
const vaultGeometry = (ctx: BuildContext, radius: number, length: number, segments: number, inward: boolean) => openCylinder(ctx, radius, length, segments, inward, 0, Math.PI);

/**
 * King Kai's house: an igloo-like dome of pale yellow bricks (outer + inner shell, textured), an arched brick porch
 * on the doorway (local +X) left open with the curtains drawn aside, a white shuttered window and a small antenna.
 * Returns the textured dome meshes; porch and details go into the batches (in the house frame set on `pb`).
 */
function brickHouse(ctx: BuildContext, pb: PartBuilder, solid: GeometryBatch, glow: GeometryBatch): Object3D[] {
  const h = PLAN.house;
  const seg = ctx.level === 'low' ? 40 : 72;
  const rings = ctx.level === 'low' ? 12 : 22;
  const dw = h.door.width / 2;
  const cw = dw + 0.35; // hole half width, inside the porch walls (outer face at dw + 0.4)
  const cut = (x: number, y: number, z: number) => x > 0 && Math.abs(z) < cw && y < h.door.height + Math.sqrt(Math.max(0, cw * cw - z * z));
  const outer = ctx.tracker.track(domeShellGeometry(h.radius, h.height, seg, rings, cut));
  const inner = ctx.tracker.track(domeShellGeometry(h.radius - h.wall, h.height - h.wall, seg, rings, cut, true));
  const mat = ctx.tracker.track(new MeshToonMaterial({ map: brickTexture(ctx), gradientMap: ctx.materials.toon.gradientMap }));
  const frame = pb.frame ?? new Matrix4();
  const meshes: Object3D[] = [];
  for (const [geo, name] of [[outer, 'house:dome'], [inner, 'house:inside']] as const) {
    const m = new Mesh(geo, mat);
    m.name = name;
    m.matrixAutoUpdate = false;
    m.matrix.copy(frame);
    m.matrixWorldNeedsUpdate = true;
    m.castShadow = name === 'house:dome';
    m.receiveShadow = true;
    if (name === 'house:dome' && ctx.quality.outlines) {
      const hull = new Mesh(geo, ctx.materials.outline);
      hull.name = 'house:dome:outline';
      hull.matrixAutoUpdate = false;
      m.add(hull);
    }
    meshes.push(m);
  }
  // Skirts under the dome (outside and inside) close the gap where the ground curves away below its base; open at the
  // doorway (three.js angles: +X is θ = π/2).
  for (const [r, inward] of [[h.radius, false], [h.radius - h.wall, true]] as const) {
    const gap = Math.asin(Math.min(0.99, (cw + 0.02) / r));
    pb.custom(solid, openCylinder(ctx, r, 0.8, seg, inward, Math.PI / 2 + gap, Math.PI * 2 - 2 * gap), [0, -0.4, 0], C.porch);
  }
  // Brick plinth ring hides where the dome meets the curved ground.
  pb.torus(solid, [0, 0.02, 0], h.radius + 0.02, 0.16, C.porch, { segments: 48, rot: [Math.PI / 2, 0, 0] });

  // Porch: two side walls + a vault (outer and inner faces) + half-ring faces at both mouths.
  const { x0, x1 } = h.porch;
  const len = x1 - x0;
  const xm = (x0 + x1) / 2;
  const top = h.door.height;
  for (const sz of [-1, 1]) pb.boxMinMax(solid, [x0, -0.4, sz > 0 ? dw : -dw - 0.4], [x1, top, sz > 0 ? dw + 0.4 : -dw], C.porch);
  // Porch floor (flat in the house frame; the ground curves away under its outer end) with a step at the mouth.
  pb.boxMinMax(solid, [x0, -0.45, -dw], [x1, 0.1, dw], C.floor);
  pb.boxMinMax(solid, [x1, -0.5, -dw - 0.4], [x1 + 0.45, 0.02, dw + 0.4], C.brickLight);
  const vs = ctx.level === 'low' ? 10 : 18;
  pb.custom(solid, vaultGeometry(ctx, dw + 0.4, len, vs, false), [xm, top, 0], C.porch, [0, 0, Math.PI / 2]);
  pb.custom(solid, vaultGeometry(ctx, dw, len, vs, true), [xm, top, 0], C.porch, [0, 0, Math.PI / 2]);
  const ring = ctx.tracker.track(new RingGeometry(dw, dw + 0.4, vs, 1, 0, Math.PI));
  pb.custom(solid, ring, [x1, top, 0], C.brickLight, [0, Math.PI / 2, 0]);
  pb.custom(solid, ring, [x0, top, 0], C.brickLight, [0, -Math.PI / 2, 0]);
  for (const sz of [-1, 1]) pb.boxMinMax(solid, [x1 - 0.02, -0.4, sz > 0 ? dw : -dw - 0.4], [x1 + 0.06, top, sz > 0 ? dw + 0.4 : -dw], C.brickLight);
  // Curtains drawn aside (the doorway is open): gathered lilac drapes inside the outer mouth, a valance on top.
  for (const sz of [-1, 1]) {
    pb.cylinder(solid, [x1 - 0.25, top / 2, sz * (dw - 0.14)], 0.13, top, C.curtain, { segments: 8, scaleZ: 0.8 });
    pb.sphere(solid, [x1 - 0.25, top * 0.55, sz * (dw - 0.1)], [0.08, 0.06, 0.08], C.trim, 6);
  }
  pb.custom(solid, vaultGeometry(ctx, dw - 0.03, 0.12, vs, true), [x1 - 0.25, top + 0.02, 0], C.curtain, [0, 0, Math.PI / 2]);

  // White shuttered window (DBZ frame) on the dome side, with its inside counterpart.
  const wa = rad(118);
  const wy = 1.75;
  const rOut = h.radius * Math.sqrt(1 - (wy / h.height) ** 2);
  const rIn = (h.radius - h.wall) * Math.sqrt(1 - (wy / (h.height - h.wall)) ** 2);
  const yawW = -wa;
  for (const [r, out] of [[rOut + 0.05, true], [rIn - 0.04, false]] as const) {
    const at: XYZ = [Math.cos(wa) * r, wy, Math.sin(wa) * r];
    pb.box(solid, at, [0.1, 1.05, 1.0], C.shutter, [0, yawW, 0]);
    for (let k = 0; k < 5; k++) {
      const y = wy - 0.38 + k * 0.19;
      const d = out ? 0.06 : -0.06;
      pb.box(solid, [Math.cos(wa) * (r + d), y, Math.sin(wa) * (r + d)], [0.03, 0.05, 0.86], C.shutterSlat, [0, yawW, 0]);
    }
    if (!out) pb.box(glow, [Math.cos(wa) * (r - 0.07), wy, Math.sin(wa) * (r - 0.07)], [0.02, 0.7, 0.66], C.cold, [0, yawW, 0]);
  }
  // Small antenna on the top.
  pb.cylinder(solid, [0, h.height + 0.55, 0], 0.04, 1.2, C.antenna, { segments: 6 });
  for (const [y, w] of [[h.height + 0.75, 0.9], [h.height + 1.0, 0.6]] as const) pb.box(solid, [0, y, 0], [w, 0.04, 0.04], C.antenna);
  return meshes;
}

/** Obstacles of the house in its local frame: outer and inner dome walls with the doorway gap, porch walls, furniture. */
function houseObstacle(frame: Matrix4): SphereObstacle {
  const h = PLAN.house;
  const dw = h.door.width / 2;
  const segments: SphereShapeSegment[] = [];
  const ring = (r: number, gapHalf: number, half: number) => {
    const n = 40;
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2;
      const a1 = ((i + 1) / n) * Math.PI * 2;
      const ax = Math.cos(a0) * r;
      const az = Math.sin(a0) * r;
      const bx = Math.cos(a1) * r;
      const bz = Math.sin(a1) * r;
      const inGap = (x: number, z: number) => x > 0 && Math.abs(z) < gapHalf;
      if (inGap(ax, az) || inGap(bx, bz) || inGap((ax + bx) / 2, (az + bz) / 2)) continue;
      segments.push({ ax, az, bx, bz, half });
    }
  };
  // Outer wall at body height (~1 m) and the inner wall (kept off the sloping ceiling).
  ring(h.radius * Math.sqrt(1 - (1 / h.height) ** 2), dw + 0.45, 0.14);
  ring(h.radius - h.wall - 0.55, dw + 0.02, 0.15);
  for (const sz of [-1, 1]) segments.push({ ax: h.porch.x0 - 0.2, az: sz * (dw + 0.2), bx: h.porch.x1, bz: sz * (dw + 0.2), half: 0.2 });
  // Furniture (see buildHouseInterior).
  segments.push({ ax: KITCHEN.x, az: -KITCHEN.half, bx: KITCHEN.x, bz: KITCHEN.half, half: 0.36 });
  segments.push({ ax: BED.x0, az: BED.z, bx: BED.x1, bz: BED.z, half: 0.55 });
  return {
    frame,
    segments,
    circles: [
      { x: TABLE.x, z: TABLE.z, r: TABLE.r + 0.05 },
      ...TABLE.chairs.map(([x, z]) => ({ x, z, r: 0.28 })),
    ],
  };
}

/** Interior layout (local house frame, door at +X). Interpretive: no reference frame shows the inside. */
const KITCHEN = { x: -3.0, half: 1.6 } as const;
const BED = { x0: -1.7, x1: 0.35, z: 2.25 } as const;
const TABLE = { x: 0.5, z: -1.9, r: 0.62, chairs: [[-0.45, -2.05], [1.45, -2.05], [0.5, -0.95]] as Array<[number, number]> } as const;

/** Inside the dome (zone-loaded): kitchen at the back, round table with chairs, bed, rug, hanging lamp. Interpretive. */
function buildHouseInterior(ctx: BuildContext): ZoneBuild {
  const group = new Group();
  group.name = 'house-interior';
  const pb = new PartBuilder(ctx.tracker, ctx.level === 'low' ? 0.5 : 1);
  pb.frame = frameAt(PLAN.house);
  const b = new GeometryBatch();
  const glow = new GeometryBatch();
  const y0 = 0.08; // floor level above the frame origin (the floor patch hugs the sphere just under it)

  // Rug.
  pb.cylinder(b, [0.2, y0 + 0.01, 0.2], 1.35, 0.02, C.rugBorder, { segments: 28 });
  pb.cylinder(b, [0.2, y0 + 0.02, 0.2], 1.15, 0.02, C.rug, { segments: 28 });

  // Kitchen: base cabinets with a worktop, a stove with a pot, a sink, a shelf with jars above.
  const kx = KITCHEN.x;
  const kh = KITCHEN.half;
  pb.boxMinMax(b, [kx - 0.3, y0, -kh], [kx + 0.3, y0 + 0.86, kh], C.cabinet);
  pb.boxMinMax(b, [kx - 0.33, y0 + 0.86, -kh - 0.03], [kx + 0.36, y0 + 0.92, kh + 0.03], C.worktop);
  for (let z = -kh + 0.4; z < kh; z += 0.8) pb.box(b, [kx + 0.31, y0 + 0.45, z], [0.03, 0.66, 0.7], C.cabinetDoor);
  pb.boxMinMax(b, [kx - 0.3, y0 + 0.92, -0.45], [kx + 0.32, y0 + 0.96, 0.45], C.stove);
  for (const z of [-0.2, 0.2]) pb.torus(b, [kx + 0.02, y0 + 0.97, z], 0.13, 0.025, C.burner, { segments: 12, rot: [Math.PI / 2, 0, 0] });
  pb.cylinder(b, [kx + 0.02, y0 + 1.1, -0.2], 0.17, 0.24, C.pot, { segments: 14 });
  pb.boxMinMax(b, [kx - 0.2, y0 + 0.9, 0.75], [kx + 0.22, y0 + 0.94, 1.35], C.steel);
  pb.cylinder(b, [kx - 0.12, y0 + 1.12, 1.05], 0.025, 0.4, C.steel, { segments: 6 });
  pb.boxMinMax(b, [kx - 0.32, y0 + 1.55, -kh + 0.2], [kx - 0.02, y0 + 1.6, kh - 0.2], C.cabinetDoor);
  for (let z = -kh + 0.45; z < kh - 0.3; z += 0.42) pb.cylinder(b, [kx - 0.17, y0 + 1.72, z], 0.09, 0.22, z > 0 ? C.jar : C.pot, { segments: 8 });

  // Round table and chairs (DBZ meals: a white bench and table outside; inside, interpretive).
  pb.cylinder(b, [TABLE.x, y0 + 0.74, TABLE.z], TABLE.r, 0.06, C.white, { segments: 24 });
  pb.cylinder(b, [TABLE.x, y0 + 0.37, TABLE.z], 0.07, 0.72, C.bedWood, { segments: 8 });
  pb.cylinder(b, [TABLE.x, y0 + 0.02, TABLE.z], 0.32, 0.04, C.bedWood, { segments: 12 });
  pb.cylinder(b, [TABLE.x, y0 + 0.8, TABLE.z], 0.16, 0.06, C.pot, { segments: 12 });
  for (const [x, z] of TABLE.chairs) {
    pb.cylinder(b, [x, y0 + 0.45, z], 0.22, 0.06, C.white, { segments: 12 });
    pb.cylinder(b, [x, y0 + 0.22, z], 0.04, 0.44, C.bedWood, { segments: 6 });
  }

  // Bed along the +Z wall: wooden frame, mattress, red blanket, pillow at the headboard (−X end).
  const bx = (BED.x0 + BED.x1) / 2;
  pb.boxMinMax(b, [BED.x0, y0, BED.z - 0.55], [BED.x1, y0 + 0.32, BED.z + 0.55], C.bedWood);
  pb.boxMinMax(b, [BED.x0 + 0.05, y0 + 0.32, BED.z - 0.5], [BED.x1 - 0.05, y0 + 0.52, BED.z + 0.5], C.sheet);
  pb.boxMinMax(b, [bx - 0.45, y0 + 0.52, BED.z - 0.52], [BED.x1 - 0.03, y0 + 0.6, BED.z + 0.52], C.blanket);
  pb.boxMinMax(b, [bx - 0.5, y0 + 0.52, BED.z - 0.53], [bx - 0.42, y0 + 0.61, BED.z + 0.53], C.blanketDark);
  pb.sphere(b, [BED.x0 + 0.35, y0 + 0.62, BED.z], [0.22, 0.1, 0.38], C.pillow, 10);
  pb.boxMinMax(b, [BED.x0 - 0.08, y0, BED.z - 0.6], [BED.x0, y0 + 1.0, BED.z + 0.6], C.bedWood);
  // Bedside table with a small lamp.
  pb.boxMinMax(b, [BED.x0 + 0.05, y0, BED.z - 1.15], [BED.x0 + 0.5, y0 + 0.5, BED.z - 0.7], C.cabinetDoor);
  pb.sphere(glow, [BED.x0 + 0.27, y0 + 0.62, BED.z - 0.92], 0.1, C.bulb, 8);

  // Hanging lamp from the top of the dome.
  const ceil = PLAN.house.height - PLAN.house.wall;
  pb.cylinder(b, [0, (ceil + 2.75) / 2, 0], 0.015, ceil - 2.75, C.antenna, { segments: 4 });
  pb.cylinder(b, [0, 2.7, 0], 0.32, 0.22, C.lampShade, { segments: 16, taper: 0.45 });
  pb.sphere(glow, [0, 2.6, 0], 0.11, C.bulb, 8);

  const outlines = ctx.quality.outlines;
  const solidMesh = batchToMesh(b, ctx.tracker, { name: 'house-interior:solid', material: ctx.materials.toon, receiveShadow: false, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 });
  const glowMesh = batchToMesh(glow, ctx.tracker, { name: 'house-interior:glow', material: ctx.materials.glow });
  if (solidMesh) group.add(solidMesh);
  if (glowMesh) group.add(glowMesh);
  return { object: group, colliders: { floors: [], walls: [] } };
}

function build(ctx: BuildContext): SceneBuild {
  const root = new Group();
  root.name = 'king-kais-planet';
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const solid = new GeometryBatch();
  const smooth = new GeometryBatch();
  const glow = new GeometryBatch();
  const road = new GeometryBatch();
  const detail = new GeometryBatch();
  const obstacles: SphereObstacle[] = [];

  root.add(buildPlanet(ctx));
  buildRoad(ctx, road);
  const patches = new GeometryBatch();
  for (const [spot, r] of [[PLAN.house, PLAN.house.radius + 0.7], [PLAN.shed, PLAN.shed.radius + 0.6], [PLAN.well, 1.4], [PLAN.bench, 1.5]] as const) groundPatch(ctx, patches, spot, r);
  // Wooden floor inside the dome (hugs the sphere, above the contact patch).
  groundPatch(ctx, patches, PLAN.house, PLAN.house.radius - 0.05, 0.08, C.floor);

  // House (canon: a dome of pale yellow bricks with an arched doorway; open doorway and interior interpretive).
  pb.frame = frameAt(PLAN.house);
  for (const m of brickHouse(ctx, pb, solid, glow)) root.add(m);
  obstacles.push(houseObstacle(pb.frame));

  // Small domed outbuilding: unchanged (owner request).
  const s = PLAN.shed;
  pb.frame = frameAt(s);
  domedBuilding(pb, solid, smooth, glow, { radius: s.radius, wallH: s.wallH, domeH: s.domeH, wall: C.shed, dome: C.shedDome, door: [0.9, 1.5], windows: [rad(90), rad(-90)] });
  obstacles.push({ frame: pb.frame, circles: [{ x: 0, z: 0, r: s.radius + 0.12 }] });

  pb.frame = frameAt(PLAN.well);
  well(pb, solid, smooth);
  obstacles.push({ frame: pb.frame, circles: [{ x: 0, z: 0, r: PLAN.well.radius + 0.1 }] });

  pb.frame = frameAt(PLAN.bench);
  bench(pb, detail);
  obstacles.push({ frame: pb.frame, segments: [{ ax: -0.95, az: 0, bx: 0.95, bz: 0, half: 0.25 }, { ax: -0.65, az: 1.05, bx: 0.65, bz: 1.05, half: 0.45 }] });

  // Car on the road (canon: King Kai's car; model and colour interpretive). Its frame sits on the road surface.
  const cr = PLAN.car;
  pb.frame = frameAt(cr, 0.09);
  car(pb, solid, smooth, glow);
  for (const dx of [-1.3, 1.3]) {
    const p = new Vector3(dx, 0, 0).applyMatrix4(pb.frame);
    groundPatch(ctx, patches, { theta: Math.acos(p.y / p.length()), phi: Math.atan2(p.z, p.x) }, 1.45, 0.12, C.roadShadow);
  }
  obstacles.push({ frame: pb.frame, segments: [{ ax: -cr.length / 2 + cr.width / 2, az: 0, bx: cr.length / 2 - cr.width / 2, bz: 0, half: cr.width / 2 + 0.05 }] });

  // King Kai, Bubbles and Gregory between the car and the bench, all with halos (owner request).
  const chars = PLAN.characters;
  for (const [spot, make] of [[chars.kingKai, kingKai], [chars.bubbles, bubbles], [chars.gregory, gregory]] as const) {
    pb.frame = frameAt({ theta: spot.theta, phi: spot.phi, spin: spinToward(spot.theta, spot.phi, chars.face) });
    if (make === bubbles) pb.frame.multiply(new Matrix4().makeScale(1.3, 1.3, 1.3));
    make(pb, smooth, glow);
    groundPatch(ctx, patches, spot, spot.radius + 0.25);
    obstacles.push({ frame: pb.frame, circles: [{ x: 0, z: 0, r: spot.radius }] });
  }

  // Trees: radial, round dark-green crowns; trunks of the walkable ones block the player.
  const rnd = ctx.random;
  const farTrees = new GeometryBatch();
  for (const [t, p, sc] of PLAN.trees) {
    const spot: SurfaceSpot = { theta: rad(t), phi: rad(p), spin: rnd() * Math.PI * 2 };
    pb.frame = frameAt(spot);
    const near = spot.theta < rad(50);
    tree(pb, near ? smooth : farTrees, near ? solid : farTrees, sc, rnd);
    groundPatch(ctx, patches, spot, 2.4 * sc);
    obstacles.push({ frame: pb.frame, circles: [{ x: 0, z: 0, r: 0.45 * sc }] });
  }
  pb.frame = null;

  const outlines = ctx.quality.outlines;
  const add = (m: Object3D | null) => m && root.add(m);
  add(batchToMesh(road, ctx.tracker, { name: 'road', material: ctx.materials.toon, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 25 }));
  add(batchToMesh(patches, ctx.tracker, { name: 'surface:contact', material: ctx.materials.toon }));
  add(batchToMesh(solid, ctx.tracker, { name: 'surface:solid', material: ctx.materials.toon, castShadow: true, receiveShadow: true, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 }));
  add(batchToMesh(smooth, ctx.tracker, { name: 'surface:smooth', material: ctx.materials.toon, castShadow: true, receiveShadow: true, outlineMaterial: outlines ? ctx.materials.outline : undefined }));
  add(batchToMesh(farTrees, ctx.tracker, { name: 'surface:trees', material: ctx.materials.toon, receiveShadow: true, outlineMaterial: outlines ? ctx.materials.outline : undefined }));
  add(batchToMesh(glow, ctx.tracker, { name: 'surface:glow', material: ctx.materials.glow }));
  const detailMesh = batchToMesh(detail, ctx.tracker, { name: 'surface:detail', material: ctx.materials.toon, castShadow: !low, receiveShadow: true, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 });
  add(detailMesh);

  // Environment: Other World — lilac/pink sky, warm fill from the golden clouds below.
  const sunDirection = new Vector3(0.42, 0.82, 0.38).normalize();
  const lights = createDaylight(ctx, sunDirection, R + 8, { sky: C.fillSky, ground: C.fillGround });
  root.add(lights.group);
  root.add(createSky(ctx, { top: C.skyTop, horizon: C.skyHorizon, sunDirection }));
  for (const o of cloudSea(ctx)) root.add(o);

  return {
    root,
    // Whole-planet walking: radial gravity on the sphere, obstacles in the objects' own frames.
    colliders: { floors: [], walls: [] },
    sphereGround: { center: CENTER, radius: R, obstacles },
    details: detailMesh ? [{ object: detailMesh, center: new Vector3(0, R, 0) }] : [],
    interiors: { house: { zones: ['house'], build: () => buildHouseInterior(ctx) } },
    animate: [],
    sunDirection,
    fogColor: C.fog,
  };
}

export const scene: SceneModule = { definition, build };
