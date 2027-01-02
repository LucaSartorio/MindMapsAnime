import type { ComponentProps, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import type {
  Character,
  Faction,
  Jutsu,
  Localizable,
  Location,
  Nation,
  Route,
  StoryArc,
  WorldDataset,
} from '@/types';
import { useLocaleStore } from '@/store/useLocaleStore';
import {
  getAbilityClassificationLabel,
  getCanonStatusLabel,
  getCharacterStatusLabel,
  getEntityDisplayName,
  getFactionTypeLabel,
  getLocalizedAliases,
  getLocalName,
  getLocalizedText,
  getOriginalName,
  getLocationTypeLabel,
  getTransformationKindLabel,
} from '@/utils/localization';
import { formatMediaRefs } from '@/lib/mediaRefs';
import {
  getAbilityAttribute,
  getAbilityCategoryLabel,
  getAbilityTerm,
  getCharacterRankSystem,
  getFactionsTerm,
  getRoleLabel,
  getCharacterRaceLabel,
  humanizeId,
} from '@/lib/worldConfig';
import {
  buildWorldGraph,
  characterConnections,
  getGraphContextForEntity,
  relatedPlaceIds,
  type EntityRef,
  type RelKind,
} from '@/lib/graph';
import { EntityImage } from '@/components/common/EntityImage';
import type { EntityImageKind } from '@/utils/entityImage';
import { CATEGORY_ENTITY_TYPE, seoLocations, type SeoCategory } from '@/seo/categories';
import { getSeoEntity, seoEntityName, type ResolvedPage } from '@/seo/pages';
import { categoryPath, entityPath, mapDeepLink } from '@/seo/paths';
import { eventPath, refPath, sortedEvents } from '@/seo/links';
import { markerEventsAt, presentMapMarkers } from '@/lib/mapMarkers';
import { TournamentView } from '@/components/tournaments/TournamentView';
import { tournamentsAt } from '@/lib/tournaments';
import { BattleList } from '@/components/battles/BattleList';
import { FamilyTreeSvg } from '@/components/family/FamilyTreeSvg';
import { FactionGroups, FactionSuccessions } from '@/components/factions/FactionStructure';
import { characterBattles } from '@/lib/battles';
import { familyTree } from '@/lib/familyTree';
import { FavouriteButton, useRecordVisit } from '@/components/myuniverse/FavouriteButton';
import type { FavCategory, HistoryKind } from '@/lib/myUniverseCore';
import { entitySlug } from '@/seo/slug';
import { FactList, MapCta, PageShell, RefLinks, Section, SourceNote } from './parts';

const MAP_KIND = {
  characters: 'character',
  locations: 'location',
  factions: 'faction',
  arcs: 'arc',
  journeys: 'route',
  abilities: 'jutsu',
  regions: 'nation',
} as const;

const IMAGE_KIND: Partial<Record<SeoCategory, EntityImageKind>> = {
  characters: 'character',
  locations: 'location',
  factions: 'clan',
  arcs: 'arc',
  abilities: 'jutsu',
  regions: 'nation',
  journeys: 'route',
};
/** Disegni orizzontali (480 × 360): scene intere, senza ritaglio. */
const WIDE_ART = new Set<EntityImageKind>(['location', 'arc', 'nation', 'route']);

/** Categorie con preferito e cronologia (My Universe): categoria SEO → categoria preferiti e tipo di cronologia. */
const MY_UNIVERSE: Partial<Record<SeoCategory, { fav: FavCategory; kind: HistoryKind }>> = {
  characters: { fav: 'characters', kind: 'character' },
  locations: { fav: 'locations', kind: 'location' },
  factions: { fav: 'factions', kind: 'faction' },
  abilities: { fav: 'abilities', kind: 'ability' },
};

const REL_LIMIT = 80;
/** Sezioni lunghe: occupano entrambe le colonne della griglia. */
const WIDE = /^(relations|family-tree|battles|events|marker-|tournaments|steps|members|structure|succession)/;

function S(props: ComponentProps<typeof Section>) {
  return <Section panel wide={WIDE.test(props.id) || (props.count ?? 0) > 12} {...props} />;
}
/** Altre abilità degli stessi utilizzatori mostrate in una pagina abilità. */
const SAME_USERS_LIMIT = 8;

/**
 * Pagina di un'entità (`/{lang}/{world}/{category}/{slug}`): la versione
 * "a pagina intera", indicizzabile, della scheda che nell'app si apre sopra la
 * mappa. Mostra SOLO dati del dataset; ogni relazione del knowledge graph è un
 * link reale verso la pagina dell'entità collegata, e il CTA porta alla mappa
 * interattiva con la scheda già aperta.
 */
export function EntityPage({
  resolved,
  dataset,
  category,
  id,
}: {
  resolved: ResolvedPage;
  dataset: WorldDataset;
  category: SeoCategory;
  id: string;
}) {
  const { t } = useTranslation();
  const locale = useLocaleStore((s) => s.locale);
  const lang = resolved.lang;
  const entity = getSeoEntity(dataset, category, id)!;
  const world = dataset.world;
  const worldTitle = getLocalizedText(world.title, locale);
  const name = seoEntityName(dataset, category, id, locale);
  const mine = MY_UNIVERSE[category];
  const mySlug = mine ? entitySlug(dataset, category, id) : undefined;
  // Cronologia (solo dopo l'idratazione, in un effect): la pagina visitata entra nella cronologia di My Universe.
  useRecordVisit(mine && mySlug ? { path: resolved.path, kind: mine.kind, worldId: world.id, slug: mySlug, name } : null);
  const graph = buildWorldGraph(dataset);
  const ctx = getGraphContextForEntity(graph, { type: CATEGORY_ENTITY_TYPE[category], id });
  const text = (v: Localizable | undefined) => getLocalizedText(v, locale);
  const factionsTerm = getFactionsTerm(world, locale, t('nav.clansFactions'));
  const abilityTerm = getAbilityTerm(world, locale);
  const link = (cat: SeoCategory, targetId?: string) =>
    targetId ? entityPath(lang, dataset, cat, targetId) : undefined;
  const charLink = (cid: string, label: string): ReactNode => {
    const href = link('characters', cid);
    return href ? (
      <Link to={href} className="text-wa-text underline underline-offset-2">
        {label}
      </Link>
    ) : (
      label
    );
  };
  const named = (cat: SeoCategory, targetId?: string): ReactNode => {
    if (!targetId) return undefined;
    const href = link(cat, targetId);
    const label = seoEntityName(dataset, cat, targetId, locale);
    return href ? (
      <Link to={href} className="text-wa-text underline underline-offset-2">
        {label}
      </Link>
    ) : undefined;
  };

  const e = entity as {
    shortDescription?: Localizable;
    description?: Localizable;
    longDescription?: Localizable;
    japaneseName?: string;
    nameLocal?: Localizable;
    referenceStatus?: string;
  };
  const summary = text(e.shortDescription ?? e.description);
  const long = text(e.longDescription);
  const typeLabel = {
    characters: t('modals.character'),
    locations: t('modals.location'),
    factions: factionsTerm,
    arcs: t('modals.storyArc'),
    journeys: t('modals.route'),
    abilities: abilityTerm,
    regions: t('modals.nation'),
  }[category];

  const pluralLabel = {
    characters: t('nav.characters'),
    locations: t('nav.locations'),
    factions: factionsTerm,
    arcs: t('nav.arcs'),
    journeys: t('nav.journeys'),
    abilities: abilityTerm,
    regions: t('nav.regions'),
  }[category];

  const facts: { label: string; value: ReactNode }[] = [];
  const sections: ReactNode[] = [];
  const addRefs = (key: string, title: string, refs: EntityRef[], limit = REL_LIMIT) => {
    const withPages = refs.filter((r) => refPath(lang, dataset, r));
    if (withPages.length === 0) return;
    sections.push(
      <S key={key} id={key} title={title} count={withPages.length}>
        <RefLinks dataset={dataset} lang={lang} refs={withPages} limit={limit} />
      </S>,
    );
  };
  const idRefs = (type: EntityRef['type'], ids?: string[]) => (ids ?? []).map((x) => ({ type, id: x }));
  const eventsSection = (key: string, title: string, ids: string[]) => {
    const order = new Map(sortedEvents(dataset).map((ev, i) => [ev.id, i]));
    const list = ids
      .map((x) => dataset.events.find((ev) => ev.id === x))
      .filter((ev): ev is NonNullable<typeof ev> => !!ev)
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    if (list.length === 0) return;
    sections.push(
      <S key={key} id={key} title={title} count={list.length}>
        <ol className="space-y-2 text-sm">
          {list.slice(0, REL_LIMIT).map((ev) => (
            <li key={ev.id} className="rounded-lg border border-line bg-page p-3">
              <Link to={eventPath(lang, dataset, ev.id)!} className="inline-block py-1 font-medium text-fg-strong hover:text-wa-text hover:underline">
                {text(ev.title)}
              </Link>
              <span className="block text-xs text-fg mt-0.5">
                {text(ev.period)}
                {/* Dove accade (se non è la pagina stessa del luogo). */}
                {ev.locationId && !(category === 'locations' && ev.locationId === id) && named('locations', ev.locationId) && (
                  <> · {named('locations', ev.locationId)}</>
                )}
              </span>
              <span className="block text-fg mt-1 leading-relaxed">{text(ev.description)}</span>
            </li>
          ))}
        </ol>
      </S>,
    );
  };

  switch (category) {
    case 'characters': {
      const c = entity as Character;
      const rankSystem = getCharacterRankSystem(world, locale);
      facts.push(
        { label: t('seoPages.fact.status'), value: getCharacterStatusLabel(c.status, locale) },
        { label: t('modals.race'), value: c.race ? getCharacterRaceLabel(world, c.race, locale) : undefined },
        {
          label: rankSystem?.term ?? t('seoPages.fact.rank'),
          value: c.ninjaRank && rankSystem ? rankSystem.label(c.ninjaRank) : getLocalizedText(c.rank, locale),
        },
        { label: t('seoPages.fact.roles'), value: c.role?.map((r) => getRoleLabel(world, r, locale)).join(', ') },
        { label: t('seoPages.fact.home'), value: named('locations', c.villageLocationId) },
        { label: t('nav.regions'), value: named('regions', c.nationId) },
        {
          label: t('seoPages.fact.abilityCategory'),
          value: c.abilityCategory ? getAbilityCategoryLabel(world, c.abilityCategory, locale) : undefined,
        },
        { label: t('seoPages.fact.aliases'), value: getLocalizedAliases(c, locale).join(', ') || undefined },
        { label: t('seoPages.fact.firstManga'), value: c.firstMangaAppearance },
        { label: t('seoPages.fact.firstAnime'), value: c.firstAnimeAppearance },
      );
      // Legami personaggio↔personaggio, per tipo (famiglia, maestri, …).
      const byKind = new Map<RelKind, EntityRef[]>();
      for (const conn of characterConnections(graph, c.id)) {
        byKind.set(conn.kind, [...(byKind.get(conn.kind) ?? []), { type: 'character', id: conn.targetId }]);
      }
      if (byKind.size > 0) {
        sections.push(
          <S key="relations" id="relations" title={t('modals.relationships')}>
            <dl className="space-y-3">
              {[...byKind].map(([kind, refs]) => (
                <div key={kind} className="space-y-1.5">
                  <dt className="text-xs uppercase tracking-wide text-fg">{t(`modals.relations.${kind}`)}</dt>
                  <dd>
                    <RefLinks dataset={dataset} lang={lang} refs={refs} limit={REL_LIMIT} />
                  </dd>
                </div>
              ))}
            </dl>
          </S>,
        );
      }
      if (familyTree(dataset, c.id)) {
        sections.push(
          <S key="family-tree" id="family-tree" title={t('familyTree.title')}>
            <FamilyTreeSvg dataset={dataset} characterId={c.id} hrefFor={(id) => link('characters', id)} />
          </S>,
        );
      }
      const fights = characterBattles(dataset, c.id);
      if (fights.length > 0) {
        sections.push(
          <S key="battles" id="battles" title={t('battles.title')} count={fights.length}>
            <BattleList
              dataset={dataset}
              characterId={c.id}
              renderName={charLink}
              renderEvent={(ev, label) => {
                const href = eventPath(lang, dataset, ev.id);
                return href ? (
                  <Link to={href} className="text-fg-strong hover:underline">
                    {label}
                  </Link>
                ) : (
                  <span className="text-fg-strong">{label}</span>
                );
              }}
            />
          </S>,
        );
      }
      // Partecipazione alla timeline: gli eventi del dataset che coinvolgono il
      // personaggio (gli stessi della scheda interattiva), in ordine cronologico.
      // Gli scontri sono già elencati in "Battaglie": non si ripetono.
      const fought = new Set(fights.map((f) => f.event.id));
      eventsSection(
        'events',
        t('modals.relatedEvents'),
        ctx.events.map((r) => r.id).filter((x) => !fought.has(x)),
      );
      addRefs('factions', factionsTerm, ctx.factions);
      addRefs('places', t('modals.connectedPlaces'), ctx.places);
      addRefs('journeys', t('nav.journeys'), ctx.routes);
      addRefs('arcs', t('modals.relatedArcs'), ctx.arcs);
      addRefs('abilities', t('modals.relatedJutsu', { term: abilityTerm }), ctx.techniques);
      if (c.transformations?.length) {
        sections.push(
          <S key="transformations" id="transformations" title={t('modals.transformations')} count={c.transformations.length}>
            <ol className="space-y-2 text-sm list-decimal list-inside">
              {[...c.transformations].sort((a, b) => a.order - b.order).map((tr) => (
                <li key={tr.id} className="text-fg">
                  <span className="font-medium text-fg-strong">{getEntityDisplayName(tr, locale)}</span>
                  {tr.kind && <span className="text-fg"> · {getTransformationKindLabel(tr.kind, locale)}</span>}
                  {tr.description && <span className="block text-fg pl-5">{text(tr.description)}</span>}
                </li>
              ))}
            </ol>
          </S>,
        );
      }
      if (c.bounties?.length) {
        sections.push(
          <S key="bounties" id="bounties" title={t('modals.bounty')} count={c.bounties.length}>
            <ol className="space-y-1 text-sm text-fg">
              {c.bounties.map((b, i) => (
                <li key={i}>
                  ฿ {b.amount}
                  {b.note && <span className="text-fg"> — {text(b.note)}</span>}
                </li>
              ))}
            </ol>
          </S>,
        );
      }
      if (c.trivia?.length) {
        sections.push(
          <S key="trivia" id="trivia" title={t('modals.trivia')} count={c.trivia.length}>
            <ul className="list-disc list-inside space-y-1 text-sm text-fg">
              {c.trivia.map((tv, i) => (
                <li key={i}>{text(tv)}</li>
              ))}
            </ul>
          </S>,
        );
      }
      break;
    }
    case 'locations': {
      const l = entity as Location;
      const level = dataset.mapLevels.find((m) => m.id === l.mapLevelId);
      const sub = l.subMapLevelId ? dataset.mapLevels.find((m) => m.id === l.subMapLevelId) : undefined;
      facts.push(
        { label: t('seoPages.fact.type'), value: getLocationTypeLabel(l.type, locale) || humanizeId(l.type) },
        { label: t('nav.regions'), value: named('regions', l.nationId) },
        { label: t('seoPages.fact.map'), value: level ? text(level.localizedName) || level.name : undefined },
        { label: t('seoPages.fact.submap'), value: sub ? text(sub.localizedName) || sub.name : undefined },
        { label: t('seoPages.fact.canon'), value: l.canonStatus ? getCanonStatusLabel(l.canonStatus, locale) : undefined },
        { label: t('modals.manga'), value: formatMediaRefs(l.mangaChapters, dataset.world, locale) },
        { label: t('modals.anime'), value: formatMediaRefs(l.animeEpisodes, dataset.world, locale) },
      );
      const hosted = tournamentsAt(dataset, l);
      if (hosted.length > 0) {
        sections.push(
          <S key="tournaments" id="tournaments" title={t('tournaments.sectionTitle')} count={hosted.length}>
            <div className="space-y-6">
              {hosted.map((tn) => (
                <article key={tn.id} id={tn.id}>
                  <h3 className="mb-2 font-display text-lg text-fg-strong">{text(tn.localizedName) || tn.name}</h3>
                  <TournamentView
                    dataset={dataset}
                    tournament={tn}
                    renderName={(cid, label) => {
                      const href = link('characters', cid);
                      return href ? (
                        <Link to={href} className="text-wa-text underline underline-offset-2">
                          {label}
                        </Link>
                      ) : (
                        label
                      );
                    }}
                  />
                </article>
              ))}
            </div>
          </S>,
        );
      }
      for (const marker of presentMapMarkers(dataset)) {
        eventsSection(
          `marker-${marker.id}`,
          text(marker.sectionTitle),
          markerEventsAt(dataset, marker.id, l.id).map((ev) => ev.id),
        );
      }
      addRefs('characters', t('modals.relatedCharacters'), ctx.characters);
      addRefs('factions', factionsTerm, ctx.factions);
      addRefs('arcs', t('modals.relatedArcs'), ctx.arcs);
      addRefs('journeys', t('modals.routesPassingHere'), ctx.routes);
      eventsSection('events', t('modals.eventsHere'), ctx.events.map((r) => r.id));
      addRefs(
        'nearby',
        t('modals.connectedPlaces'),
        [...relatedPlaceIds(graph, l.id)].filter((x) => x !== l.id).map((x) => ({ type: 'place' as const, id: x })),
      );
      break;
    }
    case 'factions': {
      const f = entity as Faction;
      facts.push(
        { label: t('seoPages.fact.type'), value: getFactionTypeLabel(String(f.type), locale) || humanizeId(String(f.type)) },
        { label: t('nav.regions'), value: named('regions', f.nationId) },
        { label: t('seoPages.fact.home'), value: named('locations', f.villageLocationId) },
        { label: t('modals.kekkeiGenkai'), value: getLocalizedText(f.kekkeiGenkai, locale) },
      );
      if (f.structure?.length) {
        sections.push(
          <S key="structure" id="structure" title={t('factionStructure.structure')} count={f.structure.length}>
            <FactionGroups dataset={dataset} faction={f} renderName={charLink} />
          </S>,
        );
      }
      if (f.succession?.length) {
        sections.push(
          <S key="succession" id="succession" title={t('factionStructure.succession')}>
            <FactionSuccessions dataset={dataset} faction={f} renderName={charLink} />
          </S>,
        );
      }
      addRefs('leaders', t('seoPages.fact.leaders'), idRefs('character', f.leaderIds));
      addRefs('members', t('seoPages.fact.members'), ctx.characters.filter((r) => !f.leaderIds?.includes(r.id)));
      eventsSection('events', t('modals.relatedEvents'), ctx.events.map((r) => r.id));
      addRefs('places', t('modals.connectedPlaces'), ctx.places);
      addRefs('arcs', t('modals.relatedArcs'), ctx.arcs);
      addRefs('journeys', t('nav.journeys'), ctx.routes);
      addRefs('abilities', t('modals.relatedJutsu', { term: abilityTerm }), ctx.techniques);
      break;
    }
    case 'arcs': {
      const a = entity as StoryArc;
      const arcs = [...dataset.arcs].sort((x, y) => x.order - y.order);
      const i = arcs.findIndex((x) => x.id === a.id);
      facts.push(
        { label: t('seoPages.fact.arcOrder'), value: t('seoPages.arcOrder', { n: i + 1, total: arcs.length }) },
        { label: t('seoPages.fact.saga'), value: text(a.saga) },
        { label: t('seoPages.fact.period'), value: text(a.period) },
        { label: t('seoPages.fact.canon'), value: getCanonStatusLabel(a.canonStatus ?? a.canon, locale) },
        { label: t('modals.manga'), value: formatMediaRefs(a.mangaChapters, dataset.world, locale) },
        { label: t('modals.anime'), value: formatMediaRefs(a.animeEpisodes, dataset.world, locale) },
      );
      eventsSection('events', t('modals.arcEvents'), [...new Set([...(a.eventIds ?? []), ...ctx.events.map((r) => r.id)])]);
      addRefs('places', t('modals.relatedLocations'), ctx.places);
      addRefs('characters', t('modals.relatedCharacters'), ctx.characters);
      addRefs('factions', factionsTerm, ctx.factions);
      addRefs('journeys', t('nav.journeys'), ctx.routes);
      const prev = arcs[i - 1];
      const next = arcs[i + 1];
      if (prev || next) {
        sections.push(
          <nav key="arc-nav" aria-label={t('nav.arcs')} className="flex flex-wrap justify-between gap-3 text-sm lg:col-span-2">
            {prev ? (
              <Link to={link('arcs', prev.id)!} className="btn-ghost inline-flex">
                ← {t('seoPages.prevArc')}: {getEntityDisplayName(prev, locale)}
              </Link>
            ) : (
              <span />
            )}
            {next && (
              <Link to={link('arcs', next.id)!} className="btn-ghost inline-flex">
                {t('seoPages.nextArc')}: {getEntityDisplayName(next, locale)} →
              </Link>
            )}
          </nav>,
        );
      }
      break;
    }
    case 'journeys': {
      const r = entity as Route;
      const places = new Map(dataset.locations.map((l) => [l.id, l]));
      const withPage = new Set(seoLocations(dataset).map((l) => l.id));
      facts.push(
        { label: t('modals.protagonists'), value: joinLinks(r.protagonistCharacterIds.map((x) => named('characters', x))) },
        { label: t('modals.mainArc'), value: named('arcs', r.arcId) },
        { label: t('seoPages.fact.steps'), value: r.steps.length },
      );
      sections.push(
        <S key="steps" id="steps" title={t('modals.stepsOrder')} count={r.steps.length}>
          <ol className="space-y-2">
            {[...r.steps].sort((a, b) => a.order - b.order).map((s) => {
              const loc = places.get(s.locationId);
              const title = text(s.title ?? s.label) || getEntityDisplayName(loc, locale);
              return (
                <li key={`${s.order}-${s.locationId}`} className="flex gap-3 rounded-lg border border-line bg-page p-3">
                  <span aria-hidden className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-interactive/20 text-xs text-fg-strong">
                    {s.order}
                  </span>
                  <div className="min-w-0 text-sm space-y-0.5">
                    <p className="font-medium text-fg-strong">
                      <span className="sr-only">{t('seoPages.step', { n: s.order })}: </span>
                      {title}
                    </p>
                    {loc && withPage.has(loc.id) && (
                      <p>
                        <Link to={link('locations', loc.id)!} className="text-wa-text underline underline-offset-2">
                          {getEntityDisplayName(loc, locale)}
                        </Link>
                        {s.approximateTimeLabel && <span className="text-fg"> · {text(s.approximateTimeLabel)}</span>}
                      </p>
                    )}
                    {s.description && <p className="text-fg leading-relaxed">{text(s.description)}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        </S>,
      );
      addRefs('characters', t('modals.relatedCharacters'), ctx.characters);
      addRefs('arcs', t('modals.arcsInvolved'), ctx.arcs);
      addRefs('factions', factionsTerm, ctx.factions);
      break;
    }
    case 'abilities': {
      const j = entity as Jutsu;
      const attribute = getAbilityAttribute(world, locale);
      facts.push(
        { label: t('modals.category'), value: getAbilityCategoryLabel(world, String(j.type), locale) },
        {
          label: attribute?.term ?? '',
          value: attribute && j.chakraNature?.length ? j.chakraNature.map((n) => attribute.label(n)).join(', ') : undefined,
        },
        { label: t('seoPages.fact.rank'), value: j.rank },
        { label: t('modals.classification'), value: j.classification?.map((c) => getAbilityClassificationLabel(String(c), locale) || humanizeId(String(c))).join(', ') },
      );
      addRefs('users', t('modals.usedBy'), ctx.characters);
      // Altre abilità degli stessi utilizzatori (da grafo, mai la pagina stessa): prima quelle condivise da più
      // utilizzatori, poi le più vicine a questa nell'elenco dell'utilizzatore (così le pagine non puntano tutte
      // alle stesse prime voci), poi l'ordine del dataset. Deterministico, massimo SAME_USERS_LIMIT.
      const sameUsers = new Map<string, { shared: number; distance: number }>();
      for (const user of ctx.characters) {
        const own = getGraphContextForEntity(graph, { type: 'character', id: user.id }).techniques;
        const at = Math.max(0, own.findIndex((r) => r.id === id));
        own.forEach((r, i) => {
          if (r.id === id) return;
          const prev = sameUsers.get(r.id);
          const distance = Math.abs(i - at);
          sameUsers.set(r.id, { shared: (prev?.shared ?? 0) + 1, distance: Math.min(prev?.distance ?? distance, distance) });
        });
      }
      addRefs(
        'sameUsers',
        t('seoPages.sameUsersAbilities', { term: abilityTerm }),
        [...sameUsers.entries()]
          .sort(([, a], [, b]) => b.shared - a.shared || a.distance - b.distance)
          .map(([ref]) => ({ type: 'technique' as const, id: ref })),
        SAME_USERS_LIMIT,
      );
      addRefs('factions', factionsTerm, ctx.factions);
      break;
    }
    case 'regions': {
      const n = entity as Nation;
      const inRegion = seoLocations(dataset).filter((l) => l.nationId === n.id);
      facts.push(
        { label: t('seoPages.fact.capital'), value: named('locations', n.capitalLocationId) },
        { label: t('nav.locations'), value: inRegion.length || undefined },
      );
      addRefs('places', t('nav.locations'), [
        ...inRegion.map((l) => ({ type: 'place' as const, id: l.id })),
        ...ctx.places.filter((r) => !inRegion.some((l) => l.id === r.id)),
      ]);
      addRefs('factions', factionsTerm, ctx.factions);
      addRefs('characters', t('modals.relatedCharacters'), ctx.characters);
      addRefs('arcs', t('modals.relatedArcs'), ctx.arcs);
      break;
    }
  }

  const imageKind = IMAGE_KIND[category];
  const subtitle = [getOriginalName(e, locale), getLocalName(e, locale)].filter(Boolean).join(' · ');

  return (
    <PageShell
      resolved={resolved}
      eyebrow={`${worldTitle} · ${typeLabel}`}
      title={name}
      subtitle={subtitle || undefined}
      lead={
        <>
          {summary && <p>{summary}</p>}
          {long && long !== summary && <p>{long}</p>}
        </>
      }
      actions={
        <>
          <MapCta
            accent
            to={mapDeepLink(lang, dataset, MAP_KIND[category], id)}
            label={category === 'journeys' ? t('seoPages.followOnMap') : t('seoPages.exploreOnMap')}
          />
          <Link to={categoryPath(lang, dataset, category)} className="btn border border-line bg-surface text-fg-strong hover:border-wa-ui inline-flex">
            {t('seoPages.allOf', { label: pluralLabel })}
          </Link>
          {mine && mySlug && <FavouriteButton category={mine.fav} worldId={world.id} slug={mySlug} name={name} variant="inline" />}
        </>
      }
      mediaFirst
      media={
        imageKind ? (
          <div
            className="relative aspect-square w-full max-w-[16rem] overflow-hidden rounded-xl border border-line bg-surface"
            style={WIDE_ART.has(imageKind) ? { aspectRatio: '4 / 3', maxWidth: '20rem' } : undefined}
          >
            <EntityImage
              kind={imageKind}
              id={id}
              name={name}
              eager
            />
          </div>
        ) : undefined
      }
    >
      <FactList items={facts.filter((f) => f.label)} />
      {e.referenceStatus === 'needs_verification' && (
        <p className="text-xs text-fg">{t('modals.needsVerification')}</p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">{sections}</div>
      <SourceNote dataset={dataset} />
    </PageShell>
  );
}

function joinLinks(nodes: ReactNode[]): ReactNode {
  const list = nodes.filter(Boolean);
  if (list.length === 0) return undefined;
  return list.map((n, i) => (
    <span key={i}>
      {i > 0 && ', '}
      {n}
    </span>
  ));
}
