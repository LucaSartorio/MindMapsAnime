/**
 * Audit del CONTRASTO DEL TESTO calcolato sul rendering reale (UX-01), con
 * axe-core come secondo parere. Uso:
 *
 *   npm run build && npm run preview:static      # in un terminale (porta 4173)
 *   npm run audit:contrast                       # in un altro
 *
 * Variabili: BASE (default http://localhost:4173), PW_CHROME (eseguibile
 * Chromium; senza, quello di Playwright o un chromium in PLAYWRIGHT_BROWSERS_PATH), CONTRAST_JSON (file in cui
 * salvare il dettaglio), ONLY (regex: esegue solo gli scenari con quel nome).
 *
 * Perché non basta `audit:a11y`: axe-core segna come "incomplete" (non come
 * violazione) il testo su sfondi semitrasparenti, sfumati o sopra immagini, cioè
 * gran parte dell'interfaccia sopra la mappa; e lo script esistente non distingue
 * uno scenario fallito da uno pulito. Qui invece:
 *
 *  - per ogni testo visibile si legge il colore CALCOLATO (opacità degli antenati
 *    compresa) e si ricostruisce lo sfondo reale componendo, dall'alto verso il
 *    basso, gli elementi sotto il testo (`elementsFromPoint`) fino al primo opaco;
 *  - soglia WCAG 2.2 AA per ruolo: 4,5:1, oppure 3:1 per il testo grande (≥ 24 px,
 *    o ≥ 18,66 px in grassetto); esclusi i controlli disabilitati e il testo
 *    `aria-hidden` (decorativo), riportati a parte;
 *  - sfondo non determinabile (immagine, gradiente, canvas, SVG della mappa) →
 *    campionamento dei pixel reali, altrimenti "da verificare", mai "superato";
 *  - occlusione (scripts/a11y-contrast-scan.mjs, test `node --test scripts/a11y-contrast-scan.test.mjs`):
 *    un testo coperto da pannelli opachi in ogni passaggio è "coperto" (elencato, mai conforme); un testo
 *    parzialmente visibile si misura sulla sola porzione visibile; sotto un velo semitrasparente testo e sfondo
 *    si compongono con il velo (con un'immagine sotto il velo: "da verificare");
 *  - ogni scenario verifica di aver raggiunto lo stato richiesto (menu aperto,
 *    modale visibile…): altrimenti è "non eseguito" e l'audit fallisce.
 *
 * Esce con codice 1 se c'è anche un solo contrasto insufficiente certo, un testo
 * con sfondo rimasto indeterminato, una violazione axe `color-contrast` o uno
 * scenario non eseguito. Le altre violazioni
 * axe (es. target-size) e le non conformità note sono stampate ma non bloccano: questo
 * è il controllo del contrasto, non l'audit a11y completo.
 */
import { chromium } from 'playwright';
import { PNG } from 'pngjs';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launchChromium } from './chromium-launch.mjs';
import { measurePass, resetScan, collectRecords } from './a11y-contrast-scan.mjs';

