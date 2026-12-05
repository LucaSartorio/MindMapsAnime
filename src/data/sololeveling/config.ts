import type { LabeledOption } from '@/types';

/**
 * Ruoli specifici di Solo Leveling (quelli universali — protagonist, antagonist, ally… — sono
 * già localizzati). Usati da `Character.role` e risolti tramite `WorldConfig.characterRoles`.
 * Solo ruoli attestati dalle fonti (en-wiki «Solo Leveling», ko-wiki 나 혼자만 레벨업): le
 * classi degli Hunter (Fighter, Mage, Healer…) NON sono ruoli (fonte editoriale unica, batch 9).
 */
export const SL_ROLES: LabeledOption[] = [
  { id: 'hunter', label: { it: 'Hunter', en: 'Hunter', fr: 'Chasseur', de: 'Jäger', es: 'Cazador' } },
  { id: 'guild_master', label: { it: 'Capogilda', en: 'Guild master', fr: 'Maître de guilde', de: 'Gildenmeister', es: 'Líder de gremio' } },
  { id: 'association_chairman', label: { it: "Presidente dell'Associazione Hunter", en: 'Hunters Association chairman', fr: "Président de l'Association des chasseurs", de: 'Vorsitzender der Jägervereinigung', es: 'Presidente de la Asociación de Cazadores' } },
  { id: 'national_level_hunter', label: { it: 'Hunter di livello nazionale', en: 'National Level Hunter', fr: 'Chasseur de niveau national', de: 'Jäger auf nationaler Ebene', es: 'Cazador de nivel nacional' } },
  { id: 'shadow_soldier', label: { it: "Soldato d'ombra", en: 'Shadow soldier', fr: "Soldat de l'ombre", de: 'Schattensoldat', es: 'Soldado de sombra' } },
  { id: 'shadow_monarch', label: { it: 'Monarca delle Ombre', en: 'Shadow Monarch', fr: 'Monarque des Ombres', de: 'Schattenmonarch', es: 'Monarca de las Sombras' } },
  { id: 'monarch', label: { it: 'Monarca', en: 'Monarch', fr: 'Monarque', de: 'Monarch', es: 'Monarca' } },
  { id: 'civilian', label: { it: 'Civile', en: 'Civilian', fr: 'Civil', de: 'Zivilist', es: 'Civil' } },
];

/**
 * Gradi degli Hunter (`Character.ninjaRank`), dal più basso al più alto: E → S, poi gli Hunter di
 * livello nazionale (en-wiki, Beebom). Il grado si assegna solo se una fonte lo dichiara; chi
 * cambia grado nel corso della storia (Jinwoo) lo descrive in `rank`.
 */
export const SL_RANKS: LabeledOption[] = [
  { id: 'e', label: { it: 'Rango E', en: 'E-rank', fr: 'Rang E', de: 'E-Rang', es: 'Rango E' } },
  { id: 'd', label: { it: 'Rango D', en: 'D-rank', fr: 'Rang D', de: 'D-Rang', es: 'Rango D' } },
  { id: 'c', label: { it: 'Rango C', en: 'C-rank', fr: 'Rang C', de: 'C-Rang', es: 'Rango C' } },
  { id: 'b', label: { it: 'Rango B', en: 'B-rank', fr: 'Rang B', de: 'B-Rang', es: 'Rango B' } },
  { id: 'a', label: { it: 'Rango A', en: 'A-rank', fr: 'Rang A', de: 'A-Rang', es: 'Rango A' } },
  { id: 's', label: { it: 'Rango S', en: 'S-rank', fr: 'Rang S', de: 'S-Rang', es: 'Rango S' } },
  { id: 'national', label: { it: 'Livello nazionale', en: 'National Level', fr: 'Niveau national', de: 'Nationales Niveau', es: 'Nivel nacional' } },
];
