import { closeSync, openSync, readSync } from 'node:fs';
import path from 'node:path';
import { VERTICAL_FORMAT } from '../../config/defaults';
import { buildCoverPrompt, POST_FORMAT, POST_VIEWS, PROMPT_START } from '../../creative/coverPrompt';
import type { FeedItem } from '../../growth/feed';
import { planImagePost } from '../../growth/imagePost';
import { buildPlatformMetadata } from '../../growth/metadata';
import { buildPerformance } from '../../growth/performance';
import type { NextPlan } from '../../growth/plan';
import { loadMetricsSafe } from '../../pipeline/analytics';
import type { Catalog } from '../../pipeline/catalog';
import { parseContentRequest, planContent, socialMetaFor, type PlannedContent } from '../../pipeline/content';
import type { PipelineDirs } from '../../pipeline/dirs';
import { readJsonFile, safeJoin } from '../../pipeline/fs';
import type { History } from '../../pipeline/history';
import { archiveFolder, archiveItem, enqueueDocument, enqueueFile } from '../archive';
import { areaOf, type RunMode } from '../orchestrate';
import { BATCH, inBatch, romeInstant, romeTime, TIME_ZONE, type BatchDays, type Slot } from '../schedule';
import { ABSENT, objectName, PreconditionError, type ObjectStore } from '../store';
import { buildImageManifest, decisionOf, MANIFEST_SHAPE, manifestErrors, romeIso, type Creative, type Manifest } from './manifest';
import { creativeName, parseSlot, PUBLISHER_LIMITS, type PublisherName } from './publisher';
import { check, fields, type Shape } from './shape';

/**
 * What an agent that draws needs, and nothing else: the prompt, the shape, the name and the folder of the file. A cover for
 * each video, and the image post of the day with its words and settings already decided. The subject is never the agent's
 * choice: a video has its own, the image post gets one from the selector of the growth engine (growth/imagePost.ts).
 */
export const BRIEF_CONTRACT = 'social-creative-brief/1';
export const IMAGE_POST = { publish: '14:00', from: '05:30', makeBy: '13:30' } as const;
export type Brief = {
  contract: typeof BRIEF_CONTRACT;
  id: string;
  revision: number;
  mode: string;
  slot: string;
  kind: 'cover' | 'image-post';
  language: 'en';
  makeBy: string;
  timeZone: string;
  prompt: string;
  /** Where the picture goes. The name can hold the answer of a guess: it is for the file, not for the picture. */
  deliver: { name: string; folder: string; mimeType: 'image/png'; width: number; height: number };
  /** Image post only: how it is published. */
  publication: Manifest | null;
};
const text = (description?: string): Shape => ({ type: 'string', minLength: 1, maxLength: 20_000, ...(description ? { description } : {}) });
export const BRIEF_SHAPE = fields({
  contract: { const: BRIEF_CONTRACT },
  id: { type: 'string', pattern: '^\\d{4}-\\d\\d-\\d\\d-(morning|evening|image)\\.r\\d+$' },
  revision: { type: 'integer', minimum: 1 },
  mode: { enum: ['shadow', 'production'], description: 'shadow = a trial: the picture may be made, never published.' },
  slot: { type: 'string', pattern: '^\\d{4}-\\d\\d-\\d\\d-(morning|evening|image)$' },
  kind: { enum: ['cover', 'image-post'] },
  language: { const: 'en' },
  makeBy: { type: 'string', pattern: '^\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d[+-]\\d\\d:\\d\\d$', description: 'Rome. Later the publisher no longer waits for it.' },
  timeZone: { const: TIME_ZONE },
  prompt: text('Everything the picture must show and must not show.'),
  deliver: fields({ name: text('Name of the file. Never write or hint at it in the picture.'), folder: text('Folder in Google Drive, from the top folder of the archive.'), mimeType: { const: 'image/png' }, width: { type: 'integer', minimum: 1 }, height: { type: 'integer', minimum: 1 } }),
  publication: { ...(MANIFEST_SHAPE as Extract<Shape, { properties: unknown }>), type: ['object', 'null'], description: 'Image post only: same contract as a publication manifest.' },
});
export const briefSchema = (): Record<string, unknown> => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://animapverse.com/schemas/social-creative-brief.v1.schema.json',
  title: 'AniMapVerse creative brief',
  description: 'One picture to make. Generated from cloud/publish/briefs.ts (npm run social:schema). Contract: docs/SOCIAL_CLOUD_AGENTS.md.',
  ...BRIEF_SHAPE,
});
export function briefErrors(raw: unknown): string[] {
  const wrong = check(BRIEF_SHAPE, raw, 'brief');
  if (wrong.length) return wrong;
  const b = raw as Brief;
  return [
    ...(b.id === `${b.slot}.r${b.revision}` ? [] : ['id is not slot and revision']),
    ...((b.kind === 'image-post') === (b.publication !== null) && b.slot.endsWith('-image') === (b.kind === 'image-post') ? [] : ['only an image post has its publication']),
    ...(b.publication ? manifestErrors(b.publication) : []),
    ...(b.publication && (b.publication.id !== b.id || b.publication.media.name !== b.deliver.name) ? ['the publication is of another file'] : []),
  ];
}

