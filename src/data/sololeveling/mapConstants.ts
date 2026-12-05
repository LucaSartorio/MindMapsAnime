/**
 * Costanti delle mappe di Solo Leveling.
 *
 * Tre mappe SCHEMATICHE originali (CC0) generate da `python3 scripts/mapgen/sololeveling.py`:
 * - la Terra (livello radice): contorni scritti a mano, grossolani e indicativi, con le aree dei paesi
 *   coinvolti (Corea del Sud, Giappone, Stati Uniti, Cina, India, Germania); i paesi piccoli sono ingranditi;
 * - la Corea del Sud: coste indicative, Seul come UNA area e l'isola di Jeju, entrambe ingrandite;
 * - i dungeon e gli altri mondi: layout NARRATIVO, non geografico.
 * Nessuna mappa ufficiale o amatoriale è stata ricalcata e nessun dato geografico di terzi è incluso.
 *
 * Ogni livello ha un piano viewBox proprio: le coordinate `location.x/y` e i `svgPathD` dei confini
 * (`boundaryGeometry.ts`, generato) usano quel piano; se l'immagine cambia, il viewBox deve restare invariato.
 * I pin si cambiano nel generatore (`PINS`) e si riapplicano con `apply_pins`, mai a mano.
 */
export const SL_MAP_VIEWBOX = { width: 2000, height: 1125 } as const;
export const SL_KOREA_VIEWBOX = { width: 1000, height: 1000 } as const;
export const SL_DUNGEONS_VIEWBOX = { width: 1400, height: 1000 } as const;

/** Path locali degli SVG originali (vivono in public/, serviti alla root). */
export const SL_WORLD_MAP_SRC = '/assets/worlds/sololeveling/maps/sololeveling-world-map.svg';
export const SL_KOREA_MAP_SRC = '/assets/worlds/sololeveling/maps/sololeveling-korea-map.svg';
export const SL_DUNGEONS_MAP_SRC = '/assets/worlds/sololeveling/maps/sololeveling-dungeons-map.svg';
