import type { CSSProperties } from 'react';
import { Img, staticFile } from 'remotion';
import { COLORS, FONTS, SAFE, SOCIAL_MARK_ASSET } from '../lib/theme';

/** The V15 wordmark: spaced uppercase Cinzel with "Verse" in gold, as in the site header. */
export function Wordmark({ size, style }: { size: number; style?: CSSProperties }) {
  return (
    <span style={{ fontFamily: FONTS.display, fontWeight: 700, fontSize: size, lineHeight: 1, letterSpacing: '0.14em', textTransform: 'uppercase', color: COLORS.white, ...style }}>
      AniMap<span style={{ color: COLORS.brand }}>Verse</span>
    </span>
  );
}

/** The AniMapVerse «Sigillo kira» mark + wordmark (watermark of the videos, signature of the covers). */
export function BrandMark({ size = 60 }: { size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.3 }}>
      <Img src={staticFile(SOCIAL_MARK_ASSET)} style={{ width: size, height: size, objectFit: 'contain' }} />
      <Wordmark size={size * 0.48} style={{ textShadow: '0 2px 14px rgba(0,0,0,0.7)' }} />
    </div>
  );
}

/** Mark alone, top right of the safe area: watermark of the scenes whose header is not a `CharacterHeader`. */
export function CornerMark({ opacity = 1 }: { opacity?: number }) {
  return <Img src={staticFile(SOCIAL_MARK_ASSET)} style={{ position: 'absolute', top: SAFE.top + 34, right: SAFE.side, width: CORNER_MARK_SIZE, height: CORNER_MARK_SIZE, objectFit: 'contain', opacity }} />;
}
/** Width a header next to it must leave free (mark + gap). */
export const CORNER_MARK_SIZE = 88;
export const CORNER_MARK_SPACE = CORNER_MARK_SIZE + 24;
