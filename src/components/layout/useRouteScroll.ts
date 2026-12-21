import { useEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { useIsomorphicLayoutEffect } from '@/lib/useHydrated';

/**
 * Scroll alla navigazione SPA. La pagina non scorre nella window ma in `#app-scroll` (o in `<main>` sulla mappa,
 * dove `#app-scroll` è `display: contents`), e quel contenitore resta montato fra una rotta e l'altra: senza questo
 * hook la nuova pagina si apriva alla stessa altezza della precedente (su telefono, in fondo) e i link con ancora
 * (`/timeline#event-…`) non portavano all'evento.
 *
 *  - Cambia il percorso: in cima, oppure sull'elemento dell'ancora se l'URL ne ha una.
 *  - Indietro/Avanti (POP): dove quella voce della cronologia era stata lasciata. La posizione è ancorata al link
 *    che stava in cima (non ai soli pixel): nelle liste `content-visibility` le card non ancora disegnate hanno
 *    un'altezza stimata, quindi al ritorno lo stesso `scrollTop` cadrebbe su un'altra card.
 *  - Cambia solo l'ancora: sull'elemento, se esiste.
 *  - Cambia solo la query (schede `?character=…`, filtri): nessuno scroll.
 *  - Primo render (pre-render + idratazione): niente, l'ancora dell'HTML la gestisce già il browser.
 * L'utente che scorre, tocca o usa la tastiera durante il riallineamento ha sempre la precedenza.
 */
interface Saved {
  top: number;
  href?: string;
  /** Indice fra i link con lo stesso `href` (una card e i suoi chip possono puntare alla stessa pagina). */
  index?: number;
  /** Distanza del link dal bordo superiore dell'area di scroll. */
  offset?: number;
}

const positions = new Map<string, Saved>();
const MAX_POSITIONS = 100;
/** Fotogrammi (~0,5 s) per attendere contenuto pigro (chunk della rotta, `content-visibility`) prima di arrendersi. */
const MAX_FRAMES = 30;
const USER_INPUT = ['wheel', 'touchstart', 'keydown', 'pointerdown'] as const;

function scroller(): HTMLElement | null {
  const app = document.getElementById('app-scroll');
  if (app && getComputedStyle(app).display !== 'contents') return app;
  return document.getElementById('main-content');
}

function linksTo(root: HTMLElement, href: string): HTMLAnchorElement[] {
  return [...root.querySelectorAll<HTMLAnchorElement>('a[href]')].filter((a) => a.getAttribute('href') === href);
}

/** Posizione corrente + il link visibile più in alto, al centro dell'area di scroll. */
function capture(el: HTMLElement): Saved {
  const box = el.getBoundingClientRect();
  const saved: Saved = { top: el.scrollTop };
  if (el.scrollTop === 0) return saved;
  for (const dy of [8, 48, 96]) {
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + dy);
    if (!hit || !el.contains(hit)) continue;
    const link = hit.closest<HTMLAnchorElement>('a[href]') ?? hit.closest('li, article')?.querySelector<HTMLAnchorElement>('a[href]');
    const href = link?.getAttribute('href');
    if (!link || !href) continue;
    return { ...saved, href, index: linksTo(el, href).indexOf(link), offset: link.getBoundingClientRect().top - box.top };
  }
  return saved;
}

function hashTarget(hash: string): HTMLElement | null {
  if (hash.length < 2) return null;
  let id = hash.slice(1);
  try {
    id = decodeURIComponent(id);
  } catch {
    /* ancora non codificata: si usa così com'è */
  }
  return document.getElementById(id);
}

export function useRouteScroll() {
  const location = useLocation();
  const navType = useNavigationType();
  const prev = useRef<{ pathname: string; hash: string } | null>(null);
  const keyRef = useRef(location.key);

  // Clic su un link alla pagina CORRENTE senza ancora («Home» o il logo sulla home, anche da `#multiverse`): come per
  // un link normale del browser si torna in cima. Solo i clic veri: le riscritture della query fatte dal codice
  // (`ModalDeepLink`, `replace`) non spostano mai la pagina. In fase di CATTURA: il router aggiorna `location` in
  // modo sincrono nel suo gestore del clic, e dopo un link verso un'altra pagina sembrerebbe «la pagina corrente».
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || url.hash) return;
      if (url.pathname !== window.location.pathname || url.search !== window.location.search) return;
      const el = scroller();
      if (el) el.scrollTop = 0;
    };
    document.addEventListener('click', onClick, { capture: true });
    return () => document.removeEventListener('click', onClick, { capture: true });
  }, []);

  // Memorizza la posizione della voce corrente mentre l'utente scorre (gli eventi di scroll non risalgono: capture),
  // al massimo una volta per fotogramma.
  useEffect(() => {
    let raf = 0;
    const onScroll = (e: Event) => {
      const el = scroller();
      if (!el || e.target !== el || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const now = scroller();
        if (!now) return;
        positions.delete(keyRef.current);
        positions.set(keyRef.current, capture(now));
        if (positions.size > MAX_POSITIONS) positions.delete(positions.keys().next().value as string);
      });
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const before = prev.current;
    prev.current = { pathname: location.pathname, hash: location.hash };
    keyRef.current = location.key;
    if (!before) return;
    const pathChanged = before.pathname !== location.pathname;
    if (!pathChanged && before.hash === location.hash) return;
    const el = scroller();
    if (!el) return;
    const saved = navType === 'POP' ? positions.get(location.key) : undefined;

    // 'done' = posizione raggiunta; 'adjust' = riallineare finché due fotogrammi coincidono (le card sopra vengono
    // misurate mentre arrivano in vista); 'wait' = contenuto non ancora pronto (chunk, card pigre).
    const apply = (): 'done' | 'adjust' | 'wait' => {
      if (saved) {
        const link = saved.href ? linksTo(el, saved.href)[saved.index ?? 0] : undefined;
        if (link && saved.offset !== undefined) {
          el.scrollTop += link.getBoundingClientRect().top - el.getBoundingClientRect().top - saved.offset;
          return 'adjust';
        }
        el.scrollTop = saved.top;
        return el.scrollTop >= saved.top - 1 ? 'done' : 'wait';
      }
      const target = hashTarget(location.hash);
      if (target) {
        target.scrollIntoView({ block: 'start' });
        return 'adjust';
      }
      if (pathChanged) el.scrollTop = 0;
      return location.hash ? 'wait' : 'done';
    };

    let frame = 0;
    let raf = 0;
    let steady = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      for (const type of USER_INPUT) window.removeEventListener(type, stop, true);
    };
    const tick = () => {
      const top = el.scrollTop;
      const state = apply();
      steady = state === 'adjust' && Math.abs(el.scrollTop - top) < 1 ? steady + 1 : 0;
      if (state === 'done' || steady >= 2 || ++frame >= MAX_FRAMES) return stop();
      raf = requestAnimationFrame(tick);
    };
    for (const type of USER_INPUT) window.addEventListener(type, stop, { capture: true, passive: true });
    tick();
    return stop;
  }, [location.key]);
}
