/** Unified story + narration engine + cover prompt, on fixtures and on EVERY content of the catalog. */
import assert from 'node:assert/strict';
import { VIDEO_COPY, countArcs } from '../config/copy';
import type { SocialVideoConfig } from '../config/types';
import { PROMPT_START, buildCoverPrompt } from '../creative/coverPrompt';
import { availableWorldSlugs, loadWorld } from '../data/world';
import { ctaOptions } from '../growth/ctas';
import { fillHook, HOOK_BANK, hookOptions, type HookRole } from '../growth/hooks';
import { buildPlatformMetadata } from '../growth/metadata';
import { LINE_GAP_SECONDS, narrate } from '../narration/engine';
import { estimateSeconds, tidy, toSpeech, unpronounceable } from '../narration/speech';
import { wordsOf } from '../narration/story';
import { splitSentences, subtitleTrack } from '../narration/subtitles';
import { revealFrameOf, syncToAudio } from '../narration/sync';
import type { Narration, NarrationSegment, StoryPlan } from '../narration/types';
import { guardHit, validateNarration } from '../narration/validate';
import type { CharacterJourneyData } from '../templates/characterJourney/types';
import { planJourney } from '../templates/characterJourney/timeline';
import type { CharacterVersusData } from '../templates/characterVersus/types';
import { versusStory } from '../templates/characterVersus/story';
import type { GuessCharacterData } from '../templates/guessCharacter/types';
import { TEMPLATE_LIST, findTemplate } from '../templates/registry';
import type { ResolvedVideo } from '../templates/types';
import { section, test } from './harness';

const dataOf = <T>(r: ResolvedVideo) => (r.props as { data: T }).data;
const resolve = (config: Record<string, unknown>) => findTemplate(String(config.template))!.resolve({ locale: 'en', ...config } as unknown as SocialVideoConfig);
const journey = (subject: string, extra: Record<string, unknown> = {}) => resolve({ template: 'characterJourney', anime: 'naruto', subject, ...extra });
const valid = (n: Narration): NarrationSegment[] => {
  assert.equal(n.status, 'valid', JSON.stringify(n.issues));
  return n.segments;
};
const spoken = (segments: NarrationSegment[]) => segments.map((s) => s.tts).join(' ');

section('speech text');
await test('written text becomes speakable text', () => {
  assert.equal(toSpeech('Naruto vs Sasuke: whose journey is bigger?', 'en'), 'Naruto versus Sasuke: whose journey is bigger?');
  assert.equal(toSpeech('Only real Hunter x Hunter fans know.', 'en'), 'Only real Hunter Hunter fans know.');
  assert.equal(toSpeech('Alabasta → Water 7 · “Enies Lobby” (1/2)', 'en'), 'Alabasta to Water 7, Enies Lobby');
  assert.equal(toSpeech('Where next? 🔥 Fire & ice', 'en'), 'Where next? Fire and ice');
  assert.equal(toSpeech('Only 1% know place #3 + more', 'en'), 'Only 1 percent know place number 3 plus more');
  assert.equal(tidy('It ends!.'), 'It ends!');
  assert.equal(tidy('(only parentheses)'), 'only parentheses');
  assert.deepEqual(unpronounceable('Kyōraku, Bazz-B: 12 places!'), []);
  assert.deepEqual(unpronounceable('海賊'), ['海', '賊']);
  assert.deepEqual(unpronounceable('...'), ['(no words)']);
});
await test('estimates grow with the text and stay above measured Kokoro durations', () => {
  // Measured once with Kokoro ONNX, am_fenrir, speed 1 (seconds).
  const measured: [string, number][] = [
    ['Konohagakure.', 1.0], ['Lock in your answer.', 1.07], ['Did you get it right?', 0.96], ['Next, Fourth War Battlefield: Edo Tensei in the war.', 3.2],
    ['Guess the Attack on Titan character from the places they visited.', 3.54], ['Pick your side before the reveal: Naruto Uzumaki or Monkey D. Luffy?', 4.61],
  ];
  for (const [text, s] of measured) {
    const e = estimateSeconds(text, 'en');
    assert.ok(e >= s && e < s * 1.8, `${text}: ${e} vs ${s}`);
  }
  assert.ok(estimateSeconds('Bazz-B and BG9.', 'en') > estimateSeconds('Bazz-B and Big.', 'en'), 'letters are spelled');
});

