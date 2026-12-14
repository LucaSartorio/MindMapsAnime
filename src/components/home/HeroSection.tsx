import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { homeWorldsPath, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { Dash } from './homeStyle';

/**
 * Scrim V15 (stile inline: valori una tantum, fuori dal CSS bloccante). Fino a lg (tablet in verticale compreso): testo
 * in basso → gradiente dal basso. Da lg: testo a sinistra → gradiente da sinistra + base scura. A 768 px il layout da
 * sinistra copriva quasi tutta la larghezza, oltre la parte scura del velo: misurato 2,7:1 sugli artwork reali.
 */
const SCRIM_MOBILE =
  'linear-gradient(0deg, rgb(var(--c-page) / 0.98) 0%, rgb(var(--c-page) / 0.9) 45%, rgb(var(--c-page) / 0.8) 80%, rgb(var(--c-page) / 0.4) 100%)';
const SCRIM_DESKTOP =
  'linear-gradient(90deg, rgb(var(--c-page) / 0.96) 0%, rgb(var(--c-page) / 0.86) 28%, rgb(var(--c-page) / 0.35) 65%, rgb(var(--c-page) / 0.08) 100%), linear-gradient(0deg, rgb(var(--c-page)) 0%, transparent 45%)';

/**
 * Hero V15. Il mondo è fisso per build (`homeData.heroWorldId`, data UTC del build): nessuno swap sul client e una
 * sola immagine prioritaria (artwork del mondo, altrimenti l'anteprima mappa sfocata). Lo scope `theme-dark`
 * mantiene i token costanti sotto il testo: il contrasto non dipende dal tema del sito.
 */
export function HeroSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const world = animeWorlds.find((w) => w.id === homeData.heroWorldId);
  const art = world ? homeData.art[world.id] : undefined;
  const preview = homeData.heroPreview;
  const title = world ? getLocalizedText(world.title, locale) : '';

  return (
    <section className="theme-dark relative isolate overflow-hidden bg-page flex items-end lg:items-center min-h-[32rem] lg:min-h-[clamp(26rem,64svh,36rem)] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0">
      {world && (
        <div
          aria-hidden
          className="absolute inset-0 -z-20"
          style={{
            background: `radial-gradient(ellipse at 50% 30%, ${world.theme.primary} 0%, ${world.theme.accent}59 55%, #070709 100%)`,
          }}
        />
      )}
      {art ? (
        <picture aria-hidden>
          <source media="(max-width: 639px)" srcSet={art.heroMobile} width={640} height={800} />
          <img
            src={art.hero1280}
            srcSet={`${art.hero1280} 1280w, ${art.hero1920} 1920w`}
            sizes="100vw"
            width={1280}
            height={550}
            alt=""
            loading="eager"
            decoding="async"
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            style={{ objectPosition: '62% 55%' }}
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
        </picture>
      ) : (
        preview && (
          <img
            src={preview.src}
            alt=""
            width={preview.width}
            height={preview.height}
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            loading="eager"
            decoding="async"
            className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
          />
        )
      )}
      <div aria-hidden className="absolute inset-0 -z-10 lg:hidden" style={{ background: SCRIM_MOBILE }} />
      <div aria-hidden className="absolute inset-0 -z-10 hidden lg:block" style={{ background: SCRIM_DESKTOP }} />

      {/* Telefono in orizzontale (altezza ≤ 500 px, es. 844×390): tipografia e spaziature compatte, solo CSS
          (render identico). `max-md` non basta: quei telefoni sono larghi più di 768 px. */}
      <div className="relative w-full max-w-[82rem] mx-auto px-6 pt-20 pb-10 lg:py-16 lg:self-stretch lg:flex lg:flex-col lg:justify-center text-left [@media(orientation:landscape)_and_(max-height:500px)]:py-5">
        {/* H1 descrittivo (SEO): eyebrow dorato; il brand è nell'header e nel <title>. */}
        <h1 className="flex items-center gap-2.5 font-mono text-sm uppercase tracking-[0.16em] text-brand">
          <Dash />
          {t('home.heroTitle')}
        </h1>
        <p className="mt-5 max-w-[48rem] font-display font-bold text-[clamp(2.35rem,5vw+1.1rem,5.5rem)] leading-[1.02] tracking-tight text-fg-strong [@media(orientation:landscape)_and_(max-height:500px)]:mt-2 [@media(orientation:landscape)_and_(max-height:500px)]:text-3xl">
          <span className="block">{t('home.heroSloganLead')}</span>{' '}
          <span className="block text-brand">{t('home.heroSloganAccent')}</span>
        </p>
        <p className="mt-5 max-w-[30rem] text-base sm:text-lg leading-relaxed text-fg [@media(orientation:landscape)_and_(max-height:500px)]:mt-2 [@media(orientation:landscape)_and_(max-height:500px)]:text-sm">
          {t('app.tagline')}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3 [@media(orientation:landscape)_and_(max-height:500px)]:mt-3">
          <Link
            to={homeWorldsPath(lang)}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-brand px-5 font-semibold text-page hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
          >
            {t('home.heroCta')} <span aria-hidden>→</span>
          </Link>
        </div>

        {world && (
          // Didascalia: sotto la CTA fino a lg, poi in basso a destra (bordo destro del contenitore).
          <p className="mt-8 flex items-center gap-3.5 font-mono text-[11px] uppercase tracking-[0.13em] text-fg lg:absolute lg:bottom-7 lg:right-6 lg:mt-0 [@media(orientation:landscape)_and_(max-height:500px)]:static [@media(orientation:landscape)_and_(max-height:500px)]:mt-2">
            <span aria-hidden className="hidden h-px w-16 bg-current opacity-40 lg:block" />
            <span>{art ? t('home.heroDailyArtwork') : t('home.heroWorldOfDay')}</span>
            <span aria-hidden>/</span>
            <Link
              to={worldPath(lang, world)}
              className="inline-flex min-h-6 items-center gap-1 text-fg-strong underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive"
            >
              {title} <span aria-hidden>↗</span>
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
