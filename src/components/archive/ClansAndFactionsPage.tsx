import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import type { ResolvedPage } from '@/seo/metadata';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { ClanFactionCard } from './ClanFactionCard';
import { FeaturedStrip, type FeaturedTile } from './FeaturedStrip';
import { EntityImage } from '@/components/common/EntityImage';
import { EmptyState } from '@/components/common/EmptyState';
import { ArchiveHead, ArchiveToolbar, archiveGridClass, type ArchiveView } from './ArchiveParts';
import { FilterChip } from '@/components/filters/FilterChip';
import { SourceNotice } from '@/components/common/SourceNotice';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getFactionTypeLabel, getLocalizedText } from '@/utils/localization';
import { getFactionsTerm, getFeaturedIds, humanizeId } from '@/lib/worldConfig';
import { filterFactionsBySeries } from '@/lib/filters';

interface ClansAndFactionsPageProps {
  dataset: WorldDataset;
  /** Pagina risolta (breadcrumb crawlabile). */
  resolved?: ResolvedPage;
}

/**
 * Etichette i18n note per i tipi di fazione. I tipi presentati vengono
 * derivati dal dataset (solo quelli realmente usati dal mondo); tipi
 * sconosciuti ottengono un'etichetta "humanizzata" automaticamente.
 */
const FACTION_TYPE_ORDER = ['squad', 'crew', 'clan', 'division', 'school', 'organization', 'army', 'group', 'village', 'vessel', 'race', 'concept'];
const FACTION_TYPE_TKEY: Record<string, string> = {
  squad: 'clans.types.squad',
  clan: 'clans.types.clan',
  division: 'clans.types.division',
  school: 'clans.types.school',
  crew: 'clans.types.crew',
  organization: 'clans.types.organization',
  army: 'clans.types.army',
  group: 'clans.types.group',
  village: 'clans.types.village',
  vessel: 'clans.types.vessel',
  race: 'clans.types.race',
  concept: 'clans.types.concept',
};

export function ClansAndFactionsPage({ dataset, resolved }: ClansAndFactionsPageProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const [params] = useSearchParams();
  const initialId = params.get('id');
  const [filter, setFilter] = useState<string>('');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<ArchiveView>('grid');
  // Differita: i tasti dipingono subito, il refiltro gira a bassa priorità.
  const deferredQuery = useDeferredValue(query);
  const openFactionModal = useUiStore((s) => s.openFactionModal);
  const filters = useMapStore((s) => s.filters);

  useEffect(() => {
    if (initialId) openFactionModal(initialId);
  }, [initialId, openFactionModal]);

  // Tipi di fazione realmente presenti nel mondo attivo, in ordine canonico
  // (i tipi extra non noti vengono comunque inclusi in coda).
  const typeOptions = useMemo(() => {
    const present = new Set(dataset.factions.map((f) => f.type));
    const known = FACTION_TYPE_ORDER.filter((tp) => present.has(tp));
    const extra = [...present].filter((tp) => !FACTION_TYPE_ORDER.includes(tp));
    const ordered = [...known, ...extra];
    const label = (tp: string) =>
      FACTION_TYPE_TKEY[tp] ? t(FACTION_TYPE_TKEY[tp]) : humanizeId(tp);
    return [
      { value: '', label: t('clans.types.all') },
      ...ordered.map((tp) => ({ value: tp, label: label(tp) })),
    ];
  }, [dataset.factions, t]);

  const featuredOrder = useMemo(
    () => getFeaturedIds(dataset.world, 'factions'),
    [dataset.world],
  );

  const items = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const bySeries = filterFactionsBySeries(dataset.factions, filters, dataset);
    return bySeries
      .filter((f) => {
        if (filter && f.type !== filter) return false;
        if (q) {
          const desc = getLocalizedText(f.description, locale).toLowerCase();
          if (!f.name.toLowerCase().includes(q) && !desc.includes(q))
            return false;
        }
        return true;
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [dataset, filters, filter, deferredQuery, locale]);

  /** Vetrina clan: prende dalla whitelist in ordine, intersecando con
   *  quanto è presente nel dataset filtrato per serie. Vuota se l'utente
   *  sta cercando o filtrando per tipo. */
  const featuredItems: FeaturedTile[] = useMemo(() => {
    if (deferredQuery.trim() || filter) return [];
    const bySeries = filterFactionsBySeries(dataset.factions, filters, dataset);
    const map = new Map(bySeries.map((f) => [f.id, f]));
    const ranked = featuredOrder
      .map((id) => map.get(id))
      .filter((f): f is NonNullable<typeof f> => !!f)
      .slice(0, 6);
    return ranked.map((f) => {
      const name = getLocalizedText(f.localizedName, locale) || f.name;
      const village = f.villageLocationId
        ? dataset.locations.find((l) => l.id === f.villageLocationId)
        : undefined;
      return {
        id: f.id,
        title: name,
        subtitle: village
          ? getLocalizedText(village.localizedName, locale) || village.name
          : undefined,
        caption: getFactionTypeLabel(f.type, locale) || humanizeId(f.type),
        image: (
          <EntityImage
            kind="clan"
            id={f.id}
            name={name}
            villageId={f.villageLocationId}
            fit="cover"
          />
        ),
        onClick: () => openFactionModal(f.id),
      };
    });
  }, [dataset, filters, locale, deferredQuery, filter, openFactionModal, featuredOrder]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {resolved && <Breadcrumbs resolved={resolved} />}
      <ArchiveHead
        eyebrow={getLocalizedText(dataset.world.title, locale)}
        title={t('seoPages.factionsH1', {
          world: getLocalizedText(dataset.world.title, locale),
          term: getFactionsTerm(dataset.world, locale, t('clans.archiveTitle')),
        })}
        lead={t('clans.archiveLead')}
      />

      <ArchiveToolbar
        query={query}
        onQuery={setQuery}
        placeholder={t('clans.searchPlaceholder')}
        shown={items.length}
        total={dataset.factions.length}
        view={view}
        onView={setView}
      >
        <div role="group" aria-label={t('clans.archiveTitle')} className="flex flex-wrap gap-1.5">
          {typeOptions.map((tk) => (
            <FilterChip key={tk.value || 'all'} active={filter === tk.value} onToggle={() => setFilter(tk.value)}>
              {tk.label}
            </FilterChip>
          ))}
        </div>
      </ArchiveToolbar>

      <FeaturedStrip
        title={t('clans.featuredTitle')}
        hint={t('clans.featuredHint')}
        items={featuredItems}
      />

      {items.length === 0 ? (
        <EmptyState
          title={t('clans.empty')}
          description={t('clans.emptyDescription')}
        />
      ) : (
        <ul className={archiveGridClass(view, 'sm:grid-cols-2 lg:grid-cols-3')}>
          {items.map((f) => (
            <li key={f.id} className="cv-auto">
              <ClanFactionCard
                faction={f}
                dataset={dataset}
                onSelect={openFactionModal}
              />
            </li>
          ))}
        </ul>
      )}

      <SourceNotice />
    </div>
  );
}
