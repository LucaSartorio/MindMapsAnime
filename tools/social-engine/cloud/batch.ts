import { existsSync, readdirSync } from 'node:fs';
import type { PipelineDirs } from '../pipeline/dirs';
import { isRegularFile, safeJoin } from '../pipeline/fs';
import { platformState, type History } from '../pipeline/history';
import { isIsoTimestamp, isSafeHttpsUrl, PROVIDER_REF_RE, PROVIDER_UUID_RE, readReceiptFile, RECORDED_BY_RE } from '../pipeline/publication';
import { sha256 } from '../pipeline/storyOutputs';
import { archiveFolder, archiveItem, doneName, enqueueDocument, type ArchiveItem, type Kind } from './archive';
import { areaOf, videoArchiveKind, type Handoff, type RunMode, type SlotRecord } from './orchestrate';
import { briefName, IMAGE_POST, type BriefState } from './publish/briefs';
import { PUBLICATION_LIMITS, romeIso, type Manifest } from './publish/manifest';
import { inReceipts, NETWORKS, type Network } from './publish/networks';
import { manifestName, stateName, type PublishingState } from './publish/publisher';
import { check, fields, type Shape } from './publish/shape';
import { BATCH, dayBefore, romeInstant, TIME_ZONE, type Slot } from './schedule';
import { ABSENT, objectName, type ObjectStore } from './store';

/**
 * One day in one file: two videos and one image post, where each of them stands, and what is still to do and by whom. It is
 * worked out again at every run from what is really there (records, receipts, archive) and decides nothing: words, networks
 * and hours stay in the brief and in the publication manifest of each content, which it points to.
 */
export const BATCH_CONTRACT = 'social-daily-batch/1';
export const IMAGE_RECEIPT_CONTRACT = 'social-image-receipt/1';
export const WAKE_CONTRACT = 'social-batch-wake/1';
export const NOTES_FOLDER = 'tools/social-engine/publication/batch';

/** waiting: nothing chosen · preparing · ready: an agent can schedule it · partial: on some networks · scheduled · published · blocked */
export type ContentStatus = 'waiting' | 'preparing' | 'ready' | 'partial' | 'scheduled' | 'published' | 'blocked';
export type Worker = 'cloud' | 'repository' | 'content-agent' | 'image-agent' | 'publishing-agent';
export type Missing = { slot: string; step: string; who: Worker; /** False = it can not be seen from the cloud: look before doing it. */ known: boolean; detail: string };
export type DocumentRef = { id: string; file: string; folder: string; driveUrl: string | null };
export type BatchContent = {
  slot: string;
  kind: 'reel' | 'image';
  status: ContentStatus;
  publishAtRome: string;
  notAfter: string;
  renderId: string | null;
  contentType: string | null;
  title: string | null;
  /** Validated, with its sound. */
  video: { name: string; sha256: string; validation: string; driveUrl: string | null } | null;
  brief: DocumentRef | null;
  /** Picture asked to the image agent: the cover of a video, or the image post itself. */
  picture: { name: string; folder: string; fallback: boolean } | null;
  /** The publication manifest. Of the image post it is the field `publication` of its brief. */
  publication: (DocumentRef & { publishable: boolean }) | null;
  networks: { network: Network; status: string }[];
  /** Image post: the proof to write once it is in the planner. The videos have the receipts of their manifest. */
  receipt: { file: string; body: Record<string, unknown> } | null;
  blocks: string[];
};
export type DailyBatch = {
  contract: typeof BATCH_CONTRACT;
  id: string;
  revision: number;
  mode: string;
  date: string;
  timeZone: string;
  publishable: boolean;
  status: 'preparing' | 'ready' | 'partial' | 'complete';
  outlook: 'on-time' | 'late' | 'blocked';
  publication: 'none' | 'scheduled' | 'confirmed' | 'unverified';
  hours: { images: string; publishing: string; complete: string };
  contents: BatchContent[];
  missing: Missing[];
  /** Image post of the day before, still without a confirmation. */
  confirm: { slot: string; file: string; body: Record<string, unknown> }[];
};

