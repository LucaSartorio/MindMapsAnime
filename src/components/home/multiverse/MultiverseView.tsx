import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { LABEL_GAP, layoutMultiverse, type LayoutNode, type MultiverseLayout } from '@/lib/multiverseLayout';
import { worldAccentVars } from '@/lib/worldAccents';
import { cn } from '@/lib/cn';
import { mapPath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { getInitials, resolveWorldLogoSize, resolveWorldLogoThumb } from '@/utils/entityImage';
import type { AnimeWorld } from '@/types';
import { LOGO_LEGIBILITY } from '../homeStyle';
import {
  MV_CANVAS,
  MV_CANVAS_STYLE,
  MV_GRID,
  MV_LEFT,
  MV_PANEL,
  MV_TOOLBAR,
  MV_TOOLBAR_BUTTONS,
  MV_TOOLBAR_FILTER,
  MV_TOOLBAR_ROW,
  MV_TOOLBAR_SEARCH,
  MultiverseLegend,
} from './shared';

/**
 * Vista interattiva del Multiverso (chunk lazy, mai nel bundle critico della home). SVG + React, nessun motore
 * fisico: layout statico a orbite da `layoutMultiverse` (calcolato una volta), zoom/pan via `viewBox`
 * (centro + fattore), animazioni brevi con rAF (disattivate con `prefers-reduced-motion`). Nessuna rotazione continua,
 * nessun fullscreen. I nodi sono `role="button"` focalizzabili; l'alternativa testuale vive nella shell.
 */

const MIN_K = 1;
const MAX_K = 4;
const SEARCH_ZOOM = 2;
const TWEEN_MS = 180;
const KEY_PAN = 48;
const DRAG_THRESHOLD = 5;

const WORLDS_BY_ID = new Map(animeWorlds.map((w) => [w.id, w]));
const AVAILABLE_IDS = animeWorlds.filter((w) => w.status === 'available').map((w) => w.id);
/** Mondo mostrato in anteprima all'apertura (lo stesso della Hero), solo se esiste ed è disponibile. */
const INITIAL_ID = AVAILABLE_IDS.includes(homeData.heroWorldId) ? homeData.heroWorldId : null;
/** Zoom da cui compaiono tutte le etichette. */
const LABELS_ZOOM = 1.6;

type Filter = 'all' | 'available' | 'soon';
const FILTERS: Filter[] = ['all', 'available', 'soon'];

/** Stelle: poche decine di punti, generate con un PRNG a seme fisso (identiche a ogni render), livello statico. */
const STARS = (() => {
  let a = 0x4d56;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: 64 }, () => ({
    x: Math.round(rnd() * 1000) / 10,
    y: Math.round(rnd() * 1000) / 10,
    r: Math.round((0.5 + rnd() * 0.9) * 10) / 10,
    o: Math.round((0.25 + rnd() * 0.55) * 100) / 100,
  }));
})();

interface View {
  k: number;
  cx: number;
  cy: number;
}
const HOME_VIEW: View = { k: 1, cx: 0, cy: 0 };

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/**
 * Ricerca dei nodi: solo sui titoli (lingua corrente + inglese, così "one piece" funziona ovunque), mai su
 * descrizioni o tag: qui si cerca un mondo per nome, non un tema. Esatto > inizio di parola > contenuto; a parità,
 * ordine alfabetico del titolo mostrato (stabile e prevedibile per Invio).
 */
function matchWorlds(query: string, locale: Parameters<typeof getLocalizedText>[1]): string[] {
  const q = query.toLocaleLowerCase();
  const scored: { id: string; score: number; title: string }[] = [];
  for (const w of animeWorlds) {
    const title = getLocalizedText(w.title, locale);
    let score = 0;
    for (const raw of [title, getLocalizedText(w.title, 'en')]) {
      const text = raw.toLocaleLowerCase();
      if (text === q) score = Math.max(score, 3);
      else if (text.split(/[\s:·\-]+/).some((tok) => tok.startsWith(q))) score = Math.max(score, 2);
      else if (text.includes(q)) score = Math.max(score, 1);
    }
    if (score) scored.push({ id: w.id, score, title });
  }
  return scored.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title, locale)).map((r) => r.id);
}

