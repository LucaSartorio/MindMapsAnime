import type { TimelineEvent } from '@/types';
import { ev } from './eventHelpers';
import { P } from './periods';

/**
 * Solo Leveling · timeline PRIMA PARTE: retroscena e archi 1-14 (capitoli 1-110, «Stagione 1» del webtoon;
 * anime: stagione 1 ep. 1-12 e stagione 2 ep. 13-25). `order` = ordine della storia (il retroscena sta prima
 * del capitolo 1), con salti di 10 per gli inserimenti. I capitoli sono l'intervallo dell'arco (suddivisione
 * editoriale, non ufficiale): nessun capitolo più preciso senza un riscontro concreto, perciò ogni evento è
 * `needs_verification`. Il retroscena non ha capitoli. Fazioni (`factionIds`) aggiunte nel batch 7;
 * schieramenti in `battles.ts` e tag-marcatore in `markerTags.ts` (batch 8); i personaggi e i luoghi sono quelli che il fatto coinvolge davvero.
 */
export const slEventsSeason1: TimelineEvent[] = [
  /* ---------------- Retroscena ---------------- */
  ev({
    id: 'evt-sl-gates-appear',
    title: { it: 'I Gate si aprono sulla Terra', en: 'The Gates open on Earth' },
    description: {
      it: "Circa dieci anni prima dell'inizio della storia compaiono i Gate, portali da cui passano mostri. Una parte degli esseri umani si risveglia con poteri e diventa Hunter, incaricati di entrare nei dungeon e fermare i mostri prima che escano.",
      en: 'About ten years before the story begins the Gates appear, portals through which monsters cross. Some humans awaken with powers and become Hunters, who enter the dungeons to stop the monsters before they break out.',
    },
    period: P.backstory,
    locationId: 'loc-sl-gates',
    locationIds: ['loc-sl-gates', 'loc-sl-earth'],
    order: 10,
    tags: ['retroscena', 'gate'],
  }),
  ev({
    id: 'evt-sl-kamish-first-s-rank-gate',
    title: { it: 'Kamish e il primo Gate di rango S', en: 'Kamish and the first S-rank Gate' },
    description: {
      it: "Circa otto anni prima della storia si apre sulla costa occidentale degli Stati Uniti il primo Gate di rango S. Gli Hunter non riescono a ripulirlo, il dungeon straripa e Kamish, il boss, uccide oltre cento Hunter di rango S e milioni di civili. Cinque Hunter di rango S lo abbattono e vengono elevati a Hunter di livello nazionale.",
      en: 'About eight years before the story the first S-rank Gate opens on the west coast of the United States. The Hunters fail to clear it, the dungeon breaks and Kamish, its boss, kills over a hundred S-rank Hunters and millions of civilians. Five S-rank Hunters finally bring it down and are raised to National Level Hunters.',
    },
    longDescription: {
      it: "Tra gli Hunter di livello nazionale ci sono l'americano Thomas Andre, il cinese Liu Zhigang, l'americano Christopher Reed e l'indiano Siddharth Bachchan, che nel webtoon non appare mai di persona. Da Kamish deriva anche l'arma più potente che Jinwoo riceverà molto più avanti.",
      en: 'The National Level Hunters include the American Thomas Andre, the Chinese Liu Zhigang, the American Christopher Reed and the Indian Siddharth Bachchan, who never appears in person in the webtoon. Kamish is also the origin of the most powerful weapon Jinwoo will receive much later.',
    },
    period: P.backstory,
    locationId: 'loc-sl-united-states',
    nationIds: ['nation-sl-united-states'],
    characterIds: ['char-sl-thomas-andre', 'char-sl-liu-zhigang', 'char-sl-christopher-reed', 'char-sl-siddharth-bachchan', 'char-sl-kamish'],
    order: 20,
    tags: ['retroscena', 'gate', 'hunter-livello-nazionale'],
  }),
  ev({
    id: 'evt-sl-ilhwan-vanishes',
    title: { it: 'Sung Ilhwan scompare in un dungeon', en: 'Sung Ilhwan vanishes in a dungeon' },
    description: {
      it: "Una decina d'anni prima degli eventi principali Sung Ilhwan, Hunter di rango S, scompare in un dungeon e lascia la famiglia. Il padre di Jinwoo tornerà solo molto più tardi, come «vaso» di un Sovrano.",
      en: "Roughly ten years before the main events Sung Ilhwan, an S-rank Hunter, vanishes in a dungeon and leaves his family behind. Jinwoo's father will return only much later, as the vessel of a Ruler.",
    },
    period: P.backstory,
    characterIds: ['char-sl-sung-ilhwan'],
    order: 30,
    tags: ['retroscena', 'famiglia-sung'],
  }),
  ev({
    id: 'evt-sl-rulers-monarchs-war',
    title: { it: 'La guerra tra Sovrani e Monarchi', en: 'The war between Rulers and Monarchs' },
    description: {
      it: "Da tempo immemorabile i Sovrani, esseri alati che proteggono l'umanità con metodi dubbi, combattono i Monarchi, i signori delle razze mostruose che vogliono distruggerla. Ashborn, il Monarca delle Ombre, si stanca dello scontro e sceglie il proprio successore.",
      en: "Since time immemorial the Rulers, winged beings who protect humanity by questionable means, have fought the Monarchs, the overlords of the monster races who want to destroy it. Ashborn, the Shadow Monarch, grows weary of the fighting and chooses his own successor.",
    },
    longDescription: {
      it: "Il webtoon svela la guerra a Jinwoo e al lettore solo molto avanti nella storia; l'evento è qui collocato come retroscena.",
      en: 'The webtoon reveals the war to Jinwoo and the reader only late in the story; the event is placed here as backstory.',
    },
    period: P.backstory,
    arcId: 'arc-sl-monarchs-war',
    characterIds: [
      'char-sl-ashborn',
      'char-sl-antares',
      'char-sl-baran',
      'char-sl-rakan',
      'char-sl-sillad',
      'char-sl-legia',
      'char-sl-querehsha',
    ],
    mangaChapters: ['150-166'],
    factionIds: ['faction-sl-rulers', 'faction-sl-monarchs'],
    order: 40,
    tags: ['retroscena', 'monarchi', 'sovrani'],
  }),

  /* ---------------- Arco 1: D-Rank Dungeon (capp. 1-10) ---------------- */
  ev({
    id: 'evt-sl-double-dungeon-wipe-out',
    title: { it: 'Il dungeon di rango D è un Doppio Dungeon', en: 'The D-rank dungeon is a Double Dungeon' },
    description: {
      it: "Sung Jinwoo, il più debole tra gli Hunter di rango E, entra con altri in un dungeon di rango D. Si rivela un rarissimo Doppio Dungeon: il gruppo viene quasi sterminato e i sopravvissuti, tra cui Lee Joohee e Song Chiyul, restano traumatizzati.",
      en: 'Sung Jinwoo, the weakest of the E-rank Hunters, enters a D-rank dungeon with a party. It turns out to be a rare Double Dungeon: the group is nearly wiped out and the survivors, among them Lee Joohee and Song Chiyul, are left traumatized.',
    },
    period: P.awakening,
    arcId: 'arc-sl-d-rank-dungeon',
    locationId: 'loc-sl-double-dungeon',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-lee-joohee', 'char-sl-song-chiyul'],
    mangaChapters: ['1-10'],
    animeEpisodes: ['ep. 1-3'],
    referenceStatus: 'verified',
    order: 100,
    tags: ['doppio-dungeon'],
  }),
  ev({
    id: 'evt-sl-system-chooses-jinwoo',
    title: { it: 'Il Sistema sceglie Jinwoo', en: 'The System chooses Jinwoo' },
    description: {
      it: "Subito dopo il Doppio Dungeon il Sistema sceglie Jinwoo come suo unico Giocatore. A differenza degli altri Hunter, i cui poteri non crescono, lui potrà salire di livello.",
      en: "Right after the Double Dungeon the System picks Jinwoo as its only Player. Unlike other Hunters, whose abilities do not grow, he will be able to level up.",
    },
    period: P.awakening,
    arcId: 'arc-sl-d-rank-dungeon',
    locationId: 'loc-sl-double-dungeon',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['1-10'],
    animeEpisodes: ['ep. 1-3'],
    referenceStatus: 'verified',
    order: 110,
    tags: ['sistema', 'doppio-dungeon'],
  }),

  /* ---------------- Arco 2: Reawakening (capp. 11-12) ---------------- */
  ev({
    id: 'evt-sl-jinwoo-can-level-up',
    title: { it: 'Jinwoo scopre di poter salire di livello', en: 'Jinwoo discovers he can level up' },
    description: {
      it: "Dopo il dungeon Jinwoo prende atto della sua nuova condizione: è l'unico Giocatore del Sistema e, a differenza di ogni altro Hunter, può diventare più forte salendo di livello.",
      en: 'After the dungeon Jinwoo comes to terms with his new condition: he is the only Player of the System and, unlike every other Hunter, he can grow stronger by levelling up.',
    },
    period: P.awakening,
    arcId: 'arc-sl-reawakening',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['11-12'],
    animeEpisodes: ['ep. 3'],
    referenceStatus: 'verified',
    order: 120,
    tags: ['sistema'],
  }),

  /* ---------------- Arco 3: Instant Dungeon (capp. 13-17) ---------------- */
  ev({
    id: 'evt-sl-first-solo-hunt-kasaka',
    title: { it: 'La prima caccia in solitaria e il serpente Kasaka', en: 'The first solo hunt and the serpent Kasaka' },
    description: {
      it: "Jinwoo va a caccia da solo per la prima volta: ottiene la chiave di un dungeon istantaneo di rango E, dove affronta e sconfigge un gigantesco serpente, Kasaka.",
      en: 'Jinwoo hunts alone for the first time: he obtains the key to an E-rank instant dungeon, where he fights and defeats a giant snake, Kasaka.',
    },
    period: P.awakening,
    arcId: 'arc-sl-instant-dungeon',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['13-17'],
    animeEpisodes: ['ep. 3-4'],
    order: 130,
    tags: ['dungeon'],
  }),

  /* ---------------- Arco 4: Dungeon & Lizards (capp. 18-24) ---------------- */
  ev({
    id: 'evt-sl-lizard-dungeons-c-rank-clear',
    title: { it: 'La bonifica del dungeon di rango C', en: 'The C-rank dungeon clear' },
    description: {
      it: "Jinwoo continua a salire di livello affrontando dungeon sempre più pericolosi. Partecipa anche alla bonifica di un dungeon di rango C insieme ad altri nove Hunter.",
      en: 'Jinwoo keeps levelling up by taking on ever more dangerous dungeons. He also takes part in the clearing of a C-rank dungeon together with nine other Hunters.',
    },
    longDescription: {
      it: "Il dungeon di rango C è un dungeon di insetti, con un ragno gigante come boss. La squadra raccogliticcia di Hwang Dongsuk, a cui si unisce anche Yoo Jinho, intrappola Jinwoo e Jinho nella stanza del boss per tenersi il bottino, ma Jinwoo sconfigge il ragno e uccide Dongsuk.",
      en: "The C-rank dungeon is an insect dungeon with a giant spider as its boss. Hwang Dongsuk's pick-up party, which Yoo Jinho also joins, traps Jinwoo and Jinho in the boss room to keep the loot, but Jinwoo defeats the spider and kills Dongsuk.",
    },
    period: P.awakening,
    arcId: 'arc-sl-dungeon-and-lizards',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-hwang-dongsuk', 'char-sl-yoo-jinho'],
    mangaChapters: ['18-24'],
    animeEpisodes: ['ep. 5-6'],
    order: 140,
    tags: ['dungeon'],
  }),

  /* ---------------- Arco 5: Dungeon & Prisoners (capp. 25-34) ---------------- */
  ev({
    id: 'evt-sl-last-raid-reunion',
    title: { it: "L'ultima incursione con i sopravvissuti", en: 'A last raid with the survivors' },
    description: {
      it: "Jinwoo ritrova i sopravvissuti del Doppio Dungeon, Song Chiyul e Lee Joohee, per quella che doveva essere un'ultima incursione insieme. Con loro ci sono detenuti in libertà vigilata e il loro sorvegliante, Kang Taeshik.",
      en: 'Jinwoo meets the Double Dungeon survivors Song Chiyul and Lee Joohee again for what was meant to be a last raid together. With them are prisoners on probation and their supervisor, Kang Taeshik.',
    },
    period: P.awakening,
    arcId: 'arc-sl-dungeon-and-prisoners',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-song-chiyul', 'char-sl-lee-joohee', 'char-sl-kang-taeshik'],
    mangaChapters: ['25-34'],
    animeEpisodes: ['ep. 7-9'],
    order: 150,
    tags: ['dungeon', 'raid'],
  }),
  ev({
    id: 'evt-sl-kang-taeshik-duel',
    title: { it: 'Il duello con Kang Taeshik', en: 'The duel with Kang Taeshik' },
    description: {
      it: "Il sorvegliante Kang Taeshik uccide i detenuti e aggredisce il gruppo. Jinwoo lo affronta e lo sconfigge in duello; il Sistema lo ricompensa con una Pietra Runica che gli dà la capacità Furtività.",
      en: 'The supervisor Kang Taeshik kills the prisoners and attacks the party. Jinwoo faces him and defeats him in a duel; the System rewards him with a Rune Stone granting the Stealth skill.',
    },
    period: P.awakening,
    arcId: 'arc-sl-dungeon-and-prisoners',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-song-chiyul', 'char-sl-lee-joohee', 'char-sl-kang-taeshik'],
    mangaChapters: ['25-34'],
    animeEpisodes: ['ep. 7-9'],
    order: 160,
    tags: ['dungeon', 'duello'],
  }),

  /* ---------------- Arco 6: Yoo Jinho Raid Party (capp. 35-37) ---------------- */
  ev({
    id: 'evt-sl-yoo-jinho-raid-party',
    title: { it: 'Il raid di gruppo con Yoo Jinho', en: 'The group raid with Yoo Jinho' },
    description: {
      it: "Jinwoo prende parte a un raid di gruppo con Yoo Jinho, un Hunter di rango D di famiglia benestante. È l'inizio del loro legame: Jinho diventerà il suo fratello giurato e poi vicepresidente della sua gilda.",
      en: "Jinwoo joins a group raid with Yoo Jinho, a D-rank Hunter from a wealthy family. It is the start of their bond: Jinho will become his sworn brother and later the vice-chairman of his guild.",
    },
    longDescription: {
      it: "Jinho compra i diritti su diversi dungeon di rango C e recluta Hunter di basso livello per coprire il numero richiesto, mentre a ripulirli entrano solo lui e Jinwoo. Ahn Sangmin, della White Tiger Guild, nota il nome di Jinwoo e cerca di reclutarlo, senza riuscirci.",
      en: "Jinho buys the rights to several C-rank dungeons and hires low-ranked Hunters to meet the party requirement, while only he and Jinwoo go in to clear them. Ahn Sangmin of the White Tiger Guild notices Jinwoo's name and tries to recruit him, without success.",
    },
    period: P.awakening,
    arcId: 'arc-sl-yoo-jinho-raid-party',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-yoo-jinho', 'char-sl-ahn-sangmin'],
    mangaChapters: ['35-37'],
    animeEpisodes: ['ep. 10'],
    factionIds: ['faction-sl-white-tiger-guild'],
    order: 170,
    tags: ['raid'],
  }),

  /* ---------------- Arco 7: Job Change (capp. 38-45) ---------------- */
  ev({
    id: 'evt-sl-job-change-quest',
    title: { it: 'La missione di cambio di classe', en: 'The job-change quest' },
    description: {
      it: "Il Sistema affida a Jinwoo una missione di cambio di classe. In un dungeon dedicato supera ondate di nemici; la prova gli apre una classe nascosta che conduce al ruolo di Monarca delle Ombre.",
      en: 'The System gives Jinwoo a job-change quest. In a dedicated dungeon he gets through waves of enemies; the trial opens a hidden class that leads to the role of Shadow Monarch.',
    },
    period: P.awakening,
    arcId: 'arc-sl-job-change',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['38-45'],
    animeEpisodes: ['ep. 11-12'],
    referenceStatus: 'verified',
    order: 180,
    tags: ['sistema', 'ombre'],
  }),
  ev({
    id: 'evt-sl-igris-first-shadow',
    title: { it: 'Igris, la prima ombra con nome', en: 'Igris, the first named shadow' },
    description: {
      it: "Nel dungeon del cambio di classe Jinwoo affronta il cavaliere Igris, il Comandante Rosso Sangue, incaricato di mettere alla prova il successore del Monarca delle Ombre. Lo sconfigge e lo trasforma nel suo primo soldato d'ombra con nome.",
      en: "In the job-change dungeon Jinwoo faces the knight Igris, the Blood-Red Commander, tasked with testing the Shadow Monarch's successor. He defeats him and turns him into his first named shadow soldier.",
    },
    period: P.awakening,
    arcId: 'arc-sl-job-change',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-igris', 'char-sl-ashborn'],
    mangaChapters: ['38-45'],
    animeEpisodes: ['ep. 11-12'],
    factionIds: ['faction-sl-shadow-army'],
    referenceStatus: 'verified',
    order: 190,
    tags: ['ombre', 'estrazione'],
  }),

  /* ---------------- Arco 8: Red Gate (capp. 46-55) ---------------- */
  ev({
    id: 'evt-sl-red-gate-incident',
    title: { it: "L'incidente del Red Gate", en: 'The Red Gate incident' },
    description: {
      it: "Jinwoo si ritrova in un Red Gate, un Gate che si sigilla dopo l'ingresso: è l'«incidente del Red Gate», legato a un dungeon di rango A con una foresta invernale. Nella spedizione c'è Kim Chul, tank di rango A della Gilda della Tigre Bianca, che muore nello scontro con Baruka e che Jinwoo trasforma nell'ombra Iron; alla fine Jinwoo incontra Baek Yoonho, il capogilda.",
      en: "Jinwoo finds himself in a Red Gate, a Gate that seals itself once entered: this is the 'Red Gate incident', tied to an A-rank dungeon with a winter forest. The raid includes Kim Chul, an A-rank tank of the White Tiger Guild, who dies in the clash with Baruka and whom Jinwoo turns into the shadow Iron; at the end Jinwoo meets Baek Yoonho, the guild master.",
    },
    period: P.rise,
    arcId: 'arc-sl-red-gate',
    locationId: 'loc-sl-red-gate',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-iron', 'char-sl-baek-yoonho'],
    mangaChapters: ['46-55'],
    animeEpisodes: ['ep. 13-14'],
    factionIds: ['faction-sl-white-tiger-guild'],
    referenceStatus: 'verified',
    order: 200,
    tags: ['red-gate', 'dungeon'],
  }),
  ev({
    id: 'evt-sl-tank-joins',
    title: { it: "Tank, l'orso di ghiaccio, entra nell'esercito d'ombra", en: 'Tank, the ice bear, joins the shadow army' },
    description: {
      it: "Dal Red Gate della foresta invernale Jinwoo esce con un nuovo soldato d'ombra: l'orso di ghiaccio Tank.",
      en: 'From the winter-forest Red Gate Jinwoo comes out with a new shadow soldier: the ice bear Tank.',
    },
    period: P.rise,
    arcId: 'arc-sl-red-gate',
    locationId: 'loc-sl-red-gate',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-tank'],
    mangaChapters: ['46-55'],
    animeEpisodes: ['ep. 13-14'],
    factionIds: ['faction-sl-shadow-army'],
    referenceStatus: 'verified',
    order: 210,
    tags: ['red-gate', 'ombre'],
  }),

  /* ---------------- Arco 9: Demon Castle (capp. 56-61) ---------------- */
  ev({
    id: 'evt-sl-demon-castle-first-entry',
    title: { it: 'La prima volta nel Castello del Demone', en: 'The first time in the Demon Castle' },
    description: {
      it: "Per portare a termine una missione del Sistema Jinwoo entra per la prima volta nel Castello del Demone. Tra i demoni dei piani inferiori guadagna nuove abilità e oggetti e comincia a raccogliere ciò che serve per la pozione che potrà guarire sua madre.",
      en: 'To complete a System quest Jinwoo enters the Demon Castle for the first time. Among the demons of the lower floors he gains new skills and items, and starts gathering what he needs for the potion that could cure his mother.',
    },
    period: P.rise,
    arcId: 'arc-sl-demon-castle',
    locationId: 'loc-sl-demon-castle',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['56-61'],
    animeEpisodes: ['ep. 15'],
    order: 220,
    tags: ['castello-del-demone'],
  }),

  /* ---------------- Arco 10: Retesting Rank (capp. 61-64) ---------------- */
  ev({
    id: 'evt-sl-rank-retest-s-rank',
    title: { it: 'Il riesame del rango: Jinwoo è un Hunter di rango S', en: 'The rank retest: Jinwoo is an S-rank Hunter' },
    description: {
      it: "Tornato nel mondo degli uomini, Jinwoo fa riesaminare il proprio rango dall'Associazione Hunter coreana e viene certificato come Hunter di rango S. Il presidente Go Gunhee gli offre un incarico nell'Associazione, che Jinwoo rifiuta per continuare a cacciare nei dungeon.",
      en: 'Back in the human world, Jinwoo has his rank reassessed by the Korean Hunters Association and is certified as an S-rank Hunter. Chairman Go Gunhee offers him a post in the Association, which Jinwoo turns down to keep hunting in dungeons.',
    },
    period: P.rise,
    arcId: 'arc-sl-retesting-rank',
    nationIds: ['nation-sl-south-korea'],
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-go-gunhee'],
    mangaChapters: ['61-64'],
    animeEpisodes: ['ep. 16'],
    factionIds: ['faction-sl-korean-hunters-association'],
    order: 230,
    tags: ['rango', 'associazione-hunter'],
  }),

  /* ---------------- Arco 11: Hunters Guild Gate (capp. 65-75) ---------------- */
  ev({
    id: 'evt-sl-hunters-guild-a-rank-gate',
    title: { it: 'La squadra della Gilda degli Hunter e il Gate di rango A', en: 'The Hunters Guild team and the A-rank Gate' },
    description: {
      it: "In attesa della licenza di rango S, Jinwoo si unisce a una squadra della Gilda degli Hunter incaricata di ripulire un Gate di rango A. Conosce così il maestro di gilda Choi Jongin e i membri più forti.",
      en: "While he waits for his S-rank licence, Jinwoo joins a Hunters Guild team tasked with clearing an A-rank Gate. He thus meets guild master Choi Jongin and the guild's strongest members.",
    },
    longDescription: {
      it: "Jinwoo accompagna come portatore la Strike Team B della gilda, guidata da Son Kihoon, Hunter di rango A della classe dei tank.",
      en: "Jinwoo goes along as a porter with the guild's Strike Team B, led by Son Kihoon, an A-rank Hunter of the tank class.",
    },
    period: P.rise,
    arcId: 'arc-sl-hunters-guild-gate',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-choi-jongin', 'char-sl-cha-hae-in', 'char-sl-son-kihoon'],
    mangaChapters: ['65-75'],
    animeEpisodes: ['ep. 16-18'],
    factionIds: ['faction-sl-hunters-guild'],
    order: 240,
    tags: ['gilda', 'gate'],
  }),
  ev({
    id: 'evt-sl-guild-gate-turns-red-kargalgan',
    title: { it: 'Il Gate diventa un Red Gate: Jinwoo uccide Kargalgan', en: 'The Gate turns into a Red Gate: Jinwoo kills Kargalgan' },
    description: {
      it: "Il dungeon si trasforma in un Red Gate che intrappola Jinwoo con gli altri Hunter. Non potendo più nascondere la sua forza, Jinwoo elimina il boss Kargalgan e viene riconosciuto come Hunter di rango S.",
      en: 'The dungeon turns into a Red Gate that traps Jinwoo with the other Hunters. Unable to hide his strength any longer, Jinwoo kills the boss Kargalgan and is revealed as an S-rank Hunter.',
    },
    period: P.rise,
    arcId: 'arc-sl-hunters-guild-gate',
    locationId: 'loc-sl-red-gate',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-choi-jongin', 'char-sl-cha-hae-in', 'char-sl-kargalgan', 'char-sl-son-kihoon'],
    mangaChapters: ['65-75'],
    animeEpisodes: ['ep. 16-18'],
    factionIds: ['faction-sl-hunters-guild'],
    order: 250,
    tags: ['red-gate', 'gilda'],
  }),

  /* ---------------- Arco 12: Return to Demon Castle (capp. 76-89) ---------------- */
  ev({
    id: 'evt-sl-return-to-demon-castle',
    title: { it: "Il ritorno al Castello del Demone per l'ultimo ingrediente", en: 'Back to the Demon Castle for the last ingredient' },
    description: {
      it: "Jinwoo torna nel Castello del Demone per l'ultimo ingrediente della pozione per sua madre e sale fino alla cima del castello.",
      en: "Jinwoo returns to the Demon Castle for the last ingredient of the potion for his mother and climbs to the top of the castle.",
    },
    longDescription: {
      it: "Lo accompagna Esil Radiru, la nobile demone che governa l'ottantesimo piano: sconfitta da Jinwoo, gli fa da guida per i piani superiori.",
      en: "He is accompanied by Esil Radiru, the demon noble who rules the 80th floor: beaten by Jinwoo, she acts as his guide through the upper floors.",
    },
    period: P.rise,
    arcId: 'arc-sl-return-to-demon-castle',
    locationId: 'loc-sl-demon-castle',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-esil-radiru'],
    mangaChapters: ['76-89'],
    animeEpisodes: ['ep. 18-21'],
    order: 260,
    tags: ['castello-del-demone'],
  }),
  ev({
    id: 'evt-sl-baran-defeated',
    title: { it: 'Jinwoo sconfigge Baran, il Re dei Demoni', en: 'Jinwoo defeats Baran, King of Demons' },
    description: {
      it: "In cima al Castello del Demone Jinwoo affronta Baran, il Re dei Demoni e Monarca della Fiamma Bianca, il primo Monarca che incontra, e lo sconfigge. Il suo destriero, il wyvern Kaisellin, diventerà l'ombra Kaisel.",
      en: "At the top of the Demon Castle Jinwoo faces and defeats Baran, the King of Demons and White Flame Monarch, the first Monarch he meets. Baran's mount, the wyvern Kaisellin, will become the shadow Kaisel.",
    },
    longDescription: {
      it: "Nello scontro Esil Radiru sostiene Jinwoo contro Baran.",
      en: "In the fight Esil Radiru backs Jinwoo against Baran.",
    },
    period: P.rise,
    arcId: 'arc-sl-return-to-demon-castle',
    locationId: 'loc-sl-demon-castle',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-baran', 'char-sl-kaisel', 'char-sl-esil-radiru'],
    mangaChapters: ['76-89'],
    animeEpisodes: ['ep. 18-21'],
    factionIds: ['faction-sl-monarchs'],
    referenceStatus: 'verified',
    order: 270,
    tags: ['castello-del-demone', 'monarchi'],
  }),
  ev({
    id: 'evt-sl-mother-cured',
    title: { it: 'Jinwoo guarisce sua madre', en: 'Jinwoo cures his mother' },
    description: {
      it: "Con l'oggetto ottenuto nel Castello del Demone Jinwoo prepara la pozione e guarisce Park Kyunghye dal sonno eterno che la teneva prigioniera.",
      en: 'With the item obtained in the Demon Castle Jinwoo makes the potion and cures Park Kyunghye of the eternal slumber that held her.',
    },
    period: P.rise,
    arcId: 'arc-sl-return-to-demon-castle',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-park-kyunghye'],
    mangaChapters: ['76-89'],
    animeEpisodes: ['ep. 18-21'],
    referenceStatus: 'verified',
    order: 280,
    tags: ['famiglia-sung'],
  }),

  /* ---------------- Arco 13: Jeju Island (capp. 90-107) ---------------- */
  ev({
    id: 'evt-sl-jeju-joint-raids',
    title: { it: 'Le incursioni congiunte su Jeju', en: 'The joint raids on Jeju' },
    description: {
      it: "Formiche mostruose partite da Jeju minacciano anche il Giappone, e Hunter coreani e giapponesi organizzano incursioni congiunte sull'isola. Il presidente giapponese Matsumoto Shigeo vorrebbe sfruttare la crisi per rivendicare Jeju; nella terza incursione cade, tra gli altri, Lee Eunseok.",
      en: 'Monstrous ants coming from Jeju threaten Japan too, and Korean and Japanese Hunters organise joint raids on the island. Matsumoto Shigeo, chairman of the Japanese Hunters Association, wants to exploit the crisis to claim Jeju; in the third raid, among others, Lee Eunseok falls.',
    },
    period: P.jeju,
    arcId: 'arc-sl-jeju-island',
    locationId: 'loc-sl-jeju',
    nationIds: ['nation-sl-south-korea', 'nation-sl-japan'],
    characterIds: ['char-sl-matsumoto-shigeo', 'char-sl-lee-eunseok'],
    mangaChapters: ['90-107'],
    animeEpisodes: ['ep. 21-25'],
    factionIds: ['faction-sl-japanese-hunters-association'],
    order: 290,
    tags: ['jeju', 'raid'],
  }),
  ev({
    id: 'evt-sl-jeju-fourth-raid-goto-dies',
    title: { it: 'La quarta incursione: muore Goto Ryuji', en: 'The fourth raid: Goto Ryuji dies' },
    description: {
      it: "Nella quarta incursione su Jeju il Re delle Formiche stermina diversi Hunter di alto rango: Goto Ryuji è ucciso in un colpo e anche Min Byung-gu muore. Cha Hae-In, gravemente ferita, viene messa fuori combattimento.",
      en: 'In the fourth raid on Jeju the Ant King slaughters several high-ranking Hunters: Goto Ryuji is killed in one blow and Min Byung-gu dies too. Cha Hae-In, badly injured, is put out of action.',
    },
    longDescription: {
      it: "Nel gruppo giapponese di Goto, Hoshino Minoru è l'unico a sopravvivere all'incontro con il Re delle Formiche, grazie a Goto.",
      en: "In Goto's Japanese group, Hoshino Minoru is the only one to survive meeting the Ant King, thanks to Goto.",
    },
    period: P.jeju,
    arcId: 'arc-sl-jeju-island',
    locationId: 'loc-sl-jeju',
    nationIds: ['nation-sl-south-korea', 'nation-sl-japan'],
    characterIds: ['char-sl-goto-ryuji', 'char-sl-cha-hae-in', 'char-sl-choi-jongin', 'char-sl-min-byunggu', 'char-sl-hoshino-minoru'],
    mangaChapters: ['90-107'],
    animeEpisodes: ['ep. 21-25'],
    factionIds: ['faction-sl-draw-sword-guild'],
    referenceStatus: 'verified',
    order: 300,
    tags: ['jeju', 're-delle-formiche'],
  }),
  ev({
    id: 'evt-sl-ant-king-beru',
    title: { it: "Jinwoo uccide il Re delle Formiche ed estrae Beru", en: 'Jinwoo kills the Ant King and extracts Beru' },
    description: {
      it: "Jinwoo interviene nella battaglia, affronta il Re delle Formiche e lo uccide. Dal suo corpo estrae l'ombra che diventerà Beru, uno dei suoi soldati più fedeli; il Gate S di Jeju viene dichiarato ripulito.",
      en: 'Jinwoo steps into the battle, faces the Ant King and kills it. From its body he extracts the shadow that becomes Beru, one of his most loyal soldiers; the Jeju S-rank Gate is declared cleared.',
    },
    period: P.jeju,
    arcId: 'arc-sl-jeju-island',
    locationId: 'loc-sl-jeju',
    nationIds: ['nation-sl-south-korea'],
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-beru', 'char-sl-cha-hae-in'],
    mangaChapters: ['90-107'],
    animeEpisodes: ['ep. 21-25'],
    factionIds: ['faction-sl-shadow-army'],
    referenceStatus: 'verified',
    order: 310,
    tags: ['jeju', 're-delle-formiche', 'ombre'],
  }),
  ev({
    id: 'evt-sl-monarchs-watch-jinwoo',
    title: { it: 'I Monarchi Rakan e Sillad cominciano a osservare Jinwoo', en: 'The Monarchs Rakan and Sillad start watching Jinwoo' },
    description: {
      it: "Dopo il successo di Jeju i Monarchi Rakan e Sillad cominciano a indagare su Jinwoo.",
      en: "After the success on Jeju the Monarchs Rakan and Sillad begin to investigate Jinwoo.",
    },
    period: P.jeju,
    arcId: 'arc-sl-jeju-island',
    characterIds: ['char-sl-rakan', 'char-sl-sillad', 'char-sl-sung-jinwoo'],
    mangaChapters: ['90-107'],
    animeEpisodes: ['ep. 21-25'],
    factionIds: ['faction-sl-monarchs'],
    order: 320,
    tags: ['monarchi'],
  }),

  /* ---------------- Arco 14: Recruitment (capp. 108-110) ---------------- */
  ev({
    id: 'evt-sl-no-growth-limit-found',
    title: { it: 'Jinwoo non ha limiti di crescita', en: 'Jinwoo has no growth limit' },
    description: {
      it: "Dopo Jeju una specialista di potenziamento al servizio del governo americano prova a potenziare Jinwoo e scopre che, a differenza di un normale Hunter, non ha alcun limite di crescita. L'interesse di potenze straniere verso di lui aumenta.",
      en: "After Jeju an upgrade specialist working for the American government tries to upgrade Jinwoo and finds that, unlike a normal Hunter, he has no growth limit. The interest of foreign powers in him grows.",
    },
    period: P.jeju,
    arcId: 'arc-sl-recruitment',
    characterIds: ['char-sl-sung-jinwoo'],
    mangaChapters: ['108-110'],
    order: 330,
    tags: ['sistema'],
  }),
  ev({
    id: 'evt-sl-go-gunhee-b-rank-gate',
    title: { it: 'Go Gunhee segnala un Gate di rango B', en: 'Go Gunhee points out a B-rank Gate' },
    description: {
      it: "Il presidente dell'Associazione Hunter Go Gunhee porta all'attenzione di Jinwoo un Gate di rango B. Con questo capitolo si chiude la prima stagione del webtoon.",
      en: 'Hunters Association chairman Go Gunhee brings a B-rank Gate to Jinwoo\'s attention. With this chapter the first season of the webtoon closes.',
    },
    period: P.jeju,
    arcId: 'arc-sl-recruitment',
    nationIds: ['nation-sl-south-korea'],
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-go-gunhee'],
    mangaChapters: ['108-110'],
    factionIds: ['faction-sl-korean-hunters-association'],
    order: 340,
    tags: ['associazione-hunter', 'gate'],
  }),
];
