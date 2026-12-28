import { VERTICAL_FORMAT } from '../../config/defaults';
import { cameraAt } from '../../lib/camera';
import { SAFE } from '../../lib/theme';
import { area, ctaArea, hookAreas, linesOf, pinArea, stopCardArea, type ScreenArea } from '../../narration/areas';
import { buildJourneyCamera } from './camera';
import type { JourneyPlan } from './timeline';
import type { CharacterJourneyData } from './types';

const { width, height } = VERTICAL_FORMAT;

/** What the journey video already shows, and where (docs/SOCIAL_MEDIA_ENGINE.md › Position). */
export function journeyAreas(data: CharacterJourneyData, plan: JourneyPlan): ScreenArea[] {
  const { stops, character, map, series } = data;
  const points = stops.map((s) => s.point);
  const keys = buildJourneyCamera(points, map, plan, width);
  const label = (i: number) => stops[i].regionName ?? stops[i].shortName;

  // `CharacterHeader`: brand, then monogram | kicker, name, tagline.
  const nameWidth = width - SAFE.side * 2 - 118 - 28;
  const nameSize = character.name.length > 18 ? 60 : 72;
  const tagline = [data.world.title, character.tagline].filter(Boolean).join(' · ');
  const text = 32 + 8 + linesOf(character.name, nameSize, nameWidth, 0.72) * nameSize * 1.02 + 8 + linesOf(tagline, 30, nameWidth, 0.54) * 37;
  const header = area('clear', 'header', { start: plan.intro.start, end: plan.cta.start }, { y0: SAFE.top - 40, y1: SAFE.top - 40 + 60 + 26 + Math.max(118, text) });

  const introHeight = 37 + 14 + linesOf(map.name, 70, width - SAFE.side * 2, 0.72) * 74 + (series?.arcRange ? 14 + 46 : 0) + 14 + 39;
  const introEnd = plan.stops[0].arrive - 4;
  const recapSettled = Math.min(plan.recap.start + Math.round(plan.fps * 1.1), plan.recap.end);
  const panel = 34 * 2 + 4 + 34 + data.highlights.length * (20 + 79);
  const recapCam = cameraAt(keys, Math.round((recapSettled + plan.cta.start) / 2));

  return [
    ...hookAreas(plan.hook, data.hook),
    header,
    area('clear', 'intro', { start: plan.intro.start, end: introEnd }, { y0: height - SAFE.bottom - 40 - introHeight, y1: height - SAFE.bottom - 40 }),
    ...stops.flatMap((s, i) => {
      const { travelStart, arrive, leave } = plan.stops[i];
      const travel = { start: travelStart, end: arrive - 4 };
      const midway = cameraAt(keys, Math.round((travel.start + travel.end) / 2));
      const shown = { start: arrive - 4, end: leave };
      const cam = cameraAt(keys, Math.round((arrive + leave) / 2));
      return [
        stopCardArea(shown, s.title, [s.placeName, s.regionName].filter(Boolean).join(' · '), s.arcName),
        ...points.slice(0, i).map((p) => pinArea('avoid', shown, cam, p)),
        ...points.slice(0, i).map((p) => pinArea('avoid', travel, midway, p)),
        pinArea('clear', shown, cam, points[i], { text: label(i), size: 34, offset: 52 }),
      ];
    }),
    area('clear', 'panel', { start: plan.recap.start + Math.round(plan.fps * 0.5), end: plan.cta.start }, { y0: height - SAFE.bottom + 40 - panel, y1: height - SAFE.bottom + 40 }),
    ...points.map((p, i) => pinArea('avoid', { start: recapSettled, end: plan.cta.start }, recapCam, p, data.highlights.includes(i) ? { text: label(i), size: 26, offset: 44 } : undefined)),
    ctaArea(plan.cta, data.cta, { kicker: Boolean(series?.nextLabel), pageLabel: data.pageLabel !== data.siteLabel }),
  ];
}
