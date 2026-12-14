import { memo } from 'react';
import type { Character, WorldDataset } from '@/types';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { ReferencePill } from '@/components/common/StatusPill';
import { cn } from '@/lib/cn';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getCharacterStatusLabel, getChakraNatureLabel, getLocalizedText, getRaceLabel, getEntityDisplayName } from '@/utils/localization';
import { getAbilityCategoryLabel, getCharacterRankSystem, humanizeId } from '@/lib/worldConfig';
import { getCharacterChakraNatures } from '@/lib/characterChakra';
import { CHAKRA_COLORS } from '@/utils/entityImage';
import { CardLink } from '@/components/seo/CardLink';
import { entityPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

interface CharacterCardProps {
  character: Character;
  dataset: WorldDataset;
  active?: boolean;
  /** Vista a elenco: stesso markup, griglia a due colonne (ritratto a sinistra). */
  list?: boolean;
  onSelect: (id: string) => void;
}

function CharacterCardComponent({
  character,
  dataset,
  active,
  list,
  onSelect,
}: CharacterCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const rankSystem = getCharacterRankSystem(dataset.world, locale);
  const village = character.villageLocationId
    ? dataset.locations.find((l) => l.id === character.villageLocationId)
    : undefined;
  const clans =
    character.clanIds?.map((id) => dataset.factions.find((f) => f.id === id)) ?? [];
  const natures = getCharacterChakraNatures(character, dataset);
  const raceLabel = character.race
    ? getRaceLabel(character.race, locale) || humanizeId(character.race)
    : undefined;

  return (
    <CardLink
      href={entityPath(lang, dataset, 'characters', character.id)!}
      onOpen={() => onSelect(character.id)}
      className={cn('flex h-full flex-col gap-2 overflow-hidden rounded-xl border border-line bg-surface p-3 text-left transition hover:border-wa-ui', active && 'border-wa-ui')}
      style={list ? { display: 'grid', gridTemplateColumns: '5rem minmax(0,1fr)', columnGap: '0.75rem', rowGap: '0.25rem' } : undefined}
    >
      {/* Ritratto: rapporto fisso (nessun CLS); in elenco occupa la colonna sinistra. */}
      <div
        className="relative overflow-hidden rounded-lg bg-surface-raised"
        style={list ? { aspectRatio: '1 / 1', gridRow: 'span 6' } : { aspectRatio: '5 / 4' }}
      >
        <EntityImage
          kind="character"
          id={character.id}
          name={getEntityDisplayName(character, locale)}
          villageId={character.villageLocationId}
          appearance={character.appearance}
          fit="cover"
        />
      </div>
      <h3 className="font-sans text-base font-bold leading-tight text-fg-strong line-clamp-2">
        {getEntityDisplayName(character, locale)}
      </h3>
      {character.nameLocal && (
        <p className="truncate text-xs italic text-fg">{getLocalizedText(character.nameLocal, locale)}</p>
      )}
      {natures.length > 0 && (
        <div
          className="flex items-center gap-1"
          aria-label={natures.map((n) => getChakraNatureLabel(n, locale)).join(', ')}
          title={natures.map((n) => getChakraNatureLabel(n, locale)).join(' · ')}
        >
          {natures.slice(0, 6).map((n) => (
            <span
              key={n}
              aria-hidden
              className="inline-block h-2 w-2 rounded-full ring-1 ring-black/40"
              style={{ backgroundColor: CHAKRA_COLORS[n] }}
            />
          ))}
        </div>
      )}
        <p className="text-sm leading-relaxed text-fg line-clamp-3">
          {getLocalizedText(character.shortDescription, locale)}
        </p>

        <div className="mt-auto flex flex-wrap gap-1.5">
          {character.referenceStatus && <ReferencePill status={character.referenceStatus} />}
          {raceLabel && <Badge variant="danger">{raceLabel}</Badge>}
          {character.ninjaRank && rankSystem ? (
            <Badge variant="accent">
              {rankSystem.label(character.ninjaRank)}
            </Badge>
          ) : character.rank ? (
            <Badge variant="accent">{getLocalizedText(character.rank, locale)}</Badge>
          ) : null}
          {character.abilityCategory && (
            <Badge variant="default">
              {getAbilityCategoryLabel(dataset.world, character.abilityCategory, locale)}
            </Badge>
          )}
          {village && (
            <Badge>
              {getLocalizedText(village.localizedName, locale) || village.name}
            </Badge>
          )}
          {clans.filter(Boolean).map(
            (c) =>
              c && (
                <Badge key={c.id} variant="ember">
                  {getLocalizedText(c.localizedName, locale) || c.name}
                </Badge>
              ),
          )}
          <Badge
            variant={
              character.status === 'alive'
                ? 'success'
                : character.status === 'deceased'
                  ? 'danger'
                  : 'default'
            }
            className="capitalize"
          >
            {getCharacterStatusLabel(character.status, locale)}
          </Badge>
        </div>
    </CardLink>
  );
}

export const CharacterCard = memo(CharacterCardComponent);
