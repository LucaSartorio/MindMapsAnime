import { VERTICAL_FORMAT } from '../../config/defaults';
import { counted, entity, fromBank, pad, scene, verbatim, wordsOf } from '../../narration/story';
import type { StoryPlan } from '../../narration/types';
import { guessAreas } from './areas';
import { planGuess } from './timeline';
import type { GuessCharacterData } from './types';

/** Silence left to the viewer before the answer. */
export const ANSWER_PAUSE_SECONDS = 1.2;

/** The story of a guess video: same clues, same order; the answer exists only from the reveal on. */
export function guessStory(data: GuessCharacterData): StoryPlan {
  const { fps } = VERTICAL_FORMAT;
  const plan = planGuess(data.durationSeconds, fps, data.places.length);
  const f = (s: number) => Math.round(s * fps);
  const { answer, places, world } = data;
  const answerEntity = entity('character', answer.id, answer.name);
  return {
    contentType: 'guess-character',
    locale: data.locale,
    fps,
    totalFrames: plan.total,
    scenes: [
      scene('hook', 'hook', plan.hook, verbatim('hook', data.hook), {
        // A long hook may finish over the first clue, which still has to be said.
        speechEnd: Math.min(plan.clues[0].end - f(0.3), plan.hook.end + f(2)),
        entities: [entity('world', world.slug, world.title)],
        sources: ['request.hook'],
      }),
      ...places.map((p, i) => {
        const role = i === 0 ? 'first' : i === places.length - 1 ? 'last' : 'next';
        return scene(
          `clue-${pad(i + 1)}`,
          'clue',
          plan.clues[i],
          fromBank([`guess.clue.${role}`, 'guess.bare'], { place: p.name, number: String(i + 1) }),
          { speechEnd: plan.clues[i].end + f(0.3), speechLimit: plan.clues[i].end + f(i < places.length - 1 ? 1.5 : 0.8), entities: [entity('location', p.locationId, p.name)], sources: ['journey.places'] },
        );
      }),
      scene('think', 'think', plan.think, fromBank(['guess.think']), { speechEnd: plan.reveal.start - f(ANSWER_PAUSE_SECONDS), required: false, sources: ['template.copy'] }),
      scene(
        'reveal',
        'reveal',
        plan.reveal,
        fromBank(['guess.reveal', 'guess.reveal.short'], { name: answer.name, places: counted(data.journeyPlaces, 'place', 'places') }),
        // The name is said at once, on the reveal; only the count may run over the CTA's entrance.
        { speechEnd: plan.reveal.end + f(0.5), entities: [answerEntity], sources: ['request.subject', 'journey.places'] },
      ),
      scene('cta', 'cta', plan.cta, verbatim('cta', data.cta), { speechFloor: plan.cta.start - f(1), speechEnd: plan.total - f(0.1), sources: ['request.cta'] }),
    ],
    areas: guessAreas(data, plan),
    guard: {
      reason: 'answer',
      untilFrame: plan.reveal.start,
      forbidden: [answer.name, ...wordsOf(answer.name).filter((w) => w.length >= 3)],
      // "Guess the Naruto character…": the world's title is public, also when it is the hero's name.
      allowed: [world.title],
    },
    brief: {
      // No subject: the cover must not tell who it is.
      subjects: [],
      era: [],
      events: [],
      settings: [],
      mapNames: [data.map.name],
      part: null,
    },
  };
}
