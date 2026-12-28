import { spawn, type ChildProcess } from 'node:child_process';

/**
 * External programs (FFmpeg, FFprobe, the Python worker): started without a shell, with a time limit, and
 * stopped together with this process. Arguments are always arrays built by the engine.
 */
export class ProcessError extends Error {}

const running = new Set<ChildProcess>();
export function trackChild(child: ChildProcess): void {
  running.add(child);
  child.once('close', () => running.delete(child));
}
export function stopChildren(): void {
  for (const child of running) child.kill('SIGKILL');
}

/** Ends the run cleanly on SIGTERM/SIGINT (Cloud Run sends SIGTERM 10 s before stopping a container). */
export function handleSignals(cleanup: () => void): void {
  for (const [signal, code] of [['SIGTERM', 143], ['SIGINT', 130]] as const)
    process.once(signal, () => {
      stopChildren();
      cleanup();
      console.error(`✖ interrupted by ${signal}: finished stages are kept, run the same command to resume`);
      process.exit(code);
    });
}

export type RunOptions = { timeoutMs: number; cwd?: string; maxOutput?: number };

export function run(command: string, args: string[], options: RunOptions): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: options.cwd, stdio: ['ignore', 'pipe', 'pipe'], shell: false });
    trackChild(child);
    const max = options.maxOutput ?? 8 * 1024 * 1024;
    let stdout = '';
    let stderr = '';
    let failure: string | null = null;
    const stop = (why: string) => {
      failure ??= why;
      child.kill('SIGKILL');
    };
    const timer = setTimeout(() => stop(`no result after ${options.timeoutMs / 1000}s`), options.timeoutMs);
    child.stdout.setEncoding('utf8').on('data', (d: string) => {
      stdout += d;
      if (stdout.length > max) stop('too much output');
    });
    // Only the end of the log matters (FFmpeg's summary or the error).
    child.stderr.setEncoding('utf8').on('data', (d: string) => (stderr = (stderr + d).slice(-256 * 1024)));
    child.once('error', (err) => {
      clearTimeout(timer);
      reject(new ProcessError((err as NodeJS.ErrnoException).code === 'ENOENT' ? `${command} not found` : `${command}: ${err.message}`));
    });
    child.once('close', (code, signal) => {
      clearTimeout(timer);
      if (failure || code !== 0) {
        const tail = stderr.trim().split('\n').slice(-6).join('\n');
        reject(new ProcessError(`${command} failed (${failure ?? signal ?? `exit ${code}`})${tail ? `\n${tail}` : ''}`));
      } else resolve({ stdout, stderr });
    });
  });
}
