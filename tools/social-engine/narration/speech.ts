import type { VideoLocale } from '../config/types';

/**
 * From written to spoken text, and how long a voice needs for it. The estimate is deliberately on
 * the slow side: calibrated on the approved voice (Kokoro ONNX, `am_fenrir`, speed 1) with ~100
 * real lines, then rounded up. It only decides which line fits a scene; it is never published as a
 * word or sentence timestamp.
 */
type SpeechProfile = {
  /** [pattern, replacement] applied in order to the text sent to the voice. */
  spoken: [RegExp, string][];
  seconds: { base: number; syllable: number; word: number; pause: number };
  syllables(word: string): number;
};

const NUMBER_SYLLABLES = [2, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 3, 1, 2, 2, 2, 2, 3, 2, 2];
function numberSyllables(digits: string): number {
  const n = Number(digits);
  if (n < 20) return NUMBER_SYLLABLES[n];
  if (n < 100) return (n >= 70 && n < 80 ? 3 : 2) + (n % 10 ? NUMBER_SYLLABLES[n % 10] : 0);
  return digits.length * 3;
}

const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');

const PROFILES: Partial<Record<VideoLocale, SpeechProfile>> = {
  en: {
    spoken: [
      [/\bhunter x hunter\b/gi, 'Hunter Hunter'],
      [/\bvs\b\.?/gi, 'versus'],
      [/\bNo\. ?(?=\d)/g, 'Number '],
      [/#\s?(?=\d)/g, 'number '],
      [/(\d)\s?%/g, '$1 percent'],
      [/\s*\+\s*/g, ' plus '],
      [/\s*&\s*/g, ' and '],
      [/\s*×\s*/g, ' and '],
      [/\s*→\s*/g, ' to '],
      [/\s*\/\s*/g, ' or '],
      [/\s+[—–]\s+/g, ', '],
      [/(\d)[–—](\d)/g, '$1 to $2'],
      [/[–—]/g, '-'],
    ],
    seconds: { base: 0.2, syllable: 0.16, word: 0.1, pause: 0.18 },
    syllables(word) {
      // "BG9", "SSS": letters are read one by one.
      const spelled = plain(word).replace(/[^A-Za-z0-9]/g, '');
      if (/^(?=.*[A-Z])(?:[A-Z]{2,}\d*|[A-Z]+\d+)$/.test(spelled) && !/[AEIOUY]/.test(spelled)) return spelled.length * 1.5;
      const w = plain(word.toLowerCase()).replace(/[^a-z0-9]/g, '');
      if (!w) return 0;
      const number = /^(\d+)(?:st|nd|rd|th|s)?$/.exec(w);
      if (number) return numberSyllables(number[1]);
      const groups = w.match(/[aeiouy]+/g)?.length ?? 0;
      // Final silent e, except in names: "Konohagakure" ends with a sounded one.
      return Math.max(1, /^[a-z]/.test(word) && /[^aeiouyl]e$/.test(w) && groups > 1 ? groups - 1 : groups);
    },
  },
};

export const narrationLanguages = (): VideoLocale[] => Object.keys(PROFILES) as VideoLocale[];

/** Readable text without what nobody says aloud: parentheses, emoji, quotes, middle dots, doubled punctuation. */
export function tidy(text: string): string {
  const withoutParens = text.replace(/\s*\([^)]*\)/g, '');
  return (withoutParens.trim() ? withoutParens : text.replace(/[()]/g, ''))
    .normalize('NFC')
    .replace(/[\p{Extended_Pictographic}\u200d\ufe0f]/gu, '')
    .replace(/[’‘ʼ]/g, "'")
    .replace(/["“”«»]/g, '')
    .replace(/…/g, '...')
    .replace(/\s+·\s+/g, ', ')
    .replace(/\.{4,}/g, '...')
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([!?])\.(?!\.)/g, '$1')
    .replace(/([,;:])\.(?!\.)/g, '.')
    .replace(/(^|[^.])\.\.(?!\.)/g, '$1.')
    .trim();
}

export function toSpeech(text: string, language: VideoLocale): string {
  const profile = PROFILES[language];
  if (!profile) return tidy(text);
  return tidy(profile.spoken.reduce((t, [from, to]) => t.replace(from, to), text));
}

/** Characters a Latin-script voice can't read (CJK, symbols…). Empty = pronounceable. */
export function unpronounceable(tts: string): string[] {
  const bad = tts.match(/[^\p{Script=Latin}\p{M}\d\s'.,;:!?-]/gu) ?? [];
  if (bad.length) return [...new Set(bad)];
  return /[\p{L}\d]/u.test(tts) ? [] : ['(no words)'];
}

export function estimateSeconds(tts: string, language: VideoLocale): number {
  const profile = PROFILES[language] ?? PROFILES.en!;
  const words = tts.split(/\s+/).filter(Boolean);
  const syllables = words.flatMap((w) => w.split('-')).reduce((n, w) => n + profile.syllables(w), 0);
  const pauses = tts.match(/[,;:.!?]+(?=\s)/g)?.length ?? 0;
  const s = profile.seconds;
  return Math.round((s.base + s.syllable * syllables + s.word * words.length + s.pause * pauses) * 100) / 100;
}