const BASE = process.env.BASE || 'http://localhost:4173';
// Tema da verificare (M2): COLOR_SCHEME=dark|light emula prefers-color-scheme, cioè il tema "automatico".
// Senza variabile vale il default di Playwright (light).
const COLOR_SCHEME_OPT = process.env.COLOR_SCHEME ? { colorScheme: process.env.COLOR_SCHEME } : {};
const AXE = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const VIEWPORTS = {
  m320: { width: 320, height: 640, isMobile: true, hasTouch: true },
  m390: { width: 390, height: 844, isMobile: true, hasTouch: true },
  tablet: { width: 768, height: 1024, isMobile: true, hasTouch: true },
  d1366: { width: 1366, height: 768, isMobile: false, hasTouch: false },
};
const ALL = Object.keys(VIEWPORTS);
const PHONE_DESKTOP = ['m390', 'd1366'];
/** Mondi disponibili = cartelle di `dist/en` con una pagina mappa prerenderizzata (nessuna lista da mantenere a mano). */
const WORLD_PATHS = existsSync('dist/en')
  ? readdirSync('dist/en', { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(`dist/en/${d.name}/map/index.html`)).map((d) => d.name).sort()
  : ['naruto'];
if (!existsSync('dist/en')) console.warn('ATTENZIONE: dist/en assente, scenari per mondo ridotti a naruto (esegui dalla radice dopo la build).');

/** Stato iniziale: consenso cookie dato e onboarding visto (salvo dove serve il banner). */
const consentScript = `try {
  localStorage.setItem('animeInteractiveMaps.cookieConsent', JSON.stringify({ necessary: true, analytics: false, timestamp: new Date().toISOString(), version: 2 }));
  localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1');
} catch (e) {}`;
const onboardingOnly = `try { localStorage.setItem('animeInteractiveMaps.onboarding.v1', '1'); } catch (e) {}`;

const visible = (page, selector) =>
  page.locator(selector).first().waitFor({ state: 'visible', timeout: 10_000 }).then(() => true, () => false);
const openMap = async (page, path) => {
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  return page
    .waitForFunction(() => {
      const i = document.querySelector('.react-flow__node[data-id="__layer-background"] img');
      return !!i && i.complete && i.naturalWidth > 0;
    }, null, { timeout: 20_000 })
    .then(() => true, () => false);
};

/**
 * Scenari: `run(page)` porta la pagina nello stato da verificare e restituisce
 * true solo se ci è arrivata davvero.
 */
const SCENARIOS = [
  { name: 'home + cookie banner', viewports: ALL, init: onboardingOnly,
    run: async (p) => { await p.goto(BASE + '/en', { waitUntil: 'networkidle' }); return visible(p, 'text=/accept all/i'); } },
  { name: 'home', viewports: ALL, run: async (p) => { await p.goto(BASE + '/en', { waitUntil: 'networkidle' }); return visible(p, 'main h1'); } },
  // M8: hub informativo (What's New e Roadmap) con il footer completo.
  { name: "what's new", viewports: PHONE_DESKTOP, run: async (p) => { await p.goto(BASE + '/en/whats-new', { waitUntil: 'networkidle' }); return visible(p, 'main h1'); } },
  { name: 'roadmap', viewports: PHONE_DESKTOP, run: async (p) => { await p.goto(BASE + '/en/roadmap', { waitUntil: 'networkidle' }); return visible(p, 'main h1'); } },
  // Multiverso (M4): vista interattiva caricata, mondo disponibile selezionato (etichette, pannello con CTA) e poi
  // nodo bloccato con la ricerca attiva (nodi attenuati, badge del conteggio, pannello "In arrivo").
  ...[['multiverso: anteprima mondo', false], ['multiverso: nodo bloccato + ricerca', true]].map(([name, locked]) => ({
    name, viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en', { waitUntil: 'networkidle' });
      await p.locator('#multiverse-heading').scrollIntoViewIfNeeded();
      if (!(await visible(p, '[data-mv-node]'))) return false;
      if (locked) await p.locator('#multiverse-search').fill('a');
      const node = p.locator(locked ? '[data-mv-node][aria-label*="locked"]' : '[data-mv-node]:not([aria-label*="locked"])').first();
      await node.focus();
      await p.keyboard.press('Enter');
      await p.waitForTimeout(400);
      await p.locator('section[aria-labelledby="multiverse-heading"] aside').scrollIntoViewIfNeeded();
      return (await node.getAttribute('aria-pressed')) === 'true' && visible(p, 'section[aria-labelledby="multiverse-heading"] aside h3, section[aria-labelledby="multiverse-heading"] aside [tabindex="-1"]');
    } })),
  { name: 'skip link (focus da tastiera)', viewports: PHONE_DESKTOP, focusOnly: true,
    run: async (p) => {
      await p.goto(BASE + '/en/naruto', { waitUntil: 'networkidle' });
      await p.keyboard.press('Tab');
      return p.evaluate(() => document.activeElement?.getAttribute('href') === '#main-content');
    } },
  ...['it', 'en', 'es', 'fr'].map((lang) => ({
    name: `landing Naruto /${lang}`, viewports: lang === 'en' ? ALL : PHONE_DESKTOP,
    run: async (p) => { await p.goto(`${BASE}/${lang}/naruto`, { waitUntil: 'networkidle' }); return visible(p, 'main h1'); },
  })),
  ...['it', 'en', 'es', 'fr'].map((lang) => ({
    name: `personaggio Itachi /${lang}`, viewports: lang === 'en' ? ALL : PHONE_DESKTOP,
    run: async (p) => { await p.goto(`${BASE}/${lang}/naruto/characters/itachi-uchiha`, { waitUntil: 'networkidle' }); return visible(p, 'main h1'); },
  })),
  // M5: panoramica V15 (hero, CTA e Bento con l'accento del mondo) e scheda personaggio per ogni mondo disponibile,
  // perché testi, link e controlli prendono i token d'accento del mondo (Naruto è già coperto sopra in 4 lingue).
  ...WORLD_PATHS.filter((w) => w !== 'naruto').map((w) => ({
    name: `landing ${w}`, viewports: PHONE_DESKTOP,
    run: async (p) => { await p.goto(`${BASE}/en/${w}`, { waitUntil: 'networkidle' }); return visible(p, 'main h1'); },
  })),
  ...WORLD_PATHS.map((w) => ({
    name: `scheda personaggio ${w}`, viewports: ['d1366'],
    run: async (p) => {
      await p.goto(`${BASE}/en/${w}/characters`, { waitUntil: 'networkidle' });
      const href = await p.locator(`main a[href*="/${w}/characters/"]`).first().getAttribute('href');
      if (!href) return false;
      await p.goto(BASE + href, { waitUntil: 'networkidle' });
      return visible(p, 'main h1');
    } })),
  { name: 'abilità (Rasengan)', viewports: PHONE_DESKTOP,
    run: async (p) => { await p.goto(BASE + '/en/naruto/abilities/rasengan', { waitUntil: 'networkidle' }); return visible(p, 'main h1'); } },
  { name: 'fazione (Akatsuki)', viewports: PHONE_DESKTOP,
    run: async (p) => { await p.goto(BASE + '/en/naruto/factions/akatsuki', { waitUntil: 'networkidle' }); return visible(p, 'main h1'); } },
  { name: 'timeline Naruto', viewports: PHONE_DESKTOP,
    run: async (p) => { await p.goto(BASE + '/en/naruto/timeline', { waitUntil: 'networkidle' }); return visible(p, 'li[id^="event-"]'); } },
  { name: 'archivio personaggi', viewports: ALL,
    run: async (p) => { await p.goto(BASE + '/en/naruto/characters', { waitUntil: 'networkidle' }); return visible(p, 'main ul li a[href*="/characters/"]'); } },
  { name: 'modale personaggio', viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en/naruto/characters', { waitUntil: 'networkidle' });
      await p.locator('main ul li a[href*="/characters/"]').first().click();
      return visible(p, '[role="dialog"][aria-modal="true"], [role="dialog"]:has(h2)');
    } },
  { name: 'mappa Naruto', viewports: ALL, run: (p) => openMap(p, '/en/naruto/map') },
  { name: 'mappa One Piece', viewports: PHONE_DESKTOP, run: (p) => openMap(p, '/en/one-piece/map') },
  { name: 'guida della mappa aperta', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/black-clover/map'))) return false;
      await p.locator('details > summary').first().click();
      return p.evaluate(() => !!document.querySelector('details[open]'));
    } },
  { name: 'scheda luogo (pin)', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      // Primo pin visibile (su mobile Konoha può essere dentro un cluster); il click
      // è inviato al contenuto del pin, che lo propaga a React Flow.
      await p.locator('.react-flow__node-map-node .pointer-events-auto').first().dispatchEvent('click');
      return visible(p, '[role="dialog"]:has([role="tablist"])');
    } },
  { name: 'drawer filtri', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      await p.getByRole('button', { name: /^filters$/i }).first().click();
      return visible(p, 'aside[role="dialog"]:not([inert])');
    } },
  { name: 'drawer livelli', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      await p.getByRole('button', { name: /^layers$/i }).first().click();
      return visible(p, 'aside[role="dialog"]:not([inert])');
    } },
  { name: 'pannelli mappa (legenda, percorsi, timeline)', viewports: ['d1366'],
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      for (const name of [/^legend$/i, /^routes$/i, /^timeline$/i]) await p.getByRole('button', { name }).first().click();
      await p.waitForTimeout(400);
      return p.evaluate(() => document.querySelectorAll('[aria-expanded="true"]').length >= 3);
    } },
  ...[['Dragon Ball', '/en/dragon-ball/map'], ['One Piece', '/en/one-piece/map']].map(([world, path]) => ({
    name: `pannelli mappa ${world}`, viewports: ['d1366'],
    run: async (p) => {
      if (!(await openMap(p, path))) return false;
      for (const name of [/^legend$/i, /^routes$/i, /^timeline$/i]) await p.getByRole('button', { name }).first().click();
      await p.waitForTimeout(400);
      return p.evaluate(() => document.querySelectorAll('[aria-expanded="true"]').length >= 3);
    },
  })),
  { name: 'scheda luogo su One Piece (pin)', viewports: ['d1366'],
    run: async (p) => {
      if (!(await openMap(p, '/en/one-piece/map'))) return false;
      await p.locator('.react-flow__node-map-node .pointer-events-auto').first().dispatchEvent('click');
      return visible(p, '[role="dialog"]:has([role="tablist"])');
    } },
  { name: 'filtri attivi (chip ember e accent)', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      await p.getByRole('button', { name: /^filters$/i }).first().click();
      if (!(await visible(p, 'aside[role="dialog"]:not([inert])'))) return false;
      // Apre tutte le sezioni e attiva un chip ogni 6 (archi, importanza, tipi…).
      await p.evaluate(() => { for (const b of document.querySelectorAll('aside[role="dialog"]:not([inert]) button[aria-expanded="false"]')) b.click(); });
      await p.waitForTimeout(300);
      await p.evaluate(() => { [...document.querySelectorAll('aside[role="dialog"]:not([inert]) button[aria-pressed="false"]')].forEach((b, i) => { if (i % 6 === 0) b.click(); }); });
      await p.waitForTimeout(300);
      return p.evaluate(() => document.querySelectorAll('aside[role="dialog"]:not([inert]) button[aria-pressed="true"]').length > 1);
    } },
  { name: 'barra dei filtri attivi sulla mappa', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      await p.getByRole('button', { name: /^filters$/i }).first().click();
      if (!(await visible(p, 'aside[role="dialog"]:not([inert])'))) return false;
      await p.evaluate(() => { for (const b of document.querySelectorAll('aside[role="dialog"]:not([inert]) button[aria-expanded="false"]')) b.click(); });
      await p.evaluate(() => document.querySelector('aside[role="dialog"]:not([inert]) button[aria-pressed="false"]')?.click());
      await p.keyboard.press('Escape');
      return visible(p, '[role="region"] button:has-text("Clear all")');
    } },
  { name: 'legenda con filtro per tipo', viewports: ['d1366'],
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map'))) return false;
      await p.getByRole('button', { name: /^legend$/i }).first().click();
      const row = p.locator('section[aria-label="Legend"] button[aria-pressed="false"]').first();
      await row.click();
      return (await p.locator('section[aria-label="Legend"] button[aria-pressed="true"]').count()) === 1;
    } },
  { name: 'percorso: stepper avanzato', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map?route=route-team7-waves'))) return false;
      if (!(await visible(p, '[role="dialog"]'))) return false;
      // Nome esatto: i drawer chiusi (inert) sono anch'essi role="dialog".
      const next = p.getByRole('button', { name: 'Next step', exact: true });
      await next.click(); // il percorso ha 2 tappe: un passo porta all'ultima
      await p.waitForTimeout(400);
      return visible(p, '[role="dialog"] li:has-text("✓")');
    } },
  { name: 'modalità storia', viewports: PHONE_DESKTOP,
    run: async (p) => {
      if (!(await openMap(p, '/en/naruto/map?arc=arc-prologue'))) return false;
      if (!(await visible(p, '[role="dialog"]'))) return false;
      await p.getByRole('button', { name: /guided story/i }).first().click();
      await p.waitForTimeout(600);
      return visible(p, '[role="progressbar"]');
    } },
  { name: 'scheda luogo (tutte le tab)', viewports: ['d1366'],
    run: async (p) => (await openMap(p, '/en/naruto/map?location=loc-konoha')) && visible(p, '[role="dialog"] [role="tab"]'),
    states: async (p) => {
      const tabs = p.locator('[role="dialog"] [role="tab"]');
      const n = await tabs.count();
      const out = [];
      for (let i = 1; i < n; i++) {
        const label = ((await tabs.nth(i).textContent()) || `tab ${i}`).replace(/\s+/g, ' ').trim();
        out.push({ label, act: async () => { await tabs.nth(i).click(); return (await tabs.nth(i).getAttribute('aria-selected')) === 'true'; } });
      }
      return out;
    } },
  { name: 'ricerca aperta (con risultati)', viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en/naruto', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: /search/i }).first().click();
      const input = p.getByRole('combobox').first();
      await input.waitFor({ state: 'visible', timeout: 8_000 });
      await input.fill('ita');
      return visible(p, '[role="listbox"] [role="option"]');
    } },
  // M7: ricerca globale dalla home e pannello My Universe con un preferito.
  { name: 'ricerca globale dalla home', viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: 'Search all worlds' }).first().click();
      const input = p.getByRole('combobox').first();
      await input.waitFor({ state: 'visible', timeout: 8_000 });
      await input.fill('itachi');
      return visible(p, '[role="listbox"] [role="option"]');
    } },
  { name: 'pannello My Universe (con preferito)', viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en', { waitUntil: 'networkidle' });
      await p.locator('li[data-catalog-index] button[aria-pressed]').first().click();
      await p.waitForFunction(() => document.querySelector('li[data-catalog-index] button[aria-pressed="true"]'), null, { timeout: 5_000 }).catch(() => {});
      await p.getByRole('button', { name: 'My Universe', exact: true }).first().click();
      return visible(p, '[role="dialog"]:has-text("Favourites")');
    } },
  { name: 'menu lingua aperto', viewports: PHONE_DESKTOP,
    run: async (p) => {
      await p.goto(BASE + '/en', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: /change language/i }).first().click();
      return visible(p, '[role="listbox"] [role="option"], [role="menu"] [role="menuitemradio"], [role="option"]');
    } },
  { name: 'selettore anime aperto', viewports: ['d1366'],
    run: async (p) => {
      await p.goto(BASE + '/en/naruto', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: /switch world/i }).first().click();
      return visible(p, '[role="menu"] [role="menuitem"]');
    } },
  { name: 'menu "More" aperto (1180 px)', viewports: ['d1180'],
    run: async (p) => {
      await p.goto(BASE + '/en/one-piece/arcs', { waitUntil: 'networkidle' });
      const more = p.locator('.wt-more').first();
      await more.click();
      const id = await more.getAttribute('aria-controls');
      return (await more.getAttribute('aria-expanded')) === 'true' && visible(p, `[id="${id}"] a:visible`);
    } },
  { name: 'menu mobile aperto', viewports: ['m390'],
    run: async (p) => {
      await p.goto(BASE + '/en/naruto', { waitUntil: 'networkidle' });
      await p.getByRole('button', { name: /open world navigation/i }).first().click();
      return visible(p, '#mobile-world-nav a');
    } },
];
VIEWPORTS.d1180 = { width: 1180, height: 800, isMobile: false, hasTouch: false };

