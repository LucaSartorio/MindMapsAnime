import { previousPartOf } from '../../pipeline/catalog';
import type { PipelineDirs } from '../../pipeline/dirs';
import { safeJoin, writeJsonAtomic } from '../../pipeline/fs';
import { platformState, type History } from '../../pipeline/history';
import { MAX_ERROR_CHARS, parseReceipt, readReceiptFile, receiptIdOf, RECEIPT_VERSION, type PublicationReceipt } from '../../pipeline/publication';
import { listContentFiles } from '../../pipeline/queue';
import { archiveItem, enqueueDocument, type ArchiveItem } from '../archive';
import { Lease, LeaseError } from '../lease';
import { areaOf, HANDOFF_CONTRACT, videoArchiveKind, type Handoff, type RunMode } from '../orchestrate';
import { slotOf, type Slot, type SlotName } from '../schedule';
import { ABSENT, objectName, PreconditionError, type ObjectStore } from '../store';
import { buildReelManifest, confirmOf, decisionOf, manifestErrors, PUBLICATION_LIMITS, RECORDED_BY, romeIso, type Confirm, type Creative, type Manifest } from './manifest';
import { inReceipts, NETWORKS, reelTexts, type Network, type PostPlan } from './networks';
import { DryRunProvider, ProviderError, type PlannedPost, type PublishingProvider, type RemoteMedia } from './provider';

/**
 * From a finished video to posts that are really in the planner. Like the orchestrator, a tick does the next step and ends;
 * everything it knows is in the store, so the next tick, on another machine, goes on from there.
 *
 *   off            nothing new; what was already handed over and not used is taken back
 *   dry-run        says what it would do
 *   connector      writes the manifest for the agent that has the Metricool connector; the receipts say what it did
 *   metricool-api  schedules by itself (only if the Metricool plan includes the API)
 *
 * Three facts must agree before a post is created, or nothing is: the slot is ours, neither history nor receipts nor
 * the planner know of a post for it, and it is still early enough. An accepted request is not a scheduled post: only what
 * the planner shows counts.
 */
export const PUBLISHERS = ['off', 'dry-run', 'connector', 'metricool-api'] as const;
export type PublisherName = (typeof PUBLISHERS)[number];
export const STATE_CONTRACT = 'social-publishing-state/1';
export const PUBLISHER_LIMITS = {
  /** Requests to create the same post. */
  attempts: 3,
  /** After a request without an answer, how long the planner has to show the post before it is asked for again. */
  settleMs: 5 * 60_000,
  /** Looks at the planner right after a request, and pause between them. */
  looks: 3,
  lookPauseMs: 4000,
  /** Before the hour of publication: until then an artistic cover is waited for. */
  coverMinutes: 75,
  /** Same post = same network, same text and at most this far from the hour. */
  sameMinutes: 2,
  /** How far back publications without a confirmation are looked up. */
  confirmDays: 3,
} as const;

/**
 * waiting: to do · asking: a request may have left · scheduled / published: seen in the planner or in the receipts ·
 * review: in the planner, waits for a person · rejected: refused for good · failed: the network did not take it · missed
 */
export type TargetStatus = 'waiting' | 'asking' | 'scheduled' | 'published' | 'review' | 'rejected' | 'failed' | 'missed';
export type Target = {
  status: TargetStatus;
  idempotencyKey: string;
  attempts: number;
  askedAt: string | null;
  at: string | null;
  id: string | null;
  uuid: string | null;
  plannerUrl: string | null;
  publicUrl: string | null;
  error: string | null;
  /** Who said so: planner, receipts, or (Threads through the connector) inferred from Instagram. */
  source: string | null;
};
export type PublishingState = {
  contract: typeof STATE_CONTRACT;
  slot: string;
  renderId: string;
  /** Who began: a slot never changes publisher half way. */
  publisher: Exclude<PublisherName, 'off' | 'dry-run'>;
  status: 'open' | 'blocked' | 'handed-over' | 'scheduled' | 'published' | 'attention' | 'withdrawn' | 'missed';
  detail: string;
  publishAt: string;
  revision: number;
  decision: string | null;
  manifest: string | null;
  targets: Partial<Record<Network, Target>>;
  media: { video: RemoteMedia | null; cover: RemoteMedia | null; coverOf: string | null };
  receipts: string[];
  alerted: string[];
  /** Last status written in a report for the archive. */
  reported?: string;
  history: { status: string; at: string; detail: string }[];
};
export type PublishLine = { slot: string; publisher: PublisherName; status: string; detail: string; networks: Partial<Record<Network, string>> };
export type PublishReport = { publisher: PublisherName; slots: PublishLine[]; alerts: string[]; receiptsWaiting: string[]; stopped: string | null };

