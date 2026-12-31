import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { previousPartOf } from '../../pipeline/catalog';
import type { PlannedContent } from '../../pipeline/content';
import { recordIdentity, socialMetaFor } from '../../pipeline/content';
import { pipelineDirs, type PipelineDirs } from '../../pipeline/dirs';
import { emptyPlatform, ensureRecord, PLATFORMS, platformState, type History } from '../../pipeline/history';
import { parseReceipt, planReceipts, type PublicationReceipt } from '../../pipeline/publication';
import { archiveItem } from '../archive';
import type { Handoff, RunMode } from '../orchestrate';
import { briefErrors, briefName, Briefs, deliver, type BriefState } from '../publish/briefs';
import { manifestErrors, romeIso, type Creative, type Manifest } from '../publish/manifest';
import { inReceipts, NETWORKS, RULES, type Network } from '../publish/networks';
import { ProviderError, type NewPost } from '../publish/provider';
import { creativeName, manifestName, Publisher, PUBLISHER_LIMITS, stateName, type PublishingState } from '../publish/publisher';
import { SimulatedPlanner } from '../publish/simulated';
import { romeInstant, romeTime, slotOf, type Slot } from '../schedule';
import { FolderStore } from '../store';
import type { Check } from './checks';
import { drawFixture } from './picture';

/**
 * The publishing side, for real but among itself: the real briefs, the real manifest, the real publisher, on a folder of
 * this machine, with a planner that lives in this process. The bucket is never here, so no agent can find any of it.
 */
export const SIMULATION_CONTRACT = 'social-e2e-publication/1';
export const NOT_FOR_USE = 'end-to-end test: never publish, never turn into a receipt';
/** What leaves this folder. Neither a manifest nor a receipt: both readers refuse it. */
export type SimulatedPublication = {
  contract: typeof SIMULATION_CONTRACT;
  simulated: true;
  publishable: false;
  warning: typeof NOT_FOR_USE;
  run: string;
  /** The real manifest, taken out of production: other mode, blocked, without receipts to fill in. */
  reel: Manifest;
  imagePost: Manifest | null;
  briefs: BriefState['brief'][];
  receipts: (Omit<PublicationReceipt, 'receiptVersion'> & { simulated: true })[];
  checks: Check[];
};
export type Simulation = { cover: Check[]; image: Check[]; publishing: Check[]; document: SimulatedPublication; picture: string | null; calls: string[] };
export type SimulationInput = { run: string; dirs: PipelineDirs; plan: PlannedContent; content: Record<string, unknown>; handoff: Omit<Handoff, 'slot' | 'publishAt' | 'mode' | 'publishable'>; cover: string | null; history: History; now: Date; work: string; log: (line: string) => void };

/** Manifest that says of itself, in every field an agent looks at, that it is not for use. */
export const disarm = (m: Manifest, run: string): Manifest => ({ ...m, mode: 'shadow', publishable: false, blockedBy: [`${NOT_FOR_USE} (${run})`, ...m.blockedBy], receipts: [], confirm: [] });

/** The first morning, from tomorrow on, that nobody uses: the slot is only a date in a folder of this machine. */
export function freeSlot(history: History, now: Date): Slot {
  const taken = Object.values(history.records).flatMap((r) => r.platforms.flatMap((p) => (p.scheduledFor ? [Date.parse(p.scheduledFor)] : [])));
  for (let day = 1; ; day++) {
    const slot = slotOf(romeTime(new Date(now.getTime() + day * 86_400_000)).date, 'morning');
    if (!taken.some((t) => Math.abs(t - slot.publish.getTime()) < 2 * 3_600_000)) return slot;
  }
}

