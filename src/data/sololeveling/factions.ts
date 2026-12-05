import type { Faction } from '@/types';

const fac = (f: Omit<Faction, 'worldId'>): Faction => ({
  worldId: 'world-sololeveling',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...f,
});

/**
 * Fazioni di Solo Leveling (batch 7). Tipi usati (tutti già noti a `FACTION_TYPE_LABELS`, nessuna etichetta nuova):
 *  - `organization` → le Associazioni Hunter e le gilde;
 *  - `army`         → l'esercito d'ombre di Jinwoo;
 *  - `race`         → i Monarchi e i Sovrani (due stirpi, non organizzazioni).
 *
 * `characterIds` elenca solo personaggi del dataset; chi non ha scheda compare per nome nell'organigramma
 * (`structure.ts`, `x()`) o nel testo. Nessuna sede (nessun luogo di Seoul o di altre città è sorgentato) e nessun
 * `nationId` dove la fonte non nomina un paese. Le gilde senza un solo personaggio con scheda e senza un fatto reale
 * oltre al nome (Fiend, Fame, Reapers, la «China Guild Association», la gilda Asura del seguito Ragnarok) non sono
 * modellate; la Federal Bureau of Hunters americana nemmeno. `needs_verification` dove il dato poggia su fonti
 * editoriali o su una sola fonte.
 */