export type PublisherOptions = {
  mode: RunMode;
  publisher: PublisherName;
  /** First slot of the new publisher (`2027-01-15-morning`): earlier ones belong to the previous one, whatever happens. */
  from: string | null;
  dirs: PipelineDirs;
  store: ObjectStore;
  provider?: PublishingProvider | null;
  log: (line: string) => void;
  owner?: string;
  now?: () => Date;
  pause?: (ms: number) => Promise<void>;
};

const folder = (mode: RunMode) => `handoff/${mode}`;
export const stateName = (mode: RunMode, slot: string) => objectName(`${folder(mode)}/publishing/${slot}.json`);
export const manifestName = (mode: RunMode, id: string) => objectName(`${folder(mode)}/manifests/${id}.json`);
export const receiptName = (mode: RunMode, id: string) => objectName(`${folder(mode)}/receipts/${id}.json`);
export const creativeName = (mode: RunMode, slot: string) => objectName(`${folder(mode)}/creative/${slot}.json`);
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));
const minutes = (n: number) => n * 60_000;
const REPORT_CONTRACT = 'social-publication-report/1';
const REPORTED: readonly PublishingState['status'][] = ['scheduled', 'published', 'attention', 'missed', 'withdrawn'];
const DONE: readonly TargetStatus[] = ['scheduled', 'published'];

export function parseSlot(id: string): Slot {
  const found = /^(\d{4}-\d\d-\d\d)-(morning|evening)$/.exec(id);
  if (!found || Number.isNaN(Date.parse(found[1]))) throw new Error(`"${id}" is not a slot (2027-01-15-morning)`);
  return slotOf(found[1], found[2] as SlotName);
}

export class Publisher {
  private readonly now: () => Date;
  private readonly pause: (ms: number) => Promise<void>;
  private readonly fromAt: number | null;
  private history: History = { schemaVersion: 1, records: {} };
  private report: PublishReport;
  private pending: PublicationReceipt[] = [];
  constructor(private readonly o: PublisherOptions) {
    this.now = o.now ?? (() => new Date());
    this.pause = o.pause ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    const real = o.publisher === 'connector' || o.publisher === 'metricool-api';
    if (real && o.mode !== 'production') throw new Error(`publisher "${o.publisher}" exists only in mode production, this is ${o.mode}`);
    if (real && !o.from) throw new Error('the first slot of the new publisher is missing (SOCIAL_CLOUD_PUBLISH_FROM): without it two publishers could take the same slot');
    // Its posts exist nowhere: a state or a receipt that speaks of them must never reach the bucket the agents read.
    if (o.provider?.name === 'simulated' && o.store.location.startsWith('gs://')) throw new Error('a simulated planner works only on a folder of this machine');
    if (o.publisher === 'metricool-api' && !(o.provider && o.provider.name !== 'dry-run')) throw new Error('metricool-api needs its provider');
    this.fromAt = o.from ? parseSlot(o.from).publish.getTime() : null;
    this.report = this.empty();
  }
  /** Nothing new: what was begun is only followed. */
  private get off(): boolean {
    return this.o.publisher === 'off' || this.o.publisher === 'dry-run';
  }
  private empty(): PublishReport {
    return { publisher: this.o.publisher, slots: [], alerts: [], receiptsWaiting: [], stopped: null };
  }

  async tick(slots: readonly Slot[], history: History, now: Date = this.now()): Promise<PublishReport> {
    this.history = history;
    this.report = this.empty();
    this.pending = this.receiptsOnTheWay();
    for (const slot of slots) {
      if (this.report.stopped) break;
      try {
        await this.slot(slot, now);
      } catch (err) {
        if (err instanceof PreconditionError || err instanceof LeaseError) this.o.log(`${slot.id}: another run is publishing it`);
        else {
          this.report.alerts.push(`${slot.id}: publishing: ${message(err)}`);
          // Nobody gets through until a person acts: the other slots would only hear the same.
          if (err instanceof ProviderError && (err.kind === 'credentials' || err.kind === 'plan')) this.report.stopped = message(err);
        }
      }
    }
    return this.report;
  }

