import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useUiStore, useWorldStore } from '@/store';
import { useSeoLang } from '@/seo/useSeoLang';
import { homePath, homeWorldsPath, langFromPath, parseSeoPath } from '@/seo/paths';
import { OPEN_SEARCH_EVENT } from './TopNav';
import { cn } from '@/lib/cn';

/** Altezza riservata dalla barra (item 48px + padding): footer e banner cookie la sommano. */
export const BOTTOM_BAR_ITEM =
  'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-medium text-fg-muted transition hover:text-fg-strong aria-[current=page]:text-interactive aria-expanded:text-interactive';

const svgProps = {
  'aria-hidden': true,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'h-5 w-5',
} as const;

/**
 * Bottom bar del sito (V15), solo sotto `md` e solo fuori dalla mappa (lì c'è la
 * `ToolRail`: mai impilate). Decisione dal solo percorso e dallo store del mondo,
 * come `TopNav`: identica in pre-render e idratazione, nessun accesso a `window`.
 */
export function MobileBottomBar() {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const { pathname } = useLocation();
  const worldSlug = useWorldStore((s) => s.worldSlug);
  const dataset = useWorldStore((s) => s.dataset);
  const isMobileNavOpen = useUiStore((s) => s.isMobileNavOpen);
  const toggleMobileNav = useUiStore((s) => s.toggleMobileNav);

  const parsed = parseSeoPath(pathname);
  if (parsed.kind === 'map') return null;
  const inWorld = 'world' in parsed && !!dataset && parsed.world.slug === worldSlug && !!langFromPath(pathname);

  return (
    <nav
      aria-label={t('nav.bottomNav')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-nav md:hidden"
      style={{
        paddingBottom: 'calc(5px + env(safe-area-inset-bottom))',
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
      }}
    >
      <ul className="flex items-stretch px-1 pt-1">
        <li className="flex flex-1">
          <Link to={homePath(lang)} aria-current={parsed.kind === 'home' ? 'page' : undefined} className={BOTTOM_BAR_ITEM}>
            <svg {...svgProps}>
              <path d="m3 11 9-8 9 8M5 9.5V21h14V9.5" />
            </svg>
            {t('nav.home')}
          </Link>
        </li>
        <li className="flex flex-1">
          <Link to={homeWorldsPath(lang)} className={BOTTOM_BAR_ITEM}>
            <svg {...svgProps}>
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </svg>
            {t('nav.worlds')}
          </Link>
        </li>
        {inWorld && (
          <li className="flex flex-1">
            <button
              type="button"
              onClick={() => document.dispatchEvent(new Event(OPEN_SEARCH_EVENT))}
              className={BOTTOM_BAR_ITEM}
            >
              <svg {...svgProps}>
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              {t('nav.search')}
            </button>
          </li>
        )}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={toggleMobileNav}
            aria-expanded={isMobileNavOpen}
            aria-controls="mobile-world-nav"
            className={cn(BOTTOM_BAR_ITEM)}
          >
            <svg {...svgProps}>
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            {t('nav.more')}
          </button>
        </li>
      </ul>
    </nav>
  );
}
