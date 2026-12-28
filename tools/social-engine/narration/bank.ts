import type { VideoLocale } from '../config/types';

/**
 * Narration bank: deterministic lines per language and situation (no AI text), like the hook and
 * CTA banks. A line states only what its variables say; hook and CTA are never written here (the
 * growth engine already chose them). Variables: see each template's `story.ts`.
 *
 * Event titles are noun phrases, sentences or place names, so lines introduce them after a colon
 * and never build grammar around them.
 */
export type NarrationBank = Record<string, string[]>;

const EN: NarrationBank = {
  // character-journey
  'journey.intro.range': ['From {firstArc} to {lastArc}.', 'This stretch runs from {firstArc} to {lastArc}.'],
  'journey.intro.arc': ['The story arc: {firstArc}.', 'One story arc here: {firstArc}.'],
  'journey.intro.stats': ['{stops}, {arcs}. Follow the route.', '{stops} across {arcs}.'],
  'journey.intro.stops': ['{stops} on the map.', '{stops}, in story order.'],
  'journey.intro.map': ['Follow the route on the map.', 'Watch the route on the map.'],
  'journey.stop.first': ['First, {place}: {title}.', 'First stop, {place}: {title}.', 'We start at {place}: {title}.'],
  'journey.stop.next': ['Next, {place}: {title}.', 'Then, {place}: {title}.', 'On to {place}: {title}.', 'Next stop, {place}: {title}.', 'After that, {place}: {title}.'],
  'journey.stop.back': ['Back to {place}: {title}.', '{place} again: {title}.', 'Back at {place}: {title}.'],
  'journey.stop.still': ['Still at {place}: {title}.', 'Same place: {title}.'],
  'journey.stop.last': ['Last stop, {place}: {title}.', 'Finally, {place}: {title}.'],
  'journey.stop.last-part': ['Last stop for now, {place}: {title}.', 'This part ends at {place}: {title}.'],
  'journey.title.first': ['First: {title}.', 'First stop: {title}.'],
  'journey.title.next': ['Next: {title}.', 'Then: {title}.', 'Next stop: {title}.', 'After that: {title}.'],
  'journey.title.back': ['And again: {title}.', 'Then: {title}.', 'Next: {title}.'],
  'journey.title.still': ['Then: {title}.', 'Next: {title}.'],
  'journey.title.last': ['Last stop: {title}.', 'Finally: {title}.'],
  'journey.title.last-part': ['Last stop for now: {title}.'],
  'journey.place.first': ['First, {place}.', 'We start at {place}.', 'First stop: {place}.'],
  'journey.place.next': ['Next, {place}.', 'Then, {place}.', 'On to {place}.', 'After that, {place}.'],
  'journey.place.back': ['Back to {place}.', 'Then, back to {place}.', '{place} again.'],
  'journey.place.still': ['Still at {place}.'],
  'journey.place.last': ['Last stop: {place}.', 'Finally, {place}.'],
  'journey.place.last-part': ['Last stop for now: {place}.', 'This part ends at {place}.'],
  'journey.bare.title': ['{title}.'],
  'journey.bare.place': ['{place}.'],
  'journey.recap.loop': ['The route ends where it began: {first}.', 'A full circle, back to {first}.'],
  'journey.recap.route': ['From {first} to {last}: {character} on one map.', 'The whole route, from {first} to {last}.'],
  'journey.recap.route-part': ['This part of the route: from {first} to {last}.', 'This part took us from {first} to {last}.'],
  'journey.recap.key': ['The key places: {key}.', 'Places to remember: {key}.'],
  // guess-character
  'guess.clue.first': ['First clue: {place}.', 'Clue one: {place}.'],
  'guess.clue.next': ['Next clue: {place}.', 'Clue {number}: {place}.', 'Then, {place}.', 'Also visited: {place}.'],
  'guess.clue.last': ['Last clue: {place}.', 'Final clue: {place}.'],
  'guess.bare': ['{place}.'],
  'guess.think': ['Lock in your answer.', 'Time to lock in your answer.', 'Say your answer now.'],
  'guess.reveal': ["It's {name}! {places} on the map.", 'The answer: {name}. {places} on the map.', "It's {name}, with {places} on the map."],
  'guess.reveal.short': ["It's {name}!", 'The answer: {name}.'],
  // character-versus
  'versus.side.a': ['First, {name}, from {world}: {places} on the map.', "Here's {name}, from {world}, with {places} on the map."],
  'versus.side.a.same-world': ['First, {name}: {places} on the map.', "Here's {name}, with {places} on the map."],
  'versus.side.a.short': ['First, {name}: {places}.', 'First, {name}.'],
  'versus.side.b': ['Now {name}, from {world}. Another map, same question.', 'On the other side, {name}, from {world}. Same question.'],
  'versus.side.b.same-world': ['Now {name}. Same map, same question.', 'On the other side, {name}. Same map, same question.'],
  'versus.side.b.short': ['Now {name}.'],
  'versus.compare.places': ['We count distinct places on the map. Who has more?', 'Every distinct place on the map counts. Who has more?'],
  'versus.compare.arcs': ['Level on places. Now we compare story arcs.', 'Same number of places. Next, story arcs.'],
  'versus.reveal.places': ['{winner} travelled more: {x} places to {y}.', '{winner} takes it, {x} places to {y}.', '{winner}! {x} places to {y}.'],
  'versus.reveal.arcs': ['{winner} takes it on story arcs: {x} to {y}.', '{winner}! {x} story arcs to {y}.'],
  'versus.reveal.tie': ["It's a tie: {places} and {arcs} each.", "It's a tie, with {places} each."],
  'versus.reveal.short': ['{winner} travelled more.', '{winner} takes it.'],
  'versus.reveal.name': ['{winner}!'],
  'versus.reveal.tie.short': ["It's a tie!"],
};

const BANKS: Partial<Record<VideoLocale, NarrationBank>> = { en: EN };

export const narrationBank = (language: VideoLocale): NarrationBank | null => BANKS[language] ?? null;
