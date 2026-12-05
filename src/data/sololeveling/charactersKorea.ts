import type { Character } from '@/types';
import { ch } from './characterHelpers';

/**
 * Solo Leveling · famiglia Sung, alleati e vertici degli Hunter coreani (webtoon 1-179 + side story).
 *
 * Convenzione dei nomi: ordine coreano (cognome + nome), nome proprio senza trattino come nelle
 * edizioni pubblicate (Tapas, Star Comics, Norma, Delcourt); unica eccezione attestata «Cha Hae-In».
 * Le varianti con trattino di en-wiki stanno negli `aliases`. `nameLocal` = hangul della ko-wiki.
 * Nessuna giapponesizzazione (l'edizione giapponese cambia i nomi: non usata).
 *
 * Qui non ci sono luoghi, gilde, eventi, archi, abilità né famiglia (`family`/`parents`/`spouses`):
 * arrivano nei batch successivi (`docs/world-pipeline/sololeveling.md`). Capitolo/episodio di prima
 * apparizione omesso: nessuna fonte consultata lo dichiara. `ninjaRank` = grado Hunter solo se
 * dichiarato (en-wiki / ko-wiki); chi cambia grado lo descrive in `rank`.
 */
export const slCharactersKorea: Character[] = [
  ch({
    id: 'char-sl-sung-jinwoo',
    nationId: 'nation-sl-south-korea',
    name: 'Sung Jinwoo',
    nameLocal: '성진우',
    aliases: [{ it: 'Sung Jin-woo', en: 'Sung Jin-woo' }],
    importance: 'main',
    role: ['protagonist', 'hunter', 'shadow_monarch'],
    rank: {
      it: 'Hunter di rango E all\'inizio; diventa il Monarca delle Ombre',
      en: 'E-rank Hunter at the start; becomes the Shadow Monarch',
    },
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-cha-hae-in', 'char-sl-yoo-jinho', 'char-sl-igris', 'char-sl-beru', 'char-sl-bellion', 'char-sl-thomas-andre', 'char-sl-liu-zhigang'],
    enemies: ['char-sl-baran', 'char-sl-antares', 'char-sl-hwang-dongsoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinah', label: { it: 'Sorella minore, che protegge', en: 'Younger sister, whom he protects' } },
      { targetCharacterId: 'char-sl-park-kyunghye', label: { it: 'Madre, malata di Sonno Eterno, che guarisce con una pozione', en: 'Mother, ill with Eternal Slumber, whom he cures with a potion' } },
      { targetCharacterId: 'char-sl-cha-hae-in', label: { it: 'Hunter di rango S che salva più volte e che lo sposa nella linea temporale rivista', en: 'S-rank Hunter he saves several times and who marries him in the revised timeline' } },
      { targetCharacterId: 'char-sl-yoo-jinho', label: { it: 'Fratello giurato e vicepresidente della sua gilda', en: 'Sworn brother and vice-chairman of his guild' } },
      { targetCharacterId: 'char-sl-ashborn', label: { it: 'Monarca delle Ombre che lo sceglie come successore', en: 'Shadow Monarch who chooses him as his successor' } },
      { targetCharacterId: 'char-sl-igris', label: { it: 'Cavaliere che lo mette alla prova e poi gli giura fedeltà come ombra', en: 'Knight who tests him and later serves him as a shadow' } },
      { targetCharacterId: 'char-sl-beru', label: { it: 'Ombra estratta dal cadavere del Re delle Formiche', en: "Shadow extracted from the Ant King's corpse" } },
    ],
    shortDescription: {
      it: "Il Hunter più debole della Corea, di rango E, che dopo un Doppio Dungeon quasi fatale viene scelto dal Sistema e cresce fino a diventare il Monarca delle Ombre.",
      en: "Korea's weakest Hunter, an E-rank, who after a nearly fatal Double Dungeon is chosen by the System and grows until he becomes the Shadow Monarch.",
    },
    longDescription: {
      it: "Jinwoo è il protagonista del webtoon. Sopravvive a un raro Doppio Dungeon che stermina quasi tutto il suo gruppo e, subito dopo, il Sistema lo sceglie come unico Giocatore, permettendogli di salire di livello. Da debole di rango E si trasforma in una forza che attira l'attenzione dei Monarchi: affronta il Castello dei Demoni, le incursioni sull'isola di Jeju e la guerra tra Monarchi e Sovrani. Alla fine Ashborn lo designa successore e Jinwoo diventa il nuovo Monarca delle Ombre, capace di estrarre ombre da cui trae il proprio esercito. Nell'epilogo, la linea temporale rivista lo vede al fianco di Cha Hae-In.",
      en: "Jinwoo is the protagonist of the webtoon. He survives a rare Double Dungeon that wipes out most of his party and soon after the System picks him as its only Player, letting him level up. From a weak E-rank he turns into a force that draws the attention of the Monarchs: he takes on the Demon Castle, the Jeju Island raids and the war between Monarchs and Rulers. In the end Ashborn names him successor and Jinwoo becomes the new Shadow Monarch, able to extract shadows to build his own army. In the epilogue, the revised timeline has him at Cha Hae-In's side.",
    },
    tags: ['protagonista', 'sistema', 'monarca-delle-ombre'],
  }),
  ch({
    id: 'char-sl-sung-jinah',
    name: 'Sung Jinah',
    nameLocal: '성진아',
    aliases: [{ it: 'Sung Jin-ah', en: 'Sung Jin-ah' }],
    importance: 'major',
    role: ['civilian'],
    gender: 'female',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-yoo-jinho'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Fratello maggiore', en: 'Older brother' } },
      { targetCharacterId: 'char-sl-park-kyunghye', label: { it: 'Madre', en: 'Mother' } },
      { targetCharacterId: 'char-sl-yoo-jinho', label: { it: 'Lo sposa nell\'epilogo rivisto', en: 'Marries him in the revised epilogue' } },
    ],
    shortDescription: {
      it: 'La sorella minore di Jinwoo, una studentessa liceale senza poteri da Hunter.',
      en: "Jinwoo's younger sister, a high-school student with no Hunter powers.",
    },
    longDescription: {
      it: "Jinah è una civile: è una studentessa liceale e non ha poteri da Hunter. Nella linea temporale rivista dell'epilogo sposa Yoo Jinho, che ha una cotta per lei.",
      en: "Jinah is a civilian: a high-school student with no Hunter powers. In the revised timeline of the epilogue she marries Yoo Jinho, who has a crush on her.",
    },
    tags: ['famiglia-sung'],
  }),
  ch({
    id: 'char-sl-park-kyunghye',
    name: 'Park Kyunghye',
    nameLocal: '박경혜',
    aliases: [{ it: 'Park Kyung-hye', en: 'Park Kyung-hye' }],
    importance: 'supporting',
    role: ['civilian'],
    gender: 'female',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-sung-jinah'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Figlio, che la guarisce', en: 'Son, who cures her' } },
      { targetCharacterId: 'char-sl-sung-jinah', label: { it: 'Figlia', en: 'Daughter' } },
    ],
    shortDescription: {
      it: 'La madre di Jinwoo e Jinah, colpita da una malattia chiamata Sonno Eterno.',
      en: 'The mother of Jinwoo and Jinah, struck by an illness called Eternal Slumber.',
    },
    longDescription: {
      it: "Kyunghye è la madre dei fratelli Sung. È colpita dal Sonno Eterno: Jinwoo, grazie ai poteri ottenuti dal Sistema, prepara una pozione che la guarisce. Non è un'Hunter.",
      en: "Kyunghye is the mother of the Sung siblings. She suffers from Eternal Slumber: Jinwoo, thanks to the powers he gains from the System, crafts a potion that cures her. She is not a Hunter.",
    },
    tags: ['famiglia-sung'],
  }),
  ch({
    id: 'char-sl-sung-ilhwan',
    name: 'Sung Ilhwan',
    nameLocal: '성일환',
    aliases: [{ it: 'Sung Il-hwan', en: 'Sung Il-hwan' }],
    importance: 'major',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'male',
    status: 'varies_by_era',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Figlio, tra le cui braccia muore prima della linea temporale rivista', en: 'Son, in whose arms he dies before the revised timeline' } },
    ],
    shortDescription: {
      it: "Il padre di Jinwoo, Hunter di rango S scomparso in un dungeon una decina d'anni prima della storia.",
      en: "Jinwoo's father, an S-rank Hunter who vanished in a dungeon about ten years before the story begins.",
    },
    longDescription: {
      it: "Ilhwan era un Hunter di rango S ed è scomparso in un dungeon circa dieci anni prima degli eventi principali, lasciando la famiglia. È uno dei «vasi» dei Sovrani; muore tra le braccia del figlio e viene riportato in vita dalla nuova linea temporale creata alla fine. Chiede poi ai Sovrani di cancellargli i ricordi per non gravare sui familiari. Lo stato (vivo/morto) dipende dalla linea temporale.",
      en: "Ilhwan was an S-rank Hunter and vanished in a dungeon roughly ten years before the main events, leaving his family behind. He is one of the Rulers' vessels; he dies in his son's arms and is brought back by the new timeline created at the end. He then asks the Rulers to erase his memories so he will not burden his family. His status depends on the timeline.",
    },
    tags: ['famiglia-sung'],
  }),
  ch({
    id: 'char-sl-cha-hae-in',
    nationId: 'nation-sl-south-korea',
    name: 'Cha Hae-In',
    nameLocal: '차해인',
    aliases: [{ it: 'Cha Haein', en: 'Cha Haein' }],
    importance: 'main',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'female',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-yoo-jinho'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Si innamora di lui dopo che l\'ha salvata; lo sposa nella linea temporale rivista', en: 'Falls for him after he saves her; marries him in the revised timeline' } },
      { targetCharacterId: 'char-sl-choi-jongin', label: { it: 'Vicecapo della Gilda degli Hunter, di cui lui è capogilda', en: 'Vice master of the Hunters Guild, of which he is guild master' } },
    ],
    shortDescription: {
      it: "La spadaccina di rango S, l'unica donna di rango S della Corea, che si lega a Jinwoo.",
      en: 'The S-rank swordswoman, the only female S-rank in Korea, who grows close to Jinwoo.',
    },
    longDescription: {
      it: "Haein è una Hunter di rango S che combatte con la spada ed è l'unica donna di quel grado in Corea. Jinwoo la salva più volte, e lei sviluppa dei sentimenti per lui; resta incapacitata dal Re delle Formiche durante le incursioni di Jeju, che Jinwoo poi uccide. Nell'epilogo la linea temporale rivista li vede sposati.",
      en: "Haein is an S-rank Hunter who fights with a sword and the only woman of that rank in Korea. Jinwoo saves her several times, and she develops feelings for him; she is incapacitated by the Ant King during the Jeju Island raids, and Jinwoo then kills it. In the epilogue the revised timeline sees them married.",
    },
    tags: ['hunter-rango-s', 'spadaccina'],
  }),
  ch({
    id: 'char-sl-yoo-jinho',
    name: 'Yoo Jinho',
    nameLocal: '유진호',
    aliases: [{ it: 'Yoo Jin-ho', en: 'Yoo Jin-ho' }],
    importance: 'major',
    role: ['hunter'],
    ninjaRank: 'd',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-cha-hae-in'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Fratello giurato; diventa vicepresidente della sua gilda', en: 'Sworn brother; becomes vice-chairman of his guild' } },
      { targetCharacterId: 'char-sl-sung-jinah', label: { it: 'Ha una cotta per lei e la sposa nell\'epilogo rivisto', en: 'Has a crush on her and marries her in the revised epilogue' } },
    ],
    shortDescription: {
      it: "Hunter di rango D, figlio di una famiglia facoltosa, fratello giurato di Jinwoo e vicepresidente della sua gilda.",
      en: "A D-rank Hunter from a wealthy family, Jinwoo's sworn brother and vice-chairman of his guild.",
    },
    longDescription: {
      it: "Jinho è un Hunter di rango D, figlio del presidente di una grande impresa edile, e si lega a Jinwoo come fratello giurato; è vicepresidente della gilda di Jinwoo e ha una cotta per Jinah. Tra i tratti ricorrenti dei suoi episodi c'è l'armatura vistosa; è anche in rotta con il fratello biologico.",
      en: "Jinho is a D-rank Hunter, the son of the chairman of a large construction firm, and bonds with Jinwoo as a sworn brother; he serves as vice-chairman of Jinwoo's guild and has a crush on Jinah. A running gag is his flashy armor; he is also estranged from his biological brother.",
    },
    tags: ['alleato', 'fratello-giurato'],
  }),
  ch({
    id: 'char-sl-lee-joohee',
    name: 'Lee Joohee',
    nameLocal: '이주희',
    aliases: [{ it: 'Lee Joo-hee', en: 'Lee Joo-hee' }],
    importance: 'supporting',
    role: ['hunter'],
    ninjaRank: 'b',
    gender: 'female',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-song-chiyul'],
    shortDescription: {
      it: 'Hunter guaritrice di rango B, tra i sopravvissuti del Doppio Dungeon e prima amica di Jinwoo.',
      en: "A B-rank healer Hunter, one of the Double Dungeon survivors and an early friend of Jinwoo's.",
    },
    longDescription: {
      it: "Joohee è una Hunter guaritrice di rango B che conosce Jinwoo nelle prime fasi della storia. Sopravvive al Doppio Dungeon, ma il trauma di quell'esperienza la porta a lasciare il lavoro di Hunter.",
      en: 'Joohee is a B-rank healer Hunter who gets to know Jinwoo early in the story. She survives the Double Dungeon, but the trauma of that experience leads her to retire from hunting.',
    },
    tags: ['sopravvissuto-doppio-dungeon', 'guaritrice'],
  }),
  ch({
    id: 'char-sl-song-chiyul',
    name: 'Song Chiyul',
    aliases: [{ it: 'Song Chi-yul', en: 'Song Chi-yul' }],
    importance: 'supporting',
    role: ['hunter'],
    ninjaRank: 'c',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-lee-joohee'],
    shortDescription: {
      it: 'Hunter di rango C e maestro di kumdo, sopravvissuto al Doppio Dungeon.',
      en: 'A C-rank Hunter and kumdo teacher who survived the Double Dungeon.',
    },
    longDescription: {
      it: "Chiyul è un Hunter di rango C che insegna kumdo, l'arte della spada coreana, ed è uno dei sopravvissuti al Doppio Dungeon insieme a Jinwoo.",
      en: "Chiyul is a C-rank Hunter who teaches kumdo, the Korean sword art, and one of the survivors of the Double Dungeon together with Jinwoo.",
    },
    tags: ['sopravvissuto-doppio-dungeon'],
  }),
  ch({
    id: 'char-sl-woo-jinchul',
    nationId: 'nation-sl-south-korea',
    name: 'Woo Jinchul',
    nameLocal: '우진철',
    aliases: [{ it: 'Woo Jin-chul', en: 'Woo Jin-chul' }],
    importance: 'major',
    role: ['hunter', 'association_chairman'],
    ninjaRank: 'a',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo', 'char-sl-go-gunhee'],
    relationships: [
      { targetCharacterId: 'char-sl-go-gunhee', label: { it: 'Predecessore alla guida dell\'Associazione Hunter coreana', en: 'Predecessor as head of the Korean Hunters Association' } },
    ],
    shortDescription: {
      it: "Hunter di rango A che succede a Go Gunhee alla guida dell'Associazione Hunter coreana.",
      en: 'An A-rank Hunter who succeeds Go Gunhee at the head of the Korean Hunters Association.',
    },
    longDescription: {
      it: "Jinchul è un Hunter di rango A, vicino al rango S. Dopo Go Gunhee diventa presidente dell'Associazione Hunter coreana ed è il primo essere umano a scoprire la guerra tra Monarchi e Sovrani.",
      en: "Jinchul is an A-rank Hunter, close to S-rank. After Go Gunhee he becomes chairman of the Korean Hunters Association, and he is the first human to learn of the war between Monarchs and Rulers.",
    },
    tags: ['associazione-hunter'],
  }),
  ch({
    id: 'char-sl-go-gunhee',
    nationId: 'nation-sl-south-korea',
    name: 'Go Gunhee',
    nameLocal: '고건희',
    aliases: [{ it: 'Go Gun-hee', en: 'Go Gun-hee' }],
    importance: 'major',
    role: ['hunter', 'association_chairman'],
    ninjaRank: 's',
    gender: 'male',
    status: 'deceased',
    allies: ['char-sl-sung-jinwoo', 'char-sl-woo-jinchul'],
    relationships: [
      { targetCharacterId: 'char-sl-woo-jinchul', label: { it: 'Gli succede alla presidenza dell\'Associazione', en: 'Succeeded by him as Association chairman' } },
    ],
    shortDescription: {
      it: "Presidente dell'Associazione Hunter coreana e Hunter di rango S tra i più forti del paese.",
      en: 'Chairman of the Korean Hunters Association and one of the strongest S-rank Hunters in the country.',
    },
    longDescription: {
      it: "Gunhee guida l'Associazione Hunter coreana ed è considerato tra i migliori Hunter di rango S. È anche un «vaso» dei Sovrani e muore combattendo contro i Monarchi; gli succede Woo Jinchul.",
      en: "Gunhee heads the Korean Hunters Association and is counted among the best S-rank Hunters. He is also a Rulers' vessel and dies fighting the Monarchs; Woo Jinchul succeeds him.",
    },
    tags: ['associazione-hunter', 'hunter-rango-s'],
  }),
  ch({
    id: 'char-sl-baek-yoonho',
    name: 'Baek Yoonho',
    nameLocal: '백윤호',
    aliases: [{ it: 'Baek Yoon-ho', en: 'Baek Yoon-ho' }],
    importance: 'major',
    role: ['hunter', 'guild_master'],
    ninjaRank: 's',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Il primo Hunter di rango S a capire che Jinwoo può crescere', en: 'The first S-rank to realise that Jinwoo can grow' } },
      { targetCharacterId: 'char-sl-iron', label: { it: 'Kim Chul, tank della sua gilda, poi ombra di Jinwoo', en: 'Kim Chul, a tank of his guild, later Jinwoo\'s shadow' } },
      { targetCharacterId: 'char-sl-choi-jongin', label: { it: 'Anche lui capogilda: le due gilde sono tra le più forti della Corea', en: 'A guild master like him: the two guilds are among the strongest in Korea' } },
    ],
    shortDescription: {
      it: 'Hunter di rango S, capogilda della Gilda della Tigre Bianca e specialista della magia di trasformazione.',
      en: 'An S-rank Hunter, guild master of the White Tiger Guild and a transformation-magic specialist.',
    },
    longDescription: {
      it: "Yoonho guida la Gilda della Tigre Bianca ed è un Hunter di rango S che usa la magia di trasformazione. È il primo Hunter di rango S a rendersi conto della capacità di crescita di Jinwoo.",
      en: "Yoonho leads the White Tiger Guild and is an S-rank Hunter who uses transformation magic. He is the first S-rank to notice Jinwoo's ability to grow.",
    },
    tags: ['capogilda', 'hunter-rango-s'],
  }),
  ch({
    id: 'char-sl-choi-jongin',
    name: 'Choi Jongin',
    nameLocal: '최종인',
    aliases: [{ it: 'Choi Jong-in', en: 'Choi Jong-in' }],
    importance: 'major',
    role: ['hunter', 'guild_master'],
    ninjaRank: 's',
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-baek-yoonho'],
    relationships: [
      { targetCharacterId: 'char-sl-cha-hae-in', label: { it: 'Capogilda di cui lei è vicecapo', en: 'Guild master whose vice master she is' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Jinwoo si unisce a una squadra della sua gilda per un Gate di rango A', en: 'Jinwoo joins a team of his guild for an A-rank Gate' } },
    ],
    shortDescription: {
      it: 'Hunter di rango S, capogilda della Gilda degli Hunter e maestro della magia del fuoco.',
      en: 'An S-rank Hunter, guild master of the Hunters Guild and a fire-magic user.',
    },
    longDescription: {
      it: "Jongin è un Hunter di rango S di tipo mago, che usa soprattutto la magia del fuoco, e guida la Gilda degli Hunter, di cui Cha Hae-In è vicecapo. Jinwoo lo conosce quando entra in una squadra della sua gilda per ripulire un Gate di rango A, dove il boss Kargalgan mette quasi in rotta la Strike Team B.",
      en: "Jongin is an S-rank mage-type Hunter who mostly uses fire magic, and he leads the Hunters Guild, of which Cha Hae-In is the vice master. Jinwoo meets him when he joins a team of his guild to clear an A-rank Gate, where the boss Kargalgan nearly routs Strike Team B.",
    },
    tags: ['capogilda', 'hunter-rango-s'],
  }),
];
