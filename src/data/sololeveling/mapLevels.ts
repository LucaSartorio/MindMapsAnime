import type { MapLevel } from '@/types';
import { SL_DUNGEONS_VIEWBOX, SL_KOREA_VIEWBOX, SL_MAP_VIEWBOX } from './mapConstants';

/**
 * Map level di Solo Leveling.
 *
 * - `sl-map-world`: la Terra, mappa radice schematica. Nessuna città: solo le aree dei paesi coinvolti.
 * - `sl-map-korea`: la Corea del Sud, con Seul come area unica e l'isola di Jeju. Nessun distretto.
 * - `sl-map-dungeons`: layout NARRATIVO (non geografico) di dungeon e altri mondi.
 *
 * La mappa della Corea si apre dal luogo `loc-sl-south-korea` (`triggerLocationId` + `subMapLevelId`); i dungeon
 * (layout narrativo, nessun punto della Terra li ospita) si aprono dal marcatore simbolico `loc-sl-gates`, che
 * rappresenta il fenomeno dei Gate e non una posizione reale (stesso meccanismo, `triggerLocationId` + `subMapLevelId`).
 */
export const slMapLevels: MapLevel[] = [
  {
    id: 'sl-map-world',
    worldId: 'world-sololeveling',
    slug: 'world',
    name: 'Earth',
    localizedName: { it: 'La Terra', en: 'Earth' },
    description: {
      it: 'Mappa schematica della Terra, dove la storia si svolge ai nostri giorni e dove si aprono i Gate: le aree della Corea del Sud, del Giappone, degli Stati Uniti, della Cina, dell’India e della Germania, i paesi da cui provengono gli Hunter di livello Nazionale. Contorni scritti a mano, indicativi e non canonici; i paesi piccoli sono ingranditi per restare leggibili.',
      en: 'Schematic map of Earth, where the story takes place in the present day and where Gates open: the areas of South Korea, Japan, the United States, China, India and Germany, the countries of the National Level Hunters. Hand-drawn outlines, indicative and not canon; small countries are enlarged to stay readable.',
    },
    backgroundAssetId: 'sl-world-map',
    width: SL_MAP_VIEWBOX.width,
    height: SL_MAP_VIEWBOX.height,
  },
  {
    id: 'sl-map-korea',
    worldId: 'world-sololeveling',
    slug: 'korea',
    name: 'South Korea',
    localizedName: { it: 'Corea del Sud', en: 'South Korea' },
    description: {
      it: 'Mappa schematica della Corea del Sud, il paese di Sung Jinwoo: Seul come area unica, senza distretti, e l’isola di Jeju. Coste indicative e non canoniche; Seul e Jeju sono disegnate più grandi del vero.',
      en: 'Schematic map of South Korea, Sung Jinwoo’s country: Seoul as a single area, without districts, and Jeju Island. Indicative, non-canon coastlines; Seoul and Jeju are drawn larger than in reality.',
    },
    parentLevelId: 'sl-map-world',
    triggerLocationId: 'loc-sl-south-korea',
    backgroundAssetId: 'sl-korea-map',
    width: SL_KOREA_VIEWBOX.width,
    height: SL_KOREA_VIEWBOX.height,
  },
  {
    id: 'sl-map-dungeons',
    worldId: 'world-sololeveling',
    slug: 'dungeons',
    name: 'Dungeons and other worlds',
    localizedName: { it: 'Dungeon e altri mondi', en: 'Dungeons and other worlds' },
    description: {
      it: 'Layout narrativo, non geografia: un’organizzazione per zone dei dungeon e degli altri mondi della storia — il Doppio Dungeon con il Tempio di Cartenon, il Castello del Demone, il dungeon del Red Gate e il Mondo del Caos — dove posizioni e distanze non hanno alcun significato spaziale. I Gate si aprono sulla Terra.',
      en: 'A narrative layout, not geography: a zone-by-zone arrangement of the dungeons and other worlds of the story — the Double Dungeon with the Cartenon Temple, the Demon Castle, the Red Gate dungeon and the Chaos World — where positions and distances carry no spatial meaning. Gates open onto Earth.',
    },
    parentLevelId: 'sl-map-world',
    triggerLocationId: 'loc-sl-gates',
    backgroundAssetId: 'sl-dungeons-map',
    width: SL_DUNGEONS_VIEWBOX.width,
    height: SL_DUNGEONS_VIEWBOX.height,
  },
];
