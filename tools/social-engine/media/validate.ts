import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { splitSentences } from '../narration/subtitles';
import { compareTracks, type Pcm } from './audio';
import { AUDIO, DURATION_TOLERANCE, VIDEO, type MediaSettings } from './config';
import { fileSha256 } from './files';
import { measureLoudness, probeMedia, streamHash, type MediaProbe } from './probe';
import { run } from './process';
import type { MediaSource } from './source';
import { parseSrt } from './subtitles/srt';
import type { Cue } from './subtitles/cues';
import type { Placed } from './subtitles/placement';
import { SUBTITLE_STYLE } from './subtitles/style';

/** Checks of the finished files, measured on the files themselves. A derivative is usable only if all pass. */
export type Check = { id: string; ok: boolean; detail: string };
const check = (id: string, ok: boolean, detail: string): Check => ({ id, ok, detail });

const mp4Boxes = (file: string): string[] => {
  const data = readFileSync(file);
  const boxes: string[] = [];
  for (let at = 0; at + 8 <= data.length; ) {
    const size = data.readUInt32BE(at);
    boxes.push(data.toString('latin1', at + 4, at + 8));
    if (size < 8) break;
    at += size;
  }
  return boxes;
};

/** Times and words of the subtitles against the script, the video and the reveal. */
export function checkSubtitles(cues: Cue[], source: Pick<MediaSource, 'script' | 'timeline'>, srt: string): Check[] {
  const { script, timeline } = source;
  const seconds = script.totalFrames / script.fps;
  const words = cues.flatMap((c) => c.lines.flat());
  const ordered = cues.every((c, i) => c.end > c.start && (i === 0 || c.start >= cues[i - 1].end));
  const wordsOrdered = words.every((w, i) => w.end > w.start && (i === 0 || w.start >= words[i - 1].end - 0.001));
  const said = (id: string) => cues.filter((c) => c.segmentId === id).flatMap((c) => c.lines.flat().map((w) => w.text)).join(' ');
  const different = script.segments.filter((s) => said(s.id) !== splitSentences(s.text).join(' ').split(/\s+/).join(' '));
  const hidden = timeline.subtitles?.hiddenUntil ?? [];
  const early = hidden.filter((h) => cues.some((c) => c.segmentId === h.segmentId && c.start < h.frame / script.fps));
  const parsed = parseSrt(srt);
  const sameSrt = parsed.length === cues.length && parsed.every((p, i) => p.text === cues[i].lines.map((l) => l.map((w) => w.text).join(' ')).join(' ') && Math.abs(p.start - cues[i].start) < 0.002 && Math.abs(p.end - cues[i].end) < 0.002);
  return [
    check('subtitle-times', ordered && wordsOrdered, `${cues.length} panels, ${words.length} words in order, none overlapping`),
    check('subtitle-range', cues.length > 0 && cues[0].start >= 0 && cues[cues.length - 1].end <= seconds + 0.001, `inside the ${seconds}s of the video`),
    check('subtitle-lines', cues.every((c) => c.lines.length <= SUBTITLE_STYLE.maxLines), `at most ${SUBTITLE_STYLE.maxLines} lines`),
    check('subtitle-text', different.length === 0, different.length ? `differs from the script: ${different.map((s) => s.id).join(', ')}` : 'every word of the script, in order'),
    check('subtitle-reveal', early.length === 0, early.length ? `shown before the reveal: ${early.map((h) => h.segmentId).join(', ')}` : `${hidden.length} protected lines`),
    check('srt', sameSrt, 'SRT has the same panels and times'),
  ];
}

type Expected = { source: MediaSource; original: MediaProbe; voice: Pcm; settings: MediaSettings; workDir: string };

