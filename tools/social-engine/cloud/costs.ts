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
  /** Per 1,000 requests to the bucket; free ones only outside Europe. */
  storageWrites: 0.005,
  storageReads: 0.0004,
  /** From the bucket to a machine outside Google Cloud, per GiB. */
  egressGib: 0.12,
  secretVersion: 0.06,
  freeSecretVersions: 6,
} as const;
/** What the reports can't measure. Sizes measured once on a local registry, the rest counted on the workflows. */
export const ASSUMED = { registryGib: 2.6, writes: 20_000, reads: 100_000, deployments: { runs: 30, seconds: 60, cpus: 2, gib: 4 }, secretVersions: 1 } as const;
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

export type CostLine = { item: string; quantity: string; basis: 'measured' | 'assumed'; listUsd: number; freeTier: string | null; afterFreeUsd: number };
/** Lines of a whole month. `measured` ones are what happened so far, carried on at the same pace to the end of the month. */
export function costBook(m: { vcpuSeconds: number; gibSeconds: number; archiveSeconds: number; bucketGib: number; elapsedDays: number; daysInMonth: number }) {
  const pace = m.daysInMonth / Math.max(1, Math.min(m.elapsedDays, m.daysInMonth));
  const { run } = PRICES;
  const d = ASSUMED.deployments;
  // The archive runs on 1 vCPU and 1 GiB. One quota for all of Cloud Run.
  const uses = [
    { item: 'Cloud Run: videos', basis: 'measured' as const, vcpu: m.vcpuSeconds * pace, gib: m.gibSeconds * pace },
    { item: 'Cloud Run: archive', basis: 'measured' as const, vcpu: m.archiveSeconds * pace, gib: m.archiveSeconds * pace },
    { item: 'Cloud Run: checks of the deployments', basis: 'assumed' as const, vcpu: d.runs * d.seconds * d.cpus, gib: d.runs * d.seconds * d.gib },
  ];
  let freeCpu: number = run.free.vcpuSeconds;
  let freeGib: number = run.free.gibSeconds;
  const lines: CostLine[] = uses.map(({ item, basis, vcpu, gib }) => {
    const cpu = Math.max(0, vcpu - freeCpu);
    const mem = Math.max(0, gib - freeGib);
    freeCpu = Math.max(0, freeCpu - vcpu);
    freeGib = Math.max(0, freeGib - gib);
    return { item, quantity: `${Math.round(vcpu)} vCPU-s, ${Math.round(gib)} GiB-s`, basis, listUsd: usd(vcpu * run.vcpuSecond + gib * run.gibSecond), freeTier: `${run.free.vcpuSeconds} vCPU-s and ${run.free.gibSeconds} GiB-s a month, shared by the billing account`, afterFreeUsd: usd(cpu * run.vcpuSecond + mem * run.gibSecond) };
  });
  const line = (item: string, basis: CostLine['basis'], quantity: string, list: number, freeTier: string | null = null, after = list) => void lines.push({ item, quantity, basis, listUsd: usd(list), freeTier, afterFreeUsd: usd(after) });
  line('Cloud Storage: space', 'measured', `${Math.round(m.bucketGib * 1000) / 1000} GiB now`, m.bucketGib * PRICES.storageGibMonth);
  line('Cloud Storage: requests', 'assumed', `${ASSUMED.writes} writes, ${ASSUMED.reads} reads`, (ASSUMED.writes * PRICES.storageWrites + ASSUMED.reads * PRICES.storageReads) / 1000);
  line('Artifact Registry', 'assumed', `${ASSUMED.registryGib} GiB`, ASSUMED.registryGib * PRICES.registryGibMonth, `${PRICES.registryFreeGib} GiB`, Math.max(0, ASSUMED.registryGib - PRICES.registryFreeGib) * PRICES.registryGibMonth);
  line('Secret Manager', 'assumed', `${ASSUMED.secretVersions} version`, ASSUMED.secretVersions * PRICES.secretVersion, `${PRICES.freeSecretVersions} versions`, Math.max(0, ASSUMED.secretVersions - PRICES.freeSecretVersions) * PRICES.secretVersion);
  line('Transfer to Google Drive, GitHub Actions of a public repository', 'assumed', 'no price', 0);
  const total = (key: 'listUsd' | 'afterFreeUsd') => usd(lines.reduce((t, l) => t + l[key], 0));
  return { lines, projectedListUsd: total('listUsd'), projectedAfterFreeUsd: total('afterFreeUsd'), perDayListUsd: usd(total('listUsd') / m.daysInMonth) };
}
/** Never written as a zero: nobody here can read them. */
export const NOT_KNOWN = [
  'billed: Console › Billing › Reports, this project',
  'promotional credits: the same page, "Credits". They hide the price and end; the free tier above does not',
  'free tier left by the other projects of the billing account, taxes, exchange rate',
  'ChatGPT: the usage of the plan is shown only by ChatGPT',
] as const;

/** Measured: seconds of the reports, bytes that are in the bucket now. Nothing is a bill. */
export async function monthlyReport(store: ObjectStore, lane: Lane, month: string, now = new Date()) {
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
  let archiveSeconds = 0;
  for (const o of objects.filter((x) => x.name.startsWith(`archive/reports/${month}-`))) archiveSeconds += (JSON.parse((await store.read(o.name))?.text ?? '{}') as { seconds?: number }).seconds ?? 0;
  const daysInMonth = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate();
  const current = now.toISOString().startsWith(month);
  const elapsedDays = current ? now.getUTCDate() - 1 + now.getUTCHours() / 24 : daysInMonth;
  return {
    month,
    lane,
    ...own,
    cost: {
      note: `list prices of ${PRICES.readOn}, all lanes; without start-up time of the containers, taxes and other projects`,
      compute: { vcpuSeconds, gibSeconds, ...computeCost({ vcpuSeconds, gibSeconds }) },
      month: costBook({ vcpuSeconds, gibSeconds, archiveSeconds, bucketGib: total / GIB, elapsedDays, daysInMonth }),
      notKnown: NOT_KNOWN,
      storageNow: { objects: objects.length, gib: Math.round((total / GIB) * 1000) / 1000, usdPerMonth: usd((total / GIB) * PRICES.storageGibMonth), bytesByFolder: bytes },
    },
  };
}
