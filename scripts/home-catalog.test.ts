/**
 * Test della logica pura del catalogo home (`src/lib/homeCatalog.ts`).
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/home-catalog.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CATALOG_INITIAL_VISIBLE,
  availableGenreTags,
  filterCatalog,
  orderCatalog,
  sliceCatalog,
  type CatalogWorld,
} from '../src/lib/homeCatalog';

const worlds = (n: number): (CatalogWorld & { title: string })[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `w${i}`,
    title: `World ${String(n - i).padStart(3, '0')}`,
    tags: i % 2 ? ['shonen', 'x'] : ['fantasy'],
  }));

test('slice: up to 12 worlds, everything visible and no button', () => {
  for (const n of [0, 1, 10, 12]) {
    const s = sliceCatalog(n, { expanded: false, filtering: false });
    assert.deepEqual(s, { visibleCount: n, hiddenCount: 0, canExpand: false });
  }
});

test('slice: 13 / 50 / 100 worlds hide the excess until expanded', () => {
  for (const n of [13, 50, 100]) {
    const s = sliceCatalog(n, { expanded: false, filtering: false });
    assert.equal(s.visibleCount, CATALOG_INITIAL_VISIBLE);
    assert.equal(s.hiddenCount, n - 12);
    assert.equal(s.canExpand, true);
    const open = sliceCatalog(n, { expanded: true, filtering: false });
    assert.deepEqual(open, { visibleCount: n, hiddenCount: 0, canExpand: false });
  }
});

test('slice: filters/search show every match and drop the button', () => {
  for (const n of [13, 50, 100]) {
    assert.deepEqual(sliceCatalog(n, { expanded: false, filtering: true }), { visibleCount: n, hiddenCount: 0, canExpand: false });
  }
});

test('slice: the first render is deterministic (same input, same output)', () => {
  assert.deepEqual(sliceCatalog(50, { expanded: false, filtering: false }), sliceCatalog(50, { expanded: false, filtering: false }));
});

test('order: alphabetical by title with the locale, featured first, input untouched', () => {
  const list = worlds(13);
  const before = list.map((w) => w.id).join();
  const out = orderCatalog(list, (w) => w.title, 'en', 'w5');
  assert.equal(list.map((w) => w.id).join(), before);
  assert.equal(out[0].id, 'w5');
  const rest = out.slice(1).map((w) => w.title);
  assert.deepEqual(rest, [...rest].sort((a, b) => a.localeCompare(b, 'en')));
  assert.equal(out.length, 13);
  assert.deepEqual(orderCatalog(list, (w) => w.title, 'en', 'missing').map((w) => w.title), list.map((w) => w.title).sort());
});

test('order: Intl collation follows the locale', () => {
  const l = [
    { id: 'a', tags: [], t: 'Zeta' },
    { id: 'b', tags: [], t: 'Ärger' },
    { id: 'c', tags: [], t: 'Alpha' },
  ];
  assert.deepEqual(orderCatalog(l, (w) => w.t, 'de').map((w) => w.id), ['c', 'b', 'a']);
});

test('genres: only vocabulary tags present on at least one world, in vocabulary order', () => {
  const w = [
    { id: 'a', tags: ['jump', 'fantasy'] },
    { id: 'b', tags: ['shonen', 'ninja'] },
  ];
  assert.deepEqual(availableGenreTags(w), ['shonen', 'fantasy']);
  assert.deepEqual(availableGenreTags([]), []);
});

test('filters combine: genres are OR, 3D is AND', () => {
  const l = worlds(100);
  const scenes = (id: string) => (id === 'w1' || id === 'w2' ? 1 : 0);
  assert.equal(filterCatalog(l, { genres: [], only3d: false }, scenes).length, 100);
  assert.equal(filterCatalog(l, { genres: ['shonen'], only3d: false }, scenes).length, 50);
  assert.equal(filterCatalog(l, { genres: ['shonen', 'fantasy'], only3d: false }, scenes).length, 100);
  assert.deepEqual(filterCatalog(l, { genres: [], only3d: true }, scenes).map((w) => w.id), ['w1', 'w2']);
  assert.deepEqual(filterCatalog(l, { genres: ['shonen'], only3d: true }, scenes).map((w) => w.id), ['w1']);
});
