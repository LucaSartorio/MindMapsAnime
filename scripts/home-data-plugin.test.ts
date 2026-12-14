/**
 * Test della serializzazione del modulo virtuale della home (`toModule` in `scripts/vite/homeDataPlugin.ts`).
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/home-data-plugin.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toModule } from './vite/homeDataPlugin';

test('asset references become deduplicated ?url&no-inline imports', () => {
  const code = toModule({ a: 'asset:/x/a.webp', b: { c: 'asset:/x/a.webp', d: 'asset:/x/b.svg' }, e: 'plain' });
  const imports = code.split('\n').filter((l) => l.startsWith('import '));
  assert.deepEqual(imports, [
    'import __home_asset_0 from "/x/a.webp?url&no-inline";',
    'import __home_asset_1 from "/x/b.svg?url&no-inline";',
  ]);
  assert.match(code, /export default \{"a":__home_asset_0,"b":\{"c":__home_asset_0,"d":__home_asset_1\},"e":"plain"\};$/);
});

test('without assets the module is plain JSON', () => {
  assert.equal(toModule({ n: 1, s: 'asset' }), '\nexport default {"n":1,"s":"asset"};');
});
