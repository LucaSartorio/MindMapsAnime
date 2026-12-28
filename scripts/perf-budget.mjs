#!/usr/bin/env node
/**
 * `npm run perf:budget` — performance budgets on the built `dist/` (PERF-06). Runs at the end of `npm run build`
 * and is BLOCKING (exit 1 on a violation). It only reads files: same `dist/` → same result, no network, no browser,
 * ~1 s. Lab timings (Lighthouse) and field data (Vercel Speed Insights) are NOT gates: they are too noisy for a
 * blocking check; see docs/performance/ for the measurement procedure.
 *
 * What it guards, per page of a fixed sample (every page type of every published world, in /en and /it, + home):
 *  - critical JS: brotli bytes of the JavaScript the HTML fetches at default (high) priority — the entry
 *    `<script>` plus every `modulepreload` NOT marked `fetchpriority="low"`. This JS competes for the mobile link
 *    with the render-blocking CSS and the fonts. A world dataset preloaded at high priority (≈100-340 KB) pushed
 *    FCP/LCP of every world page ~1.7 s behind the homepage (2026-12-04 audit): this budget catches it;
 *  - eager JS: brotli bytes of ALL JavaScript the HTML loads before hydration (low priority included): what the
 *    phone parses/executes before the page answers taps. Catches a second world's dataset or a heavy library
 *    (React Flow, three.js) leaking into a page that does not use it;
 *  - CSS: brotli bytes of the render-blocking stylesheet(s);
 *  - font preloads: at most 2 (only the above-the-fold faces);
 *  - images on the homepage: no single eager-loadable `<img>` asset above IMG_MAX (world logos were 3840×2160
 *    PNGs shown at 151×85; /en and /it). In addition, on every localized home page (`/` + hreflang alternates:
 *    en, it, es, fr), every image reference of the HTML — `<img src|srcset>`, `<picture><source srcset>`, image
 *    preloads — is validated (srcset grammar) and each local file must exist inside dist/ and stay within IMG_MAX
 *    (`scripts/perf-budget-images.mjs`, tests `scripts/perf-budget-images.test.mjs`). CSS images, runtime-only
 *    images and other origins are not covered;
 *  - DOM size: HTML elements of the pre-rendered page (≈ DOM nodes after hydration). An index that renders a
 *    heavy subtree per card (e.g. one SVG gradient set per placeholder) multiplies it by hundreds of cards;
 *  - /map LCP image: the raster the HTML preloads. A world with map previews must preload them (`imagesrcset`,
 *    smallest candidate ≤ MAP_PREVIEW_MAX); a single raster above MAP_RASTER_MAX without previews fails (the
 *    738 KB-1.1 MB rasters were the LCP of /map on mobile, F-10 in docs/performance/).
 *
 * Budgets are calibrated on the 2026-12-04 build with ~10 % headroom (docs/performance/2026-12-04-performance-recovery-audit.md).
 * Raising one is a decision: explain it in the PR with the before/after numbers, never to make a build green.
 *   node scripts/perf-budget.mjs           # check (exit 1 on violations)
 *   node scripts/perf-budget.mjs --report  # print the per-page table too
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';
import { SITE_ORIGIN, checkImageCandidates, localizedHomePages, resolveReference } from './perf-budget-images.mjs';

const DIST = process.env.DIST ?? 'dist';
const report = process.argv.includes('--report');
const KB = 1024;

// Budgets (brotli bytes). Keys: page type.
// 2026-12-04 measured maxima (after PERF-04): critical JS home 159.0 / world 207.7 / map 487.2, eager JS 487.2 (One
// Piece; the map page loads React Flow only after boot), CSS 25.2.
// Phase 2 (latin/latin-ext font subsets, one gradient per placeholder, map previews): CSS 11.1, DOM elements max
// 14,102 (/en/one-piece/characters); /map preloads previews instead of the 738 KB-1.1 MB rasters (values: --report).
const BUDGET = {
  // map: the dataset keeps its default priority there (see scripts/prerender.ts), so critical = eager.
  criticalJs: { home: 175 * KB, world: 230 * KB, map: 540 * KB },
  eagerJs: { home: 175 * KB, world: 540 * KB, map: 540 * KB },
  css: 13 * KB,
  fontPreloads: 2,
  imgMax: 64 * KB,
  domElements: 15_500,
  mapPreviewMax: 170 * KB,
  mapRasterMax: 400 * KB,
};

if (!existsSync(join(DIST, 'assets'))) {
  console.error(`[perf:budget] ${DIST}/assets not found: run "npm run build" first.`);
  process.exit(1);
}

const brCache = new Map();
function brotli(file) {
  if (!brCache.has(file)) {
    // Only same-site files of dist/: an absolute URL or a `..` segment is not a build asset (counted as missing).
    const local = /^\/(?!\/)/.test(file) && !file.includes('..');
    const p = join(DIST, file.slice(1));
    const n = local && existsSync(p)
      ? brotliCompressSync(readFileSync(p), { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }).length
      : NaN;
    brCache.set(file, n);
  }
  return brCache.get(file);
}

const attr = (tag, name) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];

/** Pages to check: home + each page type of every world pre-rendered as available (it has a /map page). */
function samplePages() {
  const pages = [{ file: 'en/index.html', type: 'home' }, { file: 'it/index.html', type: 'home' }];
  for (const lang of ['en', 'it']) {
    const langDir = join(DIST, lang);
    if (!existsSync(langDir)) continue; // incomplete dist/: reported below by the page-count check
    for (const world of readdirSync(langDir).sort()) {
      const dir = join(langDir, world);
      if (!statSync(dir).isDirectory() || !existsSync(join(dir, 'map', 'index.html'))) continue;
      pages.push({ file: `${lang}/${world}/index.html`, type: 'world' });
      pages.push({ file: `${lang}/${world}/map/index.html`, type: 'map' });
      for (const sub of readdirSync(dir).sort()) {
        const subDir = join(dir, sub);
        if (sub === 'map' || !statSync(subDir).isDirectory()) continue;
        if (existsSync(join(subDir, 'index.html'))) pages.push({ file: `${lang}/${world}/${sub}/index.html`, type: 'world' });
        const first = readdirSync(subDir).sort().find((e) => existsSync(join(subDir, e, 'index.html')) && e !== 'page');
        if (first) pages.push({ file: `${lang}/${world}/${sub}/${first}/index.html`, type: 'world' });
      }
    }
  }
  return pages.filter((p) => existsSync(join(DIST, p.file)));
}