export type BriefState = { slot: string; revision: number; decision: string; brief: Brief; renderId: string; /** Image post: what the next choice must know. */ item: FeedItem | null };
export const briefName = (mode: RunMode, slot: string) => objectName(`handoff/${mode}/briefs/${slot}.json`);
const message = (err: unknown) => (err instanceof Error ? err.message : String(err));
const json = (v: unknown) => `${JSON.stringify(v, null, 2)}\n`;
const minutes = (n: number) => n * 60_000;

/** A slot whose video is known. */
export type Chosen = { slot: Slot; content: Record<string, unknown>; renderId: string };
export type BriefReport = { made: string[]; alerts: string[] };
export type BriefsOptions = { mode: RunMode; dirs: PipelineDirs; store: ObjectStore; log: (line: string) => void; publisher: PublisherName; from: string | null; /** Days made ahead of time: their image post is asked for with the videos. */ batch?: BatchDays };

export class Briefs {
  private at = new Date();
  constructor(private readonly o: BriefsOptions) {}

  async tick(chosen: readonly Chosen[], history: History, now: Date): Promise<BriefReport> {
    this.at = now;
    const report: BriefReport = { made: [], alerts: [] };
    const attempt = async (slot: string, work: () => Promise<string | null>) => {
      try {
        const made = await work();
        if (made) report.made.push(made);
      } catch (err) {
        if (err instanceof PreconditionError) this.o.log(`${slot}: another run is writing its brief`);
        // Without a brief there is the cover of the engine, or no image post: never a reason to stop a video.
        else report.alerts.push(`${slot}: brief: ${message(err)}`);
      }
    };
    for (const c of chosen) if (now.getTime() < c.slot.publish.getTime() - minutes(PUBLISHER_LIMITS.coverMinutes)) await attempt(c.slot.id, () => this.cover(c));
    const { date, time } = romeTime(now);
    if (time >= IMAGE_POST.from && time < IMAGE_POST.makeBy && !inBatch(date, this.o.batch)) await attempt(`${date}-image`, () => this.image(date, chosen, history, now));
    for (const day of new Set([...chosen.map((c) => c.slot.date), date])) {
      if (!inBatch(day, this.o.batch) || now >= romeInstant(day, IMAGE_POST.makeBy)) continue;
      // Of another subject than the two videos: it waits for both, but not longer than the morning of the day.
      if (chosen.filter((c) => c.slot.date === day).length === 2 || now >= romeInstant(day, IMAGE_POST.from)) await attempt(`${day}-image`, () => this.image(day, chosen, history, now));
    }
    return report;
  }

  private async cover({ slot, content, renderId }: Chosen): Promise<string | null> {
    const saved = await this.o.store.read(briefName(this.o.mode, slot.id));
    const before = saved && (JSON.parse(saved.text) as BriefState);
    if (before?.renderId === renderId) return null;
    // Another video in the slot (orchestrate.ts, 1b): another cover, and the highest revision is the valid one.
    const revision = (before?.revision ?? 0) + 1;
    const plan = await this.plan(content);
    const { story, cover } = plan.resolved;
    const { name } = archiveItem({ kind: 'cover', area: areaOf(this.o.mode), subject: renderId, date: slot.date, source: 'x', sha256: '0'.repeat(64), bytes: 1 });
    const { width, height } = VERTICAL_FORMAT;
    return this.save({
      slot: slot.id, renderId, item: null,
      brief: { ...this.head(slot.id, revision, 'cover', new Date(slot.publish.getTime() - minutes(PUBLISHER_LIMITS.coverMinutes))), prompt: only(buildCoverPrompt({ renderId, story, cover })), deliver: { name, folder: archiveFolder('cover', slot.date, areaOf(this.o.mode)).join('/'), mimeType: 'image/png', width, height }, publication: null },
    }, slot.date, saved?.generation ?? ABSENT, null);
  }

