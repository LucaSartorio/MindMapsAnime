import type { MapBoundary } from '@/types';
import { SL_AREA_GEOMETRY, type SlAreaKey } from './boundaryGeometry';

/**
 * Aree cliccabili dei tre livelli di mappa (batch 4). Geometria (`svgPathD`, `labelPosition`) GENERATA da
 * `scripts/mapgen/sololeveling.py` in `boundaryGeometry.ts`: una sola fonte di verità con gli SVG; mai copiata a mano.
 * Fonti: S1 (en-wiki), S3 (ko-wiki) — vedi `nations.ts` e `locations.ts`. Le aree dei paesi sono grossolane e i paesi
 * piccoli ingranditi; Seul e Jeju sono ingrandite; le zone di `sl-map-dungeons` sono un LAYOUT NARRATIVO (niente
 * geografia): per questo sono `special_area`. India e Germania: confini senza nazione né luoghi (solo il paese d'origine
 * di un Hunter, S1) → `needs_verification`.
 */
const GEOGRAPHIC = {
  it: "Il contorno di quest'area è schematico e indicativo, scritto a mano e non canonico: l'opera non documenta la forma né i confini di nessuna delle aree di questa mappa; i paesi piccoli e le isole sono ingranditi per restare leggibili.",
  en: "This area's outline is schematic and indicative, hand-drawn and not canon: the work documents neither the shape nor the borders of any area on this map; small countries and islands are enlarged to stay readable.",
};
const NARRATIVE = {
  it: "Questa zona fa parte di un layout narrativo, non di una geografia: posizione, dimensione e collegamenti con le altre zone sono pura presentazione e non indicano alcuna distanza o relazione spaziale dell'opera.",
  en: 'This zone is part of a narrative layout, not a geography: position, size and links to the other zones are pure presentation and do not indicate any distance or spatial relation in the work.',
};

const area = (
  key: SlAreaKey,
  b: Pick<MapBoundary, 'slug' | 'name' | 'localizedName' | 'type' | 'color' | 'descriptionShort' | 'relatedLocationIds'> &
    Partial<Pick<MapBoundary, 'nationId' | 'canonStatus' | 'referenceStatus' | 'relatedCharacterIds' | 'tags'>>,
): MapBoundary => {
  const g = SL_AREA_GEOMETRY[key];
  return {
    id: `bnd-sl-${key}`,
    worldId: 'world-sololeveling',
    mapLevelId: g.levelId,
    canonStatus: 'canon',
    referenceStatus: 'verified',
    svgPathD: g.svgPathD,
    labelPosition: g.labelPosition,
    descriptionLong: g.levelId === 'sl-map-dungeons' ? NARRATIVE : GEOGRAPHIC,
    ...b,
  };
};

