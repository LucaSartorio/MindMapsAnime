import { createHash } from 'node:crypto';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { buildCoverPrompt } from '../creative/coverPrompt';
import { onScreen } from '../narration/areas';
import { LINE_GAP_SECONDS, narrate } from '../narration/engine';
import { subtitleTrack } from '../narration/subtitles';
import { revealFrameOf } from '../narration/sync';
import type { Narration, NarrationSegment } from '../narration/types';
import { NARRATION_ENGINE_VERSION, SCRIPT_VERSION, TIMELINE_VERSION } from '../narration/version';
import type { PlannedContent } from './content';
import type { PipelineDirs } from './dirs';
import { relToRepo } from './dirs';
import { safeJoin, writeTextAtomic } from './fs';

/**
 * Text outputs written next to a video, from the story of its plan:
 *
 *   <stem>.script.json    narration contract (segments, windows, checksum) → the voice worker
 *   <stem>.script.txt     the same lines, ready to be read aloud (one per line)
 *   <stem>.timeline.json  every scene with its window, entities, line, and the subtitle model
 *   <stem>.cover-prompt.txt
 *
 * Shared by the single render, the batch and `--story-only`. Same plan → same bytes (no dates),
 * so an unchanged file is left alone. Contract: docs/SOCIAL_NARRATION_CONTRACT.md.
 */
export type OutputRef = { file: string; sha256: string };
export type StoryOutputKind = 'script' | 'scriptText' | 'timeline' | 'coverPrompt';
/** Output suffix (`output/<stem><suffix>`) and folder inside the artifact. */
export const STORY_OUTPUTS: Record<StoryOutputKind, { suffix: string; artifactDir: string }> = {
  script: { suffix: '.script.json', artifactDir: 'scripts' },
  scriptText: { suffix: '.script.txt', artifactDir: 'scripts' },
  timeline: { suffix: '.timeline.json', artifactDir: 'timelines' },
  coverPrompt: { suffix: '.cover-prompt.txt', artifactDir: 'creative' },
};
export const STORY_KINDS = Object.keys(STORY_OUTPUTS) as StoryOutputKind[];

/** Voice of the approved audio derivatives: the estimates are calibrated on it. */
export const REFERENCE_VOICE = { engine: 'kokoro-onnx', name: 'am_fenrir', speed: 1 } as const;

/** The MP4 a script was written for (path inside the artifact). */
export type VideoRef = { file: string; sha256: string };
/** Reference of an MP4 already on disk, null when there is none. */
export const videoRefOf = (video: string): VideoRef | null =>
  existsSync(video) ? { file: `videos/${path.basename(video)}`, sha256: sha256(readFileSync(video)) } : null;
export const sha256 = (data: string | Buffer): string => createHash('sha256').update(data).digest('hex');
const seconds = (frames: number, fps: number) => Math.round((frames / fps) * 1000) / 1000;
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Identity of the WORDS and their constraints: the same for every render of the same script. */
export function scriptChecksum(language: string, segments: NarrationSegment[]): string {
  return sha256(JSON.stringify([SCRIPT_VERSION, language, segments.map((s) => [s.id, s.text, s.tts, s.speech.notBeforeFrame, s.speech.latestEndFrame])]));
}

/** A defect of the narration must never cost a video: it is reported in the manifest instead. */
function safeNarration(plan: PlannedContent): Narration {
  try {
    return narrate(plan.resolved.story, plan.renderId);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { status: 'unavailable', language: plan.resolved.story.locale, segments: [], silent: [], issues: [{ code: 'internal-error', sceneId: null, message }] };
  }
}

export type StoryBundle = { narration: Narration; checksum: string | null; contents: Partial<Record<StoryOutputKind, string>> };