  // --- one slot -------------------------------------------------------------------
  private async slot(slot: Slot, now: Date): Promise<void> {
    const { mode, publisher, store } = this.o;
    const handoff = await this.read<Handoff>(objectName(`${folder(mode)}/${slot.id}.json`));
    if (!handoff || (mode !== 'production' && publisher === 'off')) return;
    if (handoff.doc.contract !== HANDOFF_CONTRACT) throw new Error(`the hand-off is ${String(handoff.doc.contract)}, not ${HANDOFF_CONTRACT}`);
    const saved = await this.read<PublishingState>(stateName(mode, slot.id));
    if (mode !== 'production' || (publisher === 'dry-run' && !saved)) return this.preview(slot, handoff.doc, now);
    if (!saved && (this.off || this.fromAt === null || slot.publish.getTime() < this.fromAt)) return;

    const lease = await Lease.acquire(store, objectName(`${folder(mode)}/publishing/${slot.id}.lock.json`), { owner: this.o.owner ?? `tick-${now.getTime()}`, attempt: 0 });
    try {
      // Read again: it may have changed before the lock was ours.
      const fresh = await this.read<PublishingState>(stateName(mode, slot.id));
      const state: PublishingState = fresh?.doc ?? {
        contract: STATE_CONTRACT, slot: slot.id, renderId: handoff.doc.renderId, publisher: publisher as PublishingState['publisher'], status: 'open', detail: '', publishAt: slot.publish.toISOString(),
        revision: 0, decision: null, manifest: null, targets: {}, media: { video: null, cover: null, coverOf: null }, receipts: [], alerted: [], history: [],
      };
      // The day was made ahead of time and the repository queued another video: nothing of the first one was ever handed over.
      if (state.renderId !== handoff.doc.renderId && !state.manifest && !Object.keys(state.targets).length) Object.assign(state, { renderId: handoff.doc.renderId, status: 'open', detail: '', alerted: [], media: { video: null, cover: null, coverOf: null } });
      if (state.renderId !== handoff.doc.renderId) throw new Error(`it began with ${state.renderId}, the hand-off is of ${handoff.doc.renderId}`);
      const run = new SlotRun(slot, handoff.doc, state, fresh?.generation ?? ABSENT, lease);
      if (!this.off && publisher !== state.publisher) this.o.log(`${slot.id}: goes on with ${state.publisher}, which began it`);
      if (state.publisher === 'connector') await this.connector(run, now);
      else await this.api(run, now);
      this.line(run);
    } finally {
      await lease.release();
    }
  }

  /** What would happen: nothing is written but the manifest, which says itself that it is not for use. */
  private async preview(slot: Slot, h: Handoff, now: Date): Promise<void> {
    const blockedBy = [...(this.o.mode === 'production' ? [] : [`mode ${this.o.mode}`]), ...this.conflicts(h, slot)];
    const manifest = this.checked(buildReelManifest({ handoff: h, revision: 1, area: areaOf(this.o.mode), blockedBy, networks: NETWORKS, videoInDrive: await this.inDrive(videoArchiveKind(h), h, h.video.sha256), cover: await this.cover(slot.id), fallbackInDrive: h.cover && (await this.inDrive('engineCover', h, h.cover.sha256)), coverExpected: true, confirm: [] }));
    if (this.o.mode !== 'production') await this.o.store.write(manifestName(this.o.mode, manifest.id), json(manifest));
    const dry = new DryRunProvider(null);
    const seen = await dry.planner(new Date(slot.publish.getTime() - minutes(PUBLICATION_LIMITS.slotMinutes)), new Date(slot.publish.getTime() + minutes(PUBLICATION_LIMITS.slotMinutes)));
    for (const post of manifest.posts) if (!seen.some((p) => p.networks.some((n) => post.networks.includes(n.network as Network)))) await dry.create({ post, at: manifest.publishAt, media: await dry.upload(manifest.media), cover: null });
    this.report.slots.push({ slot: slot.id, publisher: this.o.publisher, status: now > slot.publish ? 'over' : 'would-publish', detail: `${dry.would.length} posts for ${dry.would.flatMap((w) => w.networks).join(', ') || 'no network'}${manifest.blockedBy.length ? `; not for use: ${manifest.blockedBy.join('; ')}` : ''}`, networks: {} });
  }

