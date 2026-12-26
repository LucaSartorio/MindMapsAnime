import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useCookieConsent } from '@/store/useCookieConsent';
import { SOCIAL_LINKS } from './socialLinks';
import { homeWorldsPath, parseSeoPath, staticPagePath } from '@/seo/paths';
import { useReportStore } from '@/store/useReportStore';
import { useSeoLang } from '@/seo/useSeoLang';


/**
 * Anno del browser: dal 1° gennaio al rilascio successivo differisce da quello pre-renderizzato. I due paragrafi hanno
 * `suppressHydrationWarning`: React aggiorna solo quel testo invece di ricreare tutta la pagina.
 */
const CURRENT_YEAR = new Date().getFullYear();
const OWNER = 'Luca Sartorio';
const DISCORD = SOCIAL_LINKS.find((l) => l.key === 'discord' && l.href);

/**
 * Footer globale sottile: una sola riga con copyright, social, link "Sostieni"
 * e link legali. `shrink-0` per restare sempre visibile in fondo alla shell.
 *
 * V15: fuori dalla mappa il footer è a gruppi (Esplora / Progetto / Community + riga legale e social) e vive
 * nell'area di scroll della shell, con spazio sotto per la bottom bar mobile. Sulla mappa resta questa riga sottile.
 *
 * UX-02: sulla pagina mappa, sotto `md`, la bottom nav degli strumenti (fissa in
 * basso) copriva tutti i link del footer e il footer toglieva spazio alla mappa.
 * Lì il footer è nascosto e gli stessi link (privacy, cookie, gestione cookie,
 * sostieni) sono nel menu ☰ dell'header, raggiungibile da ogni pagina. Decisione
 * dal solo percorso → identica in pre-render e idratazione.
 */
