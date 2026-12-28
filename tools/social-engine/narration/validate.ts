import { unpronounceable } from './speech';
import type { NarrationIssue, NarrationSegment, StoryGuard, StoryPlan } from './types';

/** Checks of a finished narration, independent of how it was written (also run on every fixture by the tests). */

// "won't" is not "won"; every other apostrophe splits, so "Mikasa's" still contains "Mikasa".
const words = (s: string) => ` ${s.toLowerCase().replace(/n['’]t\b/g, 'nt').normalize('NFD').replace(/\p{M}/gu, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;

/** First forbidden word heard in a text, or null. */
export function guardHit(text: string, guard: StoryGuard): string | null {
  let t = words(text);
  for (const a of guard.allowed) if (a.trim()) t = t.split(words(a)).join('  ');
  return guard.forbidden.find((f) => words(f).trim() && t.includes(words(f))) ?? null;
}

export function validateNarration(story: StoryPlan, segments: NarrationSegment[]): NarrationIssue[] {
  const issues: NarrationIssue[] = [];
  const add = (code: NarrationIssue['code'], sceneId: string | null, message: string) => issues.push({ code, sceneId, message });
  if (!segments.length) add('empty', null, 'the script has no lines');
  const order = new Map(story.scenes.map((s, i) => [s.id, i]));
  const floors = new Map(story.scenes.map((s) => [s.id, s.speechFloor]));
  let previous: NarrationSegment | null = null;
  for (const s of segments) {
    const { speech } = s;
    const start = speech.estimatedStartFrame;
    const end = start + speech.estimatedSeconds * story.fps;
    if (!s.tts.trim()) add('empty', s.id, 'empty line');
    const bad = unpronounceable(s.tts);
    if (bad.length) add('unpronounceable', s.id, `text a voice can't read: ${bad.join(' ')}`);
    if (!order.has(s.id) || (previous && order.get(s.id)! <= order.get(previous.id)!)) add('out-of-order', s.id, 'line out of the scene order');
    if (start < (floors.get(s.id) ?? s.window.start) || start >= s.window.end) add('does-not-fit', s.id, 'the line would start outside its scene');
    if (end > speech.latestEndFrame + 1 || speech.latestEndFrame > story.totalFrames) add('does-not-fit', s.id, 'the line would end too late');
    if (previous && start < previous.speech.estimatedStartFrame + previous.speech.estimatedSeconds * story.fps) add('overlap', s.id, `overlaps "${previous.id}"`);
    if (story.guard && s.window.start < story.guard.untilFrame) {
      const hit = guardHit(s.text, story.guard);
      if (hit) add('early-reveal', s.id, `"${hit}" gives the ${story.guard.reason} away before the reveal`);
      if (speech.latestEndFrame > story.guard.untilFrame) add('early-reveal', s.id, 'the line may run into the reveal');
    }
    previous = s;
  }
  return issues;
}