section('story & narration: journeys');
await test('scenes are the video timeline: ids, order, windows, canonical entities', async () => {
  const r = await journey('itachi-uchiha');
  const d = dataOf<CharacterJourneyData>(r);
  const plan = planJourney(d.durationSeconds, 30, d.stops.length);
  assert.deepEqual(r.story.scenes.map((s) => s.id), ['hook', 'intro', ...d.stops.map((_, i) => `stop-0${i + 1}`), 'recap', 'cta']);
  assert.equal(r.story.totalFrames, plan.total);
  let end = 0;
  for (const s of r.story.scenes) {
    assert.equal(s.window.start, end, `${s.id} follows the previous scene`);
    end = s.window.end;
  }
  assert.equal(end, plan.total);
  const { dataset } = await loadWorld('naruto');
  const ids = { character: dataset.characters, location: dataset.locations, arc: dataset.arcs, event: dataset.events };
  for (const e of r.story.scenes.flatMap((s) => s.entities)) if (e.kind !== 'world') assert.ok(ids[e.kind].some((x) => x.id === e.id), `${e.kind} ${e.id}`);
});
await test('deterministic, reuses the chosen hook and CTA, follows the stops', async () => {
  const r = await journey('itachi-uchiha', { hook: 'Can you name every place Itachi Uchiha visited?', cta: 'Which location did we miss?' });
  const a = narrate(r.story, 'x@en');
  assert.deepEqual(a, narrate(r.story, 'x@en'));
  const segments = valid(a);
  assert.equal(segments[0].text, 'Can you name every place Itachi Uchiha visited?');
  assert.equal(segments[0].provenance.text, 'hook');
  assert.equal(segments[segments.length - 1].text, 'Which location did we miss?');
  const d = dataOf<CharacterJourneyData>(r);
  d.stops.forEach((s, i) => {
    const line = segments.find((x) => x.id === `stop-0${i + 1}`);
    assert.ok(line, `stop ${i + 1} is told`);
    const words = new Set(wordsOf(line.text));
    assert.ok(wordsOf(tidy(`${s.title} ${s.shortName}`)).some((w) => words.has(w)), line.text);
  });
  const variants = new Set(Array.from({ length: 12 }, (_, i) => spoken(valid(narrate(r.story, `seed-${i}`)))));
  assert.ok(variants.size > 4, 'different contents get different wording');
});
await test('a part tells only its own stops and promises the next part', async () => {
  const base = { template: 'characterJourney', anime: 'dragonball', subject: 'goku', hook: 'Where did Goku go next? Part 2 of 6.', cta: 'Follow for Part 3.' };
  const [two, three] = [await resolve({ ...base, segment: 'part-02' }), await resolve({ ...base, segment: 'part-03' })];
  const text = spoken(valid(narrate(two.story, 'p2')));
  assert.match(text, /Part 2 of 6/);
  assert.match(text, /Follow for Part 3\.$/);
  const own = new Set(dataOf<CharacterJourneyData>(two).stops.flatMap((s) => [s.title, s.shortName]));
  for (const s of dataOf<CharacterJourneyData>(three).stops) for (const t of [s.title, s.shortName]) if (!own.has(t) && wordsOf(t).length > 1) assert.ok(!text.includes(t), `later part leaked: ${t}`);
  assert.equal(two.segment?.segmentationVersion, 1);
  assert.ok(!/Finally|Last stop[,:]/.test(text), 'an unfinished journey has no final stop');
});
await test('limited data still gives a short, true script', async () => {
  const r = await resolve({ template: 'characterJourney', anime: 'attackontitan', subject: 'zofia' });
  const segments = valid(narrate(r.story, 'z'));
  assert.equal(segments.filter((s) => s.type === 'stop').length, 2);
});

