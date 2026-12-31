import { VERTICAL_FORMAT } from '../../config/defaults';
import { POST_FORMAT } from '../../creative/coverPrompt';
import type { PlatformMetadata } from '../../growth/metadata';
import { fileStemFor, parseRenderId } from '../../pipeline/ids';
import { RECEIPT_VERSION, RENDER_ID_PATTERN } from '../../pipeline/publication';
import type { PlatformPublication } from '../../pipeline/history';
import { sha256 } from '../../pipeline/storyOutputs';
import { archiveFolder, archiveItem, type Area } from '../archive';
import { mediaValidationPassed } from '../config';
import type { Handoff, RunMode } from '../orchestrate';
import { romeTime, TIME_ZONE } from '../schedule';
import { idempotencyKey, inReceipts, NETWORKS, planPosts, reelTexts, RULES, YOUTUBE_TITLE_MAX, type Network, type PostKind, type PostPlan, type Skipped } from './networks';
import { check, fields, type Shape } from './shape';

/**
 * Everything needed to publish one slot, decided before: which file, on which networks, when, with which words and
 * settings, and the receipts to fill in. Who publishes (an API or an agent with a connector) executes it and never goes
 * back to the sources. A manifest is never changed: a new state of things is a new revision, and the highest one is valid.
 */
export const PUBLICATION_CONTRACT = 'social-publication/1';
export const PUBLICATION_LIMITS = {
  /** After this moment a slot is not scheduled any more: a late post needs a person. */
  lastMinutes: 5,
  /** Two posts of the same network this close are the same slot. */
  slotMinutes: 60,
} as const;
export const RECORDED_BY = { connector: 'chatgpt-work-publishing-agent', 'metricool-api': 'social-cloud-publisher' } as const;

export type FileRef = { name: string; sha256: string | null; bytes: number | null; mimeType: string; object: string | null; driveFileId: string | null; driveUrl: string | null };
/** artistic: made and known · expected: asked for, to look for under this name · engine: the cover drawn by the engine */
export type CoverStatus = 'artistic' | 'expected' | 'engine' | 'none';
export type ReceiptTemplate = { network: Network; file: string; body: Record<string, string | number> };
export type Confirm = { renderId: string; network: Network; providerPostUuid: string | null; providerPostId: string | null; scheduledFor: string; receipt: ReceiptTemplate };
export type Manifest = {
  contract: typeof PUBLICATION_CONTRACT;
  id: string;
  revision: number;
  mode: string;
  slot: string;
  kind: PostKind;
  publishable: boolean;
  blockedBy: string[];
  publishAt: string;
  publishAtRome: string;
  timeZone: string;
  notAfter: string;
  language: 'en';
  renderId: string | null;
  contentType: string;
  title: string;
  media: FileRef & { durationSeconds: number | null; width: number; height: number; originalAudio: boolean; validation: string };
  cover: { status: CoverStatus; file: FileRef | null; folder: string | null; fallback: FileRef | null };
  posts: PostPlan[];
  skipped: Skipped[];
  hashtags: string[];
  links: string[];
  receipts: ReceiptTemplate[];
  /** Earlier posts whose publication nobody has written down yet: to look up in the same answer of the planner. */
  confirm: Confirm[];
};

