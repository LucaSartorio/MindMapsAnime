import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, Group, LatheGeometry, Mesh, MeshToonMaterial, PlaneGeometry, SRGBColorSpace, Vector2, Vector3, type Object3D } from 'three';
import { GeometryBatch, batchToMesh, type ColorSpec } from '../../../engine/batch';
import type { WallBox, FloorRect } from '../../../engine/collision';
import type { BuildContext, SceneBuild, SceneModule } from '../../../engine/sceneModule';
import { gableRoof } from '../../../primitives/architecture';
import { createDaylight, createSky } from '../../../primitives/environment';
import { PartBuilder } from '../../../primitives/parts';
import { definition, PLAN } from './config';

/**
 * Ichiraku Ramen — procedural builder (reference-driven, see docs/explorer3d/naruto-ichiraku-ramen.md). Everything is
 * generated from numbers: no model, no image file. The lettering (noren, lantern, menu tags) is drawn on small canvas
 * textures at run time with the system font.
 */
const C = {
  plaster: '#efe1bf',
  plasterShade: '#e3cfa6',
  innerWall: '#efd59c',
  wood: '#8a5a38',
  woodDark: '#6b4329',
  woodLight: '#b07a4c',
  roof: '#4d5a6b',
  roofDark: '#3c4757',
  ridge: '#353f4d',
  canopy: '#5f9a93',
  canopyRib: '#4d8279',
  canopyUnder: '#7fb3aa',
  counterTop: '#ff9886',
  counterFront: '#fb8c79',
  counterEdge: '#e8705f',
  stoolSeat: '#c8413a',
  steel: '#b9c1c8',
  steelDark: '#8b949d',
  pot: '#cfd6dc',
  stove: '#596069',
  floor: '#b9a27c',
  floorTile: '#a99170',
  ceiling: '#e6d3a8',
  glass: '#4c6684',
  glassLight: '#8fb0cc',
  lamp: '#fff1c2',
  bowl: '#fbf8f0',
  bowlRim: '#d2483d',
  broth: '#d9a25b',
  chopsticks: '#e4c99a',
  lanternRed: '#d63a2f',
  lanternCap: '#2c2a2a',
  street: '#d8c39b',
  streetDark: '#c9b289',
  ground: '#b9a57c',
  grass: '#8fbf62',
  leaf: '#3f8f45',
  leafLight: '#57a957',
  trunk: '#7a5235',
  tank: '#b8c1c8',
  tankBand: '#8e98a1',
  shutter: '#a06d46',
  shutterDark: '#86593a',
  pole: '#7b6047',
  wire: '#3a3430',
  skyTop: '#6eb1ea',
  skyHorizon: '#d9eef8',
  fillSky: '#d6ecff',
  fillGround: '#b39a70',
  ink: '#c8322b',
  noren: '#f4ecd8',
  tag: '#fbf7ec',
  tagInk: '#2a2422',
} as const;

const S = PLAN.shop;
const W = S.wall;
const col = (hex: string) => new Color(hex);

/** Colour that alternates along an axis (standing seams, tile rows, shutter slats). */
function stripes(a: string, b: string, axis: 'x' | 'y' | 'z', period: number, ratio = 0.5): ColorSpec {
  const ca = col(a);
  const cb = col(b);
  return (p) => {
    const v = axis === 'x' ? p.x : axis === 'y' ? p.y : p.z;
    const f = ((v / period) % 1 + 1) % 1;
    return f < ratio ? ca : cb;
  };
}

const JP_FONT = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Serif CJK JP", "Noto Sans CJK JP", "Noto Sans JP", "WenQuanYi Zen Hei", serif';

function canvasTexture(ctx: BuildContext, w: number, h: number, paint: (g: CanvasRenderingContext2D, w: number, h: number) => void): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d');
  if (g) paint(g, w, h);
  const tex = ctx.tracker.track(new CanvasTexture(canvas));
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function toonMap(ctx: BuildContext, map: CanvasTexture, doubleSided = false): MeshToonMaterial {
  return ctx.tracker.track(new MeshToonMaterial({ map, gradientMap: ctx.materials.toon.gradientMap, side: doubleSided ? DoubleSide : undefined }));
}

/* ----------------------------------------------------------------------------------------------- noren curtains */

/** "ラーメン一楽", one character per panel, red on cream (anime: the noren row of the shop front). */
const NOREN_TEXT = ['ラ', 'ー', 'メ', 'ン', '一', '楽'];

