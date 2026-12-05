import type { WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';
import { slAssets } from './assets';
import { slMapLevels } from './mapLevels';

const soloLeveling = animeWorlds.find((w) => w.slug === 'sololeveling')!;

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
 * Prefisso degli id: `sl` (`char-sl-…`, `loc-sl-…`, `evt-sl-…`, `arc-sl-…`, `faction-sl-…`).
 */
export const slDataset: WorldDataset = {
  world: soloLeveling,
  mapLevels: slMapLevels,
  nations: [],
  locations: [],
  characters: [],
  factions: [],
  arcs: [],
  events: [],
  routes: [],
  jutsu: [],
  assets: slAssets,
};
