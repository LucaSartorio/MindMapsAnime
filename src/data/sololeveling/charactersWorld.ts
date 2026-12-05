import type { Character } from '@/types';
import { ch } from './characterHelpers';

/**
 * Solo Leveling · Hunter stranieri e avversari umani: i quattro Hunter di livello nazionale,
 * Hwang Dongsoo (il futuro Greed), Goto Ryuji e Matsumoto Shigeo. Fonti: en-wiki «Solo Leveling»
 * (sezioni Hunters / Other characters) e, per i gradi, ko-wiki. Nomi giapponesi in ordine
 * giapponese (cognome + nome) come nell'originale coreano; nessun nome dell'edizione giapponese.
 * Gli Hunter di livello nazionale sono i più forti di ciascun paese: in `ninjaRank: 'national'`.
 */
export const slCharactersWorld: Character[] = [
  ch({
    id: 'char-sl-thomas-andre',
    nationId: 'nation-sl-united-states',
    name: 'Thomas Andre',
    nameLocal: '토마스 안드레',
    aliases: [{ it: 'Golia', en: 'Goliath' }],
    importance: 'major',
    role: ['hunter', 'national_level_hunter'],
    ninjaRank: 'national',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-sung-jinwoo', 'char-sl-liu-zhigang'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Sconfitto da lui, ne diventa amico e gli dà l\'Ira di Kamish', en: "Defeated by him, becomes his friend and gives him Kamish's Wrath" } },
    ],
    shortDescription: {
      it: "L'Hunter americano di livello nazionale, primo della classifica, soprannominato «Golia».",
      en: "The American National Level Hunter, ranked first and nicknamed 'Goliath'.",
    },
    longDescription: {
      it: "Thomas Andre è americano e occupa il primo posto tra gli Hunter di livello nazionale, quelli oltre il rango S. Soprannominato «Golia», dopo aver perso contro Jinwoo diventa suo amico e gli consegna l'arma Ira di Kamish. È indicato anche come «vaso» dei Sovrani.",
      en: "Thomas Andre is American and ranked first among the National Level Hunters, those above S-rank. Nicknamed 'Goliath', after losing to Jinwoo he becomes his friend and hands him the weapon Kamish's Wrath. He is also listed as a Rulers' vessel.",
    },
    tags: ['hunter-livello-nazionale', 'stati-uniti'],
  }),
  ch({
    id: 'char-sl-liu-zhigang',
    nationId: 'nation-sl-china',
    name: 'Liu Zhigang',
    nameLocal: '류즈캉',
    importance: 'supporting',
    role: ['hunter', 'national_level_hunter'],
    ninjaRank: 'national',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-thomas-andre'],
    shortDescription: {
      it: "L'Hunter cinese di livello nazionale, secondo della classifica.",
      en: 'The Chinese National Level Hunter, ranked second.',
    },
    longDescription: {
      it: "Liu Zhigang è cinese e secondo tra gli Hunter di livello nazionale. Durante una conferenza internazionale delle gilde stringe un rapporto amichevole con Jinwoo. Nel sistema cinese è classificato come 7 stelle.",
      en: "Liu Zhigang is Chinese and ranked second among the National Level Hunters. At an international guild conference he becomes friendly with Jinwoo. Under China's own system he is classified as seven-star.",
    },
    tags: ['hunter-livello-nazionale', 'cina'],
  }),
  ch({
    id: 'char-sl-christopher-reed',
    nationId: 'nation-sl-united-states',
    name: 'Christopher Reed',
    importance: 'supporting',
    role: ['hunter', 'national_level_hunter'],
    ninjaRank: 'national',
    gender: 'male',
    status: 'deceased',
    referenceStatus: 'needs_verification',
    shortDescription: {
      it: "L'Hunter americano di livello nazionale, terzo della classifica, il primo a morire per mano dei Monarchi.",
      en: 'The American National Level Hunter, ranked third and the first to die at the hands of the Monarchs.',
    },
    longDescription: {
      it: "Christopher Reed è americano e terzo tra gli Hunter di livello nazionale. È uno dei sette «vasi» dei Sovrani e il primo a essere ucciso dai Monarchi.",
      en: "Christopher Reed is American and ranked third among the National Level Hunters. He is one of the seven Rulers' vessels and the first to be killed by the Monarchs.",
    },
    tags: ['hunter-livello-nazionale', 'stati-uniti'],
  }),
  ch({
    id: 'char-sl-siddharth-bachchan',
    name: 'Siddharth Bachchan',
    importance: 'minor',
    role: ['hunter', 'national_level_hunter'],
    ninjaRank: 'national',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-thomas-andre', label: { it: 'Anche lui Hunter di livello nazionale: Andre è il primo della classifica, lui il quarto', en: 'Also a National Level Hunter: Andre is ranked first, he is ranked fourth' } },
      { targetCharacterId: 'char-sl-liu-zhigang', label: { it: 'Anche lui Hunter di livello nazionale: Liu è il secondo della classifica', en: 'Also a National Level Hunter: Liu is ranked second' } },
      { targetCharacterId: 'char-sl-christopher-reed', label: { it: 'Anche lui Hunter di livello nazionale: Reed è il terzo della classifica', en: 'Also a National Level Hunter: Reed is ranked third' } },
    ],
    shortDescription: {
      it: "L'Hunter indiano di livello nazionale, quarto della classifica, che non compare mai di persona nel webtoon.",
      en: 'The Indian National Level Hunter, ranked fourth, who never appears in person in the webtoon.',
    },
    longDescription: {
      it: "Siddharth Bachchan è indiano e quarto tra gli Hunter di livello nazionale; non appare fisicamente nel webtoon.",
      en: "Siddharth Bachchan is Indian and ranked fourth among the National Level Hunters; he never physically appears in the webtoon.",
    },
    tags: ['hunter-livello-nazionale', 'india'],
  }),
  ch({
    id: 'char-sl-hwang-dongsoo',
    nationId: 'nation-sl-south-korea',
    name: 'Hwang Dongsoo',
    nameLocal: '황동수',
    aliases: [{ it: 'Greed', en: 'Greed' }, { it: 'Hwang Dong-soo', en: 'Hwang Dong-soo' }],
    importance: 'major',
    role: ['hunter', 'shadow_soldier'],
    ninjaRank: 's',
    gender: 'male',
    status: 'deceased',
    enemies: ['char-sl-sung-jinwoo', 'char-sl-yoo-jinho'],
    relationships: [
      { targetCharacterId: 'char-sl-hwang-dongsuk', label: { it: 'Fratello maggiore, ucciso da Jinwoo', en: 'Older brother, killed by Jinwoo' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Cerca vendetta per la morte del fratello; viene ucciso da Jinwoo e ne diventa un\'ombra (Greed)', en: "Seeks revenge for his brother's death; is killed by Jinwoo and becomes his shadow (Greed)" } },
    ],
    shortDescription: {
      it: "Hunter di rango S in America che cerca vendetta per il fratello; ucciso da Jinwoo, diventa l'ombra Greed.",
      en: 'An S-rank Hunter in America who seeks revenge for his brother; killed by Jinwoo, he becomes the shadow Greed.',
    },
    longDescription: {
      it: "Dongsoo è un Hunter coreano di rango S attivo in America che vuole vendicare il fratello Hwang Dongsuk, ucciso da Jinwoo dopo un tentativo di assassinare lui e Jinho. Tortura Jinho; Jinwoo lo uccide e ne estrae l'ombra, che prende il nome di Greed.",
      en: "Dongsoo is a Korean S-rank Hunter active in America who wants to avenge his older brother Hwang Dongsuk, killed by Jinwoo after an attempt to murder him and Jinho for loot. He tortures Jinho; Jinwoo kills him and extracts his shadow, which takes the name Greed.",
    },
    tags: ['hunter-rango-s', 'esercito-d-ombre', 'avversario'],
  }),
  ch({
    id: 'char-sl-goto-ryuji',
    nationId: 'nation-sl-japan',
    name: 'Goto Ryuji',
    nameLocal: '고토 류지',
    importance: 'major',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'male',
    status: 'deceased',
    relationships: [
      { targetCharacterId: 'char-sl-hoshino-minoru', label: { it: 'Compagno di gruppo che si salva grazie al suo sacrificio', en: 'Group mate who survives thanks to his sacrifice' } },
      { targetCharacterId: 'char-sl-sugimoto-reiji', label: { it: 'Il suo vice nella gilda Draw Sword, che gli succede', en: 'His vice in the Draw Sword Guild, who succeeds him' } },
      { targetCharacterId: 'char-sl-matsumoto-shigeo', label: { it: "Il presidente dell'Associazione giapponese che manda il suo gruppo a Jeju", en: 'The Japanese Association chairman who sends his group to Jeju' } },
    ],
    shortDescription: {
      it: "Il più forte Hunter giapponese, di rango S, ucciso con un colpo dal Re delle Formiche a Jeju.",
      en: 'The strongest Japanese Hunter, an S-rank, killed in one blow by the Ant King on Jeju.',
    },
    longDescription: {
      it: "Ryuji è considerato il più forte Hunter del Giappone, di rango S, arrogante e spietato. Partecipa alla quarta incursione di Jeju e viene ucciso con un solo colpo dal Re delle Formiche; il suo sacrificio permette a Hoshino Minoru di sopravvivere.",
      en: "Ryuji is regarded as Japan's strongest Hunter, an S-rank, arrogant and callous. He joins the fourth Jeju Island raid and is killed in one blow by the Ant King; his sacrifice lets Hoshino Minoru survive.",
    },
    tags: ['hunter-rango-s', 'giappone'],
  }),
  ch({
    id: 'char-sl-matsumoto-shigeo',
    nationId: 'nation-sl-japan',
    name: 'Matsumoto Shigeo',
    importance: 'supporting',
    role: ['association_chairman'],
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-goto-ryuji', label: { it: 'Manda il suo gruppo a Jeju per rivendicare l\'isola', en: 'Sends his group to Jeju to claim the island' } },
    ],
    shortDescription: {
      it: "Il presidente dell'Associazione Hunter giapponese, manipolatore, che voleva sfruttare la situazione di Jeju.",
      en: 'The chairman of the Japanese Hunters Association, a manipulator who wanted to exploit the Jeju situation.',
    },
    longDescription: {
      it: "Shigeo guida l'Associazione Hunter giapponese ed è descritto come un manipolatore: voleva usare la crisi di Jeju per rivendicare l'isola a favore del Giappone, e mandò il gruppo di Goto a questo scopo.",
      en: "Shigeo heads the Japanese Hunters Association and is described as a manipulator: he wanted to use the Jeju crisis to claim the island for Japan, and sent Goto's group with that aim.",
    },
    tags: ['associazione-hunter', 'giappone'],
  }),
];