function norenMesh(ctx: BuildContext): Mesh {
  const n = PLAN.noren;
  const cell = ctx.level === 'low' ? 128 : 256;
  const texH = Math.round(cell * ((n.top - n.bottom) / ((n.x1 - n.x0) / n.panels)));
  const tex = canvasTexture(ctx, cell * n.panels, texH, (g, w, h) => {
    g.fillStyle = C.noren;
    g.fillRect(0, 0, w, h);
    g.fillStyle = C.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold ${Math.round(h * 0.62)}px ${JP_FONT}`;
    g.strokeStyle = C.ink;
    g.lineWidth = Math.max(2, h * 0.045);
    g.lineJoin = 'round';
    NOREN_TEXT.forEach((ch, i) => {
      g.fillText(ch, (i + 0.5) * cell, h * 0.54);
      g.strokeText(ch, (i + 0.5) * cell, h * 0.54);
    });
    // Faint fold shading at the panel edges (cloth), drawn on the texture — no image involved.
    g.fillStyle = 'rgba(120, 96, 60, 0.10)';
    for (let i = 0; i < n.panels; i++) {
      g.fillRect(i * cell, 0, cell * 0.06, h);
      g.fillRect((i + 1) * cell - cell * 0.06, 0, cell * 0.06, h);
    }
  });
  // One geometry for the whole row: each panel is a slightly billowed quad strip with its own slice of the texture.
  const rows = 4;
  const pos: number[] = [];
  const uv: number[] = [];
  const pw = (n.x1 - n.x0) / n.panels;
  const gap = 0.035;
  for (let i = 0; i < n.panels; i++) {
    const xa = n.x0 + i * pw + gap;
    const xb = n.x0 + (i + 1) * pw - gap;
    const ua = i / n.panels;
    const ub = (i + 1) / n.panels;
    const sway = (i % 2 ? 1 : -1) * 0.025;
    const at = (r: number, side: 0 | 1): [number, number, number, number, number] => {
      const t = r / rows; // 0 = top
      const y = n.top - t * (n.top - n.bottom);
      const z = n.z + Math.sin(t * Math.PI * 0.5) * 0.06 + sway * t;
      return [side ? xb : xa, y, z, side ? ub : ua, 1 - t];
    };
    for (let r = 0; r < rows; r++) {
      const a = at(r, 0);
      const b = at(r, 1);
      const c = at(r + 1, 1);
      const d = at(r + 1, 0);
      for (const v of [a, d, c, a, c, b]) {
        pos.push(v[0], v[1], v[2]);
        uv.push(v[3], v[4]);
      }
    }
  }
  const geo = ctx.tracker.track(new BufferGeometry());
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  geo.computeVertexNormals();
  const mesh = new Mesh(geo, toonMap(ctx, tex, true));
  mesh.name = 'noren';
  mesh.castShadow = true;
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/* ----------------------------------------------------------------------------------------------- paper lantern */

function lanternMesh(ctx: BuildContext): Mesh {
  const L = PLAN.lantern;
  const tex = canvasTexture(ctx, ctx.level === 'low' ? 256 : 512, ctx.level === 'low' ? 128 : 256, (g, w, h) => {
    g.fillStyle = '#fbf7ee';
    g.fillRect(0, 0, w, h);
    // Paper ribs.
    g.fillStyle = 'rgba(150, 130, 100, 0.25)';
    for (let k = 1; k < 14; k++) g.fillRect(0, (k / 14) * h, w, Math.max(1, h / 160));
    // 一楽 stacked vertically on the front (u = 0.5, turned to face the street below).
    g.fillStyle = C.ink;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold ${Math.round(h * 0.34)}px ${JP_FONT}`;
    g.strokeStyle = C.ink;
    g.lineWidth = Math.max(2, h * 0.03);
    g.lineJoin = 'round';
    for (const [ch, y] of [['一', 0.27], ['楽', 0.66]] as const) {
      g.fillText(ch, w * 0.5, h * y);
      g.strokeText(ch, w * 0.5, h * y);
    }
  });
  const pts: Vector2[] = [];
  const steps = ctx.level === 'low' ? 8 : 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = L.radius * (0.62 + 0.38 * Math.sin(t * Math.PI));
    pts.push(new Vector2(r, (t - 0.5) * L.height));
  }
  const geo = ctx.tracker.track(new LatheGeometry(pts, ctx.level === 'low' ? 16 : 28));
  const mesh = new Mesh(geo, toonMap(ctx, tex));
  mesh.name = 'lantern';
  mesh.position.set(L.x, L.y, L.z);
  // Lathe u = 0.5 faces −Z: turn it to the street (+Z), a little towards the open front.
  mesh.rotation.y = Math.PI - 0.35;
  mesh.castShadow = true;
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/* ----------------------------------------------------------------------------------------------- menu tags */

const MENU = ['ラーメン', 'みそ', 'しお', 'とんこつ', 'チャーシュー', 'ぎょうざ', 'ビール', 'コーラ'];

