import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { ensureLocaleResources, initialLocale } from './i18n'; // inizializza i18next
import { setLocaleNow } from './store/useLocaleStore';
import { preloadRoute } from './routes/lazyPages';
import { langFromPath, worldOfPath } from './seo/paths';
import { seoLocaleFor } from './seo/config';
import { watchSystemTheme } from './lib/theme';
import type { SupportedLocale } from './types/i18n';
// Font self-hosted (privacy: nessuna richiesta a Google Fonts CDN → nessun IP
// trasmesso a terzi). I family name combaciano con tailwind.config. Solo i subset latin + latin-ext,
// CON unicode-range (latin-ext si scarica solo se la pagina ha quei caratteri): vedi scripts/font-faces.mjs.
import './styles/fonts.generated.css';
import './styles/globals.css';

/**
 * Lingua del primo render:
 *  - l'URL (`/it`, `/en`) decide la lingua dei CONTENUTI;
 *  - la preferenza salvata (o del browser) vale se è compatibile con l'URL
 *    (es. giapponese su `/en/...`, perché ja ricade sull'inglese; spagnolo su
 *    `/en/...` solo per i mondi non tradotti in spagnolo);
 *  - altrimenti si usa la lingua dell'URL, senza sovrascrivere la preferenza.
 */
function initialUiLocale(): SupportedLocale {
  const { pathname } = window.location;
  const urlLang = langFromPath(pathname);
  const preferred = initialLocale();
  if (!urlLang) return preferred;
  // Compatibilità valutata sul mondo dell'URL: lo spagnolo su `/en/bleach`
  // (mondo non tradotto) è compatibile, su `/en/naruto` (che ha `/es`) no.
  return seoLocaleFor(preferred, worldOfPath(pathname)) === urlLang ? preferred : urlLang;
}

/** Tentativi di recupero se le risorse del primo render non arrivano (ms dopo il fallimento, poi stop). */
const RECOVERY_DELAYS_MS = [3_000, 15_000, 60_000];

/**
 * Le risorse del primo render (stringhe UI, chunk e dataset della rotta) non sono arrivate, anche dopo il nuovo
 * tentativo di `ensureLocaleResources`: l'HTML pre-renderizzato resta com'è, leggibile e navigabile (i link sono
 * `<a href>` veri, ogni pagina riparte da capo). Si idrata appena tutto arriva: tentativi a 3 s, 15 s e 60 s, più uno a
 * ogni ritorno della rete (`online`, anche dopo l'ultimo tentativo programmato). Nessun ciclo: un tentativo alla volta,
 * i ritardi finiscono. Il DOM non viene toccato prima, quindi l'idratazione tardiva coincide con l'HTML.
 */
function startWhenReady(load: () => Promise<unknown>, start: () => void) {
  let done = false;
  let busy = false;
  let next = 0;
  const onOnline = () => attempt(false);
  function attempt(scheduled: boolean) {
    if (done) return;
    if (busy) {
      // Un tentativo (da `online`) è già in corso: quello programmato passa al ritardo successivo.
      if (scheduled) schedule();
      return;
    }
    busy = true;
    load().then(
      () => {
        done = true;
        window.removeEventListener('online', onOnline);
        start();
      },
      () => {
        busy = false;
        if (scheduled) schedule();
      },
    );
  }
  function schedule() {
    if (next < RECOVERY_DELAYS_MS.length) setTimeout(() => attempt(true), RECOVERY_DELAYS_MS[next++]);
  }
  window.addEventListener('online', onOnline);
  schedule();
}

async function boot() {
  const locale = initialUiLocale();
  watchSystemTheme();
  // Risorse lingua + chunk/dataset della rotta PRIMA del primo render: così il
  // primo render client coincide con l'HTML pre-renderizzato (idratazione).
  const load = () =>
    Promise.all([
      ensureLocaleResources(locale),
      preloadRoute(window.location.pathname, locale).then((ok) => {
        if (!ok) throw new Error('route resources unavailable');
      }),
    ]);
  const ready = await load().then(
    () => true,
    () => false,
  );

  const container = document.getElementById('root')!;
  const start = () => mount(container, locale);
  // Senza stringhe UI il render mostrerebbe le chiavi, senza la rotta un fallback di Suspense: si tiene l'HTML
  // pre-renderizzato. Una pagina NON pre-renderizzata (solo `npm run dev`, dove i chunk sono locali) non ha
  // alternative e parte comunque.
  if (!ready && container.firstElementChild) startWhenReady(load, start);
  else start();
}

function mount(container: HTMLElement, locale: SupportedLocale) {
  setLocaleNow(locale);
  const app = (
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
  if (container.firstElementChild) {
    // Pagina pre-renderizzata: idratiamo invece di ricreare il DOM. Un
    // eventuale mismatch (es. lingua UI diversa da quella dell'URL) è
    // recuperabile: React ri-renderizza lato client senza rompere nulla.
    ReactDOM.hydrateRoot(container, app, {
      onRecoverableError: (err) => {
        if (import.meta.env.DEV) console.warn('[hydrate]', err);
      },
    });
  } else {
    ReactDOM.createRoot(container).render(app);
  }
}

// Service worker prudente (M8-B, docs/ARCHITECTURE.md): solo produzione, dopo `load`, errori ignorati.
if (import.meta.env.PROD && import.meta.env.VITE_SW_KILL !== '1' && 'serviceWorker' in navigator) {
  const registerSw = () => void navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
  if (document.readyState === 'complete') registerSw();
  else window.addEventListener('load', registerSw, { once: true });
}

void boot();