export const slBoundaries: MapBoundary[] = [
  /* ---------------- sl-map-world ---------------- */
  area('south-korea', {
    slug: 'south-korea-area',
    name: 'South Korea',
    localizedName: { it: 'Corea del Sud', en: 'South Korea' },
    type: 'great_nation',
    color: '#6c63d9',
    nationId: 'nation-sl-south-korea',
    descriptionShort: {
      it: 'Il paese del protagonista. Si apre la sua mappa dedicata, con Seul e l\'isola di Jeju.',
      en: "The protagonist's country. Its dedicated map opens from here, with Seoul and Jeju Island.",
    },
    relatedLocationIds: ['loc-sl-south-korea'],
    relatedCharacterIds: ['char-sl-sung-jinwoo', 'char-sl-cha-hae-in', 'char-sl-go-gunhee', 'char-sl-woo-jinchul'],
    tags: ['paese'],
  }),
  area('japan', {
    slug: 'japan-area',
    name: 'Japan',
    localizedName: { it: 'Giappone', en: 'Japan' },
    type: 'great_nation',
    color: '#c75a6b',
    nationId: 'nation-sl-japan',
    descriptionShort: {
      it: "Il paese di Goto Ryuji e dell'Associazione Hunter giapponese; scenario della «crisi giapponese».",
      en: 'The country of Goto Ryuji and of the Japanese Hunters Association; the setting of the "Japan crisis".',
    },
    relatedLocationIds: ['loc-sl-japan', 'loc-sl-tokyo-s-rank-gate'],
    relatedCharacterIds: ['char-sl-goto-ryuji', 'char-sl-matsumoto-shigeo'],
    tags: ['paese'],
  }),
  area('united-states', {
    slug: 'united-states-area',
    name: 'United States',
    localizedName: { it: 'Stati Uniti', en: 'United States' },
    type: 'great_nation',
    color: '#4f86c6',
    nationId: 'nation-sl-united-states',
    descriptionShort: {
      it: 'Il paese di Thomas Andre e di Christopher Reed, dove opera anche Hwang Dongsoo.',
      en: 'The country of Thomas Andre and Christopher Reed, where Hwang Dongsoo is also active.',
    },
    relatedLocationIds: ['loc-sl-united-states'],
    relatedCharacterIds: ['char-sl-thomas-andre', 'char-sl-christopher-reed', 'char-sl-hwang-dongsoo'],
    tags: ['paese'],
  }),
  area('china', {
    slug: 'china-area',
    name: 'China',
    localizedName: { it: 'Cina', en: 'China' },
    type: 'great_nation',
    color: '#c9a03d',
    nationId: 'nation-sl-china',
    descriptionShort: {
      it: 'Il paese di Liu Zhigang, secondo tra gli Hunter di livello nazionale.',
      en: 'The country of Liu Zhigang, ranked second among the National Level Hunters.',
    },
    relatedLocationIds: ['loc-sl-china'],
    relatedCharacterIds: ['char-sl-liu-zhigang'],
    tags: ['paese'],
  }),
  area('india', {
    slug: 'india-area',
    name: 'India',
    localizedName: { it: 'India', en: 'India' },
    type: 'minor_nation',
    color: '#4f9d78',
    referenceStatus: 'needs_verification',
    descriptionShort: {
      it: "Il paese d'origine di Siddharth Bachchan, quarto tra gli Hunter di livello nazionale. Nessun luogo indiano è documentato; il dato poggia su una sola fonte.",
      en: 'The home country of Siddharth Bachchan, ranked fourth among the National Level Hunters. No Indian place is documented; the data rests on a single source.',
    },
    relatedLocationIds: [],
    relatedCharacterIds: ['char-sl-siddharth-bachchan'],
    tags: ['paese'],
  }),
  area('germany', {
    slug: 'germany-area',
    name: 'Germany',
    localizedName: { it: 'Germania', en: 'Germany' },
    type: 'minor_nation',
    color: '#8a8f9c',
    referenceStatus: 'needs_verification',
    descriptionShort: {
      it: "Il paese d'origine di Lennart Niermann, indicato come il più forte Hunter tedesco. Nessun luogo tedesco è documentato; il dato poggia su una sola fonte.",
      en: 'The home country of Lennart Niermann, named as the strongest German Hunter. No German place is documented; the data rests on a single source.',
    },
    relatedLocationIds: [],
    tags: ['paese'],
  }),

  /* ---------------- sl-map-korea ---------------- */
  area('korea-mainland', {
    slug: 'korea-mainland-area',
    name: 'South Korean mainland',
    localizedName: { it: 'Corea del Sud continentale', en: 'South Korean mainland' },
    type: 'region',
    color: '#6c63d9',
    nationId: 'nation-sl-south-korea',
    descriptionShort: {
      it: "La parte continentale della Corea del Sud, dove opera l'Associazione Hunter coreana. Nessun luogo continentale è documentato oltre a Seul.",
      en: 'The mainland part of South Korea, where the Korean Hunters Association operates. No mainland place is documented besides Seoul.',
    },
    relatedLocationIds: ['loc-sl-seoul'],
    tags: ['corea'],
  }),
  area('seoul', {
    slug: 'seoul-area',
    name: 'Seoul',
    localizedName: { it: 'Seul', en: 'Seoul' },
    type: 'region',
    color: '#8d86f0',
    nationId: 'nation-sl-south-korea',
    referenceStatus: 'needs_verification',
    descriptionShort: {
      it: 'La capitale, disegnata come un\'unica area ingrandita e senza distretti. Come luogo della storia poggia solo su fonti non ufficiali.',
      en: 'The capital, drawn as a single enlarged area without districts. As a place of the story it rests only on unofficial sources.',
    },
    relatedLocationIds: ['loc-sl-seoul'],
    tags: ['capitale'],
  }),
  area('jeju', {
    slug: 'jeju-area',
    name: 'Jeju Island',
    localizedName: { it: 'Isola di Jeju', en: 'Jeju Island' },
    type: 'island',
    color: '#4aa3a8',
    nationId: 'nation-sl-south-korea',
    descriptionShort: {
      it: 'L\'isola delle incursioni contro il Re delle Formiche, ingrandita sulla mappa.',
      en: 'The island of the raids against the Ant King, enlarged on the map.',
    },
    relatedLocationIds: ['loc-sl-jeju'],
    relatedCharacterIds: ['char-sl-goto-ryuji'],
    tags: ['isola'],
  }),

  /* ---------------- sl-map-dungeons (layout narrativo) ---------------- */
  area('double-dungeon', {
    slug: 'double-dungeon-zone',
    name: 'Double Dungeon zone',
    localizedName: { it: 'Zona del Doppio Dungeon', en: 'Double Dungeon zone' },
    type: 'special_area',
    color: '#7a6adb',
    descriptionShort: {
      it: 'La zona del rarissimo dungeon doppio che quasi stermina il gruppo di Jinwoo.',
      en: "The zone of the very rare double dungeon that nearly wipes out Jinwoo's party.",
    },
    relatedLocationIds: ['loc-sl-double-dungeon'],
    tags: ['dungeon'],
  }),
  area('demon-castle', {
    slug: 'demon-castle-zone',
    name: 'Demon Castle zone',
    localizedName: { it: 'Zona del Castello del Demone', en: 'Demon Castle zone' },
    type: 'special_area',
    color: '#b8566b',
    descriptionShort: {
      it: 'La zona del Castello del Demone, dove Jinwoo sconfigge Baran.',
      en: 'The zone of the Demon Castle, where Jinwoo defeats Baran.',
    },
    relatedLocationIds: ['loc-sl-demon-castle'],
    tags: ['dungeon'],
  }),
  area('red-gate', {
    slug: 'red-gate-zone',
    name: 'Red Gate zone',
    localizedName: { it: 'Zona del Red Gate', en: 'Red Gate zone' },
    type: 'special_area',
    color: '#c24b4b',
    descriptionShort: {
      it: 'La zona del dungeon del Red Gate.',
      en: 'The zone of the Red Gate dungeon.',
    },
    relatedLocationIds: ['loc-sl-red-gate'],
    tags: ['dungeon'],
  }),
  area('chaos-world', {
    slug: 'chaos-world-zone',
    name: 'Chaos World zone',
    localizedName: { it: 'Zona del Mondo del Caos', en: 'Chaos World zone' },
    type: 'special_area',
    color: '#7e7a96',
    canonStatus: 'uncertain',
    referenceStatus: 'needs_verification',
    descriptionShort: {
      it: 'La zona del Mondo del Caos, di cui sappiamo solo il nome: canone incerto.',
      en: 'The zone of the Chaos World, of which we know only the name: uncertain canon.',
    },
    relatedLocationIds: ['loc-sl-chaos-world'],
    tags: ['altro-mondo'],
  }),
  area('earth', {
    slug: 'earth-zone',
    name: 'Earth hub',
    localizedName: { it: 'Centro: la Terra', en: 'Earth hub' },
    type: 'special_area',
    color: '#5b8fd1',
    descriptionShort: {
      it: 'Il centro del layout: la Terra, dove si aprono i Gate. I collegamenti verso le altre zone sono solo presentazione.',
      en: 'The centre of the layout: Earth, where Gates open. The links to the other zones are presentation only.',
    },
    relatedLocationIds: ['loc-sl-earth'],
    tags: ['terra'],
  }),
];