function menuMesh(ctx: BuildContext): Mesh {
  const w0 = 2.0;
  const h0 = 0.78;
  const tex = canvasTexture(ctx, ctx.level === 'low' ? 512 : 1024, ctx.level === 'low' ? 196 : 392, (g, w, h) => {
    g.fillStyle = C.innerWall;
    g.fillRect(0, 0, w, h);
    const n = MENU.length;
    const tw = w / (n + 1.2);
    MENU.forEach((label, i) => {
      const x = tw * 0.4 + i * tw * 1.08;
      g.fillStyle = C.tag;
      g.fillRect(x, h * 0.04, tw * 0.82, h * 0.92);
      g.strokeStyle = 'rgba(80, 60, 40, 0.35)';
      g.lineWidth = Math.max(1, w / 512);
      g.strokeRect(x, h * 0.04, tw * 0.82, h * 0.92);
      g.fillStyle = C.tagInk;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const chars = [...label];
      const size = Math.min(tw * 0.62, (h * 0.84) / Math.max(4, chars.length));
      g.font = `${Math.round(size)}px ${JP_FONT}`;
      chars.forEach((ch, k) => g.fillText(ch, x + tw * 0.41, h * 0.1 + size * (k + 0.5)));
    });
  });
  const geo = ctx.tracker.track(new PlaneGeometry(w0, h0));
  const mesh = new Mesh(geo, toonMap(ctx, tex));
  mesh.name = 'menu-tags';
  // On the kitchen's back wall above the bowl shelves, facing the counter and the street (+Z).
  const k = PLAN.kitchen.sink;
  mesh.position.set((k.x0 + k.x1 - W) / 2, 2.45, S.z0 + W + 0.012);
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

/* ----------------------------------------------------------------------------------------------- shop */

interface Out {
  solid: GeometryBatch;
  /** The counter: lit but never darkened by the ceiling's shadow (anime: a bright salmon-red counter under the roof). */
  counter: GeometryBatch;
  smooth: GeometryBatch;
  glow: GeometryBatch;
  detail: GeometryBatch;
  walls: WallBox[];
}

const boxCollider = (x0: number, x1: number, z0: number, z1: number, y0 = 0, y1 = 3, tag?: string): WallBox => ({ minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1, tag });

function bowl(pb: PartBuilder, b: GeometryBatch, x: number, y: number, z: number, r = 0.15): void {
  pb.cylinder(b, [x, y + 0.06, z], r, 0.12, C.bowl, { taper: 1.0, segments: 14 });
  pb.cylinder(b, [x, y + 0.115, z], r * 1.02, 0.018, C.bowlRim, { segments: 14 });
  pb.cylinder(b, [x, y + 0.112, z], r * 0.9, 0.012, C.broth, { segments: 14 });
}

function shop(ctx: BuildContext, pb: PartBuilder, o: Out): void {
  const { solid, smooth, glow, detail, walls } = o;
  const low = ctx.level === 'low';
  const H = S.groundH;
  const F = PLAN.front;
  // Ground floor: side walls, back wall (outside plaster, inside ochre: two thin layers), wooden corner posts.
  for (const x of [S.x0, S.x1 - W]) {
    pb.boxMinMax(solid, [x, 0, S.z0], [x + W, H, S.z1], C.plaster);
    const inner = x < 0 ? x + W : x - 0.005;
    pb.boxMinMax(solid, [inner, 0.02, S.z0 + W], [inner + 0.005, H - 0.02, S.z1 - 0.25], C.innerWall);
  }
  pb.boxMinMax(solid, [S.x0, 0, S.z0], [S.x1, H, S.z0 + W], C.plaster);
  pb.boxMinMax(solid, [S.x0 + W, 0.02, S.z0 + W], [S.x1 - W, H - 0.02, S.z0 + W + 0.005], C.innerWall);
  walls.push(boxCollider(S.x0, S.x0 + W, S.z0, S.z1), boxCollider(S.x1 - W, S.x1, S.z0, S.z1), boxCollider(S.x0, S.x1, S.z0, S.z0 + W));
  for (const x of [S.x0 - 0.04, S.x1 - 0.24]) pb.boxMinMax(solid, [x, 0, S.z1 - 0.28], [x + 0.28, H + 0.05, S.z1 + 0.02], C.wood);
  // Wooden base band and floor (pale tiles).
  for (const x of [S.x0 - 0.02, S.x1 - 0.02]) pb.boxMinMax(solid, [x, 0, S.z0 - 0.02], [x + 0.04, 0.45, S.z1 - 0.28], C.woodDark);
  pb.boxMinMax(solid, [S.x0 + W, -0.05, S.z0 + W], [S.x1 - W, 0.01, S.z1], stripes(C.floor, C.floorTile, 'x', 0.6, 0.94));
  // Lintel over the open front and the fascia up to the first floor.
  pb.boxMinMax(solid, [S.x0, F.lintelY, S.z1 - 0.26], [S.x1, F.lintelY + 0.16, S.z1 + 0.02], C.wood);
  pb.boxMinMax(solid, [S.x0, F.lintelY + 0.16, S.z1 - 0.2], [S.x1, H, S.z1 - 0.02], C.plaster);
  pb.boxMinMax(solid, [S.x0, H - 0.1, S.z1 - 0.24], [S.x1, H + 0.04, S.z1 + 0.02], C.wood);
  // Ceiling of the shop.
  pb.boxMinMax(solid, [S.x0 + W, H - 0.04, S.z0 + W], [S.x1 - W, H, S.z1 - 0.2], C.ceiling);
  for (let x = S.x0 + 0.9; x < S.x1 - 0.5; x += 1.6) pb.boxMinMax(solid, [x, H - 0.16, S.z0 + W], [x + 0.14, H - 0.04, S.z1 - 0.2], C.woodLight);

  // Counter: red top over a red-salmon front (anime), wooden kick plate.
  const K = PLAN.counter;
  const cb = o.counter;
  pb.boxMinMax(cb, [K.x0, 0, K.zBack], [K.x1, K.top - 0.06, K.zFront], C.counterFront);
  pb.boxMinMax(cb, [K.x0, K.top - 0.06, K.zBack - 0.04], [K.x1 + 0.03, K.top, K.zFront + 0.1], C.counterTop);
  pb.boxMinMax(cb, [K.x0, 0, K.zFront - 0.03], [K.x1, 0.16, K.zFront + 0.02], C.counterEdge);
  // Raised serving ledge on the kitchen side.
  pb.boxMinMax(cb, [K.x0, K.top, K.zBack - 0.04], [K.x1, K.top + 0.18, K.zBack + 0.08], C.counterEdge);
  walls.push(boxCollider(K.x0, K.x1, K.zBack - 0.04, K.zFront + 0.1, 0, K.top + 0.18, 'counter'));

  // Stools: red round seats on steel posts.
  const st = PLAN.stools;
  for (const x of st.xs) {
    pb.cylinder(smooth, [x, st.seat - 0.05, st.z], st.radius, 0.1, C.stoolSeat, { segments: 16 });
    pb.cylinder(solid, [x, (st.seat - 0.1) / 2, st.z], 0.035, st.seat - 0.1, C.steelDark, { segments: 8 });
    pb.cylinder(solid, [x, 0.02, st.z], 0.17, 0.04, C.steelDark, { segments: 12 });
    walls.push(boxCollider(x - st.radius, x + st.radius, st.z - st.radius, st.z + st.radius, 0, st.seat, 'stool'));
  }

  // Bowls, chopstick holders and condiments on the counter (details).
  for (const [i, x] of st.xs.entries()) {
    if (i % 2 === 0) bowl(pb, detail, x + 0.05, K.top, K.zFront - 0.22);
    pb.cylinder(detail, [x + 0.42, K.top + 0.09, K.zBack + 0.18], 0.045, 0.18, C.woodLight, { segments: 8 });
    for (let k = 0; k < 5; k++) pb.box(detail, [x + 0.42 + (k - 2) * 0.012, K.top + 0.22, K.zBack + 0.18], [0.008, 0.12, 0.008], C.chopsticks);
    if (i % 2 === 1) {
      pb.cylinder(detail, [x + 0.25, K.top + 0.07, K.zBack + 0.2], 0.03, 0.14, '#7a2b20', { segments: 8 });
      pb.cylinder(detail, [x + 0.31, K.top + 0.06, K.zBack + 0.2], 0.03, 0.12, '#e8d9b5', { segments: 8 });
    }
  }

  // Kitchen: stove block with three big stock pots, extractor hood with its duct, sink and shelves, prep table.
  const k = PLAN.kitchen;
  pb.boxMinMax(solid, [k.stove.x0, 0, k.stove.z0], [k.stove.x1, k.stove.top - 0.05, k.stove.z1], C.stove);
  pb.boxMinMax(solid, [k.stove.x0 - 0.02, k.stove.top - 0.05, k.stove.z0], [k.stove.x1 + 0.02, k.stove.top, k.stove.z1 + 0.03], C.steel);
  walls.push(boxCollider(k.stove.x0, k.stove.x1, k.stove.z0, k.stove.z1 + 0.03, 0, 1.6, 'stove'));
  for (const [x, r, h] of [[-2.8, 0.34, 0.62], [-1.75, 0.3, 0.5], [-0.65, 0.36, 0.7]] as const) {
    const zc = (k.stove.z0 + k.stove.z1) / 2;
    pb.cylinder(smooth, [x, k.stove.top + h / 2, zc], r, h, C.pot, { segments: 18 });
    pb.cylinder(solid, [x, k.stove.top + h + 0.02, zc], r * 1.03, 0.04, C.steelDark, { segments: 18 });
    pb.box(solid, [x, k.stove.top + h + 0.07, zc], [0.12, 0.06, 0.04], C.steelDark);
  }
  const hoodY = 2.05;
  pb.squareFrustum(solid, [(k.stove.x0 + k.stove.x1) / 2, hoodY + 0.3, k.stove.z0 + 0.5], [(k.stove.x1 - k.stove.x0) / 2 + 0.05, 0.6, 0.55], C.steel, 0.45);
  pb.boxMinMax(solid, [-1.75, hoodY + 0.6, k.stove.z0 + W], [-0.9, H - 0.04, k.stove.z0 + 0.7], C.steelDark);
  pb.boxMinMax(solid, [k.sink.x0, 0, k.sink.z0], [k.sink.x1 - W, k.sink.top, k.sink.z1], C.steel);
  pb.boxMinMax(solid, [k.sink.x0 + 0.3, k.sink.top - 0.02, k.sink.z0 + 0.1], [k.sink.x0 + 1.0, k.sink.top + 0.005, k.sink.z1 - 0.1], C.steelDark);
  walls.push(boxCollider(k.sink.x0, k.sink.x1, k.sink.z0, k.sink.z1, 0, 1.6, 'sink'));
  for (const y of [1.45, 1.9]) {
    pb.boxMinMax(solid, [k.sink.x0, y, k.sink.z0 + W], [k.sink.x1 - W, y + 0.04, k.sink.z0 + 0.5], C.woodLight);
    for (let x = k.sink.x0 + 0.2; x < k.sink.x1 - 0.4; x += 0.38) bowl(pb, detail, x, y + 0.04, k.sink.z0 + 0.36, 0.13);
  }
  pb.boxMinMax(solid, [k.table.x0, 0, k.table.z0], [k.table.x1, k.table.top, k.table.z1], C.woodLight);
  walls.push(boxCollider(k.table.x0, k.table.x1, k.table.z0, k.table.z1, 0, 1.2, 'table'));
  for (let z = k.table.z0 + 0.3; z < k.table.z1; z += 0.5) bowl(pb, detail, (k.table.x0 + k.table.x1) / 2, k.table.top, z, 0.14);

  // Pendant lamps over the counter (warm, unlit material).
  for (const x of [-2.2, 0.0, 2.0]) {
    pb.cylinder(solid, [x, H - 0.25, (K.zFront + K.zBack) / 2], 0.01, 0.42, C.wire, { segments: 4 });
    pb.cylinder(solid, [x, H - 0.52, (K.zFront + K.zBack) / 2], 0.26, 0.16, C.lanternCap, { segments: 16, taper: 0.4 });
    pb.sphere(glow, [x, H - 0.6, (K.zFront + K.zBack) / 2], 0.1, C.lamp, 10);
  }

  // Upper storey over the back of the house (closed: living quarters, interpretive) and the front roof terrace.
  const yU = H;
  const U1 = yU + S.upperH;
  pb.boxMinMax(solid, [S.x0, yU, S.upperZ0], [S.x1, U1, S.upperZ1], C.plaster);
  // Timber frame: posts, mid rail, top beam on the street face.
  for (const x of [S.x0 - 0.02, -1.35, 1.35, S.x1 - 0.18]) pb.boxMinMax(solid, [x, yU, S.upperZ1 - 0.02], [x + 0.2, U1, S.upperZ1 + 0.04], C.wood);
  pb.boxMinMax(solid, [S.x0 - 0.02, U1 - 0.18, S.upperZ1 - 0.02], [S.x1 + 0.02, U1, S.upperZ1 + 0.05], C.wood);
  // Windows (two-pane, with a sill).
  for (const xc of [-2.65, 0, 2.65]) {
    pb.boxMinMax(glow, [xc - 0.62, yU + 0.75, S.upperZ1 + 0.01], [xc + 0.62, yU + 1.95, S.upperZ1 + 0.03], (p) => (p.y > yU + 1.55 ? col(C.glassLight) : col(C.glass)));
    pb.boxMinMax(solid, [xc - 0.05, yU + 0.75, S.upperZ1 + 0.02], [xc + 0.05, yU + 1.95, S.upperZ1 + 0.06], C.woodDark);
    pb.boxMinMax(solid, [xc - 0.72, yU + 0.66, S.upperZ1 + 0.0], [xc + 0.72, yU + 0.76, S.upperZ1 + 0.12], C.woodDark);
  }
  for (const x of [S.x0 - 0.02, S.x1 + 0.0]) {
    // Side windows.
    pb.boxMinMax(glow, [x - 0.01, yU + 0.8, -4.3], [x + 0.03, yU + 1.85, -3.2], C.glass);
  }
  gableRoof(pb, solid, {
    minX: S.x0,
    maxX: S.x1,
    minZ: S.upperZ0,
    maxZ: S.upperZ1,
    y: U1,
    rise: S.roofRise,
    overhang: 0.5,
    ridge: 'x',
    roofColor: stripes(C.roof, C.roofDark, 'x', 0.32, 0.8),
    gableColor: C.plaster,
  });
  pb.box(solid, [0, U1 + S.roofRise + 0.12, (S.upperZ0 + S.upperZ1) / 2], [S.x1 - S.x0 + 1.1, 0.18, 0.26], C.ridge);
  // Terrace floor, parapet rails and the two water tanks (anime: tanks on the roof, rails over the canopy).
  pb.boxMinMax(solid, [S.x0, yU, S.upperZ1], [S.x1, yU + 0.08, S.z1], C.plasterShade);
  for (let x = S.x0 + 0.1; x <= S.x1 - 0.05; x += 0.55) pb.box(solid, [x, yU + 0.5, S.z1 - 0.08], [0.06, 0.84, 0.06], C.woodDark);
  for (const z of [S.upperZ1 + 0.3, -1.2, -0.25]) for (const x of [S.x0 + 0.08, S.x1 - 0.08]) pb.box(solid, [x, yU + 0.5, z], [0.06, 0.84, 0.06], C.woodDark);
  for (const y of [yU + 0.9, yU + 0.5]) {
    pb.boxMinMax(solid, [S.x0, y - 0.04, S.z1 - 0.12], [S.x1, y + 0.04, S.z1 - 0.04], C.woodDark);
    for (const x of [S.x0 + 0.04, S.x1 - 0.12]) pb.boxMinMax(solid, [x, y - 0.04, S.upperZ1], [x + 0.08, y + 0.04, S.z1 - 0.04], C.woodDark);
  }
  const T = PLAN.terrace;
  for (const [x, z] of T.tanks) {
    for (const [dx, dz] of [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]] as const) pb.box(solid, [x + dx, yU + 0.25, z + dz], [0.06, 0.36, 0.06], C.tankBand);
    pb.cylinder(smooth, [x, yU + 0.43 + T.tankH / 2, z], T.tankR, T.tankH, C.tank, { segments: 18 });
    pb.sphere(smooth, [x, yU + 0.43 + T.tankH, z], [T.tankR, T.tankR * 0.45, T.tankR], C.tank, 16);
    for (const f of [0.25, 0.75]) pb.cylinder(solid, [x, yU + 0.43 + T.tankH * f, z], T.tankR * 1.03, 0.05, C.tankBand, { segments: 18 });
    pb.cylinder(solid, [x, yU + 0.43 + T.tankH * 1.4, z], 0.07, 0.12, C.tankBand, { segments: 8 });
  }

  // Canopy over the front: a sloping metal roof with standing seams (replica: green-teal; anime: grey-blue),
  // carried by wooden brackets, with a string of small red lanterns along its lower edge.
  const cp = PLAN.canopy;
  const slope = Math.atan2(cp.y0 - cp.y1, cp.depth);
  const len = Math.hypot(cp.depth, cp.y0 - cp.y1) + 0.1;
  pb.box(solid, [(cp.x0 + cp.x1) / 2, (cp.y0 + cp.y1) / 2 + 0.05, cp.depth / 2 - 0.05], [cp.x1 - cp.x0, 0.07, len], stripes(C.canopy, C.canopyRib, 'x', 0.42, 0.82), [slope, 0, 0]);
  pb.box(solid, [(cp.x0 + cp.x1) / 2, (cp.y0 + cp.y1) / 2 + 0.005, cp.depth / 2 - 0.05], [cp.x1 - cp.x0 - 0.04, 0.02, len - 0.04], C.canopyUnder, [slope, 0, 0]);
  pb.box(solid, [(cp.x0 + cp.x1) / 2, cp.y1 + 0.02, cp.depth], [cp.x1 - cp.x0, 0.12, 0.05], C.canopyRib);
  for (const x of [cp.x0 + 0.35, -1.4, 1.4, cp.x1 - 0.35]) {
    pb.box(solid, [x, (cp.y0 + cp.y1) / 2 - 0.25, cp.depth * 0.42], [0.08, 0.08, cp.depth * 0.9], C.wood, [-0.55, 0, 0]);
  }
  if (!low) {
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x = cp.x0 + 0.4 + (i * (cp.x1 - cp.x0 - 0.8)) / (n - 1);
      const y = cp.y1 - 0.32;
      pb.cylinder(detail, [x, y + 0.2, cp.depth - 0.02], 0.006, 0.14, C.wire, { segments: 4 });
      pb.sphere(detail, [x, y, cp.depth - 0.02], [0.16, 0.19, 0.16], C.lanternRed, 12);
      pb.cylinder(detail, [x, y + 0.17, cp.depth - 0.02], 0.09, 0.04, C.lanternCap, { segments: 10 });
      pb.cylinder(detail, [x, y - 0.17, cp.depth - 0.02], 0.09, 0.04, C.lanternCap, { segments: 10 });
    }
  }
  // Noren rod, and the big lantern's caps and hanger.
  pb.cylinder(solid, [0, PLAN.noren.top + 0.03, PLAN.noren.z], 0.03, PLAN.noren.x1 - PLAN.noren.x0 + 0.3, C.woodLight, { rot: [0, 0, Math.PI / 2], segments: 8 });
  const L = PLAN.lantern;
  for (const s of [1, -1]) pb.cylinder(solid, [L.x, L.y + s * (L.height / 2 + 0.03), L.z], L.radius * 0.66, 0.08, C.lanternCap, { segments: 16 });
  pb.cylinder(solid, [L.x, (L.y + L.height / 2 + cp.y0 - 0.1) / 2 + 0.05, L.z], 0.012, cp.y0 - L.y - L.height / 2 - 0.3, C.wire, { segments: 4 });
  walls.push(boxCollider(L.x - L.radius, L.x + L.radius, L.z - L.radius, L.z + L.radius, L.y - L.height / 2, L.y + L.height / 2, 'lantern'));
}

