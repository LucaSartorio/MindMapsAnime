import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUiStore, useWorldStore } from '@/store';
import { useReportStore } from '@/store/useReportStore';
import { useCookieConsent } from '@/store/useCookieConsent';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getAbilityTerm, getFactionsTerm } from '@/lib/worldConfig';
import { cn } from '@/lib/cn';
import { lazyWithPreload } from '@/lib/lazyWithPreload';
import type { SeoLocale } from '@/seo/config';
import { WorldSwitcher } from '@/components/layout/WorldSwitcher';
import { WorldTabs, type WorldTab } from '@/components/layout/WorldTabs';
import { WorldSectionBar } from '@/components/layout/WorldSectionBar';
import { BrandBracket, BrandMarkShapes } from '@/components/layout/BrandMark';
import { ThemeSwitcher } from '@/components/theme/ThemeSwitcher';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { useSeoLang } from '@/seo/useSeoLang';
import { HOME_DISCOVER_ID, HOME_MULTIVERSE_ID, HOME_WORLDS_ID, categoryPath, homeDiscoverPath, homeMultiversePath, homePath, homeWorldsPath, isInfoHubPage, langFromPath, mapPath, parseSeoPath, staticPagePath, worldPath } from '@/seo/paths';
import { worldHasCategory } from '@/seo/categories';

/** Evento con cui altri componenti (bottom bar mobile) chiedono l'apertura della ricerca dell'header. */
export const OPEN_SEARCH_EVENT = 'animapverse:open-search';

/** Ricerca (UI + motore + indice): chunk lazy, mai nel JS critico; l'indice si scarica all'apertura. */
const GlobalSearchDropdown = lazyWithPreload(() =>
  import('@/components/search/GlobalSearchDropdown').then((m) => m.GlobalSearchDropdown),
);
function prefetchSearch(lang: SeoLocale) {
  GlobalSearchDropdown.preload().catch(() => undefined);
  import('@/components/search/searchIndexClient').then((m) => m.prefetchSearchIndex(lang), () => undefined);
}

/** My Universe (M7-B): pannello laterale lazy, caricato solo al clic (hover/focus sull'icona lo anticipano). */
const MyUniverseDrawer = lazyWithPreload(() =>
  import('@/components/myuniverse/MyUniverseDrawer').then((m) => m.MyUniverseDrawer),
);
const prefetchUniverse = () => {
  MyUniverseDrawer.preload().catch(() => undefined);
};

type ParsedPath = ReturnType<typeof parseSeoPath>;

/**
 * Tab attiva derivata dalla ROUTE (non dal prefisso dell'URL): la landing
 * accende Panoramica, `/map` Mappa, un indice e tutte le sue schede la tab
 * della categoria (`/characters/*` → Personaggi). Le regioni sono luoghi; la
 * timeline non ha una tab propria.
 */
export function activeWorldTabKey(parsed: ParsedPath): string | null {
  switch (parsed.kind) {
    case 'world':
      return 'overview';
    case 'map':
      return 'map';
    case 'category':
    case 'entity':
      return parsed.category === 'regions' ? 'locations' : parsed.category;
    default:
      return null;
  }
}

const iconClass =
  'inline-flex h-9 w-9 items-center justify-center rounded-[11px] border border-line bg-surface text-fg-muted transition hover:border-interactive/60 hover:text-fg-strong';

/**
 * Header a 3 zone — Logo → Selettore anime → Divisore → Sezioni → Utility:
 *  - SINISTRA (non si restringe): logo + selettore dell'anime (16px fra i due),
 *    poi un divisore verticale discreto (12px per lato) che separa il
 *    contesto (il mondo) dalle sezioni;
 *  - CENTRO (`min-width: 0`, flessibile): tab del mondo (`WorldTabs`), che
 *    riducono padding e poi usano "Altro" solo quando lo spazio manca davvero;
 *  - DESTRA (non si restringe): ricerca compatta (icona → popup), info,
 *    segnalazione, lingua, menu mobile.
 * Le zone non si sovrappongono mai: nessuna tab può finire sotto la ricerca.
 */