  private async image(date: string, chosen: readonly Chosen[], history: History, now: Date): Promise<string | null> {
    const { mode, store } = this.o;
    const slot = `${date}-image`;
    const publishAt = romeInstant(date, IMAGE_POST.publish);
    const saved = await store.read(briefName(mode, slot));
    const before = saved ? (JSON.parse(saved.text) as BriefState) : null;
    const blockedBy = this.blocked(publishAt);
    const today = before && !inBatch(date, this.o.batch) ? [] : await Promise.all(chosen.filter((c) => c.slot.date === date).map(async (c) => socialMetaFor(await this.plan(c.content))));
    // A video of the day was replaced by one about the same character: another subject, as long as nobody is drawing it.
    const clash = before && inBatch(date, this.o.batch) && now < romeInstant(date, BATCH.images) && today.some((r) => r.characters.some((c) => before.item!.characters.includes(c)));
    if (before && !clash) {
      // Same picture, same words: only the permission to publish it can change.
      const publication: Manifest = { ...before.brief.publication!, blockedBy, publishable: !blockedBy.length };
      if (decisionOf(publication) === before.decision) return null;
      const revision = before.revision + 1;
      const id = `${slot}.r${revision}`;
      return this.save({ ...before, brief: { ...before.brief, id, revision, publication: { ...publication, id, revision } } }, date, saved!.generation, decisionOf(publication));
    }
    const revision = (before?.revision ?? 0) + 1;
    const past = await this.pastImages(slot);
    const catalog = readJsonFile(safeJoin(this.o.dirs.catalog, 'catalog.json'), 32 * 1024 * 1024) as Catalog;
    const next = readJsonFile(safeJoin(this.o.dirs.catalog, 'next.json'), 4 * 1024 * 1024) as NextPlan;
    const pick = planImagePost({
      catalog, history, performance: buildPerformance(history, loadMetricsSafe(this.o.dirs).store), now: now.toISOString(), past,
      today: { animes: [...today.flatMap((r) => r.animes), ...(next.pick?.animes ?? [])], characters: [...today.flatMap((r) => r.characters), ...(next.pick?.characters ?? [])] },
    });
    if (!pick) throw new Error('the growth engine has nothing for the image post');
    const { resolved } = await this.plan(pick.request);
    const facts = { ...resolved.social, part: null, partCount: null };
    const metadata = buildPlatformMetadata(facts, String(pick.request.hook), String(pick.request.ctaType));
    const { name } = archiveItem({ kind: 'post', area: areaOf(mode), subject: date, date, source: 'x', sha256: '0'.repeat(64), bytes: 1 });
    const view = POST_VIEWS[Math.floor(Date.parse(date) / 86_400_000) % POST_VIEWS.length];
    const { badge: _part, ...cover } = resolved.cover;
    const publication = buildImageManifest({ mode, slot, publishAt, revision, name, blockedBy, contentType: pick.item.contentType, title: cover.title, metadata });
    return this.save({
      slot, renderId: pick.item.renderId, item: pick.item,
      brief: {
        ...this.head(slot, revision, 'image-post', romeInstant(date, IMAGE_POST.makeBy)),
        prompt: only(buildCoverPrompt({ renderId: pick.item.renderId, story: { brief: { ...resolved.story.brief, part: null } }, cover, post: { view } })),
        deliver: { name, folder: archiveFolder('post', date, areaOf(mode)).join('/'), mimeType: 'image/png', width: POST_FORMAT.width, height: POST_FORMAT.height },
        publication,
      },
    }, date, saved?.generation ?? ABSENT, decisionOf(publication));
  }

