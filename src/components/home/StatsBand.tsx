import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { useLocaleStore } from '@/store/useLocaleStore';

/** Numeri reali dei mondi disponibili, calcolati al build (`virtual:home-data`): stessi valori in SSR e client. */
const ITEMS = [
  { key: 'worlds', label: 'home.statWorlds' },
  { key: 'characters', label: 'home.statCharacters' },
  { key: 'locations', label: 'home.statLocations' },
  { key: 'arcs', label: 'home.statArcs' },
  { key: 'events', label: 'home.statEvents' },
] as const;

export function StatsBand() {
  const { t } = useTranslation();
  // La lingua viene dallo store (stesso stato iniziale su server e client), mai da `navigator`.
  const locale = useLocaleStore((s) => s.locale);
  const format = new Intl.NumberFormat(locale);
  return (
    <section aria-label={t('home.statsLabel')} className="border-y border-line bg-surface">
      <dl className="max-w-6xl mx-auto px-6 py-6 grid grid-cols-2 sm:grid-cols-5 gap-x-6 gap-y-5">
        {ITEMS.map(({ key, label }) => (
          <div key={key} className="flex flex-col-reverse items-center text-center">
            <dt className="text-sm text-fg">{t(label)}</dt>
            <dd className="font-display text-3xl font-bold text-fg-strong tabular-nums">
              {format.format(homeData.stats[key])}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