export function TopNav() {
  const { t } = useTranslation();
  const worldSlug = useWorldStore((s) => s.worldSlug);
  const dataset = useWorldStore((s) => s.dataset);
  const locale = useLocaleStore((s) => s.locale);
  const location = useLocation();
  const isMobileNavOpen = useUiStore((s) => s.isMobileNavOpen);
  const toggleMobileNav = useUiStore((s) => s.toggleMobileNav);
  const setMobileNav = useUiStore((s) => s.setMobileNav);
  const openReport = useReportStore((s) => s.open);
  const openCookiePreferences = useCookieConsent((s) => s.openPreferences);
  // Il menu mobile si smonta quando apre un dialog: il focus passa prima al
  // pulsante ☰, così il dialog lo ripristina lì alla chiusura (non su <body>).
  const mobileNavButtonRef = useRef<HTMLButtonElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  // Stati per l'animazione apertura/chiusura: `mounted` tiene l'elemento nel
  // DOM durante l'uscita, `shown` pilota le classi di transizione.
  const [searchMounted, setSearchMounted] = useState(false);
  const [searchShown, setSearchShown] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLButtonElement>(null);
  // My Universe: montato al primo clic (chunk lazy), poi resta nel DOM `inert` quando è chiuso.
  const [universeMounted, setUniverseMounted] = useState(false);
  const [universeOpen, setUniverseOpen] = useState(false);

  const lang = useSeoLang();
  const parsed = parseSeoPath(location.pathname);
  const [spy, setSpy] = useState<string | null>(null);
  const onHomePage = parsed.kind === 'home';
  useEffect(() => {
    if (!onHomePage) return;
    let stop: (() => void) | undefined;
    let cancelled = false;
    import('@/components/layout/homeScrollSpy').then((m) => {
      if (!cancelled)
        stop = m.watchHomeSections(
          [['worlds', HOME_WORLDS_ID], ['multiverse', HOME_MULTIVERSE_ID], ['discover', HOME_DISCOVER_ID]],
          setSpy,
        );
    }, () => undefined);
    return () => {
      cancelled = true;
      stop?.();
      setSpy(null);
    };
  }, [onHomePage]);
  const inWorld =
    'world' in parsed &&
    !!dataset &&
    parsed.world.slug === worldSlug &&
    !!langFromPath(location.pathname);

  // Chiudi ricerca e My Universe quando cambia pagina (anche con avanti/indietro del browser).
  useEffect(() => {
    setSearchOpen(false);
    setUniverseOpen(false);
  }, [location.pathname]);

  // Menu ☰: chiuso a ogni navigazione, da qualunque link (barra in basso, contenuto della pagina, avanti/indietro).
  // `key` e non `pathname`: vale anche per le ancore e per un link alla pagina corrente.
  useEffect(() => setMobileNav(false), [location.key, setMobileNav]);

  // Mount/animate in & out (durata ~150ms; ridotta da prefers-reduced-motion).
  useEffect(() => {
    if (searchOpen) {
      setSearchMounted(true);
      const id = requestAnimationFrame(() => setSearchShown(true));
      return () => cancelAnimationFrame(id);
    }
    setSearchShown(false);
    const id = setTimeout(() => setSearchMounted(false), 160);
    return () => clearTimeout(id);
  }, [searchOpen]);

  // Click fuori dal dropdown di ricerca → chiude.
  useEffect(() => {
    if (!searchOpen) return;
    function onDown(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [searchOpen]);

  // Scorciatoia "/" per aprire la ricerca, Esc per chiuderla (in tutte le pagine, home compresa). Mai mentre un
  // dialogo modale aperto (Drawer, Modal: quelli chiusi sono `inert`) tiene il focus: la ricerca gli resterebbe dietro.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const modalOpen = [...document.querySelectorAll('[aria-modal="true"]')].some((el) => !el.closest('[inert]'));
      if (
        e.key === '/' &&
        !modalOpen &&
        tag !== 'INPUT' &&
        tag !== 'TEXTAREA' &&
        tag !== 'SELECT' &&
        !target?.isContentEditable &&
        !e.metaKey &&
        !e.ctrlKey
      ) {
        e.preventDefault();
        setSearchOpen(true);
      }
      // ⌘K / Ctrl+K: apre la ricerca da qualsiasi punto del mondo (funziona
      // anche mentre si è dentro un input, come nei palette da tastiera).
      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K') && !modalOpen) {
        e.preventDefault();
        setSearchOpen(true);
      }
      if (e.key === 'Escape') {
        // Focus nella ricerca: alla chiusura torna sulla lente (mai sul <body>).
        const inSearch = !!searchRef.current?.contains(document.activeElement);
        setSearchOpen(false);
        if (inSearch) requestAnimationFrame(() => lensRef.current?.focus());
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // La bottom bar mobile apre la stessa ricerca dell'header (evento, nessuno stato condiviso).
  useEffect(() => {
    const open = () => setSearchOpen(true);
    document.addEventListener(OPEN_SEARCH_EVENT, open);
    return () => document.removeEventListener(OPEN_SEARCH_EVENT, open);
  }, []);

  // Navigazione del mondo: link HTML reali (crawlabili) verso landing, mappa e
  // indici — solo le categorie che il mondo possiede davvero.
  const worldItems: WorldTab[] =
    inWorld && dataset
      ? [
          { key: 'overview', to: worldPath(lang, dataset), label: t('nav.overview') },
          { key: 'map', to: mapPath(lang, dataset), label: t('nav.map') },
          { key: 'characters', to: categoryPath(lang, dataset, 'characters'), label: t('nav.characters') },
          { key: 'locations', to: categoryPath(lang, dataset, 'locations'), label: t('nav.locations') },
          {
            key: 'factions',
            to: categoryPath(lang, dataset, 'factions'),
            label: getFactionsTerm(dataset.world, locale, t('nav.clansFactions')),
          },
          ...(worldHasCategory(dataset, 'abilities')
            ? [{ key: 'abilities', to: categoryPath(lang, dataset, 'abilities'), label: getAbilityTerm(dataset.world, locale) }]
            : []),
          { key: 'arcs', to: categoryPath(lang, dataset, 'arcs'), label: t('nav.arcs') },
          ...(worldHasCategory(dataset, 'journeys')
            ? [{ key: 'journeys', to: categoryPath(lang, dataset, 'journeys'), label: t('nav.journeys') }]
            : []),
        ]
      : [];
  const activeKey = inWorld ? activeWorldTabKey(parsed) : null;
  // Sezioni del sito: Home / Mondi / Multiverso / Scopri (le ultime tre sono ancore della home).
  // Scroll-spy: sul primo render (server = client) `spy` è null → Home attiva come prima; lo aggiorna solo l'effetto.
  // aria-current: 'page' per Home (la pagina), 'location' per la sezione della home in vista; mai due voci insieme.
  const onHome = parsed.kind === 'home';
  const spyKey = onHome ? spy : null;
  const siteItems = [
    { key: 'home', to: homePath(lang), label: t('nav.homeShort'), current: onHome && !spyKey },
    { key: 'worlds', to: homeWorldsPath(lang), label: t('nav.worlds'), current: spyKey === 'worlds' },
    { key: 'multiverse', to: homeMultiversePath(lang), label: t('nav.multiverse'), current: spyKey === 'multiverse' },
    { key: 'discover', to: homeDiscoverPath(lang), label: t('nav.discover'), current: spyKey === 'discover' },
    // Hub Novità + Roadmap (due URL): attiva su entrambi. Nell'header solo da `lg` (a 768px non c'è posto); sotto,
    // nel menu ☰ e nel footer.
    {
      key: 'whatsnew',
      to: staticPagePath(lang, 'whats-new'),
      label: t('nav.whatsNew'),
      current: parsed.kind === 'static' && isInfoHubPage(parsed.page),
    },
  ];

  return (
    <>
    <header className="app-header sticky top-0 z-30 border-b border-line bg-nav/90 backdrop-blur-md">
      <div className="topnav-bar mx-auto flex w-full max-w-[1920px] items-center py-2.5">
        {/* SINISTRA: logo + selettore universo (mai compressi). */}
        <div className="flex shrink-0 items-center gap-4">
          <Link
            to={homePath(lang)}
            className="flex shrink-0 items-center gap-3"
            aria-label={`${t('app.title')} · ${t('nav.home')}`}
          >
            {/* Logo 36×36 inline «Sigillo kira» (BrandMark): nessun byte di rete, colori dai token. */}
            <svg aria-hidden viewBox="0 0 40 40" fill="none" width={36} height={36} className="h-9 w-9 shrink-0">
              <BrandMarkShapes />
            </svg>
            {/* Wordmark tra parentesi 「」, maiuscolo spaziato. Nelle pagine mondo: nascosto su tablet (md–lg) e, sotto
                2xl, compatto (senza parentesi, spaziatura minima) per lasciare tutte le tab visibili; solo CSS. */}
            <span className={cn('hidden items-center gap-1 leading-tight sm:flex', inWorld && 'md:hidden lg:flex')}>
              <BrandBracket side="open" className={cn(inWorld && 'hidden 2xl:block')} />
              <span
                className={cn(
                  'font-display text-sm font-bold uppercase text-fg-strong whitespace-nowrap',
                  inWorld ? 'tracking-wide 2xl:tracking-[0.16em]' : 'tracking-[0.16em]',
                )}
              >
                AniMap<span className="text-brand">Verse</span>
              </span>
              <BrandBracket side="close" className={cn(inWorld && 'hidden 2xl:block')} />
            </span>
          </Link>

          {inWorld && worldSlug && (
            <div className="hidden shrink-0 sm:block">
              <WorldSwitcher currentSlug={worldSlug} />
            </div>
          )}
        </div>

        {/* Divisore contesto │ sezioni + CENTRO: tab del mondo (desktop/tablet). */}
        {inWorld ? (
          <>
            <span aria-hidden data-nav-divider className="mx-3 hidden h-5 w-px shrink-0 bg-ink-500/40 md:block" />
            <WorldTabs tabs={worldItems} activeKey={activeKey} />
          </>
        ) : (
          // Sezioni del sito (V15): ancore della home nella lingua SEO del visitatore.
          <nav aria-label={t('nav.sections')} className="hidden min-w-0 flex-1 justify-center md:flex">
            <ul className="flex items-center gap-6">
              {siteItems.map((item) => (
                <li key={item.key} className={item.key === 'whatsnew' ? 'max-lg:hidden' : undefined}>
                  <Link
                    to={item.to}
                    aria-current={item.current ? (item.key === 'home' || item.key === 'whatsnew' ? 'page' : 'location') : undefined}
                    className={cn(
                      'relative inline-flex h-9 items-center whitespace-nowrap text-[13px] font-semibold rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive',
                      item.current
                        ? 'text-interactive'
                        : 'text-fg hover:text-fg-strong',
                    )}
                  >
                    {item.label}
                    {/* Sottolineatura della voce attiva dentro il link h-9: l'altezza della riga non cambia. */}
                    {item.current && <span aria-hidden className="absolute inset-x-0 bottom-1 h-0.5 bg-interactive" />}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {/* DESTRA: ricerca + utility compatte + lingua + menu mobile. */}
        <div className="ml-[var(--hdr-gap)] flex shrink-0 items-center gap-1 max-md:ml-auto">
          {/* Ricerca unica: lente in ogni pagina (home e mondi). */}
            <div ref={searchRef} className="md:relative">
              <button
                ref={lensRef}
                type="button"
                onClick={() => setSearchOpen((v) => !v)}
                onPointerEnter={() => prefetchSearch(lang)}
                onFocus={() => prefetchSearch(lang)}
                aria-expanded={searchOpen}
                aria-label={t('search.labelAll')}
                title={t('search.kbHint')}
                className={iconClass}
              >
                <svg
                  aria-hidden
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  className="h-[18px] w-[18px]"
                >
                  <circle cx="11" cy="11" r="7" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </button>

              {/* Dropdown di ricerca in sovraimpressione, ancorato sotto la lente. */}
              {searchMounted && (
                <div
                  className={cn(
                    // Mobile: ancorata all'header (larghezza piena); da md in su sotto la lente. La lente può non essere a destra (home).
                    'absolute top-full z-50 mt-2 origin-top-right transition duration-150 ease-out max-md:inset-x-2 md:right-0 md:w-[min(88vw,22rem)]',
                    searchShown
                      ? 'opacity-100 scale-100 translate-y-0'
                      : 'pointer-events-none opacity-0 scale-95 -translate-y-1',
                  )}
                >
                  <Suspense fallback={null}>
                    <GlobalSearchDropdown
                      dataset={inWorld ? dataset : null}
                      autoFocus
                      showKbHint
                      onClose={() => setSearchOpen(false)}
                    />
                  </Suspense>
                </div>
              )}
            </div>
          <button
            type="button"
            onClick={() => {
              setUniverseMounted(true);
              setUniverseOpen(true);
            }}
            onPointerEnter={prefetchUniverse}
            onFocus={prefetchUniverse}
            aria-haspopup="dialog"
            aria-expanded={universeOpen}
            aria-label={t('myUniverse.open')}
            title={t('myUniverse.open')}
            className={iconClass}
          >
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
              <path d="M6 3h12v18l-6-4-6 4z" />
            </svg>
          </button>
          {/* Segnala (M7): resta nell'header perché su /map da desktop il footer sottile non ha "Segnala" e il menu ☰
              è solo mobile; "About" è nel footer (anche quello sottile di /map) e nel menu ☰. Lo spazio della sua icona
              va a My Universe senza far comparire "Altro" a 1366px. */}
          <button
            type="button"
            onClick={openReport}
            aria-label={t('nav.report')}
            title={t('nav.reportTitle')}
            className={cn(iconClass, 'max-md:hidden')}
          >
            <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-[18px] w-[18px]">
              <path d="M5 21V4h11l-1.5 4L16 12H5" />
            </svg>
          </button>
          <ThemeSwitcher />
          <LanguageSwitcher />
          <button
            type="button"
            onClick={toggleMobileNav}
            aria-expanded={isMobileNavOpen}
            ref={mobileNavButtonRef}
            aria-controls="mobile-world-nav"
            aria-label={t('nav.openMobileNav')}
            className="md:hidden h-9 w-9 grid place-items-center rounded-[11px] border border-line bg-surface text-fg"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Sezioni del mondo su mobile (V15): mai sulla mappa (lì c'è la ToolRail), mai su desktop. */}
      {inWorld && parsed.kind !== 'map' && <WorldSectionBar tabs={worldItems} activeKey={activeKey} />}

      {/* Menu mobile: voci del mondo (se presente) + About + Segnala + link legali.
          I link legali stanno anche qui perché sulla mappa mobile il footer è
          nascosto (la bottom nav degli strumenti lo copriva, UX-02). */}
      {isMobileNavOpen && (
        <nav
          id="mobile-world-nav"
          aria-label={t('nav.openMobileNav')}
          className="md:hidden border-t border-line bg-nav"
        >
          <ul className="px-2 py-2 grid grid-cols-2 gap-1">
            {siteItems.map((item) => (
              <li key={item.key}>
                <Link
                  to={item.to}
                  aria-current={item.current ? (item.key === 'home' || item.key === 'whatsnew' ? 'page' : 'location') : undefined}
                  onClick={() => toggleMobileNav()}
                  className={cn(
                    'block px-3 py-2 rounded-md text-sm',
                    item.current
                      ? 'bg-chakra-500/20 text-chakra-100'
                      : 'text-ink-200 hover:text-fg-strong hover:bg-ink-800/70',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {worldItems.map((item) => (
              <li key={item.key}>
                <Link
                  to={item.to}
                  aria-current={item.key === activeKey ? 'page' : undefined}
                  onClick={() => toggleMobileNav()}
                  className={cn(
                    'block px-3 py-2 rounded-md text-sm',
                    item.key === activeKey
                      ? 'bg-chakra-500/20 text-chakra-100'
                      : 'text-ink-200 hover:text-fg-strong hover:bg-ink-800/70',
                  )}
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link
                to={staticPagePath(lang, 'about')}
                onClick={() => toggleMobileNav()}
                className="block px-3 py-2 rounded-md text-sm text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                {t('nav.about')}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  mobileNavButtonRef.current?.focus();
                  toggleMobileNav();
                  openReport();
                }}
                className="block w-full text-left px-3 py-2 rounded-md text-sm text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                🐛 {t('nav.report')}
              </button>
            </li>
            <li className="col-span-2 mt-1 border-t border-ink-700/60 pt-1">
              <Link
                to={staticPagePath(lang, 'support')}
                onClick={() => toggleMobileNav()}
                className="block px-3 py-2 rounded-md text-sm text-ember-300 hover:text-ember-200 hover:bg-ink-800/70"
              >
                <span aria-hidden>♥</span> {t('footer.support')}
              </Link>
            </li>
            <li>
              <Link
                to={staticPagePath(lang, 'privacy')}
                onClick={() => toggleMobileNav()}
                className="block px-3 py-2 rounded-md text-sm text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                {t('footer.privacy')}
              </Link>
            </li>
            <li>
              <Link
                to={staticPagePath(lang, 'cookie-policy')}
                onClick={() => toggleMobileNav()}
                className="block px-3 py-2 rounded-md text-sm text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                {t('footer.cookiePolicy')}
              </Link>
            </li>
            <li>
              <button
                type="button"
                onClick={() => {
                  mobileNavButtonRef.current?.focus();
                  toggleMobileNav();
                  openCookiePreferences();
                }}
                className="block w-full text-left px-3 py-2 rounded-md text-sm text-ink-300 hover:text-fg-strong hover:bg-ink-800/70"
              >
                {t('footer.manageCookies')}
              </button>
            </li>
          </ul>
        </nav>
      )}
    </header>
    {/* Fuori dall'<header> (backdrop-filter crea un contenitore per i `fixed`): il pannello copre il viewport. */}
    {universeMounted && (
      <Suspense fallback={null}>
        <MyUniverseDrawer open={universeOpen} onClose={() => setUniverseOpen(false)} />
      </Suspense>
    )}
    </>
  );
}
