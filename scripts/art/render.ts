import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { FruitLook, WorldDataset } from '../../src/types';
import { autoAbility, autoArc, autoEmblem, autoPlace, type AutoInfo } from './auto';
import { backdrop, pickTint } from './backdrop';
import { ability, crest, emblem, parseSketches, place, type Ctx, type Sketch, type Sketches } from './compose';
import { G, resetIds } from './draw';
import { person } from './glyphs';
import { parseLooks, type Look } from './looks';
import { portrait } from './portrait';

/**
 * Disegni di un mondo: unisce il dataset ai dati delle immagini (`src/data/<mondo>/looks.ts` e `art.ts`, più
 * `fruitLooks.ts` dove esiste) e restituisce un SVG autonomo per ogni entità.
 *
 * Un'entità senza riga dedicata riceve un disegno neutro (`auto.ts`), mai un errore: `drawn()` dice quali l'hanno.
 * Una riga per un id che non esiste nel dataset è invece un errore (refuso) e ferma il build.
 */
export type ArtKind = 'character' | 'jutsu' | 'clan' | 'location' | 'arc';
export const ART_KINDS: readonly ArtKind[] = ['character', 'jutsu', 'clan', 'location', 'arc'];

interface ArtFile { prefixes: Record<ArtKind, string>; abilities?: string; emblems?: string; places?: string; arcs?: string }
interface Entity { id: string; name: string; localizedName?: unknown; type?: string }

const DATA = join(dirname(fileURLToPath(import.meta.url)), '../../src/data');
const load = async <T,>(slug: string, file: string): Promise<T | undefined> => {
  const path = join(DATA, slug, `${file}.ts`);
  return existsSync(path) ? ((await import(pathToFileURL(path).href)) as T) : undefined;
};

export function artEntities(dataset: WorldDataset, kind: ArtKind): Entity[] {
  const list = { character: dataset.characters, jutsu: dataset.jutsu ?? [], clan: dataset.factions, location: dataset.locations, arc: dataset.arcs }[kind];
  return list as unknown as Entity[];
}

export interface WorldArt {
  render: (kind: ArtKind, id: string) => string;
  /** `true` se l'entità ha una riga dedicata, non il disegno neutro. */
  drawn: (kind: ArtKind, id: string) => boolean;
  /** Resa simbolica dichiarata (`?` nei dati): l'opera non mostra un aspetto preciso. */
  symbolic: (kind: ArtKind, id: string) => boolean;
}

export async function loadWorldArt(slug: string, dataset: WorldDataset): Promise<WorldArt> {
  const art = await load<ArtFile>(slug, 'art');
  const looksText = (await load<{ default: string }>(slug, 'looks'))?.default ?? '';
  const fruitFile = await load<Record<string, Record<string, FruitLook>>>(slug, 'fruitLooks');
  const fruits = fruitFile ? Object.values(fruitFile)[0] : undefined;
  const prefix = art?.prefixes.character ?? 'char-';
  const looks: Map<string, Look> = parseLooks(looksText, prefix);
  const lines = (text: string | undefined, kind: ArtKind): Sketches => parseSketches(text ?? '', art?.prefixes[kind] ?? '');
  const sketches = { jutsu: lines(art?.abilities, 'jutsu'), clan: lines(art?.emblems, 'clan'), location: lines(art?.places, 'location'), arc: lines(art?.arcs, 'arc') };
  const ctx: Ctx = { world: slug, prefix, looks, fruits };

  const known = Object.fromEntries(ART_KINDS.map((k) => [k, new Map(artEntities(dataset, k).map((e) => [e.id, e]))])) as Record<ArtKind, Map<string, Entity>>;
  const strangers = (kind: ArtKind, ids: Iterable<string>) => [...ids].filter((id) => !known[kind].has(id));
  const wrong = [...strangers('character', looks.keys()), ...strangers('jutsu', Object.keys(fruits ?? {})), ...(['jutsu', 'clan', 'location', 'arc'] as const).flatMap((k) => strangers(k, sketches[k].keys()))];
  if (wrong.length) throw new Error(`entity-art: ${slug}: disegni per id inesistenti: ${wrong.join(', ')}`);

  const info = (kind: ArtKind, id: string): AutoInfo => {
    const e = known[kind].get(id);
    if (!e) throw new Error(`entity-art: ${slug}: ${kind} inesistente "${id}"`);
    const n = e.localizedName as { en?: string } | string | undefined;
    return { id, name: (typeof n === 'string' ? n : n?.en) ?? e.name, type: e.type ?? '' };
  };
  /** Stemma del primo gruppo con un segno proprio: prima le fazioni, poi i clan. */
  const crestOf = (id: string) => {
    const c = known.character.get(id) as { factionIds?: string[]; clanIds?: string[] } | undefined;
    for (const f of [...(c?.factionIds ?? []), ...(c?.clanIds ?? [])]) { const s = sketches.clan.get(f), art = s ? crest(f, s, ctx) : ''; if (art) return art; }
    return '';
  };
  const silhouette = (id: string) => {
    resetIds();
    const tint = pickTint(slug, id, []);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">${backdrop(slug, tint, id)}${G('translate(200 292) scale(1.7)', person('#3a3f52'))}</svg>`;
  };
  const DRAW: Record<Exclude<ArtKind, 'character'>, [(id: string, s: Sketch, c: Ctx) => string, (i: AutoInfo) => Sketch]> = {
    jutsu: [ability, autoAbility], clan: [emblem, autoEmblem], location: [place, autoPlace], arc: [place, autoArc],
  };
  return {
    render(kind, id) {
      const i = info(kind, id);
      if (kind === 'character') { const look = looks.get(id); return look ? portrait({ world: slug, id, look, crest: () => crestOf(id) }) : silhouette(id); }
      const [draw, auto] = DRAW[kind];
      return draw(id, sketches[kind].get(id) ?? auto(i), ctx);
    },
    drawn: (kind, id) => (kind === 'character' ? looks.has(id) : sketches[kind].has(id) || (kind === 'jutsu' && Boolean(fruits?.[id]))),
    symbolic: (kind, id) => (kind === 'character' ? Boolean(looks.get(id)?.unsure) : Boolean(sketches[kind].get(id)?.symbolic)),
  };
}
