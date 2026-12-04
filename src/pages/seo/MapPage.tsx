import { Suspense, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { useHydrated } from '@/lib/useHydrated';
import { InteractiveMapView } from '@/routes/lazyPages';
import type { ResolvedPage } from '@/seo/metadata';
import { mapViewImage, worldMapImage } from '@/seo/images';
import { MapGuide } from './MapGuide';

/**
 * Rotta `/{lang}/{world}/map`: la mappa interattiva resta il cuore del prodotto,
 * ma non è una "scatola nera" per i crawler.
 *
 *  - HTML pre-renderizzato (e primo render client): anteprima statica con
 *    l'immagine della mappa (candidata LCP, precaricata), nello stesso
 *    rettangolo in cui React Flow la disegnerà (`src/lib/mapViewport.ts`).
 *  - Dopo l'idratazione: React Flow sostituisce l'anteprima senza spostare la
 *    mappa (il suo chunk è già in download da `preloadRoute`). H1 e descrizione
 *    restano come testo accessibile (sr-only) che descrive l'applicazione.
 *  - Sempre (prima E dopo l'idratazione): la `MapGuide`, indice testuale dei
 *    livelli mappa, dei luoghi, delle regioni e dei percorsi con link reali —
 *    così anche la pagina renderizzata da Google ha contesto e link.
 */
export function MapPage({ resolved, dataset }: { resolved: ResolvedPage; dataset: WorldDataset }) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const hydrated = useHydrated();
  const world = getLocalizedText(dataset.world.title, locale);

  return (
    <>
      <h1 className="sr-only">{t('seoPages.mapH1', { world })}</h1>
      <p className="sr-only">{t('seoPages.mapLead', { world })}</p>
      {hydrated ? (
        <Suspense fallback={<MapStaticPreview dataset={dataset} />}>
          <div className="absolute inset-0">
            <InteractiveMapView dataset={dataset} mapViewImage={mapViewImage} />
          </div>
        </Suspense>
      ) : (
        <MapStaticPreview dataset={dataset} />
      )}
      <MapGuide resolved={resolved} dataset={dataset} />
    </>
  );
}

function MapStaticPreview({ dataset }: { dataset: WorldDataset }) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const image = worldMapImage(dataset);
  const responsive = image ? mapViewImage(image) : undefined;
  const world = getLocalizedText(dataset.world.title, locale);

  // Stesso rettangolo dell'immagine nella mappa React Flow al primo fotogramma
  // (vedi `mapViewport.ts`): il passaggio all'interattività non sposta la mappa.
  // Opacità piena, come nella mappa interattiva: niente cambio di luminosità.
  return (
    <div className="map-preview-frame">
      {image && (
        <img
          src={image.url}
          // F-10: candidate sized to the viewport (same srcSet/sizes as the preload and as the preview layer of
          // the React Flow background); the full raster for zoom loads after hydration.
          srcSet={responsive?.srcSet}
          sizes={responsive?.sizes}
          width={image.width}
          height={image.height}
          alt={t('seoPages.mapImageAlt', { world })}
          decoding="async"
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          className="map-preview-img select-none"
          // Dimensioni del piano; padding e zoom min/max sono in globals.css.
          style={
            {
              '--map-w': image.width,
              '--map-h': image.height,
              // F-10: LCP order static preview > React Flow preview (`WorldMapBackground`) > full raster: each
              // later layer must be strictly smaller or Chrome reports it as a new, later LCP. 0.2 % per side
              // (≈ 0.7 px on a phone), the React Flow preview 0.1 %, the full raster 0 (exact plane).
              ...(responsive ? { '--map-bleed': 1.004 } : {}),
            } as CSSProperties
          }
        />
      )}
      <p
        role="status"
        className="absolute bottom-24 left-3 md:bottom-6 md:left-20 panel px-3 py-2 font-mono text-xs uppercase tracking-widest text-chakra-300"
      >
        {t('seoPages.mapLoading')}
      </p>
    </div>
  );
}
