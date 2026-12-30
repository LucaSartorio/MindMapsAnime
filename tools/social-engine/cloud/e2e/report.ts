import { computeCost, PRICES } from '../costs';
import type { JobReport } from '../job';
import { E2E_CONTRACT, E2E_LIMITS, SCENARIOS, type E2eRequest } from './config';
import type { Check } from './checks';

export type Status = 'PASS' | 'FAIL' | 'SKIPPED';
export type Mode = 'Reale' | 'Simulata';
export const PHASES = [
  ['growth', 'Growth Engine', 'Reale'],
  ['render', 'Render', 'Reale'],
  ['voice', 'Voce', 'Reale'],
  ['subtitles', 'Sottotitoli', 'Reale'],
  ['storage', 'Storage', 'Reale'],
  ['drive', 'Google Drive', 'Reale'],
  ['cover', 'Copertina artistica', 'Simulata'],
  ['image', 'Post immagine', 'Simulata'],
  ['metricool', 'Metricool', 'Simulata'],
  ['security', 'Sicurezza', 'Reale'],
] as const satisfies readonly (readonly [string, string, Mode])[];
export type PhaseId = (typeof PHASES)[number][0] | 'scenario';
export type Phase = { id: PhaseId; name: string; status: Status; seconds: number | null; mode: Mode; detail: string; checks: Check[] };
export type ExecutionLine = { job: string; name: string; url: string; seconds: number | null; succeeded: boolean | null; /** What the machine of the job has. */ cpu: number; memoryGib: number };
export type DriveFileLine = { name: string; bytes: number; sha256: string; fileId: string; url: string | null };
export type Attempt = { execution: string; attempt: number; status: string; fault: string | null; error: string | null; seconds: number | null; cpuSeconds: number | null; peakMemoryMiB: number | null; cacheHits: number; cacheMisses: number; uploadedBytes: number; downloadedBytes: number; phases: { name: string; cached: boolean; seconds: number; cpuSeconds: number | null; peakMemoryMiB: number | null }[] };

