import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import homeData from 'virtual:home-data';
import { animeWorlds } from '@/data/worlds';
import { pickDiscoverToday, pickName, utcDay, type DiscoverEntry, type DiscoverImage, type DiscoverToday } from '@/lib/homeDiscovery';
import { HOME_DISCOVER_ID, categoryPath, mapDeepLink, worldPath } from '@/seo/paths';
import { useSeoLang } from '@/seo/useSeoLang';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getLocalizedText } from '@/utils/localization';
import { resolveWorldLogo, resolveWorldLogoSize } from '@/utils/entityImage';
import { SectionHead } from './SectionHead';
import { Dash, LOGO_LEGIBILITY } from './homeStyle';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';
const EYEBROW = 'flex items-center gap-2 font-mono text-xs uppercase tracking-[0.17em]';
/** Velo sotto il testo della tessera mondo con artwork (stile inline: fuori dal CSS bloccante). Margini negativi =
 * padding del link (p-6) + 4 rem di sfumatura sopra il testo. */
const TEXT_SCRIM = {
  background: 'linear-gradient(0deg, rgb(var(--c-page) / 0.94) 0%, rgb(var(--c-page) / 0.9) calc(100% - 4rem), rgb(var(--c-page) / 0) 100%)',
  margin: '-4rem -1.5rem -1.5rem',
  padding: '4rem 1.5rem 1.5rem',
} as const;

/** Immagine del tile: foto/placeholder a tutta area, oppure ritaglio CSS dell'anteprima mappa con un pin sul punto. */
function TileImage({ image }: { image: DiscoverImage | undefined }) {
  if (!image) return null;
  const f = image.kind === 'map' ? image.focus : undefined;
  if (!f) {
    return (
      <img
        src={image.src}
        alt=""
        width={400}
        height={400}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
      />
    );
  }
  const x = `${f.x * 100}%`;
  const y = `${f.y * 100}%`;
  // Con object-fit cover + object-position = focus il punto resta alla stessa frazione del box; lo scale lo tiene fermo.
  return (
    <>
      <img
        src={image.src}
        alt=""
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: `${x} ${y}`, transform: 'scale(2.2)', transformOrigin: `${x} ${y}` }}
      />
      <span
        aria-hidden
        className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand ring-2 ring-page"
        style={{ left: x, top: y }}
      />
    </>
  );
}

/**
 * Discover V15 (bento): mondo del giorno in evidenza, personaggio e luogo (solo nome, tipo, mondo: niente descrizioni,
 * spoiler) e una curiosità solo se il mondo del giorno ha trivia verificate. Il primo render usa le scelte del build
 * (`virtual:home-data`), identiche su server e client; dopo l'hydration, se il giorno UTC del client è diverso, il pool
 * completo si carica da un chunk lazy e le scelte si ricalcolano con la stessa funzione pura. Altezze minime fisse per
 * tipo di tile: lo scambio non sposta il layout. Nessun `Date` nel render e nessuna richiesta a host esterni.
 */
