import { AbsoluteFill } from 'remotion';
import { COLORS } from '../lib/theme';

/** Brand backdrop: navy ink, faint atlas grid, a low gold glow (V15 mood). */
export function Backdrop() {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.ink950 }}>
      <AbsoluteFill
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '54px 54px',
        }}
      />
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 80% 45% at 50% 100%, ${COLORS.brand}26, transparent 70%)` }} />
    </AbsoluteFill>
  );
}
