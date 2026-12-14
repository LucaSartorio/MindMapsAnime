import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { pickDiscoverToday, pickName, utcDay, type DiscoverEntry, type DiscoverToday } from '@/lib/homeDiscovery';
import { categoryPath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';

/** Ancora della sezione (nessun link di header/footer la usa ancora). */
export const HOME_DISCOVER_ID = 'discover-heading';

const CARD =
  'group flex min-h-[8.5rem] flex-col gap-1 rounded-xl border border-line bg-surface p-4 transition hover:border-interactive';

/**
 * Discover: mondo, personaggio e luogo del giorno (+ una curiosità solo se il mondo del giorno ha trivia verificate).
 * Solo nome, tipo, mondo e link (niente descrizioni: spoiler). Il primo render usa le scelte del build
 * (`virtual:home-data`), identiche su server e client; dopo l'hydration, se il giorno UTC del client è diverso, il pool
 * completo si carica da un chunk lazy e le scelte si ricalcolano con la stessa funzione pura. Altezze minime fisse:
 * lo scambio non sposta il layout. Nessun `Date` nel render e nessuna richiesta a host esterni.
 */
export function DiscoverSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const [today, setToday] = useState<DiscoverToday>(homeData.discoverToday);

  useEffect(() => {
    const day = utcDay(new Date());
    if (day === homeData.buildDay) return;
    let cancelled = false;
    import('virtual:home-discovery')
      .then((m) => {
        if (!cancelled) setToday(pickDiscoverToday(m.default, day));
      })
      .catch(() => {
        /* resta la scelta del build */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const world = animeWorlds.find((w) => w.id === today.worldId);
  const worldOf = (id: string) => animeWorlds.find((w) => w.id === id);

  const entityCard = (entry: DiscoverEntry | null, category: 'characters' | 'locations', kind: string) => {
    const w = entry && worldOf(entry.worldId);
    if (!entry || !w) return null;
    return (
      <li key={category}>
        <Link to={`${categoryPath(lang, w, category)}/${entry.slug}`} className={`${CARD} h-full`}>
          <span className="text-xs font-semibold uppercase tracking-wide text-fg">{kind}</span>
          <span className="font-display text-xl text-fg-strong group-hover:underline">{pickName(entry.names, locale)}</span>
          <span className="mt-auto text-sm text-fg">{getLocalizedText(w.title, locale)}</span>
        </Link>
      </li>
    );
  };

  const curiosity = today.curiosity;
  const curiosityWorld = curiosity && worldOf(curiosity.worldId);

  return (
    <section aria-labelledby={HOME_DISCOVER_ID} className="border-t border-line bg-page">
      <div className="max-w-6xl mx-auto px-6 py-14 flex flex-col gap-6">
        <header>
          <h2 id={HOME_DISCOVER_ID} className="font-display text-2xl md:text-3xl text-fg-strong scroll-mt-4">
            {t('home.discoverHeading')}
          </h2>
          <p className="text-sm text-fg max-w-md">{t('home.discoverLead')}</p>
        </header>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {world && (
            <li>
              <Link to={worldPath(lang, world)} className={`${CARD} h-full`}>
                <span className="text-xs font-semibold uppercase tracking-wide text-fg">{t('home.discoverWorld')}</span>
                <span className="font-display text-xl text-fg-strong group-hover:underline">
                  {getLocalizedText(world.title, locale)}
                </span>
              </Link>
            </li>
          )}
          {entityCard(today.character, 'characters', t('home.discoverCharacter'))}
          {entityCard(today.place, 'locations', t('home.discoverPlace'))}
        </ul>
        {curiosity && curiosityWorld && (
          <div className="min-h-[7rem] rounded-xl border border-line bg-surface p-4 flex flex-col gap-2">
            <span className="text-xs font-semibold uppercase tracking-wide text-fg">{t('home.discoverCuriosity')}</span>
            <p className="text-base text-fg-strong">{pickName(curiosity.text, locale)}</p>
            <p className="text-sm text-fg">
              {t('home.discoverAbout')}{' '}
              <Link
                to={`${categoryPath(lang, curiosityWorld, 'characters')}/${curiosity.slug}`}
                className="font-semibold text-interactive underline underline-offset-2 hover:text-fg-strong"
              >
                {pickName(curiosity.names, locale)}
              </Link>
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