section('story & narration: guess');
await test('clues in order, a pause to answer, the name only from the reveal on (subtitles too)', async () => {
  const r = await resolve({ template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', cta: 'Did you get it right?' });
  const d = dataOf<GuessCharacterData>(r);
  const segments = valid(narrate(r.story, 'g'));
  const clues = segments.filter((s) => s.type === 'clue');
  assert.deepEqual(clues.map((s) => s.entities[0].id), d.places.map((p) => p.locationId));
  clues.forEach((s, i) => assert.ok(s.text.includes(d.places[i].name)));
  const reveal = segments.findIndex((s) => s.type === 'reveal');
  assert.ok(segments[reveal].text.includes('Mikasa Ackerman'));
  for (const s of segments.slice(0, reveal)) assert.ok(!/mikasa|ackerman/i.test(s.text), s.text);
  assert.ok(segments[reveal].speech.notBeforeFrame >= r.story.guard!.untilFrame);
  const before = segments[reveal - 1].speech;
  assert.ok(segments[reveal].speech.estimatedStartFrame - before.estimatedStartFrame - before.estimatedSeconds * 30 >= 1.2 * 30, 'time to answer');
  const track = subtitleTrack(segments, r.story.guard);
  assert.deepEqual(track.hiddenUntil.map((h) => h.segmentId), ['reveal', 'cta']);
});
await test('a hook that names the answer makes the script unavailable, a world called like the hero does not', async () => {
  const bad = await resolve({ template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman', hook: 'Can you guess Mikasa?' });
  const n = narrate(bad.story, 'g');
  assert.equal(n.status, 'unavailable');
  assert.deepEqual(n.issues.map((i) => [i.code, i.sceneId]), [['early-reveal', 'hook']]);
  const ok = await resolve({ template: 'guessCharacter', anime: 'naruto', subject: 'naruto-uzumaki', hook: 'Can you guess this Naruto character?' });
  valid(narrate(ok.story, 'g'));
  assert.equal(guardHit('This is Naruto Uzumaki', ok.story.guard!), 'uzumaki');
});

section('story & narration: versus');
const versus = (anime: string, subject: string, oAnime: string, oSubject: string, extra = {}) =>
  resolve({ template: 'characterVersus', anime, subject, opponent: { anime: oAnime, subject: oSubject }, ...extra });
await test('winner only at the reveal, with the computed numbers', async () => {
  const r = await versus('naruto', 'naruto-uzumaki', 'onepiece', 'monkey-d-luffy');
  const d = dataOf<CharacterVersusData>(r);
  const segments = valid(narrate(r.story, 'v'));
  const reveal = segments.find((s) => s.type === 'reveal')!;
  const win = d.winner === 'a' ? d.a : d.b;
  const lose = d.winner === 'a' ? d.b : d.a;
  assert.ok(reveal.text.includes(win.name));
  assert.deepEqual(reveal.text.match(/\d+/g)?.map(Number), [win.places, lose.places]);
  for (const s of segments.filter((x) => x.window.start < r.story.guard!.untilFrame && x.type !== 'hook')) assert.equal(guardHit(s.text, r.story.guard!), null);
  assert.ok(!/strong|power|defeat|fight/i.test(spoken(segments)));
  assert.equal(guardHit("You won't believe this", r.story.guard!), null);
  const spoiler = narrate({ ...r.story, scenes: r.story.scenes.map((s) => (s.id === 'hook' ? { ...s, line: { kind: 'verbatim' as const, source: 'hook' as const, text: `${win.name} wins this one.` } } : s)) }, 'v');
  assert.equal(spoiler.issues[0]?.code, 'early-reveal');
});
await test('level on places → arcs decide; level on both → a tie', async () => {
  const d = dataOf<CharacterVersusData>(await versus('naruto', 'naruto-uzumaki', 'onepiece', 'monkey-d-luffy'));
  const story = (winner: 'a' | 'tie', arcsB: number) =>
    versusStory({ ...d, winner, decidedBy: winner === 'tie' ? 'tie' : 'arcs', a: { ...d.a, places: 9, arcs: 5 }, b: { ...d.b, places: 9, arcs: arcsB } });
  const arcs = valid(narrate(story('a', 3), 's'));
  assert.match(arcs.find((s) => s.id === 'compare')!.text, /story arcs/i);
  assert.match(arcs.find((s) => s.id === 'reveal')!.text, /Naruto Uzumaki.*5( story arcs)? to 3/);
  const tie = valid(narrate(story('tie', 5), 's'));
  assert.match(tie.find((s) => s.id === 'reveal')!.text, /tie/);
  assert.ok(!/tie/i.test(spoken(tie.filter((s) => s.window.start < planEnd(tie)))));
  function planEnd(segments: NarrationSegment[]) {
    return segments.find((s) => s.id === 'reveal')!.window.start;
  }
});

section('validation & fallbacks');
const oneScene = (text: string, seconds: number): StoryPlan => ({
  contentType: 'test', locale: 'en', fps: 30, totalFrames: seconds * 30, areas: [], guard: null,
  brief: { subjects: [], era: [], events: [], settings: [], mapNames: [], part: null },
  scenes: [{ id: 'hook', type: 'hook', window: { start: 0, end: seconds * 30 }, speechFloor: 0, speechEnd: seconds * 30, speechLimit: seconds * 30, line: { kind: 'verbatim', source: 'hook', text }, required: true, entities: [], sources: [] }],
});
await test('text that does not fit or cannot be read is refused, never cut or sped up', () => {
  assert.deepEqual(narrate(oneScene('This hook is far too long to be read in a single second of video.', 1), 's').issues.map((i) => i.code), ['does-not-fit']);
  assert.deepEqual(narrate(oneScene('海賊王に、俺はなる', 5), 's').issues.map((i) => i.code), ['unpronounceable']);
  assert.deepEqual(narrate(oneScene('🔥🔥', 5), 's').issues.map((i) => i.code), ['empty']);
  assert.equal(narrate(oneScene('Short and fine.', 3), 's').status, 'valid');
});
await test('a language without a bank is declared, not faked', async () => {
  const n = narrate((await journey('itachi-uchiha', { locale: 'it' })).story, 's');
  assert.equal(n.status, 'unavailable');
  assert.deepEqual(n.issues.map((i) => i.code), ['unsupported-language']);
});
await test('the validator catches a tampered script', async () => {
  const { story } = await resolve({ template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman' });
  const segments = valid(narrate(story, 's'));
  const codes = (s: NarrationSegment[]) => new Set(validateNarration(story, s).map((i) => i.code));
  assert.equal(codes(segments).size, 0);
  assert.ok(codes([segments[1], segments[0], ...segments.slice(2)]).has('out-of-order'));
  assert.ok(codes(segments.map((s, i) => (i === 1 ? { ...s, text: 'Mikasa.' } : s))).has('early-reveal'));
  assert.ok(codes(segments.map((s, i) => (i === 0 ? { ...s, speech: { ...s.speech, estimatedSeconds: 9 } } : s))).has('overlap'));
  assert.ok(codes([]).has('empty'));
});
await test('real audio drives the timing; a line that crosses the reveal is an error', async () => {
  const { story } = await resolve({ template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman' });
  const segments = valid(narrate(story, 's'));
  const input = { fps: 30, totalFrames: story.totalFrames, gapSeconds: LINE_GAP_SECONDS, segments, revealFrame: revealFrameOf(story.guard) };
  const durations = Object.fromEntries(segments.map((s) => [s.id, s.speech.estimatedSeconds]));
  const ok = syncToAudio(input, durations);
  assert.deepEqual(ok.issues, []);
  ok.cues.forEach((c, i) => assert.ok(c.startSeconds >= segments[i].speech.notBeforeFrame / 30 - 0.001 && (i === 0 || c.startSeconds > ok.cues[i - 1].endSeconds)));
  assert.ok(syncToAudio(input, { ...durations, think: 4 }).issues.some((i) => i.level === 'error' && i.id === 'think'));
  assert.ok(syncToAudio(input, { ...durations, cta: NaN }).issues.some((i) => i.level === 'error' && i.id === 'cta'));
});
await test('subtitle model: sentences and words without invented timings', () => {
  assert.deepEqual(splitSentences('Who is it? Lock in! Dr. Gero waits.'), ['Who is it?', 'Lock in!', 'Dr. Gero waits.']);
  assert.deepEqual(splitSentences('Monkey D. Luffy! 23 places to 9.'), ['Monkey D. Luffy!', '23 places to 9.']);
  const track = subtitleTrack(valid(narrate(oneScene('One. Two three.', 4), 's')), null);
  assert.equal(track.status, 'awaiting-audio');
  assert.equal(track.audioDurationSeconds, null);
  const words = track.segments.flatMap((s) => s.sentences.flatMap((x) => x.words));
  assert.deepEqual(words.map((w) => w.text), ['One.', 'Two', 'three.']);
  assert.ok(words.every((w) => w.startMs === null && w.endMs === null));
});

section('cover prompt');
await test('complete and deterministic; guess hides the answer, versus the result', async () => {
  const prompt = (r: ResolvedVideo, id: string) => buildCoverPrompt({ renderId: id, story: r.story, cover: r.cover });
  const part = await resolve({ template: 'characterJourney', anime: 'dragonball', subject: 'goku', segment: 'part-02' });
  const p = prompt(part, 'character-journey:dragonball:goku:part-02@en');
  assert.equal(p, prompt(part, 'character-journey:dragonball:goku:part-02@en'));
  for (const re of [/part-02@en/, /Dragon Ball/, /Goku/, /part 2 of 6/, /Narrative period/, /Events to evoke/, /Setting:/, /Atmosphere:/, /V15/, /9:16/, /Do not hint at places/, /Original artwork only/]) assert.match(p, re);
  const guess = await resolve({ template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman' });
  const g = prompt(guess, 'guess-character:attackontitan:mikasa-ackerman@en').split(PROMPT_START)[1];
  assert.ok(!/mikasa|ackerman/i.test(g));
  for (const c of dataOf<GuessCharacterData>(guess).places) assert.ok(!g.includes(c.name), c.name);
  const v = prompt(await versus('naruto', 'naruto-uzumaki', 'onepiece', 'monkey-d-luffy'), 'v');
  assert.match(v, /exactly equal size/);
  assert.ok(!/\b(wins|winner)\b/i.test(v.split(PROMPT_START)[1]) && !/\d+ places/.test(v));
});

section('whole catalog');
await test('every producible content has a valid script with every hook and CTA of the banks', async () => {
  const worlds = await Promise.all(availableWorldSlugs().map(loadWorld));
  const failures: string[] = [];
  let scripts = 0;
  for (const template of TEMPLATE_LIST) {
    for (const world of worlds) {
      for (const c of template.scan(world, { worlds }).candidates) {
        const config = { ...template.configFor(world.world.slug, c.subject, 'en', c.segment?.segment), ...(c.request ?? {}) } as SocialVideoConfig;
        const base = await template.resolve(config);
        const { social, segment } = base;
        const role: HookRole = !segment ? 'single' : segment.partNumber === 1 ? 'first' : segment.partNumber === segment.partCount ? 'last' : 'continuation';
        const d = dataOf<{ places?: unknown[]; stats?: { journeyArcs: number } }>(base);
        const [a, b] = social.characterNames;
        const vars = {
          character: a, anime: social.animeTitles[0], places: String(social.places), arcs: String(d.stats?.journeyArcs ?? ''), count: String(d.places?.length ?? ''),
          part: String(segment?.partNumber ?? ''), total: String(segment?.partCount ?? ''), prev: String((segment?.partNumber ?? 1) - 1), characterA: a, characterB: b,
        };
        const ctas = ctaOptions({ contentType: social.contentType, nextPart: segment && segment.partNumber < segment.partCount ? segment.partNumber + 1 : null, vars });
        const hooks = hookOptions(social.contentType, role, vars, []);
        for (let i = 0; i < Math.max(hooks.length, ctas.length); i++) {
          const r = await template.resolve({ ...config, hook: hooks[i % hooks.length].hook, cta: ctas[i % ctas.length].cta } as SocialVideoConfig);
          const n = narrate(r.story, `${template.id}:${world.world.slug}:${c.subject}:${i}`);
          scripts++;
          if (n.status !== 'valid') failures.push(`${template.id} ${world.world.slug} ${c.subject}: ${n.issues.map((x) => `${x.sceneId} ${x.message}`).join('; ')}`);
          else {
            const last = n.segments[n.segments.length - 1];
            if (last.speech.estimatedStartFrame + last.speech.estimatedSeconds * 30 > r.story.totalFrames) failures.push(`${c.subject}: longer than the video`);
            if (n.segments.some((s) => /\{|\}|undefined|null|NaN/.test(s.tts))) failures.push(`${c.subject}: ${spoken(n.segments)}`);
          }
        }
      }
    }
  }
  assert.ok(scripts > 1000);
  assert.deepEqual(failures.slice(0, 5), [], `${failures.length}/${scripts} scripts`);
});

section('wording on screen and in captions');
await test('a hook or a CTA the voice has no time for is never offered', () => {
  const fact = HOOK_BANK.find((h) => h.id === 'cj-fact-1')!;
  const vars = { character: 'Rimuru Tempest', places: '13' };
  assert.equal(fillHook(fact, { ...vars, anime: 'That Time I Got Reincarnated as a Slime' }), null);
  assert.match(fillHook(fact, { ...vars, anime: 'Fullmetal Alchemist' })!, /13 places across Fullmetal Alchemist/);
  const ctas = (characterA: string, characterB: string) => ctaOptions({ contentType: 'character-versus', nextPart: null, vars: { characterA, characterB } }).map((c) => c.ctaType);
  assert.ok(ctas('Naruto Uzumaki', 'Edward Elric').includes('comment-pick-side'));
  assert.deepEqual(ctas('Yasutora "Chad" Sado', 'Yuuki Kagurazaka'), ['comment-next-matchup', 'follow-for-more']);
});
await test('one arc is singular on screen and in the hook; a versus caption never promises a winner', () => {
  assert.equal(countArcs(1, VIDEO_COPY.en), '1 story arc');
  assert.equal(countArcs(3, VIDEO_COPY.en), '3 story arcs');
  assert.equal(countArcs(1, VIDEO_COPY.it), '1 arco narrativo');
  const hook = HOOK_BANK.find((h) => h.text.includes('story arcs'))!;
  const vars = { character: 'Choso', anime: 'Jujutsu Kaisen', places: '4', count: '4' };
  assert.match(fillHook(hook, { ...vars, arcs: '1' })!, /\b1 story arc\b(?!s)/);
  assert.match(fillHook(hook, { ...vars, arcs: '11' })!, /11 story arcs/);
  const metadata = buildPlatformMetadata({ contentType: 'character-versus', animes: ['naruto', 'bleach'], animeTitles: ['Naruto', 'Bleach'], characterNames: ['A', 'B'], part: null, partCount: null, places: null, pageUrl: 'https://animapverse.com/en', spoilerFree: false }, 'Who travelled more?', null);
  assert.ok(!/winner/i.test(JSON.stringify(metadata)));
});
