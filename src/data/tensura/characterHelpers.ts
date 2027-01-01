import type { Character } from '@/types';

/** Default comuni ai personaggi di That Time I Got Reincarnated as a Slime (canon del manga e verificati salvo override). */
export const ch = (c: Omit<Character, 'worldId'>): Character => ({
  worldId: 'world-tensura',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...c,
});
