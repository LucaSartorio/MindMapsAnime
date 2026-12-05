import type { Nation } from '@/types';

/**
 * Nazioni di Solo Leveling (batch 4): i paesi che l'opera usa davvero come luogo di azione o di provenienza di
 * personaggi con un ruolo di rilievo. Fonti (`docs/world-pipeline/sololeveling.md`): S1 (en-wiki: Corea, Stati Uniti,
 * Cina, Giappone, «il più forte Hunter di ciascun paese»), S3 (ko-wiki: nazionalità, Giappone, Cina, Stati Uniti).
 * India e Germania NON sono nazioni: compaiono solo come paese d'origine di un singolo Hunter (S1) e restano confini
 * senza nazione in `boundaries.ts`. Il tipo `great_nation` è una scelta di presentazione (l'intera area è cliccabile),
 * non un giudizio politico. La geometria sta nei confini (`labelPosition` non serve qui).
 * L'edizione giapponese sposta la storia in Giappone con nomi cambiati (S4): non usata, si segue l'originale coreano.
 */
const nation = (n: Omit<Nation, 'worldId' | 'canonStatus' | 'referenceStatus'> & Partial<Pick<Nation, 'referenceStatus'>>): Nation => ({
  worldId: 'world-sololeveling',
  canonStatus: 'canon',
  referenceStatus: 'verified',
  ...n,
});

export const slNations: Nation[] = [
  nation({
    id: 'nation-sl-south-korea',
    name: 'South Korea',
    localizedName: { it: 'Corea del Sud', en: 'South Korea' },
    type: 'great_nation',
    description: {
      it: "Il paese di Sung Jinwoo e di gran parte degli Hunter della storia. L'Associazione Hunter coreana vi sovrintende a Hunter, Gate e gilde; l'isola di Jeju è il teatro delle incursioni contro il Re delle Formiche.",
      en: "The country of Sung Jinwoo and of most of the story's Hunters. The Korean Hunters Association oversees hunters, gates and guilds there; Jeju Island is the stage of the raids against the Ant King.",
    },
    relatedLocationIds: ['loc-sl-south-korea', 'loc-sl-seoul', 'loc-sl-jeju'],
    boundaryId: 'bnd-sl-south-korea',
    color: '#6c63d9',
    tags: ['corea', 'associazione-hunter'],
  }),
  nation({
    id: 'nation-sl-japan',
    name: 'Japan',
    localizedName: { it: 'Giappone', en: 'Japan' },
    type: 'great_nation',
    description: {
      it: "Il paese di Goto Ryuji, ritenuto il più forte Hunter giapponese, e dell'Associazione Hunter giapponese guidata da Matsumoto Shigeo. Dà il nome alla «crisi giapponese», in cui sono coinvolti dei Monarchi.",
      en: "The country of Goto Ryuji, regarded as Japan's strongest Hunter, and of the Japanese Hunters Association headed by Matsumoto Shigeo. It gives its name to the 'Japan crisis', in which Monarchs are involved.",
    },
    relatedLocationIds: ['loc-sl-japan', 'loc-sl-tokyo-s-rank-gate'],
    boundaryId: 'bnd-sl-japan',
    color: '#c75a6b',
    tags: ['giappone', 'associazione-hunter'],
  }),
  nation({
    id: 'nation-sl-united-states',
    name: 'United States',
    localizedName: { it: 'Stati Uniti', en: 'United States' },
    type: 'great_nation',
    description: {
      it: "Il paese di Thomas Andre, primo tra gli Hunter di livello nazionale e capo della Scavenger Guild, e di Christopher Reed, terzo. Vi si è trasferito anche il coreano Hwang Dongsoo, Hunter di rango S e membro della stessa gilda. Sung Ilhwan, il padre di Jinwoo, riappare dentro un Gate americano.",
      en: "The country of Thomas Andre, ranked first among the National Level Hunters and head of the Scavenger Guild, and of Christopher Reed, ranked third. The Korean S-rank Hunter Hwang Dongsoo, a member of the same guild, has also moved there. Jinwoo's father Sung Ilhwan reappears inside an American Gate.",
    },
    relatedLocationIds: ['loc-sl-united-states'],
    boundaryId: 'bnd-sl-united-states',
    color: '#4f86c6',
    tags: ['stati-uniti'],
  }),
  nation({
    id: 'nation-sl-china',
    name: 'China',
    localizedName: { it: 'Cina', en: 'China' },
    type: 'great_nation',
    description: {
      it: "Il paese di Liu Zhigang, il più forte Hunter cinese, secondo tra gli Hunter di livello nazionale e uno dei recipienti dei Sovrani. In Cina gli Hunter si classificano a stelle, fino a cinque, e Liu è l'eccezione con sette. È il più forte d'Asia finché Jinwoo non lo supera; i due si incontrano per la prima volta alla conferenza annuale delle gilde.",
      en: "The country of Liu Zhigang, China's strongest Hunter, ranked second among the National Level Hunters and one of the Rulers' vessels. Hunters in China are ranked in stars, up to five, and Liu is the exception at seven. He is the strongest in Asia until Jinwoo surpasses him; the two first meet at the annual guild conference.",
    },
    relatedLocationIds: ['loc-sl-china'],
    boundaryId: 'bnd-sl-china',
    color: '#c9a03d',
    tags: ['cina'],
  }),
];
