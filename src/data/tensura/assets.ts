import type { AssetReference } from '@/types';
import { originalMapAsset } from '../originalMapAssets';
import { TSR_JURA_MAP_SRC, TSR_RIMURU_MAP_SRC, TSR_WORLD_MAP_SRC } from './mapConstants';

/**
 * Asset di «That Time I Got Reincarnated as a Slime».
 *
 * Nessuna immagine ufficiale è inclusa nel repo: le tre mappe sono schemi originali generati da
 * `scripts/mapgen/tensura.py` (CC0), non riproduzioni di mappe dell'opera né di mappe amatoriali.
 * Il mondo rappresentato è © Fuse / Mitz Vah / Taiki Kawakami / Micro Magazine / Kodansha.
 */
const OWNER = 'Fuse / Mitz Vah / Taiki Kawakami / Micro Magazine / Kodansha';
const SCRIPT = 'scripts/mapgen/tensura.py';

export const tsrAssets: AssetReference[] = [
  originalMapAsset({
    id: 'tsr-world-map',
    worldId: 'world-tensura',
    name: 'Tensura · Central World (schematic)',
    url: TSR_WORLD_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
  originalMapAsset({
    id: 'tsr-jura-map',
    worldId: 'world-tensura',
    name: 'Tensura · Great Forest of Jura (schematic)',
    url: TSR_JURA_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
  originalMapAsset({
    id: 'tsr-rimuru-map',
    worldId: 'world-tensura',
    name: 'Tensura · City of Rimuru (schematic)',
    url: TSR_RIMURU_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
];
