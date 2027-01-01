import type { Localizable, Route, RouteStep } from '@/types';

const L = (it: string, en: string): Localizable => ({ it, en });

/** Tappa: luogo, arco, evento, etichetta e testo (id senza prefisso). */
type Step = [loc: string, arc: string, evt: string, label: Localizable, text: Localizable];

const steps = (list: Step[]): RouteStep[] =>
  list.map(([loc, arc, evt, label, description], i) => ({
    order: i + 1,
    locationId: `loc-tsr-${loc}`,
    arcId: `arc-tsr-${arc}`,
    eventId: `evt-tsr-${evt}`,
    label,
    description,
  }));

const c = (...ids: string[]) => ids.map((id) => `char-tsr-${id}`);

/**
 * Percorsi di That Time I Got Reincarnated as a Slime scritti a mano: ogni tappa è un evento del dataset nel luogo in
 * cui avviene, e la tappa precedente racconta come ci si arriva. Gli altri personaggi principali ricevono un percorso
 * derivato (`autoJourneys.ts`).
 */
export const tsrRoutes: Route[] = [
  {
    id: 'route-tsr-rimuru-journey',
    worldId: 'world-tensura',
    type: 'character',
    name: "Rimuru's journey",
    localizedName: L('Il cammino di Rimuru', "Rimuru's journey"),
    group: L('Personaggi', 'Characters'),
    description: L(
      "Da slime appena nato in una caverna a re demone e capo di una nazione: le tappe con cui Rimuru fa di Tempest un Paese con cui tutti devono trattare.",
      'From a slime newly born in a cave to Demon Lord and head of a nation: the steps by which Rimuru turns Tempest into a country everyone has to deal with.',
    ),
    protagonistCharacterIds: c('rimuru-tempest'),
    primaryCharacterIds: c('rimuru-tempest'),
    relatedCharacterIds: c('veldora-tempest', 'great-sage', 'benimaru', 'shion', 'milim-nava', 'hinata-sakaguchi'),
    steps: steps([
      ['sealed-cave', 'rise-of-the-slime', 'pact-with-veldora', L('Grotta del sigillo', 'Sealed Cave'), L("L'incontro con Veldora: i due si danno un nome a vicenda e lo slime inghiotte il drago per scioglierne il sigillo.", 'The meeting with Veldora: the two name each other, and the slime swallows the dragon in order to undo the seal.')],
      ['dwargon', 'rise-of-the-slime', 'craftsmen-from-dwargon', L('Dwargon', 'Dwargon'), L('Protetto il villaggio dei goblin, Rimuru cerca artigiani fra i nani e torna nella foresta con Kaijin e i suoi.', 'With the goblin village safe, Rimuru looks for craftsmen among the dwarves and returns to the forest with Kaijin and his group.')],
      ['lizardmen-domain', 'great-forest-turmoil', 'defeat-of-orc-disaster', L("Paludi dei Lizardmen", "Lizardmen's marshes"), L("Con gli ogre al suo fianco ferma l'armata degli orchi e divora l'Orc Disaster, facendosi carico delle sue colpe.", 'With the ogres at its side the slime stops the orc army and devours the Orc Disaster, taking its sins upon itself.')],
      ['rimuru-city', 'demon-lord-milim', 'treaty-with-gazel', L('Città di Rimuru', 'City of Rimuru'), L('Re Gazel mette alla prova lo slime con la spada e gli propone un trattato: nasce la Federazione di Jura Tempest.', 'King Gazel tests the slime with the sword and offers a treaty: the Jura Tempest Federation is born.')],
      ['freedom-academy', 'royal-capital-life', 'shizu-class-in-ingrassia', L('Accademia della Libertà', 'Freedom Academy'), L("Per mantenere la promessa fatta a Shizu, Rimuru diventa l'insegnante dei bambini evocati.", 'To keep the promise made to Shizu, Rimuru becomes the teacher of the summoned children.')],
      ['dwelling-of-the-spirits', 'royal-capital-life', 'children-saved', L('Dimora degli Spiriti', 'Dwelling of the Spirits'), L('Nel labirinto di Ramiris i bambini ricevono ciascuno uno spirito e sono salvi.', "In Ramiris's labyrinth each of the children receives a spirit, and they are safe.")],
      ['rimuru-city', 'birth-of-a-demon-lord', 'rimuru-becomes-demon-lord', L('Città di Rimuru', 'City of Rimuru'), L("Tornato fra le macerie lasciate da Falmuth, stermina l'esercito invasore, diventa re demone e riporta in vita Shion e gli altri.", 'Back amid the ruin left by Falmuth, Rimuru wipes out the invading army, becomes a Demon Lord and brings Shion and the others back to life.')],
      ['jura-forest', 'saint-and-demon', 'rimuru-hinata-duel', L('Foresta di Jura', 'Great Forest of Jura'), L('Il secondo duello con Hinata scioglie il malinteso nato con la morte di Shizu.', "The second duel with Hinata clears up the misunderstanding born of Shizu's death.")],
      ['rimuru-city', 'founders-festival', 'founders-festival-opens', L('Festival di fondazione', 'Founding festival'), L('Tempest si presenta al mondo con concerti, un torneo e un labirinto aperto agli avventurieri.', 'Tempest presents itself to the world with concerts, a tournament and a labyrinth open to adventurers.')],
      ['ingrassia', 'council-of-the-west', 'tempest-joins-council', L("Concilio dell'Ovest", 'Council of the West'), L('A Ingrassia spezza il controllo esercitato sui delegati e ottiene un posto fra le nazioni umane.', 'In Ingrassia Rimuru breaks the hold over the delegates and wins a place among the human nations.')],
      ['amrita', 'council-of-the-west', 'mariabel-death', L('Amrita', 'Amrita'), L('Nella città elfica sepolta cade la trappola di Mariabel, e Yuuki ne approfitta.', "In the buried elven city Mariabel's trap fails, and Yuuki takes advantage of it.")],
      ['lubelius', 'turmoil-in-the-west', 'chloe-and-hinata-awaken', L('Lubelius', 'Lubelius'), L("Dopo l'attacco di Granville, Rimuru raggiunge la coscienza di Chronoa e riporta indietro Chloe e Hinata.", "After Granville's attack Rimuru reaches into Chronoa's mind and brings Chloe and Hinata back.")],
    ]),
    color: '#3aa7d6',
    canonStatus: 'canon',
    referenceStatus: 'verified',
    tags: ['rimuru', 'tempest'],
  },
  {
    id: 'route-tsr-hinata-journey',
    worldId: 'world-tensura',
    type: 'character',
    name: "Hinata's path",
    localizedName: L('La strada di Hinata', "Hinata's path"),
    group: L('Personaggi', 'Characters'),
    description: L(
      "La paladina che voleva uccidere Rimuru impara a dubitare di chi la guida, fino a mettersi fra Granville e i bambini di Shizu.",
      "The paladin who set out to kill Rimuru learns to doubt those who guide her, until she stands between Granville and Shizu's children.",
    ),
    protagonistCharacterIds: c('hinata-sakaguchi'),
    primaryCharacterIds: c('hinata-sakaguchi'),
    relatedCharacterIds: c('rimuru-tempest', 'luminous-valentine', 'chloe-aubert', 'granville-rozzo'),
    steps: steps([
      ['lubelius', 'saint-and-demon', 'hinata-learns-rimuru-alive', L('Lubelius', 'Lubelius'), L("Scopre che lo slime è sopravvissuto al suo agguato ed è diventato re demone.", 'She discovers that the slime survived her ambush and has become a Demon Lord.')],
      ['jura-forest', 'saint-and-demon', 'rimuru-hinata-duel', L('Foresta di Jura', 'Great Forest of Jura'), L('Parte per trattare, ma un messaggio manomesso la costringe a battersi di nuovo con Rimuru.', 'She sets out to negotiate, but a tampered message forces her to fight Rimuru again.')],
      ['rimuru-city', 'saint-and-demon', 'peace-with-lubelius', L('Città di Rimuru', 'City of Rimuru'), L("Ricostruito l'inganno, fa la pace con lo slime e riceve in dono una nuova spada.", 'Once the deception is pieced together, she makes peace with the slime and receives a new sword as a gift.')],
      ['ingrassia', 'council-of-the-west', 'tempest-joins-council', L("Concilio dell'Ovest", 'Council of the West'), L('A Ingrassia batte il campione del principe Elric, al fianco di Shuna e Rimuru.', "In Ingrassia she beats Prince Elric's champion, alongside Shuna and Rimuru.")],
      ['lubelius', 'turmoil-in-the-west', 'hinata-falls-chloe-vanishes', L('Cattedrale di Lubelius', 'Cathedral of Lubelius'), L("Fa scudo a Chloe contro il colpo di Granville e ne resta ferita a morte; la sua anima segue la bambina nel passato.", "She shields Chloe from Granville's blow and is mortally wounded; her soul follows the girl into the past.")],
      ['lubelius', 'turmoil-in-the-west', 'chloe-and-hinata-awaken', L('Lubelius', 'Lubelius'), L("Rimuru e l'anima di Shizu la riportano indietro insieme a Chloe.", "Rimuru and Shizu's soul bring her back together with Chloe.")],
    ]),
    color: '#8f7ad6',
    canonStatus: 'canon',
    referenceStatus: 'verified',
    tags: ['hinata', 'lubelius'],
  },
  {
    id: 'route-tsr-rozzo-plot',
    worldId: 'world-tensura',
    type: 'narrative',
    name: 'The Rozzo plot',
    localizedName: L('La trama dei Rozzo', 'The Rozzo plot'),
    group: L('Trame e guerre', 'Plots and wars'),
    description: L(
      "Granville e Mariabel provano a fermare Tempest con il denaro, poi con la politica e infine con la forza.",
      'Granville and Mariabel try to stop Tempest with money, then with politics and finally by force.',
    ),
    protagonistCharacterIds: c('granville-rozzo', 'mariabel-rozzo'),
    primaryCharacterIds: c('granville-rozzo', 'mariabel-rozzo'),
    relatedCharacterIds: c('rimuru-tempest', 'yuuki-kagurazaka', 'luminous-valentine', 'chloe-aubert'),
    steps: steps([
      ['rimuru-city', 'founders-festival', 'rozzo-coin-trap-fails', L('La trappola delle monete', 'The coin trap'), L('I mercanti pretendono monete dei nani per indebitare Tempest, ma Elmesia presta il suo oro a Rimuru.', 'Merchants demand dwarven coins to push Tempest into debt, but Elmesia supplies Rimuru with her gold.')],
      ['ingrassia', 'council-of-the-west', 'tempest-joins-council', L('I delegati manipolati', 'The manipulated delegates'), L("Al Concilio dell'Ovest i desideri dei delegati sono pilotati: Rimuru scioglie l'influsso.", "At the Council of the West the delegates' desires are being steered: Rimuru breaks the influence.")],
      ['ingrassia', 'council-of-the-west', 'mariabel-identified', L('Il volto dietro la manovra', 'The face behind the scheme'), L("Le indagini di Souei portano fino a Mariabel.", "Souei's investigation leads to Mariabel.")],
      ['amrita', 'council-of-the-west', 'mariabel-death', L('Amrita', 'Amrita'), L('Il potere di Mariabel non piega Rimuru, e Yuuki la uccide per prenderselo.', "Mariabel's power does not bend Rimuru, and Yuuki kills her to take it.")],
      ['lubelius', 'turmoil-in-the-west', 'granville-attacks-lubelius', L('L’assalto a Lubelius', 'The assault on Lubelius'), L('Persa la nipote, Granville attacca la cattedrale di Luminous durante il concerto.', "With his granddaughter gone, Granville attacks Luminous's cathedral during the concert.")],
      ['lubelius', 'turmoil-in-the-west', 'granville-death', L('La fine di Granville', "Granville's end"), L('Sconfitto da Luminous, le affida qualcosa per Chloe e si dissolve.', 'Defeated by Luminous, he entrusts her with something for Chloe and fades away.')],
    ]),
    color: '#d9a441',
    lineStyle: 'dashed',
    canonStatus: 'canon',
    referenceStatus: 'verified',
    tags: ['rozzo', 'concilio'],
  },
  {
    id: 'route-tsr-imperial-war',
    worldId: 'world-tensura',
    type: 'war_front',
    name: 'The war with the Eastern Empire',
    localizedName: L("La guerra con l'Impero d'Oriente", 'The war with the Eastern Empire'),
    group: L('Trame e guerre', 'Plots and wars'),
    description: L(
      "Il fronte della guerra raccontata nella light novel: dalla decisione di Ludora al labirinto che inghiotte l'invasione, fino alla marcia di Rimuru sulla capitale.",
      "The front of the war told in the light novel: from Ludora's decision to the labyrinth that swallows the invasion, and on to Rimuru's march on the capital.",
    ),
    protagonistCharacterIds: c('rimuru-tempest', 'ludora'),
    primaryCharacterIds: c('rimuru-tempest', 'ludora'),
    relatedCharacterIds: c('caligulio', 'testarossa', 'ultima', 'zegion', 'velgrynd'),
    steps: steps([
      ['eastern-empire', 'empire-invasion', 'ludora-orders-the-campaign', L("Impero d'Oriente", 'Eastern Empire'), L("L'imperatore Ludora autorizza i corpi d'armata a muoversi verso occidente.", 'Emperor Ludora authorises the army corps to move west.')],
      ['jura-forest', 'empire-invasion', 'primordials-crush-the-front', L('Foresta di Jura', 'Great Forest of Jura'), L("Testarossa e Ultima travolgono la prima linea dell'invasione.", "Testarossa and Ultima overwhelm the invasion's front line.")],
      ['labyrinth', 'empire-invasion', 'massacre-in-the-labyrinth', L('Labirinto di Tempest', "Tempest's labyrinth"), L('Il grosso dell’armata entra nel labirinto, dove la capitale è stata messa al riparo, e non ne esce.', 'The bulk of the army enters the labyrinth, where the capital has been moved to safety, and never comes out.')],
      ['eastern-empire', 'clash-of-dragons-and-demons', 'march-on-the-imperial-capital', L('Verso la capitale imperiale', 'Towards the imperial capital'), L('Rimuru porta la guerra in casa del nemico, dove lo attendono avversari di tutt’altro livello.', "Rimuru takes the war to the enemy's home, where opponents of an entirely different level are waiting.")],
    ]),
    color: '#c83a3a',
    lineStyle: 'dashed',
    canonStatus: 'novel',
    referenceStatus: 'verified',
    tags: ['eastern-empire', 'guerra'],
  },
];