const reducedMotion = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';
const ICON_BTN = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-fg-strong hover:border-interactive ${FOCUS}`;

const ICON_PROPS = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  className: 'h-5 w-5',
} as const;

/** Colori delle orbite sul riquadro scuro (variabili dei token nello scope `theme-dark`, via `style`: niente classi nuove). */
const S_RING = { stroke: 'rgb(var(--c-interactive) / 0.5)' };
const S_RING_SOON = { stroke: 'rgb(var(--c-interactive) / 0.34)' };
const S_INNER = { stroke: 'rgb(var(--c-interactive) / 0.2)' };
const S_SPOKE = { stroke: 'rgb(var(--c-interactive) / 0.4)' };

/** Simbolo AniMapVerse (stesse geometrie del logo in `TopNav`), alone morbido e scritta, colori dai token. */
function CenterMark({ r, centerR }: { r: number; centerR: number }) {
  const { t } = useTranslation();
  const s = (r * 2) / 40;
  return (
    <g>
      <circle r={centerR * 2.1} fill="url(#mv-glow)" aria-hidden />
      <g role="img" aria-label={t('app.title')} transform={`translate(${-r} ${-r - 6}) scale(${s})`} className="text-interactive">
        <circle cx="20" cy="20" r="12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="22 4 35 5" />
        <ellipse cx="20" cy="20" rx="19" ry="7.5" transform="rotate(-35 20 20)" fill="none" className="stroke-brand" strokeWidth="1.5" />
        <ellipse cx="20" cy="20" rx="19" ry="7.5" transform="rotate(35 20 20)" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".55" />
        <path d="m15 26 5-13 5 13m-8.3-4.5h6.6" fill="none" className="stroke-fg-strong" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="34" cy="10" r="2.3" className="fill-brand" />
      </g>
      <text y={r + 16} textAnchor="middle" fontSize={9} letterSpacing={1.6} aria-hidden className="fill-brand font-sans font-bold">
        {t('app.title').toUpperCase()}
      </text>
    </g>
  );
}

type NodeInfo = { node: LayoutNode; name: string };

interface NodeProps {
  node: LayoutNode;
  name: string;
  ariaLabel: string;
  initials: string;
  logo: { src: string; w: number; h: number; scale: number } | null;
  accent: ReturnType<typeof worldAccentVars>;
  selected: boolean;
  dimmed: boolean;
  matched: boolean;
  keyboardFocus: boolean;
  /** `keyboard`: attivato con Invio/Spazio (il focus passa al titolo dell'anteprima), non con mouse o touch. */
  onActivate: (id: string, keyboard: boolean) => void;
  onHover: (id: string | null) => void;
  onFocusNode: (id: string | null, visible: boolean) => void;
}

const LOCK_PATH = 'M7 11V8a5 5 0 0 1 10 0v3';

const Node = memo(function Node({
  node,
  ariaLabel,
  initials,
  logo,
  accent,
  selected,
  dimmed,
  matched,
  keyboardFocus,
  onActivate,
  onHover,
  onFocusNode,
}: NodeProps) {
  const { id, x, y, r, locked } = node;
  const onKeyDown = (e: ReactKeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();
      onActivate(id, true);
    }
  };
  return (
    <g
      data-world-accent
      data-mv-node={id}
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-pressed={selected}
      transform={`translate(${x} ${y})`}
      style={accent}
      // `theme-dark`: l'accento del mondo usa sempre la serie scura sul riquadro scuro, in entrambi i temi.
      className={cn('theme-dark cursor-pointer outline-none transition-opacity duration-150 motion-reduce:transition-none', dimmed && 'opacity-30')}
      onClick={() => onActivate(id, false)}
      onKeyDown={onKeyDown}
      onPointerEnter={() => onHover(id)}
      onPointerLeave={() => onHover(null)}
      onFocus={(e) => onFocusNode(id, e.currentTarget.matches(':focus-visible'))}
      onBlur={() => onFocusNode(null, false)}
    >
      {keyboardFocus && <circle r={r + 7} fill="none" className="stroke-focus" strokeWidth={3} />}
      {selected && <circle r={r + 5} fill="none" className="stroke-interactive" strokeWidth={2.5} />}
      {matched && !selected && <circle r={r + 5} fill="none" className="stroke-interactive" strokeWidth={2} strokeDasharray="3 3" />}
      <circle
        r={r}
        className={cn('fill-page', locked ? 'stroke-fg' : 'stroke-wa-ui')}
        strokeWidth={locked ? 1.2 : 2.6}
        strokeDasharray={locked ? '3 3' : undefined}
        opacity={locked ? 0.7 : 1}
      />
      {locked ? (
        // Lucchetto: il blocco è anche nel nome accessibile e nel testo dell'anteprima, mai solo grafico.
        <g transform={`scale(${r / 13}) translate(-12 -12)`} aria-hidden fill="none" className="stroke-fg" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.85}>
          <path d={LOCK_PATH} />
          <rect x="5" y="11" width="14" height="10" rx="2" />
        </g>
      ) : logo ? (
        <g transform={logo.scale !== 1 ? `scale(${logo.scale})` : undefined}>
          <image
            href={logo.src}
            x={-logo.w / 2}
            y={-logo.h / 2}
            width={logo.w}
            height={logo.h}
            preserveAspectRatio="xMidYMid meet"
            style={LOGO_LEGIBILITY}
          />
        </g>
      ) : (
        <text textAnchor="middle" dominantBaseline="central" fontSize={r * 0.8} className="fill-wa-text font-sans font-bold" aria-hidden>
          {initials}
        </text>
      )}
    </g>
  );
});

/** Pillola dell'etichetta: posizione relativa al nodo in pixel di schermo (il gruppo è scalato di 1/scala). */
function Pill({ node, text, scale, dim, strong }: { node: LayoutNode; text: string; scale: number; dim: boolean; strong: boolean }) {
  const { w, h, anchor } = node.label;
  const rs = node.r * scale + LABEL_GAP;
  const x = anchor === 'right' ? rs : anchor === 'left' ? -rs - w : -w / 2;
  const y = anchor === 'below' ? rs : anchor === 'above' ? -rs - h : -h / 2;
  return (
    <g transform={`translate(${node.x} ${node.y}) scale(${1 / scale})`} opacity={dim ? 0.3 : 1}>
      <rect x={x} y={y} width={w} height={h} rx={h / 2} fill="rgb(6 13 24 / 0.88)" stroke={strong ? 'rgb(226 232 240 / 0.5)' : 'rgb(148 163 184 / 0.3)'} strokeWidth={1} />
      <text
        x={x + w / 2}
        y={y + h / 2}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={12}
        className="font-sans font-semibold"
        fill={node.locked ? 'rgb(203 213 225)' : 'rgb(248 250 252)'}
      >
        {text}
      </text>
    </g>
  );
}

const LOCK_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-3.5 w-3.5">
    <path d={LOCK_PATH} />
    <rect x="5" y="11" width="14" height="10" rx="2" />
  </svg>
);

// memo: l'anteprima non si ridisegna a ogni frame di pan/zoom.
const Preview = memo(function Preview({ world, headingRef }: { world: AnimeWorld; headingRef: RefObject<HTMLHeadingElement> }) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const locale = useLocaleStore((s) => s.locale);
  const locked = world.status !== 'available';
  const art = locked ? undefined : homeData.art[world.id];
  const logo = resolveWorldLogoThumb(world.slug);
  const size = resolveWorldLogoSize(world.slug);
  const title = getLocalizedText(world.title, locale);
  const counts = locked ? undefined : homeData.counts[world.id];
  const hasMap = !locked && (counts?.maps ?? 0) > 0;
  const chips = counts
    ? [
        t('home.cardMaps', { n: counts.maps }),
        t('home.cardCharacters', { n: counts.characters }),
        t('home.cardLocations', { n: counts.locations }),
      ]
    : [];
  return (
    <div data-world-accent style={worldAccentVars(world.slug)} className="flex flex-col gap-3">
      <div style={{ aspectRatio: '16 / 9' }} className="theme-dark relative w-full overflow-hidden rounded-lg border border-line bg-page">
        {art ? (
          <img
            src={art.card480}
            srcSet={`${art.card480} 480w, ${art.card960} 960w`}
            sizes="(min-width: 1024px) 312px, calc(100vw - 4rem)"
            width={480}
            height={270}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center border-t-4 border-wa-ui">
            {locked ? (
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-10 w-10 text-fg">
                <path d={LOCK_PATH} />
                <rect x="5" y="11" width="14" height="10" rx="2" />
              </svg>
            ) : logo ? (
              <img
                src={logo}
                alt=""
                width={size?.width}
                height={size?.height}
                decoding="async"
                style={LOGO_LEGIBILITY}
                className="h-auto max-h-16 w-auto max-w-[70%] object-contain"
              />
            ) : (
              <span aria-hidden className="font-sans text-3xl font-bold text-wa-text">
                {getInitials(title)}
              </span>
            )}
          </div>
        )}
      </div>
      <div>
        {locked ? (
          <p className="inline-flex w-fit items-center gap-1.5 rounded border border-line px-2 py-0.5 font-mono text-xs uppercase tracking-[0.08em] text-fg-strong">
            {LOCK_ICON}
            {t('home.comingSoon')}
          </p>
        ) : (
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-interactive">
            {t('home.multiverseAvailableWorld')}
            {world.subtitle ? ` / ${getLocalizedText(world.subtitle, locale)}` : ''}
          </p>
        )}
        <h3 ref={headingRef} tabIndex={-1} className={`mt-1 font-sans text-xl font-bold leading-tight text-fg-strong outline-none ${FOCUS}`}>
          {title}
        </h3>
      </div>
      <p className="text-sm text-fg line-clamp-4">{locked ? t('home.multiverseLockedText') : getLocalizedText(world.description, locale)}</p>
      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <li key={c} className="rounded-full border border-line px-2.5 py-1 text-xs text-fg-strong">
              {c}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <Link
          to={worldPath(lang, world)}
          className={`inline-flex min-h-11 items-center rounded-lg bg-interactive px-4 text-sm font-semibold text-on-interactive hover:opacity-90 ${FOCUS}`}
        >
          {locked ? t('home.multiverseLockedCta') : t('home.cardOpen')} <span aria-hidden className="ml-1">→</span>
        </Link>
        {hasMap && (
          <Link
            to={mapPath(lang, world)}
            className={`inline-flex min-h-11 items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-fg-strong hover:border-interactive ${FOCUS}`}
          >
            {t('home.cardMap')}
            <span className="sr-only"> — {title}</span>
          </Link>
        )}
      </div>
    </div>
  );
});

export function MultiverseView() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const regionRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [view, setViewState] = useState<View>(HOME_VIEW);
  const viewRef = useRef<View>(HOME_VIEW);
  // Dimensione del riquadro in pixel: il layout è calcolato su questa misura (ellissi che riempiono lo spazio).
  const [size, setSize] = useState({ w: 896, h: 560 });
  const sizeRef = useRef({ w: 896, h: 560, px: 1, cw: 896, ch: 560 });
  // Con l'anteprima iniziale (mondo della Hero) senza focus, senza centratura/zoom e senza annuncio.
  const [selectedId, setSelectedId] = useState<string | null>(INITIAL_ID);
  const [userPicked, setUserPicked] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState('');
  const tweenRef = useRef(0);
  const movedRef = useRef(false);

  const layout: MultiverseLayout = useMemo(
    () =>
      layoutMultiverse(
        animeWorlds.map((w) => ({ id: w.id, locked: w.status !== 'available', label: getLocalizedText(w.title, locale) })),
        { width: size.w, height: size.h },
      ),
    [size, locale],
  );
  const nodesById = useMemo(() => new Map(layout.nodes.map((n) => [n.id, n])), [layout]);
  const nodesRef = useRef(nodesById);
  nodesRef.current = nodesById;
  const px = Math.min(size.w / layout.width, size.h / layout.height);
  sizeRef.current = { w: size.w, h: size.h, px, cw: layout.width, ch: layout.height };

  const clampView = useCallback((v: View): View => {
    const k = clamp(v.k, MIN_K, MAX_K);
    const { cw, ch } = sizeRef.current;
    const mx = cw / 2 - cw / 2 / k; // la finestra visibile resta dentro il contenuto
    const my = ch / 2 - ch / 2 / k;
    return { k, cx: clamp(v.cx, -mx, mx), cy: clamp(v.cy, -my, my) };
  }, []);

  const setView = useCallback((v: View) => {
    viewRef.current = v;
    setViewState(v);
  }, []);

  /** Porta la vista a `target`: breve interpolazione (rAF) salvo `prefers-reduced-motion`. */
  const goTo = useCallback(
    (raw: View, animate = true) => {
      const target = clampView(raw);
      cancelAnimationFrame(tweenRef.current);
      const from = viewRef.current;
      if (!animate || reducedMotion()) {
        setView(target);
        return;
      }
      const start = performance.now();
      const step = (now: number) => {
        const p = clamp((now - start) / TWEEN_MS, 0, 1);
        const e = 1 - (1 - p) * (1 - p);
        setView({ k: from.k + (target.k - from.k) * e, cx: from.cx + (target.cx - from.cx) * e, cy: from.cy + (target.cy - from.cy) * e });
        if (p < 1) tweenRef.current = requestAnimationFrame(step);
      };
      tweenRef.current = requestAnimationFrame(step);
    },
    [clampView, setView],
  );

  useEffect(
    () => () => {
      cancelAnimationFrame(tweenRef.current);
      cancelAnimationFrame(pending.current.raf);
    },
    [],
  );

  // Misura del riquadro → il layout si ricalcola al ridimensionamento (conversione drag a px per unità).
  useLayoutEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      setSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Dopo un cambio di misura la vista resta dentro il nuovo contenuto.
  useEffect(() => {
    const v = viewRef.current;
    const c = clampView(v);
    if (c.cx !== v.cx || c.cy !== v.cy) setView(c);
  }, [layout, clampView, setView]);

  /** Zoom di `factor` attorno al punto del contenuto (`px`,`py`), di default il centro vista. */
  const zoomBy = useCallback(
    (factor: number, at?: { x: number; y: number }) => {
      const v = viewRef.current;
      const k = clamp(v.k * factor, MIN_K, MAX_K);
      const p = at ?? { x: v.cx, y: v.cy };
      goTo({ k, cx: p.x - ((p.x - v.cx) * v.k) / k, cy: p.y - ((p.y - v.cy) * v.k) / k }, !at);
    },
    [goTo],
  );

  /** Coordinate del contenuto sotto un punto dello schermo. */
  const toContent = (clientX: number, clientY: number) => {
    const rect = regionRef.current!.getBoundingClientRect();
    const v = viewRef.current;
    const scale = sizeRef.current.px * v.k;
    return { x: v.cx + (clientX - (rect.left + rect.width / 2)) / scale, y: v.cy + (clientY - (rect.top + rect.height / 2)) / scale };
  };

  // Rotella: zoom solo con Ctrl/⌘ (altrimenti scorre la pagina). Listener nativo non passivo per `preventDefault`.
  useEffect(() => {
    const el = regionRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomBy(Math.exp(-e.deltaY * 0.01), toContent(e.clientX, e.clientY));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoomBy]);

  // Pan con puntatore (rAF) e pinch con due puntatori.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragRef = useRef<{ x: number; y: number; id: number; active: boolean } | null>(null);
  const pending = useRef({ dx: 0, dy: 0, raf: 0 });
  const pinchDist = useRef(0);

  const flushPan = () => {
    const p = pending.current;
    p.raf = 0;
    const v = viewRef.current;
    const scale = sizeRef.current.px * v.k;
    setView(clampView({ k: v.k, cx: v.cx - p.dx / scale, cy: v.cy - p.dy / scale }));
    p.dx = 0;
    p.dy = 0;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    // Un puntatore primario arriva solo quando non ce n'è nessun altro attivo: voci rimaste (pressione rilasciata
    // fuori dall'area, mouse + touch sui dispositivi ibridi) sono residui e non devono trasformare un tocco in pinch.
    if (e.isPrimary) {
      pointers.current.clear();
      cancelAnimationFrame(pending.current.raf);
      pending.current = { dx: 0, dy: 0, raf: 0 };
      pinchDist.current = 0;
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    movedRef.current = false;
    cancelAnimationFrame(tweenRef.current);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinchDist.current = Math.hypot(a.x - b.x, a.y - b.y);
      // Durante il pinch niente pan: il trascinamento del primo dito ripartirebbe da una posizione vecchia.
      dragRef.current = null;
      cancelAnimationFrame(pending.current.raf);
      pending.current = { dx: 0, dy: 0, raf: 0 };
    } else if (pointers.current.size === 1) {
      dragRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId, active: false };
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const tracked = pointers.current.get(e.pointerId);
    if (!tracked) return;
    // Mouse rilasciato fuori dall'area (nessun pointerup qui): senza tasto premuto non si trascina.
    if (e.pointerType === 'mouse' && e.buttons === 0) return onPointerEnd(e);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchDist.current > 0 && dist > 0) {
        movedRef.current = true;
        zoomBy(dist / pinchDist.current, toContent((a.x + b.x) / 2, (a.y + b.y) / 2));
      }
      pinchDist.current = dist;
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    // Un dito su touch panoramica solo se già zoomati (a zoom 1 `touch-action: pan-y` lascia scorrere la pagina).
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      drag.active = true;
      movedRef.current = true;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* puntatore già rilasciato o non catturabile: il pan continua senza cattura */
      }
    }
    drag.x = e.clientX;
    drag.y = e.clientY;
    pending.current.dx += dx;
    pending.current.dy += dy;
    if (!pending.current.raf) pending.current.raf = requestAnimationFrame(flushPan);
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wasPinch = pointers.current.size === 2;
    pointers.current.delete(e.pointerId);
    pinchDist.current = 0;
    if (dragRef.current?.id === e.pointerId) dragRef.current = null;
    // Fine del pinch con un dito ancora giù: il pan riparte dalla sua posizione attuale, senza salti.
    if (wasPinch && pointers.current.size === 1) {
      const [[id, pt]] = [...pointers.current.entries()];
      dragRef.current = { x: pt.x, y: pt.y, id, active: false };
    }
    // Il click che segue un trascinamento non deve selezionare il nodo sotto il puntatore.
    if (movedRef.current) setTimeout(() => (movedRef.current = false), 0);
  };

  const onRegionKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const own = e.target === e.currentTarget;
    const v = viewRef.current;
    const step = KEY_PAN / v.k;
    if (e.key === '+' || e.key === '=') zoomBy(1.4);
    else if (e.key === '-' || e.key === '_') zoomBy(1 / 1.4);
    else if (e.key === '0') goTo(HOME_VIEW);
    else if (own && e.key === 'ArrowLeft') goTo({ ...v, cx: v.cx - step }, false);
    else if (own && e.key === 'ArrowRight') goTo({ ...v, cx: v.cx + step }, false);
    else if (own && e.key === 'ArrowUp') goTo({ ...v, cy: v.cy - step }, false);
    else if (own && e.key === 'ArrowDown') goTo({ ...v, cy: v.cy + step }, false);
    else return;
    e.preventDefault();
  };

  /** Il nodo è fuori (o sul bordo) della finestra visibile? Serve a riportarlo in vista alla selezione e al focus. */
  const isOffView = useCallback((node: LayoutNode) => {
    const v = viewRef.current;
    const { w: bw, h: bh, px: p } = sizeRef.current;
    const scale = p * v.k;
    return Math.abs(node.x - v.cx) * scale > (bw / 2) * 0.8 || Math.abs(node.y - v.cy) * scale > (bh / 2) * 0.8;
  }, []);

  const nameOf = useCallback((w: AnimeWorld) => getLocalizedText(w.title, locale), [locale]);

  const nodeInfo = useMemo(
    () =>
      layout.nodes.map((node) => {
        const w = WORLDS_BY_ID.get(node.id)!;
        const name = nameOf(w);
        const logoSrc = node.locked ? null : resolveWorldLogoThumb(w.slug);
        const size = resolveWorldLogoSize(w.slug);
        let logo: NodeProps['logo'] = null;
        if (logoSrc && size) {
          // Logo ≈ 85% del diametro in larghezza, dentro il cerchio (diagonale); `theme.logoScale` come nelle card.
          const ratio = size.width / size.height;
          const lw = Math.min(node.r * 1.7, node.r * 1.05 * ratio);
          logo = { src: logoSrc, w: lw, h: lw / ratio, scale: w.theme.logoScale ?? 1 };
        }
        return {
          node,
          name,
          ariaLabel: node.locked ? t('home.multiverseLockedName', { name }) : name,
          initials: getInitials(name),
          logo,
          accent: worldAccentVars(w.slug),
        };
      }),
    [layout, nameOf, t],
  );

  /** Filtro: i nodi esclusi non sono renderizzati (né focalizzabili); gli altri restano dove sono. */
  const shown = useCallback((locked: boolean) => filter === 'all' || (filter === 'soon') === locked, [filter]);
  const visibleInfo = useMemo(() => nodeInfo.filter((n) => shown(n.node.locked)), [nodeInfo, shown]);

  const trimmed = query.trim();
  const matches = useMemo(() => (trimmed ? matchWorlds(trimmed, locale).filter((id) => shown(!AVAILABLE_IDS.includes(id))) : []), [trimmed, locale, shown]);
  const matchSet = useMemo(() => new Set(matches), [matches]);

  const select = useCallback(
    (id: string | null, opts: { center?: boolean; zoom?: number } = {}) => {
      setSelectedId(id);
      setUserPicked(true);
      const w = id ? WORLDS_BY_ID.get(id) : null;
      setAnnounce(w ? t('home.multiverseSelected', { name: getLocalizedText(w.title, locale) }) : '');
      const node = id ? nodesRef.current.get(id) : null;
      if (!node) return;
      const v = viewRef.current;
      if (opts.center || isOffView(node)) {
        const k = Math.max(v.k, opts.zoom ?? 1);
        goTo({ k, cx: node.x, cy: node.y });
      }
    },
    [goTo, isOffView, locale, t],
  );

  /**
   * Selezione da tastiera (Invio/Spazio su un nodo, Invio nella ricerca, "Mondo casuale" attivato da tastiera): dopo il
   * render il focus passa al titolo dell'anteprima. Mouse e touch non spostano il focus.
   */
  // Contatore e non flag: anche Invio su un mondo già selezionato (selezione invariata) deve portare il focus.
  const [panelFocusTick, setPanelFocusTick] = useState(0);
  const requestPanelFocus = () => setPanelFocusTick((n) => n + 1);
  useEffect(() => {
    if (!panelFocusTick) return;
    const heading = headingRef.current;
    if (!heading) return;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'nearest' });
  }, [panelFocusTick]);

  const activate = useCallback(
    (id: string, keyboard: boolean) => {
      if (movedRef.current) return;
      // L'anteprima iniziale (mondo della Hero) non è una scelta dell'utente: attivarne il nodo la conferma (e da
      // tastiera porta il focus al pannello) invece di chiuderla.
      const next = selectedId === id && userPicked ? null : id;
      select(next);
      if (keyboard && next !== null) requestPanelFocus();
    },
    [select, selectedId, userPicked],
  );
  const onHover = useCallback((id: string | null) => setHoverId(id), []);
  // Focus da tastiera su un nodo fuori vista (zoom > 1): la vista lo riporta al centro, così il focus resta visibile.
  const onFocusNode = useCallback(
    (id: string | null, visible: boolean) => {
      setFocusId(id && visible ? id : null);
      const node = id && visible ? nodesRef.current.get(id) : null;
      if (node && isOffView(node)) goTo({ ...viewRef.current, cx: node.x, cy: node.y });
    },
    [goTo, isOffView],
  );

  /**
   * Chiude l'anteprima. Se il focus è nel pannello o sul pulsante "Vai all'anteprima" (che spariscono), torna sul
   * nodo che era selezionato invece di cadere su `<body>`, e la vista lo riporta al centro se è fuori (zoom > 1).
   */
  const clearSelection = () => {
    const id = selectedId;
    const active = document.activeElement;
    const keep = active instanceof HTMLInputElement || (active instanceof Element && active.hasAttribute('data-mv-node'));
    const node = id ? nodesRef.current.get(id) : null;
    if (id && node && !keep) {
      regionRef.current?.querySelector<SVGGElement>(`[data-mv-node="${id}"]`)?.focus({ preventScroll: true });
      if (isOffView(node)) goTo({ ...viewRef.current, cx: node.x, cy: node.y });
      regionRef.current?.scrollIntoView({ block: 'nearest' });
    }
    select(null);
  };

  const pickFilter = (next: Filter) => {
    setFilter(next);
    // Il cambio di filtro modifica l'insieme visibile: la regione live annuncia quanti mondi restano.
    const count = animeWorlds.filter((w) => next === 'all' || (next === 'soon') === (w.status !== 'available')).length;
    setAnnounce(t('home.multiverseSearchCount', { count }));
    // Un mondo escluso dal filtro non ha più il suo nodo: l'anteprima si svuota (senza annuncio né spostare il focus).
    const sel = selectedId ? WORLDS_BY_ID.get(selectedId) : null;
    if (sel && next !== 'all' && (next === 'soon') !== (sel.status !== 'available')) setSelectedId(null);
  };

  const random = (keyboard: boolean) => {
    const pool = AVAILABLE_IDS.filter((id) => id !== selectedId);
    if (pool.length === 0) return;
    if (filter === 'soon') setFilter('all'); // il mondo casuale è sempre un mondo disponibile: il filtro non lo nasconde
    select(pool[Math.floor(Math.random() * pool.length)], { center: true, zoom: SEARCH_ZOOM });
    if (keyboard) requestPanelFocus();
  };

  const onRootKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape') return;
    if (e.target instanceof HTMLInputElement && query) {
      setQuery('');
    } else if (selectedId) {
      clearSelection();
    } else return;
    e.stopPropagation();
  };

  const selected = selectedId ? WORLDS_BY_ID.get(selectedId) : null;
  const scale = px * view.k;
  const vw = layout.width / view.k;
  const vh = layout.height / view.k;
  // Etichette: quelle libere dal layout a zoom 1 sono sempre mostrate; le altre (collisioni) solo su hover, focus,
  // corrispondenza di ricerca o con zoom sufficiente, in un livello sopra (z-order massimo).
  const base: NodeInfo[] = [];
  const overlay: NodeInfo[] = [];
  for (const n of visibleInfo) {
    const id = n.node.id;
    // La sola selezione non forza l'etichetta (decisione owner: solo hover, focus, ricerca, zoom): la selezione
    // iniziale su mobile coprirebbe i nodi vicini; il nome è comunque nel pannello.
    const forced = id === hoverId || id === focusId || (!!trimmed && matchSet.has(id)) || view.k >= LABELS_ZOOM;
    if (forced) overlay.push(n);
    else if (n.node.label.visible) base.push(n);
  }
  const countText = trimmed ? (matches.length ? t('home.multiverseSearchCount', { count: matches.length }) : t('home.multiverseSearchNone')) : '';
  const filterText: Record<Filter, string> = { all: t('home.multiverseFilterAll'), available: t('home.multiverseAvailable'), soon: t('home.comingSoon') };

  return (
    <div className={MV_GRID} onKeyDown={onRootKeyDown}>
      <div className={MV_LEFT}>
        <div className={MV_TOOLBAR}>
          <div className={MV_TOOLBAR_ROW}>
            <div className={cn('relative', MV_TOOLBAR_SEARCH)}>
              <label htmlFor="multiverse-search" className="sr-only">
                {t('home.multiverseSearchLabel')}
              </label>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted">
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                id="multiverse-search"
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAnnounce(''); // la regione live annuncia il conteggio, non più la selezione precedente
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.nativeEvent.isComposing && matches[0]) {
                    e.preventDefault();
                    select(matches[0], { center: true, zoom: SEARCH_ZOOM });
                    requestPanelFocus();
                  }
                }}
                placeholder={t('home.multiverseSearchPlaceholder')}
                className="field h-11 w-full pl-10"
              />
            </div>
            <div role="group" aria-label={t('home.multiverseFilterLabel')} className={cn(MV_TOOLBAR_FILTER, 'flex gap-px overflow-hidden rounded-lg border border-line bg-line')}>
              {FILTERS.map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => pickFilter(f)}
                  className={cn(
                    `h-full flex-1 px-2 text-xs font-semibold leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-interactive`,
                    filter === f ? 'bg-interactive text-on-interactive' : 'bg-surface text-fg-strong hover:text-interactive',
                  )}
                >
                  {filterText[f]}
                </button>
              ))}
            </div>
          </div>
          <div className={MV_TOOLBAR_BUTTONS}>
            <button type="button" onClick={() => zoomBy(1.4)} className={ICON_BTN} aria-label={t('home.multiverseZoomIn')} title={t('home.multiverseZoomIn')}>
              <svg {...ICON_PROPS}>
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
            <button type="button" onClick={() => zoomBy(1 / 1.4)} className={ICON_BTN} aria-label={t('home.multiverseZoomOut')} title={t('home.multiverseZoomOut')}>
              <svg {...ICON_PROPS}>
                <path d="M5 12h14" />
              </svg>
            </button>
            <button type="button" onClick={() => goTo(HOME_VIEW)} className={ICON_BTN} aria-label={t('home.multiverseReset')} title={t('home.multiverseReset')}>
              <svg {...ICON_PROPS}>
                <path d="M4 4v6h6" />
                <path d="M4.6 14a8 8 0 1 0 1.4-7.6L4 10" />
              </svg>
            </button>
            <button type="button" onClick={(e) => random(e.detail === 0)} className={`inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-lg sm:w-auto border border-line bg-surface px-3 text-sm font-semibold text-fg-strong hover:border-interactive ${FOCUS}`}>
              <svg {...ICON_PROPS} className="h-4 w-4">
                <rect x="4" y="4" width="16" height="16" rx="3" />
                <circle cx="9" cy="9" r="1" fill="currentColor" />
                <circle cx="15" cy="15" r="1" fill="currentColor" />
              </svg>
              <span className="sr-only sm:not-sr-only">{t('home.multiverseRandom')}</span>
            </button>
          </div>
        </div>

        <div
          ref={regionRef}
          role="group"
          tabIndex={0}
          aria-label={t('home.multiverseCanvas')}
          onKeyDown={onRegionKeyDown}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          style={{ ...MV_CANVAS_STYLE, touchAction: view.k > 1.001 ? 'none' : 'pan-y' }}
          className={cn(MV_CANVAS, 'select-none outline-none', view.k > 1.001 ? 'cursor-grab' : '', `focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-interactive`)}
        >
          {/* Stelle: livello statico, non segue zoom/pan. */}
          <svg aria-hidden focusable="false" className="pointer-events-none absolute inset-0 h-full w-full">
            {STARS.map((st, i) => (
              <circle key={i} cx={`${st.x}%`} cy={`${st.y}%`} r={st.r} fill="#fff" opacity={st.o} />
            ))}
          </svg>
          <svg
            viewBox={`${view.cx - vw / 2} ${view.cy - vh / 2} ${vw} ${vh}`}
            className="relative h-full w-full"
            focusable="false"
          >
            <defs>
              <radialGradient id="mv-glow">
                <stop offset="0" style={{ stopColor: 'rgb(var(--c-interactive))', stopOpacity: 0.32 }} />
                <stop offset="1" style={{ stopColor: 'rgb(var(--c-interactive))', stopOpacity: 0 }} />
              </radialGradient>
            </defs>
            <g aria-hidden fill="none">
              <ellipse rx={layout.inner.rx} ry={layout.inner.ry} style={S_INNER} strokeWidth={1} vectorEffect="non-scaling-stroke" />
              {layout.rings.map((ring, i) => (
                <ellipse
                  key={i}
                  rx={ring.rx}
                  ry={ring.ry}
                  style={ring.locked ? S_RING_SOON : S_RING}
                  strokeWidth={ring.locked ? 1.1 : 1.4}
                  strokeDasharray={ring.locked ? '5 7' : undefined}
                  opacity={shown(ring.locked) ? 1 : 0.35}
                  vectorEffect="non-scaling-stroke"
                />
              ))}
              {layout.spokes.map((sp) => {
                if (!shown(false)) return null;
                const d = Math.hypot(sp.x, sp.y);
                const node = nodesById.get(sp.id)!;
                const from = layout.markR + 8;
                const to = d - node.r - 2;
                if (to <= from) return null;
                return (
                  <line
                    key={sp.id}
                    x1={(sp.x / d) * from}
                    y1={(sp.y / d) * from}
                    x2={(sp.x / d) * to}
                    y2={(sp.y / d) * to}
                    style={S_SPOKE}
                    strokeWidth={1}
                    strokeDasharray="3 5"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}
            </g>
            <CenterMark r={layout.markR} centerR={layout.centerR} />
            {visibleInfo.map((n) => (
              <Node
                key={n.node.id}
                {...n}
                selected={n.node.id === selectedId}
                dimmed={!!trimmed && !matchSet.has(n.node.id)}
                matched={!!trimmed && matchSet.has(n.node.id)}
                keyboardFocus={n.node.id === focusId}
                onActivate={activate}
                onHover={onHover}
                onFocusNode={onFocusNode}
              />
            ))}
            {/* Etichette in un livello a parte (sopra i nodi): prima quelle libere, poi quelle su richiesta. */}
            <g aria-hidden pointerEvents="none">
              {base.map((n) => (
                <Pill key={n.node.id} node={n.node} text={n.name} scale={scale} dim={!!trimmed && !matchSet.has(n.node.id)} strong={false} />
              ))}
              {overlay.map((n) => (
                <Pill key={n.node.id} node={n.node} text={n.name} scale={scale} dim={!!trimmed && !matchSet.has(n.node.id)} strong />
              ))}
            </g>
          </svg>
          {trimmed && (
            <p className="pointer-events-none absolute left-3 top-3 rounded-md border border-line bg-surface-raised px-2 py-1 text-xs font-semibold text-fg-strong">
              {countText}
            </p>
          )}
          {selected && userPicked && (
            <button
              type="button"
              onClick={() => {
                headingRef.current?.focus();
                headingRef.current?.scrollIntoView({ block: 'nearest' });
              }}
              className={`absolute bottom-3 right-3 inline-flex min-h-8 items-center rounded-md border border-line bg-surface-raised px-2.5 text-xs font-semibold text-fg-strong hover:border-interactive ${FOCUS}`}
            >
              {t('home.multiverseGoPreview')}
            </button>
          )}
        </div>
        <MultiverseLegend />
        <p role="status" aria-live="polite" className="sr-only">
          {countText || announce}
        </p>
      </div>

      <aside aria-label={t('home.multiversePreview')} className={cn(MV_PANEL, 'flex flex-col')}>
        {selected ? (
          <>
            <Preview world={selected} headingRef={headingRef} />
            <button
              type="button"
              onClick={clearSelection}
              className={`mt-4 inline-flex min-h-8 w-fit items-center text-xs font-semibold text-interactive underline underline-offset-2 ${FOCUS}`}
            >
              {t('home.multiverseClose')}
            </button>
          </>
        ) : (
          <p className="text-sm text-fg">{t('home.multiversePreviewEmpty')}</p>
        )}
      </aside>
    </div>
  );
}
