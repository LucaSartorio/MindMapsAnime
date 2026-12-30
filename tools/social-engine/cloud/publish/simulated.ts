import { ProviderError, type NewPost, type PlannedPost, type PublishingProvider, type RemoteMedia } from './provider';

type Failure = ProviderError | 'lost' | 'ignored' | 'crash-before' | 'crash-after' | undefined;
export class CrashError extends Error {}

/**
 * A planner that lives in this process and can misbehave: the tests and the end-to-end test use the real publisher with it.
 * Nothing leaves this process, and the publisher refuses it on a real bucket.
 */
export class SimulatedPlanner implements PublishingProvider {
  readonly name = 'simulated';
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
