import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import type { ResolvedPage } from '@/seo/metadata';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { StoryArcCard } from './StoryArcCard';
import { EmptyState } from '@/components/common/EmptyState';
import { ArchiveHead, ArchiveToolbar, ARCHIVE_SELECT } from './ArchiveParts';
import { SourceNotice } from '@/components/common/SourceNotice';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { arcSeries, matchesSelectedSeries } from '@/lib/series';

interface StoryArcsPageProps {
  dataset: WorldDataset;
  /** Pagina risolta (breadcrumb crawlabile). */
  resolved?: ResolvedPage;
}

export function StoryArcsPage({ dataset, resolved }: StoryArcsPageProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const [params] = useSearchParams();
  const initialId = params.get('id');
  const [query, setQuery] = useState('');
  // Differita: i tasti dipingono subito, il refiltro gira a bassa priorità.
  const deferredQuery = useDeferredValue(query);
  const [saga, setSaga] = useState('');
  const openArcModal = useUiStore((s) => s.openArcModal);
  const filters = useMapStore((s) => s.filters);

  useEffect(() => {
    if (initialId) openArcModal(initialId);
  }, [initialId, openArcModal]);

  const sagas = useMemo(
    () =>
      Array.from(
        new Set(
          dataset.arcs
            .map((a) => getLocalizedText(a.saga, locale))
            .filter(Boolean),
        ),
      ),
    [dataset.arcs, locale],
  );

  const items = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return [...dataset.arcs]
      .sort((a, b) => a.order - b.order)
      .filter((a) => {
        if (!matchesSelectedSeries(arcSeries(a, dataset), filters.series)) return false;
        if (saga && getLocalizedText(a.saga, locale) !== saga) return false;
        if (q) {
          const desc = getLocalizedText(a.description, locale).toLowerCase();
          const name = (
            getLocalizedText(a.localizedName, locale) || a.name
          ).toLowerCase();
          if (!name.includes(q) && !desc.includes(q)) return false;
        }
        return true;
      });
  }, [dataset, filters.series, deferredQuery, saga, locale]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {resolved && <Breadcrumbs resolved={resolved} />}
      <ArchiveHead
        eyebrow={getLocalizedText(dataset.world.title, locale)}
        title={t('seoPages.arcsH1', { world: getLocalizedText(dataset.world.title, locale) })}
        lead={<>
            {t('arcs.archiveLead')}
            {sagas.length > 1 &&
              ` ${t('seoPages.arcsSagas', { count: dataset.arcs.length, sagas: sagas.length, list: sagas.join(', ') })}`}
          </>}
      />

      <ArchiveToolbar
        query={query}
        onQuery={setQuery}
        placeholder={t('arcs.searchPlaceholder')}
        shown={items.length}
        total={dataset.arcs.length}
      >
        <select
          value={saga}
          onChange={(e) => setSaga(e.target.value)}
          className={ARCHIVE_SELECT}
          aria-label={t('arcs.sagaFilterAria')}
        >
          <option value="">{t('arcs.sagaFilterAll')}</option>
          {sagas.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </ArchiveToolbar>

      <h2 className="font-sans text-xl font-bold text-fg-strong">{t('seoPages.arcsListTitle')}</h2>

      {items.length === 0 ? (
        <EmptyState
          title={t('arcs.empty')}
          description={t('arcs.emptyDescription')}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((a) => (
            <li key={a.id} className="cv-auto">
              <StoryArcCard
                arc={a}
                dataset={dataset}
                onSelect={openArcModal}
              />
            </li>
          ))}
        </ul>
      )}

      <SourceNotice />
    </div>
  );
}
