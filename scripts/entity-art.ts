/**
 * Scrive gli SVG delle entità (personaggi, tecniche, clan, luoghi, archi, nazioni, eventi, percorsi) di ogni mondo con dataset,
 * `<out>/<mondo>/<entityId>.svg`, e le copertine dei mondi in arrivo, `<out>/worlds/<mondo>.svg`. Lo lancia `scripts/vite/entityArtPlugin.ts` al build e nel dev server; stampa su
 * stdout `{ version, files }`, dove `version` è l'hash di tutti i contenuti (entra nell'URL, cache immutabile).
 *
 *   tsx --tsconfig scripts/tsconfig.json scripts/entity-art.ts --out <cartella>   # genera
 *   tsx --tsconfig scripts/tsconfig.json scripts/entity-art.ts --report           # disegni dedicati / neutri / simbolici
 */
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { animeWorlds } from '../src/data/worlds';
import { hasWorldDataset, loadWorldDataset } from '../src/data/registry';
import { ART_KINDS, artEntities, loadCovers, loadWorldArt } from './art/render';

const SAFE_ID = /^[a-z0-9][a-z0-9._-]*$/i;

async function main() {
  const report = process.argv.includes('--report');
  const at = process.argv.indexOf('--out');
  const out = at > 0 ? process.argv[at + 1] : undefined;
  if (!out && !report) throw new Error('entity-art: missing --out <dir> (or --report)');
  const hash = createHash('sha256');
  let files = 0;
  const errors: string[] = []; // tutti insieme, così un refuso per volta non costa un build per volta
  for (const { slug } of animeWorlds.filter((w) => hasWorldDataset(w.slug))) {
    const dataset = await loadWorldDataset(slug);
    if (!dataset) throw new Error(`entity-art: dataset ${slug} not found`);
    const art = await loadWorldArt(slug, dataset);
    const seen = new Set<string>();
    if (out) mkdirSync(join(out, slug), { recursive: true });
    for (const kind of ART_KINDS) {
      const ids = artEntities(dataset, kind).map((e) => e.id);
      if (report) {
        const neutral = ids.filter((id) => !art.drawn(kind, id)), symbolic = ids.filter((id) => art.symbolic(kind, id));
        console.log(`${slug.padEnd(20)}${kind.padEnd(11)}${String(ids.length).padStart(5)}  neutral ${neutral.length}  symbolic ${symbolic.length}${neutral.length ? `  → ${neutral.join(' ')}` : ''}`);
      }
      if (!out) continue;
      for (const id of ids) {
        if (!SAFE_ID.test(id)) throw new Error(`entity-art: ${slug}: id "${id}" is not a safe file name`);
        if (seen.has(id)) throw new Error(`entity-art: ${slug}: id "${id}" used by two entities`);
        seen.add(id);
        let svg = '';
        try { svg = art.render(kind, id); } catch (err) { errors.push(err instanceof Error ? err.message : String(err)); continue; }
        hash.update(`${slug}/${id}\0${svg}\0`);
        writeFileSync(join(out, slug, `${id}.svg`), svg);
        files += 1;
      }
    }
  }
  // Ogni mondo in arrivo ha la sua copertina, e nessuna copertina resta per un mondo già disponibile o inesistente.
  const planned = animeWorlds.filter((w) => w.status === 'coming_soon').map((w) => w.slug), covers = await loadCovers();
  const drawn = covers.map(([slug]) => slug);
  for (const slug of planned) if (!drawn.includes(slug)) errors.push(`entity-art: comingSoonArt.ts: missing cover for "${slug}"`);
  for (const slug of drawn) if (!planned.includes(slug)) errors.push(`entity-art: comingSoonArt.ts: "${slug}" is not a coming_soon world`);
  if (report) console.log(`covers  ${covers.length}/${planned.length}`);
  if (out) {
    mkdirSync(join(out, 'worlds'), { recursive: true });
    for (const [slug, draw] of covers) {
      let svg = '';
      try { svg = draw(); } catch (err) { errors.push(err instanceof Error ? err.message : String(err)); continue; }
      hash.update(`worlds/${slug}\0${svg}\0`);
      writeFileSync(join(out, 'worlds', `${slug}.svg`), svg);
      files += 1;
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  if (out) process.stdout.write(`${JSON.stringify({ version: hash.digest('hex').slice(0, 10), files })}\n`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
