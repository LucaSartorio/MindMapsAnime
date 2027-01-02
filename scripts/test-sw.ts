/**
 * Test del service worker generato (M8-B): esegue il sorgente di `sw.js` in un sandbox `vm` con cache/fetch finti.
 * Uso: npx tsx --tsconfig scripts/tsconfig.json scripts/test-sw.ts
 */
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { CACHE_MAX, killSource, offlineCsp, swSource } from './vite/serviceWorkerPlugin';

type Handler = (e: any) => void;
function makeSw(version: string, source = swSource(version), net: (u: string) => Promise<any> = async () => ({ ok: true, status: 200, type: 'basic', clone() { return this; } }), broken: 'put' | 'open' | null = null) {
  const handlers: Record<string, Handler> = {};
  const stores = new Map<string, Map<string, any>>();
  const calls: string[] = [];
  const mkCache = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      match: async (r: any) => m.get(r.url),
      put: async (r: any, v: any) => { if (broken === 'put') throw new Error('QuotaExceededError'); m.set(r.url, v); },
      keys: async () => [...m.keys()].map((url) => ({ url })),
      delete: async (r: any) => m.delete(typeof r === 'string' ? r : r.url),
    };
  };
  const self: any = {
    location: { origin: 'https://x.test' },
    addEventListener: (t: string, h: Handler) => (handlers[t] = h),
    skipWaiting: () => calls.push('skipWaiting'),
    clients: { claim: async () => void calls.push('claim') },
    registration: { unregister: async () => void calls.push('unregister'), navigationPreload: { enable: async () => void calls.push('preload') } },
  };
  const ctx = vm.createContext({
    self, URL, Response, RegExp, Promise,
    caches: { open: async (n: string) => { if (broken === 'open') throw new Error('SecurityError'); return mkCache(n); }, keys: async () => [...stores.keys()], delete: async (n: string) => stores.delete(n) },
    fetch: async (r: any) => { calls.push('fetch ' + r.url); return net(r.url); },
  });
  vm.runInContext(source, ctx);
  const fire = (request: any) => {
    let p: Promise<any> | undefined;
    const bg: Promise<any>[] = [];
    handlers.fetch({ request: { method: 'GET', mode: 'cors', headers: { has: () => false }, ...request }, respondWith: (x: Promise<any>) => (p = x), waitUntil: (x: Promise<any>) => void bg.push(x) });
    // Risolve dopo la risposta E dopo il lavoro in background (scrittura in cache), come il ciclo di vita dell'evento.
    return p && p.then(async (r) => { await Promise.all(bg); await Promise.all(bg); return r; });
  };
  return { handlers, stores, calls, fire };
}

