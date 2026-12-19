/**
 * Esecuzione di "Sorprendimi" nel browser (chunk lazy, caricato al clic): scarica l'indice della lingua, legge il
 * momento della storia attivo e il mondo corrente, sceglie e restituisce il percorso. Mai in render: solo da un clic.
 */
import { loadSearchIndex } from '@/components/search/searchIndexClient';
import { useMapStore, useWorldStore } from '@/store';
import { momentFilter, pickSurprise } from '@/lib/surprise';
import type { SeoLocale } from '@/seo/config';

export async function surpriseHref(lang: SeoLocale, currentPath: string): Promise<string | null> {
  const index = await loadSearchIndex(lang);
  const { dataset } = useWorldStore.getState();
  // Il momento resta impostato anche fuori dal mondo: `momentFilter` filtra quel mondo se è in memoria, altrimenti
  // propone solo mondi (nessuno spoiler da un momento di cui non si conosce il mondo).
  const moment = useMapStore.getState().filters.untilArcId;
  const pick = pickSurprise(index, { excludeHref: currentPath, allow: momentFilter(dataset, moment) });
  return pick?.href ?? null;
}
