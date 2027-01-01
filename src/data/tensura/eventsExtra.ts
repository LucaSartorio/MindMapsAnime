import type { Localizable, TimelineEvent } from '@/types';
import { ev } from './eventHelpers';
import { P } from './periods';

/**
 * That Time I Got Reincarnated as a Slime · eventi aggiunti con l'arricchimento (lotto E2), quasi tutti della light
 * novel: il passato remoto raccontato nei voll. 15-16 e gli scontri dei voll. 13-22 che mancavano.
 * `order` segue la cronologia insieme agli altri file di eventi. Fonti: S17 (riassunti dei volumi) e S23 (Wikipedia
 * ja), concordi dove l'evento è `verified`. Il volume sta nel commento.
 */
const WAR: Localizable = {
  it: 'Light novel: Impero e grande guerra (voll. 12-23)',
  en: 'Light novel: the Empire and the great war (vol. 12-23)',
};

const nv = (e: Omit<Parameters<typeof ev>[0], 'canon'>): TimelineEvent => ev({ referenceStatus: 'verified', ...e, canon: 'novel' });

const c = (...ids: string[]) => ids.map((id) => `char-tsr-${id}`);
const n = (...ids: string[]) => ids.map((id) => `nation-tsr-${id}`);

export const tsrEventsExtra: TimelineEvent[] = [
  // ─── Passato remoto ─────────────────────────────────────────────────────────
  // voll. 16, 18-19
  nv({
    id: 'evt-tsr-guy-summoned',
    title: { it: "L'evocazione di Guy", en: 'The summoning of Guy' },
    description: {
      it: "Jahil, che si proclama grande imperatore della magia, evoca il Primordiale Rosso per usarlo contro i nemici. Il demone esegue l'ordine e poi cancella anche l'impero di chi lo ha chiamato.",
      en: 'Jahil, the self-styled great emperor of magic, summons the Primordial of Red to use against his enemies. The demon carries out the order and then wipes out the empire of the man who called him as well.',
    },
    longDescription: {
      it: "Per completare l'opera il Primordiale chiama a sé altri due demoni, il Verde e il Blu, e li battezza Misery e Raine. Dalla vicenda nasce anche il suo nome, Guy. Più tardi sfida Veldanava, il creatore, e ne esce sconfitto; questi non lo sottomette, ma gli affida il compito di tenere in equilibrio il mondo. È così che comincia la storia dei re demoni.",
      en: 'To finish the job the Primordial calls two more demons, the Green and the Blue, and names them Misery and Raine. His own name, Guy, comes from this affair too. Later he challenges Veldanava, the creator, and is defeated; rather than subjugating him, the creator entrusts him with keeping the world in balance. This is how the story of the demon lords begins.',
    },
    period: P.remote,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-ice-continent',
    nationIds: n('ice-continent'),
    characterIds: c('guy-crimson', 'raine', 'misery', 'jahil', 'veldanava'),
    order: 40,
    tags: ['backstory', 'battaglia', 'morte', 'primordial-demons'],
  }),
  // vol. 16
  nv({
    id: 'evt-tsr-death-of-veldanava-and-lucia',
    title: { it: 'La morte di Veldanava e Lucia', en: 'The death of Veldanava and Lucia' },
    description: {
      it: "Veldanava, creatore del mondo, sposa Lucia, sorella dell'eroe Ludora, e rinuncia all'immortalità per starle accanto. Poco dopo la nascita di Milim un attentato nel regno di Nasca, da cui nascerà l'Impero d'Oriente, uccide entrambi.",
      en: 'Veldanava, creator of the world, marries Lucia, sister of the hero Ludora, and gives up immortality to be with her. Shortly after the birth of Milim, an attack in the Kingdom of Nasca, from which the Eastern Empire will grow, kills them both.',
    },
    longDescription: {
      it: "Prima della tragedia Ludora e Guy si sfidavano di continuo, e i loro duelli erano ormai un passatempo seguito da Lucia, Velgrynd e Velzard. La doppia perdita cambia tutto: la contesa diventa una partita fra i due per il destino dell'umanità, e Ludora vi si aggrappa finché dell'ideale di partenza resta ben poco.",
      en: 'Before the tragedy Ludora and Guy challenged each other constantly, and their duels had become a pastime watched by Lucia, Velgrynd and Velzard. The double loss changes everything: the contest becomes a game between the two over the fate of humanity, and Ludora clings to it until little is left of the original ideal.',
    },
    period: P.remote,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-eastern-empire',
    nationIds: n('eastern-empire'),
    characterIds: c('veldanava', 'lucia-nasca', 'ludora', 'milim-nava', 'guy-crimson', 'velgrynd', 'velzard'),
    order: 60,
    tags: ['backstory', 'morte', 'true-dragon'],
  }),
  // vol. 15 (il fatto), vol. 3 (i 500 anni)
  nv({
    id: 'evt-tsr-frey-becomes-queen',
    title: { it: 'Frey conquista il trono delle arpie', en: 'Frey wins the throne of the harpies' },
    description: {
      it: 'A Fulbrosia la corona passa a chi sa prenderla: secondo la legge delle arpie Frey sconfigge la madre, regina in carica, e ne prende il posto.',
      en: 'In Fulbrosia the crown goes to whoever can take it: following the law of the harpies, Frey defeats her mother, the reigning queen, and takes her place.',
    },
    longDescription: {
      it: "La gemella Nazim è invece bandita dal paese e finirà al servizio dell'Impero d'Oriente. Frey è annoverata fra i re demoni da circa cinque secoli e difende con gelosia i cieli del regno, al punto da considerare una minaccia personale qualunque creatura li attraversi.",
      en: 'Her twin Nazim, by contrast, is banished from the country and will end up in the service of the Eastern Empire. Frey has been counted among the demon lords for some five centuries and guards the skies of the kingdom jealously, to the point of treating any creature that crosses them as a personal threat.',
    },
    period: P.remote,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-fulbrosia',
    nationIds: n('fulbrosia'),
    characterIds: c('frey', 'nazim'),
    order: 150,
    tags: ['backstory', 'battaglia', 'fulbrosia'],
  }),
  // ─── L'invasione dell'Impero ────────────────────────────────────────────────
  // vol. 13
  nv({
    id: 'evt-tsr-attempt-on-rimuru',
    title: { it: "L'attentato di Bernie e Jiwu", en: 'The attempt by Bernie and Jiwu' },
    description: {
      it: "Con l'assalto al labirinto ormai fallito, due compagni di Masayuki gettano la maschera: Bernie e Jiwu sono guardie imperiali e hanno l'ordine di uccidere Rimuru. Li fermano Benimaru e Chloe.",
      en: 'With the assault on the labyrinth already a failure, two of Masayuki\'s companions drop their masks: Bernie and Jiwu are Imperial Guardians with orders to kill Rimuru. Benimaru and Chloe stop them.',
    },
    longDescription: {
      it: "I due attaccano di sorpresa, forti di un potere prestato dall'imperatore che all'inizio mette in difficoltà i difensori. Quando Raphael ne scopre la natura, Benimaru travolge Bernie e Chloe ha la meglio su Jiwu. Grazie ai bracciali della resurrezione gli attentatori ricompaiono fuori dal labirinto e fuggono con Misha, ma Diablo li raggiunge. Per Masayuki, all'oscuro di tutto, è un duro colpo.",
      en: "The two attack by surprise, backed by a power on loan from the emperor that at first puts the defenders in trouble. When Raphael works out its nature, Benimaru overwhelms Bernie and Chloe gets the better of Jiwu. Thanks to their resurrection bracelets the attackers reappear outside the labyrinth and flee with Misha, but Diablo catches up with them. For Masayuki, who knew nothing about it, it is a heavy blow.",
    },
    period: WAR,
    arcId: 'arc-tsr-empire-invasion',
    locationId: 'loc-tsr-labyrinth',
    nationIds: n('tempest', 'eastern-empire'),
    characterIds: c('bernie', 'jiwu', 'rimuru-tempest', 'benimaru', 'chloe-aubert', 'great-sage', 'masayuki-honjo', 'jinrai', 'misha', 'diablo'),
    order: 9165,
    tags: ['battaglia', 'eastern-empire', 'labirinto'],
  }),
  // vol. 14
  nv({
    id: 'evt-tsr-coup-crushed',
    title: { it: 'Il colpo di stato stroncato', en: 'The coup is crushed' },
    description: {
      it: "Yuuki prepara la presa della capitale imperiale, ma Kondo ha già ucciso Misha e letto nei suoi ricordi i nomi dei congiurati. Kagali cade sotto il suo controllo e Yuuki finisce nelle mani di Ludora.",
      en: 'Yuuki prepares to seize the imperial capital, but Kondo has already killed Misha and read the names of the conspirators in her memories. Kagali falls under his control and Yuuki ends up in the hands of Ludora.',
    },
    longDescription: {
      it: "Damrada si presenta alla riunione dei congiurati in uniforme imperiale: anche lui è manovrato, e Yuuki deve batterlo per liberarlo. Nel frattempo Kagali, in fuga con i pagliacci, incontra Kondo, che con un proiettile la costringe a obbedire e a richiamare i suoi. L'arrivo di Velgrynd e dell'imperatore spegne l'ultima speranza: nemmeno Yuuki riesce a resistere al dominio di Ludora. Solo Laplace scampa e corre ad avvertire Rimuru.",
      en: "Damrada turns up at the meeting of the conspirators in imperial uniform: he too is being controlled, and Yuuki has to beat him to set him free. Meanwhile Kagali, fleeing with the harlequins, runs into Kondo, who forces her with a bullet to obey and call off her companions. The arrival of Velgrynd and the emperor puts out the last hope: not even Yuuki can withstand the domination of Ludora. Only Laplace escapes and rushes to warn Rimuru.",
    },
    period: WAR,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-eastern-empire',
    nationIds: n('eastern-empire'),
    characterIds: c('yuuki-kagurazaka', 'kondo', 'misha', 'damrada', 'kagali', 'ludora', 'velgrynd', 'laplace', 'footman', 'tear'),
    order: 9225,
    tags: ['battaglia', 'morte', 'eastern-empire', 'moderate-harlequin-alliance'],
  }),
  // vol. 15
  nv({
    id: 'evt-tsr-battle-of-dwargon',
    title: { it: 'La battaglia di Dwargon', en: 'The battle of Dwargon' },
    description: {
      it: "Trasportata di colpo da Velgrynd, l'armata di Gradim piomba sul regno dei nani. Accanto a Gazel combattono le truppe di Tempest, e l'arrivo di Carrion e Frey decide la giornata.",
      en: 'Suddenly transported by Velgrynd, the army of Gradim descends on the dwarven kingdom. The troops of Tempest fight beside Gazel, and the arrival of Carrion and Frey decides the day.',
    },
    longDescription: {
      it: "Gradim fa fondere i propri soldati con le bestie che cavalcano, e chi non muore diventa un mostro. Gabiru gli impedisce di raggiungere Gazel, Phobio si batte con Footman e Gadora, creduto morto in un'esplosione, rinasce come demone di metallo. Carrion abbatte il fratellastro e Frey la gemella Nazim. Le anime dei caduti fanno di entrambi dei veri re demoni: la coppia si addormenta sul campo per compiere la trasformazione, mentre Laplace tiene lontano Vega, che vorrebbe divorarli.",
      en: "Gradim makes his soldiers merge with the beasts they ride, and those who do not die become monsters. Gabiru keeps him from reaching Gazel, Phobio fights Footman, and Gadora, believed dead in an explosion, is reborn as a metal demon. Carrion brings down his half-brother and Frey her twin Nazim. The souls of the fallen turn both into true demon lords: the pair falls asleep on the field to complete the change, while Laplace keeps away Vega, who would like to devour them.",
    },
    period: WAR,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('dwargon', 'eastern-empire', 'tempest'),
    characterIds: c('gazel-dwargo', 'gabiru', 'carrion', 'frey', 'phobio', 'souka', 'gadora', 'laplace', 'gradim', 'nazim', 'velgrynd', 'footman', 'tear', 'vega'),
    order: 9310,
    tags: ['battaglia', 'morte', 'risveglio', 'eastern-empire'],
  }),
  // vol. 15
  nv({
    id: 'evt-tsr-ultima-defeats-damrada',
    title: { it: 'Ultima contro Damrada', en: 'Ultima against Damrada' },
    description: {
      it: "Damrada sbarra la strada che porta all'imperatore e la Primordiale Ultima lo affronta. Lui la sorprende con la pura tecnica, ma è lei a vincere.",
      en: 'Damrada bars the way to the emperor and the Primordial Ultima takes him on. He surprises her with pure technique, but she is the one who wins.',
    },
    longDescription: {
      it: "Pur con un potere molto inferiore, Damrada devia colpo dopo colpo e costringe Ultima a imparare da lui durante lo scontro. Morente, ammette di non aver saputo mantenere la promessa fatta a Ludora, di cui ormai resta solo l'involucro, e chiede che sia Rimuru a fermarlo. Ultima accetta il patto e ne raccoglie l'eredità.",
      en: 'Though far weaker in power, Damrada deflects blow after blow and forces Ultima to learn from him during the fight. Dying, he admits that he could not keep the promise he made to Ludora, of whom only the shell now remains, and asks that Rimuru be the one to stop him. Ultima accepts the pact and takes on his legacy.',
    },
    period: WAR,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-dwargon',
    nationIds: n('dwargon', 'eastern-empire', 'tempest'),
    characterIds: c('ultima', 'damrada', 'rimuru-tempest', 'ludora', 'veyron'),
    order: 9325,
    tags: ['battaglia', 'morte', 'imperial-guardians'],
  }),
  // vol. 18 (prologo), mentre a Dwargon si combatte
  nv({
    id: 'evt-tsr-obela-joins-milim',
    title: { it: 'Obela si schiera con Milim', en: 'Obela sides with Milim' },
    description: {
      it: "Sul cantiere della fortezza volante che sorge dove c'era Eurazania si presenta Obela, generale di Feldway. Depone le armi, si inginocchia davanti a Milim e chiede di servirla.",
      en: "At the building site of the flying fortress that is rising where Eurazania once stood, Obela, one of Feldway's generals, appears. She lays down her arms, kneels before Milim and asks to serve her.",
    },
    longDescription: {
      it: "Obela considera un sacrilegio il piano per riportare in vita Veldanava e vede in Milim la sua vera erede. Racconta ciò che accade fra Rimuru e l'Impero e riceve sul momento un posto fra i Quattro Re Celesti della sua nuova signora. Tornerà però da Feldway come spia, perché nessuno può sorvegliare meglio di lei il Drago Distruttore di Mondi, Ivalage.",
      en: "Obela considers the plan to bring Veldanava back to life a sacrilege and sees Milim as the true heir. She reports what is happening between Rimuru and the Empire and is given on the spot a place among the Four Heavenly Kings of her new mistress. But she will go back to Feldway as a spy, because no one is better placed than she is to watch over Ivalage, the World-Destroying Dragon.",
    },
    period: WAR,
    arcId: 'arc-tsr-clash-of-dragons-and-demons',
    locationId: 'loc-tsr-eurazania',
    nationIds: n('eurazania'),
    characterIds: c('obela', 'milim-nava', 'middray', 'feldway', 'ivalage'),
    order: 9430,
    tags: ['alleanza', 'tenma-war'],
  }),
  // ─── La grande guerra ───────────────────────────────────────────────────────
  // vol. 19
  nv({
    id: 'evt-tsr-dagruel-sides-with-fenn',
    title: { it: 'Dagruel passa al nemico', en: 'Dagruel goes over to the enemy' },
    description: {
      it: "Feldway scioglie dalle catene Fenn, il più feroce dei tre fratelli giganti, e lo manda a Dhamargania. Dagruel lo affronta, ma quando i ricordi del fratello lo travolgono decide di combattere al suo fianco.",
      en: 'Feldway frees Fenn, the fiercest of the three giant brothers, from his chains and sends him to Dhamargania. Dagruel fights him, but when his brother\'s memories overwhelm him he decides to fight at his side.',
    },
    longDescription: {
      it: "Ultima e Veyron, inviati da Rimuru a proteggere il paese, tengono a bada Dino, Pico e Garasha, mentre il terzo fratello, Grasword, incrocia la spada con Leon, allora soggiogato. Dagruel ha sempre voluto ordine e stabilità; Fenn lo imprigiona con la stessa catena che lo aveva tenuto prigioniero e, in uno scontro testa contro testa, gli trasmette secoli di rabbia. I giganti si radunano e marciano nel deserto verso Lubelius.",
      en: 'Ultima and Veyron, sent by Rimuru to protect the country, hold off Dino, Pico and Garasha, while the third brother, Grasword, crosses swords with Leon, then under enemy control. Dagruel has always wanted order and stability; Fenn binds him with the very chain that had held him captive and, in a clash of foreheads, passes on centuries of rage. The giants gather and march across the desert towards Lubelius.',
    },
    period: WAR,
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania', 'tempest'),
    characterIds: c('dagruel', 'fenn', 'ultima', 'veyron', 'dino', 'pico', 'garasha', 'leon-cromwell', 'feldway'),
    order: 9605,
    tags: ['battaglia', 'tenma-war'],
  }),
  // vol. 20
  nv({
    id: 'evt-tsr-defence-of-thalion',
    title: { it: "L'assalto a Thalion", en: 'The assault on Thalion' },
    description: {
      it: "Jahil e Zarario attaccano la capitale di Thalion e l'albero sacro che la protegge. Elmesia e la madre Sylvia resistono finché arrivano i rinforzi guidati da Benimaru, e Jahil è costretto a ritirarsi.",
      en: 'Jahil and Zarario attack the capital of Thalion and the sacred tree that protects it. Elmesia and her mother Sylvia hold out until reinforcements led by Benimaru arrive, and Jahil is forced to withdraw.',
    },
    longDescription: {
      it: "Con Benimaru giungono Souei, Leon, Kagali e Tear. Kagali prevede le mosse di Jahil, l'uomo che l'aveva uccisa nella vita precedente, e Tear le rende possibile colpirlo; Benimaru annulla le fiamme del tiranno e guida l'intera squadra. Zarario, mai davvero convinto dai piani di Feldway, sceglie invece la via del negoziato: firma la pace con Elmesia e le sue truppe restano a difendere Thalion.",
      en: 'With Benimaru come Souei, Leon, Kagali and Tear. Kagali foresees the moves of Jahil, the man who had killed her in her previous life, and Tear makes it possible to hit him; Benimaru cancels out the flames of the tyrant and directs the whole team. Zarario, never truly convinced by Feldway\'s plans, chooses to negotiate instead: he signs a peace with Elmesia, and his troops stay to defend Thalion.',
    },
    period: WAR,
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-thalion',
    nationIds: n('thalion', 'tempest'),
    characterIds: c('elmesia-el-ru-thalion', 'sylvia', 'benimaru', 'souei', 'leon-cromwell', 'kagali', 'tear', 'jahil', 'zarario'),
    order: 9705,
    tags: ['battaglia', 'alleanza', 'tenma-war'],
  }),
  // vol. 22
  nv({
    id: 'evt-tsr-yuuki-destroys-jahil',
    title: { it: 'Yuuki ritorna e distrugge Jahil', en: 'Yuuki returns and destroys Jahil' },
    description: {
      it: "Nella battaglia di Dhamargania Jahil sta per uccidere Kagali e Tear quando ricompaiono Yuuki e Laplace, creduti morti. Yuuki ne imprigiona i poteri e ne annienta l'anima.",
      en: 'In the battle of Dhamargania Jahil is about to kill Kagali and Tear when Yuuki and Laplace, believed dead, reappear. Yuuki locks away his powers and annihilates his soul.',
    },
    longDescription: {
      it: "I due erano rimasti intrappolati in un vuoto fra i mondi, da cui sono usciti unendo le forze con una vecchia compagna. Kagali e Tear intanto si erano unite a Luminous per fermare Jahil, che cercava vendetta contro la regina dei vampiri. Vederlo cadere chiude per Kagali un conto antico quanto la sua prima morte. Yuuki scambia poche parole con Luminous e riparte con i suoi.",
      en: 'The two had been trapped in a void between worlds, which they left by joining forces with an old companion. Kagali and Tear, meanwhile, had joined Luminous to stop Jahil, who was seeking revenge on the queen of the vampires. For Kagali, seeing him fall settles a score as old as her first death. Yuuki exchanges a few words with Luminous and sets off again with his companions.',
    },
    period: WAR,
    arcId: 'arc-tsr-tenma-war',
    locationId: 'loc-tsr-dhamargania',
    nationIds: n('dhamargania'),
    characterIds: c('yuuki-kagurazaka', 'laplace', 'kagali', 'tear', 'luminous-valentine', 'jahil', 'hinata-sakaguchi'),
    order: 9890,
    tags: ['battaglia', 'morte', 'tenma-war', 'moderate-harlequin-alliance'],
  }),
];
