/**
 * Test della selezione pura di Hero/Discover (`src/lib/homeDiscovery.ts`).
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/home-discovery.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dayIndex,
  pickDiscoverToday,
  pickDiscoverWorldId,
  pickHeroWorldId,
  pickName,
  type DiscoverEntry,
  type DiscoverPool,
} from '../src/lib/homeDiscovery';

const entry = (worldId: string, kind: 'character' | 'location', n: number): DiscoverEntry => ({
  worldId,
  kind,
  id: `${kind}-${worldId}-${n}`,
  slug: `${kind}-${n}`,
  names: { en: `${kind} ${n}` },
});

function pool(worldIds: string[], withTrivia: string[] = []): DiscoverPool {
  const characters = worldIds.flatMap((w) => [1, 2, 3].map((n) => entry(w, 'character', n)));
  const locations = worldIds.flatMap((w) => [1, 2, 3].map((n) => entry(w, 'location', n)));
  const trivia = withTrivia.map((w) => ({
    worldId: w,
    characterId: `character-${w}-1`,
    slug: 'character-1',
    names: { en: 'c' },
    text: { en: 'fact' },
  }));
  return { worldIds, worldImages: {}, characters, locations, trivia };
}

const DAYS = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10));

test('dayIndex counts UTC days from the epoch and rejects bad input', () => {
  assert.equal(dayIndex('1970-01-01'), 0);
  assert.equal(dayIndex('1970-01-02'), 1);
  assert.throws(() => dayIndex('2026-13-40'));
  assert.throws(() => dayIndex('today'));
});

test('selection is deterministic', () => {
  const p = pool(['a', 'b', 'c', 'd', 'e'], ['a', 'b']);
  for (const day of DAYS) assert.deepEqual(pickDiscoverToday(p, day), pickDiscoverToday(structuredClone(p), day));
});

test('hero world differs from the discover world when there are more than 3 worlds', () => {
  for (const n of [4, 5, 10]) {
    const ids = Array.from({ length: n }, (_, i) => `w${i}`);
    for (const day of DAYS) assert.notEqual(pickHeroWorldId(ids, day), pickDiscoverWorldId(ids, day));
  }
});

test('hero rotates through every world', () => {
  const ids = ['a', 'b', 'c', 'd'];
  assert.deepEqual(new Set(DAYS.map((d) => pickHeroWorldId(ids, d))), new Set(ids));
});

test('curiosity is null unless the world of the day has trivia in the pool', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  for (const day of DAYS) assert.equal(pickDiscoverToday(pool(ids), day).curiosity, null);
  const p = pool(ids, ['a']);
  for (const day of DAYS) {
    const t = pickDiscoverToday(p, day);
    assert.equal(t.curiosity === null, t.worldId !== 'a');
    if (t.curiosity) assert.equal(t.curiosity.worldId, 'a');
  }
});

test('character and place come from the pool and use different salts', () => {
  const p = pool(['a', 'b', 'c', 'd']);
  const today = DAYS.map((d) => pickDiscoverToday(p, d));
  assert.ok(today.every((t) => t.character?.kind === 'character' && t.place?.kind === 'location'));
  assert.ok(new Set(today.map((t) => t.character!.id)).size > 1);
});

test('empty pool yields nulls, no worlds throws', () => {
  const t = pickDiscoverToday({ worldIds: ['a'], worldImages: {}, characters: [], locations: [], trivia: [] }, DAYS[0]);
  assert.deepEqual([t.worldImage, t.character, t.place, t.curiosity], [null, null, null, null]);
  assert.throws(() => pickHeroWorldId([], DAYS[0]));
});

test('the discover world carries its image when the pool has one', () => {
  const p = { ...pool(['a', 'b', 'c', 'd']), worldImages: { a: { kind: 'map' as const, src: '/a.webp' } } };
  for (const day of DAYS) {
    const t = pickDiscoverToday(p, day);
    assert.deepEqual(t.worldImage, t.worldId === 'a' ? { kind: 'map', src: '/a.webp' } : null);
  }
});

test('pickName falls back to English', () => {
  assert.equal(pickName({ en: 'Sun', it: 'Sole' }, 'it'), 'Sole');
  assert.equal(pickName({ en: 'Sun', it: 'Sole' }, 'de'), 'Sun');
});
