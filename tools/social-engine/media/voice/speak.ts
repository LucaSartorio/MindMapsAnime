import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { NarrationSegment } from '../../narration/types';
import { isRegularFile, readJsonFile, safeJoin, writeJsonAtomic } from '../../pipeline/fs';
import { sha256 } from '../../pipeline/storyOutputs';
import { levels, readWav, type Levels } from '../audio';
import { MODEL, PYTHON_PACKAGES, VERSIONS, VOICE } from '../config';
import { fileSha256, produceFile } from '../files';
import { AlignmentError, wordSpans, wordUnits, type Span } from './align';
import { applyPronunciation, PRONUNCIATION_VERSION } from './pronunciation';
import type { Synthesizer } from './worker';

/** A word (or words said as one) of the written line, seconds from the start of its audio. */
export type LineWord = { text: string; start: number; end: number };
export type SpokenSegment = {
  id: string;
  /** File in the run's folder. */
  file: string;
  sha256: string;
  seconds: number;
  sampleRate: number;
  phonemes: string;
  /** null = the words can't be told apart in the audio (`alignmentIssue`): the voice is fine, karaoke is not. */
  words: LineWord[] | null;
  alignmentIssue: string | null;
  levels: Levels;
  /** Time spent on the synthesis; null = taken from the cache. */
  synthesisSeconds: number | null;
};
type CacheEntry = { key: string; tts: string; phonemes: string; spans: Span[] | null; alignmentIssue: string | null; edges: number[]; samples: number; sampleRate: number; sha256: string; seconds: number };

export class VoiceError extends Error {}

/** Everything the sound of a line depends on, and nothing else: editing one line re-synthesizes only that one. */
export const segmentKey = (tts: string): string =>
  sha256(JSON.stringify([VERSIONS.voice, VERSIONS.alignment, PRONUNCIATION_VERSION, VOICE, MODEL.files.model.sha256, MODEL.files.voices.sha256, PYTHON_PACKAGES, tts]));

/** Quieter than this is not speech; outside these speeds (against the script's estimate) something went wrong. */
const MIN_RMS = 0.005;
const SPEED = { min: 0.45, max: 1.9 };

/** Copies a cached line to `file`; null = not cached, damaged, or removed meanwhile. */
async function takeCached(dir: string, key: string, file: string): Promise<CacheEntry | null> {
  const [json, wav] = [path.join(dir, `${key}.json`), path.join(dir, `${key}.wav`)];
  if (!isRegularFile(json) || !isRegularFile(wav)) return null;
  try {
    const entry = readJsonFile(json, 1024 * 1024) as CacheEntry;
    if (entry.key !== key) return null;
    await produceFile(file, async (tmp) => copyFileSync(wav, tmp));
    return fileSha256(file) === entry.sha256 ? entry : null;
  } catch {
    return null;
  }
}

export type SpeakOptions = { cacheDir: string; outDir: string; start: () => Promise<Synthesizer>; onLine?: (id: string, seconds: number, fromCache: boolean) => void };

/**
 * Says every line of the script, one file per line. Finished lines are kept in the cache as soon as they
 * exist, so an interrupted run goes on from the next one; the model is loaded only if a line is missing.
 */