async function scanScenario(page, scenario, viewport) {
  await resetScan(page);
  const opts = { scenario: scenario.name, viewport, focusOnly: !!scenario.focusOnly };
  // elementsFromPoint ignora gli elementi con pointer-events:none (nodi React Flow,
  // overlay della mappa): durante la scansione li rende "colpibili", poi ripristina.
  await page.addStyleTag({ content: '*{pointer-events:auto !important}' }).then((h) => h.evaluate((n) => n.setAttribute('data-contrast-scan', '')));
  // Contenitori scorrevoli: la pagina (scrollingElement) e <main> (overflow:auto).
  const scrollers = ['main#main-content', '#app-scroll', null];
  await measurePass(page, opts, PNG);
  if (!scenario.focusOnly) {
    // Contenitori interni scorrevoli e visibili (drawer, corpo delle schede, liste dei pannelli).
    const inner = await page.evaluate(() => {
      let n = 0;
      for (const e of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(e);
        if (!/(auto|scroll)/.test(cs.overflowY) || e.scrollHeight <= e.clientHeight + 2 || e.id === 'main-content' || e.id === 'app-scroll') continue;
        const r = e.getBoundingClientRect();
        if (r.width < 40 || r.height < 40 || cs.visibility !== 'visible' || e.closest('[inert]')) continue;
        e.setAttribute('data-contrast-scroller', String(n++));
        if (n >= 12) break;
      }
      return n;
    });
    for (let k = 0; k < inner; k++) scrollers.push(`[data-contrast-scroller="${k}"]`);
    for (const sel of scrollers) {
      for (let i = 0; i < 40; i++) {
        const moved = await page.evaluate((s) => {
          const el = s ? document.querySelector(s) : document.scrollingElement;
          if (!el || el.scrollHeight <= el.clientHeight + 2) return false;
          const before = el.scrollTop;
          el.scrollTop = before + el.clientHeight * 0.85;
          return el.scrollTop !== before;
        }, sel);
        if (!moved) break;
        await page.waitForTimeout(60);
        await measurePass(page, opts, PNG);
      }
    }
    // Testi rimasti "da verificare" (pannello opaco su un bordo in ogni passaggio): un secondo giro sfalsato di mezzo
    // passo, con gli stessi contenitori e la stessa misura, prima di lasciarli "da verificare". Nessuna eccezione per
    // pagina, componente o testo; i testi già misurati non cambiano (restano "visti").
    const unresolved = () => page.evaluate(() => [...window.__contrastCovered.entries()].some(([el, r]) => !window.__contrastSeen.has(el) && r.status === 'da verificare'));
    if (await unresolved()) {
      for (const sel of scrollers) {
        const start = await page.evaluate((s) => {
          const el = s ? document.querySelector(s) : document.scrollingElement;
          if (!el || el.scrollHeight <= el.clientHeight + 2) return false;
          el.scrollTop = el.clientHeight * 0.425;
          return true;
        }, sel);
        if (!start) continue;
        await page.waitForTimeout(60);
        await measurePass(page, opts, PNG);
        for (let i = 0; i < 40; i++) {
          const moved = await page.evaluate((s) => {
            const el = s ? document.querySelector(s) : document.scrollingElement;
            const before = el.scrollTop;
            el.scrollTop = before + el.clientHeight * 0.85;
            return el.scrollTop !== before;
          }, sel);
          if (!moved) break;
          await page.waitForTimeout(60);
          await measurePass(page, opts, PNG);
        }
        if (!(await unresolved())) break;
      }
    }
  }
  await page.evaluate(() => document.querySelector('style[data-contrast-scan]')?.remove());
  return collectRecords(page);
}

