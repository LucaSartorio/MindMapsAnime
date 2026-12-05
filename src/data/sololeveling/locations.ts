import type { Location } from '@/types';

/**
 * Luoghi di Solo Leveling (batch 4): SOLO ciò che una fonte consultata nomina come luogo (S1 en-wiki, S3 ko-wiki,
 * S27 per il Red Gate). A livello di paese: Corea del Sud, Giappone, Stati Uniti, Cina. Sotto il paese: Jeju (S1, S3),
 * Seul e il Gate di Tokyo (`needs_verification`: fonte unica o non ufficiale). Nei livelli dungeon: Doppio Dungeon,
 * Castello del Demone, Red Gate, Mondo del Caos (canone incerto) e la Terra come centro del layout.
 * Non compaiono (nessuna fonte affidabile): distretti di Seul, Busan, città americane, Brasile, sede
 * dell'Associazione Hunter, Tempio di Cartenon (solo S25, mirror non verificato), la collocazione terrestre dei dungeon.
 *
 * `x`/`y` li scrive `apply_pins` del generatore `scripts/mapgen/sololeveling.py` (dizionari `PINS_BY_LEVEL`):
 * non modificarle a mano. Capitoli/episodi omessi: nessuna fonte li dichiara per luogo.
 */
const loc = (l: Omit<Location, 'worldId' | 'canonStatus' | 'referenceStatus'> &
  Partial<Pick<Location, 'canonStatus' | 'referenceStatus'>>): Location => ({
  worldId: 'world-sololeveling',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...l,
});

