import type { WorldDataset } from '@/types';
import type { MapViewImage } from '@/seo/images';
import { InteractiveWorldMap } from '@/components/map/InteractiveWorldMap';

interface WorldMapPageProps {
  dataset: WorldDataset;
  /** Viewport-sized previews of the map images (F-10), passed in by `MapPage`: see `WorldMapBackground`. */
  mapViewImage?: MapViewImage;
}

/**
 * Pagina principale del mondo: la mappa interattiva full-screen.
 * Il canvas occupa tutta l'area del WorldLayout (sotto la TopNav).
 * I floating panel (filtri, percorsi, timeline, legenda, ricerca) sono
 * renderizzati dal WorldLayout.
 */
export function WorldMapPage({ dataset, mapViewImage }: WorldMapPageProps) {
  return (
    <div className="absolute inset-0">
      <InteractiveWorldMap dataset={dataset} mapViewImage={mapViewImage} />
    </div>
  );
}
