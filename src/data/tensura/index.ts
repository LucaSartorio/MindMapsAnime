import type { Character, Location, Nation, StoryArc, TimelineEvent, WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';
import { tsrAssets } from './assets';
import { tensuraSlugs } from './slugs';
import { tsrMapLevels } from './mapLevels';
import { tsrCharactersTempest } from './charactersTempest';
import { tsrCharactersDemonLords } from './charactersDemonLords';
import { tsrCharactersPeople } from './charactersPeople';
import { tsrArcs } from './arcs';
import { tsrEventsEarly } from './eventsEarly';
import { tsrEventsLate } from './eventsLate';
import { tsrNations } from './nations';
import { tsrBoundaries } from './boundaries';
import { tsrLocations } from './locations';
import { tsrCharactersNovel } from './charactersNovel';
import { tsrCharactersWest } from './charactersWest';
import { tsrCharactersRetinues } from './charactersRetinues';
import { tsrArcsNovel } from './arcsNovel';
import { tsrEventsNovel } from './eventsNovel';
import { tsrEventsExtra } from './eventsExtra';
import { tsrFactions } from './factions';
import { tsrStructure } from './structure';
import { tsrFamily } from './family';
import { tsrBattles } from './battles';
import { tsrTournaments } from './tournaments';
import { tsrAbilities as tsrAbilitiesMain } from './abilities';
import { tsrAbilitiesNovel } from './abilitiesNovel';
import { tsrMarkerTags } from './markerTags';
import { tsrRoutes } from './routes';
import { withFactionExtras } from '../shared/factionKit';
import { withFamily } from '../shared/familyKit';
import { applyBattles } from '../shared/battleKit';
import { withEventTags } from '../shared/eventTagKit';

const tsrAbilities = [...tsrAbilitiesMain, ...tsrAbilitiesNovel];
const tensura = animeWorlds.find((w) => w.slug === 'tensura')!;

// Eventi in ordine cronologico della storia (`order`); gli `eventIds` degli archi sono derivati da qui.
const events: TimelineEvent[] = applyBattles([...tsrEventsEarly, ...tsrEventsLate, ...tsrEventsNovel, ...tsrEventsExtra], tsrBattles).sort((a, b) => a.order - b.order);

// Le abilità dichiarano i propri utilizzatori: la scheda del personaggio le riceve in `jutsuIds`.
const characters: Character[] = [
  ...tsrCharactersTempest,
  ...tsrCharactersDemonLords,
  ...tsrCharactersPeople,
  ...tsrCharactersNovel,
  ...tsrCharactersWest,
  ...tsrCharactersRetinues,
].map((c) => {
  const derived = tsrAbilities.filter((a) => a.characterIds?.includes(c.id)).map((a) => a.id);
  const jutsuIds = [...new Set([...(c.jutsuIds ?? []), ...derived])];
  // L'appartenenza è dichiarata una volta sola, nelle fazioni.
  const factionIds = tsrFactions.filter((f) => f.characterIds?.includes(c.id)).map((f) => f.id);
  return { ...c, ...(jutsuIds.length ? { jutsuIds } : {}), ...(factionIds.length ? { factionIds } : {}) };
});

const uniq = (ids: (string | undefined)[]) => [...new Set(ids.filter((id): id is string => !!id))];

// Luoghi e nazioni di un arco: quelli dichiarati più quelli dei suoi eventi.
const arcs: StoryArc[] = [...tsrArcs, ...tsrArcsNovel].map((arc) => {
  const own = events.filter((e) => e.arcId === arc.id);
  const locationIds = uniq([...(arc.locationIds ?? []), ...own.flatMap((e) => [e.locationId, ...(e.locationIds ?? [])])]);
  const nationOf = (id: string) => tsrLocations.find((l) => l.id === id)?.nationId;
  return {
    ...arc,
    eventIds: own.map((e) => e.id),
    locationIds,
    nationIds: uniq([...(arc.nationIds ?? []), ...locationIds.map(nationOf)]),
  };
});

// `eventIds` dei luoghi e i collegamenti delle nazioni sono derivati: una sola fonte di verità.
const locations: Location[] = tsrLocations.map((l) => ({
  ...l,
  eventIds: events.filter((e) => e.locationId === l.id || e.locationIds?.includes(l.id)).map((e) => e.id),
}));

const nations: Nation[] = tsrNations.map((n) => ({
  ...n,
  relatedLocationIds: tsrLocations.filter((l) => l.nationId === n.id).map((l) => l.id),
  relatedEventIds: events.filter((e) => e.nationIds?.includes(n.id)).map((e) => e.id),
  relatedArcIds: uniq(events.filter((e) => e.nationIds?.includes(n.id)).map((e) => e.arcId)),
}));

/**
 * Dataset That Time I Got Reincarnated as a Slime, pubblicato (`status: 'available'` in `worlds.ts`) anche in
 * spagnolo e francese: chi cambia un testo aggiorna nello stesso giro gli overlay (`i18n/`).
 *
 * Perimetro canonico: il manga (storia Fuse, disegni Taiki Kawakami, Kodansha, dal 2015, in corso),
 * di cui `mangaChapters` usa la numerazione, più la light novel (23 volumi, conclusa) per la parte che
 * il manga non ha ancora raggiunto, segnata `canonStatus: 'novel'`; le scene originali dell'anime `anime_only`; i film `movie`.
 *
 * Il mondo cresce a batch verificati (`/enrich-anime-world`): stato, fonti e ledger in
 * `docs/world-pipeline/tensura.md`.
 * Prefisso degli id: `tsr` (`char-tsr-…`, `loc-tsr-…`, `evt-tsr-…`, `arc-tsr-…`, `faction-tsr-…`).
 */
const tsrBaseDataset: WorldDataset = {
  seoSlugs: tensuraSlugs,
  world: tensura,
  mapLevels: tsrMapLevels,
  nations,
  boundaries: tsrBoundaries,
  locations,
  characters,
  factions: tsrFactions,
  arcs,
  events,
  routes: tsrRoutes,
  jutsu: tsrAbilities,
  tournaments: tsrTournaments,
  assets: tsrAssets,
};

export const tensuraDataset: WorldDataset = withEventTags(
  withFactionExtras(withFamily(tsrBaseDataset, tsrFamily, 'char-tsr-'), tsrStructure),
  tsrMarkerTags,
);