export type E2eReport = {
  contract: typeof E2E_CONTRACT;
  run: string;
  /** Of the automatic test. The chain with the real ChatGPT agents is another matter: see `remaining`. */
  outcome: 'PASS' | 'FAIL';
  publishable: false;
  scenario: { name: string; title: string };
  asked: E2eRequest;
  startedAt: string;
  finishedAt: string;
  seconds: number;
  commit: { source: string; image: string | null };
  video: { renderId: string; contentType: string; how: string; results: string | null } | null;
  phases: Phase[];
  executions: ExecutionLine[];
  attempts: Attempt[];
  drive: { folder: string | null; folderUrl: string | null; files: DriveFileLine[] };
  usage: Usage;
  links: { github: string | null; cloudRun: string[] };
  /** What no program here can check. */
  remaining: string[];
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const GIB = 1024 ** 3;
/** Then Cloud Storage keeps what is deleted for a week more. */
const KEPT_DAYS = E2E_LIMITS.keepDays + 7;
export const attemptOf = (r: JobReport): Attempt => ({
  execution: r.execution, attempt: r.attempt + 1, status: r.status, fault: r.fault, error: r.error, seconds: r.total?.seconds ?? null, cpuSeconds: r.total?.cpuSeconds ?? null, peakMemoryMiB: r.total?.peakMemoryMiB ?? null,
  cacheHits: r.cache.hits, cacheMisses: r.cache.misses, uploadedBytes: r.transfer?.uploadedBytes ?? 0, downloadedBytes: r.transfer?.downloadedBytes ?? 0,
  phases: r.phases.map(({ name, cached, seconds, cpuSeconds, peakMemoryMiB }) => ({ name, cached, seconds, cpuSeconds, peakMemoryMiB })),
});

export type Usage = {
  /** From the start and end of each execution, as Cloud Run gives them, at least a minute each. */
  vcpuSeconds: number;
  gibSeconds: number;
  cpuSecondsUsed: number;
  peakMemoryMiB: number | null;
  cache: { hits: number; misses: number };
  network: { workerUploadedBytes: number; workerDownloadedBytes: number; toGitHubBytes: number; toDriveBytes: number };
  storedBytes: number;
  attempts: number;
  cost: { listUsd: number; afterFreeQuotaUsd: number; lines: { item: string; listUsd: number; afterFreeQuotaUsd: number }[]; shareOfFreeQuota: { vcpu: number; memory: number }; notes: string[] };
  /** Executions whose end is not known: their time is not in the totals. */
  notMeasured: string[];
  /** Attempts killed without a word: their CPU, memory and traffic are not in the figures of the worker. */
  interrupted: number;
};
export function usageOf({ executions, attempts, toGitHubBytes, toDriveBytes, storedBytes }: { executions: ExecutionLine[]; attempts: Attempt[]; toGitHubBytes: number; toDriveBytes: number; storedBytes: number }): Usage {
  let vcpuSeconds = 0;
  let gibSeconds = 0;
  for (const e of executions) {
    if (e.seconds === null) continue;
    const billed = Math.max(60, e.seconds);
    vcpuSeconds += billed * e.cpu;
    gibSeconds += billed * e.memoryGib;
  }
  const sum = (of: (a: Attempt) => number | null) => attempts.reduce((t, a) => t + (of(a) ?? 0), 0);
  const run = computeCost({ vcpuSeconds, gibSeconds });
  const usd = (n: number) => Math.round(n * 10_000) / 10_000;
  const storage = usd((storedBytes / GIB) * PRICES.storageGibMonth * (KEPT_DAYS / 30));
  const egress = usd((toGitHubBytes / GIB) * PRICES.egressGib);
  const lines = [
    { item: 'Cloud Run', listUsd: run.listUsd, afterFreeQuotaUsd: run.afterFreeQuotaUsd },
    { item: `Cloud Storage, ${KEPT_DAYS} giorni`, listUsd: storage, afterFreeQuotaUsd: storage },
    { item: 'Traffico verso GitHub (verifica dei file)', listUsd: egress, afterFreeQuotaUsd: egress },
  ];
  const peaks = attempts.flatMap((a) => (a.peakMemoryMiB === null ? [] : [a.peakMemoryMiB]));
  return {
    vcpuSeconds: Math.round(vcpuSeconds), gibSeconds: Math.round(gibSeconds), cpuSecondsUsed: r1(sum((a) => a.cpuSeconds)), peakMemoryMiB: peaks.length ? Math.max(...peaks) : null,
    cache: { hits: sum((a) => a.cacheHits), misses: sum((a) => a.cacheMisses) },
    network: { workerUploadedBytes: sum((a) => a.uploadedBytes), workerDownloadedBytes: sum((a) => a.downloadedBytes), toGitHubBytes, toDriveBytes },
    storedBytes, attempts: attempts.length,
    cost: {
      listUsd: usd(lines.reduce((t, l) => t + l.listUsd, 0)), afterFreeQuotaUsd: usd(lines.reduce((t, l) => t + l.afterFreeQuotaUsd, 0)), lines, shareOfFreeQuota: run.shareOfFreeQuota,
      notes: [`Prezzi di listino letti il ${PRICES.readOn}, senza tasse: è una stima, non una fattura.`, 'La stima con le quote gratuite vale solo se la quota mensile di Cloud Run, condivisa da tutto l’account di fatturazione, non è già stata consumata da altro.'],
    },
    notMeasured: executions.filter((e) => e.seconds === null).map((e) => e.name),
    interrupted: attempts.filter((a) => a.status === 'RUNNING').length,
  };
}

// --- secrets --------------------------------------------------------------------------
/** What a credential looks like: tokens of Google and GitHub, private keys, signed tokens, authorization headers. */
const SECRETS = /ya29\.[\w-]{10,}|1\/\/0[\w-]{20,}|GOCSPX-[\w-]{10,}|AIza[\w-]{30,}|gh[pousr]_\w{20,}|github_pat_\w{20,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|eyJ[\w-]{10,}\.eyJ[\w-]{10,}\.[\w-]*|(?:bearer|basic)\s+[\w.~+/-]{16,}=*|"?(?:client_secret|(?:refresh|access)_token|private_key)"?\s*[:=]\s*"?[^\s"]{8,}/gi;
export const leaks = (text: string): number => text.match(SECRETS)?.length ?? 0;
export const redact = (text: string): string => text.replace(SECRETS, '[segreto rimosso]');
/** The same document with every text cleaned. Text by text: in the written JSON a secret can hide behind an escaped quote, and cutting it out can break the file. */
export function redactAll<T>(doc: T): { clean: T; found: number } {
  let found = 0;
  const visit = (v: unknown): unknown => {
    if (typeof v === 'string') return (found += leaks(v)) ? redact(v) : v;
    if (Array.isArray(v)) return v.map(visit);
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, visit(x)])) : v;
  };
  return { clean: visit(doc) as T, found };
}

