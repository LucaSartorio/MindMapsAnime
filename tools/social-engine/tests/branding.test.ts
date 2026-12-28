/** V15 branding of the videos: official mark, site tokens, readability. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { animeWorlds } from '@/data/worlds';
import { contrast } from '@/lib/accentContrast';
import { VERTICAL_FORMAT } from '../config/defaults';
import { BRAND_ASSETS, COLORS, SAFE, SOCIAL_MARK_ASSET, accentText, alpha } from '../lib/theme';
import { ENGINE_DIR, PUBLIC_DIR, SRC_DIR } from '../render/paths';
import { TEMPLATE_LIST } from '../templates/registry';
import { section, test } from './harness';

const sources = (dir: string): string[] =>
  readdirSync(path.join(ENGINE_DIR, dir), { recursive: true })
    .map(String)
    .filter((f) => /\.tsx?$/.test(f))
    .map((f) => path.join(ENGINE_DIR, dir, f));

section('V15 branding');
await test('the social mark is a square transparent PNG and the historic icon is still there', () => {
  const png = readFileSync(path.join(PUBLIC_DIR, SOCIAL_MARK_ASSET));
  assert.equal(png.subarray(1, 4).toString(), 'PNG');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [512, 512]);
  assert.ok(png[25] === 6 || png[25] === 3, 'colour type with alpha (RGBA or palette)');
  assert.ok(existsSync(path.join(PUBLIC_DIR, 'icon-512.png')));
});
await test('every template stages the V15 mark and never the old one', async () => {
  for (const t of TEMPLATE_LIST) {
    const { publicAssets } = await t.resolve(t.example);
    for (const a of BRAND_ASSETS) assert.ok(publicAssets.includes(a), `${t.id}: ${a}`);
    assert.ok(!publicAssets.includes('icon-512.png'), t.id);
    for (const a of publicAssets) assert.ok(existsSync(path.join(PUBLIC_DIR, a)), `${t.id}: public/${a}`);
  }
});
await test('drawing code uses the theme only: no old logo, no old red', () => {
  for (const file of ['components', 'templates'].flatMap(sources)) {
    const code = readFileSync(file, 'utf8');
    assert.ok(!code.includes('icon-512'), `${file}: old mark`);
    assert.ok(!/COLORS\.red|#(?:e50914|dc2626|ef4444|b91c1c)/i.test(code), `${file}: old palette`);
  }
});
await test('palette = dark tokens of the site design system', () => {
  const css = readFileSync(path.join(SRC_DIR, 'styles', 'globals.css'), 'utf8');
  const token = (name: string) => {
    // First definition = `:root` (dark theme).
    const m = new RegExp(`--c-${name}:\\s*(\\d+) (\\d+) (\\d+)`).exec(css);
    assert.ok(m, `--c-${name} not found in globals.css`);
    return `#${m.slice(1).map((n) => Number(n).toString(16).padStart(2, '0')).join('')}`;
  };
  const pairs: [keyof typeof COLORS, string][] = [
    ['ink950', 'page'], ['ink900', 'nav'], ['ink800', 'surface'], ['ink700', 'surface-raised'], ['ink600', 'line'],
    ['ink200', 'fg-muted'], ['ink100', 'fg'], ['white', 'fg-strong'], ['brand', 'brand'], ['interactive', 'interactive'],
  ];
  for (const [color, name] of pairs) assert.equal(COLORS[color], token(name), `${color} ≠ --c-${name}`);
});
await test('text and brand colours are readable on the video backgrounds', () => {
  for (const bg of [COLORS.ink950, COLORS.ink900, COLORS.ink800]) {
    for (const fg of [COLORS.white, COLORS.ink100, COLORS.ink200, COLORS.ink300, COLORS.brand, COLORS.interactive]) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg}`);
    for (const w of animeWorlds) if (w.theme?.primary) assert.ok(contrast(accentText(w.theme.primary) as `#${string}`, bg) >= 4.5, `${w.slug} accent on ${bg}`);
  }
  for (const fill of [COLORS.brand, COLORS.interactive]) assert.ok(contrast(COLORS.onBrand, fill) >= 4.5, `text on ${fill}`);
});
await test('safe area keeps a usable stage; alpha() is a plain rgba', () => {
  assert.ok(SAFE.top >= 120 && SAFE.bottom >= 280 && SAFE.side >= 60);
  assert.ok(VERTICAL_FORMAT.height - SAFE.top - SAFE.bottom > 1200);
  assert.equal(alpha('#0a1018', 0.5), 'rgba(10,16,24,0.5)');
});
