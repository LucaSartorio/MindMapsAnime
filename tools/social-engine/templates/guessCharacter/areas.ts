import { VERTICAL_FORMAT } from '../../config/defaults';
import { cameraAt } from '../../lib/camera';
import { SAFE } from '../../lib/theme';
import { area, ctaArea, hookAreas, pinArea, revealArea, stopCardArea, type ScreenArea } from '../../narration/areas';
import { buildGuessCamera } from './camera';
import type { GuessPlan } from './timeline';
import type { GuessCharacterData } from './types';

/** What the guess video already shows, and where (docs/SOCIAL_MEDIA_ENGINE.md › Position). */
export function guessAreas(data: GuessCharacterData, plan: GuessPlan): ScreenArea[] {
  const points = data.places.map((p) => p.point);
  const keys = buildGuessCamera(points, data.map, plan, VERTICAL_FORMAT.width);
  const pin = (i: number, frame: number, span: { start: number; end: number }, active: boolean) =>
    pinArea(active ? 'clear' : 'avoid', span, cameraAt(keys, frame), points[i], active ? { text: data.places[i].name, size: 34, offset: 52 } : undefined);
  return [
    ...hookAreas(plan.hook, data.hook),
    area('clear', 'header', { start: plan.clues[0].start, end: plan.reveal.start }, { y0: SAFE.top, y1: SAFE.top + 37 + 18 + 84 + 18 + 18 }),
    ...plan.clues.flatMap((clue, i) => {
      const middle = Math.round((clue.start + clue.end) / 2);
      return [
        stopCardArea(clue, data.places[i].name, data.places[i].region ?? data.map.name),
        ...points.slice(0, i + 1).map((_, j) => pin(j, middle, clue, j === i)),
      ];
    }),
    area('clear', 'countdown', plan.think, { y0: 1920 - SAFE.bottom - 80 - 264 - 26 - 68, y1: 1920 - SAFE.bottom - 80 }),
    ...points.map((_, i) => pin(i, plan.think.start, plan.think, false)),
    revealArea(plan.reveal, data.answer.name),
    ctaArea(plan.cta, data.cta, { kicker: false, pageLabel: data.pageLabel !== data.siteLabel }),
  ];
}
