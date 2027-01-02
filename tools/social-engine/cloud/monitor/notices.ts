import type { Finding, Severity } from './checks';

/**
 * Who is told what, and how often. A finding is told once, then again after a day while it lasts, then every three days;
 * at once if it becomes worse. What repairs itself is told only if after two hours it still has not. Pure: state in, state out.
 */
export const NOTICES = { automaticHours: 2, againHours: 24, laterHours: 72, escalateHours: 24, forgetHours: 6 } as const;
export type Entry = Finding & { firstAt: string; lastAt: string; notifiedAt: string | null; notified: number; told: Severity | null; goneAt: string | null };
export type Notice = Entry & { level: Severity; reason: 'new' | 'worse' | 'still open' };
const HOUR = 3_600_000;
const RANK: Record<Severity, number> = { notice: 0, warning: 1, critical: 2 };
export const keyOf = (f: Pick<Finding, 'code' | 'subject'>): string => `${f.code}:${f.subject}`;

/** A pending repository write can temporarily leave a rendered video absent from history or
 * a stale catalog selection pointing to a queue entry that was just accepted.
 * Only defer these exact transitional findings, never conflicting posts, provider refusals,
 * missed slots or unrelated blockers. At the end of the follow window they must be reported.
 */
export const awaitingRepositoryState = (f: Finding): boolean =>
  (f.code === 'not-scheduled' && /^blocked: (?:the video is not in history\.json: its receipts could not be applied \(was it queued\?\)|history\.json says queued, not rendered)(?:; the video is not in Drive yet)?$/.test(f.cause)) ||
  (f.code === 'orchestrator-alert' && /^\d{4}-\d{2}-\d{2}-(?:morning|evening): the selected content is refused: duplicate: [^;\n]+ is already queued \([^;\n)]+\)$/.test(f.cause));

export function advance(before: Record<string, Entry>, found: readonly Finding[], now: Date, defer: (finding: Finding) => boolean = () => false): { entries: Record<string, Entry>; due: Notice[]; resolved: Entry[] } {
  const at = now.toISOString();
  const since = (iso: string) => (now.getTime() - Date.parse(iso)) / HOUR;
  const entries: Record<string, Entry> = {};
  const due: Notice[] = [];
  const resolved: Entry[] = [];
  for (const f of found) {
    const key = keyOf(f);
    if (entries[key]) continue;
    const old = before[key];
    const e: Entry = { ...f, firstAt: old?.firstAt ?? at, lastAt: at, notifiedAt: old?.notifiedAt ?? null, notified: old?.notified ?? 0, told: old?.told ?? null, goneAt: null };
    entries[key] = e;
    if (f.severity === 'notice' || defer(f)) continue;
    const age = since(e.firstAt);
    if (f.recovery === 'automatic' && age < NOTICES.automaticHours) continue;
    const level: Severity = !f.once && age >= NOTICES.escalateHours ? 'critical' : f.severity;
    const reason = !e.notifiedAt ? 'new' : f.once ? null : RANK[level] > RANK[e.told!] ? 'worse' : since(e.notifiedAt) >= (e.notified >= 3 ? NOTICES.laterHours : NOTICES.againHours) ? 'still open' : null;
    if (!reason) continue;
    Object.assign(e, { notifiedAt: at, notified: e.notified + 1, told: level });
    due.push({ ...e, level, reason });
  }
  for (const [key, old] of Object.entries(before)) {
    if (entries[key]) continue;
    if (!old.goneAt) resolved.push(old);
    // Kept for a while: something that comes and goes is not new every time.
    if (!old.goneAt || since(old.goneAt) < NOTICES.forgetHours) entries[key] = { ...old, goneAt: old.goneAt ?? at };
  }
  return { entries, due: due.sort((a, b) => RANK[b.level] - RANK[a.level]), resolved };
}

const cell = (s: string) => s.replace(/[|\r\n]+/g, ' ');
export const noticeText = (n: Notice): string => `${n.level.toUpperCase()} ${keyOf(n)} (${n.reason}, since ${n.firstAt}): ${n.cause}. Recovery: ${n.recovery === 'automatic' ? 'automatic, not succeeded yet' : 'needs a person'}. Do: ${n.action}`;
export const table = (list: readonly (Finding & { firstAt?: string })[]): string[] =>
  list.length ? ['| | What | Cause | Recovery | Do |', '| --- | --- | --- | --- | --- |', ...list.map((f) => `| ${f.severity} | ${cell(keyOf(f))} | ${cell(f.cause)} | ${f.recovery} | ${cell(f.action)} |`)] : [];
/** Shown by GitHub on the page of the run. Text of others can't become a second command. */
export const annotation = (n: Notice): string => {
  const safe = (s: string) => s.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  return `::${n.level === 'critical' ? 'error' : 'warning'} title=${safe(keyOf(n)).replace(/:/g, '%3A').replace(/,/g, '%2C')}::${safe(noticeText(n))}`;
};