const U = (p: string) => 'https://x.test' + p;
async function main() {
  const sw = makeSw('v1');
  // Cache: solo asset con hash
  for (const p of ['/assets/index-AbCd1234.js', '/assets/style-AbCd1234.css', '/assets/f-AbCd1234.woff2'])
    assert.ok(sw.fire({ url: U(p) }), p);
  for (const p of ['/assets/a-AbCd1234.png', '/assets/worlds/naruto-AbCd1234.js', '/assets/worlds/x/map-AbCd1234.js', '/en/naruto', '/sitemap.xml', '/og/a-AbCd1234.js', '/assets/data-AbCd1234.json', '/assets/index.js'])
    assert.equal(sw.fire({ url: U(p) }), undefined, p);
  assert.equal(sw.fire({ url: 'https://api.web3forms.com/assets/a-AbCd1234.js' }), undefined, 'cross-origin');
  assert.equal(sw.fire({ url: U('/assets/index-AbCd1234.js?v=1') }), undefined, 'query string');
  assert.equal(sw.fire({ url: U('/assets/index-AbCd1234.js'), method: 'POST' }), undefined, 'POST');
  assert.equal(sw.fire({ url: U('/assets/index-AbCd1234.js'), headers: { has: (h: string) => h === 'range' } }), undefined, 'Range');
  assert.equal(sw.fire({ url: U('/it/roadmap'), method: 'POST', mode: 'navigate' }), undefined, 'POST navigate');
  await Promise.all(['/assets/index-AbCd1234.js'].map((p) => sw.fire({ url: U(p) })));
  assert.deepEqual([...sw.stores.get('amv-assets-v1')!.keys()].map((k) => k.slice(14)), ['/assets/index-AbCd1234.js', '/assets/style-AbCd1234.css', '/assets/f-AbCd1234.woff2']);

  // Cache-first reale: la seconda richiesta dello stesso asset non tocca la rete.
  const cf = makeSw('v1');
  await cf.fire({ url: U('/assets/main-AbCd1234.js') });
  await cf.fire({ url: U('/assets/main-AbCd1234.js') });
  assert.equal(cf.calls.filter((c) => c === 'fetch ' + U('/assets/main-AbCd1234.js')).length, 1, 'cache-first: una sola fetch');
  // Rete che fallisce su un asset non in cache: errore propagato, nessuna voce in cache.
  const down = makeSw('v1', undefined, async () => { throw new TypeError('network'); });
  await assert.rejects(async () => down.fire({ url: U('/assets/main-AbCd1234.js') }));
  assert.equal(down.stores.get('amv-assets-v1')?.size ?? 0, 0);
  // Risposte non 'basic' (opaque/cors): mai in cache.
  const opaque = makeSw('v1', undefined, async () => ({ ok: true, status: 200, type: 'cors', clone() { return this; } }));
  await opaque.fire({ url: U('/assets/main-AbCd1234.js') });
  assert.equal(opaque.stores.get('amv-assets-v1')?.size ?? 0, 0, 'non basic non in cache');
  // Navigation preload: se c'è, la pagina arriva dal preload (nessuna seconda fetch) ed è intatta.
  const pre = makeSw('v1');
  let preR: any;
  pre.handlers.fetch({ request: { method: 'GET', mode: 'navigate', url: U('/en/x'), headers: { has: () => false } }, preloadResponse: Promise.resolve({ status: 404 }), respondWith: (x: Promise<any>) => (preR = x), waitUntil() {} });
  assert.equal((await preR).status, 404);
  assert.ok(!pre.calls.some((c) => c.startsWith('fetch ')), 'preload: nessuna fetch extra');

  // Eviction
  for (let i = 0; i < CACHE_MAX + 5; i++) await sw.fire({ url: U(`/assets/c${i}-AbCd1234.js`) });
  const keys = [...sw.stores.get('amv-assets-v1')!.keys()];
  assert.equal(keys.length, CACHE_MAX);
  assert.ok(!keys.includes(U('/assets/index-AbCd1234.js')) && !keys.includes(U('/assets/f-AbCd1234.woff2')), 'oldest evicted');

  // Navigazioni: passano intatte (404 incluso), offline -> pagina sintetica
  const nav404 = makeSw('v1', undefined, async () => ({ status: 404, ok: false }));
  assert.equal((await nav404.fire({ url: U('/en/nope'), mode: 'navigate' })).status, 404);
  assert.equal(nav404.stores.size, 0, 'no HTML cached');
  const off = makeSw('v1', undefined, async () => { throw new TypeError('offline'); });
  for (const [path, lang, text] of [['/it/roadmap', 'it', 'Sei offline'], ['/fr/x?a=1&b=2', 'fr', 'Vous êtes hors ligne'], ['/es', 'es', 'Sin conexión'], ['/de/x', 'de', 'Du bist offline'], ['/ja/naruto', 'ja', 'オフラインです'], ['/jp/x', 'en', "You're offline"], ['/', 'en', "You're offline"]] as const) {
    const r = await off.fire({ url: U(path), mode: 'navigate' });
    const html = await r.text();
    assert.equal(r.status, 503);
    assert.equal(r.headers.get('Cache-Control'), 'no-store');
    assert.match(r.headers.get('Content-Type')!, /^text\/html; charset=utf-8$/);
    const csp = r.headers.get('Content-Security-Policy')!;
    assert.equal(csp, offlineCsp());
    assert.ok(!csp.includes('unsafe-inline'));
    assert.ok(html.includes(`lang="${lang}"`) && html.includes(text), path);
    assert.ok(!/<script|\son\w+=/i.test(html), 'no script/handlers');
    assert.ok(html.includes(`href="${path.replace(/&/g, '&amp;')}"`), 'retry link');
  }
  // `//host`: il link "riprova" resta sullo stesso sito (mai protocol-relative).
  const evil = await (await off.fire({ url: U('//evil.example/x'), mode: 'navigate' })).text();
  assert.ok(evil.includes('href="/evil.example/x"') && !evil.includes('href="//'), 'retry link same-origin');
  assert.equal(off.stores.size, 0);
  // "$&", "$'" nell'URL: testo letterale nel link "riprova", la pagina resta intatta.
  const dollar = await (await off.fire({ url: U("/it/a$'b?x=$&"), mode: 'navigate' })).text();
  assert.ok(dollar.includes(`href="/it/a$'b?x=$&amp;"`) && (dollar.match(/<style>/g) ?? []).length === 1, 'replace literal');
  // CSP della pagina offline: niente unsafe-inline, base/form/frame bloccati; nosniff.
  const offR = await off.fire({ url: U('/en'), mode: 'navigate' });
  assert.match(offlineCsp(), /^default-src 'none'; style-src 'sha256-[A-Za-z0-9+/=]+'; base-uri 'none'; form-action 'none'; frame-ancestors 'self'$/);
  assert.equal(offR.headers.get('X-Content-Type-Options'), 'nosniff');

  // Cache non fatale: scrittura o apertura che falliscono non bloccano l'asset (arriva dalla rete).
  for (const mode of ['put', 'open'] as const) {
    const b = makeSw('v1', undefined, undefined, mode);
    const r = await b.fire({ url: U('/assets/index-AbCd1234.js') });
    assert.equal(r?.status, 200, `cache ${mode} fallita: asset servito`);
  }
  // Risposte reindirizzate o non 200 non vanno in cache.
  const redir = makeSw('v1', undefined, async () => ({ ok: true, status: 200, type: 'basic', redirected: true, clone() { return this; } }));
  await redir.fire({ url: U('/assets/index-AbCd1234.js') });
  assert.equal(redir.stores.get('amv-assets-v1')?.size ?? 0, 0, 'redirected non in cache');
  const miss = makeSw('v1', undefined, async () => ({ ok: false, status: 404, type: 'basic', clone() { return this; } }));
  assert.equal((await miss.fire({ url: U('/assets/old-AbCd1234.js') })).status, 404);
  assert.equal(miss.stores.get('amv-assets-v1')?.size ?? 0, 0, '404 non in cache');

  // Activate: elimina le altre amv-*, tiene le non-amv, claim
  const act = makeSw('v2');
  for (const n of ['amv-assets-v1', 'amv-assets-v2', 'amv-old', 'other']) await (await act.stores.set(n, new Map()), 0);
  let waited: Promise<any> | undefined;
  act.handlers.activate({ waitUntil: (p: Promise<any>) => (waited = p) });
  await waited;
  assert.deepEqual([...act.stores.keys()].sort(), ['amv-assets-v2', 'other']);
  assert.ok(act.calls.includes('claim'));
  assert.ok(act.calls.indexOf('preload') >= 0 && act.calls.indexOf('preload') < act.calls.indexOf('claim'), 'navigation preload abilitato');
  act.handlers.install({});
  assert.ok(act.calls.includes('skipWaiting'));

  // Kill-switch
  const kill = makeSw('x', killSource());
  for (const n of ['amv-assets-v1', 'other']) kill.stores.set(n, new Map());
  assert.equal(kill.handlers.fetch, undefined, 'kill sw has no fetch handler');
  kill.handlers.activate({ waitUntil: (p: Promise<any>) => (waited = p) });
  await waited;
  assert.deepEqual([...kill.stores.keys()], ['other']);
  assert.ok(kill.calls.includes('unregister'));
  console.log('✓ test-sw: tutti i controlli superati');
}
void main();
