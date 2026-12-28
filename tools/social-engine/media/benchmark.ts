import { readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { cpus, totalmem } from 'node:os';
import path from 'node:path';
import { safeJoin, writeJsonAtomic } from '../pipeline/fs';
import { MEDIA_FILES, runMedia, type MediaOptions } from './pipeline';
import type { SourceFiles } from './source';

/**
 * Real cost of a run on this machine: wall time, CPU and memory of every stage, first without any cache and
 * then unchanged. Linux only (/proc). Inside a container the kernel's own peak is reported too.
 */
export type BenchmarkOptions = MediaOptions;
type Sample = { wallSeconds: number; cpuSeconds: number; peakRssMiB: number };

const TICKS = 100; // USER_HZ on Linux
const PAGE = 4096;
const statOf = (pid: number | string): string[] => {
  const line = readFileSync(`/proc/${pid}/stat`, 'utf8');
  return line.slice(line.lastIndexOf(')') + 2).split(' ');
};

/** Resident memory of this process and everything it started. */
function treeRss(): number {
  const parents = new Map<number, number>();
  const rss = new Map<number, number>();
  for (const name of readdirSync('/proc')) {
    if (!/^\d+$/.test(name)) continue;
    try {
      const s = statOf(name);
      parents.set(Number(name), Number(s[1]));
      rss.set(Number(name), Number(s[21]) * PAGE);
    } catch {
      /* the process ended meanwhile */
    }
  }
  let total = 0;
  for (const pid of parents.keys()) {
    let at: number | undefined = pid;
    while (at && at !== process.pid) at = parents.get(at);
    if (at === process.pid) total += rss.get(pid) ?? 0;
  }
  return total;
}
/** CPU seconds of this process and of its finished children. */
const cpuSeconds = (): number => statOf('self').slice(11, 15).reduce((t, v) => t + Number(v), 0) / TICKS;

function containerPeak(): number | null {
  for (const file of ['/sys/fs/cgroup/memory.peak', '/sys/fs/cgroup/memory/memory.max_usage_in_bytes']) {
    try {
      return Math.round(Number(readFileSync(file, 'utf8')) / 1024 / 1024);
    } catch {
      /* not this cgroup version */
    }
  }
  return null;
}

async function measured(files: SourceFiles, options: BenchmarkOptions): Promise<{ total: Sample; stages: Record<string, Sample>; status: string }> {
  const stages: Record<string, Sample> = {};
  let stagePeak = 0;
  let peak = 0;
  const timer = setInterval(() => {
    const now = treeRss();
    stagePeak = Math.max(stagePeak, now);
    peak = Math.max(peak, now);
  }, 50);
  const mib = (bytes: number) => Math.round(bytes / 1024 / 1024);
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const begin = { wall: performance.now(), cpu: cpuSeconds() };
  let start = begin;
  try {
    const result = await runMedia(files, {
      ...options,
      onStage: (stage, phase) => {
        if (phase === 'start') {
          start = { wall: performance.now(), cpu: cpuSeconds() };
          stagePeak = treeRss();
        } else stages[stage] = { wallSeconds: r2((performance.now() - start.wall) / 1000), cpuSeconds: r2(cpuSeconds() - start.cpu), peakRssMiB: mib(stagePeak) };
      },
    });
    return { status: result.status, stages, total: { wallSeconds: r2((performance.now() - begin.wall) / 1000), cpuSeconds: r2(cpuSeconds() - begin.cpu), peakRssMiB: mib(peak) } };
  } finally {
    clearInterval(timer);
  }
}

export async function benchmark(files: SourceFiles, options: BenchmarkOptions): Promise<void> {
  const cacheDir = path.join(options.cacheDir, `benchmark-${process.pid}`);
  const outRoot = path.join(options.outRoot, 'benchmark');
  const dir = safeJoin(outRoot, files.stem);
  try {
    const cold = await measured(files, { ...options, cacheDir, outRoot, fresh: true });
    const warm = await measured(files, { ...options, cacheDir, outRoot, fresh: false });
    const bytes = Object.fromEntries(Object.entries(MEDIA_FILES).map(([k, f]) => [k, statSync(path.join(dir, f)).size]));
    const report = {
      machine: { cpus: cpus().length, cpu: cpus()[0]?.model ?? 'unknown', memoryMiB: Math.round(totalmem() / 1024 / 1024), threads: options.settings.threads, containerPeakMiB: containerPeak() },
      note: 'peakRssMiB sums the resident memory of every process (shared pages counted once per process), sampled every 50 ms',
      source: { stem: files.stem, bytes: statSync(files.video).size },
      cold,
      warm,
      bytes,
    };
    writeJsonAtomic(path.join(dir, 'reports', 'benchmark.json'), report);
    console.log(JSON.stringify(report, null, 2));
  } finally {
    rmSync(cacheDir, { recursive: true, force: true });
  }
}
