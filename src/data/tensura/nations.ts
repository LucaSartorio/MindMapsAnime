import type { Nation } from '@/types';
import { TSR_AREA_GEOMETRY, type TsrAreaKey } from './boundaryGeometry';

/**
 * Nazioni di That Time I Got Reincarnated as a Slime (`docs/world-pipeline/tensura.md`: S2 = Wikipedia en,
 * elenco dei personaggi e dei luoghi; S7 = Wikipedia zh, sezione «國家», con posizione e popolazione).
 * Le posizioni scritte nei testi sono solo quelle dichiarate dalle fonti. Fulbrosia, la Città del Drago
 * Dimenticato e Jistav non hanno una direzione nota: `needs_verification`. I nomi delle capitali sono
 * omessi quando se ne conosce solo la trascrizione cinese.
 * `boundaryId` e `labelPosition` vengono dall'area omonima della mappa generata (Tempest = foresta di Jura);
 * `relatedLocationIds` è derivato dai luoghi in `index.ts`.
 */
const areaKey = (nationId: string): TsrAreaKey =>
  (nationId === 'nation-tsr-tempest' ? 'jura-forest' : nationId.replace('nation-tsr-', '')) as TsrAreaKey;

const nation = (n: Omit<Nation, 'worldId' | 'canonStatus' | 'referenceStatus'> & Partial<Pick<Nation, 'referenceStatus'>>): Nation => ({
  worldId: 'world-tensura',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  boundaryId: `bnd-tsr-${areaKey(n.id)}`,
  labelPosition: TSR_AREA_GEOMETRY[areaKey(n.id)].labelPosition,
  ...n,
});

