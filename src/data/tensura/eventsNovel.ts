import type { Localizable, TimelineEvent } from '@/types';
import { ev } from './eventHelpers';

/**
 * That Time I Got Reincarnated as a Slime · timeline della parte finale (light novel, voll. 12-23).
 * `order` 9000-9990 = ordine cronologico della storia. Il volume di ogni evento sta solo nel commento.
 * `verified` quando una sinossi ufficiale (GC Novels o Yen Press) dice il fatto, oppure due fonti indipendenti
 * concordano (S17 con S15 o S23); altrimenti `needs_verification` (vedi `docs/world-pipeline/tensura.md`).
 * Niente `mangaChapters` né `animeEpisodes`: il manga non è arrivato qui.
 */
const PERIOD: Localizable = {
  it: 'Light novel: Impero e grande guerra (voll. 12-23)',
  en: 'Light novel: the Empire and the great war (vol. 12-23)',
};

const novel = (e: Omit<Parameters<typeof ev>[0], 'period' | 'canon'>): TimelineEvent => ev({ ...e, canon: 'novel', period: PERIOD });

const c = (...ids: string[]) => ids.map((id) => `char-tsr-${id}`);
const n = (...ids: string[]) => ids.map((id) => `nation-tsr-${id}`);

export const tsrEventsNovel: TimelineEvent[] = [
  // --- L'invasione dell'Impero ---
  // vol. 12
  novel({
    id: 'evt-tsr-chloe-warns-of-the-empire',
    title: { it: "Il futuro di Chloe e l'ombra dell'Impero", en: "Chloe's future and the shadow of the Empire" },
    description: {
      it: "Chloe rivela di avere visto una linea temporale in cui l'Impero d'Oriente uccide Rimuru e Tempest crolla. La sorte non è più segnata, ma lo slime rafforza la guardia mentre spie imperiali si infiltrano nel paese.",
      en: "Chloe reveals that she has seen a timeline in which the Eastern Empire kills Rimuru and Tempest collapses. That fate is no longer sealed, but the slime steps up the guard as imperial spies slip into the country.",
    },
    arcId: 'arc-tsr-empire-invasion',
    locationId: 'loc-tsr-rimuru-city',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('chloe-aubert', 'rimuru-tempest'),
    referenceStatus: 'verified',
    order: 9000,
    tags: ['eastern-empire'],
  }),
  // vol. 12
  novel({
    id: 'evt-tsr-gadora-changes-sides',
    title: { it: 'Gadora cambia bandiera', en: 'Gadora changes sides' },
    description: {
      it: "Il grande mago Gadora arriva a Tempest per conto dell'Impero, ritrova dopo mille anni l'amico Adalman e, colpito dalla forza di Rimuru, decide di passare con lui. Tornato in patria, scampa per poco a un attentato di Damrada, manovrato da Kondo.",
      en: "The great mage Gadora comes to Tempest on the Empire's behalf, finds his friend Adalman again after a thousand years and, struck by Rimuru's strength, decides to go over to the slime. Back home, he narrowly survives an attempt on his life by Damrada, steered by Kondo.",
    },
    arcId: 'arc-tsr-empire-invasion',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-rimuru-city',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('gadora', 'rimuru-tempest', 'adalman', 'damrada', 'kondo'),
    order: 9030,
    tags: ['eastern-empire', 'alleanza'],
  }),
  // vol. 12
  novel({
    id: 'evt-tsr-ludora-orders-the-campaign',
    title: { it: "Ludora dà il via alla campagna", en: 'Ludora launches the campaign' },
    description: {
      it: "L'imperatore Ludora autorizza i corpi d'armata a muoversi, deciso a unificare il mondo per vincere la partita con Guy. Intanto Yuuki, risalite le gerarchie imperiali, prepara un colpo di stato.",
      en: "Emperor Ludora gives the army corps leave to move, determined to unify the world and win the game against Guy. Meanwhile Yuuki, having climbed the imperial ranks, prepares a coup.",
    },
    arcId: 'arc-tsr-empire-invasion',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-eastern-empire',
    nationIds: n('eastern-empire'),
    characterIds: c('ludora', 'velgrynd', 'caligulio', 'yuuki-kagurazaka', 'gradim'),
    order: 9060,
    tags: ['eastern-empire'],
  }),
  // vol. 13
  novel({
    id: 'evt-tsr-capital-moved-into-the-labyrinth',
    title: { it: "L'invasione di Jura e la città nel labirinto", en: 'The invasion of Jura and the city in the labyrinth' },
    description: {
      it: "Oltre 900.000 soldati imperiali sono pronti a invadere la Foresta di Jura. Grazie al potere di Ramiris l'intera capitale di Tempest, edifici e abitanti, viene messa al riparo nel labirinto.",
      en: "More than 900,000 imperial soldiers stand ready to invade the Forest of Jura. Through Ramiris's power the whole capital of Tempest, buildings and people, is sheltered inside the labyrinth.",
    },
    arcId: 'arc-tsr-empire-invasion',
    locationIds: ['loc-tsr-jura-forest', 'loc-tsr-labyrinth'],
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('ramiris', 'rimuru-tempest', 'caligulio'),
    referenceStatus: 'verified',
    order: 9090,
    tags: ['battaglia', 'eastern-empire'],
  }),
  // vol. 13
  novel({
    id: 'evt-tsr-primordials-crush-the-front',
    title: { it: 'Testarossa e Ultima al fronte', en: 'Testarossa and Ultima at the front' },
    description: {
      it: "Sulla prima linea le due Demoni Primordiali Testarossa e Ultima infliggono all'esercito imperiale perdite devastanti, mentre il resto delle truppe punta al labirinto.",
      en: 'On the front line the Primordial Demons Testarossa and Ultima deal the imperial army devastating losses, while the rest of the troops head for the labyrinth.',
    },
    arcId: 'arc-tsr-empire-invasion',
    locationId: 'loc-tsr-jura-forest',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('testarossa', 'ultima'),
    referenceStatus: 'verified',
    order: 9120,
    tags: ['battaglia', 'morte'],
  }),
  // vol. 13
  novel({
    id: 'evt-tsr-massacre-in-the-labyrinth',
    title: { it: 'La strage nel labirinto', en: 'The slaughter in the labyrinth' },
    description: {
      it: "L'esercito imperiale tenta di espugnare il labirinto e va incontro a un massacro. Le forze di Tempest, con Zegion fra i guardiani, distruggono anche i combattenti scelti.",
      en: "The imperial army tries to storm the labyrinth and walks into a massacre. Tempest's forces, Zegion among the guardians, destroy even the elite fighters.",
    },
    longDescription: {
      it: "Cento soldati scelti seguono il generale Minitz fra i piani più profondi. Kumara fa a pezzi l'ufficiale che anni prima aveva distrutto il suo villaggio, mentre Adalman e Albert cedono davanti a tre cavalieri della guardia. Minitz supera Apito e si unisce a loro all'ottantesimo piano, dove Zegion li annienta in un istante.",
      en: 'A hundred hand-picked soldiers follow General Minitz into the deepest floors. Kumara tears apart the officer who years before had destroyed her village, while Adalman and Albert give way before three knights of the guard. Minitz gets past Apito and joins them on the eightieth floor, where Zegion annihilates them in an instant.',
    },
    arcId: 'arc-tsr-empire-invasion',
    locationId: 'loc-tsr-labyrinth',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('zegion', 'ramiris', 'apito', 'minitz', 'adalman', 'albert', 'kumara'),
    referenceStatus: 'verified',
    order: 9150,
    tags: ['battaglia', 'morte'],
  }),
  // vol. 13
  novel({
    id: 'evt-tsr-diablo-defeats-caligulio',
    title: { it: 'Diablo abbatte Caligulio', en: 'Diablo brings down Caligulio' },
    description: {
      it: "Alle strette, Caligulio risveglia il potere di un santo e sfida Diablo, ma viene sconfitto e perde la vita. Rimuru in seguito riporta in vita gran parte dei caduti, che passano sotto la sua autorità.",
      en: "Driven into a corner, Caligulio awakens the power of a saint and challenges Diablo, but is defeated and killed. Rimuru later brings most of the fallen back to life, and they come under the slime's authority.",
    },
    arcId: 'arc-tsr-empire-invasion',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-jura-forest',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('diablo', 'caligulio', 'rimuru-tempest'),
    order: 9180,
    tags: ['battaglia', 'morte', 'risveglio'],
  }),

  // --- Lo scontro fra draghi e demoni ---
  // vol. 14
  novel({
    id: 'evt-tsr-march-on-the-imperial-capital',
    title: { it: 'Verso la capitale imperiale', en: 'On to the imperial capital' },
    description: {
      it: "Respinta l'invasione, Rimuru vuole chiudere la guerra alla radice e muove sulla capitale dell'Impero, dove Yuuki intende usurpare il trono. Le forze imperiali più forti si rivelano di ben altro livello.",
      en: "With the invasion repelled, Rimuru wants to end the war at its source and moves on the Empire's capital, where Yuuki means to usurp the throne. The strongest imperial forces prove to be on a far higher level.",
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-eastern-empire',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('rimuru-tempest', 'yuuki-kagurazaka', 'ludora', 'velgrynd'),
    referenceStatus: 'verified',
    order: 9240,
    tags: ['eastern-empire'],
  }),
  // vol. 14
  novel({
    id: 'evt-tsr-veldora-is-taken',
    title: { it: 'Veldora cade in mano nemica', en: 'Veldora falls into enemy hands' },
    description: {
      it: "Veldora affronta la sorella Velgrynd in una battaglia feroce. Un colpo di Kondo ne spezza le difese e il drago finisce sotto il controllo dell'imperatore.",
      en: "Veldora faces his sister Velgrynd in a fierce battle. A shot from Kondo breaks through his defences, and the dragon ends up under the emperor's control.",
    },
    longDescription: {
      it: "È il rovescio più grave della guerra. I due Veri Draghi si scontrano mentre le altre forze di Tempest cedono di fronte all'élite imperiale. Approfittando della lotta, Kondo interviene e permette a Ludora di sottomettere Veldora. Per Rimuru la perdita dell'amico cambia il senso del conflitto.",
      en: "It is the gravest reversal of the war. The two True Dragons clash while Tempest's other forces give way before the imperial elite. Seizing the moment, Kondo steps in and lets Ludora subjugate Veldora. For Rimuru, losing a friend changes the meaning of the conflict.",
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-jura-forest',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('veldora-tempest', 'velgrynd', 'kondo', 'ludora', 'rimuru-tempest'),
    order: 9270,
    tags: ['battaglia'],
  }),
  // vol. 15
  novel({
    id: 'evt-tsr-demons-evolve-for-the-final-battle',
    title: { it: "L'ordine di Rimuru e l'evoluzione dei demoni", en: "Rimuru's order and the evolution of the demons" },
    description: {
      it: "Furioso, Rimuru ordina di annientare il nemico. I demoni al suo servizio evolvono in massa e ha inizio la battaglia decisiva fra Tempest e l'Impero.",
      en: 'Enraged, Rimuru orders the enemy wiped out. The demons in their service evolve en masse, and the decisive battle between Tempest and the Empire begins.',
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('tempest', 'eastern-empire', 'dwargon'),
    characterIds: c('rimuru-tempest', 'diablo', 'testarossa', 'ultima', 'carrera', 'benimaru'),
    referenceStatus: 'verified',
    order: 9300,
    tags: ['risveglio', 'battaglia'],
  }),
  // vol. 15
  novel({
    id: 'evt-tsr-carrera-defeats-kondo',
    title: { it: 'Carrera contro Kondo', en: 'Carrera against Kondo' },
    description: {
      it: "Nel duello con Kondo, Carrera risveglia un'abilità suprema e rovescia le sorti. L'ufficiale, morente, le chiede di fermare l'imperatore.",
      en: 'In the duel with Kondo, Carrera awakens an ultimate skill and turns the tide. The dying officer asks her to stop the emperor.',
    },
    longDescription: {
      it: "È Agera a sfidare per primo l'ufficiale, ma Carrera prende il suo posto impugnando il compagno trasformato in spada. Con la pistola e un'esperienza da veterano Kondo annulla ogni incantesimo e le mozza un braccio. L'abilità nata in quel momento ribalta il duello, e la Primordiale accetta di esaudire l'ultima volontà dello sconfitto.",
      en: "Agera is the first to challenge the officer, but Carrera takes over, wielding her comrade turned into a sword. With his pistol and a veteran's experience Kondo cancels every spell and cuts off one of her arms. The skill born at that moment turns the duel around, and the Primordial agrees to grant the last wish of the defeated man.",
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('tempest', 'eastern-empire', 'dwargon'),
    characterIds: c('carrera', 'kondo', 'agera'),
    order: 9330,
    tags: ['battaglia', 'morte', 'risveglio'],
  }),
  // vol. 15
  novel({
    id: 'evt-tsr-rimuru-frees-veldora',
    title: { it: 'La liberazione di Veldora', en: 'The freeing of Veldora' },
    description: {
      it: "Rimuru affronta Veldora, controllato dal nemico, e con il nome Ciel l'abilità nata dal Great Sage prende coscienza. Divorandolo per salvarne il nucleo, lo slime lo libera ed evolve in una creatura della stirpe dei Veri Draghi.",
      en: 'Rimuru faces the enemy-controlled Veldora as the skill born from the Great Sage gains a mind of its own under the name Ciel. By devouring him to save his core, the slime sets him free and evolves into a being of the True Dragon kind.',
    },
    longDescription: {
      it: "Per salvare l'amico, Rimuru deve andare oltre i propri limiti. L'abilità che lo accompagna fin dalla caverna riceve un nome e diventa una coscienza a pieno titolo, Ciel. Con il suo aiuto lo slime sopraffà Velgrynd e recupera Veldora. L'evoluzione che ne segue pone Rimuru al livello dei Veri Draghi.",
      en: 'To save a friend, Rimuru has to go beyond all previous limits. The skill that has been there since the cave receives a name and becomes a full consciousness, Ciel. With that help the slime overpowers Velgrynd and recovers Veldora. The evolution that follows puts Rimuru on a level with the True Dragons.',
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('tempest', 'eastern-empire', 'dwargon'),
    characterIds: c('rimuru-tempest', 'veldora-tempest', 'velgrynd', 'great-sage'),
    order: 9360,
    tags: ['risveglio', 'naming', 'battaglia'],
  }),
  // vol. 15-16
  novel({
    id: 'evt-tsr-angels-raid-the-labyrinth',
    title: { it: 'Gli angeli assaltano il labirinto', en: 'The angels raid the labyrinth' },
    description: {
      it: "Mentre Rimuru è impegnato nello scontro decisivo, Zarario, Dino, Pico e Garasha assaltano il labirinto per uccidere Masayuki e catturare Ramiris. I difensori, Zegion su tutti, li costringono a ritirarsi.",
      en: 'While Rimuru is caught up in the decisive fight, Zarario, Dino, Pico and Garasha raid the labyrinth to kill Masayuki and seize Ramiris. The defenders, Zegion above all, force them to withdraw.',
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-labyrinth',
    nationIds: n('tempest'),
    characterIds: c('zarario', 'dino', 'pico', 'garasha', 'masayuki-honjo', 'zegion', 'kumara', 'beretta', 'ramiris', 'geld', 'charys', 'treyni'),
    order: 9390,
    tags: ['battaglia'],
  }),
  // vol. 15
  novel({
    id: 'evt-tsr-michael-takes-ludora',
    title: { it: 'Michael si rivela', en: 'Michael reveals itself' },
    description: {
      it: "L'imperatore colpisce Velgrynd: a muovere il suo corpo è ormai Michael, la sua stessa abilità suprema. Rimuru libera Velgrynd dal dominio, e Michael si ritira insieme a Feldway.",
      en: "The emperor strikes Velgrynd: it is now Michael, his own ultimate skill, that moves his body. Rimuru frees Velgrynd from its domination, and Michael withdraws together with Feldway.",
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('tempest', 'eastern-empire', 'dwargon'),
    characterIds: c('michael', 'ludora', 'velgrynd', 'feldway', 'rimuru-tempest'),
    order: 9420,
    tags: ['battaglia'],
  }),
  // vol. 16
  novel({
    id: 'evt-tsr-masayuki-becomes-emperor',
    title: { it: 'Masayuki imperatore e la triplice alleanza', en: 'Emperor Masayuki and the triple alliance' },
    description: {
      it: "Velgrynd ritrova in Masayuki l'anima di Ludora e lo riconosce come successore. Masayuki diventa il nuovo imperatore, con Tempest a sostenerlo, e nasce un'alleanza fra Tempest, Impero e Dwargon.",
      en: "Velgrynd finds Ludora's soul again in Masayuki and accepts him as successor. Masayuki becomes the new emperor, backed by Tempest, and an alliance is born between Tempest, the Empire and Dwargon.",
    },
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-rimuru-city',
    nationIds: n('tempest', 'eastern-empire', 'dwargon'),
    characterIds: c('velgrynd', 'masayuki-honjo', 'rimuru-tempest', 'gazel-dwargo', 'testarossa'),
    order: 9450,
    tags: ['alleanza', 'eastern-empire'],
  }),

  // --- La guerra fra angeli e demoni ---
  // vol. 18
  novel({
    id: 'evt-tsr-walpurgis-against-the-angels',
    title: { it: "Walpurgis contro l'esercito dei serafini", en: 'Walpurgis against the army of seraphim' },
    description: {
      it: "Con Michael che prepara l'invasione e Velzard caduta sotto il suo controllo, i re demoni dell'Octagram si riuniscono a Walpurgis per decidere come rispondere. Rimuru prepara Tempest alla guerra.",
      en: 'With Michael preparing an invasion and Velzard fallen under its control, the demon lords of the Octagram gather at Walpurgis to decide how to respond. Rimuru readies Tempest for war.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-ice-continent',
    nationIds: n('ice-continent'),
    characterIds: c('rimuru-tempest', 'guy-crimson', 'milim-nava', 'ramiris', 'leon-cromwell', 'luminous-valentine', 'dagruel', 'michael', 'velzard', 'raine', 'misery', 'carrion', 'frey'),
    referenceStatus: 'verified',
    order: 9500,
    tags: ['walpurgis', 'tenma-war'],
  }),
  // vol. 18-19
  novel({
    id: 'evt-tsr-leon-is-taken',
    title: { it: "Leon nelle mani di Feldway", en: 'Leon in the hands of Feldway' },
    description: {
      it: "Le forze angeliche prendono di mira Leon. Nonostante la resistenza, le trame di Feldway lo sottraggono agli alleati e lo pongono sotto il suo dominio.",
      en: "The angelic forces target Leon. Despite the resistance, Feldway's schemes take him from his allies and place him under their domination.",
    },
    longDescription: {
      it: "Sylvia, antica maestra di Leon, accorre in suo aiuto ma finisce per doverlo combattere quando Feldway ne soggioga la volontà insieme a quella di Kagali. Yuuki restituisce la ragione alla compagna; intanto dentro Footman si risveglia Jahil, il tiranno di un'altra epoca. La sua fiamma distrugge il castello di Leon, e di Yuuki e Laplace si perdono le tracce.",
      en: "Sylvia, Leon's former teacher, rushes to help him but ends up having to fight him when Feldway takes over his will along with Kagali's. Yuuki brings his companion back to her senses; meanwhile Jahil, the tyrant of another age, awakens inside Footman. His flames destroy Leon's castle, and all trace of Yuuki and Laplace is lost.",
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-el-dorado',
    nationIds: n('el-dorado'),
    characterIds: c('leon-cromwell', 'feldway', 'michael', 'kagali', 'sylvia', 'yuuki-kagurazaka', 'laplace', 'tear', 'footman', 'jahil'),
    referenceStatus: 'verified',
    order: 9540,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 19
  novel({
    id: 'evt-tsr-relief-of-el-dorado',
    title: { it: "I soccorsi a El Dorado", en: 'Relief reaches El Dorado' },
    description: {
      it: "Rimuru arriva a El Dorado con Benimaru, Ranga, Kumara e Souei quando i difensori sono allo stremo. I rinforzi ribaltano gli scontri e Feldway ordina la ritirata, portando Leon con sé.",
      en: 'Rimuru reaches El Dorado with Benimaru, Ranga, Kumara and Souei when the defenders are at the end of their strength. The reinforcements turn the fights around and Feldway orders a retreat, taking Leon along.',
    },
    longDescription: {
      it: "Rimuru divora la grande sfera di fuoco che sta per travolgere Kagali, poi si misura con Feldway senza che nessuno dei due riesca a prevalere, mentre Benimaru tiene a bada Jahil, molto più forte di lui. Ranga mette in fuga Vega, che stava massacrando i demoni di Guy. Kumara e Souei salvano i cavalieri di Leon battendo ciascuno uno dei guerrieri rinati al servizio di Feldway. Vega, prima di ritirarsi, divora la compagna ferita che Kumara aveva sconfitto e ne ruba i poteri.",
      en: "Rimuru devours the great ball of fire about to engulf Kagali, then faces Feldway without either of them gaining the upper hand, while Benimaru holds off Jahil, who is far stronger than he is. Ranga drives away Vega, who was slaughtering Guy's demons. Kumara and Souei save Leon's knights, each beating one of the reborn warriors in Feldway's service. Before withdrawing, Vega devours the wounded comrade Kumara had defeated and steals her powers.",
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-el-dorado',
    nationIds: n('el-dorado'),
    characterIds: c('rimuru-tempest', 'benimaru', 'ranga', 'kumara', 'souei', 'kagali', 'feldway', 'jahil', 'vega', 'leon-cromwell', 'sylvia', 'tear'),
    order: 9550,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 19
  novel({
    id: 'evt-tsr-attack-on-masayuki',
    title: { it: "L'assalto a Masayuki", en: 'The assault on Masayuki' },
    description: {
      it: "Michael punta a Masayuki, che porta l'anima di Ludora. Hinata, Testarossa e Velgrynd gli fanno scudo a Ingrassia, e Masayuki, con la forza dell'antico imperatore, costringe Feldway a ritirarsi.",
      en: "Michael goes after Masayuki, who carries Ludora's soul. Hinata, Testarossa and Velgrynd shield him in Ingrassia, and Masayuki, drawing on the old emperor's strength, forces Feldway to withdraw.",
    },
    longDescription: {
      it: "Reiner, posseduto da un mystic, uccide il re di Ingrassia con l'aiuto di Vega e fa ricadere la colpa su Hinata, con la complicità del principe Elric. Venom, Minitz, Bernie e Jiwu fanno da scorta a Masayuki e tengono a bada gli invasori. Vega trasforma Reiner e i suoi uomini in bestie mostruose, ma Masayuki richiama per qualche istante Granville, che affida a Hinata la sua spada: lei si risveglia come Eroe e cancella Reiner, e l'appoggio di Masayuki la scagiona davanti alla folla.",
      en: "Reiner, possessed by a mystic, kills the king of Ingrassia with the help of Vega and puts the blame on Hinata, with Prince Elric as an accomplice. Venom, Minitz, Bernie and Jiwu escort Masayuki and hold the invaders off. Vega turns Reiner and his men into monstrous beasts, but Masayuki calls Granville back for a few moments, and he entrusts his sword to Hinata: she awakens as a Hero and wipes Reiner out, and Masayuki's support clears her name before the crowd.",
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-ingrassia',
    nationIds: n('ingrassia'),
    characterIds: c('masayuki-honjo', 'hinata-sakaguchi', 'testarossa', 'velgrynd', 'feldway', 'ludora', 'vega', 'reiner', 'elric-von-ingrassia', 'venom', 'minitz', 'bernie', 'jiwu', 'moss', 'nikolaus-spertus', 'granville-rozzo'),
    order: 9580,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 19
  novel({
    id: 'evt-tsr-rimuru-defeats-michael',
    title: { it: 'Rimuru sconfigge Michael', en: 'Rimuru defeats Michael' },
    description: {
      it: "Rimuru affronta in duello Michael, il suo grande nemico, e lo sconfigge. Il potere di Michael viene assorbito dallo slime, ma la guerra continua su molti fronti.",
      en: 'Rimuru meets the archenemy Michael in a duel and defeats it. The slime absorbs its power, but the war goes on along many fronts.',
    },
    longDescription: {
      it: "Michael si crede invincibile grazie alle sue difese e alla capacità di agire in un tempo fermo. Rimuru riesce però a seguirlo in quella dimensione e abbatte ogni protezione. La distruzione di Michael chiude i conti con l'avversario che aveva preso il posto di Ludora, ma Feldway resta libero di agire.",
      en: 'Michael believes itself invincible thanks to its defences and its ability to act in stopped time. Rimuru, however, manages to follow it into that state and breaks every protection. Destroying Michael settles the score with the foe that had taken Ludora’s place, but Feldway remains free to act.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania'),
    characterIds: c('rimuru-tempest', 'michael'),
    referenceStatus: 'verified',
    order: 9620,
    tags: ['battaglia', 'morte', 'tenma-war'],
  }),
  // vol. 20
  novel({
    id: 'evt-tsr-milim-against-the-insectors',
    title: { it: 'Milim contro gli insector', en: 'Milim against the insectors' },
    description: {
      it: "Le schiere di Milim e gli insector di Zeranus si affrontano in una mischia furiosa. Dopo la caduta di uno dei loro capi, gli insector si ritirano.",
      en: "Milim's hosts and the insectors of Zeranus meet in a furious melee. After one of their leaders falls, the insectors withdraw.",
    },
    longDescription: {
      it: 'Esprit entra nel corpo di Phobio per tenere testa a Piriod, che si moltiplica a ogni ferita, mentre Frey e Gabiru vincono i rispettivi duelli. Rivelatasi madre di tutti gli insetti, Piriod travolge Carrion, Frey, Gobta e Ranga finché Carrera la annienta con il potere ereditato da Kondo. Zeranus allora si ritira, e Milim lo lascia andare.',
      en: 'Esprit enters the body of Phobio to stand up to Piriod, who multiplies with every wound, while Frey and Gabiru win their duels. Revealed as the mother of all the insects, Piriod overwhelms Carrion, Frey, Gobta and Ranga until Carrera annihilates her with the power inherited from Kondo. Zeranus then withdraws, and Milim lets him go.',
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-eurazania',
    nationIds: n('eurazania'),
    characterIds: c('milim-nava', 'zeranus', 'carrera', 'carrion', 'frey', 'gabiru', 'phobio', 'esprit', 'obela', 'gobta', 'ranga', 'middray'),
    order: 9660,
    tags: ['battaglia', 'morte', 'tenma-war'],
  }),
  // vol. 20
  novel({
    id: 'evt-tsr-velzard-freezes-the-battlefield',
    title: { it: 'Velzard congela il campo di battaglia', en: 'Velzard freezes the battlefield' },
    description: {
      it: "Quando la vittoria sembra andare a Milim, compare Velzard, che stravolge la situazione chiudendo tutto nel ghiaccio. Milim perde il controllo e comincia a devastare.",
      en: 'Just when victory seems to be going to Milim, Velzard appears and turns the situation upside down, encasing everything in ice. Milim loses control and begins to rampage.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-eurazania',
    nationIds: n('eurazania'),
    characterIds: c('velzard', 'milim-nava'),
    referenceStatus: 'verified',
    order: 9690,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 20
  novel({
    id: 'evt-tsr-rimuru-vanishes',
    title: { it: 'La scomparsa di Rimuru', en: 'Rimuru disappears' },
    description: {
      it: "Rimuru torna in campo per fermare Milim, che Feldway cerca di comandare. Un attacco lo scaglia oltre lo spazio e il tempo, e a Tempest giunge la notizia della sua scomparsa.",
      en: 'Rimuru returns to the field to stop Milim, whom Feldway is trying to command. An attack hurls the slime beyond space and time, and news of the disappearance reaches Tempest.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-eurazania',
    nationIds: n('eurazania'),
    characterIds: c('rimuru-tempest', 'milim-nava', 'feldway'),
    referenceStatus: 'verified',
    order: 9720,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 20-21
  novel({
    id: 'evt-tsr-veldora-stops-dagruel',
    title: { it: 'Veldora ferma Dagruel', en: 'Veldora stops Dagruel' },
    description: {
      it: "Dagruel sta per travolgere le difese di Luminous quando interviene Veldora. Dopo uno scontro durissimo il deserto morto torna fertile e il gigante, senza più ragioni per combattere, smette di lottare.",
      en: "Dagruel is about to overrun Luminous's defences when Veldora steps in. After a hard-fought battle the dead desert turns fertile, and the giant, with no reason left to fight, ends the struggle.",
    },
    longDescription: {
      it: "Lo scontro si accende lungo la grande muraglia che separa le terre aride dai paesi dell'Ovest. Adalman e Gadora scatenano le loro magie più potenti, i figli di Dagruel scelgono di combattere contro il padre, Albert incrocia la spada con Grasword. Nulla basta a fermare i giganti, e Luminous stessa è sul punto di cadere quando il drago si mette in mezzo.",
      en: 'The fighting breaks out along the great wall that separates the barren lands from the countries of the West. Adalman and Gadora unleash their most powerful spells, the sons of Dagruel choose to fight against their father, and Albert crosses swords with Grasword. Nothing is enough to stop the giants, and Luminous herself is about to fall when the dragon steps in.',
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-dhamargania',
    locationIds: ['loc-tsr-lubelius', 'loc-tsr-dhamargania'],
    nationIds: n('lubelius', 'dhamargania'),
    characterIds: c('veldora-tempest', 'dagruel', 'luminous-valentine', 'shion', 'ultima', 'adalman', 'albert', 'gadora', 'fenn'),
    order: 9750,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 21
  novel({
    id: 'evt-tsr-labyrinth-holds-without-rimuru',
    title: { it: 'Il labirinto resiste senza Rimuru', en: 'The labyrinth holds without Rimuru' },
    description: {
      it: "Convinti che Rimuru sia vivo, i compagni difendono il labirinto dagli angeli di Dino e da Vega, e Zegion sconfigge il re degli insetti Zeranus. Dino si libera dal dominio di Feldway.",
      en: "Convinced that Rimuru is alive, their companions defend the labyrinth against Dino's angels and Vega, and Zegion defeats the insect king Zeranus. Dino breaks free from Feldway's domination.",
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-labyrinth',
    nationIds: n('tempest'),
    characterIds: c('benimaru', 'zegion', 'diablo', 'shuna', 'ramiris', 'beretta', 'dino', 'pico', 'garasha', 'vega', 'zeranus'),
    order: 9780,
    tags: ['battaglia', 'morte', 'tenma-war'],
  }),
  // vol. 22
  novel({
    id: 'evt-tsr-ivalage-awakens',
    title: { it: 'Il risveglio di Ivalage', en: 'Ivalage awakens' },
    description: {
      it: "Ivalage, il Drago Distruttore di Mondi, si desta del tutto e muove contro il mondo con le sue creature. Un'armata alleata si raduna ai margini del deserto per fermarla.",
      en: 'Ivalage, the World-Destroyer Dragon, wakes fully and moves against the world with her creatures. An allied army gathers on the edge of the desert to stop her.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania'),
    characterIds: c('ivalage', 'luminous-valentine', 'hinata-sakaguchi', 'velgrynd'),
    referenceStatus: 'verified',
    order: 9840,
    tags: ['tenma-war'],
  }),
  // vol. 22
  novel({
    id: 'evt-tsr-rimuru-returns',
    title: { it: 'Il ritorno di Rimuru', en: 'Rimuru returns' },
    description: {
      it: "Rimuru ricompare davanti a Milim ancora fuori controllo e le restituisce la lucidità. Il suo ritorno cambia le sorti della guerra.",
      en: 'Rimuru reappears before the still rampaging Milim and brings her back to her senses. The return changes the course of the war.',
    },
    arcId: 'arc-tsr-tenma-war',
    referenceStatus: 'verified',
    locationId: 'loc-tsr-thalion',
    nationIds: n('thalion'),
    characterIds: c('rimuru-tempest', 'milim-nava'),
    order: 9870,
    tags: ['tenma-war'],
  }),
  // vol. 23
  novel({
    id: 'evt-tsr-veldanava-returns',
    title: { it: 'Il ritorno di Veldanava', en: 'The return of Veldanava' },
    description: {
      it: "Il creatore del mondo riappare e dichiara di volerlo distruggere per rifarlo da capo. Chi lo aveva atteso, come Feldway, si trova a contrastarlo, e Rimuru lo affronta in duello.",
      en: 'The creator of the world reappears and declares an intention to destroy it and make it anew. Those who had awaited him, Feldway among them, find themselves opposing him, and Rimuru meets him in a duel.',
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania'),
    characterIds: c('veldanava', 'feldway', 'dino', 'rimuru-tempest'),
    order: 9930,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 23
  novel({
    id: 'evt-tsr-final-battle-against-ivalage',
    title: { it: "L'ultima battaglia", en: 'The last battle' },
    description: {
      it: "Ivalage assorbe Veldanava e raggiunge una potenza senza precedenti. Rimuru la abbatte con il suo colpo più forte, ponendo fine alla guerra.",
      en: "Ivalage absorbs Veldanava and reaches unprecedented power. Rimuru brings her down with the slime's mightiest attack, ending the war.",
    },
    longDescription: {
      it: "La fusione fra la distruttrice e il creatore dà vita a una minaccia capace di cancellare il mondo. Mentre gli alleati ne contengono gli effetti, Rimuru gioca tutto in un solo attacco e la annienta. A guerra finita Guy propone Rimuru come grande re demone e gli altri re demoni lo approvano.",
      en: "The fusion of destroyer and creator gives rise to a threat that could erase the world. While the allies contain its effects, Rimuru stakes everything on a single attack and destroys it. When the war is over, Guy puts Rimuru forward as great demon lord and the other demon lords agree.",
    },
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania'),
    characterIds: c('rimuru-tempest', 'ivalage', 'veldanava', 'guy-crimson', 'milim-nava', 'ramiris', 'luminous-valentine', 'benimaru', 'jahil', 'ultima', 'carrera'),
    order: 9970,
    tags: ['battaglia', 'morte', 'tenma-war'],
  }),
];
