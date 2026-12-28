import type { WorldPoint } from '../config/types';
import { toScreen, type Camera } from '../lib/camera';
import { fitFontSize } from '../lib/fontSize';
import { VERTICAL_FORMAT } from '../config/defaults';
import { SAFE } from '../lib/theme';
import type { FrameSpan } from './types';

/**
 * Parts of the frame a video already uses, so that subtitles go elsewhere. Each template computes them from
 * the data, timing and camera that draw its scenes (`areas.ts` next to it); texts are measured with the same
 * average glyph widths as `fitFontSize`, a little on the safe side. Pixels of the 1080×1920 frame.
 *
 *   clear   never cover it: name, counter, card, active pin and its label, comparison, answer, CTA
 *   avoid   better not: the other pins and labels of the map
 */
export type ScreenArea = { kind: 'clear' | 'avoid'; what: string; from: number; to: number; x0: number; y0: number; x1: number; y1: number };

const { width: W, height: H } = VERTICAL_FORMAT;
const LEFT = SAFE.side;
const RIGHT = W - SAFE.side;

export function area(kind: ScreenArea['kind'], what: string, span: FrameSpan, box: { y0: number; y1: number; x0?: number; x1?: number }): ScreenArea {
  const r = Math.round;
  return { kind, what, from: span.start, to: span.end, x0: Math.max(0, r(box.x0 ?? LEFT)), y0: Math.max(0, r(box.y0)), x1: Math.min(W, r(box.x1 ?? RIGHT)), y1: Math.min(H, r(box.y1)) };
}

/** Lines a text takes at a size, from an average glyph width. */
export const linesOf = (text: string, size: number, maxWidth: number, glyph: number): number => Math.max(1, Math.ceil((text.length * size * glyph) / maxWidth));

/** `Hook`: brand mark on top, kicker + title in the middle. */
export function hookAreas(span: FrameSpan, text: string): ScreenArea[] {
  const maxWidth = W - SAFE.side * 2 - 40;
  const size = fitFontSize(text, { maxWidth, maxLines: 2, max: 118, min: 64, glyph: 0.55 });
  const height = 34 + 36 + linesOf(text, size, maxWidth, 0.6) * size * 1.06 + 36 + 10;
  const middle = H / 2 - 40;
  return [area('clear', 'brand', span, { y0: SAFE.top, y1: SAFE.top + 60 }), area('clear', 'hook', span, { y0: middle - height / 2 - 20, y1: middle + height / 2 + 20 })];
}

/** `StopCard`: anchored to the bottom safe line, as tall as its texts. */
export function stopCardArea(span: FrameSpan, title: string, place: string, arc?: string): ScreenArea {
  const inner = W - SAFE.side * 2 - 80;
  const size = fitFontSize(title, { maxWidth: inner, maxLines: 2, max: 60, min: 40, glyph: 0.54 });
  const placeWidth = place.length * 32 * 0.56 + 28;
  const arcWidth = arc ? arc.length * 24 * 0.58 + 35 : 0;
  const oneRow = placeWidth + (arc ? 14 + arcWidth : 0) <= inner;
  const details = oneRow ? 42 : Math.ceil(placeWidth / inner) * 39 + (arc ? 14 + Math.ceil(arcWidth / inner) * 44 : 0);
  const height = 34 + 34 + 16 + linesOf(title, size, inner, 0.56) * size * 1.1 + 16 + details + 36 + 4;
  return area('clear', 'card', span, { y0: H - SAFE.bottom - height, y1: H - SAFE.bottom });
}

/** `Reveal`: kicker, name on up to two lines, detail. */
export function revealArea(span: FrameSpan, title: string): ScreenArea {
  const size = fitFontSize(title, { maxWidth: W - SAFE.side * 2, maxLines: 2, max: 128, min: 70, glyph: 0.62 });
  const height = 40 + 30 + linesOf(title, size, W - SAFE.side * 2, 0.7) * size * 1.04 + 30 + 98;
  const middle = H / 2 - 30;
  return area('clear', 'reveal', span, { y0: middle - height / 2 - 10, y1: middle + height / 2 + 10 });
}

/** `CallToAction`: mark, wordmark, call to action, site. */
export function ctaArea(span: FrameSpan, cta: string, opts: { kicker: boolean; pageLabel: boolean }): ScreenArea {
  const maxWidth = W - SAFE.side * 2;
  const size = fitFontSize(cta, { maxWidth, maxLines: 3, max: 84, min: 48, glyph: 0.56 });
  const height = 220 + 34 + 110 + 34 + (opts.kicker ? 64 : 0) + 20 + linesOf(cta, size, maxWidth, 0.6) * size * 1.12 + 34 + 66 + (opts.pageLabel ? 52 : 0);
  const middle = H / 2 - 30;
  return area('clear', 'cta', span, { y0: middle - height / 2, y1: middle + height / 2 });
}

/** A pin (with its name above it, when shown) at one moment of a camera. */
export function pinArea(kind: ScreenArea['kind'], span: FrameSpan, cam: Camera, point: WorldPoint, label?: { text: string; size: number; offset: number }): ScreenArea {
  const { x, y } = toScreen(cam, point, W);
  if (!label) return area(kind, 'pin', span, { x0: x - 34, x1: x + 34, y0: y - 34, y1: y + 34 });
  // Same clamping as `LocationLabel`.
  const half = (label.text.length * label.size * 0.58 + 48) / 2;
  const cx = Math.min(Math.max(x, SAFE.side + half), W - SAFE.side - half);
  return area(kind, 'pin', span, { x0: Math.min(x - 40, cx - half), x1: Math.max(x + 40, cx + half), y0: y - label.offset - label.size * 1.85, y1: y + 40 });
}

/** The parts of the pins really on the map band. */
export const onScreen = (a: ScreenArea): boolean => a.x1 > a.x0 && a.y1 > a.y0;
