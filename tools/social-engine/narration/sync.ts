import type { FrameSpan, NarrationSegment, StoryGuard } from './types';

/**
 * Real audio → real timing. The script only carries estimates; once every line has been synthesized
 * its measured duration decides where it plays: `start = max(notBefore, previous end + gap)`.
 * No line is ever sped up or cut: what doesn't fit is reported and the narration is not used.
 */
export type AudioCue = { id: string; startSeconds: number; endSeconds: number };
export type AudioSyncIssue = { level: 'error' | 'warning'; id: string; message: string };
export type AudioSync = { cues: AudioCue[]; issues: AudioSyncIssue[] };
export type SyncInput = {
  fps: number;
  totalFrames: number;
  gapSeconds: number;
  segments: (Pick<NarrationSegment, 'id'> & { window: FrameSpan; speech: Pick<NarrationSegment['speech'], 'notBeforeFrame' | 'latestEndFrame'> })[];
  revealFrame: number | null;
};

const round = (n: number) => Math.round(n * 1000) / 1000;

export function syncToAudio(input: SyncInput, durations: Record<string, number>): AudioSync {
  const { fps } = input;
  const cues: AudioCue[] = [];
  const issues: AudioSyncIssue[] = [];
  let free = 0;
  for (const s of input.segments) {
    const seconds = durations[s.id];
    if (!Number.isFinite(seconds) || seconds <= 0) {
      issues.push({ level: 'error', id: s.id, message: 'no audio for this line' });
      continue;
    }
    const start = Math.max(s.speech.notBeforeFrame / fps, free);
    const end = start + seconds;
    cues.push({ id: s.id, startSeconds: round(start), endSeconds: round(end) });
    free = end + input.gapSeconds;
    const reveal = input.revealFrame === null ? null : input.revealFrame / fps;
    if (reveal !== null && s.window.start / fps < reveal && end > reveal) issues.push({ level: 'error', id: s.id, message: 'runs into the reveal' });
    else if (end > input.totalFrames / fps) issues.push({ level: 'error', id: s.id, message: 'ends after the video' });
    else if (end > s.speech.latestEndFrame / fps + 0.05) issues.push({ level: 'warning', id: s.id, message: `ends ${round(end - s.speech.latestEndFrame / fps)}s late` });
  }
  return { cues, issues };
}

export const revealFrameOf = (guard: StoryGuard | null): number | null => guard?.untilFrame ?? null;
