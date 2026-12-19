import { memo } from 'react';
import type { Faction, WorldDataset } from '@/types';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { cn } from '@/lib/cn';
import { CardLink } from '@/components/seo/CardLink';
import { entityPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getFactionTypeLabel, getLocalizedArray, getLocalizedText } from '@/utils/localization';
import { humanizeId } from '@/lib/worldConfig';

interface ClanFactionCardProps {
  faction: Faction;
  dataset: WorldDataset;
  active?: boolean;
  onSelect: (id: string) => void;
}

function ClanFactionCardComponent({
  faction,
  dataset,
  active,
  onSelect,
}: ClanFactionCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const village = faction.villageLocationId
    ? dataset.locations.find((l) => l.id === faction.villageLocationId)
    : undefined;

  const name = getLocalizedText(faction.localizedName, locale) || faction.name;

  return (
    <CardLink
      href={entityPath(lang, dataset, 'factions', faction.id)!}
      onOpen={() => onSelect(faction.id)}
      className={cn('flex h-full flex-col gap-2 overflow-hidden rounded-xl border border-line bg-surface p-3 text-left transition hover:border-wa-ui', active && 'border-wa-ui')}
    >
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
          <EntityImage
            kind="clan"
            id={faction.id}
            name={name}
            villageId={faction.villageLocationId}
            fit="cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-base font-bold leading-tight text-fg-strong line-clamp-2">{name}</h3>
          {faction.nameLocal && (
            <p className="mt-0.5 truncate text-xs italic text-fg">{getLocalizedText(faction.nameLocal, locale)}</p>
          )}
        </div>
      </div>

        <p className="text-sm leading-relaxed text-fg line-clamp-3">
          {getLocalizedText(faction.description, locale)}
        </p>

        <div className="mt-auto flex flex-wrap gap-1.5">
          <Badge
            variant={faction.type === 'clan' ? 'accent' : faction.type === 'organization' ? 'ember' : 'default'}
            className="capitalize"
          >
            {getFactionTypeLabel(faction.type, locale) || humanizeId(faction.type)}
          </Badge>
          {village && (
            <Badge>
              {getLocalizedText(village.localizedName, locale) || village.name}
            </Badge>
          )}
          {faction.kekkeiGenkai && (
            <Badge variant="danger">{getLocalizedText(faction.kekkeiGenkai, locale)}</Badge>
          )}
          {getLocalizedArray(faction.signatureAbilities, locale).slice(0, 3).map((a) => (
            <Badge key={a} variant="ember">
              {a}
            </Badge>
          ))}
        </div>
    </CardLink>
  );
}

export const ClanFactionCard = memo(ClanFactionCardComponent);