async function runAxe(page) {
  await page.evaluate(AXE);
  return page.evaluate((tags) => window.axe.run(document, { runOnly: { type: 'tag', values: tags } }).then((r) => ({
    violations: r.violations.map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, sample: v.nodes[0]?.target?.join(' ') ?? '' })),
    incomplete: r.incomplete.map((v) => ({ id: v.id, n: v.nodes.length })),
  })), AXE_TAGS);
}

const browser = await launchChromium(chromium);
const report = { scenarios: [], records: [] };
// ONLY=<regex>: esegue solo gli scenari il cui nome corrisponde (per ripetere un caso).
const only = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null;
for (const scenario of SCENARIOS.filter((s) => !only || only.test(s.name))) {
  for (const vpName of scenario.viewports) {
    const vp = VIEWPORTS[vpName];
    const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, ...COLOR_SCHEME_OPT });
    await ctx.addInitScript(scenario.init ?? consentScript);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const entry = { scenario: scenario.name, viewport: vpName, executed: false };
    try {
      entry.executed = await scenario.run(page);
      if (entry.executed) {
        await page.waitForTimeout(300);
        let recs = await scanScenario(page, scenario, vpName);
        // Stati successivi dello stesso scenario (es. ogni tab di una scheda).
        for (const st of scenario.states ? await scenario.states(page) : []) {
          if (!(await st.act())) { entry.executed = false; entry.error = `stato "${st.label}" non raggiunto`; break; }
          await page.waitForTimeout(250);
          recs = recs.concat(await scanScenario(page, { ...scenario, name: `${scenario.name} › ${st.label}` }, vpName));
        }
        report.records.push(...recs);
        const by = (s) => recs.filter((r) => r.status === s).length;
        Object.assign(entry, { checked: recs.filter((r) => r.status !== 'coperto').length, ok: by('ok'), fail: by('insufficiente'), incomplete: by('da verificare'), exempt: by('esente'), known: by('non conformità nota') });
        const axe = await runAxe(page);
        entry.axeViolations = axe.violations;
        entry.axeIncomplete = axe.incomplete;
      } else entry.error = 'stato richiesto non raggiunto';
    } catch (e) {
      entry.error = e.message.split('\n')[0];
    }
    entry.pageErrors = errors.length;
    report.scenarios.push(entry);
    await ctx.close();
    const tag = !entry.executed ? `NON ESEGUITO (${entry.error})` : `${entry.checked} testi · ${entry.fail} insufficienti · ${entry.incomplete} da verificare · axe ${entry.axeViolations.map((v) => `${v.id}(${v.n})`).join(',') || 'ok'}`;
    const axeContrast = (entry.axeViolations ?? []).some((v) => v.id === 'color-contrast');
    console.log(`${entry.executed && !entry.fail && !axeContrast ? '✓' : '✗'} ${scenario.name} @${vpName}: ${tag}${entry.known ? ` · ${entry.known} non conformità note` : ''}`);
  }
}
await browser.close();