const text = (description?: string): Shape => ({ type: 'string', minLength: 1, maxLength: 4000, ...(description ? { description } : {}) });
const maybe = (extra: Partial<{ pattern: string; description: string }> = {}): Shape => ({ type: ['string', 'null'], ...extra });
const list = (items: Shape, description?: string): Shape => ({ type: 'array', items, ...(description ? { description } : {}) });
const DATE = '\\d{4}-\\d\\d-\\d\\d';
const HOUR: Shape = { type: 'string', pattern: `^${DATE}T\\d\\d:\\d\\d:\\d\\d[+-]\\d\\d:\\d\\d$` };
const DOCUMENT = { id: text(), file: text('Name of the file in Google Drive.'), folder: text('Folder in Google Drive, from the top folder of the archive.'), driveUrl: maybe({ description: 'Null = not in Google Drive yet.' }) };
const TEMPLATE = { file: { type: 'string', pattern: `^${NOTES_FOLDER}/${DATE}-image\\.json$` } as Shape, body: { type: 'object', additionalProperties: true } as Shape };
export const BATCH_SHAPE = fields({
  contract: { const: BATCH_CONTRACT },
  id: { type: 'string', pattern: `^${DATE}-batch\\.r\\d+$` },
  revision: { type: 'integer', minimum: 1, description: 'The highest one is valid.' },
  mode: { enum: ['shadow', 'production'], description: 'shadow = a rehearsal: nothing of it is ever published.' },
  date: { type: 'string', pattern: `^${DATE}$`, description: 'Day of publication, Rome.' },
  timeZone: { const: TIME_ZONE },
  publishable: { type: 'boolean', description: 'False = do nothing with it, whatever else it says.' },
  status: { enum: ['preparing', 'ready', 'partial', 'complete'], description: 'complete = every content is in the planner on all its networks, proved by receipts.' },
  outlook: { enum: ['on-time', 'late', 'blocked'], description: 'late = past the hour and still recoverable · blocked = something will not repair itself.' },
  publication: { enum: ['none', 'scheduled', 'confirmed', 'unverified'], description: 'unverified = an hour has passed and nobody has confirmed the post.' },
  hours: fields({ images: HOUR, publishing: HOUR, complete: HOUR }, { description: 'When each agent works. The hours of publication are in contents[].' }),
  contents: {
    ...(list(fields({
      slot: { type: 'string', pattern: `^${DATE}-(morning|image|evening)$` },
      kind: { enum: ['reel', 'image'] },
      status: { enum: ['waiting', 'preparing', 'ready', 'partial', 'scheduled', 'published', 'blocked'] },
      publishAtRome: HOUR,
      notAfter: HOUR,
      renderId: maybe(),
      contentType: maybe(),
      title: maybe(),
      video: fields({ name: text(), sha256: { type: 'string', pattern: '^[0-9a-f]{64}$' }, validation: { const: 'PASS' }, driveUrl: maybe() }, { nullable: true }),
      brief: fields(DOCUMENT, { nullable: true }),
      picture: fields({ name: text('Can hold the answer of a guess: never write it in the picture.'), folder: text(), fallback: { type: 'boolean', description: 'True = without it the cover of the engine is used.' } }, { nullable: true }),
      publication: fields({ ...DOCUMENT, publishable: { type: 'boolean' } }, { nullable: true }),
      networks: list(fields({ network: { enum: NETWORKS }, status: text() })),
      receipt: fields(TEMPLATE, { nullable: true }),
      blocks: list(text(), 'What stops it for good, or until a person acts.'),
    })) as Extract<Shape, { items: Shape }>),
    minItems: 3,
  },
  missing: list(fields({ slot: text(), step: { enum: ['choice', 'queue', 'record', 'video', 'archive', 'brief', 'picture', 'publication', 'schedule', 'confirm'] }, who: { enum: ['cloud', 'repository', 'content-agent', 'image-agent', 'publishing-agent'] }, known: { type: 'boolean', description: 'False = the cloud can not see it: look before doing it.' }, detail: text() })),
  confirm: list(fields({ slot: text(), ...TEMPLATE })),
});
export const batchSchema = (): Record<string, unknown> => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://animapverse.com/schemas/social-daily-batch.v1.schema.json',
  title: 'AniMapVerse daily batch',
  description: 'The three contents of a day. Generated from cloud/batch.ts (npm run social:schema). Contract: docs/SOCIAL_CLOUD_BATCH.md.',
  ...BATCH_SHAPE,
});
export function batchErrors(raw: unknown): string[] {
  const wrong = check(BATCH_SHAPE, raw, 'batch');
  if (wrong.length) return wrong;
  const b = raw as DailyBatch;
  const say = (bad: boolean, what: string) => (bad ? [what] : []);
  const ids = b.contents.flatMap((c) => (c.renderId ? [c.renderId] : []));
  return [
    ...say(b.id !== `${b.date}-batch.r${b.revision}`, 'id is not date and revision'),
    ...say(b.contents.map((c) => c.slot).join() !== ['morning', 'image', 'evening'].map((s) => `${b.date}-${s}`).join(), 'the contents are not morning, image and evening of the day'),
    ...say(b.contents.some((c) => (c.kind === 'image') !== c.slot.endsWith('-image')), 'a content has the wrong kind'),
    ...say(new Set(ids).size !== ids.length, 'the same video is there twice'),
    ...say(b.publishable !== (b.mode === 'production'), 'only a production batch is publishable'),
    ...say(b.status === 'complete' && b.contents.some((c) => c.status !== 'scheduled' && c.status !== 'published'), 'it says complete and it is not'),
  ];
}

