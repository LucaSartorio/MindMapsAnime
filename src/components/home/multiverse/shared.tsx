import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';

/**
 * Classi condivise tra la shell del Multiverso (eager, prerenderizzata) e la vista interattiva (chunk lazy): le
 * stesse dimensioni riservate garantiscono che lo scambio non sposti il layout (CLS 0). Le altezze sono fisse a ogni
 * breakpoint (barra strumenti, riquadro, pannello); la legenda usa gli stessi testi nella shell e nella vista.
 */
export const MV_GRID = 'grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch';
export const MV_LEFT = 'flex min-w-0 flex-col gap-3';
/** Barra strumenti: su mobile tre righe da 44 px (ricerca / filtro / pulsanti), da sm ricerca+filtro e pulsanti, da xl una riga. */
export const MV_TOOLBAR = 'flex flex-col gap-2 xl:flex-row xl:items-center';
export const MV_TOOLBAR_ROW = 'flex flex-col gap-2 sm:flex-row sm:items-center xl:flex-1';
export const MV_TOOLBAR_SEARCH = 'h-11 sm:flex-1';
export const MV_TOOLBAR_FILTER = 'h-11 sm:shrink-0';
export const MV_TOOLBAR_BUTTONS = 'flex h-11 items-center gap-2 xl:shrink-0';
/** Riquadro orbitale: sempre scuro in entrambi i temi (`theme-dark`, come il canvas mappa). */
export const MV_CANVAS = 'theme-dark relative h-[26rem] overflow-hidden rounded-xl border border-line sm:h-[30rem] lg:h-[35rem]';
export const MV_CANVAS_STYLE: CSSProperties = {
  background:
    'radial-gradient(ellipse 60% 55% at 50% 50%, rgb(31 110 190 / 0.28), transparent 70%), radial-gradient(ellipse 45% 40% at 15% 10%, rgb(31 154 255 / 0.12), transparent 70%), radial-gradient(ellipse 45% 40% at 90% 95%, rgb(240 102 0 / 0.08), transparent 70%), #0b1725',
};
/** Pannello: altezza fissa sotto `lg` (il contenuto scorre dentro), da `lg` si allunga quanto la colonna sinistra. */
export const MV_PANEL = 'h-[31rem] overflow-y-auto rounded-xl border border-line bg-surface p-5 lg:h-auto';

const DOT: CSSProperties = { width: 12, height: 12, borderRadius: '50%', display: 'inline-block', flexShrink: 0 };

/** Legenda sotto il riquadro: marcatore (mai solo colore: pieno / tratteggiato) + testo. */
export function MultiverseLegend() {
  const { t } = useTranslation();
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg">
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden style={{ ...DOT, background: 'rgb(var(--c-interactive))' }} />
        {t('home.multiverseAvailable')}
      </li>
      <li className="inline-flex items-center gap-1.5">
        <span aria-hidden style={{ ...DOT, border: '1.5px dashed currentColor' }} />
        {t('home.comingSoon')}
      </li>
      <li>{t('home.multiverseLegendNote')}</li>
    </ul>
  );
}
