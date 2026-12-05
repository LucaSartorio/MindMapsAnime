import type { Localizable } from '@/types';

/**
 * Periodi della timeline (valori fissi, così il filtro non si frammenta). La storia non ha un calendario
 * con date: i periodi sono fasi editoriali ancorate ai capitoli del webtoon (numerazione 1-179 + side story 180-200).
 */
export const P = {
  backstory: { it: 'Retroscena (prima del capitolo 1)', en: 'Backstory (before chapter 1)' },
  awakening: { it: 'Il Giocatore del Sistema (capp. 1-45)', en: 'The System\'s Player (ch. 1-45)' },
  rise: { it: 'Red Gate e Castello del Demone (capp. 46-89)', en: 'Red Gate and the Demon Castle (ch. 46-89)' },
  jeju: { it: 'Jeju e il reclutamento (capp. 90-110)', en: 'Jeju and the recruitment (ch. 90-110)' },
  guild: { it: 'La gilda Ahjin e le crisi internazionali (capp. 111-149)', en: 'The Ahjin Guild and the international crises (ch. 111-149)' },
  war: { it: 'La guerra dei Monarchi (capp. 150-179)', en: 'The Monarchs War (ch. 150-179)' },
  side: { it: 'Side story (capp. 180-200)', en: 'Side story (ch. 180-200)' },
} satisfies Record<string, Localizable>;
