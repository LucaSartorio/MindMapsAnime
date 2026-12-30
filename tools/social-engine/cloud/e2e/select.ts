import { templateForContentType } from '../../growth/contentTypes';
import { buildPerformance } from '../../growth/performance';
import { planBacklog, planNext } from '../../growth/plan';
import { loadMetricsSafe } from '../../pipeline/analytics';
import type { Catalog } from '../../pipeline/catalog';
import { parseContentRequest, planContent, socialMetaFor, type PlannedContent } from '../../pipeline/content';
import type { PipelineDirs } from '../../pipeline/dirs';
import { enqueueMany } from '../../pipeline/enqueue';
import { readJsonFile, safeJoin } from '../../pipeline/fs';
import { emptyPlatform, PLATFORMS, type History } from '../../pipeline/history';
import { parseRenderId } from '../../pipeline/ids';
import { choose } from '../orchestrate';

export type Selected = { content: Record<string, unknown>; renderId: string; contentType: string; plan: PlannedContent; how: string; reasons: string[] };

/**
 * What to make, from the growth engine and from nobody else. Without wishes it is the very decision of the next daily video.
 * A type or a video asked for only narrows the catalog the same engine chooses from: its rules stay, and it may answer that
 * there is nothing valid. Nothing is queued and nothing is written.
 */
export async function select({ dirs, history, now, contentType, renderId }: { dirs: PipelineDirs; history: History; now: Date; contentType: string; renderId: string | null }): Promise<Selected> {
  if (contentType === 'auto' && !renderId) {
    const choice = await choose(dirs, history, now);
    if (choice.kind === 'content') return finish(dirs, choice.content, choice.from === 'selection' ? 'catalog/next.json, la prossima scelta giornaliera' : 'catalog/next.json, video già scelto e non ancora pubblicato', []);
    // The daily videos wait for something (a render, a pull request): a test does not have to.
  }
  const whole = readJsonFile(safeJoin(dirs.catalog, 'catalog.json'), 32 * 1024 * 1024) as Catalog;
  const wanted = renderId ? parseRenderId(renderId).contentId : null;
  const template = contentType === 'auto' ? null : templateForContentType(contentType);
  const templates = Object.fromEntries(Object.entries(whole.templates).flatMap(([id, t]) => (!t || (template && id !== template) ? [] : [[id, wanted ? { ...t, items: t.items.filter((i) => i.id === wanted) } : t]])));
  const catalog = { ...whole, templates } as Catalog;
  if (wanted) {
    const known = history.records[renderId!];
    if (known && known.renderStatus !== 'failed') throw new Error(`${renderId} è già in history.json (${known.renderStatus}): il motore editoriale non sceglie due volte lo stesso video`);
    if (!Object.values(catalog.templates).some((t) => t?.items.length)) throw new Error(`${renderId} non è nel catalogo${template ? ` tra i contenuti ${contentType}` : ''}`);
  }
  const at = now.toISOString();
  const { plan } = planNext({ catalog, history: settled(history, at), performance: buildPerformance(history, loadMetricsSafe(dirs).store), now: at });
  if (plan.status !== 'ready' || !plan.request) {
    const rules = Object.entries(plan.rejected).map(([code, n]) => `${code} ×${n}`).join(', ');
    throw new Error(`il motore editoriale non ha un contenuto valido${renderId ? ` per ${renderId}` : contentType === 'auto' ? '' : ` di tipo ${contentType}`}: ${plan.reason ?? 'nessun motivo'}${rules ? ` (${rules})` : ''}`);
  }
  // The checks of a queue pull request, without the queue.
  const [checked] = await enqueueMany(dirs, [plan.request], { dryRun: true, now: () => at });
  if (!checked.ok) throw new Error(`il contenuto scelto non supera i controlli della coda: ${checked.errors.join('; ')}`);
  return finish(dirs, checked.entry, `motore editoriale (${plan.mode}), ${plan.eligible} candidati ammessi su ${plan.considered}`, plan.pick?.reasons ?? []);
}

/** The feed as it will be once the videos already under way are out: they count for the rotation and hold nobody up. */
function settled(history: History, now: string): History {
  const copy = structuredClone(history);
  const { unpublished, inProgress } = planBacklog(copy, now);
  for (const id of [...unpublished.map((b) => b.renderId), ...inProgress.map((b) => b.id)]) {
    const record = copy.records[id];
    record.renderStatus = 'rendered';
    record.platforms = PLATFORMS.map((p) => ({ ...emptyPlatform(p, 'metricool', record.createdAt), status: 'scheduled' as const, scheduledFor: now, scheduledAt: now }));
  }
  return copy;
}

async function finish(dirs: PipelineDirs, content: Record<string, unknown>, how: string, reasons: string[]): Promise<Selected> {
  const parsed = parseContentRequest(content);
  if (!parsed.ok) throw new Error(parsed.errors.join('; '));
  const plan = await planContent(dirs, parsed.request);
  return { content, renderId: plan.renderId, contentType: socialMetaFor(plan).contentType, plan, how, reasons };
}
