import { readFileSync } from 'node:fs';

/**
 * CPU and memory of the whole container, as the kernel counts them (cgroup v2 or v1). On Cloud Run the files written to
 * disk are in this memory too. null = the machine does not say.
 */
const number = (...files: string[]): number | null => {
  for (const file of files) {
    try {
      const value = Number(readFileSync(file, 'utf8').trim());
      if (Number.isFinite(value)) return value;
    } catch {
      /* other cgroup version */
    }
  }
  return null;
};
const V1 = '/sys/fs/cgroup/memory';
const V2 = '/sys/fs/cgroup';
const field = (file: string, key: string): number | null => {
  try {
    return Number(new RegExp(`^${key} (\\d+)$`, 'm').exec(readFileSync(file, 'utf8'))?.[1] ?? NaN);
  } catch {
    return null;
  }
};
const MIB = 1024 * 1024;

export function cpuSeconds(): number | null {
  const micros = field(`${V2}/cpu.stat`, 'usage_usec');
  if (micros !== null && Number.isFinite(micros)) return micros / 1e6;
  const nanos = number('/sys/fs/cgroup/cpuacct/cpuacct.usage', '/sys/fs/cgroup/cpu,cpuacct/cpuacct.usage');
  return nanos === null ? null : nanos / 1e9;
}
/** Memory that can't be given back: what counts against the limit, without the cache of files on a real disk. */
function memoryMiB(): number | null {
  const used = number(`${V2}/memory.current`, `${V1}/memory.usage_in_bytes`);
  if (used === null) return null;
  const cache = field(`${V2}/memory.stat`, 'inactive_file') ?? field(`${V1}/memory.stat`, 'total_inactive_file') ?? 0;
  return Math.round((used - (cache || 0)) / MIB);
}
/** Limit of the container, null when there is none (the kernel then answers "max" or a huge number). */
export function memoryLimitMiB(): number | null {
  const limit = number(`${V2}/memory.max`, `${V1}/memory.limit_in_bytes`);
  return limit === null || limit > 2 ** 50 ? null : Math.round(limit / MIB);
}

export type Usage = { seconds: number; cpuSeconds: number | null; peakMemoryMiB: number | null };
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Samples the memory for the whole run and splits time, CPU and peak by phase. */
export class Meter {
  private readonly begin = { at: performance.now(), cpu: cpuSeconds() };
  private peak = memoryMiB();
  private phasePeak = this.peak;
  private readonly timer = setInterval(() => this.sample(), 200);
  constructor() {
    this.timer.unref();
  }
  private sample(): void {
    const now = memoryMiB();
    if (now === null) return;
    this.peak = Math.max(this.peak ?? 0, now);
    this.phasePeak = Math.max(this.phasePeak ?? 0, now);
  }
  private usage(from: { at: number; cpu: number | null }, peak: number | null): Usage {
    const cpu = cpuSeconds();
    return { seconds: r2((performance.now() - from.at) / 1000), cpuSeconds: cpu === null || from.cpu === null ? null : r2(cpu - from.cpu), peakMemoryMiB: peak };
  }
  /** Starts a phase; the returned function closes it. */
  phase(): () => Usage {
    this.phasePeak = memoryMiB();
    const from = { at: performance.now(), cpu: cpuSeconds() };
    return () => {
      this.sample();
      return this.usage(from, this.phasePeak);
    };
  }
  total(): Usage {
    this.sample();
    return this.usage(this.begin, this.peak);
  }
  stop(): void {
    clearInterval(this.timer);
  }
}
