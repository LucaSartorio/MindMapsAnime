import { run } from './process';
import type { MediaSettings } from './config';

/** Facts of a media file, measured by FFprobe. */
export type VideoStream = { codec: string; profile: string; width: number; height: number; pixelFormat: string; fps: number; frames: number; duration: number; startTime: number; color: { space: string | null; range: string | null; transfer: string | null; primaries: string | null } };
export type AudioStream = { codec: string; sampleRate: number; channels: number; duration: number; startTime: number };
export type MediaProbe = { format: string; duration: number; bytes: number; streams: number; video: VideoStream | null; audio: AudioStream | null };

type Tools = Pick<MediaSettings, 'ffmpeg' | 'ffprobe' | 'timeoutMs'>;
const ratio = (value: unknown): number => {
  const [n, d = '1'] = String(value).split('/');
  return Number(n) / Number(d);
};

export async function probeMedia(file: string, tools: Tools): Promise<MediaProbe> {
  const { stdout } = await run(tools.ffprobe, ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { timeoutMs: tools.timeoutMs });
  const { streams = [], format = {} } = JSON.parse(stdout) as { streams?: Record<string, unknown>[]; format?: Record<string, unknown> };
  const v = streams.find((s) => s.codec_type === 'video');
  const a = streams.find((s) => s.codec_type === 'audio');
  const text = (x: unknown) => (typeof x === 'string' ? x : null);
  return {
    format: String(format.format_name ?? ''),
    duration: Number(format.duration),
    bytes: Number(format.size),
    streams: streams.length,
    video: v
      ? {
          codec: String(v.codec_name),
          profile: String(v.profile),
          width: Number(v.width),
          height: Number(v.height),
          pixelFormat: String(v.pix_fmt),
          fps: ratio(v.avg_frame_rate),
          frames: Number(v.nb_frames),
          duration: Number(v.duration),
          startTime: Number(v.start_time),
          color: { space: text(v.color_space), range: text(v.color_range), transfer: text(v.color_transfer), primaries: text(v.color_primaries) },
        }
      : null,
    audio: a ? { codec: String(a.codec_name), sampleRate: Number(a.sample_rate), channels: Number(a.channels), duration: Number(a.duration), startTime: Number(a.start_time) } : null,
  };
}

/** SHA-256 of the encoded packets of a stream: equal hash = untouched stream. */
export async function streamHash(file: string, stream: 'v' | 'a', tools: Tools): Promise<string> {
  const { stdout } = await run(tools.ffmpeg, ['-v', 'error', '-nostdin', '-i', file, '-map', `0:${stream}:0`, '-c', 'copy', '-f', 'streamhash', '-hash', 'sha256', '-'], { timeoutMs: tools.timeoutMs });
  const hash = /SHA256=([0-9a-f]{64})/i.exec(stdout)?.[1];
  if (!hash) throw new Error(`no ${stream} stream to hash`);
  return hash.toLowerCase();
}

export type Loudness = { integratedLufs: number; truePeakDb: number; rangeLu: number };
/** EBU R128 integrated loudness and true peak. */
export async function measureLoudness(file: string, tools: Tools): Promise<Loudness> {
  const { stderr } = await run(tools.ffmpeg, ['-v', 'info', '-nostats', '-nostdin', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], { timeoutMs: tools.timeoutMs });
  const summary = stderr.slice(stderr.lastIndexOf('Summary:'));
  const value = (re: RegExp) => Number(re.exec(summary)?.[1] ?? NaN);
  const loudness = { integratedLufs: value(/I:\s+(-?[\d.]+) LUFS/), truePeakDb: value(/Peak:\s+(-?[\d.]+) dBFS/), rangeLu: value(/LRA:\s+(-?[\d.]+) LU/) };
  if (!Number.isFinite(loudness.integratedLufs) || !Number.isFinite(loudness.truePeakDb)) throw new Error('loudness could not be measured (silent track?)');
  return loudness;
}

export async function toolVersions(tools: Tools): Promise<{ ffmpeg: string; libass: boolean; x264: boolean }> {
  const { stdout } = await run(tools.ffmpeg, ['-version'], { timeoutMs: tools.timeoutMs });
  return { ffmpeg: /^ffmpeg version (\S+)/.exec(stdout)?.[1] ?? 'unknown', libass: stdout.includes('--enable-libass'), x264: stdout.includes('--enable-libx264') };
}