  // --- through an agent with the connector ----------------------------------------
  private async connector(run: SlotRun, now: Date): Promise<void> {
    const { handoff: h, state, slot } = run;
    this.fromHistory(run, true);
    const todo = NETWORKS.filter((n) => !DONE.includes(state.targets[n]?.status ?? 'waiting'));
    if (!todo.length) return this.finish(run);
    const late = now.getTime() > slot.publish.getTime() - minutes(PUBLICATION_LIMITS.lastMinutes);
    if (late) {
      if (state.status === 'withdrawn') return;
      return this.save(run, 'missed', `not scheduled in time: ${todo.join(', ')}. Nothing is published late without a person`, true);
    }
    const stop = this.off ? ['taken back: publishing is switched off'] : [];
    if (stop.length && !state.manifest) return;
    const video = await this.inDrive(videoArchiveKind(h), h, h.video.sha256);
    const blockedBy = [...stop, ...this.conflicts(h, slot), ...(video ? [] : ['the video is not in Drive yet'])];
    const cover = await this.cover(slot.id);
    const manifest = this.checked(buildReelManifest({
      handoff: h, revision: state.revision + 1, area: areaOf(this.o.mode), blockedBy, networks: this.inOrder(h, todo, run), videoInDrive: video, cover,
      // Asked for and not seen from here: only the agent can look for it (docs › Creative hand-off).
      coverExpected: true, fallbackInDrive: h.cover && (await this.inDrive('engineCover', h, h.cover.sha256)), confirm: this.toConfirm(now),
    }));
    const decision = decisionOf(manifest);
    if (!manifest.publishable && !state.manifest) return this.save(run, 'blocked', manifest.blockedBy.join('; '), now.getTime() > slot.publish.getTime() - minutes(PUBLISHER_LIMITS.coverMinutes));
    if (decision !== state.decision) {
      await this.o.store.write(manifestName(this.o.mode, manifest.id), json(manifest));
      await enqueueDocument(this.o.store, json(manifest), { kind: 'manifest', area: areaOf(this.o.mode), subject: manifest.id, date: slot.date, now });
      Object.assign(state, { revision: manifest.revision, decision, manifest: manifest.id });
    }
    if (stop.length) return this.save(run, 'withdrawn', stop[0]);
    if (!manifest.publishable) return this.save(run, 'blocked', manifest.blockedBy.join('; '), true);
    await this.save(run, 'handed-over', `${manifest.id} for ${manifest.posts.length} posts: waiting for the receipts`);
  }

