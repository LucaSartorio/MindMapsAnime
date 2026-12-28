import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { inflateSync } from 'node:zlib';
import { SUBTITLE_STYLE } from './style';

/** Real widths of the subtitle font, read from the same WOFF files libass draws with. */
export type FontMetrics = {
  /** Width in px of a text at `size`; throws on a character no file has. */
  width(text: string, size: number): number;
  has(char: string): boolean;
  /** libass sizes a font by its Windows ascent + descent, not by the em square: em px → ASS Fontsize. */
  assSize(size: number): number;
};

type Face = { unitsPerEm: number; winHeight: number; advance: (glyph: number) => number; glyph: (code: number) => number };

function readFace(file: string): Face {
  const woff = readFileSync(file);
  if (woff.toString('latin1', 0, 4) !== 'wOFF') throw new Error(`${path.basename(file)} is not a WOFF font`);
  const table = (tag: string): Buffer => {
    for (let i = 0; i < woff.readUInt16BE(12); i++) {
      const at = 44 + i * 20;
      if (woff.toString('latin1', at, at + 4) !== tag) continue;
      const [offset, packed, length] = [4, 8, 12].map((d) => woff.readUInt32BE(at + d));
      const data = woff.subarray(offset, offset + packed);
      return packed < length ? inflateSync(data) : data;
    }
    throw new Error(`${path.basename(file)} has no ${tag} table`);
  };
  const hmtx = table('hmtx');
  const metrics = table('hhea').readUInt16BE(34);
  const os2 = table('OS/2');
  const cmap = table('cmap');
  let sub = -1;
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const offset = cmap.readUInt32BE(4 + i * 8 + 4);
    if (cmap.readUInt16BE(offset) === 4) sub = offset;
  }
  if (sub < 0) throw new Error(`${path.basename(file)} has no BMP character map`);
  const segX2 = cmap.readUInt16BE(sub + 6);
  const ends = sub + 14;
  const glyph = (code: number): number => {
    if (code > 0xffff) return 0;
    for (let i = 0; i < segX2; i += 2) {
      if (cmap.readUInt16BE(ends + i) < code) continue;
      const start = cmap.readUInt16BE(ends + 2 + segX2 + i);
      if (start > code) return 0;
      const delta = cmap.readUInt16BE(ends + 2 + segX2 * 2 + i);
      const rangeAt = ends + 2 + segX2 * 3 + i;
      const range = cmap.readUInt16BE(rangeAt);
      if (!range) return (code + delta) & 0xffff;
      const g = cmap.readUInt16BE(rangeAt + range + (code - start) * 2);
      return g ? (g + delta) & 0xffff : 0;
    }
    return 0;
  };
  return {
    unitsPerEm: table('head').readUInt16BE(18),
    winHeight: os2.readUInt16BE(74) + os2.readUInt16BE(76),
    advance: (g) => hmtx.readUInt16BE(Math.min(g, metrics - 1) * 4),
    glyph,
  };
}

/** Folder of the font files inside node_modules. */
export function fontFiles(): string[] {
  const root = path.dirname(createRequire(import.meta.url).resolve('@fontsource/inter/package.json'));
  return SUBTITLE_STYLE.font.files.map((f) => path.join(root, 'files', f));
}

let cached: FontMetrics | null = null;
export function subtitleFont(): FontMetrics {
  if (cached) return cached;
  const faces = fontFiles().map(readFace);
  const find = (char: string) => {
    const code = char.codePointAt(0)!;
    for (const face of faces) {
      const g = face.glyph(code);
      if (g) return { face, g };
    }
    return null;
  };
  cached = {
    has: (char) => find(char) !== null,
    width: (text, size) =>
      [...text].reduce((sum, char) => {
        const hit = find(char);
        if (!hit) throw new Error(`the subtitle font has no "${char}" (U+${char.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')})`);
        return sum + (hit.face.advance(hit.g) * size) / hit.face.unitsPerEm;
      }, 0),
    assSize: (size) => (size * faces[0].winHeight) / faces[0].unitsPerEm,
  };
  return cached;
}
