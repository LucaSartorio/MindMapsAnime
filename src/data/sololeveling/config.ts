import type { LabeledOption } from '@/types';

/**
 * Ruoli specifici di Solo Leveling (quelli universali — protagonist, antagonist, ally… — sono
 * già localizzati). Usati da `Character.role` e risolti tramite `WorldConfig.characterRoles`.
 * Solo ruoli attestati dalle fonti (en-wiki «Solo Leveling», ko-wiki 나 혼자만 레벨업): le
 * classi degli Hunter (Fighter, Mage, Healer…) NON sono ruoli (fonte editoriale unica, batch 9).
 */
export const SL_ROLES: LabeledOption[] = [
  { id: 'hunter', label: { it: 'Hunter', en: 'Hunter', fr: 'Chasseur', de: 'Jäger', es: 'Cazador', ja: 'ハンター' } },
  { id: 'guild_master', label: { it: 'Capogilda', en: 'Guild master', fr: 'Maître de guilde', de: 'Gildenmeister', es: 'Líder de gremio', ja: 'ギルドマスター' } },
  { id: 'association_chairman', label: { it: "Presidente dell'Associazione Hunter", en: 'Hunters Association chairman', fr: "Président de l'Association des chasseurs", de: 'Vorsitzender der Jägervereinigung', es: 'Presidente de la Asociación de Cazadores', ja: 'ハンター協会会長' } },
  { id: 'national_level_hunter', label: { it: 'Hunter di livello nazionale', en: 'National Level Hunter', fr: 'Chasseur de niveau national', de: 'Jäger auf nationaler Ebene', es: 'Cazador de nivel nacional', ja: '国家権力級ハンター' } },
  { id: 'shadow_soldier', label: { it: "Soldato d'ombra", en: 'Shadow soldier', fr: "Soldat de l'ombre", de: 'Schattensoldat', es: 'Soldado de sombra', ja: '影の兵士' } },
  { id: 'shadow_monarch', label: { it: 'Monarca delle Ombre', en: 'Shadow Monarch', fr: 'Monarque des Ombres', de: 'Schattenmonarch', es: 'Monarca de las Sombras', ja: '影の君主' } },
  { id: 'monarch', label: { it: 'Monarca', en: 'Monarch', fr: 'Monarque', de: 'Monarch', es: 'Monarca', ja: '君主' } },
  { id: 'civilian', label: { it: 'Civile', en: 'Civilian', fr: 'Civil', de: 'Zivilist', es: 'Civil', ja: '民間人' } },
];

/**
 * Gradi degli Hunter (`Character.ninjaRank`), dal più basso al più alto: E → S, poi gli Hunter di
 * livello nazionale (en-wiki, Beebom). Il grado si assegna solo se una fonte lo dichiara; chi
 * cambia grado nel corso della storia (Jinwoo) lo descrive in `rank`.
 */
export const SL_RANKS: LabeledOption[] = [
  { id: 'e', label: { it: 'Rango E', en: 'E-rank', fr: 'Rang E', de: 'E-Rang', es: 'Rango E', ja: 'E級' } },
  { id: 'd', label: { it: 'Rango D', en: 'D-rank', fr: 'Rang D', de: 'D-Rang', es: 'Rango D', ja: 'D級' } },
  { id: 'c', label: { it: 'Rango C', en: 'C-rank', fr: 'Rang C', de: 'C-Rang', es: 'Rango C', ja: 'C級' } },
  { id: 'b', label: { it: 'Rango B', en: 'B-rank', fr: 'Rang B', de: 'B-Rang', es: 'Rango B', ja: 'B級' } },
  { id: 'a', label: { it: 'Rango A', en: 'A-rank', fr: 'Rang A', de: 'A-Rang', es: 'Rango A', ja: 'A級' } },
  { id: 's', label: { it: 'Rango S', en: 'S-rank', fr: 'Rang S', de: 'S-Rang', es: 'Rango S', ja: 'S級' } },
  { id: 'national', label: { it: 'Livello nazionale', en: 'National Level', fr: 'Niveau national', de: 'Nationales Niveau', es: 'Nivel nacional', ja: '国家権力級' } },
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
  { id: 'system', label: { it: 'Il Sistema', en: 'The System', fr: 'Le Système', de: 'Das System', es: 'El Sistema', ja: 'システム' } },
  { id: 'shadow_monarch', label: { it: 'Poteri del Monarca delle Ombre', en: 'Shadow Monarch powers', fr: 'Pouvoirs du Monarque des Ombres', de: 'Kräfte des Schattenmonarchen', es: 'Poderes del Monarca de las Sombras', ja: '影の君主の力' } },
  { id: 'rulers', label: { it: 'Poteri dei Sovrani', en: "Rulers' powers", fr: 'Pouvoirs des Dirigeants', de: 'Kräfte der Herrscher', es: 'Poderes de los Gobernantes', ja: '支配者たちの力' } },
  { id: 'character_skills', label: { it: 'Specialità dei personaggi', en: 'Character specialties', fr: 'Spécialités des personnages', de: 'Spezialitäten der Charaktere', es: 'Especialidades de los personajes', ja: 'キャラクター固有の能力' } },
  { id: 'artifacts', label: { it: 'Oggetti magici', en: 'Magic items', fr: 'Objets magiques', de: 'Magische Gegenstände', es: 'Objetos mágicos', ja: '魔法アイテム' } },
];
