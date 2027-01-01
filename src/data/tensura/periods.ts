import type { Localizable } from '@/types';

/** Periodi della timeline: fasi editoriali ancorate ai capitoli del manga (valori fissi, il filtro non si frammenta). */
export const P = {
  remote: { it: 'Passato remoto', en: 'Distant past' },
  backstory: { it: "Prima dell'arrivo di Rimuru", en: "Before Rimuru's arrival" },
  forest: { it: 'La nascita di Tempest (capp. 1-39)', en: 'The birth of Tempest (ch. 1-39)' },
  kingdoms: { it: 'Fra i regni umani (capp. 40-52)', en: 'Among the human kingdoms (ch. 40-52)' },
  demonLord: { it: 'Rimuru re demone (capp. 53-86)', en: 'Rimuru the demon lord (ch. 53-86)' },
  nation: { it: 'Tempest e le nazioni (capp. 87-118)', en: 'Tempest and the nations (ch. 87-118)' },
  west: { it: "La crisi dell'Ovest (capp. 119-140)", en: 'The crisis in the West (ch. 119-140)' },
} satisfies Record<string, Localizable>;
