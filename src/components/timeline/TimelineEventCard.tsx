import type { TimelineEvent, WorldDataset } from '@/types';
import { EntityImage } from '@/components/common/EntityImage';
import { CanonPill, ReferencePill } from '@/components/common/StatusPill';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { cn } from '@/lib/cn';
import { findLocation } from '@/lib/entities';

interface TimelineEventCardProps {
  event: TimelineEvent;
  dataset: WorldDataset;
  active?: boolean;
}

/** Card singolo evento timeline. Cliccando apre modal dedicata. */
export function TimelineEventCard({
  event,
  dataset,
  active,
}: TimelineEventCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const openEventModal = useUiStore((s) => s.openEventModal);
  const setSelectedLocation = useMapStore((s) => s.setSelectedLocation);
  const setActiveMapLevel = useMapStore((s) => s.setActiveMapLevel);
  const location = findLocation(dataset, event.locationId);

  function handleClick() {
    if (location) {
      setActiveMapLevel(location.mapLevelId);
      setSelectedLocation(location.id);
    }
    openEventModal(event.id);
  }

  const title = getLocalizedText(event.title, locale);
  const period = getLocalizedText(event.period, locale);
  const description = getLocalizedText(event.description, locale);

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'snap-start min-w-[260px] max-w-[260px] text-left panel-soft p-3 transition',
        // Stato attivo non solo cromatico: anello di 2 px (spessore) + aria-current.
        active
          ? 'border-brand ring-2 ring-brand'
          : 'hover:border-interactive',
      )}
    >
      <div className="flex items-center justify-between text-[10px] uppercase tracking-widest text-fg mb-1 font-mono">
        <span>#{event.order}</span>
        <span>{period}</span>
      </div>
      <span className="float-right ml-2 block w-16 overflow-hidden rounded-lg" style={{ aspectRatio: '4 / 3' }}>
        <EntityImage kind="event" id={event.id} name="" />
      </span>
      <h4 className="text-sm font-semibold text-fg line-clamp-2">
        {title}
      </h4>
      <p className="mt-1 text-xs text-fg line-clamp-3 leading-relaxed">
        {description}
      </p>
      <div className="mt-2 flex flex-wrap gap-1">
        <CanonPill canon={event.canon} />
        <ReferencePill status={event.referenceStatus} />
        {location && (
          <span className="chip text-[10px]">
            <span className="text-interactive">⌖</span>{' '}
            {getLocalizedText(location.localizedName, locale) || location.name}
          </span>
        )}
      </div>
    </button>
  );
}