async function checkCommon(file: string, { source, original, voice, settings, workDir }: Expected): Promise<{ checks: Check[]; probe: MediaProbe }> {
  const probe = await probeMedia(file, settings);
  const [v, a, o] = [probe.video, probe.audio, original.video!];
  const loudness = await measureLoudness(file, settings);
  const boxes = mp4Boxes(file);
  // Mono 24 kHz, like the voice track the script was placed on.
  const pcm = path.join(workDir, 'delivered.pcm');
  let sync = { lagSeconds: NaN, correlation: 0 };
  try {
    await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-y', '-i', file, '-map', '0:a:0', '-af', `aresample=async=1:first_pts=0,aresample=8000,pan=mono|c0=c0`, '-f', 'f32le', pcm], { timeoutMs: settings.timeoutMs });
    const raw = readFileSync(pcm);
    const delivered = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length - (raw.length % 4)));
    const step = voice.sampleRate / 8000;
    const expected = new Float32Array(Math.floor(voice.samples.length / step));
    for (let i = 0; i < expected.length; i++) expected[i] = (voice.samples[i * step] + (voice.samples[i * step + 1] ?? 0) + (voice.samples[i * step + 2] ?? 0)) / 3;
    sync = compareTracks(expected, delivered, 8000);
  } finally {
    rmSync(pcm, { force: true });
  }
  return {
    probe,
    checks: [
      check('container', probe.streams === 2 && probe.format.includes('mp4') && boxes.indexOf('moov') >= 0 && boxes.indexOf('moov') < boxes.indexOf('mdat'), 'MP4 with one video and one audio stream, ready to stream (faststart)'),
      check('video-format', v?.codec === 'h264' && v.width === o.width && v.height === o.height && v.pixelFormat === VIDEO.pixelFormat && v.fps === o.fps, `${v?.codec} ${v?.width}x${v?.height} ${v?.fps} fps ${v?.pixelFormat}`),
      check('frames', v?.frames === o.frames, `${v?.frames} frames, ${o.frames} in the original`),
      check('duration', Math.abs(probe.duration - original.duration) <= DURATION_TOLERANCE && Math.abs((a?.duration ?? 0) - original.duration) <= DURATION_TOLERANCE, `${probe.duration}s (audio ${a?.duration}s), original ${original.duration}s`),
      check('audio-format', a?.codec === 'aac' && a.sampleRate === AUDIO.sampleRate && a.channels === AUDIO.channels, `${a?.codec} ${a?.sampleRate} Hz, ${a?.channels} channels`),
      check('loudness', Math.abs(loudness.integratedLufs - AUDIO.targetLufs) <= AUDIO.toleranceLu, `${loudness.integratedLufs} LUFS (target ${AUDIO.targetLufs})`),
      check('true-peak', loudness.truePeakDb <= AUDIO.truePeakDb, `${loudness.truePeakDb} dBTP (ceiling ${AUDIO.truePeakDb})`),
      check('audio-sync', Math.abs(sync.lagSeconds) <= 0.01 && sync.correlation >= 0.95, `voice ${Math.round(sync.lagSeconds * 1000)} ms from its place, similarity ${sync.correlation.toFixed(3)}`),
      check('original-untouched', fileSha256(source.files.video) === source.videoSha256, 'the source MP4 still has its SHA-256'),
    ],
  };
}

export async function checkNarrated(file: string, expected: Expected): Promise<Check[]> {
  const { settings, source } = expected;
  const { checks } = await checkCommon(file, expected);
  const [before, after] = [await streamHash(source.files.video, 'v', settings), await streamHash(file, 'v', settings)];
  return [...checks, check('video-stream-identical', before === after, `video stream SHA-256 ${after.slice(0, 16)}…`)];
}

/** Lowest similarity accepted outside the panels, dB. A shifted or changed frame falls far below. */
const MIN_PSNR = 32;

