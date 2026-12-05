import type { TimelineEvent } from '@/types';

/**
 * Default comuni agli eventi di Solo Leveling: canone del webtoon (capitoli 1-179 + side story 180-200),
 * `needs_verification` salvo override esplicito. Il webtoon non ha un elenco ufficiale di capitoli per scena:
 * gli `mangaChapters` di un evento sono l'intervallo del suo arco (suddivisione editoriale), mai più precisi
 * di così; nessun `animeEpisodes`: le fonti danno solo stime per arco, e un riferimento approssimato non si scrive (data-integrity, «Editorial hygiene»).
 * Il retroscena (prima del capitolo 1) non ha capitoli se non dove il webtoon lo mostra in un arco noto.
 */
export const ev = (
  e: Omit<TimelineEvent, 'worldId' | 'canonStatus' | 'referenceStatus' | 'canon'> &
    Partial<Pick<TimelineEvent, 'canon' | 'referenceStatus'>>,
): TimelineEvent => {
  const canon = e.canon ?? 'canon';
  return {
    worldId: 'world-sololeveling',
    referenceStatus: 'needs_verification',
    ...e,
    canon,
    canonStatus: canon,
  };
};
