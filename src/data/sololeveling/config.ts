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

/**
 * CATEGORIE del sistema di poteri (`ability.categories` → `jutsu.type`): il Sistema, i poteri
 * del Monarca delle Ombre, i poteri dei Sovrani, le specialità di singoli personaggi e gli
 * oggetti magici con un effetto proprio (Kamish's Wrath, Cup of Reincarnation; l'equipaggiamento
 * comune non è modellato). Non sono categorie: le classi degli Hunter (fonte editoriale unica,
 * nessun personaggio con nome legato a una classe), statistiche, missioni e inventario del
 * Sistema, i poteri dei Monarchi (le fonti danno solo i titoli). Nessun secondo facet
 * (`ability.attribute`).
 */
export const SL_ABILITY_CATEGORIES: LabeledOption[] = [
  { id: 'system', label: { it: 'Il Sistema', en: 'The System', fr: 'Le Système', de: 'Das System', es: 'El Sistema' } },
  { id: 'shadow_monarch', label: { it: 'Poteri del Monarca delle Ombre', en: 'Shadow Monarch powers', fr: 'Pouvoirs du Monarque des Ombres', de: 'Kräfte des Schattenmonarchen', es: 'Poderes del Monarca de las Sombras' } },
  { id: 'rulers', label: { it: 'Poteri dei Sovrani', en: "Rulers' powers", fr: 'Pouvoirs des Souverains', de: 'Kräfte der Herrscher', es: 'Poderes de los Gobernantes' } },
  { id: 'character_skills', label: { it: 'Specialità dei personaggi', en: 'Character specialties', fr: 'Spécialités des personnages', de: 'Spezialitäten der Charaktere', es: 'Especialidades de los personajes' } },
  { id: 'artifacts', label: { it: 'Oggetti magici', en: 'Magic items', fr: 'Objets magiques', de: 'Magische Gegenstände', es: 'Objetos mágicos' } },
];
