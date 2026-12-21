/**
 * Smoke test end-to-end della build di produzione.
 *
 * Avvia `vite preview`, apre le rotte chiave con Chromium headless e verifica
 * che renderizzino davvero (homepage, mappe, archivi) senza errori in console.
 * Serve a intercettare regressioni di runtime che `tsc`/build NON vedono
 * (es. chunk circolari, import rotti, crash al mount).
 *
 * Uso:  npm run smoke
 * Richiede Chromium di Playwright:  npx playwright install chromium
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { chromium, type ConsoleMessage } from 'playwright';
import { isExplorerRequest, launchBrowser as launchWebGLBrowser, readExplorerReport, WEBGL_ARGS } from './explorer3d-lab';
import { SCENE_MANIFESTS } from '../src/features/explorer3d/launcher/manifests';
import { animeWorlds, getWorldUrlSlug } from '../src/data/worlds';
import { worldsWithMap } from '../src/seo/worldLinks';
import { en as EN_UI } from '../src/i18n/resources/en';
import { ja as JA_UI } from '../src/i18n/resources/ja';
import { it as IT_UI } from '../src/i18n/resources/it';

const PORT = 4188;
const BASE = `http://localhost:${PORT}`;

/**
 * Risolve un eseguibile Chromium. Usa quello di default di Playwright; se manca
 * (es. il numero di build scaricato non combacia con la versione installata,
 * tipico in ambienti con cache browser preesistente) ripiega su un qualsiasi
 * chromium già presente in PLAYWRIGHT_BROWSERS_PATH. Le build recenti usano
 * `chrome-linux64/` (prima `chrome-linux/`): senza entrambe le cartelle, nelle
 * sessioni Cloud lo smoke falliva dopo la build completa.
 */
function resolveExecutablePath(): string | undefined {
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH;
  if (!dir || !existsSync(dir)) return undefined;
  for (const entry of readdirSync(dir)) {
    if (!entry.startsWith('chromium-')) continue;
    for (const sub of ['chrome-linux', 'chrome-linux64']) {
      const exe = `${dir}/${entry}/${sub}/chrome`;
      if (existsSync(exe)) return exe;
    }
  }
  return undefined;
}

async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch (err) {
    const executablePath = resolveExecutablePath();
    if (executablePath) return chromium.launch({ executablePath });
    throw err;
  }
}

/**
 * Rumore "di ambiente" da ignorare: gli script Vercel Analytics/Speed-Insights
 * esistono solo su Vercel (404 in preview locale), font/cert in sandbox, e i
 * generici "Failed to load resource" (privi di URL: il problema reale, se c'è,
 * emerge comunque come pageerror o come 404 su un URL tracciato a parte).
 */
const IGNORED = [
  '_vercel',
  'ERR_CERT',
  'favicon',
  'net::ERR_',
  'Failed to load resource',
];
/** URL di risorse il cui 404 è atteso/benigno fuori da Vercel. */
const IGNORED_404 = ['/_vercel/', 'favicon'];

function waitForServer(url: string, timeoutMs = 30_000): Promise<void> {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    const tick = async () => {
      try {
        const res = await fetch(url);
        if (res.ok) return resolve();
      } catch {
        /* non ancora pronto */
      }
      if (Date.now() - start > timeoutMs) {
        return reject(new Error(`Server non pronto su ${url}`));
      }
      setTimeout(tick, 300);
    };
    void tick();
  });
}

interface Check {
  path: string;
  /** Almeno uno di questi testi deve comparire nel body. */
  anyOf: string[];
  /** Selettore opzionale da attendere (es. nodi mappa). */
  selector?: string;
  /** Conteggio minimo del selettore. */
  minCount?: number;
  /**
   * L'HTML pre-renderizzato deve essere IDRATATO (nodi DOM conservati), non
   * ricreato: un mismatch di idratazione fa ricostruire il DOM al client.
   */
  hydrated?: boolean;
}

const CHECKS: Check[] = [
  // `/` → redirect per lingua (307) → home: i mondi disponibili sono link reali.
  { path: '/', anyOf: ['AniMapVerse'], selector: 'a[href^="/en/"]', minCount: 5, hydrated: true },
  { path: '/en/naruto', anyOf: ['Naruto'], selector: 'main h1', minCount: 1, hydrated: true },
  { path: '/en/naruto/map', anyOf: ['Naruto'], selector: '.react-flow__node', minCount: 10, hydrated: true },
  { path: '/en/one-piece/map', anyOf: ['One Piece'], selector: '.react-flow__node', minCount: 10, hydrated: true },
  { path: '/it/hunter-x-hunter/map', anyOf: ['Hunter'], selector: '.react-flow__node', minCount: 5 },
  { path: '/en/naruto/characters', anyOf: ['Naruto'], selector: 'input[type=search]', minCount: 1, hydrated: true },
  { path: '/it/one-piece/characters', anyOf: ['One Piece'], selector: 'input[type=search]', minCount: 1 },
  { path: '/en/hunter-x-hunter/abilities', anyOf: ['Nen'], selector: 'input[type=search]', minCount: 1 },
  { path: '/en/naruto/characters/itachi-uchiha', anyOf: ['Itachi'], selector: 'nav[aria-label] ol li', minCount: 3, hydrated: true },
  { path: '/it/one-piece/locations/page/2', anyOf: ['One Piece'], selector: 'main article a[href^="/it/one-piece/locations/"]', minCount: 20, hydrated: true },
  { path: '/en/naruto/timeline', anyOf: ['Naruto'], selector: 'li[id^="event-"]', minCount: 10, hydrated: true },
  { path: '/en/about', anyOf: ['AniMapVerse'] },
  // Hub Novità + Roadmap (M8): due URL, un layout lazy; i link ai mondi in arrivo vivono nella Roadmap.
  { path: '/en/whats-new', anyOf: ['AniMapVerse'], selector: 'main ol > li', minCount: 8, hydrated: true },
  { path: '/it/roadmap', anyOf: ['AniMapVerse'], selector: 'main section a[href^="/it/"]', minCount: 10, hydrated: true },
  // Spagnolo: home e pagine dei mondi tradotti (overlay applicato prima dell'idratazione).
  { path: '/es', anyOf: ['AniMapVerse'], selector: 'a[href^="/es/naruto"]', minCount: 1, hydrated: true },
  { path: '/es/naruto/characters/itachi-uchiha', anyOf: ['Genio Uchiha'], selector: 'nav[aria-label] ol li', minCount: 3, hydrated: true },
  { path: '/es/naruto/map', anyOf: ['Naruto'], selector: '.react-flow__node', minCount: 10 },
];

/**
 * Pagine su cui la head SEO dopo l'idratazione deve coincidere con l'HTML
 * statico: personaggi di Naruto e One Piece nelle 4 lingue URL + due landing.
 */
const HEAD_PARITY_PAGES = [
  ...['it', 'en', 'es', 'fr'].flatMap((l) => [
    `/${l}/naruto/characters/itachi-uchiha`,
    `/${l}/one-piece/characters/monkey-d-luffy`,
  ]),
  '/it/naruto',
  '/fr/one-piece',
];

/** Navigazioni SPA (click su un link delle relazioni) dopo cui la head deve essere quella della pagina di arrivo. */
const SPA_NAVIGATIONS: [from: string, to: string][] = [
  ['/en/naruto/characters/itachi-uchiha', '/en/naruto/characters/sasuke-uchiha'],
  ['/it/one-piece/characters/monkey-d-luffy', '/it/one-piece/characters/monkey-d-garp'],
  ['/fr/naruto/characters/itachi-uchiha', '/fr/naruto/characters/sasuke-uchiha'],
  ['/es/one-piece/characters/monkey-d-luffy', '/es/one-piece/characters/roronoa-zoro'],
];

/** Mondi pubblicati con mappa (SEO-05): le CTA della home e le liste "altri mondi" ne dipendono. */
const SEO05_PUBLISHED_MAPS = worldsWithMap().length;
/** Landing e mappe in tutte le lingue URL su cui controllare il blocco "altri mondi". */
const SEO05_PAGES = ['/en/naruto', '/it/one-piece', '/es/naruto/map', '/fr/one-piece/map', '/en/naruto/map', '/it/one-piece/map'];

interface SeoHead {
  canonical: string | null;
  robots: string | null;
  description: string | null;
  ogLocale: string | null;
  ogLocaleAlternates: string[];
  hreflang: [string, string][];
}

const decodeEntities = (s: string) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');

/** Head SEO dell'HTML pre-renderizzato (tag `data-seo` scritti da `renderHeadHtml`). */
function headFromHtml(html: string): SeoHead {
  const head = html.split('</head>')[0];
  const one = (re: RegExp) => {
    const m = head.match(re);
    return m ? decodeEntities(m[1]) : null;
  };
  return {
    canonical: one(/<link rel="canonical" href="([^"]*)"/),
    robots: one(/<meta name="robots" content="([^"]*)"/),
    description: one(/<meta name="description" content="([^"]*)"/),
    ogLocale: one(/<meta property="og:locale" content="([^"]*)"/),
    ogLocaleAlternates: [...head.matchAll(/<meta property="og:locale:alternate" content="([^"]*)"/g)].map((m) => m[1]).sort(),
    hreflang: [...head.matchAll(/<link rel="alternate" hreflang="([^"]*)" href="([^"]*)"/g)]
      .map((m): [string, string] => [m[1], decodeEntities(m[2])])
      .sort(),
  };
}

/** Stessa head letta dal DOM vivo (eseguita nel browser: niente riferimenti esterni). */
function headFromDom(): SeoHead {
  const h = document.head;
  return {
    canonical: h.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? null,
    robots: h.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
    description: h.querySelector('meta[name="description"]')?.getAttribute('content') ?? null,
    ogLocale: h.querySelector('meta[property="og:locale"]')?.getAttribute('content') ?? null,
    ogLocaleAlternates: Array.from(h.querySelectorAll('meta[property="og:locale:alternate"]'))
      .map((m) => m.getAttribute('content') ?? '')
      .sort(),
    hreflang: Array.from(h.querySelectorAll('link[rel="alternate"][hreflang]'))
      .map((l) => [l.getAttribute('hreflang') ?? '', l.getAttribute('href') ?? ''] as [string, string])
      .sort(),
  };
}

const sameHead = (a: SeoHead, b: SeoHead) => JSON.stringify(a) === JSON.stringify(b);

