import type { WorldDataset } from '@/types';
import { Modal } from '@/components/common/Modal';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { EntityImage } from '@/components/common/EntityImage';
import { ReferencePill } from '@/components/common/StatusPill';
import { useUiStore } from '@/store';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedArray, getLocalizedText, getEntityDisplayName, getFactionTypeLabel } from '@/utils/localization';
import { getAbilityTerm, humanizeId } from '@/lib/worldConfig';
import {
  findCharacter,
  findFaction,
  findJutsu,
  findLocation,
} from '@/lib/entities';
import { buildRelationGroups } from '@/lib/relationGroups';
import { RelationsPanel } from '@/components/common/RelationsPanel';
import { useOpenEntityRef } from '@/lib/useOpenEntityRef';
import { FactionGroups, FactionSuccessions } from '@/components/factions/FactionStructure';

interface FactionDetailsModalProps {
  dataset: WorldDataset;
  factionId: string;
}

export function FactionDetailsModal({
  dataset,
  factionId,
}: FactionDetailsModalProps) {
  const locale = useLocaleStore((s) => s.locale);
  const { t } = useTranslation();
  const faction = findFaction(dataset, factionId);
  const close = useUiStore((s) => s.closeModal);
  const openCharacter = useUiStore((s) => s.openCharacterModal);
  const openLocation = useUiStore((s) => s.openLocationModal);
  const openArc = useUiStore((s) => s.openArcModal);
  const openJutsu = useUiStore((s) => s.openJutsuModal);
  const openRef = useOpenEntityRef();

  if (!faction) {
    return (
      <Modal open onClose={close} title={t("modals.notFound")} size="sm">
        <p>{t("modals.invalidRef")}</p>
      </Modal>
    );
  }

  const village = findLocation(dataset, faction.villageLocationId);
  const characters = (faction.characterIds ?? [])
    .map((id) => findCharacter(dataset, id))
    .filter((c): c is NonNullable<typeof c> => !!c);
  const locations = (faction.locationIds ?? [])
    .map((id) => findLocation(dataset, id))
    .filter((l): l is NonNullable<typeof l> => !!l);
  const arcs = (faction.arcIds ?? [])
    .map((id) => dataset.arcs.find((a) => a.id === id))
    .filter((a): a is NonNullable<typeof a> => !!a);
  const jutsu = (faction.jutsuIds ?? [])
    .map((id) => findJutsu(dataset, id))
    .filter((j): j is NonNullable<typeof j> => !!j);

  // Relazioni dal graph: escludo ciò che la scheda già mostra → restano rotte/nazione.
  const relationGroups = buildRelationGroups(
    dataset,
    { type: 'faction', id: faction.id },
    t,
    locale,
    ['characters', 'places', 'arcs', 'techniques'],
  );

  return (
    <Modal
      open
      onClose={close}
      media={
        <EntityImage
          kind="clan"
          id={faction.id}
          name={getLocalizedText(faction.localizedName, locale) || faction.name}
          villageId={faction.villageLocationId}
          fit="cover"
        />
      }
      eyebrow={getFactionTypeLabel(faction.type, locale) || humanizeId(faction.type)}
      title={getLocalizedText(faction.localizedName, locale) || faction.name}
      badges={
        <>
          <Badge
            variant={
              faction.type === 'clan'
                ? 'accent'
                : faction.type === 'organization'
                  ? 'ember'
                  : 'default'
            }
            className="capitalize"
          >
            {getFactionTypeLabel(faction.type, locale) || humanizeId(faction.type)}
          </Badge>
          {village && <Badge>{getLocalizedText(village.localizedName, locale) || village.name}</Badge>}
          {faction.kekkeiGenkai && (
            <Badge variant="danger">{getLocalizedText(faction.kekkeiGenkai, locale)}</Badge>
          )}
          {faction.referenceStatus && (
            <ReferencePill status={faction.referenceStatus} />
          )}
        </>
      }
      footer={
        <Button variant="primary" onClick={close}>
          {t('modals.close')}
        </Button>
      }
    >
      {faction.nameLocal && (
        <p className="text-xs text-ink-300 italic -mt-2">{getLocalizedText(faction.nameLocal, locale)}</p>
      )}
      <p className="leading-relaxed">
        {getLocalizedText(faction.description, locale)}
      </p>

      {(faction.structure ?? []).length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('factionStructure.structure')}
          </h3>
          <FactionGroups
            dataset={dataset}
            faction={faction}
            renderName={(id, label) => (
              <button type="button" onClick={() => openCharacter(id)} className="text-chakra-300 hover:underline">
                {label}
              </button>
            )}
          />
        </section>
      )}

      {(faction.succession ?? []).length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('factionStructure.succession')}
          </h3>
          <FactionSuccessions
            dataset={dataset}
            faction={faction}
            renderName={(id, label) => (
              <button type="button" onClick={() => openCharacter(id)} className="text-chakra-300 hover:underline">
                {label}
              </button>
            )}
          />
        </section>
      )}

      {(faction.signatureAbilities ?? []).length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.mainAbilities')}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {getLocalizedArray(faction.signatureAbilities, locale).map((a) => (
              <Badge key={a} variant="ember">
                {a}
              </Badge>
            ))}
          </div>
        </section>
      )}

      {jutsu.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.relatedJutsu', { term: getAbilityTerm(dataset.world, locale) })}
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {jutsu.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => openJutsu(j.id)}
                className="chip hover:border-chakra-500/70 hover:text-fg-strong"
              >
                {getLocalizedText(j.localizedName, locale) || j.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {characters.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.mainCharacters')}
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
                {l.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {arcs.length > 0 && (
        <section>
          <h3 className="font-display text-[11px] uppercase tracking-widest text-chakra-300 mb-2">
            {t('modals.arcsInvolved')}
          </h3>
          <ul className="space-y-1.5">
            {arcs.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => openArc(a.id)}
                  className="text-left text-ink-100 hover:text-chakra-200 inline-flex items-center gap-2"
                >
                  <span className="text-ember-400">◆</span>
                  {a.name}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <RelationsPanel dataset={dataset} groups={relationGroups} onOpen={openRef} />
    </Modal>
  );
}
