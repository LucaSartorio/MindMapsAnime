import type { Character } from '@/types';
import { ch } from './characterHelpers';

/**
 * Solo Leveling · personaggi secondari (batch 10, parte A): capigilda e Hunter con un ruolo in eventi o fazioni già
 * presenti, i parenti utili all'albero genealogico (Yoo Myunghan), i Monarchi Tarnak e Yogumunt, il boss Kargalgan,
 * Kamish e Esil Radiru, più Sung Suho, protagonista del seguito.
 *
 * Fonti: en-wiki «Solo Leveling» (elenco dei personaggi: gradi, specialità, destini, hangul), Beebom (Kamish),
 * riepiloghi di episodi per Kargalgan, Son Kihoon ed Esil (nome dell'ombra, ruolo nella squadra, piano del Castello).
 * Un dato a fonte singola è `needs_verification`. Convenzione dei nomi come nel resto del mondo: ordine coreano,
 * nome proprio senza trattino; ordine giapponese (cognome per primo) come Goto Ryuji; le varianti con trattino
 * stanno negli `aliases`.
 *
 * Ragnarok: «Solo Leveling: Ragnarok» è il seguito ufficiale di altri autori (Daul, JIN, Brix), fuori dal perimetro
 * del webtoon: Sung Suho è `canonStatus: 'uncertain'` e non ha mai `mangaChapters` (numerazione separata). La
 * parentela con Jinwoo e Cha Hae-In sta solo nelle `relationships` (come i matrimoni della linea temporale rivista),
 * non nell'albero genealogico, che mostrerebbe un figlio del webtoon.
 * Non modellati: Lim Taegyu e Ma Dongwook (capigilda di Fiend e Fame, nessuna fazione né evento), Yoo Soohyun (nessuna
 * fonte attendibile), Kim Chul (è la pagina di Iron), Re delle Formiche (è la pagina di Beru), altri Hunter giapponesi
 * e le squadre d'assalto minori.
 */
