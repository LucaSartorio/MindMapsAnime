/**
 * Largest font size (≤ max) at which `text` fits `maxLines` lines of `maxWidth` px,
 * from an average glyph width (deterministic, no DOM measuring).
 */
export function fitFontSize(text: string, opts: { maxWidth: number; maxLines: number; max: number; min: number; glyph?: number }): number {
  const glyph = opts.glyph ?? 0.56;
  const longestWord = Math.max(...text.split(/\s+/).map((w) => w.length), 1);
  const byLines = (opts.maxWidth * opts.maxLines) / (glyph * Math.max(text.length, 1) * 1.08);
  const byWord = opts.maxWidth / (glyph * longestWord);
  return Math.round(Math.max(opts.min, Math.min(opts.max, byLines, byWord)));
}
