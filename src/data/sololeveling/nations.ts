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
      it: "Il paese di Thomas Andre, tra gli Hunter più forti d'America, e dove opera anche il coreano Hwang Dongsoo. Nessuna città americana è nominata dalle fonti consultate.",
      en: "The country of Thomas Andre, one of America's strongest Hunters, and where the Korean Hunter Hwang Dongsoo is also active. None of the sources consulted names an American city.",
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
      it: "Il paese di Liu Zhigang, ritenuto il più forte Hunter cinese e secondo tra gli Hunter di livello nazionale.",
      en: "The country of Liu Zhigang, regarded as China's strongest Hunter and ranked second among the National Level Hunters.",
    },
    relatedLocationIds: ['loc-sl-china'],
    boundaryId: 'bnd-sl-china',
    color: '#c9a03d',
    tags: ['cina'],
  }),
];
