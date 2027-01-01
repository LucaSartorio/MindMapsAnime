import type { MapLevel } from '@/types';
import { TSR_JURA_VIEWBOX, TSR_MAP_VIEWBOX, TSR_RIMURU_VIEWBOX } from './mapConstants';

/**
 * Map level di «That Time I Got Reincarnated as a Slime».
 *
 * - `tsr-map-world`: il Mondo Centrale, mappa radice schematica.
 * - `tsr-map-jura`: la Grande Foresta di Jura, figlia del mondo.
 * - `tsr-map-rimuru`: la città di Rimuru, figlia della foresta.
 */
export const tsrMapLevels: MapLevel[] = [
  {
    id: 'tsr-map-world',
    worldId: 'world-tensura',
    slug: 'world',
    name: 'Central World',
    localizedName: { it: 'Mondo Centrale', en: 'Central World' },
    description: {
      it: 'Il Mondo Centrale: il grande Continente Magico con al centro la Grande Foresta di Jura e attorno Dwargon, l’Impero d’Oriente, le Nazioni Occidentali, Thalion, Eurazania e le altre terre; a nord il Continente di Ghiaccio e, oltre il mare, El Dorado. Contorni, distanze e proporzioni sono indicativi; dove la storia non dà una direzione, la posizione è solo schematica.',
      en: 'The Central World: the great Magic Continent with the Great Forest of Jura at its centre and around it Dwargon, the Eastern Empire, the Western Nations, Thalion, Eurazania and the other lands; to the north the Ice Continent and, across the sea, El Dorado. Outlines, distances and proportions are indicative; where the story gives no direction, placement is purely schematic.',
    },
    backgroundAssetId: 'tsr-world-map',
    width: TSR_MAP_VIEWBOX.width,
    height: TSR_MAP_VIEWBOX.height,
  },
  {
    id: 'tsr-map-jura',
    worldId: 'world-tensura',
    slug: 'jura',
    name: 'Great Forest of Jura',
    localizedName: { it: 'Grande Foresta di Jura', en: 'Great Forest of Jura' },
    description: {
      it: 'La Grande Foresta di Jura: la grotta del sigillo e la città di Rimuru nelle sue vicinanze, i Monti Canaat a nord, il lago e le paludi degli uomini lucertola, l’antico villaggio degli ogre, i Monti Kusha dei tengu verso Thalion e le strade per Blumund, Dwargon ed Eurazania. Le posizioni reciproche dei luoghi interni sono schematiche.',
      en: 'The Great Forest of Jura: the sealed cave with the city of Rimuru nearby, the Canaat Mountains to the north, the lake and the lizardmen marshes, the former ogre village, the tengu’s Kusha Mountains towards Thalion and the roads to Blumund, Dwargon and Eurazania. The relative positions of places inside the forest are schematic.',
    },
    parentLevelId: 'tsr-map-world',
    triggerLocationId: 'loc-tsr-jura-forest',
    backgroundAssetId: 'tsr-jura-map',
    width: TSR_JURA_VIEWBOX.width,
    height: TSR_JURA_VIEWBOX.height,
  },
  {
    id: 'tsr-map-rimuru',
    worldId: 'world-tensura',
    slug: 'rimuru',
    name: 'City of Rimuru',
    localizedName: { it: 'Città di Rimuru', en: 'City of Rimuru' },
    description: {
      it: 'La città di Rimuru, capitale di Tempest: un quadrato pianificato con grandi viali che si incrociano nella piazza centrale e la dividono in quattro quartieri, il palazzo di governo al centro del lato nord e a sud-est il quartiere degli svaghi, con l’arena e sotto di essa il labirinto. La disposizione degli altri tre quartieri è indicativa.',
      en: 'The city of Rimuru, capital of Tempest: a planned square with broad avenues crossing at the central plaza and splitting it into four districts, the government building in the north centre and, to the south-east, the leisure district with the arena and the labyrinth beneath it. The placement of the other three districts is indicative.',
    },
    parentLevelId: 'tsr-map-jura',
    triggerLocationId: 'loc-tsr-rimuru-city',
    backgroundAssetId: 'tsr-rimuru-map',
    width: TSR_RIMURU_VIEWBOX.width,
    height: TSR_RIMURU_VIEWBOX.height,
  },
];
