import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Card } from '@/components/common/Card';
import { SOCIAL_LINKS } from '@/components/layout/socialLinks';
import { Seo } from '@/components/seo/Seo';
import { SITE } from '@/seo/config';
import { ABOUT_CORRECTIONS_ID, homePath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useReportStore } from '@/store/useReportStore';

/**
 * Pagina "About": cos'è il progetto, chi lo porta avanti (solo ciò che il sito
 * già dichiara: `SITE.author`), come sono costruiti i dati, come segnalare un
 * errore e disclaimer sui diritti. La sezione "correzioni" ha un'ancora stabile
 * (`ABOUT_CORRECTIONS_ID`) a cui punta la nota fonti di ogni pagina SEO.
 */
export function AboutPage() {
  const { t } = useTranslation();
  const lang = useSeoLang();
  const { hash } = useLocation();
  const openReport = useReportStore((s) => s.open);
  const offers = t('about.offers', { returnObjects: true }) as string[];
  const method = t('about.methodItems', { returnObjects: true }) as string[];

  // Navigazione SPA verso `/about#corrections`: il router non scorre da solo
  // (un caricamento completo ci pensa già il browser sull'HTML pre-renderizzato).
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <Seo />
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-chakra-300">
          {t('about.eyebrow')}
        </p>
        <h1 className="font-display text-4xl text-ink-100">{t('about.title')}</h1>
        <p className="text-base text-ink-300 leading-relaxed">{t('about.lead')}</p>
      </header>

      <Card className="p-5 space-y-3 text-sm text-ink-300 leading-relaxed">
        <h2 className="font-display text-xl text-ink-100">
          {t('about.offersTitle')}
        </h2>
        <ul className="list-disc list-inside space-y-1">
          {offers.map((o, i) => (
            <li key={i}>{o}</li>
          ))}
        </ul>
      </Card>

      <Card className="p-5 space-y-3 text-sm text-ink-300 leading-relaxed">
        <h2 className="font-display text-xl text-ink-100">{t('about.whoTitle')}</h2>
        <p>{t('about.whoBody', { author: SITE.author })}</p>
      </Card>

      <Card className="p-5 space-y-3 text-sm text-ink-300 leading-relaxed">
        <h2 className="font-display text-xl text-ink-100">{t('about.methodTitle')}</h2>
        <ul className="list-disc list-inside space-y-1">
          {method.map((m, i) => (
            <li key={i}>{m}</li>
          ))}
        </ul>
      </Card>

      <section id={ABOUT_CORRECTIONS_ID} className="scroll-mt-20">
        <Card className="p-5 space-y-3 text-sm text-ink-300 leading-relaxed">
          <h2 className="font-display text-xl text-ink-100">{t('about.correctionsTitle')}</h2>
          <p>{t('about.correctionsBody')}</p>
          <button type="button" onClick={openReport} className="btn-primary inline-flex">
            {t('nav.reportTitle')}
          </button>
          <p className="pt-1">{t('about.channelsIntro')}</p>
          <ul className="flex flex-wrap gap-2">
            {SOCIAL_LINKS.filter((s) => s.href).map(({ key, label, href }) => (
              <li key={key}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip hover:border-chakra-500/60 hover:text-fg-strong"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </Card>
      </section>

      <Card className="p-5 space-y-3 text-sm text-ink-300 leading-relaxed">
        <h2 className="font-display text-xl text-ink-100">{t('about.rightsTitle')}</h2>
        <p>{t('about.rightsBody')}</p>
      </Card>

      <p className="text-sm text-ink-300 leading-relaxed">
        <Link to={homePath(lang)} className="text-chakra-300 hover:underline">
          {t('about.backToHome')}
        </Link>
      </p>
    </div>
  );
}
