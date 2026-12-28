import { Component, Suspense, lazy, type ComponentType, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { TopNav } from './TopNav';
import { Footer } from './Footer';
import { CookieConsent } from '@/components/cookie/CookieConsent';
import { useReportStore } from '@/store/useReportStore';
import { useHydrated } from '@/lib/useHydrated';
import { NavigationProgress } from './NavigationProgress';
import { MobileBottomBar } from './MobileBottomBar';
import { useLocation } from 'react-router-dom';
import { parseSeoPath } from '@/seo/paths';
import { useRouteScroll } from './useRouteScroll';

/** Chunk a parte: il form di segnalazione serve solo dopo un'apertura esplicita (mai al primo paint). */
const loadReportModal = () => lazy(() => import('@/components/report/ReportModal').then((m) => ({ default: m.ReportModal })));
let ReportModal: ComponentType = loadReportModal();

/**
 * Se il chunk non arriva (offline, deploy che ha rimosso il vecchio hash) il modale si chiude senza far cadere
 * l'app nell'ErrorBoundary globale; il lazy viene ricreato, così il clic successivo riprova l'import.
 */
class ReportModalBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.error('ReportModal non caricato:', error);
    ReportModal = loadReportModal();
    useReportStore.getState().close();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

interface AppShellProps {
  children: ReactNode;
}

/**
 * Shell di base dell'app:
 *  - skip link a11y (salta al contenuto)
 *  - TopNav sticky
 *  - main area scrollabile (è il contenitore di scroll; la mappa la riempie)
 *  - Footer sottile sempre visibile in fondo a ogni pagina
 */
export function AppShell({ children }: AppShellProps) {
  const { t } = useTranslation();
  // La modale segnalazioni dipende da stato solo-browser: montata dopo
  // l'idratazione. Il banner cookie invece è nell'HTML pre-renderizzato (LCP) e
  // gestisce da sé il consenso sconosciuto lato server (vedi CookieConsent).
  const hydrated = useHydrated();
  const reportOpen = useReportStore((s) => s.isOpen);
  // Sulla mappa `main` resta il contenitore di scroll e il footer sottile sta sotto (come prima); altrove l'unico
  // contenitore di scroll è il wrapper che include anche il footer a gruppi. Dal solo percorso: SSR = client.
  const onMap = parseSeoPath(useLocation().pathname).kind === 'map';
  useRouteScroll();
  return (
    <div className="h-dvh flex flex-col">
      {/* Skip link: visibile al focus da tastiera, IN FLUSSO sopra l'header (UX-02).
          Prima era assoluto e copriva logo, ricerca e lingua mentre aveva il focus
          (WCAG 2.5.8: target parzialmente oscurati). */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:m-2 focus:self-start focus:rounded-md focus:bg-chakra-600 focus:px-4 focus:py-2 focus:text-white focus:shadow-lg"
      >
        {t('a11y.skipToContent')}
      </a>
      <NavigationProgress />
      <TopNav />
      <div
        id="app-scroll"
        className={onMap ? 'contents' : 'relative flex min-h-0 flex-1 flex-col overflow-auto pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'}
      >
        {/* `relative`: gli elementi `absolute` (sr-only, sfondi) restano clippati dal contenitore di scroll e non
            allungano il documento (doppio scroll in landscape). */}
        <main
          id="main-content"
          className={onMap ? 'relative flex-1 flex flex-col min-h-0 overflow-auto' : 'flex flex-1 flex-col'}
        >
          {children}
        </main>
        <Footer />
      </div>
      <MobileBottomBar />
      <CookieConsent />
      {hydrated && reportOpen && (
        <ReportModalBoundary>
          <Suspense fallback={null}>
            <ReportModal />
          </Suspense>
        </ReportModalBoundary>
      )}
    </div>
  );
}
