import type { StoryArc, TimelineEvent, WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';
import { slAssets } from './assets';
import { slMapLevels } from './mapLevels';
import { slNations } from './nations';
import { slBoundaries } from './boundaries';
import { slLocations } from './locations';
import { slCharactersKorea } from './charactersKorea';
import { slCharactersShadows } from './charactersShadows';
import { slCharactersWorld } from './charactersWorld';
import { slCharactersMonarchs } from './charactersMonarchs';
import { slArcs } from './arcs';
import { slEventsSeason1 } from './eventsSeason1';
import { slEventsSeason2 } from './eventsSeason2';
import { slFactions } from './factions';
import { slStructure } from './structure';
import { slFamily } from './family';
import { withFactionExtras } from '../shared/factionKit';
import { withFamily } from '../shared/familyKit';
import { applyBattles } from '../shared/battleKit';
import { withEventTags } from '../shared/eventTagKit';
import { slBattles } from './battles';
import { slMarkerTags } from './markerTags';

const soloLeveling = animeWorlds.find((w) => w.slug === 'sololeveling')!;

// Eventi in ordine cronologico della storia (`order`); gli `eventIds` degli archi sono derivati da qui (una sola fonte di verità).
const events: TimelineEvent[] = applyBattles([...slEventsSeason1, ...slEventsSeason2], slBattles).sort((a, b) => a.order - b.order);

const arcs: StoryArc[] = slArcs.map((arc) => ({
  ...arc,
  eventIds: events.filter((e) => e.arcId === arc.id).map((e) => e.id),
}));

/**
 * Dataset Solo Leveling — IN COSTRUZIONE (`status: 'coming_soon'` in `worlds.ts`): privato
 * ovunque (sito, sitemap, catalogo social) ma già controllato da validate:data e validate:i18n.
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
  world: soloLeveling,
  mapLevels: slMapLevels,
  nations: slNations,
  boundaries: slBoundaries,
  locations: slLocations,
  characters: [...slCharactersKorea, ...slCharactersShadows, ...slCharactersWorld, ...slCharactersMonarchs],
  factions: slFactions,
  arcs,
  events,
  routes: [],
  jutsu: [],
  assets: slAssets,
};

export const slDataset: WorldDataset = withEventTags(
  withFactionExtras(withFamily(slBaseDataset, slFamily, 'char-sl-'), slStructure),
  slMarkerTags,
);