export const tsrNations: Nation[] = [
  nation({
    id: 'nation-tsr-tempest',
    name: 'Jura Tempest Federation',
    localizedName: { it: 'Federazione di Jura Tempest', en: 'Jura Tempest Federation' },
    japaneseName: 'ジュラ・テンペスト連邦国',
    type: 'great_nation',
    description: {
      it: 'La nazione dei mostri fondata da Rimuru Tempest nella Grande Foresta di Jura, dove razze un tempo rivali vivono insieme.',
      en: 'The nation of monsters founded by Rimuru Tempest in the Great Forest of Jura, where once rival races live together.',
    },
    descriptionLong: {
      it: "Nasce dall'alleanza che unisce goblin, lupi, ogre, Lizardmen e orchi dopo la sconfitta dell'Orc Disaster. La capitale sorge vicino alla caverna in cui era sigillato Veldora ed è cresciuta dal villaggio dei goblin. Dwargon è il primo stato a riconoscerla, Blumund il secondo; seguono Eurazania e Thalion. Strade sorvegliate collegano la foresta ai paesi vicini e fanno di Tempest un crocevia di commerci.",
      en: 'It grows out of the alliance that unites goblins, wolves, ogres, lizardmen and orcs after the defeat of the Orc Disaster. The capital stands near the cave where Veldora was sealed and has grown from the goblin village. Dwargon is the first state to recognise it, Blumund the second; Eurazania and Thalion follow. Guarded roads link the forest to the neighbouring countries and turn Tempest into a crossroads of trade.',
    },
    capitalLocationId: 'loc-tsr-rimuru-city',
    color: '#3aa7d6',
    tags: ['jura', 'tempest'],
  }),
  nation({
    id: 'nation-tsr-dwargon',
    name: 'Dwargon',
    localizedName: { it: 'Dwargon, regno dei nani', en: 'Dwargon, the Dwarven Kingdom' },
    japaneseName: '武装国家ドワルゴン',
    type: 'great_nation',
    description: {
      it: 'Il regno dei nani, scavato nei monti Canaat a nord della foresta di Jura e governato dal re eroe Gazel Dwargo.',
      en: 'The kingdom of the dwarves, carved into the Canaat Mountains north of the Forest of Jura and ruled by the Hero King Gazel Dwargo.',
    },
    descriptionLong: {
      it: 'Dwargon vive di miniere, armi e artigianato: i suoi prodotti e la sua tecnica non hanno rivali, e mercanti di ogni paese ne riempiono le strade. Da mille anni mantiene la neutralità, difesa da un esercito equipaggiato con le migliori armi del mondo e dai cavalieri dei pegasi agli ordini diretti del re. È il primo stato ad allearsi con Tempest.',
      en: 'Dwargon lives on mining, weapons and crafts: its goods and techniques have no rival, and merchants from every country fill its streets. It has kept its neutrality for a thousand years, defended by an army that carries the best weapons in the world and by the pegasus knights who answer directly to the king. It is the first state to ally with Tempest.',
    },
    capitalLocationId: 'loc-tsr-dwargon',
    color: '#9a7b4f',
    tags: ['nani', 'montagne'],
  }),
  nation({
    id: 'nation-tsr-blumund',
    name: 'Blumund',
    localizedName: { it: 'Regno di Blumund', en: 'Kingdom of Blumund' },
    japaneseName: 'ブルムンド王国',
    type: 'minor_nation',
    description: {
      it: "Piccolo regno umano al confine occidentale della foresta di Jura, debole nelle armi ma abile nel raccogliere informazioni.",
      en: 'A small human kingdom on the western border of the Forest of Jura, weak in arms but skilled at gathering information.',
    },
    descriptionLong: {
      it: "È il più debole dei paesi dell'Ovest: coltivazioni e allevamenti bastano appena alla popolazione. La sua forza è la rete di informatori, di cui fa parte Fuze, maestro della Gilda Libera. Blumund è la seconda nazione a stringere rapporti con Tempest e la prima a condannare l'attacco di Falmuth.",
      en: "It is the weakest of the Western Nations: its farms and herds barely feed the population. Its strength is a network of informants that includes Fuze, master of the Free Guild. Blumund is the second nation to establish relations with Tempest and the first to condemn the attack by Falmuth.",
    },
    capitalLocationId: 'loc-tsr-blumund',
    color: '#6f9a5b',
    tags: ['nazioni-occidentali'],
  }),
  nation({
    id: 'nation-tsr-falmuth',
    name: 'Falmuth',
    localizedName: { it: 'Falmuth (poi Farmenas)', en: 'Falmuth (later Farmenas)' },
    japaneseName: 'ファルムス王国',
    type: 'great_nation',
    description: {
      it: "Grande regno umano a nord-ovest della foresta di Jura. Attacca Tempest, viene annientato e rinasce come Farmenas sotto re Youm.",
      en: 'A large human kingdom north-west of the Forest of Jura. It attacks Tempest, is crushed and is reborn as Farmenas under King Youm.',
    },
    descriptionLong: {
      it: "Falmuth si arricchisce come porta verso l'est del continente, e la nascita di Tempest minaccia i suoi commerci. Re Edmaris scatena allora l'invasione con l'appoggio della Chiesa, ma Rimuru ne distrugge l'esercito. Edmaris cede il trono al fratello Edward, il paese scivola nella guerra civile e Youm ne raccoglie l'eredità fondando il regno di Farmenas, con Mjurran come regina.",
      en: 'Falmuth grows rich as the gateway to the east of the continent, and the birth of Tempest threatens its trade. King Edmaris launches an invasion with the backing of the Church, but Rimuru destroys his army. Edmaris hands the throne to his brother Edward, the country slides into civil war and Youm takes up its legacy by founding the kingdom of Farmenas, with Mjurran as queen.',
    },
    capitalLocationId: 'loc-tsr-falmuth',
    color: '#b06a4a',
    tags: ['nazioni-occidentali', 'farmenas'],
  }),
  nation({
    id: 'nation-tsr-ingrassia',
    name: 'Ingrassia',
    localizedName: { it: 'Regno di Ingrassia', en: 'Kingdom of Ingrassia' },
    japaneseName: 'イングラシア王国',
    type: 'great_nation',
    description: {
      it: "Il centro politico e culturale dell'Ovest, lontano dalla foresta di Jura: ospita il Concilio dell'Ovest, la Gilda Libera e la Freedom Academy.",
      en: 'The political and cultural heart of the West, far from the Forest of Jura: it hosts the Council of the West, the Free Guild and the Freedom Academy.',
    },
    descriptionLong: {
      it: "La distanza dalla foresta garantisce a Ingrassia una lunga stabilità, ma lascia i suoi nobili ignari della vera forza dei mostri. Qui Yuuki Kagurazaka dirige la gilda e Rimuru insegna ai cinque bambini affidati un tempo a Shizu. Nella capitale si riunisce il Concilio che ammette Tempest fra le nazioni occidentali.",
      en: "Distance from the forest gives Ingrassia long stability, but leaves its nobles unaware of the true strength of monsters. Here Yuuki Kagurazaka runs the guild and Rimuru teaches the five children once entrusted to Shizu. The Council that admits Tempest among the Western Nations meets in the capital.",
    },
    capitalLocationId: 'loc-tsr-ingrassia',
    color: '#5b76b8',
    tags: ['nazioni-occidentali', 'concilio'],
  }),
  nation({
    id: 'nation-tsr-siltrosso',
    name: 'Siltrosso',
    localizedName: { it: 'Regno di Siltrosso', en: 'Kingdom of Siltrosso' },
    japaneseName: 'シルトロッゾ王国',
    type: 'minor_nation',
    description: {
      it: "Piccolo e ricco regno sul Mare del Nord, al confine con Farmenas e Ingrassia, in mano alla famiglia Rozzo.",
      en: 'A small, wealthy kingdom on the North Sea, bordering Farmenas and Ingrassia, in the hands of the Rozzo family.',
    },
    descriptionLong: {
      it: "Conta appena due milioni di abitanti, ma finanza e commerci gli danno un peso enorme. Attraverso il Concilio dell'Ovest, fondato da Granville Rozzo, e i Cinque Anziani, la famiglia regnante condiziona le scelte di tutte le nazioni occidentali.",
      en: 'It has only two million inhabitants, but finance and trade give it enormous weight. Through the Council of the West, founded by Granville Rozzo, and the Five Elders, the ruling family steers the choices of all the Western Nations.',
    },
    capitalLocationId: 'loc-tsr-siltrosso',
    color: '#8a6fae',
    tags: ['nazioni-occidentali', 'rozzo'],
  }),
  nation({
    id: 'nation-tsr-lubelius',
    name: 'Lubelius',
    localizedName: { it: 'Sacro Impero di Lubelius', en: 'Holy Empire of Lubelius' },
    japaneseName: '神聖法皇国ルベリオス',
    type: 'great_nation',
    description: {
      it: "Teocrazia dell'estremo Ovest e sede della Chiesa Sacra Occidentale. Il dio venerato dai fedeli è in realtà il re demone Luminous Valentine.",
      en: 'A theocracy in the far West and the seat of the Western Holy Church. The god its faithful worship is in truth the demon lord Luminous Valentine.',
    },
    descriptionLong: {
      it: "Lubelius occupa terre asciutte coltivate a grano e vive attorno alla sua capitale, meta di pellegrini. La Chiesa considera i mostri nemici dell'umanità e li combatte con i paladini guidati da Hinata Sakaguchi. Lo scontro con Tempest si chiude con una pace, quando Luminous smaschera i Sette Luminari che avevano ingannato entrambe le parti.",
      en: 'Lubelius occupies dry, wheat-growing lands and revolves around its capital, a destination for pilgrims. The Church regards monsters as enemies of humanity and fights them with the paladins led by Hinata Sakaguchi. The clash with Tempest ends in peace once Luminous exposes the Seven Luminaries, who had deceived both sides.',
    },
    capitalLocationId: 'loc-tsr-lubelius',
    color: '#c9b458',
    tags: ['nazioni-occidentali', 'chiesa', 'luminous'],
  }),
  nation({
    id: 'nation-tsr-thalion',
    name: 'Thalion',
    localizedName: { it: 'Dinastia magica di Thalion', en: 'Sorcerous Dynasty of Thalion' },
    japaneseName: '魔導王朝サリオン',
    type: 'great_nation',
    description: {
      it: "Antico impero elfico a sud-ovest della foresta di Jura, oltre le montagne, retto dall'imperatrice Elmesia.",
      en: 'An ancient elven empire south-west of the Forest of Jura, beyond the mountains, ruled by Empress Elmesia.',
    },
    descriptionLong: {
      it: "Gran parte degli abitanti discende dagli elfi e sa usare la magia; la capitale sorge su una foresta di alberi giganti. Da sola Thalion vale quanto tutte le nazioni occidentali insieme e non fa parte del loro Concilio. Elen, avventuriera amica di Rimuru, è la figlia dell'arciduca Elalude: anche grazie a lei l'impero apre i rapporti con Tempest.",
      en: 'Most of its people descend from elves and can use magic; the capital stands on a forest of giant trees. Thalion alone is a match for all the Western Nations together and does not belong to their Council. Elen, an adventurer and friend of Rimuru, is the daughter of Archduke Elalude: partly thanks to her the empire opens relations with Tempest.',
    },
    capitalLocationId: 'loc-tsr-thalion',
    color: '#4fa08a',
    tags: ['elfi', 'magia'],
  }),
  nation({
    id: 'nation-tsr-eurazania',
    name: 'Eurazania',
    localizedName: { it: 'Regno delle bestie di Eurazania', en: 'Beast Kingdom of Eurazania' },
    japaneseName: '獣王国ユーラザニア',
    type: 'great_nation',
    description: {
      it: "Il regno dei Lycanthrope a sud della foresta di Jura, governato da Carrion. La capitale viene cancellata da Milim in un solo attacco.",
      en: 'The kingdom of the lycanthropes south of the Forest of Jura, ruled by Carrion. Its capital is wiped out by Milim in a single attack.',
    },
    descriptionLong: {
      it: "Terra calda e fertile, famosa per i frutteti e per i guerrieri, è il terzo stato ad aprire relazioni con Tempest. Quando Milim dichiara guerra a Carrion, gli abitanti trovano rifugio nella città di Rimuru prima che la capitale venga distrutta. Dopo Walpurgis Carrion rinuncia al titolo di re demone e il regno entra nei domini di Milim.",
      en: "A warm, fertile land famous for its orchards and its warriors, it is the third state to open relations with Tempest. When Milim declares war on Carrion, the inhabitants find refuge in Rimuru's city before the capital is destroyed. After Walpurgis Carrion gives up the title of demon lord and the kingdom becomes part of Milim's domain.",
    },
    capitalLocationId: 'loc-tsr-eurazania',
    color: '#d08a3c',
    tags: ['lycanthrope', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-fulbrosia',
    name: 'Fulbrosia',
    localizedName: { it: 'Fulbrosia, il paese alato', en: 'Fulbrosia, the Winged Nation' },
    japaneseName: '天翼国フルブロジア',
    type: 'minor_nation',
    referenceStatus: 'needs_verification',
    description: {
      it: "Il regno delle arpie di Frey, costruito a strati dentro alte montagne fredde e vietato a chi non ha ali.",
      en: "Frey's kingdom of harpies, built in layers inside tall, cold mountains and closed to anyone without wings.",
    },
    descriptionLong: {
      it: "Conta circa un milione di abitanti, tutti addestrati a combattere, e ricava la sua ricchezza da metalli rari e pietre preziose. Dopo Walpurgis Frey lascia il titolo di re demone e si mette al servizio di Milim insieme al suo popolo. La sua posizione rispetto alle altre terre è solo indicativa.",
      en: 'It has about a million inhabitants, all trained to fight, and draws its wealth from rare metals and precious stones. After Walpurgis Frey gives up the title of demon lord and enters the service of Milim together with her people. Its position relative to the other lands is only indicative.',
    },
    capitalLocationId: 'loc-tsr-fulbrosia',
    color: '#8fb3d9',
    tags: ['arpie', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-forgotten-dragon',
    name: 'City of the Forgotten Dragon',
    localizedName: { it: 'Città del Drago Dimenticato', en: 'City of the Forgotten Dragon' },
    japaneseName: '忘れられた竜の都',
    type: 'neutral_land',
    referenceStatus: 'needs_verification',
    description: {
      it: "Il dominio di Milim Nava, abitato dai Fedeli del Drago che la venerano come principessa.",
      en: 'The domain of Milim Nava, inhabited by the Dragon Faithful who revere her as their princess.',
    },
    descriptionLong: {
      it: "Meno di centomila persone vivono attorno al tempio, mettono in comune i raccolti e mangiano cibi senza condimento, abitudine che Milim non sopporta. Il paese non ha un esercito, ma i suoi abitanti discendono da draghi e umani e ognuno di loro sa battersi. Con la sottomissione di Carrion e Frey la città diventa il centro di un dominio molto più vasto.",
      en: 'Fewer than a hundred thousand people live around the temple, share their harvests and eat unseasoned food, a habit Milim cannot stand. The country has no army, but its people descend from dragons and humans and every one of them can fight. Once Carrion and Frey submit to Milim, the city becomes the centre of a far larger domain.',
    },
    capitalLocationId: 'loc-tsr-forgotten-dragon',
    color: '#e07aa8',
    tags: ['milim', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-jistav',
    name: 'Jistav',
    localizedName: { it: 'Jistav, la nazione dei burattini', en: 'Jistav, the Puppet Nation' },
    japaneseName: '傀儡国ジスターヴ',
    type: 'minor_nation',
    referenceStatus: 'needs_verification',
    description: {
      it: "Il regno di Clayman, costruito sul lavoro degli schiavi e sulle rovine elfiche di Amrita.",
      en: "Clayman's kingdom, built on the labour of slaves and above the elven ruins of Amrita.",
    },
    descriptionLong: {
      it: "Elfi oscuri e molte altre razze coltivano le terre che mantengono l'esercito di Clayman. In passato era un regno di elfi, fondato da Kazalim. Morto Clayman, il dominio passa a Milim e Rimuru apre agli studiosi le rovine di Amrita.",
      en: "Dark elves and many other races farm the land that feeds Clayman's army. In the past it was a kingdom of elves, founded by Kazalim. After Clayman's death the domain passes to Milim, and Rimuru opens the ruins of Amrita to scholars.",
    },
    capitalLocationId: 'loc-tsr-jistav',
    color: '#7a5f8f',
    tags: ['clayman', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-eastern-empire',
    name: 'Eastern Empire',
    localizedName: { it: "Impero d'Oriente", en: 'Eastern Empire' },
    japaneseName: 'ナスカ・ナムリウム・ウルメリア東方連合統一帝国',
    type: 'great_nation',
    description: {
      it: "La più vasta potenza militare del mondo, padrona del nord-est del continente e nemica silenziosa delle nazioni occidentali.",
      en: 'The largest military power in the world, master of the north-east of the continent and a silent threat to the Western Nations.',
    },
    descriptionLong: {
      it: "Il suo nome completo ricorda i tre stati che lo formano: Nasca, Namrium e Ulmeria. L'impero conta centinaia di milioni di sudditi, accoglie gli Otherworlder e unisce magia e scienza nei propri armamenti. I mercanti dell'Est, come Damrada, ne sono l'avanguardia discreta nei paesi dell'Ovest.",
      en: 'Its full name recalls the three states that form it: Nasca, Namrium and Ulmeria. The empire has hundreds of millions of subjects, welcomes Otherworlders and blends magic and science in its weaponry. Merchants from the East, such as Damrada, are its discreet vanguard in the countries of the West.',
    },
    capitalLocationId: 'loc-tsr-eastern-empire',
    color: '#a03a3a',
    tags: ['impero'],
  }),
  nation({
    id: 'nation-tsr-dhamargania',
    name: 'Dhamargania',
    localizedName: { it: 'Dhamargania, la rovina sacra', en: 'Dhamargania, the Holy Ruin' },
    japaneseName: '聖虚ダマルガニア',
    type: 'neutral_land',
    referenceStatus: 'needs_verification',
    description: {
      it: "Il deserto dei giganti a ovest del continente, dominio del re demone Dagruel e rivale di Lubelius.",
      en: "The desert of the giants in the west of the continent, domain of the demon lord Dagruel and rival of Lubelius.",
    },
    descriptionLong: {
      it: "Gli edifici sono in gran parte sepolti dalla sabbia e il deserto continua ad avanzare; solo attorno alla grande torre centrale resta qualcosa di simile a una città. Secondo i racconti fu qui che Guy e Milim si affrontarono in tempi antichi, distruggendo ogni cosa.",
      en: 'Most of its buildings are buried in sand and the desert keeps advancing; only around the great central tower does something like a city survive. According to the tales, this is where Guy and Milim fought in ancient times, destroying everything.',
    },
    capitalLocationId: 'loc-tsr-dhamargania',
    color: '#c8a46a',
    tags: ['giganti', 'deserto', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-el-dorado',
    name: 'El Dorado',
    localizedName: { it: "El Dorado, la terra dell'oro", en: 'El Dorado, the Land of Gold' },
    japaneseName: '黄金郷エルドラド',
    type: 'great_nation',
    description: {
      it: 'Il continente oltre il mare su cui regna il re demone Leon Cromwell, ricco di miniere attorno a un vulcano.',
      en: 'The continent across the sea ruled by the demon lord Leon Cromwell, rich in mines around a volcano.',
    },
    descriptionLong: {
      it: "La capitale è progettata con tale precisione da formare essa stessa un enorme cerchio magico. I metalli estratti vicino al vulcano centrale vengono venduti anche agli umani, mentre una parte del territorio confina con il mondo dei demoni ed è stata a lungo bersaglio delle loro incursioni.",
      en: 'The capital is laid out so precisely that it forms a huge magic circle of its own. The metals mined near the central volcano are sold to humans too, while part of the land borders the demon realm and has long been a target of its raids.',
    },
    capitalLocationId: 'loc-tsr-el-dorado',
    color: '#d9b23c',
    tags: ['leon', 're-demoni'],
  }),
  nation({
    id: 'nation-tsr-ice-continent',
    name: 'Ice Continent',
    localizedName: { it: 'Continente di ghiaccio', en: 'Ice Continent' },
    type: 'neutral_land',
    referenceStatus: 'needs_verification',
    description: {
      it: 'La terra gelata a nord, dove il re demone Guy Crimson abita il palazzo di ghiaccio bianco insieme alla sua corte di demoni.',
      en: 'The frozen land to the north, where the demon lord Guy Crimson lives in the white ice palace with his court of demons.',
    },
    descriptionLong: {
      it: "Vi abita anche Velzard, il Drago di Ghiaccio e sorella maggiore di Veldora, la compagna più fidata di Guy. Attorno al continente si stende un mare popolato di mostri, che rende quasi impossibile raggiungerlo in nave.",
      en: "Velzard, the Ice Dragon and elder sister of Veldora, also lives there as Guy's closest confidant. Around the continent lies a sea full of monsters, which makes it almost impossible to reach by ship.",
    },
    capitalLocationId: 'loc-tsr-ice-continent',
    color: '#bcd9e8',
    tags: ['guy', 're-demoni'],
  }),
];
