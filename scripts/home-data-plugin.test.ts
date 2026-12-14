/**
 * Test della serializzazione del modulo virtuale della home (`toModule` in `scripts/vite/homeDataPlugin.ts`).
 * e della lettura delle misure degli artwork AVIF (`imageSize`, usata da `scripts/home-data.ts`).
 * Esecuzione: `npx tsx --tsconfig scripts/tsconfig.json --test scripts/home-data-plugin.test.ts`
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { imageSize } from './image-size';
import { toModule } from './vite/homeDataPlugin';

/** File ISOBMFF minimo: box `ftyp` con i brand dati + box `meta` → `iprp` → `ipco` → `ispe` (con `mdatFirst`, un `mdat` che contiene i byte "ispe" lo precede). */
function isobmff(brands: string[], width: number, height: number, mdatFirst = false): Buffer {
  const box = (type: string, body: Buffer) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(8 + body.length, 0);
    head.write(type, 4, 'ascii');
    return Buffer.concat([head, body]);
  };
  const ispe = Buffer.alloc(12);
  ispe.writeUInt32BE(width, 4);
  ispe.writeUInt32BE(height, 8);
  const ftyp = box('ftyp', Buffer.from(`${brands[0]}\0\0\0\0${brands.join('')}`, 'ascii'));
  const meta = box('meta', Buffer.concat([Buffer.alloc(4), box('iprp', box('ipco', box('ispe', ispe)))]));
  return Buffer.concat([ftyp, ...(mdatFirst ? [box('mdat', Buffer.from('xxxxispe\0\0\0\0\0\0\0\x09\0\0\0\x09')), meta] : [meta])]);
}

test('AVIF: misure dalla proprietà ispe, solo con brand avif/avis', () => {
  assert.deepEqual(imageSize(isobmff(['avif', 'mif1', 'miaf'], 1920, 820)), { format: 'avif', width: 1920, height: 820 });
  assert.deepEqual(imageSize(isobmff(['mif1', 'avif'], 640, 800)), { format: 'avif', width: 640, height: 800 });
  assert.equal(imageSize(isobmff(['heic', 'mif1'], 640, 800)), undefined, 'HEIC is not AVIF');
  assert.equal(imageSize(isobmff(['avif'], 640, 800).subarray(0, 30)), undefined, 'truncated: no ispe');
  assert.deepEqual(imageSize(isobmff(['avif'], 640, 800, true)), { format: 'avif', width: 640, height: 800 }, 'mdat before meta: no false ispe');
});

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
