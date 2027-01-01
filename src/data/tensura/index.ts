import type { Location, Nation, StoryArc, TimelineEvent, WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';
import { tsrAssets } from './assets';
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

const tensura = animeWorlds.find((w) => w.slug === 'tensura')!;

// Eventi in ordine cronologico della storia (`order`); gli `eventIds` degli archi sono derivati da qui.
const events: TimelineEvent[] = [...tsrEventsEarly, ...tsrEventsLate].sort((a, b) => a.order - b.order);

const arcs: StoryArc[] = tsrArcs.map((arc) => ({
  ...arc,
  eventIds: events.filter((e) => e.arcId === arc.id).map((e) => e.id),
}));

// `eventIds` dei luoghi e `relatedLocationIds` delle nazioni sono derivati: una sola fonte di verità.
const locations: Location[] = tsrLocations.map((l) => ({
  ...l,
  eventIds: events.filter((e) => e.locationId === l.id || e.locationIds?.includes(l.id)).map((e) => e.id),
}));

const nations: Nation[] = tsrNations.map((n) => ({
  ...n,
  relatedLocationIds: tsrLocations.filter((l) => l.nationId === n.id).map((l) => l.id),
}));

/**
 * Dataset That Time I Got Reincarnated as a Slime — in costruzione (`status: 'coming_soon'` in
 * `worlds.ts`): privato ovunque, ma già controllato da `validate:data` e `validate:i18n`.
 *
 * Perimetro canonico: il manga (storia Fuse, disegni Taiki Kawakami, Kodansha, dal 2015, in corso),
 * di cui `mangaChapters` usa la numerazione. Ciò che esiste solo nella light novel è
 * `canonStatus: 'novel'`; le scene originali dell'anime `anime_only`; i film `movie`.
 *
 * Il mondo si costruisce a batch verificati (`/add-anime-world`): stato, fonti e ledger in
 * `docs/world-pipeline/tensura.md`.
 * Prefisso degli id: `tsr` (`char-tsr-…`, `loc-tsr-…`, `evt-tsr-…`, `arc-tsr-…`, `faction-tsr-…`).
 */
export const tensuraDataset: WorldDataset = {
  world: tensura,
  mapLevels: tsrMapLevels,
  nations,
  boundaries: tsrBoundaries,
  locations,
  characters: [...tsrCharactersTempest, ...tsrCharactersDemonLords, ...tsrCharactersPeople],
  factions: [],
  arcs,
  events,
  routes: [],
  jutsu: [],
  assets: tsrAssets,
};