// --- what the agents write in the repository ---------------------------------------------
export type ImageReceipt = { contract: typeof IMAGE_RECEIPT_CONTRACT; slot: string; recordedAt: string; recordedBy: string; networks: { network: Network; status: 'scheduled' | 'published' | 'failed'; providerPostId?: string; providerPostUuid?: string; plannerUrl?: string; publicUrl?: string; error?: string }[] };
/** A note in `publication/batch/`: the proof of an image post, or a request to look again. Empty = valid. */
export function noteErrors(name: string, raw: unknown): string[] {
  const found = new RegExp(`^(${DATE})-(image|wake)\\.json$`).exec(name);
  if (!found) return [`"${name}" is not a note: 2027-01-15-image.json or 2027-01-15-wake.json`];
  const o = (raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}) as Record<string, unknown>;
  const [, date, kind] = found;
  const say = (bad: boolean, what: string) => (bad ? [what] : []);
  const only = (x: Record<string, unknown>, keys: string[], at: string) => Object.keys(x).filter((k) => !keys.includes(k)).map((k) => `${at}${k} is not known`);
  const when = say(typeof o.recordedAt !== 'string' || !isIsoTimestamp(o.recordedAt), 'recordedAt must be a moment with its offset');
  const who = say(typeof o.recordedBy !== 'string' || !RECORDED_BY_RE.test(o.recordedBy), 'recordedBy is missing or has the wrong form');
  if (kind === 'wake') return [...say(o.contract !== WAKE_CONTRACT, `contract must be ${WAKE_CONTRACT}`), ...say(o.batch !== `${date}-batch`, 'batch is of another day'), ...when, ...who, ...say(typeof o.reason !== 'string' || !o.reason || o.reason.length > 300, 'reason: 1 to 300 characters'), ...only(o, ['contract', 'batch', 'recordedAt', 'recordedBy', 'reason'], '')];
  const networks = Array.isArray(o.networks) ? (o.networks as Record<string, unknown>[]) : [];
  return [
    ...say(o.contract !== IMAGE_RECEIPT_CONTRACT, `contract must be ${IMAGE_RECEIPT_CONTRACT}`),
    ...say(o.slot !== `${date}-image`, 'slot is of another day'),
    ...when, ...who,
    ...say(!networks.length, 'networks is empty'),
    ...say(new Set(networks.map((n) => n?.network)).size !== networks.length, 'a network is there twice'),
    ...only(o, ['contract', 'slot', 'recordedAt', 'recordedBy', 'networks'], ''),
    ...networks.flatMap((n, i) => {
      const at = `networks[${i}].`;
      if (!n || typeof n !== 'object') return [`${at} is not an object`];
      const url = (k: string) => say(n[k] !== undefined && (typeof n[k] !== 'string' || !isSafeHttpsUrl(n[k] as string)), `${at}${k} is not a safe address`);
      return [
        ...say(!NETWORKS.includes(n.network as Network), `${at}network is not known`),
        ...say(!['scheduled', 'published', 'failed'].includes(n.status as string), `${at}status must be scheduled, published or failed`),
        // Only what the planner gave counts as a proof.
        ...say(n.status !== 'failed' && n.providerPostId === undefined && n.providerPostUuid === undefined, `${at}needs the id of the post in the planner`),
        ...say(n.providerPostId !== undefined && !(typeof n.providerPostId === 'string' && PROVIDER_REF_RE.test(n.providerPostId)), `${at}providerPostId has the wrong form`),
        ...say(n.providerPostUuid !== undefined && !(typeof n.providerPostUuid === 'string' && PROVIDER_UUID_RE.test(n.providerPostUuid)), `${at}providerPostUuid has the wrong form`),
        ...say(n.error !== undefined && (typeof n.error !== 'string' || n.error.length > 1000), `${at}error is too long`),
        ...url('plannerUrl'), ...url('publicUrl'),
        ...only(n, ['network', 'status', 'providerPostId', 'providerPostUuid', 'plannerUrl', 'publicUrl', 'error'], at),
      ];
    }),
  ];
}
/** Every file of the folder that is not a valid note, with its reasons. */
export function wrongNotes(dirs: PipelineDirs): string[] {
  if (!existsSync(dirs.publicationBatch)) return [];
  return readdirSync(dirs.publicationBatch).filter((name) => name !== 'README.md').flatMap((name) => {
    let errors: string[];
    try {
      errors = noteErrors(name, readReceiptFile(safeJoin(dirs.publicationBatch, name)));
    } catch (err) {
      errors = [(err as Error).message];
    }
    return errors.length ? [`publication/batch/${name}: ${errors.join('; ')}`] : [];
  });
}
/** Null = not there. A note that is not valid proves nothing, and is said. */
export function imageReceipt(dirs: PipelineDirs, date: string): { receipt: ImageReceipt | null; wrong: string | null } {
  const name = `${date}-image.json`;
  const file = safeJoin(dirs.publicationBatch, name);
  if (!isRegularFile(file)) return { receipt: null, wrong: null };
  try {
    const raw = readReceiptFile(file);
    const errors = noteErrors(name, raw);
    return errors.length ? { receipt: null, wrong: `publication/batch/${name}: ${errors.join('; ')}` } : { receipt: raw as ImageReceipt, wrong: null };
  } catch (err) {
    return { receipt: null, wrong: `publication/batch/${name}: ${(err as Error).message}` };
  }
}
const receiptBody = (date: string, networks: readonly Network[], status: 'scheduled' | 'published') => ({ contract: IMAGE_RECEIPT_CONTRACT, slot: `${date}-image`, recordedBy: 'chatgpt-work-publishing-agent', networks: networks.map((network) => ({ network, status })) });

