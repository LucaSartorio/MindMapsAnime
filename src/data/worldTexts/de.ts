import type { WorldTexts } from './types';

/**
 * Testi in tedesco del registro mondi (`title`, `subtitle`, `description`), per `slug` del mondo.
 * IT/EN restano in `src/data/worlds.ts`; questo file arriva nel bundle client solo col chunk della lingua
 * (`ensureLocaleResources`), mentre Node/SSR/script lo applicano subito (`./eager.ts`).
 */
export const worldTextsDe: WorldTexts = {
  naruto: {
    title: 'Naruto',
    subtitle: 'Elementarnationen · Ninja-Welt',
    description: 'Erkunde die Elementarnationen, die Fünf Verborgenen Dörfer und die Wege der ikonischsten Ninja. Von den Missionen im Land der Wellen bis zum Vierten Ninja-Weltkrieg.',
  },
  hunterxhunter: {
    title: 'Hunter x Hunter',
    subtitle: 'Eine Welt der Hunter',
    description: 'Die Welt von Gon, Killua und den Huntern. Charaktere, Nen-Techniken, Fraktionen, Handlungsbögen und die Karte der Bekannten Welt: Kontinente, Nationen, Mobius-See und Dunkler Kontinent.',
  },
  onepiece: {
    title: 'One Piece',
    subtitle: 'Grand Line · Ära der Piraten',
    description: 'Die Welt von Ruffy und der Strohhutbande. Segle über die Grand Line, von East Blue bis Wano, durch die Inseln der vier Meere, Paradise, die Neue Welt und die Route zum One Piece.',
  },
  dragonball: {
    title: 'Dragon Ball',
    subtitle: 'Dragon Balls · Kampfkunst',
    description: 'Die Welt von Son-Goku: von der Suche nach den sieben Dragon Balls über die Kampfsportturniere und die Kämpfe gegen Freezer, Cell und Boo bis zum Turnier der Kraft in Dragon Ball Super.',
  },
  attackontitan: {
    title: 'Attack on Titan',
    subtitle: 'Mauern und Titanen',
    description: 'Die Welt von Attack on Titan in sieben originalen Karten rekonstruiert: die auf den Kopf gestellte Erde mit Marley, dem Nahen Osten und Hizuru, die Insel Paradis, die drei Mauern maßstabsgetreu mit ihren zwölf Bezirken, Shiganshina, Trost, Liberio und die Pfade. Eren, Mikasa, Armin und der Aufklärungstrupp, die Neun Titanen und ihre Träger, Marleys Krieger, die Ackermans und die Königsfamilie – vom Fall der Mauer Maria bis zum Grollen der Erde.',
  },
  bleach: {
    title: 'Bleach',
    subtitle: 'Soul Society · Shinigami',
    description: 'Die drei Welten von Bleach als originale Karte rekonstruiert: Karakura und die Welt der Lebenden, die Soul Society mit Seireitei und den 320 Bezirken des Rukongai, Hueco Mundo und Las Noches, das Dangai, der Reiōkyū und die Hölle. Ichigo, der Ersatz-Shinigami, die Gotei 13 mit allen Zanpakutō, Shikai und Bankai, Aizens Espada und die Quincy des Wandenreich – bis zum Tausendjährigen Blutkrieg.',
  },
  fullmetalalchemist: {
    title: 'Fullmetal Alchemist',
    subtitle: 'Amestris · Äquivalenter Tausch',
    description: 'Amestris auf einer originalen Karte rekonstruiert: die fünf Gebiete mit Central City, Resembool, Ishval, Dublith und der Festung Briggs, die Nachbarländer und die Wüste von Xerxes Richtung Xing. Edward und Alphonse Elric und die Suche nach dem Stein der Weisen, das Militär und die Staatsalchemisten, die Homunculi und Father, vom Ishval-Krieg bis zum Versprochenen Tag, dazu der Film The Sacred Star of Milos.',
  },
  frieren: {
    title: 'Frieren',
    subtitle: 'Jenseits des Endes der Reise',
    description: 'Frierens langer Weg nach Aureole kommt bald: die nördlichen Lande, die Städte und Dörfer, die die Heldengruppe durchquerte, die Dämonen und die Prüfung zum Magier erster Klasse.',
  },
  toriko: {
    title: 'Toriko',
    subtitle: 'Gourmet World · Gourmet-Jäger',
    description: 'Die Gourmet-Ära kommt bald: die Menschenwelt und die Gourmet World, die legendären Zutaten, die Vier Himmelskönige und die Jagd nach GOD.',
  },
  fairytail: {
    title: 'Fairy Tail',
    subtitle: 'Fiore · Magiergilden',
    description: 'Der Kontinent Ishgar kommt bald: das Königreich Fiore mit Magnolia und der Fairy-Tail-Gilde, die Großen Magischen Spiele, Edolas und Alvarez.',
  },
  jujutsukaisen: {
    title: 'Jujutsu Kaisen',
    subtitle: 'Jujutsu-Zauberer & Fluchgeister',
    description: 'Das Japan der Jujutsu-Zauberer in sechs originalen Karten rekonstruiert: der Archipel mit den zehn Kolonien des Culling Game, Tokio, Shibuya unter dem Schleier, die Jujutsu-Oberschule Tokio, Kyoto und Sendai. Yuji, Megumi, Nobara und Gojo, die Clans Gojo, Zen’in und Kamo, die Katastrophenflüche, Kenjaku und Sukuna – von der Heian-Zeit und Gojos und Getos Vergangenheit bis zum Shibuya-Zwischenfall, dem Culling Game und dem Showdown in Shinjuku.',
  },
  demonslayer: {
    title: 'Demon Slayer',
    subtitle: 'Kimetsu no Yaiba · Taishō-Zeit',
    description: 'Das Japan der Taishō-Zeit kommt bald: der Berg Sagiri und die Endauswahl, das Vergnügungsviertel, das Dorf der Schwertschmiede, das Dämonenjäger-Korps und die Oberen Monde.',
  },
  blackclover: {
    title: 'Black Clover',
    subtitle: 'Königreich Clover · Magierritter',
    description: 'Der Kontinent der vier Farben: das Königreich Clover von Asta und Yuno, das militaristische Diamond, Spade der Dunklen Triade jenseits der neutralen Zone, Heart mit seinen Geistern. Die Grimoires und ihr Turm, die neun Magierritter-Kompanien und die Schwarzen Stiere, das Auge der Mitternachtssonne und die Elfen, die Dunkle Triade und die Teufel jenseits des Tors zur Unterwelt.',
  },
  sololeveling: {
    title: 'Solo Leveling',
    subtitle: 'Jäger, Tore und Dungeons',
    description: 'Die Erde von Solo Leveling auf originalen Karten rekonstruiert: die Länder der Jäger auf nationaler Ebene, Südkorea mit Seoul und der Insel Jeju sowie eine erzählerische Karte der Dungeons und anderen Welten, vom Doppel-Dungeon bis zum Dämonenschloss. Sung Jinwoo, der schwächste Jäger, den das System als einzigen Spieler auswählt, die Gilden und die Jägervereinigung, die Schattenarmee, die Monarchen und die Herrscher: die 22 Arcs des Webtoons und seiner Nebengeschichte.',
  },
  tensura: {
    title: "Meine Wiedergeburt als Schleim in einer anderen Welt",
    subtitle: "Tempest · Großer Wald von Jura",
    description: "Die Welt von Meine Wiedergeburt als Schleim in einer anderen Welt (That Time I Got Reincarnated as a Slime) auf originalen Karten rekonstruiert: die Zentrale Welt, der Große Wald von Jura und die Stadt Rimuru, Hauptstadt der Monsternation Tempest. Rimuru, der als Schleim wiedergeborene Büroangestellte, der Drache Veldora, Milim und die anderen Dämonenkönige, die Westliche Heilige Kirche, der Rat des Westens und das Östliche Kaiserreich: 13 Arcs des Mangas und der Light Novel, von der Höhle des versiegelten Drachen bis zum Krieg zwischen Engeln und Dämonen.",
  },
  mushokutensei: {
    title: "Mushoku Tensei",
    subtitle: "Die Reise des Rudeus Greyrat",
    description: "Rudeus’ Welt kommt bald: das Königreich Asura, der Dämonenkontinent, Millis, der Große Wald und der Teleportationsvorfall von Fittoa.",
  },
  rezero: {
    title: "Re:Zero",
    subtitle: "Ein neues Leben in einer anderen Welt",
    description: "Subaru Natsukis Welt kommt bald: das Königreich Lugunica und die Königswahl, das Heiligtum, die Wasserstadt Priestella und der Hexenkult.",
  },
  swordartonline: {
    title: "Sword Art Online",
    subtitle: "Aincrad · Virtuelle Welten",
    description: "Kiritos virtuelle Welten kommen bald: die hundert Ebenen von Aincrad, Alfheim, Gun Gale Online und die Underworld.",
  },
  sevendeadlysins: {
    title: "The Seven Deadly Sins",
    subtitle: "Britannia · Königreich Liones",
    description: "Das Britannia der Seven Deadly Sins kommt bald: das Königreich Liones, die Heiligen Ritter, die Zehn Gebote und der Krieg zwischen den Clans.",
  },
  myheroacademia: {
    title: "My Hero Academia",
    subtitle: "Spezialitäten · Profihelden",
    description: "Die Gesellschaft der Spezialitäten kommt bald: die U.A. High School, die Profihelden, die Schurkenliga und der Kampf gegen All For One.",
  },
  onepunchman: {
    title: "One Punch Man",
    subtitle: "Heldenvereinigung · Stadt Z",
    description: "Saitamas Welt kommt bald: die Städte von A bis Z, die Heldenvereinigung und ihre Klassen, die Monster und die Monstervereinigung.",
  },
  madeinabyss: {
    title: "Made in Abyss",
    subtitle: "Orth · Die Schichten des Abgrunds",
    description: "Der Abstieg von Riko und Reg kommt bald: die Stadt Orth, die Schichten des Abgrunds, sein Fluch und die Weißen Pfeifen.",
  },
  shangrilafrontier: {
    title: "Shangri-La Frontier",
    subtitle: "Das Full-Dive-VR-Spiel",
    description: "Sunrakus Spielwelt kommt bald: die Regionen von Shangri-La Frontier, die Unique Monsters, die legendären Quests und die Spielerclans.",
  },
  chainsawman: {
    title: "Chainsaw Man",
    subtitle: "Öffentliche Sicherheit · Teufelsjäger",
    description: "Denjis Welt kommt bald: die Teufelsjäger der Öffentlichen Sicherheit, die Teufel und ihre Verträge, die Schauplätze der härtesten Kämpfe.",
  },
  berserk: {
    title: "Berserk",
    subtitle: "Midland · Das Zeitalter des Schwertes",
    description: "Guts’ Welt kommt bald: das Königreich Midland, die Falkenbande, das Kushan-Reich, die Hand Gottes und die Reise nach Elfhelm.",
  },
  magi: {
    title: "Magi",
    subtitle: "Dungeons · Dschinns",
    description: "Aladdins Welt kommt bald: die Dungeons und ihre Dschinns, Balbadd, Sindria, das Kou-Reich und Magnostadt.",
  },
  jojo: {
    title: "JoJo’s Bizarre Adventure",
    subtitle: "Stands · Die Blutlinie der Joestars",
    description: "Die Joestar-Saga kommt bald: Hamon, die Stands, die Reise nach Ägypten, Morioh und Neapel.",
  },
  shieldhero: {
    title: "The Rising of the Shield Hero",
    subtitle: "Melromarc · Die vier Kardinalhelden",
    description: "Naofumis Welt kommt bald: das Königreich Melromarc, die vier Kardinalhelden, die Wellen der Katastrophe und Faubrey.",
  },
  fireforce: {
    title: "Fire Force",
    subtitle: "Tokio · Spezial-Feuerwehrkompanien",
    description: "Shinras Tokio kommt bald: die Spezial-Feuerwehrkompanien, die Infernals, die Generationen von Pyrokineten und das Rätsel der menschlichen Selbstentzündung.",
  },
  vinlandsaga: {
    title: "Vinland Saga",
    subtitle: "Island · England · Vinland",
    description: "Thorfinns Reise kommt bald: Island, Knuts England, Ketils Hof in Dänemark und die Route nach Vinland.",
  },
  overlord: {
    title: "Overlord",
    subtitle: "Nazarick · Die Neue Welt",
    description: "Die Neue Welt von Ainz Ooal Gown kommt bald: das Große Grab von Nazarick, das Königreich Re-Estize, das Baharuth-Reich und die Slane-Theokratie.",
  },
  drstone: {
    title: "Dr. Stone",
    subtitle: "Das Königreich der Wissenschaft",
    description: "Senkus versteinerte Welt kommt bald: das Dorf Ishigami, Tsukasas Reich der Stärke, die Schatzinsel und die Wiedergeburt der Zivilisation.",
  },
  gachiakuta: {
    title: "Gachiakuta",
    subtitle: "Der Abgrund · Die Cleaner",
    description: "Rudos Welt kommt bald: die schwebende Stadt, der Abgrund, in den Müll und Verurteilte geworfen werden, die Cleaner und die Giver mit ihren Werkzeugen.",
  },
};