export async function simulate(x: SimulationInput): Promise<Simulation> {
  const slot = freeSlot(x.history, x.now);
  const at = (time: string) => romeInstant(slot.date, time);
  const history = withVideo(x.history, x.plan, x.now);
  const briefs = await makePictures(x, slot, history, at('06:30'));
  const ready = { x, slot, history, creative: briefs.creative };
  const { checks, manifest, receipts, calls } = await publish(ready, at);
  const document: SimulatedPublication = {
    contract: SIMULATION_CONTRACT, simulated: true, publishable: false, warning: NOT_FOR_USE, run: x.run,
    reel: disarm(manifest, x.run), imagePost: briefs.post && disarm(briefs.post, x.run), briefs: briefs.made,
    receipts: receipts.map(({ receiptVersion: _own, ...r }) => ({ ...filled(r), simulated: true as const })),
    checks: [...briefs.cover, ...briefs.image, ...checks],
  };
  return { cover: briefs.cover, image: briefs.image, publishing: [...checks, ...harmless(document)], document, picture: briefs.picture, calls };
}

/** Not one of the readers of production takes the exported document, or a part of it, for its own. */
function harmless(d: SimulatedPublication): Check[] {
  const asReceipt = d.receipts.filter((r) => parseReceipt(r).ok || parseReceipt({ ...r, receiptVersion: 1 }).ok);
  const usable = [d.reel, ...(d.imagePost ? [d.imagePost] : [])].filter((m) => m.publishable || !m.blockedBy.length || m.mode === 'production' || manifestErrors(m).length);
  return [{ what: 'risultato non pubblicabile', ok: !asReceipt.length && !usable.length && manifestErrors(d).length > 0, detail: 'manifest bloccati e fuori produzione, receipt simulate rifiutate dal lettore di produzione' }];
}

/** History as it will be when this video is rendered. Only in memory. */
function withVideo(history: History, plan: PlannedContent, now: Date): History {
  const copy = structuredClone(history);
  const record = ensureRecord(copy, recordIdentity(plan), now.toISOString(), null);
  record.renderStatus = 'rendered';
  record.social = socialMetaFor(plan);
  // A part goes out after the one before: here that one is taken as out, its own day will tell.
  const before = copy.records[previousPartOf(record) ?? ''];
  if (before) before.platforms = PLATFORMS.map((p) => before.platforms.find((e) => e.platform === p && e.status !== 'failed') ?? { ...emptyPlatform(p, 'metricool', now.toISOString()), status: 'published' as const, publishedAt: now.toISOString() });
  return copy;
}

// --- pictures -----------------------------------------------------------------------
async function makePictures(x: SimulationInput, slot: Slot, history: History, now: Date) {
  const store = new FolderStore(path.join(x.work, 'pictures'));
  const cover: Check[] = [];
  const image: Check[] = [];
  const mode: RunMode = 'shadow';
  const report = await new Briefs({ mode, dirs: x.dirs, store, log: x.log, publisher: 'connector', from: slot.id }).tick([{ slot, content: x.content, renderId: x.plan.renderId }], history, now);
  const read = async (id: string) => {
    const found = await store.read(briefName(mode, id));
    return found && (JSON.parse(found.text) as BriefState);
  };
  const made: BriefState['brief'][] = [];
  const contract = (list: Check[], state: BriefState | null, what: string) => {
    if (!state) return list.push({ what, ok: false, detail: report.alerts.join('; ') || 'nessun brief' });
    made.push(state.brief);
    const wrong = briefErrors(state.brief);
    list.push({ what, ok: !wrong.length, detail: wrong.join('; ') || `${state.brief.id}, prompt di ${state.brief.prompt.length} caratteri, ${state.brief.deliver.width}×${state.brief.deliver.height}` });
  };
  const handIn = async (list: Check[], id: string, file: string, what: string): Promise<Creative | null> => {
    try {
      await deliver({ store, mode, slot: id, file });
      const creative = JSON.parse((await store.read(creativeName(mode, id)))!.text) as Creative;
      list.push({ what, ok: true, detail: `${creative.name}, ${creative.bytes} byte, SHA-256 ${creative.sha256!.slice(0, 12)}` });
      return creative;
    } catch (err) {
      list.push({ what, ok: false, detail: (err as Error).message });
      return null;
    }
  };

  const asked = await read(slot.id);
  contract(cover, asked, 'brief per Social Image Agent V2');
  let creative: Creative | null = null;
  if (asked) {
    let file = x.cover;
    if (!file) drawFixture((file = path.join(x.work, 'cover.png')), asked.brief.deliver.width, asked.brief.deliver.height);
    creative = await handIn(cover, slot.id, file, `consegna simulata (${x.cover ? 'copertina del motore' : 'immagine di prova'})`);
    const wrong = path.join(x.work, 'wrong.png');
    drawFixture(wrong, 600, 600);
    const refused = await deliver({ store, mode, slot: slot.id, file: wrong }).then(() => false, () => true);
    cover.push({ what: 'immagine sbagliata rifiutata', ok: refused, detail: '600×600 al posto di 9:16' });
  }

  const post = await read(`${slot.date}-image`);
  contract(image, post, 'selezione, brief e testi per Social Image Post Agent V2');
  let picture: string | null = null;
  if (post) {
    const { width, height } = post.brief.deliver;
    picture = path.join(x.work, 'image-post.png');
    drawFixture(picture, width, height);
    const delivered = await handIn(image, `${slot.date}-image`, picture, 'consegna simulata di un’immagine di prova');
    const m = post.brief.publication!;
    const planner = new SimulatedPlanner();
    for (const p of m.posts) await planner.create({ post: p, at: m.publishAt, media: { url: 'https://media.example.com/image-post.png', expiresAt: null }, cover: null });
    const networks = m.posts.flatMap((p) => p.networks);
    image.push(
      { what: 'post simulato', ok: Boolean(delivered) && planner.posts.length === m.posts.length && networks.length > 0, detail: `${networks.join(', ')}; ${m.skipped.map((s) => `${s.network}: ${s.reason}`).join('; ')}` },
      { what: 'orario di produzione invariato', ok: romeTime(new Date(m.publishAt)).time === '14:00', detail: `${m.publishAtRome}, solo in questo test` },
      { what: 'manifest non pubblicabile', ok: !m.publishable && m.blockedBy.length > 0, detail: m.blockedBy.join('; ') },
    );
  }
  return { cover, image, made, creative, post: post?.brief.publication ?? null, picture };
}

