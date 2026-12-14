/**
 * Test del layout puro del Multiverso (`src/lib/multiverseLayout.ts`), orbite ellittiche in pixel con etichette.
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/multiverse-layout.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { layoutMultiverse, type LayoutInput, type MultiverseLayout } from '../src/lib/multiverseLayout';

const EPS = 2e-3;
const NAMES = ['Naruto', 'One Piece', 'Demon Slayer', 'Hunter × Hunter', 'Fullmetal Alchemist', 'Bleach', 'Dr. Stone', 'JoJo\'s Bizarre Adventure'];
/** Dati sintetici: solo qui, mai dataset reali. */
const make = (avail: number, locked: number): LayoutInput[] => [
  ...Array.from({ length: avail }, (_, i) => ({ id: `a${String(i).padStart(3, '0')}`, locked: false, label: NAMES[i % NAMES.length] })),
  ...Array.from({ length: locked }, (_, i) => ({ id: `l${String(i).padStart(3, '0')}`, locked: true, label: NAMES[(i * 3 + 1) % NAMES.length] })),
];

/** Riquadri reali della home: mobile 320/390 × 26rem, lg 896 × 35rem (a 1366 e a 2560 il contenitore è lo stesso). */
const SIZES: [string, number, number][] = [
  ['320x416', 320, 416],
  ['390x416', 390, 416],
  ['896x560 (1366)', 896, 560],
  ['896x560 (2560)', 896, 560],
];
const CASES: [string, LayoutInput[]][] = [
  ['10 worlds', make(10, 0)],
  ['33 worlds (10 available, 23 locked)', make(10, 23)],
  ['50 worlds', make(20, 30)],
  ['100 worlds', make(30, 70)],
  ['0 available', make(0, 12)],
  ['0 locked', make(15, 0)],
  ['1 node', make(1, 0)],
  ['1 locked node', make(0, 1)],
];

const each = (fn: (l: MultiverseLayout, label: string) => void, cases = CASES) => {
  for (const [sl, w, h] of SIZES) for (const [cl, input] of cases) fn(layoutMultiverse(input, { width: w, height: h }), `${sl} / ${cl}`);
};

test('nodes never overlap each other or the centre mark, all inside the canvas', () => {
  each((l, label) => {
    assert.ok(l.width >= 1 && l.height >= 1, label);
    for (let i = 0; i < l.nodes.length; i++) {
      const a = l.nodes[i];
      assert.ok(Math.hypot(a.x, a.y) >= l.markR + a.r - EPS, `${label}: ${a.id} touches the centre`);
      assert.ok(a.x - a.r >= -l.width / 2 && a.x + a.r <= l.width / 2, `${label}: ${a.id} outside x`);
      assert.ok(a.y - a.r >= -l.height / 2 && a.y + a.r <= l.height / 2, `${label}: ${a.id} outside y`);
      for (let j = i + 1; j < l.nodes.length; j++) {
        const b = l.nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(d >= a.r + b.r - EPS, `${label}: ${a.id}/${b.id} overlap (${d.toFixed(2)})`);
      }
    }
  });
});

test('visible labels overlap neither any node nor another visible label, and stay inside the canvas', () => {
  each((l, label) => {
    const vis = l.nodes.filter((n) => n.label.visible);
    // Riquadro come lo disegna la vista: posizione in contenuto, dimensioni di schermo × labelScale.
    const box = (n: (typeof vis)[number]) => ({ x: n.label.x, y: n.label.y, w: n.label.w * l.labelScale, h: n.label.h * l.labelScale });
    for (const n of vis) {
      const b = box(n);
      assert.ok(b.x >= -l.width / 2 && b.x + b.w <= l.width / 2 && b.y >= -l.height / 2 && b.y + b.h <= l.height / 2, `${label}: label of ${n.id} outside`);
      for (const o of l.nodes) {
        const nx = Math.max(b.x, Math.min(o.x, b.x + b.w));
        const ny = Math.max(b.y, Math.min(o.y, b.y + b.h));
        assert.ok(Math.hypot(nx - o.x, ny - o.y) >= o.r, `${label}: label of ${n.id} covers node ${o.id}`);
      }
      assert.ok(Math.hypot(Math.max(b.x, Math.min(0, b.x + b.w)), Math.max(b.y, Math.min(0, b.y + b.h))) >= l.centerR - 1, `${label}: label of ${n.id} covers the centre`);
    }
    for (let i = 0; i < vis.length; i++)
      for (let j = i + 1; j < vis.length; j++) {
        const a = box(vis[i]);
        const b = box(vis[j]);
        const apart = a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        assert.ok(apart, `${label}: labels of ${vis[i].id}/${vis[j].id} overlap`);
      }
  }, [...CASES, ['400 worlds', make(100, 300)]]);
});

