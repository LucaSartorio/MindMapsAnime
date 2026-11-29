import { BufferAttribute, CanvasTexture, CircleGeometry, Color, Group, Matrix4, Mesh, MeshToonMaterial, Quaternion, RepeatWrapping, SphereGeometry, SRGBColorSpace, Vector3, type Object3D } from 'three';
import { GeometryBatch, batchToMesh, type ColorSpec } from '../../../engine/batch';
import type { WallBox } from '../../../engine/collision';
import type { BuildContext, SceneBuild, SceneModule } from '../../../engine/sceneModule';
import { createDaylight, createSky } from '../../../primitives/environment';
import { PartBuilder, type XYZ } from '../../../primitives/parts';
import { frameBoxCollider, frameRingColliders, sphereCapFloor, surfaceFrame } from '../../../primitives/planet';
import { definition, PLAN, R, roadPlaneNormal, WALK_ANGLE, type SurfaceSpot } from './config';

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
  road: '#f5f1f7',
  roadEdge: '#c9bbd6',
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
  car: '#d8413a',
  carDark: '#b2322c',
  carRoof: '#f3efe6',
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

/** Road band: a closed cylinder slightly wider than the sphere around the road's great circle; pale with lilac edges. */
function buildRoad(pb: PartBuilder, b: GeometryBatch): void {
  const m = new Vector3(...roadPlaneNormal());
  const half = PLAN.road.width / 2;
  const edge = new Color(C.roadEdge);
  const mid = new Color(C.road);
  const color: ColorSpec = (p) => (Math.abs(p.dot(m)) > half - 0.4 ? edge : mid);
  const tilt = -Math.acos(m.y); // rotation about X taking +Y onto the plane normal (normal has no X component)
  pb.cylinder(b, [0, 0, 0], R + 0.07, PLAN.road.width, color, { segments: 160, rot: [tilt, 0, 0] });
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

/** A rounded 1950s-style sedan (shape interpretive), length along local X, ~5 m. */
function car(pb: PartBuilder, solid: GeometryBatch, smooth: GeometryBatch, glow: GeometryBatch): void {
  const L = PLAN.car.length;
  const W = PLAN.car.width;
  pb.box(solid, [0, 0.66, 0], [L, 0.56, W], C.car);
  pb.box(solid, [0, 0.42, 0], [L - 0.3, 0.12, W + 0.02], C.carDark);
  pb.cylinder(smooth, [L * 0.3, 0.9, 0], W / 2 - 0.02, L * 0.38, C.car, { segments: 16, rot: [0, 0, Math.PI / 2], scaleZ: 0.4 });
  // Cabin: white roof over dark glass.
  pb.box(glow, [-0.25, 1.17, 0], [2.3, 0.5, W - 0.24], C.carGlass);
  pb.box(solid, [-0.25, 1.47, 0], [2.0, 0.12, W - 0.3], C.carRoof);
  for (const x of [-1.32, 0.82]) pb.box(solid, [x, 1.17, 0], [0.12, 0.52, W - 0.26], C.carRoof);
  // Tail fins, bumpers, lights.
  for (const z of [-W / 2 + 0.12, W / 2 - 0.12]) {
    pb.prism(solid, [-L / 2 + 0.45, 0.94, z], [0.9, 0.32, 0.14], C.car, [0, 0, 0]);
    pb.sphere(glow, [L / 2 + 0.01, 0.74, z * 0.85], 0.13, C.lamp, 8);
    pb.sphere(glow, [-L / 2 - 0.01, 0.74, z * 0.85], 0.1, C.carDark, 8);
  }
  pb.box(solid, [L / 2 + 0.05, 0.46, 0], [0.12, 0.16, W + 0.06], C.chrome);
  pb.box(solid, [-L / 2 - 0.05, 0.46, 0], [0.12, 0.16, W + 0.06], C.chrome);
  for (const x of [-L * 0.32, L * 0.31]) {
    for (const z of [-W / 2 + 0.05, W / 2 - 0.05]) {
      pb.cylinder(solid, [x, 0.38, z], 0.38, 0.28, C.tyre, { segments: 14, rot: [Math.PI / 2, 0, 0] });
      pb.cylinder(solid, [x, 0.38, z + Math.sign(z) * 0.15], 0.2, 0.03, C.white, { segments: 12, rot: [Math.PI / 2, 0, 0] });
    }
  }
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
  const walls: WallBox[] = [];

  root.add(buildPlanet(ctx));
  buildRoad(pb, road);
  const patches = new GeometryBatch();
  for (const [spot, r] of [[PLAN.house, PLAN.house.radius + 0.9], [PLAN.shed, PLAN.shed.radius + 0.6], [PLAN.well, 1.4], [PLAN.bench, 1.5]] as const) groundPatch(ctx, patches, spot, r);

  // House (canon: domed building; proportions and colours of the dome interpretive).
  const h = PLAN.house;
  pb.frame = frameAt(h);
  domedBuilding(pb, solid, smooth, glow, { radius: h.radius, wallH: h.wallH, domeH: h.domeH, wall: C.wall, dome: C.dome, door: [1.2, 2.1], windows: [rad(55), rad(-55), rad(125), rad(-125), rad(180)] });
  walls.push(...frameRingColliders(pb.frame, h.radius + 0.1, 16, -1, h.wallH + 1));

  const s = PLAN.shed;
  pb.frame = frameAt(s);
  domedBuilding(pb, solid, smooth, glow, { radius: s.radius, wallH: s.wallH, domeH: s.domeH, wall: C.shed, dome: C.shedDome, door: [0.9, 1.5], windows: [rad(90), rad(-90)] });
  walls.push(...frameRingColliders(pb.frame, s.radius + 0.1, 12, -1, s.wallH + 1));

  pb.frame = frameAt(PLAN.well);
  well(pb, solid, smooth);
  walls.push(frameBoxCollider(pb.frame, [-PLAN.well.radius, -1, -PLAN.well.radius], [PLAN.well.radius, 2.2, PLAN.well.radius]));

  pb.frame = frameAt(PLAN.bench);
  bench(pb, detail);
  walls.push(frameBoxCollider(pb.frame, [-0.95, -1, -0.24], [0.95, 0.9, 1.48]));

  // Car on the road (canon: King Kai's car; model and colour interpretive). Its frame sits on the road band.
  const cr = PLAN.car;
  pb.frame = frameAt(cr, 0.07);
  car(pb, solid, smooth, glow);
  for (const dx of [-1.3, 1.3]) {
    const p = new Vector3(dx, 0, 0).applyMatrix4(pb.frame);
    groundPatch(ctx, patches, { theta: Math.acos(p.y / p.length()), phi: Math.atan2(p.z, p.x) }, 1.45, 0.1, C.roadShadow);
  }
  walls.push(frameBoxCollider(pb.frame, [-cr.length / 2 - 0.1, -1, -cr.width / 2 - 0.05], [cr.length / 2 + 0.1, 1.6, cr.width / 2 + 0.05]));

  // Trees: radial, round dark-green crowns; trunks of the walkable ones block the player.
  const rnd = ctx.random;
  const farTrees = new GeometryBatch();
  for (const [t, p, sc] of PLAN.trees) {
    const spot: SurfaceSpot = { theta: rad(t), phi: rad(p), spin: rnd() * Math.PI * 2 };
    pb.frame = frameAt(spot);
    const near = spot.theta < rad(50);
    tree(pb, near ? smooth : farTrees, near ? solid : farTrees, sc, rnd);
    groundPatch(ctx, patches, spot, 2.4 * sc);
    if (spot.theta < WALK_ANGLE + 0.05) walls.push(frameBoxCollider(pb.frame, [-0.45 * sc, -1, -0.45 * sc], [0.45 * sc, 2.4 * sc, 0.45 * sc]));
  }
  pb.frame = null;

  const outlines = ctx.quality.outlines;
  const add = (m: Object3D | null) => m && root.add(m);
  add(batchToMesh(road, ctx.tracker, { name: 'road', material: ctx.materials.toon }));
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
    colliders: { floors: [sphereCapFloor(CENTER, R, WALK_ANGLE)], walls },
    details: detailMesh ? [{ object: detailMesh, center: new Vector3(0, R, 0) }] : [],
    interiors: {},
    animate: [],
    sunDirection,
    fogColor: C.fog,
  };
}

export const scene: SceneModule = { definition, build };
