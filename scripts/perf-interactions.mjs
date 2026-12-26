#!/usr/bin/env node
/**
 * `npm run perf:interactions` — lab latency of the site's critical interactions (INP proxy), on a built `dist/`.
 * A MEASUREMENT, not a gate: timings depend on the machine, so it never fails on a number (exit 1 only if a
 * scenario cannot run). Compare two builds with the same command on the same machine, alternating, ≥ 3 runs.
 *
 *   npm run build && npm run preview:static        # in another terminal: http://localhost:4173
 *   npm run perf:interactions                        # all scenarios, 3 runs, CPU 4×
 *   BASE=http://localhost:4174 RUNS=5 CPU=4 npm run perf:interactions -- entity:nav-related,map:pin-open
 *
 * Method: mobile viewport (412×823, touch), consent already given (no banner), page loaded and idle, then CPU
 * throttling (CDP) and real input (Playwright tap/click/type). Latency = Event Timing API (`PerformanceObserver`
 * type `event`, `durationThreshold: 16`), the same source as INP: per interaction the longest entry, split into
 * input delay / processing / presentation delay. Also prints the long-task total after the input (work that would
 * delay the NEXT tap). Lab ≠ field: real INP comes from Vercel Speed Insights / CrUX (docs/performance/).
 */
import { existsSync, readdirSync } from 'node:fs';
import { chromium } from 'playwright';

const BASE = process.env.BASE ?? 'http://localhost:4173';
const RUNS = Number(process.env.RUNS ?? 3);
const CPU = Number(process.env.CPU ?? 4);
const only = process.argv[2]?.split(',').filter(Boolean);

/** Each scenario: page, optional setup steps (not measured), measured steps. Selectors are world-agnostic where possible. */
const SCENARIOS = {
  'entity:search-open': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'button[aria-label^="Search in world"], button[aria-label="Search all worlds"]']] }, // M7: ricerca globale
  'entity:lang-open': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'button[aria-label="Change language"]']] },
  'entity:menu-open': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'button[aria-label="Open world navigation"]']] },
  'entity:nav-related': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'main a[href="/en/one-piece/characters/roronoa-zoro"]']] },
  'entity:nav-to-list': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'main a[href="/en/one-piece/characters"]']] },
  'entity:nav-to-map': { url: '/en/one-piece/characters/monkey-d-luffy', steps: [['tap', 'main a[href^="/en/one-piece/map?character="]']] },
  'location:nav-related': { url: '/en/one-piece/locations/baratie', steps: [['tapFirst', 'main a[href^="/en/one-piece/characters/"]']] },
  'list:filter-type': { url: '/en/one-piece/characters', steps: [['type', 'main input', 'lu']] },
  'list:open-card': { url: '/en/one-piece/characters', steps: [['tapFirst', 'main a[href^="/en/one-piece/characters/"]']] },
  'home:nav-world': { url: '/en', steps: [['tapFirst', 'main a[href="/en/one-piece"]']] },
  'home:consent-accept': { url: '/en', consent: false, steps: [['tapText', 'button', /accept/i]] },
  'hub:nav-map': { url: '/en/one-piece', steps: [['tapFirst', 'main a[href="/en/one-piece/map"]']] },
  'timeline:nav-event': { url: '/en/one-piece/timeline', steps: [['tapFirst', 'main a[href*="/en/one-piece/"]']] },
  // Desktop viewport, like scripts/smoke.ts: on the 412 px viewport the pin is under the label layer for Playwright.
  'map:pin-open': { url: '/en/naruto/map', desktop: true, pre: [['wait', 2500]], steps: [['click', '.react-flow__node[data-id="loc-konoha"] .pointer-events-auto']] },
  'map:zoom-in': { url: '/en/one-piece/map', pre: [['wait', 2500]], steps: [['click', '.react-flow__controls-zoomin']] },
};

function chromiumPath() {
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!dir || !existsSync(dir)) return undefined;
  for (const entry of readdirSync(dir)) {
    if (!entry.startsWith('chromium-')) continue;
    for (const sub of ['chrome-linux', 'chrome-linux64']) if (existsSync(`${dir}/${entry}/${sub}/chrome`)) return `${dir}/${entry}/${sub}/chrome`;
  }
  return undefined;
}
async function launch() {
  try {
    return await chromium.launch();
  } catch (err) {
    const executablePath = chromiumPath();
    if (executablePath) return chromium.launch({ executablePath });
    throw err;
  }
}