const fails = report.records.filter((r) => r.status === 'insufficiente');
const incomplete = report.records.filter((r) => r.status === 'da verificare');
const group = (rows) => {
  const m = new Map();
  for (const r of rows) {
    const k = `${r.where} · ${r.fg} su ${r.bg ?? '?'}${r.ratio ? ` = ${r.ratio}:1 (serve ${r.need}:1)` : ` · ${r.reason}`}`;
    if (!m.has(k)) m.set(k, { n: 0, sample: r.text, scenarios: new Set() });
    const g = m.get(k); g.n++; g.scenarios.add(`${r.scenario}@${r.viewport}`);
  }
  return [...m.entries()].sort((a, b) => b[1].n - a[1].n);
};
console.log(`\n=== Contrasti insufficienti certi: ${fails.length} testi (${group(fails).length} combinazioni) ===`);
for (const [k, g] of group(fails)) console.log(`- ${g.n}× ${k}\n    es. "${g.sample}" · ${[...g.scenarios].slice(0, 4).join(', ')}${g.scenarios.size > 4 ? '…' : ''}`);
console.log(`\n=== Da verificare a mano (sfondo non determinabile): ${incomplete.length} testi ===`);
for (const [k, g] of group(incomplete).slice(0, 15)) console.log(`- ${g.n}× ${k} · es. "${g.sample}"`);
const known = report.records.filter((r) => r.status === 'non conformità nota');
console.log(`\n=== Non conformità note (WCAG 1.4.3, decisione di design aperta, non bloccanti): ${known.length} testi ===`);
for (const [k, g] of group(known)) console.log(`- ${g.n}× ${k} · es. "${g.sample}"`);
const coveredRecs = report.records.filter((r) => r.status === 'coperto');
console.log(`\n=== Coperti da pannelli opachi in ogni passaggio (non misurati in quello stato, NON contati come conformi): ${coveredRecs.length} testi ===`);
for (const [k, g] of group(coveredRecs).slice(0, 10)) console.log(`- ${g.n}× ${k} · es. "${g.sample}"`);
const measured = report.records.filter((r) => r.status !== 'coperto');
const partialRecs = measured.filter((r) => r.partial);
const overlayRecs = measured.filter((r) => r.overlay);
const byStatus = (rows) => ['ok', 'insufficiente', 'da verificare', 'esente'].map((st) => `${st} ${rows.filter((r) => r.status === st).length}`).join(' · ');
console.log(`\n=== Come sono stati misurati ===
parzialmente visibili (misurata solo la porzione visibile): ${partialRecs.length} → ${byStatus(partialRecs)}
sotto overlay semitrasparenti (testo e sfondo composti con il velo): ${overlayRecs.length} → ${byStatus(overlayRecs)}`);
const notRun = report.scenarios.filter((s) => !s.executed);
const axeV = report.scenarios.flatMap((s) => (s.axeViolations ?? []).map((v) => `${v.id} in ${s.scenario}@${s.viewport}`));
const axeContrastV = axeV.filter((v) => v.startsWith('color-contrast '));
const axeIncomplete = {};
for (const s of report.scenarios) for (const v of s.axeIncomplete ?? []) axeIncomplete[v.id] = (axeIncomplete[v.id] ?? 0) + v.n;
const checked = report.records.filter((r) => r.status !== 'coperto').length;
console.log(`\n=== Riepilogo ===
scenari: ${report.scenarios.length} · eseguiti ${report.scenarios.length - notRun.length} · NON eseguiti ${notRun.length}
testi controllati: ${checked} (+ ${coveredRecs.length} coperti, non misurati) · ok ${report.records.filter((r) => r.status === 'ok').length} · insufficienti ${fails.length} · da verificare ${incomplete.length} · esenti ${report.records.filter((r) => r.status === 'esente').length} · non conformità note ${known.length}
axe: violazioni ${axeV.length} (color-contrast ${axeContrastV.length})${axeV.length ? ' → ' + [...new Set(axeV.map((v) => v.split(' in ')[0]))].map((id) => `${id}×${axeV.filter((v) => v.startsWith(id + ' ')).length}`).join(', ') : ''} · incomplete (axe non decide) ${JSON.stringify(axeIncomplete)}
(le violazioni axe diverse dal contrasto sono riportate, non fanno fallire questo controllo: vedi \`npm run audit:a11y\`)`);
for (const s of notRun) console.log(`  NON ESEGUITO: ${s.scenario}@${s.viewport} — ${s.error}`);
if (process.env.CONTRAST_JSON) writeFileSync(process.env.CONTRAST_JSON, JSON.stringify(report, null, 1));
process.exit(fails.length || incomplete.length || axeContrastV.length || notRun.length ? 1 : 0);
