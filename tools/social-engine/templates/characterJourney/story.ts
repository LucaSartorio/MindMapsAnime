import { VERTICAL_FORMAT } from '../../config/defaults';
import { counted, entity, fromBank, pad, scene, verbatim, wordsOf, wordsWithin } from '../../narration/story';
import type { StoryPlan, StoryScene } from '../../narration/types';
import { journeyAreas } from './areas';
import { planJourney } from './timeline';
import type { CharacterJourneyData, JourneyStopView } from './types';

/** How a stop is introduced, from its position and the places already told in THIS video. */
function stopRole(stops: JourneyStopView[], i: number, unfinished: boolean): 'first' | 'next' | 'back' | 'still' | 'last' | 'last-part' {
  if (i === 0) return 'first';
  if (stops[i - 1].shortName === stops[i].shortName) return 'still';
  if (i === stops.length - 1) return unfinished ? 'last-part' : 'last';
  return stops.slice(0, i).some((s) => s.shortName === stops[i].shortName) ? 'back' : 'next';
}

/**
 * The story of a journey video. Only what this video shows: a part never mentions places or events
 * of the others, and its position ("Part 2 of 5") comes from the hook, the badge and the CTA.
 */
export function journeyStory(data: CharacterJourneyData): StoryPlan {
  const { fps } = VERTICAL_FORMAT;
  const plan = planJourney(data.durationSeconds, fps, data.stops.length);
  const f = (s: number) => Math.round(s * fps);
  const { stops, series, stats, world, character } = data;
  const unfinished = Boolean(series && !series.isLast);
  const subject = entity('character', character.id, character.name);
  const first = stops[0];
  const last = stops[stops.length - 1];
  const locationOf = (s: JourneyStopView) => entity('location', s.locationId, s.shortName);

  const arcs = new Map<string, string>();
  if (series) series.arcIds.forEach((id, i) => arcs.set(id, series.arcNames[i] ?? ''));
  else for (const s of stops) if (s.arcId && s.arcName) arcs.set(s.arcId, s.arcName);
  const arcNames = [...arcs.values()].filter(Boolean);
  // The hook may already give the numbers ("23 places. 9 story arcs…"): don't say them twice.
  const hookHasNumbers = /\d/.test(series ? data.hook.replace(/part \d+( of \d+)?/gi, '') : data.hook);
  // Whole-journey first/last arc is only known when every stop has one.
  const arcsKnown = Boolean(series) || stops.every((s) => s.arcId);

  const scenes: StoryScene[] = [
    scene('hook', 'hook', plan.hook, verbatim('hook', data.hook), { speechEnd: plan.intro.end, entities: [subject], sources: ['request.hook'] }),
    scene(
      'intro',
      'intro',
      plan.intro,
      fromBank(
        [
          arcsKnown && arcNames.length > 1 && 'journey.intro.range',
          arcsKnown && arcNames.length === 1 && 'journey.intro.arc',
          !hookHasNumbers && stats.arcs > 1 && 'journey.intro.stats',
          !hookHasNumbers && 'journey.intro.stops',
          'journey.intro.map',
        ],
        {
          firstArc: arcNames[0] ?? '',
          lastArc: arcNames[arcNames.length - 1] ?? '',
          stops: counted(stats.stops, 'stop', 'stops'),
          arcs: counted(stats.arcs, 'story arc', 'story arcs'),
        },
      ),
      { required: false, entities: [entity('world', world.slug, world.title), ...[...arcs].map(([id, name]) => entity('arc', id, name))], sources: ['journey.stats', 'journey.arcs'] },
    ),
    ...stops.map((s, i) => {
      const role = stopRole(stops, i, unfinished);
      const t = plan.stops[i];
      const place = s.shortName;
      // "Muscle Tower: Muscle Tower" / "Papaya Port: Arriving at Papaya Port" say the place twice.
      const titleIsPlace = wordsWithin(s.title, `${s.placeName} ${s.regionName ?? ''}`);
      const titleHasPlace = !titleIsPlace && wordsWithin(place, s.title);
      const banks = titleIsPlace
        ? [`journey.place.${role}`, 'journey.bare.place']
        : [!titleHasPlace && `journey.stop.${role}`, `journey.title.${role}`, 'journey.bare.title', `journey.place.${role}`, 'journey.bare.place'];
      return scene(`stop-${pad(i + 1)}`, 'stop', { start: t.travelStart, end: t.leave }, fromBank(banks, { place, title: s.title }), {
        // The next stop's name is not on screen yet while the camera leaves.
        speechEnd: t.leave + f(0.3),
        speechLimit: t.leave + f(0.8),
        entities: [
          locationOf(s),
          ...(s.eventId ? [entity('event', s.eventId, s.title)] : []),
          ...(s.arcId && s.arcName ? [entity('arc', s.arcId, s.arcName)] : []),
        ],
        sources: [`dataset.${s.source === 'route' ? 'routes' : 'events'}`],
      });
    }),
    scene(
      'recap',
      'recap',
      plan.recap,
      fromBank(
        first.shortName === last.shortName
          ? [!series && 'journey.recap.loop', 'journey.recap.key']
          : [series ? 'journey.recap.route-part' : 'journey.recap.route', 'journey.recap.key'],
        {
          character: character.name,
          first: first.shortName,
          last: last.shortName,
          key: [...new Set(data.highlights.map((i) => stops[i].shortName))].slice(0, 3).join(', '),
        },
      ),
      { required: false, entities: [subject, ...data.highlights.map((i) => locationOf(stops[i]))], sources: ['journey.highlights'] },
    ),
    scene('cta', 'cta', plan.cta, verbatim('cta', data.cta), { speechFloor: plan.cta.start - f(1), speechEnd: plan.total - f(0.1), sources: ['request.cta'] }),
  ];

  return {
    contentType: 'character-journey',
    locale: data.locale,
    fps,
    totalFrames: plan.total,
    scenes,
    areas: journeyAreas(data, plan),
    guard: null,
    brief: {
      subjects: [{ name: character.name, world: world.title }],
      era: arcNames,
      events: [...new Set(stops.map((s) => s.title).filter((t, i) => !wordsWithin(t, stops[i]?.placeName ?? '') && wordsOf(t).length > 0))].slice(0, 5),
      settings: [...new Set(data.highlights.map((i) => stops[i].placeName))],
      mapNames: [data.map.name],
      part: series ? { number: series.partNumber, count: series.partCount, isLast: series.isLast } : null,
    },
  };
}
