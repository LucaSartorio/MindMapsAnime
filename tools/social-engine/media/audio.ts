import { readFileSync, writeFileSync } from 'node:fs';
import type { AudioCue } from '../narration/sync';

/** Mono 32-bit float WAV, the format of the synthesized lines. */
export type Pcm = { samples: Float32Array; sampleRate: number };

export function readWav(file: string): Pcm {
  const data = readFileSync(file);
  if (data.toString('latin1', 0, 4) !== 'RIFF' || data.toString('latin1', 8, 12) !== 'WAVE') throw new Error(`not a WAV file: ${file}`);
  let sampleRate = 0;
  for (let at = 12; at + 8 <= data.length; ) {
    const id = data.toString('latin1', at, at + 4);
    const size = data.readUInt32LE(at + 4);
    const body = data.subarray(at + 8, at + 8 + size);
    if (id === 'fmt ') {
      if (body.readUInt16LE(0) !== 3 || body.readUInt16LE(2) !== 1 || body.readUInt16LE(14) !== 32) throw new Error(`not a mono float WAV: ${file}`);
      sampleRate = body.readUInt32LE(4);
    } else if (id === 'data') {
      if (body.length < size || !sampleRate) throw new Error(`truncated WAV: ${file}`);
      // Copied: the block may not start on a multiple of 4 bytes.
      return { samples: new Float32Array(body.buffer.slice(body.byteOffset, body.byteOffset + size)), sampleRate };
    }
    at += 8 + size + (size % 2);
  }
  throw new Error(`WAV without data: ${file}`);
}

export function writeWav(file: string, { samples, sampleRate }: Pcm): void {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'latin1');
  header.writeUInt32LE(36 + samples.byteLength, 4);
  header.write('WAVEfmt ', 8, 'latin1');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(3, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(32, 34);
  header.write('data', 36, 'latin1');
  header.writeUInt32LE(samples.byteLength, 40);
  writeFileSync(file, Buffer.concat([header, Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength)]));
}

export type Levels = { peak: number; rms: number };
export function levels(samples: Float32Array): Levels {
  let peak = 0;
  let sum = 0;
  for (const s of samples) {
    peak = Math.max(peak, Math.abs(s));
    sum += s * s;
  }
  return { peak, rms: Math.sqrt(sum / Math.max(1, samples.length)) };
}

/** One track as long as the video, every line at its cue. Lines never overlap (`syncToAudio`). */
export function placeLines(lines: Map<string, Pcm>, cues: AudioCue[], seconds: number): Pcm {
  const sampleRate = [...lines.values()][0]?.sampleRate;
  if (!sampleRate) throw new Error('no lines to place');
  const track = new Float32Array(Math.round(seconds * sampleRate));
  for (const cue of cues) {
    const line = lines.get(cue.id);
    if (!line || line.sampleRate !== sampleRate) throw new Error(`no usable audio for ${cue.id}`);
    const at = Math.round(cue.startSeconds * sampleRate);
    if (at + line.samples.length > track.length) throw new Error(`${cue.id} ends after the video`);
    track.set(line.samples, at);
  }
  return { samples: track, sampleRate };
}

/** Lag (seconds) and similarity of two mono tracks: proves the delivered audio starts where it should. */
export function compareTracks(a: Float32Array, b: Float32Array, sampleRate: number, maxLag = 0.05): { lagSeconds: number; correlation: number } {
  const span = Math.round(maxLag * sampleRate);
  const n = Math.min(a.length, b.length);
  let best = { lagSeconds: 0, correlation: -1 };
  for (let lag = -span; lag <= span; lag++) {
    let ab = 0;
    let aa = 0;
    let bb = 0;
    for (let i = Math.max(0, -lag); i < n && i + lag < n; i++) {
      ab += a[i] * b[i + lag];
      aa += a[i] * a[i];
      bb += b[i + lag] * b[i + lag];
    }
    const correlation = ab / (Math.sqrt(aa * bb) || 1);
    if (correlation > best.correlation) best = { lagSeconds: lag / sampleRate, correlation };
  }
  return best;
}
