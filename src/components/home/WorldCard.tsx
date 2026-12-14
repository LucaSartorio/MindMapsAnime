import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import type { AnimeWorld } from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { WORLD_LOGO_SIZES_ATTR, resolveWorldLogo, resolveWorldLogoSize, resolveWorldLogoSrcSet } from '@/utils/entityImage';
import { loadWorldDataset } from '@/data/registry';
import { getTagLabel } from '@/lib/tagLabels';
import { CATALOG_GENRE_TAGS } from '@/lib/homeCatalog';
import { cn } from '@/lib/cn';
import { mapPath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { WorldRoute } from '@/routes/lazyPages';

interface WorldCardProps {
  world: AnimeWorld;
  /** Le prime card sono sopra la piega: il logo non va caricato in lazy. */
  eager?: boolean;
  /** Mondo in evidenza (quello della Hero): occupa 2 colonne da lg. */
  featured?: boolean;
  /** Card oltre le prime 12: presente nell'HTML (SSR incluso) ma `hidden` finché non si preme "Mostra altri". */
  hidden?: boolean;
  /** Posizione nell'elenco ordinato: serve a spostare il focus sulla prima card rivelata. */
  index: number;
}

/**
 * Copertina del mondo: sfondo tematico + logo del manga.
 * Il logo si aggiunge come drop-in in `src/assets/worlds/logos/<slug>.<ext>`;
 * in assenza resta il solo sfondo tematico.
 */
function WorldCover({ world, eager }: { world: AnimeWorld; eager?: boolean }) {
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
        <div className="absolute inset-0 flex items-center justify-center px-7 pt-6 pb-14">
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
                ? { transform: `scale(${world.theme.logoScale})` }
                : undefined
            }
            className="h-auto w-auto max-h-[72%] max-w-[86%] object-contain drop-shadow-[0_2px_14px_rgba(0,0,0,0.65)]"
          />
        </div>
      )}
    </div>
  );
}

/**
 * Card di un mondo disponibile. Struttura (pronta per il pulsante "salva" di M7):
 *   <li>  (contenitore relativo, bordo e hover)
 *     <Link>  UN solo link nativo che copre la card → landing del mondo (tasto centrale / nuova scheda ok)
 *     <Link>  "Mappa": link diretto a `/map` (SEO-05), FRATELLO del precedente, mai annidato
 *   </li>
 * Un futuro pulsante "salva" sarà un altro fratello nello stesso angolo.
 */
export function WorldCard({ world, eager, featured, hidden, index }: WorldCardProps) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const locale = useLocaleStore((s) => s.locale);
  const title = getLocalizedText(world.title, locale);
  const counts = homeData.counts[world.id];
  const genres = world.tags.filter((tag) => (CATALOG_GENRE_TAGS as readonly string[]).includes(tag)).slice(0, 3);
  const format = new Intl.NumberFormat(locale);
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
      className={cn(
        'relative rounded-xl border border-line bg-surface transition hover:border-interactive hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        featured && 'lg:col-span-2',
      )}
    >
      <Link to={worldPath(lang, world)} className="group flex h-full flex-col rounded-xl" {...handlers}>
        {/* Fondo scuro proprio: la copertina è semitrasparente e nel tema chiaro lascerebbe trasparire la card. */}
        <div
          className={cn(
            'theme-dark relative aspect-[16/9] shrink-0 overflow-hidden rounded-t-xl bg-page',
            featured && 'lg:aspect-[21/9]',
          )}
        >
          <WorldCover world={world} eager={eager} />
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-page/95 via-page/70 to-transparent p-4">
            <h3 className="font-display text-2xl text-fg-strong drop-shadow-lg">{title}</h3>
            {world.subtitle && (
              <p className="text-xs font-mono tracking-wide text-fg">{getLocalizedText(world.subtitle, locale)}</p>
            )}
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-3 p-4">
          {genres.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {genres.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-line bg-surface-raised px-2.5 py-0.5 text-[11px] font-medium uppercase text-fg"
                >
                  {getTagLabel(tag, locale)}
                </span>
              ))}
            </div>
          )}
          {counts && (
            <p className="text-sm text-fg">
              {t('home.cardCharacters', { n: format.format(counts.characters) })}
              {' · '}
              {t('home.cardLocations', { n: format.format(counts.locations) })}
            </p>
          )}
          <span className="mt-auto pt-1 text-sm font-semibold text-interactive group-hover:underline">
            {t('home.cardOpen')} <span aria-hidden>→</span>
          </span>
        </div>
      </Link>
      <Link
        to={mapPath(lang, world)}
        className="absolute bottom-3 right-3 inline-flex min-h-9 items-center rounded-lg border border-line bg-surface-raised px-3 text-sm font-semibold text-fg-strong hover:border-interactive"
        {...handlers}
      >
        {t('home.cardMap')}
        <span className="sr-only"> — {title}</span>
      </Link>
    </li>
  );
}