  /** Why today's image post is not for the new agent. */
  private blocked(publishAt: Date): string[] {
    const { mode, publisher, from } = this.o;
    if (mode !== 'production') return [`mode ${mode}`];
    if (publisher !== 'connector') return ['publishing through the connector is switched off'];
    return from && publishAt >= parseSlot(from).publish ? [] : ['the slot belongs to the previous publisher'];
  }
  private async pastImages(slot: string): Promise<FeedItem[]> {
    const names = (await this.o.store.list(`handoff/${this.o.mode}/briefs/`)).map((o) => o.name).filter((n) => n.endsWith('-image.json') && n !== briefName(this.o.mode, slot));
    const docs = await Promise.all(names.map((n) => this.o.store.read(n)));
    return docs.flatMap((d) => (d ? [(JSON.parse(d.text) as BriefState).item!] : [])).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  private async plan(content: Record<string, unknown>): Promise<PlannedContent> {
    const parsed = parseContentRequest(content);
    if (!parsed.ok) throw new Error(parsed.errors.join('; '));
    return planContent(this.o.dirs, parsed.request);
  }
  private head(slot: string, revision: number, kind: Brief['kind'], makeBy: Date) {
    return { contract: BRIEF_CONTRACT, id: `${slot}.r${revision}`, revision, mode: this.o.mode, slot, kind, language: 'en', makeBy: romeIso(makeBy), timeZone: TIME_ZONE } as const;
  }
  private async save(x: Omit<BriefState, 'revision' | 'decision'>, date: string, generation: string, decision: string | null): Promise<string> {
    const { store, mode } = this.o;
    const { brief } = x;
    const wrong = briefErrors(brief);
    if (wrong.length) throw new Error(`not valid: ${wrong.join('; ')}`);
    // First for the archive: a stop in between only writes the same document again.
    await enqueueDocument(store, json(brief), { kind: 'brief', area: areaOf(mode), subject: brief.id, date, now: this.at });
    const state: BriefState = { ...x, revision: brief.revision, decision: decision ?? '' };
    await store.write(briefName(mode, x.slot), json(state), generation);
    this.o.log(`${x.slot}: brief ${brief.id}, ${brief.kind}`);
    return brief.id;
  }
}
/** The line above the marker is for people: a render id can contain the answer of a guess. */
const only = (prompt: string) => prompt.slice(prompt.indexOf(PROMPT_START) + PROMPT_START.length).trim();

/** Width and height from the first bytes of a PNG or JPEG file. */
export function imageSize(file: string): { width: number; height: number; type: 'image/png' | 'image/jpeg' } {
  const head = Buffer.alloc(256 * 1024);
  const fd = openSync(file, 'r');
  const size = readSync(fd, head, 0, head.length, 0);
  closeSync(fd);
  const b = head.subarray(0, size);
  if (size >= 24 && b.toString('latin1', 0, 8) === '\x89PNG\r\n\x1a\n') return { width: b.readUInt32BE(16), height: b.readUInt32BE(20), type: 'image/png' };
  if (size > 4 && b.readUInt16BE(0) === 0xffd8)
    for (let i = 2; i + 9 < size && b[i] === 0xff; i += 2 + b.readUInt16BE(i + 2)) if (b[i + 1] >= 0xc0 && b[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(b[i + 1])) return { width: b.readUInt16BE(i + 7), height: b.readUInt16BE(i + 5), type: 'image/jpeg' };
  throw new Error('not a PNG or JPEG picture');
}

/** A picture made outside, handed in: checked, kept, archived, and (cover) used by the publisher from now on. */
export async function deliver({ store, mode, slot, file }: { store: ObjectStore; mode: RunMode; slot: string; file: string }): Promise<{ name: string; sha256: string }> {
  if (!/^\d{4}-\d\d-\d\d-(morning|evening|image)$/.test(slot)) throw new Error(`"${slot}" is not a slot (2027-01-15-morning, 2027-01-15-image)`);
  const saved = await store.read(briefName(mode, slot));
  if (!saved) throw new Error(`no brief for ${slot} in mode ${mode}: nothing was asked`);
  const { brief, renderId } = JSON.parse(saved.text) as BriefState;
  const { width, height } = brief.deliver;
  const image = imageSize(file);
  const shape = image.width / image.height / (width / height);
  if (Math.abs(shape - 1) > 0.01) throw new Error(`the picture is ${image.width}×${image.height}, ${width}×${height} is needed: crop it, never stretch it`);
  if (image.width < width * 0.6) throw new Error(`the picture is only ${image.width} pixels wide, ${width} are needed`);
  const extension = path.extname(file).toLowerCase();
  if ((image.type === 'image/png') !== (extension === '.png') || (image.type === 'image/jpeg' && !['.jpg', '.jpeg'].includes(extension))) throw new Error(`the file is ${image.type}, its name says ${extension || 'nothing'}`);
  const date = slot.slice(0, 10);
  const item = await enqueueFile(store, file, { kind: brief.kind === 'cover' ? 'cover' : 'post', area: areaOf(mode), subject: brief.kind === 'cover' ? renderId : date, date });
  const creative: Creative = { name: item.name, sha256: item.sha256, bytes: item.bytes, mimeType: item.mimeType, object: item.source, driveFileId: null, driveUrl: null };
  await store.write(creativeName(mode, slot), json(creative));
  return { name: item.name, sha256: item.sha256 };
}
