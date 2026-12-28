import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { VERSION as REMOTION_VERSION } from 'remotion';
import { COVER_PROMPT_VERSION } from '../creative/coverPrompt';
import { BRANDING_VERSION } from '../lib/theme';
import type { NarrationIssue } from '../narration/types';
import { NARRATION_ENGINE_VERSION } from '../narration/version';
import type { VideoInfo } from '../render/session';
import { RENDERING_VERSION } from '../render/version';
import type { PlannedContent } from './content';
import type { PipelineDirs } from './dirs';
import { relToRepo } from './dirs';
import { writeJsonAtomic } from './fs';
import { seriesIdOf } from './ids';
import type { SegmentInfo } from '../templates/types';
import type { SocialMeta } from './history';
import { removeStoryOutputs, sha256, speechSeconds, writeStoryOutputs, type OutputRef, type StoryOutputKind } from './storyOutputs';

export type RenderVersions = { rendering: number; remotion: string; branding: string; narration: number; coverPrompt: number };
export const renderVersions = (): RenderVersions => ({
  rendering: RENDERING_VERSION,
  remotion: REMOTION_VERSION,
  branding: BRANDING_VERSION,
  narration: NARRATION_ENGINE_VERSION,
  coverPrompt: COVER_PROMPT_VERSION,
});

/** Outcome of the narration for this video (`unavailable` never fails the video: `issues` say why). */
export type NarrativeInfo = {
  status: 'valid' | 'unavailable';
  language: string;
  segmentCount: number;
  estimatedSpeechSeconds: number;
  availableSeconds: number;
  scriptChecksum: string | null;
  issues: NarrationIssue[];
};

/**
 * `<stem>.manifest.json` next to every MP4: what the video is, where it came
 * from and the facts a future publisher needs (title, hook, page URL…).
 */
export type RenderManifest = {
  schemaVersion: 1;
  contentId: string;
  renderId: string;
  template: string;
  anime: string;
  subject: string;
  subjectName: string;
  locale: string;
  variant: string | null;
  /** Series facts when the video is one part of a multi-part journey (null for a single video). */
  segment: (SegmentInfo & { seriesId: string }) | null;
  renderedAt: string;
  durationSeconds: number;
  frames: number;
  fps: number;
  resolution: string;
  codec: 'h264';
  file: string;
  fileBytes: number;
  sha256: string;
  publication: Record<string, string | number | string[]>;
  /** Cover still next to the MP4 (repo-relative), null when it could not be rendered. */
  cover?: string | null;
  /** Growth-engine facts incl. per-network captions (never publication STATE: that lives in history). */
  social?: SocialMeta | null;
  /** Since narration engine 1; absent in older manifests (every reader must accept that). */
  versions?: RenderVersions;
  narrative?: NarrativeInfo;
  /** Files produced with the video, with their checksum (repo-relative; null = not produced). */
  outputs?: Record<StoryOutputKind | 'cover', OutputRef | null>;
  /** Hash of everything the frames depend on: tells an interrupted render that can be reused. */
  inputDigest?: string;
  sourceConfig: unknown;
};

/** Data drawn by the video and its cover + the versions of the code that draws them. */
export function inputDigest(plan: PlannedContent): string {
  const { rendering, remotion, branding } = renderVersions();
  return sha256(JSON.stringify([rendering, remotion, branding, plan.template.id, plan.resolved.props, plan.resolved.cover]));
}

const manifestFileOf = (video: string) => video.replace(/\.mp4$/i, '.manifest.json');

/**
 * A finished render of exactly this content left by an interrupted run: same render id, same input,
 * intact MP4. Anything doubtful → null (rendered again). Soundtracks are not part of the digest, so
 * videos with one are never reused.
 */
export function reusableRender(plan: PlannedContent, video: string): RenderManifest | null {
  const file = manifestFileOf(video);
  if (plan.audio || plan.request.allowRerender || !existsSync(video) || !existsSync(file)) return null;
  try {
    const m = JSON.parse(readFileSync(file, 'utf8')) as RenderManifest;
    const [width, height] = m.resolution.split('x').map(Number);
    const intact = m.renderId === plan.renderId && m.inputDigest === inputDigest(plan) && width > 0 && height > 0 && m.sha256 === sha256(readFileSync(video));
    return intact ? m : null;
  } catch {
    return null;
  }
}

/** Removes a video and everything derived from it (failed render: nothing partial stays behind). */
export function removeRenderOutputs(video: string): void {
  removeStoryOutputs(video);
  for (const file of [manifestFileOf(video), video.replace(/\.mp4$/i, '.cover.png'), video]) rmSync(file, { force: true });
}

export function writeManifest(dirs: PipelineDirs, plan: PlannedContent, video: string, info: VideoInfo, renderedAt: string, sourceConfig: unknown, extra: { cover?: string | null; social?: SocialMeta | null } = {}): { file: string; sha256: string } {
  const manifestFile = manifestFileOf(video);
  const digest = sha256(readFileSync(video));
  // The manifest is written last: when it exists, every file it lists is complete.
  const story = writeStoryOutputs(dirs, plan, video, { file: `videos/${path.basename(video)}`, sha256: digest });
  const manifest: RenderManifest = {
    schemaVersion: 1,
    contentId: plan.contentId,
    renderId: plan.renderId,
    template: plan.template.id,
    anime: plan.resolved.identity.anime,
    subject: plan.resolved.identity.subject,
    subjectName: plan.resolved.identity.subjectName,
    locale: plan.locale,
    variant: plan.variant,
    segment: plan.resolved.segment ? { seriesId: seriesIdOf(plan.contentId), ...plan.resolved.segment } : null,
    renderedAt,
    durationSeconds: info.durationInFrames / info.fps,
    frames: info.durationInFrames,
    fps: info.fps,
    resolution: `${info.width}x${info.height}`,
    codec: 'h264',
    file: relToRepo(dirs, video),
    fileBytes: statSync(video).size,
    sha256: digest,
    publication: plan.resolved.manifest,
    ...(extra.cover !== undefined ? { cover: extra.cover ? relToRepo(dirs, extra.cover) : null } : {}),
    ...(extra.social !== undefined ? { social: extra.social } : {}),
    versions: renderVersions(),
    narrative: {
      status: story.narration.status,
      language: story.narration.language,
      segmentCount: story.narration.segments.length,
      estimatedSpeechSeconds: speechSeconds(story.narration),
      availableSeconds: info.durationInFrames / info.fps,
      scriptChecksum: story.checksum,
      issues: story.narration.issues,
    },
    outputs: {
      ...story.outputs,
      cover: extra.cover ? { file: relToRepo(dirs, extra.cover), sha256: sha256(readFileSync(extra.cover)) } : null,
    },
    inputDigest: inputDigest(plan),
    sourceConfig,
  };
  writeJsonAtomic(manifestFile, manifest);
  return { file: manifestFile, sha256: manifest.sha256 };
}