export const slLocations: Location[] = [
  /* ---------------- sl-map-world: paesi ---------------- */
  loc({
    id: 'loc-sl-south-korea',
    mapLevelId: 'sl-map-world',
    x: 1710,
    y: 340,
    name: 'South Korea',
    localizedName: { it: 'Corea del Sud', en: 'South Korea' },
    type: 'nation',
    importance: 'main',
    nationId: 'nation-sl-south-korea',
    boundaryId: 'bnd-sl-south-korea',
    subMapLevelId: 'sl-map-korea',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-cha-hae-in', 'char-sl-go-gunhee', 'char-sl-woo-jinchul'],
    shortDescription: {
      it: "Il paese della storia: Hunter, Gate e gilde sotto la supervisione dell'Associazione Hunter coreana. Doppio clic per aprire la mappa della Corea del Sud.",
      en: 'The country of the story: Hunters, Gates and guilds under the supervision of the Korean Hunters Association. Double-click to open the South Korea map.',
    },
    longDescription: {
      it: "Sung Jinwoo è un Hunter coreano e la storia segue le sue imprese: l'Associazione Hunter coreana, guidata prima da Go Gunhee e poi da Woo Jinchul, sovrintende a tutti gli Hunter, i Gate e le gilde attivi nel paese. L'edizione giapponese sposta la vicenda in Giappone e cambia i nomi; qui si segue l'originale coreano.",
      en: "Sung Jinwoo is a Korean Hunter and the story follows his exploits: the Korean Hunters Association, headed first by Go Gunhee and then by Woo Jinchul, oversees all the hunters, gates and guilds active in the country. The Japanese edition moves the story to Japan and changes the names; this dataset follows the Korean original.",
    },
    tags: ['paese', 'corea'],
  }),
  loc({
    id: 'loc-sl-japan',
    mapLevelId: 'sl-map-world',
    x: 1750,
    y: 381,
    name: 'Japan',
    localizedName: { it: 'Giappone', en: 'Japan' },
    type: 'nation',
    importance: 'secondary',
    nationId: 'nation-sl-japan',
    boundaryId: 'bnd-sl-japan',
    characterIds: ['char-sl-goto-ryuji', 'char-sl-matsumoto-shigeo', 'char-sl-rakan', 'char-sl-querehsha'],
    shortDescription: {
      it: "Il paese di Goto Ryuji e dell'Associazione Hunter giapponese, teatro della «crisi giapponese».",
      en: 'The country of Goto Ryuji and of the Japanese Hunters Association, the setting of the "Japan crisis".',
    },
    longDescription: {
      it: "Goto Ryuji è considerato il più forte Hunter del Giappone; Matsumoto Shigeo presiede l'Associazione Hunter giapponese e vorrebbe sfruttare la crisi di Jeju per rivendicare l'isola a favore del Giappone. Nella «crisi giapponese» sono coinvolti dei Monarchi, tra cui Rakan e Querehsha; la ko-wiki ricorda un enorme Gate giapponese da cui compare un Monarca.",
      en: "Goto Ryuji is regarded as Japan's strongest Hunter; Matsumoto Shigeo chairs the Japanese Hunters Association and wants to exploit the Jeju crisis to claim the island for Japan. Monarchs, among them Rakan and Querehsha, are involved in the 'Japan crisis'; the Korean Wikipedia recalls a huge Japanese Gate from which a Monarch appears.",
    },
    tags: ['paese', 'giappone'],
  }),
  loc({
    id: 'loc-sl-tokyo-s-rank-gate',
    mapLevelId: 'sl-map-world',
    x: 1811,
    y: 358,
    name: 'Tokyo S-rank Gate',
    localizedName: { it: 'Gate di rango S di Tokyo', en: 'Tokyo S-rank Gate' },
    type: 'landmark',
    importance: 'minor',
    nationId: 'nation-sl-japan',
    boundaryId: 'bnd-sl-japan',
    characterIds: ['char-sl-legia'],
    referenceStatus: 'needs_verification',
    shortDescription: {
      it: 'Il Gate di rango S della crisi giapponese, il cui boss nascosto è Legia. Il legame con Tokyo viene da una sola fonte.',
      en: 'The S-rank Gate of the Japan crisis, whose hidden boss is Legia. The tie to Tokyo comes from a single source.',
    },
    longDescription: {
      it: "La wiki inglese chiama «Gate di rango S di Tokyo» quello il cui boss nascosto è Legia, il Re dei Giganti; la ko-wiki parla solo di un enorme Gate giapponese. La città non è confermata da una seconda fonte affidabile, e nessun'altra località giapponese è documentata.",
      en: "The English Wikipedia calls the Gate whose hidden boss is Legia, the King of Giants, the 'Tokyo S-rank Gate'; the Korean Wikipedia speaks only of a huge Japanese Gate. The city is not confirmed by a second reliable source, and no other Japanese locality is documented.",
    },
    tags: ['gate', 'giappone'],
  }),
  loc({
    id: 'loc-sl-united-states',
    mapLevelId: 'sl-map-world',
    x: 470,
    y: 415,
    name: 'United States',
    localizedName: { it: 'Stati Uniti', en: 'United States' },
    type: 'nation',
    importance: 'secondary',
    nationId: 'nation-sl-united-states',
    boundaryId: 'bnd-sl-united-states',
    characterIds: ['char-sl-thomas-andre', 'char-sl-christopher-reed', 'char-sl-hwang-dongsoo'],
    shortDescription: {
      it: "Il paese di Thomas Andre e Christopher Reed, tra gli Hunter più forti d'America; qui opera anche Hwang Dongsoo.",
      en: "The country of Thomas Andre and Christopher Reed, among America's strongest Hunters; Hwang Dongsoo is also active here.",
    },
    longDescription: {
      it: "Le fonti consultate non nominano alcuna città americana: la mappa mostra solo il paese. Una guida editoriale colloca negli Stati Uniti la conferenza internazionale delle gilde, ma la wiki inglese non dice dove si tenga: dato non confermato.",
      en: 'The sources consulted name no American city: the map shows only the country. An editorial guide places the international guild conference in the United States, but the English Wikipedia does not say where it is held: unconfirmed.',
    },
    tags: ['paese', 'stati-uniti'],
  }),
  loc({
    id: 'loc-sl-china',
    mapLevelId: 'sl-map-world',
    x: 1530,
    y: 327,
    name: 'China',
    localizedName: { it: 'Cina', en: 'China' },
    type: 'nation',
    importance: 'minor',
    nationId: 'nation-sl-china',
    boundaryId: 'bnd-sl-china',
    characterIds: ['char-sl-liu-zhigang'],
    shortDescription: {
      it: 'Il paese di Liu Zhigang, il più forte Hunter cinese.',
      en: "The country of Liu Zhigang, China's strongest Hunter.",
    },
    longDescription: {
      it: 'Liu Zhigang è il secondo tra gli Hunter di livello nazionale e, per la wiki inglese, il più forte Hunter dell’Asia finché Jinwoo non lo supera. Nessun luogo cinese è documentato.',
      en: "Liu Zhigang is ranked second among the National Level Hunters and, per the English Wikipedia, the strongest Hunter in Asia until Jinwoo surpasses him. No Chinese place is documented.",
    },
    tags: ['paese', 'cina'],
  }),

  /* ---------------- sl-map-korea ---------------- */
  loc({
    id: 'loc-sl-jeju',
    mapLevelId: 'sl-map-korea',
    x: 312,
    y: 868,
    name: 'Jeju Island',
    localizedName: { it: 'Isola di Jeju', en: 'Jeju Island' },
    type: 'region',
    importance: 'main',
    nationId: 'nation-sl-south-korea',
    boundaryId: 'bnd-sl-jeju',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-cha-hae-in', 'char-sl-goto-ryuji'],
    shortDescription: {
      it: "L'isola delle incursioni contro il Re delle Formiche, in cui muoiono diversi Hunter di alto rango.",
      en: 'The island of the raids against the Ant King, in which several high-ranking Hunters die.',
    },
    longDescription: {
      it: "A Jeju si svolgono più incursioni: nella quarta muoiono dei Hunter, tra cui il giapponese Goto Ryuji, ucciso dal Re delle Formiche. Cha Hae-In vi resta incapacitata e Jinwoo uccide il Re delle Formiche. Dopo il suo successo sull'isola, Rakan e Sillad iniziano a indagare su di lui, e Matsumoto Shigeo voleva usarla per rivendicarla a favore del Giappone.",
      en: "Several raids take place on Jeju: in the fourth, Hunters die, among them the Japanese Goto Ryuji, killed by the Ant King. Cha Hae-In is incapacitated there and Jinwoo kills the Ant King. After his success on the island, Rakan and Sillad begin to investigate him, and Matsumoto Shigeo wanted to use it to claim the island for Japan.",
    },
    tags: ['isola', 're-delle-formiche'],
  }),
  loc({
    id: 'loc-sl-seoul',
    mapLevelId: 'sl-map-korea',
    x: 414,
    y: 318,
    name: 'Seoul',
    localizedName: { it: 'Seul', en: 'Seoul' },
    type: 'city',
    importance: 'secondary',
    nationId: 'nation-sl-south-korea',
    boundaryId: 'bnd-sl-seoul',
    referenceStatus: 'needs_verification',
    shortDescription: {
      it: "La capitale, mostrata come un'unica area senza distretti. Come luogo della storia poggia solo su fonti non ufficiali.",
      en: 'The capital, shown as a single area without districts. As a place of the story it rests only on unofficial sources.',
    },
    longDescription: {
      it: "Né la wiki inglese né la ko-wiki nominano Seul come luogo della vicenda. Guide non ufficiali vi collocano la sede dell'Associazione Hunter coreana (senza accordo sul distretto) e un grande Gate: non è confermato da fonti affidabili. Nessun distretto, quartiere o indirizzo è documentato.",
      en: "Neither the English nor the Korean Wikipedia names Seoul as a place of the story. Unofficial guides place the Korean Hunters Association's seat there (without agreeing on the district) and a large Gate: reliable sources do not confirm it. No district, neighbourhood or address is documented.",
    },
    tags: ['capitale'],
  }),

  /* ---------------- sl-map-dungeons: layout narrativo ---------------- */
  loc({
    id: 'loc-sl-double-dungeon',
    mapLevelId: 'sl-map-dungeons',
    x: 235,
    y: 520,
    name: 'Double Dungeon',
    localizedName: { it: 'Doppio Dungeon', en: 'Double Dungeon' },
    type: 'cave',
    importance: 'main',
    boundaryId: 'bnd-sl-double-dungeon',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-lee-joohee', 'char-sl-song-chiyul'],
    shortDescription: {
      it: 'Il raro e potentissimo dungeon doppio che quasi stermina il gruppo di Jinwoo e da cui nasce la sua ascesa.',
      en: "The rare and overwhelmingly powerful double dungeon that nearly wipes out Jinwoo's party and sets off his rise.",
    },
    longDescription: {
      it: "I sopravvissuti, tra cui Lee Joohee e Song Chiyul, ne restano traumatizzati. Subito dopo il Sistema sceglie Jinwoo come unico Giocatore. Nessuna fonte consultata indica dove si trovi sulla Terra.",
      en: 'The survivors, among them Lee Joohee and Song Chiyul, are left traumatized. Right afterwards the System picks Jinwoo as its only Player. None of the sources consulted says where on Earth it is.',
    },
    tags: ['dungeon', 'sistema'],
  }),
  loc({
    id: 'loc-sl-demon-castle',
    mapLevelId: 'sl-map-dungeons',
    x: 675,
    y: 500,
    name: 'Demon Castle',
    localizedName: { it: 'Castello del Demone', en: 'Demon Castle' },
    type: 'landmark',
    importance: 'main',
    boundaryId: 'bnd-sl-demon-castle',
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-baran'],
    shortDescription: {
      it: 'Il dungeon-castello dove Jinwoo sconfigge Baran, il primo Monarca che affronta.',
      en: 'The castle dungeon where Jinwoo defeats Baran, the first Monarch he faces.',
    },
    longDescription: {
      it: "Per la ko-wiki è un castello costruito dall'Architetto e popolato da demoni, dove Jinwoo ottiene l'oggetto che risveglia sua madre. Nessuna fonte consultata ne indica la posizione sulla Terra.",
      en: "Per the Korean Wikipedia it is a castle built by the Architect and filled with demons, where Jinwoo obtains the item that wakes his mother. None of the sources consulted gives its location on Earth.",
    },
    tags: ['dungeon', 'monarchi'],
  }),
  loc({
    id: 'loc-sl-red-gate',
    mapLevelId: 'sl-map-dungeons',
    x: 1150,
    y: 655,
    name: 'Red Gate',
    localizedName: { it: 'Red Gate', en: 'Red Gate' },
    type: 'dimension',
    importance: 'secondary',
    boundaryId: 'bnd-sl-red-gate',
    characterIds: ['char-sl-tank'],
    shortDescription: {
      it: "Il dungeon dell'«incidente del Red Gate», in cui compare Tank.",
      en: 'The dungeon of the "Red Gate incident", where Tank is encountered.',
    },
    longDescription: {
      it: "La wiki inglese lo nomina solo come «incidente del Red Gate» (voce di Tank); la ko-wiki ricorda un Red Gate «foresta invernale», dungeon di rango A da cui Jinwoo ottiene un soldato d'ombra. Le regole generali dei Red Gate (da una guida editoriale) non sono riportate qui.",
      en: "The English Wikipedia names it only as the 'Red Gate incident' (Tank's entry); the Korean Wikipedia recalls a 'winter forest' Red Gate, an A-rank dungeon from which Jinwoo gets a shadow soldier. The general rules of Red Gates (from an editorial guide) are not reported here.",
    },
    tags: ['dungeon', 'red-gate'],
  }),
  loc({
    id: 'loc-sl-chaos-world',
    mapLevelId: 'sl-map-dungeons',
    x: 1120,
    y: 225,
    name: 'Chaos World',
    localizedName: { it: 'Mondo del Caos', en: 'Chaos World' },
    type: 'dimension',
    importance: 'minor',
    boundaryId: 'bnd-sl-chaos-world',
    canonStatus: 'uncertain',
    referenceStatus: 'needs_verification',
    shortDescription: {
      it: 'Un altro mondo di cui si sa solo che vi rimase bloccata Sirka: canone incerto.',
      en: 'Another world of which we know only that Sirka was stranded there: uncertain canon.',
    },
    longDescription: {
      it: "La wiki inglese lo nomina nella voce di Sirka, rimasta bloccata lì e poi conosciuta da Cha Hae-In. Non è stato verificato in quale capitolo o linea narrativa compaia, né se rientri nel perimetro del webtoon (la ko-wiki e le liste di archi non lo citano): per questo è segnato come canone incerto.",
      en: "The English Wikipedia names it in Sirka's entry: she was stranded there and later met Cha Hae-In. In which chapter or storyline it appears, and whether it falls inside the webtoon's perimeter, has not been verified (the Korean Wikipedia and the arc lists do not mention it): it is therefore marked uncertain canon.",
    },
    tags: ['altro-mondo'],
  }),
  loc({
    id: 'loc-sl-earth',
    mapLevelId: 'sl-map-dungeons',
    x: 700,
    y: 840,
    name: 'Earth',
    localizedName: { it: 'La Terra', en: 'Earth' },
    type: 'planet',
    importance: 'secondary',
    boundaryId: 'bnd-sl-earth',
    shortDescription: {
      it: 'Il mondo umano, dove si aprono i Gate da cui passano i mostri; centro del layout dei dungeon.',
      en: 'The human world, where the Gates open through which monsters cross; the centre of the dungeon layout.',
    },
    longDescription: {
      it: 'In questo layout narrativo la Terra è solo il centro da cui partono i collegamenti verso le altre zone: i collegamenti sono presentazione e non hanno alcun significato spaziale.',
      en: 'In this narrative layout Earth is only the hub from which the links to the other zones depart: the links are presentation and carry no spatial meaning.',
    },
    tags: ['terra', 'gate'],
  }),
];