test('desktop 33 worlds: every available label is visible and tap targets are at least 24 px on every size', () => {
  const input = make(10, 23);
  for (const [sl, w, h] of SIZES) {
    const l = layoutMultiverse(input, { width: w, height: h });
    assert.equal(l.width, w, `${sl}: content must not outgrow the canvas at 33 worlds`);
    assert.equal(l.height, h, sl);
    for (const n of l.nodes) {
      assert.ok(2 * n.r >= (n.locked ? 24 : 44), `${sl}: ${n.id} too small (${2 * n.r})`);
      if (w >= 600 && !n.locked) assert.ok(n.label.visible, `${sl}: label of ${n.id} hidden`);
    }
    const a = l.nodes.find((n) => !n.locked)!;
    const k = l.nodes.find((n) => n.locked)!;
    console.log(`  ${sl} @33: available ${2 * a.r}px, locked ${2 * k.r}px, visible labels ${l.nodes.filter((n) => n.label.visible).length}/33 (locked ${l.nodes.filter((n) => n.locked && n.label.visible).length}/23)`);
  }
});

test('desktop 33 worlds: orbits fill the canvas (ellipses, available inside, locked near the edge)', () => {
  const l = layoutMultiverse(make(10, 23), { width: 896, height: 560 });
  const avail = l.rings.filter((r) => !r.locked);
  const lock = l.rings.filter((r) => r.locked);
  assert.ok(avail[0].rx / (896 / 2) > 0.45 && avail[0].rx / (896 / 2) < 0.7);
  assert.ok(avail[0].rx > avail[0].ry * 1.4, 'ellipse, not a circle');
  assert.ok(lock[lock.length - 1].rx / (896 / 2) > 0.8);
});

test('locked rings are strictly outside the available ones', () => {
  each((l, label) => {
    const avail = l.rings.filter((r) => !r.locked);
    const locked = l.rings.filter((r) => r.locked);
    if (avail.length && locked.length) {
      const a = avail[avail.length - 1];
      const k = locked[0];
      assert.ok(k.rx > a.rx + l.availableR + l.lockedR && k.ry > a.ry + l.availableR + l.lockedR, `${label}: gap too small`);
    }
    for (const n of l.nodes) assert.equal(l.rings[n.ring].locked, n.locked, `${label}: ${n.id} in the wrong ring kind`);
  });
});

test('node sizes stay within the documented bounds', () => {
  for (const [, w, h] of SIZES) {
    for (const [, input] of CASES) {
      for (const n of layoutMultiverse(input, { width: w, height: h }).nodes) {
        assert.ok(n.locked ? n.r >= 12 && n.r <= 15 : n.r >= 22 && n.r <= 36);
      }
    }
  }
  const a = layoutMultiverse(make(10, 23), { width: 896, height: 560 });
  assert.equal(a.availableR * 2, 72);
  const m = layoutMultiverse(make(10, 23), { width: 390, height: 416 });
  assert.equal(m.availableR * 2, 52);
  for (const [sl, w, h] of SIZES) {
    for (const [cl, input] of CASES.slice(0, 4)) {
      const l = layoutMultiverse(input, { width: w, height: h });
      const av = l.nodes.find((n) => !n.locked)!;
      console.log(`  ${sl} / ${cl}: available ${2 * av.r}px locked ${2 * l.lockedR}px content ${l.width}x${l.height}`);
    }
  }
});

test('deterministic: same input → same output, input order does not matter', () => {
  for (const [sl, w, h] of SIZES.slice(1, 3)) {
    for (const [label, input] of CASES) {
      const a = layoutMultiverse(input, { width: w, height: h });
      assert.deepEqual(layoutMultiverse(input, { width: w, height: h }), a, `${sl} ${label}`);
      const shuffled = [...input].sort((x, y) => ((x.id.charCodeAt(2) * 7 + x.id.length) % 5) - ((y.id.charCodeAt(2) * 7 + y.id.length) % 5)).reverse();
      assert.deepEqual(layoutMultiverse(shuffled, { width: w, height: h }), a, `${sl} ${label}: order-dependent`);
    }
  }
});

test('empty input gives an empty, valid layout', () => {
  const l = layoutMultiverse([], { width: 500, height: 400 });
  assert.deepEqual(l.nodes, []);
  assert.deepEqual(l.rings, []);
  assert.ok(l.width === 500 && l.height === 400);
});

test('scales to 400 worlds without overlap by growing the content, and terminates', () => {
  const l = layoutMultiverse(make(100, 300), { width: 896, height: 560 });
  assert.equal(l.nodes.length, 400);
  assert.ok(l.width > 896, 'content grows beyond the canvas');
  assert.ok(l.rings.length > 3);
  for (let i = 0; i < l.nodes.length; i++) {
    const a = l.nodes[i];
    assert.ok(Math.abs(a.x) + a.r <= l.width / 2 && Math.abs(a.y) + a.r <= l.height / 2, `${a.id} outside`);
    for (let j = i + 1; j < l.nodes.length; j++) {
      const b = l.nodes[j];
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r - EPS, `${a.id}/${b.id} overlap`);
    }
  }
});
