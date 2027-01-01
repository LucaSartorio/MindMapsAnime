/**
 * Costanti delle mappe di «That Time I Got Reincarnated as a Slime».
 *
 * Tre mappe SCHEMATICHE originali (CC0) generate da `python3 scripts/mapgen/tensura.py`:
 * - il Mondo Centrale (livello radice): Continente Magico, Continente di Ghiaccio ed El Dorado;
 * - la Grande Foresta di Jura;
 * - la città di Rimuru.
 * Rispettate solo le relazioni dichiarate dalle fonti (`docs/world-pipeline/tensura.md`): contorni, distanze e
 * proporzioni sono indicativi. Nessuna mappa ufficiale o amatoriale è stata ricalcata.
 *
 * Ogni livello ha un piano viewBox proprio: le coordinate `location.x/y` e i `svgPathD` dei confini
 * (`boundaryGeometry.ts`, generato) usano quel piano; se l'immagine cambia, il viewBox deve restare invariato.
 * I pin si cambiano nel generatore (`PINS_BY_LEVEL`) e si riapplicano con `apply_pins`, mai a mano.
 */
export const TSR_MAP_VIEWBOX = { width: 2000, height: 1250 } as const;
export const TSR_JURA_VIEWBOX = { width: 1600, height: 1200 } as const;
export const TSR_RIMURU_VIEWBOX = { width: 1800, height: 1350 } as const;

/** Path locali degli SVG originali (vivono in public/, serviti alla root). */
export const TSR_WORLD_MAP_SRC = '/assets/worlds/tensura/maps/tensura-world-map.svg';
export const TSR_JURA_MAP_SRC = '/assets/worlds/tensura/maps/tensura-jura-map.svg';
export const TSR_RIMURU_MAP_SRC = '/assets/worlds/tensura/maps/tensura-rimuru-map.svg';
