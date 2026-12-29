import type { Catalog } from '../pipeline/catalog';
import type { History } from '../pipeline/history';
import { GROWTH_CONFIG, type GrowthConfig, type SelectionMode } from './config';
import { chooseCta } from './ctas';
import { buildFeed, type FeedItem } from './feed';
import { chooseHook } from './hooks';
import type { PerformanceReport } from './performance';
import { hookVars } from './plan';
import { createRng } from './rng';
import { candidatesFromCatalog, selectNext, type Candidate } from './selector';

/**
 * Subject of the daily image post, chosen by the SAME selector as the videos (`selectNext`, same rules, same knobs): only
 * the candidates change. They are the contents a still picture can tell (a journey, a match-up; a guess needs its places
 * one after the other), never one that already is a video or an image post, never the characters or the world of today's
 * video. Deterministic; it changes nothing in the plan of the videos.
 */
export type ImagePick = { request: Record<string, unknown>; item: FeedItem; mode: SelectionMode; score: number; reasons: string[] };

const CONTENT_TYPES = ['character-journey', 'character-versus'];
/** Lines that speak of what happens in a video. */
const VIDEO_ONLY = ['cj-challenge-2', 'cj-curiosity-2', 'cv-challenge-1'];
const last = (feed: readonly FeedItem[]) => feed.at(-1)?.renderId ?? 'none';

export function planImagePost(args: {
  catalog: Catalog;
  history: History;
  performance: PerformanceReport;
  now: string;
  /** Image posts already made, as feed items. */
  past: readonly FeedItem[];
  /** What the videos of today are about. */
  today: { animes: readonly string[]; characters: readonly string[] };
  config?: GrowthConfig;
}): ImagePick | null {
  const config = args.config ?? GROWTH_CONFIG;
  const videos = buildFeed(args.history, args.now, [], config);
  const feed = [...videos, ...args.past].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.renderId.localeCompare(b.renderId));
  const taken = new Set([...Object.values(args.history.records).filter((r) => r.renderStatus !== 'failed').map((r) => r.renderId), ...args.past.map((p) => p.renderId)]);
  // The picture is about the whole journey: a series is one candidate, its first part, and says nothing of parts.
  const candidates = candidatesFromCatalog(args.catalog, taken, config)
    .filter((c) => CONTENT_TYPES.includes(c.contentType) && (c.part === null || c.part === 1))
    .filter((c) => !c.characters.some((x) => args.today.characters.includes(x)))
    .map((c): Candidate => ({ ...c, part: null, partCount: null, seriesId: null }));
  const elsewhere = candidates.filter((c) => !c.animes.some((a) => args.today.animes.includes(a)));
  const { performance } = args;
  const choice = selectNext({ candidates: elsewhere.length ? elsewhere : candidates, feed, performance, config, seed: `image${args.past.length}:${last(videos)}:${last(args.past)}` });
  if (!choice.ok) return null;

  const c = choice.pick.candidate;
  const rng = createRng(`${choice.seed}:copy`);
  // Told as used, so that the bank leaves them out; if everything else is used too they come back, never first.
  const avoid = VIDEO_ONLY.map((hookId) => ({ ...(feed.at(-1) ?? ({} as FeedItem)), hookId }));
  const hook = chooseHook({ contentType: c.contentType, role: 'single', vars: hookVars(c), feed: [...avoid, ...feed.slice(-Math.max(1, config.hookCooldown - avoid.length))], mode: choice.mode, rng, config });
  const cta = chooseCta({ contentType: c.contentType, nextPart: null, vars: hookVars(c) }, feed, rng, config);
  if (!hook || !cta) return null;
  return {
    request: { ...c.request, locale: config.feedLocale, hook: hook.hook, hookType: hook.hookType, hookId: hook.hookId, cta: cta.cta, ctaType: cta.ctaType },
    item: {
      renderId: c.renderId, contentId: c.contentId, contentType: c.contentType, animes: c.animes, characters: c.characters, seriesId: null, part: null, partCount: null,
      hookType: hook.hookType, hookId: hook.hookId, ctaType: cta.ctaType, durationSeconds: null, createdAt: args.now, state: 'scheduled',
    },
    mode: choice.mode,
    score: Math.round(choice.pick.score * 100) / 100,
    reasons: choice.pick.reasons,
  };
}
