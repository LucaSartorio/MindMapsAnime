import { fillTemplate } from '../../config/copy';
import { VERTICAL_FORMAT } from '../../config/defaults';
import { cameraAt } from '../../lib/camera';
import { fitFontSize } from '../../lib/fontSize';
import { SAFE } from '../../lib/theme';
import { area, ctaArea, hookAreas, linesOf, pinArea, revealArea, type ScreenArea } from '../../narration/areas';
import type { Span } from '../characterJourney/timeline';
import { buildSideCamera } from './camera';
import type { VersusPlan } from './timeline';
import type { CharacterVersusData, VersusSide } from './types';

const { width, height } = VERTICAL_FORMAT;

function sideAreas(side: VersusSide, span: Span): ScreenArea[] {
  // The corner mark (88 px + gap) is on the right of the name.
  const maxWidth = width - SAFE.side * 2 - 112;
  const size = fitFontSize(side.name, { maxWidth, maxLines: 2, max: 92, min: 56, glyph: 0.62 });
  const cam = cameraAt(buildSideCamera(side, span, width), Math.round((span.start + span.end) / 2));
  return [
    area('clear', 'header', span, { y0: SAFE.top, y1: SAFE.top + 37 + 14 + linesOf(side.name, size, maxWidth, 0.7) * size * 1.04 }),
    area('clear', 'count', span, { y0: height - SAFE.bottom - 172, y1: height - SAFE.bottom }),
    ...side.route.map((p) => pinArea('avoid', span, cam, p)),
  ];
}

/** What the versus video already shows, and where (docs/SOCIAL_MEDIA_ENGINE.md › Position). */
export function versusAreas(data: CharacterVersusData, plan: VersusPlan): ScreenArea[] {
  const { a, b, winner, copy } = data;
  const title = winner === 'tie' ? copy.tie : fillTemplate(copy.wins, { name: (winner === 'a' ? a : b).name });
  return [
    ...hookAreas(plan.hook, data.hook),
    ...sideAreas(a, plan.a),
    ...sideAreas(b, plan.b),
    area('clear', 'brand', plan.compare, { y0: SAFE.top + 34, y1: SAFE.top + 122, x0: width - SAFE.side - 88 }),
    // `VersusBars`: title + two rows (name and number, bar, detail line), centred 20 px above the middle.
    area('clear', 'compare', plan.compare, { y0: height / 2 - 20 - 325, y1: height / 2 - 20 + 325 }),
    revealArea(plan.reveal, title),
    ctaArea(plan.cta, data.cta, { kicker: false, pageLabel: data.pageLabel !== data.siteLabel }),
  ];
}