export const slCharactersSecondary: Character[] = [
  /* ============================== GILDE E HUNTER COREANI ============================== */
  ch({
    id: 'char-sl-park-jongsoo',
    nationId: 'nation-sl-south-korea',
    name: 'Park Jongsoo',
    nameLocal: '박종수',
    aliases: [{ it: 'Park Jong-soo', en: 'Park Jong-soo' }],
    importance: 'minor',
    role: ['guild_master', 'hunter'],
    ninjaRank: 'a',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'La sua gilda gli affida la bonifica di un Gate di rango A: è il lavoro da cui parte la gilda Ahjin', en: 'His guild hires him to clear an A-rank Gate, the job that gets the Ahjin Guild started' } },
    ],
    shortDescription: {
      it: 'Capogilda della Gilda dei Cavalieri, tank coreano di rango A.',
      en: 'Guild master of the Knights Guild, a Korean A-rank tank.',
    },
    longDescription: {
      it: "Park Jongsoo è un Hunter coreano di rango A, della classe dei tank, e guida la Gilda dei Cavalieri, formata solo da Hunter di rango A. È la controparte del primo incarico di Jinwoo nella nascente gilda Ahjin: la sua gilda gli paga la bonifica di un Gate di rango A.",
      en: "Park Jongsoo is a Korean A-rank Hunter of the tank class and leads the Knights Guild, which is made up only of A-rank Hunters. He is the counterpart of Jinwoo's first job for the budding Ahjin Guild: his guild pays him to clear an A-rank Gate.",
    },
    tags: ['hunter-rango-a', 'gilda', 'tank'],
  }),
  ch({
    id: 'char-sl-kang-taeshik',
    nationId: 'nation-sl-south-korea',
    name: 'Kang Taeshik',
    nameLocal: '강태식',
    aliases: [{ it: 'Kang Tae-shik', en: 'Kang Tae-shik' }],
    importance: 'supporting',
    role: ['hunter', 'antagonist'],
    ninjaRank: 'b',
    gender: 'male',
    status: 'deceased',
    enemies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Tenta di eliminarlo per nascondere i propri crimini e muore per mano sua', en: 'Tries to eliminate him to hide his own crimes and dies at his hands' } },
      { targetCharacterId: 'char-sl-woo-jinchul', label: { it: 'Collega nella squadra di sorveglianza dell\'Associazione, dove Woo è ispettore capo', en: "Colleague on the Association's surveillance team, where Woo is chief inspector" } },
    ],
    shortDescription: {
      it: "Ispettore di rango B della squadra di sorveglianza dell'Associazione, in segreto un sicario: muore nel duello con Jinwoo.",
      en: "A B-rank inspector of the Association's surveillance team and secretly a hitman: he dies in his duel with Jinwoo.",
    },
    longDescription: {
      it: "Kang Taeshik è un Hunter di rango B e ispettore della squadra di sorveglianza dell'Associazione Hunter coreana; in segreto è un sicario che approfitta dell'assenza di legge dentro i Gate. Accompagna un gruppo di detenuti in libertà vigilata nel Gate dell'ultima incursione, li uccide e aggredisce chi è con loro per coprire i propri crimini, ma Jinwoo lo affronta e lo uccide.",
      en: "Kang Taeshik is a B-rank Hunter and an inspector on the Korean Hunters Association's surveillance team; in secret he is a hitman who exploits the lawlessness inside Gates. He escorts a party of prisoners on probation into the Gate of the last raid, kills them and attacks everyone with them to cover his crimes, but Jinwoo faces him and kills him.",
    },
    tags: ['hunter-rango-b', 'associazione-hunter', 'avversario'],
  }),
  ch({
    id: 'char-sl-hwang-dongsuk',
    name: 'Hwang Dongsuk',
    nameLocal: '황동석',
    aliases: [{ it: 'Hwang Dong-suk', en: 'Hwang Dong-suk' }],
    importance: 'minor',
    role: ['hunter', 'antagonist'],
    ninjaRank: 'c',
    gender: 'male',
    status: 'deceased',
    enemies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-hwang-dongsoo', label: { it: 'Fratello minore, che giura vendetta dopo la sua morte', en: 'Younger brother, who swears revenge after his death' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Tenta di ucciderlo in un dungeon per non pagare la sua parte di bottino e muore per mano sua', en: 'Tries to kill him in a dungeon to avoid paying his share of the loot and dies at his hands' } },
      { targetCharacterId: 'char-sl-yoo-jinho', label: { it: 'Tenta di uccidere anche lui nello stesso dungeon', en: 'Tries to kill him too in the same dungeon' } },
    ],
    shortDescription: {
      it: 'Tank coreano di rango C e fratello maggiore di Hwang Dongsoo: tradisce Jinwoo e Jinho in un dungeon e viene ucciso.',
      en: "A Korean C-rank tank and Hwang Dongsoo's older brother: he betrays Jinwoo and Jinho in a dungeon and is killed.",
    },
    longDescription: {
      it: "Dongsuk è un Hunter di rango C della classe dei tank. Durante una spedizione in un dungeon prova a uccidere Jinwoo e Jinho per non dividere con loro il bottino; Jinwoo ha la meglio e lo uccide. Quella morte fa nascere la vendetta del fratello minore Hwang Dongsoo, Hunter di rango S attivo in America.",
      en: "Dongsuk is a C-rank Hunter of the tank class. During a dungeon expedition he tries to kill Jinwoo and Jinho to avoid sharing the loot with them; Jinwoo gets the better of him and kills him. His death sets off the revenge of his younger brother Hwang Dongsoo, an S-rank Hunter based in America.",
    },
    tags: ['hunter-rango-c', 'tank', 'avversario'],
  }),
  ch({
    id: 'char-sl-yoo-myunghan',
    name: 'Yoo Myunghan',
    nameLocal: '유명한',
    importance: 'supporting',
    role: ['civilian'],
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-yoo-jinho', label: { it: 'Figlio: severo ma affettuoso, vuole costruire una gilda per la famiglia', en: 'Son: strict but caring, he wants to build a guild for the family' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Cade in un sonno senza risveglio e Jinwoo lo guarisce con l\'Acqua Santa della Vita', en: 'Falls into a sleep he cannot wake from and Jinwoo cures him with the Holy Water of Life' } },
    ],
    shortDescription: {
      it: 'Padre di Yoo Jinho e presidente della Yoojin Construction, severo ma premuroso.',
      en: "Yoo Jinho's father and the chairman of Yoojin Construction, strict but caring.",
    },
    longDescription: {
      it: "Yoo Myunghan è il padre di Jinho e presidente di una grande impresa edile, la Yoojin Construction. È un uomo severo ma attento al figlio e vorrebbe costruire una gilda di Hunter per la famiglia. Più avanti cade in un sonno senza risveglio e Jinwoo lo guarisce con una dose di Acqua Santa della Vita.",
      en: "Yoo Myunghan is Jinho's father and the chairman of a large construction company, Yoojin Construction. He is a strict man who cares about his son and wants to build a Hunter guild for the family. Later he falls into a sleep he cannot wake from and Jinwoo cures him with a dose of Holy Water of Life.",
    },
    tags: ['famiglia-yoo', 'civile'],
  }),
  ch({
    id: 'char-sl-min-byunggu',
    nationId: 'nation-sl-south-korea',
    name: 'Min Byunggu',
    nameLocal: '민병규',
    aliases: [{ it: 'Min Byung-gyu', en: 'Min Byung-gyu' }, { it: 'Min Byung-gu', en: 'Min Byung-gu' }],
    importance: 'minor',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'male',
    status: 'deceased',
    allies: ['char-sl-baek-yoonho', 'char-sl-lee-eunseok'],
    relationships: [
      { targetCharacterId: 'char-sl-baek-yoonho', label: { it: 'Vecchio amico', en: 'Old friend' } },
      { targetCharacterId: 'char-sl-lee-eunseok', label: { it: 'Vecchio amico e compagno di incursione a Jeju', en: 'Old friend and fellow Jeju raider' } },
    ],
    shortDescription: {
      it: 'Hunter coreano di rango S specializzato nella magia curativa, ucciso dal Re delle Formiche a Jeju.',
      en: 'A Korean S-rank Hunter specialised in healing magic, killed by the Ant King on Jeju.',
    },
    longDescription: {
      it: "Byunggu è un Hunter coreano di rango S, specializzato nella magia curativa, vecchio amico di Baek Yoonho e di Lee Eunseok. Muore nella quarta incursione di Jeju, quando il Re delle Formiche stermina diversi Hunter di alto rango.",
      en: "Byunggu is a Korean S-rank Hunter specialised in healing magic, an old friend of Baek Yoonho and Lee Eunseok. He dies in the fourth Jeju raid, when the Ant King slaughters several high-ranking Hunters.",
    },
    tags: ['hunter-rango-s', 'jeju', 'magia-curativa'],
  }),
  ch({
    id: 'char-sl-lee-eunseok',
    nationId: 'nation-sl-south-korea',
    name: 'Lee Eunseok',
    nameLocal: '이은석',
    importance: 'minor',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'male',
    status: 'deceased',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-baek-yoonho', 'char-sl-min-byunggu'],
    relationships: [
      { targetCharacterId: 'char-sl-baek-yoonho', label: { it: 'Vecchio amico', en: 'Old friend' } },
      { targetCharacterId: 'char-sl-min-byunggu', label: { it: 'Vecchio amico', en: 'Old friend' } },
    ],
    shortDescription: {
      it: 'Hunter coreano di rango S specializzato nella magia del fulmine, caduto nella terza incursione di Jeju.',
      en: 'A Korean S-rank Hunter specialised in lightning magic, who falls in the third Jeju raid.',
    },
    longDescription: {
      it: "Eunseok è un Hunter coreano di rango S, specializzato nella magia del fulmine, vecchio amico di Baek Yoonho e di Min Byunggu. Muore nella terza incursione congiunta su Jeju.",
      en: "Eunseok is a Korean S-rank Hunter specialised in lightning magic, an old friend of Baek Yoonho and Min Byunggu. He dies in the third joint raid on Jeju.",
    },
    tags: ['hunter-rango-s', 'jeju', 'magia-del-fulmine'],
  }),
  ch({
    id: 'char-sl-ahn-sangmin',
    nationId: 'nation-sl-south-korea',
    name: 'Ahn Sangmin',
    nameLocal: '안상민',
    importance: 'minor',
    role: ['supporting'],
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Cerca di reclutarlo nella Gilda della Tigre Bianca', en: 'Tries to recruit him into the White Tiger Guild' } },
      { targetCharacterId: 'char-sl-baek-yoonho', label: { it: 'Lavora per lui, capogilda della Tigre Bianca', en: 'Works for him, the White Tiger guild master' } },
    ],
    shortDescription: {
      it: 'Capo del secondo reparto di gestione della Gilda della Tigre Bianca, incaricato di reclutare Jinwoo.',
      en: "Chief of the White Tiger Guild's 2nd Division Management Department, who tries to recruit Jinwoo.",
    },
    longDescription: {
      it: "Sangmin dirige il secondo reparto di gestione della Gilda della Tigre Bianca. Dopo che Jinwoo ha mostrato la sua forza, è lui a cercare di portarlo nella gilda di Baek Yoonho.",
      en: "Sangmin heads the 2nd Division Management Department of the White Tiger Guild. After Jinwoo has shown his strength, he is the one who tries to bring him into Baek Yoonho's guild.",
    },
    tags: ['gilda', 'tigre-bianca'],
  }),
  ch({
    id: 'char-sl-son-kihoon',
    nationId: 'nation-sl-south-korea',
    name: 'Son Kihoon',
    nameLocal: '손기훈',
    importance: 'minor',
    role: ['hunter'],
    ninjaRank: 'a',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-choi-jongin'],
    relationships: [
      { targetCharacterId: 'char-sl-choi-jongin', label: { it: 'Capogilda della Gilda degli Hunter, a cui risponde', en: 'Guild master of the Hunters Guild, to whom he answers' } },
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Guida la squadra con cui Jinwoo entra nel Gate di rango A', en: 'Leads the team Jinwoo joins to enter the A-rank Gate' } },
    ],
    shortDescription: {
      it: "Tank coreano di rango A che guida la Squadra d'assalto B della Gilda degli Hunter.",
      en: "A Korean A-rank tank who leads Strike Team B of the Hunters Guild.",
    },
    longDescription: {
      it: "Kihoon è un Hunter di rango A della classe dei tank e capo della Squadra d'assalto B della Gilda degli Hunter. È alla testa del gruppo con cui Jinwoo entra nel Gate di rango A che si trasforma in un Red Gate.",
      en: "Kihoon is an A-rank Hunter of the tank class and the leader of Strike Team B of the Hunters Guild. He is at the head of the group with which Jinwoo enters the A-rank Gate that turns into a Red Gate.",
    },
    tags: ['hunter-rango-a', 'gilda', 'tank'],
  }),

  /* ============================== GIAPPONE E GERMANIA ============================== */
  ch({
    id: 'char-sl-sugimoto-reiji',
    nationId: 'nation-sl-japan',
    name: 'Sugimoto Reiji',
    aliases: [{ it: 'Reiji Sugimoto', en: 'Reiji Sugimoto' }],
    importance: 'minor',
    role: ['hunter', 'guild_master'],
    ninjaRank: 's',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-goto-ryuji', label: { it: 'Vice capogilda sotto di lui, poi suo successore dopo la sua morte', en: 'Vice guild master under him, then his successor after his death' } },
    ],
    shortDescription: {
      it: 'Hunter giapponese di rango S, vice capogilda della Draw Sword e successore di Goto.',
      en: "A Japanese S-rank Hunter, vice guild master of the Draw Sword Guild and Goto's successor.",
    },
    longDescription: {
      it: "Reiji è un Hunter giapponese di rango S, vice capogilda sotto Goto Ryuji. Dopo la morte di Goto nella quarta incursione di Jeju gli succede alla guida della gilda Draw Sword.",
      en: "Reiji is a Japanese S-rank Hunter, vice guild master under Goto Ryuji. After Goto's death in the fourth Jeju raid he succeeds him at the head of the Draw Sword Guild.",
    },
    tags: ['hunter-rango-s', 'giappone', 'gilda'],
  }),
  ch({
    id: 'char-sl-hoshino-minoru',
    nationId: 'nation-sl-japan',
    name: 'Hoshino Minoru',
    aliases: [{ it: 'Minoru Hoshino', en: 'Minoru Hoshino' }],
    importance: 'minor',
    role: ['hunter'],
    ninjaRank: 's',
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    arcIds: ['arc-sl-jeju-island'],
    locationIds: ['loc-sl-jeju'],
    relationships: [
      { targetCharacterId: 'char-sl-goto-ryuji', label: { it: 'Compagno di gruppo: sopravvive al Re delle Formiche grazie a Goto', en: 'Group mate: survives the Ant King thanks to Goto' } },
    ],
    shortDescription: {
      it: 'Hunter giapponese di rango S, l\'unico a sopravvivere all\'incontro con il Re delle Formiche.',
      en: 'A Japanese S-rank Hunter, the only one to survive meeting the Ant King.',
    },
    longDescription: {
      it: "Minoru è un Hunter giapponese di rango S nel gruppo di Goto Ryuji, insieme a Ishida Mari. Nella quarta incursione a Jeju è l'unico a sopravvivere all'incontro con il Re delle Formiche, grazie a Goto, che invece muore.",
      en: "Minoru is a Japanese S-rank Hunter in Goto Ryuji's group, together with Ishida Mari. In the fourth Jeju raid he is the only one to survive meeting the Ant King, thanks to Goto, who dies there.",
    },
    tags: ['hunter-rango-s', 'giappone', 'jeju'],
  }),
  ch({
    id: 'char-sl-lennart-niermann',
    name: 'Lennart Niermann',
    nameLocal: '레나트 니어만',
    importance: 'minor',
    role: ['hunter'],
    rank: { it: 'Il più forte Hunter tedesco, dodicesimo al mondo', en: 'The strongest German Hunter, ranked 12th in the world' },
    gender: 'male',
    status: 'alive',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-thomas-andre'],
    relationships: [
      { targetCharacterId: 'char-sl-thomas-andre', label: { it: 'Si offre come esca per salvarlo dai Monarchi', en: 'Offers himself as bait to save him from the Monarchs' } },
    ],
    shortDescription: {
      it: 'Il più forte Hunter della Germania, dodicesimo al mondo, dal forte senso del dovere.',
      en: "Germany's strongest Hunter, ranked 12th in the world, with a strong sense of duty.",
    },
    longDescription: {
      it: "Lennart Niermann è il più forte Hunter tedesco e il dodicesimo al mondo. Nonostante il primato in patria non è arrogante, ma ha un forte senso del dovere: è pronto a farsi da esca per salvare Thomas Andre dai Monarchi.",
      en: "Lennart Niermann is the strongest German Hunter and ranks 12th in the world. Despite topping his home country he is not arrogant, and he has a strong sense of duty: he is ready to act as bait to save Thomas Andre from the Monarchs.",
    },
    tags: ['hunter', 'germania'],
  }),

  /* ============================== MONARCHI, BOSS E CREATURE ============================== */
  ch({
    id: 'char-sl-tarnak',
    name: 'Tarnak',
    nameLocal: '타르나크',
    aliases: [{ it: 'Re degli Umanoidi Mostruosi', en: 'King of Monstrous Humanoids' }, { it: 'Monarca del Corpo di Ferro', en: 'Monarch of the Iron Body' }],
    importance: 'minor',
    role: ['monarch'],
    gender: 'male',
    status: 'unknown',
    allies: ['char-sl-rakan', 'char-sl-querehsha'],
    relationships: [
      { targetCharacterId: 'char-sl-rakan', label: { it: 'Si allea con lui durante la crisi giapponese', en: 'Teams up with him during the Japan crisis' } },
      { targetCharacterId: 'char-sl-querehsha', label: { it: 'Si allea con lei durante la crisi giapponese', en: 'Teams up with her during the Japan crisis' } },
    ],
    shortDescription: {
      it: 'Il Re degli Umanoidi Mostruosi e Monarca del Corpo di Ferro, alleato di Rakan e Querehsha.',
      en: 'The King of Monstrous Humanoids and Monarch of the Iron Body, an ally of Rakan and Querehsha.',
    },
    longDescription: {
      it: "Tarnak è uno dei Monarchi originali, il Re degli Umanoidi Mostruosi e Monarca del Corpo di Ferro. Durante la crisi giapponese unisce le forze con Rakan e Querehsha contro Jinwoo; nella battaglia finale invade il mondo degli uomini con Yogumunt ed è sconfitto dall'esercito d'ombre di Jinwoo.",
      en: "Tarnak is one of the original Monarchs, the King of Monstrous Humanoids and Monarch of the Iron Body. During the Japan crisis he joins forces with Rakan and Querehsha against Jinwoo; in the final battle he invades the human world with Yogumunt and is beaten by Jinwoo's shadow army.",
    },
    tags: ['monarca', 'monarchi'],
  }),
  ch({
    id: 'char-sl-yogumunt',
    name: 'Yogumunt',
    nameLocal: '요그문트',
    aliases: [{ it: 'Re degli Spettri Demoniaci', en: 'King of Demonic Spectres' }, { it: 'Monarca della Trasfigurazione', en: 'Monarch of Transfiguration' }],
    importance: 'minor',
    role: ['monarch'],
    gender: 'male',
    status: 'unknown',
    shortDescription: {
      it: 'Il Re degli Spettri Demoniaci e Monarca della Trasfigurazione, uno degli otto Monarchi originali.',
      en: 'The King of Demonic Spectres and Monarch of Transfiguration, one of the eight original Monarchs.',
    },
    longDescription: {
      it: "Yogumunt è il Re degli Spettri Demoniaci e il Monarca della Trasfigurazione, uno degli otto Monarchi originali in guerra con i Sovrani. Nella battaglia finale affianca Antares e Tarnak nell'invasione del mondo degli uomini e vi muore.",
      en: "Yogumunt is the King of Demonic Spectres and the Monarch of Transfiguration, one of the eight original Monarchs at war with the Rulers. In the final battle he stands with Antares and Tarnak in the invasion of the human world and dies there.",
    },
    tags: ['monarca', 'monarchi'],
  }),
  ch({
    id: 'char-sl-kargalgan',
    name: 'Kargalgan',
    aliases: [{ it: 'Fang', en: 'Fang' }, { it: 'Tusk', en: 'Tusk' }],
    importance: 'supporting',
    role: ['antagonist', 'shadow_soldier'],
    gender: 'male',
    status: 'deceased',
    enemies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Boss del Gate che Jinwoo uccide; ne estrae l\'ombra', en: 'Gate boss whom Jinwoo kills, then extracts as a shadow' } },
      { targetCharacterId: 'char-sl-choi-jongin', label: { it: 'Mette quasi in rotta la squadra d\'assalto della Gilda degli Hunter', en: "Nearly routs the Hunters Guild's strike team" } },
    ],
    shortDescription: {
      it: "Lo sciamano degli orchi, boss del Gate di rango A della Gilda degli Hunter: Jinwoo lo uccide e ne fa un'ombra.",
      en: "The orc shaman, boss of the Hunters Guild's A-rank Gate: Jinwoo kills him and turns him into a shadow.",
    },
    longDescription: {
      it: "Kargalgan è un alto sciamano degli orchi, il boss del Gate di rango A in cui entra la squadra della Gilda degli Hunter. Mette quasi in rotta il gruppo ed è il primo a capire che Jinwoo è un Monarca. Jinwoo lo uccide e ne estrae l'ombra, che entra nel suo esercito con un potere pari a quello di un Hunter di rango S. Il nome dell'ombra cambia a seconda dell'edizione: Fang oppure Tusk.",
      en: "Kargalgan is a high orc shaman, the boss of the A-rank Gate that the Hunters Guild team enters. He nearly routs the group and is the first to realise that Jinwoo is a Monarch. Jinwoo kills him and extracts his shadow, which joins his army with the power of an S-rank Hunter. The shadow's name changes with the edition: Fang or Tusk.",
    },
    tags: ['orchi', 'esercito-d-ombre', 'boss'],
  }),
  ch({
    id: 'char-sl-kamish',
    name: 'Kamish',
    importance: 'supporting',
    role: ['antagonist'],
    status: 'deceased',
    referenceStatus: 'needs_verification',
    relationships: [
      { targetCharacterId: 'char-sl-thomas-andre', label: { it: "Dai suoi resti deriva l'arma che Andre consegna a Jinwoo", en: 'The weapon Andre hands to Jinwoo is made from its remains' } },
      { targetCharacterId: 'char-sl-antares', label: { it: 'Servitore del Re dei Draghi', en: 'Servant of the King of Dragons' } },
    ],
    shortDescription: {
      it: 'Il boss del primo Gate di rango S, la peggiore calamità che l\'umanità abbia conosciuto fino ad allora.',
      en: 'The boss of the first S-rank Gate, the worst calamity humanity had faced until then.',
    },
    longDescription: {
      it: "Kamish è un servitore di Antares, il Re dei Draghi, e il boss del primo Gate di rango S, aperto sulla costa occidentale degli Stati Uniti. È la creatura magica più potente incontrata fino a quel momento: uccide oltre cento Hunter di rango S e milioni di civili prima di essere abbattuto da cinque Hunter di rango S, che per questo diventano Hunter di livello nazionale. Dai suoi resti deriva l'Ira di Kamish.",
      en: "Kamish is a servant of Antares, the King of Dragons, and the boss of the first S-rank Gate, opened on the west coast of the United States. It is the most powerful magical beast met until then: it kills over a hundred S-rank Hunters and millions of civilians before five S-rank Hunters bring it down, and they become National Level Hunters for it. Kamish's Wrath is made from its remains.",
    },
    tags: ['gate', 'calamita', 'stati-uniti'],
  }),
  ch({
    id: 'char-sl-esil-radiru',
    name: 'Esil Radiru',
    nameLocal: '에실 라디루',
    importance: 'supporting',
    role: ['supporting'],
    race: 'demon',
    gender: 'female',
    status: 'alive',
    allies: ['char-sl-sung-jinwoo'],
    enemies: ['char-sl-baran'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Sconfitta da lui, gli fa da guida nel Castello del Demone in cambio della vita', en: 'Defeated by him, she guides him through the Demon Castle in exchange for her life' } },
      { targetCharacterId: 'char-sl-baran', label: { it: 'Si schiera con Jinwoo per rovesciarlo; nel seguito Ragnarok è la prossima in linea a succedergli', en: 'Sides with Jinwoo to overthrow him; in the sequel Ragnarok she is next in line to succeed him' } },
    ],
    shortDescription: {
      it: 'Nobile dei demoni e principessa maggiore del clan Radiru, che guida Jinwoo nel Castello del Demone.',
      en: 'A demon noble and the eldest princess of the Radiru Clan, who guides Jinwoo through the Demon Castle.',
    },
    longDescription: {
      it: "Esil è una nobile dei demoni, la principessa maggiore del clan Radiru. Jinwoo la incontra all'ottantesimo piano del Castello del Demone e la sconfigge senza sforzo: in cambio della vita lei gli fa da guida e i due diventano alleati nel rovesciare Baran. Nel seguito Solo Leveling: Ragnarok, opera di altri autori, è l'ultima nobile demone rimasta e la prossima in linea per succedere a Baran come Regina dei Demoni.",
      en: "Esil is a demon noble, the eldest princess of the Radiru Clan. Jinwoo meets her on the 80th floor of the Demon Castle and defeats her effortlessly: in exchange for her life she becomes his guide and the two become allies in overthrowing Baran. In the sequel Solo Leveling: Ragnarok, by other authors, she is the last living demon noble and next in line to succeed Baran as Queen of Demons.",
    },
    tags: ['demoni', 'castello-del-demone'],
  }),

  /* ============================== RAGNAROK (fuori dal perimetro del webtoon) ============================== */
  ch({
    id: 'char-sl-sung-suho',
    name: 'Sung Suho',
    nameLocal: '성수호',
    canonStatus: 'uncertain',
    referenceStatus: 'needs_verification',
    importance: 'supporting',
    role: ['hunter'],
    gender: 'male',
    status: 'alive',
    allies: ['char-sl-beru', 'char-sl-igris'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Padre: ne eredita parte dei poteri, che Jinwoo sigilla perché viva una vita normale', en: 'Father: he inherits part of his powers, which Jinwoo seals so he can live a normal life' } },
      { targetCharacterId: 'char-sl-cha-hae-in', label: { it: 'Madre', en: 'Mother' } },
      { targetCharacterId: 'char-sl-beru', label: { it: 'Libera la sua memoria e i suoi poteri e lo addestra', en: 'Unseals his memories and powers and trains him' } },
    ],
    shortDescription: {
      it: "Protagonista del seguito Solo Leveling: Ragnarok, figlio di Jinwoo e Cha Hae-In: personaggio di un'opera di altri autori, fuori dal webtoon.",
      en: "Protagonist of the sequel Solo Leveling: Ragnarok, son of Jinwoo and Cha Hae-In: a character of a work by other authors, outside the webtoon.",
    },
    longDescription: {
      it: "Suho appartiene a Solo Leveling: Ragnarok, il seguito ufficiale di altri autori (romanzo web di Daul, webtoon di Daul, JIN e Brix), non al webtoon di Chugong e DUBU. È il figlio di Sung Jinwoo e Cha Hae-In: ha sedici anni all'inizio e ventuno nel seguito. Ha ereditato parte dei poteri del padre, ma Jinwoo li ha sigillati perché potesse vivere una vita normale. Quando l'invasione degli Itarim raggiunge la Terra, Beru ne libera memoria e poteri e lo addestra: Suho riceve lo stesso Sistema del padre e parte per difendere il pianeta e cercare i genitori scomparsi. La sua parentela con Jinwoo e Cha Hae-In non compare nell'albero genealogico del webtoon.",
      en: "Suho belongs to Solo Leveling: Ragnarok, the official sequel by other authors (a web novel by Daul, a webtoon by Daul, JIN and Brix), not to the webtoon by Chugong and DUBU. He is the son of Sung Jinwoo and Cha Hae-In: sixteen at the start and twenty-one in the sequel. He has inherited part of his father's powers, but Jinwoo sealed them so he could live a normal life. When the Itarim's invasion reaches Earth, Beru unseals his memories and powers and trains him: Suho receives the same System as his father and sets out to defend the planet and look for his missing parents. His kinship with Jinwoo and Cha Hae-In is not part of the webtoon's family tree.",
    },
    tags: ['ragnarok', 'seguito', 'figlio-di-jinwoo'],
  }),
];
