import { memo } from 'react';
import type { Jutsu, WorldDataset } from '@/types';
import { Badge } from '@/components/common/Badge';
import { EntityImage } from '@/components/common/EntityImage';
import { ReferencePill } from '@/components/common/StatusPill';
import { cn } from '@/lib/cn';
import { CardLink } from '@/components/seo/CardLink';
import { entityPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import {
  getAbilityAttribute,
  getAbilityCategoryLabel,
  worldShowsAbilityRank,
} from '@/lib/worldConfig';

interface JutsuCardProps {
  jutsu: Jutsu;
  dataset: WorldDataset;
  active?: boolean;
  onSelect: (id: string) => void;
}

function JutsuCardComponent({ jutsu, dataset, active, onSelect }: JutsuCardProps) {
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const world = dataset.world;
  const attribute = getAbilityAttribute(world, locale);

  const name = getLocalizedText(jutsu.localizedName, locale) || jutsu.name;

  return (
    <CardLink
      href={entityPath(lang, dataset, 'abilities', jutsu.id)!}
      onOpen={() => onSelect(jutsu.id)}
      className={cn('flex h-full flex-col gap-2 overflow-hidden rounded-xl border border-line bg-surface p-3 text-left transition hover:border-wa-ui', active && 'border-wa-ui')}
    >
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-raised">
          <EntityImage
            kind="jutsu"
            id={jutsu.id}
            name={name}
            chakraNature={jutsu.chakraNature?.[0]}
            ability={jutsu}
            fit="cover"
          />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="font-sans text-base font-bold leading-tight text-fg-strong line-clamp-2">{name}</h3>
          {jutsu.japaneseName && <p className="mt-0.5 truncate text-xs italic text-fg">{jutsu.japaneseName}</p>}
        </div>
      </div>

        <p className="text-sm leading-relaxed text-fg line-clamp-3">
          {getLocalizedText(jutsu.shortDescription, locale)}
        </p>

        <div className="mt-auto flex flex-wrap gap-1.5">
          {jutsu.referenceStatus && <ReferencePill status={jutsu.referenceStatus} />}
          <Badge variant="accent">
            {getAbilityCategoryLabel(world, jutsu.type, locale)}
          </Badge>
          {worldShowsAbilityRank(world) && jutsu.rank && (
            <Badge variant="ember">{jutsu.rank}</Badge>
          )}
          {attribute &&
            (jutsu.chakraNature ?? []).map((n) => (
              <Badge key={n} variant="danger">
                {attribute.label(n)}
              </Badge>
            ))}
        </div>
    </CardLink>
  );
}

export const JutsuCard = memo(JutsuCardComponent);