export async function checkSubtitled(file: string, narrated: string, cues: Placed[], expected: Expected): Promise<Check[]> {
  const { settings, source, workDir } = expected;
  const { fps } = source.script;
  const { checks } = await checkCommon(file, expected);
  const sameAudio = existsSync(narrated) && (await streamHash(file, 'a', settings)) === (await streamHash(narrated, 'a', settings));

  // Every frame against the original, with the panels painted over in both.
  const { width: w } = expected.original.video!;
  const boxes = cues.map((c) => {
    const half = Math.ceil(c.width / 2) + SUBTITLE_STYLE.panel.paddingX + 6;
    return { x: Math.max(0, w / 2 - half), y: Math.max(0, Math.round(c.y - c.height / 2) - 6), w: half * 2, h: c.height + 12, from: Math.floor(c.start * fps) - 1, to: Math.ceil(c.end * fps) + 1 };
  });
  const mask = boxes.map((b) => `drawbox=x=${b.x}:y=${b.y}:w=${b.w}:h=${b.h}:color=black:t=fill:enable='between(n,${b.from},${b.to})'`).join(',');
  const stats = path.join(workDir, 'psnr.log');
  await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-i', path.resolve(file), '-i', path.resolve(source.files.video), '-filter_complex', `[0:v]${mask}[a];[1:v]${mask}[b];[a][b]psnr=stats_file=psnr.log`, '-an', '-f', 'null', '-'], { timeoutMs: settings.timeoutMs, cwd: workDir });
  const psnr = [...readFileSync(stats, 'utf8').matchAll(/psnr_avg:(\S+)/g)].map((m) => (m[1] === 'inf' ? 100 : Number(m[1])));
  const lowest = Math.min(...psnr);

  // The panels themselves: one frame in the middle of a word of each cue.
  const tall = Math.max(...cues.map((c) => c.height));
  const samples = cues.map((c) => {
    const words = c.lines.flat();
    const word = words.reduce((a, b) => (b.end - b.start > a.end - a.start ? b : a));
    return { cue: c, frame: Math.min(Math.round(((word.start + word.end) / 2) * fps), expected.original.video!.frames - 1), top: Math.round((c.y - tall / 2) / 2) * 2 };
  });
  const y = samples.reduceRight((rest, s) => `if(eq(n,${s.frame}),${s.top},${rest})`, '0');
  await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-y', '-i', path.resolve(file), '-vf', `crop=${w}:${tall}:0:'${y}',select='${samples.map((s) => `eq(n,${s.frame})`).join('+')}',format=rgb24`, '-fps_mode', 'passthrough', '-f', 'rawvideo', 'panels.rgb'], { timeoutMs: settings.timeoutMs, cwd: workDir });
  const pixels = readFileSync(path.join(workDir, 'panels.rgb'));
  const size = w * tall * 3;
  const near = (at: number, hex: string) => [1, 3, 5].every((i, c) => Math.abs(pixels[at + c] - parseInt(hex.slice(i, i + 2), 16)) <= 24);
  const missing = samples.filter((s, i) => {
    let [white, gold, dark] = [0, 0, 0];
    const half = Math.round(s.cue.width / 2) + SUBTITLE_STYLE.panel.paddingX - 4;
    const top = Math.round((tall - s.cue.height) / 2) + 4;
    let total = 0;
    for (let row = top; row < top + s.cue.height - 8; row++)
      for (let x = w / 2 - half; x < w / 2 + half; x++) {
        const at = i * size + (row * w + x) * 3;
        total++;
        if (near(at, SUBTITLE_STYLE.colors.text)) white++;
        else if (near(at, SUBTITLE_STYLE.colors.current)) gold++;
        else if (pixels[at] + pixels[at + 1] + pixels[at + 2] < 3 * 80) dark++;
      }
    const onlyOne = s.cue.lines.flat().length === 1;
    return gold < 40 || (!onlyOne && white < 40) || dark / total < 0.4;
  });
  return [
    ...checks,
    check('same-audio', sameAudio, 'same audio stream as the narrated video'),
    check('picture-outside-subtitles', psnr.length === expected.original.video!.frames && lowest >= MIN_PSNR, `${psnr.length} frames compared, lowest similarity ${lowest.toFixed(1)} dB (minimum ${MIN_PSNR})`),
    check('subtitles-visible', pixels.length === size * samples.length && missing.length === 0, missing.length ? `not readable in: ${missing.map((m) => m.cue.segmentId).join(', ')}` : `${samples.length} panels found with the spoken word in gold on a dark panel`),
  ];
}