// --- posts --------------------------------------------------------------------------
type Ready = { x: SimulationInput; slot: Slot; history: History; creative: Creative | null };

/** A place where the video is ready to go out: only a folder. */
async function scene({ x, slot, creative }: Ready, name: string) {
  const dirs = pipelineDirs(path.join(x.work, name));
  mkdirSync(dirs.publicationPending, { recursive: true });
  const store = new FolderStore(path.join(x.work, name, 'store'));
  const mode: RunMode = 'production';
  const handoff: Handoff = { ...x.handoff, mode, publishable: true, slot: slot.id, publishAt: slot.publish.toISOString() };
  await store.write(`handoff/${mode}/${slot.id}.json`, JSON.stringify(handoff));
  if (creative) await store.write(creativeName(mode, slot.id), JSON.stringify(creative));
  for (const [kind, file] of [[handoff.video.kind === 'subtitled' ? 'subtitled' : 'video', handoff.video], ['engineCover', handoff.cover]] as const) {
    if (!file) continue;
    const item = archiveItem({ kind, area: 'production', subject: handoff.renderId, date: slot.date, source: file.object, sha256: file.sha256, bytes: file.bytes });
    await store.write(`archive/done/${item.id}.json`, JSON.stringify({ ...item, drive: { fileId: `simulated-${kind}`, folderId: 'simulated', url: `https://drive.example.com/${kind}`, md5: null, archivedAt: x.now.toISOString(), seconds: 0, existing: false } }));
  }
  const planner = new SimulatedPlanner();
  const tick = (publisher: 'connector' | 'metricool-api', now: Date, history: History) =>
    new Publisher({ mode, publisher, from: slot.id, dirs, store, provider: planner, log: x.log, owner: x.run, now: () => now, pause: async () => undefined }).tick([slot], history, now);
  return {
    dirs, store, planner, tick,
    state: async () => JSON.parse((await store.read(stateName(mode, slot.id)))!.text) as PublishingState,
    manifests: async () => (await store.list(`handoff/${mode}/manifests/`)).length,
    manifest: async (id: string) => JSON.parse((await store.read(manifestName(mode, id)))!.text) as Manifest,
  };
}
const later = (at: Date, minutes: number) => new Date(at.getTime() + minutes * 60_000);

