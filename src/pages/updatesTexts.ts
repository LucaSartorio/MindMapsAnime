/**
 * Testi delle Novità (`src/data/updates.ts`), nelle sei lingue UI. Vivono qui e non in `src/i18n/resources/*` perché
 * il chunk delle risorse della lingua è JS critico di ogni pagina (budget): questo modulo è importato solo dal chunk
 * lazy della pagina Novità. `scripts/test-seo.ts` verifica che ogni voce abbia titolo e frase in tutte le lingue.
 */
import type { SupportedLocale } from '@/types/i18n';

export const UPDATE_TEXTS: Record<SupportedLocale, Record<string, { title: string; body: string }>> = {
  it: {
    'lang-de-ja': {
      title: 'AniMapVerse in tedesco e giapponese',
      body: 'Tutti gli 11 mondi pubblicati sono ora disponibili anche in tedesco e in giapponese.',
    },
    'world-tensura': {
      title: 'Nuovo mondo: Vita da slime',
      body: 'Tre mappe interattive, personaggi, nazioni, fazioni, archi e abilità, anche in spagnolo e francese.',
    },
    'roadmap-19-worlds': {
      title: '19 nuovi mondi in arrivo',
      body: 'Abbiamo aggiunto alla Roadmap 19 nuovi mondi in preparazione.',
    },
    'world-solo-leveling': {
      title: 'Nuovo mondo: Solo Leveling',
      body: 'Mappa interattiva, personaggi, gilde, archi e sistema di poteri, anche in spagnolo e francese.',
    },
    '3d-king-kai-ichiraku': {
      title: 'Esplorazione 3D: il Pianeta di Re Kaioh e l\'Ichiraku Ramen',
      body: 'Due nuovi luoghi da esplorare in 3D, in Dragon Ball e Naruto.',
    },
    '3d-baratie': {
      title: 'Nasce l\'esplorazione 3D: il Baratie',
      body: 'Il ristorante galleggiante di One Piece è il primo luogo da esplorare in 3D.',
    },
    'world-fullmetal-alchemist': {
      title: 'Nuovo mondo: Fullmetal Alchemist',
      body: 'Amestris e i suoi luoghi, personaggi, archi e alchimia, anche in spagnolo e francese.',
    },
    'lang-fr': {
      title: 'AniMapVerse in francese',
      body: 'Tutti gli 8 mondi allora pubblicati sono disponibili in francese.',
    },
    'lang-es': {
      title: 'AniMapVerse in spagnolo',
      body: 'Tutti gli 8 mondi allora pubblicati sono disponibili in spagnolo.',
    },
    'world-dragon-ball': {
      title: 'Nuovo mondo: Dragon Ball',
      body: 'La mappa interattiva del mondo di Goku, con personaggi, luoghi e saghe.',
    },
  },
  en: {
    'lang-de-ja': {
      title: 'AniMapVerse in German and Japanese',
      body: 'All 11 published worlds are now also available in German and Japanese.',
    },
    'world-tensura': {
      title: 'New world: That Time I Got Reincarnated as a Slime',
      body: 'Three interactive maps, characters, nations, factions, story arcs and skills, also in Spanish and French.',
    },
    'roadmap-19-worlds': {
      title: '19 new worlds coming soon',
      body: 'We added 19 upcoming worlds to the Roadmap.',
    },
    'world-solo-leveling': {
      title: 'New world: Solo Leveling',
      body: 'Interactive map, characters, guilds, story arcs and power system, also in Spanish and French.',
    },
    '3d-king-kai-ichiraku': {
      title: '3D exploration: King Kai\'s Planet and Ichiraku Ramen',
      body: 'Two new places to explore in 3D, in Dragon Ball and Naruto.',
    },
    '3d-baratie': {
      title: '3D exploration arrives: the Baratie',
      body: 'One Piece\'s floating restaurant is the first place you can explore in 3D.',
    },
    'world-fullmetal-alchemist': {
      title: 'New world: Fullmetal Alchemist',
      body: 'Amestris and its places, characters, story arcs and alchemy, also in Spanish and French.',
    },
    'lang-fr': {
      title: 'AniMapVerse in French',
      body: 'All 8 worlds published at the time are available in French.',
    },
    'lang-es': {
      title: 'AniMapVerse in Spanish',
      body: 'All 8 worlds published at the time are available in Spanish.',
    },
    'world-dragon-ball': {
      title: 'New world: Dragon Ball',
      body: 'The interactive map of Goku\'s world, with characters, places and sagas.',
    },
  },
  es: {
    'lang-de-ja': {
      title: 'AniMapVerse en alemán y japonés',
      body: 'Los 11 mundos publicados ya están disponibles también en alemán y japonés.',
    },
    'world-tensura': {
      title: 'Nuevo mundo: Aquella vez que me convertí en slime',
      body: 'Tres mapas interactivos, personajes, naciones, facciones, arcos argumentales y habilidades, también en español y francés.',
    },
    'roadmap-19-worlds': {
      title: '19 nuevos mundos en camino',
      body: 'Hemos añadido a la hoja de ruta 19 nuevos mundos en preparación.',
    },
    'world-solo-leveling': {
      title: 'Nuevo mundo: Solo Leveling',
      body: 'Mapa interactivo, personajes, gremios, arcos argumentales y sistema de poderes, también en español y francés.',
    },
    '3d-king-kai-ichiraku': {
      title: 'Exploración 3D: el planeta de Kaio y el Ichiraku Ramen',
      body: 'Dos nuevos lugares para explorar en 3D, en Dragon Ball y Naruto.',
    },
    '3d-baratie': {
      title: 'Llega la exploración 3D: el Baratie',
      body: 'El restaurante flotante de One Piece es el primer lugar que puedes explorar en 3D.',
    },
    'world-fullmetal-alchemist': {
      title: 'Nuevo mundo: Fullmetal Alchemist',
      body: 'Amestris y sus lugares, personajes, arcos y alquimia, también en español y francés.',
    },
    'lang-fr': {
      title: 'AniMapVerse en francés',
      body: 'Los 8 mundos publicados entonces están disponibles en francés.',
    },
    'lang-es': {
      title: 'AniMapVerse en español',
      body: 'Los 8 mundos publicados entonces están disponibles en español.',
    },
    'world-dragon-ball': {
      title: 'Nuevo mundo: Dragon Ball',
      body: 'El mapa interactivo del mundo de Goku, con personajes, lugares y sagas.',
    },
  },
  fr: {
    'lang-de-ja': {
      title: 'AniMapVerse en allemand et en japonais',
      body: 'Les 11 mondes publiés sont désormais disponibles aussi en allemand et en japonais.',
    },
    'world-tensura': {
      title: 'Nouveau monde : Moi, quand je me réincarne en Slime',
      body: 'Trois cartes interactives, personnages, nations, factions, arcs narratifs et compétences, aussi en espagnol et en français.',
    },
    'roadmap-19-worlds': {
      title: '19 nouveaux mondes à venir',
      body: 'Nous avons ajouté à la feuille de route 19 nouveaux mondes en préparation.',
    },
    'world-solo-leveling': {
      title: 'Nouveau monde : Solo Leveling',
      body: 'Carte interactive, personnages, guildes, arcs narratifs et système de pouvoirs, aussi en espagnol et en français.',
    },
    '3d-king-kai-ichiraku': {
      title: 'Exploration 3D : la planète de Kaïo et l\'Ichiraku Ramen',
      body: 'Deux nouveaux lieux à explorer en 3D, dans Dragon Ball et Naruto.',
    },
    '3d-baratie': {
      title: 'L\'exploration 3D arrive : le Baratie',
      body: 'Le restaurant flottant de One Piece est le premier lieu à explorer en 3D.',
    },
    'world-fullmetal-alchemist': {
      title: 'Nouveau monde : Fullmetal Alchemist',
      body: 'Amestris et ses lieux, personnages, arcs et alchimie, aussi en espagnol et en français.',
    },
    'lang-fr': {
      title: 'AniMapVerse en français',
      body: 'Les 8 mondes publiés à ce moment-là sont disponibles en français.',
    },
    'lang-es': {
      title: 'AniMapVerse en espagnol',
      body: 'Les 8 mondes publiés à ce moment-là sont disponibles en espagnol.',
    },
    'world-dragon-ball': {
      title: 'Nouveau monde : Dragon Ball',
      body: 'La carte interactive du monde de Goku, avec personnages, lieux et sagas.',
    },
  },
  de: {
    'lang-de-ja': {
      title: 'AniMapVerse auf Deutsch und Japanisch',
      body: 'Alle 11 veröffentlichten Welten gibt es jetzt auch auf Deutsch und Japanisch.',
    },
    'world-tensura': {
      title: 'Neue Welt: Meine Wiedergeburt als Schleim in einer anderen Welt',
      body: 'Drei interaktive Karten, Charaktere, Nationen, Fraktionen, Handlungsbögen und Fertigkeiten, auch auf Spanisch und Französisch.',
    },
    'roadmap-19-worlds': {
      title: '19 neue Welten in Vorbereitung',
      body: 'Wir haben der Roadmap 19 kommende Welten hinzugefügt.',
    },
    'world-solo-leveling': {
      title: 'Neue Welt: Solo Leveling',
      body: 'Interaktive Karte, Charaktere, Gilden, Handlungsbögen und Kräftesystem, auch auf Spanisch und Französisch.',
    },
    '3d-king-kai-ichiraku': {
      title: '3D-Erkundung: Meister Kaios Planet und Ichiraku Ramen',
      body: 'Zwei neue Orte in 3D, in Dragon Ball und Naruto.',
    },
    '3d-baratie': {
      title: '3D-Erkundung startet: die Baratie',
      body: 'Das schwimmende Restaurant aus One Piece ist der erste Ort, den du in 3D erkunden kannst.',
    },
    'world-fullmetal-alchemist': {
      title: 'Neue Welt: Fullmetal Alchemist',
      body: 'Amestris mit Orten, Charakteren, Handlungsbögen und Alchemie, auch auf Spanisch und Französisch.',
    },
    'lang-fr': {
      title: 'AniMapVerse auf Französisch',
      body: 'Alle 8 damals veröffentlichten Welten sind auf Französisch verfügbar.',
    },
    'lang-es': {
      title: 'AniMapVerse auf Spanisch',
      body: 'Alle 8 damals veröffentlichten Welten sind auf Spanisch verfügbar.',
    },
    'world-dragon-ball': {
      title: 'Neue Welt: Dragon Ball',
      body: 'Die interaktive Karte von Gokus Welt, mit Charakteren, Orten und Sagas.',
    },
  },
  ja: {
    'lang-de-ja': {
      title: 'AniMapVerse がドイツ語と日本語に対応',
      body: '公開中の 11 の世界すべてがドイツ語と日本語でも利用できるようになりました。',
    },
    'world-tensura': {
      title: '新しい世界: 転生したらスライムだった件',
      body: '3つのインタラクティブマップ、キャラクター、国、勢力、ストーリーアーク、スキル。スペイン語・フランス語にも対応。',
    },
    'roadmap-19-worlds': {
      title: '19 の新しい世界が近日公開',
      body: '準備中の 19 の世界をロードマップに追加しました。',
    },
    'world-solo-leveling': {
      title: '新しい世界: 俺だけレベルアップな件（Solo Leveling）',
      body: 'インタラクティブマップ、キャラクター、ギルド、ストーリーアーク、能力体系。スペイン語・フランス語にも対応。',
    },
    '3d-king-kai-ichiraku': {
      title: '3D 探索: 界王星と一楽ラーメン',
      body: 'ドラゴンボールと NARUTO の 2 つの場所を 3D で探索できます。',
    },
    '3d-baratie': {
      title: '3D 探索がスタート: バラティエ',
      body: 'ONE PIECE の海上レストランが、3D で探索できる最初の場所です。',
    },
    'world-fullmetal-alchemist': {
      title: '新しい世界: 鋼の錬金術師',
      body: 'アメストリスの場所、キャラクター、ストーリーアーク、錬金術。スペイン語・フランス語にも対応。',
    },
    'lang-fr': {
      title: 'AniMapVerse がフランス語に対応',
      body: '当時公開されていた 8 つの世界すべてがフランス語で利用できます。',
    },
    'lang-es': {
      title: 'AniMapVerse がスペイン語に対応',
      body: '当時公開されていた 8 つの世界すべてがスペイン語で利用できます。',
    },
    'world-dragon-ball': {
      title: '新しい世界: ドラゴンボール',
      body: '悟空の世界のインタラクティブマップ。キャラクター、場所、サーガを収録。',
    },
  },
};
