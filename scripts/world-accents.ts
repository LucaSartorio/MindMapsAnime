/**
 * Genera `src/lib/worldAccents.generated.ts`: per ogni mondo registrato, le varianti accessibili del suo
 * `theme.primary` nei due temi (testo, UI, riempimento, testo sopra il riempimento). Vedi `src/lib/accentContrast.ts`.
 *
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/world-accents.ts           # controllo: exit 1 se non allineato
 *   npx tsx --tsconfig scripts/tsconfig.json scripts/world-accents.ts --write   # rigenera il file
 *
 * `npm run validate:data` (e quindi la build) fallisce se il file non corrisponde ad `AnimeWorld.theme`:
 * dopo aver cambiato o aggiunto un `theme.primary`, rigenerare e committare il file.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { animeWorlds } from '../src/data/worlds';
import { deriveWorldAccent } from '../src/lib/accentContrast';

const OUT = fileURLToPath(new URL('../src/lib/worldAccents.generated.ts', import.meta.url));

export function renderWorldAccents(): string {
  const rows = animeWorlds.map((w) => `  ${JSON.stringify(w.slug)}: ${JSON.stringify(deriveWorldAccent(w.theme.primary))},`);
  return [
    '// GENERATO da scripts/world-accents.ts a partire da AnimeWorld.theme.primary: NON modificare a mano.',
    '// Rigenera: npx tsx --tsconfig scripts/tsconfig.json scripts/world-accents.ts --write',
    "import type { WorldAccent } from './accentContrast';",
    '',
    'export const WORLD_ACCENTS: Readonly<Record<string, WorldAccent>> = {',
    ...rows,
    '};',
    '',
  ].join('\n');
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  const next = renderWorldAccents();
  if (process.argv.includes('--write')) {
    writeFileSync(OUT, next);
    console.log(`world-accents: scritti ${animeWorlds.length} mondi in src/lib/worldAccents.generated.ts`);
  } else {
    let current = '';
    try {
      current = readFileSync(OUT, 'utf8');
    } catch {
      /* file assente: non allineato */
    }
    if (current !== next) {
      console.error('world-accents: src/lib/worldAccents.generated.ts non è allineato. Rigenera con --write.');
      process.exit(1);
    }
    console.log(`world-accents: OK (${animeWorlds.length} mondi)`);
  }
}
