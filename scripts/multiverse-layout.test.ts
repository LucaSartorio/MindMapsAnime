/**
 * Test del layout puro del Multiverso (`src/lib/multiverseLayout.ts`).
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/multiverse-layout.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LAYOUT_DEFAULTS, layoutMultiverse, type LayoutInput } from '../src/lib/multiverseLayout';

/** Le coordinate sono arrotondate a 3 decimali. */
const EPS = 2e-3;
/** Dati sintetici: solo qui, mai dataset reali. */
const make = (avail: number, locked: number): LayoutInput[] => [
  ...Array.from({ length: avail }, (_, i) => ({ id: `a${String(i).padStart(3, '0')}`, locked: false })),
  ...Array.from({ length: locked }, (_, i) => ({ id: `l${String(i).padStart(3, '0')}`, locked: true })),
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

test('layout keeps every node at its place without overlaps', () => {
  for (const [label, input] of CASES) {
    const l = layoutMultiverse(input);
    assert.equal(l.nodes.length, input.length, label);
    assert.equal(new Set(l.nodes.map((n) => n.id)).size, input.length, label);
    for (let i = 0; i < l.nodes.length; i++) {
      const a = l.nodes[i];
      // Non tocca il simbolo centrale.
      assert.ok(Math.hypot(a.x, a.y) >= l.centerR + a.r + LAYOUT_DEFAULTS.gap - EPS, `${label}: ${a.id} touches the centre`);
      for (let j = i + 1; j < l.nodes.length; j++) {
        const b = l.nodes[j];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(d >= a.r + b.r + LAYOUT_DEFAULTS.gap - EPS, `${label}: ${a.id}/${b.id} overlap (${d.toFixed(2)})`);
      }
    }
  }
});

test('locked rings are strictly outside the available ones with a visible gap', () => {
  for (const [label, input] of CASES) {
    const l = layoutMultiverse(input);
    const avail = l.rings.filter((r) => !r.locked).map((r) => r.radius);
    const locked = l.rings.filter((r) => r.locked).map((r) => r.radius);
    if (avail.length && locked.length) {
      const r = l.nodes[0].r;
      assert.ok(Math.min(...locked) > Math.max(...avail) + 2 * r + LAYOUT_DEFAULTS.gap, `${label}: gap too small`);
    }
    for (const n of l.nodes) assert.equal(l.rings[n.ring].locked, n.locked, `${label}: ${n.id} in the wrong ring kind`);
  }
});

test('every node lies inside the viewBox', () => {
  for (const [label, input] of CASES) {
    const { nodes, viewBox: v } = layoutMultiverse(input);
    for (const n of nodes) {
      assert.ok(n.x - n.r >= v.x && n.x + n.r <= v.x + v.w, `${label}: ${n.id} outside x`);
      assert.ok(n.y - n.r >= v.y && n.y + n.r <= v.y + v.h, `${label}: ${n.id} outside y`);
    }
    assert.ok(v.w > 0 && v.w === v.h, label);
  }
});

test('node radius stays within the documented bounds', () => {
  assert.equal(layoutMultiverse(make(10, 23)).nodes[0].r, LAYOUT_DEFAULTS.nodeR);
  const r100 = layoutMultiverse(make(30, 70)).nodes[0].r;
  assert.ok(r100 < LAYOUT_DEFAULTS.nodeR && r100 >= 18);
  assert.ok(layoutMultiverse(make(0, 400)).nodes[0].r >= 18);
});

test('deterministic: same input → same output, input order does not matter', () => {
  for (const [label, input] of CASES) {
    const a = layoutMultiverse(input);
    assert.deepEqual(layoutMultiverse(input), a, label);
    const shuffled = [...input].sort((x, y) => (x.id.charCodeAt(2) * 7 + x.id.length) % 5 - (y.id.charCodeAt(2) * 7 + y.id.length) % 5).reverse();
    assert.deepEqual(layoutMultiverse(shuffled), a, `${label}: order-dependent`);
  }
});

test('empty input gives an empty, valid layout', () => {
  const l = layoutMultiverse([]);
  assert.deepEqual(l.nodes, []);
  assert.deepEqual(l.rings, []);
  assert.ok(l.viewBox.w > 0);
});

test('scales to 400 worlds by adding rings', () => {
  const l = layoutMultiverse(make(100, 300));
  assert.equal(l.nodes.length, 400);
  assert.ok(l.rings.length > 5);
});
