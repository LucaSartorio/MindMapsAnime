import type { Lane } from './config';
import { LANES } from './config';
import type { ObjectStore } from './store';
import { readReports, summarize } from './summary';

/**
 * What a month uses, next to what is free. List prices in US dollars for europe-west1, read on the pages of Google on the
 * day below: they change, and taxes, credits and the use of other projects are not here. The free quota belongs to the
 * billing account, not to this project: what is left of it is not knowable from here.
 */
export const PRICES = {
  readOn: '2026-12-28',
  run: { vcpuSecond: 0.000018, gibSecond: 0.000002, free: { vcpuSeconds: 240_000, gibSeconds: 450_000 } },
  /** No free gigabytes in Europe: those are only for us-central1, us-east1 and us-west1. The highest of the figures found for Belgium. */
  storageGibMonth: 0.025,
  registryGibMonth: 0.1,
  registryFreeGib: 0.5,
} as const;
const GIB = 1024 ** 3;
const usd = (n: number) => Math.round(n * 1000) / 1000;

/** Cost of the machine if nothing were free, and if this were the only use of the free quota. */
export function computeCost({ vcpuSeconds, gibSeconds }: { vcpuSeconds: number; gibSeconds: number }) {
  const { vcpuSecond, gibSecond, free } = PRICES.run;
  return {
    listUsd: usd(vcpuSeconds * vcpuSecond + gibSeconds * gibSecond),
    afterFreeQuotaUsd: usd(Math.max(0, vcpuSeconds - free.vcpuSeconds) * vcpuSecond + Math.max(0, gibSeconds - free.gibSeconds) * gibSecond),
    shareOfFreeQuota: { vcpu: Math.round((vcpuSeconds / free.vcpuSeconds) * 1000) / 10, memory: Math.round((gibSeconds / free.gibSeconds) * 1000) / 10 },
  };
}

/** Measured: seconds of the reports, bytes that are in the bucket now. Nothing is a bill. */
export async function monthlyReport(store: ObjectStore, lane: Lane, month: string) {
  const own = summarize(await readReports(store, lane, `${month}-`));
  let vcpuSeconds = 0;
  let gibSeconds = 0;
  for (const l of LANES) {
    const { billable } = l === lane ? own : summarize(await readReports(store, l, `${month}-`));
    vcpuSeconds += billable.vcpuSeconds;
    gibSeconds += billable.gibSeconds;
  }
  const objects = await store.list('');
  const bytes: Record<string, number> = {};
  for (const o of objects) bytes[o.name.split('/')[0]] = (bytes[o.name.split('/')[0]] ?? 0) + o.bytes;
  const total = objects.reduce((t, o) => t + o.bytes, 0);
  return {
    month,
    lane,
    ...own,
    cost: {
      note: `list prices of ${PRICES.readOn}, all lanes; without start-up time of the containers, taxes and other projects`,
      compute: computeCost({ vcpuSeconds, gibSeconds }),
      storageNow: { objects: objects.length, gib: Math.round((total / GIB) * 1000) / 1000, usdPerMonth: usd((total / GIB) * PRICES.storageGibMonth), bytesByFolder: bytes },
    },
  };
}
