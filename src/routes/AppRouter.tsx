import { Suspense, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AppShell } from '@/components/layout/AppShell';
import { HomePage } from '@/components/home/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { PrivacyPolicyPage } from '@/pages/PrivacyPolicyPage';
import { CookiePolicyPage } from '@/pages/CookiePolicyPage';
import { SupportPage } from '@/pages/SupportPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useLocaleStore } from '@/store/useLocaleStore';
import { findWorldBySlug } from '@/data/worlds';
import { seoLocaleFor, seoLocaleOfSegment } from '@/seo/config';
import { homePath, worldOfPath, worldPath } from '@/seo/paths';
import { useIsomorphicLayoutEffect } from '@/lib/useHydrated';
import { InfoHub, WorldRoute } from './lazyPages';

/**
 * Albero delle rotte (condiviso da client e pre-rendering: il router lo
 * fornisce il chiamante — `BrowserRouter` qui, `StaticRouter` al build).
 *
 * Convenzione URL in docs/SEO.md: tutto vive sotto `/{lang}` (it | en | es | fr | de | jp). Le
 * vecchie rotte (`/worlds/...`, `/about`, `/supporta`…) sono rediretti 308
 * da vercel.json; i `<Navigate>` qui sotto coprono dev server e link interni.
 */
export function AppRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/about" element={<LegacyRedirect to="about" />} />
        <Route path="/supporta" element={<LegacyRedirect to="support" />} />
        <Route path="/privacy" element={<LegacyRedirect to="privacy" />} />
        <Route path="/cookie-policy" element={<LegacyRedirect to="cookie-policy" />} />
        <Route path="/worlds/:worldSlug/*" element={<LegacyWorldRedirect />} />
        <Route path="/:lang/*" element={<LangRoutes />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </AppShell>
  );
}

/**
 * PERF-05 (INP): route changes render as React transitions (React Router's v7 default), so a click on a link is
 * answered by the next frame instead of after a synchronous render + commit of the whole new page (150-400 ms on a
 * mid-range phone). `NavigationProgress` (in `AppShell`) paints the immediate feedback. The first render and
 * hydration are unaffected (transitions only apply to history updates).
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

/** `/` → lingua preferita (in produzione lo fa già vercel.json via Accept-Language). */
function RootRedirect() {
  const ui = useLocaleStore((s) => s.locale);
  const { search, hash } = useLocation();
  return <Navigate to={`${homePath(seoLocaleFor(ui))}${search}${hash}`} replace />;
}

/** Le vecchie pagine erano in italiano: il redirect conserva quella lingua. */
function LegacyRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={`/it/${to}${search}${hash}`} replace />;
}

const LEGACY_SUBPAGE: Record<string, string> = {
  '': 'map',
  characters: 'characters',
  clans: 'factions',
  arcs: 'arcs',
  jutsu: 'abilities',
};

/** `/worlds/naruto/clans?id=x` → `/it/naruto/factions?id=x` (query conservata). */
function LegacyWorldRedirect() {
  const { worldSlug = '', '*': rest = '' } = useParams();
  const { search, hash } = useLocation();
  const world = findWorldBySlug(worldSlug);
  if (!world) return <NotFoundPage />;
  const base = worldPath('it', world);
  if (world.status !== 'available') return <Navigate to={`${base}${search}${hash}`} replace />;
  const sub = LEGACY_SUBPAGE[rest.replace(/\/+$/, '')];
  return <Navigate to={`${sub ? `${base}/${sub}` : `${base}/map`}${search}${hash}`} replace />;
}

function LazyBoundary({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  return (
    <ErrorBoundary variant="section">
      <Suspense
        fallback={
          <div className="flex-1 grid place-items-center text-ink-300 text-sm">{t('common.loading')}</div>
        }
      >
        {children}
      </Suspense>
    </ErrorBoundary>
  );
}

/**
 * Rotte sotto `/{lang}`. Allinea la lingua dell'interfaccia a quella dell'URL
 * (senza toccare la preferenza salvata); su un mondo non ancora tradotto la
 * lingua UI resta attiva sugli URL `/en`. Il segmento può differire dal codice (`jp` → `ja`).
 */
function LangRoutes() {
  const { lang: segment } = useParams();
  const { pathname } = useLocation();
  const syncLocale = useLocaleStore((s) => s.syncLocale);
  const lang = seoLocaleOfSegment(segment);

  // Solo quando cambia l'URL, non la lingua: una scelta dal selettore arriva insieme alla navigazione (transizione)
  // verso il prefisso giusto, e la pagina che sta per essere sostituita non deve riportarla alla propria lingua.
  useIsomorphicLayoutEffect(() => {
    if (lang && seoLocaleFor(useLocaleStore.getState().locale, worldOfPath(pathname)) !== lang) syncLocale(lang);
  }, [lang, pathname, syncLocale]);

  if (!lang) return <NotFoundPage />;
  return (
    <Routes>
      <Route index element={<HomePage />} />
      <Route path="about" element={<AboutPage />} />
      <Route path="support" element={<SupportPage />} />
      <Route
        path="whats-new"
        element={
          <LazyBoundary>
            <InfoHub tab="whats-new" />
          </LazyBoundary>
        }
      />
      <Route
        path="roadmap"
        element={
          <LazyBoundary>
            <InfoHub tab="roadmap" />
          </LazyBoundary>
        }
      />
      <Route path="privacy" element={<PrivacyPolicyPage />} />
      <Route path="cookie-policy" element={<CookiePolicyPage />} />
      <Route
        path=":worldSlug/*"
        element={
          <LazyBoundary>
            <WorldRoute />
          </LazyBoundary>
        }
      />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
