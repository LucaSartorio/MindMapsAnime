import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { isRegularFile, readJsonFile, safeJoin } from '../pipeline/fs';
import type { RenderManifest } from '../pipeline/manifest';
import { scriptChecksum } from '../pipeline/storyOutputs';
import type { NarrationSegment, StorySceneType } from '../narration/types';
import type { SubtitleTrack } from '../narration/subtitles';
import type { ScreenArea } from '../narration/areas';
import { VERTICAL_FORMAT } from '../config/defaults';
import type { MediaProbe } from './probe';
import { fileSha256 } from './files';

/**
 * A rendered video with the files written next to it, read from a CI artifact (`videos/ manifests/ scripts/
 * timelines/`) or from `output/` (all in one folder), and checked before anything is produced.
 */
export type ScriptFile = {
  scriptVersion: number;
  renderId: string;
  contentId: string;
  contentType: string;
  language: string;
  checksum: string;
  video: { file: string; sha256: string } | null;
  fps: number;
  totalFrames: number;
  availableSeconds: number;
  sync: { mode: string; gapSeconds: number; revealFrame: number | null };
  segments: NarrationSegment[];
};
export type TimelineScene = { id: string; type: StorySceneType; window: { startFrame: number; endFrame: number }; [key: string]: unknown };
export type TimelineFile = {
  timelineVersion: number;
  renderId: string;
  contentId: string;
  contentType: string;
  language: string;
  fps: number;
  totalFrames: number;
  durationSeconds: number;
  revealFrame: number | null;
  scenes: TimelineScene[];
  /** Missing in the timelines written before the media engine: a fixed position is used. */
  areas?: ScreenArea[];
  narration: { status: string; scriptChecksum: string | null };
  subtitles: SubtitleTrack | null;
  [key: string]: unknown;
};
export type SourceFiles = { stem: string; manifest: string; video: string; script: string; timeline: string };
export type MediaSource = { files: SourceFiles; manifest: RenderManifest; script: ScriptFile; timeline: TimelineFile; videoSha256: string };

export type SourceIssue = { code: string; message: string };
export class SourceError extends Error {
  constructor(readonly issues: SourceIssue[]) {
    super(issues.map((i) => `${i.code}: ${i.message}`).join('\n'));
  }
}

const STEM_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,200}$/;
export const SEGMENT_ID_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;
const MAX_JSON_BYTES = 8 * 1024 * 1024;
const SUPPORTED = { manifest: 1, script: 1, timeline: 1, language: 'en' } as const;

function filesOf(root: string, dir: string, stem: string): SourceFiles {
  const artifact = path.basename(dir) === 'manifests' && dir !== root;
  const at = (folder: string, name: string) => (artifact ? safeJoin(root, folder, name) : safeJoin(dir, name));
  return {
    stem,
    manifest: safeJoin(dir, `${stem}.manifest.json`),
    video: at('videos', `${stem}.mp4`),
    script: at('scripts', `${stem}.script.json`),
    timeline: at('timelines', `${stem}.timeline.json`),
  };
}

/**
 * Every render found in `root`, identified by the render id written in its manifest (never by file name).
 * Previews (`output/preview/`) can have the id of an official render: they are read only when they are the root.
 */
export function listSources(root: string): { renderId: string; files: SourceFiles }[] {
  const found: { renderId: string; files: SourceFiles }[] = [];
  for (const dir of [path.join(root, 'manifests'), root]) {
    if (!existsSync(dir) || !statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir).sort()) {
      const stem = /^(.+)\.manifest\.json$/.exec(name)?.[1];
      if (!stem || !STEM_RE.test(stem) || !isRegularFile(path.join(dir, name))) continue;
      let renderId: unknown;
      try {
        renderId = (readJsonFile(path.join(dir, name), MAX_JSON_BYTES) as Partial<RenderManifest> | null)?.renderId;
      } catch (err) {
        console.warn(`⚠ ${name} skipped: ${err instanceof Error ? err.message : String(err)}`);
      }
      if (typeof renderId === 'string') found.push({ renderId, files: filesOf(root, dir, stem) });
    }
  }
  return found;
}

export function findSource(root: string, renderId: string): SourceFiles {
  const matches = listSources(root).filter((s) => s.renderId === renderId);
  if (matches.length === 1) return matches[0].files;
  throw new SourceError([{ code: matches.length ? 'ambiguous-source' : 'source-not-found', message: `${matches.length || 'no'} manifest${matches.length > 1 ? 's' : ''} with render id "${renderId}" in ${root}` }]);
}