export async function speak(segments: NarrationSegment[], options: SpeakOptions): Promise<{ segments: SpokenSegment[]; loadSeconds: number }> {
  const { cacheDir, outDir } = options;
  mkdirSync(cacheDir, { recursive: true });
  mkdirSync(outDir, { recursive: true });
  const keys = new Map(segments.map((s) => [s.id, segmentKey(s.tts)]));
  const target = (s: NarrationSegment) => safeJoin(outDir, `${String(s.order).padStart(2, '0')}-${s.id}.wav`);
  /** Lines already in this run's folder: the cache is shared, another run may empty it at any moment. */
  const held = new Map<string, { entry: CacheEntry; file: string }>();
  const missing: NarrationSegment[] = [];
  for (const s of segments) {
    const key = keys.get(s.id)!;
    if (held.has(key) || missing.some((m) => m.tts === s.tts)) continue;
    const entry = await takeCached(cacheDir, key, target(s));
    if (entry) held.set(key, { entry, file: target(s) });
    else missing.push(s);
  }
  const spent = new Map<string, number>();
  let loadSeconds = 0;
  if (missing.length) {
    const voice = await options.start();
    try {
      const lines = await voice.phonemize(missing.map((s) => ({ id: s.id, text: s.tts, words: s.tts.split(/\s+/).filter(Boolean) })));
      for (const [i, segment] of missing.entries()) {
        const key = keys.get(segment.id)!;
        const words = segment.tts.split(/\s+/).filter(Boolean);
        let line: { phonemes: string; words: Span[] | null } = { phonemes: lines[i].phonemes, words: null };
        let alignmentIssue: string | null = null;
        try {
          line = applyPronunciation(lines[i].phonemes, words, wordSpans(lines[i].phonemes, lines[i].words));
        } catch (err) {
          if (!(err instanceof AlignmentError)) throw err;
          alignmentIssue = err.message;
        }
        const wav = target(segment);
        let result: Awaited<ReturnType<Synthesizer['synthesize']>> | undefined;
        await produceFile(wav, async (out) => {
          result = await voice.synthesize({ id: segment.id, phonemes: line.phonemes, out });
        });
        const { edges, samples, sampleRate, seconds } = result!;
        if (edges.length !== [...line.phonemes].length + 1) throw new VoiceError(`${segment.id}: ${edges.length} phoneme times for ${[...line.phonemes].length} phonemes`);
        spent.set(key, seconds);
        const entry: CacheEntry = { key, tts: segment.tts, phonemes: line.phonemes, spans: line.words, alignmentIssue, edges, samples, sampleRate, sha256: fileSha256(wav), seconds };
        held.set(key, { entry, file: wav });
        await produceFile(path.join(cacheDir, `${key}.wav`), async (tmp) => copyFileSync(wav, tmp));
        writeJsonAtomic(path.join(cacheDir, `${key}.json`), entry);
        options.onLine?.(segment.id, samples / sampleRate, false);
      }
      loadSeconds = voice.loadSeconds();
    } finally {
      await voice.close();
    }
  }
  const spoken: SpokenSegment[] = [];
  for (const segment of segments) {
    const key = keys.get(segment.id)!;
    const { entry, file: said } = held.get(key)!;
    const file = target(segment);
    if (file !== said) await produceFile(file, async (tmp) => copyFileSync(said, tmp));
    const { samples } = readWav(file);
    const seconds = samples.length / entry.sampleRate;
    const measured = levels(samples);
    const speed = seconds / segment.speech.estimatedSeconds;
    if (measured.rms < MIN_RMS) throw new VoiceError(`${segment.id}: the audio is silent`);
    if (speed < SPEED.min || speed > SPEED.max) throw new VoiceError(`${segment.id}: ${seconds.toFixed(2)}s of audio for a line estimated ${segment.speech.estimatedSeconds}s`);
    const at = (edge: number) => entry.edges[edge] / entry.sampleRate;
    const { spans, alignmentIssue } = entry;
    const words = spans && wordUnits(segment.text, segment.tts).map((u) => ({ text: u.text, start: at(spans[u.spoken.start].start), end: at(spans[u.spoken.end - 1].end) }));
    if (!spent.has(key)) options.onLine?.(segment.id, seconds, true);
    spoken.push({ id: segment.id, file, sha256: entry.sha256, seconds, sampleRate: entry.sampleRate, phonemes: entry.phonemes, words, alignmentIssue, levels: measured, synthesisSeconds: spent.get(key) ?? null });
  }
  return { segments: spoken, loadSeconds };
}
