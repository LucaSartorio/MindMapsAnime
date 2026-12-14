import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { resolveWorldLogo, resolveWorldLogoSize } from '@/utils/entityImage';
import { worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';

/**
 * Sfondi attenuati della Hero (`scripts/map-previews.py` → `map-previews/hero/<stem>.webp`, 640 px, ≤ 16 KiB):
 * il plugin dati sceglie al build quello del mondo del giorno (`homeData.heroPreview.file`); qui basta risolvere il
 * nome in URL. Le anteprime per larghezza (fino a 54 KB) non entrano: allungavano l'LCP mobile.
 */
const HERO_PREVIEWS = import.meta.glob('../../assets/worlds/map-previews/hero/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

function previewUrl(file: string): string | undefined {
  for (const [path, url] of Object.entries(HERO_PREVIEWS)) {
    if (path.endsWith(`/${file}.webp`)) return url;
  }
  return undefined;
}

/**
 * Hero V15. Il mondo è fisso per build (`homeData.heroWorldId`, data UTC del build): nessuno swap sul client, una
 * sola immagine prioritaria (l'anteprima mappa se esiste, altrimenti il logo). Lo scope `theme-dark` mantiene i
 * token chiari/scuri costanti sotto il testo: il contrasto non dipende dal tema.
 */
export function HeroSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const world = animeWorlds.find((w) => w.id === homeData.heroWorldId);
  const preview = homeData.heroPreview ? previewUrl(homeData.heroPreview.file) : undefined;
  const logo = world ? resolveWorldLogo(world.slug) : null;
  const logoSize = world ? resolveWorldLogoSize(world.slug) : null;
  const title = world ? getLocalizedText(world.title, locale) : '';

  return (
    <section className="theme-dark relative isolate overflow-hidden bg-page flex items-center min-h-[26rem] md:min-h-[65vh] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0">
      {world && (
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background: `radial-gradient(ellipse at 50% 30%, ${world.theme.primary} 0%, ${world.theme.accent}59 55%, #070709 100%)`,
          }}
        />
      )}
      {preview && homeData.heroPreview && (
        <img
          src={preview}
          alt=""
          width={homeData.heroPreview.width}
          height={homeData.heroPreview.height}
          {...({ fetchpriority: 'high' } as Record<string, string>)}
          loading="eager"
          decoding="async"
          className="absolute inset-0 -z-10 h-full w-full object-cover opacity-25"
        />
      )}
      {/* Scrim: porta lo sfondo a un valore scuro sotto il testo (AA in entrambi i temi). */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-b from-page/75 via-page/70 to-page" />

      {/* Telefono in orizzontale (altezza ≤ 500 px, es. 844×390 o 932×430): tipografia e spaziature compatte, solo CSS
          (render identico). `max-md` non basta: quei telefoni sono larghi più di 768 px. */}
      <div className="relative w-full max-w-6xl mx-auto px-6 pt-20 pb-12 sm:pt-24 sm:pb-16 [@media(orientation:landscape)_and_(max-height:500px)]:pt-10 [@media(orientation:landscape)_and_(max-height:500px)]:pb-8 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-brand mb-4 [@media(orientation:landscape)_and_(max-height:500px)]:mb-2">
          {t('app.title')} · {t('app.eyebrow')}
        </p>
        {/* H1 descrittivo (dice a utenti e crawler cos'è il sito); il brand AniMapVerse resta nell'eyebrow,
            nell'header e nel <title>. Lo slogan è la riga di impatto subito sotto. */}
        <h1 className="font-display text-3xl sm:text-5xl md:text-6xl [@media(orientation:landscape)_and_(max-height:500px)]:text-3xl font-bold text-fg-strong leading-tight">
          {t('home.heroTitle')}
        </h1>
        <p className="mt-4 font-display text-xl sm:text-3xl [@media(orientation:landscape)_and_(max-height:500px)]:mt-2 [@media(orientation:landscape)_and_(max-height:500px)]:text-xl text-fg-strong">{t('home.heroSlogan')}</p>
        <p className="mt-4 text-base sm:text-lg [@media(orientation:landscape)_and_(max-height:500px)]:mt-2 [@media(orientation:landscape)_and_(max-height:500px)]:text-sm text-fg max-w-2xl mx-auto leading-relaxed">{t('app.tagline')}</p>

        {world && (
          <Link
            to={worldPath(lang, world)}
            className="mt-8 [@media(orientation:landscape)_and_(max-height:500px)]:mt-4 inline-flex min-h-11 items-center gap-3 rounded-full border border-line bg-page/70 px-4 py-2 text-sm text-fg hover:text-fg-strong hover:border-interactive"
          >
            {logo && (
              <img
                src={logo}
                alt=""
                width={logoSize?.width}
                height={logoSize?.height}
                {...(preview ? {} : ({ fetchpriority: 'high' } as Record<string, string>))}
                loading="eager"
                decoding="async"
                className="h-7 w-auto max-w-[8rem] object-contain"
              />
            )}
            <span>
              {t('home.heroWorldOfDay')}: <span className="font-semibold text-fg-strong">{title}</span>
            </span>
          </Link>
        )}
      </div>
    </section>
  );
}
