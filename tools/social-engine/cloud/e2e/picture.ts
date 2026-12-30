import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

/**
 * A picture for the tests of the image post: plain bands of colour in the size asked for. It stands in for the one the
 * agent will draw, and it looks like what it is. The same size always gives the same file.
 */
export function drawFixture(file: string, width: number, height: number): void {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8); // 8 bits, RGB
  const bands = [[11, 18, 32], [34, 211, 238], [250, 204, 21], [148, 163, 184]];
  const row = width * 3 + 1;
  const pixels = Buffer.alloc(row * height);
  for (let y = 0; y < height; y++) {
    const colour = Buffer.from(bands[Math.floor((y * bands.length * 3) / height) % bands.length]);
    pixels.fill(colour, y * row + 1, (y + 1) * row);
    pixels[y * row] = 0;
  }
  writeFileSync(file, Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', header), chunk('IDAT', deflateSync(pixels, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}
