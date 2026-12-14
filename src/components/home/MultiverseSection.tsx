import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { animeWorlds } from '@/data/worlds';
import { HOME_MULTIVERSE_ID, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { SectionHead } from './SectionHead';
import { MV_CANVAS, MV_GRID, MV_LEFT, MV_PANEL, MV_TOOLBAR, MV_TOOLBAR_BUTTONS, MV_TOOLBAR_SEARCH } from './multiverse/shared';

const LINK =
  'inline-flex min-h-6 items-center text-sm text-interactive underline underline-offset-2 hover:text-fg-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';

/**
 * Multiverso V15. Shell eager e minuscola: testata, riquadro con dimensioni riservate (identiche alla vista
 * interattiva: nessun CLS allo scambio) e alternativa testuale (`<details>` con un link per ogni mondo, nell'HTML
 * prerenderato e funzionante senza JS). La vista interattiva (SVG, zoom/pan, ricerca, anteprima) è un chunk lazy
 * caricato dopo l'hydration quando la sezione si avvicina al viewport (o al primo focus/puntatore). Il primo render è
 * identico su server e client: nessun `window`/`Math.random` qui.
 */
export function MultiverseSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const rootRef = useRef<HTMLDivElement>(null);
  const [View, setView] = useState<ComponentType | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancelled = false;
    let started = false;
    let observer: IntersectionObserver | undefined;
    const load = () => {
      if (started) return;
      started = true;
      observer?.disconnect();
      import('./multiverse/MultiverseView')
        .then((m) => {
          if (!cancelled) setView(() => m.MultiverseView);
        })
        .catch(() => {
          started = false; // resta l'alternativa testuale; un nuovo tentativo al prossimo focus/puntatore
        });
    };
    if (typeof IntersectionObserver === 'undefined') {
      load();
    } else {
      observer = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && load(), {
        rootMargin: '400px 0px',
      });
      observer.observe(root);
    }
    root.addEventListener('focusin', load);
    root.addEventListener('pointerdown', load);
    return () => {
      cancelled = true;
      observer?.disconnect();
      root.removeEventListener('focusin', load);
      root.removeEventListener('pointerdown', load);
    };
  }, []);

  const { available, soon } = useMemo(() => {
    const byTitle = (a: (typeof animeWorlds)[number], b: (typeof animeWorlds)[number]) =>
      getLocalizedText(a.title, locale).localeCompare(getLocalizedText(b.title, locale), locale);
    return {
      available: animeWorlds.filter((w) => w.status === 'available').sort(byTitle),
      soon: animeWorlds.filter((w) => w.status !== 'available').sort(byTitle),
    };
  }, [locale]);

  return (
    <section aria-labelledby={HOME_MULTIVERSE_ID} className="border-t border-line bg-page">
      <div className="mx-auto flex max-w-[82rem] flex-col gap-6 px-6 py-14">
        <SectionHead
          index="02"
          eyebrow={t('home.multiverseEyebrow')}
          id={HOME_MULTIVERSE_ID}
          title={t('home.multiverseHeading')}
          lead={t('home.multiverseLead')}
        />

        <div ref={rootRef} className="flex flex-col gap-4">
          {View ? (
            <View />
          ) : (
            <div className={MV_GRID}>
              <div className={MV_LEFT}>
                <div aria-hidden className={MV_TOOLBAR}>
                  <div className={MV_TOOLBAR_SEARCH} />
                  <div className={MV_TOOLBAR_BUTTONS} />
                </div>
                <div aria-hidden className={`${MV_CANVAS} flex items-center justify-center`}>
                  <div className="absolute left-1/2 top-1/2 h-24 w-24 -translate-x-1/2 -translate-y-1/2 rounded-full border border-line sm:h-40 sm:w-40" />
                  <div className="absolute left-1/2 top-1/2 h-48 w-48 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-line sm:h-72 sm:w-72" />
                  <p className="relative rounded-md bg-surface px-3 py-1 text-sm text-fg">{t('home.multiverseLoading')}</p>
                </div>
              </div>
              <div className={MV_PANEL}>
                <p className="text-sm text-fg">{t('home.multiversePreviewEmpty')}</p>
              </div>
            </div>
          )}

          {/* Alternativa testuale: sempre presente (prima e dopo lo scambio), un solo punto d'ingresso nel Tab. */}
          <details className="group rounded-xl border border-line bg-surface">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 text-sm font-semibold text-fg-strong [&::-webkit-details-marker]:hidden">
              {t('home.multiverseListSummary', { count: animeWorlds.length })}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="h-4 w-4 shrink-0 transition group-open:rotate-180 motion-reduce:transition-none"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <ul className="flex flex-wrap gap-x-4 gap-y-2 px-4 pb-4">
              {available.map((w) => (
                <li key={w.id}>
                  <Link to={worldPath(lang, w)} className={LINK}>
                    {getLocalizedText(w.title, locale)}
                  </Link>
                </li>
              ))}
              {soon.map((w) => (
                <li key={w.id}>
                  <Link to={worldPath(lang, w)} className={LINK}>
                    {getLocalizedText(w.title, locale)}
                    <span className="ml-1.5 rounded border border-line px-1.5 text-xs text-fg">{t('home.comingSoon')}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
        </div>
      </div>
    </section>
  );
}
