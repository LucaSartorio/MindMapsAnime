import { VERTICAL_FORMAT } from '../../config/defaults';
import { counted, entity, fromBank, scene, verbatim } from '../../narration/story';
import type { StoryPlan } from '../../narration/types';
import { versusAreas } from './areas';
import { planVersus } from './timeline';
import type { CharacterVersusData, VersusSide } from './types';

const OUTCOME_WORDS = ['wins', 'winner', 'won', 'beats', 'defeats', 'loses', 'takes it', 'travelled more', "it's a tie", 'a tie', 'a draw'];

/**
 * The story of a versus: two journeys, one computed metric (distinct places on the map, story arcs
 * when level). Never a claim about strength, and no outcome before the reveal.
 */
export function versusStory(data: CharacterVersusData): StoryPlan {
  const { fps } = VERTICAL_FORMAT;
  const plan = planVersus(data.durationSeconds, fps);
  const f = (s: number) => Math.round(s * fps);
  const { a, b, winner, decidedBy } = data;
  const sameWorld = a.anime === b.anime;
  const places = (n: number) => counted(n, 'place', 'places');
  const subject = (s: VersusSide) => entity('character', s.id, s.name);
  const side = (key: 'a' | 'b', s: VersusSide) =>
    scene(
      `side-${key}`,
      'side',
      plan[key],
      fromBank([`versus.side.${key}${sameWorld ? '.same-world' : ''}`, `versus.side.${key}.short`], { name: s.name, world: s.worldTitle, places: places(s.places) }),
      { entities: [subject(s), entity('world', s.anime, s.worldTitle)], sources: ['journey.places'] },
    );
  const win = winner === 'b' ? b : a;
  const lose = winner === 'b' ? a : b;
  const metric = (s: VersusSide) => String(decidedBy === 'arcs' ? s.arcs : s.places);
  return {
    contentType: 'character-versus',
    locale: data.locale,
    fps,
    totalFrames: plan.total,
    scenes: [
      scene('hook', 'hook', plan.hook, verbatim('hook', data.hook), { speechEnd: plan.a.start + f(2.8), entities: [subject(a), subject(b)], sources: ['request.hook'] }),
      side('a', a),
      side('b', b),
      scene('compare', 'compare', plan.compare, fromBank([decidedBy === 'places' ? 'versus.compare.places' : 'versus.compare.arcs']), {
        speechEnd: plan.reveal.start - f(0.2),
        required: decidedBy !== 'places',
        entities: [subject(a), subject(b)],
        sources: ['template.metric'],
      }),
      scene(
        'reveal',
        'reveal',
        plan.reveal,
        fromBank(winner === 'tie' ? ['versus.reveal.tie', 'versus.reveal.tie.short'] : [`versus.reveal.${decidedBy}`, 'versus.reveal.short', 'versus.reveal.name'], {
          winner: win.name,
          x: metric(win),
          y: metric(lose),
          places: places(a.places),
          arcs: counted(a.arcs, 'story arc', 'story arcs'),
        }),
        { speechEnd: plan.reveal.end + f(0.5), entities: winner === 'tie' ? [subject(a), subject(b)] : [subject(win)], sources: [`metric.${decidedBy === 'arcs' ? 'arcs' : 'places'}`] },
      ),
      scene('cta', 'cta', plan.cta, verbatim('cta', data.cta), { speechFloor: plan.cta.start - f(1), speechEnd: plan.total - f(0.1), sources: ['request.cta'] }),
    ],
    areas: versusAreas(data, plan),
    guard: {
      reason: 'outcome',
      untilFrame: plan.reveal.start,
      forbidden: OUTCOME_WORDS,
      // "Who travelled more: A or B?" asks, it doesn't tell.
      allowed: [...(data.hook.trim().endsWith('?') ? [data.hook] : []), a.name, b.name],
    },
    brief: {
      subjects: [a, b].map((s) => ({ name: s.name, world: s.worldTitle })),
      era: [],
      events: [],
      settings: [],
      mapNames: [...new Set([a.map.name, b.map.name])],
      part: null,
    },
  };
}
