/**
 * Dimensioni intrinseche dei loghi dei mondi (PERF: "unsized images").
 *
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/world-logo-sizes.ts           # riscrive il file generato
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/world-logo-sizes.ts --check   # exit 1 se non aggiornato
 *
 * Legge l'intestazione di ogni `src/assets/worlds/logos/<slug>.<ext>` e scrive
 * `src/assets/worlds/logos/sizes.generated.ts` ({ slug: [width, height] }). `WorldCard` li dichiara su `<img>`
 * (width/height) senza cambiare il layout (il CSS resta `h-auto w-auto max-*`). File GENERATO: non modificarlo a mano.
 * Nessun elenco per mondo: aggiungere un logo = rilanciare lo script.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname, basename } from 'node:path';
import { imageSize } from './image-size';

const DIR = join(import.meta.dirname, '..', 'src', 'assets', 'worlds', 'logos');
const OUT = join(DIR, 'sizes.generated.ts');
const EXT = new Set(['.png', '.webp', '.jpg', '.jpeg', '.svg']);

const rows: string[] = [];
for (const file of readdirSync(DIR).sort()) {
  if (!EXT.has(extname(file))) continue;
  const size = imageSize(readFileSync(join(DIR, file)));
  if (!size) {
    console.error(`logo-sizes: dimensioni non leggibili: ${file}`);
    process.exit(1);
  }
  rows.push(`  ${JSON.stringify(basename(file, extname(file)))}: [${size.width}, ${size.height}],`);
}
const content =
  `// GENERATO da scripts/world-logo-sizes.ts: non modificare a mano.\n` +
  `/** Dimensioni intrinseche [larghezza, altezza] dei loghi dei mondi, per slug. */\n` +
  `export const WORLD_LOGO_SIZES: Record<string, readonly [number, number]> = {\n${rows.join('\n')}\n};\n`;

if (process.argv.includes('--check')) {
  if (!existsSync(OUT) || readFileSync(OUT, 'utf8') !== content) {
    console.error('logo-sizes: sizes.generated.ts non aggiornato: esegui scripts/world-logo-sizes.ts');
    process.exit(1);
  }
  console.log(`logo-sizes: ok (${rows.length} loghi)`);
} else {
  writeFileSync(OUT, content);
  console.log(`logo-sizes: scritto ${rows.length} loghi`);
}