export function buildStoryOutputs(plan: PlannedContent, video: VideoRef | null): StoryBundle {
  const { story, cover } = plan.resolved;
  const { fps, totalFrames } = story;
  const narration = safeNarration(plan);
  const revealFrame = revealFrameOf(story.guard);
  const identity = { renderId: plan.renderId, contentId: plan.contentId, contentType: story.contentType, language: story.locale };
  const byId = new Map(narration.segments.map((s) => [s.id, s]));
  const checksum = narration.status === 'valid' ? scriptChecksum(narration.language, narration.segments) : null;
  const contents: StoryBundle['contents'] = {
    timeline: json({
      timelineVersion: TIMELINE_VERSION,
      ...identity,
      fps,
      totalFrames,
      durationSeconds: seconds(totalFrames, fps),
      windowMeaning: 'visual span of the scene in the video, not the timing of the words',
      revealFrame,
      scenes: story.scenes.map((s, i) => ({
        id: s.id,
        order: i + 1,
        type: s.type,
        window: { startFrame: s.window.start, endFrame: s.window.end, startSeconds: seconds(s.window.start, fps), endSeconds: seconds(s.window.end, fps) },
        entities: s.entities,
        sources: s.sources,
        text: byId.get(s.id)?.text ?? null,
      })),
      areas: story.areas.filter(onScreen),
      narration: { status: narration.status, scriptChecksum: checksum, issues: narration.issues },
      subtitles: narration.status === 'valid' ? subtitleTrack(narration.segments, story.guard) : null,
    }),
    coverPrompt: buildCoverPrompt({ renderId: plan.renderId, story, cover }),
  };
  if (narration.status === 'valid') {
    const text = narration.segments.map((s) => s.tts);
    contents.scriptText = `${text.join('\n')}\n`;
    contents.script = json({
      scriptVersion: SCRIPT_VERSION,
      narrationEngineVersion: NARRATION_ENGINE_VERSION,
      ...identity,
      checksum,
      video,
      fps,
      totalFrames,
      availableSeconds: seconds(totalFrames, fps),
      estimatedSpeechSeconds: speechSeconds(narration),
      referenceVoice: REFERENCE_VOICE,
      sync: {
        mode: 'per-segment',
        gapSeconds: LINE_GAP_SECONDS,
        revealFrame,
        rule: 'Synthesize each segment (tts) on its own. start = max(notBeforeFrame / fps, previous end + gapSeconds). Never speed up or cut a line; no line of a scene before revealFrame may end after it.',
      },
      text: text.join(' '),
      segments: narration.segments,
      silentScenes: narration.silent,
      validation: { status: 'valid', issues: [] },
    });
  }
  return { narration, checksum, contents };
}

export const speechSeconds = (n: Narration): number => Math.round(n.segments.reduce((t, s) => t + s.speech.estimatedSeconds, 0) * 100) / 100;

/** `<dir>/<stem>.mp4` → every text output of that video. */
export function storyFiles(video: string): Record<StoryOutputKind, string> {
  const dir = path.dirname(video);
  const stem = path.basename(video).replace(/\.mp4$/i, '');
  return Object.fromEntries(STORY_KINDS.map((k) => [k, safeJoin(dir, `${stem}${STORY_OUTPUTS[k].suffix}`)])) as Record<StoryOutputKind, string>;
}

export function removeStoryOutputs(video: string): void {
  for (const file of Object.values(storyFiles(video))) rmSync(file, { force: true });
}

/** Writes the outputs that changed (atomic), removes the ones this content no longer has; all or nothing. */
export function writeStoryOutputs(dirs: PipelineDirs, plan: PlannedContent, video: string, ref: VideoRef | null): StoryBundle & { outputs: Record<StoryOutputKind, OutputRef | null> } {
  const bundle = buildStoryOutputs(plan, ref);
  const files = storyFiles(video);
  const outputs = {} as Record<StoryOutputKind, OutputRef | null>;
  try {
    for (const kind of STORY_KINDS) {
      const content = bundle.contents[kind];
      if (content === undefined) {
        rmSync(files[kind], { force: true });
        outputs[kind] = null;
        continue;
      }
      if (!existsSync(files[kind]) || readFileSync(files[kind], 'utf8') !== content) writeTextAtomic(files[kind], content);
      outputs[kind] = { file: relToRepo(dirs, files[kind]), sha256: sha256(content) };
    }
  } catch (err) {
    removeStoryOutputs(video);
    throw err;
  }
  return { ...bundle, outputs };
}