const SHA = '^[0-9a-f]{64}$';
const ISO = '^\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\d(\\.\\d{1,9})?(Z|[+-]\\d\\d:\\d\\d)$';
const text = (description?: string, maxLength = 20_000): Shape => ({ type: 'string', minLength: 1, maxLength, ...(description ? { description } : {}) });
const maybe = (extra: Partial<{ pattern: string; description: string }> = {}): Shape => ({ type: ['string', 'null'], ...extra });
const FILE = {
  name: text(undefined, 300),
  sha256: maybe({ pattern: SHA }),
  bytes: { type: ['number', 'null'], minimum: 1 } as Shape,
  mimeType: text(undefined, 100),
  object: maybe({ description: 'Object in the bucket (private).' }),
  driveFileId: maybe({ description: 'File in the archive on Google Drive (private).' }),
  driveUrl: maybe(),
};
const NETWORK: Shape = { enum: NETWORKS };
const TEMPLATE = fields({ network: NETWORK, file: text(undefined, 300), body: { type: 'object', additionalProperties: true } });
export const MANIFEST_SHAPE = fields({
  contract: { const: PUBLICATION_CONTRACT },
  id: { type: 'string', pattern: '^\\d{4}-\\d\\d-\\d\\d-(morning|evening|image)\\.r\\d+$' },
  revision: { type: 'integer', minimum: 1 },
  mode: { enum: ['dry-run', 'shadow', 'production'] },
  slot: { type: 'string', pattern: '^\\d{4}-\\d\\d-\\d\\d-(morning|evening|image)$' },
  kind: { enum: ['reel', 'image'] },
  publishable: { type: 'boolean', description: 'False = do nothing with it, whatever else it says.' },
  blockedBy: { type: 'array', items: text() },
  publishAt: { type: 'string', pattern: ISO },
  publishAtRome: { type: 'string', pattern: ISO, description: 'The same moment, on the clocks of Rome.' },
  timeZone: { const: TIME_ZONE },
  notAfter: { type: 'string', pattern: ISO, description: 'After this moment nothing is scheduled for this slot without a person.' },
  language: { const: 'en' },
  renderId: maybe({ pattern: RENDER_ID_PATTERN }),
  contentType: text(undefined, 100),
  title: text(undefined, 300),
  media: fields({ ...FILE, durationSeconds: { type: ['number', 'null'], minimum: 1 }, width: { type: 'integer', minimum: 1 }, height: { type: 'integer', minimum: 1 }, originalAudio: { type: 'boolean' }, validation: { enum: ['PASS', 'ON DELIVERY'], description: 'ON DELIVERY = the picture does not exist yet: who makes it checks shape and words before using it.' } }),
  cover: fields({ status: { enum: ['artistic', 'expected', 'engine', 'none'] }, file: fields(FILE, { nullable: true }), folder: maybe(), fallback: fields(FILE, { nullable: true }) }),
  posts: {
    type: 'array',
    items: fields({
      key: NETWORK,
      networks: { type: 'array', items: NETWORK, minItems: 1 },
      text: text(),
      settings: { type: 'object', additionalProperties: { type: 'object', additionalProperties: true } },
      cover: { type: 'boolean' },
      idempotencyKeys: { type: 'object', additionalProperties: { type: 'string', pattern: '^[0-9a-f]{32}$' } },
    }),
  },
  skipped: { type: 'array', items: fields({ network: NETWORK, reason: text() }) },
  hashtags: { type: 'array', items: { type: 'string', pattern: '^#\\S+$' } },
  links: { type: 'array', items: { type: 'string', pattern: '^https://' } },
  receipts: { type: 'array', items: TEMPLATE },
  confirm: { type: 'array', items: fields({ renderId: { type: 'string', pattern: RENDER_ID_PATTERN }, network: NETWORK, providerPostUuid: maybe(), providerPostId: maybe(), scheduledFor: { type: 'string', pattern: ISO }, receipt: TEMPLATE }) },
});
export const manifestSchema = (): Record<string, unknown> => ({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  $id: 'https://animapverse.com/schemas/social-publication.v1.schema.json',
  title: 'AniMapVerse publication manifest',
  description: 'One slot ready to be published. Generated from cloud/publish/manifest.ts (npm run social:schema). Contract: docs/SOCIAL_CLOUD_PUBLISHING.md.',
  ...MANIFEST_SHAPE,
});

/** Form, then what a schema can not say. Empty = valid. */
export function manifestErrors(raw: unknown): string[] {
  const wrong = check(MANIFEST_SHAPE, raw, 'manifest');
  if (wrong.length) return wrong;
  const m = raw as Manifest;
  const say = (bad: boolean, what: string) => (bad ? [what] : []);
  const networks = m.posts.flatMap((p) => p.networks);
  return [
    ...say(m.id !== `${m.slot}.r${m.revision}`, 'id is not slot and revision'),
    ...say(m.publishable === m.blockedBy.length > 0, 'publishable and blockedBy disagree'),
    ...say(m.publishable && (m.mode !== 'production' || !m.posts.length), 'only a production manifest with posts can be publishable'),
    ...say(Date.parse(m.publishAt) !== Date.parse(m.publishAtRome) || romeIso(new Date(m.publishAt)) !== m.publishAtRome, 'publishAt and publishAtRome are different moments'),
    ...say(Date.parse(m.notAfter) >= Date.parse(m.publishAt), 'notAfter must be before publishAt'),
    ...say(new Set(networks).size !== networks.length, 'a network is in two posts'),
    ...say(m.kind === 'reel' && (!m.renderId || m.media.mimeType !== 'video/mp4' || !m.media.durationSeconds || !m.media.originalAudio), 'a reel needs a render id and a video with its sound'),
    ...say(m.kind === 'reel' && (m.media.height / m.media.width).toFixed(3) !== (VERTICAL_FORMAT.height / VERTICAL_FORMAT.width).toFixed(3), 'a reel must be 9:16'),
    ...say(m.kind === 'reel' && (!m.media.sha256 || m.media.validation !== 'PASS'), 'the video has no SHA-256 or was not checked'),
    ...say(m.kind === 'image' && (m.renderId !== null || m.receipts.length > 0), 'an image post has no render and no receipts'),
    ...m.posts.flatMap((p) => p.networks.flatMap((n) => [
      ...say(!RULES[n][m.kind], `${n} has no ${m.kind} post`),
      ...say(p.text.length > RULES[n].textMax, `${n}: text too long`),
      ...say(!p.settings[RULES[n].field], `${n}: no settings`),
      ...say(p.idempotencyKeys[n] !== idempotencyKey(m.slot, contentOf(m), n), `${n}: wrong idempotency key`),
      ...say(n === 'youtube' && String(p.settings.youtubeData?.title ?? '').length > YOUTUBE_TITLE_MAX, 'youtube: title too long'),
    ])),
    ...m.receipts.flatMap((r) => say(!inReceipts(r.network) || r.body.renderId !== m.renderId, `receipt of ${r.network}: not for this contract`)),
  ];
}
/** What makes two contents the same: the render, or the slot for the image post, of which there is one a day. */
export const contentOf = (m: { renderId: string | null; slot: string }): string => m.renderId ?? m.slot;

