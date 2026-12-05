import { Suspense, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { useHydrated } from '@/lib/useHydrated';
import { InteractiveMapView } from '@/routes/lazyPages';
import type { ResolvedPage } from '@/seo/metadata';
import { worldMapImage, worldMapProgressive } from '@/seo/images';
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
            <InteractiveMapView dataset={dataset} />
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
  const progressive = image ? worldMapProgressive(image) : undefined;
  const world = getLocalizedText(dataset.world.title, locale);

  // Stesso rettangolo dell'immagine nella mappa React Flow al primo fotogramma
  // (vedi `mapViewport.ts`): il passaggio all'interattività non sposta la mappa.
  // Opacità piena, come nella mappa interattiva: niente cambio di luminosità.
  return (
    <div className="map-preview-frame">
      {image && (
        <img
          src={image.url}
          // F-10 (LCP): il primo paint usa l'anteprima ridotta adatta al viewport, non il raster completo
          // (One Piece 738 KB, Black Clover 1,1 MB): lo stesso file è nel preload di `scripts/prerender.ts` e il
          // raster completo arriva dalla mappa interattiva solo con lo zoom (`WorldMapBackground`).
          srcSet={progressive?.srcSet}
          sizes={progressive?.sizes}
          width={image.width}
          height={image.height}
          alt={t('seoPages.mapImageAlt', { world })}
          decoding="async"
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          className="map-preview-img select-none"
          // Dimensioni del piano; padding e zoom min/max sono in globals.css.
          style={{ '--map-w': image.width, '--map-h': image.height } as CSSProperties}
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
