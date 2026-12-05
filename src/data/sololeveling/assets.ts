import type { AssetReference } from '@/types';
import { originalMapAsset } from '../originalMapAssets';
import { SL_DUNGEONS_MAP_SRC, SL_KOREA_MAP_SRC, SL_WORLD_MAP_SRC } from './mapConstants';

/**
 * Asset di Solo Leveling.
 *
 * Nessuna immagine ufficiale (webtoon/anime) è inclusa nel repo: le tre mappe sono schemi originali
 * generati da `scripts/mapgen/sololeveling.py` (CC0), con contorni scritti a mano e nessun dato
 * geografico di terzi, non riproduzioni di mappe dell'opera né di mappe amatoriali.
 * Il mondo rappresentato è © Chugong / DUBU (REDICE STUDIO) / D&C Media.
 */
const OWNER = 'Chugong / DUBU (REDICE STUDIO) / D&C Media';
const SCRIPT = 'scripts/mapgen/sololeveling.py';

export const slAssets: AssetReference[] = [
  originalMapAsset({
    id: 'sl-world-map',
    worldId: 'world-sololeveling',
    name: 'Solo Leveling · Earth (schematic)',
    url: SL_WORLD_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
  originalMapAsset({
    id: 'sl-korea-map',
    worldId: 'world-sololeveling',
    name: 'Solo Leveling · South Korea (schematic)',
    url: SL_KOREA_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
  originalMapAsset({
    id: 'sl-dungeons-map',
    worldId: 'world-sololeveling',
    name: 'Solo Leveling · Dungeons and other worlds (narrative layout)',
    url: SL_DUNGEONS_MAP_SRC,
    script: SCRIPT,
    owner: OWNER,
  }),
];
