import type { JobReport } from './job';
import type { ObjectStore } from './store';

/** Reports of the runs started in a month (`2026-12`) or on a day, several at a time. */
export async function readReports(store: ObjectStore, lane: string, when: string): Promise<JobReport[]> {
  const names = (await store.list(`${lane}/executions/${when}`)).map((o) => o.name);
  const reports: JobReport[] = [];
  for (let i = 0; i < names.length; i += 8) {
    for (const found of await Promise.all(names.slice(i, i + 8).map((n) => store.read(n)))) if (found) reports.push(JSON.parse(found.text) as JobReport);
  }
  return reports;
}

/** Totals of many job reports: what ran, how it ended, what it used. Rates are of the reports given, nothing is estimated. */
export function summarize(reports: JobReport[]) {
  const ended = reports.filter((r) => r.status !== 'RUNNING');
  const sum = (list: JobReport[], of: (r: JobReport) => number | null | undefined) => list.reduce((t, r) => t + (of(r) ?? 0), 0);
  const seconds = ended.map((r) => r.total?.seconds ?? 0);
  const count = (key: (r: JobReport) => string) => ended.reduce<Record<string, number>>((all, r) => ({ ...all, [key(r)]: (all[key(r)] ?? 0) + 1 }), {});
  const errors = ended.filter((r) => r.status !== 'SUCCESS');
  const r1 = (n: number) => Math.round(n * 10) / 10;
  return {
    runs: reports.length,
    /** Started and never ended: killed (out of memory, machine lost) or still running. */
    unfinished: reports.length - ended.length,
    byStatus: count((r) => r.status),
    byProfile: count((r) => r.profile),
    renders: new Set(ended.filter((r) => r.status === 'SUCCESS').map((r) => r.runKey)).size,
    retries: reports.filter((r) => r.attempt > 0).length,
    seconds: { average: ended.length ? r1(sum(ended, (r) => r.total?.seconds) / ended.length) : 0, longest: r1(Math.max(0, ...seconds)) },
    peakMemoryMiB: Math.max(0, ...ended.map((r) => r.total?.peakMemoryMiB ?? 0)),
    billable: { vcpuSeconds: Math.round(sum(ended, (r) => r.billable?.vcpuSeconds)), gibSeconds: Math.round(sum(ended, (r) => r.billable?.gibSeconds)) },
    cache: { hits: sum(ended, (r) => r.cache.hits), misses: sum(ended, (r) => r.cache.misses) },
    transfer: { uploadedBytes: sum(ended, (r) => r.transfer?.uploadedBytes), downloadedBytes: sum(ended, (r) => r.transfer?.downloadedBytes) },
    uploadErrors: errors.filter((r) => /^(upload|write) |Cloud Storage/.test(r.error ?? '')).length,
    errors: errors.map((r) => ({ startedAt: r.startedAt, renderId: r.renderId, status: r.status, error: r.error })),
  };
}
