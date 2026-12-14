import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { countWorldScenes } from '@/features/explorer3d/launcher/manifests';
import { searchWorlds } from '@/lib/search';
import { getTagLabel } from '@/lib/tagLabels';
import {
  CATALOG_INITIAL_VISIBLE,
  availableGenreTags,
  filterCatalog,
  orderCatalog,
  sliceCatalog,
} from '@/lib/homeCatalog';
import { HOME_WORLDS_ID, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { FilterChip } from '@/components/filters/FilterChip';
import { EmptyState } from '@/components/common/EmptyState';
import { WorldCard } from './WorldCard';

const AVAILABLE = animeWorlds.filter((w) => w.status === 'available');
const COMING_SOON = animeWorlds.filter((w) => w.status === 'coming_soon');
// Calcolati una volta al modulo: i dati sono statici, quindi identici su server e client.
const GENRES = availableGenreTags(AVAILABLE);
const HAS_3D = AVAILABLE.some((w) => countWorldScenes(w.id) > 0);

/**
 * Catalogo dei mondi disponibili: ordine alfabetico (titolo localizzato), mondo della Hero in evidenza, filtri
 * combinabili (genere dai `tags`, scene 3D), ricerca per titolo, prime 12 card poi "Mostra altri". Le card oltre
 * le 12 sono nell'HTML con `hidden` anche in SSR (ogni link è crawlabile; primo render identico sul client).
 */
export function WorldCatalog() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const [query, setQuery] = useState('');
  const [genres, setGenres] = useState<string[]>([]);
  const [only3d, setOnly3d] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  const ordered = useMemo(
    () => orderCatalog(AVAILABLE, (w) => getLocalizedText(w.title, locale), locale, homeData.heroWorldId),
    [locale],
  );
  const matches = useMemo(() => {
    let list = filterCatalog(ordered, { genres, only3d }, countWorldScenes);
    if (query.trim()) {
      const ids = new Set(searchWorlds(query, list, locale).map((r) => r.id));
      list = list.filter((w) => ids.has(w.id));
    }
    return list;
  }, [ordered, genres, only3d, query, locale]);

  const filtering = query.trim().length > 0 || genres.length > 0 || only3d;
  const slice = sliceCatalog(matches.length, { expanded, filtering });

  // Dopo "Mostra altri" il focus va alla prima card rivelata (altrimenti resterebbe sul pulsante, ormai rimosso).
  const focusReveal = useRef(false);
  useEffect(() => {
    if (!expanded || !focusReveal.current) return;
    focusReveal.current = false;
    listRef.current?.querySelector<HTMLAnchorElement>(`[data-catalog-index="${CATALOG_INITIAL_VISIBLE}"] a`)?.focus();
  }, [expanded]);

  const toggleGenre = (tag: string) =>
    setGenres((cur) => (cur.includes(tag) ? cur.filter((g) => g !== tag) : [...cur, tag]));
  const clear = () => {
    setQuery('');
    setGenres([]);
    setOnly3d(false);
  };
  const showFilters = GENRES.length > 0 || HAS_3D;

  return (
    <div className="max-w-6xl mx-auto px-6 pt-12 pb-16">
      <section aria-labelledby={HOME_WORLDS_ID} className="flex flex-col gap-6">
        <header className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <h2 id={HOME_WORLDS_ID} className="font-display text-2xl md:text-3xl text-fg-strong scroll-mt-4">
              {t('home.worldsHeading')}
            </h2>
            <p className="text-sm text-fg max-w-md">{t('home.worldsLead')}</p>
          </div>
          <div className="w-full sm:w-72">
            <label htmlFor="search-worlds" className="sr-only">
              {t('home.searchLabel')}
            </label>
            <input
              id="search-worlds"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('home.searchWorldsPlaceholder')}
              className="field"
            />
          </div>
        </header>

        {showFilters && (
          <div role="group" aria-label={t('home.filtersLabel')} className="flex flex-wrap items-center gap-2">
            {GENRES.map((tag) => (
              <FilterChip key={tag} active={genres.includes(tag)} onToggle={() => toggleGenre(tag)}>
                {getTagLabel(tag, locale)}
              </FilterChip>
            ))}
            {HAS_3D && (
              <FilterChip active={only3d} onToggle={() => setOnly3d((v) => !v)} variant="ember">
                {t('home.filter3d')}
              </FilterChip>
            )}
            {filtering && (
              <button
                type="button"
                onClick={clear}
                className="min-h-8 px-2 text-xs font-semibold text-interactive underline underline-offset-2"
              >
                {t('home.clearFilters')}
              </button>
            )}
          </div>
        )}

        <p aria-live="polite" className="text-sm text-fg">
          {t('home.resultCount', { count: matches.length })}
        </p>

        {matches.length > 0 ? (
          <ul ref={listRef} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {matches.map((w, i) => (
              <WorldCard
                key={w.id}
                world={w}
                index={i}
                eager={i < 3}
                featured={i === 0 && w.id === homeData.heroWorldId}
                hidden={i >= slice.visibleCount}
              />
            ))}
          </ul>
        ) : (
          <div className="rounded-xl border border-line bg-surface p-10">
            <EmptyState
              title={t('home.emptyTitle')}
              description={t('home.emptyDescription')}
              action={
                filtering ? (
                  <button type="button" onClick={clear} className="btn-ghost text-sm">
                    {t('home.clearFilters')}
                  </button>
                ) : undefined
              }
            />
          </div>
        )}

        {slice.canExpand && (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                focusReveal.current = true;
                setExpanded(true);
              }}
              aria-expanded={expanded}
              className="rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-fg-strong hover:border-interactive"
            >
              {t('home.showMore', { count: slice.hiddenCount })}
            </button>
          </div>
        )}

        {COMING_SOON.length > 0 && (
          // Riga compatta di link HTML reali alle pagine "in arrivo" (nessuna griglia). In M8 punterà alla Roadmap.
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm text-fg">
            <span className="font-semibold text-fg-strong">{t('home.comingSoonLabel')}</span>
            <ul className="flex flex-wrap gap-x-4 gap-y-1">
              {COMING_SOON.map((w) => (
                <li key={w.id}>
                  <Link
                    to={worldPath(lang, w)}
                    className="inline-flex min-h-6 items-center text-interactive underline underline-offset-2 hover:text-fg-strong"
                  >
                    {getLocalizedText(w.title, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
