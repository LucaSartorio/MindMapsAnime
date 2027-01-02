import { useNavigate } from 'react-router-dom';
import { BattleOutcomeLine } from '@/components/battles/BattleList';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import { Modal } from '@/components/common/Modal';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { Button } from '@/components/common/Button';
import { YouTubeEmbed } from '@/components/common/YouTubeEmbed';
import { CanonPill, ReferencePill } from '@/components/common/StatusPill';
import { useMapStore, useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText, getEntityDisplayName } from '@/utils/localization';
import { formatMediaRefs } from '@/lib/mediaRefs';
import {
  findArc,
  findCharacter,
  findEvent,
  findFaction,
  findLocation,
} from '@/lib/entities';
import { mapPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface TimelineEventDetailsModalProps {
  dataset: WorldDataset;
  eventId: string;
}

export function TimelineEventDetailsModal({
  dataset,
  eventId,
}: TimelineEventDetailsModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();
  const event = findEvent(dataset, eventId);
  const close = useUiStore((s) => s.closeModal);
  const openLocation = useUiStore((s) => s.openLocationModal);
  const openCharacter = useUiStore((s) => s.openCharacterModal);
  const openArc = useUiStore((s) => s.openArcModal);
  const openFaction = useUiStore((s) => s.openFactionModal);
  const setActiveMapLevel = useMapStore((s) => s.setActiveMapLevel);
  const setSelectedLocation = useMapStore((s) => s.setSelectedLocation);
  const navigate = useNavigate();
  const seoLang = useSeoLang();

  if (!event) {
    return (
      <Modal open onClose={close} title={t("modals.notFound")} size="sm">
        <p>{t("modals.invalidRef")}</p>
      </Modal>
    );
  }

  const arc = findArc(dataset, event.arcId);
  const location = findLocation(dataset, event.locationId);
  const otherLocations = (event.locationIds ?? [])
    .filter((id) => id !== event.locationId)
    .map((id) => findLocation(dataset, id))
    .filter((l): l is NonNullable<typeof l> => !!l);
  const characters = (event.characterIds ?? [])
    .map((id) => findCharacter(dataset, id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const factions = (event.factionIds ?? [])
    .map((id) => findFaction(dataset, id))
    .filter((f): f is NonNullable<typeof f> => !!f);

  const hasReferences =
    (event.mangaChapters?.length ?? 0) > 0 ||
    (event.animeEpisodes?.length ?? 0) > 0;
  const isVerified = event.referenceStatus === 'verified';

  return (
    <Modal
      open
      onClose={close}
      media={<EntityImage kind="event" id={event.id} name={getLocalizedText(event.title, locale)} />}
      eyebrow={`${t('modals.event')} · ${getLocalizedText(event.period, locale)}`}
      title={getLocalizedText(event.title, locale)}
      badges={
        <>
          <Badge>#{event.order}</Badge>
          <CanonPill canon={event.canon} />
          <ReferencePill status={event.referenceStatus} />
        </>
      }
      footer={
        <>
          {location && (
            <Button
              variant="ghost"
              onClick={() => {
                setActiveMapLevel(location.mapLevelId);
                setSelectedLocation(location.id);
                navigate(mapPath(seoLang, dataset));
                close();
              }}
            >
              {t("modals.centerOnMap")}
            </Button>
          )}
          <Button variant="primary" onClick={close}>
            {t("modals.close")}
          </Button>
        </>
      }
    >
      <p className="leading-relaxed">
        {getLocalizedText(event.description, locale)}
      </p>

      {!isVerified && (
        <div className="rounded-md border border-yellow-700/40 bg-yellow-900/20 px-3 py-2 text-xs text-yellow-200">
          {t("modals.needsVerificationEvent")}
        </div>
      )}

      {arc && (
        <button
          type="button"
          onClick={() => openArc(arc.id)}
          className="panel-soft p-3 w-full text-left hover:border-chakra-500/60"
        >
          <p className="text-[10px] uppercase tracking-widest text-chakra-300 font-mono">
            {t("modals.arcLabel")}
          </p>
          <p className="text-ink-100 mt-0.5">{getLocalizedText(arc.localizedName, locale) || arc.name}</p>
        </button>
      )}

      {location && (
        <button
          type="button"
          onClick={() => openLocation(location.id)}
          className="panel-soft p-3 w-full text-left hover:border-chakra-500/60"
        >
          <p className="text-[10px] uppercase tracking-widest text-chakra-300 font-mono">
            {t("modals.location")}
          </p>
          <p className="text-ink-100 mt-0.5">{getLocalizedText(location.localizedName, locale) || location.name}</p>
        </button>
      )}

      {otherLocations.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.relatedLocations")}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {otherLocations.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => openLocation(l.id)}
                className="chip hover:border-chakra-500/70 hover:text-fg-strong"
              >
                {getLocalizedText(l.localizedName, locale) || l.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {hasReferences && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.references")}
          </h3>
          {event.mangaChapters?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.manga')}:</strong> {formatMediaRefs(event.mangaChapters, dataset.world, locale)}
            </p>
          ) : null}
          {event.animeEpisodes?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.anime')}:</strong> {formatMediaRefs(event.animeEpisodes, dataset.world, locale)}
            </p>
          ) : null}
        </section>
      )}

      {event.battle && (
        <BattleOutcomeLine
          dataset={dataset}
          event={event}
          renderName={(id, label) => (
            <button type="button" onClick={() => openCharacter(id)} className="text-chakra-300 hover:underline">
              {label}
            </button>
          )}
        />
      )}

      {characters.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.relatedCharacters")}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {characters.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => openCharacter(c.id)}
                className="chip hover:border-chakra-500/70 hover:text-fg-strong"
              >
                {getEntityDisplayName(c, locale)}
              </button>
            ))}
          </div>
        </section>
      )}

      {event.battleVideoUrl && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.battle")}
          </h3>
          <YouTubeEmbed
            url={event.battleVideoUrl}
            title={getLocalizedText(event.title, locale)}
          />
        </section>
      )}

      {factions.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.relatedClans")}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {factions.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => openFaction(f.id)}
                className="chip-accent hover:border-chakra-300 hover:text-fg-strong"
              >
                {f.name}
              </button>
            ))}
          </div>
        </section>
      )}
    </Modal>
  );
}