// --- the day -----------------------------------------------------------------------------
/** What the orchestrator knows of one of the two videos. */
export type ReelFacts = { slot: Slot; record: SlotRecord | null; /** Why nothing is chosen yet. */ waiting: string | null };
export type BatchLine = { date: string; id: string; status: DailyBatch['status']; outlook: DailyBatch['outlook']; publication: DailyBatch['publication']; contents: Record<string, ContentStatus>; missing: string[] };
export type BatchState = { batch: DailyBatch; decision: string; /** Last revision that went to Google Drive. */ sent: string | null; history: { at: string; status: string; outlook: string; publication: string }[] };
export const batchName = (mode: RunMode, date: string) => objectName(`handoff/${mode}/batches/${date}.json`);
export const batchLine = ({ date, id, status, outlook, publication, contents, missing }: DailyBatch): BatchLine => ({ date, id, status, outlook, publication, contents: Object.fromEntries(contents.map((c) => [c.slot, c.status])), missing: missing.map((m) => `${m.slot}: ${m.step} (${m.who})`) });
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const OUT = ['scheduled', 'published'];

export type BatchesOptions = { mode: RunMode; dirs: PipelineDirs; store: ObjectStore; log: (line: string) => void; /** Copies go to Google Drive: without it nothing can be "in Drive". */ archive: boolean };
export class Batches {
  constructor(private readonly o: BatchesOptions) {}

