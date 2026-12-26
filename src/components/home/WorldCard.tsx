import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import type { AnimeWorld } from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { WORLD_LOGO_SIZES_ATTR, resolveWorldLogo, resolveWorldLogoSize, resolveWorldLogoSrcSet } from '@/utils/entityImage';
import { countWorldScenes } from '@/features/explorer3d/launcher/manifests';
import { loadWorldDataset } from '@/data/registry';
import { getTagLabel } from '@/lib/tagLabels';
import { CATALOG_GENRE_TAGS } from '@/lib/homeCatalog';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/formatNumber';
import { mapPath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { WorldRoute } from '@/routes/lazyPages';
import { FavouriteButton } from '@/components/myuniverse/FavouriteButton';
import { LOGO_LEGIBILITY } from './homeStyle';

interface WorldCardProps {
  world: AnimeWorld;
  /** Le prime card sono sopra la piega: il logo non va caricato in lazy. */
  eager?: boolean;
  /** Mondo in evidenza (quello della Hero): prima card, 2 colonne da sm, contorno e alone nel colore del mondo. */
  featured?: boolean;
  /** Card oltre le prime 12: presente nell'HTML (SSR incluso) ma `hidden` finché non si preme "Mostra altri". */
  hidden?: boolean;
  /** Posizione nell'elenco ordinato: serve a spostare il focus sulla prima card rivelata. */
  index: number;
}

const MAP_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-4 w-4 shrink-0">
    <path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" />
    <path d="M9 4v13.5M15 6.5V20" />
  </svg>
);
const PEOPLE_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-4 w-4 shrink-0">
    <circle cx="9" cy="8" r="3.2" />
    <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
    <circle cx="17" cy="9" r="2.5" />
    <path d="M17 14c2.3 0 4 1.8 4 4.5" />
  </svg>
);
const PIN_ICON = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden className="h-4 w-4 shrink-0">
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
    <circle cx="12" cy="10" r="2.4" />
  </svg>
);

/**
 * Sfondo della copertina. Con artwork (`homeData.art`): immagine responsive, nessun logo. Senza: sfondo tematico +
 * logo del manga (drop-in in `src/assets/worlds/logos/<slug>.<ext>`) nella parte alta, così non tocca il titolo.
 */
function WorldCover({ world, eager, featured }: { world: AnimeWorld; eager?: boolean; featured?: boolean }) {
  const art = homeData.art[world.id];
  if (art) {
    return (
      <img
        src={art.card480}
        srcSet={`${art.card480} 480w, ${art.card960} 960w`}
        sizes={featured ? '(min-width: 1024px) 640px, (min-width: 640px) 100vw, 100vw' : '(min-width: 1024px) 310px, (min-width: 640px) 50vw, 100vw'}
        width={480}
        height={270}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover transition group-hover:scale-105 motion-reduce:transition-none"
      />
    );
  }
  const { primary, accent } = world.theme;
  const logo = resolveWorldLogo(world.slug);
  const logoSize = resolveWorldLogoSize(world.slug);
  const logoSrcSet = resolveWorldLogoSrcSet(world.slug);
  // Logo decorativo: il titolo è già testo nella card (stesso link).
  return (
    <div className="absolute inset-0">
      <svg
        viewBox="0 0 400 240"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <radialGradient id={`g-${world.id}`} cx="50%" cy="40%" r="62%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.85" />
            <stop offset="60%" stopColor={accent} stopOpacity="0.32" />
            <stop offset="100%" stopColor="#070709" stopOpacity="1" />
          </radialGradient>
          <pattern id={`p-${world.id}`} width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M0 40 L40 0" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="400" height="240" fill={`url(#g-${world.id})`} />
        <rect width="400" height="240" fill={`url(#p-${world.id})`} />
      </svg>
      {logo && (
        <div className="absolute inset-x-0 top-0 bottom-[38%] flex items-center justify-center px-6 pt-3">
          <img
            src={logo}
            srcSet={logoSrcSet}
            sizes={logoSrcSet ? WORLD_LOGO_SIZES_ATTR : undefined}
            alt=""
            width={logoSize?.width}
            height={logoSize?.height}
            loading={eager ? 'eager' : 'lazy'}
            decoding="async"
            style={
              world.theme.logoScale
                ? { ...LOGO_LEGIBILITY, transform: `scale(${world.theme.logoScale})` }
                : LOGO_LEGIBILITY
            }
            // Un solo filtro per tutti i loghi: alone chiaro sottile + ombra scura, leggibile anche se il logo è nero.
            className="h-auto w-auto max-h-[78%] max-w-[80%] object-contain"
          />
        </div>
      )}
    </div>
  );
}

/**
 * Card di un mondo disponibile. Struttura:
 *   <li>  (contenitore relativo, bordo e hover)
 *     <Link>  UN solo link nativo che copre la card → landing del mondo (tasto centrale / nuova scheda ok)
 *     <button>  "preferito" (M7-B): FRATELLO del link, angolo in alto a destra 44×44; neutro fino all'idratazione
 *     <Link>  "Mappa": link diretto a `/map` (SEO-05), FRATELLO del precedente, mai annidato
 *   </li>
 */