/** Reads and cross-checks everything but the video stream itself (`checkVideo`). Throws with every problem found. */
export function loadSource(files: SourceFiles): MediaSource {
  const issues: SourceIssue[] = [];
  const need = (ok: boolean, code: string, message: string) => {
    if (!ok) issues.push({ code, message });
  };
  const manifest = readJsonFile(files.manifest, MAX_JSON_BYTES) as RenderManifest;
  need(manifest.schemaVersion === SUPPORTED.manifest, 'manifest-version', `manifest version ${manifest.schemaVersion} is not supported`);
  if (!manifest.narrative || !manifest.outputs) throw new SourceError([...issues, { code: 'no-narration', message: 'this video was rendered before the narration engine: it has no script' }]);
  if (manifest.narrative.status !== 'valid') {
    const why = manifest.narrative.issues.map((i) => `${i.code}${i.sceneId ? ` (${i.sceneId})` : ''}`).join(', ');
    throw new SourceError([...issues, { code: 'narration-unavailable', message: `the narration of this video is "${manifest.narrative.status}"${why ? `: ${why}` : ''}` }]);
  }
  for (const [what, file] of [['video', files.video], ['script', files.script], ['timeline', files.timeline]] as const) need(isRegularFile(file), 'missing-file', `${what} not found: ${path.basename(file)}`);
  if (issues.length) throw new SourceError(issues);

  const script = readJsonFile(files.script, MAX_JSON_BYTES) as ScriptFile;
  const timeline = readJsonFile(files.timeline, MAX_JSON_BYTES) as TimelineFile;
  const videoSha256 = fileSha256(files.video);
  need(script.scriptVersion === SUPPORTED.script, 'script-version', `script version ${script.scriptVersion} is not supported`);
  need(timeline.timelineVersion === SUPPORTED.timeline, 'timeline-version', `timeline version ${timeline.timelineVersion} is not supported`);
  for (const [name, file] of [['script', script], ['timeline', timeline]] as const) {
    need(file.renderId === manifest.renderId, 'render-id', `the ${name} belongs to "${file.renderId}", the manifest to "${manifest.renderId}"`);
    need(file.contentId === manifest.contentId, 'content-id', `the ${name} belongs to content "${file.contentId}", the manifest to "${manifest.contentId}"`);
    need(file.language === manifest.narrative.language && file.language === manifest.locale, 'language', `the ${name} is in "${file.language}", the video in "${manifest.locale}"`);
    need(file.fps === manifest.fps && file.totalFrames === manifest.frames, 'frames', `the ${name} covers ${file.totalFrames} frames at ${file.fps} fps, the video ${manifest.frames} at ${manifest.fps}`);
    need(fileSha256(files[name]) === manifest.outputs[name]?.sha256, `${name}-sha256`, `the ${name} file differs from the one listed in the manifest`);
  }
  need(manifest.narrative.language === SUPPORTED.language, 'language', `no approved voice for "${manifest.narrative.language}"`);
  need(videoSha256 === manifest.sha256, 'video-sha256', 'the MP4 differs from the one listed in the manifest');
  need(script.video?.sha256 === manifest.sha256, 'script-video', 'the script was written for another MP4');
  need(script.sync?.mode === 'per-segment', 'sync-mode', `unknown sync mode "${script.sync?.mode}"`);

  const segments = Array.isArray(script.segments) ? script.segments : [];
  need(segments.length > 0, 'segments', 'the script has no lines');
  need(new Set(segments.map((s) => s.id)).size === segments.length && segments.every((s) => SEGMENT_ID_RE.test(s.id)), 'segments', 'line ids must be unique plain names');
  need(segments.every((s, i) => s.order === i + 1 && s.tts?.trim() && s.text?.trim()), 'segments', 'lines must be in order and have text');
  const checksum = scriptChecksum(script.language as NarrationLanguage, segments);
  need(script.checksum === checksum && manifest.narrative.scriptChecksum === checksum && timeline.narration.scriptChecksum === checksum, 'script-checksum', 'the words of the script do not match their checksum');
  need(script.sync?.revealFrame === timeline.revealFrame, 'reveal', 'script and timeline disagree on the reveal');
  const windows = new Map(timeline.scenes.map((s) => [s.id, s.window]));
  need(segments.every((s) => windows.get(s.id)?.startFrame === s.window.start && windows.get(s.id)?.endFrame === s.window.end), 'scenes', 'a line has no matching scene in the timeline');
  need(timeline.subtitles?.segments.length === segments.length, 'subtitles', 'the timeline has no subtitle model for every line');
  if (issues.length) throw new SourceError(issues);
  return { files, manifest, script, timeline, videoSha256 };
}
type NarrationLanguage = Parameters<typeof scriptChecksum>[0];

/** The stream really is what the manifest says (and has no sound of its own to mix with). */
export function checkVideo(source: MediaSource, probe: MediaProbe): void {
  const { manifest } = source;
  const issues: SourceIssue[] = [];
  const need = (ok: boolean, code: string, message: string) => {
    if (!ok) issues.push({ code, message });
  };
  const v = probe.video;
  need(v?.codec === 'h264', 'codec', `the video codec is ${v?.codec ?? 'missing'}`);
  need(`${v?.width}x${v?.height}` === manifest.resolution && v?.width === VERTICAL_FORMAT.width && v?.height === VERTICAL_FORMAT.height, 'resolution', `the video is ${v?.width}x${v?.height}, expected ${manifest.resolution}`);
  need(v?.fps === manifest.fps, 'fps', `the video runs at ${v?.fps} fps, expected ${manifest.fps}`);
  need(v?.frames === manifest.frames, 'frames', `the video has ${v?.frames} frames, expected ${manifest.frames}`);
  need(Math.abs((v?.duration ?? 0) - manifest.durationSeconds) <= 1 / manifest.fps + 0.001, 'duration', `the video lasts ${v?.duration}s, expected ${manifest.durationSeconds}s`);
  need(probe.audio === null, 'has-audio', 'the video already has a soundtrack: mixing is not supported');
  if (issues.length) throw new SourceError(issues);
}