async function publish(ready: Ready, at: (time: string) => Date) {
  const { x, slot, history } = ready;
  const checks: Check[] = [];
  const add = (what: string, ok: boolean, detail: string) => void checks.push({ what, ok, detail });
  const morning = at('07:00');
  const calls: string[] = [];

  // 1. The way of production: a manifest for the agent with the connector, posts in the planner, receipts, end.
  const agent = await scene(ready, 'connector');
  const first = await agent.tick('connector', morning, history);
  const handed = await agent.state();
  if (!handed.manifest) throw new Error(`il manifest per Social Publishing Agent V2 non è stato scritto: ${first.alerts.join('; ') || handed.detail}`);
  const manifest = await agent.manifest(handed.manifest);
  const networks = manifest.posts.flatMap((p) => p.networks);
  const wrong = manifestErrors(manifest);
  add('manifest per Social Publishing Agent V2', !wrong.length && manifest.publishable, wrong.join('; ') || `${manifest.id}: ${manifest.posts.length} post`);
  add('piattaforme', NETWORKS.every((n) => networks.includes(n)), manifest.skipped.length ? manifest.skipped.map((s) => `${s.network}: ${s.reason}`).join('; ') : networks.join(', '));
  add('testi', manifest.posts.every((p) => p.text.trim().length > 0 && p.networks.every((n) => p.text.length <= RULES[n].textMax)), manifest.posts.map((p) => `${p.networks.join('+')} ${p.text.length} caratteri`).join(', '));
  add('hashtag e titolo', manifest.hashtags.length > 0 && Boolean(manifest.posts.find((p) => p.networks.includes('youtube'))?.settings.youtubeData?.title), `${manifest.hashtags.join(' ')} · ${manifest.title}`);
  add('impostazioni', manifest.posts.every((p) => p.networks.every((n) => Object.keys(p.settings[RULES[n].field] ?? {}).length > 0)), networks.map((n) => RULES[n].field).join(', '));
  add('video e copertina', manifest.media.sha256 === x.handoff.video.sha256 && manifest.cover.status === 'artistic' && manifest.cover.file?.sha256 === ready.creative?.sha256, `${manifest.media.name}; copertina ${manifest.cover.status}`);
  add('raggruppamento', new Set(networks).size === networks.length && new Set(manifest.posts.map((p) => p.text)).size === manifest.posts.length, `${networks.length} piattaforme in ${manifest.posts.length} post, stesso testo = stesso post`);
  const keys = manifest.posts.flatMap((p) => Object.values(p.idempotencyKeys));
  add('chiavi di idempotenza', new Set(keys).size === networks.length, `${keys.length} chiavi diverse`);

  for (const post of manifest.posts) await agent.planner.create(postOf(post, manifest));
  const receipts = simulatedReceipts(manifest, agent.planner, morning);
  const recorded = applied(agent.dirs, history, receipts, morning);
  await agent.tick('connector', later(morning, 20), recorded);
  const closed = await agent.state();
  await agent.tick('connector', later(morning, 40), recorded);
  add('receipt simulate', receipts.length === networks.filter(inReceipts).length && closed.status === 'scheduled', `${receipts.length} receipt riconciliate, stato ${closed.status}`);
  add('nessun nuovo manifest dopo la conferma', (await agent.manifests()) === 1 && (await agent.state()).revision === closed.revision, 'tre passaggi, una revisione');

  // 2. The same slot through the other door of the publisher, with a planner that misbehaves.
  const all = manifest.posts.length;
  const reconcile = async (name: string, prepare: (p: SimulatedPlanner) => void, ticks: number[]) => {
    const s = await scene(ready, name);
    prepare(s.planner);
    const alerts: string[] = [];
    for (const m of ticks) alerts.push(...(await s.tick('metricool-api', later(morning, m), history)).alerts);
    calls.push(...s.planner.calls);
    const state = await s.state().catch(() => null);
    const by = (n: Network) => s.planner.posts.filter((p) => p.networks.some((y) => y.network === n)).length;
    return { ...s, alerts, state, once: networks.every((n) => by(n) === 1), none: s.planner.posts.length === 0 };
  };
  const plain = await reconcile('plain', () => undefined, [0, 10, 20]);
  add('idempotenza', plain.once && plain.planner.created === all, `tre passaggi, ${plain.planner.created} richieste per ${all} post`);
  const lost = await reconcile('lost', (p) => (p.onCreate = (n) => (n === 1 ? 'lost' : undefined)), [0, 10]);
  add('risposta persa', lost.once && lost.planner.created === all, 'il post è stato ritrovato nel planner e non richiesto di nuovo');
  const busy = await reconcile('temporary', (p) => (p.onCreate = (n) => (n === 1 ? new ProviderError('temporary', 'simulated: 503') : undefined)), [0, 10, 20]);
  add('errore temporaneo', busy.once && busy.planner.created === all + 1, 'un solo nuovo tentativo, nessun doppione');
  const refused = await reconcile('rejected', (p) => (p.onCreate = () => new ProviderError('rejected', 'simulated: 400')), [0, 10, 20]);
  add('errore permanente', refused.none && refused.planner.created === all && refused.alerts.length > 0, 'nessuna richiesta ripetuta, segnalato a una persona');
  const silent = await reconcile('silent', (p) => (p.onCreate = () => 'ignored'), [0, 10, 20, 30, 40]);
  add('richiesta accettata e mai comparsa', silent.none && silent.planner.created <= all * PUBLISHER_LIMITS.attempts, `al massimo ${PUBLISHER_LIMITS.attempts} tentativi per post`);
  const occupied = await reconcile('occupied', (p) => void p.add(['instagram'], slot.publish.toISOString(), 'a post of somebody else'), [0, 10]);
  add('prevenzione dei duplicati', occupied.planner.created === 0 && occupied.state?.status === 'blocked', 'slot già occupato da un altro post: non viene creato nulla');
  return { checks, manifest, receipts, calls: [...calls, ...agent.planner.calls] };
}
const postOf = (post: Manifest['posts'][number], m: Manifest): NewPost => ({ post, at: m.publishAt, media: { url: 'https://media.example.com/video.mp4', expiresAt: null }, cover: post.cover ? { url: 'https://media.example.com/cover.png', expiresAt: null } : null });

