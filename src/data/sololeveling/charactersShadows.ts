import type { Character } from '@/types';
import { ch } from './characterHelpers';

/**
 * Solo Leveling · l'esercito d'ombre di Jinwoo: i soldati d'ombra estratti (Igris, Beru, Bellion,
 * Iron, Tank, Kaisel). Greed è il Hunter Hwang Dongsoo (`charactersWorld.ts`), Fang/Kargalgan
 * (nome contestato fra le fonti: «Fang», «Tusk», «어금니») è escluso fino al batch 10.
 * Fonti: en-wiki «Solo Leveling» (sezione Shadow Army) e ko-wiki (elenco dei soldati d'ombra).
 * Il destino delle ombre non è dichiarato dalle fonti consultate: `status: 'unknown'`.
 */
export const slCharactersShadows: Character[] = [
  ch({
    id: 'char-sl-igris',
    name: 'Igris',
    nameLocal: '이그리트',
    aliases: [{ it: 'Il Comandante Rosso Sangue', en: 'The Blood-Red Commander' }],
    importance: 'major',
    role: ['shadow_soldier'],
    status: 'unknown',
    allies: ['char-sl-sung-jinwoo', 'char-sl-beru', 'char-sl-ashborn'],
    relationships: [
      { targetCharacterId: 'char-sl-ashborn', label: { it: 'Cavaliere che lo serviva e che ha l\'incarico di mettere alla prova il suo successore', en: 'Knight who served him and was tasked with testing his successor' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Lo mette alla prova in battaglia e poi lo serve come ombra', en: 'Tests him in battle and then serves him as a shadow' } },
    ],
    shortDescription: {
      it: "Cavaliere di alto rango che serviva Ashborn, messo alla prova contro Jinwoo e poi maresciallo del suo esercito d'ombre.",
      en: "A high-ranking knight who once served Ashborn, tests Jinwoo in battle and later becomes a marshal of his shadow army.",
    },
    longDescription: {
      it: "Igris, chiamato il Comandante Rosso Sangue, è un cavaliere che un tempo serviva Ashborn. Ashborn gli ha affidato il compito di mettere alla prova il proprio successore in combattimento. Quando Jinwoo ottiene i poteri del Monarca delle Ombre, Igris entra nel suo esercito e, insieme a Beru, è uno dei marescialli, in competizione con Bellion. Durante lo scontro con Baruka uccide Kim Chul, che stava attaccando Jinwoo: il suo corpo diventerà l'ombra Iron.",
      en: "Igris, called the Blood-Red Commander, is a knight who once served Ashborn. Ashborn charged him with testing his successor in combat. When Jinwoo takes up the powers of the Shadow Monarch, Igris joins his army and, alongside Beru, is one of its marshals, rivaled by Bellion. During the fight with Baruka he kills Kim Chul, who was attacking Jinwoo: Kim Chul later becomes the shadow Iron.",
    },
    tags: ['esercito-d-ombre', 'cavaliere'],
  }),
  ch({
    id: 'char-sl-beru',
    name: 'Beru',
    nameLocal: '베르',
    importance: 'major',
    role: ['shadow_soldier'],
    status: 'unknown',
    allies: ['char-sl-sung-jinwoo', 'char-sl-igris'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Ombra estratta dal Re delle Formiche sconfitto da Jinwoo', en: 'Shadow extracted from the Ant King that Jinwoo defeated' } },
    ],
    shortDescription: {
      it: "L'ombra del Re delle Formiche, estratta da Jinwoo dopo l'incursione di Jeju, che diventa uno dei suoi generali più potenti.",
      en: "The shadow of the Ant King, extracted by Jinwoo after the Jeju raid, who becomes one of his most powerful generals.",
    },
    longDescription: {
      it: "Beru è l'ombra formica che Jinwoo estrae dal cadavere del Re delle Formiche, la bestia di rango S che a Jeju ha ucciso diversi Hunter. Entra nell'esercito con il grado di Generale e poi di Maresciallo, ed è tra le ombre più potenti.",
      en: "Beru is the ant shadow Jinwoo extracts from the corpse of the Ant King, the S-rank beast that killed several Hunters on Jeju. He joins the army with the rank of General and later Marshal, and is among its most powerful shadows.",
    },
    tags: ['esercito-d-ombre', 'formica'],
  }),
  ch({
    id: 'char-sl-bellion',
    name: 'Bellion',
    nameLocal: '벨리온',
    importance: 'major',
    role: ['shadow_soldier'],
    status: 'unknown',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-sung-jinwoo', 'char-sl-ashborn'],
    shortDescription: {
      it: "Il Gran Maresciallo dell'esercito d'ombre, descritto come la più forte fra le ombre.",
      en: "The Grand Marshal of the shadow army, described as the strongest of the shadows.",
    },
    longDescription: {
      it: "Bellion è il Gran Maresciallo dell'esercito d'ombre di Jinwoo e la più potente fra le ombre; rivaleggia con Igris e Beru. La wiki inglese lo collega ad Ashborn come prima ombra da lui creata, ma i dettagli sulla sua origine provengono da un'unica fonte e restano da verificare.",
      en: "Bellion is the Grand Marshal of Jinwoo's shadow army and the strongest of the shadows, rivaling Igris and Beru. The English Wikipedia ties him to Ashborn as the first shadow he created, but the details of his origin come from a single source and still need checking.",
    },
    tags: ['esercito-d-ombre'],
  }),
  ch({
    id: 'char-sl-iron',
    name: 'Iron',
    nameLocal: '아이언',
    aliases: [{ it: 'Kim Chul', en: 'Kim Chul' }],
    importance: 'supporting',
    role: ['shadow_soldier'],
    status: 'deceased',
    allies: ['char-sl-sung-jinwoo'],
    enemies: ['char-sl-igris'],
    shortDescription: {
      it: "L'ombra del Hunter Kim Chul, ucciso da Igris durante lo scontro con Baruka e poi estratto da Jinwoo.",
      en: "The shadow of the Hunter Kim Chul, killed by Igris during the fight with Baruka and then extracted by Jinwoo.",
    },
    longDescription: {
      it: "Iron è l'ombra di Kim Chul, un Hunter (secondo la ko-wiki, un tank di rango A) che attacca Jinwoo mentre questi combatte Baruka e viene ucciso da Igris. Jinwoo ne estrae il cadavere e ne fa un soldato d'ombra, noto per il carattere sciocco. Come umano Kim Chul è morto; l'ombra è nel suo esercito.",
      en: "Iron is the shadow of Kim Chul, a Hunter (an A-rank tank according to the Korean Wikipedia) who attacks Jinwoo while he fights Baruka and is killed by Igris. Jinwoo extracts his corpse and makes him a shadow soldier, known for being foolish. Kim Chul himself is dead; the shadow serves in the army.",
    },
    tags: ['esercito-d-ombre'],
  }),
  ch({
    id: 'char-sl-tank',
    name: 'Tank',
    nameLocal: '탱크',
    importance: 'supporting',
    role: ['shadow_soldier'],
    status: 'unknown',
    allies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: "L'ombra di un orso di ghiaccio, un soldato di grado Cavaliere con una forza all'incirca di rango A.",
      en: 'The shadow of an ice bear, a Knight-grade soldier with roughly A-rank strength.',
    },
    longDescription: {
      it: "Tank è un soldato d'ombra: l'ombra di un orso di ghiaccio, di grado Cavaliere, con una potenza paragonabile a quella di un Hunter di rango A.",
      en: "Tank is a shadow soldier: the shadow of an ice bear, of Knight grade, with power comparable to an A-rank Hunter.",
    },
    tags: ['esercito-d-ombre'],
  }),
  ch({
    id: 'char-sl-kaisel',
    name: 'Kaisel',
    nameLocal: '카이셀',
    importance: 'supporting',
    role: ['shadow_soldier'],
    status: 'unknown',
    allies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: "L'ombra di una viverna, la cavalcatura di Baran, usata da Jinwoo solo per volare.",
      en: "The shadow of a wyvern, Baran's mount, which Jinwoo uses only for flight.",
    },
    longDescription: {
      it: "Kaisel è una viverna, la cavalcatura di Baran (chiamata Kaisellin), che entra nell'esercito di Jinwoo come ombra. Secondo la wiki inglese viene impiegata soltanto per il volo.",
      en: "Kaisel is a wyvern, the mount of Baran (called Kaisellin), who joins Jinwoo's army as a shadow. According to the English Wikipedia it is used only for flight.",
    },
    tags: ['esercito-d-ombre', 'viverna'],
  }),
];
