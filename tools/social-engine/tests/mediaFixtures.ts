/** Shared by the media tests: a voice that needs no model, and a real batch output to work on. */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { writeWav } from '../media/audio';
import type { SourceFiles } from '../media/source';
import type { Synthesizer } from '../media/voice/worker';
import { runBatch, type ItemRenderer } from '../pipeline/batch';
import { pipelineDirs, type PipelineDirs } from '../pipeline/dirs';
import { enqueueMany } from '../pipeline/enqueue';

const roots: string[] = [];
export const sandbox = (): PipelineDirs => {
  const root = mkdtempSync(path.join(tmpdir(), 'social-media-'));
  roots.push(root);
  return pipelineDirs(root);
};
export const cleanSandboxes = (): void => roots.forEach((r) => rmSync(r, { recursive: true, force: true }));

const DIGITS = 'zowtrfiveghn';
const sounds = (word: string) => word.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\d/g, (d) => DIGITS[Number(d)]).replace(/[^a-z]/g, '') || 'a';

/** Every letter is a phoneme of 50 ms; the sound is a tone. `speed` stretches it, `calls` counts what is really said. */
export function fakeVoice(options: { speed?: number; failAt?: number; scramble?: boolean } = {}) {
  const said: string[] = [];
  let starts = 0;
  const voice: Synthesizer = {
    phonemize: async (items) =>
      items.map((i) => ({ id: i.id, phonemes: options.scramble ? 'q'.repeat(i.text.length) : `${i.words.map(sounds).join(' ')}.`, words: i.words.map(sounds) })),
    synthesize: async ({ id, phonemes, out }) => {
      if (options.failAt === said.length) throw new Error('voice stopped');
      said.push(id);
      const step = Math.round(1200 * (options.speed ?? 1));
      const count = [...phonemes].length;
      const samples = Float32Array.from({ length: (count + 2) * step }, (_, n) => (n < step || n > (count + 1) * step ? 0 : 0.4 * Math.sin((2 * Math.PI * (180 + 40 * (Math.floor(n / step) % 5)) * n) / 24_000)));
      writeWav(out, { samples, sampleRate: 24_000 });
      return { id, samples: samples.length, sampleRate: 24_000, edges: Array.from({ length: count + 1 }, (_, i) => (i + 1) * step), seconds: 0.01 };
    },
    loadSeconds: () => 0,
    close: async () => undefined,
  };
  return { said, starts: () => starts, start: async () => (starts++, voice) };
}

export const MIKASA = { template: 'guessCharacter', anime: 'attackontitan', subject: 'mikasa-ackerman' };
/** The files a real batch writes for one content, with the MP4 drawn by `render`. */
export async function rendered(dirs: PipelineDirs, content: Record<string, unknown>, render: ItemRenderer['render']): Promise<SourceFiles> {
  await enqueueMany(dirs, [content], { now: () => '2026-10-01T12:00:00.000Z' });
  const result = await runBatch({ dirs, now: () => '2026-10-01T12:00:00.000Z', createRenderer: async () => ({ render, renderCover: async (_p, out) => writeFileSync(out, 'cover') }) });
  assert.equal(result.rendered.length, 1, JSON.stringify(result.failed));
  mkdirSync(dirs.output, { recursive: true });
  const { findSource, listSources } = await import('../media/source');
  const [{ renderId }] = listSources(dirs.output);
  return findSource(dirs.output, renderId);
}
