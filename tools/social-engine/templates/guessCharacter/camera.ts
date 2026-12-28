import type { WorldPoint } from '../../config/types';
import { clampToMap, fitCamera, keepInView, type CameraKey } from '../../lib/camera';
import { easeInOut } from '../../lib/easing';
import { boundsOf } from '../../lib/geometry';
import type { GuessPlan } from './timeline';

/** Clue framing: all clue pins inside the map band above the clue card. */
const BOX = { w: 760, h: 700, fy: 800 };
const SAFE_BOX = { left: 150, right: 930, top: 420, bottom: 1180 };

export function buildGuessCamera(points: WorldPoint[], map: { width: number; height: number }, plan: GuessPlan, width: number): CameraKey[] {
  const overview = { x: map.width / 2, y: map.height / 2, zoom: (width / map.width) * 1.1, fy: 900 };
  const fitted = fitCamera(boundsOf(points), BOX, [overview.zoom * 1.05, 2.4]);
  const framed = keepInView(clampToMap(fitted, map, { width, top: 330, bottom: 1640 }), points, SAFE_BOX, width);
  return [
    { frame: 0, cam: overview },
    { frame: plan.clues[0].start + 12, cam: framed, easing: easeInOut },
    { frame: plan.think.end, cam: { ...framed, zoom: framed.zoom * 1.06 }, easing: (t) => t },
    { frame: plan.reveal.start + 20, cam: { ...framed, zoom: framed.zoom * 0.92 }, easing: easeInOut },
  ];
}