export function Footer() {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const openPreferences = useCookieConsent((s) => s.openPreferences);
  const openReport = useReportStore((s) => s.open);
  const onMapPage = parseSeoPath(useLocation().pathname).kind === 'map';

  if (!onMapPage) {
    return (
      <footer className="shrink-0 border-t border-line bg-nav max-md:pb-[calc(3.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto grid max-w-6xl gap-x-8 gap-y-6 px-6 py-8 sm:grid-cols-3">
          {[
            {
              id: 'footer-explore',
              heading: t('footer.explore'),
              items: [
                { to: homeWorldsPath(lang), label: t('home.worldsHeading') },
                { to: staticPagePath(lang, 'whats-new'), label: t('nav.whatsNew') },
                { to: staticPagePath(lang, 'roadmap'), label: t('nav.roadmap') },
              ],
            },
            {
              id: 'footer-project',
              heading: t('footer.project'),
              items: [
                { to: staticPagePath(lang, 'about'), label: t('nav.about') },
                { to: staticPagePath(lang, 'support'), label: t('footer.support'), heart: true },
              ],
            },
          ].map((g) => (
            <nav key={g.id} aria-labelledby={g.id}>
              <p id={g.id} className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-strong">
                {g.heading}
              </p>
              <ul className="space-y-1">
                {g.items.map((i) => (
                  <li key={i.to}>
                    <Link
                      to={i.to}
                      className={
                        'heart' in i
                          ? 'inline-flex min-h-6 items-center gap-1 text-sm font-medium text-brand hover:underline'
                          : 'inline-flex min-h-6 items-center text-sm text-fg hover:text-interactive hover:underline'
                      }
                    >
                      {'heart' in i && <span aria-hidden>♥</span>}
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <nav aria-labelledby="footer-community">
            <p id="footer-community" className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-strong">
              {t('footer.community')}
            </p>
            <ul className="space-y-1">
              <li>
                <a
                  href={DISCORD?.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-6 items-center text-sm text-fg hover:text-interactive hover:underline"
                >
                  {DISCORD?.label}
                </a>
              </li>
              {[t('footer.reportError'), t('footer.suggestWorld')].map((label) => (
                <li key={label}>
                  <button
                    type="button"
                    onClick={openReport}
                    className="inline-flex min-h-6 items-center text-left text-sm text-fg hover:text-interactive hover:underline"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="border-t border-line">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-6 py-3">
            <p suppressHydrationWarning className="text-xs text-fg-muted">
              © {CURRENT_YEAR} {OWNER}. {t('footer.rights')}
            </p>
            <nav aria-label={t('footer.legalNav')} className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-muted">
              <Link to={staticPagePath(lang, 'privacy')} className="inline-flex min-h-6 items-center hover:text-interactive hover:underline">
                {t('footer.privacy')}
              </Link>
              <Link to={staticPagePath(lang, 'cookie-policy')} className="inline-flex min-h-6 items-center hover:text-interactive hover:underline">
                {t('footer.cookiePolicy')}
              </Link>
              <button type="button" onClick={openPreferences} className="inline-flex min-h-6 items-center hover:text-interactive hover:underline">
                {t('footer.manageCookies')}
              </button>
            </nav>
            <ul className="flex items-center gap-1">
              {SOCIAL_LINKS.map(({ key, label, href, Icon }) =>
                href ? (
                  <li key={key}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={label}
                      title={label}
                      className="inline-flex rounded p-1.5 text-fg-muted transition hover:text-fg-strong"
                    >
                      <Icon className="h-4 w-4" />
                    </a>
                  </li>
                ) : (
                  <li key={key}>
                    <span
                      role="img"
                      aria-label={`${label} — ${t('footer.socialSoon')}`}
                      title={`${label} — ${t('footer.socialSoon')}`}
                      className="inline-flex p-1.5 text-fg-muted opacity-60"
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className="shrink-0 border-t border-ink-700/60 bg-ink-950/80 backdrop-blur-md max-md:hidden"
    >
      <div className="mx-auto max-w-6xl px-4 py-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-between">
        <p suppressHydrationWarning className="order-2 text-xs text-ink-300 sm:order-1">
          © {CURRENT_YEAR} {OWNER}. {t('footer.rights')}
        </p>

        <div className="order-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:order-2">
          <Link
            to={staticPagePath(lang, 'support')}
            className="inline-flex min-h-6 items-center gap-1 text-xs font-medium text-ember-300 hover:text-ember-200 hover:underline"
          >
            <span aria-hidden>♥</span> {t('footer.support')}
          </Link>

          <ul className="flex items-center gap-1">
            {SOCIAL_LINKS.map(({ key, label, href, Icon }) =>
              href ? (
                <li key={key}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={label}
                    title={label}
                    className="inline-flex rounded p-1 text-ink-300 transition hover:text-fg-strong"
                  >
                    <Icon className="h-4 w-4" />
                  </a>
                </li>
              ) : (
                // Placeholder: spazio predisposto, non ancora collegato.
                <li key={key}>
                  <span
                    role="img"
                    aria-label={`${label} — ${t('footer.socialSoon')}`}
                    title={`${label} — ${t('footer.socialSoon')}`}
                    className="inline-flex p-1 text-ink-400"
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                </li>
              ),
            )}
          </ul>

          <nav
            aria-label={t('footer.legalNav')}
            className="flex flex-wrap items-center justify-center gap-x-2 text-[11px] text-ink-300"
          >
            <Link to={staticPagePath(lang, 'about')} className="inline-flex min-h-6 items-center hover:text-chakra-300 hover:underline">
              {t('nav.about')}
            </Link>
            <span aria-hidden className="text-ink-600">
              ·
            </span>
            <Link to={staticPagePath(lang, 'privacy')} className="inline-flex min-h-6 items-center hover:text-chakra-300 hover:underline">
              {t('footer.privacy')}
            </Link>
            <span aria-hidden className="text-ink-600">
              ·
            </span>
            <Link
              to={staticPagePath(lang, 'cookie-policy')}
              className="inline-flex min-h-6 items-center hover:text-chakra-300 hover:underline"
            >
              {t('footer.cookiePolicy')}
            </Link>
            <span aria-hidden className="text-ink-600">
              ·
            </span>
            <button
              type="button"
              onClick={openPreferences}
              className="inline-flex min-h-6 items-center hover:text-chakra-300 hover:underline"
            >
              {t('footer.manageCookies')}
            </button>
          </nav>
        </div>
      </div>
    </footer>
  );
}
