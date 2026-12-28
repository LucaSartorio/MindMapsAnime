/**
 * Which phonemes, and so which part of the audio, belong to which word of the script.
 *
 * Kokoro builds the audio from a number of 25 ms frames per phoneme; the worker returns those same
 * numbers, so phoneme times are MEASURED, not guessed. What is left is bookkeeping between three forms
 * of a line: the written `text`, the `tts` words ("vs" → "versus", "#3" → "number 3") and the phonemes
 * (espeak joins and splits words: "of the" → "ʌvðə", "32" → "θˈɜːɾi tˈuː").
 * Pure functions: nothing here divides a duration by a number of words.
 */
export class AlignmentError extends Error {}

export type Span = { start: number; end: number };

const STRESS = /[ˈˌ]/;
const LENGTH = /[ːˑ]/;
const isSound = (p: string) => /\p{L}/u.test(p) && !STRESS.test(p) && !LENGTH.test(p);

/** Cost of a word boundary where the phonemes have neither a space nor a mark. */
const JOINED = 0.6;
/** Share of a line's sounds that may differ from the words read one by one (weak forms, flaps…). */
const MAX_LINE_COST = 0.34;

/** Edit distance between `word` and every prefix of `line[from..]` up to `max` sounds. */
function prefixCosts(word: string[], line: string[], from: number, max: number): number[] {
  let row = word.map((_, i) => i + 1);
  const costs = [word.length];
  for (let n = 1; n <= max; n++) {
    const p = line[from + n - 1];
    let diagonal = n - 1;
    let left = n;
    const next: number[] = [];
    for (let i = 0; i < word.length; i++) {
      left = Math.min(left + 1, row[i] + 1, diagonal + (word[i] === p ? 0 : 1));
      diagonal = row[i];
      next.push(left);
    }
    row = next;
    costs.push(row[word.length - 1]);
  }
  return costs;
}

/**
 * Splits the phonemes of a whole line among its words, given how each word sounds on its own.
 * Returns one span of phoneme indices per word (stress and length marks included, spaces and punctuation not).
 */
export function wordSpans(line: string, words: string[]): Span[] {
  const phones = [...line];
  const sounds = phones.flatMap((p, i) => (isSound(p) ? [i] : []));
  const heard = sounds.map((i) => phones[i]);
  const parts = words.map((w) => [...w].filter(isSound));
  const silent = parts.findIndex((p) => !p.length);
  if (silent >= 0) throw new AlignmentError(`word ${silent + 1} has no sound`);
  if (heard.length < words.length) throw new AlignmentError(`${words.length} words but ${heard.length} sounds`);
  // free[j]: a space or a mark separates sound j-1 from sound j.
  const free = heard.map((_, j) => j === 0 || phones.slice(sounds[j - 1] + 1, sounds[j]).some((p) => !STRESS.test(p) && !LENGTH.test(p)));
  free.push(true);

  let best: number[] = [0, ...heard.map(() => Infinity)];
  const from: number[][] = [];
  parts.forEach((part) => {
    const next = best.map(() => Infinity);
    const came = best.map(() => -1);
    for (let k = 0; k < heard.length; k++) {
      if (best[k] === Infinity) continue;
      const max = Math.min(heard.length - k, part.length * 2 + 4);
      const costs = prefixCosts(part, heard, k, max);
      for (let n = 1; n <= max; n++) {
        const cost = best[k] + costs[n] + (free[k + n] ? 0 : JOINED);
        if (cost < next[k + n]) {
          next[k + n] = cost;
          came[k + n] = k;
        }
      }
    }
    best = next;
    from.push(came);
  });
  const total = best[heard.length];
  if (!(total / heard.length <= MAX_LINE_COST)) throw new AlignmentError(`the phonemes do not match the words (difference ${total === Infinity ? '∞' : (total / heard.length).toFixed(2)})`);

  const spans: Span[] = [];
  for (let w = words.length - 1, end = heard.length; w >= 0; w--) {
    const start = from[w][end];
    let a = sounds[start];
    let b = sounds[end - 1] + 1;
    while (a > 0 && STRESS.test(phones[a - 1])) a--;
    while (b < phones.length && LENGTH.test(phones[b])) b++;
    spans.unshift({ start: a, end: b });
    end = start;
  }
  return spans;
}

/** A unit shown and highlighted together: written words ↔ the spoken words that say them. */
export type WordUnit = { text: string; spoken: Span };

const key = (w: string) => w.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Pairs the written words with the spoken ones. Equal words are anchors (longest common subsequence);
 * between two anchors, the same number of words on both sides is paired one by one, anything else is one unit.
 * A written word nobody says ("x" in "Hunter x Hunter") is shown with the word before it.
 */
export function wordUnits(text: string, tts: string): WordUnit[] {
  const written = text.split(/\s+/).filter(Boolean);
  const spoken = tts.split(/\s+/).filter(Boolean);
  const a = written.map(key);
  const b = spoken.map(key);
  if (!b.some(Boolean)) throw new AlignmentError('nothing to say');
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--) lcs[i][j] = a[i] && a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1]);

  const units: { words: string[]; spoken: Span }[] = [];
  const gap = (w: Span, s: Span) => {
    const words = written.slice(w.start, w.end);
    if (!words.length && s.start === s.end) return;
    if (words.length === s.end - s.start) words.forEach((t, i) => units.push({ words: [t], spoken: { start: s.start + i, end: s.start + i + 1 } }));
    else units.push({ words, spoken: s });
  };
  let i = 0;
  let j = 0;
  let gi = 0;
  let gj = 0;
  while (i < a.length && j < b.length) {
    if (a[i] && a[i] === b[j]) {
      gap({ start: gi, end: i }, { start: gj, end: j });
      units.push({ words: [written[i]], spoken: { start: j, end: j + 1 } });
      gi = ++i;
      gj = ++j;
    } else if (lcs[i + 1][j] >= lcs[i][j + 1]) i++;
    else j++;
  }
  gap({ start: gi, end: a.length }, { start: gj, end: b.length });

  // Units with one side missing join a neighbour: every written word is shown, every sound belongs to a word.
  const merged: typeof units = [];
  for (const u of units) {
    const last = merged[merged.length - 1];
    const incomplete = !u.words.length || u.spoken.start === u.spoken.end;
    if (last && (incomplete || !last.words.length || last.spoken.start === last.spoken.end)) {
      last.words.push(...u.words);
      last.spoken = { start: last.spoken.start, end: Math.max(last.spoken.end, u.spoken.end) };
    } else merged.push({ words: [...u.words], spoken: { ...u.spoken } });
  }
  return merged.map((u) => ({ text: u.words.join(' '), spoken: u.spoken }));
}