  // --- by itself --------------------------------------------------------------------
  private async api(run: SlotRun, now: Date): Promise<void> {
    const { handoff: h, state, slot, lease } = run;
    const { provider } = this.o;
    this.fromHistory(run, false);
    const allowed = this.inOrder(h, NETWORKS, run);
    if (!provider) return this.save(run, state.status, `begun by ${state.publisher}, which is not available now: look at the planner`, true);
    const span = minutes(12 * 60);
    const look = () => provider.planner(new Date(slot.publish.getTime() - span), new Date(slot.publish.getTime() + span));
    // Without an answer of the planner nothing is created: an error here ends the slot for this tick.
    const planner = await look();
    const manifest = this.checked(buildReelManifest({
      handoff: h, revision: Math.max(1, state.revision), area: areaOf(this.o.mode), blockedBy: this.conflicts(h, slot), networks: allowed, videoInDrive: null,
      cover: await this.cover(slot.id, true), coverExpected: false, fallbackInDrive: null, confirm: [],
    }));
    for (const post of manifest.posts) for (const n of post.networks) state.targets[n] ??= { status: 'waiting', idempotencyKey: post.idempotencyKeys[n]!, attempts: 0, askedAt: null, at: null, id: null, uuid: null, plannerUrl: null, publicUrl: null, error: null, source: null };
    this.fromPlanner(run, manifest, planner, now);
    await this.receipts(run);
    const occupied = this.occupied(run, manifest, planner);
    const waiting = (post: PostPlan) => post.networks.filter((n) => state.targets[n]!.status === 'waiting' || (state.targets[n]!.status === 'asking' && now.getTime() - Date.parse(state.targets[n]!.askedAt!) >= PUBLISHER_LIMITS.settleMs));
    const open = manifest.posts.filter((p) => waiting(p).length);
    // Networks where the part before is not out are not in the manifest: without this they would look done.
    const held = NETWORKS.filter((n) => !allowed.includes(n) && !DONE.includes(state.targets[n]?.status ?? 'waiting'));
    const end = () => {
      if (!held.length) return this.finish(run);
      const late = this.now().getTime() > slot.publish.getTime() - minutes(PUBLICATION_LIMITS.lastMinutes);
      return this.save(run, late ? 'missed' : 'blocked', `${held.join(', ')}: the part before is not out${late ? '. Nothing is published late without a person' : ''}`, late);
    };
    if (!open.length) return end();
    if (this.off) return this.save(run, 'withdrawn', `publishing is switched off: not scheduled on ${open.flatMap(waiting).join(', ')}`);
    if (now.getTime() > slot.publish.getTime() - minutes(PUBLICATION_LIMITS.lastMinutes)) {
      for (const p of open) for (const n of waiting(p)) Object.assign(state.targets[n]!, { status: 'missed', error: 'not scheduled in time' });
      return this.save(run, 'missed', `not scheduled in time: ${open.flatMap((p) => p.networks).join(', ')}. Nothing is published late without a person`, true);
    }
    if (occupied) return this.save(run, 'blocked', occupied, true);
    if (!manifest.publishable) return this.save(run, 'blocked', manifest.blockedBy.join('; '), now.getTime() > slot.publish.getTime() - minutes(PUBLISHER_LIMITS.coverMinutes)); // earlier the queue pull request may still be on its way
    if (manifest.cover.status !== 'artistic' && now.getTime() < slot.publish.getTime() - minutes(PUBLISHER_LIMITS.coverMinutes)) return this.save(run, 'open', 'waiting for the artistic cover');
    if (!state.manifest) {
      Object.assign(state, { revision: manifest.revision, manifest: manifest.id, decision: decisionOf(manifest) });
      await this.o.store.write(manifestName(this.o.mode, manifest.id), json(manifest));
    }
    if (manifest.cover.status !== 'artistic') this.alertOnce(run, 'cover', 'no artistic cover: the one of the engine is used');

    for (const post of open) {
      const networks = waiting(post);
      if (networks.some((n) => state.targets[n]!.attempts >= PUBLISHER_LIMITS.attempts)) {
        for (const n of networks) Object.assign(state.targets[n]!, { status: 'rejected', error: `${PUBLISHER_LIMITS.attempts} requests without a post in the planner: ${state.targets[n]!.error ?? 'no reason'}` });
        continue;
      }
      try {
        const media = (state.media.video ??= await provider.upload(manifest.media));
        const image = post.cover ? manifest.cover.file : null;
        if (image && state.media.coverOf !== image.sha256) Object.assign(state.media, { cover: await provider.upload(image), coverOf: image.sha256 });
        // Written before asking: whoever comes after a crash knows that the post may exist.
        for (const n of networks) Object.assign(state.targets[n]!, { status: 'asking', attempts: state.targets[n]!.attempts + 1, askedAt: this.now().toISOString() });
        await this.save(run, 'open', `asking for ${networks.join(', ')}`);
        lease.assertHeld();
        await provider.create({ post: { ...post, networks, settings: settingsOf(post, networks) }, at: manifest.publishAt, media, cover: image ? state.media.cover : null });
      } catch (err) {
        if (!(err instanceof ProviderError)) throw err;
        const asked = networks.filter((n) => state.targets[n]!.status === 'asking');
        for (const n of networks) state.targets[n]!.error = err.message.slice(0, MAX_ERROR_CHARS);
        if (err.kind === 'rejected') for (const n of networks) state.targets[n]!.status = 'rejected';
        else if (err.kind !== 'unknown') {
          // Surely not done: it was not an attempt, except when the service is the one to refuse for now.
          for (const n of asked) Object.assign(state.targets[n]!, { status: 'waiting', attempts: state.targets[n]!.attempts - (err.kind === 'temporary' ? 0 : 1) });
          await this.save(run, 'open', err.message);
          if (err.kind === 'temporary') return;
          throw err;
        }
        if (err.kind === 'rejected') {
          await this.save(run, 'attention', `${networks.join(', ')}: ${err.message}`);
          continue;
        }
      }
      // The planner decides, also when the answer was lost.
      for (let i = 0; i < PUBLISHER_LIMITS.looks; i++) {
        if (i) await this.pause(PUBLISHER_LIMITS.lookPauseMs);
        this.fromPlanner(run, manifest, await look(), this.now());
        if (networks.every((n) => state.targets[n]!.status !== 'asking')) break;
      }
      await this.save(run, 'open', `${networks.map((n) => `${n} ${state.targets[n]!.status}`).join(', ')}`);
    }
    await this.receipts(run);
    return end();
  }

