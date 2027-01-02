import type { AnimeWorld } from '@/types';
import {
  BLACKCLOVER_MAGIC_ATTRIBUTES,
  BLACKCLOVER_MAGIC_KINDS,
  BLACKCLOVER_RANKS,
  BLACKCLOVER_ROLES,
} from '@/data/blackclover/config';
import {
  BLEACH_POWER_CATEGORIES,
  BLEACH_RANKS,
  BLEACH_RELEASE_KINDS,
  BLEACH_ROLES,
} from '@/data/bleach/config';
import {
  AOT_ORIGINS,
  AOT_POWER_CATEGORIES,
  AOT_RANKS,
  AOT_ROLES,
} from '@/data/attackontitan/config';
import {
  JJK_LINEAGES,
  JJK_RANKS,
  JJK_ROLES,
  JJK_TECHNIQUE_CATEGORIES,
} from '@/data/jujutsukaisen/config';
import { FMA_ABILITY_CATEGORIES, FMA_ROLES } from '@/data/fullmetalalchemist/config';
import { NARUTO_SERIES } from '@/data/naruto/config';
import { SL_ABILITY_CATEGORIES, SL_RANKS, SL_ROLES } from '@/data/sololeveling/config';
import { TSR_ABILITY_CATEGORIES, TSR_RACES, TSR_ROLES } from '@/data/tensura/config';
import { EAGER_WORLD_TEXTS } from '@/data/worldTexts/eager';
import { applyWorldTexts, type WorldTextLocale } from '@/data/worldTexts/types';

/**
 * Registro generico di tutti gli anime/manga supportati o pianificati.
 * Aggiungere qui una nuova voce per esporre la card in homepage.
 *
 * Per "available" è richiesto anche un dataset completo in src/data/<slug>/index.ts
 * e una registrazione in src/data/registry.ts.
 *
 * `title`/`subtitle`/`description`: qui solo IT/EN; JA/FR/DE/ES in `src/data/worldTexts/<lang>.ts`
 * (stesso `slug`), così il bundle client iniziale non porta quattro lingue che non mostra.
 */
