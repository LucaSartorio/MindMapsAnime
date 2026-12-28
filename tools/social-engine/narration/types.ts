import type { VideoLocale } from '../config/types';
import type { ScreenArea } from './areas';

/**
 * The story of a video: ONE plan, derived by each template from the data and the timeline that
 * already drive its scenes, and read by everything that tells the same story in another form
 * (narration script, narrative timeline, subtitles, cover prompt). Nothing here reads a dataset.
 */
export type FrameSpan = { start: number; end: number };

export type StoryEntityKind = 'world' | 'character' | 'location' | 'arc' | 'event';
/** Canonical (permanent) dataset id + the localized name shown on screen. */
export type StoryEntity = { kind: StoryEntityKind; id: string; name: string };

export type StorySceneType = 'hook' | 'intro' | 'stop' | 'recap' | 'clue' | 'think' | 'side' | 'compare' | 'reveal' | 'cta';

/** What a scene says: a text already chosen elsewhere (hook, CTA), or lines of the narration bank. */
export type StoryLine =
  | { kind: 'verbatim'; source: 'hook' | 'cta'; text: string }
  /** Bank keys, best first: the next one is used when no line of the previous one fits the time. */
  | { kind: 'bank'; banks: string[]; vars: Record<string, string> };

export type StoryScene = {
  /** Stable inside a render: `hook`, `stop-01`, `clue-03`, `side-a`… */
  id: string;
  type: StorySceneType;
  /** The VISUAL window of the scene in the video (never the timing of the words). */
  window: FrameSpan;
  /** Earliest frame for its words: the window's start (a long CTA may begin over the end of the previous scene). */
  speechFloor: number;
  /** Frame by which this scene's words should be over (normally the end of the window). */
  speechEnd: number;
  /** Hard limit, used only when no line fits `speechEnd`: a long place name may finish over the next scene. */
  speechLimit: number;
  line: StoryLine;
  /** A required scene that can't be told makes the whole script unavailable; an optional one stays silent. */
  required: boolean;
  entities: StoryEntity[];
  /** Where the facts come from (dataset route/event, computed metric, chosen hook…). */
  sources: string[];
};

/** Words that must not be heard (or read in subtitles) before a frame. */
export type StoryGuard = {
  reason: 'answer' | 'outcome';
  untilFrame: number;
  /** Lowercase words/phrases. */
  forbidden: string[];
  /** Phrases removed before the check (e.g. a world called like its protagonist). */
  allowed: string[];
};

/** Facts for the cover prompt, already limited to what the cover may show. */
export type StoryBrief = {
  subjects: { name: string; world: string }[];
  /** Localized arc names, in order. */
  era: string[];
  events: string[];
  settings: string[];
  mapNames: string[];
  part: { number: number; count: number; isLast: boolean } | null;
};

export type StoryPlan = {
  contentType: string;
  locale: VideoLocale;
  fps: number;
  totalFrames: number;
  scenes: StoryScene[];
  /** Parts of the frame the scenes already use (subtitles go elsewhere). */
  areas: ScreenArea[];
  guard: StoryGuard | null;
  brief: StoryBrief;
};

export type NarrationIssueCode =
  | 'unsupported-language'
  | 'empty'
  | 'does-not-fit'
  | 'unpronounceable'
  | 'early-reveal'
  | 'out-of-order'
  | 'overlap'
  | 'internal-error';
export type NarrationIssue = { code: NarrationIssueCode; sceneId: string | null; message: string };

export type NarrationSegment = {
  /** Same id as the scene it tells. */
  id: string;
  order: number;
  type: StorySceneType;
  /** Text as written (subtitles). */
  text: string;
  /** Text to synthesize (symbols and abbreviations spelled for a voice). */
  tts: string;
  /** Visual window of the scene. */
  window: FrameSpan;
  speech: {
    /** The voice must not start earlier (the scene is not on screen yet). */
    notBeforeFrame: number;
    /** The voice must be over by this frame. */
    latestEndFrame: number;
    /** Seconds really available once the previous lines are over (from the estimates). */
    budgetSeconds: number;
    /** Prudent estimate from the text, NOT a measurement: real audio decides (`syncToAudio`). */
    estimatedSeconds: number;
    estimatedStartFrame: number;
    /** Estimated silence before the next line (or the end of the video). */
    pauseAfterSeconds: number;
  };
  entities: StoryEntity[];
  provenance: { text: 'hook' | 'cta' | 'bank'; line: string | null; sources: string[] };
};

export type Narration =
  | { status: 'valid'; language: VideoLocale; segments: NarrationSegment[]; silent: string[]; issues: [] }
  | { status: 'unavailable'; language: VideoLocale; segments: []; silent: []; issues: NarrationIssue[] };