  /** Our posts in the planner: known by their uuid, or by network, hour and words. */
  private fromPlanner(run: SlotRun, manifest: Manifest, planner: PlannedPost[], now: Date): void {
    const { state, slot } = run;
    for (const post of manifest.posts)
      for (const n of post.networks) {
        const t = state.targets[n]!;
        const found = planner.find((p) => p.networks.some((x) => x.network === n) && (t.uuid ? p.uuid === t.uuid : this.ours(p, post, slot)));
        if (!found) {
          // A person took it away, or the planner is not telling everything. Never put back: it is said.
          if (t.status === 'scheduled' && t.source === 'planner' && now < slot.publish) Object.assign(t, { status: 'review', error: 'no longer in the planner: deleted there?' });
          continue;
        }
        const seen = found.networks.find((x) => x.network === n)!;
        const was = t.status;
        if (was === 'published') continue;
        Object.assign(t, { status: seen.status, id: found.id, uuid: found.uuid, plannerUrl: found.plannerUrl, publicUrl: seen.publicUrl, error: seen.status === 'failed' ? (seen.detail ?? 'the network refused it') : seen.status === 'review' ? 'in the planner as a draft or to be approved: it will not go out by itself' : null, source: 'planner', at: was === seen.status ? t.at : now.toISOString() });
        if (seen.status === 'scheduled' && !found.hasMedia) Object.assign(t, { status: 'review', error: 'in the planner without its video' });
        if (seen.status === 'scheduled' && post.cover && !found.hasCover) this.alertOnce(run, `cover-${n}`, `${n}: the planner does not show the cover`);
      }
  }
  private ours(p: PlannedPost, post: PostPlan, slot: Slot): boolean {
    return Math.abs(Date.parse(p.at) - slot.publish.getTime()) <= minutes(PUBLISHER_LIMITS.sameMinutes) && p.text.trim() === post.text.trim();
  }
  /** A post that is not ours at our hour: another publisher, or a person, is using the slot. */
  private occupied(run: SlotRun, manifest: Manifest, planner: PlannedPost[]): string | null {
    const mine = new Set(Object.values(run.state.targets).map((t) => t.uuid));
    for (const post of manifest.posts)
      for (const n of post.networks) {
        if (DONE.includes(run.state.targets[n]!.status)) continue;
        const other = planner.find((p) => !mine.has(p.uuid) && !this.ours(p, post, run.slot) && p.networks.some((x) => x.network === n && x.status !== 'failed') && Math.abs(Date.parse(p.at) - run.slot.publish.getTime()) < minutes(PUBLICATION_LIMITS.slotMinutes));
        if (other) return `${n}: the planner already has another post at ${romeIso(new Date(other.at))}: is the previous publisher still at work?`;
      }
    return null;
  }

  // --- what the repository knows ------------------------------------------------------
  private receiptsOnTheWay(): PublicationReceipt[] {
    return listContentFiles(this.o.dirs.publicationPending).entries.flatMap((name) => {
      try {
        const parsed = parseReceipt(readReceiptFile(safeJoin(this.o.dirs.publicationPending, name)));
        return parsed.ok ? [parsed.receipt] : [];
      } catch {
        return []; // the workflow that applies them says what is wrong with it
      }
    });
  }
  /** Reasons why this slot must not be touched, from the state of the repository alone. */
  private conflicts(h: Handoff, slot: Slot): string[] {
    const near = (iso: string | null) => iso !== null && Math.abs(Date.parse(iso) - slot.publish.getTime()) < minutes(PUBLICATION_LIMITS.slotMinutes);
    const others = [
      ...Object.values(this.history.records).filter((r) => r.renderId !== h.renderId && r.platforms.some((p) => p.status !== 'failed' && near(p.scheduledFor))).map((r) => r.renderId),
      ...this.pending.filter((r) => r.renderId !== h.renderId && r.status !== 'failed' && near(r.scheduledFor)).map((r) => r.renderId),
    ];
    const record = this.history.records[h.renderId];
    const earlier = record?.platforms.find((p) => p.status !== 'failed' && p.scheduledFor && !near(p.scheduledFor));
    return [
      ...(others.length ? [`the slot is already used by ${others[0]}`] : []),
      ...(earlier ? [`already on ${earlier.platform} for ${earlier.scheduledFor}: the same video is never published twice`] : []),
      ...(!record ? ['the video is not in history.json: its receipts could not be applied (was it queued?)'] : record.renderStatus !== 'rendered' ? [`history.json says ${record.renderStatus}, not rendered`] : []),
    ];
  }
  /** Part N goes out on a platform only after part N − 1. */
  private inOrder(h: Handoff, networks: readonly Network[], run: SlotRun): Network[] {
    const record = this.history.records[h.renderId];
    const previous = record && previousPartOf(record);
    if (!previous) return [...networks];
    const before = this.history.records[previous];
    const out = networks.filter((n) => {
      const like = inReceipts(n) ? n : 'instagram';
      return before && ['scheduled', 'published'].includes(platformState(before, like));
    });
    const held = networks.filter((n) => !out.includes(n));
    if (held.length) this.alertOnce(run, `order-${held.join('-')}`, `${held.join(', ')}: waits for ${previous}, which is not out there`);
    return out;
  }
  private fromHistory(run: SlotRun, inferThreads: boolean): void {
    const record = this.history.records[run.handoff.renderId];
    const { targets } = run.state;
    for (const p of record?.platforms ?? []) {
      if (p.status === 'failed' && targets[p.platform]?.source !== 'receipts') continue;
      const t = targets[p.platform];
      if (t && (t.status === 'published' || (t.uuid && p.providerPostUuid && t.uuid !== p.providerPostUuid))) {
        if (t.uuid && p.providerPostUuid && t.uuid !== p.providerPostUuid) this.alertOnce(run, `two-${p.platform}`, `${p.platform}: the receipts name another post (${p.providerPostUuid}, ours is ${t.uuid}): there may be two`);
        continue;
      }
      // The planner is read at every run, history learns later: it never takes back what was seen of the same post.
      if (t?.source === 'planner' && p.status !== 'published' && ['failed', 'review'].includes(t.status) && t.uuid === p.providerPostUuid) continue;
      targets[p.platform] = { status: p.status, idempotencyKey: t?.idempotencyKey ?? '', attempts: t?.attempts ?? p.attempts, askedAt: t?.askedAt ?? null, at: p.publishedAt ?? p.scheduledAt, id: p.providerPostId, uuid: p.providerPostUuid, plannerUrl: p.plannerUrl, publicUrl: p.publicUrl, error: p.lastError, source: t?.source === 'planner' ? 'planner' : 'receipts' };
    }
    // No receipt can speak of Threads. With the same words it is in the post of Instagram, and the receipt is about both.
    const instagram = targets.instagram;
    const texts = reelTexts(run.handoff.platformMetadata);
    if (inferThreads && instagram && DONE.includes(instagram.status)) targets.threads = { ...instagram, source: texts.threads === texts.instagram ? 'with instagram' : 'assumed: no receipt can say it' };
  }
  private toConfirm(now: Date): Confirm[] {
    const after = Math.max(this.fromAt ?? Infinity, now.getTime() - PUBLISHER_LIMITS.confirmDays * 86_400_000);
    return Object.values(this.history.records).flatMap((r) => r.platforms.filter((p) => p.status === 'scheduled' && p.scheduledFor && Date.parse(p.scheduledFor) >= after && Date.parse(p.scheduledFor) < now.getTime()).map((p) => confirmOf(r.renderId, p)));
  }

