import type { FontMetrics } from './font';
import { SUBTITLE_STYLE } from './style';

/** A word (or words said as one) with its measured time on the voice track, in seconds. */
export type TimedWord = { text: string; start: number; end: number };
export type TimedSentence = { text: string; words: TimedWord[] };
export type TimedSegment = { id: string; sentences: TimedSentence[] };

/** One panel of subtitles: up to two lines, on screen from `start` to `end`. */
export type Cue = { segmentId: string; start: number; end: number; lines: TimedWord[][]; width: number };

const lineText = (words: TimedWord[]) => words.map((w) => w.text).join(' ');

/** Best way to put `words` on at most two lines (even lines, the first one not much shorter); null = too long. */
function layout(words: TimedWord[], font: FontMetrics): { lines: TimedWord[][]; width: number } | null {
  const { font: f, maxTextWidth } = SUBTITLE_STYLE;
  const width = (w: TimedWord[]) => font.width(lineText(w), f.size);
  const one = width(words);
  if (one <= maxTextWidth) return { lines: [words], width: one };
  let best: { lines: TimedWord[][]; width: number } | null = null;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i), words.slice(i)];
    const wide = Math.max(...lines.map(width));
    if (wide <= maxTextWidth && (!best || wide < best.width)) best = { lines, width: wide };
  }
  return best;
}

/** Splits a sentence into panels: as few as possible, breaking after a comma or colon and never leaving one word alone. */
function panels(words: TimedWord[], font: FontMetrics): { lines: TimedWord[][]; width: number }[] {
  const best: { cost: number; from: number; panel: { lines: TimedWord[][]; width: number } }[] = [];
  const costAt = (i: number) => (i === 0 ? 0 : best[i]?.cost ?? Infinity);
  for (let end = 1; end <= words.length; end++) {
    for (let from = 0; from < end; from++) {
      if (costAt(from) === Infinity) continue;
      const panel = layout(words.slice(from, end), font);
      if (!panel) continue;
      const breaksWell = end === words.length || /[,;:—–]$/.test(words[end - 1].text);
      const cost = costAt(from) + 10 + (breaksWell ? 0 : 3) + (end - from === 1 && words.length > 1 ? 6 : 0) + panel.width / SUBTITLE_STYLE.maxTextWidth;
      if (!best[end] || cost < best[end].cost) best[end] = { cost, from, panel };
    }
  }
  if (!best[words.length]) throw new Error(`a word is wider than the subtitles: "${lineText(words)}"`);
  const out: { lines: TimedWord[][]; width: number }[] = [];
  for (let at = words.length; at > 0; at = best[at].from) out.unshift(best[at].panel);
  return out;
}

/** Short sentences of the same line share a panel when they fit ("Part 2 of 6. The Cell arc."). */
function groups(segment: TimedSegment, font: FontMetrics): TimedWord[][] {
  const out: TimedWord[][] = [];
  for (const { words } of segment.sentences) {
    const last = out[out.length - 1];
    const joined = last && [...last, ...words];
    if (joined && layout(joined, font) && words[0].start - last[last.length - 1].end < 0.6) out[out.length - 1] = joined;
    else out.push(words);
  }
  return out;
}

export function buildCues(segments: TimedSegment[], font: FontMetrics, videoSeconds: number): Cue[] {
  const cues: Cue[] = [];
  for (const segment of segments)
    for (const words of groups(segment, font))
      for (const panel of panels(words, font)) {
        const said = panel.lines.flat();
        cues.push({ segmentId: segment.id, start: said[0].start, end: said[said.length - 1].end + SUBTITLE_STYLE.hold, ...panel });
      }
  cues.forEach((cue, i) => (cue.end = Math.min(cue.end, cues[i + 1]?.start ?? videoSeconds)));
  return cues;
}
