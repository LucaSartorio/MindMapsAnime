import type { MapBoundary } from '@/types';
import { TSR_AREA_GEOMETRY, type TsrAreaKey } from './boundaryGeometry';

/**
 * Aree cliccabili dei tre livelli di mappa (batch 4). `svgPathD` e `labelPosition` sono GENERATI da
 * `scripts/mapgen/tensura.py` in `boundaryGeometry.ts` (stessi poligoni degli SVG), mai copiati a mano.
 * I contorni restano indicativi: le fonti danno i confini fra i paesi, non la loro forma.
 */
const OUTLINE = {
  it: "Il contorno di quest'area è indicativo e disegnato a mano: la storia ne descrive la posizione rispetto alle terre vicine, non la forma né l'estensione esatta.",
  en: 'The outline of this area is indicative and hand-drawn: the story describes where it lies relative to the neighbouring lands, not its exact shape or extent.',
};
const CITY = {
  it: 'La pianta della città è schematica: la divisione in quartieri segue la storia, edifici e proporzioni sono indicativi.',
  en: 'The city plan is schematic: the division into districts follows the story, while buildings and proportions are indicative.',
};

const area = (
  key: TsrAreaKey,
  b: Pick<MapBoundary, 'name' | 'localizedName' | 'type' | 'color' | 'descriptionShort'> &
    Partial<Pick<MapBoundary, 'nationId' | 'relatedLocationIds' | 'tags'>>,
): MapBoundary => {
  const g = TSR_AREA_GEOMETRY[key];
  return {
    id: `bnd-tsr-${key}`,
    worldId: 'world-tensura',
    mapLevelId: g.levelId,
    slug: key,
    canonStatus: 'canon',
    referenceStatus: 'verified',
    svgPathD: g.svgPathD,
    labelPosition: g.labelPosition,
    descriptionLong: g.levelId === 'tsr-map-rimuru' ? CITY : OUTLINE,
    relatedLocationIds: [`loc-tsr-${key}`],
    ...b,
  };
};

