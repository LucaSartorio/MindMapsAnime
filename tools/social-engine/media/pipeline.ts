import { existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { splitSentences, type SubtitleTrack } from '../narration/subtitles';
import { syncToAudio, type AudioCue, type AudioSyncIssue } from '../narration/sync';
import { isRegularFile, readJsonFile, safeJoin, writeJsonAtomic, writeTextAtomic } from '../pipeline/fs';
import { acquireLock } from '../pipeline/lock';
import { sha256 } from '../pipeline/storyOutputs';
import { placeLines, readWav, type Pcm } from './audio';
import { composeNarrated, composeSubtitled, masterAudio, type Master } from './compose';
import { AUDIO, CONTRACTS, MODEL, PYTHON_PACKAGES, SUBTITLED_DISTRIBUTION_ENABLED, VERSIONS, VIDEO, VOICE, type MediaSettings } from './config';
import { fileSha256, removeUnfinished } from './files';
import { probeMedia, toolVersions, type MediaProbe } from './probe';
import { startCheckedKokoro } from './setup';
import { checkVideo, loadSource, type MediaSource, type SourceFiles } from './source';
import { buildAss } from './subtitles/ass';
import { buildCues, type TimedSegment, type TimedWord } from './subtitles/cues';
import { fontFiles, subtitleFont } from './subtitles/font';
import { placeCues, type Covered } from './subtitles/placement';
import { buildSrt } from './subtitles/srt';
import { checkNarrated, checkSubtitled, checkSubtitles, type Check } from './validate';
import { PRONUNCIATION_VERSION } from './voice/pronunciation';
import { segmentKey, speak, type SpokenSegment } from './voice/speak';
import type { Synthesizer } from './voice/worker';

/**
 * voice → sync → narrated video → alignment → subtitles → subtitled video → validation, for one video.
 * Every stage is remembered with the hash of all it depends on: the same command goes on from the last finished
 * stage, and a change repeats only the stages that depend on it. The source files are never written.
 */
export const STAGES = ['voice', 'audio', 'narrated', 'subtitles', 'final', 'validate'] as const;
export type Stage = (typeof STAGES)[number];

/** Files of a run, under `<out>/<render file name>/`. */
export const MEDIA_FILES = {
  voice: 'audio/voice.wav',
  soundtrack: 'audio/voice.m4a',
  cues: 'audio/audio-cues.json',
  srt: 'subtitles/subtitles.srt',
  ass: 'subtitles/subtitles.ass',
  words: 'subtitles/word-timestamps.json',
  timeline: 'subtitles/timeline.aligned.json',
  narrated: 'derivatives/video-narrated.mp4',
  final: 'derivatives/video-final.mp4',
  manifest: 'reports/media-manifest.json',
  report: 'reports/validation-report.json',
} as const;
const STATE_FILE = 'reports/stages.json';
/** Files each stage leaves for the ones after it. */
const STAGE_FILES: Record<Stage, string[]> = {
  voice: [],
  audio: [MEDIA_FILES.voice, MEDIA_FILES.soundtrack, MEDIA_FILES.cues],
  narrated: [MEDIA_FILES.narrated],
  subtitles: [MEDIA_FILES.srt, MEDIA_FILES.ass, MEDIA_FILES.words, MEDIA_FILES.timeline],
  final: [MEDIA_FILES.final],
  validate: [MEDIA_FILES.manifest, MEDIA_FILES.report],
};

/** The content can't be told as it is: not a malfunction, and trying again changes nothing. */
export class BlockedError extends Error {
  constructor(readonly code: string, message: string, readonly details: unknown = null) {
    super(message);
  }
}
/** A line may end this much after its scene's words should be over; more than this blocks the video. */
export const LATE_TOLERANCE_SECONDS = 0.5;

type StageState = { key: string; outputs: Record<string, string>; seconds: number; data: unknown };
export type StageResult = { stage: Stage; cached: boolean; seconds: number };
export type MediaOptions = {
  outRoot: string;
  cacheDir: string;
  settings: MediaSettings;
  /** Last stage to run (default: all of them). */
  until?: Stage;
  log?: (line: string) => void;
  /** Ignores finished stages and synthesized lines. */
  fresh?: boolean;
  startVoice?: () => Promise<Synthesizer>;
  /** Called around every stage and awaited: measurements, or saving a finished stage elsewhere. */
  onStage?: (stage: Stage, phase: 'start' | 'end') => void | Promise<void>;
};
export type MediaResult = { dir: string; status: 'SUCCESS' | 'FAILED' | 'PARTIAL'; stages: StageResult[]; checks: { narrated: Check[]; subtitled: Check[] }; warnings: string[] };

type AudioData = { cues: AudioCue[]; issues: AudioSyncIssue[]; master: Master };
type SubtitleData = { covered: Covered[]; checks: Check[]; panels: number };

const r3 = (n: number) => Math.round(n * 1000) / 1000;

/** Placement of the measured lines; what does not fit stops the video with the numbers that explain it. */
export function placeAudio(source: Pick<MediaSource, 'script'>, durations: Record<string, number>): { cues: AudioCue[]; issues: AudioSyncIssue[] } {
  const { script } = source;
  const sync = syncToAudio({ fps: script.fps, totalFrames: script.totalFrames, gapSeconds: script.sync.gapSeconds, segments: script.segments, revealFrame: script.sync.revealFrame }, durations);
  const late = sync.cues.flatMap((c) => {
    const s = script.segments.find((x) => x.id === c.id)!;
    const by = c.endSeconds - s.speech.latestEndFrame / script.fps;
    return by > LATE_TOLERANCE_SECONDS ? [`${c.id}: ends ${r3(by)}s late (at most ${LATE_TOLERANCE_SECONDS}s)`] : [];
  });
  const errors = sync.issues.filter((i) => i.level === 'error').map((i) => `${i.id}: ${i.message}`);
  if (errors.length || late.length) throw new BlockedError('audio-does-not-fit', `the voice does not fit this video: ${[...errors, ...late].join('; ')}`, { ...sync, durations });
  return sync;
}

/** Times of the words on the voice track. */
export function timedSegments(script: MediaSource['script'], spoken: Pick<SpokenSegment, 'id' | 'words' | 'alignmentIssue'>[], cues: AudioCue[]): TimedSegment[] {
  return script.segments.map((segment) => {
    const at = cues.find((c) => c.id === segment.id)!.startSeconds;
    const line = spoken.find((s) => s.id === segment.id)!;
    if (!line.words) throw new BlockedError('alignment', `${segment.id}: ${line.alignmentIssue}`);
    const words: TimedWord[] = line.words.map((w) => ({ text: w.text, start: r3(at + w.start), end: r3(at + w.end) }));
    let next = 0;
    const sentences = splitSentences(segment.text).map((text) => {
      const target = text.split(/\s+/).length;
      const own: TimedWord[] = [];
      for (let n = 0; n < target; next++) {
        const word = words[next];
        if (!word) throw new BlockedError('alignment', `${segment.id}: the words of the voice do not cover the text`);
        n += word.text.split(' ').length;
        if (n > target) throw new BlockedError('alignment', `${segment.id}: "${word.text}" is said across two sentences`);
        own.push(word);
      }
      return { text, words: own };
    });
    return { id: segment.id, sentences };
  });
}

function alignedTrack(track: SubtitleTrack, segments: TimedSegment[], audioSeconds: number): SubtitleTrack {
  const ms = (s: number) => Math.round(s * 1000);
  return {
    ...track,
    status: 'aligned',
    timingSource: 'tts',
    audioDurationSeconds: r3(audioSeconds),
    segments: segments.map((s) => ({
      id: s.id,
      sceneId: s.id,
      sentences: s.sentences.map(({ text, words }) => ({ text, startMs: ms(words[0].start), endMs: ms(words[words.length - 1].end), words: words.map((w) => ({ text: w.text, startMs: ms(w.start), endMs: ms(w.end) })) })),
    })),
  };
}

export async function runMedia(files: SourceFiles, options: MediaOptions): Promise<MediaResult> {
  const { cacheDir } = options;
  const log = options.log ?? (() => undefined);
  const dir = safeJoin(options.outRoot, files.stem);
  const file = (name: string) => safeJoin(dir, name);
  mkdirSync(dir, { recursive: true });
  const release = acquireLock(path.join(cacheDir, 'locks', `${files.stem}.lock`));
  // A signal ends the process without passing from `finally`.
  process.once('exit', release);
  try {
    const leftovers = removeUnfinished(dir);
    if (leftovers.length) log(`  removed ${leftovers.length} unfinished file(s) of an interrupted run`);
    return await runStages(files, dir, file, options, log);
  } finally {
    rmSync(path.join(dir, 'work'), { recursive: true, force: true });
    process.removeListener('exit', release);
    release();
  }
}

async function runStages(files: SourceFiles, dir: string, file: (name: string) => string, options: MediaOptions, log: (line: string) => void): Promise<MediaResult> {
  const { settings } = options;
  const source = loadSource(files);
  const { script, timeline, manifest, videoSha256 } = source;
  const original = await probeMedia(files.video, settings);
  checkVideo(source, original);
  const tools = await toolVersions(settings);
  const last = STAGES.indexOf(options.until ?? 'validate');
  const seconds = script.totalFrames / script.fps;

  let state: Partial<Record<Stage, StageState>> = {};
  if (!options.fresh && isRegularFile(file(STATE_FILE))) {
    try {
      state = readJsonFile(file(STATE_FILE), 4 * 1024 * 1024) as typeof state;
    } catch {
      state = {};
    }
  }
  const results: StageResult[] = [];
  const remove = (names: string[]) => names.forEach((o) => rmSync(file(o), { force: true }));
  /** Runs a stage unless the same inputs already produced the files that are on disk. */
  async function stage<T>(name: Stage, inputs: unknown, outputs: string[], work: () => Promise<T>): Promise<T> {
    const key = sha256(JSON.stringify([name, inputs]));
    const done = state[name];
    if (done?.key === key && outputs.every((o) => done.outputs[o] && existsSync(file(o)) && fileSha256(file(o)) === done.outputs[o])) {
      results.push({ stage: name, cached: true, seconds: 0 });
      log(`  ${name}: unchanged`);
      return done.data as T;
    }
    await options.onStage?.(name, 'start');
    const started = performance.now();
    delete state[name];
    // The reports describe files that are about to change.
    remove([...outputs, ...STAGE_FILES.validate]);
    let data: T;
    try {
      data = await work();
    } catch (err) {
      // What comes after was made from an older version of this stage: it must not be taken for the result.
      remove(STAGES.slice(STAGES.indexOf(name)).flatMap((s) => STAGE_FILES[s]));
      throw err;
    }
    const took = r3((performance.now() - started) / 1000);
    state[name] = { key, outputs: Object.fromEntries(outputs.map((o) => [o, fileSha256(file(o))])), seconds: took, data };
    writeJsonAtomic(file(STATE_FILE), state);
    await options.onStage?.(name, 'end');
    results.push({ stage: name, cached: false, seconds: took });
    log(`  ${name}: ${took.toFixed(1)}s`);
    return data;
  }
  let blocked: BlockedError | null = null;
  const unavailable = (): Check[] => (blocked ? [{ id: 'subtitles-available', ok: false, detail: blocked.message }] : []);
  const partial = (): MediaResult => ({ dir, status: blocked ? 'FAILED' : 'PARTIAL', stages: results, checks: { narrated: [], subtitled: unavailable() }, warnings: [] });

  // --- voice --------------------------------------------------------------------
  const segmentDir = safeJoin(dir, 'audio', 'segments');
  const segmentName = (s: { id: string; order: number }) => `audio/segments/${String(s.order).padStart(2, '0')}-${s.id}.wav`;
  const voice = await stage('voice', script.segments.map((s) => [s.id, s.order, s.text, segmentKey(s.tts)]), script.segments.map(segmentName), async () => {
    rmSync(segmentDir, { recursive: true, force: true });
    const cache = path.join(options.cacheDir, 'segments');
    if (options.fresh) for (const s of script.segments) for (const ext of ['json', 'wav']) rmSync(path.join(cache, `${segmentKey(s.tts)}.${ext}`), { force: true });
    const said = await speak(script.segments, {
      cacheDir: cache,
      outDir: segmentDir,
      start: options.startVoice ?? (() => startCheckedKokoro(settings)),
      onLine: (id, length, fromCache) => log(`    ${id.padEnd(9)} ${length.toFixed(2)}s${fromCache ? ' (cache)' : ''}`),
    });
    return { loadSeconds: said.loadSeconds, segments: said.segments.map((s) => ({ ...s, file: path.relative(dir, s.file) })) };
  });
  if (last < 1) return partial();

  // --- audio --------------------------------------------------------------------
  const durations = Object.fromEntries(voice.segments.map((s) => [s.id, s.seconds]));
  const audio = await stage(
    'audio',
    [VERSIONS.audio, AUDIO, tools.ffmpeg, seconds, script.sync, voice.segments.map((s) => [s.id, s.sha256]), script.segments.map((s) => [s.window, s.speech.notBeforeFrame, s.speech.latestEndFrame])],
    [MEDIA_FILES.voice, MEDIA_FILES.soundtrack, MEDIA_FILES.cues],
    async (): Promise<AudioData> => {
      const { cues, issues } = placeAudio(source, durations);
      const track = placeLines(new Map(voice.segments.map((s) => [s.id, readWav(file(s.file))])), cues, seconds);
      const master = await masterAudio(track, file(MEDIA_FILES.voice), file(MEDIA_FILES.soundtrack), settings);
      writeJsonAtomic(file(MEDIA_FILES.cues), {
        renderId: manifest.renderId,
        scriptChecksum: script.checksum,
        durationSeconds: seconds,
        loudness: master,
        cues: cues.map((c) => {
          const s = voice.segments.find((x) => x.id === c.id)!;
          return { ...c, file: s.file, sha256: s.sha256, sampleRate: s.sampleRate, peak: r3(s.levels.peak), rms: r3(s.levels.rms), phonemes: s.phonemes };
        }),
        issues,
      });
      return { cues, issues, master };
    },
  );
  if (last < 2) return partial();

  // --- narrated video -------------------------------------------------------------
  const m4a = file(MEDIA_FILES.soundtrack);
  await stage('narrated', [VERSIONS.composition, tools.ffmpeg, videoSha256, fileSha256(m4a)], [MEDIA_FILES.narrated], () => composeNarrated(files.video, m4a, file(MEDIA_FILES.narrated), settings));
  if (last < 3) return partial();

  // --- alignment and subtitles ---------------------------------------------------
  // Words that can't be placed with certainty stop the subtitles, not the voice: the reason goes in the report.
  let segments: TimedSegment[] = [];
  const typeOf = (id: string) => script.segments.find((s) => s.id === id)!.type;
  const cuesOf = () => placeCues(buildCues(segments, subtitleFont(), seconds), typeOf, timeline.areas, script.fps);
  let subtitles: SubtitleData = { covered: [], checks: [], panels: 0 };
  try {
    segments = timedSegments(script, voice.segments, audio.cues);
    // Cheap to build: the files themselves are the key, so any change of style or layout is noticed.
    const { placed, covered } = cuesOf();
    const [srt, ass] = [buildSrt(placed), buildAss(placed, subtitleFont())];
    subtitles = await stage(
      'subtitles',
      [VERSIONS.alignment, VERSIONS.subtitleStyle, segments, timeline, srt, ass],
      [MEDIA_FILES.srt, MEDIA_FILES.ass, MEDIA_FILES.words, MEDIA_FILES.timeline],
      async (): Promise<SubtitleData> => {
        const checks = checkSubtitles(placed, source, srt);
        const failed = checks.filter((c) => !c.ok);
        if (failed.length) throw new BlockedError('subtitles', `the subtitles are not reliable: ${failed.map((c) => `${c.id} (${c.detail})`).join('; ')}`, checks);
        const lastWord = segments[segments.length - 1].sentences.at(-1)!.words.at(-1)!;
        writeTextAtomic(file(MEDIA_FILES.srt), srt);
        writeTextAtomic(file(MEDIA_FILES.ass), ass);
        writeJsonAtomic(file(MEDIA_FILES.words), {
          renderId: manifest.renderId,
          scriptChecksum: script.checksum,
          timingSource: 'tts',
          words: segments.flatMap((s) => s.sentences.flatMap((x) => x.words.map((w) => ({ segmentId: s.id, ...w })))),
          panels: placed.map((p) => ({ segmentId: p.segmentId, start: r3(p.start), end: r3(p.end), centreY: p.y, lines: p.lines.map((l) => l.map((w) => w.text).join(' ')) })),
        });
        writeJsonAtomic(file(MEDIA_FILES.timeline), { ...timeline, subtitles: alignedTrack(timeline.subtitles!, segments, lastWord.end), sourceTimelineSha256: fileSha256(files.timeline) });
        return { covered, checks, panels: placed.length };
      },
    );
    if (last < 4) return partial();
    await stage('final', [VERSIONS.composition, tools.ffmpeg, VIDEO, videoSha256, fileSha256(m4a), fileSha256(file(MEDIA_FILES.ass)), fontFiles().map(fileSha256)], [MEDIA_FILES.final], () =>
      composeSubtitled({ video: files.video, stream: original.video!, m4a, ass: file(MEDIA_FILES.ass), output: file(MEDIA_FILES.final), workDir: safeJoin(dir, 'work') }, settings),
    );
  } catch (err) {
    if (!(err instanceof BlockedError)) throw err;
    blocked = err;
    remove([...STAGE_FILES.subtitles, ...STAGE_FILES.final, ...STAGE_FILES.validate]);
    log(`⚠ no subtitles: ${err.message}`);
  }
  if (last < 5) return partial();

  // --- validation -------------------------------------------------------------------
  const outputs = [MEDIA_FILES.narrated, ...(blocked ? [] : [MEDIA_FILES.final])].map((f) => fileSha256(file(f)));
  const verdict = await stage('validate', [VERSIONS.validation, videoSha256, outputs], [], async () => {
    const workDir = safeJoin(dir, 'work');
    mkdirSync(workDir, { recursive: true });
    const track: Pcm = placeLines(new Map(voice.segments.map((s) => [s.id, readWav(file(s.file))])), audio.cues, seconds);
    const expected = { source, original, voice: track, settings, workDir };
    const narrated = await checkNarrated(file(MEDIA_FILES.narrated), expected);
    return { narrated, subtitled: blocked ? [] : await checkSubtitled(file(MEDIA_FILES.final), file(MEDIA_FILES.narrated), cuesOf().placed, expected) };
  });
  const checks = { narrated: verdict.narrated, subtitled: blocked ? unavailable() : [...subtitles.checks, ...verdict.subtitled] };
  const warnings = [
    ...audio.issues.map((i) => `${i.id}: ${i.message}`),
    ...subtitles.covered.map((c) => `${c.segmentId}: subtitles over "${c.what}" for ${c.frames} frames (${Math.round(c.share * 100)}% of the panel)`),
    ...(timeline.areas ? [] : ['timeline without screen areas (older render): subtitles are at the usual height of each scene']),
  ];
  const passed = (list: Check[]) => list.every((c) => c.ok);
  const result: MediaResult = { dir, status: passed(checks.narrated) && passed(checks.subtitled) ? 'SUCCESS' : 'FAILED', stages: results, checks, warnings };
  await writeReports(result, source, original, { ...audio.master }, voice.loadSeconds, state, file, tools.ffmpeg, settings);
  return result;
}

/** Date of a manifest already written; null if there is none or it can't be read. */
function dateOf(manifest: string): string | null {
  try {
    return (readJsonFile(manifest, 4 * 1024 * 1024) as { generatedAt?: string }).generatedAt ?? null;
  } catch {
    return null;
  }
}

async function writeReports(result: MediaResult, source: MediaSource, original: MediaProbe, loudness: Master, loadSeconds: number, state: Partial<Record<Stage, StageState>>, file: (name: string) => string, ffmpeg: string, settings: MediaSettings): Promise<void> {
  const { manifest, script, videoSha256, files } = source;
  const passed = (list: Check[]) => list.every((c) => c.ok);
  const ref = (name: string) => ({ file: name, sha256: fileSha256(file(name)), bytes: statSync(file(name)).size });
  const identity = { renderId: manifest.renderId, contentId: manifest.contentId, contentType: script.contentType, language: script.language };
  const derivative = async (name: string, contract: string, distribution: boolean, checks: Check[]) => {
    const p = await probeMedia(file(name), settings);
    return {
      ...ref(name),
      contract,
      /** `false` = produced for review only: no agent may distribute it. */
      distributionEnabled: distribution && passed(checks),
      validation: passed(checks) ? 'SUCCESS' : 'FAILED',
      video: { codec: p.video!.codec, resolution: `${p.video!.width}x${p.video!.height}`, fps: p.video!.fps, frames: p.video!.frames, durationSeconds: p.video!.duration },
      audio: { codec: p.audio!.codec, sampleRate: p.audio!.sampleRate, channels: p.audio!.channels, durationSeconds: p.audio!.duration },
    };
  };
  const report = { schemaVersion: VERSIONS.manifest, ...identity, status: result.status, sourceSha256: videoSha256, checks: result.checks, warnings: result.warnings };
  const derivatives = {
    narrated: await derivative(MEDIA_FILES.narrated, CONTRACTS.narrated, true, result.checks.narrated),
    subtitled: existsSync(file(MEDIA_FILES.final)) ? await derivative(MEDIA_FILES.final, CONTRACTS.subtitled, SUBTITLED_DISTRIBUTION_ENABLED, result.checks.subtitled) : null,
  };
  writeJsonAtomic(file(MEDIA_FILES.report), {
    ...report,
    // What the audio-only contract asks for, in one place.
    derivatives: Object.fromEntries(Object.entries(derivatives).map(([k, d]) => [k, d && { contract: d.contract, file: d.file, sha256: d.sha256, status: d.validation, distributionEnabled: d.distributionEnabled }])),
  });
  // Nothing was made again: same files, same date, same manifest.
  const kept = result.stages.every((s) => s.cached) ? dateOf(file(MEDIA_FILES.manifest)) : null;
  writeJsonAtomic(file(MEDIA_FILES.manifest), {
    schemaVersion: VERSIONS.manifest,
    ...identity,
    status: result.status,
    generatedAt: kept ?? new Date().toISOString(),
    source: { video: path.basename(files.video), sha256: videoSha256, bytes: original.bytes, resolution: manifest.resolution, fps: manifest.fps, frames: manifest.frames, durationSeconds: manifest.durationSeconds, codec: original.video!.codec },
    script: { checksum: script.checksum, version: script.scriptVersion, segments: script.segments.length },
    engine: {
      versions: { ...VERSIONS, pronunciation: PRONUNCIATION_VERSION },
      voice: { ...VOICE, model: MODEL.id, modelSha256: MODEL.files.model.sha256, voicesSha256: MODEL.files.voices.sha256, packages: PYTHON_PACKAGES },
      alignment: { method: 'tts-durations', resolutionSeconds: 0.025 },
      ffmpeg,
      encoding: VIDEO,
    },
    audio: { ...ref(MEDIA_FILES.voice), soundtrack: ref(MEDIA_FILES.soundtrack), cues: ref(MEDIA_FILES.cues), loudness, segments: (state.voice!.data as { segments: SpokenSegment[] }).segments.map((s) => ({ id: s.id, file: s.file, sha256: s.sha256, seconds: r3(s.seconds) })) },
    subtitles: derivatives.subtitled && { srt: ref(MEDIA_FILES.srt), ass: ref(MEDIA_FILES.ass), words: ref(MEDIA_FILES.words), timeline: ref(MEDIA_FILES.timeline) },
    derivatives,
    validation: { status: result.status, report: ref(MEDIA_FILES.report) },
    warnings: result.warnings,
    /** Seconds of the run that produced each stage. */
    timings: { modelLoad: loadSeconds, ...Object.fromEntries(STAGES.map((s) => [s, state[s]?.seconds ?? null])) },
  });
}
