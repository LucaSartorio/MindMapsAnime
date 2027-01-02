import type { Character, CharacterTransformation, Localizable } from '@/types';

/** Default comuni ai personaggi di Bleach (canon e verificati salvo override). */
export const ch = (c: Omit<Character, 'worldId'>): Character => ({
  worldId: 'world-bleach',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...c,
});

/**
 * Stadio di rilascio di una spada (o forma di potere), mostrato nella sezione
 * «Trasformazioni & Power-up» della scheda personaggio. `name` è il nome
 * originale (Senbonzakura Kageyoshi…), identico fra le lingue, oppure `{ it, en }` se è una descrizione.
 */
export const stage = (
  id: string,
  order: number,
  name: string | { it: string; en: string },
  kind: CharacterTransformation['kind'],
  description: Localizable,
  arcId?: string,
  canonStatus?: CharacterTransformation['canonStatus'],
): CharacterTransformation => ({
  id,
  order,
  ...(typeof name === 'string' ? { name } : { name: name.en, localizedName: name }),
  kind,
  description,
  arcId,
  canonStatus,
});

/** Numerali giapponesi delle divisioni (一番隊 … 十三番隊), indicizzati per numero. */
export const KANJI_NUMERALS = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三'] as const;
