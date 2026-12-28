import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/cn';
import type { WorldTab } from './WorldTabs';

/**
 * Barra delle sezioni del mondo su mobile (sotto `md`): le stesse tab, etichette e ordine di `WorldTabs`
 * (`TopNav` passa lo stesso elenco), come link reali con `aria-current="page"`. Fa parte del blocco sticky
 * dell'header (nessun contenuto coperto, un solo contenitore di scroll) e scorre solo in orizzontale. La tab
 * attiva si centra dopo l'idratazione, in un effetto: nessun accesso a `window` durante il render.
 */
export function WorldSectionBar({ tabs, activeKey }: { tabs: WorldTab[]; activeKey: string | null }) {
  const { t } = useTranslation();
  const boxRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    const active = box?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!box || !active) return;
    const b = box.getBoundingClientRect();
    const a = active.getBoundingClientRect();
    box.scrollLeft += a.left + a.width / 2 - (b.left + b.width / 2);
  }, [activeKey, tabs.length]);

  if (tabs.length === 0) return null;
  return (
    <nav
      ref={boxRef}
      aria-label={t('nav.worldSections')}
      className="scrollbar-none overflow-x-auto border-t border-line md:hidden"
    >
      <ul className="flex w-max min-w-full px-2">
        {tabs.map((tab) => {
          const active = tab.key === activeKey;
          return (
            <li key={tab.key} className="shrink-0">
              <Link
                to={tab.to}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center whitespace-nowrap border-b-2 px-3.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-interactive',
                  active ? 'border-interactive text-interactive' : 'border-transparent text-fg hover:text-fg-strong',
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
