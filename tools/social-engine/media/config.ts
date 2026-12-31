import path from 'node:path';
import { REFERENCE_VOICE } from '../pipeline/storyOutputs';

/**
 * Every choice of the voice & subtitle engine in one place. Versions are part of the cache keys: bump one
 * when its output would change, and only that stage (and what depends on it) is produced again.
 */
export const VERSIONS = {
  /** Shape of media-manifest.json / validation-report.json. */
  manifest: 1,
  /** Synthesis code (worker, trimming). */
  voice: 1,
  /** Placement and level of the lines in the voice track. */
  audio: 1,
  /** Word ↔ phoneme bookkeeping. */
  alignment: 1,
  /** Look, line breaks and position of the subtitles. */
  subtitleStyle: 1,
  /** FFmpeg recipes of the two derivatives. */
  composition: 1,
  /** Checks of the finished files. */
  validation: 1,
} as const;

/** The approved voice (docs/SOCIAL_PUBLISHING_CONTRACT.md). Another voice = another entry here + a new approval. */
export const VOICE = { ...REFERENCE_VOICE, language: 'en-us' } as const;

/**
 * Kokoro-82M v1.0 exported with the durations it used. Same weights as the export that made the approved
 * voice: the audio is identical sample by sample (docs/SOCIAL_MEDIA_ENGINE.md › Voice).
 */
export const MODEL = {
  id: 'Kokoro-82M-v1.0',
  license: 'Apache-2.0',
  files: {
    model: {
      name: 'kokoro-v1.0-timestamped.onnx',
      url: 'https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX-timestamped/resolve/dd4401a9add81ac692d20e240d22ec9dda82cc29/onnx/model.onnx',
      bytes: 325_532_171,
      sha256: '651ea8291843a92276a4a003581a215cb07d15e47dde6fcfb1b768f9a1682054',
    },
    voices: {
      name: 'voices-v1.0.bin',
      url: 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin',
      bytes: 28_214_398,
      sha256: 'bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d',
    },
  },
} as const;

/** Must match media/voice/requirements.txt (checked by the tests and by the worker's reply). */
export const PYTHON_PACKAGES = { 'kokoro-onnx': '0.7.0', onnxruntime: '1.32.0', numpy: '2.5.5', phonemizer: '3.6.0', 'espeakng-loader': '0.2.4' } as const;

export const AUDIO = {
  /** Loudness of the delivered (stereo) track and tolerance of the check. */
  targetLufs: -16,
  toleranceLu: 1,
  /** Ceiling of the delivered track, dBTP. */
  truePeakDb: -1,
  /** Peak limiter: Kokoro's few highest peaks pass 0 dBFS. Only those are lowered, never more than `maxReductionDb`. */
  limiter: { ceilingDb: -1.6, attackMs: 5, releaseMs: 60, maxReductionDb: 5 },
  sampleRate: 48_000,
  channels: 2,
  bitrate: '192k',
} as const;

export const VIDEO = { codec: 'libx264', profile: 'high', crf: 17, preset: 'medium', pixelFormat: 'yuv420p' } as const;

/** Largest difference between a derivative and its source, seconds (publishing contract). */
export const DURATION_TOLERANCE = 0.25;

/**
 * Distribution of the derivative with burned-in subtitles (contract `subtitled/1`), approved by the owner
 * on 2026-12-31. The narrated derivative remains archived; the subtitled derivative is the publication default.
 */
export const SUBTITLED_DISTRIBUTION_ENABLED = true;
export const CONTRACTS = { narrated: 'audio-only/1', subtitled: 'subtitled/1' } as const;

export type MediaSettings = {
  /** Folder with the model files (never in git). */
  modelDir: string;
  python: string;
  /** The interpreter was chosen by SOCIAL_MEDIA_PYTHON: `setup` does not create or change it. */
  customPython: boolean;
  ffmpeg: string;
  ffprobe: string;
  /** Threads of the synthesis and of the encoder. */
  threads: number;
  /** Limit of a single external process. */
  timeoutMs: number;
};

const positive = (env: NodeJS.ProcessEnv, name: string, fallback: number): number => {
  const raw = env[name];
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 1) throw new Error(`${name} must be a positive integer (got "${raw}")`);
  return n;
};

export function mediaSettings(cacheDir: string, env: NodeJS.ProcessEnv = process.env): MediaSettings {
  const base = path.join(cacheDir, 'media');
  // FFmpeg also runs from the work folder: a relative path must keep its meaning; a plain name comes from PATH.
  const program = (value: string) => (value.includes('/') ? path.resolve(value) : value);
  return {
    modelDir: path.resolve(env.SOCIAL_MEDIA_MODEL_DIR || path.join(base, 'models')),
    python: program(env.SOCIAL_MEDIA_PYTHON || path.join(base, 'venv', 'bin', 'python')),
    customPython: Boolean(env.SOCIAL_MEDIA_PYTHON),
    ffmpeg: program(env.SOCIAL_MEDIA_FFMPEG || 'ffmpeg'),
    ffprobe: program(env.SOCIAL_MEDIA_FFPROBE || 'ffprobe'),
    threads: positive(env, 'SOCIAL_MEDIA_THREADS', 2),
    timeoutMs: positive(env, 'SOCIAL_MEDIA_TIMEOUT_SECONDS', 900) * 1000,
  };
}
