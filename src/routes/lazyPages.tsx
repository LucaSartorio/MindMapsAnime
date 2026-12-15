import { lazyWithPreload } from '@/lib/lazyWithPreload';
import { isInfoHubPage, parseSeoPath } from '@/seo/paths';
import { ensureWorldTranslation, loadWorldDataset } from '@/data/registry';
import type { SupportedLocale } from '@/types/i18n';
import { useWorldStore } from '@/store/useWorldStore';

/**
 * Tutti i chunk lazy delle rotte, in un unico posto: così `src/main.tsx`
 * (idratazione) e `src/entry-server.tsx` (pre-rendering) possono precaricare
 * esattamente ciò che serve alla rotta corrente prima del primo render.
 *
 *  - `WorldRoute` e tutto il layout-mondo (drawer, modali, timeline) stanno
 *    fuori dal bundle iniziale: la homepage non li scarica.
 *  - La mappa (React Flow) è un chunk a sé, caricato solo sulla rotta /map.
 */
export const WorldRoute = lazyWithPreload(() =>
  import('./WorldRoute').then((m) => m.WorldRoute),
);
export const InteractiveMapView = lazyWithPreload(() =>
  import('@/pages/WorldMapPage').then((m) => m.WorldMapPage),
);
export const CharactersPage = lazyWithPreload(() =>
  import('@/components/archive/CharactersPage').then((m) => m.CharactersPage),
);
export const ClansAndFactionsPage = lazyWithPreload(() =>
  import('@/components/archive/ClansAndFactionsPage').then((m) => m.ClansAndFactionsPage),
);
export const StoryArcsPage = lazyWithPreload(() =>
  import('@/components/archive/StoryArcsPage').then((m) => m.StoryArcsPage),
);
export const JutsuPage = lazyWithPreload(() =>
  import('@/components/archive/JutsuPage').then((m) => m.JutsuPage),
);
/** Pagine SEO (landing, entità, directory, timeline): un solo chunk condiviso. */
export const SeoPages = lazyWithPreload(() =>
  import('@/pages/seo/SeoPageSwitch').then((m) => m.SeoPageSwitch),
);

/** Hub Novità + Roadmap (due URL, un layout): chunk lazy, mai nel JS critico della home. */
export const InfoHub = lazyWithPreload(() => import('@/pages/InfoHubPage').then((m) => m.InfoHubPage));

const WORLD_PAGE_CHUNKS = [CharactersPage, ClansAndFactionsPage, StoryArcsPage, JutsuPage, SeoPages];

/**
 * Precarica chunk + dataset della rotta `pathname` (primo render client).
 *
 * Sulla rotta /map il primo render mostra l'anteprima statica pre-renderizzata
 * e la mappa interattiva (React Flow) arriva dopo l'idratazione. Il suo chunk
 * parte ADESSO, in parallelo al resto e senza essere atteso (PERF-03): prima
 * veniva richiesto solo dopo l'idratazione, in cascata. Non è nell'HTML come
 * `modulepreload`: misurato, scaricarlo così presto rubava banda al JS
 * dell'idratazione e all'immagine della mappa senza montare la mappa prima.
 */
export async function preloadRoute(pathname: string, locale?: SupportedLocale): Promise<boolean> {
  const parsed = parseSeoPath(pathname);
  if (parsed.kind === 'static' && isInfoHubPage(parsed.page)) return InfoHub.preload().then(() => true, () => false);
  if (parsed.kind === 'unknown' || parsed.kind === 'home' || parsed.kind === 'static') return true;
  const tasks: Promise<unknown>[] = [WorldRoute.preload()];
  const world = parsed.world;
  if (world.status === 'available') {
    tasks.push(
      loadWorldDataset(world.slug).then((dataset) => {
        // Stesso stato che `WorldLayout` imposterà: il primo render client
        // coincide con l'HTML statico (TopNav del mondo, placeholder a tema).
        if (dataset) useWorldStore.setState({ worldSlug: world.slug, dataset });
      }),
    );
    // Overlay di traduzione della lingua del primo render (es): il primo render
    // client deve già mostrare i testi tradotti dell'HTML statico.
    if (locale) tasks.push(ensureWorldTranslation(world.slug, locale));
    if (parsed.kind === 'map') {
      void InteractiveMapView.preload().catch(() => undefined);
    }
    if (parsed.kind === 'category') {
      const archive: Record<string, { preload: () => Promise<void> }> = {
        characters: CharactersPage,
        factions: ClansAndFactionsPage,
        arcs: StoryArcsPage,
        abilities: JutsuPage,
      };
      const chunk = archive[parsed.category] ?? SeoPages;
      tasks.push(chunk.preload());
    } else {
      tasks.push(SeoPages.preload());
    }
  }
  // Non rifiuta mai: `false` se un chunk o il dataset non sono arrivati (il boot tiene allora l'HTML pre-renderizzato
  // invece di idratare con un fallback o con l'ErrorBoundary, e riprova: `src/main.tsx`).
  const results = await Promise.allSettled(tasks);
  return results.every((r) => r.status === 'fulfilled');
}

/** Pre-rendering: tutto caricato una volta sola. */
export async function preloadAll(): Promise<void> {
  await Promise.all([WorldRoute.preload(), InfoHub.preload(), ...WORLD_PAGE_CHUNKS.map((c) => c.preload())]);
}
