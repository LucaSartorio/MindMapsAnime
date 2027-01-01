import type { WorldTexts } from './types';

/**
 * Testi in francese del registro mondi (`title`, `subtitle`, `description`), per `slug` del mondo.
 * IT/EN restano in `src/data/worlds.ts`; questo file arriva nel bundle client solo col chunk della lingua
 * (`ensureLocaleResources`), mentre Node/SSR/script lo applicano subito (`./eager.ts`).
 */
export const worldTextsFr: WorldTexts = {
  naruto: {
    title: 'Naruto',
    subtitle: 'Nations Élémentaires · Monde des ninjas',
    description: 'Explorez les Nations Élémentaires, les Cinq Villages Cachés et les parcours des ninjas les plus emblématiques. Des missions au Pays des Vagues à la Quatrième Grande Guerre Ninja.',
  },
  hunterxhunter: {
    title: 'Hunter x Hunter',
    subtitle: 'Un monde de Hunters',
    description: 'Le monde de Gon, Killua et des Hunters. Personnages, techniques de Nen, factions, arcs narratifs et la carte du Monde Connu : continents, nations, lac Mobius et Continent Obscur.',
  },
  onepiece: {
    title: 'One Piece',
    subtitle: 'Grand Line · L’ère de la piraterie',
    description: 'Le monde de Luffy et de l’équipage au Chapeau de Paille. Naviguez sur Grand Line, d’East Blue à Wano, à travers les îles des quatre mers, Paradise, le Nouveau Monde et la route vers le One Piece.',
  },
  dragonball: {
    title: 'Dragon Ball',
    subtitle: 'Dragon Balls · Arts martiaux',
    description: 'Le monde de Goku : de la quête des sept Dragon Balls aux tournois d’arts martiaux, des combats contre Freezer, Cell et Majin Boo jusqu’au Tournoi du Pouvoir de Dragon Ball Super.',
  },
  attackontitan: {
    title: 'L’Attaque des Titans',
    subtitle: 'Murs et Titans',
    description: 'Le monde de L’Attaque des Titans reconstruit en sept cartes originales : la Terre renversée avec Marley, le Moyen-Orient et Hizuru, l’île du Paradis, les trois Murs à l’échelle avec leurs douze districts, Shiganshina, Trost, Liberio et les Chemins. Eren, Mikasa, Armin et le Bataillon d’exploration, les Neuf Titans et leurs détenteurs, les Guerriers de Mahr, les Ackerman et la famille royale, de la chute du Mur Maria au Grand Terrassement.',
  },
  bleach: {
    title: 'Bleach',
    subtitle: 'Soul Society · Shinigami',
    description: 'Les trois mondes de Bleach reconstruits sur une carte originale : Karakura et le Monde des Vivants, la Soul Society avec le Seireitei et les 320 districts du Rukongai, le Hueco Mundo et Las Noches, le Dangai, le Reiōkyū et l’Enfer. Ichigo le Shinigami remplaçant, le Gotei 13 avec tous les Zanpakutō, Shikai et Bankai, les Espada d’Aizen et les Quincy du Wandenreich, jusqu’à la Guerre Sanglante de Mille Ans.',
  },
  fullmetalalchemist: {
    title: 'Fullmetal Alchemist',
    subtitle: 'Amestris · Échange équivalent',
    description: "Amestris reconstituée dans une carte originale : les cinq zones avec Central City, Resembool, Ishbal, Dublith et la forteresse de Briggs, les pays voisins et le désert de Xerxes vers Xing. Edward et Alphonse Elric et la quête de la pierre philosophale, l'armée et les Alchimistes d'État, les Homonculus et Père, de la guerre d'Ishbal au Jour promis, plus le film L'Étoile sacrée de Milos.",
  },
  frieren: {
    title: 'Frieren',
    subtitle: 'Au-delà de la fin du voyage',
    description: 'Le long chemin de Frieren vers Aureole arrive bientôt : les terres du Nord, les villes et villages traversés par la troupe du Héros, les démons et l’examen de Mage de première classe.',
  },
  toriko: {
    title: 'Toriko',
    subtitle: 'Gourmet World · Chasseurs gastronomiques',
    description: 'L’ère du Gourmet arrive bientôt : le Monde Humain et le Gourmet World, les ingrédients légendaires, les Quatre Rois Célestes et la chasse au GOD.',
  },
  fairytail: {
    title: 'Fairy Tail',
    subtitle: 'Fiore · Guildes de mages',
    description: 'Le continent d’Ishgar arrive bientôt : le royaume de Fiore avec Magnolia et la guilde de Fairy Tail, les Grands Jeux Magiques, Edolas et Alvarez.',
  },
  jujutsukaisen: {
    title: 'Jujutsu Kaisen',
    subtitle: 'Exorcistes & Fléaux',
    description: 'Le Japon des exorcistes reconstruit en six cartes originales : l’archipel avec les dix colonies du Culling Game, Tokyo, Shibuya sous le Voile, le lycée d’exorcisme de Tokyo, Kyoto et Sendai. Yuji, Megumi, Nobara et Gojo, les clans Gojo, Zen’in et Kamo, les fléaux de calamité, Kenjaku et Sukuna, de l’ère Heian et du passé de Gojo et Geto jusqu’à l’incident de Shibuya, au Culling Game et à l’affrontement de Shinjuku.',
  },
  demonslayer: {
    title: 'Demon Slayer',
    subtitle: 'Kimetsu no Yaiba · Ère Taishō',
    description: 'Le Japon de l’ère Taishō arrive bientôt : le mont Sagiri et la Sélection finale, le Quartier des plaisirs, le Village des forgerons, le Corps des pourfendeurs de démons et les Lunes supérieures.',
  },
  blackclover: {
    title: 'Black Clover',
    subtitle: 'Royaume de Clover · Chevaliers-Mages',
    description: 'Le continent des quatre enseignes : le Royaume de Clover d’Asta et Yuno, Diamond la militariste, Spade de la Triade des Ténèbres au-delà de la zone neutre, Heart et ses esprits. Les grimoires et leur Tour, les neuf compagnies de Chevaliers-Mages et le Taureau Noir, l’Œil Maléfique du Soleil Levant et les elfes, la Triade des Ténèbres et les démons au-delà de la porte du monde souterrain.',
  },
  sololeveling: {
    title: 'Solo Leveling',
    subtitle: 'Chasseurs, portails et donjons',
    description: "La Terre de Solo Leveling reconstituée dans des cartes originales : les pays des chasseurs de niveau national, la Corée du Sud avec Séoul et l'île de Jeju, et une carte narrative des donjons et des autres mondes, du double donjon à la Forteresse démoniaque. Sung Jinwoo, le chasseur le plus faible choisi par le Système comme unique Joueur, les guildes et l'Association des chasseurs, l'Armée des ombres, les Monarques et les Dirigeants : les 22 arcs du webtoon et de son histoire parallèle, du double donjon à la guerre des Monarques.",
  },
  tensura: {
    title: "Moi, quand je me réincarne en Slime",
    subtitle: "Tempest · Grande Forêt de Jura",
    description: "Le monde de Moi, quand je me réincarne en Slime reconstitué dans des cartes originales : le Monde central, la Grande Forêt de Jura et la Ville de Limule, capitale de la nation des monstres de Tempest. Limule, l'employé de bureau réincarné en slime, le dragon Veldra, Millim et les autres rois-démons, l'Église d'Occident, le Conseil des pays de l'Occident et l'Empire de l'Est : 13 arcs du manga et du light novel, de la grotte du dragon scellé à la guerre entre anges et démons.",
  },
  mushokutensei: {
    title: "Mushoku Tensei",
    subtitle: "Le voyage de Rudeus Greyrat",
    description: "Le monde de Rudeus arrive bientôt : le royaume d’Asura, le continent des Démons, Millis, la Grande Forêt et l’incident de téléportation de Fittoa.",
  },
  rezero: {
    title: "Re:Zero",
    subtitle: "Re:vivre dans un autre monde à partir de zéro",
    description: "Le monde de Subaru Natsuki arrive bientôt : le royaume de Lugunica et la Sélection royale, le Sanctuaire, la cité aquatique de Priestella et le Culte de la Sorcière.",
  },
  swordartonline: {
    title: "Sword Art Online",
    subtitle: "Aincrad · Mondes virtuels",
    description: "Les mondes virtuels de Kirito arrivent bientôt : les cent étages d’Aincrad, Alfheim, Gun Gale Online et l’Underworld.",
  },
  sevendeadlysins: {
    title: "The Seven Deadly Sins",
    subtitle: "Britannia · Royaume de Liones",
    description: "La Britannia des Seven Deadly Sins arrive bientôt : le royaume de Liones, les Chevaliers sacrés, les Dix Commandements et la guerre entre les clans.",
  },
  myheroacademia: {
    title: "My Hero Academia",
    subtitle: "Alters · Héros professionnels",
    description: "La société des Alters arrive bientôt : le lycée Yuei, les héros professionnels, la Ligue des Vilains et l’affrontement avec All For One.",
  },
  onepunchman: {
    title: "One Punch Man",
    subtitle: "Association des héros · Ville Z",
    description: "Le monde de Saitama arrive bientôt : les villes de A à Z, l’Association des héros et ses classes, les monstres et l’Association des monstres.",
  },
  madeinabyss: {
    title: "Made in Abyss",
    subtitle: "Orth · Les couches de l’Abysse",
    description: "La descente de Riko et Reg arrive bientôt : la ville d’Orth, les couches de l’Abysse, sa malédiction et les Sifflets blancs.",
  },
  shangrilafrontier: {
    title: "Shangri-La Frontier",
    subtitle: "Le jeu en réalité virtuelle",
    description: "Le monde de jeu de Sunraku arrive bientôt : les régions de Shangri-La Frontier, les Monstres uniques, les quêtes légendaires et les clans de joueurs.",
  },
  chainsawman: {
    title: "Chainsaw Man",
    subtitle: "Sécurité publique · Chasseurs de démons",
    description: "Le monde de Denji arrive bientôt : les Chasseurs de démons de la Sécurité publique, les démons et leurs contrats, les lieux des combats les plus féroces.",
  },
  berserk: {
    title: "Berserk",
    subtitle: "Midland · L’ère de l’épée",
    description: "Le monde de Guts arrive bientôt : le royaume de Midland, la Troupe du Faucon, l’Empire kushan, la Main de Dieu et le voyage vers Elfhelm.",
  },
  magi: {
    title: "Magi",
    subtitle: "Donjons · Djinns",
    description: "Le monde d’Aladdin arrive bientôt : les Donjons et leurs Djinns, Balbadd, Sindria, l’Empire Kou et Magnostadt.",
  },
  jojo: {
    title: "JoJo’s Bizarre Adventure",
    subtitle: "Stands · La lignée des Joestar",
    description: "La saga des Joestar arrive bientôt : l’Onde, les Stands, le voyage vers l’Égypte, Morioh et Naples.",
  },
  shieldhero: {
    title: "The Rising of the Shield Hero",
    subtitle: "Melromarc · Les Quatre Héros cardinaux",
    description: "Le monde de Naofumi arrive bientôt : le royaume de Melromarc, les Quatre Héros cardinaux, les Vagues de la catastrophe et Faubrey.",
  },
  fireforce: {
    title: "Fire Force",
    subtitle: "Tokyo · Brigades spéciales anti-incendie",
    description: "Le Tokyo de Shinra arrive bientôt : les Brigades spéciales anti-incendie, les Infernaux, les générations de pyrokinésistes et le mystère de la combustion humaine.",
  },
  vinlandsaga: {
    title: "Vinland Saga",
    subtitle: "Islande · Angleterre · Vinland",
    description: "Le voyage de Thorfinn arrive bientôt : l’Islande, l’Angleterre de Knut, la ferme de Ketil au Danemark et la route vers le Vinland.",
  },
  overlord: {
    title: "Overlord",
    subtitle: "Nazarick · Le Nouveau Monde",
    description: "Le Nouveau Monde d’Ainz Ooal Gown arrive bientôt : le Grand Tombeau de Nazarick, le royaume de Re-Estize, l’Empire Baharuth et la Théocratie de Slane.",
  },
  drstone: {
    title: "Dr. Stone",
    subtitle: "Le Royaume de la science",
    description: "Le monde pétrifié de Senku arrive bientôt : le village d’Ishigami, l’Empire de la force de Tsukasa, l’île au trésor et la renaissance de la civilisation.",
  },
  gachiakuta: {
    title: "Gachiakuta",
    subtitle: "Le Gouffre · Les Nettoyeurs",
    description: "Le monde de Rudo arrive bientôt : la ville suspendue, le Gouffre où l’on jette déchets et condamnés, les Nettoyeurs et les Givers avec leurs outils.",
  },
};
