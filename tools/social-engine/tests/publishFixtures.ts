/** Shared by the publishing tests: a planner that can misbehave, and a slot whose video is finished. Nothing leaves this process. */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { archiveItem } from '../cloud/archive';
import { HANDOFF_CONTRACT, type Handoff, type RunMode } from '../cloud/orchestrate';
import { ProviderError, type NewPost, type PlannedPost, type PublishingProvider, type RemoteMedia } from '../cloud/publish/provider';
import { creativeName, parseSlot, Publisher, stateName, type PublisherName, type PublishingState } from '../cloud/publish/publisher';
import { recentSlots, TIME_ZONE } from '../cloud/schedule';
import { FolderStore } from '../cloud/store';
import { buildPlatformMetadata } from '../growth/metadata';
import { pipelineDirs } from '../pipeline/dirs';
import { emptyPlatform, normalizeHistory, PLATFORMS, type History, type Platform, type PlatformPublication } from '../pipeline/history';
import { parseRenderId } from '../pipeline/ids';
import { sha256 } from '../pipeline/storyOutputs';
import { COMMIT } from './cloudFixtures';

type Failure = ProviderError | 'lost' | 'ignored' | 'crash-before' | 'crash-after' | undefined;
export class CrashError extends Error {}
export class MockPlanner implements PublishingProvider {
  readonly name = 'mock';
  posts: PlannedPost[] = [];
  readonly calls: string[] = [];
  /** What happens to the n-th request to create (from 1). lost: done, and the answer never arrives · ignored: accepted, and not there. */
  onCreate: (n: number, post: NewPost) => Failure = () => undefined;
  onPlanner: (n: number) => ProviderError | undefined = () => undefined;
  onUpload: () => Error | undefined = () => undefined;
  created = 0;
  async planner(): Promise<PlannedPost[]> {
    this.calls.push('planner');
    const failure = this.onPlanner(this.calls.filter((c) => c === 'planner').length);
    if (failure) throw failure;
    return structuredClone(this.posts);
  }
  async upload(file: { name: string }): Promise<RemoteMedia> {
    this.calls.push(`upload ${file.name}`);
    const failure = this.onUpload();
    if (failure) throw failure;
    return { url: `https://media.example.com/${file.name}`, expiresAt: null };
  }
  async create(x: NewPost): Promise<void> {
    const n = ++this.created;
    this.calls.push(`create ${x.post.networks.join('+')}`);
    const failure = this.onCreate(n, x);
    if (failure instanceof ProviderError) throw failure;
    if (failure === 'crash-before') throw new CrashError('killed');
    if (failure !== 'ignored') this.add(x.post.networks, x.at, x.post.text, { hasCover: Boolean(x.cover) });
    if (failure === 'crash-after') throw new CrashError('killed');
    if (failure === 'lost') throw new ProviderError('unknown', 'create: socket hang up');
  }
  add(networks: string[], at: string, text: string, extra: Partial<PlannedPost> = {}): PlannedPost {
    const uuid = `-90000${this.posts.length + 1}`;
    const post: PlannedPost = { id: `7${this.posts.length + 1}`, uuid, at, text, plannerUrl: `https://app.example.com/planner?openWithPostUuid=${uuid}`, hasMedia: true, hasCover: true, networks: networks.map((network) => ({ network, status: 'scheduled', publicUrl: null, detail: null })), ...extra };
    this.posts.push(post);
    return post;
  }
  /** The hour has come: everything is out, except on these networks. */
  publish(failed: string[] = []): void {
    for (const p of this.posts) for (const n of p.networks) Object.assign(n, failed.includes(n.network) ? { status: 'failed', detail: 'the network refused it' } : { status: 'published', publicUrl: `https://${n.network}.example.com/p/${p.id}` });
  }
}

export const RENDER = 'guess-character:attackontitan:mikasa-ackerman@en';
export const METADATA = buildPlatformMetadata({ contentType: 'guess-character', animes: ['attackontitan'], animeTitles: ['Attack on Titan'], characterNames: ['Mikasa Ackerman'], part: null, partCount: null, places: 5, pageUrl: 'https://animapverse.com/en/attack-on-titan/map', spoilerFree: true }, 'Who visited all these places?', 'comment-guess');