export function DiscoverSection() {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = useSeoLang();
  const [today, setToday] = useState<DiscoverToday>(homeData.discoverToday);

  useEffect(() => {
    const day = utcDay(new Date());
    if (day === homeData.buildDay) return;
    let cancelled = false;
    import('virtual:home-discovery')
      .then((m) => {
        if (!cancelled) setToday(pickDiscoverToday(m.default, day));
      })
      .catch(() => {
        /* resta la scelta del build */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const world = animeWorlds.find((w) => w.id === today.worldId);
  const worldOf = (id: string) => animeWorlds.find((w) => w.id === id);

  const curiosity = today.curiosity;
  const curiosityWorld = curiosity && worldOf(curiosity.worldId);
  const showCuriosity = !!(curiosity && curiosityWorld);

  const entries = [
    { entry: today.character, category: 'characters' as const },
    { entry: today.place, category: 'locations' as const },
  ].filter((e): e is { entry: DiscoverEntry; category: 'characters' | 'locations' } => !!e.entry && !!worldOf(e.entry.worldId));
  const sideCount = entries.length + (showCuriosity ? 1 : 0);

  // Span senza buchi (md = 2 colonne, lg = 4; il mondo occupa 2 colonne x 2 righe a sinistra da lg).
  // Con curiosità: 2 entità -> 1 colonna ciascuna in riga 1; 1 sola -> 2 colonne; curiosità sempre sulla riga 2 (2 colonne).
  // Senza curiosità: 2 entità -> una per riga (lg: 2 colonne); 1 sola -> occupa entrambe le righe.
  let entitySpan: string;
  if (showCuriosity) {
    entitySpan = entries.length === 2 ? 'md:col-span-1 lg:col-span-1' : 'md:col-span-2 lg:col-span-2';
  } else {
    entitySpan = entries.length === 2 ? 'md:col-span-1 lg:col-span-2' : 'md:col-span-2 lg:col-span-2 lg:row-span-2';
  }
  const curiositySpan = entries.length === 0 ? 'md:col-span-2 lg:col-span-2 lg:row-span-2' : 'md:col-span-2 lg:col-span-2';
  const worldSpan = sideCount === 0 ? 'md:col-span-2 lg:col-span-4' : 'md:col-span-2 lg:row-span-2';

  const renderWorld = () => {
    if (!world) return null;
    const logo = resolveWorldLogo(world.slug);
    const logoSize = resolveWorldLogoSize(world.slug);
    const img = today.worldImage;
    return (
      <li
        key="world"
        className={`theme-dark relative isolate flex min-h-[20rem] overflow-hidden rounded-xl border border-line bg-page lg:min-h-[23rem] ${worldSpan}`}
      >
        {img ? (
          <img
            src={img.src}
            alt=""
            loading="lazy"
            decoding="async"
            className={`absolute inset-0 -z-20 h-full w-full object-cover${img.kind === 'map' ? ' opacity-70' : ''}`}
          />
        ) : (
          <>
            <div
              aria-hidden
              className="absolute inset-0 -z-20"
              style={{
                background: `radial-gradient(ellipse at 50% 30%, ${world.theme.primary} 0%, ${world.theme.accent}59 55%, #070709 100%)`,
              }}
            />
          </>
        )}
        <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-page via-page/70 to-transparent" />
        <Link
          to={worldPath(lang, world)}
          className={`group flex flex-1 flex-col justify-end p-6 ${FOCUS_RING} focus-visible:-outline-offset-4`}
        >
          {/* Logo nel flusso (sopra il testo), non sullo sfondo: su mobile non può sovrapporsi al titolo. */}
          {!img && logo ? (
            <span aria-hidden className="flex min-h-[6rem] flex-1 items-center justify-center pb-5">
              <img
                src={logo}
                alt=""
                width={logoSize?.width}
                height={logoSize?.height}
                loading="lazy"
                decoding="async"
                style={
                  world.theme.logoScale
                    ? { ...LOGO_LEGIBILITY, transform: `scale(${world.theme.logoScale})` }
                    : LOGO_LEGIBILITY
                }
                className="h-auto max-h-[9rem] w-auto max-w-[80%] object-contain"
              />
            </span>
          ) : (
            <span aria-hidden className="flex-1" />
          )}
          {/* Con artwork il velo segue il blocco di testo (≥ 0,9 sotto il testo, sfuma nei 4 rem sopra): tiene l'AA
              qualunque sia l'altezza della tessera o la lunghezza dei testi (a 320 px il testo occupa ~70 %). */}
          <div style={img ? TEXT_SCRIM : undefined}>
            <span className={`${EYEBROW} text-brand`}>
              <Dash className="w-5" />
              {t('home.discoverWorld')}
            </span>
            <h3 className="mt-3 font-sans font-bold text-3xl md:text-4xl leading-tight text-fg-strong">
              {getLocalizedText(world.title, locale)}
            </h3>
            <p className="mt-3 max-w-[24rem] text-sm text-fg line-clamp-3">{getLocalizedText(world.description, locale)}</p>
            <span className="mt-4 inline-block text-sm font-semibold text-interactive group-hover:underline">
              {t('home.cardOpen')} <span aria-hidden>→</span>
            </span>
          </div>
        </Link>
      </li>
    );
  };

  const renderEntity = ({ entry, category }: { entry: DiscoverEntry; category: 'characters' | 'locations' }) => {
    const w = worldOf(entry.worldId);
    if (!w) return null;
    const isPlace = category === 'locations';
    const name = pickName(entry.names, locale);
    const withMapLink = isPlace && entry.image?.kind === 'map' && !!entry.image.focus;
    return (
      <li key={category} className={`relative ${entitySpan}`}>
        <Link
          to={`${categoryPath(lang, w, category)}/${entry.slug}`}
          className={`group relative flex h-full min-h-[10.5rem] overflow-hidden rounded-xl border border-line bg-surface transition motion-reduce:transition-none hover:border-interactive ${FOCUS_RING}`}
        >
          <span aria-hidden className="relative w-[38%] shrink-0 overflow-hidden bg-surface-raised">
            <TileImage image={entry.image} />
          </span>
          <span className={`flex flex-1 flex-col gap-1 p-4${withMapLink ? ' pb-10' : ''}`}>
            <span className={`${EYEBROW} text-interactive`}>
              <Dash className="w-5" />
              {isPlace ? t('home.discoverPlace') : t('home.discoverCharacter')}
            </span>
            <h3 className="font-sans font-bold text-xl leading-tight text-fg-strong">{name}</h3>
            <span className="text-sm text-fg">{getLocalizedText(w.title, locale)}</span>
            <span className="mt-auto pt-2 text-sm font-semibold text-interactive group-hover:underline">
              {isPlace ? t('home.discoverVisit') : t('home.discoverMeet')} <span aria-hidden>→</span>
            </span>
          </span>
        </Link>
        {withMapLink && (
          // Fratello del link del tile (mai annidato), sotto la CTA nell'area testo: nessuna sovrapposizione.
          <Link
            to={mapDeepLink(lang, w, 'location', entry.id)}
            className={`absolute bottom-2.5 left-[calc(38%+1rem)] z-10 inline-flex min-h-6 items-center text-xs font-semibold text-interactive underline underline-offset-2 hover:text-fg-strong ${FOCUS_RING}`}
          >
            {t('home.discoverOnMap')}
            <span className="sr-only"> — {name}</span>
          </Link>
        )}
      </li>
    );
  };

  return (
    <section aria-labelledby={HOME_DISCOVER_ID} className="border-t border-line bg-page">
      <div className="max-w-[82rem] mx-auto px-6 py-14 flex flex-col gap-8">
        <SectionHead
          index="03"
          eyebrow={t('home.discoverEyebrow')}
          id={HOME_DISCOVER_ID}
          title={t('home.discoverHeading')}
          lead={t('home.discoverLead')}
        />
        <ul className="grid gap-3.5 md:grid-cols-2 lg:grid-cols-4">
          {renderWorld()}
          {entries.map(renderEntity)}
          {showCuriosity && curiosity && curiosityWorld && (
            <li
              key="curiosity"
              className={`flex min-h-[10.5rem] flex-col gap-2 rounded-xl border border-brand/40 bg-surface p-5 ${curiositySpan}`}
            >
              <span className={`${EYEBROW} text-brand`}>
              <Dash className="w-5" />
                {t('home.discoverCuriosity')}
              </span>
              <p className="text-base leading-relaxed text-fg-strong">{pickName(curiosity.text, locale)}</p>
              <Link
                to={`${categoryPath(lang, curiosityWorld, 'characters')}/${curiosity.slug}`}
                className={`mt-auto inline-flex min-h-6 items-center text-sm font-semibold text-interactive hover:underline ${FOCUS_RING}`}
              >
                {t('home.discoverReadMore', { name: pickName(curiosity.names, locale) })} <span aria-hidden className="ml-1">→</span>
              </Link>
            </li>
          )}
        </ul>
      </div>
    </section>
  );
}
