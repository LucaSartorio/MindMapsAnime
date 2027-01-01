import type { LabeledOption } from '@/types';

/**
 * Ruoli specifici di That Time I Got Reincarnated as a Slime (`Character.role`, risolti da
 * `WorldConfig.characterRoles`). Quelli universali (protagonist, ally, leader…) sono già localizzati.
 * Le lingue diverse da it/en sono traduzioni descrittive, non termini verificati su un'edizione.
 */
export const TSR_ROLES: LabeledOption[] = [
  { id: 'demon_lord', label: { it: 'Re demone', en: 'Demon Lord', fr: 'Seigneur démon', de: 'Dämonenkönig', es: 'Señor demonio', ja: '魔王' } },
  { id: 'hero', label: { it: 'Eroe', en: 'Hero', fr: 'Héros', de: 'Held', es: 'Héroe', ja: '勇者' } },
  { id: 'otherworlder', label: { it: 'Otherworlder', en: 'Otherworlder', fr: "Venu d'un autre monde", de: 'Aus einer anderen Welt', es: 'De otro mundo', ja: '異世界人' } },
  { id: 'ruler', label: { it: 'Sovrano', en: 'Ruler', fr: 'Souverain', de: 'Herrscher', es: 'Soberano', ja: '君主' } },
  { id: 'chieftain', label: { it: 'Capotribù', en: 'Chieftain', fr: 'Chef de tribu', de: 'Häuptling', es: 'Jefe tribal', ja: '族長' } },
  { id: 'commander', label: { it: 'Comandante', en: 'Commander', fr: 'Commandant', de: 'Kommandant', es: 'Comandante', ja: '指揮官' } },
  { id: 'warrior', label: { it: 'Guerriero', en: 'Warrior', fr: 'Guerrier', de: 'Krieger', es: 'Guerrero', ja: '戦士' } },
  { id: 'knight', label: { it: 'Cavaliere', en: 'Knight', fr: 'Chevalier', de: 'Ritter', es: 'Caballero', ja: '騎士' } },
  { id: 'swordsman', label: { it: 'Spadaccino', en: 'Swordsman', fr: 'Épéiste', de: 'Schwertkämpfer', es: 'Espadachín', ja: '剣士' } },
  { id: 'mage', label: { it: 'Mago', en: 'Mage', fr: 'Mage', de: 'Magier', es: 'Mago', ja: '魔法使い' } },
  { id: 'adventurer', label: { it: 'Avventuriero', en: 'Adventurer', fr: 'Aventurier', de: 'Abenteurer', es: 'Aventurero', ja: '冒険者' } },
  { id: 'guardian', label: { it: 'Guardiano', en: 'Guardian', fr: 'Gardien', de: 'Wächter', es: 'Guardián', ja: '守護者' } },
  { id: 'bodyguard', label: { it: 'Guardia del corpo', en: 'Bodyguard', fr: 'Garde du corps', de: 'Leibwache', es: 'Guardaespaldas', ja: '護衛' } },
  { id: 'spy', label: { it: 'Spia', en: 'Spy', fr: 'Espion', de: 'Spion', es: 'Espía', ja: '隠密' } },
  { id: 'harlequin', label: { it: 'Pagliaccio', en: 'Harlequin', fr: 'Arlequin', de: 'Harlekin', es: 'Arlequín', ja: '道化' } },
  { id: 'clergy', label: { it: 'Ecclesiastico', en: 'Clergy', fr: 'Ecclésiastique', de: 'Geistlicher', es: 'Clérigo', ja: '聖職者' } },
  { id: 'priestess', label: { it: 'Sacerdotessa', en: 'Priestess', fr: 'Prêtresse', de: 'Priesterin', es: 'Sacerdotisa', ja: '巫女' } },
  { id: 'advisor', label: { it: 'Consigliere', en: 'Adviser', fr: 'Conseiller', de: 'Berater', es: 'Consejero', ja: '相談役' } },
  { id: 'secretary', label: { it: 'Segretaria', en: 'Secretary', fr: 'Secrétaire', de: 'Sekretärin', es: 'Secretaria', ja: '秘書' } },
  { id: 'diplomat', label: { it: 'Diplomatico', en: 'Diplomat', fr: 'Diplomate', de: 'Diplomat', es: 'Diplomático', ja: '外交官' } },
  { id: 'merchant', label: { it: 'Mercante', en: 'Merchant', fr: 'Marchand', de: 'Händler', es: 'Mercader', ja: '商人' } },
  { id: 'blacksmith', label: { it: 'Fabbro', en: 'Blacksmith', fr: 'Forgeron', de: 'Schmied', es: 'Herrero', ja: '鍛冶師' } },
  { id: 'researcher', label: { it: 'Ricercatore', en: 'Researcher', fr: 'Chercheur', de: 'Forscher', es: 'Investigador', ja: '研究者' } },
  { id: 'hunter', label: { it: 'Cacciatore', en: 'Hunter', fr: 'Chasseur', de: 'Jäger', es: 'Cazador', ja: '狩人' } },
  { id: 'student', label: { it: 'Allievo', en: 'Student', fr: 'Élève', de: 'Schüler', es: 'Alumno', ja: '生徒' } },
];