/* ----------------------------------------------------------------------------------------------- surroundings */

function neighbourHouse(pb: PartBuilder, o: Out, n: (typeof PLAN.neighbours)[number], i: number, rnd: () => number): void {
  const { solid, glow, walls } = o;
  const facesStreet = n.z1 <= 0.5 ? 1 : -1; // +1: front at z1 (south row), −1: front at z0 (north row)
  const front = facesStreet > 0 ? n.z1 : n.z0;
  const wallCol = [C.plaster, '#e7d6b5', '#ece3cd', '#e2cfa9'][i % 4];
  pb.boxMinMax(solid, [n.x0, 0, n.z0], [n.x1, n.h, n.z1], wallCol);
  walls.push(boxCollider(n.x0, n.x1, n.z0, n.z1, 0, n.h, 'house'));
  const fz = front + facesStreet * 0.02;
  const z0 = Math.min(front, fz);
  const z1 = Math.max(front, fz) + 0.02;
  // Ground floor: wooden shutters with slats between posts; upper floor: windows; timber band between floors.
  const bays = Math.max(2, Math.round((n.x1 - n.x0) / 3));
  const bw = (n.x1 - n.x0) / bays;
  for (let b = 0; b < bays; b++) {
    const xa = n.x0 + b * bw;
    pb.boxMinMax(solid, [xa + 0.25, 0.05, z0], [xa + bw - 0.25, 2.3, z1], stripes(C.shutter, C.shutterDark, 'y', 0.22, 0.75));
    pb.boxMinMax(solid, [xa - 0.08, 0, z0 - 0.01], [xa + 0.12, n.h - 0.4, z1 + 0.03], C.wood);
    if (n.h > 4.2) {
      const wy = 3.1 + (rnd() < 0.5 ? 0 : 0.2);
      pb.boxMinMax(glow, [xa + bw * 0.25, wy, z0 - 0.005], [xa + bw * 0.75, wy + 1.1, z1 + 0.005], (p) => (p.y > wy + 0.75 ? col(C.glassLight) : col(C.glass)));
      pb.boxMinMax(solid, [xa + bw * 0.25 - 0.08, wy - 0.1, z0 - 0.03], [xa + bw * 0.75 + 0.08, wy, z1 + 0.06], C.woodDark);
    }
  }
  pb.boxMinMax(solid, [n.x0 - 0.02, 2.45, z0 - 0.04], [n.x1 + 0.02, 2.65, z1 + 0.06], C.wood);
  // Awning over the shutters.
  pb.box(solid, [(n.x0 + n.x1) / 2, 2.75, front + facesStreet * 0.45], [n.x1 - n.x0, 0.06, 0.95], C.roof, [facesStreet * 0.28, 0, 0]);
  if (n.roof === 'gable') {
    gableRoof(pb, solid, { minX: n.x0, maxX: n.x1, minZ: n.z0, maxZ: n.z1, y: n.h, rise: 1.4, overhang: 0.45, ridge: 'x', roofColor: stripes(C.roof, C.roofDark, 'x', 0.32, 0.8), gableColor: wallCol });
    pb.box(solid, [(n.x0 + n.x1) / 2, n.h + 1.52, (n.z0 + n.z1) / 2], [n.x1 - n.x0 + 1, 0.18, 0.26], C.ridge);
  } else {
    // Flat roof with a parapet and a water tank (Konoha rooftops).
    pb.boxMinMax(solid, [n.x0 - 0.05, n.h, n.z0 - 0.05], [n.x1 + 0.05, n.h + 0.3, n.z1 + 0.05], C.plasterShade);
    const tx = n.x0 + (n.x1 - n.x0) * (0.25 + rnd() * 0.5);
    const tz = (n.z0 + n.z1) / 2;
    pb.cylinder(o.smooth, [tx, n.h + 0.3 + 0.75, tz], 0.6, 1.5, C.tank, { segments: 16 });
    pb.sphere(o.smooth, [tx, n.h + 1.8, tz], [0.6, 0.26, 0.6], C.tank, 14);
    pb.cylinder(solid, [tx, n.h + 0.7, tz], 0.62, 0.06, C.tankBand, { segments: 16 });
  }
}

