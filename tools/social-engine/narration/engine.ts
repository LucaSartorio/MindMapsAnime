import { fillTemplate } from '../config/copy';
import { createRng, type Rng } from '../growth/rng';
import { narrationBank } from './bank';
import { estimateSeconds, tidy, toSpeech, unpronounceable } from './speech';
import type { Narration, NarrationIssue, NarrationSegment, StoryPlan, StoryScene } from './types';
import { validateNarration } from './validate';
import { NARRATION_ENGINE_VERSION } from './version';

/**
 * Story → narration. Pure and deterministic: the seed is the content identity + the engine version,
 * so a re-run writes the same words and two videos rarely share the same phrasing.
 *
 * It walks the scenes in order with a cursor (when the previous line is over, by estimate): a line
 * starts with its scene, or right after a longer previous line; a line that doesn't fit is replaced
 * by a shorter one, never sped up or cut. A long hook may continue on the next scene, nothing may
 * cross a reveal. Anything untellable → `unavailable` with the reasons, never a doubtful script.
 */
/** Breath between two lines. */
export const LINE_GAP_SECONDS = 0.15;
/** The voice follows the picture: it starts just after the scene does. */
const LEAD_SECONDS: Partial<Record<StoryScene['type'], number>> = { hook: 0.2, reveal: 0.3, think: 0.25 };
const DEFAULT_LEAD_SECONDS = 0.1;

export const notBeforeFrame = (scene: StoryScene, fps: number): number => scene.window.start + Math.round((LEAD_SECONDS[scene.type] ?? DEFAULT_LEAD_SECONDS) * fps);

type Candidate = { text: string; tts: string; seconds: number; line: string | null };

function shuffled<T>(items: T[], rng: Rng): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function narrate(story: StoryPlan, seed: string): Narration {
  const language = story.locale;
  const bank = narrationBank(language);
  const unavailable = (issues: NarrationIssue[]): Narration => ({ status: 'unavailable', language, segments: [], silent: [], issues });
  if (!bank) return unavailable([{ code: 'unsupported-language', sceneId: null, message: `no narration bank for "${language}"` }]);

  const rng = createRng(`${seed}|narration-v${NARRATION_ENGINE_VERSION}`);
  const { fps } = story;
  const gap = Math.round(LINE_GAP_SECONDS * fps);
  const used = new Map<string, number>();
  const candidate = (raw: string, line: string | null): Candidate => {
    const tts = toSpeech(raw, language);
    return { text: tidy(raw), tts, seconds: estimateSeconds(tts, language), line };
  };
  const candidates = (scene: StoryScene): Candidate[] => {
    if (scene.line.kind === 'verbatim') return [candidate(scene.line.text, null)];
    const out: Candidate[] = [];
    for (const key of scene.line.banks) {
      const lines = bank[key];
      if (!lines) throw new Error(`Unknown narration bank "${key}" (scene ${scene.id})`);
      // Least used first (seeded order among equals): no repetition until a bank is exhausted.
      const order = shuffled(lines.map((_, i) => `${key}#${i + 1}`), rng).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0));
      for (const id of order) {
        const text = fillTemplate(lines[Number(id.split('#')[1]) - 1], scene.line.vars);
        if (!/\{\w+\}/.test(text)) out.push(candidate(text, id));
      }
    }
    return out;
  };

  const segments: NarrationSegment[] = [];
  const silent: string[] = [];
  const issues: NarrationIssue[] = [];
  let cursor = 0;
  for (const [index, scene] of story.scenes.entries()) {
    // Hook and CTA are not ours to shorten: the line before the CTA leaves it all the time it needs.
    const next = story.scenes[index + 1];
    const reserved = next?.line.kind === 'verbatim' ? next.speechLimit - Math.ceil(candidate(next.line.text, null).seconds * fps) - gap : Infinity;
    // A long CTA starts a little before its scene instead of being cut.
    let notBefore = notBeforeFrame(scene, fps);
    if (scene.line.kind === 'verbatim') {
      const latestStart = scene.speechLimit - Math.ceil(candidate(scene.line.text, null).seconds * fps);
      notBefore = Math.max(scene.speechFloor, Math.min(notBefore, latestStart));
    }
    const start = Math.max(notBefore, cursor);
    let end = Math.min(scene.speechEnd, reserved);
    let budget = Math.max(0, (end - start) / fps);
    const options = candidates(scene).filter((c) => c.tts);
    const tellable = options.filter((c) => !unpronounceable(c.tts).length);
    let picked = tellable.find((c) => c.seconds <= budget);
    if (!picked && scene.required && Math.min(scene.speechLimit, reserved) > end) {
      end = Math.min(scene.speechLimit, reserved);
      budget = Math.max(0, (end - start) / fps);
      picked = [...tellable].sort((x, y) => x.seconds - y.seconds).find((c) => c.seconds <= budget);
    }
    if (!picked) {
      if (!scene.required) silent.push(scene.id);
      else if (tellable.length) {
        const shortest = tellable.reduce((x, y) => (y.seconds < x.seconds ? y : x));
        issues.push({ code: 'does-not-fit', sceneId: scene.id, message: `"${shortest.tts}" needs ~${shortest.seconds}s, ${budget.toFixed(2)}s available` });
      } else if (options.length) issues.push({ code: 'unpronounceable', sceneId: scene.id, message: `"${options[0].tts}" has text a voice can't read: ${unpronounceable(options[0].tts).join(' ')}` });
      else issues.push({ code: 'empty', sceneId: scene.id, message: 'nothing to say' });
      continue;
    }
    if (picked.line) used.set(picked.line, (used.get(picked.line) ?? 0) + 1);
    segments.push({
      id: scene.id,
      order: segments.length + 1,
      type: scene.type,
      text: picked.text,
      tts: picked.tts,
      window: { ...scene.window },
      speech: {
        notBeforeFrame: notBefore,
        latestEndFrame: end,
        budgetSeconds: Math.round(budget * 100) / 100,
        estimatedSeconds: picked.seconds,
        estimatedStartFrame: start,
        pauseAfterSeconds: 0,
      },
      entities: scene.entities,
      provenance: { text: scene.line.kind === 'verbatim' ? scene.line.source : 'bank', line: picked.line, sources: scene.sources },
    });
    cursor = start + Math.ceil(picked.seconds * fps) + gap;
  }
  segments.forEach((s, i) => {
    const end = s.speech.estimatedStartFrame / fps + s.speech.estimatedSeconds;
    const next = segments[i + 1]?.speech.estimatedStartFrame ?? story.totalFrames;
    s.speech.pauseAfterSeconds = Math.max(0, Math.round((next / fps - end) * 100) / 100);
  });
  if (!issues.length) issues.push(...validateNarration(story, segments));
  return issues.length ? unavailable(issues) : { status: 'valid', language, segments, silent, issues: [] };
}
