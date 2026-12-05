import type { Character } from '@/types';

/**
 * Default comuni ai personaggi di Solo Leveling: canone del webtoon (capitoli 1-179 + side story
 * 180-200) e dato verificato su due fonti indipendenti (en-wiki + ko-wiki). I personaggi con un
 * dato basato su una sola fonte sovrascrivono `referenceStatus: 'needs_verification'`.
 */
export const ch = (c: Omit<Character, 'worldId'>): Character => ({
  worldId: 'world-sololeveling',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...c,
});
