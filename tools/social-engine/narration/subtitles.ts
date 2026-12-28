import { SAFE } from '../lib/theme';
import type { NarrationSegment, StoryGuard } from './types';

/**
 * Subtitle model (data only, phase 1). Text is split into sentences and words; every timing is null
 * until it is MEASURED on the final voice (docs/SOCIAL_NARRATION_CONTRACT.md): an estimate or a scene
 * window is never written here as if it were a word timestamp.
 */
export type SubtitleWord = { text: string; startMs: number | null; endMs: number | null };
export type SubtitleSentence = { text: string; startMs: number | null; endMs: number | null; words: SubtitleWord[] };
export type SubtitleTrack = {
  status: 'awaiting-audio' | 'aligned';
  /** Where the timings come from once aligned (`tts`, `forced-alignment`, `whisper-local`). */
  timingSource: string | null;
  audioDurationSeconds: number | null;
  layout: { maxLines: 2; safeArea: { top: number; bottom: number; side: number } };
  /** Texts of these segments must not be shown (not even as upcoming karaoke words) before the frame. */
  hiddenUntil: { segmentId: string; frame: number }[];
  segments: { id: string; sceneId: string; sentences: SubtitleSentence[] }[];
};

const ABBREVIATION = /\b(?:Mr|Mrs|Ms|Dr|St|No|vs|[A-Z])\.$/;

export function splitSentences(text: string): string[] {
  const out: string[] = [];
  for (const piece of text.split(/(?<=[.!?])\s+/)) {
    if (out.length && ABBREVIATION.test(out[out.length - 1])) out[out.length - 1] += ` ${piece}`;
    else out.push(piece);
  }
  return out.filter(Boolean);
}

export function subtitleTrack(segments: NarrationSegment[], guard: StoryGuard | null): SubtitleTrack {
  return {
    status: 'awaiting-audio',
    timingSource: null,
    audioDurationSeconds: null,
    layout: { maxLines: 2, safeArea: { ...SAFE } },
    hiddenUntil: guard ? segments.filter((s) => s.window.start >= guard.untilFrame).map((s) => ({ segmentId: s.id, frame: guard.untilFrame })) : [],
    segments: segments.map((s) => ({
      id: s.id,
      sceneId: s.id,
      sentences: splitSentences(s.text).map((text) => ({ text, startMs: null, endMs: null, words: text.split(/\s+/).map((w) => ({ text: w, startMs: null, endMs: null })) })),
    })),
  };
}