  // --- files ----------------------------------------------------------------------------
  /** Address in Drive, only for a copy whose hash was checked. */
  private async inDrive(kind: 'video' | 'subtitled' | 'engineCover', h: Handoff, digest: string): Promise<{ fileId: string; url: string | null } | null> {
    const { id } = archiveItem({ kind, area: areaOf(this.o.mode), subject: h.renderId, date: h.slot.slice(0, 10), source: 'x', sha256: digest, bytes: 1 });
    const item = (await this.read<ArchiveItem>(objectName(`archive/done/${id}.json`)))?.doc;
    return item?.drive && item.sha256 === digest ? { fileId: item.drive.fileId, url: item.drive.url } : null;
  }
  /** A cover that was handed in (cli: deliver). `inStore`: only if its bytes are in our hands. */
  private async cover(slot: string, inStore = false): Promise<Creative | null> {
    const cover = (await this.read<Creative>(creativeName(this.o.mode, slot)))?.doc ?? null;
    return cover && inStore && !cover.object ? null : cover;
  }
  private checked(m: Manifest): Manifest {
    const wrong = manifestErrors(m);
    if (wrong.length) throw new Error(`the manifest is not valid: ${wrong.join('; ')}`);
    return m;
  }
  private async read<T>(name: string): Promise<{ doc: T; generation: string } | null> {
    const found = await this.o.store.read(name);
    return found && { doc: JSON.parse(found.text) as T, generation: found.generation };
  }

  /** What the repository should be told, in the format it already reads. Made again from the state if one was lost. */
  private async receipts(run: SlotRun): Promise<void> {
    const { state, handoff, slot } = run;
    for (const [network, t] of Object.entries(state.targets) as [Network, Target][]) {
      if (!inReceipts(network) || t.source !== 'planner' || !t.at || !['scheduled', 'published', 'failed'].includes(t.status)) continue;
      const known = this.history.records[handoff.renderId]?.platforms.find((p) => p.platform === network);
      const refs = { ...(t.id ? { providerPostId: t.id } : {}), ...(t.uuid ? { providerPostUuid: t.uuid } : {}), ...(t.plannerUrl ? { plannerUrl: t.plannerUrl } : {}) };
      const scheduledFor = romeIso(slot.publish);
      const of = { scheduled: { scheduledFor }, published: { scheduledFor, publishedAt: romeIso(slot.publish), ...(t.publicUrl?.startsWith('https://') ? { publicUrl: t.publicUrl } : {}), notes: 'State read in the planner, which does not say the minute: the hour is the planned one.' }, failed: { scheduledFor, error: t.error ?? 'no reason given' } }[t.status as 'scheduled' | 'published' | 'failed'];
      const parsed = parseReceipt({ receiptVersion: RECEIPT_VERSION, renderId: handoff.renderId, platform: network, provider: 'metricool', status: t.status, recordedAt: romeIso(new Date(t.at)), ...of, ...refs, recordedBy: RECORDED_BY['metricool-api'] });
      if (!parsed.ok) throw new Error(`receipt of ${network}: ${parsed.errors.join('; ')}`);
      const id = receiptIdOf(parsed.receipt);
      if (known?.status === t.status || known?.receipts.includes(id)) continue;
      const body = Object.fromEntries(Object.entries(parsed.receipt).filter(([, v]) => v !== null));
      try {
        await this.o.store.write(receiptName(this.o.mode, id), json(body), ABSENT);
      } catch (err) {
        if (!(err instanceof PreconditionError)) throw err;
      }
      if (!state.receipts.includes(id)) state.receipts.push(id);
      this.report.receiptsWaiting.push(id);
    }
  }

