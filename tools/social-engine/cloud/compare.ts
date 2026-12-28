import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { compareTracks, readWav } from '../media/audio';
import type { MediaSettings } from '../media/config';
import { fileSha256 } from '../media/files';
import { MEDIA_FILES } from '../media/pipeline';
import { measureLoudness, probeMedia, streamHash } from '../media/probe';
import { run } from '../media/process';
import { loadSource, type SourceFiles } from '../media/source';

/**
 * The same video made in two places, side by side. "identical" = same bytes or same data; "equivalent" = inside the limits
 * below; "different" = a person must look at it. A limit is never a reason to accept a picture nobody has seen.
 */
export type Verdict = 'identical' | 'equivalent' | 'different';
export type Comparison = { id: string; verdict: Verdict; detail: string };
export type Side = { files: SourceFiles; mediaDir: string };

/** Lowest similarity of one frame, dB, and largest move of a word. */
export const EQUIVALENT = { psnrDb: 32, wordSeconds: 0.025, sampleDifference: 0.001, audioLagSeconds: 0.005, audioCorrelation: 0.999, loudnessLu: 0.2 } as const;

const json = (file: string): unknown => JSON.parse(readFileSync(file, 'utf8'));
const item = (id: string, identical: boolean, equivalent: boolean, detail: string): Comparison => ({ id, verdict: identical ? 'identical' : equivalent ? 'equivalent' : 'different', detail });