  async tick(date: string, reels: readonly ReelFacts[], history: History, now: Date): Promise<BatchLine & { alerts: string[] }> {
    const { mode, store } = this.o;
    const saved = await store.read(batchName(mode, date));
    const before = saved ? (JSON.parse(saved.text) as BatchState) : null;
    const { batch: facts, alerts } = await this.facts(date, reels, history, now);
    const decision = sha256(JSON.stringify(facts));
    if (before?.decision === decision && (before.sent === before.batch.id || !this.due(before.batch, now))) return { ...batchLine(before.batch), alerts };
    const revision = before ? (before.decision === decision ? before.batch.revision : before.batch.revision + 1) : 1;
    const { contract, ...rest } = facts;
    const batch: DailyBatch = { contract, id: `${date}-batch.r${revision}`, revision, ...rest };
    const wrong = batchErrors(batch);
    if (wrong.length) throw new Error(`not valid: ${wrong.join('; ')}`);
    const state: BatchState = { batch, decision, sent: before?.sent ?? null, history: before?.history ?? [] };
    const last = state.history.at(-1);
    if (last?.status !== batch.status || last.outlook !== batch.outlook || last.publication !== batch.publication) state.history = [...state.history, { at: now.toISOString(), status: batch.status, outlook: batch.outlook, publication: batch.publication }];
    if (this.due(batch, now)) {
      // First for the archive: a stop in between only sends the same file again.
      await enqueueDocument(store, json(batch), { kind: 'batch', area: areaOf(mode), subject: batch.id, date, now });
      state.sent = batch.id;
    }
    await store.write(batchName(mode, date), json(state), saved?.generation ?? ABSENT);
    this.o.log(`${batch.id}: ${batch.status}, ${batch.outlook}`);
    return { ...batchLine(batch), alerts };
  }

  /** Worth a copy in Drive: nothing is on its way in the cloud, or the agents are about to read it. */
  private due(batch: DailyBatch, now: Date): boolean {
    return this.o.archive && (!batch.missing.some((m) => m.who === 'cloud') || now >= new Date(romeInstant(batch.date, BATCH.images).getTime() - 15 * 60_000));
  }

