import type { StoryArc } from '@/types';

/**
 * Il manga non ha titoli di arco stampati. I nomi seguono, dove esiste, la divisione in saghe
 * dell'AUTORE nella web novel (indice di Shōsetsuka ni Narō: 地位向上編, 森の騒乱編, 王都生活編, 魔王誕生編,
 * 聖魔対立編, 魔都開国編); «Il re demone Milim», «Walpurgis», «Il Concilio dell'Ovest» e «Tumulti a ovest»
 * sono nomi descrittivi (gli ultimi due dai titoli dei capitoli 121-124 e 138-140).
 * Ogni arco coincide con un volume intero della light novel (due per il festival), ciascuno con il proprio
 * nome nelle guide ufficiali 8.5 e 13.5 (S23). Gli intervalli di capitoli ed episodi sono l'allineamento tra i
 * titoli dei capitoli (Wikipedia en/it) e le trame degli episodi (Wikipedia en). Il capitolo 140 è l'ultimo del volume 32: l'ultimo arco è ancora aperto
 * nel manga, mentre l'anime lo copre fino all'episodio 96.
 * Gli `eventIds` sono derivati dagli eventi in `index.ts`.
 */
const arc = (a: Omit<StoryArc, 'worldId' | 'canon' | 'canonStatus' | 'referenceStatus'>): StoryArc => ({
  worldId: 'world-tensura',
  canon: 'canon',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...a,
});

const c = (...ids: string[]) => ids.map((id) => `char-tsr-${id}`);

