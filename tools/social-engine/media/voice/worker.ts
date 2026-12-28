import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { MODEL, PYTHON_PACKAGES, VOICE, type MediaSettings } from '../config';
import { ProcessError, trackChild } from '../process';

export const WORKER_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'kokoro_worker.py');

export type Phonemized = { id: string; phonemes: string; words: string[] };
export type Synthesized = { id: string; samples: number; sampleRate: number; edges: number[]; seconds: number };

/** What the voice stage needs from a TTS engine (the tests use a fake one). */
export type Synthesizer = {
  phonemize(items: { id: string; text: string; words: string[] }[]): Promise<Phonemized[]>;
  synthesize(item: { id: string; phonemes: string; out: string }): Promise<Synthesized>;
  /** Seconds spent loading the model (0 until the first line). */
  loadSeconds(): number;
  close(): Promise<void>;
};

/** Starts the Kokoro worker. The model itself is loaded at the first synthesis. */
export async function startKokoro(settings: MediaSettings): Promise<Synthesizer> {
  const child = spawn(
    settings.python,
    [WORKER_FILE, '--model', path.join(settings.modelDir, MODEL.files.model.name), '--voices', path.join(settings.modelDir, MODEL.files.voices.name), '--threads', String(settings.threads)],
    { shell: false, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, PYTHONDONTWRITEBYTECODE: '1', PYTHONNOUSERSITE: '1', PHONEMIZER_ESPEAK_LIBRARY: '' } },
  ) as ChildProcessWithoutNullStreams;
  trackChild(child);
  let log = '';
  let load = 0;
  let waiting: { resolve: (reply: Record<string, unknown>) => void; reject: (err: Error) => void } | null = null;
  const failWith = (message: string) => {
    waiting?.reject(new ProcessError(`${message}${log.trim() ? `\n${log.trim().split('\n').slice(-6).join('\n')}` : ''}`));
    waiting = null;
  };
  let gone: string | null = null;
  child.stderr.setEncoding('utf8').on('data', (d: string) => (log = (log + d).slice(-16 * 1024)));
  child.stdin.on('error', () => undefined);
  child.once('error', (err) => failWith((gone = `voice worker: cannot start ${settings.python} (${err.message}). Run: npm run social:media -- setup`)));
  child.once('close', (code, signal) => failWith((gone ??= `voice worker stopped (${signal ?? `exit ${code}`})`)));
  createInterface({ input: child.stdout }).on('line', (line) => {
    const reply = JSON.parse(line) as Record<string, unknown>;
    if (reply.ok) waiting?.resolve(reply);
    else waiting?.reject(new ProcessError(`voice worker: ${String(reply.error)}`));
    waiting = null;
  });

  const ask = (request: Record<string, unknown>): Promise<Record<string, unknown>> =>
    new Promise((resolve, reject) => {
      if (gone) return reject(new ProcessError(gone));
      const timer = setTimeout(() => {
        failWith(`voice worker: no reply after ${settings.timeoutMs / 1000}s`);
        child.kill('SIGKILL');
      }, settings.timeoutMs);
      const done = <T>(fn: (v: T) => void) => (v: T) => {
        clearTimeout(timer);
        fn(v);
      };
      waiting = { resolve: done(resolve), reject: done(reject) };
      child.stdin.write(`${JSON.stringify(request)}\n`);
    });

  const { packages } = (await ask({ op: 'info' })) as { packages: Record<string, string> };
  const wrong = Object.entries(PYTHON_PACKAGES).filter(([name, version]) => packages[name] !== version);
  if (wrong.length) {
    child.kill('SIGKILL');
    throw new ProcessError(`voice worker: expected ${wrong.map(([n, v]) => `${n} ${v} (found ${packages[n] ?? 'none'})`).join(', ')}. Run: npm run social:media -- setup`);
  }
  return {
    phonemize: async (items) => (await ask({ op: 'phonemize', lang: VOICE.language, items })).items as Phonemized[],
    synthesize: async (item) => {
      const reply = await ask({ op: 'synthesize', voice: VOICE.name, speed: VOICE.speed, items: [item] });
      load = Number(reply.loadSeconds);
      return (reply.items as Synthesized[])[0];
    },
    loadSeconds: () => load,
    close: () =>
      new Promise((resolve) => {
        if (gone || child.exitCode !== null) return resolve();
        child.once('close', () => resolve());
        child.stdin.end();
      }),
  };
}