/** What the agent would write, from the templates of the manifest and the answer of the planner. */
function simulatedReceipts(m: Manifest, planner: SimulatedPlanner, now: Date): PublicationReceipt[] {
  return m.receipts.map((t) => {
    const post = planner.posts.find((p) => p.networks.some((n) => n.network === t.network))!;
    const parsed = parseReceipt({ ...t.body, recordedAt: romeIso(now), providerPostId: post.id, providerPostUuid: post.uuid, plannerUrl: post.plannerUrl });
    if (!parsed.ok) throw new Error(`receipt di ${t.network}: ${parsed.errors.join('; ')}`);
    return parsed.receipt;
  });
}
/** Without the fields nobody filled in, as a receipt is written: the reader refuses them even when empty. */
const filled = <T extends object>(r: T): T => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)) as T;
/** Read by the program of production, on a copy of history in memory. */
function applied(dirs: PipelineDirs, history: History, receipts: PublicationReceipt[], now: Date): History {
  const folder = path.join(dirs.root, 'simulated-receipts');
  mkdirSync(folder, { recursive: true });
  for (const r of receipts) writeFileSync(path.join(folder, `${r.platform}.json`), JSON.stringify(filled(r)));
  const plan = planReceipts(dirs, history, now.toISOString(), folder);
  if (!plan.valid) throw new Error(`receipt simulate rifiutate: ${plan.items.flatMap((i) => (i.ok ? [] : i.errors)).join('; ')}`);
  const missing = receipts.filter((r) => platformState(plan.history.records[r.renderId], r.platform) !== 'scheduled');
  if (missing.length) throw new Error(`receipt simulate senza effetto: ${missing.map((r) => r.platform).join(', ')}`);
  return plan.history;
}