  private async facts(date: string, reels: readonly ReelFacts[], history: History, now: Date) {
    const missing: Missing[] = [];
    const alerts: string[] = [];
    const [morning, evening] = await Promise.all(reels.map((r) => this.reel(r, history, now, missing)));
    const image = await this.image(date, now, missing, alerts);
    const contents = [morning, image, evening];
    const order = contents.map((c) => c.slot);
    missing.sort((a, b) => order.indexOf(a.slot) - order.indexOf(b.slot));
    const out = contents.filter((c) => OUT.includes(c.status));
    const status: DailyBatch['status'] = out.length === contents.length ? 'complete' : contents.some((c) => OUT.includes(c.status) || c.status === 'partial') ? 'partial' : contents.every((c) => c.status === 'ready') ? 'ready' : 'preparing';
    const outlook: DailyBatch['outlook'] = contents.some((c) => c.blocks.length) ? 'blocked' : status !== 'complete' && now >= romeInstant(date, BATCH.overdue) ? 'late' : 'on-time';
    const publication: DailyBatch['publication'] = contents.every((c) => c.status === 'published') ? 'confirmed' : contents.some((c) => c.status !== 'published' && now.getTime() >= Date.parse(c.publishAtRome)) ? 'unverified' : status === 'complete' ? 'scheduled' : 'none';
    const at = (time: string) => romeIso(romeInstant(date, time));
    const batch: Omit<DailyBatch, 'id' | 'revision'> = { contract: BATCH_CONTRACT, mode: this.o.mode, date, timeZone: TIME_ZONE, publishable: this.o.mode === 'production', status, outlook, publication, hours: { images: at(BATCH.images), publishing: at(BATCH.publishing), complete: at(BATCH.complete) }, contents, missing, confirm: this.yesterday(date) };
    return { batch, alerts };
  }

