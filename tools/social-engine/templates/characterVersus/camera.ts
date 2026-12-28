import { clampToMap, fitCamera, keepInView, type CameraKey } from '../../lib/camera';
import { easeInOut } from '../../lib/easing';
import { boundsOf } from '../../lib/geometry';
import type { Span } from '../characterJourney/timeline';
import type { VersusSide } from './types';

const BOX = { w: 780, h: 760, fy: 900 };
const SAFE_BOX = { left: 140, right: 940, top: 560, bottom: 1300 };

/** Camera of one side: its whole world, then its route. */
export function buildSideCamera(side: Pick<VersusSide, 'map' | 'route'>, span: Span, width: number): CameraKey[] {
  const overview = { x: side.map.width / 2, y: side.map.height / 2, zoom: (width / side.map.width) * 1.1, fy: 900 };
  const fitted = fitCamera(boundsOf(side.route), BOX, [overview.zoom * 1.02, 2.2]);
  const framed = keepInView(clampToMap(fitted, side.map, { width, top: 420, bottom: 1640 }), side.route, SAFE_BOX, width);
  return [
    { frame: span.start, cam: overview },
    { frame: span.start + 18, cam: framed, easing: easeInOut },
    { frame: span.end, cam: { ...framed, zoom: framed.zoom * 1.05 }, easing: (t) => t },
  ];
}