export const slFactions: Faction[] = [
  /* ======================= ASSOCIAZIONI HUNTER ======================= */
  fac({
    id: 'faction-sl-korean-hunters-association',
    type: 'organization',
    name: 'Korean Hunters Association',
    localizedName: { it: 'Associazione Hunter coreana', en: 'Korean Hunters Association' },
    nationId: 'nation-sl-south-korea',
    description: {
      it: "L'ente statale che in Corea sovrintende a Hunter, Gate e gilde. Ne sono presidenti Go Gunhee e, dopo di lui, Woo Jinchul.",
      en: 'The government body that oversees Hunters, Gates and guilds in Korea. Its chairmen are Go Gunhee and, after him, Woo Jinchul.',
    },
    longDescription: {
      it: "È l'Associazione a riesaminare il rango di Jinwoo e a certificarlo come Hunter di rango S, e il presidente Go Gunhee gli propone un incarico interno che lui rifiuta. Go Gunhee, uno dei migliori Hunter di rango S, è anche uno dei «vasi» dei Sovrani; muore nella guerra con i Monarchi e gli succede Woo Jinchul, prima ispettore capo della squadra di sorveglianza dell'Associazione, che diventa il primo essere umano a sapere della guerra. Nell'organigramma figurano anche gli ispettori della sorveglianza.",
      en: "It is the Association that reassesses Jinwoo's rank and certifies him as an S-rank Hunter, and its chairman Go Gunhee offers him an internal post, which he declines. Go Gunhee, one of the best S-rank Hunters, is also one of the Rulers' vessels; he dies in the war with the Monarchs and is succeeded by Woo Jinchul, formerly chief inspector of the Association's surveillance team, who becomes the first human to know of the war. The surveillance team's inspectors also appear in the organigram.",
    },
    leaderIds: ['char-sl-go-gunhee', 'char-sl-woo-jinchul'],
    characterIds: ['char-sl-go-gunhee', 'char-sl-woo-jinchul', 'char-sl-kang-taeshik'],
    arcIds: ['arc-sl-retesting-rank', 'arc-sl-recruitment', 'arc-sl-monarchs-war'],
    tags: ['associazione-hunter', 'corea'],
  }),
  fac({
    id: 'faction-sl-japanese-hunters-association',
    type: 'organization',
    name: 'Japanese Hunters Association',
    localizedName: { it: 'Associazione Hunter giapponese', en: 'Japanese Hunters Association' },
    nationId: 'nation-sl-japan',
    referenceStatus: 'needs_verification',
    description: {
      it: "L'omologa giapponese dell'Associazione Hunter coreana, presieduta da Matsumoto Shigeo.",
      en: "Japan's counterpart of the Korean Hunters Association, chaired by Matsumoto Shigeo.",
    },
    longDescription: {
      it: "Durante la crisi delle formiche di Jeju il presidente Matsumoto, descritto come un manipolatore, vorrebbe sfruttare la situazione per rivendicare l'isola a favore del Giappone, e manda sul posto il gruppo di Goto Ryuji. Gli Hunter giapponesi partecipano alle incursioni congiunte con quelli coreani.",
      en: "During the ant crisis on Jeju the chairman Matsumoto, described as a manipulator, wants to use the situation to claim the island for Japan and sends Goto Ryuji's group there. Japanese Hunters take part in the joint raids with their Korean counterparts.",
    },
    leaderIds: ['char-sl-matsumoto-shigeo'],
    characterIds: ['char-sl-matsumoto-shigeo'],
    arcIds: ['arc-sl-jeju-island'],
    tags: ['associazione-hunter', 'giappone'],
  }),

  /* ============================== GILDE =============================== */
  fac({
    id: 'faction-sl-hunters-guild',
    type: 'organization',
    name: 'Hunters Guild',
    localizedName: { it: 'Gilda degli Hunter', en: 'Hunters Guild' },
    nationId: 'nation-sl-south-korea',
    description: {
      it: "Una delle più grandi gilde coreane, guidata dal capogilda Choi Jongin, Hunter di rango S; ne è vicecapo Cha Hae-In.",
      en: 'One of the largest Korean guilds, led by guild master Choi Jongin, an S-rank Hunter; Cha Hae-In is its vice master.',
    },
    longDescription: {
      it: "La gilda è organizzata in squadre d'assalto: la Squadra B è affidata a Son Kihoon. Jinwoo si unisce a una sua squadra per ripulire un Gate di rango A, conosce così Choi Jongin e i membri più forti, e quando il dungeon si trasforma in un Red Gate rivela la propria forza. Nel racconto è la gilda più forte del paese finché non nasce l'Ahjin.",
      en: "The guild is organised in strike teams: Strike Team B is run by Son Kihoon. Jinwoo joins one of its teams to clear an A-rank Gate, meets Choi Jongin and the strongest members that way, and reveals his strength when the dungeon turns into a Red Gate. In the story it is the strongest guild in the country until Ahjin appears.",
    },
    leaderIds: ['char-sl-choi-jongin'],
    characterIds: ['char-sl-choi-jongin', 'char-sl-cha-hae-in', 'char-sl-son-kihoon'],
    arcIds: ['arc-sl-hunters-guild-gate'],
    tags: ['gilda', 'corea'],
  }),
  fac({
    id: 'faction-sl-white-tiger-guild',
    type: 'organization',
    name: 'White Tiger Guild',
    localizedName: { it: 'Gilda della Tigre Bianca', en: 'White Tiger Guild' },
    nationId: 'nation-sl-south-korea',
    referenceStatus: 'needs_verification',
    description: {
      it: "Una delle gilde coreane di vertice, guidata dal capogilda Baek Yoonho, Hunter di rango S esperto di magia di trasformazione.",
      en: 'One of the top Korean guilds, led by guild master Baek Yoonho, an S-rank Hunter skilled in transformation magic.',
    },
    longDescription: {
      it: "È nata da Hunter usciti dalla gilda Fiend ed è nota per le regole chiare e i reparti ben organizzati; fra i suoi uomini c'è Kim Chul, tank di rango A, che partecipa alla spedizione finita nel Red Gate e che Jinwoo trasforma nell'ombra Iron. Baek Yoonho è il primo Hunter di rango S a capire che Jinwoo può crescere.",
      en: "It was founded by Hunters who left the Fiend Guild and is known for clear rules and well-run departments; among its men is Kim Chul, an A-rank tank, who takes part in the raid that ends up in the Red Gate and whom Jinwoo turns into the shadow Iron. Baek Yoonho is the first S-rank to realise that Jinwoo can grow.",
    },
    leaderIds: ['char-sl-baek-yoonho'],
    characterIds: ['char-sl-baek-yoonho', 'char-sl-iron', 'char-sl-ahn-sangmin'],
    arcIds: ['arc-sl-red-gate'],
    tags: ['gilda', 'corea'],
  }),
  fac({
    id: 'faction-sl-ahjin-guild',
    type: 'organization',
    name: 'Ahjin Guild',
    localizedName: { it: 'Gilda Ahjin', en: 'Ahjin Guild' },
    nationId: 'nation-sl-south-korea',
    referenceStatus: 'needs_verification',
    description: {
      it: "La gilda fondata da Sung Jinwoo, con Yoo Jinho vicepresidente; il nome lo suggerisce la sorella Jinah.",
      en: "The guild founded by Sung Jinwoo, with Yoo Jinho as vice-chairman; the name is suggested by his sister Jinah.",
    },
    longDescription: {
      it: "Sulla carta ha pochissimi iscritti, ma dietro c'è l'esercito d'ombre di Jinwoo, e nel racconto diventa la gilda più forte. Per cominciare Jinwoo accetta, per un compenso, di aiutare la Gilda dei Cavalieri a ripulire un Gate di rango A. Più avanti Cha Hae-In, vicecapo della Gilda degli Hunter, chiede di entrarvi.",
      en: "On paper it has very few members, but Jinwoo's shadow army stands behind it, and in the story it becomes the strongest guild. To get started Jinwoo agrees to help the Knights Guild clear an A-rank Gate for a fee. Later Cha Hae-In, vice master of the Hunters Guild, asks to join.",
    },
    leaderIds: ['char-sl-sung-jinwoo'],
    characterIds: ['char-sl-sung-jinwoo', 'char-sl-yoo-jinho', 'char-sl-cha-hae-in'],
    arcIds: ['arc-sl-ahjin-guild'],
    tags: ['gilda', 'corea', 'jinwoo'],
  }),
  fac({
    id: 'faction-sl-knights-guild',
    type: 'organization',
    name: 'Knights Guild',
    localizedName: { it: 'Gilda dei Cavalieri', en: 'Knights Guild' },
    nationId: 'nation-sl-south-korea',
    referenceStatus: 'needs_verification',
    description: {
      it: "Una gilda coreana guidata dal capogilda Park Jongsoo, Hunter di rango A, formata da soli Hunter di rango A.",
      en: 'A Korean guild led by guild master Park Jongsoo, an A-rank Hunter, made up solely of A-rank Hunters.',
    },
    longDescription: {
      it: "Ha più Hunter di rango A di ogni altra gilda coreana. Jinwoo accetta di ripulire per suo conto un Gate di rango A, in cambio di un compenso: è l'incarico con cui parte la gilda Ahjin.",
      en: 'It has more A-rank Hunters than any other Korean guild. Jinwoo agrees to clear an A-rank Gate for it in exchange for a fee, the job that gets the Ahjin Guild started.',
    },
    leaderIds: ['char-sl-park-jongsoo'],
    characterIds: ['char-sl-park-jongsoo'],
    arcIds: ['arc-sl-ahjin-guild'],
    tags: ['gilda', 'corea'],
  }),
  fac({
    id: 'faction-sl-scavenger-guild',
    type: 'organization',
    name: 'Scavenger Guild',
    localizedName: { it: 'Gilda Scavenger', en: 'Scavenger Guild' },
    nationId: 'nation-sl-united-states',
    referenceStatus: 'needs_verification',
    description: {
      it: "La grande gilda americana, attiva in tutto il paese, legata a Thomas Andre, primo tra gli Hunter di livello nazionale.",
      en: 'The big American guild, active across the country, tied to Thomas Andre, ranked first among the National Level Hunters.',
    },
    longDescription: {
      it: "Thomas Andre ne è il capo, e fra i suoi Hunter c'è il coreano Hwang Dongsoo, di rango S. La gilda manda i propri uomini anche in altri paesi. Alla conferenza internazionale delle gilde Jinwoo affronta e batte Andre, che diventa suo amico.",
      en: 'Thomas Andre heads it, and among its Hunters is the Korean S-rank Hwang Dongsoo. The guild also sends its men to other countries. At the international guild conference Jinwoo faces and beats Andre, who becomes his friend.',
    },
    leaderIds: ['char-sl-thomas-andre'],
    characterIds: ['char-sl-thomas-andre', 'char-sl-hwang-dongsoo'],
    arcIds: ['arc-sl-international-guild-conference'],
    tags: ['gilda', 'stati-uniti'],
  }),
  fac({
    id: 'faction-sl-draw-sword-guild',
    type: 'organization',
    name: 'Draw Sword Guild',
    localizedName: { it: 'Gilda Draw Sword', en: 'Draw Sword Guild' },
    nationId: 'nation-sl-japan',
    referenceStatus: 'needs_verification',
    description: {
      it: "La gilda giapponese più forte, il cui capogilda è Goto Ryuji, Hunter di rango S.",
      en: "Japan's strongest guild, whose guild master is the S-rank Hunter Goto Ryuji.",
    },
    longDescription: {
      it: "Al suo apice contava undici Hunter di rango S. Nella quarta incursione di Jeju il Re delle Formiche ne uccide sette, Goto compreso, e i quattro rimasti ricostruiscono la gilda sotto il nuovo capo Reiji Sugimoto.",
      en: 'At its peak it counted eleven S-rank Hunters. In the fourth Jeju raid the Ant King kills seven of them, Goto included, and the four who remain rebuild the guild under the new master Reiji Sugimoto.',
    },
    leaderIds: ['char-sl-goto-ryuji', 'char-sl-sugimoto-reiji'],
    characterIds: ['char-sl-goto-ryuji', 'char-sl-sugimoto-reiji'],
    arcIds: ['arc-sl-jeju-island', 'arc-sl-japan-crisis'],
    tags: ['gilda', 'giappone'],
  }),

  /* ======================= ESERCITO D'OMBRE E STIRPI ======================= */
  fac({
    id: 'faction-sl-shadow-army',
    type: 'army',
    name: 'Shadow Army',
    localizedName: { it: "Esercito d'ombre", en: 'Shadow Army' },
    description: {
      it: "L'esercito di soldati immortali risvegliati dal potere del Monarca delle Ombre: Ashborn ne era il padrone originale, ora lo comanda Jinwoo.",
      en: 'The army of immortal soldiers raised by the power of the Shadow Monarch: Ashborn was its original master, and Jinwoo now commands it.',
    },
    longDescription: {
      it: "Jinwoo lo costruisce estraendo le ombre di chi sconfigge: Igris, il cavaliere di Ashborn, Beru, ricavato dal Re delle Formiche, Iron, Tank, Greed e Kaisel, la viverna di Baran. Al vertice stanno il Gran Maresciallo Bellion e i marescialli, Igris e Beru; solo le ombre di grado comandante o generale parlano.",
      en: "Jinwoo builds it by extracting the shadows of those he defeats: Igris, Ashborn's knight, Beru, drawn from the Ant King, Iron, Tank, Greed and Kaisel, Baran's wyvern. At the top stand the Grand Marshal Bellion and the marshals, Igris and Beru; only shadows of commander or general grade can speak.",
    },
    leaderIds: ['char-sl-sung-jinwoo'],
    characterIds: [
      'char-sl-sung-jinwoo',
      'char-sl-ashborn',
      'char-sl-bellion',
      'char-sl-igris',
      'char-sl-beru',
      'char-sl-iron',
      'char-sl-tank',
      'char-sl-kaisel',
      'char-sl-hwang-dongsoo',
      'char-sl-kargalgan',
    ],
    arcIds: ['arc-sl-job-change', 'arc-sl-jeju-island', 'arc-sl-monarchs-war', 'arc-sl-final-battle'],
    jutsuIds: ['tec-sl-shadow-soldiers', 'tec-sl-shadow-preservation', 'tec-sl-monarchs-domain'],
    tags: ['esercito-d-ombre', 'monarca-delle-ombre'],
  }),
  fac({
    id: 'faction-sl-monarchs',
    type: 'race',
    name: 'Monarchs',
    localizedName: { it: 'Monarchi', en: 'Monarchs' },
    description: {
      it: "Un'antica stirpe di signori delle razze mostruose, decisa a sterminare gli esseri umani; il loro capo è Antares, re dei draghi.",
      en: 'An ancient line of overlords of the monster races, bent on wiping out humankind; their leader is Antares, king of the dragons.',
    },
    longDescription: {
      it: "I Monarchi originali sono Antares, Baran, Rakan, Sillad, Tarnak, Legia, Querehsha e Yogumunt. Da sempre in guerra con i Sovrani, osservano Jinwoo e a un certo punto lo uccidono, ma lui li affronta uno dopo l'altro: batte Baran nel Castello dei Demoni e poi, fra gli altri, Rakan e Sillad. Antares guida l'ultima invasione della Terra.",
      en: 'The original Monarchs are Antares, Baran, Rakan, Sillad, Tarnak, Legia, Querehsha and Yogumunt. At war with the Rulers since time immemorial, they watch Jinwoo and at one point kill him, but he faces them one by one: he beats Baran in the Demon Castle and later, among others, Rakan and Sillad. Antares leads the final invasion of Earth.',
    },
    leaderIds: ['char-sl-antares'],
    characterIds: [
      'char-sl-antares',
      'char-sl-baran',
      'char-sl-rakan',
      'char-sl-sillad',
      'char-sl-legia',
      'char-sl-querehsha',
      'char-sl-tarnak',
      'char-sl-yogumunt',
    ],
    locationIds: ['loc-sl-demon-castle'],
    arcIds: ['arc-sl-monarchs-war', 'arc-sl-final-battle'],
    tags: ['monarchi', 'sovrani'],
  }),
  fac({
    id: 'faction-sl-rulers',
    type: 'race',
    name: 'Rulers',
    localizedName: { it: 'Sovrani', en: 'Rulers' },
    referenceStatus: 'needs_verification',
    description: {
      it: "Un'antica stirpe di esseri alati che proteggono l'umanità dai Monarchi, in guerra con loro da tempo immemorabile.",
      en: 'An ancient line of winged beings who protect humankind from the Monarchs, at war with them since time immemorial.',
    },
    longDescription: {
      it: "I Sovrani agiscono attraverso «vasi» umani: tra i nomi noti ci sono Thomas Andre, Liu Zhigang, Christopher Reed, Siddharth Bachchan, Go Gunhee e Sung Ilhwan, il padre di Jinwoo. Nella guerra con i Monarchi Reed è il primo vaso a morire. Ashborn è detto anche «il più forte dei Sovrani». Alla fine i Sovrani uccidono Antares e, con la Coppa della Reincarnazione, fanno tornare il tempo indietro di dieci anni.",
      en: "The Rulers act through human 'vessels': known names include Thomas Andre, Liu Zhigang, Christopher Reed, Siddharth Bachchan, Go Gunhee and Sung Ilhwan, Jinwoo's father. In the war with the Monarchs Reed is the first vessel to die. Ashborn is also called 'the strongest Ruler'. In the end the Rulers kill Antares and, with the Cup of Reincarnation, turn time back ten years.",
    },
    leaderIds: [],
    characterIds: [
      'char-sl-thomas-andre',
      'char-sl-liu-zhigang',
      'char-sl-christopher-reed',
      'char-sl-siddharth-bachchan',
      'char-sl-go-gunhee',
      'char-sl-sung-ilhwan',
    ],
    arcIds: ['arc-sl-monarchs-war', 'arc-sl-final-battle'],
    jutsuIds: ['tec-sl-rulers-authority', 'tec-sl-rulers-vessel', 'tec-sl-cup-of-reincarnation'],
    tags: ['sovrani', 'monarchi', 'vasi'],
  }),
];