async function soundOf(video: string, settings: MediaSettings): Promise<Float32Array> {
  const work = mkdtempSync(path.join(tmpdir(), 'social-compare-'));
  try {
    const raw = path.join(work, 'sound.f32');
    await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-i', path.resolve(video), '-map', '0:a:0', '-af', 'aresample=8000,pan=mono|c0=c0', '-f', 'f32le', raw], { timeoutMs: settings.timeoutMs });
    const bytes = readFileSync(raw);
    return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length - (bytes.length % 4)));
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function picture(id: string, a: string, b: string, settings: MediaSettings): Promise<Comparison[]> {
  const [pa, pb] = [await probeMedia(a, settings), await probeMedia(b, settings)];
  const facts = (p: typeof pa) => [p.video?.codec, p.video?.profile, `${p.video?.width}x${p.video?.height}`, `${p.video?.fps} fps`, `${p.video?.frames} frames`, p.video?.pixelFormat, `${p.duration}s`].join(' ');
  const same = facts(pa) === facts(pb);
  const out = [item(`${id}: format`, same, false, same ? facts(pa) : `${facts(pa)} / ${facts(pb)}`)];
  if (!same) return out;
  if ((await streamHash(a, 'v', settings)) === (await streamHash(b, 'v', settings))) return [...out, item(`${id}: picture`, true, true, 'same video stream, bit by bit')];
  const work = mkdtempSync(path.join(tmpdir(), 'social-compare-'));
  try {
    await run(settings.ffmpeg, ['-v', 'error', '-nostdin', '-i', path.resolve(a), '-i', path.resolve(b), '-filter_complex', '[0:v][1:v]psnr=stats_file=psnr.log', '-an', '-f', 'null', '-'], { timeoutMs: settings.timeoutMs, cwd: work });
    const frames = [...readFileSync(path.join(work, 'psnr.log'), 'utf8').matchAll(/psnr_avg:(\S+)/g)].map((m) => (m[1] === 'inf' ? 100 : Number(m[1])));
    const lowest = Math.min(...frames);
    const average = frames.reduce((t, n) => t + n, 0) / frames.length;
    return [...out, item(`${id}: picture`, lowest === 100, lowest >= EQUIVALENT.psnrDb, `similarity ${average.toFixed(1)} dB on average, lowest ${lowest.toFixed(1)} dB at frame ${frames.indexOf(lowest)} (${frames.length} frames)`)];
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

export async function compareRenders(reference: Side, candidate: Side, settings: MediaSettings): Promise<Comparison[]> {
  const [a, b] = [loadSource(reference.files), loadSource(candidate.files)];
  const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
  const out: Comparison[] = [
    item('content', same([a.manifest.renderId, a.manifest.inputDigest], [b.manifest.renderId, b.manifest.inputDigest]), false, `${b.manifest.renderId}: same data and drawing versions`),
    item('script', same([a.script.checksum, a.script.segments], [b.script.checksum, b.script.segments]), false, `${b.script.segments.length} lines`),
    item('timeline', same(a.timeline, b.timeline), false, `${b.timeline.scenes.length} scenes, reveal at frame ${b.timeline.revealFrame}`),
    ...(await picture('original', reference.files.video, candidate.files.video, settings)),
  ];
  const at = (side: Side, name: string) => path.join(side.mediaDir, name);
  // A side without voice, or whose subtitles were blocked, must not pass for a complete one.
  const NEEDED = [MEDIA_FILES.narrated, MEDIA_FILES.words, MEDIA_FILES.srt, MEDIA_FILES.ass, MEDIA_FILES.final];
  const missing = [reference, candidate].map((side) => NEEDED.filter((f) => !existsSync(at(side, f))));
  if (missing.every((m) => m.length === NEEDED.length)) return out;
  if (missing.some((m) => m.length)) {
    const say = (m: string[]) => (m.length ? `lacks ${m.join(', ')}` : 'complete');
    return [...out, item('voice and subtitles', false, false, `reference ${say(missing[0])}; candidate ${say(missing[1])}`)];
  }

  // The voice as it came out of the model, line by line, then the track heard in the video.
  const lines = (side: Side) => readdirSync(at(side, 'audio/segments')).filter((f) => f.endsWith('.wav')).sort();
  const names = lines(reference);
  const sameLines = same(names, lines(candidate));
  const largest = !sameLines ? Infinity : Math.max(0, ...names.map((f) => {
    const [x, y] = [reference, candidate].map((side) => readWav(at(side, `audio/segments/${f}`)).samples);
    return x.length === y.length ? x.reduce((m, v, i) => Math.max(m, Math.abs(v - y[i])), 0) : Infinity;
  }));
  out.push(item('voice', largest === 0, largest <= EQUIVALENT.sampleDifference, `${names.length} lines, largest difference between two samples ${largest.toExponential(1)} of full scale`));
  const [xa, xb] = [await soundOf(at(reference, MEDIA_FILES.narrated), settings), await soundOf(at(candidate, MEDIA_FILES.narrated), settings)];
  const track = compareTracks(xa, xb, 8000);
  out.push(item('soundtrack', (await streamHash(at(reference, MEDIA_FILES.narrated), 'a', settings)) === (await streamHash(at(candidate, MEDIA_FILES.narrated), 'a', settings)), xa.length === xb.length && Math.abs(track.lagSeconds) <= EQUIVALENT.audioLagSeconds && track.correlation >= EQUIVALENT.audioCorrelation, `similarity ${track.correlation.toFixed(4)}, shift ${Math.round(track.lagSeconds * 1000)} ms`));
  const [la, lb] = [await measureLoudness(at(reference, MEDIA_FILES.narrated), settings), await measureLoudness(at(candidate, MEDIA_FILES.narrated), settings)];
  out.push(item('level', same(la, lb), Math.abs(la.integratedLufs - lb.integratedLufs) <= EQUIVALENT.loudnessLu, `${lb.integratedLufs} LUFS, peak ${lb.truePeakDb} dBTP (reference ${la.integratedLufs}, ${la.truePeakDb})`));

  type Words = { words: { text: string; start: number; end: number }[]; panels: unknown[] };
  const [ta, tb] = [json(at(reference, MEDIA_FILES.words)) as Words, json(at(candidate, MEDIA_FILES.words)) as Words];
  const sameWords = same(ta.words.map((w) => w.text), tb.words.map((w) => w.text));
  const moved = sameWords ? Math.max(0, ...ta.words.flatMap((w, i) => [Math.abs(w.start - tb.words[i].start), Math.abs(w.end - tb.words[i].end)])) : Infinity;
  out.push(item('word times', sameWords && moved === 0, moved <= EQUIVALENT.wordSeconds, `${tb.words.length} words, largest move ${Math.round(moved * 1000)} ms`));
  for (const [id, file] of [['subtitles (SRT)', MEDIA_FILES.srt], ['subtitles (style and karaoke)', MEDIA_FILES.ass]] as const) out.push(item(id, fileSha256(at(reference, file)) === fileSha256(at(candidate, file)), false, `${tb.panels.length} panels`));
  out.push(...(await picture('final', at(reference, MEDIA_FILES.final), at(candidate, MEDIA_FILES.final), settings)));
  return out;
}
