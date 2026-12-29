import { sha256 } from '../../pipeline/storyOutputs';
import type { PlatformMetadata } from '../../growth/metadata';
import { PLATFORMS, type Platform } from '../../pipeline/history';

/**
 * How each network receives a content. The settings are the ones of today's production
 * (docs/SOCIAL_PUBLISHING_CONTRACT.md › Platform settings); names and limits are Metricool's, read on 2026-12-29.
 */
export const NETWORKS = ['instagram', 'facebook', 'youtube', 'tiktok', 'threads'] as const;
export type Network = (typeof NETWORKS)[number];
/** Threads is published every day, but the receipts of the repository know four platforms: it is followed apart. */
export const inReceipts = (n: Network): n is Platform => (PLATFORMS as readonly string[]).includes(n);

export type PostKind = 'reel' | 'image';
type Settings = Record<string, string | boolean>;
type Rule = {
  /** Characters Metricool accepts when it publishes by itself. */
  textMax: number;
  /** yes · conditional: accepted, but shown only if the account qualifies (`coverNote`) · no */
  cover: 'yes' | 'conditional' | 'no';
  coverNote: string | null;
  /** Name of the settings object in a Metricool post, and its content. `image` null = the network has no such post. */
  field: string;
  reel: Settings;
  image: Settings | null;
};
export const RULES: Record<Network, Rule> = {
  instagram: { textMax: 2200, cover: 'yes', coverNote: null, field: 'instagramData', reel: { type: 'REEL', showReelOnFeed: true, isAiGenerated: true }, image: { type: 'POST', isAiGenerated: true } },
  facebook: { textMax: 16_192, cover: 'yes', coverNote: null, field: 'facebookData', reel: { type: 'REEL' }, image: { type: 'POST' } },
  youtube: {
    textMax: 5000, cover: 'conditional', coverNote: 'shown only if the channel is verified and YouTube has enabled Shorts thumbnails', field: 'youtubeData',
    reel: { type: 'short', privacy: 'public', category: 'FILM_ANIMATION', madeForKids: false, isAiGeneratedContent: true },
    // Metricool schedules videos and Shorts on YouTube, not Community posts.
    image: null,
  },
  tiktok: {
    textMax: 2000, cover: 'conditional', coverNote: 'an uploaded cover needs a TikTok Business account', field: 'tiktokData',
    reel: { privacyOption: 'PUBLIC_TO_EVERYONE', isAigc: true, autoAddMusic: false },
    // Possible, but not part of today's image post.
    image: null,
  },
  threads: { textMax: 500, cover: 'no', coverNote: null, field: 'threadsData', reel: { type: 'POST', isAiGenerated: true }, image: { type: 'POST', isAiGenerated: true } },
};
export const YOUTUBE_TITLE_MAX = 100;

export type PostPlan = {
  /** Stable name of the post inside its slot. */
  key: string;
  networks: Network[];
  text: string;
  /** Settings objects of a Metricool post, one per network (`instagramData`, …). */
  settings: Record<string, Settings>;
  /** Whether the cover goes with this post. */
  cover: boolean;
  idempotencyKeys: Partial<Record<Network, string>>;
};
export type Skipped = { network: Network; reason: string };
/** Texts per network; null = this content has none for it. */
export type Texts = Record<Network, string | null> & { youtubeTitle: string | null };

/** The words of the growth engine, as they are. Threads has none of its own: the first ready caption that fits. */
export function reelTexts(m: PlatformMetadata): Texts {
  const threads = [m.instagramCaption, m.facebookCaption, m.tiktokCaption].find((t) => t.length <= RULES.threads.textMax) ?? null;
  return { instagram: m.instagramCaption, facebook: m.facebookCaption, tiktok: m.tiktokCaption, youtube: m.youtubeDescription, threads, youtubeTitle: m.youtubeTitle };
}

/** The same content on the same network in the same slot always has this key, whoever publishes it and however often it is tried. */
export const idempotencyKey = (slot: string, content: string, network: Network): string => sha256(JSON.stringify([slot, content, network])).slice(0, 32);

/**
 * As few posts as possible: networks share one only if they share the words and the way the cover is treated. A Metricool
 * post has one text and one cover for all its networks.
 */
export function planPosts({ slot, content, kind, texts, networks }: { slot: string; content: string; kind: PostKind; texts: Texts; networks: readonly Network[] }): { posts: PostPlan[]; skipped: Skipped[] } {
  const skipped: Skipped[] = [];
  const posts = new Map<string, PostPlan>();
  for (const network of NETWORKS) {
    if (!networks.includes(network)) continue;
    const rule = RULES[network];
    const text = texts[network];
    const base = rule[kind];
    const why = !base ? `Metricool has no ${kind} post for it` : !text ? 'no ready text fits' : text.length > rule.textMax ? `the text has ${text.length} characters, the limit is ${rule.textMax}` : network === 'youtube' && !(texts.youtubeTitle && texts.youtubeTitle.length <= YOUTUBE_TITLE_MAX) ? 'title missing or too long' : null;
    if (why) {
      skipped.push({ network, reason: why });
      continue;
    }
    // An unused cover does no harm: a network that ignores it can share the post with one that shows it.
    const group = sha256(text!);
    const settings = network === 'youtube' ? { title: texts.youtubeTitle!, ...base } : base!;
    const post = posts.get(group) ?? { key: network, networks: [], text: text!, settings: {}, cover: false, idempotencyKeys: {} };
    post.networks.push(network);
    post.settings[rule.field] = settings;
    post.cover ||= kind === 'reel' && rule.cover !== 'no';
    post.idempotencyKeys[network] = idempotencyKey(slot, content, network);
    posts.set(group, post);
  }
  return { posts: [...posts.values()], skipped };
}
