import type { SceneManifest } from '../types';

/**
 * Registry of the 3D scenes (metadata only, ships in the ordinary bundle: keep it tiny and three-free).
 *
 * Adding a scene = one entry here + one loader in `loaders.ts` + the scene folder
 * `src/features/explorer3d/worlds/<world>/<location>/{config,scene}.ts` (see `/create-3d-location`).
 * `npm run validate:3d` checks ids, dataset references, hotspots, provenance and the loader/flag wiring.
 */
export const SCENE_MANIFESTS: readonly SceneManifest[] = [
  {
    id: 'onepiece-baratie',
    worldId: 'world-onepiece',
    locationId: 'loc-op-baratie',
    // Public since 2026-11-27 by owner decision; rights not verified (provenance.publication in its config.ts).
    status: 'available',
  },
  {
    id: 'dragonball-king-kais-planet',
    worldId: 'world-dragonball',
    locationId: 'loc-dbz-kaio-planet',
    // Public since 2026-11-29 by owner decision; rights not verified (provenance.publication in its config.ts).
    status: 'available',
  },
  {
    id: 'naruto-ichiraku-ramen',
    worldId: 'world-naruto',
    locationId: 'loc-konoha-ichiraku',
    // Public since 2026-11-29 by owner decision at creation; rights not verified (provenance.publication in its config.ts).
    status: 'available',
  },
];

/**
 * Public 3D scenes of a world (status `available`; `validate:3d` guarantees they have an ungated loader): the
 * "3D renders" count on the world overview. Lives here, not in `registry.ts`, so the overview page imports only this
 * data module (importing the registry reshuffled the shared chunks and grew the map page's preloads).
 */
export function countWorldScenes(worldId: string): number {
  return SCENE_MANIFESTS.filter((m) => m.worldId === worldId && m.status === 'available').length;
}
