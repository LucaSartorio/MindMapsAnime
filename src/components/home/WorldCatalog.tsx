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
  featuredAt,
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
import { SectionHead } from './SectionHead';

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

  // Alfabetico → filtri/ricerca → solo dopo l'ordine con il mondo in evidenza in terza posizione.
  const alphabetical = useMemo(
    () => orderCatalog(AVAILABLE, (w) => getLocalizedText(w.title, locale), locale),
    [locale],
  );
  const matches = useMemo(() => {
    let list = filterCatalog(alphabetical, { genres, only3d }, countWorldScenes);
    if (query.trim()) {
      const ids = new Set(searchWorlds(query, list, locale).map((r) => r.id));
      list = list.filter((w) => ids.has(w.id));
    }
    return orderCatalog(list, (w) => getLocalizedText(w.title, locale), locale, homeData.heroWorldId);
  }, [alphabetical, genres, only3d, query, locale]);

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
    <div className="max-w-[82rem] mx-auto px-6 pt-12 pb-16">
      <section aria-labelledby={HOME_WORLDS_ID} className="flex flex-col gap-6">
        <SectionHead
          index="01"
          eyebrow={t('home.collectionEyebrow')}
          id={HOME_WORLDS_ID}
          title={t('home.worldsHeading')}
          lead={t('home.worldsLead')}
        />

        <div>
          <label htmlFor="search-worlds" className="sr-only">
            {t('home.searchLabel')}
          </label>
          <div className="relative">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              strokeLinecap="round"
              aria-hidden
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-fg-muted"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <input
              id="search-worlds"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('home.searchWorldsPlaceholder')}
              className="field pl-10 w-full"
            />
          </div>
        </div>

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
          <ul ref={listRef} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {matches.map((w, i) => (
              <WorldCard
                key={w.id}
                world={w}
                index={i}
                eager={i < 3}
                featured={featuredAt(matches, i, homeData.heroWorldId)}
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
          // Disclosure nativa: i link restano nell'HTML prerenderato e funzionano senza JS. Temporanea fino a M8 (tab Roadmap).
          <details className="group rounded-xl border border-line bg-surface">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-fg-strong [&::-webkit-details-marker]:hidden">
              {t('home.comingSoonSummary', { count: COMING_SOON.length })}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="h-4 w-4 shrink-0 transition group-open:rotate-180 motion-reduce:transition-none"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 px-4 pb-4">
              {COMING_SOON.map((w) => (
                <li key={w.id}>
                  <Link
                    to={worldPath(lang, w)}
                    className="inline-flex min-h-6 items-center text-sm text-interactive underline underline-offset-2 hover:text-fg-strong"
                  >
                    {getLocalizedText(w.title, locale)}
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>
    </div>
  );
}
