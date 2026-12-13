// Contact sheets from shots.json: one PNG per group, tiles cropped to the top of each page. Usage: node sheets.cjs <shotsDir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const { pathToFileURL } = require('url');
// Shared launcher (`PW_CHROME`, else Playwright's default, else a chromium in PLAYWRIGHT_BROWSERS_PATH), as audit:a11y.
const launch = (opts) => import(pathToFileURL(path.join(__dirname, '../../../../scripts/chromium-launch.mjs')).href).then((m) => m.launchChromium(chromium, opts));
const dir = process.argv[2]; const rows = JSON.parse(fs.readFileSync(path.join(dir, 'shots.json')));
const groups = {}; for (const r of rows) (groups[r.name.startsWith('home-') && !['home-en'].includes(r.name) ? 'home-locales' : r.name] ??= []).push(r);
(async () => { const b = await launch(); const p = await b.newPage({ viewport: { width: 1800, height: 1000 } });
  for (const [g, rs] of Object.entries(groups)) {
    const tiles = rs.map((r) => `<figure><img src="data:image/png;base64,${fs.readFileSync(path.join(dir, r.file)).toString('base64')}"><figcaption>${r.name} · ${r.viewport}${r.uiLang ? ' · ui ' + r.uiLang : ''}</figcaption></figure>`).join('');
    await p.setContent(`<style>body{margin:8px;background:#ddd;font:13px sans-serif;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start}figure{margin:0;background:#fff;padding:4px}img{display:block;width:420px;max-height:620px;object-fit:cover;object-position:top}</style>${tiles}`);
    await p.screenshot({ path: path.join(dir, `sheet-${g}.png`), fullPage: true });
  } await b.close(); console.log(Object.keys(groups).map((g) => `sheet-${g}.png`).join(' ')); })();
