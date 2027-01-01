import type { WorldDataset } from '@/types';
import { animeWorlds } from '@/data/worlds';

const tensura = animeWorlds.find((w) => w.slug === 'tensura')!;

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
  mapLevels: [],
  nations: [],
  boundaries: [],
  locations: [],
  characters: [],
  factions: [],
  arcs: [],
  events: [],
  routes: [],
  jutsu: [],
  assets: [],
};
