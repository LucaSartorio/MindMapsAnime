import { createHash } from 'node:crypto';
import type { Plugin } from 'vite';
import { OFFLINE_TEXTS } from '../../src/pwa/offlineTexts';

/**
 * Service worker prudente (M8-B). `dist/sw.js` è generato al build CLIENT di produzione (mai dev, mai SSR).
 *  - Navigazioni: rete; solo se la rete fallisce risponde una pagina offline sintetizzata (503, no-store, CSP propria).
 *    Nessun HTML in cache, le risposte (404 inclusi) passano intatte.
 *  - Cache: SOLO asset di build con hash (`/assets/<nome>-<hash>.(js|css|woff2)`, stessa origine, GET), cache-first,
 *    massimo CACHE_MAX voci. Mai immagini, mappe, mondi, 3D, JSON, sitemap, og, cross-origin, non-GET, Range.
 *  - Cache `amv-assets-<versione>`: la versione è l'hash dell'elenco asset; `activate` elimina ogni altra `amv-*`.
 *  - Kill-switch: `VITE_SW_KILL=1 npm run build` emette uno sw.js che cancella le cache `amv-*` e si disregistra, e il
 *    sito smette di registrarlo (docs/ARCHITECTURE.md, "Service worker").
 */
export const CACHEABLE_SOURCE = String.raw`^/assets/[^/]+-[A-Za-z0-9_-]{8,}\.(?:js|css|woff2)$`;
export const CACHE_PREFIX = 'amv-';
export const CACHE_MAX = 80;

const STYLE = 'body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0b0d12;color:#e8eaf0;font:16px/1.5 system-ui,sans-serif}main{max-width:28rem;padding:2rem;text-align:center}h1{font-size:1.5rem;margin:0 0 .75rem}p{margin:0 0 1.5rem}a{color:#9ec5ff;display:inline-block;padding:.6rem 1rem;margin:.25rem;min-width:44px;min-height:44px;box-sizing:border-box}';

export function offlineCsp(): string {
  const hash = createHash('sha256').update(STYLE).digest('base64');
  return `default-src 'none'; style-src 'sha256-${hash}'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'`;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Pagine offline per lingua, con il segnaposto `{{URL}}` (href di "riprova") sostituito a runtime dal SW. */
export function offlinePages(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, t] of Object.entries(OFFLINE_TEXTS)) {
    out[k] =
      `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<meta name="robots" content="noindex"><title>${esc(t.title)}</title><style>${STYLE}</style></head><body><main>` +
      `<h1>${esc(t.title)}</h1><p>${esc(t.body)}</p><a href="{{URL}}">${esc(t.retry)}</a><a href="/${k}">${esc(t.home)}</a></main></body></html>`;
  }
  return out;
}

export function killSource(): string {
  return `/* AniMapVerse service worker kill-switch: removes amv-* caches and unregisters. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(${JSON.stringify(CACHE_PREFIX)})).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister()),
  );
});
`;
}

export function swSource(version: string): string {
  return `/* AniMapVerse service worker (generated at build, do not edit). */
const VERSION = ${JSON.stringify(version)};
const CACHE = ${JSON.stringify(CACHE_PREFIX + 'assets-')} + VERSION;
const PREFIX = ${JSON.stringify(CACHE_PREFIX)};
const MAX = ${CACHE_MAX};
const CACHEABLE = new RegExp(${JSON.stringify(CACHEABLE_SOURCE)});
const OFFLINE_CSP = ${JSON.stringify(offlineCsp())};
const PAGES = ${JSON.stringify(offlinePages())};

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      // Navigation preload: la richiesta della pagina parte in parallelo all'avvio del SW (nessuna latenza aggiunta).
      .then(() => self.registration.navigationPreload && self.registration.navigationPreload.enable().catch(() => {}))
      .then(() => self.clients.claim()),
  );
});

function offlinePage(url) {
  const lang = /^\\/(it|en|es|fr|de|jp)(?:\\/|$)/.exec(url.pathname);
  // Una sola barra iniziale: un percorso "//host" diventerebbe un link a un altro sito (protocol-relative).
  const href = ('/' + url.pathname.replace(/^\\/+/, '') + url.search).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  // Sostituzione con funzione: "$&", "$'" ecc. nell'URL restano testo, non pattern di replace.
  return new Response(PAGES[lang ? lang[1] : 'en'].replace('{{URL}}', () => href), {
    status: 503,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': OFFLINE_CSP,
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

// La cache non è mai fatale: se apertura, lettura o scrittura falliscono (quota, storage disattivato), l'asset arriva
// comunque dalla rete; la scrittura avviene in background (waitUntil), dopo aver già risposto.
async function cacheFirst(event) {
  const request = event.request;
  let cache;
  try {
    cache = await caches.open(CACHE);
    const hit = await cache.match(request);
    if (hit) return hit;
  } catch (e) {
    cache = undefined;
  }
  const response = await fetch(request);
  if (cache && response.ok && response.status === 200 && response.type === 'basic' && !response.redirected) {
    event.waitUntil(store(cache, request, response.clone()).catch(() => {}));
  }
  return response;
}

async function store(cache, request, response) {
  await cache.put(request, response);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    // Rete sempre (preload se disponibile), risposta intatta (404 inclusi); solo se la rete fallisce, pagina offline.
    event.respondWith(
      Promise.resolve(event.preloadResponse)
        .then((pre) => pre || fetch(request))
        .catch(() => offlinePage(url)),
    );
    return;
  }
  // Solo file con hash senza query: un URL con query non è mai messo in cache (né servito dalla cache).
  if (!url.search && CACHEABLE.test(url.pathname)) event.respondWith(cacheFirst(event));
});
`;
}

export function serviceWorker(options: { build: boolean; ssr: boolean }): Plugin {
  return {
    name: 'animapverse-service-worker',
    apply: 'build',
    generateBundle(_o, bundle) {
      if (!options.build || options.ssr) return;
      const kill = process.env.VITE_SW_KILL === '1';
      const files = Object.keys(bundle).sort();
      const version = createHash('sha256').update(files.join('\n')).digest('hex').slice(0, 12);
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: kill ? killSource() : swSource(version) });
    },
  };
}