/** `2026-12-29T09:00:00+01:00`: the hour people read in Rome, with its offset. */
export function romeIso(at: Date): string {
  const { date, time } = romeTime(at);
  const seconds = at.toISOString().slice(17, 19);
  const minutes = Math.round((Date.parse(`${date}T${time}:${seconds}Z`) - Math.floor(at.getTime() / 1000) * 1000) / 60_000);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${date}T${time}:${seconds}${minutes < 0 ? '-' : '+'}${two(Math.floor(Math.abs(minutes) / 60))}:${two(Math.abs(minutes) % 60)}`;
}

export function receiptTemplate(renderId: string, network: Network, status: 'scheduled' | 'published', scheduledFor: string, extra: Record<string, string> = {}, recordedBy: string = RECORDED_BY.connector): ReceiptTemplate {
  const day = scheduledFor.replace(/[-:]/g, '').slice(0, 15);
  return {
    network,
    file: `tools/social-engine/publication/pending/${day}-${fileStemFor(parseRenderId(renderId))}-${network}-${status}.json`,
    body: { receiptVersion: RECEIPT_VERSION, renderId, platform: network, provider: 'metricool', status, scheduledFor, ...extra, recordedBy },
  };
}

export type Creative = { name: string; sha256: string | null; bytes: number | null; mimeType: string; object: string | null; driveFileId: string | null; driveUrl: string | null };
export type ReelInput = {
  handoff: Handoff;
  revision: number;
  area: Area;
  /** Reasons found outside (slot of another publisher, video already out, …). */
  blockedBy: string[];
  /** Networks still to do. */
  networks: readonly Network[];
  videoInDrive: { fileId: string; url: string | null } | null;
  cover: Creative | null;
  fallbackInDrive: { fileId: string; url: string | null } | null;
  /** Wait for an artistic cover (its name is known before it exists), or go on with the one of the engine. */
  coverExpected: boolean;
  confirm: Confirm[];
};
const linksIn = (texts: string[]) => [...new Set(texts.flatMap((t) => t.match(/https:\/\/\S+/g) ?? []))];

export function buildReelManifest(x: ReelInput): Manifest {
  const h = x.handoff;
  const at = new Date(h.publishAt);
  const date = h.slot.slice(0, 10);
  const { posts, skipped } = planPosts({ slot: h.slot, content: h.renderId, kind: 'reel', texts: reelTexts(h.platformMetadata), networks: x.networks });
  const file = (kind: 'video' | 'subtitled' | 'cover' | 'engineCover', digest: string) => archiveItem({ kind, area: x.area, subject: h.renderId, date, source: 'x', sha256: digest, bytes: 1 });
  const engine: FileRef | null = h.cover && { name: file('engineCover', h.cover.sha256).name, sha256: h.cover.sha256, bytes: h.cover.bytes, mimeType: 'image/png', object: h.cover.object, driveFileId: x.fallbackInDrive?.fileId ?? null, driveUrl: x.fallbackInDrive?.url ?? null };
  const expected: FileRef = { name: file('cover', '0'.repeat(64)).name, sha256: null, bytes: null, mimeType: 'image/png', object: null, driveFileId: null, driveUrl: null };
  const cover: Manifest['cover'] = x.cover
    ? { status: 'artistic', file: x.cover, folder: null, fallback: engine }
    : x.coverExpected
      ? { status: 'expected', file: expected, folder: archiveFolder('cover', date, x.area).join('/'), fallback: engine }
      : engine ? { status: 'engine', file: engine, folder: null, fallback: null } : { status: 'none', file: null, folder: null, fallback: null };
  const blockedBy = [
    ...(h.publishable ? [] : ['the video was not made for publication']),
    ...(mediaValidationPassed(h.video.validation) ? [] : [`the video is ${h.video.validation}`]),
    ...(h.video.distributionEnabled ? [] : ['this version of the video is not approved for distribution']),
    ...x.blockedBy,
    ...(posts.length ? [] : ['no network left to publish on']),
  ];
  return {
    contract: PUBLICATION_CONTRACT,
    id: `${h.slot}.r${x.revision}`,
    revision: x.revision,
    mode: h.mode,
    slot: h.slot,
    kind: 'reel',
    publishable: !blockedBy.length,
    blockedBy,
    publishAt: at.toISOString(),
    publishAtRome: romeIso(at),
    timeZone: TIME_ZONE,
    notAfter: new Date(at.getTime() - PUBLICATION_LIMITS.lastMinutes * 60_000).toISOString(),
    language: 'en',
    renderId: h.renderId,
    contentType: h.contentType,
    title: h.platformMetadata.youtubeTitle,
    media: { name: file(h.video.kind === 'subtitled' ? 'subtitled' : 'video', h.video.sha256).name, sha256: h.video.sha256, bytes: h.video.bytes, mimeType: 'video/mp4', object: h.video.object, driveFileId: x.videoInDrive?.fileId ?? null, driveUrl: x.videoInDrive?.url ?? null, durationSeconds: h.durationSeconds, width: VERTICAL_FORMAT.width, height: VERTICAL_FORMAT.height, originalAudio: true, validation: 'PASS' },
    cover,
    posts,
    skipped,
    hashtags: h.platformMetadata.hashtags,
    links: linksIn(posts.map((p) => p.text)),
    receipts: posts.flatMap((p) => p.networks).filter(inReceipts).map((n) => receiptTemplate(h.renderId, n, 'scheduled', romeIso(at))),
    confirm: x.confirm,
  };
}

export type ImageInput = { mode: RunMode; slot: string; publishAt: Date; revision: number; name: string; blockedBy: string[]; contentType: string; title: string; metadata: PlatformMetadata };
/** The image post of the day, before its picture exists: who makes the picture publishes it with this. */
export function buildImageManifest(x: ImageInput): Manifest {
  // What the image post goes on today; YouTube only to say why not.
  const { posts, skipped } = planPosts({ slot: x.slot, content: x.slot, kind: 'image', texts: reelTexts(x.metadata), networks: ['instagram', 'facebook', 'threads', 'youtube'] });
  const blockedBy = [...x.blockedBy, ...(posts.length ? [] : ['no network left to publish on'])];
  return {
    contract: PUBLICATION_CONTRACT, id: `${x.slot}.r${x.revision}`, revision: x.revision, mode: x.mode, slot: x.slot, kind: 'image',
    publishable: !blockedBy.length, blockedBy,
    publishAt: x.publishAt.toISOString(), publishAtRome: romeIso(x.publishAt), timeZone: TIME_ZONE, notAfter: new Date(x.publishAt.getTime() - PUBLICATION_LIMITS.lastMinutes * 60_000).toISOString(),
    language: 'en', renderId: null, contentType: x.contentType, title: x.title,
    media: { name: x.name, sha256: null, bytes: null, mimeType: 'image/png', object: null, driveFileId: null, driveUrl: null, durationSeconds: null, width: POST_FORMAT.width, height: POST_FORMAT.height, originalAudio: false, validation: 'ON DELIVERY' },
    cover: { status: 'none', file: null, folder: null, fallback: null },
    posts, skipped, hashtags: x.metadata.hashtags, links: linksIn(posts.map((p) => p.text)), receipts: [], confirm: [],
  };
}

/** Is it another decision, or the same one said again? Addresses, notes and number of the revision do not count. */
export const decisionOf = (m: Manifest): string => sha256(JSON.stringify([m.publishable, m.blockedBy, m.publishAt, m.media.sha256, m.media.driveFileId, m.cover.status, m.cover.file?.sha256, m.posts]));

export const confirmOf = (renderId: string, p: PlatformPublication): Confirm => ({
  renderId, network: p.platform, providerPostUuid: p.providerPostUuid, providerPostId: p.providerPostId, scheduledFor: p.scheduledFor!,
  receipt: receiptTemplate(renderId, p.platform, 'published', p.scheduledFor!, { ...(p.providerPostUuid ? { providerPostUuid: p.providerPostUuid } : {}), ...(p.providerPostId ? { providerPostId: p.providerPostId } : {}) }),
});
