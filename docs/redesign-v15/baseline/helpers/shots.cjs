// Visual baseline: matrix screenshots + per-shot metrics (status, overflow, height, DOM, console errors).
// Usage: node shots.cjs <base> <outDir> [onboardingKey]. Optional env: COLOR_SCHEME=light|dark (emulated
// prefers-color-scheme), THEME=light|dark (stored preference `animeInteractiveMaps.theme`, from M2).
// fullPage sees one viewport on AppShell pages (inner scroll container): use shots-scroll.cjs for long pages.
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const { pathToFileURL } = require('url');
// Shared launcher (`PW_CHROME`, else Playwright's default, else a chromium in PLAYWRIGHT_BROWSERS_PATH), as audit:a11y.
const launch = (opts) => import(pathToFileURL(path.join(__dirname, '../../../../scripts/chromium-launch.mjs')).href).then((m) => m.launchChromium(chromium, opts));
const [BASE, OUT, SEEN = 'animeInteractiveMaps.onboarding.v1'] = process.argv.slice(2);
const SCHEME = process.env.COLOR_SCHEME; const THEME = process.env.THEME ?? null; fs.mkdirSync(OUT, { recursive: true });
const VIEW = [
  ['m320', 320, 640, true], ['m390', 390, 844, true], ['m430', 430, 932, true], ['t768', 768, 1024, true],
  ['d1440', 1440, 900, false], ['uw3440', 3440, 1440, false], ['l844', 844, 390, true], ['l932', 932, 430, true]];
const ROUTES = [['home-en', '/en'], ['world-en', '/en/one-piece'], ['map-en', '/en/one-piece/map'],
  ['chars-en', '/en/one-piece/characters'], ['entity-en', '/en/one-piece/characters/monkey-d-luffy']];
// locale sample (URL locales it/es/fr + UI-only de/ja via stored preference) at two widths
const LOCALES = [['it', '/it', null], ['es', '/es', null], ['fr', '/fr', null], ['de', '/en', 'de'], ['ja', '/en', 'ja']];
(async () => {
  const browser = await launch(); const rows = [];
  async function shot(name, url, vw, uiLang, firstVisit = false) {
    const [id, w, h, mobile] = vw;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce', ...(SCHEME ? { colorScheme: SCHEME } : {}) });
    if (!firstVisit) await ctx.addInitScript(([seen, lang, theme]) => {
      localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 }));
      if (seen) localStorage.setItem(seen, '1'); if (lang) localStorage.setItem('animeInteractiveMaps.locale', lang);
      if (theme) localStorage.setItem('animeInteractiveMaps.theme', theme);
    }, [SEEN, uiLang, THEME]);
    const page = await ctx.newPage(); const errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 160)); });
    let status = 0;
    try { const r = await page.goto(BASE + url, { waitUntil: 'networkidle', timeout: 45000 }); status = r?.status() ?? 0; } catch (e) { errors.push('goto: ' + e.message.slice(0, 120)); }
    await page.waitForTimeout(400);
    const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, sh: document.documentElement.scrollHeight, lang: document.documentElement.lang, dom: document.getElementsByTagName('*').length }));
    const file = `${name}__${id}.png`;
    await page.screenshot({ path: path.join(OUT, file), fullPage: !/map/.test(name) && m.sh < 12000 });
    rows.push({ name, url, viewport: id, uiLang: uiLang ?? '', status, htmlLang: m.lang, overflowX: m.sw > m.cw ? m.sw - m.cw : 0, scrollHeight: m.sh, domAfterHydration: m.dom, consoleErrors: errors.length, errors: errors.slice(0, 3), file });
    await ctx.close();
  }
  for (const [n, u] of ROUTES) for (const v of VIEW) await shot(n, u, v, null);
  for (const [n, u, l] of LOCALES) for (const v of [VIEW[1], VIEW[4]]) await shot('home-' + n, u, v, l);
  await shot('home-firstvisit-en', '/en', VIEW[1], null, true);
  await shot('map-firstvisit-en', '/en/one-piece/map', VIEW[4], null, true);
  await browser.close();
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify(rows, null, 1));
  const bad = rows.filter((r) => r.status !== 200 || r.overflowX || r.consoleErrors);
  console.log(`shots ${rows.length} · status!=200 ${rows.filter((r) => r.status !== 200).length} · overflowX ${rows.filter((r) => r.overflowX).length} · with console errors ${rows.filter((r) => r.consoleErrors).length}`);
  for (const r of bad) console.log(JSON.stringify(r));
})();