  private async reel({ slot, record, waiting }: ReelFacts, history: History, now: Date, missing: Missing[]): Promise<BatchContent> {
    const { mode } = this.o;
    const real = mode === 'production';
    const add = (step: string, who: Worker, detail: string, known = true) => void missing.push({ slot: slot.id, step, who, known, detail });
    const base = { slot: slot.id, kind: 'reel' as const, publishAtRome: romeIso(slot.publish), notAfter: romeIso(new Date(slot.publish.getTime() - PUBLICATION_LIMITS.lastMinutes * 60_000)), receipt: null };
    const over = now.getTime() > Date.parse(base.notAfter);
    if (!record?.renderId) {
      const why = record?.detail ?? waiting ?? 'no video chosen yet';
      if (!over) add('choice', 'cloud', why);
      return { ...base, status: over ? 'blocked' : 'waiting', renderId: null, contentType: null, title: null, video: null, brief: null, picture: null, publication: null, networks: NETWORKS.map((network) => ({ network, status: 'waiting' })), blocks: over ? [why] : [] };
    }
    const { renderId } = record;
    const made = ['ready', 'scheduled', 'published'].includes(record.status);
    const lost = record.status === 'failed' || record.status === 'missed';
    const handoff = made || lost ? await this.read<Handoff>(objectName(`handoff/${mode}/${slot.id}.json`)) : null;
    const ours = handoff?.renderId === renderId ? handoff : null;
    const state = ours && (await this.read<PublishingState>(stateName(mode, slot.id)));
    const publishing = state?.renderId === renderId ? state : null;
    const known = history.records[renderId];
    const copy = ours && (await this.file(videoArchiveKind(ours), renderId, slot.date, ours.video.sha256));
    const video = ours && copy && { name: copy.name, sha256: ours.video.sha256, validation: 'PASS', driveUrl: copy.driveUrl };
    const asked = await this.read<BriefState>(briefName(mode, slot.id));
    const brief = asked?.renderId === renderId ? asked.brief : null;
    const briefRef = brief && (await this.document('brief', brief.id, slot.date, json(brief)));
    const manifestId = real ? publishing?.manifest : ours && `${slot.id}.r1`;
    const manifest = manifestId ? await this.read<Manifest>(manifestName(mode, manifestId)) : null;
    const publication = manifest && { ...(await this.document('manifest', manifest.id, slot.date, json(manifest))), publishable: manifest.publishable };
    const networks = NETWORKS.map((network) => {
      const receipt = inReceipts(network) && known ? platformState(known, network) : null;
      // No receipt can speak of Threads: it goes out with the post of Instagram (publisher.ts).
      if (!inReceipts(network) && known && !publishing) return { network, status: OUT.includes(platformState(known, 'instagram')) ? platformState(known, 'instagram') : 'waiting' };
      return { network, status: publishing?.targets[network]?.status ?? (receipt && [...OUT, 'failed'].includes(receipt) ? receipt : 'waiting') };
    });
    const out = networks.filter((n) => OUT.includes(n.status));
    const scheduled = out.length === networks.length;
    const status = scheduled ? (networks.every((n) => n.status === 'published') ? 'published' : 'scheduled') : null;

    const blocks: string[] = [];
    if (!scheduled) {
      if (lost) blocks.push(`${record.status}: ${record.detail}`);
      else if (over) blocks.push(`its hour is over and no receipt says it is on ${networks.filter((n) => !out.includes(n)).map((n) => n.network).join(', ')}: look at the planner`);
      else {
        const refused = networks.filter((n) => ['failed', 'rejected', 'review'].includes(n.status));
        if (refused.length) blocks.push(`refused by ${refused.map((n) => n.network).join(', ')}: look at the planner`);
        const first = missing.length;
        if (real && !known) add('queue', 'content-agent', `${renderId} is not in the queue: without it its receipts can not be applied`);
        else if (real && known.renderStatus !== 'rendered') add('record', 'repository', `history.json says ${known.renderStatus}: the workflow "Social render" has to finish`);
        if (!ours) add('video', 'cloud', record.detail);
        else if (!video?.driveUrl) add('archive', 'cloud', 'the video is not in Google Drive yet');
        if (!briefRef?.driveUrl) add('brief', 'cloud', briefRef ? 'the brief of the cover is not in Google Drive yet' : 'the brief of the cover is not written yet');
        const waits = missing.length > first;
        if (manifest?.cover.status !== 'artistic') add('picture', 'image-agent', `${brief?.deliver.name ?? 'the cover'}: without it the cover of the engine is used`, false);
        if (publication?.publishable && publication.driveUrl) add('schedule', 'publishing-agent', networks.filter((n) => !out.includes(n)).map((n) => n.network).join(', '));
        else if (!waits && publishing && ['blocked', 'attention', 'withdrawn', 'missed'].includes(publishing.status)) blocks.push(publishing.detail);
        else if (real && !waits) add('publication', 'cloud', publication?.publishable ? 'the publication manifest is not in Google Drive yet' : 'the publication manifest is not written yet');
      }
    } else if (status === 'scheduled' && now >= slot.publish) add('confirm', 'publishing-agent', 'its hour has passed: is it published?');
    // A rehearsal is ready when everything an agent would read is there; only production can be published.
    const ready = real ? publication?.publishable && publication.driveUrl : manifest && video?.driveUrl && briefRef?.driveUrl;
    return {
      ...base, renderId, blocks, video, brief: briefRef, publication, networks,
      status: status ?? (blocks.length ? 'blocked' : out.length ? 'partial' : ready ? 'ready' : 'preparing'),
      contentType: ours?.contentType ?? null,
      title: ours?.platformMetadata.youtubeTitle ?? null,
      picture: brief && { name: brief.deliver.name, folder: brief.deliver.folder, fallback: true },
    };
  }

