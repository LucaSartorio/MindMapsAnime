import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { AUDIO, VIDEO, type MediaSettings } from './config';
import { writeWav, type Pcm } from './audio';
import { produceFile } from './files';
import { measureLoudness, type Loudness, type VideoStream } from './probe';
import { run } from './process';
import { fontFiles } from './subtitles/font';

/** FFmpeg recipes. Arguments are fixed strings, numbers of the engine and checked paths: no text of a script reaches them. */
const QUIET = ['-v', 'error', '-nostdin', '-y'];
const BITEXACT = ['-fflags', '+bitexact', '-flags:v', '+bitexact', '-flags:a', '+bitexact'];
const STEREO = `aresample=${AUDIO.sampleRate},pan=stereo|c0=c0|c1=c0`;

export type Master = { raw: Loudness; gainDb: number; limiterReductionDb: number; delivered: Loudness };

/**
 * Voice track → `voice.wav` (48 kHz stereo) and `voice.m4a` (AAC), the one soundtrack of both derivatives.
 * One gain for the whole track and a limiter for its highest peaks: no compression, no equalizer.
 */
export async function masterAudio(track: Pcm, wav: string, m4a: string, settings: MediaSettings): Promise<Master> {
  const { limiter } = AUDIO;
  const options = { timeoutMs: settings.timeoutMs };
  let raw: Loudness | undefined;
  let gainDb = 0;
  let limiterReductionDb = 0;
  await produceFile(wav, async (out) => {
    const mono = `${out}.mono.tmp`;
    try {
      writeWav(mono, track);
      const flat = `${out}.flat.tmp`;
      try {
        await run(settings.ffmpeg, [...QUIET, '-i', mono, '-af', STEREO, '-c:a', 'pcm_f32le', '-f', 'wav', flat], options);
        raw = await measureLoudness(flat, settings);
        gainDb = Math.min(AUDIO.targetLufs - raw.integratedLufs, limiter.ceilingDb + limiter.maxReductionDb - raw.truePeakDb);
        limiterReductionDb = Math.max(0, raw.truePeakDb + gainDb - limiter.ceilingDb);
        // Limited at 4× the rate so that the ceiling holds between samples too.
        const limit = `aresample=${AUDIO.sampleRate * 4},alimiter=limit=${(10 ** (limiter.ceilingDb / 20)).toFixed(6)}:attack=${limiter.attackMs}:release=${limiter.releaseMs}:level=disabled:latency=1,aresample=${AUDIO.sampleRate}`;
        await run(settings.ffmpeg, [...QUIET, '-i', flat, '-af', `volume=${gainDb.toFixed(4)}dB,${limit}`, '-c:a', 'pcm_s16le', ...BITEXACT, '-f', 'wav', out], options);
      } finally {
        rmSync(flat, { force: true });
      }
    } finally {
      rmSync(mono, { force: true });
    }
  });
  await produceFile(m4a, async (out) => {
    await run(settings.ffmpeg, [...QUIET, '-i', wav, '-map', '0:a:0', '-map_metadata', '-1', '-c:a', 'aac', '-b:a', AUDIO.bitrate, ...BITEXACT, '-movflags', '+faststart', out], options);
  });
  const round = (n: number) => Math.round(n * 100) / 100;
  return { raw: raw!, gainDb: round(gainDb), limiterReductionDb: round(limiterReductionDb), delivered: await measureLoudness(m4a, settings) };
}

/** Audio-only derivative: the original video packets, copied, plus the voice. */
export async function composeNarrated(video: string, m4a: string, output: string, settings: MediaSettings): Promise<void> {
  await produceFile(output, async (out) => {
    await run(settings.ffmpeg, [...QUIET, '-i', video, '-i', m4a, '-map', '0:v:0', '-map', '1:a:0', '-map_metadata', '-1', '-c', 'copy', '-metadata:s:a:0', 'language=eng', ...BITEXACT, '-movflags', '+faststart', out], { timeoutMs: settings.timeoutMs });
  });
}

/**
 * Derivative with burned-in subtitles: ONE encoding, from the original. FFmpeg runs inside a private folder
 * that holds `subtitles.ass` and `fonts/`, so the filter's arguments never contain a path.
 */
export async function composeSubtitled(input: { video: string; stream: VideoStream; m4a: string; ass: string; output: string; workDir: string }, settings: MediaSettings): Promise<void> {
  const { video, stream, m4a, ass, output, workDir } = input;
  const { color } = stream;
  const tags = ([['-colorspace', color.space], ['-color_range', color.range], ['-color_trc', color.transfer], ['-color_primaries', color.primaries]] as const).flatMap(([flag, value]) => (value && value !== 'unknown' ? [flag, value] : []));
  rmSync(workDir, { recursive: true, force: true });
  try {
    mkdirSync(path.join(workDir, 'fonts'), { recursive: true });
    for (const font of fontFiles()) copyFileSync(font, path.join(workDir, 'fonts', path.basename(font)));
    copyFileSync(ass, path.join(workDir, 'subtitles.ass'));
    await produceFile(output, async (out) => {
      const { stderr } = await run(
        settings.ffmpeg,
        [
          '-v', 'verbose', '-nostats', '-nostdin', '-y',
          '-i', path.resolve(video), '-i', path.resolve(m4a),
          '-filter_complex', '[0:v:0]ass=filename=subtitles.ass:fontsdir=fonts[v]',
          '-map', '[v]', '-map', '1:a:0', '-map_metadata', '-1',
          '-c:v', VIDEO.codec, '-profile:v', VIDEO.profile, '-crf', String(VIDEO.crf), '-preset', VIDEO.preset, '-pix_fmt', VIDEO.pixelFormat, '-threads', String(settings.threads),
          '-fps_mode', 'passthrough', ...tags,
          '-c:a', 'copy', '-metadata:s:a:0', 'language=eng', ...BITEXACT, '-movflags', '+faststart',
          path.resolve(out),
        ],
        { timeoutMs: settings.timeoutMs, cwd: workDir },
      );
      const fonts = [...stderr.matchAll(/fontselect: \([^)]*\) -> ([^,\n]+)/g)].map((m) => m[1].trim());
      const other = fonts.filter((f) => !/^Inter-/.test(f));
      if (!fonts.length || other.length) throw new Error(`subtitles drawn with the wrong font (${[...new Set(other)].join(', ') || 'none found'})`);
    });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
}