function tree(pb: PartBuilder, smooth: GeometryBatch, solid: GeometryBatch, x: number, z: number, s: number, rnd: () => number): void {
  pb.cylinder(solid, [x, 1.6 * s, z], 0.28 * s, 3.2 * s, C.trunk, { segments: 8, taper: 0.75 });
  const lumps = 4;
  for (let k = 0; k < lumps; k++) {
    const a = (k / lumps) * Math.PI * 2 + rnd();
    const r = (1.6 + rnd() * 0.6) * s;
    pb.sphere(smooth, [x + Math.cos(a) * 0.9 * s, (4.2 + rnd() * 1.2) * s, z + Math.sin(a) * 0.9 * s], r, k % 2 ? C.leaf : C.leafLight, 12);
  }
  pb.sphere(smooth, [x, 5.6 * s, z], 1.8 * s, C.leafLight, 12);
}

function surroundings(ctx: BuildContext, pb: PartBuilder, o: Out, ground: GeometryBatch, trees: GeometryBatch): void {
  const rnd = ctx.random;
  const st = PLAN.street;
  // Street of packed earth with faint wheel tracks; dirt and grass around the village block.
  pb.boxMinMax(ground, [st.x0 - 4, -0.06, st.z0 - 0.2], [st.x1 + 4, 0.0, st.z1 + 0.3], (p) => (Math.abs(p.z - 4.2) < 0.25 || Math.abs(p.z - 6.8) < 0.25 ? col(C.streetDark) : col(C.street)));
  pb.boxMinMax(ground, [-80, -0.1, -60], [80, -0.04, 70], C.ground);
  for (const [x0, x1, z0, z1] of [[-60, 60, -30, -8], [-60, 60, 19, 50]] as const) pb.boxMinMax(ground, [x0, -0.05, z0], [x1, -0.03, z1], C.grass);
  // Shallow gutters along both sides of the street.
  for (const z of [st.z0 + 0.15, st.z1 - 0.15]) pb.boxMinMax(o.solid, [st.x0 - 4, -0.02, z - 0.15], [st.x1 + 4, 0.03, z + 0.15], '#b9a985');
  PLAN.neighbours.forEach((n, i) => neighbourHouse(pb, o, n, i, rnd));
  // Wooden poles with a cross arm and sagging wires (far side of the street).
  for (const x of PLAN.poles) {
    pb.cylinder(o.solid, [x, 3.6, PLAN.poleZ], 0.11, 7.2, C.pole, { segments: 8 });
    pb.box(o.solid, [x, 6.7, PLAN.poleZ], [1.3, 0.1, 0.1], C.pole);
    o.walls.push(boxCollider(x - 0.15, x + 0.15, PLAN.poleZ - 0.15, PLAN.poleZ + 0.15, 0, 7, 'pole'));
  }
  if (ctx.level !== 'low') {
    for (let i = 0; i + 1 < PLAN.poles.length; i++) {
      const a = PLAN.poles[i];
      const b = PLAN.poles[i + 1];
      for (const dx of [-0.55, 0.55]) {
        const segs = 8;
        for (let k = 0; k < segs; k++) {
          const t0 = k / segs;
          const t1 = (k + 1) / segs;
          const y = (t: number) => 6.75 - Math.sin(t * Math.PI) * 0.45;
          const xa = a + dx + (b - a) * t0;
          const xb = a + dx + (b - a) * t1;
          const L = Math.hypot(xb - xa, y(t1) - y(t0));
          pb.box(o.detail, [(xa + xb) / 2, (y(t0) + y(t1)) / 2, PLAN.poleZ], [L, 0.025, 0.025], C.wire, [0, 0, Math.atan2(y(t1) - y(t0), xb - xa)]);
        }
      }
    }
  }
  // Konoha's forest behind the houses: rows of round trees.
  for (const [z0, z1] of [[-14, -9], [21, 27]] as const) {
    for (let x = -40; x <= 40; x += 5.5 + rnd() * 2.5) tree(pb, trees, trees, x + rnd() * 1.5, z0 + rnd() * (z1 - z0), 1.0 + rnd() * 0.45, rnd);
  }
  // The street runs on into the woods at both ends; a few trees in the open lot opposite the shop.
  for (const side of [-1, 1]) {
    for (let z = -6; z <= 18; z += 4 + rnd() * 2) tree(pb, trees, trees, side * (33 + rnd() * 5), z, 1.1 + rnd() * 0.4, rnd);
  }
  for (const [x, z] of [[4.6, 16.6], [11.0, 16.2]] as const) {
    tree(pb, trees, trees, x, z, 0.85, rnd);
    o.walls.push(boxCollider(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0, 3, 'tree'));
  }
}