  private async image(date: string, now: Date, missing: Missing[], alerts: string[]): Promise<BatchContent> {
    const slot = `${date}-image`;
    const publishAt = romeInstant(date, IMAGE_POST.publish);
    const notAfter = new Date(publishAt.getTime() - PUBLICATION_LIMITS.lastMinutes * 60_000);
    const add = (step: string, who: Worker, detail: string, known = true) => void missing.push({ slot, step, who, known, detail });
    const saved = await this.read<BriefState>(briefName(this.o.mode, slot));
    const brief = saved?.brief ?? null;
    const m = brief?.publication ?? null;
    const ref = brief && (await this.document('brief', brief.id, date, json(brief)));
    const wanted = m?.posts.flatMap((p) => p.networks) ?? [];
    const { receipt, wrong } = imageReceipt(this.o.dirs, date);
    if (wrong) alerts.push(`${slot}: ${wrong}`);
    const networks = wanted.map((network) => ({ network, status: receipt?.networks.find((n) => n.network === network)?.status ?? 'waiting' }));
    const out = networks.filter((n) => OUT.includes(n.status));
    const scheduled = networks.length > 0 && out.length === networks.length;
    const status = scheduled ? (networks.every((n) => n.status === 'published') ? 'published' : 'scheduled') : null;
    const blocks: string[] = [];
    if (!scheduled) {
      const refused = networks.filter((n) => n.status === 'failed');
      // Without its proof it may still be out: that is "unverified", never "lost".
      if (refused.length) blocks.push(`refused by ${refused.map((n) => n.network).join(', ')}: look at the planner`);
      else if (now > notAfter) add('confirm', 'publishing-agent', brief ? 'its hour is over and nobody wrote whether it is in the planner' : 'its hour is over and it was never asked for', false);
      else if (!ref?.driveUrl) add('brief', 'cloud', ref ? 'its brief is not in Google Drive yet' : 'its brief is not written yet');
      else if (this.o.mode === 'production' && !m!.publishable) blocks.push(...m!.blockedBy);
      else {
        add('picture', 'image-agent', brief!.deliver.name, false);
        if (m!.publishable) add('schedule', 'publishing-agent', networks.filter((n) => !out.includes(n)).map((n) => n.network).join(', '), false);
      }
    } else if (status === 'scheduled' && now >= publishAt) add('confirm', 'publishing-agent', 'its hour has passed: is it published?');
    return {
      slot, kind: 'image', publishAtRome: romeIso(publishAt), notAfter: romeIso(notAfter), renderId: null, contentType: m?.contentType ?? null, title: m?.title ?? null, video: null, brief: ref,
      picture: brief && { name: brief.deliver.name, folder: brief.deliver.folder, fallback: false },
      publication: ref && m && { ...ref, publishable: m.publishable },
      networks, blocks,
      receipt: m?.publishable && !scheduled ? { file: `${NOTES_FOLDER}/${slot}.json`, body: receiptBody(date, wanted, 'scheduled') } : null,
      status: status ?? (blocks.length ? 'blocked' : out.length ? 'partial' : !brief ? 'waiting' : ref?.driveUrl && (m?.publishable || this.o.mode !== 'production') ? 'ready' : 'preparing'),
    };
  }

  /** The image post of the day before was only scheduled: its proof is written again with "published". */
  private yesterday(date: string): DailyBatch['confirm'] {
    const day = dayBefore(date, 1);
    const { receipt } = imageReceipt(this.o.dirs, day);
    if (!receipt?.networks.some((n) => n.status === 'scheduled')) return [];
    return [{ slot: `${day}-image`, file: `${NOTES_FOLDER}/${day}-image.json`, body: { ...receipt } }];
  }

  // --- where a file is ---------------------------------------------------------------------
  private async read<T>(name: string): Promise<T | null> {
    const found = await this.o.store.read(name);
    return found && (JSON.parse(found.text) as T);
  }
  /** The address is given only for a copy whose hash was checked by the archive. */
  private async file(kind: Kind, subject: string, date: string, digest: string): Promise<{ id: string; name: string; folder: string; driveUrl: string | null }> {
    const area = areaOf(this.o.mode);
    const { id, name } = archiveItem({ kind, area, subject, date, source: 'x', sha256: digest, bytes: 1 });
    const done = await this.read<ArchiveItem>(doneName(id));
    return { id, name, folder: archiveFolder(kind, date, area).join('/'), driveUrl: done?.drive && done.sha256 === digest ? (done.drive.url ?? `https://drive.google.com/file/d/${done.drive.fileId}/view`) : null };
  }
  private async document(kind: 'brief' | 'manifest', id: string, date: string, body: string): Promise<DocumentRef> {
    const { name, folder, driveUrl } = await this.file(kind, id, date, sha256(body));
    return { id, file: name, folder, driveUrl };
  }
}
