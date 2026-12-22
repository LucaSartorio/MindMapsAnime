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
  CATALOG_FEATURED_INDEX,
  CATALOG_FEATURED_MIN,
  featuredAt,
  orderCatalog,
  sliceCatalog,
  type CatalogWorld,
} from '../src/lib/homeCatalog';
import { formatNumber } from '../src/lib/formatNumber';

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
  for (const n of [13, 50, 100]) {
    const list = worlds(n);
    const before = list.map((w) => w.id).join();
    for (const id of ['w0', 'w2', `w${n - 1}`]) {
      const out = orderCatalog(list, (w) => w.title, 'en', id);
      assert.equal(list.map((w) => w.id).join(), before);
      assert.equal(out[CATALOG_FEATURED_INDEX].id, id);
      assert.equal(out.length, n);
      assert.ok(featuredAt(out, CATALOG_FEATURED_INDEX, id));
      assert.equal(out.filter((w, i) => featuredAt(out, i, id)).length, 1);
      const rest = out.filter((w) => w.id !== id).map((w) => w.title);
      assert.deepEqual(rest, [...rest].sort((a, b) => a.localeCompare(b, 'en')));
    }
  }
  const list = worlds(13);
  const out = orderCatalog(list, (w) => w.title, 'en', 'w5');
  const rest = out.filter((w) => w.id !== 'w5').map((w) => w.title);
  assert.deepEqual(rest, [...rest].sort((a, b) => a.localeCompare(b, 'en')));
  assert.equal(out.length, 13);
  assert.deepEqual(orderCatalog(list, (w) => w.title, 'en', 'missing').map((w) => w.title), list.map((w) => w.title).sort());
});

test('featured: first card, never shown when filters leave fewer than CATALOG_FEATURED_MIN cards', () => {
  assert.equal(CATALOG_FEATURED_INDEX, 0);
  for (const n of Array.from({ length: CATALOG_FEATURED_MIN - 1 }, (_, i) => i + 1)) {
    const out = orderCatalog(worlds(n), (w) => w.title, 'en', 'w0');
    assert.equal(out.filter((w, i) => featuredAt(out, i, 'w0')).length, 0);
  }
  const filtered = orderCatalog(worlds(13), (w) => w.title, 'en', 'w5').filter((w) => w.id !== 'w0');
  // Dopo un filtro il mondo in evidenza può scivolare fuori posizione: allora è una card normale.
  assert.ok(filtered.every((w, i) => !featuredAt(filtered, i, 'w5') || i === CATALOG_FEATURED_INDEX));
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

test('formatNumber: fixed grouping per UI language, independent from the Intl data of the browser', () => {
  assert.equal(formatNumber(952, 'it'), '952');
  assert.equal(formatNumber(1559, 'it'), '1559');
  assert.equal(formatNumber(15590, 'it'), '15.590');
  assert.equal(formatNumber(1559, 'es'), '1559');
  assert.equal(formatNumber(1559, 'en'), '1,559');
  assert.equal(formatNumber(1559, 'ja'), '1,559');
  assert.equal(formatNumber(1559, 'de'), '1.559');
  assert.equal(formatNumber(1559, 'fr'), '1\u202f559');
  assert.equal(formatNumber(1234567, 'en'), '1,234,567');
  assert.equal(formatNumber(0, 'it'), '0');
});
