import type { Character } from '@/types';
import { ch } from './characterHelpers';

/**
 * Solo Leveling · Ashborn e i Monarchi originali più rilevanti per la storia principale
 * (Antares, Baran, Legia, Rakan, Sillad, Querehsha). Tarnak e Yogumunt (poche informazioni nelle
 * fonti) e gli «eredi» (Esil Radiru, Gray, Ammut, Arsha, Sirka, legati a Ragnarok) restano fuori
 * da questo batch. Fonti: en-wiki «Solo Leveling» (sezione Monarchs) e ko-wiki (elenco dei
 * Monarchi). I titoli dei Monarchi (Distruzione, Fiamma Bianca, Zanna, Gelo, Inizio, Piaghe) sono
 * resi dall'inglese della wiki; il destino finale di molti Monarchi non è dichiarato: `unknown`.
 */
export const slCharactersMonarchs: Character[] = [
  ch({
    id: 'char-sl-ashborn',
    name: 'Ashborn',
    nameLocal: '아스본',
    importance: 'major',
    role: ['shadow_monarch'],
    status: 'unknown',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-sung-jinwoo', 'char-sl-igris'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Lo sceglie come successore, lo salva dopo la morte e gli trasmette i suoi poteri', en: 'Chooses him as successor, saves him after his death and passes on his powers' } },
      { targetCharacterId: 'char-sl-igris', label: { it: 'Il cavaliere che gli aveva giurato fedeltà', en: 'The knight who had served him' } },
    ],
    shortDescription: {
      it: "Il Monarca delle Ombre originale, stanco della guerra, che sceglie Jinwoo come successore.",
      en: 'The original Shadow Monarch, weary of the war, who chooses Jinwoo as his successor.',
    },
    longDescription: {
      it: "Ashborn è il Monarca delle Ombre originale, chiamato anche Re dei Morti. Stanco dello scontro eterno tra Monarchi e Sovrani, designa Jinwoo come successore: quando i Monarchi uccidono Jinwoo, Ashborn compare, lo riporta in vita, gli racconta il proprio passato e gli trasmette i poteri che gli restano, poi cade in un sonno eterno. La wiki inglese lo definisce anche «il più forte dei Sovrani», in apparente contrasto con il titolo di Monarca: la questione resta da verificare.",
      en: "Ashborn is the original Shadow Monarch, also called the King of the Dead. Weary of the eternal clash between Monarchs and Rulers, he names Jinwoo as successor: when the Monarchs kill Jinwoo, Ashborn appears, brings him back, tells him of his past and passes on the powers he has left, then falls into an eternal sleep. The English Wikipedia also calls him 'the strongest Ruler', which seems to clash with the Monarch title: the point remains to be verified.",
    },
    tags: ['monarca-delle-ombre', 'successione'],
  }),
  ch({
    id: 'char-sl-antares',
    name: 'Antares',
    nameLocal: '안타레스',
    aliases: [{ it: 'Re dei Draghi', en: 'King of Dragons' }, { it: 'Monarca della Distruzione', en: 'Monarch of Destruction' }],
    importance: 'major',
    role: ['monarch', 'antagonist'],
    status: 'deceased',
    enemies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: "Invade il mondo umano per stanarlo; nella linea temporale rivista Jinwoo lo sconfigge di nuovo", en: 'Invades the human world to draw him out; in the revised timeline Jinwoo defeats him again' } },
    ],
    shortDescription: {
      it: "Il Re dei Draghi e Monarca della Distruzione, il più forte dei Monarchi e antagonista finale.",
      en: 'The King of Dragons and Monarch of Destruction, the strongest Monarch and the final antagonist.',
    },
    longDescription: {
      it: "Antares è il Re dei Draghi, il Monarca della Distruzione e il più forte tra i Monarchi. Invade il mondo degli umani per attirare Jinwoo allo scoperto ed è l'antagonista finale; nella storia principale viene ucciso dai Sovrani, mentre nella linea temporale rivista è Jinwoo a sconfiggerlo.",
      en: "Antares is the King of Dragons, the Monarch of Destruction and the strongest of the Monarchs. He invades the human world to draw Jinwoo out and is the final antagonist; in the main story he is killed by the Rulers, while in the revised timeline Jinwoo defeats him.",
    },
    tags: ['monarca', 'draghi'],
  }),
  ch({
    id: 'char-sl-baran',
    name: 'Baran',
    nameLocal: '바란',
    aliases: [{ it: 'Re dei Demoni', en: 'King of Demons' }, { it: 'Monarca della Fiamma Bianca', en: 'White Flame Monarch' }],
    importance: 'major',
    role: ['monarch', 'antagonist'],
    status: 'unknown',
    enemies: ['char-sl-sung-jinwoo'],
    relationships: [
      { targetCharacterId: 'char-sl-sung-jinwoo', label: { it: 'Il primo Monarca che Jinwoo sconfigge, al Castello dei Demoni', en: 'The first Monarch Jinwoo defeats, at the Demon Castle' } },
    ],
    shortDescription: {
      it: 'Il Re dei Demoni e Monarca della Fiamma Bianca, il primo Monarca affrontato e sconfitto da Jinwoo.',
      en: 'The King of Demons and White Flame Monarch, the first Monarch Jinwoo faces and defeats.',
    },
    longDescription: {
      it: "Baran è il Re dei Demoni, il Monarca della Fiamma Bianca. Jinwoo lo affronta e lo sconfigge nel Castello dei Demoni: è il primo Monarca che incontra. La sua cavalcatura, la viverna Kaisellin, diventa poi l'ombra Kaisel.",
      en: "Baran is the King of Demons, the White Flame Monarch. Jinwoo faces and defeats him in the Demon Castle: he is the first Monarch he meets. His mount, the wyvern Kaisellin, later becomes the shadow Kaisel.",
    },
    tags: ['monarca', 'demoni'],
  }),
  ch({
    id: 'char-sl-legia',
    name: 'Legia',
    nameLocal: '레기아',
    aliases: [{ it: 'Re dei Giganti', en: 'King of Giants' }, { it: "Monarca dell'Inizio", en: 'Monarch of the Beginning' }],
    importance: 'major',
    role: ['monarch', 'antagonist'],
    status: 'unknown',
    enemies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: "Il Re dei Giganti e Monarca dell'Inizio, il boss nascosto del Gate di rango S di Tokyo.",
      en: 'The King of Giants and Monarch of the Beginning, the hidden boss of the Tokyo S-rank Gate.',
    },
    longDescription: {
      it: "Legia è il Re dei Giganti, il Monarca dell'Inizio. Nella crisi giapponese è il boss nascosto del Gate di rango S di Tokyo. Il Gate è associato a Tokyo da una sola fonte (wiki inglese): la città non è confermata altrove.",
      en: "Legia is the King of Giants, the Monarch of the Beginning. In the Japan crisis he is the hidden boss of the S-rank Gate in Tokyo. The Gate is tied to Tokyo by a single source (English Wikipedia): the city is not confirmed elsewhere.",
    },
    tags: ['monarca', 'giganti'],
  }),
  ch({
    id: 'char-sl-rakan',
    name: 'Rakan',
    aliases: [{ it: 'Re delle Bestie', en: 'King of Beasts' }, { it: 'Monarca delle Zanne', en: 'Fang Monarch' }],
    importance: 'supporting',
    role: ['monarch', 'antagonist'],
    status: 'unknown',
    allies: ['char-sl-sillad', 'char-sl-querehsha'],
    enemies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: 'Il Re delle Bestie e Monarca delle Zanne, che indaga su Jinwoo con Sillad dopo Jeju.',
      en: 'The King of Beasts and Fang Monarch, who investigates Jinwoo with Sillad after Jeju.',
    },
    longDescription: {
      it: "Rakan è il Re delle Bestie, il Monarca delle Zanne. Il successo di Jinwoo a Jeju attira la sua attenzione: indaga su di lui insieme a Sillad, e durante la crisi giapponese si allea con Tarnak e Querehsha. La ko-wiki lo elenca solo con il titolo («Monarca delle Zanne»), senza il nome.",
      en: "Rakan is the King of Beasts, the Fang Monarch. Jinwoo's success on Jeju draws his attention: he investigates him together with Sillad, and during the Japan crisis he teams up with Tarnak and Querehsha. The Korean Wikipedia lists him only by title ('Monarch of Fangs'), without the name.",
    },
    tags: ['monarca', 'bestie'],
  }),
  ch({
    id: 'char-sl-sillad',
    name: 'Sillad',
    aliases: [{ it: 'Re del Popolo della Neve', en: 'King of Snow Folk' }, { it: 'Monarca del Gelo', en: 'Frost Monarch' }],
    importance: 'supporting',
    role: ['monarch', 'antagonist'],
    status: 'unknown',
    referenceStatus: 'needs_verification',
    allies: ['char-sl-rakan'],
    enemies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: 'Il Re del Popolo della Neve e Monarca del Gelo, che indaga su Jinwoo insieme a Rakan.',
      en: 'The King of Snow Folk and Frost Monarch, who investigates Jinwoo alongside Rakan.',
    },
    longDescription: {
      it: "Sillad è il Re del Popolo della Neve, il Monarca del Gelo. Dopo gli eventi di Jeju indaga su Jinwoo insieme a Rakan. Non compare nell'elenco della ko-wiki consultata: i dati poggiano su una sola fonte.",
      en: "Sillad is the King of Snow Folk, the Frost Monarch. After the Jeju events he investigates Jinwoo together with Rakan. He is not in the Korean Wikipedia list consulted: the data rests on a single source.",
    },
    tags: ['monarca', 'popolo-della-neve'],
  }),
  ch({
    id: 'char-sl-querehsha',
    name: 'Querehsha',
    nameLocal: '퀘레샤',
    aliases: [{ it: 'Regina degli Insetti', en: 'Queen of Insects' }, { it: 'Monarca delle Piaghe', en: 'Monarch of Plagues' }],
    importance: 'supporting',
    role: ['monarch', 'antagonist'],
    status: 'unknown',
    allies: ['char-sl-rakan'],
    enemies: ['char-sl-sung-jinwoo'],
    shortDescription: {
      it: 'La Regina degli Insetti e Monarca delle Piaghe, alleata di Rakan nella crisi giapponese.',
      en: 'The Queen of Insects and Monarch of Plagues, allied with Rakan during the Japan crisis.',
    },
    longDescription: {
      it: "Querehsha è la Regina degli Insetti, la Monarca delle Piaghe. Durante la crisi giapponese si unisce a Rakan e Tarnak.",
      en: "Querehsha is the Queen of Insects, the Monarch of Plagues. During the Japan crisis she teams up with Rakan and Tarnak.",
    },
    tags: ['monarca', 'insetti'],
  }),
];
