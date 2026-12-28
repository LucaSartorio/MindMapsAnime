import { EntityImage } from '@/components/common/EntityImage';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Seo } from '@/components/seo/Seo';
import { animeWorlds } from '@/data/worlds';
import { UPDATES } from '@/data/updates';
import { UPDATE_TEXTS } from './updatesTexts';
import { staticPagePath, worldPath, type InfoHubPage as HubTab } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { cn } from '@/lib/cn';
import { getLocalizedText } from '@/utils/localization';
import type { AnimeWorld, SupportedLocale } from '@/types';

const WORLD_LINK =
  'inline-flex min-h-11 items-center rounded-lg border border-line bg-surface px-4 text-sm font-semibold text-fg-strong hover:border-interactive';
const PLANNED_CARD =
  'block h-full overflow-hidden rounded-xl border border-line bg-surface text-sm font-semibold text-fg-strong hover:border-interactive';

/** Data `YYYY-MM-DD` nella lingua UI: fuso fisso UTC, così server e client producono lo stesso testo. */
function formatDate(date: string, locale: SupportedLocale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`));
}

const worldsByStatus = (status: AnimeWorld['status'], locale: SupportedLocale) =>
  animeWorlds
    .filter((w) => w.status === status)
    .map((w) => ({ world: w, title: getLocalizedText(w.title, locale) }))
    .sort((a, b) => a.title.localeCompare(b.title, locale));

/**
 * Hub informativo con due schede come link reali e URL distinti (`/whats-new`, `/roadmap`): un solo layout, due
 * pagine indicizzabili. Novità = cronologia da `src/data/updates.ts`; Roadmap = i mondi del registro per stato.
 */
export function InfoHubPage({ tab }: { tab: HubTab }) {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const locale = useLocaleStore((s) => s.locale);
  const isNews = tab === 'whats-new';

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <Seo />
      <nav aria-label={t('updates.tabsLabel')}>
        <ul className="flex flex-wrap gap-2">
          {(['whats-new', 'roadmap'] as const).map((page) => (
            <li key={page}>
              <Link
                to={staticPagePath(lang, page)}
                aria-current={page === tab ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-11 items-center rounded-lg border px-5 text-sm font-semibold',
                  page === tab ? 'border-interactive bg-surface text-interactive' : 'border-line text-fg hover:border-interactive',
                )}
              >
                {t(page === 'whats-new' ? 'nav.whatsNew' : 'nav.roadmap')}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <header className="space-y-2">
        <h1 className="font-display text-4xl text-fg-strong">{t(isNews ? 'updates.whatsNewTitle' : 'updates.roadmapTitle')}</h1>
        <p className="text-base text-fg leading-relaxed">{t(isNews ? 'updates.whatsNewLead' : 'updates.roadmapLead')}</p>
      </header>

      {isNews ? <Timeline lang={lang} locale={locale} /> : <Roadmap lang={lang} locale={locale} />}
    </div>
  );
}

function Timeline({ lang, locale }: { lang: ReturnType<typeof useSeoLang>; locale: SupportedLocale }) {
  const { t } = useTranslation();
  return (
    <ol className="space-y-4">
      {UPDATES.map((u) => {
        const worlds = (u.worldIds ?? [])
          .map((id) => animeWorlds.find((w) => w.id === id))
          .filter((w): w is AnimeWorld => !!w && w.status === 'available');
        return (
          <li key={u.id} className="rounded-xl border border-line bg-surface p-5 space-y-2">
            <time dateTime={u.date} className="font-mono text-xs text-fg">
              {formatDate(u.date, locale)}
            </time>
            <h2 className="font-display text-xl text-fg-strong">{UPDATE_TEXTS[locale][u.id]?.title}</h2>
            <p className="text-sm text-fg leading-relaxed">{UPDATE_TEXTS[locale][u.id]?.body}</p>
            {worlds.length > 0 && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-fg">
                <span>{t('updates.worldsLabel')}</span>
                {worlds.map((w) => (
                  <Link
                    key={w.id}
                    to={worldPath(lang, w)}
                    className="inline-flex min-h-6 items-center text-interactive underline underline-offset-2 hover:text-fg-strong"
                  >
                    {getLocalizedText(w.title, locale)}
                  </Link>
                ))}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function Roadmap({ lang, locale }: { lang: ReturnType<typeof useSeoLang>; locale: SupportedLocale }) {
  const { t } = useTranslation();
  const groups = [
    { id: 'released', heading: 'updates.releasedHeading', items: worldsByStatus('available', locale) },
    { id: 'planned', heading: 'updates.plannedHeading', items: worldsByStatus('coming_soon', locale) },
  ];
  return (
    <>
      {groups.map((g) => (
        <section key={g.id} aria-labelledby={`roadmap-${g.id}`} className="space-y-3">
          <h2 id={`roadmap-${g.id}`} className="font-display text-xl text-fg-strong">
            {t(g.heading, { count: g.items.length })}
          </h2>
          {g.id === 'planned' ? (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map(({ world, title }) => (
                <li key={world.id}>
                  <Link to={worldPath(lang, world)} className={PLANNED_CARD}>
                    <span className="block" style={{ aspectRatio: '4 / 3' }}>
                      <EntityImage kind="world" worldSlug="worlds" id={world.slug} name="" />
                    </span>
                    <span className="block p-4">{title}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {g.items.map(({ world, title }) => (
                <li key={world.id}>
                  <Link to={worldPath(lang, world)} className={WORLD_LINK}>
                    {title}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  );
}