  // --- state ------------------------------------------------------------------------------
  private async finish(run: SlotRun): Promise<void> {
    const all = Object.entries(run.state.targets) as [Network, Target][];
    const bad = all.filter(([, t]) => !DONE.includes(t.status));
    if (run.state.status === 'missed' && bad.length && bad.every(([, t]) => t.status === 'missed')) return;
    if (bad.length) return this.save(run, bad.some(([, t]) => t.status === 'asking') ? 'open' : 'attention', bad.map(([n, t]) => `${n}: ${t.status}${t.error ? `, ${t.error}` : ''}`).join('; '), !bad.every(([, t]) => t.status === 'asking'));
    return this.save(run, all.every(([, t]) => t.status === 'published') ? 'published' : 'scheduled', `${all.map(([n]) => n).join(', ')}`);
  }
  private alertOnce(run: SlotRun, key: string, text: string): void {
    if (run.state.alerted.includes(key)) return;
    run.state.alerted.push(key);
    this.report.alerts.push(`${run.slot.id}: ${text}`);
  }
  private async save(run: SlotRun, status: PublishingState['status'], detail: string, alert = false): Promise<void> {
    const { state } = run;
    if (alert) this.alertOnce(run, `${status}: ${detail}`.slice(0, 300), `${status}: ${detail}`);
    if (state.history.at(-1)?.status !== status || state.detail !== detail) state.history.push({ status, at: this.now().toISOString(), detail });
    Object.assign(state, { status, detail });
    run.lease.assertHeld();
    if (REPORTED.includes(status) && state.reported !== status) {
      const { targets, history, renderId, publisher, publishAt, manifest } = state;
      await enqueueDocument(this.o.store, json({ contract: REPORT_CONTRACT, slot: run.slot.id, renderId, status, detail, publisher, manifest, publishAt, networks: targets, history }), { kind: 'report', area: areaOf(this.o.mode), subject: `${run.slot.id}.${status}`, date: run.slot.date, now: this.now() });
      state.reported = status;
    }
    const text = json(state);
    if (text === run.written) return;
    run.generation = await this.o.store.write(stateName(this.o.mode, run.slot.id), text, run.generation);
    run.written = text;
    this.o.log(`${run.slot.id}: ${status} · ${detail}`);
  }
  private line({ slot, state }: SlotRun): void {
    this.report.slots.push({ slot: slot.id, publisher: state.publisher, status: state.status, detail: state.detail, networks: Object.fromEntries(Object.entries(state.targets).map(([n, t]) => [n, t.status])) });
  }
}

class SlotRun {
  written: string | null = null;
  constructor(readonly slot: Slot, readonly handoff: Handoff, readonly state: PublishingState, public generation: string, readonly lease: Lease) {}
}
const settingsOf = (post: PostPlan, networks: Network[]) => Object.fromEntries(Object.entries(post.settings).filter(([field]) => networks.some((n) => field === `${n}Data`)));

/** Receipts written by `metricool-api` that the repository does not have yet, as files for `publication/pending/`. */
export async function exportReceipts(store: ObjectStore, mode: RunMode, history: History, dir: string): Promise<string[]> {
  const written: string[] = [];
  for (const o of await store.list(`${folder(mode)}/receipts/`)) {
    const parsed = parseReceipt(JSON.parse((await store.read(o.name))!.text));
    if (!parsed.ok) throw new Error(`${o.name}: ${parsed.errors.join('; ')}`);
    const id = receiptIdOf(parsed.receipt);
    const known = history.records[parsed.receipt.renderId]?.platforms.find((p) => p.platform === parsed.receipt.platform);
    if (known?.receipts.includes(id) || known?.status === 'published') continue;
    writeJsonAtomic(safeJoin(dir, `${id}.json`), Object.fromEntries(Object.entries(parsed.receipt).filter(([, v]) => v !== null)));
    written.push(id);
  }
  return written;
}