export const animeWorlds: AnimeWorld[] = [
  {
    id: 'world-naruto',
    slug: 'naruto',
    urlSlug: 'naruto',
    // Dataset tradotto (overlay src/data/naruto/i18n/<lingua>.ts) → URL /es, /fr, /de, /ja.
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Naruto',
      en: 'Naruto',
    },
    subtitle: {
      it: 'Nazioni Elementali · Mondo Ninja',
      en: 'Elemental Nations · Ninja World',
    },
    description: {
      it: 'Esplora le Nazioni Elementali, i Cinque Villaggi Nascosti e i percorsi dei ninja più iconici. Dalle missioni nel Paese delle Onde alla Quarta Guerra Ninja.',
      en: 'Explore the Elemental Nations, the Five Hidden Villages and the journeys of the most iconic ninja. From the Land of Waves to the Fourth Shinobi World War.',
    },
    status: 'available',
    theme: {
      primary: '#f06600',
      accent: '#1f9aff',
      highlight: '#e10b0b',
      background: '#0c0d11',
      // Il logo Naruto ha margini interni ampi: lo "pareggiamo" agli altri.
      logoScale: 1.18,
    },
    defaultMapLevelId: 'naruto-map-world',
    availableMapLevelIds: ['naruto-map-world', 'naruto-map-konoha'],
    coverAssetId: 'naruto-cover-placeholder',
    tags: ['shonen', 'ninja', 'masashi kishimoto', 'jump'],
    metadata: {
      author: 'Masashi Kishimoto',
      publisher: 'Shueisha',
      yearStart: 1999,
      yearEnd: 2014,
    },
    config: {
      // Opere citate nei riferimenti a capitoli/episodi (`lib/mediaRefs.ts`).
      sourceLabels: [
        { id: 'Shippuden', label: { it: 'Shippuden', en: 'Shippuden' } },
        { id: 'Boruto', label: { it: 'Boruto', en: 'Boruto' } },
        { id: 'Boruto: NNG', label: { it: 'Boruto: NNG', en: 'Boruto: NNG' } },
        { id: 'Two Blue Vortex', label: { it: 'Two Blue Vortex', en: 'Two Blue Vortex' } },
        { id: 'TBV', label: { it: 'TBV', en: 'TBV' } },
      ],
      ability: {
        term: { it: 'Jutsu', en: 'Jutsu', ja: '術', fr: 'Jutsu', de: 'Jutsu', es: 'Jutsu' },
        // Categorie e nature usano le mappe globali (id noti di Naruto).
        attribute: { term: { it: 'Natura del chakra', en: 'Chakra nature', ja: 'チャクラ性質', fr: 'Nature du chakra', de: 'Chakra-Natur', es: 'Naturaleza del chakra' } },
        showHandSeals: true,
        showRank: true,
      },
      characterRank: { term: { it: 'Grado ninja', en: 'Ninja rank', ja: '忍の階級', fr: 'Rang ninja', de: 'Ninja-Rang', es: 'Rango ninja' } },
      // Ruoli specifici di Naruto (quelli universali sono già localizzati).
      characterRoles: [
        { id: 'kage', label: { it: 'Kage', en: 'Kage' } },
        { id: 'jinchuriki', label: { it: 'Jinchūriki', en: 'Jinchūriki' } },
        { id: 'akatsuki', label: { it: 'Akatsuki', en: 'Akatsuki' } },
      ],
      series: NARUTO_SERIES,
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'tailed-beasts',
          eventTag: 'cercoterio',
          icon: '◉',
          filterLabel: { it: 'Evidenzia catture e sigilli dei Cercoteri', en: 'Highlight Tailed Beast captures and sealings', ja: '尾獣の捕獲と封印を強調', fr: 'Mettre en évidence les captures et scellements des démons à queues', de: 'Fänge und Versiegelungen der Bijū hervorheben', es: 'Resaltar capturas y sellados de los Bijū' },
          sectionTitle: { it: 'Cercoteri catturati o sigillati qui', en: 'Tailed Beasts captured or sealed here', ja: 'ここで捕獲・封印された尾獣', fr: 'Démons à queues capturés ou scellés ici', de: 'Hier gefangene oder versiegelte Bijū', es: 'Bijū capturados o sellados aquí' },
        },
      ],
      featured: {
        abilities: [
          'jutsu-rasengan',
          'jutsu-chidori',
          'jutsu-kamui',
          'jutsu-amaterasu',
          'jutsu-sage-mode-toad',
          'jutsu-chibaku-tensei',
        ],
        factions: [
          'clan-uchiha',
          'clan-senju',
          'clan-uzumaki',
          'clan-hyuga',
          'faction-akatsuki-original',
          'clan-nara',
          'clan-yamanaka',
          'clan-aburame',
          'clan-inuzuka',
          'clan-hatake',
        ],
      },
    },
  },
  {
    id: 'world-hunterxhunter',
    slug: 'hunterxhunter',
    urlSlug: 'hunter-x-hunter',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Hunter x Hunter',
      en: 'Hunter x Hunter',
    },
    subtitle: {
      it: 'Un mondo di Hunter',
      en: 'A world of Hunters',
    },
    description: {
      it: 'Il mondo di Gon, Killua e degli Hunter. Personaggi, tecniche Nen, fazioni, archi narrativi e la mappa del Mondo Conosciuto: continenti, nazioni, Lago Mobius e Continente Oscuro.',
      en: 'Gon, Killua and the Hunters\' world. Characters, Nen techniques, factions, story arcs and the map of the Known World: continents, nations, Lake Mobius and the Dark Continent.',
    },
    status: 'available',
    theme: {
      primary: '#1f9aff',
      accent: '#f06600',
      highlight: '#e10b0b',
    },
    defaultMapLevelId: 'hxh-map-world',
    availableMapLevelIds: [
      'hxh-map-world',
      'hxh-map-heavens-arena',
      'hxh-map-zoldyck',
      'hxh-map-greed-island',
      'hxh-map-east-gorteau',
    ],
    coverAssetId: 'hxh-cover-placeholder',
    tags: ['shonen', 'hunter', 'yoshihiro togashi', 'jump'],
    metadata: {
      author: 'Yoshihiro Togashi',
      publisher: 'Shueisha',
      yearStart: 1998,
    },
    config: {
      ability: {
        term: { it: 'Nen', en: 'Nen', ja: '念', fr: 'Nen', de: 'Nen', es: 'Nen' },
        categoryTerm: { it: 'Categoria', en: 'Category', ja: 'カテゴリ', fr: 'Catégorie', de: 'Kategorie', es: 'Categoría' },
        // Niente `attribute`: il Nen non ha "natura del chakra".
        // Niente sigilli delle mani né rango ufficiale E…S.
      },
      // Niente `characterRank`: gli Hunter non hanno i gradi ninja.
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'ging-trail',
          eventTag: 'tracce-di-ging',
          icon: '✦',
          filterLabel: { it: 'Evidenzia le tracce di Ging', en: 'Highlight Ging\'s trail', ja: 'ジンの手がかりを強調', fr: 'Mettre en évidence la piste de Ging', de: 'Gings Spur hervorheben', es: 'Resaltar el rastro de Ging' },
          sectionTitle: { it: 'Sulle tracce di Ging, qui', en: 'On Ging\'s trail, here', ja: 'ここでのジンの手がかり', fr: 'Sur la piste de Ging, ici', de: 'Auf Gings Spur, hier', es: 'Tras el rastro de Ging, aquí' },
        },
      ],
      featured: {
        abilities: [
          'jutsu-hxh-jajanken',
          'jutsu-hxh-godspeed',
          'jutsu-hxh-chain-jail',
          'jutsu-hxh-bungee-gum',
          'jutsu-hxh-skill-hunter',
          'jutsu-hxh-100-type-guanyin',
        ],
        factions: [
          'faction-hxh-hunter-association',
          'faction-hxh-zoldyck',
          'faction-hxh-phantom-troupe',
          'faction-hxh-kurta',
          'faction-hxh-chimera-ants',
          'faction-hxh-zodiacs',
        ],
      },
    },
  },
  {
    id: 'world-onepiece',
    slug: 'onepiece',
    urlSlug: 'one-piece',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'One Piece',
      en: 'One Piece',
    },
    subtitle: {
      it: 'Grand Line · Era della Pirateria',
      en: 'Grand Line · The Pirate Era',
    },
    description: {
      it: 'Il mondo di Rufy e della ciurma di Cappello di Paglia. Naviga la Grand Line, da East Blue a Wano, tra le isole dei quattro Mari, Paradise, il New World e la rotta verso il One Piece.',
      en: 'Luffy and the Straw Hat crew\'s world. Sail the Grand Line, from East Blue to Wano, across the islands of the four Seas, Paradise, the New World and the route toward the One Piece.',
    },
    status: 'available',
    theme: {
      primary: '#e23b3b',
      accent: '#f5b21a',
      highlight: '#1f9aff',
    },
    defaultMapLevelId: 'op-map-world',
    availableMapLevelIds: [
      'op-map-world',
      'op-map-totland',
      'op-map-alabasta',
      'op-map-wano',
      'op-map-skypiea',
      'op-map-dressrosa',
      'op-map-sabaody',
      'op-map-marineford',
      'op-map-egghead',
      'op-map-fishman-island',
      'op-map-impel-down',
      'op-map-enies-lobby',
      'op-map-water-seven',
      'op-map-thriller-bark',
      'op-map-zou',
      'op-map-punk-hazard',
      'op-map-amazon-lily',
      'op-map-drum-island',
      'op-map-mary-geoise',
      'op-map-dawn-island',
      'op-map-loguetown',
      'op-map-jaya',
      'op-map-ohara',
      'op-map-elbaf',
      'op-map-god-valley',
      'op-map-germa-kingdom',
      'op-map-space',
    ],
    coverAssetId: 'op-cover-placeholder',
    tags: ['shonen', 'pirati', 'eiichiro oda', 'jump'],
    metadata: {
      author: 'Eiichiro Oda',
      publisher: 'Shueisha',
      yearStart: 1997,
    },
    config: {
      ability: {
        term: { it: 'Frutti del Diavolo', en: 'Devil Fruits', ja: '悪魔の実', fr: 'Fruits du Démon', de: 'Teufelsfrüchte', es: 'Frutas del Diablo' },
        categoryTerm: { it: 'Tipo di frutto', en: 'Fruit type', ja: '実のタイプ', fr: 'Type de fruit', de: 'Fruchttyp', es: 'Tipo de fruta' },
        categories: [
          { id: 'paramecia', label: { it: 'Paramisha', en: 'Paramecia' } },
          { id: 'zoan', label: { it: 'Zoo Zoo', en: 'Zoan' } },
          { id: 'logia', label: { it: 'Rogia', en: 'Logia' } },
          { id: 'haki', label: { it: 'Ambizione (Haki)', en: 'Haki' } },
        ],
      },
      nationTerm: { it: 'Mare / Isola', en: 'Sea / Island', ja: '海 / 島', fr: 'Mer / Île', de: 'Meer / Insel', es: 'Mar / Isla' },
      factionsTerm: { it: 'Ciurme & Fazioni', en: 'Crews & Factions', ja: '海賊団と勢力', fr: 'Équipages & Factions', de: 'Crews & Fraktionen', es: 'Tripulaciones y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'devil-fruits',
          eventTag: 'frutto-del-diavolo',
          icon: '🍇',
          filterLabel: { it: 'Evidenzia dove sono stati mangiati i Frutti del Diavolo', en: 'Highlight where Devil Fruits were eaten', ja: '悪魔の実が食べられた場所を強調', fr: 'Mettre en évidence où les Fruits du Démon ont été mangés', de: 'Orte hervorheben, an denen Teufelsfrüchte gegessen wurden', es: 'Resaltar dónde se comieron las Frutas del Diablo' },
          sectionTitle: { it: 'Frutti del Diavolo in questo luogo', en: 'Devil Fruits at this place', ja: 'この場所の悪魔の実', fr: 'Fruits du Démon en ce lieu', de: 'Teufelsfrüchte an diesem Ort', es: 'Frutas del Diablo en este lugar' },
        },
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
      ],
      featured: {
        abilities: [
          'fruit-op-hito-hito-nika',
          'fruit-op-mera-mera',
          'fruit-op-ope-ope',
          'fruit-op-uo-uo',
          'fruit-op-yami-yami',
          'fruit-op-gura-gura',
        ],
      },
    },
  },
  {
    id: 'world-dragonball',
    slug: 'dragonball',
    urlSlug: 'dragon-ball',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Dragon Ball',
      en: 'Dragon Ball',
    },
    subtitle: {
      it: 'Sfere del Drago · Arti Marziali',
      en: 'Dragon Balls · Martial Arts',
    },
    description: {
      it: 'Il mondo di Goku: dalla ricerca delle sette Sfere del Drago ai tornei di arti marziali, dagli scontri contro Freezer, Cell e Majin Bu fino al Torneo del Potere di Dragon Ball Super.',
      en: 'Goku\'s world: from the search for the seven Dragon Balls to the martial arts tournaments, from the battles against Frieza, Cell and Majin Buu up to the Tournament of Power in Dragon Ball Super.',
    },
    status: 'available',
    theme: {
      primary: '#f5a01f',
      accent: '#2f7fe0',
      highlight: '#e10b0b',
    },
    defaultMapLevelId: 'dbz-map-world',
    availableMapLevelIds: ['dbz-map-world', 'dbz-map-cosmic', 'dbz-map-namek', 'dbz-map-gt-space'],
    coverAssetId: 'dbz-cover-placeholder',
    tags: ['shonen', 'arti marziali', 'akira toriyama', 'jump'],
    metadata: {
      author: 'Akira Toriyama',
      publisher: 'Shueisha',
      yearStart: 1984,
      yearEnd: 1995,
    },
    config: {
      // Opere citate nei riferimenti a capitoli/episodi (`lib/mediaRefs.ts`).
      sourceLabels: [
        { id: 'DB', label: { it: 'DB', en: 'DB' } },
        { id: 'DBZ', label: { it: 'DBZ', en: 'DBZ' } },
        { id: 'DBS', label: { it: 'DBS', en: 'DBS' } },
        { id: 'DBGT', label: { it: 'DBGT', en: 'DBGT' } },
        { id: 'DAIMA', label: { it: 'DAIMA', en: 'DAIMA' } },
      ],
      ability: {
        term: { it: 'Tecniche', en: 'Techniques', ja: '技', fr: 'Techniques', de: 'Techniken', es: 'Técnicas' },
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
        categories: [
          { id: 'energy_blast', label: { it: 'Onda energetica', en: 'Energy blast', ja: '気功波', fr: 'Vague d’énergie', de: 'Energiewelle', es: 'Onda de energía' } },
          { id: 'power_up', label: { it: 'Power-up', en: 'Power-up', ja: 'パワーアップ', fr: 'Montée en puissance', de: 'Power-up', es: 'Aumento de poder' } },
          { id: 'movement', label: { it: 'Movimento', en: 'Movement', ja: '移動', fr: 'Déplacement', de: 'Bewegung', es: 'Movimiento' } },
          { id: 'support', label: { it: 'Supporto', en: 'Support', ja: '補助', fr: 'Soutien', de: 'Unterstützung', es: 'Apoyo' } },
          { id: 'seal', label: { it: 'Sigillo', en: 'Seal', ja: '封印', fr: 'Sceau', de: 'Siegel', es: 'Sello' } },
          { id: 'fusion', label: { it: 'Fusione', en: 'Fusion', ja: '合体', fr: 'Fusion', de: 'Fusion', es: 'Fusión' } },
          { id: 'divine', label: { it: 'Divina', en: 'Divine', ja: '神の技', fr: 'Divine', de: 'Göttlich', es: 'Divina' } },
          { id: 'martial_art', label: { it: 'Arte marziale', en: 'Martial art', ja: '武術', fr: 'Art martial', de: 'Kampfkunst', es: 'Arte marcial' } },
          { id: 'transformation', label: { it: 'Trasformazione', en: 'Transformation', ja: '変身', fr: 'Transformation', de: 'Verwandlung', es: 'Transformación' } },
          { id: 'item', label: { it: 'Oggetto', en: 'Item', ja: 'アイテム', fr: 'Objet', de: 'Gegenstand', es: 'Objeto' } },
        ],
      },
      nationTerm: { it: 'Pianeta / Regno', en: 'Planet / Realm', ja: '惑星 / 界', fr: 'Planète / Royaume', de: 'Planet / Reich', es: 'Planeta / Reino' },
      factionsTerm: { it: 'Razze & Fazioni', en: 'Races & Factions', ja: '種族と勢力', fr: 'Races & Factions', de: 'Rassen & Fraktionen', es: 'Razas y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      characterRoles: [],
      mapMarkers: [
        {
          id: 'dragon-ball-hunts',
          eventTag: 'caccia-alle-sfere',
          icon: '◎',
          filterLabel: { it: 'Evidenzia la caccia alle Sfere del Drago', en: 'Highlight the Dragon Ball hunts', ja: 'ドラゴンボール探しを強調', fr: 'Mettre en évidence la chasse aux Dragon Balls', de: 'Die Suche nach den Dragon Balls hervorheben', es: 'Resaltar la búsqueda de las Bolas de Dragón' },
          sectionTitle: { it: 'Sfere del Drago cercate qui', en: 'Dragon Balls sought here', ja: 'ここで探したドラゴンボール', fr: 'Dragon Balls recherchées ici', de: 'Hier gesuchte Dragon Balls', es: 'Bolas de Dragón buscadas aquí' },
        },
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'dragon-wishes',
          eventTag: 'desiderio-del-drago',
          icon: '★',
          filterLabel: {
            it: 'Evidenzia i desideri del Drago',
            en: 'Highlight the Dragon wishes',
            ja: '神龍への願いを強調',
            fr: 'Mettre en évidence les vœux du Dragon',
            de: 'Drachenwünsche hervorheben',
            es: 'Resaltar los deseos del Dragón',
          },
          sectionTitle: {
            it: 'Desideri espressi qui',
            en: 'Wishes made here',
            ja: 'ここで叶えられた願い',
            fr: 'Vœux exaucés ici',
            de: 'Hier erfüllte Wünsche',
            es: 'Deseos pedidos aquí',
          },
        },
      ],
      featured: {
        abilities: [
          'jutsu-dbz-kamehameha',
          'jutsu-dbz-genkidama',
          'jutsu-dbz-kaioken',
          'jutsu-dbz-instant-transmission',
          'jutsu-dbz-hakai',
          'jutsu-dbz-ultra-instinct',
        ],
        factions: [
          'faction-dbz-z-fighters',
          'faction-dbz-race-saiyan',
          'faction-dbz-race-namekian',
          'faction-dbz-frieza-force',
          'faction-dbz-race-majin',
          'faction-dbz-universe-7-team',
        ],
      },
    },
  },
  {
    id: 'world-attackontitan',
    slug: 'attackontitan',
    urlSlug: 'attack-on-titan',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'L’Attacco dei Giganti',
      en: 'Attack on Titan',
    },
    subtitle: {
      it: 'Mura e Giganti',
      en: 'Walls and Titans',
    },
    description: {
      it: "Il mondo di Attack on Titan ricostruito in sette mappe originali: la Terra capovolta con Marley, il Medio Oriente e Hizuru, l'isola di Paradis, le tre Mura in scala con i dodici distretti, Shiganshina, Trost, Liberio e i Sentieri. Eren, Mikasa, Armin e il Corpo di Ricerca, i Nove Giganti e i loro detentori, i Guerrieri di Marley, gli Ackerman e la famiglia reale, dalla caduta di Wall Maria fino al Boato della Terra.",
      en: "Attack on Titan's world rebuilt across seven original maps: the upside-down Earth with Marley, the Mid-East and Hizuru, Paradis Island, the three Walls to scale with their twelve districts, Shiganshina, Trost, Liberio and the Paths. Eren, Mikasa, Armin and the Survey Corps, the Nine Titans and their holders, Marley's Warriors, the Ackermans and the royal family, from the fall of Wall Maria to the Rumbling.",
    },
    status: 'available',
    coverAssetId: 'aot-cover-placeholder',
    theme: {
      primary: '#6f7d4e',
      accent: '#b0823f',
      highlight: '#9e2b25',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'aot-map-world',
    availableMapLevelIds: [
      'aot-map-world',
      'aot-map-paradis',
      'aot-map-walls',
      'aot-map-shiganshina',
      'aot-map-trost',
      'aot-map-liberio',
      'aot-map-paths',
    ],
    tags: ['azione', 'titani', 'hajime isayama', 'kodansha'],
    metadata: {
      author: 'Hajime Isayama',
      publisher: 'Kodansha',
      yearStart: 2009,
      yearEnd: 2021,
    },
    config: {
      // Opere citate nei riferimenti a capitoli/episodi (`lib/mediaRefs.ts`).
      sourceLabels: [
        { id: 'The Final Chapters', label: { it: 'The Final Chapters', en: 'The Final Chapters' } },
      ],
      ability: {
        term: { it: 'Giganti & Poteri', en: 'Titans & Powers', ja: '巨人と力', fr: 'Titans & Pouvoirs', de: 'Titanen & Kräfte', es: 'Titanes y poderes' },
        // La "categoria" raggruppa i Nove Giganti, i poteri dei Giganti, il sangue
        // reale, gli Ackerman e la tecnologia umana; il facet secondario è l'ORIGINE.
        categoryTerm: { it: 'Categoria', en: 'Category', ja: '分類', fr: 'Catégorie', de: 'Kategorie', es: 'Categoría' },
        categories: AOT_POWER_CATEGORIES,
        attribute: {
          term: { it: 'Origine', en: 'Origin', ja: '起源', fr: 'Origine', de: 'Ursprung', es: 'Origen' },
          options: AOT_ORIGINS,
        },
      },
      characterRank: {
        term: { it: 'Grado', en: 'Rank', ja: '階級', fr: 'Rang', de: 'Rang', es: 'Rango' },
        options: AOT_RANKS,
      },
      characterRoles: AOT_ROLES,
      nationTerm: { it: 'Territorio', en: 'Territory', ja: '領土', fr: 'Territoire', de: 'Territorium', es: 'Territorio' },
      factionsTerm: { it: 'Corpi & Fazioni', en: 'Branches & Factions', ja: '兵団と勢力', fr: 'Corps & Factions', de: 'Truppen & Fraktionen', es: 'Cuerpos y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'titan-inheritance',
          eventTag: 'eredita-gigante',
          icon: '⚡',
          filterLabel: { it: 'Evidenzia le eredità dei Nove Giganti', en: 'Highlight the Nine Titans’ inheritances', ja: '九つの巨人の継承を強調', fr: 'Mettre en évidence les transmissions des Neuf Titans', de: 'Erbfolgen der Neun Titanen hervorheben', es: 'Resaltar las herencias de los Nueve Titanes' },
          sectionTitle: { it: 'Poteri dei Giganti ereditati qui', en: 'Titan powers inherited here', ja: 'ここで継承された巨人の力', fr: 'Pouvoirs des Titans transmis ici', de: 'Hier vererbte Titanenkräfte', es: 'Poderes de Titán heredados aquí' },
        },
      ],
      featured: {
        abilities: [
          'tit-aot-founding-titan',
          'tit-aot-attack-titan',
          'tit-aot-colossal-titan',
          'tit-aot-armored-titan',
          'tit-aot-female-titan',
          'tit-aot-beast-titan',
        ],
        factions: [
          'faction-aot-survey-corps',
          'faction-aot-warriors',
          'faction-aot-cadets-104',
          'faction-aot-yeagerists',
          'faction-aot-ackerman',
          'faction-aot-alliance',
        ],
      },
    },
  },
  {
    id: 'world-bleach',
    slug: 'bleach',
    urlSlug: 'bleach',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Bleach',
      en: 'Bleach',
    },
    subtitle: {
      it: 'Soul Society · Shinigami',
      en: 'Soul Society · Soul Reapers',
    },
    description: {
      it: 'I tre mondi di Bleach ricostruiti in una mappa originale: Karakura e il Mondo dei Vivi, la Soul Society con il Seireitei e i 320 distretti del Rukongai, Hueco Mundo e Las Noches, il Dangai, il Reiōkyū e il Jigoku. Ichigo e lo Shinigami sostituto, il Gotei 13 con tutte le Zanpakutō, Shikai e Bankai, gli Espada di Aizen e i Quincy del Wandenreich, fino alla Guerra dei Mille Anni.',
      en: "Bleach's three worlds rebuilt as an original map: Karakura and the World of the Living, the Soul Society with the Seireitei and the Rukongai's 320 districts, Hueco Mundo and Las Noches, the Dangai, the Reiōkyū and Hell. Ichigo the Substitute Soul Reaper, the Gotei 13 with every Zanpakutō, Shikai and Bankai, Aizen's Espada and the Wandenreich's Quincy, all the way to the Thousand-Year Blood War.",
    },
    status: 'available',
    coverAssetId: 'bl-cover-placeholder',
    theme: {
      primary: '#e8552d',
      accent: '#4fb3d9',
      highlight: '#c9d1d9',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'bl-map-world',
    availableMapLevelIds: [
      'bl-map-world',
      'bl-map-karakura',
      'bl-map-seireitei',
      'bl-map-hueco-mundo',
      'bl-map-reiokyu',
    ],
    tags: ['shonen', 'shinigami', 'tite kubo', 'jump'],
    metadata: {
      author: 'Tite Kubo',
      publisher: 'Shueisha',
      yearStart: 2001,
      yearEnd: 2016,
    },
    config: {
      // Opere citate nei riferimenti a capitoli/episodi (`lib/mediaRefs.ts`).
      sourceLabels: [
        { id: 'TYBW', label: { it: 'TYBW', en: 'TYBW' } },
      ],
      ability: {
        term: { it: 'Zanpakutō & Poteri spirituali', en: 'Zanpakutō & Spiritual powers', ja: '斬魄刀と霊力', fr: 'Zanpakutō & Pouvoirs spirituels', de: 'Zanpakutō & Geistige Kräfte', es: 'Zanpakutō y poderes espirituales' },
        // La "categoria" è la FONTE del potere (Zanpakutō, Kidō, Hollow, Quincy,
        // Fullbring…); il facet secondario è lo STADIO di rilascio (Shikai,
        // Bankai, Resurrección, Vollständig, Schrift…).
        categoryTerm: { it: 'Fonte del potere', en: 'Power source', ja: '力の源', fr: 'Source du pouvoir', de: 'Kraftquelle', es: 'Fuente del poder' },
        categories: BLEACH_POWER_CATEGORIES,
        attribute: {
          term: { it: 'Rilascio / Classe', en: 'Release / Class', ja: '解放・分類', fr: 'Libération / Classe', de: 'Freisetzung / Klasse', es: 'Liberación / Clase' },
          options: BLEACH_RELEASE_KINDS,
        },
      },
      characterRank: {
        term: { it: 'Grado', en: 'Rank', ja: '階級', fr: 'Rang', de: 'Rang', es: 'Rango' },
        options: BLEACH_RANKS,
      },
      characterRoles: BLEACH_ROLES,
      nationTerm: { it: 'Mondo / Dimensione', en: 'World / Dimension', ja: '世界 / 次元', fr: 'Monde / Dimension', de: 'Welt / Dimension', es: 'Mundo / Dimensión' },
      factionsTerm: { it: 'Divisioni & Fazioni', en: 'Divisions & Factions', ja: '隊と勢力', fr: 'Divisions & Factions', de: 'Divisionen & Fraktionen', es: 'Divisiones y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'hogyoku',
          eventTag: 'hogyoku',
          icon: '◆',
          filterLabel: { it: 'Evidenzia il percorso dello Hōgyoku', en: 'Highlight the path of the Hōgyoku', ja: '崩玉の軌跡を強調', fr: 'Mettre en évidence le parcours du Hōgyoku', de: 'Den Weg des Hōgyoku hervorheben', es: 'Resaltar el recorrido del Hōgyoku' },
          sectionTitle: { it: 'Lo Hōgyoku in questo luogo', en: 'The Hōgyoku at this place', ja: 'この場所の崩玉', fr: 'Le Hōgyoku en ce lieu', de: 'Das Hōgyoku an diesem Ort', es: 'El Hōgyoku en este lugar' },
        },
      ],
      featured: {
        abilities: [
          'zan-bl-zangetsu',
          'zan-bl-senbonzakura',
          'zan-bl-ryujin-jakka',
          'zan-bl-kyoka-suigetsu',
          'zan-bl-hyorinmaru',
          'zan-bl-sode-no-shirayuki',
        ],
        factions: [
          'faction-bl-gotei-13',
          'faction-bl-espada',
          'faction-bl-wandenreich',
          'faction-bl-visored',
          'faction-bl-royal-guard',
          'faction-bl-xcution',
        ],
      },
    },
  },
  {
    id: 'world-fullmetalalchemist',
    slug: 'fullmetalalchemist',
    urlSlug: 'fullmetal-alchemist',
    title: {
      it: 'Fullmetal Alchemist',
      en: 'Fullmetal Alchemist',
    },
    subtitle: {
      it: 'Amestris · Scambio Equivalente',
      en: 'Amestris · Equivalent Exchange',
    },
    description: {
      it: "Amestris ricostruita in una mappa originale: le cinque aree con Central City, Resembool, Ishval, Dublith e la fortezza di Briggs, i paesi vicini e il deserto di Xerxes verso Xing. Edward e Alphonse Elric e la ricerca della Pietra Filosofale, l'esercito e gli Alchimisti di Stato, gli Homunculi e Father, dalla guerra di Ishval al Giorno Promesso, più il film «La Stella Sacra di Milos».",
      en: "Amestris rebuilt in an original map: the five areas with Central City, Resembool, Ishval, Dublith and the fortress of Briggs, the neighbouring countries and the desert of Xerxes toward Xing. Edward and Alphonse Elric and the search for the Philosopher's Stone, the military and the State Alchemists, the Homunculi and Father, from the Ishvalan war to the Promised Day, plus the film The Sacred Star of Milos.",
    },
    status: 'available',
    theme: {
      primary: '#b8232f',
      accent: '#d4af37',
      highlight: '#4a90d9',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'fma-map-world',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    availableMapLevelIds: ['fma-map-world'],
    tags: ['shonen', 'alchimia', 'hiromu arakawa', 'square enix'],
    metadata: {
      author: 'Hiromu Arakawa',
      publisher: 'Square Enix',
      yearStart: 2001,
      yearEnd: 2010,
    },
    config: {
      ability: {
        term: { it: 'Alchimia', en: 'Alchemy', ja: '錬金術', fr: 'Alchimie', de: 'Alchemie', es: 'Alquimia' },
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
        categories: FMA_ABILITY_CATEGORIES,
      },
      characterRank: { term: { it: 'Grado militare', en: 'Military rank', ja: '軍の階級', fr: 'Grade militaire', de: 'Militärrang', es: 'Rango militar' } },
      characterRoles: FMA_ROLES,
      nationTerm: { it: 'Nazione / Regione', en: 'Nation / Region', ja: '国 / 地方', fr: 'Nation / Région', de: 'Nation / Region', es: 'Nación / Región' },
      factionsTerm: { it: 'Fazioni & Organizzazioni', en: 'Factions & Organizations', ja: '勢力と組織', fr: 'Factions & Organisations', de: 'Fraktionen & Organisationen', es: 'Facciones y organizaciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'deaths',
          eventTag: 'morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia le morti', en: 'Highlight deaths', ja: '死を強調', fr: 'Mettre en évidence les morts', de: 'Tode hervorheben', es: 'Resaltar muertes' },
          sectionTitle: { it: 'Morti in questo luogo', en: 'Deaths at this place', ja: 'この場所での死', fr: 'Morts en ce lieu', de: 'Tode an diesem Ort', es: 'Muertes en este lugar' },
        },
        {
          id: 'homunculi',
          eventTag: 'omuncoli',
          icon: '⚗',
          filterLabel: { it: 'Evidenzia gli incontri con gli Homunculus', en: 'Highlight Homunculi encounters', ja: 'ホムンクルスとの遭遇を強調', fr: 'Mettre en évidence les rencontres avec les Homunculus', de: 'Begegnungen mit Homunculi hervorheben', es: 'Resaltar los encuentros con los Homúnculos' },
          sectionTitle: { it: 'Homunculus incontrati qui', en: 'Homunculi encountered here', ja: 'ここで遭遇したホムンクルス', fr: 'Homunculus rencontrés ici', de: 'Hier begegnete Homunculi', es: 'Homúnculos encontrados aquí' },
        },
        {
          id: 'philosophers-stone',
          eventTag: 'pietra-filosofale',
          icon: '◆',
          filterLabel: { it: 'Evidenzia la Pietra Filosofale', en: 'Highlight the Philosopher\'s Stone', ja: '賢者の石を強調', fr: 'Mettre en évidence la Pierre philosophale', de: 'Den Stein der Weisen hervorheben', es: 'Resaltar la Piedra Filosofal' },
          sectionTitle: { it: 'Pietra Filosofale in questo luogo', en: 'The Philosopher\'s Stone at this place', ja: 'この場所の賢者の石', fr: 'La Pierre philosophale en ce lieu', de: 'Der Stein der Weisen an diesem Ort', es: 'La Piedra Filosofal en este lugar' },
        },
      ],
    },
  },
  {
    id: 'world-frieren',
    slug: 'frieren',
    urlSlug: 'frieren',
    title: {
      it: 'Frieren',
      en: 'Frieren',
    },
    subtitle: {
      it: 'Oltre la fine del viaggio',
      en: 'Beyond Journey’s End',
    },
    description: {
      it: 'Il lungo cammino di Frieren verso Aureole è in arrivo: le terre del Nord, le città e i villaggi attraversati dalla compagnia dell’Eroe, i demoni e le prove da Mago di Prima Classe.',
      en: 'Frieren\'s long road to Aureole is coming: the northern lands, the towns and villages crossed by the Hero\'s party, the demons and the First-Class Mage exams.',
    },
    status: 'coming_soon',
    theme: {
      primary: '#66c2b5',
      accent: '#c9a7e0',
      highlight: '#f0e6d2',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ['fantasy', 'magia', 'kanehito yamada', 'shogakukan'],
    metadata: {
      author: 'Kanehito Yamada',
      artist: 'Tsukasa Abe',
      publisher: 'Shogakukan',
      yearStart: 2020,
    },
    config: {
      ability: {
        term: { it: 'Magia', en: 'Magic', ja: '魔法', fr: 'Magie', de: 'Magie', es: 'Magia' },
        categoryTerm: { it: 'Tipo di magia', en: 'Magic type', ja: '魔法の種類', fr: 'Type de magie', de: 'Magieart', es: 'Tipo de magia' },
      },
      characterRank: { term: { it: 'Classe di Mago', en: 'Mage class', ja: '魔法使いの等級', fr: 'Classe de mage', de: 'Magierklasse', es: 'Clase de mago' } },
      nationTerm: { it: 'Regione', en: 'Region', ja: '地方', fr: 'Région', de: 'Region', es: 'Región' },
      factionsTerm: { it: 'Gruppi & Fazioni', en: 'Groups & Factions', ja: 'グループと勢力', fr: 'Groupes & Factions', de: 'Gruppen & Fraktionen', es: 'Grupos y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
    },
  },
  {
    id: 'world-toriko',
    slug: 'toriko',
    urlSlug: 'toriko',
    title: {
      it: 'Toriko',
      en: 'Toriko',
    },
    subtitle: {
      it: 'Gourmet World · Cacciatori di cibo',
      en: 'Gourmet World · Gourmet Hunters',
    },
    description: {
      it: 'L’era del Gourmet è in arrivo: il Mondo Umano e il Gourmet World, gli ingredienti leggendari, i Quattro Re Celesti e la caccia al GOD.',
      en: 'The Gourmet Age is coming: the Human World and the Gourmet World, the legendary ingredients, the Four Heavenly Kings and the hunt for GOD.',
    },
    status: 'coming_soon',
    theme: {
      primary: '#1fa37a',
      accent: '#f2a413',
      highlight: '#e0453e',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ['shonen', 'gourmet', 'mitsutoshi shimabukuro', 'jump'],
    metadata: {
      author: 'Mitsutoshi Shimabukuro',
      publisher: 'Shueisha',
      yearStart: 2008,
      yearEnd: 2016,
    },
    config: {
      ability: {
        term: { it: 'Tecniche Gourmet', en: 'Gourmet techniques', ja: 'グルメ技', fr: 'Techniques gastronomiques', de: 'Gourmet-Techniken', es: 'Técnicas gourmet' },
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
      },
      nationTerm: { it: 'Mondo / Regione', en: 'World / Region', ja: '世界 / 地方', fr: 'Monde / Région', de: 'Welt / Region', es: 'Mundo / Región' },
      factionsTerm: { it: 'Organizzazioni & Fazioni', en: 'Organizations & Factions', ja: '組織と勢力', fr: 'Organisations & Factions', de: 'Organisationen & Fraktionen', es: 'Organizaciones y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
    },
  },
  {
    id: 'world-fairytail',
    slug: 'fairytail',
    urlSlug: 'fairy-tail',
    title: {
      it: 'Fairy Tail',
      en: 'Fairy Tail',
    },
    subtitle: {
      it: 'Fiore · Gilde di maghi',
      en: 'Fiore · Wizard Guilds',
    },
    description: {
      it: 'Il continente di Ishgar è in arrivo: il regno di Fiore con Magnolia e la gilda di Fairy Tail, i Grandi Giochi Magici, Edolas e Alvarez.',
      en: 'The continent of Ishgar is coming: the kingdom of Fiore with Magnolia and the Fairy Tail guild, the Grand Magic Games, Edolas and Alvarez.',
    },
    status: 'coming_soon',
    theme: {
      primary: '#d2232a',
      accent: '#f5b21a',
      highlight: '#3aa0d9',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ['shonen', 'gilde', 'hiro mashima', 'kodansha'],
    metadata: {
      author: 'Hiro Mashima',
      publisher: 'Kodansha',
      yearStart: 2006,
      yearEnd: 2017,
    },
    config: {
      ability: {
        term: { it: 'Magia', en: 'Magic', ja: '魔法', fr: 'Magie', de: 'Magie', es: 'Magia' },
        categoryTerm: { it: 'Tipo di magia', en: 'Magic type', ja: '魔法の種類', fr: 'Type de magie', de: 'Magieart', es: 'Tipo de magia' },
      },
      characterRank: { term: { it: 'Grado di mago', en: 'Wizard rank', ja: '魔導士の階級', fr: 'Rang de mage', de: 'Magierrang', es: 'Rango de mago' } },
      nationTerm: { it: 'Regno / Regione', en: 'Kingdom / Region', ja: '王国 / 地方', fr: 'Royaume / Région', de: 'Königreich / Region', es: 'Reino / Región' },
      factionsTerm: { it: 'Gilde & Fazioni', en: 'Guilds & Factions', ja: 'ギルドと勢力', fr: 'Guildes & Factions', de: 'Gilden & Fraktionen', es: 'Gremios y facciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
    },
  },
  {
    id: 'world-jujutsukaisen',
    slug: 'jujutsukaisen',
    urlSlug: 'jujutsu-kaisen',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Jujutsu Kaisen',
      en: 'Jujutsu Kaisen',
    },
    subtitle: {
      it: 'Stregoni & Spiriti Malefici',
      en: 'Sorcerers & Cursed Spirits',
    },
    description: {
      it: "Il Giappone degli stregoni ricostruito in sei mappe originali: l'arcipelago con le dieci colonie del Culling Game, Tokyo, Shibuya dentro il Velo, l'Istituto di arti occulte di Tokyo, Kyoto e Sendai. Yuji, Megumi, Nobara e Gojo, i clan Gojo, Zen'in e Kamo, gli spiriti calamità, Kenjaku e Sukuna, dall'era Heian e dal passato di Gojo e Geto fino all'Incidente di Shibuya, al Culling Game e allo Scontro di Shinjuku.",
      en: "The sorcerers' Japan rebuilt across six original maps: the archipelago with the ten Culling Game colonies, Tokyo, Shibuya inside the Veil, Tokyo Jujutsu High, Kyoto and Sendai. Yuji, Megumi, Nobara and Gojo, the Gojo, Zen'in and Kamo clans, the disaster curses, Kenjaku and Sukuna, from the Heian era and Gojo and Geto's past to the Shibuya Incident, the Culling Game and the Shinjuku Showdown.",
    },
    status: 'available',
    coverAssetId: 'jjk-cover-placeholder',
    theme: {
      primary: '#5a4b9c',
      accent: '#3f7fb5',
      highlight: '#c0392b',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'jjk-map-japan',
    availableMapLevelIds: [
      'jjk-map-japan',
      'jjk-map-tokyo',
      'jjk-map-shibuya',
      'jjk-map-campus',
      'jjk-map-kyoto',
      'jjk-map-sendai',
    ],
    tags: ['shonen', 'stregoni', 'gege akutami', 'jump'],
    metadata: {
      author: 'Gege Akutami',
      publisher: 'Shueisha',
      yearStart: 2018,
      yearEnd: 2024,
    },
    config: {
      ability: {
        term: { it: 'Tecniche Malefiche', en: 'Cursed techniques', ja: '呪術', fr: 'Techniques maudites', de: 'Fluchtechniken', es: 'Técnicas malditas' },
        // La "categoria" distingue tecnica innata, estensioni, domini, fondamentali,
        // barriere, restrizioni, shikigami e oggetti; il facet secondario è la STIRPE/FONTE.
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
        categories: JJK_TECHNIQUE_CATEGORIES,
        attribute: {
          term: { it: 'Stirpe / Fonte', en: 'Lineage / Source', ja: '系譜 / 由来', fr: 'Lignée / Source', de: 'Abstammung / Quelle', es: 'Linaje / Fuente' },
          options: JJK_LINEAGES,
        },
      },
      characterRank: {
        term: { it: 'Grado stregone', en: 'Sorcerer grade', ja: '術師の等級', fr: 'Grade d’exorciste', de: 'Zaubererrang', es: 'Grado de hechicero' },
        options: JJK_RANKS,
      },
      characterRoles: JJK_ROLES,
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'sukuna-fingers',
          eventTag: 'dito-di-sukuna',
          icon: '☝',
          filterLabel: {
            it: 'Evidenzia le dita di Sukuna',
            en: "Highlight Sukuna's fingers",
            ja: '宿儺の指を強調',
            fr: 'Mettre en évidence les doigts de Sukuna',
            de: 'Sukunas Finger hervorheben',
            es: 'Resaltar los dedos de Sukuna',
          },
          sectionTitle: {
            it: 'Le dita di Sukuna in questo luogo',
            en: "Sukuna's fingers at this place",
            ja: 'この場所の宿儺の指',
            fr: 'Les doigts de Sukuna en ce lieu',
            de: 'Sukunas Finger an diesem Ort',
            es: 'Los dedos de Sukuna en este lugar',
          },
        },
      ],
      nationTerm: { it: 'Regione / Prefettura', en: 'Region / Prefecture', ja: '地方 / 県', fr: 'Région / Préfecture', de: 'Region / Präfektur', es: 'Región / Prefectura' },
      factionsTerm: { it: 'Fazioni & Organizzazioni', en: 'Factions & Organizations', ja: '勢力と組織', fr: 'Factions & Organisations', de: 'Fraktionen & Organisationen', es: 'Facciones y organizaciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      featured: {
        abilities: [
          'tec-jjk-limitless',
          'tec-jjk-unlimited-void',
          'tec-jjk-shrine',
          'tec-jjk-malevolent-shrine',
          'tec-jjk-ten-shadows',
          'tec-jjk-black-flash',
        ],
        factions: [
          'faction-jjk-tokyo-high',
          'faction-jjk-kyoto-high',
          'faction-jjk-zenin-clan',
          'faction-jjk-disaster-curses',
          'faction-jjk-culling-players',
          'faction-jjk-death-paintings',
        ],
      },
    },
  },
  {
    id: 'world-demonslayer',
    slug: 'demonslayer',
    urlSlug: 'demon-slayer',
    title: {
      it: 'Demon Slayer',
      en: 'Demon Slayer',
    },
    subtitle: {
      it: 'Kimetsu no Yaiba · Era Taishō',
      en: 'Kimetsu no Yaiba · Taishō Era',
    },
    description: {
      it: 'Il Giappone dell’era Taishō è in arrivo: il Monte Sagiri e la Selezione Finale, il Quartiere a Luci Rosse, il Villaggio dei Forgiatori, la Corporazione Ammazzademoni e le Lune Crescenti.',
      en: 'Taishō-era Japan is coming: Mount Sagiri and the Final Selection, the Entertainment District, the Swordsmith Village, the Demon Slayer Corps and the Twelve Kizuki.',
    },
    status: 'coming_soon',
    theme: {
      primary: '#1f7a5a',
      accent: '#c1272d',
      highlight: '#e8b647',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ['shonen', 'demoni', 'koyoharu gotouge', 'jump'],
    metadata: {
      author: 'Koyoharu Gotouge',
      publisher: 'Shueisha',
      yearStart: 2016,
      yearEnd: 2020,
    },
    config: {
      ability: {
        term: { it: 'Respirazioni & Arti Demoniache', en: 'Breathing styles & Blood Demon Arts', ja: '呼吸と血鬼術', fr: 'Souffles & Arts démoniaques du sang', de: 'Atemtechniken & Blutdämonenkünste', es: 'Respiraciones y Artes Demoníacas de Sangre' },
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
      },
      characterRank: { term: { it: 'Grado', en: 'Rank', ja: '階級', fr: 'Rang', de: 'Rang', es: 'Rango' } },
      nationTerm: { it: 'Regione', en: 'Region', ja: '地方', fr: 'Région', de: 'Region', es: 'Región' },
      factionsTerm: { it: 'Fazioni & Organizzazioni', en: 'Factions & Organizations', ja: '勢力と組織', fr: 'Factions & Organisations', de: 'Fraktionen & Organisationen', es: 'Facciones y organizaciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
    },
  },
  {
    id: 'world-blackclover',
    slug: 'blackclover',
    urlSlug: 'black-clover',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    title: {
      it: 'Black Clover',
      en: 'Black Clover',
    },
    subtitle: {
      it: 'Regno di Clover · Cavalieri Magici',
      en: 'Clover Kingdom · Magic Knights',
    },
    description: {
      it: 'Il continente dei quattro semi: il Regno di Clover di Asta e Yuno, il militarista Diamond, Spade della Triade Oscura oltre la zona neutrale, Heart e i suoi spiriti. I grimori e la Torre, le nove compagnie dei Cavalieri Magici e il Toro Nero, l’Occhio Magico della Notte Bianca e gli elfi, la Triade Oscura e i diavoli oltre la porta dell’Inframondo.',
      en: 'The continent of the four suits: Asta and Yuno’s Clover Kingdom, militarist Diamond, the Dark Triad’s Spade beyond the neutral zone, and Heart with its spirits. The grimoires and their Tower, the nine Magic Knight squads and the Black Bulls, the Eye of the Midnight Sun and the elves, the Dark Triad and the devils beyond the gate to the Underworld.',
    },
    status: 'available',
    coverAssetId: 'bc-cover-placeholder',
    theme: {
      primary: '#2fa05f',
      accent: '#e0b23c',
      highlight: '#7a4fd6',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'bc-map-world',
    availableMapLevelIds: [
      'bc-map-world',
      'bc-map-royal-capital',
      'bc-map-spade-castle',
      'bc-map-heart-kingdom',
      'bc-map-diamond-kingdom',
      'bc-map-underworld',
    ],
    tags: ['shonen', 'magia', 'yuki tabata', 'jump'],
    metadata: {
      author: 'Yūki Tabata',
      publisher: 'Shueisha',
      yearStart: 2015,
    },
    config: {
      ability: {
        term: { it: 'Magia & Grimori', en: 'Magic & Grimoires', ja: '魔法と魔導書', fr: 'Magie & Grimoires', de: 'Magie & Grimoires', es: 'Magia y grimorios' },
        // In Black Clover ogni mago ha UN attributo magico, che lo definisce
        // molto più del suo grado: è quindi la "categoria" della tecnica
        // (`jutsu.type`) e il badge del personaggio (`character.abilityCategory`).
        categoryTerm: { it: 'Attributo magico', en: 'Magic attribute', ja: '魔法属性', fr: 'Attribut magique', de: 'Magie-Attribut', es: 'Atributo mágico' },
        categories: BLACKCLOVER_MAGIC_ATTRIBUTES,
        // Facet secondario: la classificazione della magia (d'attributo,
        // composita, di creazione, degli spiriti, proibita, diabolica, …).
        attribute: {
          term: { it: 'Classificazione', en: 'Classification', ja: '分類', fr: 'Classification', de: 'Klassifikation', es: 'Clasificación' },
          options: BLACKCLOVER_MAGIC_KINDS,
        },
      },
      characterRank: {
        term: { it: 'Grado di Cavaliere Magico', en: 'Magic Knight rank', ja: '魔法騎士の階級', fr: 'Rang de Chevalier-Mage', de: 'Rang der Magierritter', es: 'Rango de Caballero Mágico' },
        options: BLACKCLOVER_RANKS,
      },
      characterRoles: BLACKCLOVER_ROLES,
      nationTerm: { it: 'Regno / Regione', en: 'Kingdom / Region', ja: '王国 / 地域', fr: 'Royaume / Région', de: 'Königreich / Region', es: 'Reino / Región' },
      factionsTerm: { it: 'Compagnie', en: 'Squads', ja: '騎士団', fr: 'Compagnies', de: 'Kompanien', es: 'Órdenes' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'life-and-death',
          eventTag: 'vita-e-morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia morti e resurrezioni', en: 'Highlight deaths and resurrections', ja: '死と復活を強調', fr: 'Mettre en évidence les morts et résurrections', de: 'Tode und Wiederbelebungen hervorheben', es: 'Resaltar muertes y resurrecciones' },
          sectionTitle: { it: 'Morti e resurrezioni in questo luogo', en: 'Deaths and resurrections at this place', ja: 'この場所での死と復活', fr: 'Morts et résurrections en ce lieu', de: 'Tode und Wiederbelebungen an diesem Ort', es: 'Muertes y resurrecciones en este lugar' },
        },
        {
          id: 'devils',
          eventTag: 'diavolo',
          icon: '♠',
          filterLabel: { it: 'Evidenzia i diavoli', en: 'Highlight the devils', ja: '悪魔を強調', fr: 'Mettre en évidence les démons', de: 'Die Teufel hervorheben', es: 'Resaltar los demonios' },
          sectionTitle: { it: 'Diavoli in questo luogo', en: 'Devils at this place', ja: 'この場所の悪魔', fr: 'Démons en ce lieu', de: 'Teufel an diesem Ort', es: 'Demonios en este lugar' },
        },
      ],
      featured: {
        abilities: [
          'magic-bc-anti-magic',
          'magic-bc-wind',
          'magic-bc-dark',
          'magic-bc-time',
          'magic-bc-light',
          'magic-bc-gravity',
        ],
        factions: [
          'faction-bc-black-bulls',
          'faction-bc-golden-dawn',
          'faction-bc-silver-eagle',
          'faction-bc-crimson-lion',
          'faction-bc-eye-midnight-sun',
          'faction-bc-dark-triad',
        ],
      },
    },
  },
  {
    id: 'world-sololeveling',
    slug: 'sololeveling',
    urlSlug: 'solo-leveling',
    title: {
      it: 'Solo Leveling',
      en: 'Solo Leveling',
    },
    subtitle: {
      it: 'Hunter, Gate e dungeon',
      en: 'Hunters, Gates and dungeons',
    },
    description: {
      it: "La Terra di Solo Leveling ricostruita in mappe originali: i paesi degli Hunter di livello nazionale, la Corea del Sud con Seul e l'isola di Jeju, e una mappa narrativa dei dungeon e degli altri mondi, dal Doppio Dungeon al Castello del Demone. Sung Jinwoo, l'Hunter più debole che il Sistema sceglie come unico Giocatore, le gilde e l'Associazione Hunter, l'esercito delle ombre, i Monarchi e i Sovrani: le 22 saghe del webtoon e della side story, dal Doppio Dungeon alla guerra dei Monarchi.",
      en: "The Earth of Solo Leveling rebuilt in original maps: the countries of the National Level Hunters, South Korea with Seoul and Jeju Island, and a narrative map of dungeons and other worlds, from the Double Dungeon to the Demon Castle. Sung Jinwoo, the weakest Hunter chosen by the System as its only Player, the guilds and the Hunters Association, the shadow army, the Monarchs and the Rulers: the 22 arcs of the webtoon and its side story, from the Double Dungeon to the war of the Monarchs.",
    },
    status: 'available',
    theme: {
      primary: '#6d5ce8',
      accent: '#38bdf8',
      highlight: '#a78bfa',
      background: '#0c0d11',
    },
    defaultMapLevelId: 'sl-map-world',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    availableMapLevelIds: ['sl-map-world', 'sl-map-korea', 'sl-map-dungeons'],
    tags: ['manhwa', 'webtoon', 'chugong', 'd&c media'],
    metadata: {
      author: 'Chugong',
      artist: 'DUBU (REDICE STUDIO)',
      publisher: 'D&C Media',
      yearStart: 2018,
      yearEnd: 2023,
    },
    config: {
      ability: {
        term: { it: 'Abilità', en: 'Skills', ja: 'スキル', fr: 'Compétences', de: 'Fähigkeiten', es: 'Habilidades' },
        categoryTerm: { it: 'Tipo', en: 'Type', ja: 'タイプ', fr: 'Type', de: 'Typ', es: 'Tipo' },
        categories: SL_ABILITY_CATEGORIES,
      },
      characterRank: {
        term: { it: 'Rango Hunter', en: 'Hunter rank', ja: 'ハンターランク', fr: 'Rang de chasseur', de: 'Jägerrang', es: 'Rango de cazador' },
        options: SL_RANKS,
      },
      characterRoles: SL_ROLES,
      nationTerm: { it: 'Paese', en: 'Country', ja: '国', fr: 'Pays', de: 'Land', es: 'País' },
      factionsTerm: { it: 'Gilde & Organizzazioni', en: 'Guilds & Organizations', ja: 'ギルドと組織', fr: 'Guildes & Organisations', de: 'Gilden & Organisationen', es: 'Gremios y organizaciones' },
      placesTerm: { it: 'luoghi', en: 'places', ja: '場所', fr: 'lieux', de: 'Orte', es: 'lugares' },
      mapMarkers: [
        {
          id: 'deaths',
          eventTag: 'morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia le morti', en: 'Highlight deaths', ja: '死を強調', fr: 'Mettre en évidence les morts', de: 'Tode hervorheben', es: 'Resaltar muertes' },
          sectionTitle: { it: 'Morti in questo luogo', en: 'Deaths at this place', ja: 'この場所での死', fr: 'Morts en ce lieu', de: 'Tode an diesem Ort', es: 'Muertes en este lugar' },
        },
        {
          id: 'gate-openings',
          eventTag: 'apertura-gate',
          icon: '◎',
          filterLabel: { it: 'Evidenzia l\'apertura dei Gate', en: 'Highlight Gate openings', ja: 'ゲートの出現を強調', fr: 'Mettre en évidence l\'ouverture des portails', de: 'Tor-Öffnungen hervorheben', es: 'Resaltar la apertura de portales' },
          sectionTitle: { it: 'Gate aperti in questo luogo', en: 'Gates opened at this place', ja: 'この場所で開いたゲート', fr: 'Portails ouverts en ce lieu', de: 'An diesem Ort geöffnete Tore', es: 'Portales abiertos en este lugar' },
        },
        {
          id: 'shadow-extraction',
          eventTag: 'ombra-estratta',
          icon: '◉',
          filterLabel: { it: 'Evidenzia le estrazioni di ombre', en: 'Highlight shadow extractions', ja: '影の抽出を強調', fr: 'Mettre en évidence les extractions d\'ombres', de: 'Schatten-Extraktionen hervorheben', es: 'Resaltar extracciones de sombras' },
          sectionTitle: { it: 'Ombre estratte in questo luogo', en: 'Shadows extracted at this place', ja: 'この場所で抽出された影', fr: 'Ombres extraites en ce lieu', de: 'An diesem Ort extrahierte Schatten', es: 'Sombras extraídas en este lugar' },
        },
      ],
      featured: {
        factions: [
          'faction-sl-shadow-army',
          'faction-sl-korean-hunters-association',
          'faction-sl-hunters-guild',
          'faction-sl-white-tiger-guild',
          'faction-sl-monarchs',
          'faction-sl-rulers',
        ],
      },
    },
  },
  {
    id: 'world-tensura',
    slug: 'tensura',
    urlSlug: 'reincarnated-as-a-slime',
    title: {
      it: "Vita da slime",
      en: "That Time I Got Reincarnated as a Slime",
    },
    subtitle: {
      it: "Tempest · Grande Foresta di Jura",
      en: "Tempest · Great Forest of Jura",
    },
    description: {
      it: "Il mondo di Vita da slime (That Time I Got Reincarnated as a Slime, o Mi sono reincarnato in uno slime nella light novel) ricostruito in mappe originali: il Mondo Centrale, la Grande Foresta di Jura e la Città di Rimuru, capitale della nazione di mostri Tempest. Rimuru, l'impiegato reincarnato in uno slime, il drago Veldora, Milim e gli altri re demoni, la Chiesa Sacra Occidentale, il Concilio dell'Ovest e l'Impero d'Oriente: 13 archi del manga e della light novel, dalla grotta del drago sigillato alla guerra fra angeli e demoni.",
      en: "The world of That Time I Got Reincarnated as a Slime rebuilt in original maps: the Central World, the Great Forest of Jura and the City of Rimuru, capital of the monster nation of Tempest. Rimuru, the office worker reincarnated as a slime, the dragon Veldora, Milim and the other Demon Lords, the Western Holy Church, the Council of the West and the Eastern Empire: 13 arcs of the manga and the light novel, from the cave of the sealed dragon to the war of angels and demons.",
    },
    status: 'available',
    translatedLocales: ['es', 'fr', 'de', 'ja'],
    theme: {
      primary: '#3aa7d6',
      accent: '#f2c14e',
      highlight: '#7fd4c1',
      background: '#0c0d11',
    },
    availableMapLevelIds: ['tsr-map-world', 'tsr-map-jura', 'tsr-map-rimuru'],
    defaultMapLevelId: 'tsr-map-world',
    tags: ["isekai", "fantasy", "fuse", "micro magazine"],
    metadata: {
      author: "Fuse",
      artist: "Mitz Vah",
      publisher: "Micro Magazine",
      yearStart: 2014,
    },
    config: {
      ability: {
        term: { it: "Abilità", en: "Skills", ja: "スキル", fr: "Compétences", de: "Fertigkeiten", es: "Habilidades" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
        categories: TSR_ABILITY_CATEGORIES,
      },
      featured: {
        abilities: ['tec-tsr-great-sage', 'tec-tsr-predator', 'tec-tsr-raphael', 'tec-tsr-megiddo', 'tec-tsr-disintegration', 'tec-tsr-shizu-mask'],
        factions: ['faction-tsr-jura-tempest-federation', 'faction-tsr-octagram', 'faction-tsr-moderate-harlequin-alliance', 'faction-tsr-western-holy-church', 'faction-tsr-council-of-the-west', 'faction-tsr-free-guild'],
      },
      mapMarkers: [
        {
          id: 'deaths',
          eventTag: 'morte',
          icon: '✝',
          filterLabel: { it: 'Evidenzia le morti', en: 'Highlight deaths', ja: '死を強調', fr: 'Mettre en évidence les morts', de: 'Tode hervorheben', es: 'Resaltar muertes' },
          sectionTitle: { it: 'Morti in questo luogo', en: 'Deaths at this place', ja: 'この場所での死', fr: 'Morts en ce lieu', de: 'Tode an diesem Ort', es: 'Muertes en este lugar' },
        },
        {
          id: 'namings',
          eventTag: 'nome-dato',
          icon: '✦',
          filterLabel: { it: 'Evidenzia dove Rimuru dà un nome ai mostri', en: 'Highlight where Rimuru names monsters', ja: '名付けの場所を強調', fr: 'Mettre en évidence les lieux où Limule nomme des monstres', de: 'Orte der Namensgebung hervorheben', es: 'Resaltar dónde Rimuru da nombre a los monstruos' },
          sectionTitle: { it: 'Nomi dati in questo luogo', en: 'Names given at this place', ja: 'この場所での名付け', fr: 'Noms donnés en ce lieu', de: 'An diesem Ort vergebene Namen', es: 'Nombres dados en este lugar' },
        },
        {
          id: 'alliances',
          eventTag: 'patto',
          icon: '◎',
          filterLabel: { it: 'Evidenzia alleanze e accordi', en: 'Highlight alliances and agreements', ja: '同盟と協定を強調', fr: 'Mettre en évidence alliances et accords', de: 'Bündnisse und Abkommen hervorheben', es: 'Resaltar alianzas y acuerdos' },
          sectionTitle: { it: 'Alleanze strette in questo luogo', en: 'Alliances made at this place', ja: 'この場所で結ばれた同盟', fr: 'Alliances conclues en ce lieu', de: 'An diesem Ort geschlossene Bündnisse', es: 'Alianzas selladas en este lugar' },
        },
      ],
      characterRoles: TSR_ROLES,
      characterRaces: TSR_RACES,
      nationTerm: { it: "Nazione / Regione", en: "Nation / Region", ja: "国 / 地方", fr: "Nation / Région", de: "Nation / Region", es: "Nación / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-mushokutensei',
    slug: 'mushokutensei',
    urlSlug: 'mushoku-tensei',
    title: {
      it: "Mushoku Tensei",
      en: "Mushoku Tensei: Jobless Reincarnation",
    },
    subtitle: {
      it: "Il viaggio di Rudeus Greyrat",
      en: "The journey of Rudeus Greyrat",
    },
    description: {
      it: "Il mondo di Rudeus è in arrivo: il Regno di Asura, il Continente dei Demoni, Millis, la Grande Foresta e l’Incidente di Teletrasporto di Fittoa.",
      en: "Rudeus's world is coming: the Asura Kingdom, the Demon Continent, Millis, the Great Forest and the Fittoa Region Displacement Incident.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#5b8c5a',
      accent: '#d9a441',
      highlight: '#a8c7e6',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["isekai", "fantasy", "rifujin na magonote", "media factory"],
    metadata: {
      author: "Rifujin na Magonote",
      artist: "Shirotaka",
      publisher: "Media Factory",
      yearStart: 2014,
      yearEnd: 2022,
    },
    config: {
      ability: {
        term: { it: "Magia", en: "Magic", ja: "魔法", fr: "Magie", de: "Magie", es: "Magia" },
        categoryTerm: { it: "Tipo di magia", en: "Magic type", ja: "魔法の種類", fr: "Type de magie", de: "Magieart", es: "Tipo de magia" },
      },
      nationTerm: { it: "Nazione / Regione", en: "Nation / Region", ja: "国 / 地方", fr: "Nation / Région", de: "Nation / Region", es: "Nación / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-rezero',
    slug: 'rezero',
    urlSlug: 're-zero',
    title: {
      it: "Re:Zero",
      en: "Re:Zero",
    },
    subtitle: {
      it: "Ricominciare da zero in un altro mondo",
      en: "Starting Life in Another World",
    },
    description: {
      it: "Il mondo di Subaru Natsuki è in arrivo: il Regno di Lugunica e la Selezione Reale, il Santuario, la città d’acqua di Priestella e il Culto della Strega.",
      en: "Subaru Natsuki's world is coming: the Kingdom of Lugunica and the Royal Selection, the Sanctuary, the water city of Priestella and the Witch Cult.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#7a5cc4',
      accent: '#e9eef5',
      highlight: '#5fb3e6',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["isekai", "fantasy", "tappei nagatsuki", "media factory"],
    metadata: {
      author: "Tappei Nagatsuki",
      artist: "Shin’ichirō Ōtsuka",
      publisher: "Media Factory",
      yearStart: 2014,
    },
    config: {
      ability: {
        term: { it: "Magia", en: "Magic", ja: "魔法", fr: "Magie", de: "Magie", es: "Magia" },
        categoryTerm: { it: "Tipo di magia", en: "Magic type", ja: "魔法の種類", fr: "Type de magie", de: "Magieart", es: "Tipo de magia" },
      },
      nationTerm: { it: "Regno / Regione", en: "Kingdom / Region", ja: "王国 / 地方", fr: "Royaume / Région", de: "Königreich / Region", es: "Reino / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-swordartonline',
    slug: 'swordartonline',
    urlSlug: 'sword-art-online',
    title: {
      it: "Sword Art Online",
      en: "Sword Art Online",
    },
    subtitle: {
      it: "Aincrad · Mondi virtuali",
      en: "Aincrad · Virtual worlds",
    },
    description: {
      it: "I mondi virtuali di Kirito sono in arrivo: i cento piani di Aincrad, Alfheim, Gun Gale Online e l’Underworld.",
      en: "Kirito's virtual worlds are coming: the hundred floors of Aincrad, Alfheim, Gun Gale Online and the Underworld.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#2f6fd6',
      accent: '#f28c28',
      highlight: '#c9d6e8',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["virtual reality", "fantasy", "reki kawahara", "dengeki bunko"],
    metadata: {
      author: "Reki Kawahara",
      artist: "abec",
      publisher: "ASCII Media Works",
      yearStart: 2009,
    },
    config: {
      ability: {
        term: { it: "Abilità di spada", en: "Sword skills", ja: "ソードスキル", fr: "Compétences d’épée", de: "Schwertfertigkeiten", es: "Habilidades de espada" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Mondo / Piano", en: "World / Floor", ja: "世界 / 層", fr: "Monde / Étage", de: "Welt / Ebene", es: "Mundo / Piso" },
      factionsTerm: { it: "Gilde & Fazioni", en: "Guilds & Factions", ja: "ギルドと勢力", fr: "Guildes & Factions", de: "Gilden & Fraktionen", es: "Gremios y facciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-sevendeadlysins',
    slug: 'sevendeadlysins',
    urlSlug: 'seven-deadly-sins',
    title: {
      it: "The Seven Deadly Sins",
      en: "The Seven Deadly Sins",
    },
    subtitle: {
      it: "Britannia · Regno di Liones",
      en: "Britannia · Kingdom of Liones",
    },
    description: {
      it: "La Britannia dei Sette Peccati Capitali è in arrivo: il Regno di Liones, i Cavalieri Sacri, i Dieci Comandamenti e la guerra tra i clan.",
      en: "The Britannia of the Seven Deadly Sins is coming: the Kingdom of Liones, the Holy Knights, the Ten Commandments and the war between the clans.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#c0392b',
      accent: '#e0b04a',
      highlight: '#6fa8dc',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "fantasy", "nakaba suzuki", "kodansha"],
    metadata: {
      author: "Nakaba Suzuki",
      publisher: "Kodansha",
      yearStart: 2012,
      yearEnd: 2020,
    },
    config: {
      ability: {
        term: { it: "Poteri", en: "Powers", ja: "魔力", fr: "Pouvoirs", de: "Kräfte", es: "Poderes" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regno / Regione", en: "Kingdom / Region", ja: "王国 / 地方", fr: "Royaume / Région", de: "Königreich / Region", es: "Reino / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-myheroacademia',
    slug: 'myheroacademia',
    urlSlug: 'my-hero-academia',
    title: {
      it: "My Hero Academia",
      en: "My Hero Academia",
    },
    subtitle: {
      it: "Quirk · Eroi professionisti",
      en: "Quirks · Pro Heroes",
    },
    description: {
      it: "La società dei Quirk è in arrivo: l’Accademia U.A., gli eroi professionisti, la Lega dei Villain e lo scontro con All For One.",
      en: "The society of Quirks is coming: U.A. High School, the pro heroes, the League of Villains and the clash with All For One.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#2e8b57',
      accent: '#d7263d',
      highlight: '#f4d35e',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "supereroi", "kohei horikoshi", "jump"],
    metadata: {
      author: "Kōhei Horikoshi",
      publisher: "Shueisha",
      yearStart: 2014,
      yearEnd: 2024,
    },
    config: {
      ability: {
        term: { it: "Quirk", en: "Quirks", ja: "個性", fr: "Alters", de: "Spezialitäten", es: "Dones" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Città / Distretto", en: "City / District", ja: "都市 / 地区", fr: "Ville / Quartier", de: "Stadt / Bezirk", es: "Ciudad / Distrito" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-onepunchman',
    slug: 'onepunchman',
    urlSlug: 'one-punch-man',
    title: {
      it: "One Punch Man",
      en: "One Punch Man",
    },
    subtitle: {
      it: "Associazione degli Eroi · Città Z",
      en: "Hero Association · City Z",
    },
    description: {
      it: "Il mondo di Saitama è in arrivo: le città dalla A alla Z, l’Associazione degli Eroi e le sue classi, i mostri e l’Associazione dei Mostri.",
      en: "Saitama's world is coming: the cities from A to Z, the Hero Association and its classes, the monsters and the Monster Association.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#f2c230',
      accent: '#d64933',
      highlight: '#f5f1e6',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["seinen", "supereroi", "one", "yusuke murata"],
    metadata: {
      author: "ONE",
      artist: "Yusuke Murata",
      publisher: "Shueisha",
      yearStart: 2012,
    },
    config: {
      ability: {
        term: { it: "Tecniche", en: "Techniques", ja: "技", fr: "Techniques", de: "Techniken", es: "Técnicas" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Città", en: "City", ja: "市", fr: "Ville", de: "Stadt", es: "Ciudad" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-madeinabyss',
    slug: 'madeinabyss',
    urlSlug: 'made-in-abyss',
    title: {
      it: "Made in Abyss",
      en: "Made in Abyss",
    },
    subtitle: {
      it: "Orth · Gli strati dell’Abisso",
      en: "Orth · The layers of the Abyss",
    },
    description: {
      it: "La discesa di Riko e Reg è in arrivo: la città di Orth, gli strati dell’Abisso, la sua maledizione e i Fischietti Bianchi.",
      en: "Riko and Reg's descent is coming: the town of Orth, the layers of the Abyss, its curse and the White Whistles.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#c98a3a',
      accent: '#4fa3a5',
      highlight: '#f3e3c3',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["avventura", "dark fantasy", "akihito tsukushi", "takeshobo"],
    metadata: {
      author: "Akihito Tsukushi",
      publisher: "Takeshobo",
      yearStart: 2012,
    },
    config: {
      ability: {
        term: { it: "Reliquie & Poteri", en: "Relics & Powers", ja: "遺物と力", fr: "Reliques & Pouvoirs", de: "Relikte & Kräfte", es: "Reliquias y poderes" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Strato", en: "Layer", ja: "層", fr: "Couche", de: "Schicht", es: "Capa" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-shangrilafrontier',
    slug: 'shangrilafrontier',
    urlSlug: 'shangri-la-frontier',
    title: {
      it: "Shangri-La Frontier",
      en: "Shangri-La Frontier",
    },
    subtitle: {
      it: "Il gioco in realtà virtuale",
      en: "The full-dive VR game",
    },
    description: {
      it: "Il mondo di gioco di Sunraku è in arrivo: le regioni di Shangri-La Frontier, i Mostri Unici, le missioni leggendarie e i clan di giocatori.",
      en: "Sunraku's game world is coming: the regions of Shangri-La Frontier, the Unique Monsters, the legendary quests and the player clans.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#2bb3a3',
      accent: '#f0a830',
      highlight: '#8fd3ff',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["virtual reality", "fantasy", "katarina", "kodansha"],
    metadata: {
      author: "Katarina",
      artist: "Ryosuke Fuji",
      publisher: "Kodansha",
      yearStart: 2020,
    },
    config: {
      ability: {
        term: { it: "Abilità", en: "Skills", ja: "スキル", fr: "Compétences", de: "Fertigkeiten", es: "Habilidades" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regione", en: "Region", ja: "地方", fr: "Région", de: "Region", es: "Región" },
      factionsTerm: { it: "Clan & Fazioni", en: "Clans & Factions", ja: "クランと勢力", fr: "Clans & Factions", de: "Clans & Fraktionen", es: "Clanes y facciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-chainsawman',
    slug: 'chainsawman',
    urlSlug: 'chainsaw-man',
    title: {
      it: "Chainsaw Man",
      en: "Chainsaw Man",
    },
    subtitle: {
      it: "Pubblica Sicurezza · Cacciatori di Diavoli",
      en: "Public Safety · Devil Hunters",
    },
    description: {
      it: "Il mondo di Denji è in arrivo: i Cacciatori di Diavoli della Pubblica Sicurezza, i diavoli e i loro contratti, i luoghi delle battaglie più feroci.",
      en: "Denji's world is coming: the Public Safety Devil Hunters, the devils and their contracts, the places of the fiercest battles.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#e2602b',
      accent: '#b81d24',
      highlight: '#f2d16b',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "dark fantasy", "tatsuki fujimoto", "jump"],
    metadata: {
      author: "Tatsuki Fujimoto",
      publisher: "Shueisha",
      yearStart: 2018,
    },
    config: {
      ability: {
        term: { it: "Diavoli & Contratti", en: "Devils & Contracts", ja: "悪魔と契約", fr: "Démons & Contrats", de: "Teufel & Verträge", es: "Demonios y contratos" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Città / Paese", en: "City / Country", ja: "都市 / 国", fr: "Ville / Pays", de: "Stadt / Land", es: "Ciudad / País" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-berserk',
    slug: 'berserk',
    urlSlug: 'berserk',
    title: {
      it: "Berserk",
      en: "Berserk",
    },
    subtitle: {
      it: "Midland · L’epoca della spada",
      en: "Midland · The age of the sword",
    },
    description: {
      it: "Il mondo di Gatsu è in arrivo: il Regno di Midland, la Squadra dei Falchi, l’Impero Kushan, la Mano di Dio e il viaggio verso Elfhelm.",
      en: "Guts's world is coming: the Kingdom of Midland, the Band of the Hawk, the Kushan Empire, the God Hand and the journey to Elfhelm.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#8b1e1e',
      accent: '#b8b8b8',
      highlight: '#d4a017',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["seinen", "dark fantasy", "kentaro miura", "hakusensha"],
    metadata: {
      author: "Kentaro Miura",
      publisher: "Hakusensha",
      yearStart: 1989,
    },
    config: {
      ability: {
        term: { it: "Poteri & Magia", en: "Powers & Magic", ja: "力と魔術", fr: "Pouvoirs & Magie", de: "Kräfte & Magie", es: "Poderes y magia" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regno / Regione", en: "Kingdom / Region", ja: "王国 / 地方", fr: "Royaume / Région", de: "Königreich / Region", es: "Reino / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-magi',
    slug: 'magi',
    urlSlug: 'magi',
    title: {
      it: "Magi",
      en: "Magi: The Labyrinth of Magic",
    },
    subtitle: {
      it: "Dungeon · Djinn",
      en: "Dungeons · Djinn",
    },
    description: {
      it: "Il mondo di Aladdin è in arrivo: i Dungeon e i loro Djinn, Balbadd, Sindria, l’Impero Kou e Magnostadt.",
      en: "Aladdin's world is coming: the Dungeons and their Djinn, Balbadd, Sindria, the Kou Empire and Magnostadt.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#2b9fd9',
      accent: '#e3b23c',
      highlight: '#c85c8e',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "fantasy", "shinobu ohtaka", "shogakukan"],
    metadata: {
      author: "Shinobu Ohtaka",
      publisher: "Shogakukan",
      yearStart: 2009,
      yearEnd: 2017,
    },
    config: {
      ability: {
        term: { it: "Magia", en: "Magic", ja: "魔法", fr: "Magie", de: "Magie", es: "Magia" },
        categoryTerm: { it: "Tipo di magia", en: "Magic type", ja: "魔法の種類", fr: "Type de magie", de: "Magieart", es: "Tipo de magia" },
      },
      nationTerm: { it: "Nazione / Regione", en: "Nation / Region", ja: "国 / 地方", fr: "Nation / Région", de: "Nation / Region", es: "Nación / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-jojo',
    slug: 'jojo',
    urlSlug: 'jojos-bizarre-adventure',
    title: {
      it: "Le bizzarre avventure di JoJo",
      en: "JoJo's Bizarre Adventure",
    },
    subtitle: {
      it: "Stand · La stirpe dei Joestar",
      en: "Stands · The Joestar bloodline",
    },
    description: {
      it: "La saga dei Joestar è in arrivo: le Onde Concentriche, gli Stand, il viaggio verso l’Egitto, Morioh e Napoli.",
      en: "The Joestar saga is coming: Hamon, the Stands, the journey to Egypt, Morioh and Naples.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#7b3fa0',
      accent: '#f2b134',
      highlight: '#3fb6a8',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "seinen", "hirohiko araki", "shueisha"],
    metadata: {
      author: "Hirohiko Araki",
      publisher: "Shueisha",
      yearStart: 1987,
    },
    config: {
      ability: {
        term: { it: "Stand & Poteri", en: "Stands & Powers", ja: "スタンドと能力", fr: "Stands & Pouvoirs", de: "Stands & Kräfte", es: "Stands y poderes" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Paese / Città", en: "Country / City", ja: "国 / 町", fr: "Pays / Ville", de: "Land / Stadt", es: "País / Ciudad" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-shieldhero',
    slug: 'shieldhero',
    urlSlug: 'rising-of-the-shield-hero',
    title: {
      it: "The Rising of the Shield Hero",
      en: "The Rising of the Shield Hero",
    },
    subtitle: {
      it: "Melromarc · I Quattro Eroi Cardinali",
      en: "Melromarc · The Four Cardinal Heroes",
    },
    description: {
      it: "Il mondo di Naofumi è in arrivo: il regno di Melromarc, i Quattro Eroi Cardinali, le Ondate della Catastrofe e Faubrey.",
      en: "Naofumi's world is coming: the kingdom of Melromarc, the Four Cardinal Heroes, the Waves of Catastrophe and Faubrey.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#3f7d4e',
      accent: '#c9a227',
      highlight: '#8fb8de',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["isekai", "fantasy", "aneko yusagi", "media factory"],
    metadata: {
      author: "Aneko Yusagi",
      artist: "Seira Minami",
      publisher: "Media Factory",
      yearStart: 2013,
    },
    config: {
      ability: {
        term: { it: "Abilità", en: "Skills", ja: "スキル", fr: "Compétences", de: "Fertigkeiten", es: "Habilidades" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regno / Regione", en: "Kingdom / Region", ja: "王国 / 地方", fr: "Royaume / Région", de: "Königreich / Region", es: "Reino / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-fireforce',
    slug: 'fireforce',
    urlSlug: 'fire-force',
    title: {
      it: "Fire Force",
      en: "Fire Force",
    },
    subtitle: {
      it: "Tokyo · Compagnie Speciali Antincendio",
      en: "Tokyo · Special Fire Force Companies",
    },
    description: {
      it: "La Tokyo di Shinra è in arrivo: le Compagnie Speciali Antincendio, gli Infernal, le generazioni di pirocinetici e il mistero dell’autocombustione umana.",
      en: "Shinra's Tokyo is coming: the Special Fire Force Companies, the Infernals, the generations of pyrokinetics and the mystery of human combustion.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#e4572e',
      accent: '#f3a712',
      highlight: '#4a6fa5',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "fuoco", "atsushi okubo", "kodansha"],
    metadata: {
      author: "Atsushi Ōkubo",
      publisher: "Kodansha",
      yearStart: 2015,
      yearEnd: 2022,
    },
    config: {
      ability: {
        term: { it: "Pirocinesi", en: "Pyrokinesis", ja: "発火能力", fr: "Pyrokinésie", de: "Pyrokinese", es: "Piroquinesis" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regione", en: "Region", ja: "地方", fr: "Région", de: "Region", es: "Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-vinlandsaga',
    slug: 'vinlandsaga',
    urlSlug: 'vinland-saga',
    title: {
      it: "Vinland Saga",
      en: "Vinland Saga",
    },
    subtitle: {
      it: "Islanda · Inghilterra · Vinland",
      en: "Iceland · England · Vinland",
    },
    description: {
      it: "Il viaggio di Thorfinn è in arrivo: l’Islanda, l’Inghilterra di Canuto, la fattoria di Ketil in Danimarca e la rotta verso Vinland.",
      en: "Thorfinn's journey is coming: Iceland, Canute's England, Ketil's farm in Denmark and the route to Vinland.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#4a7a96',
      accent: '#c2a878',
      highlight: '#d9e2e7',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["seinen", "storico", "makoto yukimura", "kodansha"],
    metadata: {
      author: "Makoto Yukimura",
      publisher: "Kodansha",
      yearStart: 2005,
    },
    config: {
      ability: {
        term: { it: "Tecniche di combattimento", en: "Combat techniques", ja: "戦闘技術", fr: "Techniques de combat", de: "Kampftechniken", es: "Técnicas de combate" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regno / Regione", en: "Kingdom / Region", ja: "王国 / 地方", fr: "Royaume / Région", de: "Königreich / Region", es: "Reino / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-overlord',
    slug: 'overlord',
    urlSlug: 'overlord',
    title: {
      it: "Overlord",
      en: "Overlord",
    },
    subtitle: {
      it: "Nazarick · Il Nuovo Mondo",
      en: "Nazarick · The New World",
    },
    description: {
      it: "Il Nuovo Mondo di Ainz Ooal Gown è in arrivo: la Grande Tomba di Nazarick, il Regno Re-Estize, l’Impero Baharuth e la Teocrazia Slane.",
      en: "Ainz Ooal Gown's New World is coming: the Great Tomb of Nazarick, the Re-Estize Kingdom, the Baharuth Empire and the Slane Theocracy.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#6b2d8f',
      accent: '#c9a227',
      highlight: '#7fb3a8',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["isekai", "dark fantasy", "kugane maruyama", "enterbrain"],
    metadata: {
      author: "Kugane Maruyama",
      artist: "so-bin",
      publisher: "Enterbrain",
      yearStart: 2012,
    },
    config: {
      ability: {
        term: { it: "Magia", en: "Magic", ja: "魔法", fr: "Magie", de: "Magie", es: "Magia" },
        categoryTerm: { it: "Tipo di magia", en: "Magic type", ja: "魔法の種類", fr: "Type de magie", de: "Magieart", es: "Tipo de magia" },
      },
      nationTerm: { it: "Nazione / Regione", en: "Nation / Region", ja: "国 / 地方", fr: "Nation / Région", de: "Nation / Region", es: "Nación / Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-drstone',
    slug: 'drstone',
    urlSlug: 'dr-stone',
    title: {
      it: "Dr. Stone",
      en: "Dr. Stone",
    },
    subtitle: {
      it: "Il Regno della Scienza",
      en: "The Kingdom of Science",
    },
    description: {
      it: "Il mondo pietrificato di Senku è in arrivo: il Villaggio di Ishigami, l’Impero della Forza di Tsukasa, l’Isola del Tesoro e la rinascita della civiltà.",
      en: "Senku's petrified world is coming: Ishigami Village, Tsukasa's Empire of Might, Treasure Island and the rebirth of civilization.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#3fa34d',
      accent: '#9b5de5',
      highlight: '#f2e8cf',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "scienza", "riichiro inagaki", "boichi"],
    metadata: {
      author: "Riichiro Inagaki",
      artist: "Boichi",
      publisher: "Shueisha",
      yearStart: 2017,
      yearEnd: 2022,
    },
    config: {
      ability: {
        term: { it: "Invenzioni", en: "Inventions", ja: "発明", fr: "Inventions", de: "Erfindungen", es: "Inventos" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regione", en: "Region", ja: "地方", fr: "Région", de: "Region", es: "Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
  {
    id: 'world-gachiakuta',
    slug: 'gachiakuta',
    urlSlug: 'gachiakuta',
    title: {
      it: "Gachiakuta",
      en: "Gachiakuta",
    },
    subtitle: {
      it: "Il Fondo · I Pulitori",
      en: "The Pit · The Cleaners",
    },
    description: {
      it: "Il mondo di Rudo è in arrivo: la città sospesa, il Fondo dove vengono gettati rifiuti e condannati, i Pulitori e i Giver con i loro strumenti.",
      en: "Rudo's world is coming: the floating city, the Pit where trash and the condemned are thrown, the Cleaners and the Givers with their tools.",
    },
    status: 'coming_soon',
    theme: {
      primary: '#d94f30',
      accent: '#3cb4a6',
      highlight: '#f2d544',
      background: '#0c0d11',
    },
    availableMapLevelIds: [],
    tags: ["shonen", "dark fantasy", "kei urana", "kodansha"],
    metadata: {
      author: "Kei Urana",
      publisher: "Kodansha",
      yearStart: 2022,
    },
    config: {
      ability: {
        term: { it: "Strumenti sacri", en: "Vital Instruments", ja: "人器", fr: "Instruments vitaux", de: "Vitalinstrumente", es: "Instrumentos vitales" },
        categoryTerm: { it: "Tipo", en: "Type", ja: "タイプ", fr: "Type", de: "Typ", es: "Tipo" },
      },
      nationTerm: { it: "Regione", en: "Region", ja: "地方", fr: "Région", de: "Region", es: "Región" },
      factionsTerm: { it: "Fazioni & Organizzazioni", en: "Factions & Organizations", ja: "勢力と組織", fr: "Factions & Organisations", de: "Fraktionen & Organisationen", es: "Facciones y organizaciones" },
      placesTerm: { it: "luoghi", en: "places", ja: "場所", fr: "lieux", de: "Orte", es: "lugares" },
    },
  },
];

// Fuori dal browser tutte le lingue subito (registro completo); nel client `EAGER_WORLD_TEXTS` è vuoto
// (alias in vite.config.ts) e ogni lingua arriva con `ensureWorldTexts`.
for (const [locale, texts] of Object.entries(EAGER_WORLD_TEXTS)) {
  if (texts) applyWorldTexts(animeWorlds, locale as WorldTextLocale, texts);
}

/** Recupera un mondo tramite slug. */
export function findWorldBySlug(slug: string): AnimeWorld | undefined {
  return animeWorlds.find((w) => w.slug === slug);
}

/** Segmento pubblico dell'URL di un mondo (`urlSlug`, fallback `slug`). */
export function getWorldUrlSlug(world: AnimeWorld): string {
  return world.urlSlug ?? world.slug;
}

/** Recupera un mondo dal segmento pubblico dell'URL (`/{lang}/{urlSlug}`). */
export function findWorldByUrlSlug(urlSlug: string): AnimeWorld | undefined {
  return animeWorlds.find((w) => getWorldUrlSlug(w) === urlSlug);
}