const violations = [];
const rows = [];
const weighedSrc = new Map(); // home page → <img src> paths weighed by the rule below (not weighed twice)
for (const { file, type } of samplePages()) {
  const html = readFileSync(join(DIST, file), 'utf8');
  const head = html.slice(0, html.indexOf('</head>'));
  const tags = html.match(/<(?:script|link)\b[^>]*>/g) ?? [];
  let critical = 0;
  let eager = 0;
  let css = 0;
  let fonts = 0;
  for (const tag of tags) {
    const src = attr(tag, 'src');
    const href = attr(tag, 'href');
    const rel = attr(tag, 'rel');
    if (tag.startsWith('<script') && src && attr(tag, 'type') === 'module') {
      critical += brotli(src);
      eager += brotli(src);
    } else if (rel === 'modulepreload' && href) {
      eager += brotli(href);
      if (attr(tag, 'fetchpriority') !== 'low') critical += brotli(href);
    } else if (rel === 'stylesheet' && href && head.includes(tag)) {
      css += brotli(href);
    } else if (rel === 'preload' && attr(tag, 'as') === 'font') {
      fonts += 1;
    }
  }
  const check = (what, value, max, unit = 'KB') => {
    if (Number.isNaN(value)) violations.push(`${file}: ${what} references a missing file`);
    else if (value > max) {
      const fmt = (n) => (unit === 'KB' ? `${(n / KB).toFixed(1)} KB` : String(n));
      violations.push(`${file}: ${what} ${fmt(value)} > budget ${fmt(max)}`);
    }
  };
  check('critical JS (brotli, high priority)', critical, BUDGET.criticalJs[type]);
  check('eager JS (brotli, before hydration)', eager, BUDGET.eagerJs[type]);
  check('render-blocking CSS (brotli)', css, BUDGET.css);
  check('font preloads', fonts, BUDGET.fontPreloads, 'n');
  if (type === 'home') {
    const checkedSrc = new Set();
    for (const img of html.match(/<img\b[^>]*>/g) ?? []) {
      const src = attr(img, 'src');
      if (!src || !src.startsWith('/assets/') || src.includes('..')) continue;
      const p = join(DIST, src.slice(1));
      // Recorded only when the decoded, normalised path (the key of checkImageCandidates) is the very file weighed
      // here: `%20`, `?v=` or `//` in src never let a file go unweighed by both checks.
      const ref = resolveReference(src, `${SITE_ORIGIN}/`);
      if (ref.kind === 'local' && join(DIST, ...ref.segments) === p) checkedSrc.add(ref.segments.join('/'));
      if (existsSync(p) && statSync(p).size > BUDGET.imgMax) {
        violations.push(`${file}: image ${src} is ${(statSync(p).size / KB).toFixed(0)} KB > ${BUDGET.imgMax / KB} KB (resize it to ~3× its displayed size)`);
      }
    }
    weighedSrc.set(file, checkedSrc);
  }
  const dom = (html.match(/<[a-zA-Z][\w-]*[\s/>]/g) ?? []).length;
  check('HTML elements (DOM size)', dom, BUDGET.domElements, 'n');
  let mapImg = 0;
  if (type === 'map') {
    for (const tag of html.match(/<link\b[^>]*>/g) ?? []) {
      if (attr(tag, 'rel') !== 'preload' || attr(tag, 'as') !== 'image') continue;
      const size = (src) => {
        const p = join(DIST, src.slice(1));
        return src.startsWith('/') && !src.includes('..') && existsSync(p) ? statSync(p).size : NaN;
      };
      const set = attr(tag, 'imagesrcset');
      if (set) {
        const sizes = set.split(',').map((c) => size(c.trim().split(/\s+/)[0]));
        mapImg = Math.min(...sizes);
        check('smallest /map preview (imagesrcset)', mapImg, BUDGET.mapPreviewMax);
      } else {
        const href = attr(tag, 'href') ?? '';
        mapImg = size(href);
        if (Number.isNaN(mapImg)) violations.push(`${file}: /map image preload references a missing file (${href})`);
        else if (!href.endsWith('.svg') && mapImg > BUDGET.mapRasterMax) {
          violations.push(`${file}: /map preloads a ${(mapImg / KB).toFixed(0)} KB raster without imagesrcset previews > ${BUDGET.mapRasterMax / KB} KB (scripts/map-previews.py)`);
        }
      }
    }
  }
  rows.push({ file, type, critical, eager, css, fonts, dom, mapImg });
}

