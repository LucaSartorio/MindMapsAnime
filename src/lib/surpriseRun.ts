/**
 * Esecuzione di "Sorprendimi" nel browser (chunk lazy, caricato al clic): scarica l'indice della lingua, legge il
 * momento della storia attivo e il mondo corrente, sceglie e restituisce il percorso. Mai in render: solo da un clic.
 */
import { loadSearchIndex } from '@/components/search/searchIndexClient';
import { useMapStore, useWorldStore } from '@/store';
import { momentFilter, pickSurprise } from '@/lib/surprise';
import type { SeoLocale } from '@/seo/config';
import { worldOfPath } from '@/seo/paths';

export async function surpriseHref(lang: SeoLocale, currentPath: string): Promise<string | null> {
  const index = await loadSearchIndex(lang);
  const { dataset } = useWorldStore.getState();
  // Il momento vale per il mondo che si sta guardando (stesso dataset in memoria).
  const current = worldOfPath(currentPath);
  const moment = current && dataset?.world.id === current.id ? useMapStore.getState().filters.untilArcId : null;
  const pick = pickSurprise(index, { excludeHref: currentPath, allow: momentFilter(dataset, moment) });
  return pick?.href ?? null;
}