export const tsrBoundaries: MapBoundary[] = [
  area('jura-forest', { name: 'Great Forest of Jura', localizedName: { it: 'Grande Foresta di Jura', en: 'Great Forest of Jura' }, type: 'great_nation', color: '#3aa7d6', nationId: 'nation-tsr-tempest', descriptionShort: { it: 'Il cuore del continente, territorio della Federazione di Jura Tempest.', en: 'The heart of the continent, territory of the Jura Tempest Federation.' } }),
  area('dwargon', { name: 'Dwargon', localizedName: { it: 'Dwargon', en: 'Dwargon' }, type: 'great_nation', color: '#9a7b4f', nationId: 'nation-tsr-dwargon', descriptionShort: { it: 'Il regno dei nani nei monti Canaat, a nord della foresta.', en: 'The dwarven kingdom in the Canaat Mountains, north of the forest.' } }),
  area('eastern-empire', { name: 'Eastern Empire', localizedName: { it: "Impero d'Oriente", en: 'Eastern Empire' }, type: 'great_nation', color: '#a03a3a', nationId: 'nation-tsr-eastern-empire', descriptionShort: { it: 'Il nord-est del continente, dominio della più grande potenza militare del mondo.', en: 'The north-east of the continent, domain of the largest military power in the world.' } }),
  area('blumund', { name: 'Blumund', localizedName: { it: 'Blumund', en: 'Blumund' }, type: 'minor_nation', color: '#6f9a5b', nationId: 'nation-tsr-blumund', descriptionShort: { it: 'Il piccolo regno che confina a ovest con la foresta di Jura.', en: 'The small kingdom that borders the Forest of Jura to the west.' } }),
  area('falmuth', { name: 'Falmuth', localizedName: { it: 'Falmuth (poi Farmenas)', en: 'Falmuth (later Farmenas)' }, type: 'great_nation', color: '#b06a4a', nationId: 'nation-tsr-falmuth', descriptionShort: { it: "A nord-ovest della foresta, la porta commerciale verso l'est.", en: 'North-west of the forest, the trade gateway to the east.' } }),
  area('siltrosso', { name: 'Siltrosso', localizedName: { it: 'Siltrosso', en: 'Siltrosso' }, type: 'minor_nation', color: '#8a6fae', nationId: 'nation-tsr-siltrosso', descriptionShort: { it: 'Il regno dei Rozzo affacciato sul Mare del Nord.', en: 'The realm of the Rozzo family on the North Sea.' } }),
  area('ingrassia', { name: 'Ingrassia', localizedName: { it: 'Ingrassia', en: 'Ingrassia' }, type: 'great_nation', color: '#5b76b8', nationId: 'nation-tsr-ingrassia', relatedLocationIds: ['loc-tsr-ingrassia', 'loc-tsr-freedom-academy'], descriptionShort: { it: "Il centro politico dell'Ovest, sede del Concilio e della Gilda Libera.", en: 'The political centre of the West, seat of the Council and of the Free Guild.' } }),
  area('lubelius', { name: 'Lubelius', localizedName: { it: 'Lubelius', en: 'Lubelius' }, type: 'great_nation', color: '#c9b458', nationId: 'nation-tsr-lubelius', descriptionShort: { it: 'La teocrazia della Chiesa Sacra Occidentale.', en: 'The theocracy of the Western Holy Church.' } }),
  area('dhamargania', { name: 'Dhamargania', localizedName: { it: 'Dhamargania', en: 'Dhamargania' }, type: 'special_area', color: '#c8a46a', nationId: 'nation-tsr-dhamargania', descriptionShort: { it: 'Il deserto dei giganti di Dagruel.', en: 'The desert of the giants ruled by Dagruel.' } }),
  area('thalion', { name: 'Thalion', localizedName: { it: 'Thalion', en: 'Thalion' }, type: 'great_nation', color: '#4fa08a', nationId: 'nation-tsr-thalion', descriptionShort: { it: "L'impero degli elfi a sud-ovest, oltre i monti Kusha.", en: 'The empire of the elves to the south-west, beyond the Kusha Mountains.' } }),
  area('ulgracia', { name: 'Ulgracia', localizedName: { it: 'Ulgracia', en: 'Ulgracia' }, type: 'minor_nation', color: '#3f8a8f', nationId: 'nation-tsr-ulgracia', relatedLocationIds: ['loc-tsr-dwelling-of-the-spirits'], descriptionShort: { it: "La punta meridionale del continente, con l'ingresso della Dimora degli Spiriti.", en: 'The southern tip of the continent, with the entrance to the Dwelling of the Spirits.' } }),
  area('eurazania', { name: 'Eurazania', localizedName: { it: 'Eurazania', en: 'Eurazania' }, type: 'great_nation', color: '#d08a3c', nationId: 'nation-tsr-eurazania', descriptionShort: { it: 'Il regno dei Lycanthrope a sud della foresta.', en: 'The kingdom of the lycanthropes south of the forest.' } }),
  area('fulbrosia', { name: 'Fulbrosia', localizedName: { it: 'Fulbrosia', en: 'Fulbrosia' }, type: 'minor_nation', color: '#8fb3d9', nationId: 'nation-tsr-fulbrosia', descriptionShort: { it: 'Le montagne delle arpie di Frey, fra i monti Kusha e il mare.', en: "The mountains of Frey's harpies, between the Kusha range and the sea." } }),
  area('jistav', { name: 'Jistav', localizedName: { it: 'Jistav', en: 'Jistav' }, type: 'minor_nation', color: '#7a5f8f', nationId: 'nation-tsr-jistav', relatedLocationIds: ['loc-tsr-jistav', 'loc-tsr-amrita'], descriptionShort: { it: "Il dominio di Clayman, sopra le rovine di Amrita, al confine con l'Impero.", en: "Clayman's domain, above the ruins of Amrita, on the border with the Empire." } }),
  area('forgotten-dragon', { name: 'City of the Forgotten Dragon', localizedName: { it: 'Città del Drago Dimenticato', en: 'City of the Forgotten Dragon' }, type: 'special_area', color: '#e07aa8', nationId: 'nation-tsr-forgotten-dragon', descriptionShort: { it: 'La terra dei Fedeli del Drago, dominio di Milim, fra Eurazania e Jistav.', en: 'The land of the Dragon Faithful, domain of Milim, between Eurazania and Jistav.' } }),
  area('ice-continent', { name: 'Ice Continent', localizedName: { it: 'Continente di ghiaccio', en: 'Ice Continent' }, type: 'special_area', color: '#bcd9e8', nationId: 'nation-tsr-ice-continent', descriptionShort: { it: 'La terra gelata di Guy Crimson.', en: 'The frozen land of Guy Crimson.' } }),
  area('el-dorado', { name: 'El Dorado', localizedName: { it: 'El Dorado', en: 'El Dorado' }, type: 'island', color: '#d9b23c', nationId: 'nation-tsr-el-dorado', descriptionShort: { it: 'Il continente di Leon Cromwell, a sud-ovest oltre il mare.', en: "Leon Cromwell's continent, to the south-west across the sea." } }),
  area('rimuru-city', { name: 'City of Rimuru', localizedName: { it: 'Città di Rimuru', en: 'City of Rimuru' }, type: 'special_area', color: '#3aa7d6', nationId: 'nation-tsr-tempest', descriptionShort: { it: 'La capitale di Tempest.', en: 'The capital of Tempest.' } }),
  area('sealed-cave', { name: 'Sealed Cave', localizedName: { it: 'Grotta del sigillo', en: 'Sealed Cave' }, type: 'special_area', color: '#5a7fd0', nationId: 'nation-tsr-tempest', descriptionShort: { it: 'La zona della caverna in cui era imprigionato Veldora.', en: 'The area of the cave where Veldora was imprisoned.' } }),
  area('lizardmen-domain', { name: "Lizardmen's Domain", localizedName: { it: 'Dominio dei Lizardmen', en: "Lizardmen's Domain" }, type: 'region', color: '#4fa08a', nationId: 'nation-tsr-tempest', descriptionShort: { it: 'Lago, paludi e grotte della tribù dei Lizardmen.', en: 'The lake, marshes and caverns of the lizardman tribe.' } }),
  area('ogre-village', { name: 'Ogre Village', localizedName: { it: 'Villaggio degli ogre', en: 'Ogre Village' }, type: 'special_area', color: '#8a5a44', descriptionShort: { it: 'Le terre del villaggio distrutto dagli orchi.', en: 'The lands of the village destroyed by the orcs.' } }),
  area('tengu-mountains', { name: 'Kusha Mountains', localizedName: { it: 'Monti Kusha', en: 'Kusha Mountains' }, type: 'region', color: '#7c8aa5', nationId: 'nation-tsr-tempest', relatedLocationIds: ['loc-tsr-tengu-village'], descriptionShort: { it: 'La catena dei Tengu, fra la foresta e Thalion.', en: 'The range of the Tengu, between the forest and Thalion.' } }),
  area('government-hall', { name: 'Government Building', localizedName: { it: 'Palazzo del governo', en: 'Government Building' }, type: 'special_area', color: '#3aa7d6', nationId: 'nation-tsr-tempest', descriptionShort: { it: 'Il palazzo e il piazzale delle cerimonie.', en: 'The building and its ceremonial square.' } }),
  area('central-plaza', { name: 'Central Plaza', localizedName: { it: 'Piazza centrale', en: 'Central Plaza' }, type: 'special_area', color: '#7fd4c1', nationId: 'nation-tsr-tempest', descriptionShort: { it: "L'incrocio dei grandi viali.", en: 'The crossing of the broad avenues.' } }),
  area('residential-district', { name: 'Residential District', localizedName: { it: 'Quartiere residenziale', en: 'Residential District' }, type: 'special_area', color: '#c98a5a', nationId: 'nation-tsr-tempest', relatedLocationIds: ['loc-tsr-central-plaza'], descriptionShort: { it: 'Le case degli abitanti di Tempest.', en: 'The homes of the people of Tempest.' } }),
  area('guest-district', { name: 'Reception District', localizedName: { it: 'Quartiere degli ospiti', en: 'Reception District' }, type: 'special_area', color: '#5b8fb8', nationId: 'nation-tsr-tempest', relatedLocationIds: ['loc-tsr-central-plaza'], descriptionShort: { it: 'Locande e residenze per mercanti e delegazioni.', en: 'Inns and residences for merchants and delegations.' } }),
  area('industrial-district', { name: 'Industry and Commerce District', localizedName: { it: "Quartiere dell'industria e del commercio", en: 'Industry and Commerce District' }, type: 'special_area', color: '#a05a4a', nationId: 'nation-tsr-tempest', relatedLocationIds: ['loc-tsr-central-plaza'], descriptionShort: { it: 'Officine, botteghe e magazzini.', en: 'Workshops, stores and warehouses.' } }),
  area('leisure-district', { name: 'Leisure District', localizedName: { it: 'Quartiere degli svaghi', en: 'Leisure District' }, type: 'special_area', color: '#5f9a5b', nationId: 'nation-tsr-tempest', relatedLocationIds: ['loc-tsr-arena', 'loc-tsr-labyrinth'], descriptionShort: { it: "L'arena e, sotto di essa, il labirinto di Ramiris.", en: "The arena and, beneath it, Ramiris's dungeon." } }),
];
