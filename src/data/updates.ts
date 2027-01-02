/**
 * Novità pubblicate (pagina "What's New"), dalla più recente alla più vecchia.
 *
 * Fonte: la storia di `main` (un commit unito = pubblicato). `date` è la data del commit su main (YYYY-MM-DD, UTC).
 * I testi vivono nelle chiavi UI `updates.items.<id>.title` / `.body` (sei lingue); `worldIds` sono gli `id` dei mondi
 * (`AnimeWorld.id`, solo `available`) a cui la voce rimanda. `scripts/test-seo.ts` verifica ordine, id, mondi e chiavi.
 */
export type UpdateKind = 'world' | '3d' | 'language' | 'roadmap';

export interface UpdateEntry {
  id: string;
  date: string;
  kind: UpdateKind;
  worldIds?: readonly string[];
}

export const UPDATES: readonly UpdateEntry[] = [
  { id: 'lang-de-ja', date: '2027-01-01', kind: 'language' },
  { id: 'world-tensura', date: '2027-01-01', kind: 'world', worldIds: ['world-tensura'] },
  { id: 'roadmap-19-worlds', date: '2026-12-11', kind: 'roadmap' },
  { id: 'world-solo-leveling', date: '2026-12-05', kind: 'world', worldIds: ['world-sololeveling'] },
  { id: '3d-king-kai-ichiraku', date: '2026-11-29', kind: '3d', worldIds: ['world-dragonball', 'world-naruto'] },
  { id: '3d-baratie', date: '2026-11-27', kind: '3d', worldIds: ['world-onepiece'] },
  { id: 'world-fullmetal-alchemist', date: '2026-11-23', kind: 'world', worldIds: ['world-fullmetalalchemist'] },
  { id: 'lang-fr', date: '2026-10-09', kind: 'language' },
  { id: 'lang-es', date: '2026-10-05', kind: 'language' },
  { id: 'world-dragon-ball', date: '2026-07-01', kind: 'world', worldIds: ['world-dragonball'] },
];