/**
 * Razze del Mondo Centrale (`Character.race`, risolte da `WorldConfig.characterRaces`). `human` e `majin`
 * sostituiscono le etichette globali, che seguono Dragon Ball («Terrestre», Majin Bu).
 */
export const TSR_RACES: LabeledOption[] = [
  { id: 'human', label: { it: 'Umano', en: 'Human', fr: 'Humain', de: 'Mensch', es: 'Humano', ja: '人間' } },
  { id: 'majin', label: { it: 'Majin', en: 'Majin', fr: 'Majin', de: 'Majin', es: 'Majin', ja: '魔人' } },
  { id: 'slime', label: { it: 'Slime', en: 'Slime', fr: 'Slime', de: 'Schleim', es: 'Slime', ja: 'スライム' } },
  { id: 'true_dragon', label: { it: 'Vero Drago', en: 'True Dragon', fr: 'Dragon véritable', de: 'Wahrer Drache', es: 'Dragón verdadero', ja: '竜種' } },
  { id: 'dragonoid', label: { it: 'Dragonoide', en: 'Dragonoid', fr: 'Dragonoïde', de: 'Dragonoid', es: 'Dragonoide', ja: '竜人' } },
  { id: 'dragonewt', label: { it: 'Dragonewt', en: 'Dragonewt', fr: 'Dragonewt', de: 'Dragonewt', es: 'Dragonewt', ja: '龍人族' } },
  { id: 'lizardman', label: { it: 'Lizardman', en: 'Lizardman', fr: 'Homme-lézard', de: 'Echsenmensch', es: 'Hombre lagarto', ja: '蜥蜴人族' } },
  { id: 'kijin', label: { it: 'Kijin', en: 'Kijin', fr: 'Kijin', de: 'Kijin', es: 'Kijin', ja: '鬼人' } },
  { id: 'hobgoblin', label: { it: 'Hobgoblin', en: 'Hobgoblin', fr: 'Hobgobelin', de: 'Hobgoblin', es: 'Hobgoblin', ja: 'ホブゴブリン' } },
  { id: 'tempest_wolf', label: { it: 'Lupo della tempesta', en: 'Tempest Wolf', fr: 'Loup des tempêtes', de: 'Sturmwolf', es: 'Lobo de la tempestad', ja: '嵐牙狼族' } },
  { id: 'orc', label: { it: 'Orco', en: 'Orc', fr: 'Orc', de: 'Ork', es: 'Orco', ja: '豚頭族' } },
  { id: 'orc_king', label: { it: 'Orc King', en: 'Orc King', fr: 'Roi orc', de: 'Orkkönig', es: 'Rey orco', ja: '猪人王' } },
  { id: 'dwarf', label: { it: 'Nano', en: 'Dwarf', fr: 'Nain', de: 'Zwerg', es: 'Enano', ja: 'ドワーフ' } },
  { id: 'beastman', label: { it: 'Lycanthrope', en: 'Lycanthrope', fr: 'Homme-bête', de: 'Tiermensch', es: 'Hombre bestia', ja: '獣人族' } },
  { id: 'harpy', label: { it: 'Arpia', en: 'Harpy', fr: 'Harpie', de: 'Harpyie', es: 'Arpía', ja: '有翼族' } },
  { id: 'lamia', label: { it: 'Lamia', en: 'Lamia', fr: 'Lamie', de: 'Lamia', es: 'Lamia', ja: 'ラミア' } },
  { id: 'vampire', label: { it: 'Vampiro', en: 'Vampire', fr: 'Vampire', de: 'Vampir', es: 'Vampiro', ja: '吸血鬼族' } },
  { id: 'fairy', label: { it: 'Fata', en: 'Fairy', fr: 'Fée', de: 'Fee', es: 'Hada', ja: '妖精族' } },
  { id: 'giant', label: { it: 'Gigante', en: 'Giant', fr: 'Géant', de: 'Riese', es: 'Gigante', ja: '巨人族' } },
  { id: 'fallen_angel', label: { it: 'Angelo caduto', en: 'Fallen angel', fr: 'Ange déchu', de: 'Gefallener Engel', es: 'Ángel caído', ja: '堕天族' } },
  { id: 'dryad', label: { it: 'Driade', en: 'Dryad', fr: 'Dryade', de: 'Dryade', es: 'Dríade', ja: '樹妖精' } },
  { id: 'tengu', label: { it: 'Tengu', en: 'Tengu', fr: 'Tengu', de: 'Tengu', es: 'Tengu', ja: '天狗' } },
  { id: 'fox_demon', label: { it: 'Demone volpe', en: 'Fox demon', fr: 'Démon renard', de: 'Fuchsdämon', es: 'Demonio zorro', ja: '妖狐' } },
  { id: 'arch_doll', label: { it: 'Arch Doll', en: 'Arch Doll', fr: 'Arch Doll', de: 'Arch Doll', es: 'Arch Doll', ja: '魔将人形' } },
  { id: 'mystic', label: { it: 'Mystic', en: 'Mystic', fr: 'Mystique', de: 'Mystic', es: 'Místico', ja: '妖魔族' } },
  { id: 'insector', label: { it: 'Insector', en: 'Insector', fr: 'Insectoïde', de: 'Insektoid', es: 'Insectoide', ja: '蟲型魔人' } },
  { id: 'cryptid', label: { it: 'Criptide', en: 'Cryptid', fr: 'Cryptide', de: 'Kryptid', es: 'Críptido', ja: '幻獣族' } },
  { id: 'manas', label: { it: 'Manas', en: 'Manas', fr: 'Manas', de: 'Manas', es: 'Manas', ja: '神智核' } },
  { id: 'wight', label: { it: 'Wight', en: 'Wight', fr: 'Wight', de: 'Wight', es: 'Wight', ja: '死霊' } },
];