export const tsrArcs: StoryArc[] = [
  arc({
    id: 'arc-tsr-rise-of-the-slime',
    name: 'Rise of the Slime',
    localizedName: { it: "L'ascesa dello slime", en: 'Rise of the Slime' },
    period: { it: 'Volumi 1-2 (capp. 1-10); light novel, volume 1', en: 'Volumes 1-2 (ch. 1-10); light novel, volume 1' },
    order: 1,
    description: {
      it: "Satoru Mikami muore accoltellato e rinasce slime in una caverna di un altro mondo. Stringe amicizia con il drago Veldora, protegge un villaggio di goblin e incontra Shizu, da cui eredita una forma umana.",
      en: 'Satoru Mikami is stabbed to death and reborn as a slime in a cave of another world. The slime befriends the dragon Veldora, protects a goblin village and meets Shizu, inheriting a human form from her.',
    },
    longDescription: {
      it: "Con il nome di Rimuru Tempest, ricevuto da Veldora, lo slime esce dalla caverna e sconfigge il capo dei lupi che minacciano i goblin. Dando un nome a goblin e lupi li fa evolvere, e il villaggio comincia a crescere. Per trovare artigiani Rimuru va nel regno nanico di Dwargon: un processo finisce davanti al re Gazel, ma Kaijin e i suoi compagni lo seguono nella foresta. L'incontro con Shizu, evocata dal Giappone durante la guerra, si chiude con lo scontro contro Ifrit, lo spirito di fuoco che la possiede, e con le sue ultime volontà.",
      en: 'Named Rimuru Tempest by Veldora, the slime leaves the cave and defeats the leader of the wolves threatening the goblins. Naming the goblins and wolves makes them evolve, and the village starts to grow. Looking for craftsmen, Rimuru travels to the dwarven kingdom of Dwargon: a trial ends up before King Gazel, but Kaijin and his companions follow the slime back to the forest. The meeting with Shizu, summoned from wartime Japan, ends with the fight against Ifrit, the fire spirit possessing her, and with her last wishes.',
    },
    characterIds: c('rimuru-tempest', 'veldora-tempest', 'great-sage', 'rigurd', 'gobta', 'ranga', 'kaijin', 'vesta', 'gazel-dwargo', 'shizue-izawa', 'kabal', 'elen-grimwald', 'gido'),
    mangaChapters: ['1-10'],
    animeEpisodes: ['1-8'],
    tags: ['manga', 'anime-s1'],
  }),
  arc({
    id: 'arc-tsr-great-forest-turmoil',
    name: 'Turmoil in the Great Forest',
    localizedName: { it: 'Tumulti nella grande foresta', en: 'Turmoil in the Great Forest' },
    period: { it: 'Volumi 2-5 (capp. 11-27); light novel, volume 2', en: 'Volumes 2-5 (ch. 11-27); light novel, volume 2' },
    order: 2,
    description: {
      it: "Un'armata di orchi guidata da un Orc Lord invade la Foresta di Jura. Rimuru accoglie sei ogre sopravvissuti, si allea con i Lizardmen e affronta l'Orc Disaster.",
      en: 'An orc army led by an Orc Lord invades the Forest of Jura. Rimuru takes in six surviving ogres, allies with the lizardmen and faces the Orc Disaster.',
    },
    longDescription: {
      it: "Gli ogre che attaccano Rimuru credono che sia responsabile della distruzione del loro villaggio; chiarito l'equivoco, ricevono un nome e diventano Benimaru, Shuna, Shion, Souei, Hakuro e Kurobe. La driade Treyni chiede a Rimuru di fermare l'Orc Lord, la cui abilità spinge gli orchi a una fame senza fine. Tra i Lizardmen, Gabiru rovescia il padre e porta i suoi in una battaglia persa. Gelmud, che ha creato l'Orc Lord, viene divorato dalla sua stessa creatura, che si evolve in Orc Disaster e cade infine contro Rimuru. Le razze della foresta si uniscono nell'Alleanza della Foresta di Jura.",
      en: "The ogres who attack Rimuru believe the slime destroyed their village; once the misunderstanding is cleared up, they receive names and become Benimaru, Shuna, Shion, Souei, Hakuro and Kurobe. The dryad Treyni asks Rimuru to stop the Orc Lord, whose skill drives the orcs to endless hunger. Among the lizardmen, Gabiru overthrows his father and leads his warriors into a losing battle. Gelmud, who created the Orc Lord, is devoured by his own creature, which evolves into the Orc Disaster and finally falls to Rimuru. The races of the forest unite in the Jura Forest Alliance.",
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'benimaru', 'shuna', 'shion', 'souei', 'hakuro', 'kurobe', 'ranga', 'gobta', 'rigurd', 'gabiru', 'souka', 'abil', 'treyni', 'gelmud', 'laplace', 'orc-disaster', 'geld'),
    mangaChapters: ['11-27'],
    animeEpisodes: ['9-15'],
    tags: ['manga', 'anime-s1', 'orc-disaster'],
  }),
  arc({
    id: 'arc-tsr-demon-lord-milim',
    name: 'Demon Lord Milim',
    localizedName: { it: 'Il re demone Milim', en: 'Demon Lord Milim' },
    period: { it: 'Volumi 6-8 (capp. 28-39); light novel, volume 3', en: 'Volumes 6-8 (ch. 28-39); light novel, volume 3' },
    order: 3,
    description: {
      it: "La crescita della città dei mostri attira re e re demoni. Milim Nava piomba nella foresta e diventa amica di Rimuru, mentre una trama porta al risveglio di Charybdis.",
      en: 'The growing town of monsters draws the attention of kings and demon lords. Milim Nava storms into the forest and befriends Rimuru, while a plot leads to the awakening of Charybdis.',
    },
    longDescription: {
      it: "Il re Gazel stringe un'alleanza con Rimuru e Vesta, pentito, si unisce ai ricercatori della città. Milim, fra i re demoni più antichi, viene conquistata con il miele e resta a vivere nel villaggio. Youm e i suoi accettano di prendersi il merito della vittoria sull'Orc Lord. Umiliato da Milim, il Beastketeer Phobio si lascia convincere da Footman e Tear a ospitare Charybdis nel proprio corpo. La creatura ha come vero bersaglio Milim, che la distrugge risparmiando Phobio; il re demone Carrion sigla un patto di non aggressione con Tempest.",
      en: "King Gazel forms an alliance with Rimuru, and a repentant Vesta joins the town's researchers. Milim, one of the oldest demon lords, is won over with honey and stays to live in the village. Youm and his men agree to take credit for the victory over the Orc Lord. Humiliated by Milim, the Beastketeer Phobio lets Footman and Tear talk him into hosting Charybdis in his own body. The creature's real target is Milim, who destroys it while sparing Phobio; the demon lord Carrion then signs a non-aggression pact with Tempest.",
    },
    characterIds: c('rimuru-tempest', 'milim-nava', 'gazel-dwargo', 'vesta', 'kaijin', 'gabiru', 'youm', 'fuze', 'phobio', 'carrion', 'clayman', 'frey', 'footman', 'tear', 'treyni', 'charybdis'),
    mangaChapters: ['28-39'],
    animeEpisodes: ['16-19'],
    tags: ['manga', 'anime-s1', 'charybdis'],
  }),
  arc({
    id: 'arc-tsr-royal-capital-life',
    name: 'Life in the Royal Capital',
    localizedName: { it: 'Vita nella capitale', en: 'Life in the Royal Capital' },
    period: { it: 'Volumi 9-11 (capp. 40-52); light novel, volume 4', en: 'Volumes 9-11 (ch. 40-52); light novel, volume 4' },
    order: 4,
    description: {
      it: "Tempest apre relazioni con Eurazania e Dwargon; Rimuru viaggia fino a Ingrassia per onorare la promessa fatta a Shizu e salvare i suoi cinque allievi.",
      en: 'Tempest opens relations with Eurazania and Dwargon; Rimuru travels to Ingrassia to honour the promise made to Shizu and save her five students.',
    },
    longDescription: {
      it: "Dopo gli scambi con il regno delle bestie e la visita ufficiale a Gazel, Rimuru attraversa Blumund e raggiunge la capitale di Ingrassia. Yuuki Kagurazaka gli affida la classe di Shizu: Kenya, Ryota, Gale, Alice e Chloe sono stati evocati in modo imperfetto e la loro energia li ucciderà entro pochi anni. L'unica speranza è legarli a spiriti superiori, perciò Rimuru li guida nella Dimora degli Spiriti, dove incontra il re demone Ramiris. I cinque si salvano, ma l'essere che si unisce a Chloe resta un mistero. L'anime racconta questi fatti in ordine diverso.",
      en: "After the exchanges with the beast kingdom and the official visit to Gazel, Rimuru crosses Blumund and reaches the capital of Ingrassia. Yuuki Kagurazaka entrusts Shizu's class to the slime: Kenya, Ryota, Gale, Alice and Chloe were summoned imperfectly and their own energy will kill them within a few years. Their only hope is to be bound to greater spirits, so Rimuru leads them into the Dwelling of the Spirits and meets the demon lord Ramiris. All five are saved, but the being that joins Chloe remains a mystery. The anime tells these events in a different order.",
    },
    characterIds: c('rimuru-tempest', 'ranga', 'yuuki-kagurazaka', 'kenya-misaki', 'ryota-sekiguchi', 'gale-gibson', 'alice-rondo', 'chloe-aubert', 'ramiris', 'beretta', 'treyni', 'gard-mjollmile', 'fuze', 'gazel-dwargo', 'suphia', 'albis', 'shion'),
    mangaChapters: ['40-52'],
    animeEpisodes: ['20-27'],
    tags: ['manga', 'anime-s1', 'anime-s2', 'ingrassia'],
  }),
  arc({
    id: 'arc-tsr-birth-of-a-demon-lord',
    name: 'Birth of a Demon Lord',
    localizedName: { it: 'La nascita di un re demone', en: 'Birth of a Demon Lord' },
    period: { it: 'Volumi 12-16 (capp. 53-71); light novel, volume 5', en: 'Volumes 12-16 (ch. 53-71); light novel, volume 5' },
    order: 5,
    description: {
      it: "Falmuth attacca Tempest mentre Rimuru è lontano, e Shion è fra le vittime. Per riportare in vita i suoi, Rimuru annienta l'esercito invasore e diventa un vero re demone.",
      en: 'Falmuth attacks Tempest while Rimuru is away, and Shion is among the victims. To bring them back, Rimuru wipes out the invading army and becomes a true demon lord.',
    },
    longDescription: {
      it: "Clayman costringe la strega Mjurran a soffocare la magia in città, mentre Falmuth, con l'appoggio della Chiesa, alza una seconda barriera e vi manda tre Otherworlder asserviti. Sulla via del ritorno Rimuru è fermato da Hinata Sakaguchi, convinta che abbia ucciso Shizu, e si salva con un doppio. Dal gruppo di Kabal apprende che un re demone appena nato può riportare in vita i caduti. Con Megiddo Rimuru stermina l'armata nemica e compie la trasformazione; i morti tornano in vita, il demone che sarà chiamato Diablo entra al suo servizio e Veldora viene liberato. Intanto Milim ha distrutto Eurazania.",
      en: 'Clayman forces the witch Mjurran to smother magic in the town, while Falmuth, backed by the Church, raises a second barrier and sends in three enslaved Otherworlders. On the way home Rimuru is stopped by Hinata Sakaguchi, who is convinced that the slime killed Shizu, and escapes by using a double. From Kabal\'s party comes the news that a newly born demon lord can bring the fallen back to life. With Megiddo Rimuru destroys the enemy army and completes the transformation; the dead return to life, the demon who will be named Diablo enters the service of Tempest and Veldora is set free. Meanwhile Milim has destroyed Eurazania.',
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'veldora-tempest', 'shion', 'benimaru', 'shuna', 'souei', 'hakuro', 'gobta', 'rigurd', 'geld', 'gabiru', 'ranga', 'diablo', 'mjurran', 'youm', 'grucius', 'clayman', 'hinata-sakaguchi', 'edmaris', 'reyhiem', 'razen', 'shogo-taguchi', 'kyoya-tachibana', 'kirara-mizutani', 'elen-grimwald', 'milim-nava', 'carrion', 'frey'),
    mangaChapters: ['53-71'],
    animeEpisodes: ['28-36'],
    tags: ['manga', 'anime-s2', 'falmuth'],
  }),
  arc({
    id: 'arc-tsr-walpurgis',
    name: 'Walpurgis',
    localizedName: { it: 'Walpurgis', en: 'Walpurgis' },
    period: { it: 'Volumi 16-19 (capp. 72-86); light novel, volume 6', en: 'Volumes 16-19 (ch. 72-86); light novel, volume 6' },
    order: 6,
    description: {
      it: "Tempest tiene la prima conferenza con i suoi alleati umani e dichiara guerra a Clayman. Al banchetto dei re demoni Rimuru lo smaschera e nasce l'Octagram.",
      en: 'Tempest holds its first conference with its human allies and goes to war with Clayman. At the banquet of the demon lords Rimuru exposes him, and the Octagram is born.',
    },
    longDescription: {
      it: "Ramiris avverte Rimuru che Clayman ha convocato Walpurgis per farlo eliminare. L'esercito di Clayman, comandato da Yamza, punta però sui profughi di Eurazania: Benimaru, Geld e i Beastketeer lo schiacciano, mentre Shuna affronta il wight Adalman. Davanti agli altri re demoni Clayman accusa Carrion e Rimuru, ma Milim non è mai stata sotto il suo controllo. Rimuru lo divora; Carrion e Frey rinunciano al trono per servire Milim, e Luminous Valentine deve svelare che Roy era solo la sua controfigura. I Dieci Grandi Re Demoni diventano otto, con Rimuru fra loro.",
      en: "Ramiris warns Rimuru that Clayman has called Walpurgis to have the slime eliminated. Clayman's army, commanded by Yamza, is really aiming at the refugees of Eurazania: Benimaru, Geld and the Beastketeers crush it, while Shuna faces the wight Adalman. Before the other demon lords Clayman accuses Carrion and Rimuru, but Milim was never under his control. Rimuru devours him; Carrion and Frey give up their thrones to serve Milim, and Luminous Valentine has to reveal that Roy was only her stand-in. The Ten Great Demon Lords become eight, with Rimuru among them.",
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'veldora-tempest', 'shion', 'shuna', 'souei', 'hakuro', 'benimaru', 'geld', 'gabiru', 'gobta', 'ranga', 'diablo', 'ramiris', 'beretta', 'treyni', 'milim-nava', 'clayman', 'carrion', 'frey', 'guy-crimson', 'leon-cromwell', 'dagruel', 'dino', 'luminous-valentine', 'roy-valentine', 'yamza', 'adalman', 'kumara', 'albis', 'suphia', 'phobio', 'middray', 'mjurran', 'youm', 'gazel-dwargo', 'elalude-grimwald', 'laplace', 'kagali', 'yuuki-kagurazaka'),
    mangaChapters: ['72-86'],
    animeEpisodes: ['37-48'],
    tags: ['manga', 'anime-s2', 'octagram'],
  }),
  arc({
    id: 'arc-tsr-saint-and-demon',
    name: 'Clash of Saint and Demon',
    localizedName: { it: 'Lo scontro tra sacro e demoniaco', en: 'Clash of Saint and Demon' },
    period: { it: 'Volumi 19-22 (capp. 87-101); light novel, volume 7', en: 'Volumes 19-22 (ch. 87-101); light novel, volume 7' },
    order: 7,
    description: {
      it: "Un messaggio manomesso spinge Hinata e i suoi paladini contro Rimuru. Dietro l'inganno ci sono i Sette Luminari, smascherati da Luminous e Diablo.",
      en: 'A tampered message sets Hinata and her paladins against Rimuru. Behind the deception are the Seven Luminaries, exposed by Luminous and Diablo.',
    },
    longDescription: {
      it: "A Falmuth Diablo manovra la caduta di re Edmaris e l'ascesa di Youm, mentre l'arcivescovo Reyhiem, inviato a Lubelius con la verità, viene ucciso e la colpa ricade sul demone. Hinata parte per Tempest credendosi sfidata; i suoi la seguono di nascosto e la battaglia scoppia su due fronti. Nel duello con Rimuru l'inganno viene a galla: i Luminari hanno alterato il messaggio e uno di loro ha preso il posto del paladino Garde. Luminous, dea e re demone insieme, li punisce e salva Hinata. Le due nazioni fanno pace, e sulle rovine di Falmuth nasce il regno di Farmenas.",
      en: 'In Falmuth Diablo engineers the fall of King Edmaris and the rise of Youm, while Archbishop Reyhiem, sent to Lubelius with the truth, is murdered and the demon is blamed for it. Hinata sets out for Tempest believing she has been challenged; her paladins secretly follow, and the battle breaks out on two fronts. In the duel with Rimuru the trick comes to light: the Luminaries altered the message, and one of them has taken the place of the paladin Garde. Luminous, both goddess and demon lord, punishes them and saves Hinata. The two nations make peace, and the kingdom of Farmenas rises from the ruins of Falmuth.',
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'hinata-sakaguchi', 'luminous-valentine', 'louis-valentine', 'diablo', 'shion', 'benimaru', 'souei', 'hakuro', 'arnaud-bauman', 'leonard-jester', 'nikolaus-spertus', 'reyhiem', 'edmaris', 'razen', 'youm', 'mjurran', 'adalman', 'damrada', 'granville-rozzo', 'yuuki-kagurazaka', 'laplace'),
    mangaChapters: ['87-101'],
    animeEpisodes: ['49-59'],
    tags: ['manga', 'anime-s3', 'lubelius'],
  }),
  arc({
    id: 'arc-tsr-founders-festival',
    name: "The Founder's Festival",
    localizedName: { it: "Il festival dell'apertura del paese", en: "The Founder's Festival" },
    period: { it: 'Volumi 23-27 (capp. 102-118); light novel, volumi 8-9', en: 'Volumes 23-27 (ch. 102-118); light novel, volumes 8-9' },
    order: 8,
    description: {
      it: "Rimuru presenta Tempest al mondo con un festival di tre giorni: concerto, torneo nell'arena e apertura del labirinto di Ramiris.",
      en: "Rimuru introduces Tempest to the world with a three-day festival: a concert, a tournament in the arena and the opening of Ramiris's labyrinth.",
    },
    longDescription: {
      it: "Gli inviti raggiungono tutte le nazioni e la città si riempie di ospiti: Gazel, Youm e Mjurran ormai sovrani, l'imperatrice Elmesia, Hinata, Yuuki. Gard Mjöllmile cura le finanze, Ramiris costruisce il labirinto sotto l'arena e Veldora ne diventa l'ultimo guardiano. Benimaru tratta con i Tengu di Momiji per un tunnel verso Thalion. Arriva anche Masayuki, celebrato come l'eroe della velocità: nella finale del torneo si ritira e la vittoria va a Gobta. Alla fine i mercanti pretendono un pagamento in sole monete naniche: è una manovra della famiglia Rozzo, che Rimuru respinge.",
      en: "Invitations reach every nation and the city fills with guests: Gazel, Youm and Mjurran, now rulers themselves, Empress Elmesia, Hinata and Yuuki. Gard Mjöllmile looks after the finances, Ramiris builds the labyrinth under the arena and Veldora becomes its final guardian. Benimaru negotiates with Momiji's Tengu for a tunnel towards Thalion. Masayuki, celebrated as the Lightspeed Hero, also arrives: he withdraws from the tournament final and the victory goes to Gobta. At the end the merchants demand to be paid only in dwarven coins: it is a move by the Rozzo family, which Rimuru turns against them.",
    },
    characterIds: c('rimuru-tempest', 'veldora-tempest', 'ramiris', 'milim-nava', 'gard-mjollmile', 'masayuki-honjo', 'momiji', 'benimaru', 'shuna', 'shion', 'hakuro', 'diablo', 'gobta', 'ranga', 'geld', 'souei', 'kumara', 'kurobe', 'albis', 'carrion', 'gazel-dwargo', 'elmesia-el-ru-thalion', 'youm', 'mjurran', 'hinata-sakaguchi', 'yuuki-kagurazaka', 'kagali', 'chloe-aubert', 'kenya-misaki'),
    mangaChapters: ['102-118'],
    animeEpisodes: ['60-72'],
    tags: ['manga', 'anime-s3', 'festival', 'torneo'],
  }),
  arc({
    id: 'arc-tsr-council-of-the-west',
    name: 'The Council of the West',
    localizedName: { it: "Il Concilio dell'Ovest", en: 'The Council of the West' },
    period: { it: 'Volumi 27-31 (capp. 119-133); light novel, volume 10', en: 'Volumes 27-31 (ch. 119-133); light novel, volume 10' },
    order: 9,
    description: {
      it: "Tempest entra nel Concilio dell'Ovest nonostante le trame dei Cinque Anziani. Mariabel Rozzo tende a Rimuru una trappola nell'antica città di Amrita.",
      en: 'Tempest joins the Council of the West despite the schemes of the Five Elders. Mariabel Rozzo sets a trap for Rimuru in the ancient city of Amrita.',
    },
    longDescription: {
      it: "Mentre il labirinto attira sempre più avventurieri, Rimuru va a Ingrassia e scopre che qualcuno manipola la mente dei delegati. Il principe Elric lo sfida davanti all'assemblea, ma Hinata e Shuna battono i suoi campioni e Tempest viene ammessa. Dietro le quinte c'è Mariabel, nipote di Granville, con il potere di piegare l'avidità altrui. Nelle rovine sotto l'ex castello di Clayman lei e Yuuki cercano di eliminare Rimuru e scatenano il Drago del Caos, un tempo compagno di Milim. Sconfitta, Mariabel viene uccisa da Yuuki, che le strappa il potere; Rimuru salva l'anima del drago, che Milim chiama Gaia e che rinascerà da un uovo.",
      en: "While the labyrinth draws more and more adventurers, Rimuru goes to Ingrassia and finds out that someone is manipulating the delegates' minds. Prince Elric issues a challenge before the assembly, but Hinata and Shuna beat his champions and Tempest is admitted. Behind the scenes is Mariabel, Granville's granddaughter, with the power to bend other people's greed. In the ruins beneath Clayman's former castle she and Yuuki try to eliminate Rimuru and unleash the Chaos Dragon, once Milim's companion. Once defeated, Mariabel is killed by Yuuki, who takes her power; Rimuru saves the soul of the dragon, which Milim names Gaia and which will be reborn from an egg.",
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'ramiris', 'veldora-tempest', 'masayuki-honjo', 'gard-mjollmile', 'benimaru', 'shuna', 'souei', 'shion', 'gobta', 'ranga', 'hinata-sakaguchi', 'mariabel-rozzo', 'granville-rozzo', 'yuuki-kagurazaka', 'kagali', 'milim-nava', 'frey'),
    mangaChapters: ['119-133'],
    animeEpisodes: ['73-84'],
    tags: ['manga', 'anime-s4', 'amrita'],
  }),
  arc({
    id: 'arc-tsr-turmoil-in-the-west',
    name: 'Turmoil in the West',
    localizedName: { it: 'Tumulti a ovest', en: 'Turmoil in the West' },
    period: { it: 'Dal volume 31 (capp. 134-140, in corso); light novel, volume 11', en: 'From volume 31 (ch. 134-140, ongoing); light novel, volume 11' },
    order: 10,
    description: {
      it: "Diablo porta a Tempest tre demoni primordiali. A Lubelius Granville Rozzo muove le sue ultime forze per risvegliare l'eroina che dorme nell'Arca Sacra.",
      en: 'Diablo brings three primordial demons to Tempest. In Lubelius Granville Rozzo commits his last forces to awaken the hero who sleeps in the Holy Ark.',
    },
    longDescription: {
      it: "Testarossa, Ultima e Carrera ricevono un nome e danno vita alle Black Numbers. Perduta Mariabel, Granville, un tempo eroe e primo dei Luminari, attacca Lubelius durante un concerto, mentre Ingrassia è assalita per eliminare il Concilio; Testarossa sventa il colpo. Leon arriva cercando Chloe e si scontra con Rimuru. Hinata cade per mano di Granville e Chloe scompare nel passato: diventa lei Chronoa, l'eroina che imprigionò Veldora. L'anime arriva al risveglio di Chloe e al ritorno in vita di Hinata; il manga è ancora nel pieno dello scontro.",
      en: 'Testarossa, Ultima and Carrera receive their names and form the Black Numbers. Having lost Mariabel, Granville, once a hero and the first of the Luminaries, attacks Lubelius during a concert, while Ingrassia is assaulted to wipe out the Council; Testarossa foils the attempt. Leon arrives looking for Chloe and clashes with Rimuru. Hinata falls to Granville and Chloe vanishes into the past: she is the one who becomes Chronoa, the hero who imprisoned Veldora. The anime goes as far as Chloe\'s awakening and Hinata\'s return to life; the manga is still in the middle of the fight.',
    },
    characterIds: c('rimuru-tempest', 'great-sage', 'diablo', 'testarossa', 'ultima', 'carrera', 'shion', 'ranga', 'kumara', 'ramiris', 'hinata-sakaguchi', 'chloe-aubert', 'luminous-valentine', 'louis-valentine', 'leon-cromwell', 'guy-crimson', 'granville-rozzo', 'yuuki-kagurazaka', 'laplace', 'footman', 'tear', 'elmesia-el-ru-thalion', 'shizue-izawa', 'nikolaus-spertus'),
    mangaChapters: ['134-140'],
    animeEpisodes: ['85-96'],
    tags: ['manga', 'anime-s4', 'lubelius', 'chronoa'],
  }),
];
