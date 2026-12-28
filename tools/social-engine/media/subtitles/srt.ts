import type { Cue } from './cues';

function stamp(seconds: number): string {
  const ms = Math.round(seconds * 1000);
  const pad = (n: number, size = 2) => String(n).padStart(size, '0');
  return `${pad(Math.floor(ms / 3_600_000))}:${pad(Math.floor(ms / 60_000) % 60)}:${pad(Math.floor(ms / 1000) % 60)},${pad(ms % 1000, 3)}`;
}

/** Same panels, line breaks and times as the burned-in subtitles. */
export const buildSrt = (cues: Cue[]): string =>
  `${cues.map((c, i) => `${i + 1}\n${stamp(c.start)} --> ${stamp(c.end)}\n${c.lines.map((l) => l.map((w) => w.text).join(' ')).join('\n')}`).join('\n\n')}\n`;

export type SrtCue = { start: number; end: number; text: string };
export function parseSrt(srt: string): SrtCue[] {
  const seconds = (s: string) => {
    const [, h, m, sec, ms] = /^(\d+):(\d\d):(\d\d),(\d{3})$/.exec(s.trim()) ?? [];
    if (h === undefined) throw new Error(`bad SRT time "${s}"`);
    return Number(h) * 3600 + Number(m) * 60 + Number(sec) + Number(ms) / 1000;
  };
  return srt.trim().split(/\n\n+/).map((block) => {
    const [, times = '', ...text] = block.split('\n');
    const [start, end] = times.split(' --> ');
    return { start: seconds(start), end: seconds(end ?? ''), text: text.join(' ') };
  });
}
