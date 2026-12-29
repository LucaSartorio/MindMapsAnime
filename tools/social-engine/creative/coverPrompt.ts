import type { CoverProps } from '../components/Cover';
import { VERTICAL_FORMAT } from '../config/defaults';
import { BRANDING_VERSION, COLORS, SAFE } from '../lib/theme';
import type { StoryPlan } from '../narration/types';

/**
 * Prompt for an ARTISTIC cover, to be used by a person in an external image tool. Text only: nothing
 * here generates or fetches an image, and the video keeps its technical cover (`<stem>.cover.png`).
 * Same facts and same spoiler limits as the story: a guess never names or hints at the answer, a
 * versus never shows who leads, a part of a series only shows that part.
 * With `post` the same prompt is for the still image of the daily image post.
 */
export const COVER_PROMPT_VERSION = 1;

/** The reference above this line is for people: a render id can contain the answer of a guess. */
export const PROMPT_START = '=== COPY FROM THE NEXT LINE ON ===';

const FORMAT_NAME: Record<CoverProps['format'], string> = { journey: 'Character journey', guess: 'Guess the character', versus: 'Character versus' };
const ATMOSPHERE: Record<CoverProps['format'], string> = {
  journey: 'epic and nostalgic, a long road seen from above, dusk light, a glowing golden route crossing the land',
  guess: 'mysterious and playful, fog over an ancient map, a few glowing pins, nobody recognisable',
  versus: 'tense and balanced, two worlds facing each other, equal light on both sides',
};

/** The image post of the day: 4:5, the tallest shape every feed shows whole. */
export const POST_FORMAT = { width: 1080, height: 1350, margin: 90 } as const;
/** One a day, in turn: the same map look, never the same picture. */
export const POST_VIEWS = [
  'high bird’s-eye view, the whole land laid out below',
  'close to the ground, the map growing into real terrain towards the horizon',
  'an old map unrolled on a table, small landscapes rising out of the paper',
  'a night scene, the places glowing like lanterns over a dark map',
  'wide panorama at sunrise, long shadows, layered mountains and water',
] as const;

export function buildCoverPrompt(args: { renderId: string; story: Pick<StoryPlan, 'brief'>; cover: CoverProps; post?: { view: string } }): string {
  const { renderId, story, cover, post } = args;
  const { brief } = story;
  const { format } = cover;
  const list = (items: string[]) => items.join('; ');
  const who = brief.subjects.map((s) => `${s.name} (${s.world})`).join(' and ');
  const composition: Record<CoverProps['format'], string[]> = {
    journey: [
      `Main subject: an original illustration evoking ${who}, seen from behind or in three-quarter view, travelling across a hand-painted relief map.`,
      'A golden route with a few round pins crosses the landscape and leads the eye to the title.',
    ],
    guess: [
      'Main subject: a dark, generic human silhouette with a large question mark, standing on a hand-painted relief map.',
      'The silhouette must have NO recognisable hair, outfit, weapon, symbol or pose: it must not suggest any specific character.',
    ],
    versus: [
      `Split composition, two halves of exactly equal size and importance: ${brief.subjects[0]?.name ?? 'side A'} on top, ${brief.subjects[1]?.name ?? 'side B'} below, each as an original illustration over the map of their own world.`,
      'Nobody dominates: same scale, same brightness, neutral expressions, no crown, medal, score or defeated pose.',
    ],
  };
  const spoilers: Record<CoverProps['format'], string> = {
    journey: brief.part
      ? `Show only this part (${brief.part.number} of ${brief.part.count}). Do not hint at places, events or outcomes of other parts.`
      : 'Suggest the journey, do not depict deaths, betrayals or the ending.',
    guess: 'The answer is secret: do not name, draw or hint at the character, and do not list the clues.',
    versus: 'The result is secret: do not suggest who travelled more, and do not write any number.',
  };
  const lines: (string | false)[] = [
    `${post ? 'Image post' : 'Cover'} prompt v${COVER_PROMPT_VERSION} · branding ${BRANDING_VERSION} · render ${renderId}`,
    PROMPT_START,
    '',
    '[CONTENT]',
    `Content type: ${FORMAT_NAME[format]}`,
    `Anime / manga: ${cover.kicker}`,
    brief.subjects.length > 0 && `Characters: ${who}`,
    brief.part !== null && `Series: part ${brief.part.number} of ${brief.part.count}`,
    `Theme: ${format === 'journey' ? 'the places a character travelled through, told on a map' : format === 'guess' ? 'recognise a character only from the places they visited' : 'who visited more places, compared on the map'}`,
    brief.era.length > 0 && `Narrative period: ${brief.era.length > 1 ? `from "${brief.era[0]}" to "${brief.era[brief.era.length - 1]}"` : `"${brief.era[0]}"`}`,
    brief.events.length > 0 && `Events to evoke (mood only, no captions): ${list(brief.events)}`,
    `Setting: ${brief.settings.length ? `${list(brief.settings)}, over ` : ''}the world map (${list(brief.mapNames)})`,
    `Atmosphere: ${ATMOSPHERE[format]}`,
    post !== undefined && `Point of view: ${post.view}`,
    '',
    '[COMPOSITION]',
    post ? `Vertical 4:5, ${POST_FORMAT.width}x${POST_FORMAT.height} px, a picture that stands on its own in a feed.` : `Vertical 9:16, ${VERTICAL_FORMAT.width}x${VERTICAL_FORMAT.height} px, readable as a small thumbnail.`,
    ...composition[format],
    post ? `Keep faces and title at least ${POST_FORMAT.margin}px from every edge.` : `Keep faces, title and logo inside the safe area: ${SAFE.top}px from the top, ${SAFE.bottom}px from the bottom, ${SAFE.side}px from the sides.`,
    '',
    '[TEXT AND BRAND]',
    `Title, the only large text: "${cover.title}"`,
    Boolean(cover.badge) && `Small badge: "${cover.badge}"`,
    `Small format label: "${cover.formatLabel}"`,
    `AniMapVerse V15 look: night navy ${COLORS.ink950} and ${COLORS.ink800} background, warm gold ${COLORS.brand} for route, pins and accents, a touch of cyan ${COLORS.interactive}, white text.`,
    `World accent${cover.accents.length > 1 ? 's' : ''}, used sparingly: ${cover.accents.join(', ')}.`,
    'Titles in an elegant Roman serif (Cinzel style), small text in a clean sans serif (Inter style).',
    post ? 'One small line centred near the bottom: "animapverse.com". Do not draw or invent a logo.' : 'Leave a calm area centred near the bottom, inside the safe area, for the official AniMapVerse mark, added afterwards: do not draw or invent a logo.',
    '',
    '[LIMITS]',
    spoilers[format],
    'Original artwork only: do not copy or trace official art, manga panels, anime frames, posters or logos; no watermark, signature or other text.',
  ];
  return `${lines.filter((l): l is string => l !== false).join('\n')}\n`;
}