export function WorldCard({ world, eager, featured, hidden, index }: WorldCardProps) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const locale = useLocaleStore((s) => s.locale);
  const title = getLocalizedText(world.title, locale);
  const counts = homeData.counts[world.id];
  const genres = world.tags.filter((tag) => (CATALOG_GENRE_TAGS as readonly string[]).includes(tag)).slice(0, 3);
  const has3d = countWorldScenes(world.id) > 0;
  // Prefetch del chunk dataset al primo hover/focus/touch: al click la mappa
  // apre senza attesa (il loader ha cache + dedup, chiamarlo più volte è ok).
  const prefetch = () => {
    void loadWorldDataset(world.slug).catch(() => {});
    void WorldRoute.preload().catch(() => {});
  };
  const handlers = { onMouseEnter: prefetch, onTouchStart: prefetch, onFocus: prefetch };

  return (
    <li
      hidden={hidden}
      data-catalog-index={index}
      // In evidenza: accento accessibile del mondo (variabili calcolate al build in `homeData.heroAccent`, uguali su
      // server e client). Lo stato non è affidato al solo colore: c'è anche l'etichetta «Mondo del giorno».
      data-world-accent={featured && homeData.heroAccent ? '' : undefined}
      style={featured ? (homeData.heroAccent ?? undefined) : undefined}
      className={cn(
        'relative flex flex-col overflow-hidden rounded-xl bg-surface transition hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        featured && homeData.heroAccent
          ? 'border-2 border-wa-ui shadow-[0_0_0_3px_rgb(var(--wa-ui)/0.18),0_10px_36px_-8px_rgb(var(--wa-ui)/0.6)] hover:shadow-[0_0_0_3px_rgb(var(--wa-ui)/0.3),0_12px_44px_-6px_rgb(var(--wa-ui)/0.75)]'
          : 'border border-line hover:border-interactive',
        featured && 'sm:col-span-2',
        // `flex` vincerebbe sul [hidden] del preflight (stessa specificità, dichiarato dopo): serve la classe.
        hidden && 'hidden',
      )}
    >
      <Link
        to={worldPath(lang, world)}
        className="group flex h-full flex-col rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-interactive"
        {...handlers}
      >
        {/* Fondo scuro proprio (`theme-dark`): il testo sulla copertina non dipende dal tema del sito. */}
        <div
          className={cn(
            'theme-dark relative overflow-hidden bg-page',
            featured ? 'aspect-[16/9] sm:aspect-auto sm:flex-1 sm:min-h-[11rem]' : 'aspect-[16/9] shrink-0',
          )}
        >
          <WorldCover world={world} eager={eager} featured={featured} />
          {(has3d || featured) && (
            <span className="absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              {featured && (
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em]',
                    homeData.heroAccent ? 'bg-wa-fill text-wa-on' : 'border border-line bg-page/80 text-fg-strong',
                  )}
                >
                  {t('home.heroWorldOfDay')}
                </span>
              )}
              {has3d && (
                <span className="rounded border border-line bg-page/80 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em] text-fg-strong">
                  {t('home.card3dBadge')}
                </span>
              )}
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-page via-page/75 to-transparent px-4 pb-3 pt-10">
            {world.subtitle && (
              <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-fg line-clamp-1">
                {getLocalizedText(world.subtitle, locale)}
              </p>
            )}
            <h3 className={cn('font-sans font-bold text-lg leading-tight text-fg-strong', featured && 'sm:text-2xl')}>
              {title}
            </h3>
          </div>
        </div>
        <div className={cn('flex flex-1 flex-col gap-3 px-4 pb-3 pt-3', featured && 'sm:flex-none')}>
          {genres.length > 0 && (
            <p className="text-xs text-fg">{genres.map((tag) => getTagLabel(tag, locale)).join(' · ')}</p>
          )}
          {counts && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-fg-strong tabular-nums">
              {[
                { icon: MAP_ICON, n: counts.maps, label: 'home.cardMaps' },
                { icon: PEOPLE_ICON, n: counts.characters, label: 'home.cardCharacters' },
                { icon: PIN_ICON, n: counts.locations, label: 'home.cardLocations' },
              ].map(({ icon, n, label }) => (
                <li key={label} className="inline-flex items-center gap-1.5">
                  <span className="text-fg-muted">{icon}</span>
                  <span aria-hidden>{formatNumber(n, locale)}</span>
                  <span className="sr-only">{t(label, { n: formatNumber(n, locale) })}</span>
                </li>
              ))}
            </ul>
          )}
          {/* Riga del footer: stessa altezza del link "Mappa" (h-9, bottom-3) che le sta sopra. */}
          <div className="mt-auto flex items-center border-t border-line pr-12 pt-3">
            <span className="inline-flex h-9 items-center text-sm font-semibold text-interactive group-hover:underline">
              {t('home.cardOpen')} <span aria-hidden>→</span>
            </span>
          </div>
        </div>
      </Link>
      {/* Preferito: angolo 44×44 riservato (alto a destra della copertina), FRATELLO del link — mai annidato. */}
      <FavouriteButton category="worlds" worldId={world.id} name={title} variant="card" />
      <Link
        to={mapPath(lang, world)}
        className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-surface-raised text-fg-strong hover:border-interactive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
        {...handlers}
      >
        {MAP_ICON}
        <span className="sr-only">
          {t('home.cardMap')} — {title}
        </span>
      </Link>
    </li>
  );
}
