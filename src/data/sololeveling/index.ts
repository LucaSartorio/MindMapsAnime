import type { Character, StoryArc, TimelineEvent, WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';
import { sololevelingSlugs } from './slugs';
import { slAssets } from './assets';
import { slMapLevels } from './mapLevels';
import { slNations } from './nations';
import { slBoundaries } from './boundaries';
import { slLocations } from './locations';
import { slCharactersKorea } from './charactersKorea';
import { slCharactersShadows } from './charactersShadows';
import { slCharactersWorld } from './charactersWorld';
import { slCharactersMonarchs } from './charactersMonarchs';
import { slCharactersSecondary } from './charactersSecondary';
import { slArcs } from './arcs';
import { slEventsSeason1 } from './eventsSeason1';
import { slEventsSeason2 } from './eventsSeason2';
import { slFactions } from './factions';
import { slStructure } from './structure';
import { slFamily } from './family';
import { withFactionExtras } from '../shared/factionKit';
import { withFamily } from '../shared/familyKit';
import { withAppearance } from '../shared/appearanceKit';
import { slAppearance } from './appearance';
import { applyBattles } from '../shared/battleKit';
import { withEventTags } from '../shared/eventTagKit';
import { slBattles } from './battles';
import { slMarkerTags } from './markerTags';
import { slAbilities } from './abilities';

const soloLeveling = animeWorlds.find((w) => w.slug === 'sololeveling')!;

// Eventi in ordine cronologico della storia (`order`); gli `eventIds` degli archi sono derivati da qui (una sola fonte di verità).
const events: TimelineEvent[] = applyBattles([...slEventsSeason1, ...slEventsSeason2], slBattles).sort((a, b) => a.order - b.order);

/**
 * Le abilità dichiarano i propri utilizzatori (`jutsu.characterIds`): la scheda del
 * personaggio le riceve in `jutsuIds`, così la relazione è sempre bidirezionale.
 */
const characters: Character[] = [...slCharactersKorea, ...slCharactersShadows, ...slCharactersWorld, ...slCharactersMonarchs, ...slCharactersSecondary].map((c) => {
  const derived = slAbilities.filter((a) => a.characterIds?.includes(c.id)).map((a) => a.id);
  const jutsuIds = [...new Set([...(c.jutsuIds ?? []), ...derived])];
  return jutsuIds.length ? { ...c, jutsuIds } : c;
});

const arcs: StoryArc[] = slArcs.map((arc) => ({
  ...arc,
  eventIds: events.filter((e) => e.arcId === arc.id).map((e) => e.id),
}));

/**
 * Dataset Solo Leveling — pubblicato (`status: 'available'` in `worlds.ts`, approvazione del
 * proprietario 2026-12-05), in it/en/es/fr.
 *
 * Perimetro canonico: il webtoon (storia Chugong, adattamento h-goon, disegni DUBU / REDICE
 * STUDIO; KakaoPage 2018-2021, capitoli 1-179) più la side story (2023, capitoli 180-200).
 * Il romanzo web originale è citato solo come `canonStatus: 'novel'`; le scene originali
 * dell'anime come `anime_only`; il film «ReAwakening» come `movie`.
 *
 * Il mondo si costruisce a batch verificati (`/add-anime-world`): stato, fonti e ledger in
 * `docs/world-pipeline/sololeveling.md`.
 * Famiglia (`family.ts`) e organigrammi (`structure.ts`) sono applicati sopra il dataset di base.
 * Prefisso degli id: `sl` (`char-sl-…`, `loc-sl-…`, `evt-sl-…`, `arc-sl-…`, `faction-sl-…`).
 */
const slBaseDataset: WorldDataset = {
  // Slug SEO pubblicati (congelati): vedi src/seo/slug.ts e `npm run seo:slugs`.
  seoSlugs: sololevelingSlugs,
  world: soloLeveling,
  mapLevels: slMapLevels,
  nations: slNations,
  boundaries: slBoundaries,
  locations: slLocations,
  characters,
  factions: slFactions,
  arcs,
  events,
  routes: [],
  jutsu: slAbilities,
  assets: slAssets,
};

/** Aspetto dei personaggi principali per i ritratti SVG generati (`appearance.ts`), applicato per ultimo. */
export const slDataset: WorldDataset = withAppearance(
  withEventTags(withFactionExtras(withFamily(slBaseDataset, slFamily, 'char-sl-'), slStructure), slMarkerTags),
  slAppearance,
  'char-sl-',
);