// --- for people -----------------------------------------------------------------------
const cell = (text: string) => redact(text).replace(/\s+/g, ' ').replace(/[|<>`]/g, (c) => `\\${c}`).slice(0, 400);
const time = (s: number | null) => (s === null ? '–' : s < 90 ? `${r1(s)} s` : `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`);
const size = (n: number) => (n >= 1024 ** 2 ? `${r1(n / 1024 ** 2)} MiB` : `${r1(n / 1024)} KiB`);
const row = (...cells: string[]) => `| ${cells.join(' | ')} |`;

export function markdown(r: E2eReport): string {
  const u = r.usage;
  const checks = (mode: Mode) => r.phases.filter((p) => p.mode === mode && p.status !== 'SKIPPED');
  const list = (phases: Phase[]) => phases.map((p) => p.name).join(', ') || 'nessuna';
  return [
    `## Social cloud E2E test: ${r.outcome}`,
    '',
    `**${cell(r.scenario.title)}** (\`${r.scenario.name}\`) · test \`${r.run}\` · ${time(r.seconds)}${r.video ? ` · \`${cell(r.video.renderId)}\`` : ''}`,
    '',
    '> Risultati di prova: nulla è stato pubblicato o programmato e nulla di questo test è pubblicabile.',
    '',
    row('Fase', 'Stato', 'Durata', 'Modalità', 'Dettaglio'),
    row('---', '---', '---', '---', '---'),
    ...r.phases.map((p) => row(p.name, p.status, time(p.seconds), p.mode, cell(p.detail))),
    '',
    '<details><summary>Tutti i controlli</summary>',
    '',
    row('Fase', 'Controllo', 'Esito', 'Dettaglio'),
    row('---', '---', '---', '---'),
    ...r.phases.flatMap((p) => p.checks.map((c) => row(p.name, cell(c.what), c.ok ? 'PASS' : 'FAIL', cell(c.detail)))),
    '',
    '</details>',
    '',
    '### Che cosa è reale',
    '',
    `- **Generazione reale** (Cloud Run): ${madeOf(r)}`,
    `- **Validazione reale**: ${list(checks('Reale'))}`,
    `- **Simulazione**: ${list(checks('Simulata'))}`,
    `- **Richiede gli agenti ChatGPT**: ${r.remaining.map(cell).join(' · ')}`,
    '',
    '### Consumi e costo stimato',
    '',
    row('Voce', 'Valore'),
    row('---', '---'),
    row('vCPU-secondi / GiB-secondi (fatturabili stimati)', `${u.vcpuSeconds} / ${u.gibSeconds}`),
    row('CPU usata davvero / picco di memoria', `${u.cpuSecondsUsed} s / ${u.peakMemoryMiB === null ? 'non misurato' : `${Math.round(u.peakMemoryMiB)} MiB`}`),
    row('Tentativi del worker', String(u.attempts)),
    row('Cache: riusati / prodotti', `${u.cache.hits} / ${u.cache.misses}`),
    row('Rete: worker su / giù, verso GitHub, verso Drive', `${size(u.network.workerUploadedBytes)} / ${size(u.network.workerDownloadedBytes)}, ${size(u.network.toGitHubBytes)}, ${size(u.network.toDriveBytes)}`),
    row('Spazio occupato nel bucket', `${size(u.storedBytes)}, eliminato al primo test dopo ${E2E_LIMITS.keepDays} giorni`),
    row('Costo a listino', `$${u.cost.listUsd}`),
    row('Costo stimato con le quote gratuite', `$${u.cost.afterFreeQuotaUsd} (${u.cost.shareOfFreeQuota.vcpu}% della quota vCPU del mese)`),
    '',
    ...u.cost.notes.map((n) => `- ${n}`),
    ...(u.interrupted ? [`- ${u.interrupted} tentativo/i interrotto/i di colpo: la loro CPU e memoria non sono misurate, il loro tempo è nella parte fatturabile.`] : []),
    ...(u.notMeasured.length ? [`- Durata non nota, quindi non conteggiata: ${u.notMeasured.join(', ')}`] : []),
    '',
    '### Collegamenti',
    '',
    ...(r.links.github ? [`- [Esecuzione GitHub con il report JSON](${r.links.github})`] : []),
    ...r.executions.map((e) => `- [Cloud Run ${e.name}](${e.url})${e.succeeded === null ? '' : e.succeeded ? '' : ' (terminata con errore)'}`),
    ...(r.drive.folderUrl ? [`- [Cartella Google Drive ${cell(r.drive.folder ?? '')}](${r.drive.folderUrl})`] : []),
    ...r.drive.files.map((f) => `  - ${f.url ? `[${cell(f.name)}](${f.url})` : cell(f.name)}, ${size(f.bytes)}, SHA-256 \`${f.sha256.slice(0, 12)}\``),
    '',
    `**Test automatico: ${r.outcome}.** La catena con gli agenti ChatGPT reali (immagini, connettore Metricool) **non è verificata** da questo test: va provata a parte.`,
    '',
  ].join('\n');
}
const madeOf = (r: E2eReport) => {
  const ok = (id: PhaseId) => r.phases.some((p) => p.id === id && p.status === 'PASS');
  return [ok('render') && 'video e copertina del motore', ok('voice') && 'voce Kokoro', ok('subtitles') && 'sottotitoli'].filter(Boolean).join(', ') || 'nessuna in questo scenario';
};
export const scenarioOf = (name: E2eRequest['scenario']) => ({ name, title: SCENARIOS[name].title });
