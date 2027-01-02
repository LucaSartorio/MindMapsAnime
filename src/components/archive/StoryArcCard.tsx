import { memo } from 'react';
import type { StoryArc, WorldDataset } from '@/types';
import { Badge } from '@/components/common/Badge';
import { CanonPill, ReferencePill } from '@/components/common/StatusPill';
import { EntityImage } from '@/components/common/EntityImage';
import { cn } from '@/lib/cn';
import { CardLink } from '@/components/seo/CardLink';
import { entityPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { formatMediaRefs } from '@/lib/mediaRefs';
import { useTranslation } from 'react-i18next';

interface StoryArcCardProps {
  arc: StoryArc;
  dataset: WorldDataset;
  active?: boolean;
  onSelect: (id: string) => void;
}

function StoryArcCardComponent({
  arc,
  dataset,
  active,
  onSelect,
}: StoryArcCardProps) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const eventCount = dataset.events.filter((e) => e.arcId === arc.id).length;
  const locCount = (arc.locationIds ?? []).length;
  const charCount = (arc.characterIds ?? []).length;
  const name = getLocalizedText(arc.localizedName, locale) || arc.name;
  const saga = getLocalizedText(arc.saga, locale);
  // Capitoli/episodi dai dati (gli stessi della pagina dell'arco): utili a chi cerca "archi in ordine".
  const media = [
    arc.mangaChapters?.length && `${t('modals.manga')}: ${formatMediaRefs(arc.mangaChapters, dataset.world, locale)}`,
    arc.animeEpisodes?.length && `${t('modals.anime')}: ${formatMediaRefs(arc.animeEpisodes, dataset.world, locale)}`,
  ].filter((x): x is string => !!x);

  return (
    <CardLink
      href={entityPath(lang, dataset, 'arcs', arc.id)!}
      onOpen={() => onSelect(arc.id)}
      className={cn('flex h-full flex-col gap-2 overflow-hidden rounded-xl border border-line bg-surface p-3 text-left transition hover:border-wa-ui', active && 'border-wa-ui')}
    >
      <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-widest text-fg">
        <span className="font-bold text-wa-text">#{arc.order}</span>
        {saga && <span>{saga}</span>}
      </div>
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
          <EntityImage kind="arc" id={arc.id} name={name} />
        </div>
        <h3 className="min-w-0 flex-1 font-sans text-base font-bold leading-tight text-fg-strong">{name}</h3>
      </div>
        <p className="text-sm leading-relaxed text-fg line-clamp-3">
          {getLocalizedText(arc.description, locale)}
        </p>
        {media.length > 0 && <p className="text-xs text-fg">{media.join(' · ')}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5">
          <CanonPill canon={arc.canon} />
          {arc.referenceStatus && (
            <ReferencePill status={arc.referenceStatus} />
          )}
          <Badge>{t('modals.eventCount', { count: eventCount })}</Badge>
          {locCount > 0 && (
            <Badge>{t('modals.locationCount', { count: locCount })}</Badge>
          )}
          {charCount > 0 && (
            <Badge>{t('modals.characterCount', { count: charCount })}</Badge>
          )}
        </div>
    </CardLink>
  );
}

export const StoryArcCard = memo(StoryArcCardComponent);
