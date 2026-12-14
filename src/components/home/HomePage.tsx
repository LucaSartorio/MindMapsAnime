import { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { HOME_WORLDS_ID } from '@/seo/paths';
import { useTranslation } from 'react-i18next';
import { animeWorlds } from '@/data/worlds';
import { searchWorlds } from '@/lib/search';
import { HeroSection } from './HeroSection';
import { StatsBand } from './StatsBand';
import { WorldGrid } from './WorldGrid';
import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/common/Card';
import { Seo } from '@/components/seo/Seo';
import { useLocaleStore } from '@/store/useLocaleStore';

/**
 * Ordine della griglia: prima i mondi esplorabili, poi quelli "in arrivo".
 * Tutti i mondi disponibili sono sempre visibili (e quindi raggiungibili con
 * link HTML reali, anche dai crawler); il "Mostra tutti" nasconde solo gli
 * "in arrivo" in eccesso. Un nuovo mondo disponibile compare da solo.
 */
const ORDERED_WORLDS = [
  ...animeWorlds.filter((w) => w.status === 'available'),
  ...animeWorlds.filter((w) => w.status === 'coming_soon'),
];
const INITIAL_VISIBLE = Math.max(3, ORDERED_WORLDS.filter((w) => w.status === 'available').length);

export function HomePage() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const location = useLocation();
  // Il router non scorre alle ancore: footer e bottom bar puntano alla sezione mondi (`homeWorldsPath`).
  useEffect(() => {
    if (location.hash === `#${HOME_WORLDS_ID}`) {
      document.getElementById(HOME_WORLDS_ID)?.scrollIntoView({ block: 'start' });
    }
  }, [location.key, location.hash]);
  const [query, setQuery] = useState('');
  const [showAll, setShowAll] = useState(false);
  const filteredWorlds = useMemo(() => {
    if (!query.trim()) return ORDERED_WORLDS;
    const results = searchWorlds(query, ORDERED_WORLDS, locale);
    const ids = new Set(results.map((r) => r.id));
    return ORDERED_WORLDS.filter((w) => ids.has(w.id));
  }, [query, locale]);

  // Durante una ricerca mostriamo tutti i risultati (il filtro non va limitato);
  // altrimenti solo i primi `INITIAL_VISIBLE` finché non si espande.
  const isSearching = query.trim().length > 0;
  const collapsed = !isSearching && !showAll;
  const visibleWorlds = collapsed
    ? filteredWorlds.slice(0, INITIAL_VISIBLE)
    : filteredWorlds;
  const canToggle = !isSearching && filteredWorlds.length > INITIAL_VISIBLE;

  return (
    <div>
      <Seo />
      <HeroSection />
      <StatsBand />


      <div className="max-w-6xl mx-auto px-6 pt-12 pb-24">
        <section aria-labelledby="worlds-heading" className="flex flex-col gap-6">
          <header className="flex items-end justify-between flex-wrap gap-4">
            <div>
              <h2
                id={HOME_WORLDS_ID}
                className="font-display text-2xl md:text-3xl text-ink-100 scroll-mt-4"
              >
                {t('home.worldsHeading')}
              </h2>
              <p className="text-sm text-ink-300 max-w-md">
                {t('home.worldsLead')}
              </p>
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
                className="w-full panel-soft px-3 py-2 text-sm placeholder-ink-300 focus:border-chakra-500"
              />
            </div>
          </header>

          {filteredWorlds.length > 0 ? (
            <WorldGrid worlds={visibleWorlds} />
          ) : (
            <Card className="p-10">
              <EmptyState
                title={t('home.emptyTitle')}
                description={t('home.emptyDescription')}
              />
            </Card>
          )}

          {canToggle && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className="panel-soft px-5 py-2.5 text-sm text-ink-100 hover:border-chakra-500/60 hover:text-fg-strong transition inline-flex items-center gap-2"
              >
                {showAll
                  ? t('home.showLess')
                  : t('home.showAll', { count: filteredWorlds.length })}
                <span aria-hidden className="text-chakra-300">
                  {showAll ? '▲' : '▼'}
                </span>
              </button>
            </div>
          )}
        </section>

        <section className="mt-16 grid gap-6 md:grid-cols-3">
          <Card className="p-5">
            <h3 className="font-display text-lg text-ink-100 mb-2">
              {t('home.featureMapTitle')}
            </h3>
            <p className="text-sm text-ink-300 leading-relaxed">
              {t('home.featureMapBody')}
            </p>
          </Card>
          <Card className="p-5">
            <h3 className="font-display text-lg text-ink-100 mb-2">
              {t('home.featureTimelineTitle')}
            </h3>
            <p className="text-sm text-ink-300 leading-relaxed">
              {t('home.featureTimelineBody')}
            </p>
          </Card>
          <Card className="p-5">
            <h3 className="font-display text-lg text-ink-100 mb-2">
              {t('home.featureExtensibleTitle')}
            </h3>
            <p className="text-sm text-ink-300 leading-relaxed">
              {t('home.featureExtensibleBody')}
            </p>
          </Card>
        </section>
      </div>
    </div>
  );
}
