import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { useCookieConsent } from '@/store/useCookieConsent';
import { parseSeoPath, staticPagePath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useHydrated } from '@/lib/useHydrated';

/**
 * Sistema di consenso ai cookie conforme a GDPR + ePrivacy e alle Linee
 * guida del Garante Privacy (2021):
 *  - Banner di prima scelta con "Accetta tutti", "Rifiuta" e "Personalizza"
 *    allo stesso livello (no scelte preselezionate per gli strumenti non
 *    tecnici).
 *  - Dialog preferenze granulari (tecnici sempre attivi, analytics opt-in).
 *  - Richiamabile in ogni momento dal footer ("Gestisci cookie").
 *
 * Il banner è nell'HTML pre-renderizzato (prima visita = primo paint, non dopo
 * l'idratazione: altrimenti diventava l'elemento LCP a 1,4–6 s su mobile). Il
 * server non conosce il consenso: SSR e primo render client mostrano sempre il
 * banner marcato `data-cookie-banner-prerender`, che lo script in `<head>`
 * (index.html) nasconde se esiste un consenso valido; dopo l'idratazione decide
 * lo store. Il dialog preferenze resta solo client.
 */
export function CookieConsent() {
  const { t } = useTranslation();
  const isBannerOpen = useCookieConsent((s) => s.isBannerOpen);
  const isPreferencesOpen = useCookieConsent((s) => s.isPreferencesOpen);
  const consent = useCookieConsent((s) => s.consent);
  const acceptAll = useCookieConsent((s) => s.acceptAll);
  const rejectAll = useCookieConsent((s) => s.rejectAll);
  const savePreferences = useCookieConsent((s) => s.savePreferences);
  const openPreferences = useCookieConsent((s) => s.openPreferences);
  const closePreferences = useCookieConsent((s) => s.closePreferences);
  const hydrated = useHydrated();
  const lang = useSeoLang();

  // Stato locale del toggle analytics nel dialog preferenze.
  const [analytics, setAnalytics] = useState(consent?.analytics ?? false);
  const bannerRef = useRef<HTMLDivElement>(null);

  // All'apertura del dialog, riallinea il toggle al consenso salvato.
  useEffect(() => {
    if (isPreferencesOpen) setAnalytics(consent?.analytics ?? false);
  }, [isPreferencesOpen, consent?.analytics]);

  // A11y: quando il banner appare, sposta il focus su di esso così gli utenti
  // da tastiera / screen reader lo raggiungono e lo sentono annunciare.
  const bannerVisible = isBannerOpen && !isPreferencesOpen;
  // Il focus va dato dopo il primo paint (rAF + timeout): `focus()` subito dopo
  // l'idratazione forza uno style/layout sincrono (reflow forzato, ~80 ms su home).
  useEffect(() => {
    if (!bannerVisible) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const raf = requestAnimationFrame(() => {
      timer = setTimeout(() => {
        // Non rubare il focus a chi ha già iniziato a interagire (skip link, campo con autofocus…).
        const active = document.activeElement;
        if (!active || active === document.body) bannerRef.current?.focus({ preventScroll: true });
      }, 0);
    });
    return () => {
      cancelAnimationFrame(raf);
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [bannerVisible]);

  // Il banner non è modale: chi prosegue con Tab non deve finire su elementi
  // nascosti sotto di esso (WCAG 2.4.11). La fascia che il banner occupa in fondo
  // alla viewport (dal suo bordo superiore in giù) diventa `--cookie-banner-h`,
  // usata come scroll-padding di <main> (globals.css): il browser scorre l'elemento
  // con il focus sopra il banner. Niente padding sul layout: farebbe spostare e
  // ridimensionare la mappa alla prima visita.
  useEffect(() => {
    const el = bannerRef.current;
    if (!bannerVisible || !el) return;
    const root = document.documentElement;
    const apply = () =>
      root.style.setProperty('--cookie-banner-h', `${Math.max(0, Math.ceil(window.innerHeight - el.getBoundingClientRect().top))}px`);
    // Niente lettura sincrona qui (forzerebbe il layout subito dopo l'idratazione):
    // la prima callback di ResizeObserver arriva dopo il layout, a costo zero.
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(apply) : null;
    if (ro) ro.observe(el);
    else apply();
    window.addEventListener('resize', apply);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', apply);
      root.style.removeProperty('--cookie-banner-h');
    };
  }, [bannerVisible]);

  // Sulla mappa, sotto md, il banner sta SOPRA la bottom nav degli strumenti
  // invece di coprirla (UX-02): i pulsanti restano visibili e raggiungibili.
  const onMapPage = parseSeoPath(useLocation().pathname).kind === 'map';
  // Prima dell'idratazione il consenso non è noto: banner sempre nel markup (lo
  // nasconde il CSS se lo script di <head> ha trovato un consenso valido).
  const showBanner = hydrated ? bannerVisible : true;

  return (
    <>
      {/* Banner di prima scelta */}
      {showBanner && (
        <div
          ref={bannerRef}
          data-cookie-banner-prerender={hydrated ? undefined : ''}
          role="dialog"
          aria-modal="false"
          aria-labelledby="cookie-banner-title"
          aria-describedby="cookie-banner-desc"
          tabIndex={-1}
          // Il wrapper riceve il focus programmatico (annuncio): l'anello di focus va
          // sul pannello, non sul bordo del wrapper largo quanto la pagina, dove
          // diventava una linea blu sopra i contenuti (UX-02).
          className={`group fixed inset-x-0 bottom-0 z-[55] pl-[max(0.75rem,env(safe-area-inset-left))] pr-[max(0.75rem,env(safe-area-inset-right))] sm:pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1rem,env(safe-area-inset-right))] p-3 sm:p-4 outline-none focus-visible:ring-0 focus-visible:ring-offset-0${onMapPage ? ' max-md:bottom-[calc(4.5rem+env(safe-area-inset-bottom))]' : ' max-md:bottom-[calc(3.75rem+env(safe-area-inset-bottom))] md:pb-[max(1rem,env(safe-area-inset-bottom))]'}`}
        >
          <div className="mx-auto max-w-3xl panel bg-surface rounded-2xl shadow-2xl p-5 space-y-4 group-focus-visible:ring-2 group-focus-visible:ring-chakra-400">
            <div className="space-y-1.5">
              <h2 id="cookie-banner-title" className="font-display text-lg text-ink-100">
                {t('cookie.banner.title')}
              </h2>
              <p id="cookie-banner-desc" className="text-sm text-ink-300 leading-relaxed">
                {t('cookie.banner.body')}{' '}
                <Link
                  to={staticPagePath(lang, 'cookie-policy')}
                  className="text-chakra-300 underline underline-offset-2 hover:text-chakra-200"
                >
                  {t('cookie.banner.readMore')}
                </Link>
                .
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2 sm:justify-end">
              <Button variant="ghost" onClick={openPreferences}>
                {t('cookie.actions.customize')}
              </Button>
              <Button variant="ghost" onClick={rejectAll}>
                {t('cookie.actions.rejectAll')}
              </Button>
              <Button variant="primary" onClick={acceptAll}>
                {t('cookie.actions.acceptAll')}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Dialog preferenze granulari (solo client: si apre su richiesta) */}
      {hydrated && (
        <Modal
          open={isPreferencesOpen}
          onClose={closePreferences}
          title={t('cookie.prefs.title')}
          size="md"
          shareable={false}
          footer={
            <>
              <Button variant="ghost" onClick={rejectAll}>
                {t('cookie.actions.rejectAll')}
              </Button>
              <Button variant="ghost" onClick={() => savePreferences(analytics)}>
                {t('cookie.actions.save')}
              </Button>
              <Button variant="primary" onClick={acceptAll}>
                {t('cookie.actions.acceptAll')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-ink-300 leading-relaxed">
            {t('cookie.prefs.intro')}{' '}
            <Link to={staticPagePath(lang, 'cookie-policy')} className="text-chakra-300 underline underline-offset-2 hover:text-chakra-200">
              {t('cookie.banner.readMore')}
            </Link>
            .
          </p>

          {/* Cookie tecnici: sempre attivi */}
          <div className="panel-soft p-4 flex items-start justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-ink-100">
                {t('cookie.prefs.necessaryTitle')}
              </h3>
              <p className="text-xs text-ink-300 leading-relaxed mt-1">
                {t('cookie.prefs.necessaryBody')}
              </p>
            </div>
            <span className="shrink-0 text-xs font-mono uppercase tracking-wider text-chakra-300 mt-1">
              {t('cookie.prefs.alwaysOn')}
            </span>
          </div>

          {/* Cookie analytics: opt-in */}
          <label className="panel-soft p-4 flex items-start justify-between gap-4 cursor-pointer">
            <div>
              <h3 className="text-sm font-semibold text-ink-100">
                {t('cookie.prefs.analyticsTitle')}
              </h3>
              <p className="text-xs text-ink-300 leading-relaxed mt-1">
                {t('cookie.prefs.analyticsBody')}
              </p>
            </div>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
              className="mt-1 h-5 w-5 shrink-0 accent-chakra-500"
              aria-label={t('cookie.prefs.analyticsTitle')}
            />
          </label>
        </Modal>
      )}
    </>
  );
}