/** Categorie di `Jutsu.type` (termine UI «Abilità»). Le lingue diverse da it/en sono traduzioni descrittive. */
export const TSR_ABILITY_CATEGORIES: LabeledOption[] = [
  { id: 'unique_skill', label: { it: 'Abilità uniche', en: 'Unique Skills', fr: 'Compétences uniques', de: 'Einzigartige Fähigkeiten', es: 'Habilidades únicas', ja: 'ユニークスキル' } },
  { id: 'ultimate_skill', label: { it: 'Abilità supreme', en: 'Ultimate Skills', fr: 'Compétences ultimes', de: 'Ultimative Fähigkeiten', es: 'Habilidades definitivas', ja: '究極能力' } },
  { id: 'extra_skill', label: { it: 'Abilità extra e doti innate', en: 'Extra Skills and innate traits', fr: 'Compétences extra et innées', de: 'Extra- und angeborene Fähigkeiten', es: 'Habilidades extra e innatas', ja: 'エクストラスキル・固有能力' } },
  { id: 'magic', label: { it: 'Magia', en: 'Magic', fr: 'Magie', de: 'Magie', es: 'Magia', ja: '魔法' } },
  { id: 'art', label: { it: 'Arti di combattimento', en: 'Combat arts', fr: 'Arts de combat', de: 'Kampfkünste', es: 'Artes de combate', ja: '技術（アーツ）' } },
  { id: 'magic_item', label: { it: 'Oggetti magici', en: 'Magic items', fr: 'Objets magiques', de: 'Magische Gegenstände', es: 'Objetos mágicos', ja: '魔法道具' } },
];
