import type { MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type { WorldDataset } from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import { getEntityDisplayName, getFactionTypeLabel, getLocalizedText, getLocationTypeLabel } from '@/utils/localization';
import { getAbilityTerm, getFactionsTerm, getFeaturedIds, humanizeId } from '@/lib/worldConfig';
import type { ResolvedPage } from '@/seo/pages';
import { subMapLevels, worldHasCategory } from '@/seo/pages';
import { categoryEntities, seoLocations } from '@/seo/categories';
import { categoryPath, entityPath, mapPath, timelinePath } from '@/seo/paths';
import { worldMapImage, worldMapPreviewSrcSet } from '@/seo/images';
import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import { SectionHeading } from '@/components/seo/SectionHeading';
import { Dash, SCRIM_DESKTOP, SCRIM_MOBILE } from '@/components/home/homeStyle';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/formatNumber';
import { useRecordVisit } from '@/components/myuniverse/FavouriteButton';
import { LinkCards, Section, SeeAll, SourceNote } from './parts';
import { worldHeroArt } from './worldHeroArt';
import { OtherWorldMaps } from '@/components/seo/OtherWorldMaps';
import { countWorldScenes } from '@/features/explorer3d/launcher/manifests';

const TOP = 12;

/**
 * Landing di un mondo (`/{lang}/{world}`): la pagina "hub" che spiega il mondo e
 * porta alla mappa interattiva. Tutto il contenuto è derivato dal dataset
 * (nessun testo inventato): descrizione, numeri, luoghi/personaggi principali,
 * archi in ordine, fazioni, percorsi, tecniche, regioni — ognuno con il suo link.
 */
export function WorldLandingPage({ resolved, dataset }: { resolved: ResolvedPage; dataset: WorldDataset }) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = resolved.lang;
  const world = dataset.world;
  const title = getLocalizedText(world.title, locale);
  // Cronologia di My Universe: dopo l'idratazione, in un effect.
  useRecordVisit({ path: resolved.path, kind: 'world', worldId: world.id, slug: '', name: title });
  const factionsTerm = getFactionsTerm(world, locale, t('nav.clansFactions'));
  const abilityTerm = getAbilityTerm(world, locale);
  const image = worldMapImage(dataset);
  const imageSrcSet = image ? worldMapPreviewSrcSet(image) : undefined;

  const places = seoLocations(dataset);
  const mainPlaces = [...places]
    .sort((a, b) => rank(a.importance) - rank(b.importance) || (b.characterIds?.length ?? 0) - (a.characterIds?.length ?? 0))
    .slice(0, TOP);
  const mainCharacters = [...dataset.characters]
    .sort((a, b) => charRank(a.importance) - charRank(b.importance) || a.name.localeCompare(b.name))
    .slice(0, TOP);
  const arcs = [...dataset.arcs].sort((a, b) => a.order - b.order);
  const featuredFactions = pickFeatured(
    dataset.factions,
    getFeaturedIds(world, 'factions'),
    (f) => (f.characterIds?.length ?? 0) + (f.leaderIds?.length ?? 0),
  );
  const abilities = pickFeatured(dataset.jutsu ?? [], getFeaturedIds(world, 'abilities'), (j) => j.characterIds?.length ?? 0);

  const href = (cat: Parameters<typeof entityPath>[2], id: string) => entityPath(lang, dataset, cat, id)!;
  const mapCta = t('seoPages.exploreWorldMap', { world: title });
  // Livelli mappa: la mappa principale, poi le sottomappe (ognuna si apre da un luogo).
  const placeById = new Map(places.map((l) => [l.id, l]));
  const subLevels = subMapLevels(dataset);
  const mapLevels = [...dataset.mapLevels.filter((l) => !subLevels.includes(l)), ...subLevels];
  const placesPerLevel = (id: string) => places.filter((l) => l.mapLevelId === id).length;
  const short = (v: Parameters<typeof getLocalizedText>[0]) => getLocalizedText(v, locale);

  const art = worldHeroArt(world.slug);
  const abilityCount = categoryEntities(dataset, 'abilities').length;
  const eyebrow = title;
  const subtitle = getLocalizedText(world.subtitle, locale);

  // H1: stesso testo di `seoPages.worldH1` (SEO invariata). Il nome del mondo è la riga grande; l'eventuale ":" resta
  // nel testo (solo per lettori di schermo) e il resto della frase è la riga più piccola dentro lo stesso <h1>.
  const h1 = t('seoPages.worldH1', { world: title });
  const h1Split = h1.startsWith(title);
  const h1Rest = h1Split ? h1.slice(title.length) : '';
  const h1Punct = /^\s*[:：]/.exec(h1Rest)?.[0] ?? '';

  const stats = [
    { key: 'locations', label: t('nav.locations'), value: places.length },
    { key: 'characters', label: t('nav.characters'), value: dataset.characters.length },
    { key: 'factions', label: factionsTerm, value: dataset.factions.length },
    { key: 'arcs', label: t('nav.arcs'), value: dataset.arcs.length },
    { key: 'journeys', label: t('nav.journeys'), value: dataset.routes.length },
    { key: 'abilities', label: abilityTerm, value: dataset.jutsu?.length ?? 0 },
    { key: 'timeline', label: t('nav.timeline'), value: dataset.events.length },
    // Ultimo: cresce con le scene 3D pubblicate (manifest del launcher, dato di build).
    { key: 'renders3d', label: t('seoPages.renders3d'), value: countWorldScenes(world.id) },
  ].filter((x) => x.value > 0);

  // Moduli della Bento: solo categorie esistenti; il nome in evidenza è il primo elemento della stessa lista che
  // l'indice mostra già (nessun contenuto nuovo esposto).
  const modules = ([
    { key: 'characters', icon: 'characters', kicker: t('nav.characters'), to: categoryPath(lang, dataset, 'characters'), count: dataset.characters.length, name: mainCharacters[0] && getEntityDisplayName(mainCharacters[0], locale) },
    { key: 'locations', icon: 'locations', kicker: t('nav.locations'), to: categoryPath(lang, dataset, 'locations'), count: places.length, name: mainPlaces[0] && getEntityDisplayName(mainPlaces[0], locale) },
    { key: 'arcs', icon: 'arcs', kicker: t('nav.arcs'), to: categoryPath(lang, dataset, 'arcs'), count: arcs.length, name: arcs[0] && getEntityDisplayName(arcs[0], locale) },
    { key: 'journeys', icon: 'journeys', kicker: t('nav.journeys'), to: categoryPath(lang, dataset, 'journeys'), count: dataset.routes.length, name: dataset.routes[0] && getEntityDisplayName(dataset.routes[0], locale) },
    { key: 'factions', icon: 'factions', kicker: factionsTerm, to: categoryPath(lang, dataset, 'factions'), count: dataset.factions.length, name: featuredFactions[0] && getEntityDisplayName(featuredFactions[0], locale) },
    { key: 'abilities', icon: 'abilities', kicker: abilityTerm, to: categoryPath(lang, dataset, 'abilities'), count: abilityCount, name: abilities[0] && getEntityDisplayName(abilities[0], locale) },
  ] as BentoModule[]).filter((m) => m.name && worldHasCategory(dataset, m.key));

  const startExploring = (e: MouseEvent<HTMLAnchorElement>) => {
    // Ctrl/⌘/Shift/Alt o tasto non principale: comportamento nativo del link (nuova scheda/finestra).
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const heading = document.getElementById('world-overview');
    if (!heading) return;
    e.preventDefault();
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    heading.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    heading.focus({ preventScroll: true });
  };
  const heroBtn =
    'inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-interactive';
  const heroGhost = `${heroBtn} border border-line bg-surface text-fg-strong hover:border-interactive/60`;
  const radial = `radial-gradient(ellipse at 50% 30%, ${world.theme.primary} 0%, ${world.theme.accent}59 55%, #070709 100%)`;

  return (
    <article>
      {/* Hero V15: sempre scura (artwork), come quella della home; il testo usa i token del tema scuro. */}
      <section
        className="theme-dark relative isolate flex items-end overflow-hidden bg-page"
        style={{ minHeight: 'clamp(26rem, 66svh, 46rem)' }}
      >
        <div aria-hidden className="absolute inset-0 -z-20" style={{ background: radial }} />
        {art ? (
          <picture aria-hidden>
            <source media="(max-width: 639px)" srcSet={art.mobile} width={640} height={800} />
            <img
              src={art.w1280}
              srcSet={`${art.w1280} 1280w, ${art.w1920} 1920w`}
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
          image && (
            // Senza artwork: l'anteprima della mappa, sfocata e scurita dal velo.
            <img
              src={image.url}
              srcSet={imageSrcSet}
              sizes="100vw"
              width={image.width}
              height={image.height}
              alt=""
              loading="eager"
              decoding="async"
              {...({ fetchpriority: 'high' } as Record<string, string>)}
              style={{ filter: 'blur(6px)', transform: 'scale(1.06)' }}
              className="absolute inset-0 -z-10 h-full w-full object-cover opacity-60"
            />
          )
        )}
        <div aria-hidden className="absolute inset-0 -z-10 lg:hidden" style={{ background: SCRIM_MOBILE }} />
        {/* Su mobile lo scrim è leggero in alto: una banda tiene leggibile la breadcrumb su qualunque artwork. */}
        <div aria-hidden className="absolute inset-0 -z-10 lg:hidden" style={{ background: 'linear-gradient(to bottom, rgb(var(--c-page) / 0.9) 0, rgb(var(--c-page) / 0.9) 4.5rem, rgb(var(--c-page) / 0) 8rem)' }} />
        <div aria-hidden className="absolute inset-0 -z-10 hidden lg:block" style={{ background: SCRIM_DESKTOP }} />

        <div className="relative mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-16">
          {/* Link più chiari del solito: su tablet la riga cade a metà artwork, dove il velo è più leggero (AA). */}
          <Breadcrumbs resolved={resolved} className="[&_a]:text-ink-200" />
          <h1 className="mt-4 max-w-3xl font-display font-bold leading-[1.02] tracking-tight text-fg-strong">
            {h1Split ? (
              <>
                <span className="block text-[clamp(2.35rem,5vw+1.1rem,5.5rem)]">{title}</span>
                {h1Punct && <span className="sr-only">{h1Punct}</span>}
                <span className="mt-3 block font-sans text-base font-medium leading-snug text-fg sm:text-lg">
                  {h1Rest.slice(h1Punct.length)}
                </span>
              </>
            ) : (
              h1
            )}
          </h1>
          {subtitle && (
            <p className="mt-5 flex items-center gap-2.5 font-mono text-sm uppercase tracking-[0.16em] text-fg-strong">
              <Dash className="w-6 text-wa-text" />
              {subtitle}
            </p>
          )}
          <div className="mt-3 max-w-2xl text-base leading-relaxed text-fg sm:text-lg">
            <p>{getLocalizedText(world.description, locale)}</p>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#world-overview" onClick={startExploring} className={`${heroBtn} bg-wa-fill text-wa-on hover:brightness-110`}>
              {t('seoPages.startExploring')} <span aria-hidden>↓</span>
            </a>
            <Link to={mapPath(lang, dataset)} className={heroGhost}>
              <span aria-hidden>◈</span> {mapCta}
            </Link>
            {dataset.events.length > 0 && (
              <Link to={timelinePath(lang, dataset)} className={heroGhost}>
                {t('seoPages.worldTimeline', { world: title })}
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <section aria-labelledby="world-overview" className="space-y-5">
          <SectionHeading eyebrow={t('seoPages.overviewEyebrow')} id="world-overview" title={t('seoPages.overviewTitle', { worldName: title })} large focusable />

          {stats.length > 0 && (
            <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {stats.map((x) => (
                <div key={x.key} className="relative flex flex-col-reverse justify-center rounded-xl border border-line bg-surface py-3 pl-12 pr-3">
                  <dt className="text-xs text-fg">{x.label}</dt>
                  <dd className="font-sans text-2xl font-bold leading-tight tabular-nums text-fg-strong">
                    <Icon name={x.key} className="absolute left-3 top-1/2 h-6 w-6 -translate-y-1/2 text-wa-text" />
                    {formatNumber(x.value, locale)}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Link
              to={mapPath(lang, dataset)}
              style={{ minHeight: '15rem' }}
              className="theme-dark group relative isolate col-span-2 flex flex-col justify-end overflow-hidden rounded-xl border border-line bg-surface p-5 hover:border-interactive/60 lg:row-span-2"
            >
              {image && (
                <img
                  src={image.url}
                  srcSet={imageSrcSet}
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  width={image.width}
                  height={image.height}
                  alt={t('seoPages.mapImageAlt', { world: title })}
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 -z-20 h-full w-full object-cover"
                />
              )}
              {/* Velo solo nella metà bassa: la mappa resta leggibile, il testo in basso ha il contrasto del velo. */}
              <span aria-hidden className="absolute inset-0 -z-10" style={{ background: 'linear-gradient(to top, rgb(6 13 24 / 0.94) 0%, rgb(6 13 24 / 0.82) 38%, rgb(6 13 24 / 0.15) 70%, rgb(6 13 24 / 0) 100%)' }} />
              {/* Il velo segue l'altezza reale del testo (titoli su più righe): contrasto garantito sui pixel della mappa. */}
              <span
                className="flex flex-col"
                style={{ margin: '0 -1.25rem -1.25rem', padding: '2.5rem 1.25rem 1.25rem', background: 'linear-gradient(to top, rgb(6 13 24 / 0.9) 0, rgb(6 13 24 / 0.86) calc(100% - 2.5rem), rgb(6 13 24 / 0) 100%)' }}
              >
              <span className="font-mono text-[11px] uppercase tracking-[0.13em] text-wa-text">{t('nav.map')}</span>
              <span className="mt-1 font-sans text-2xl font-bold leading-tight text-fg-strong">{mapCta}</span>
              <span className="mt-1 text-sm text-fg">
                {/* Il conteggio delle mappe compare solo se sono più d'una (le chiavi non hanno forme plurali). */}
                {mapLevels.length > 1 && `${t('seoPages.mapCount', { count: mapLevels.length })} · `}
                {t('modals.locationCount', { count: places.length })}
              </span>
              <span className="mt-3 text-sm font-semibold text-wa-text">{t('seoPages.seeAll')} →</span>
              </span>
            </Link>
            {modules.map((m, i) => (
              <ModuleTile key={m.key} m={m} count={formatNumber(m.count, locale)} seeAll={t('seoPages.seeAll')} span={moduleSpan(i, modules.length)} />
            ))}
          </div>
        </section>

      {mapLevels.length > 1 && (
        <Section
          eyebrow={eyebrow}
          id="maps"
          title={t('seoPages.mapsTitle', { world: title })}
          count={mapLevels.length}
          more={<SeeAll to={mapPath(lang, dataset)} label={mapCta} />}
        >
          <p className="text-sm text-fg max-w-3xl">
            {t('seoPages.mapsLead', { count: mapLevels.length, world: title })}
          </p>
          <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3 text-sm text-fg">
            {mapLevels.map((level) => {
              const name = getLocalizedText(level.localizedName, locale) || level.name;
              const trigger = level.triggerLocationId ? placeById.get(level.triggerLocationId) : undefined;
              const triggerName = trigger ? getEntityDisplayName(trigger, locale) : '';
              const sameName = triggerName.toLowerCase() === name.toLowerCase();
              return (
                <li key={level.id}>
                  {trigger && sameName ? (
                    <Link to={href('locations', trigger.id)} className="font-semibold text-fg-strong hover:underline">
                      {name}
                    </Link>
                  ) : (
                    <span className="font-semibold text-fg-strong">{name}</span>
                  )}
                  <span className="text-fg"> · {t('modals.locationCount', { count: placesPerLevel(level.id) })}</span>
                  {trigger && !sameName && (
                    <span className="text-fg">
                      {' · '}
                      {t('seoPages.mapsOpensFrom')}{' '}
                      <Link to={href('locations', trigger.id)} className="font-semibold text-fg-strong hover:underline">
                        {triggerName}
                      </Link>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {worldHasCategory(dataset, 'regions') && (
        <Section eyebrow={eyebrow} id="regions" title={t('nav.regions')} count={dataset.nations.length} more={<SeeAll to={categoryPath(lang, dataset, 'regions')} label={t('seoPages.seeAll')} />}>
          <ul className="flex flex-wrap gap-2">
            {dataset.nations.map((n) => (
              <li key={n.id}>
                <Link to={href('regions', n.id)} className="inline-flex min-h-8 items-center rounded-full border border-line bg-surface px-3 text-sm text-fg-strong hover:border-interactive/60">
                  {getEntityDisplayName(n, locale)}
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section eyebrow={eyebrow} id="places" title={t('seoPages.mainLocations')} count={places.length} more={<SeeAll to={categoryPath(lang, dataset, 'locations')} label={t('seoPages.seeAll')} />}>
        <LinkCards
          items={mainPlaces.map((l) => ({
            key: l.id,
            image: 'location',
            href: href('locations', l.id),
            title: getEntityDisplayName(l, locale),
            meta: getLocationTypeLabel(l.type, locale) || humanizeId(l.type),
            description: short(l.shortDescription),
          }))}
        />
      </Section>

      <Section eyebrow={eyebrow} id="characters" title={t('modals.mainCharacters')} count={dataset.characters.length} more={<SeeAll to={categoryPath(lang, dataset, 'characters')} label={t('seoPages.seeAll')} />}>
        <LinkCards
          items={mainCharacters.map((c) => ({
            key: c.id,
            image: 'character',
            href: href('characters', c.id),
            title: getEntityDisplayName(c, locale),
            description: short(c.shortDescription),
          }))}
        />
      </Section>

      {arcs.length > 0 && (
        <Section eyebrow={eyebrow} id="arcs" title={t('nav.arcs')} count={arcs.length} more={<SeeAll to={categoryPath(lang, dataset, 'arcs')} label={t('seoPages.seeAll')} />}>
          <ol className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3 list-decimal list-inside text-sm text-fg">
            {arcs.map((a) => (
              <li key={a.id}>
                <Link to={href('arcs', a.id)} className="font-semibold text-fg-strong hover:underline">
                  {getEntityDisplayName(a, locale)}
                </Link>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {dataset.routes.length > 0 && (
        <Section eyebrow={eyebrow} id="journeys" title={t('nav.journeys')} count={dataset.routes.length} more={<SeeAll to={categoryPath(lang, dataset, 'journeys')} label={t('seoPages.seeAll')} />}>
          <LinkCards
            items={dataset.routes.slice(0, TOP).map((r) => ({
              key: r.id,
              image: 'route',
              href: href('journeys', r.id),
              title: getEntityDisplayName(r, locale),
              meta: t('modals.stepCount', { count: r.steps.length }),
              description: short(r.description),
            }))}
          />
        </Section>
      )}

      {featuredFactions.length > 0 && (
        <Section eyebrow={eyebrow} id="factions" title={factionsTerm} count={dataset.factions.length} more={<SeeAll to={categoryPath(lang, dataset, 'factions')} label={t('seoPages.seeAll')} />}>
          <LinkCards
            items={featuredFactions.map((f) => ({
              key: f.id,
              image: 'clan',
              href: href('factions', f.id),
              title: getEntityDisplayName(f, locale),
              meta: getFactionTypeLabel(String(f.type), locale) || humanizeId(String(f.type)),
              description: short(f.description),
            }))}
          />
        </Section>
      )}

      {abilities.length > 0 && (
        <Section eyebrow={eyebrow} id="abilities" title={abilityTerm} count={categoryEntities(dataset, 'abilities').length} more={<SeeAll to={categoryPath(lang, dataset, 'abilities')} label={t('seoPages.seeAll')} />}>
          <LinkCards
            items={abilities.map((j) => ({
              key: j.id,
              image: 'jutsu',
              href: href('abilities', j.id),
              title: getEntityDisplayName(j, locale),
              description: short(j.shortDescription),
            }))}
          />
        </Section>
      )}

      <OtherWorldMaps currentWorldId={world.id} lang={lang} eyebrow={eyebrow} />

      <SourceNote dataset={dataset} />
      </div>
    </article>
  );
}

const rank = (i: string) => ({ main: 0, secondary: 1, minor: 2 })[i] ?? 3;
const charRank = (i?: string) => ({ main: 0, major: 1, supporting: 2, minor: 3, background: 4 })[i ?? ''] ?? 5;

/** In vetrina: prima gli id "featured" del config, poi i più collegati. */
function pickFeatured<T extends { id: string }>(list: T[], featured: string[], weight: (x: T) => number): T[] {
  const byId = new Map(list.map((x) => [x.id, x]));
  const first = featured.map((id) => byId.get(id)).filter((x): x is T => !!x);
  const rest = list
    .filter((x) => !featured.includes(x.id))
    .sort((a, b) => weight(b) - weight(a) || a.id.localeCompare(b.id));
  return [...first, ...rest].slice(0, TOP);
}

type BentoKey = 'characters' | 'locations' | 'arcs' | 'journeys' | 'factions' | 'abilities';
interface BentoModule {
  key: BentoKey;
  icon: string;
  kicker: string;
  to: string;
  count: number;
  name?: string;
}

/**
 * Colonne/righe di un modulo nella griglia 4 colonne (da lg): i primi 4 stanno accanto alla mappa 2×2; l'ultima riga
 * si riempie allargando i moduli, così non restano buchi. Su mobile (2 colonne) un ultimo modulo dispari occupa la riga.
 */
function moduleSpan(i: number, n: number): string {
  const last = i === n - 1;
  if (n < 4) {
    if (n === 1) return 'col-span-2 lg:row-span-2';
    if (n === 2) return 'lg:row-span-2';
    return last ? 'col-span-2' : '';
  }
  const rest = n - 4;
  const odd = last && n % 2 === 1 ? 'col-span-2 ' : '';
  if (i < 4 || rest === 0) return odd.trim();
  if (rest === 1) return `${odd}lg:col-span-4`;
  if (rest === 2) return `${odd}lg:col-span-2`;
  return last ? `${odd}lg:col-span-2` : '';
}

function ModuleTile({ m, count, seeAll, span }: { m: BentoModule; count: string; seeAll: string; span: string }) {
  return (
    <Link
      to={m.to}
      className={cn('flex flex-col rounded-xl border border-line bg-surface p-4 hover:border-interactive/60', span)}
    >
      <span className="flex items-start justify-between gap-2">
        <Icon name={m.icon} className="h-6 w-6 text-wa-text" />
        <span className="font-sans text-2xl font-bold leading-none tabular-nums text-fg-strong">{count}</span>
      </span>
      <span className="mt-4 font-mono text-[11px] uppercase tracking-[0.13em] text-wa-text">{m.kicker}</span>
      {/* Nomi lunghi in una sola parola («Konohagakure») nelle tessere a due colonne sotto ~360 px: vanno a capo
          invece di sbordare (stile inline, nessuna classe nuova nel CSS). */}
      <span
        className="mt-1 font-sans text-lg font-bold leading-tight text-fg-strong sm:text-xl"
        style={{ overflowWrap: 'anywhere', hyphens: 'auto' }}
      >
        {m.name}
      </span>
      <span className="mt-auto pt-4 text-sm font-semibold text-wa-text">{seeAll} →</span>
    </Link>
  );
}

/** Icone a tratto (decorative): un solo path per voce, nessuna dipendenza. */
const ICON_PATH: Record<string, string> = {
  locations: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8z',
  characters: 'M9 4.8a3.2 3.2 0 1 0 0 6.4 3.2 3.2 0 0 0 0-6.4zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M17 6.5a2.5 2.5 0 1 1 0 5M17 14c2.3 0 4 1.8 4 4.5',
  factions: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z',
  arcs: 'M4 5.5C6 4.5 9 4.5 12 6c3-1.5 6-1.5 8-.5V19c-2-1-5-1-8 .5-3-1.5-6-1.5-8-.5zM12 6v13.5',
  journeys: 'M4 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0M16 18a2 2 0 1 0 4 0 2 2 0 1 0-4 0M8 6h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h7',
  abilities: 'M12 3l2 6 6 3-6 3-2 6-2-6-6-3 6-3z',
  timeline: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  renders3d: 'M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5',
};

function Icon({ name, className }: { name: string; className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d={ICON_PATH[name]} />
    </svg>
  );
}
