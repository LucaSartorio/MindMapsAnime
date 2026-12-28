import { VERTICAL_FORMAT } from '../../config/defaults';
import type { ScreenArea } from '../../narration/areas';
import type { StorySceneType } from '../../narration/types';
import type { Cue } from './cues';
import { panelHeight, SUBTITLE_STYLE } from './style';

/**
 * Where a panel goes: the free height closest to the usual one of its scene. No image analysis: the video's
 * own template says what is on screen (`areas` of the timeline). Same input, same position.
 */
export type Placed = Cue & { y: number; height: number };
export type Covered = { segmentId: string; what: string; frames: number; share: number };

/** Usual centre of the panel, by scene: also the position used for a timeline without `areas`. */
export const USUAL_Y: Record<StorySceneType, number> = {
  hook: 1300,
  intro: 1180,
  stop: 1180,
  recap: 940,
  clue: 1180,
  think: 1090,
  side: 1340,
  compare: 1420,
  reveal: 1300,
  cta: 1510,
};

const STEP = 10;
/** Air kept around what must stay visible. */
const AIR = 18;
/** Shorter overlaps in time are the crossfade between two scenes. */
const MIN_FRAMES = 5;

type Box = { x0: number; x1: number; y0: number; y1: number; from: number; to: number };

/** Share of the panel over `a` (grown by `air`), 0-1. */
function overlap(box: Box, a: ScreenArea, air: number): number {
  const w = Math.min(box.x1, a.x1 + air) - Math.max(box.x0, a.x0 - air);
  const h = Math.min(box.y1, a.y1 + air) - Math.max(box.y0, a.y0 - air);
  return w > 0 && h > 0 ? (w * h) / ((box.x1 - box.x0) * (box.y1 - box.y0)) : 0;
}
const framesTogether = (box: Box, a: ScreenArea) => Math.min(box.to, a.to) - Math.max(box.from, a.from);

function boxOf(cue: Cue, y: number, height: number, fps: number): Box {
  const half = cue.width / 2 + SUBTITLE_STYLE.panel.paddingX;
  const middle = VERTICAL_FORMAT.width / 2;
  return { x0: middle - half, x1: middle + half, y0: y - height / 2, y1: y + height / 2, from: Math.round(cue.start * fps), to: Math.round(cue.end * fps) };
}

function cost(cues: Cue[], y: number, height: number, usual: number, areas: ScreenArea[], fps: number): { total: number; covers: boolean } {
  let total = Math.abs(y - usual) / 40;
  let covers = false;
  for (const cue of cues) {
    const box = boxOf(cue, y, height, fps);
    for (const a of areas) {
      const frames = framesTogether(box, a);
      if (frames < MIN_FRAMES) continue;
      const time = frames / Math.max(1, box.to - box.from);
      const share = overlap(box, a, 0) * time;
      if (a.kind === 'clear') {
        if (share > 0) covers = true;
        total += share * 10_000 + overlap(box, a, AIR) * time * 60;
      } else total += share * 60;
    }
  }
  return { total, covers };
}

function best(cues: Cue[], height: number, usual: number, areas: ScreenArea[], fps: number): { y: number; covers: boolean } {
  const { top, bottom } = SUBTITLE_STYLE.band;
  let found = { y: usual, covers: false, total: Infinity };
  for (let y = Math.ceil((top + height / 2) / STEP) * STEP; y + height / 2 <= bottom; y += STEP) {
    const c = cost(cues, y, height, usual, areas, fps);
    if (c.total < found.total) found = { y, ...c };
  }
  return found;
}

/** The panels of a line keep one height; if that would cover something, each panel looks for its own. */
export function placeCues(cues: Cue[], sceneType: (segmentId: string) => StorySceneType, areas: ScreenArea[] | undefined, fps: number): { placed: Placed[]; covered: Covered[] } {
  const placed: Placed[] = [];
  for (const id of new Set(cues.map((c) => c.segmentId))) {
    const own = cues.filter((c) => c.segmentId === id);
    const usual = USUAL_Y[sceneType(id)];
    const height = panelHeight(Math.max(...own.map((c) => c.lines.length)));
    const shared = areas ? best(own, height, usual, areas, fps) : { y: usual, covers: false };
    for (const cue of own) {
      const h = panelHeight(cue.lines.length);
      placed.push({ ...cue, height: h, y: shared.covers ? best([cue], h, usual, areas!, fps).y : shared.y });
    }
  }
  const covered = placed.flatMap((p) => {
    const box = boxOf(p, p.y, p.height, fps);
    return (areas ?? []).flatMap((a) => {
      const frames = framesTogether(box, a);
      const share = a.kind === 'clear' && frames >= MIN_FRAMES ? overlap(box, a, 0) : 0;
      return share > 0.01 ? [{ segmentId: p.segmentId, what: a.what, frames, share: Math.round(share * 100) / 100 }] : [];
    });
  });
  return { placed, covered };
}
