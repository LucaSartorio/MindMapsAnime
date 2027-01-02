/**
 * Verifica del service worker (M8, controlli del PIANO «Gate tecnici»), con Playwright su una build di produzione.
 *
 *   PORT=4173 npm run preview:static            # in un altro terminale (dist/ di `npm run build`)
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/check-sw.ts
 *
 * BASE (default http://localhost:4173) può puntare a un'altra build raggiungibile. I controlli che riscrivono
 * `dist/sw.js` per simulare un nuovo deploy e il kill-switch girano solo in locale (BASE su localhost) e ripristinano
 * sempre il file originale (anche con Ctrl+C; dopo un kill forzato basta `npm run build`). Le richieste della pagina a
 * Web3Forms sono intercettate da Playwright, quindi nessuna segnalazione parte davvero finché il service worker non le
 * intercetta (Playwright non vede le richieste fatte dal service worker): è proprio ciò che SW-8 verifica.
 * Ogni controllo stampa ✓/✗; exit 1 se almeno uno fallisce.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type BrowserContext, type Page } from 'playwright';
import { killSource } from './vite/serviceWorkerPlugin';

const BASE = (process.env.BASE ?? 'http://localhost:4173').replace(/\/$/, '');
const LOCAL = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(BASE);
const DIST = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const HASHED = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css|woff2)$/;
const CONSENT = `try { localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 })); localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1'); } catch (e) {}`;

let failures = 0;
const results: { id: string; ok: boolean; detail: string }[] = [];
function check(id: string, ok: boolean, detail: string) {
  results.push({ id, ok, detail });
  if (!ok) failures++;
  console.log(`${ok ? '✓' : '✗'} ${id}: ${detail}`);
}

type CacheEntry = { cache: string; url: string; type: string; status: number };
const readCaches = (p: Page) =>
  p.evaluate(async () => {
    const out: { cache: string; url: string; type: string; status: number }[] = [];
    for (const name of await caches.keys()) {
      const c = await caches.open(name);
      for (const req of await c.keys()) {
        const res = await c.match(req);
        out.push({ cache: name, url: req.url, type: res?.headers.get('content-type') ?? '', status: res?.status ?? 0 });
      }
    }
    return out;
  });

async function waitControlled(p: Page) {
  await p.evaluate(async () => { await navigator.serviceWorker.ready; });
  if (!(await p.evaluate(() => !!navigator.serviceWorker.controller))) await p.reload({ waitUntil: 'networkidle' });
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH ?? '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
  const ctx: BrowserContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(CONSENT);
  // Web3Forms: mai contattato davvero; si registra chi ha visto la richiesta.
  // Ogni altro dominio è bloccato: il controllo non contatta nessun servizio esterno.
  const formHits: { method: string; viaSw: boolean; hasText: boolean }[] = [];
  await ctx.route((u) => u.origin !== BASE && u.hostname !== 'api.web3forms.com', (route) => route.abort());
  await ctx.route('https://api.web3forms.com/**', async (route) => {
    const body = route.request().postData() ?? '';
    formHits.push({ method: route.request().method(), viaSw: !!route.request().serviceWorker(), hasText: body.includes('Verifica automatica del service worker') });
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, message: 'ok (Playwright)' }) });
  });
  const p = await ctx.newPage();
  const consoleErrors: string[] = [];
  p.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });

  // SW-1 registrazione e controllo
  await p.goto(`${BASE}/en`, { waitUntil: 'networkidle' });
  const reg = await p.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { scope: r.scope, script: r.active?.scriptURL ?? '' }; });
  await waitControlled(p);
  const controlled = await p.evaluate(() => !!navigator.serviceWorker.controller);
  check('SW-1 registrazione', reg.scope === `${BASE}/` && reg.script === `${BASE}/sw.js` && controlled, `scope=${reg.scope} script=${reg.script} controlla=${controlled}`);

  // SW-2 intestazioni di /sw.js (su localhost: intestazioni di vercel.json emulate da serve-static)
  const swRes = await p.request.get(`${BASE}/sw.js`);
  const h = swRes.headers();
  const pageCsp = (await p.request.get(`${BASE}/en`)).headers()['content-security-policy'] ?? '';
  check(
    'SW-2 intestazioni /sw.js',
    swRes.status() === 200 && /javascript/.test(h['content-type'] ?? '') && /no-cache/.test(h['cache-control'] ?? '') && !!h['content-security-policy'] && h['content-security-policy'] === pageCsp && h['x-content-type-options'] === 'nosniff',
    `status=${swRes.status()} type=${h['content-type']} cache-control=${h['cache-control']} csp=${h['content-security-policy'] ? 'uguale alla pagina' : 'assente'} nosniff=${h['x-content-type-options']}${LOCAL ? ' (emulate in locale)' : ''}`,
  );

  // Navigazione ampia: mondo, scheda, mappa, ricerca aperta, hub, legali, 404, POST del modulo di segnalazione.
  for (const path of ['/en/naruto', '/en/naruto/factions/akatsuki', '/it/naruto', '/en/naruto/map', '/it/roadmap', '/en/whats-new', '/en/cookie-policy', '/en/privacy']) {
    await p.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
  }
  await p.goto(`${BASE}/en/naruto`, { waitUntil: 'networkidle' });
  await p.getByRole('button', { name: /search/i }).first().click();
  const input = p.getByRole('combobox').first();
  await input.waitFor({ state: 'visible', timeout: 10_000 });
  await input.fill('ita');
  await p.waitForTimeout(1500);
  const notFound = await p.goto(`${BASE}/en/does-not-exist-sw`, { waitUntil: 'networkidle' });
  check('SW-7 404 con SW attivo', notFound?.status() === 404 && (await p.evaluate(() => !!navigator.serviceWorker.controller)), `status=${notFound?.status()}`);

  // SW-8 modulo di segnalazione: POST cross-origin non intercettato né messo in cache.
  await p.goto(`${BASE}/en/support`, { waitUntil: 'networkidle' });
  const formResp = p.waitForResponse((r) => r.url().startsWith('https://api.web3forms.com/'), { timeout: 15_000 }).catch(() => null);
  let uiPath = 'modulo';
  try {
    await p.getByRole('button', { name: /report/i }).first().click();
    const dialog = p.getByRole('dialog');
    await dialog.locator('textarea').fill('Verifica automatica del service worker (Playwright, nessun invio reale).');
    for (const cb of await dialog.locator('input[type="checkbox"]').all()) {
      const name = (await cb.getAttribute('name')) ?? '';
      if (!/botcheck|honeypot/i.test(name) && (await cb.isVisible())) {
        const label = await cb.evaluate((el) => el.closest('label')?.textContent ?? '');
        if (/privacy|consent|acconsento|accept/i.test(label)) await cb.check();
      }
    }
    await dialog.getByRole('button', { name: /^send$/i }).click();
  } catch (e) {
    uiPath = 'fetch nella pagina (modulo non raggiungibile: ' + String(e).slice(0, 80) + ')';
    await p.evaluate(() => fetch('https://api.web3forms.com/submit', { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } }).catch(() => undefined));
  }
  const fr = await formResp;
  check('SW-8 modulo di segnalazione', uiPath === 'modulo' && !!fr && fr.status() === 200 && !fr.fromServiceWorker() && formHits.some((x) => x.method === 'POST' && !x.viaSw && x.hasText),
    `via ${uiPath} · risposta=${fr?.status()} dal SW=${fr?.fromServiceWorker()} richieste viste=${JSON.stringify(formHits)}`);

  // Canarini: richieste che il service worker NON deve mettere in cache (asset con query, immagine e JSON con hash).
  await p.goto(`${BASE}/en`, { waitUntil: 'networkidle' });
  const sample = (await readCaches(p)).map((e) => new URL(e.url).pathname).find((u) => u.endsWith('.js'));
  const canaries = await p.evaluate(async (js) => {
    const out: string[] = [];
    if (js) out.push(js + '?canary=1');
    const imgs = [...document.querySelectorAll('img')].map((i) => new URL(i.currentSrc || i.src, location.href)).filter((u) => u.origin === location.origin && u.pathname.startsWith('/assets/'));
    if (imgs[0]) out.push(imgs[0].pathname);
    for (const u of out) await fetch(u).catch(() => undefined);
    await fetch('/sitemap.xml').catch(() => undefined);
    return out;
  }, sample ?? null);
  await p.waitForTimeout(500);

  // SW-3 / SW-4 contenuto della cache dopo la navigazione
  const entries: CacheEntry[] = await readCaches(p);
  const names = [...new Set(entries.map((e) => e.cache))];
  const bad = entries.filter((e) => {
    const u = new URL(e.url);
    const fileOk = !LOCAL || existsSync(join(DIST, u.pathname));
    return u.origin !== BASE || u.search !== '' || !HASHED.test(u.pathname) || u.pathname.startsWith('/assets/worlds/') || e.status !== 200 || !/javascript|css|font|woff2/.test(e.type) || !fileOk;
  });
  check('SW-3 una sola cache versionata', names.length === 1 && /^amv-assets-[0-9a-f]{12}$/.test(names[0] ?? ''), `cache=${names.join(',')}`);
  check('SW-4 solo asset tecnici con hash', entries.length > 0 && bad.length === 0,
    `${entries.length} voci, fuori regola ${bad.length}${bad[0] ? ` es. ${bad[0].url} (${bad[0].type})` : ''}; tipi=${[...new Set(entries.map((e) => e.type.split(';')[0]))].join(',')}`);
  const ls = await p.evaluate(() => Object.keys(localStorage));
  const leaks = entries.filter((e) => /web3forms|\/(it|en|es|fr|de|ja)(\/|$)|\.json|\.html|\?/.test(new URL(e.url).pathname + new URL(e.url).search) || ls.some((k) => e.url.includes(k)));
  check('SW-4b niente pagine, API o dati personali', leaks.length === 0, `pagine/API/query/chiavi di localStorage nelle voci: ${leaks.length}`);
  const caught = canaries.filter((c) => entries.some((e) => { const u = new URL(e.url); return u.pathname + u.search === c; }));
  check('SW-4c canarini non in cache', canaries.length >= 2 && caught.length === 0, `richiesti ${canaries.length} (asset con query, immagine con hash) + sitemap · finiti in cache ${caught.length}`);

  // SW-5 offline: pagina già visitata → pagina offline (le pagine non sono in cache), localizzata, CSP propria
  consoleErrors.length = 0;
  await ctx.setOffline(true);
  const offIt = await p.goto(`${BASE}/it/naruto`).catch(() => null);
  const itBody = (await p.textContent('body').catch(() => '')) ?? '';
  const itCsp = offIt?.headers()['content-security-policy'] ?? '';
  const scripts = await p.locator('script').count();
  const offFr = await p.goto(`${BASE}/fr/naruto`).catch(() => null);
  const frBody = (await p.textContent('body').catch(() => '')) ?? '';
  const offEn = await p.goto(`${BASE}/en/naruto/factions/akatsuki`).catch(() => null);
  const enBody = (await p.textContent('body').catch(() => '')) ?? '';
  const cspErrors = consoleErrors.filter((m) => /Content Security Policy|CSP/i.test(m));
  check('SW-5 pagina offline',
    offIt?.status() === 503 && itBody.includes('Sei offline') && offFr?.status() === 503 && frBody.includes('hors ligne') && offEn?.status() === 503 && enBody.includes("You're offline") &&
      itCsp.startsWith("default-src 'none'") && !itCsp.includes('unsafe-inline') && scripts === 0 && cspErrors.length === 0,
    `it=${offIt?.status()} fr=${offFr?.status()} en=${offEn?.status()} (pagine già visitate, quindi non in cache) · script=${scripts} · errori CSP in console=${cspErrors.length}`);
  await ctx.setOffline(false);

  // SW-6 di nuovo online
  const back = await p.goto(`${BASE}/it/naruto`, { waitUntil: 'networkidle' });
  const h1 = await p.locator('main h1').count();
  check('SW-6 di nuovo online', back?.status() === 200 && h1 === 1, `status=${back?.status()} h1=${h1}`);

  // SW-9 / SW-10: nuovo deploy simulato e kill-switch (solo in locale, file ripristinato sempre)
  const swPath = join(DIST, 'sw.js');
  if (LOCAL && existsSync(swPath)) {
    const original = readFileSync(swPath, 'utf8');
    const restore = () => writeFileSync(swPath, original);
    const onSignal = () => { restore(); process.exit(130); };
    process.once('SIGINT', onSignal).once('SIGTERM', onSignal);
    try {
      const oldName = names[0] ?? '';
      const m = /const VERSION = "([0-9a-f]+)";/.exec(original);
      const next = (m?.[1] ?? '').split('').reverse().join('');
      writeFileSync(swPath, original.replace(/const VERSION = "[0-9a-f]+";/, `const VERSION = "${next}";`));
      await p.evaluate(async () => {
        const r = await navigator.serviceWorker.getRegistration();
        await r?.update();
        await new Promise<void>((res) => { const t = setTimeout(res, 8000); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); res(); }, { once: true }); });
      });
      await p.goto(`${BASE}/en`, { waitUntil: 'networkidle' });
      await p.waitForTimeout(500);
      const after = [...new Set((await readCaches(p)).map((e) => e.cache))];
      const allNames = await p.evaluate(() => caches.keys());
      check('SW-9 nuovo deploy (simulato)', !allNames.includes(oldName) && after.length === 1 && after[0] === `amv-assets-${next}`,
        `prima=${oldName} dopo=${allNames.join(',')}`);

      writeFileSync(swPath, killSource());
      await p.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r?.update(); });
      await p.waitForTimeout(3000);
      const killState = await p.evaluate(async () => ({ regs: (await navigator.serviceWorker.getRegistrations()).length, amv: (await caches.keys()).filter((k) => k.startsWith('amv-')).length }));
      check('SW-10 kill-switch (simulato)', killState.regs === 0 && killState.amv === 0, `registrazioni=${killState.regs} cache amv=${killState.amv}`);
    } finally {
      restore();
      process.off('SIGINT', onSignal).off('SIGTERM', onSignal);
    }
  } else {
    if (LOCAL) check('SW-9/SW-10 eseguibili', false, `dist/sw.js non trovato in ${DIST}`);
    else console.log('- SW-9/SW-10: non eseguiti (BASE non locale: richiedono di riscrivere dist/sw.js)');
  }

  await browser.close();
  console.log(`\n${results.filter((r) => r.ok).length}/${results.length} controlli superati`);
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
