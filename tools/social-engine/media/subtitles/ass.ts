import { VERTICAL_FORMAT } from '../../config/defaults';
import type { TimedWord } from './cues';
import type { FontMetrics } from './font';
import type { Placed } from './placement';
import { SUBTITLE_STYLE } from './style';

/** ASS file of the burned-in subtitles: a rounded panel per cue, and the text once per word with that word in gold. */
const cs = (seconds: number) => Math.round(seconds * 100);
function time(centis: number): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${Math.floor(centis / 360_000)}:${two(Math.floor(centis / 6000) % 60)}:${two(Math.floor(centis / 100) % 60)}.${two(centis % 100)}`;
}
/** `#rrggbb` → `&HAABBGGRR` (alpha: 0 = opaque). */
const colour = (hex: string, opacity = 1) =>
  `&H${Math.round((1 - opacity) * 255).toString(16).padStart(2, '0')}${hex.slice(5, 7)}${hex.slice(3, 5)}${hex.slice(1, 3)}`.toUpperCase();
/** Text can never open an override block or a line break of its own. */
export const escapeAss = (text: string): string => text.replace(/\\/g, '⧵').replace(/\{/g, '(').replace(/\}/g, ')').replace(/[\r\n]+/g, ' ');

function panelPath(w: number, h: number, r: number): string {
  const k = r * 0.4477; // distance of a circle's Bézier handle from the corner
  return `m ${r} 0 l ${w - r} 0 b ${w - k} 0 ${w} ${k} ${w} ${r} l ${w} ${h - r} b ${w} ${h - k} ${w - k} ${h} ${w - r} ${h} l ${r} ${h} b ${k} ${h} 0 ${h - k} 0 ${h - r} l 0 ${r} b 0 ${k} ${k} 0 ${r} 0`
    .split(' ')
    .map((t) => (/^[\d.]+$/.test(t) ? String(Math.round(Number(t))) : t))
    .join(' ');
}

/** Pieces of a cue in time: one per word, and one with no highlight for every real pause. */
export function highlightSpans(cue: Placed): { start: number; end: number; word: TimedWord | null }[] {
  const words = cue.lines.flat();
  const spans: { start: number; end: number; word: TimedWord | null }[] = [];
  let at = cs(cue.start);
  const push = (until: number, word: TimedWord | null) => {
    if (until > at) spans.push({ start: at, end: until, word });
    at = Math.max(at, until);
  };
  words.forEach((word, i) => {
    push(cs(word.start), null);
    const next = words[i + 1]?.start;
    push(cs(next !== undefined && next - word.end < SUBTITLE_STYLE.bridge ? next : word.end), word);
  });
  push(cs(cue.end), null);
  return spans;
}

export function buildAss(cues: Placed[], font: FontMetrics): string {
  const { width, height } = VERTICAL_FORMAT;
  const { colors, panel, outline, fade } = SUBTITLE_STYLE;
  const x = width / 2;
  const fadeMs = Math.round(fade * 1000);
  const events: string[] = [];
  for (const cue of cues) {
    const [start, end] = [cs(cue.start), cs(cue.end)];
    if (end <= start) throw new Error(`subtitle of ${cue.segmentId} has no duration`);
    const w = Math.round(cue.width) + panel.paddingX * 2;
    events.push(`Dialogue: 0,${time(start)},${time(end)},Panel,,0,0,0,,{\\an7\\pos(${Math.round(x - w / 2)},${Math.round(cue.y - cue.height / 2)})\\fad(${fadeMs},${fadeMs})\\p1}${panelPath(w, cue.height, panel.radius)}`);
    const spans = highlightSpans(cue);
    spans.forEach((span, i) => {
      const text = cue.lines
        .map((line) => line.map((word) => (word === span.word ? `{\\c${colour(colors.current)}&}${escapeAss(word.text)}{\\c${colour(colors.text)}&}` : escapeAss(word.text))).join(' '))
        .join('\\N');
      const fades = `\\fad(${i === 0 ? fadeMs : 0},${i === spans.length - 1 ? fadeMs : 0})`;
      events.push(`Dialogue: 1,${time(span.start)},${time(span.end)},Text,,0,0,0,,{\\an5\\pos(${x},${Math.round(cue.y)})${fades}}${text}`);
    });
  }
  const size = Math.round(font.assSize(SUBTITLE_STYLE.font.size) * 100) / 100;
  const style = (name: string, primary: string, line: number) =>
    `Style: ${name},${SUBTITLE_STYLE.font.family},${size},${primary},${primary},${colour(colors.outline)},${colour(colors.outline)},-1,0,0,0,100,100,0,0,1,${line},0,5,0,0,0,1`;
  return `${[
    '[Script Info]',
    'ScriptType: v4.00+',
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    'WrapStyle: 2',
    'ScaledBorderAndShadow: yes',
    'YCbCr Matrix: None',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    style('Panel', colour(colors.panel, panel.opacity), 0),
    style('Text', colour(colors.text), outline),
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...events,
  ].join('\n')}\n`;
}