if (rows.length < 10) violations.push(`only ${rows.length} pages sampled: is dist/ complete?`);

// Additive (scripts/perf-budget-images.mjs): every image reference of EVERY localized home page (`/` and the
// hreflang alternates of /en: en, it, es, fr today) — <img src|srcset>, <picture><source>, image preloads — is
// validated and each local file must exist inside dist/ and stay within IMG_MAX. The <img src="/assets/…"> files the
// rule above already weighed on /en and /it are not weighed twice. Not covered: CSS images, runtime-only images,
// other origins (see the module header).
const VERCEL_JSON = new URL('../vercel.json', import.meta.url); // repository file, whatever the cwd
const vercel = existsSync(VERCEL_JSON) ? JSON.parse(readFileSync(VERCEL_JSON, 'utf8')) : {};
const homes = localizedHomePages(DIST);
for (const file of homes.missing) violations.push(`${file}: home page declared in hreflang but missing from dist/`);
for (const file of homes.files) {
  const html = readFileSync(join(DIST, file), 'utf8');
  violations.push(...checkImageCandidates({ html, file, dist: DIST, max: BUDGET.imgMax, alreadyWeighed: weighedSrc.get(file), trailingSlash: vercel.trailingSlash === true }));
}

if (report) {
  const k = (n) => (n / KB).toFixed(1).padStart(7);
  console.log('page'.padEnd(64), 'type ', 'critJS', ' eagerJS', '    CSS', 'fonts', '   DOM', ' mapImg');
  for (const r of rows) console.log(r.file.padEnd(64), r.type.padEnd(5), k(r.critical), k(r.eager), k(r.css), String(r.fonts).padStart(5), String(r.dom).padStart(6), r.mapImg ? k(r.mapImg) : '      -');
}
const max = (t, f) => Math.max(0, ...rows.filter((r) => t.includes(r.type)).map((r) => r[f]));
console.log(
  `[perf:budget] ${rows.length} pages · max critical JS home ${(max(['home'], 'critical') / KB).toFixed(1)} KB / world ${(max(['world'], 'critical') / KB).toFixed(1)} KB` +
    ` / map ${(max(['map'], 'critical') / KB).toFixed(1)} KB · max eager JS world ${(max(['world'], 'eager') / KB).toFixed(1)} KB / map ${(max(['map'], 'eager') / KB).toFixed(1)} KB · CSS ${(max(['home', 'world', 'map'], 'css') / KB).toFixed(1)} KB (brotli)` +
    ` · DOM max ${max(['home', 'world', 'map'], 'dom')} elements · /map image max ${(max(['map'], 'mapImg') / KB).toFixed(0)} KB`,
);
if (violations.length) {
  console.error(`[perf:budget] ${violations.length} violations:`);
  for (const v of violations.slice(0, 30)) console.error(`  ✗ ${v}`);
  process.exit(1);
}
console.log('[perf:budget] OK');
