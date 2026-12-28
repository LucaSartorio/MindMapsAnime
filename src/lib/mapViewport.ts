/**
 * Inquadratura iniziale della mappa (PERF-03), condivisa fra la mappa React Flow
 * e l'anteprima statica pre-renderizzata della rotta `/map`.
 *
 * React Flow inquadra il PIANO della mappa (il nodo di sfondo, `0,0 → width×height`
 * del map level) con `MAP_FIT_PADDING`, entro `MAP_MIN_ZOOM`…`MAP_MAX_ZOOM`. Lo fa
 * fin dal primo fotogramma (`defaultViewport`), non più con un fitView a posteriori:
 * prima il canvas compariva a `scale(1)` (un ritaglio della mappa a grandezza piena)
 * e poi rimpiccioliva con un'animazione.
 *
 * L'anteprima statica disegna l'immagine nello STESSO rettangolo, calcolato in CSS
 * (`.map-preview-img` in globals.css, unità container-query) con la stessa formula di
 * `getViewportForBounds` di React Flow: quando la mappa interattiva sostituisce
 * l'anteprima, l'immagine non si sposta e non cambia dimensione (niente salto
 * visivo, nessun nuovo elemento più grande che diventi il candidato LCP).
 *
 * I tre valori sono ripetuti in globals.css (il CSS non può importarli): se ne
 * cambi uno, cambialo anche lì. `npm run smoke` confronta i due rettangoli nel
 * browser e fallisce se divergono. Questo modulo è importato SOLO dal chunk della
 * mappa: importarlo anche da MapPage creerebbe un chunk condiviso, cioè una
 * richiesta in più su ogni pagina dei mondi.
 */
export const MAP_FIT_PADDING = 0.18;
export const MAP_MIN_ZOOM = 0.2;
export const MAP_MAX_ZOOM = 3;
/** Nodo React Flow che contiene l'immagine della mappa (piano 0,0 → width×height). */
export const MAP_BACKGROUND_NODE_ID = '__layer-background';

/**
 * Telefono in verticale (sotto `md`): l'inquadratura iniziale, il fit al cambio livello e il fit esplicito
 * RIEMPIONO L'ALTEZZA dell'area mappa (sfondo a tutta altezza, centrato in orizzontale, il resto si
 * raggiunge col pan) invece di adattare la larghezza lasciando fasce vuote sopra e sotto. Desktop e
 * landscape non cambiano. La query è ripetuta in globals.css (`.map-preview-img`): stessa soglia, stesso
 * rettangolo dell'anteprima statica (lo verifica `npm run smoke`, viewport mobile 412×823).
 */
export const PHONE_PORTRAIT_QUERY = '(max-width: 767.98px) and (orientation: portrait)';

export function isPhonePortrait(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(PHONE_PORTRAIT_QUERY).matches;
}

/** Zoom = altezza contenitore / altezza piano (entro min…max), piano centrato in entrambi gli assi. */
export function fillHeightViewport(
  planeWidth: number,
  planeHeight: number,
  containerWidth: number,
  containerHeight: number,
): { x: number; y: number; zoom: number } {
  const zoom = Math.min(MAP_MAX_ZOOM, Math.max(MAP_MIN_ZOOM, containerHeight / planeHeight));
  return {
    x: (containerWidth - planeWidth * zoom) / 2,
    y: (containerHeight - planeHeight * zoom) / 2,
    zoom,
  };
}

/**
 * Zoom minimo in verticale su telefono: con `MAP_MIN_ZOOM` (0.2) un piano largo 2000 non entra in 390 px
 * (0.195): si abbassa il minimo quanto serve a vedere SEMPRE l'intera mappa più larga. Solo telefono verticale.
 */
export function phonePortraitMinZoom(widestPlane: number, containerWidth: number): number {
  return Math.min(MAP_MIN_ZOOM, containerWidth / widestPlane);
}
