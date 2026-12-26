import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { useLocaleStore } from '@/store/useLocaleStore';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/formatNumber';

const SVG = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  // Assoluta rispetto alla voce: dentro <dl> un <div> può contenere solo <dt>/<dd>.
  className: 'absolute left-3 top-1/2 -translate-y-1/2 h-6 w-6 md:h-7 md:w-7 text-interactive',
} as const;

const ICONS: Record<string, ReactNode> = {
  worlds: (
    <svg {...SVG}>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </svg>
  ),
  characters: (
    <svg {...SVG}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M17 14c2.3 0 4 1.8 4 4.5" />
    </svg>
  ),
  locations: (
    <svg {...SVG}>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </svg>
  ),
  maps: (
    <svg {...SVG}>
      <path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z" />
      <path d="M9 4v13.5M15 6.5V20" />
    </svg>
  ),
};

/** Numeri reali dei mondi disponibili, calcolati al build (`virtual:home-data`): stessi valori in SSR e client. */
const ITEMS = [
  { key: 'worlds', label: 'home.statWorlds' },
  { key: 'characters', label: 'home.statCharacters' },
  { key: 'locations', label: 'home.statLocations' },
  { key: 'maps', label: 'home.statMaps' },
] as const;

export function StatsBand() {
  const { t } = useTranslation();
  // La lingua viene dallo store (stesso stato iniziale su server e client), mai da `navigator`.
  const locale = useLocaleStore((s) => s.locale);
  return (
    <section aria-label={t('home.statsLabel')} className="border-y border-line bg-surface">
      <div className="max-w-[82rem] mx-auto px-6">
        <dl className="grid grid-cols-2 md:grid-cols-4">
          {ITEMS.map(({ key, label }, i) => (
            <div
              key={key}
              className={cn(
                'relative flex flex-col-reverse justify-center pl-12 pr-3 md:pl-[3.25rem] py-4 md:py-5 border-line',
                // Mobile 2×2: bordo destro sulle colonne di sinistra, inferiore sulla prima riga.
                i % 2 === 0 && 'border-r',
                i < 2 && 'border-b md:border-b-0',
                // Desktop: bordo destro su tutte tranne l'ultima.
                i === ITEMS.length - 1 ? 'md:border-r-0' : 'md:border-r',
              )}
            >
              <dt className="text-xs text-fg">{t(label)}</dt>
              <dd className="font-sans font-bold text-2xl md:text-[2.125rem] leading-[1.12] tracking-tight tabular-nums text-interactive">
                {ICONS[key]}
                {formatNumber(homeData.stats[key], locale)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
