/**
 * Classi condivise tra la shell del Multiverso (eager, prerenderizzata) e la vista interattiva (chunk lazy): le
 * stesse dimensioni riservate garantiscono che lo scambio non sposti il layout (CLS 0).
 */
export const MV_GRID = 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch';
export const MV_LEFT = 'flex min-w-0 flex-col gap-3';
/** Barra strumenti: su mobile due righe da 44 px (ricerca / pulsanti), da sm una sola. */
export const MV_TOOLBAR = 'flex flex-col gap-2 sm:flex-row sm:items-center';
export const MV_TOOLBAR_SEARCH = 'h-11 sm:flex-1';
export const MV_TOOLBAR_BUTTONS = 'flex h-11 items-center gap-2 sm:shrink-0';
export const MV_CANVAS = 'relative h-[22rem] overflow-hidden rounded-xl border border-line bg-surface sm:h-[30rem] lg:h-[34rem]';
export const MV_PANEL = 'rounded-xl border border-line bg-surface p-5 min-h-[14rem]';
