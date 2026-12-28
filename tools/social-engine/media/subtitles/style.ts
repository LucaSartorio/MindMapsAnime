import { COLORS } from '../../lib/theme';
import { SAFE } from '../../lib/theme';
import { VERTICAL_FORMAT } from '../../config/defaults';

/**
 * Look of the burned-in subtitles: V15 tokens, readable on a phone, quiet enough to leave the map in charge.
 * The only place to change it; bump `VERSIONS.subtitleStyle` (media/config.ts) when you do.
 */
export const SUBTITLE_STYLE = {
  font: {
    family: 'Inter',
    /** Same font packages as the videos (SIL OFL 1.1). libass picks the subset that has each character. */
    files: ['inter-latin-700-normal.woff', 'inter-latin-ext-700-normal.woff'],
    /** Size of the em square, px (like a CSS font-size). */
    size: 56,
    lineHeight: 1.22,
  },
  colors: { text: COLORS.white, current: COLORS.brand, outline: COLORS.ink950, panel: COLORS.ink950 },
  outline: 2.5,
  panel: { opacity: 0.8, paddingX: 34, paddingY: 20, radius: 24 },
  maxLines: 2,
  /** Text width; with the panel it stays clear of the icons on the right side of Shorts, Reels and TikTok. */
  maxTextWidth: 780,
  /** Seconds a line stays after its last word (less when the next one follows), and of the fades. */
  hold: 0.35,
  fade: 0.08,
  /** The highlight stays on a word through gaps shorter than this; longer ones are real pauses. */
  bridge: 0.12,
  /** Vertical band a panel may use. */
  band: { top: SAFE.top, bottom: VERTICAL_FORMAT.height - SAFE.bottom },
} as const;

export const lineHeightPx = SUBTITLE_STYLE.font.size * SUBTITLE_STYLE.font.lineHeight;
/** Even, like every size of a 4:2:0 picture. */
export const panelHeight = (lines: number): number => Math.round((lines * lineHeightPx) / 2 + SUBTITLE_STYLE.panel.paddingY) * 2;
