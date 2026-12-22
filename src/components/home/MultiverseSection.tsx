import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { HOME_MULTIVERSE_ID, mapPath, staticPagePath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { cn } from '@/lib/cn';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import type { AnimeWorld } from '@/types';
import { PORTALS_CSS } from './portalsCss';
import { SectionHead } from './SectionHead';

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';
const PRIMARY = `inline-flex min-h-11 flex-1 items-center justify-center rounded-lg bg-interactive px-4 text-sm font-semibold text-on-interactive hover:opacity-90 lg:flex-none ${FOCUS}`;
const SECONDARY = `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-fg-strong hover:border-interactive ${FOCUS}`;

/** Id della fetta "in arrivo" (nessun mondo può averlo: gli id iniziano con `world-`). */
const SOON_ID = 'soon';
const HOVER_DELAY_MS = 90;

const AVAILABLE = animeWorlds.filter((w) => w.status === 'available');
const SOON = animeWorlds.filter((w) => w.status !== 'available');
/** Portale aperto al primo render: il mondo del giorno (deciso al build, identico su server e client). */
const INITIAL_ID = (AVAILABLE.find((w) => w.id === homeData.heroWorldId) ?? AVAILABLE[0])?.id ?? SOON_ID;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface PortalProps {
  id: string;
  /** Posizione della fetta e se segue quella aperta (variabili CSS del layout orizzontale). */
  index: number;
  after: boolean;
  open: boolean;
  /** Nome sulla fetta chiusa e nome accessibile del pulsante. */
  label: string;
  style?: CSSProperties;
  onOpen: (id: string) => void;
  /** Sfondo decorativo (artwork + velatura). */
  backdrop?: ReactNode;
  children: ReactNode;
}

/**
 * Una fetta: `<h3><button aria-expanded>` che la copre tutta, e il pannello come FRATELLO (link mai annidati nel
 * pulsante). Il pannello chiuso è `visibility: hidden`: fuori dal Tab e dagli screen reader, ma nell'HTML.
 */
function Portal({ id, index, after, open, label, style, onOpen, backdrop, children }: PortalProps) {
  const timer = useRef(0);
  const cancel = () => window.clearTimeout(timer.current);
  useEffect(() => cancel, []);
  // Solo mouse e solo nel layout orizzontale: al tocco e nella fisarmonica apre il clic.
  const hover = (e: PointerEvent) => {
    if (open || e.pointerType !== 'mouse' || getComputedStyle(e.currentTarget).position !== 'absolute') return;
    cancel();
    timer.current = window.setTimeout(() => onOpen(id), HOVER_DELAY_MS);
  };
  return (
    <li
      data-mv-portal={id}
      data-open={open || undefined}
      data-world-accent={backdrop ? '' : undefined}
      style={{ ...style, '--i': index, '--after': after ? 1 : 0 } as CSSProperties}
      className="mv-portal rounded-2xl"
      onPointerEnter={hover}
      onPointerLeave={cancel}
    >
      <div className={cn('relative h-full overflow-hidden rounded-2xl', backdrop ? 'theme-dark bg-page' : 'border border-dashed border-line bg-surface')}>
        {backdrop}
        <h3 className="font-sans">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={`mv-panel-${id}`}
            onClick={() => {
              cancel();
              onOpen(id);
            }}
            className="absolute inset-0 w-full rounded-2xl text-left text-fg-strong focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-interactive"
          >
            <span className="mv-name block px-4 font-bold">{label}</span>
          </button>
        </h3>
        <div id={`mv-panel-${id}`} className="mv-panel flex flex-col justify-end gap-2 p-4">
          {children}
        </div>
      </div>
    </li>
  );
}

/**
 * Multiverso «Portali». Da `lg` una fila di fette alte (una aperta, le altre col nome in verticale) che si aprono al
 * passaggio del mouse o al clic; sotto, una fisarmonica di strisce. Una sola fetta è sempre aperta. Tutto è
 * nell'HTML prerenderato (nessun chunk): un link reale per ogni mondo registrato, disponibile o in arrivo.
 * Layout in `portalsCss.ts`: nel layout orizzontale le fette si muovono solo con `transform`, quindi
 * l'apertura al passaggio del mouse non produce layout shift.
 */
export function MultiverseSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const listRef = useRef<HTMLUListElement>(null);
  const [openId, setOpenId] = useState(INITIAL_ID);
  const [announce, setAnnounce] = useState('');
  /** Posizione della striscia al momento del clic: la fisarmonica la tiene ferma sotto il dito. */
  const anchor = useRef<{ id: string; top: number } | null>(null);

  const { available, soon } = useMemo(() => {
    const byTitle = (a: AnimeWorld, b: AnimeWorld) =>
      getLocalizedText(a.title, locale).localeCompare(getLocalizedText(b.title, locale), locale);
    return { available: [...AVAILABLE].sort(byTitle), soon: [...SOON].sort(byTitle) };
  }, [locale]);
  const format = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const openIndex = openId === SOON_ID ? available.length : available.findIndex((w) => w.id === openId);

  const portalEl = (id: string) => listRef.current?.querySelector<HTMLElement>(`[data-mv-portal="${id}"]`) ?? null;

  const open = (id: string) => {
    if (id === openId) return;
    const el = portalEl(id);
    anchor.current = el ? { id, top: el.getBoundingClientRect().top } : null;
    setAnnounce('');
    setOpenId(id);
  };

  const random = () => {
    const pool = available.filter((w) => w.id !== openId);
    if (!pool.length) return;
    const world = pool[Math.floor(Math.random() * pool.length)];
    open(world.id);
    setAnnounce(t('home.multiverseSelected', { name: getLocalizedText(world.title, locale) }));
  };

  // Fisarmonica: chiudere una striscia più in alto farebbe scorrere via quella toccata. Si compensa lo scorrimento
  // prima del paint, poi si porta in vista ciò che resta fuori (anche dopo «Mondo casuale», che sta in fondo).
  useIsoLayoutEffect(() => {
    const a = anchor.current;
    anchor.current = null;
    const el = a && portalEl(a.id);
    if (!a || !el || getComputedStyle(el).position === 'absolute') return;
    const delta = el.getBoundingClientRect().top - a.top;
    if (delta) document.getElementById('app-scroll')?.scrollBy({ top: delta, behavior: 'instant' });
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'nearest', behavior: still ? 'instant' : 'smooth' });
  }, [openId]);

  const total = available.length + (soon.length ? 1 : 0);

  return (
    <section aria-labelledby={HOME_MULTIVERSE_ID} className="border-t border-line bg-page">
      <div className="mx-auto flex max-w-[82rem] flex-col gap-6 px-6 py-14">
        <SectionHead
          index="02"
          eyebrow={t('home.multiverseEyebrow')}
          id={HOME_MULTIVERSE_ID}
          title={t('home.multiverseHeading')}
          lead={t('home.multiverseLead')}
        />

        <div className="mv-frame">
          <style dangerouslySetInnerHTML={{ __html: PORTALS_CSS }} />
          <ul ref={listRef} className="mv-portals grid gap-2" style={{ '--n': total } as CSSProperties}>
            {available.map((w, i) => {
              const title = getLocalizedText(w.title, locale);
              const art = homeData.art[w.id];
              const counts = homeData.counts[w.id];
              return (
                <Portal
                  key={w.id}
                  id={w.id}
                  index={i}
                  after={i > openIndex}
                  open={w.id === openId}
                  label={title}
                  style={homeData.portalAccents[w.id] as CSSProperties | undefined}
                  onOpen={open}
                  backdrop={
                    <>
                      {art && (
                        <picture>
                          <source media="(min-width: 1024px)" srcSet={art.heroMobile} />
                          <img
                            src={art.card480}
                            srcSet={`${art.card480} 480w, ${art.card960} 960w`}
                            sizes="calc(100vw - 3rem)"
                            width={480}
                            height={270}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="absolute inset-0 h-full w-full object-cover"
                          />
                        </picture>
                      )}
                      <span aria-hidden className="mv-veil absolute inset-0" />
                    </>
                  }
                >
                  {w.subtitle && (
                    <p className="font-mono text-xs uppercase tracking-[0.08em] text-interactive">
                      {getLocalizedText(w.subtitle, locale)}
                    </p>
                  )}
                  {/* Stesso testo del pulsante della fetta (già letto come titolo). */}
                  <p aria-hidden className="font-sans text-2xl font-bold leading-tight text-fg-strong lg:text-3xl">
                    {title}
                  </p>
                  {counts && (
                    <p className="text-sm text-fg-strong">
                      {[
                        t('home.cardMaps', { n: format.format(counts.maps) }),
                        t('home.cardCharacters', { n: format.format(counts.characters) }),
                        t('home.cardLocations', { n: format.format(counts.locations) }),
                      ].join(' · ')}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Link to={worldPath(lang, w)} className={PRIMARY}>
                      {t('home.cardOpen')}
                      <span className="sr-only"> — {title}</span>
                      <span aria-hidden className="ml-1">→</span>
                    </Link>
                    {(counts?.maps ?? 0) > 0 && (
                      <Link to={mapPath(lang, w)} className={SECONDARY}>
                        {t('home.cardMap')}
                        <span className="sr-only"> — {title}</span>
                      </Link>
                    )}
                  </div>
                </Portal>
              );
            })}
            {soon.length > 0 && (
              <Portal
                id={SOON_ID}
                index={available.length}
                after={openId !== SOON_ID}
                open={openId === SOON_ID}
                label={`+${soon.length} · ${t('home.comingSoon')}`}
                onOpen={open}
              >
                <p aria-hidden className="font-sans text-2xl font-bold leading-tight text-fg-strong">
                  +{soon.length} · {t('home.comingSoon')}
                </p>
                <ul className="flex flex-wrap gap-x-3">
                  {soon.map((w) => (
                    <li key={w.id}>
                      <Link
                        to={worldPath(lang, w)}
                        className={`inline-flex min-h-6 items-center text-sm text-interactive underline underline-offset-2 hover:text-fg-strong ${FOCUS}`}
                      >
                        {getLocalizedText(w.title, locale)}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="flex pt-1">
                  <Link to={staticPagePath(lang, 'roadmap')} className={SECONDARY}>
                    {t('nav.roadmap')} <span aria-hidden>→</span>
                  </Link>
                </div>
              </Portal>
            )}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-fg">{t('home.multiverseCounts', { available: available.length, soon: soon.length })}</p>
          <button type="button" onClick={random} className={SECONDARY}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-4 w-4 shrink-0">
              <rect x="3" y="3" width="18" height="18" rx="4" />
              <path d="M8.5 8.5h.01M12 12h.01M15.5 15.5h.01" />
            </svg>
            {t('home.multiverseRandom')}
          </button>
          <p role="status" className="sr-only">
            {announce}
          </p>
        </div>
      </div>
    </section>
  );
}