async function main() {
  // Server con semantica Vercel (redirect, 404 veri): `vite preview` servirebbe
  // index.html con 200 per qualsiasi path.
  const preview: ChildProcess = spawn(
    'npx',
    ['tsx', '--tsconfig', 'scripts/tsconfig.json', 'scripts/serve-static.ts'],
    { stdio: 'ignore', env: { ...process.env, PORT: String(PORT) } },
  );

  let failures = 0;
  const consoleErrors: string[] = [];

  try {
    await waitForServer(BASE);
    const browser = await launchBrowser();
    const page = await browser.newPage();
    // Marca i nodi dell'HTML statico prima che React parta: se dopo il boot il
    // primo figlio di #root è ancora lo stesso nodo, l'idratazione è riuscita.
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        const first = document.getElementById('root')?.firstElementChild as
          | (Element & { __ssr?: boolean })
          | null;
        if (first) first.__ssr = true;
      });
    });
    page.on('pageerror', (e) => consoleErrors.push(`pageerror: ${e.message}`));
    page.on('console', (m: ConsoleMessage) => {
      const text = m.text();
      if (m.type() === 'error' && !IGNORED.some((s) => text.includes(s))) {
        consoleErrors.push(`console: ${text}`);
      }
    });
    // 3D explorer: la navigazione ordinaria non scarica mai i chunk 3D (elenco dalla guardia di build).
    const explorerReport = readExplorerReport();
    const explorerHits: string[] = [];
    page.on('request', (r) => {
      if (isExplorerRequest(r.url(), explorerReport)) explorerHits.push(r.url());
    });
    // 404/5xx su URL reali (asset/chunk mancanti), escluse risorse benigne.
    page.on('response', (r) => {
      if (r.status() >= 400 && !IGNORED_404.some((s) => r.url().includes(s))) {
        consoleErrors.push(`http ${r.status()}: ${r.url()}`);
      }
    });

    for (const check of CHECKS) {
      const before = consoleErrors.length;
      await page.goto(`${BASE}${check.path}`, { waitUntil: 'networkidle', timeout: 30_000 });
      const body = (await page.textContent('body')) ?? '';
      let ok = check.anyOf.some((s) => body.includes(s));
      let detail = '';
      if (ok && check.selector) {
        try {
          await page.waitForSelector(check.selector, { timeout: 20_000 });
          const count = await page.locator(check.selector).count();
          if (count < (check.minCount ?? 1)) {
            ok = false;
            detail = ` (${check.selector}: ${count} < ${check.minCount})`;
          } else {
            detail = ` · ${check.selector}=${count}`;
          }
        } catch {
          ok = false;
          detail = ` (selettore non trovato: ${check.selector})`;
        }
      }
      if (ok && check.hydrated) {
        const kept = await page.evaluate(
          () => (document.getElementById('root')?.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true,
        );
        if (!kept) {
          ok = false;
          detail += ' (HTML statico ricreato: mismatch di idratazione)';
        } else detail += ' · idratato';
      }
      const newErrors = consoleErrors.length - before;
      if (newErrors > 0) {
        ok = false;
        detail += ` (${newErrors} errori console)`;
      }
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} ${check.path}${detail}`);
    }

    // Head SEO dopo l'idratazione e dopo una navigazione SPA = HTML statico della
    // stessa pagina (regressione SEO-01: il client perdeva gli hreflang es/fr).
    {
      const html = async (path: string) => (await fetch(`${BASE}${path}`)).text();
      for (const path of HEAD_PARITY_PAGES) {
        const expected = headFromHtml(await html(path));
        await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
        await page.waitForTimeout(300);
        const actual = await page.evaluate(headFromDom);
        const ok = sameHead(expected, actual) && expected.hreflang.length > 0;
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} head SEO idratata = HTML ${path} · hreflang ${actual.hreflang.map((h) => h[0]).join(',')}`);
        if (!ok) console.log(`    atteso ${JSON.stringify(expected)}\n    trovato ${JSON.stringify(actual)}`);
      }
      for (const [from, to] of SPA_NAVIGATIONS) {
        await page.goto(`${BASE}${from}`, { waitUntil: 'networkidle', timeout: 30_000 });
        // Marcatore sulla window: sopravvive solo a una navigazione CLIENT-side
        // (un caricamento completo della pagina lo azzererebbe).
        await page.evaluate(() => ((window as unknown as { __spa?: number }).__spa = 1));
        const link = page.locator(`main a[href="${to}"]`).first();
        const clicked = await link
          .click({ timeout: 8_000 })
          .then(() => true)
          .catch(() => false);
        await page.waitForURL(`**${to}`, { timeout: 8_000 }).catch(() => {});
        await page.waitForLoadState('networkidle');
        await page.waitForTimeout(300);
        const expected = headFromHtml(await html(to));
        const actual = await page.evaluate(headFromDom);
        const spa = await page.evaluate(() => (window as unknown as { __spa?: number }).__spa === 1);
        const ok =
          clicked &&
          spa &&
          page.url() === `${BASE}${to}` &&
          expected.hreflang.length > 0 &&
          sameHead(expected, actual);
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} head SEO dopo navigazione SPA ${from} → ${to}`);
        if (!ok) console.log(`    click ${clicked} · spa ${spa} · url ${page.url()}\n    atteso ${JSON.stringify(expected)}\n    trovato ${JSON.stringify(actual)}`);
      }
    }

    // Link interni fra mondi (SEO-05): nell'HTML statico, uguali dopo
    // l'idratazione, verso mappe esistenti, nella lingua della pagina.
    {
      const mapLinks = (html: string, lang: string) =>
        [...html.matchAll(/<a[^>]*\shref="(\/[a-z]{2}\/[a-z0-9-]+\/map)"/g)].map((m) => m[1]).filter((h) => h.startsWith(`/${lang}/`));
      const otherWorldsSection = (html: string) => html.match(/<section aria-labelledby="other-worlds-[^"]+"[\s\S]*?<\/section>/)?.[0] ?? '';
      const status = async (path: string) => (await fetch(`${BASE}${path}`, { redirect: 'manual' })).status;
      // Home: una CTA "mappa" per ogni mondo pubblicato.
      for (const lang of ['en', 'it', 'es', 'fr']) {
        const html = await (await fetch(`${BASE}/${lang}`)).text();
        const links = [...new Set(mapLinks(html, lang))];
        const statuses = await Promise.all(links.map(status));
        await page.goto(`${BASE}/${lang}`, { waitUntil: 'networkidle', timeout: 30_000 });
        const dom = await page.evaluate((l) => [...new Set([...document.querySelectorAll(`main a[href^="/${l}/"][href$="/map"]`)].map((a) => a.getAttribute('href')))].sort(), lang);
        const ok = links.length === SEO05_PUBLISHED_MAPS && statuses.every((s) => s === 200) && JSON.stringify(dom) === JSON.stringify([...links].sort());
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} home /${lang}: ${links.length} link diretti alle mappe (HTML statico = DOM idratato, tutti 200)`);
      }
      // Landing e mappe: "altri mondi" senza la pagina corrente.
      for (const path of SEO05_PAGES) {
        const [, lang, world] = path.split('/');
        const html = await (await fetch(`${BASE}${path}`)).text();
        const links = mapLinks(otherWorldsSection(html), lang);
        const statuses = await Promise.all(links.map(status));
        await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
        const dom = await page.evaluate(
          () => [...document.querySelectorAll('section[aria-labelledby^="other-worlds-"] a')].map((a) => a.getAttribute('href')),
        );
        const ok =
          links.length === SEO05_PUBLISHED_MAPS - 1 &&
          new Set(links).size === links.length &&
          !links.some((h) => h.startsWith(`/${lang}/${world}/`)) &&
          statuses.every((s) => s === 200) &&
          JSON.stringify(dom) === JSON.stringify(links);
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} altri mondi su ${path}: ${links.length} mappe, nessun link a sé, HTML statico = DOM idratato`);
        if (!ok) console.log(`    statico ${JSON.stringify(links)}\n    DOM ${JSON.stringify(dom)}`);
      }
      // Navigazione reale dopo l'idratazione: CTA della home → mappa; guida → altra mappa.
      // Un link mancante conta come UN fallimento, non interrompe lo smoke.
      const click = (selector: string) =>
        page.locator(selector).first().click({ timeout: 8_000 }).then(() => true, () => false);
      await page.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      await click('main a[href="/en/naruto/map"]');
      await page.waitForURL('**/en/naruto/map', { timeout: 10_000 }).catch(() => {});
      const homeOk = page.url() === `${BASE}/en/naruto/map`;
      await page.waitForLoadState('networkidle');
      await click('details > summary');
      await click('section[aria-labelledby^="other-worlds-"] a[href="/en/one-piece/map"]');
      await page.waitForURL('**/en/one-piece/map', { timeout: 10_000 }).catch(() => {});
      const guideOk = page.url() === `${BASE}/en/one-piece/map`;
      if (!homeOk || !guideOk) failures += 1;
      console.log(`${homeOk && guideOk ? '✓' : '✗'} navigazione: home → /en/naruto/map (${homeOk}) · guida → /en/one-piece/map (${guideOk})`);
    }

    // Ricerca globale (M7-A): lente in home, nessun indice scaricato prima dell'intento, refuso di una lettera,
    // gruppo Personaggi, href reale `/en/...` che risponde 200 e apre la pagina (Invio).
    {
      const sctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await sctx.addInitScript(
        `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      );
      const sp = await sctx.newPage();
      const indexRequests: string[] = [];
      sp.on('request', (r) => {
        if (/search-index\./.test(r.url())) indexRequests.push(r.url());
      });
      await sp.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const idleRequests = indexRequests.length;
      const lens = sp.getByRole('button', { name: 'Search all worlds' });
      await lens.hover();
      await lens.click();
      await sp.fill('#global-search', 'itachy');
      const option = sp.locator('#search-listbox [role="option"]', { hasText: 'Itachi Uchiha' }).first();
      const found = await option.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      let group = '';
      let navigated = false;
      let status = 0;
      if (found) {
        group = await sp.evaluate(() => {
          const sel = document.querySelector('#search-listbox [role="option"][aria-selected="true"]');
          let el = sel?.previousElementSibling ?? null;
          while (el && el.getAttribute('role') !== 'presentation') el = el.previousElementSibling;
          return el?.textContent ?? '';
        });
        await option.hover();
        const groupOfHovered = await option.evaluate((o) => {
          let el = o.previousElementSibling;
          while (el && el.getAttribute('role') !== 'presentation') el = el.previousElementSibling;
          return el?.textContent ?? '';
        });
        group = groupOfHovered || group;
        await sp.keyboard.press('Enter');
        await sp.waitForURL('**/en/naruto/characters/itachi-uchiha', { timeout: 10_000 }).catch(() => {});
        navigated = sp.url() === `${BASE}/en/naruto/characters/itachi-uchiha`;
        status = (await fetch(`${BASE}/en/naruto/characters/itachi-uchiha`)).status;
        if (navigated) {
          navigated = await sp.locator('h1', { hasText: 'Itachi' }).first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
        }
      }
      await sctx.close();
      const ok = idleRequests === 0 && indexRequests.length >= 1 && found && group === 'Characters' && navigated && status === 200;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} ricerca globale: indice prima dell'intento=${idleRequests} · dopo=${indexRequests.length} · "itachy" → gruppo "${group}" · /en/naruto/characters/itachi-uchiha ${status} (${navigated ? 'aperta' : 'non aperta'})`,
      );
    }

    // My Universe (M7-B): preferito su una card mondo (fratello del link), persistenza dopo il reload, pannello lazy
    // (nessun chunk prima dell'intento), mondo elencato nel pannello, Esc → focus sull'icona.
    {
      const mctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await mctx.addInitScript(
        `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      );
      const mp = await mctx.newPage();
      const drawerRequests: string[] = [];
      mp.on('request', (r) => {
        if (/MyUniverseDrawer/.test(r.url())) drawerRequests.push(r.url());
      });
      await mp.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const idleDrawer = drawerRequests.length;
      const card = mp.locator('li[data-catalog-index] button[aria-pressed]').first();
      await card.waitFor({ timeout: 10_000 });
      const neutralFirst = (await card.getAttribute('aria-pressed')) === 'false';
      const sibling = await card.evaluate((b) => !b.closest('a') && !!b.parentElement?.querySelector(':scope > a'));
      const box = await card.boundingBox();
      const targetOk = !!box && box.width >= 44 && box.height >= 44;
      const label = (await card.getAttribute('aria-label')) ?? '';
      const worldTitle = label.replace(/^Favourite:\s*/, '');
      await card.click();
      const pressed = (await card.getAttribute('aria-pressed')) === 'true';
      await mp.reload({ waitUntil: 'networkidle' });
      const again = mp.locator('li[data-catalog-index] button[aria-pressed]').first();
      const persisted = await again.waitFor({ timeout: 10_000 }).then(
        async () => {
          await mp.waitForFunction(() => document.querySelector('li[data-catalog-index] button[aria-pressed="true"]'), null, { timeout: 5_000 }).catch(() => {});
          return (await again.getAttribute('aria-pressed')) === 'true';
        },
        () => false,
      );
      const opener = mp.getByRole('button', { name: 'My Universe' });
      await opener.hover();
      await opener.click();
      const dialog = mp.getByRole('dialog', { name: 'My Universe' });
      const opened = await dialog.waitFor({ state: 'visible', timeout: 10_000 }).then(() => true, () => false);
      const listed = opened && (await dialog.getByRole('link', { name: worldTitle }).first().waitFor({ timeout: 10_000 }).then(() => true, () => false));
      await mp.keyboard.press('Escape');
      const closedFocus = await mp.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'My Universe', null, { timeout: 5_000 }).then(() => true, () => false);
      await mctx.close();
      const ok = idleDrawer === 0 && drawerRequests.length >= 1 && neutralFirst && sibling && targetOk && pressed && persisted && opened && listed && closedFocus;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} My Universe: chunk prima dell'intento=${idleDrawer} · dopo=${drawerRequests.length} · card neutra=${neutralFirst} fratello del link=${sibling} 44px=${targetOk} · premuto=${pressed} dopo reload=${persisted} · pannello=${opened} elenca "${worldTitle}"=${listed} · Esc→focus icona=${closedFocus}`,
      );
    }

    // Sorprendimi (M7-B): dalla Hero della home porta, dopo l'idratazione, a una pagina reale (200), indicizzabile
    // (nessun noindex) e diversa dalla home (il filtro del momento della storia è coperto da test-my-universe).
    {
      const sctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await sctx.addInitScript(
        `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      );
      const sp = await sctx.newPage();
      const results: string[] = [];
      let ok = true;
      for (let i = 0; i < 3; i += 1) {
        await sp.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
        await sp.locator('main').getByRole('button', { name: 'Surprise me' }).first().click();
        const moved = await sp.waitForURL((u) => u.pathname !== '/en' && u.pathname !== '/en/', { timeout: 15_000 }).then(() => true, () => false);
        const path = new URL(sp.url()).pathname;
        const h1 = moved ? await sp.locator('main h1').first().waitFor({ timeout: 10_000 }).then(() => true, () => false) : false;
        const res = moved ? await fetch(`${BASE}${path}`) : null;
        const html = res ? await res.text() : '';
        const indexable = !!res && res.status === 200 && !/<meta[^>]+name="robots"[^>]+noindex/i.test(html);
        if (!(moved && h1 && indexable && path.startsWith('/en/'))) ok = false;
        results.push(`${path}${indexable ? '' : ' (non indicizzabile!)'}`);
      }
      await sctx.close();
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} Sorprendimi dalla home: ${results.join(' · ')}`);
    }

    // HTTP: 404 reale (niente soft-404) e redirect legacy.
    {
      const r404 = await fetch(`${BASE}/questo-url-non-esiste-123`, { redirect: 'manual' });
      const legacy = await fetch(`${BASE}/worlds/naruto/clans`, { redirect: 'manual' });
      const ok =
        r404.status === 404 &&
        legacy.status === 308 &&
        legacy.headers.get('location') === '/it/naruto/factions';
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} HTTP 404=${r404.status} · legacy ${legacy.status} → ${legacy.headers.get('location')}`);
    }

    // Interazione: filtri del catalogo in homepage (M3). Un filtro attivo restringe le card visibili e si annulla con
    // un secondo clic. I Coming Soon non sono più nella home: un solo link leggero alla Roadmap (href reale, nell'HTML
    // prerenderato, 200) e i link ai mondi in arrivo stanno lì (crawlabili). "12 + Mostra altri" è coperto da
    // scripts/home-catalog.test.ts (oggi i mondi disponibili sono meno di 12).
    {
      await page.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const section = page.locator('section[aria-labelledby="worlds-heading"]');
      const visibleCards = section.locator('ul.grid > li:not([hidden])');
      const before = await visibleCards.count();
      const chips = section.locator('[role="group"] button[aria-pressed]');
      let narrowed = -1;
      let pressed = '';
      let restored = -1;
      for (let i = 0; i < (await chips.count()); i++) {
        const chip = chips.nth(i);
        await chip.click();
        await page.waitForTimeout(150);
        const n = await visibleCards.count();
        if (n > 0 && n < before) {
          narrowed = n;
          pressed = (await chip.getAttribute('aria-pressed')) ?? '';
          await chip.click();
          await page.waitForTimeout(150);
          restored = await visibleCards.count();
          break;
        }
        await chip.click();
        await page.waitForTimeout(150);
      }
      const soonCount = animeWorlds.filter((w) => w.status === 'coming_soon').length;
      const roadmapLinks = section.locator('a[href="/en/roadmap"]');
      const roadmapLinkCount = await roadmapLinks.count();
      const roadmapLinkVisible = roadmapLinkCount === 1 && (await roadmapLinks.first().isVisible());
      const noDetails = (await section.locator('details').count()) === 0;
      const homeRes = await fetch(`${BASE}/en`);
      const homeHtml = await homeRes.text();
      const roadmapInHtml = /<a [^>]*href="\/en\/roadmap"/.test(homeHtml);
      const roadmapRes = await fetch(`${BASE}/en/roadmap`);
      const roadmapHtml = await roadmapRes.text();
      const soonSlugs = animeWorlds.filter((w) => w.status === 'coming_soon').map((w) => getWorldUrlSlug(w));
      const soonInRoadmap = soonSlugs.filter((u) => roadmapHtml.includes(`href="/en/${u}"`)).length;
      // Card oltre le prime 12: `hidden` deve nascondere davvero (`flex` sulla card vincerebbe sul [hidden] del
      // preflight). Le card nascoste reali (> 12 mondi) e una sonda con le stesse classi devono avere display:none.
      const hiddenOk = await section.locator('ul.grid').first().evaluate((ul) => {
        const real = [...ul.querySelectorAll(':scope > li[hidden]')].every((li) => getComputedStyle(li).display === 'none');
        const probe = document.createElement('li');
        probe.className = 'relative flex flex-col hidden';
        ul.appendChild(probe);
        const hidden = getComputedStyle(probe).display === 'none';
        probe.remove();
        return real && hidden;
      });
      // Mondo del giorno: prima card (anche nell'HTML prerenderato), 2 colonne su desktop, contorno nel colore del
      // mondo (bordo ≠ quello delle card normali) e etichetta testuale, così lo stato non è affidato al solo colore.
      const featured = await section.locator('ul.grid').first().evaluate((ul) => {
        const items = [...ul.querySelectorAll<HTMLLIElement>(':scope > li:not([hidden])')];
        const first = items[0];
        const tagged = items.filter((li) => li.hasAttribute('data-world-accent'));
        const cols = getComputedStyle(ul).gridTemplateColumns.split(' ').length;
        const span = first ? Math.round(first.getBoundingClientRect().width / (items[1]?.getBoundingClientRect().width || 1)) : 0;
        return {
          firstTagged: !!first?.hasAttribute('data-world-accent') && tagged.length === 1,
          span: cols >= 2 ? span : 2,
          border: first && items[1] ? getComputedStyle(first).borderTopColor !== getComputedStyle(items[1]).borderTopColor : false,
          label: (first?.querySelector('span.absolute')?.textContent ?? '').includes('World of the day'),
        };
      });
      const featuredInHtml = /<li[^>]*data-catalog-index="0"[^>]*data-world-accent=""|<li[^>]*data-world-accent=""[^>]*data-catalog-index="0"/.test(homeHtml);
      const featuredOk = featured.firstTagged && featured.span === 2 && featured.border && featured.label && featuredInHtml;
      const ok =
        before >= 5 && narrowed > 0 && pressed === 'true' && restored === before && soonCount > 0 &&
        roadmapLinkVisible && roadmapInHtml && noDetails && homeRes.status === 200 && roadmapRes.status === 200 &&
        soonInRoadmap === soonSlugs.length && hiddenOk && featuredOk;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} homepage filtri catalogo: ${before} → ${narrowed} (aria-pressed=${pressed}) → ${restored} · link Roadmap=${roadmapLinkCount}/${roadmapLinkVisible} (HTML=${roadmapInHtml}, /en/roadmap ${roadmapRes.status}) · mondi in arrivo nella Roadmap ${soonInRoadmap}/${soonSlugs.length} · niente <details>=${noDetails} · card nascoste=${hiddenOk} · mondo del giorno prima card=${featured.firstTagged} span=${featured.span} contorno=${featured.border} etichetta=${featured.label} HTML=${featuredInHtml}`,
      );
    }

    // Hub Novità + Roadmap (M8): due schede come link reali (`aria-current` sulla pagina attiva), navigazione SPA tra
    // i due URL, voce "What's New" nell'header (da lg), e date/ordine della cronologia.
    {
      await page.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const headerLink = await page.locator('header nav[aria-label] a[href="/en/whats-new"]').first().isVisible();
      await page.goto(`${BASE}/en/whats-new`, { waitUntil: 'networkidle', timeout: 30_000 });
      const tabs = page.locator('main nav[aria-label] a');
      const hrefs = await tabs.evaluateAll((els) => els.map((e) => e.getAttribute('href')));
      const currentA = await page.locator('main nav a[aria-current="page"]').getAttribute('href');
      const firstDate = await page.locator('main ol > li time').first().getAttribute('datetime');
      await page.locator('main nav a[href="/en/roadmap"]').click();
      await page.waitForURL('**/en/roadmap', { timeout: 10_000 }).catch(() => {});
      await page.waitForSelector('main nav a[aria-current="page"][href="/en/roadmap"]', { timeout: 10_000 }).catch(() => {});
      const currentB = await page.locator('main nav a[aria-current="page"]').getAttribute('href');
      const h1 = await page.locator('main h1').count();
      const ok =
        headerLink && hrefs.join() === '/en/whats-new,/en/roadmap' && currentA === '/en/whats-new' &&
        firstDate === '2026-12-11' && currentB === '/en/roadmap' && h1 === 1;
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} novità/roadmap: header=${headerLink} schede=${hrefs.join('|')} attiva=${currentA} → ${currentB} · prima voce=${firstDate} · h1=${h1}`);
    }

    // Service worker prudente (M8-B): registrato in produzione con scope `/` e controlla la pagina dopo il reload; cache
    // SOLO di asset con hash (mai HTML, mondi, cross-origin); offline → pagina sintetica localizzata con CSP propria e
    // senza script; i POST non passano dal SW; online → pagina vera. Contesto separato (il SW vive per origine).
    {
      const swCtx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await swCtx.addInitScript(`try { localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 })); } catch (e) {}`);
      const sp = await swCtx.newPage();
      await sp.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const scope = await sp.evaluate(async () => (await navigator.serviceWorker.ready).scope);
      await sp.reload({ waitUntil: 'networkidle', timeout: 30_000 });
      const controlled = await sp.evaluate(() => navigator.serviceWorker.controller !== null);
      // POST same-origin: il SW non risponde e non mette nulla in cache.
      await sp.evaluate(() => fetch('/en/about', { method: 'POST', body: 'x' }).catch(() => undefined));
      const cached = await sp.evaluate(async () => {
        const out: { cache: string; url: string }[] = [];
        for (const name of await caches.keys()) for (const r of await (await caches.open(name)).keys()) out.push({ cache: name, url: r.url });
        return out;
      });
      const names = [...new Set(cached.map((c) => c.cache))];
      const hashed = /^\/assets\/[^/]+-[A-Za-z0-9_-]{8,}\.(js|css|woff2)$/;
      const badKeys = cached.filter((c) => { const u = new URL(c.url); return u.origin !== BASE || !hashed.test(u.pathname) || u.pathname.startsWith('/assets/worlds/'); });
      const namesOk = names.length === 1 && /^amv-assets-[0-9a-f]{12}$/.test(names[0]!);
      const swSrc = await (await fetch(`${BASE}/sw.js`)).text();
      const swHeader = (await fetch(`${BASE}/sw.js`)).headers.get('content-type') ?? '';
      await swCtx.setOffline(true);
      const offIt = await sp.goto(`${BASE}/it/roadmap`, { timeout: 15_000 }).catch(() => null);
      const itText = (await sp.textContent('body')) ?? '';
      const itCsp = offIt?.headers()['content-security-policy'] ?? '';
      const itScripts = await sp.locator('script').count();
      const retryHref = await sp.locator('main a').first().getAttribute('href');
      const offFr = await sp.goto(`${BASE}/fr/naruto`, { timeout: 15_000 }).catch(() => null);
      const frText = (await sp.textContent('body')) ?? '';
      const offXx = await sp.goto(`${BASE}/zz`, { timeout: 15_000 }).catch(() => null);
      const xxText = (await sp.textContent('body')) ?? '';
      await swCtx.setOffline(false);
      const online = await sp.goto(`${BASE}/it/roadmap`, { waitUntil: 'networkidle', timeout: 30_000 });
      const onlineH1 = await sp.locator('main h1').count();
      const notFound = await sp.goto(`${BASE}/en/does-not-exist`, { waitUntil: 'networkidle', timeout: 30_000 });
      const ok =
        scope === `${BASE}/` && controlled && cached.length > 0 && namesOk && badKeys.length === 0 &&
        /javascript/.test(swHeader) && swSrc.includes("request.method !== 'GET'") &&
        offIt?.status() === 503 && itText.includes('Sei offline') && itCsp.includes("default-src 'none'") && !itCsp.includes('unsafe-inline') &&
        itScripts === 0 && retryHref === '/it/roadmap' &&
        offFr?.status() === 503 && frText.includes('hors ligne') && offXx?.status() === 503 && xxText.includes("You're offline") &&
        online?.status() === 200 && onlineH1 === 1 && notFound?.status() === 404;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} service worker: scope=${scope} controllo=${controlled} cache=${names.join(',')} (${cached.length} voci, fuori regola ${badKeys.length}${badKeys[0] ? ` es. ${badKeys[0].url}` : ''}) · offline it=${offIt?.status()} csp=${itCsp ? 'sì' : 'no'} script=${itScripts} fr=${offFr?.status()} fallback=en:${offXx?.status()} · online=${online?.status()} 404=${notFound?.status()}`,
      );
      await swCtx.close();
    }

    // Multiverso (M4). HTML prerenderato: titolo e alternativa testuale con un link per ogni mondo (crawlabile e usabile
    // senza JS). Il chunk interattivo arriva solo vicino alla sezione, senza cambiare l'altezza (nessun CLS). Poi:
    // nodi = mondi registrati (bloccati = in arrivo), zoom/reset sul viewBox, Ctrl+rotella zooma e la rotella da sola
    // scorre la pagina, ricerca sui soli titoli ("one" → One Piece per primo), tastiera (Invio seleziona, Esc chiude),
    // nodo bloccato → pagina Coming Soon, nessuna richiesta di fullscreen.
    {
      const html = await (await fetch(`${BASE}/en`)).text();
      const at = html.indexOf('id="multiverse-heading"');
      const ssr = at > 0 ? html.slice(at, html.indexOf('</section>', at)) : '';
      const ssrLinks = (ssr.match(/<a [^>]*href="\/en\/[^"#]+"/g) ?? []).length;
      const registered = animeWorlds.length;
      const locked = animeWorlds.filter((w) => w.status !== 'available').length;
      // Contesto separato: lo stub di requestFullscreen non deve toccare gli scenari successivi (fullscreen mappe).
      const mvCtx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
      await mvCtx.addInitScript(`try {
        localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 }));
      } catch (e) {}`);
      const page = await mvCtx.newPage();
      page.on('pageerror', (e) => consoleErrors.push(`pageerror (multiverso): ${e.message}`));
      await page.addInitScript(() => {
        (window as unknown as { __fs: number }).__fs = 0;
        Element.prototype.requestFullscreen = function () {
          (window as unknown as { __fs: number }).__fs += 1;
          return Promise.resolve();
        };
      });
      await page.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const chunk = () =>
        page.evaluate(() => performance.getEntriesByType('resource').some((r) => r.name.includes('MultiverseView')));
      const lazyAtLoad = !(await chunk());
      const section = page.locator('section[aria-labelledby="multiverse-heading"]');
      const h0 = (await section.boundingBox())?.height ?? 0;
      await section.scrollIntoViewIfNeeded();
      await page.waitForSelector('[data-mv-node]', { timeout: 15_000 }).catch(() => {});
      await page.waitForTimeout(300);
      const h1 = (await section.boundingBox())?.height ?? -1;
      // Anteprima iniziale (decisione dell'owner, M4 grafica): il mondo della Hero è già selezionato (aria-pressed), con
      // titolo e immagine nel pannello, senza spostare il focus (resta su <body>) e senza annuncio nella regione live.
      const initial = await page.evaluate(() => {
        const sel = document.querySelectorAll('[data-mv-node][aria-pressed="true"]');
        const aside = document.querySelector('section[aria-labelledby="multiverse-heading"] aside');
        const live = document.querySelector('section[aria-labelledby="multiverse-heading"] [role="status"]');
        const active = document.activeElement;
        return {
          one: sel.length === 1,
          title: (aside?.querySelector('h3')?.textContent ?? '').trim().length > 0,
          art: /\.avif/.test(aside?.querySelector('img')?.getAttribute('srcset') ?? ''),
          focusFree: !!active && !active.closest('section[aria-labelledby="multiverse-heading"]'),
          silent: (live?.textContent ?? '').trim() === '',
          cta: !!aside?.querySelector('a[href]'),
        };
      });
      // "Nessuna centratura" è coperto da `reset` più sotto: il viewBox iniziale deve coincidere con quello del reset.
      const initialOk = initial.one && initial.title && initial.art && initial.cta && initial.focusFree && initial.silent;
      const nodes = await page.locator('[data-mv-node]').count();
      const lockedNodes = await page.locator('[data-mv-node][aria-label*="locked"]').count();
      const svg = section.locator('svg:has([data-mv-node])');
      const vb = () => svg.getAttribute('viewBox');
      const vb0 = await vb();
      await section.getByRole('button', { name: 'Zoom in' }).click();
      await page.waitForTimeout(300);
      const zoomed = (await vb()) !== vb0;
      await section.getByRole('button', { name: 'Reset view' }).click();
      await page.waitForTimeout(300);
      const reset = (await vb()) === vb0;
      const box = await svg.boundingBox();
      let wheelScrolls = false;
      let ctrlWheelZooms = false;
      if (box) {
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        const top = () => page.evaluate(() => document.getElementById('app-scroll')?.scrollTop ?? window.scrollY);
        const t0 = await top();
        await page.mouse.wheel(0, 120);
        await page.waitForTimeout(250);
        wheelScrolls = (await top()) > t0 && (await vb()) === vb0;
        await page.keyboard.down('Control');
        await page.mouse.wheel(0, -240);
        await page.keyboard.up('Control');
        await page.waitForTimeout(300);
        ctrlWheelZooms = (await vb()) !== vb0;
        await section.getByRole('button', { name: 'Reset view' }).click();
      }
      // Filtro Tutti / Disponibili / In arrivo: i nodi esclusi non sono renderizzati, gli altri restano dove sono.
      const filterGroup = section.getByRole('group', { name: 'Show worlds' });
      const pos0 = await page.locator('[data-mv-node]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-mv-node')}@${e.getAttribute('transform')}`));
      await filterGroup.getByRole('button', { name: 'Coming soon', exact: true }).click();
      const soonCount = await page.locator('[data-mv-node]').count();
      const soonPressed = (await filterGroup.getByRole('button', { name: 'Coming soon', exact: true }).getAttribute('aria-pressed')) === 'true';
      await filterGroup.getByRole('button', { name: 'Available', exact: true }).click();
      const availCount = await page.locator('[data-mv-node]').count();
      const availOnly = (await page.locator('[data-mv-node][aria-label*="locked"]').count()) === 0;
      await filterGroup.getByRole('button', { name: 'All', exact: true }).click();
      const pos1 = await page.locator('[data-mv-node]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-mv-node')}@${e.getAttribute('transform')}`));
      const filterOk = soonCount === locked && soonPressed && availCount === registered - locked && availOnly && JSON.stringify(pos0) === JSON.stringify(pos1);
      if (!filterOk) failures += 1;
      console.log(`${filterOk ? '✓' : '✗'} multiverso filtro: in arrivo=${soonCount}/${locked} disponibili=${availCount}/${registered - locked} (solo disponibili ${availOnly}) · posizioni invariate=${JSON.stringify(pos0) === JSON.stringify(pos1)}`);
      await page.locator('#multiverse-search').fill('one');
      await page.waitForTimeout(200);
      await page.locator('#multiverse-search').press('Enter');
      await page.waitForTimeout(300);
      const searchPick = await page.locator('[data-mv-node][aria-pressed="true"]').getAttribute('data-mv-node').catch(() => null);
      const panelLinks = await section.locator('aside a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      await page.locator('#multiverse-search').fill('');
      await page.keyboard.press('Escape');
      const node = page.locator('[data-mv-node]:not([aria-label*="locked"])').nth(1);
      await node.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
      const kbSelected = (await node.getAttribute('aria-pressed')) === 'true';
      await page.keyboard.press('Escape');
      await page.waitForTimeout(150);
      const escCleared = (await page.locator('[data-mv-node][aria-pressed="true"]').count()) === 0;
      const lockedNode = page.locator('[data-mv-node][aria-label*="locked"]').first();
      await lockedNode.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(250);
      const lockedId = await lockedNode.getAttribute('data-mv-node');
      const lockedWorld = animeWorlds.find((w) => w.id === lockedId);
      const lockedHref = lockedWorld ? `/en/${getWorldUrlSlug(lockedWorld)}` : '?';
      const lockedLinks = await section.locator('aside a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      const lockedOk = lockedLinks.length === 1 && lockedLinks[0] === lockedHref && !lockedLinks.some((h) => h?.endsWith('/map'));
      // Review M4: chiudere l'anteprima riporta il focus sul nodo (non su <body>); con lo zoom il Tab porta la vista sul
      // nodo raggiunto (focus sempre visibile); a 320 px la barra strumenti resta nello schermo (WCAG 1.4.10).
      await section.getByRole('button', { name: 'Close preview' }).click();
      await page.waitForTimeout(200);
      const closeFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-mv-node') ?? document.activeElement?.tagName ?? '');
      const closeOk = closeFocus === lockedId;
      for (let i = 0; i < 4; i++) await section.getByRole('button', { name: 'Zoom in' }).click();
      await page.waitForTimeout(300);
      await page.locator('[data-mv-node]').first().focus();
      for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
      await page.waitForTimeout(450);
      const tabInView = await page.evaluate(() => {
        const el = document.activeElement;
        const canvas = el?.closest('[role="group"]');
        if (!el?.hasAttribute('data-mv-node') || !canvas) return false;
        const a = el.getBoundingClientRect();
        const c = canvas.getBoundingClientRect();
        return a.left >= c.left && a.right <= c.right && a.top >= c.top && a.bottom <= c.bottom;
      });
      // Focus (decisione dell'owner, M4): la selezione da tastiera (Invio/Spazio sul nodo, Invio nella ricerca, "Mondo
      // casuale" da tastiera) porta il focus sul titolo dell'anteprima; mouse e touch non spostano il focus. Esc dal
      // titolo torna al nodo selezionato, riportato in vista anche se la vista è ingrandita e spostata altrove.
      const headingFocused = () =>
        page.evaluate(() => {
          const el = document.activeElement;
          return !!el && el.tagName === 'H3' && !!el.closest('aside') && (el.textContent ?? '').trim().length > 0;
        });
      const focusedNode = () => page.evaluate(() => document.activeElement?.getAttribute('data-mv-node') ?? null);
      const nodeInCanvas = (id: string) =>
        page.evaluate((nid) => {
          const el = document.querySelector(`[data-mv-node="${nid}"]`);
          const canvas = el?.closest('[role="group"]');
          if (!el || !canvas) return false;
          const a = el.getBoundingClientRect();
          const c = canvas.getBoundingClientRect();
          return a.left >= c.left && a.right <= c.right && a.top >= c.top && a.bottom <= c.bottom;
        }, id);
      // 1. Spazio su un nodo (vista ancora ingrandita ×4): focus sul titolo.
      const kbNodeId = await focusedNode();
      await page.keyboard.press('Space');
      await page.waitForTimeout(350);
      const spaceToHeading = !!kbNodeId && (await headingFocused());
      // 2. La vista si sposta altrove (trascinamento sintetico: nessun cambio di focus), poi Esc dal titolo.
      // (niente funzioni con nome dentro evaluate: tsx aggiungerebbe `__name`, assente nella pagina)
      await page.evaluate(() => {
        const region = document.querySelector('[role="group"]:has([data-mv-node])') as HTMLElement;
        const r = region.getBoundingClientRect();
        const base = { bubbles: true, pointerId: 7, pointerType: 'mouse', isPrimary: true, button: 0, clientY: r.top + r.height / 2 };
        // `buttons: 1` come un mouse reale che trascina: senza tasto premuto il multiverso non trascina (M9).
        region.dispatchEvent(new PointerEvent('pointerdown', { ...base, buttons: 1, clientX: r.left + 20 }));
        for (let x = r.left + 30; x <= r.right - 20; x += 40) region.dispatchEvent(new PointerEvent('pointermove', { ...base, buttons: 1, clientX: x }));
        region.dispatchEvent(new PointerEvent('pointerup', { ...base, buttons: 0, clientX: r.right - 20 }));
      });
      await page.waitForTimeout(250);
      const movedAway = kbNodeId ? !(await nodeInCanvas(kbNodeId)) : false;
      const stillOnHeading = await headingFocused();
      await page.keyboard.press('Escape');
      await page.waitForTimeout(450);
      const escBackToNode = (await focusedNode()) === kbNodeId && (await nodeInCanvas(kbNodeId ?? ''));
      // 3. Invio nella ricerca: focus sul titolo; di nuovo Invio sullo stesso mondo (selezione invariata): ancora lì.
      const searchBox = page.locator('#multiverse-search');
      await searchBox.fill('naruto');
      await searchBox.press('Enter');
      await page.waitForTimeout(350);
      const searchToHeading = await headingFocused();
      await searchBox.focus();
      await searchBox.press('Enter');
      await page.waitForTimeout(350);
      const searchAgainToHeading = await headingFocused();
      await searchBox.fill('');
      await page.keyboard.press('Escape');
      // 4. Mondo casuale: da tastiera → titolo; col mouse → il focus resta sul pulsante.
      const randomBtn = section.getByRole('button', { name: 'Random world' });
      await randomBtn.focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(350);
      const randomKbToHeading = await headingFocused();
      await randomBtn.click();
      await page.waitForTimeout(350);
      const randomMouseStays = await randomBtn.evaluate((b) => document.activeElement === b);
      // 5. Clic del mouse su un nodo: selezionato, ma il focus non va al pannello.
      await section.getByRole('button', { name: 'Reset view' }).click();
      await page.keyboard.press('Escape'); // nessuna selezione attiva: il clic seleziona, non deseleziona
      await page.waitForTimeout(300);
      const clickNode = page.locator('[data-mv-node]:not([aria-label*="locked"])').nth(2);
      await clickNode.click();
      await page.waitForTimeout(350);
      const mouseNoMove = (await clickNode.getAttribute('aria-pressed')) === 'true' && !(await headingFocused());
      const focusOk =
        spaceToHeading && movedAway && stillOnHeading && escBackToNode && searchToHeading && searchAgainToHeading &&
        randomKbToHeading && randomMouseStays && mouseNoMove;
      console.log(
        `${focusOk ? '✓' : '✗'} multiverso focus: Spazio→titolo=${spaceToHeading} · vista spostata=${movedAway} titolo=${stillOnHeading} · Esc→nodo in vista=${escBackToNode} · ricerca Invio→titolo=${searchToHeading} (stesso mondo ${searchAgainToHeading}) · casuale tastiera→titolo=${randomKbToHeading} mouse resta=${randomMouseStays} · clic mouse nessuno spostamento=${mouseNoMove}`,
      );
      if (!focusOk) failures += 1;
      await page.setViewportSize({ width: 320, height: 640 });
      await page.waitForTimeout(300);
      const reflowOk = await section.evaluate((sec) => {
        const vw = document.documentElement.clientWidth;
        const buttons = [...sec.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0);
        return buttons.length > 0 && buttons.every((b) => b.getBoundingClientRect().right <= vw + 0.5);
      });
      const fullscreen = await page.evaluate(() => (window as unknown as { __fs: number }).__fs);
      // Invio sul nodo dell'anteprima iniziale (pagina nuova): conferma il mondo e porta il focus al titolo, non lo chiude.
      const hp2 = await mvCtx.newPage();
      await hp2.goto(`${BASE}/en`, { waitUntil: 'domcontentloaded' });
      await hp2.locator('section[aria-labelledby="multiverse-heading"]').scrollIntoViewIfNeeded();
      await hp2.waitForSelector('[data-mv-node][aria-pressed="true"]', { timeout: 15_000 }).catch(() => {});
      const heroId = await hp2.locator('[data-mv-node][aria-pressed="true"]').first().getAttribute('data-mv-node').catch(() => null);
      let heroEnterOk = false;
      if (heroId) {
        await hp2.locator(`[data-mv-node="${heroId}"]`).focus();
        await hp2.keyboard.press('Enter');
        await hp2.waitForTimeout(300);
        heroEnterOk = await hp2.evaluate((id) => {
          const el = document.activeElement;
          const pressed = document.querySelector(`[data-mv-node="${id}"]`)?.getAttribute('aria-pressed') === 'true';
          return pressed && !!el && el.tagName === 'H3' && !!el.closest('aside');
        }, heroId);
      }
      await hp2.close();
      await mvCtx.close();
      const ok =
        ssrLinks === registered && lazyAtLoad && Math.abs(h1 - h0) < 1 && nodes === registered && lockedNodes === locked &&
        zoomed && reset && wheelScrolls && ctrlWheelZooms && searchPick === 'world-onepiece' &&
        panelLinks.includes('/en/one-piece') && kbSelected && escCleared && lockedOk && fullscreen === 0 &&
        closeOk && tabInView && reflowOk && initialOk && heroEnterOk;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} multiverso: link SSR ${ssrLinks}/${registered} · chunk lazy=${lazyAtLoad} · altezza ${h0.toFixed(0)}→${h1.toFixed(0)} · nodi ${nodes} (bloccati ${lockedNodes}/${locked}) · zoom=${zoomed} reset=${reset} · rotella scorre=${wheelScrolls} ctrl+rotella zoom=${ctrlWheelZooms} · ricerca "one"→${searchPick} · tastiera=${kbSelected} esc=${escCleared} · bloccato→${lockedLinks.join(',')} (${lockedOk}) · chiudi→focus ${closeFocus} (${closeOk}) · Tab con zoom in vista=${tabInView} · 320 px barra nello schermo=${reflowOk} · fullscreen=${fullscreen} · anteprima iniziale=${initialOk} (${JSON.stringify(initial)}) · Invio sul mondo iniziale→titolo=${heroEnterOk}`,
      );
    }

    // Header V15 (M3, M4): link di sezione Home / Worlds / Multiverse / Discover fuori dai mondi (desktop). Da una pagina interna
    // "Discover" riporta alla sezione della home nella stessa lingua e la porta in vista; Home è la pagina corrente.
    {
      // Viewport predefinito (1280×720, desktop): i link di sezione sono visibili da `md`.
      await page.goto(`${BASE}/it/about`, { waitUntil: 'networkidle', timeout: 30_000 });
      const nav = page.locator('header nav[aria-label] a[href="/it#discover-heading"]');
      const hasLinks =
        (await page.locator('header a[href="/it"]').count()) >= 1 &&
        (await page.locator('header a[href="/it#worlds-heading"]').count()) >= 1 &&
        (await page.locator('header a[href="/it#multiverse-heading"]').count()) >= 1 &&
        (await nav.count()) === 1;
      if (hasLinks) await nav.click();
      await page.waitForURL('**/it#discover-heading', { timeout: 10_000 }).catch(() => {});
      await page.waitForTimeout(400);
      const inView = await page
        .locator('#discover-heading')
        .evaluate((el) => {
          const r = el.getBoundingClientRect();
          return r.top >= 0 && r.top < window.innerHeight;
        })
        .catch(() => false);
      // Con lo scroll-spy, dopo il salto a Discover la voce attiva è Discover (location), non più Home.
      const homeCurrent = await page.locator('header nav[aria-label] a[href="/it#discover-heading"][aria-current="location"]').count();
      // Il Tab successivo parte dalla sezione: il focus è sul suo titolo.
      const focused = await page.evaluate(() => document.activeElement?.id ?? '');
      const ok = hasLinks && inView && homeCurrent === 1 && focused === 'discover-heading';
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} header sezioni: link=${hasLinks} · Discover in vista=${inView} · Discover corrente=${homeCurrent} · focus=${focused || '-'}`);
    }

    // Scroll-spy della home (desktop): scorrendo fino a Discover la voce si accende (aria-current) e Home si spegne; in cima torna Home.
    {
      await page.goto(`${BASE}/en`, { waitUntil: 'networkidle', timeout: 30_000 });
      const cur = (href: string, v: string) => page.locator(`header nav[aria-label] a[href="${href}"][aria-current="${v}"]`).count();
      const homeTop = await cur('/en', 'page');
      await page.locator('#discover-heading').evaluate((el) => el.scrollIntoView());
      await page.waitForTimeout(600);
      const discoverOn = await cur('/en#discover-heading', 'location');
      const homeOff = await cur('/en', 'page');
      await page.evaluate(() => document.getElementById('app-scroll')?.scrollTo(0, 0));
      await page.waitForTimeout(600);
      const homeBack = await cur('/en', 'page');
      const discoverOff = await cur('/en#discover-heading', 'location');
      const ok = homeTop === 1 && discoverOn === 1 && homeOff === 0 && homeBack === 1 && discoverOff === 0;
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} scroll-spy home: top=${homeTop} · Discover=${discoverOn} (Home ${homeOff}) · ritorno Home=${homeBack} Discover=${discoverOff}`);
    }

    // Scroll alla navigazione (telefono, `#app-scroll` resta montato fra le rotte): dal fondo di una pagina il link a
    // un'altra si apre in cima; Indietro ripristina la posizione; un'ancora della timeline porta all'evento; aprire
    // una scheda (`?character=`) non sposta la pagina. Più: nessuna scrollbar orizzontale nelle griglie a 320 px.
    {
      const sctx = await browser.newContext({ viewport: { width: 320, height: 700 }, isMobile: true, hasTouch: true });
      await sctx.addInitScript({
        content: `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      });
      const sp = await sctx.newPage();
      const top = () => sp.evaluate(() => Math.round(document.getElementById('app-scroll')?.scrollTop ?? -1));
      // Griglie: nessun contenitore della pagina più largo dello schermo (card `cv-auto` non ancora disegnate incluse).
      await sp.goto(`${BASE}/it/attack-on-titan/characters`, { waitUntil: 'networkidle', timeout: 30_000 });
      const wide = await sp.evaluate(() =>
        [...document.querySelectorAll<HTMLElement>('#app-scroll, #app-scroll *')].filter((e) => {
          const s = getComputedStyle(e);
          return (s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1 && s.scrollbarWidth !== 'none' && !e.closest('svg');
        }).length,
      );
      // Scheda via query dal fondo: la pagina sotto resta dov'è.
      await sp.evaluate(() => { const s = document.getElementById('app-scroll')!; s.scrollTop = s.scrollHeight - s.clientHeight * 2; });
      await sp.waitForTimeout(300);
      const listTop = await top();
      // Tocco su una card già interamente visibile (come un utente: nessuno scroll automatico prima del tap).
      const tapAt = await sp.evaluate(() => {
        const vh = window.innerHeight;
        const a = [...document.querySelectorAll<HTMLAnchorElement>('main ul a[href^="/it/attack-on-titan/characters/"]')]
          .map((x) => ({ x, r: x.getBoundingClientRect() }))
          .filter(({ r }) => r.height > 0 && r.top > 80 && r.bottom < vh - 80)
          .at(-1);
        return a ? { x: a.r.left + a.r.width / 2, y: a.r.top + a.r.height / 2 } : null;
      });
      if (tapAt) await sp.touchscreen.tap(tapAt.x, tapAt.y);
      await sp.waitForURL(/\?character=/, { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(500);
      const modalKeeps = Math.abs((await top()) - listTop) < 4 && (await sp.locator('[role="dialog"]').count()) >= 1;
      await sp.keyboard.press('Escape');
      await sp.waitForTimeout(300);
      // Link a un'altra pagina dal fondo (footer): si apre in cima.
      const footerLink = sp.locator('footer a[href="/it/about"]:visible').first();
      await footerLink.scrollIntoViewIfNeeded();
      await sp.waitForTimeout(200);
      const beforeNav = await top();
      // Card in cima all'area di scroll e sua distanza dal bordo.
      const topCard = () =>
        sp.evaluate(() => {
          const s = document.getElementById('app-scroll')!.getBoundingClientRect();
          const first = [...document.querySelectorAll<HTMLAnchorElement>('main ul a[href]')].find((a) => a.getBoundingClientRect().bottom > s.top + 1);
          return first ? { href: first.getAttribute('href'), offset: Math.round(first.getBoundingClientRect().top - s.top) } : null;
        });
      await footerLink.click();
      await sp.waitForURL('**/it/about', { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(500);
      const newTop = await top();
      // Indietro (da metà elenco, via il logo dell'header): in cima all'area di scroll c'è di nuovo la stessa card.
      await sp.goBack();
      await sp.waitForURL('**/it/attack-on-titan/characters**', { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(1000);
      // Scorre come un utente (rotella): a metà elenco.
      const dy = await sp.evaluate(() => { const s = document.getElementById('app-scroll')!; return Math.round(s.scrollHeight * 0.45 - s.scrollTop); });
      await sp.mouse.move(160, 400);
      await sp.mouse.wheel(0, dy);
      await sp.waitForTimeout(600);
      const cardBefore = await topCard();
      await sp.locator('header a[href="/it"]').first().click();
      await sp.waitForURL(/\/it$/, { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(500);
      const homeTop = await top();
      await sp.goBack();
      await sp.waitForURL('**/it/attack-on-titan/characters**', { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(800);
      const backTop = await top();
      const cardAfter = await topCard();
      const restored = !!cardBefore && cardAfter?.href === cardBefore.href && Math.abs(cardAfter.offset - cardBefore.offset) < 40;
      // Ancora della timeline da una scheda: l'evento è in cima all'area di scroll.
      await sp.goto(`${BASE}/it/one-piece/characters/monkey-d-luffy`, { waitUntil: 'networkidle', timeout: 30_000 });
      const ev = sp.locator('main a[href*="/timeline"][href*="#event-"]').first();
      const evHref = (await ev.getAttribute('href').catch(() => null)) ?? '';
      await ev.scrollIntoViewIfNeeded().catch(() => {});
      await ev.click().catch(() => {});
      await sp.waitForURL((u) => u.hash.startsWith('#event-'), { timeout: 10_000 }).catch(() => {});
      await sp.waitForTimeout(800);
      const evPos = await sp.evaluate((id) => {
        const t = document.getElementById(id);
        const s = document.getElementById('app-scroll');
        return t && s ? Math.round(t.getBoundingClientRect().top - s.getBoundingClientRect().top) : null;
      }, decodeURIComponent(evHref.split('#')[1] ?? ''));
      const anchorOk = evPos !== null && evPos >= -2 && evPos < 200;
      const ok = wide === 0 && !!tapAt && modalKeeps && beforeNav > 0 && newTop === 0 && homeTop === 0 && restored && anchorOk;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} scroll alla navigazione (320 px): scrollbar orizzontali=${wide} · scheda senza salto=${modalKeeps} · nuova pagina in cima=${newTop} (da ${beforeNav}) · home in cima=${homeTop} · Indietro=${backTop} stessa card in cima=${restored} (${cardBefore?.href ?? '-'} ${cardBefore?.offset ?? ''}→${cardAfter?.offset ?? ''}) · ancora timeline=${evPos}`,
      );
      await sctx.close();
    }

    // Selettore lingua: dalla pagina entità EN a quella IT equivalente.
    {
      await page.goto(`${BASE}/en/naruto/characters/itachi-uchiha`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.getByRole('button', { name: /change language|cambia lingua/i }).first().click();
      await page.getByRole('option', { name: /italiano/i }).first().click();
      await page.waitForURL('**/it/naruto/characters/itachi-uchiha', { timeout: 8_000 }).catch(() => {});
      const ok = page.url().endsWith('/it/naruto/characters/itachi-uchiha');
      if (!ok) failures += 1;
      console.log(`${ok ? '✓' : '✗'} cambio lingua EN → IT: ${page.url().replace(BASE, '')}`);
    }

    // Spagnolo: su un mondo tradotto si passa a /es; su uno non tradotto (oggi
    // solo i mondi "in arrivo") si resta su /en con l'interfaccia in spagnolo
    // (nessuna pagina /es inesistente).
    {
      await page.goto(`${BASE}/en/naruto/characters/itachi-uchiha`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.getByRole('button', { name: /change language|cambia lingua/i }).first().click();
      await page.getByRole('option', { name: /español/i }).first().click();
      await page.waitForURL('**/es/naruto/characters/itachi-uchiha', { timeout: 8_000 }).catch(() => {});
      await page.getByText('Genio Uchiha').first().waitFor({ timeout: 8_000 }).catch(() => {});
      const okEs = page.url().endsWith('/es/naruto/characters/itachi-uchiha') && (await page.getByText('Genio Uchiha').count()) > 0;
      if (!okEs) failures += 1;
      console.log(`${okEs ? '✓' : '✗'} cambio lingua EN → ES (mondo tradotto): ${page.url().replace(BASE, '')}`);

      // La preferenza ES è salvata: su /en/frieren l'interfaccia resta già in spagnolo.
      await page.goto(`${BASE}/en/frieren`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.getByRole('button', { name: /change language|cambia lingua|cambiar idioma/i }).first().click();
      await page.getByRole('option', { name: /español/i }).first().click();
      await page.waitForTimeout(800);
      const lang = await page.evaluate(() => document.documentElement.lang);
      const homeHref = await page.locator('header a[href="/es"]').count();
      const okStay = new URL(page.url()).pathname === '/en/frieren' && homeHref > 0;
      if (!okStay) failures += 1;
      console.log(`${okStay ? '✓' : '✗'} ES su mondo non tradotto resta su ${new URL(page.url()).pathname} (html lang=${lang}, link home /es: ${homeHref})`);
      // La scelta è persistita: torniamo all'inglese per non influenzare i check successivi.
      await page.evaluate(() => localStorage.setItem('animeInteractiveMaps.locale', 'en'));
    }

    // Francese: mondo tradotto → /fr con i nomi dell'edizione francese (Uchiwa).
    {
      await page.goto(`${BASE}/en/naruto/characters/itachi-uchiha`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.getByRole('button', { name: /change language|cambia lingua/i }).first().click();
      await page.getByRole('option', { name: /français/i }).first().click();
      await page.waitForURL('**/fr/naruto/characters/itachi-uchiha', { timeout: 8_000 }).catch(() => {});
      await page.getByText('Itachi Uchiwa').first().waitFor({ timeout: 8_000 }).catch(() => {});
      const okFr = page.url().endsWith('/fr/naruto/characters/itachi-uchiha') && (await page.getByText('Itachi Uchiwa').count()) > 0;
      if (!okFr) failures += 1;
      console.log(`${okFr ? '✓' : '✗'} cambio lingua EN → FR (mondo tradotto): ${page.url().replace(BASE, '')}`);
      await page.evaluate(() => localStorage.setItem('animeInteractiveMaps.locale', 'en'));
    }

    // Cambio lingua al primo colpo anche verso le lingue solo-UI: it → ja passa a /en con l'interfaccia in
    // giapponese (prima la pagina /en riallineava l'interfaccia all'URL e restava l'inglese), poi ritorno.
    // Ogni passo: URL della stessa pagina nel prefisso giusto, `<html lang>`, etichetta del selettore, preferenza.
    {
      const lctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await lctx.addInitScript(
        `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      );
      const lp = await lctx.newPage();
      const SEO_OF: Record<string, string> = { it: 'it', en: 'en', es: 'es', fr: 'fr', ja: 'en', de: 'en' };
      const ORDER = ['it', 'en', 'ja', 'fr', 'de', 'es'];
      const path = '/one-piece/characters/monkey-d-luffy';
      await lp.goto(`${BASE}/it${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
      const steps: string[] = [];
      let okSwitch = true;
      for (const target of ['ja', 'it', 'de', 'es', 'ja', 'fr', 'de', 'en', 'it']) {
        const btn = lp.locator('header button[aria-haspopup="listbox"]').filter({ hasText: /^\s*(IT|EN|JA|FR|DE|ES)\b/ }).first();
        const box = lp.locator('[role=listbox]').filter({ has: lp.locator('[role=option]') }).last();
        for (let i = 0; i < 6 && !(await box.isVisible()); i++) {
          await btn.click();
          await lp.waitForTimeout(200);
        }
        await box.locator('[role=option]').nth(ORDER.indexOf(target)).click({ timeout: 5_000 });
        const want = `/${SEO_OF[target]}${path}`;
        const settled = await lp
          .waitForFunction(
            ([w, t]) =>
              location.pathname === w &&
              document.documentElement.lang === t &&
              localStorage.getItem('animeInteractiveMaps.locale') === t &&
              [...document.querySelectorAll('header button[aria-haspopup="listbox"]')].some((b) => (b.textContent ?? '').trim().startsWith(t.toUpperCase())),
            [want, target] as const,
            { timeout: 6_000 },
          )
          .then(() => true, () => false);
        // Deve restare così (nessun riallineamento ritardato all'URL).
        await lp.waitForTimeout(500);
        const still = await lp.evaluate(([w, t]) => location.pathname === w && document.documentElement.lang === t, [want, target] as const);
        const ok = settled && still;
        if (!ok) okSwitch = false;
        steps.push(`${target}${ok ? '' : `✗(${new URL(lp.url()).pathname}, ${await lp.evaluate(() => document.documentElement.lang)})`}`);
      }
      if (!okSwitch) failures += 1;
      console.log(`${okSwitch ? '✓' : '✗'} cambio lingua al primo colpo (anche solo-UI ja/de): it → ${steps.join(' → ')}`);
      await lctx.close();
    }

    // «Home» nella barra in basso (mobile) dalla home già aperta, anche da `#multiverse-heading` o dopo aver scorso:
    // torna in cima, in tutte le lingue con URL. L'apertura di una scheda non sposta la pagina (scenario 320 px).
    {
      const hctx = await browser.newContext({ viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true });
      await hctx.addInitScript(
        `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`,
      );
      const hp = await hctx.newPage();
      const top = () => hp.evaluate(() => Math.round(document.getElementById('app-scroll')?.scrollTop ?? -1));
      const results: string[] = [];
      let okHome = true;
      for (const l of ['it', 'en', 'es', 'fr']) {
        await hp.goto(`${BASE}/${l}#multiverse-heading`, { waitUntil: 'networkidle', timeout: 30_000 });
        await hp.waitForTimeout(400);
        const homeLink = hp.locator(`nav.fixed a[href="/${l}"]`).first();
        const fromAnchor = await top();
        await homeLink.tap();
        await hp.waitForTimeout(500);
        const afterAnchor = await top();
        await hp.evaluate(() => {
          const el = document.getElementById('app-scroll');
          if (el) el.scrollTop = el.scrollHeight / 2;
        });
        await hp.waitForTimeout(200);
        const fromScroll = await top();
        await homeLink.tap();
        await hp.waitForTimeout(500);
        const afterScroll = await top();
        const ok = fromAnchor > 300 && afterAnchor === 0 && fromScroll > 300 && afterScroll === 0 && new URL(hp.url()).pathname === `/${l}`;
        if (!ok) okHome = false;
        results.push(`${l} ${fromAnchor}→${afterAnchor}, ${fromScroll}→${afterScroll}`);
      }
      if (!okHome) failures += 1;
      console.log(`${okHome ? '✓' : '✗'} «Home» dalla home torna in cima (mobile): ${results.join(' · ')}`);
      await hctx.close();
    }

    // PERF-03 — mappa: l'anteprima statica e la mappa React Flow occupano lo
    // stesso rettangolo e React Flow non si sposta dopo il primo fotogramma
    // (niente fotogramma a scale(1), niente fitView che salta); il chunk della
    // mappa è scaricato una volta e solo sulle /map; l'immagine una volta sola.
    // Verifiche di comportamento, non di tempi (i tempi si misurano a parte).
    {
      const viewports = [
        { name: 'mobile', viewport: { width: 412, height: 823 }, isMobile: true, hasTouch: true },
        { name: 'desktop', viewport: { width: 1350, height: 940 }, isMobile: false, hasTouch: false },
      ];
      const rfImg = '.react-flow__node[data-id="__layer-background"] img';
      for (const vp of viewports) {
        for (const path of ['/en/naruto/map', '/en/one-piece/map']) {
          const opts = { viewport: vp.viewport, isMobile: vp.isMobile, hasTouch: vp.hasTouch };
          const staticCtx = await browser.newContext({ ...opts, javaScriptEnabled: false });
          const sp = await staticCtx.newPage();
          await sp.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 30_000 });
          const previewImg = sp.locator('#root img[fetchpriority="high"]').first();
          const preview = await previewImg.boundingBox({ timeout: 10_000 }).catch(() => null);
          // `currentSrc`: with reduced previews (F-10) the file painted first is the srcset candidate, not `src`.
          const imgPath = await previewImg
            .evaluate((i) => new URL((i as HTMLImageElement).currentSrc || (i as HTMLImageElement).src).pathname, undefined, { timeout: 10_000 })
            .catch(() => null);
          await staticCtx.close();

          const ctx = await browser.newContext({ ...opts, serviceWorkers: 'block' });
          // Stringa, non funzione: tsx (esbuild keepNames) inietterebbe `__name()`,
          // che nel browser non esiste e interromperebbe lo script.
          await ctx.addInitScript(`
            try { localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1'); } catch (e) {}
            // Trasformazione del PRIMO fotogramma in cui React Flow esiste.
            (function tick() {
              var style = document.querySelector('.react-flow__viewport') && document.querySelector('.react-flow__viewport').getAttribute('style');
              if (style) window.__firstRf = style; else requestAnimationFrame(tick);
            })();
          `);
          const p = await ctx.newPage();
          const requested: string[] = [];
          p.on('request', (r) => requested.push(new URL(r.url()).pathname));
          await p.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
          const loaded = await p
            .waitForFunction((sel) => {
              const i = document.querySelector(sel) as HTMLImageElement | null;
              return !!i && i.complete && i.naturalWidth > 0;
            }, rfImg, { timeout: 20_000 })
            .then(() => true, () => false);
          await p.waitForTimeout(1_200); // oltre la durata di un fitView animato (600 ms)
          const rf = loaded ? await p.locator(rfImg).boundingBox() : null;
          const firstRf = await p.evaluate(() => (window as unknown as { __firstRf?: string }).__firstRf ?? '');
          const nowRf = await p.evaluate(() => document.querySelector('.react-flow__viewport')?.getAttribute('style') ?? '');
          // translate(x, y) scale(z) → [x, y, z]; il primo fotogramma deve già essere quello finale.
          const parse = (t: string) => (t.match(/-?[\d.]+(?=px|\))/g) ?? []).map(Number);
          const [fx, fy, fz] = parse(firstRf);
          const [nx, ny, nz] = parse(nowRf);
          const steady = fz !== undefined && Math.abs(fx - nx) <= 2 && Math.abs(fy - ny) <= 2 && Math.abs(fz - nz) <= 0.002;
          await ctx.close();
          const delta =
            preview && rf
              ? Math.max(
                  Math.abs(preview.x - rf.x),
                  Math.abs(preview.y - rf.y),
                  Math.abs(preview.width - rf.width),
                  Math.abs(preview.height - rf.height),
                )
              : Infinity;
          const chunks = requested.filter((u) => /^\/assets\/WorldMapPage-[^/]+\.js$/.test(u)).length;
          const images = requested.filter((u) => u === imgPath).length;
          const ok = delta <= 2 && steady && chunks === 1 && images === 1;
          if (!ok) failures += 1;
          console.log(
            `${ok ? '✓' : '✗'} mappa ${vp.name} ${path}: anteprima = React Flow (Δ ${delta.toFixed(1)} px), primo fotogramma già inquadrato (${steady}), chunk mappa ×${chunks}, immagine ×${images}`,
          );
          if (!ok) console.log(`    anteprima ${JSON.stringify(preview)} · React Flow ${JSON.stringify(rf)} · ${firstRf} → ${nowRf}`);
        }
      }

      // Il chunk della mappa (React Flow) non si scarica fuori dalle /map.
      const offMap: string[] = [];
      const ctx = await browser.newContext();
      const p = await ctx.newPage();
      p.on('request', (r) => {
        if (/\/assets\/WorldMapPage-[^/]+\.js$/.test(r.url())) offMap.push(new URL(p.url()).pathname);
      });
      for (const path of ['/en', '/en/naruto', '/en/naruto/characters/itachi-uchiha', '/fr/one-piece/locations']) {
        await p.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
      }
      await ctx.close();
      if (offMap.length) failures += 1;
      console.log(`${offMap.length ? '✗' : '✓'} chunk della mappa non scaricato fuori dalle /map${offMap.length ? `: ${offMap.join(', ')}` : ''}`);

      // Interattività dopo il caricamento: zoom, selezione di un pin, sotto-mappa, ritorno.
      const ictx = await browser.newContext({ viewport: { width: 1350, height: 940 } });
      await ictx.addInitScript(() => {
        try {
          localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1');
        } catch {
          /* storage non disponibile */
        }
      });
      const page = await ictx.newPage();
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      page.on('console', (m: ConsoleMessage) => {
        if (m.type() === 'error' && !IGNORED.some((x) => m.text().includes(x))) errors.push(m.text());
      });
      await page.goto(`${BASE}/en/naruto/map`, { waitUntil: 'networkidle', timeout: 30_000 });
      await page.waitForSelector(rfImg, { timeout: 20_000 });
      const transform = () =>
        page.evaluate(() => (document.querySelector('.react-flow__viewport') as HTMLElement | null)?.style.transform ?? '');
      const t0 = await transform();
      await page.click('.react-flow__controls-zoomin');
      await page.waitForTimeout(500);
      const zoomed = (await transform()) !== t0;
      await page.click('.react-flow__controls-fitview');
      await page.waitForTimeout(500);
      const pin = page.locator('.react-flow__node[data-id="loc-konoha"] .pointer-events-auto').first();
      const selected = await pin.click({ timeout: 8_000 }).then(
        () => page.locator('[role="dialog"]').filter({ hasText: /Konoha/ }).first().waitFor({ state: 'visible', timeout: 8_000 }).then(() => true, () => false),
        () => false,
      );
      const worldSrc = await page.locator(rfImg).getAttribute('src');
      const submap = await page
        .locator('[role="dialog"] button')
        .filter({ hasText: /zoom into location/i })
        .first()
        .click({ timeout: 8_000 })
        .then(() => page.waitForFunction((src) => {
          const i = document.querySelector('.react-flow__node[data-id="__layer-background"] img');
          return !!i && i.getAttribute('src') !== src;
        }, worldSrc, { timeout: 8_000 }).then(() => true, () => false), () => false);
      // Tab "← mondo" del selettore di livello (non le tab di una scheda).
      const back = await page
        .locator('[role="tab"]')
        .filter({ hasText: '←' })
        .first()
        .click({ timeout: 8_000 })
        .then(() => page.waitForFunction((src) => document.querySelector('.react-flow__node[data-id="__layer-background"] img')?.getAttribute('src') === src, worldSrc, { timeout: 8_000 }).then(() => true, () => false), () => false);
      await ictx.close();
      consoleErrors.push(...errors.map((e) => `mappa interattiva: ${e}`));
      const ok = zoomed && selected && submap && back && errors.length === 0;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} mappa interattiva: zoom ${zoomed} · pin → scheda ${selected} · sotto-mappa ${submap} · ritorno ${back}${errors.length ? ` (${errors.length} errori console)` : ''}`,
      );
    }

    // Interazione: cliccare una card personaggio deve aprire il modale
    // (valida il wiring onSelect dopo la memoizzazione).
    {
      await page.goto(`${BASE}/en/one-piece/characters`, {
        waitUntil: 'networkidle',
        timeout: 30_000,
      });
      const before = consoleErrors.length;
      // Le card sono link reali verso la pagina entità: il click semplice apre
      // comunque la scheda modale (UX invariata).
      await page.locator('main ul li a[href^="/en/one-piece/characters/"]').first().click();
      const dialog = page.locator('[role="dialog"]');
      const ok = await dialog
        .first()
        .waitFor({ state: 'visible', timeout: 8_000 })
        .then(() => true, () => false);
      const newErrors = consoleErrors.length - before;
      if (!ok || newErrors > 0) failures += 1;
      console.log(
        `${ok && newErrors === 0 ? '✓' : '✗'} click card → modale${
          ok ? '' : ' (modale non aperto)'
        }${newErrors ? ` (${newErrors} errori console)` : ''}`,
      );
    }

    // Header desktop: 1 riga, 3 zone mai sovrapposte, nessuna tab tagliata,
    // tab attiva corretta anche sulle route figlie, "Altro" solo se serve.
    {
      const cases: { path: string; active: string }[] = [
        { path: '/it/naruto', active: 'Panoramica' },
        { path: '/it/naruto/map', active: 'Mappa' },
        { path: '/it/one-piece/characters/monkey-d-luffy', active: 'Personaggi' },
        { path: '/en/hunter-x-hunter/locations', active: 'Locations' },
        { path: '/en/black-clover/arcs', active: 'Story Arcs' },
      ];
      const hp = await browser.newPage();
      // tsx/esbuild avvolge le funzioni nominate con `__name`: nel browser serve lo shim.
      await hp.addInitScript(() => {
        (globalThis as { __name?: unknown }).__name = (f: unknown) => f;
      });
      let headerFailures = 0;
      for (const width of [1920, 1600, 1440, 1366, 1024, 768]) {
        await hp.setViewportSize({ width, height: 900 });
        for (const c of cases) {
          await hp.goto(`${BASE}${c.path}`, { waitUntil: 'networkidle', timeout: 30_000 });
          const r = await hp.evaluate(() => {
            const R = (el: Element) => el.getBoundingClientRect();
            const shown = (el: Element | null) => !!el && getComputedStyle(el).display !== 'none' && R(el).width > 0;
            const header = document.querySelector('header')!;
            const bar = header.firstElementChild!;
            const left = bar.firstElementChild!;
            const right = bar.lastElementChild!;
            const nav = header.querySelector('nav.world-tabs')!;
            const divider = header.querySelector('[data-nav-divider]');
            // Selettore, tab visibili e utility: stessa altezza e stesso centro verticale.
            const controls = [
              header.querySelector('button[aria-haspopup="menu"]'),
              ...[...nav.querySelectorAll('.world-tabs__list > li > a')].filter(shown),
              ...[...right.querySelectorAll(':scope > a, :scope > button, :scope > div > button')].filter(shown),
            ].filter((el): el is Element => !!el);
            const heights = new Set(controls.map((el) => Math.round(R(el).height)));
            const centers = controls.map((el) => R(el).top + R(el).height / 2);
            const list = nav.querySelector('.world-tabs__list')!;
            const tabs = [...list.children].filter(shown);
            const active = nav.querySelector('[aria-current="page"]');
            return {
              height: R(header).height,
              overlap: R(left).right > R(nav).left + 0.5 || R(nav).right > R(right).left + 0.5,
              clipped: tabs.some((li) => R(li).right > R(list).right + 0.5),
              visible: tabs.length,
              total: list.children.length,
              more: shown(nav.querySelector('.wt-more')),
              active: active?.textContent ?? null,
              activeShown: !!active && (shown(active.closest('li')) || shown(nav.querySelector('.wt-more-current'))),
              hscroll: document.documentElement.scrollWidth > innerWidth,
              heights: [...heights],
              centerSpread: Math.max(...centers) - Math.min(...centers),
              divider: !!divider && shown(divider) && R(divider).left >= R(left).right && R(divider).right <= R(nav).left,
            };
          });
          const problems = [
            r.height > 64 && `altezza ${r.height}`,
            r.overlap && 'zone sovrapposte',
            r.clipped && 'tab tagliata',
            r.hscroll && 'scroll orizzontale',
            r.active !== c.active && `tab attiva "${r.active}" ≠ "${c.active}"`,
            !r.activeShown && 'tab attiva non visibile',
            width >= 1366 && (r.more || r.visible < r.total) && `"Altro" a ${width}px`,
            r.visible < r.total && !r.more && 'tab nascoste senza "Altro"',
            r.heights.length !== 1 && `altezze diverse ${r.heights.join('/')}`,
            r.centerSpread > 1 && `centri verticali sfalsati di ${r.centerSpread.toFixed(1)}px`,
            !r.divider && 'divisore selettore │ tab assente o fuori posto',
          ].filter(Boolean);
          if (problems.length) {
            failures += 1;
            headerFailures += 1;
            console.log(`✗ header ${width}px ${c.path}: ${problems.join(', ')}`);
          }
        }
      }
      console.log(`${headerFailures ? '✗' : '✓'} header responsive: ${cases.length} route × 6 viewport verificate`);

      // Selettore anime: da una scheda porta SEMPRE alla Panoramica del nuovo mondo.
      await hp.setViewportSize({ width: 1440, height: 900 });
      await hp.goto(`${BASE}/it/one-piece/characters/monkey-d-luffy`, { waitUntil: 'networkidle', timeout: 30_000 });
      await hp.getByRole('button', { name: 'Cambia universo' }).click();
      await hp.waitForTimeout(400); // fine dell'animazione popIn
      const anchor = await hp.evaluate(() => {
        const btn = document.querySelector('header button[aria-haspopup="menu"]')!.getBoundingClientRect();
        const menu = document.querySelector('header [role="menu"]')!.getBoundingClientRect();
        return { dx: Math.abs(menu.left - btn.left), gap: menu.top - btn.bottom, wider: menu.width >= btn.width };
      });
      const okAnchor = anchor.dx < 1 && anchor.gap >= 0 && anchor.gap <= 10 && anchor.wider;
      if (!okAnchor) failures += 1;
      console.log(`${okAnchor ? '✓' : '✗'} menu anime ancorato al selettore: ${JSON.stringify(anchor)}`);
      await hp.getByRole('menuitem', { name: 'Naruto' }).click();
      await hp.waitForURL(/\/it\/naruto$/, { timeout: 8_000 }).catch(() => {});
      const okSwitch = new URL(hp.url()).pathname === '/it/naruto';
      if (!okSwitch) failures += 1;
      console.log(`${okSwitch ? '✓' : '✗'} selettore anime → Panoramica: ${new URL(hp.url()).pathname}`);
      await hp.close();
    }

    // ── M5-A: panoramica del mondo V15 e barra mobile delle sezioni ─────────────
    // H1 con lo stesso testo di prima (SEO), artwork Hero come LCP (AVIF, priorità alta), "Start exploring" porta il
    // focus alla panoramica; su mobile la barra delle sezioni del mondo c'è sulle pagine del mondo (scheda attiva
    // marcata) e non sulla mappa; nessuno scroll orizzontale della pagina.
    {
      const CONSENT = `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`;
      const dctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
      await dctx.addInitScript(CONSENT);
      const dp = await dctx.newPage();
      await dp.goto(`${BASE}/en/one-piece`, { waitUntil: 'networkidle' });
      const hero = await dp.evaluate(() => {
        const h1s = document.querySelectorAll('h1');
        const img = document.querySelector('main img[fetchpriority="high"]');
        const srcset = [img?.getAttribute('srcset') ?? '', ...[...(img?.closest('picture')?.querySelectorAll('source') ?? [])].map((s) => s.getAttribute('srcset') ?? '')].join(' ');
        return { h1s: h1s.length, h1: (h1s[0]?.textContent ?? '').replace(/\s+/g, ' ').trim(), avif: /\.avif/.test(srcset) };
      });
      await dp.getByRole('link', { name: 'Start exploring' }).click();
      await dp.waitForTimeout(900);
      const startFocus = await dp.evaluate(() => {
        const el = document.activeElement;
        if (el?.id !== 'world-overview') return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.top < window.innerHeight;
      });
      await dctx.close();
      const mctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      await mctx.addInitScript(CONSENT);
      const mp = await mctx.newPage();
      const bar = async (path: string) => {
        await mp.goto(`${BASE}${path}`, { waitUntil: 'networkidle' });
        await mp.waitForTimeout(300);
        return mp.evaluate(() => {
          // Le schede desktop (nascoste sotto md) hanno la stessa etichetta: conta solo la barra visibile.
          const nav = [...document.querySelectorAll('header nav[aria-label="World sections"]')].find((n) => n.getBoundingClientRect().height > 0);
          const visible = !!nav;
          const current = nav?.querySelector('a[aria-current="page"]')?.getAttribute('href') ?? null;
          return { visible, current, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
        });
      };
      const onOverview = await bar('/en/one-piece');
      const onChars = await bar('/en/one-piece/characters');
      const onMap = await bar('/en/one-piece/map');
      await mctx.close();
      const ok =
        hero.h1s === 1 && hero.h1 === 'One Piece interactive map: locations & characters' && hero.avif && startFocus &&
        onOverview.visible && onOverview.current === '/en/one-piece' && !onOverview.overflow &&
        onChars.visible && onChars.current === '/en/one-piece/characters' && !onChars.overflow && !onMap.visible;
      if (!ok) failures += 1;
      console.log(
        `${ok ? '✓' : '✗'} M5-A panoramica: h1 "${hero.h1}" (${hero.h1s}) · artwork AVIF=${hero.avif} · Start exploring→focus=${startFocus} · barra mobile panoramica=${onOverview.visible}/${onOverview.current} personaggi=${onChars.visible}/${onChars.current} mappa=${onMap.visible} · overflow=${onOverview.overflow || onChars.overflow}`,
      );
    }

    // ── UX-02: prima visita mobile, footer/bottom nav, pin della mappa ─────────
    {
      const RETURNING = `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`;
      const ux = (ok: boolean, msg: string) => {
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} UX-02 ${msg}`);
      };
      const mapReady = '.react-flow__node[data-id="__layer-background"] img';

      // 1) Prima visita mobile: il banner cookie non è coperto; l'onboarding (testo
      //    touch) arriva solo dopo la scelta e una sola volta.
      const first = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const fp = await first.newPage();
      await fp.goto(`${BASE}/en/naruto/map`, { waitUntil: 'networkidle', timeout: 30_000 });
      await fp.waitForSelector(mapReady, { timeout: 20_000 });
      const banner = await fp.evaluate(() => {
        const el = document.querySelector('[aria-labelledby="cookie-banner-title"]');
        const modal = [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((d) => !d.closest('[inert]') && d.getBoundingClientRect().width > 0);
        const clickable = !!el && [...el.querySelectorAll('button')].every((b) => {
          const r = b.getBoundingClientRect();
          const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return !!t && (t === b || b.contains(t));
        });
        return { visible: !!el, modal, clickable };
      });
      ux(banner.visible && !banner.modal && banner.clickable, `prima visita mobile: banner cookie cliccabile, nessun dialog sopra (${JSON.stringify(banner)})`);
      await fp.getByRole('button', { name: 'Reject', exact: true }).click();
      const onboarding = fp.locator('[role="dialog"][aria-label="How to explore the map"]');
      const opened = await onboarding.waitFor({ state: 'visible', timeout: 8_000 }).then(() => true, () => false);
      const touchText = opened && (await onboarding.textContent())?.includes('Tap a pin');
      // Il Modal sposta il focus con un breve ritardo (portal): si attende, non si legge subito.
      const focusInside = opened && (await fp.waitForFunction(() => !!document.activeElement?.closest('[role="dialog"]'), undefined, { timeout: 5_000 }).then(() => true, () => false));
      ux(opened && !!touchText && focusInside, `onboarding dopo la scelta cookie, istruzioni touch, focus nel dialog (aperto ${opened}, touch ${touchText}, focus ${focusInside})`);
      await fp.reload({ waitUntil: 'networkidle' });
      await fp.waitForSelector(mapReady, { timeout: 20_000 });
      const again = await fp.evaluate(() => ({ banner: !!document.querySelector('[aria-labelledby="cookie-banner-title"]'), modal: [...document.querySelectorAll('[role="dialog"][aria-modal="true"]')].some((d) => !d.closest('[inert]')) }));
      ux(!again.banner && !again.modal, `visita successiva: né banner né onboarding (${JSON.stringify(again)})`);
      await first.close();

      // 2) Prima visita desktop: istruzioni da mouse/tastiera.
      const firstDesk = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      const dp = await firstDesk.newPage();
      await dp.goto(`${BASE}/en/naruto/map`, { waitUntil: 'networkidle', timeout: 30_000 });
      await dp.getByRole('button', { name: 'Accept all', exact: true }).click();
      const deskDialog = dp.locator('[role="dialog"][aria-label="How to explore the map"]');
      const deskOpened = await deskDialog.waitFor({ state: 'visible', timeout: 8_000 }).then(() => true, () => false);
      ux(deskOpened && !!(await deskDialog.textContent())?.includes('Click a pin'), 'prima visita desktop: onboarding con istruzioni mouse dopo la scelta cookie');
      await firstDesk.close();

      // 3) Footer e bottom nav: su mobile la mappa non ha footer coperto, i link legali
      //    stanno nel menu ☰; su desktop il footer resta.
      for (const [w, h, mobile] of [[320, 640, true], [390, 844, true], [412, 823, true], [768, 1024, true], [1366, 768, false]] as const) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile });
        await ctx.addInitScript(RETURNING);
        const mp = await ctx.newPage();
        await mp.goto(`${BASE}/en/naruto/map`, { waitUntil: 'networkidle', timeout: 30_000 });
        await mp.waitForSelector(mapReady, { timeout: 20_000 });
        const f = await mp.evaluate(() => {
          const links = [...document.querySelectorAll('footer a, footer button')].filter((e) => e.getBoundingClientRect().width > 0);
          const covered = links.filter((e) => {
            const r = e.getBoundingClientRect();
            const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
            return !t || !(t === e || e.contains(t));
          }).length;
          const pins = [...document.querySelectorAll('.react-flow__node-map-node .pointer-events-auto > div')]
            .map((e) => e.getBoundingClientRect())
            .filter((r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
          return { footerLinks: links.length, covered, pins: pins.length, smallPins: pins.filter((r) => r.width < 24 || r.height < 24).length };
        });
        const footerOk = w < 768 ? f.footerLinks === 0 : f.footerLinks > 0 && f.covered === 0;
        ux(footerOk && f.smallPins === 0 && f.pins > 0, `mappa ${w}px: link footer visibili ${f.footerLinks}, coperti ${f.covered}; pin ${f.pins}, sotto 24px ${f.smallPins}`);
        if (w < 768) {
          await mp.locator('button[aria-controls="mobile-world-nav"]').click();
          const menu = await mp.evaluate(() => {
            const nav = document.getElementById('mobile-world-nav');
            const hrefs = [...(nav?.querySelectorAll('a') ?? [])].map((a) => a.getAttribute('href') ?? '');
            return {
              privacy: hrefs.some((x) => x.endsWith('/privacy')),
              cookies: hrefs.some((x) => x.endsWith('/cookie-policy')),
              support: hrefs.some((x) => x.endsWith('/support')),
              manage: [...(nav?.querySelectorAll('button') ?? [])].some((b) => b.textContent?.includes('Manage cookies')),
            };
          });
          ux(Object.values(menu).every(Boolean), `mappa ${w}px: menu ☰ con privacy, cookie policy, gestisci cookie, sostieni (${JSON.stringify(menu)})`);
        }
        await ctx.close();
      }

      // 4) Focus mode: i pin attenuati restano leggibili (testo non attenuato).
      const fctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await fctx.addInitScript(RETURNING);
      const fm = await fctx.newPage();
      await fm.goto(`${BASE}/en/naruto/map?location=loc-konoha`, { waitUntil: 'networkidle', timeout: 30_000 });
      const dimmedReady = await fm.waitForSelector('.map-pin[data-dimmed]', { timeout: 20_000 }).then(() => true, () => false);
      const dim = dimmedReady
        ? await fm.evaluate(() => {
            const pins = [...document.querySelectorAll<HTMLElement>('.map-pin[data-dimmed]')];
            const lowOpacity = pins.filter((pin) => {
              let op = 1;
              for (let e: HTMLElement | null = pin.querySelector('.map-pin-label'); e; e = e.parentElement) op *= Number(getComputedStyle(e).opacity);
              return op < 0.99;
            }).length;
            const dot = pins[0] ? Number(getComputedStyle(pins[0].querySelector('.map-pin-dot')!).opacity) : 1;
            return { dimmed: pins.length, lowOpacity, dot };
          })
        : { dimmed: 0, lowOpacity: 0, dot: 1 };
      ux(dim.dimmed > 0 && dim.lowOpacity === 0 && dim.dot < 1, `focus mode: ${dim.dimmed} pin attenuati, etichette a opacità piena (${dim.lowOpacity} attenuate), pallino ${dim.dot}`);
      await fctx.close();
    }

    if (explorerHits.length) {
      failures += 1;
      console.log(`  ✗ navigazione ordinaria: ${explorerHits.length} richieste a chunk 3D (${explorerHits.slice(0, 3).join(', ')})`);
    } else {
      console.log(`  ✓ navigazione ordinaria: nessuna richiesta 3D (${explorerReport ? explorerReport.chunks.length : 0} chunk 3D nella build)`);
    }

    // i18n: i chunk delle lingue non arrivano (rete instabile). Mai chiavi al posto dei testi: al boot resta l'HTML
    // pre-renderizzato e si idrata quando le stringhe arrivano (nessun mismatch); un errore passeggero è assorbito dal
    // nuovo tentativo; un cambio lingua fallito tiene la lingua precedente e non salva la preferenza; tentativi limitati.
    {
      const chunkOf = (lang: string) => new RegExp(`/assets/${lang}-[\\w-]+\\.js$`);
      const consent = `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}`;
      // Testo e nodo dell'HTML statico, fotografati prima che React parta.
      const snapshot = `document.addEventListener('DOMContentLoaded',()=>{const r=document.getElementById('root');window.__ssrHtml=r.innerHTML;if(r.firstElementChild)r.firstElementChild.__ssr=true;});`;
      const themeLabel = (p: import('playwright').Page) =>
        p.locator(`button[aria-haspopup="listbox"][aria-label^="${EN_UI.theme.label}"], button[aria-haspopup="listbox"][aria-label^="${JA_UI.theme.label}"]`).first().getAttribute('aria-label', { timeout: 5_000 }).catch(() => null);
      // Dopo l'idratazione l'etichetta del selettore tema include la scelta («Theme: Automatic»).
      const hydratedNow = async (p: import('playwright').Page) => ((await themeLabel(p)) ?? '').includes(':');
      const report = (ok: boolean, msg: string) => {
        if (!ok) failures += 1;
        console.log(`${ok ? '✓' : '✗'} chunk non disponibile (rete): ${msg}`);
      };
      const path = '/en/naruto';

      // A. Il chunk della lingua non arriva mai al boot, poi la rete torna.
      {
        // serviceWorkers 'block': scenario sulla rete (route/conteggi richieste), il SW non c'entra.
        const ctx = await browser.newContext({ serviceWorkers: 'block' });
        await ctx.addInitScript({ content: consent + snapshot });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        let blocked = true;
        let requests = 0;
        await p.route(chunkOf('en'), (r) => {
          requests += 1;
          return blocked ? r.abort('internetdisconnected') : r.continue();
        });
        await p.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 30_000 });
        await p.waitForTimeout(2_000);
        const kept = await p.evaluate(() => {
          const r = document.getElementById('root')!;
          return { same: r.innerHTML === (window as unknown as { __ssrHtml: string }).__ssrHtml, node: (r.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true };
        });
        const hydratedEarly = await hydratedNow(p);
        report(kept.same && kept.node && !hydratedEarly, `al boot resta l'HTML pre-renderizzato (DOM invariato ${kept.same}, nodo ${kept.node}, non idratato ${!hydratedEarly})`);
        // Primo tentativo programmato a 3 s: poi nessuna richiesta fino al successivo (15 s), quindi nessun ciclo.
        await p.waitForTimeout(3_500);
        const afterFirstRetry = requests;
        await p.waitForTimeout(4_000);
        report(afterFirstRetry <= 6 && requests === afterFirstRetry, `tentativi limitati (${afterFirstRetry} richieste in 5,5 s, nessuna nei 4 s successivi)`);
        blocked = false;
        await p.evaluate(() => window.dispatchEvent(new Event('online')));
        const recovered = await p
          .waitForFunction(
            (l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)),
            EN_UI.theme.label,
            { timeout: 15_000 },
          )
          .then(() => true, () => false);
        const node = await p.evaluate(() => (document.getElementById('root')!.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true);
        report(recovered && node && errs.length === 0, `al ritorno della rete idrata sull'HTML esistente (idratato ${recovered}, nessun mismatch ${node}, errori ${errs.length})`);
        await ctx.close();
      }

      // B. Errore passeggero: falliscono il modulepreload e il primo `import()` (che altrimenti riuserebbe la richiesta
      //    del preload); solo il nuovo tentativo di `ensureLocaleResources` riesce, la pagina parte normalmente.
      {
        const ctx = await browser.newContext({ serviceWorkers: 'block' });
        await ctx.addInitScript({ content: consent + snapshot });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        let failed = 0;
        await p.route(chunkOf('en'), (r) => (failed++ < 2 ? r.abort('internetdisconnected') : r.continue()));
        await p.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 30_000 });
        const ok = await p
          .waitForFunction(
            (l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)),
            EN_UI.theme.label,
            { timeout: 10_000 },
          )
          .then(() => true, () => false);
        const node = await p.evaluate(() => (document.getElementById('root')!.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true);
        report(ok && node && errs.length === 0, `errore passeggero assorbito dal nuovo tentativo (idratato ${ok}, nessun mismatch ${node}, errori ${errs.length})`);
        await ctx.close();
      }

      // C. Cambio lingua con il chunk non disponibile: resta la lingua precedente, la preferenza non cambia; quando la
      //    rete torna, la stessa scelta riesce.
      {
        const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 800 } });
        await ctx.addInitScript({ content: consent });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        let blocked = true;
        await p.route(chunkOf('ja'), (r) => (blocked ? r.abort('internetdisconnected') : r.continue()));
        await p.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
        await p.waitForFunction((l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)), EN_UI.theme.label, { timeout: 15_000 });
        const choose = async () => {
          await p.getByRole('button', { name: EN_UI.languageSwitcher.label }).or(p.getByRole('button', { name: JA_UI.languageSwitcher.label })).first().click();
          await p.getByRole('option', { name: EN_UI.languageSwitcher.japanese }).click();
        };
        await choose();
        await p.waitForTimeout(2_000);
        const kept = await themeLabel(p);
        const stored = await p.evaluate(() => localStorage.getItem('animeInteractiveMaps.locale'));
        const lang = await p.evaluate(() => document.documentElement.lang);
        report(
          (kept ?? '').startsWith(`${EN_UI.theme.label}:`) && stored !== 'ja' && errs.length === 0,
          `cambio lingua fallito: resta l'inglese (${kept}, html lang ${lang}), preferenza non salvata (${stored}), errori ${errs.length}`,
        );
        blocked = false;
        await choose();
        const switched = await p
          .waitForFunction((l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)), JA_UI.theme.label, { timeout: 10_000 })
          .then(() => true, () => false);
        const stored2 = await p.evaluate(() => localStorage.getItem('animeInteractiveMaps.locale'));
        report(switched && stored2 === 'ja' && errs.length === 0, `nuova scelta con la rete tornata: giapponese attivo ${switched}, preferenza ${stored2}`);
        await ctx.close();
      }

      // D. Cambio lingua che cambia URL (/it → /en) con il chunk inglese non disponibile: restano URL e lingua
      //    attuali (coerenti); con la rete tornata la stessa scelta porta a /en con l'interfaccia in inglese.
      {
        const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1366, height: 800 } });
        await ctx.addInitScript({ content: consent });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        let blocked = true;
        await p.route(chunkOf('en'), (r) => (blocked ? r.abort('internetdisconnected') : r.continue()));
        await p.goto(`${BASE}/it/naruto`, { waitUntil: 'networkidle', timeout: 30_000 });
        await p.waitForFunction(() => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').includes(':')), null, { timeout: 15_000 });
        const choose = async () => {
          await p.locator(`button[aria-haspopup="listbox"][aria-label="${EN_UI.languageSwitcher.label}"], button[aria-haspopup="listbox"][aria-label="${IT_UI.languageSwitcher.label}"]`).first().click();
          await p.getByRole('option', { name: EN_UI.languageSwitcher.english }).click();
        };
        await choose();
        await p.waitForTimeout(2_000);
        const url1 = new URL(p.url()).pathname;
        const label1 = await p.locator(`button[aria-haspopup="listbox"][aria-label^="${IT_UI.theme.label}:"]`).first().getAttribute('aria-label', { timeout: 5_000 }).catch(() => null);
        report(url1 === '/it/naruto' && label1 !== null && errs.length === 0, `cambio /it → /en fallito: restano ${url1} e l'interfaccia italiana (${label1}), errori ${errs.length}`);
        blocked = false;
        await choose();
        const ok = await p.waitForURL(/\/en\/naruto$/, { timeout: 10_000 }).then(() => true, () => false);
        const label2 = await p
          .waitForFunction((l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)), EN_UI.theme.label, { timeout: 10_000 })
          .then(() => true, () => false);
        const stored = await p.evaluate(() => localStorage.getItem('animeInteractiveMaps.locale'));
        report(ok && label2 && stored === 'en' && errs.length === 0, `con la rete tornata: URL ${new URL(p.url()).pathname}, interfaccia inglese ${label2}, preferenza ${stored}`);
        await ctx.close();
      }

      // E. Al boot manca il chunk della rotta (non quello della lingua): stessa protezione, HTML intatto e recupero.
      {
        const ctx = await browser.newContext({ serviceWorkers: 'block' });
        await ctx.addInitScript({ content: consent + snapshot });
        const p = await ctx.newPage();
        const errs: string[] = [];
        p.on('pageerror', (e) => errs.push(e.message));
        let blocked = true;
        await p.route(/\/assets\/SeoPageSwitch-[\w-]+\.js$/, (r) => (blocked ? r.abort('internetdisconnected') : r.continue()));
        await p.goto(`${BASE}${path}`, { waitUntil: 'load', timeout: 30_000 });
        await p.waitForTimeout(2_000);
        const kept = await p.evaluate(() => {
          const r = document.getElementById('root')!;
          return r.innerHTML === (window as unknown as { __ssrHtml: string }).__ssrHtml && (r.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true;
        });
        blocked = false;
        await p.evaluate(() => window.dispatchEvent(new Event('online')));
        const recovered = await p
          .waitForFunction((l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)), EN_UI.theme.label, { timeout: 15_000 })
          .then(() => true, () => false);
        const node = await p.evaluate(() => (document.getElementById('root')!.firstElementChild as { __ssr?: boolean } | null)?.__ssr === true);
        report(kept && recovered && node && errs.length === 0, `chunk della rotta assente al boot: HTML intatto ${kept}, poi idratato ${recovered} senza mismatch ${node}, errori ${errs.length}`);
        await ctx.close();
      }

      // F. Runtime SEO (chunk lazy): i primi caricamenti falliscono, poi riesce (retry controllato); il <head> segue la
      //    navigazione client-side. G. Chunk lento + tre navigazioni rapide: vale solo l'ultima, anche dopo l'arrivo
      //    ritardato delle risposte (nessuna scrittura obsoleta).
      {
        const runtimeChunk = /\/assets\/runtime-[\w-]+\.js$/;
        const headOf = (p: import('playwright').Page) =>
          p.evaluate(() => ({ canonical: document.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '', title: document.title }));
        const goClient = (p: import('playwright').Page, href: string) =>
          p.evaluate((h) => {
            const a = [...document.querySelectorAll('a[href]')].find((x) => x.getAttribute('href') === h) as HTMLElement | undefined;
            a?.click();
            return !!a;
          }, href);
        for (const mode of ['retry', 'rapide'] as const) {
          const ctx = await browser.newContext({ serviceWorkers: 'block' });
          await ctx.addInitScript({ content: consent });
          // Registra ogni scrittura di document.title: senza il ticket, al rilascio del chunk ogni navigazione
          // scriverebbe la propria head (Naruto, One Piece, Bleach) e la finale sarebbe comunque corretta.
          await ctx.addInitScript(() => {
            const d = Object.getOwnPropertyDescriptor(Document.prototype, 'title')!;
            const w = window as unknown as { __titles: string[] };
            w.__titles = [];
            Object.defineProperty(Document.prototype, 'title', {
              configurable: true,
              get: d.get,
              set(v: string) { w.__titles.push(v); d.set!.call(this, v); },
            });
          });
          const p = await ctx.newPage();
          const errs: string[] = [];
          p.on('pageerror', (e) => errs.push(e.message));
          let seen = 0;
          let stale: string[] = [];
          let blocked = mode === 'retry';
          // «rapide»: il chunk resta in sospeso finché le tre navigazioni non sono partite (gara reale, non a tempo).
          let release = () => {};
          const held = new Promise<void>((res) => (release = res));
          await p.route(runtimeChunk, async (r) => {
            seen += 1;
            if (mode === 'retry') return blocked ? r.abort('internetdisconnected') : r.continue();
            await held;
            return r.continue().catch(() => undefined);
          });
          await p.goto(`${BASE}/en`, { waitUntil: 'load', timeout: 30_000 });
          await p.waitForFunction(
            (l) => [...document.querySelectorAll('button[aria-haspopup="listbox"]')].some((b) => (b.getAttribute('aria-label') ?? '').startsWith(`${l}:`)),
            EN_UI.theme.label,
            { timeout: 15_000 },
          );
          const links = ['/en/naruto', '/en/one-piece', '/en/bleach'];
          let clicked = true;
          if (mode === 'retry') {
            clicked = await goClient(p, '/en/naruto');
            await p.waitForTimeout(300); // il primo tentativo della navigazione è già fallito: la rete torna ora
            blocked = false;
          }
          else {
            // Tre navigazioni client ravvicinate (history + popstate, intercettate dal router) anche senza link comuni.
            clicked = await goClient(p, links[0]);
            for (const h of links.slice(1)) {
              await p.waitForTimeout(150);
              await p.evaluate((x) => { history.pushState({}, '', x); window.dispatchEvent(new PopStateEvent('popstate')); }, h);
            }
            await p.waitForTimeout(300);
            const mark = await p.evaluate(() => (window as unknown as { __titles: string[] }).__titles.length);
            release();
            await p.waitForTimeout(1_000);
            stale = await p.evaluate(
              (m) => (window as unknown as { __titles: string[] }).__titles.slice(m).filter((x) => !x.includes('Bleach')),
              mark,
            );
          }
          const last = mode === 'retry' ? '/en/naruto' : links[links.length - 1];
          const ok = await p
            .waitForFunction((x) => document.querySelector('link[rel="canonical"]')?.getAttribute('href')?.endsWith(x), last, { timeout: 8_000 })
            .then(() => true, () => false);
          await p.waitForTimeout(mode === 'retry' ? 0 : 3_000);
          const after = await headOf(p);
          const stable = after.canonical.endsWith(last);
          report(clicked && ok && stable && stale.length === 0 && errs.length === 0, `runtime SEO: ${mode === 'retry' ? 'retry' : 'navigazioni rapide'} (richieste al chunk ${seen}, canonical ${after.canonical}, titolo «${after.title}», scritture obsolete ${stale.length ? stale.join(' | ') : 0}, errori ${errs.length})`);
          await ctx.close();
        }
      }
    }

    // Scene 3D pubbliche (`available`) nella build di produzione: pulsante nella scheda, nessun byte 3D prima del
    // click, viewer pronto, chiusura senza canvas residui. Browser dedicato con WebGL software (SwiftShader).
    for (const scene of SCENE_MANIFESTS.filter((m) => m.status === 'available')) {
      const world = animeWorlds.find((w) => w.id === scene.worldId);
      if (!world) continue;
      const path = `/en/${getWorldUrlSlug(world)}/map?location=${scene.locationId}`;
      const glBrowser = await launchWebGLBrowser(WEBGL_ARGS);
      try {
        const gctx = await glBrowser.newContext({ viewport: { width: 1366, height: 800 } });
        await gctx.addInitScript({ content: `try{localStorage.setItem('animeInteractiveMaps.cookieConsent',JSON.stringify({necessary:true,analytics:false,timestamp:new Date().toISOString(),version:2}));localStorage.setItem('animeInteractiveMaps.onboarding.v1','1')}catch(e){}` });
        const gp = await gctx.newPage();
        const reqs: string[] = [];
        const errs: string[] = [];
        gp.on('request', (r) => reqs.push(r.url()));
        gp.on('pageerror', (e) => errs.push(e.message));
        await gp.goto(`${BASE}${path}`, { waitUntil: 'networkidle', timeout: 30_000 });
        const button = gp.getByRole('button', { name: /Explore in 3D/ });
        const visible = await button.waitFor({ timeout: 20_000 }).then(() => true, () => false);
        const before = reqs.filter((u) => isExplorerRequest(u, explorerReport)).length;
        let ready = false;
        let closedClean = false;
        let fetched = 0;
        if (visible && before === 0) {
          await button.click();
          ready = await gp.waitForSelector('[data-explorer3d="viewer"][data-status="ready"]', { timeout: 60_000 }).then(() => true, () => false);
          fetched = reqs.filter((u) => isExplorerRequest(u, explorerReport)).length;
          if (ready) {
            await gp.click('[data-explorer3d="close"]');
            await gp.waitForSelector('[data-explorer3d="viewer"]', { state: 'detached', timeout: 20_000 }).catch(() => undefined);
            closedClean = (await gp.locator('canvas[data-explorer3d="canvas"]').count()) === 0 && (await gp.locator('[data-explorer3d="viewer"]').count()) === 0;
          }
        }
        const ok = visible && before === 0 && ready && closedClean && errs.length === 0 && fetched > 0;
        if (!ok) failures += 1;
        console.log(
          `  ${ok ? '✓' : '✗'} 3D ${scene.id}: pulsante ${visible ? 'visibile' : 'assente'}, ${before} richieste 3D prima del click, ` +
            `viewer ${ready ? 'pronto' : 'non pronto'} (${fetched} chunk 3D), chiusura ${closedClean ? 'pulita' : 'con residui'}` +
            (errs.length ? `, errori: ${errs.slice(0, 2).join(' | ')}` : ''),
        );
        await gctx.close();
      } finally {
        await glBrowser.close();
      }
    }

    await browser.close();
  } catch (err) {
    console.error('Errore durante lo smoke test:', err);
    failures += 1;
  } finally {
    preview.kill('SIGTERM');
  }

  if (consoleErrors.length) {
    console.log('\n--- errori console/page raccolti ---');
    for (const e of consoleErrors) console.log('  ' + e);
  }

  if (failures > 0) {
    console.log(`\n✗ SMOKE FALLITO (${failures} check)`);
    process.exit(1);
  }
  console.log('\n✓ SMOKE OK — tutte le rotte chiave renderizzano');
  process.exit(0);
}

void main();