export const recordOf = (renderId: string, platforms: Partial<PlatformPublication & { platform: Platform }>[] = [], renderStatus = 'rendered') => {
  const { contentId, locale, variant } = parseRenderId(renderId);
  const [template, anime, subject, segment = null] = contentId.split(':');
  return { renderId, contentId, template, anime, subject, segment, segmentFingerprint: null, locale, variant, createdAt: '2027-01-14T05:00:00.000Z', updatedAt: '2027-01-14T05:00:00.000Z', renderStatus, renderedAt: '2027-01-14T05:10:00.000Z', outputFile: null, manifestFile: null, sourceFile: null, durationSeconds: 21, attempts: 1, lastError: null, artifact: null, social: null, publicationStatus: 'notPublished', publishedAt: null, platforms: platforms.map((p) => ({ ...emptyPlatform(p.platform!, 'metricool', '2027-01-14T05:00:00.000Z'), attempts: 1, ...p })) };
};
export const historyOf = (...records: ReturnType<typeof recordOf>[]): History => normalizeHistory({ schemaVersion: 1, records: Object.fromEntries(records.map((r) => [r.renderId, r])) });
export const scheduledAll = (scheduledFor: string, uuid = '-555') => PLATFORMS.map((platform) => ({ platform, status: 'scheduled' as const, scheduledFor, scheduledAt: '2027-01-15T07:20:00+01:00', providerPostUuid: uuid, providerPostId: '55' }));

const temp = mkdtempSync(path.join(tmpdir(), 'social-publish-test-'));
let count = 0;
export const DAY = '2027-01-15';
export const MORNING = `${DAY}-morning`;
export function publishWorld({ slot = MORNING, mode = 'production' as RunMode, publisher = 'metricool-api' as PublisherName, from = MORNING as string | null, history = historyOf(recordOf(RENDER)), renderId = RENDER } = {}) {
  const root = path.join(temp, `p${++count}`);
  const dirs = pipelineDirs(root);
  mkdirSync(dirs.publicationPending, { recursive: true });
  const store = new FolderStore(path.join(root, 'store'));
  const planner = new MockPlanner();
  const log: string[] = [];
  const area = mode === 'production' ? 'production' : 'test';
  const video = { sha256: sha256('video'), bytes: 9_000_000, object: 'production/renders/a/b/media/derivatives/video-narrated.mp4' };
  const cover = { sha256: sha256('cover'), bytes: 900_000, object: 'production/renders/a/b/source/a.cover.png' };
  const handoff: Handoff = { contract: HANDOFF_CONTRACT, mode, publishable: mode === 'production', slot, publishAt: parseSlot(slot).publish.toISOString(), timeZone: TIME_ZONE, renderId, requestId: 'r', imageCommit: COMMIT, video: { ...video, kind: 'narrated', validation: 'SUCCESS', distributionEnabled: true }, cover, durationSeconds: 21, platformMetadata: METADATA, contentType: 'guess-character' };
  const w = {
    root, dirs, store, planner, log, handoff, history, video, cover,
    ready: () => store.write(`handoff/${mode}/${slot}.json`, JSON.stringify(handoff)),
    /** What the archive job leaves for a file that is in Drive. */
    archived: async (kind: 'video' | 'engineCover', digest = kind === 'video' ? video.sha256 : cover.sha256) => {
      const item = archiveItem({ kind, area, subject: renderId, date: slot.slice(0, 10), source: 'x', sha256: digest, bytes: 1 });
      await store.write(`archive/done/${item.id}.json`, JSON.stringify({ ...item, drive: { fileId: `drive-${kind}`, folderId: 'f', url: `https://drive.google.com/file/d/drive-${kind}/view`, md5: null, archivedAt: '2027-01-15T05:30:00Z', seconds: 1, existing: false } }));
    },
    artistic: () => store.write(creativeName(mode, slot), JSON.stringify({ name: 'c.cover.png', sha256: sha256('art'), bytes: 5, mimeType: 'image/png', object: 'archive/files/art.png', driveFileId: null, driveUrl: null })),
    receipt: (name: string, doc: unknown) => writeFileSync(path.join(dirs.publicationPending, name), JSON.stringify(doc)),
    make: (at: string, extra: Partial<ConstructorParameters<typeof Publisher>[0]> = {}) => new Publisher({ mode, publisher, from, dirs, store, provider: planner, log: (l) => log.push(l), now: () => new Date(at), pause: async () => undefined, ...extra }),
    tick: (at: string, extra: Partial<ConstructorParameters<typeof Publisher>[0]> = {}) => w.make(at, extra).tick(recentSlots(new Date(at), 3), w.history),
    state: async () => JSON.parse((await store.read(stateName(mode, slot)))!.text) as PublishingState,
    networks: async () => Object.fromEntries(Object.entries((await w.state()).targets).map(([n, t]) => [n, t.status])),
    names: async (prefix: string) => (await store.list(prefix)).map((o) => o.name.slice(prefix.length)).sort(),
  };
  return w;
}
export const cleanPublishing = () => temp;
