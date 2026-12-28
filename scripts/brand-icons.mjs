#!/usr/bin/env node
/**
 * Genera le icone del sito dal simbolo AniMapVerse «Sigillo kira» (lo stesso di `BrandMarkShapes` in
 * `src/components/layout/BrandMark.tsx`, qui con i colori fissi del tema scuro: sulle schede del browser e sulle
 * schermate home non ci sono i token CSS).
 *
 *     node scripts/brand-icons.mjs               # tutte le icone
 *     node scripts/brand-icons.mjs --only social # solo il marchio dei video (favicon e icone PWA non si toccano)
 *
 * Scrive in `public/`:
 *   - favicon-16/32/48.png e favicon.ico (16+32+48, PNG incorporati): riquadro arrotondato; a 16 px senza il quadrante
 *     di linee, che a quella misura diventa rumore;
 *   - apple-touch-icon.png (180), icon-192.png, app-icon-512.png (anche `maskable` nel manifest): fondo pieno, simbolo
 *     al 72 % e centrato, dentro la zona sicura delle icone mascherabili (raggio 40 %);
 *   - social-mark-512.png: il simbolo su fondo TRASPARENTE, senza riquadro, per i video e le cover del social engine
 *     (`SOCIAL_MARK_ASSET` in `tools/social-engine/lib/theme.ts`). Il sito non lo usa.
 * NON tocca `icon-512.png` né `favicon.png`: `icon-512.png` è il marchio dei video pubblicati prima del branding V15
 * (serve a riprodurli), `favicon.png` è il master del logo precedente.
 * Rendering con il Chromium di Playwright (già dipendenza degli smoke test): deterministico a parità di browser.
 * Se cambia il simbolo, aggiornare insieme `BrandMark.tsx` e `SHAPES` qui sotto, poi rieseguire lo script.
 */
import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public');

const NAVY = '#0B141F'; // --c-nav (tema scuro)
const GOLD = '#E9C58F'; // --c-brand (tema scuro)
const CYAN = '#83E5ED'; // --c-interactive (tema scuro)

const FOCUS_LINES =
  'M25.43 6.88L26.89 3.37M30.89 9.11L32.73 7.27M33.12 14.57L36.63 13.11M33.12 25.43L36.63 26.89M30.89 30.89' +
  'L32.73 32.73M25.43 33.12L26.89 36.63M14.57 33.12L13.11 36.63M9.11 30.89L7.27 32.73M6.88 25.43L3.37 26.89' +
  'M6.88 14.57L3.37 13.11M9.11 9.11L7.27 7.27M14.57 6.88L13.11 3.37';

/** Forme del simbolo in un viewBox 40×40 (vedi `BrandMarkShapes`). */
function SHAPES({ dial }) {
  return [
    dial ? `<path d="${FOCUS_LINES}" fill="none" stroke="${GOLD}" stroke-width="1.1" stroke-linecap="round"/>` : '',
    `<path d="M20 2Q21.3 18.7 34 20L20 20ZM6 20Q18.7 21.3 20 38L20 20Z" fill="${GOLD}"/>`,
    `<path d="M34 20Q21.3 21.3 20 38L20 20ZM6 20Q18.7 18.7 20 2L20 20Z" fill="${GOLD}" opacity=".45"/>`,
    `<circle cx="20" cy="20" r="2.2" fill="${NAVY}"/>`,
    `<circle cx="32.7" cy="7.3" r="2.2" fill="${CYAN}"/>`,
  ].join('');
}

/** Favicon: riquadro arrotondato a tutta tela. */
const tileSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}">` +
  `<rect width="40" height="40" rx="9" fill="${NAVY}"/>${SHAPES({ dial: size > 16 })}</svg>`;

/** Icone d'app: fondo pieno (le piattaforme applicano la loro maschera), simbolo al 72 % centrato. */
const appSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="${size}" height="${size}">` +
  `<rect width="40" height="40" fill="${NAVY}"/><g transform="translate(5.6 5.6) scale(.72)">${SHAPES({ dial: true })}</g></svg>`;

/** Marchio dei video: solo il simbolo, fondo trasparente. Il viewBox taglia il margine vuoto (le linee arrivano a 2,8–37,2). */
const socialSvg = (size) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="1 1 38 38" width="${size}" height="${size}">${SHAPES({ dial: true })}</svg>`;

/** Come `scripts/smoke.ts`: Chromium di default, altrimenti uno già presente in PLAYWRIGHT_BROWSERS_PATH. */
async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch (err) {
    const dir = process.env.PLAYWRIGHT_BROWSERS_PATH;
    if (dir && existsSync(dir)) {
      for (const entry of readdirSync(dir)) {
        if (!entry.startsWith('chromium-')) continue;
        for (const sub of ['chrome-linux', 'chrome-linux64']) {
          const exe = `${dir}/${entry}/${sub}/chrome`;
          if (existsSync(exe)) return chromium.launch({ executablePath: exe });
        }
      }
    }
    throw err;
  }
}

/** ICO con immagini PNG incorporate (supportato da tutti i browser attuali). */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, data }, i) => {
    const e = 6 + 16 * i;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt8(0, e + 2);
    header.writeUInt8(0, e + 3);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(data.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.data)]);
}

const args = process.argv.slice(2);
if (args.length && !(args.length === 2 && args[0] === '--only' && args[1] === 'social')) {
  console.error('Uso: node scripts/brand-icons.mjs [--only social]');
  process.exit(2);
}
const socialOnly = args.length > 0;

const browser = await launchBrowser();
const page = await browser.newPage({ deviceScaleFactor: 1 });
async function render(svg, size) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${svg}</body></html>`);
  return page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: true });
}

if (!socialOnly) {
  const favicons = [];
  for (const size of [16, 32, 48]) {
    const data = await render(tileSvg(size), size);
    writeFileSync(join(OUT, `favicon-${size}.png`), data);
    favicons.push({ size, data });
  }
  writeFileSync(join(OUT, 'favicon.ico'), ico(favicons));
  for (const [file, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['app-icon-512.png', 512]]) {
    writeFileSync(join(OUT, file), await render(appSvg(size), size));
  }
}
writeFileSync(join(OUT, 'social-mark-512.png'), await render(socialSvg(512), 512));
await browser.close();
const icons = 'favicon-16/32/48.png, favicon.ico, apple-touch-icon.png, icon-192.png, app-icon-512.png, ';
console.log(`[brand-icons] public/: ${socialOnly ? '' : icons}social-mark-512.png`);