/* ----------------------------------------------------------------------------------------------- build */

function build(ctx: BuildContext): SceneBuild {
  const root = new Group();
  root.name = 'ichiraku-ramen';
  const low = ctx.level === 'low';
  const pb = new PartBuilder(ctx.tracker, low ? 0.5 : 1);
  const out: Out = { solid: new GeometryBatch(), counter: new GeometryBatch(), smooth: new GeometryBatch(), glow: new GeometryBatch(), detail: new GeometryBatch(), walls: [] };
  const ground = new GeometryBatch();
  const trees = new GeometryBatch();

  shop(ctx, pb, out);
  surroundings(ctx, pb, out, ground, trees);

  const outlines = ctx.quality.outlines;
  const add = (m: Object3D | null) => m && root.add(m);
  add(batchToMesh(ground, ctx.tracker, { name: 'ground', material: ctx.materials.toon, receiveShadow: true }));
  add(batchToMesh(out.solid, ctx.tracker, { name: 'shop:solid', material: ctx.materials.toon, castShadow: true, receiveShadow: true, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 }));
  add(batchToMesh(out.counter, ctx.tracker, { name: 'shop:counter', material: ctx.materials.toon, castShadow: true, receiveShadow: false, inkMaterial: outlines ? ctx.materials.ink : undefined, inkThresholdDeg: 40 }));
  add(batchToMesh(out.smooth, ctx.tracker, { name: 'shop:smooth', material: ctx.materials.toon, castShadow: true, receiveShadow: true, outlineMaterial: outlines ? ctx.materials.outline : undefined }));
  add(batchToMesh(trees, ctx.tracker, { name: 'trees', material: ctx.materials.toon, castShadow: !low, receiveShadow: true, outlineMaterial: outlines ? ctx.materials.outline : undefined }));
  add(batchToMesh(out.glow, ctx.tracker, { name: 'shop:glow', material: ctx.materials.glow }));
  const detailMesh = batchToMesh(out.detail, ctx.tracker, { name: 'shop:detail', material: ctx.materials.toon, castShadow: !low, receiveShadow: true });
  add(detailMesh);
  root.add(norenMesh(ctx), lanternMesh(ctx), menuMesh(ctx));

  const sunDirection = new Vector3(0.45, 0.78, 0.55).normalize();
  const lights = createDaylight(ctx, sunDirection, 22, { sky: C.fillSky, ground: C.fillGround });
  root.add(lights.group);
  root.add(createSky(ctx, { top: C.skyTop, horizon: C.skyHorizon, sunDirection }));

  const st = PLAN.street;
  const floors: FloorRect[] = [
    { minX: st.x0, maxX: st.x1, minZ: st.z0, maxZ: st.z1, y: 0, tag: 'street' },
    { minX: S.x0 + W, maxX: S.x1 - W, minZ: S.z0 + W, maxZ: st.z0, y: 0, tag: 'shop' },
  ];

  return {
    root,
    colliders: { floors, walls: out.walls },
    details: detailMesh ? [{ object: detailMesh, center: new Vector3(0, 1.2, -1) }] : [],
    interiors: {},
    animate: [],
    sunDirection,
  };
}

export const scene: SceneModule = { definition, build };

