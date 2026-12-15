import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import { cleanName, favKey, type FavCategory, type HistoryItem } from '@/lib/myUniverseCore';
import { useMyUniverse } from '@/store/useMyUniverse';

interface FavouriteButtonProps {
  category: FavCategory;
  worldId: string;
  /** Slug pubblicato dell'entità (assente per i mondi). */
  slug?: string;
  /** Nome già localizzato, per il nome accessibile. */
  name: string;
  /**
   * `card` = angolo 44×44 riservato sulla card mondo (FRATELLO del link, mai annidato); `inline` = pulsante con testo
   * nelle azioni di una scheda; `compact` = solo icona (intestazione di una scheda).
   */
  variant: 'card' | 'inline' | 'compact';
}

const HEART = 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.3l7.8-7.8 1-1.1a5.5 5.5 0 0 0 0-7.8z';
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';

/**
 * Pulsante preferito (M7-B). `aria-pressed` porta lo stato (il nome resta fisso); il cuore pieno/vuoto lo mostra
 * anche senza colore. Fino a dopo l'idratazione (`loaded`) è NEUTRO — non premuto, stessa dimensione — quindi il primo
 * render è identico sul server e sul client.
 */
export function FavouriteButton({ category, worldId, slug, name, variant }: FavouriteButtonProps) {
  const { t } = useTranslation();
  const key = favKey(category, worldId, slug);
  const pressed = useMyUniverse((s) => s.loaded && s.favourites[category].includes(key));
  const toggle = useMyUniverse((s) => s.toggle);
  useEffect(() => useMyUniverse.getState().load(), []);

  const heart = (
    <svg aria-hidden viewBox="0 0 24 24" strokeWidth={2} strokeLinejoin="round" stroke="currentColor" fill={pressed ? 'currentColor' : 'none'} className={cn('h-[18px] w-[18px] shrink-0', pressed && 'text-interactive')}>
      <path d={HEART} />
    </svg>
  );
  const common = {
    type: 'button' as const,
    'aria-pressed': pressed,
    'aria-label': t('myUniverse.favToggle', { name }),
    onClick: () => toggle(category, key),
  };

  if (variant === 'card') {
    return (
      <button {...common} className={cn('theme-dark absolute right-0 top-0 z-10 grid h-11 w-11 place-items-center rounded-lg bg-transparent text-fg-strong', FOCUS)}>
        <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-page/80">{heart}</span>
      </button>
    );
  }
  if (variant === 'compact') {
    return (
      <button {...common} className={cn('grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-line bg-surface text-fg-strong hover:border-interactive', FOCUS)}>
        {heart}
      </button>
    );
  }
  return (
    <button {...common} className={cn('btn inline-flex min-h-11 items-center gap-2 border border-line bg-surface text-fg-strong hover:border-interactive', FOCUS)}>
      {heart}
      {t('myUniverse.favShort')}
    </button>
  );
}

/**
 * Registra la visita di una pagina nella cronologia (solo dopo l'idratazione, in un effect; no-op se la cronologia è
 * spenta). `name` è solo testo: la UI di My Universe preferisce comunque il nome dell'indice nella lingua corrente.
 */
export function useRecordVisit(item: HistoryItem | null) {
  const path = item?.path;
  const kind = item?.kind;
  const worldId = item?.worldId;
  const slug = item?.slug;
  const name = item?.name;
  const loaded = useMyUniverse((s) => s.loaded);
  useEffect(() => {
    if (!path || !kind || !worldId || slug === undefined || name === undefined) return;
    const s = useMyUniverse.getState();
    if (!loaded) s.load();
    else s.visit({ path, kind, worldId, slug, name: cleanName(name) });
  }, [loaded, path, kind, worldId, slug, name]);
}
