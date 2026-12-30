import type { FileRef } from './manifest';
import type { Network, PostPlan } from './networks';

/** What a planner says of one network of one post. `review`: it is there and will not go out without a person. */
export type PostStatus = 'scheduled' | 'published' | 'failed' | 'review';
export type PlannedPost = {
  id: string | null;
  uuid: string | null;
  at: string;
  text: string;
  plannerUrl: string | null;
  /** Something of the post is not as asked (cover, sound, format): it is said, never silently accepted. */
  hasMedia: boolean;
  hasCover: boolean;
  networks: { network: string; status: PostStatus; publicUrl: string | null; detail: string | null }[];
};
/** An address the provider can read, and until when. */
export type RemoteMedia = { url: string; expiresAt: string | null };
export type NewPost = { post: PostPlan; at: string; media: RemoteMedia; cover: RemoteMedia | null };

/**
 * A service that schedules posts. `planner` is what the engine trusts: an answer to `create` says that a request was
 * accepted, only the planner says that the post is there.
 */
export interface PublishingProvider {
  readonly name: 'metricool-api' | 'dry-run' | 'simulated';
  planner(from: Date, to: Date): Promise<PlannedPost[]>;
  /** Gives the provider its own copy of a file of the store. */
  upload(file: FileRef): Promise<RemoteMedia>;
  /** Never repeated by the provider: whether to ask again is decided by who can look at the planner first. */
  create(post: NewPost): Promise<void>;
}

/**
 * rejected: this post is not accepted as it is, asking again changes nothing · credentials: nobody gets through until a
 * person acts · plan: the account does not include it · temporary: surely not done, ask again later · unknown: it may
 * have been done
 */
export type ProviderErrorKind = 'rejected' | 'credentials' | 'plan' | 'temporary' | 'unknown';
export class ProviderError extends Error {
  constructor(readonly kind: ProviderErrorKind, message: string, readonly retryAfterMs: number | null = null) {
    super(message);
  }
}

/** Reads the planner if there is one, and says what it would create. */
export class DryRunProvider implements PublishingProvider {
  readonly name = 'dry-run';
  readonly would: { networks: Network[]; at: string; cover: boolean }[] = [];
  constructor(private readonly reader: Pick<PublishingProvider, 'planner'> | null = null) {}
  async planner(from: Date, to: Date): Promise<PlannedPost[]> {
    return this.reader ? this.reader.planner(from, to) : [];
  }
  async upload(file: FileRef): Promise<RemoteMedia> {
    return { url: `dry-run:${file.object ?? file.name}`, expiresAt: null };
  }
  async create({ post, at, cover }: NewPost): Promise<void> {
    this.would.push({ networks: post.networks, at, cover: Boolean(cover) });
  }
}
