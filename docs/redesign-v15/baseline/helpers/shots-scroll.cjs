// Long-page captures by REAL scrolling of the AppShell inner scroll container (`main`, inside an h-dvh shell):
// each step scrolls it by one container height, waits for `content-visibility:auto` sections to render, takes a
// viewport screenshot; the slices are then stitched in a page (no image dependency). Header = first viewport,
// footer = last viewport, so no empty `.cv-auto` sections and no layout forced open.
// Usage: node shots-scroll.cjs <base> <outDir>. Optional env: COLOR_SCHEME=light|dark, THEME=light|dark (as shots.cjs).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { pathToFileURL } = require('url');
// Shared launcher (`PW_CHROME`, else Playwright's default, else a chromium in PLAYWRIGHT_BROWSERS_PATH), as audit:a11y.
const launch = (opts) => import(pathToFileURL(path.join(__dirname, '../../../../scripts/chromium-launch.mjs')).href).then((m) => m.launchChromium(chromium, opts));
const [BASE, OUT] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const SCHEME = process.env.COLOR_SCHEME; const THEME = process.env.THEME ?? null;
const VIEW = [['m390', 390, 844, true], ['d1440', 1440, 900, false], ['uw3440', 3440, 1440, false]];
const ROUTES = [['home-en', '/en'], ['world-en', '/en/one-piece'], ['chars-en', '/en/one-piece/characters'],
  ['entity-en', '/en/one-piece/characters/monkey-d-luffy']];
const MAX_HEIGHT = 32000; // Chromium screenshot limit is ~32k px per side
const settle = (p) => p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

(async () => {
  const b = await launch(); const out = [];
  for (const [n, u] of ROUTES) for (const [id, w, h, mobile] of VIEW) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile,
      reducedMotion: 'reduce', ...(SCHEME ? { colorScheme: SCHEME } : {}) });
    await ctx.addInitScript((theme) => {
      localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 }));
      localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1');
      if (theme) localStorage.setItem('animeInteractiveMaps.theme', theme);
    }, THEME);
    const p = await ctx.newPage(); const errors = [];
    p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.waitForTimeout(400);
    // The scroll container: `main#main-content`, else the tallest scrollable element.
    const box = await p.evaluate(() => {
      const scrollable = (el) => /(auto|scroll)/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight + 4;
      let el = document.getElementById('main-content');
      if (!el || !scrollable(el)) { el = null; for (const c of document.querySelectorAll('*')) if (scrollable(c) && (!el || c.scrollHeight > el.scrollHeight)) el = c; }
      if (!el) return null;
      el.setAttribute('data-shot-scroller', ''); const r = el.getBoundingClientRect();
      return { top: Math.round(r.top + el.clientTop), height: el.clientHeight, scrollHeight: el.scrollHeight, docHeight: document.documentElement.scrollHeight };
    });
    const f = `${n}__${id}__scroll.png`;
    if (!box) { // no inner scroller: the document scrolls, fullPage is accurate
      await p.screenshot({ path: path.join(OUT, f), fullPage: true });
      out.push({ name: n, viewport: id, mode: 'document', file: f, errors: errors.length }); await ctx.close(); continue;
    }
    // `.cv-auto` placeholders (320 px) resize as sections render, so the scroll height is re-read at every step and the
    // loop also stops when scrollTop no longer advances (end reached). Instant scrolling, no smooth behaviour.
    const slices = []; let y = 0; let scrollHeight = box.scrollHeight;
    for (;;) {
      await p.evaluate((v) => { const el = document.querySelector('[data-shot-scroller]'); el.style.scrollBehavior = 'auto'; el.scrollTop = v; }, y);
      await p.waitForTimeout(250); await settle(p);
      const at = await p.evaluate(() => document.querySelector('[data-shot-scroller]').scrollTop);
      scrollHeight = await p.evaluate(() => document.querySelector('[data-shot-scroller]').scrollHeight);
      const prev = slices.length ? slices[slices.length - 1].at : -1;
      if (at <= prev) break; // did not advance: the previous slice was the last one
      slices.push({ at, png: (await p.screenshot()).toString('base64') });
      if (at + box.height >= scrollHeight || box.top + at + box.height >= MAX_HEIGHT) break;
      y = at + box.height;
    }
    box.scrollHeight = scrollHeight; // final, after every section has rendered once
    const bottom = box.top + box.height; // footer and anything below the scroller, from the last viewport
    const total = Math.min(box.top + box.scrollHeight + (h - bottom), MAX_HEIGHT);
    const crop = (png, srcY, dstY, height) => `<div style="position:absolute;left:0;top:${dstY}px;width:${w}px;height:${height}px;background:url(data:image/png;base64,${png}) 0 -${srcY}px no-repeat"></div>`;
    const parts = [crop(slices[0].png, 0, 0, box.top)]; // header
    for (const s of slices) parts.push(crop(s.png, box.top, box.top + s.at, box.height));
    parts.push(crop(slices[slices.length - 1].png, bottom, box.top + box.scrollHeight, h - bottom)); // footer
    const sheet = await b.newPage({ viewport: { width: w, height: Math.min(total, 4000) } });
    await sheet.setContent(`<body style="margin:0"><div style="position:relative;width:${w}px;height:${total}px">${parts.join('')}</div></body>`);
    await sheet.screenshot({ path: path.join(OUT, f), fullPage: true, clip: { x: 0, y: 0, width: w, height: total } });
    await sheet.close();
    out.push({ name: n, viewport: id, mode: 'inner-scroll', scrollerTop: box.top, scrollerHeight: box.height, scrollHeight: box.scrollHeight,
      documentHeight: box.docHeight, slices: slices.length, truncated: box.top + box.scrollHeight + (h - bottom) > MAX_HEIGHT, errors: errors.length, file: f });
    await ctx.close();
  }
  await b.close(); fs.writeFileSync(path.join(OUT, 'scroll.json'), JSON.stringify(out, null, 1));
  console.log(out.map((o) => `${o.name}/${o.viewport}:${o.mode}${o.scrollHeight ? ' ' + o.scrollHeight + 'px/' + o.slices : ''}`).join(' '));
})();