/** Returning visitor: cookie choice made and map onboarding seen (same keys as scripts/smoke.ts). */
function consentInit() {
  try {
    localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ version: 2, timestamp: new Date().toISOString(), analytics: false, necessary: true }));
    localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1');
  } catch {}
}
function observerInit() {
  window.__ev = [];
  window.__lt = [];
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (e.interactionId) window.__ev.push({ id: e.interactionId, name: e.name, start: e.startTime, ps: e.processingStart, pe: e.processingEnd, dur: e.duration });
  }).observe({ type: 'event', durationThreshold: 16, buffered: true });
  new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push(e.duration); }).observe({ type: 'longtask', buffered: true });
}

async function act(page, [kind, sel, arg]) {
  if (kind === 'wait') return page.waitForTimeout(sel);
  const loc = kind === 'tapText' ? page.locator(sel, { hasText: arg }).first() : page.locator(sel).first();
  if (kind === 'tapFirst') { await loc.scrollIntoViewIfNeeded(); await page.waitForTimeout(300); }
  if (kind === 'type') return loc.pressSequentially(arg, { delay: 0 });
  if (kind === 'click') return loc.click({ timeout: 10_000 });
  return loc.tap({ timeout: 10_000 });
}

async function runOnce(browser, sc) {
  const ctx = await browser.newContext(
    sc.desktop
      ? { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }
      : { viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 },
  );
  try {
    if (sc.consent !== false) await ctx.addInitScript(consentInit);
    await ctx.addInitScript(observerInit);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.goto(BASE + sc.url, { waitUntil: 'networkidle' });
    await page.waitForTimeout(800);
    for (const s of sc.pre ?? []) await act(page, s);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.evaluate(() => { window.__ev = []; window.__lt = []; });
    for (const s of sc.steps) { await act(page, s); await page.waitForTimeout(400); }
    await page.waitForTimeout(1500);
    const { ev, lt } = await page.evaluate(() => ({ ev: window.__ev, lt: window.__lt }));
    const by = new Map();
    for (const e of ev) if (!by.has(e.id) || e.dur > by.get(e.id).dur) by.set(e.id, e);
    const ints = [...by.values()].map((e) => ({ dur: e.dur, delay: e.ps - e.start, proc: e.pe - e.ps, pres: e.start + e.dur - e.pe }));
    const worst = ints.reduce((m, x) => (x.dur > m.dur ? x : m), { dur: 0, delay: 0, proc: 0, pres: 0 });
    return { worst, lt: lt.reduce((s, x) => s + x, 0) };
  } finally {
    await ctx.close();
  }
}

const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const browser = await launch();
let failed = 0;
console.log(`[perf:interactions] ${BASE} · ${RUNS} runs · CPU ${CPU}× · mobile 412×823 touch`);
console.log('scenario'.padEnd(22), 'INP-like median', ' delay/proc/pres', '  runs', '  long tasks after (median ms)');
for (const name of only ?? Object.keys(SCENARIOS)) {
  const sc = SCENARIOS[name];
  if (!sc) { console.error(`unknown scenario ${name}`); failed++; continue; }
  const res = [];
  let err;
  for (let i = 0; i < RUNS; i++) {
    try { res.push(await runOnce(browser, sc)); } catch (e) { err = String(e.message).split('\n')[0]; }
  }
  if (!res.length) { console.log(name.padEnd(22), `ERROR ${err}`); failed++; continue; }
  const durs = res.map((r) => r.worst.dur);
  const m = res.find((r) => r.worst.dur === median(durs)).worst;
  console.log(name.padEnd(22), `${Math.round(median(durs))} ms`.padStart(15), `${Math.round(m.delay)}/${Math.round(m.proc)}/${Math.round(m.pres)}`.padStart(16), JSON.stringify(durs.map(Math.round)).padStart(6), `  ${Math.round(median(res.map((r) => r.lt)))}`);
}
await browser.close();
process.exit(failed ? 1 : 0);
