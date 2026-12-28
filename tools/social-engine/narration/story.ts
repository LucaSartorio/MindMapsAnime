import type { FrameSpan, StoryEntity, StoryEntityKind, StoryLine, StoryScene, StorySceneType } from './types';

/** Small builders shared by the templates' `story.ts` (pure, no data access). */
export const verbatim = (source: 'hook' | 'cta', text: string): StoryLine => ({ kind: 'verbatim', source, text });
export const fromBank = (banks: (string | false | null | undefined)[], vars: Record<string, string> = {}): StoryLine => ({
  kind: 'bank',
  banks: banks.filter((b): b is string => Boolean(b)),
  vars,
});
export const entity = (kind: StoryEntityKind, id: string, name: string): StoryEntity => ({ kind, id, name });
export const pad = (n: number): string => String(n).padStart(2, '0');
/** "1 story arc" / "3 story arcs" (narration bank vocabulary, English). */
export const counted = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

export function scene(
  id: string,
  type: StorySceneType,
  window: FrameSpan,
  line: StoryLine,
  opts: { speechFloor?: number; speechEnd?: number; speechLimit?: number; required?: boolean; entities?: StoryEntity[]; sources?: string[] } = {},
): StoryScene {
  const speechEnd = opts.speechEnd ?? window.end;
  return {
    id,
    type,
    window: { start: window.start, end: window.end },
    speechFloor: Math.min(window.start, opts.speechFloor ?? window.start),
    speechEnd,
    speechLimit: Math.max(speechEnd, opts.speechLimit ?? speechEnd),
    line,
    required: opts.required ?? true,
    entities: opts.entities ?? [],
    sources: opts.sources ?? [],
  };
}

/** Lowercase, accent-free words of a text (to compare titles and names). */
export const wordsOf = (s: string): string[] =>
  s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Every word of `part` also appears in `whole`. */
export const wordsWithin = (part: string, whole: string): boolean => {
  const set = new Set(wordsOf(whole));
  const words = wordsOf(part);
  return words.length > 0 && words.every((w) => set.has(w));
};
