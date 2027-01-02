import type { WorldDataset } from '@/types';
import { useNavigate } from 'react-router-dom';
import { Modal } from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { Button } from '@/components/common/Button';
import { CanonPill, ReferencePill } from '@/components/common/StatusPill';
import { useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText, getEntityDisplayName } from '@/utils/localization';
import { formatMediaRefs } from '@/lib/mediaRefs';
import { findArc, findCharacter, findLocation } from '@/lib/entities';
import { buildRelationGroups } from '@/lib/relationGroups';
import { RelationsPanel } from '@/components/common/RelationsPanel';
import { useOpenEntityRef } from '@/lib/useOpenEntityRef';
import { mapPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface StoryArcDetailsModalProps {
  dataset: WorldDataset;
  arcId: string;
}

export function StoryArcDetailsModal({
  dataset,
  arcId,
}: StoryArcDetailsModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();
  const arc = findArc(dataset, arcId);
  const close = useUiStore((s) => s.closeModal);
  const openLocation = useUiStore((s) => s.openLocationModal);
  const openCharacter = useUiStore((s) => s.openCharacterModal);
  const openEvent = useUiStore((s) => s.openEventModal);
  const openStory = useUiStore((s) => s.openStory);
  const openRef = useOpenEntityRef();
  const navigate = useNavigate();
  const seoLang = useSeoLang();

  if (!arc) {
    return (
      <Modal open onClose={close} title={t("modals.notFound")} size="sm">
        <p>{t("modals.invalidRef")}</p>
      </Modal>
    );
  }

  const locations = (arc.locationIds ?? [])
    .map((id) => findLocation(dataset, id))
    .filter((l): l is NonNullable<typeof l> => !!l);
  const characters = (arc.characterIds ?? [])
    .map((id) => findCharacter(dataset, id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const events = dataset.events
    .filter((e) => e.arcId === arc.id)
    .sort((a, b) => a.order - b.order);

  // Relazioni dal knowledge graph: escludo ciò che la scheda già mostra
  // esplicitamente (luoghi, personaggi, eventi) → restano saga, fazioni, rotte.
  const relationGroups = buildRelationGroups(
    dataset,
    { type: 'arc', id: arc.id },
    t,
    locale,
    ['places', 'characters', 'events'],
  );

  return (
    <Modal
      open
      onClose={close}
      media={<EntityImage kind="arc" id={arc.id} name={getLocalizedText(arc.localizedName, locale) || arc.name} />}
      eyebrow={arc.saga ? t('modals.saga', { saga: getLocalizedText(arc.saga, locale) }) : t('modals.storyArc')}
      title={getLocalizedText(arc.localizedName, locale) || arc.name}
      badges={
        <>
          <Badge>#{arc.order}</Badge>
          <CanonPill canon={arc.canon} />
          {arc.referenceStatus && <ReferencePill status={arc.referenceStatus} />}
          <Badge>{t("modals.eventCount", { count: events.length })}</Badge>
        </>
      }
      footer={
        <>
          {events.length > 0 && (
            <Button
              variant="ember"
              onClick={() => {
                openStory(arc.id);
                navigate(mapPath(seoLang, dataset));
              }}
            >
              ▶ {t('map.story.start')}
            </Button>
          )}
          <Button variant="primary" onClick={close}>
            {t('modals.close')}
          </Button>
        </>
      }
    >
      <p className="leading-relaxed">
        {getLocalizedText(arc.description, locale)}
      </p>

      {(arc.mangaChapters?.length || arc.animeEpisodes?.length) ? (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t("modals.references")}
          </h3>
          {arc.mangaChapters?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.manga')}:</strong> {formatMediaRefs(arc.mangaChapters, dataset.world, locale)}
            </p>
          ) : null}
          {arc.animeEpisodes?.length ? (
            <p className="text-ink-300">
              <strong>{t('modals.anime')}:</strong> {formatMediaRefs(arc.animeEpisodes, dataset.world, locale)}
            </p>
          ) : null}
        </section>
      ) : (
        arc.referenceStatus !== 'verified' && (
          <div className="rounded-md border border-yellow-700/40 bg-yellow-900/20 px-3 py-2 text-xs text-yellow-200">
            {t('modals.needsVerification')}
          </div>
        )
      )}

      {locations.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.relatedLocations')}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {locations.map((l) => (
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

      {events.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.arcEvents')}
          </h3>
          <ol className="space-y-1.5">
            {events.map((e) => (
              <li key={e.id}>
                <button
                  type="button"
                  onClick={() => openEvent(e.id)}
                  className="text-left w-full panel-soft px-3 py-2 hover:border-chakra-500/60 flex items-center gap-2"
                >
                  <Badge>#{e.order}</Badge>
                  <span className="text-ink-100 text-sm flex-1 truncate">
                    {getLocalizedText(e.title, locale)}
                  </span>
                  <span className="text-[11px] text-ink-300">
                    {getLocalizedText(e.period, locale)}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}

      <RelationsPanel dataset={dataset} groups={relationGroups} onOpen={openRef} />
    </Modal>
  );
}
