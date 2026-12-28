import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { FruitLook, Localizable, TimelineEvent, WorldDataset } from '../../src/types';
import { autoAbility, autoArc, autoEmblem, autoPlace, type AutoInfo } from './auto';
import { backdrop, pickTint } from './backdrop';
import { ability, crest, emblem, parseSketches, place, type Ctx, type Sketch, type Sketches } from './compose';
import { G, resetIds } from './draw';
import { person } from './glyphs';
import { parseLooks, type Look } from './looks';
import { journey, moment, type Backdrop } from './moments';
import { portrait } from './portrait';

/**
 * Disegni di un mondo: unisce il dataset ai dati delle immagini (`src/data/<mondo>/looks.ts` e `art.ts`, più
 * `fruitLooks.ts` dove esiste) e restituisce un SVG autonomo per ogni entità.
 *
 * Un'entità senza riga dedicata riceve un disegno neutro (`auto.ts`), mai un errore: `drawn()` dice quali l'hanno.
 * Una riga per un id che non esiste nel dataset è invece un errore (refuso) e ferma il build. Eventi e percorsi non
 * hanno righe: li compone `moments.ts` da luoghi, partecipanti e tecniche del dataset.
 */
export type ArtKind = 'character' | 'jutsu' | 'clan' | 'location' | 'arc' | 'nation' | 'event' | 'route';
export const ART_KINDS: readonly ArtKind[] = ['character', 'jutsu', 'clan', 'location', 'arc', 'nation', 'event', 'route'];

interface ArtFile { prefixes: Partial<Record<ArtKind, string>>; abilities?: string; emblems?: string; places?: string; arcs?: string; nations?: string }
interface Entity { id: string; name: string; localizedName?: unknown; type?: string }

const DATA = join(dirname(fileURLToPath(import.meta.url)), '../../src/data');
const load = async <T,>(slug: string, file: string): Promise<T | undefined> => {
  const path = join(DATA, slug, `${file}.ts`);
  return existsSync(path) ? ((await import(pathToFileURL(path).href)) as T) : undefined;
};

export function artEntities(dataset: WorldDataset, kind: ArtKind): Entity[] {
  const list = { character: dataset.characters, jutsu: dataset.jutsu ?? [], clan: dataset.factions, location: dataset.locations, arc: dataset.arcs, nation: dataset.nations, event: dataset.events, route: dataset.routes }[kind];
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
  const sketches = { jutsu: lines(art?.abilities, 'jutsu'), clan: lines(art?.emblems, 'clan'), location: lines(art?.places, 'location'), arc: lines(art?.arcs, 'arc'), nation: lines(art?.nations, 'nation') };
  const ctx: Ctx = { world: slug, prefix, looks, fruits };

  const known = Object.fromEntries(ART_KINDS.map((k) => [k, new Map(artEntities(dataset, k).map((e) => [e.id, e]))])) as Record<ArtKind, Map<string, Entity>>;
  const strangers = (kind: ArtKind, ids: Iterable<string>) => [...ids].filter((id) => !known[kind].has(id));
  const wrong = [...strangers('character', looks.keys()), ...strangers('jutsu', Object.keys(fruits ?? {})), ...(['jutsu', 'clan', 'location', 'arc', 'nation'] as const).flatMap((k) => strangers(k, sketches[k].keys()))];
  if (wrong.length) throw new Error(`entity-art: ${slug}: disegni per id inesistenti: ${wrong.join(', ')}`);

  const info = (kind: ArtKind, id: string): AutoInfo => {
    const e = known[kind].get(id);
    if (!e) throw new Error(`entity-art: ${slug}: ${kind} inesistente "${id}"`);
    const n = e.localizedName as { en?: string } | string | undefined;
    return { id, name: (typeof n === 'string' ? n : n?.en) ?? e.name ?? id, type: e.type ?? '' };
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
  const arcs = new Map(dataset.arcs.map((a) => [a.id, a]));
  const at = (id: string): Backdrop => ({ id, sketch: sketches.location.get(id) ?? autoPlace(info('location', id)) });
  const inArc = (id: string): Backdrop => ({ id, sketch: sketches.arc.get(id) ?? autoArc(info('arc', id)) });
  const cast = (ids: readonly string[] = []) => [...new Set(ids)].filter((c) => looks.has(c));
  const words = (v: Localizable | undefined) => (typeof v === 'string' ? v : v ? `${v.it} ${v.en}` : '').toLowerCase();
  /** Tecniche con disegno e utilizzatori, dal nome più lungo: servono a riconoscere quella citata in un evento. */
  const powers = (dataset.jutsu ?? []).filter((j) => sketches.jutsu.get(j.id)?.items.length)
    .flatMap((j) => { const n = j.localizedName; return [j.name, ...(typeof n === 'string' ? [n] : n ? [n.it, n.en] : [])].filter((x): x is string => Boolean(x && x.length > 5)).map((x) => ({ j, name: x.toLowerCase() })); })
    .sort((a, b) => b.name.length - a.name.length);
  const powerIn = (e: TimelineEvent) => {
    const text = `${words(e.title)} ${words(e.description)}`, who = new Set(e.characterIds);
    const hit = powers.find(({ j, name }) => text.includes(name) && dataset.characters.some((c) => who.has(c.id) && c.jutsuIds?.includes(j.id)));
    if (!hit && !cast(e.characterIds).length) {
      const crestOfGroup = [...(e.factionIds ?? []), ...(e.clanIds ?? [])].map((f) => sketches.clan.get(f)?.items.find((t) => !t.startsWith('who/'))).find(Boolean);
      if (crestOfGroup) return [crestOfGroup];
      if (e.tags?.includes('guerra')) return ['swords_field*1.5'];
      if (e.tags?.includes('fondazione')) return ['scroll*1.3'];
    }
    return hit && sketches.jutsu.get(hit.j.id)?.items.filter((t) => !t.startsWith('who/') && !t.startsWith('person')).slice(0, 1);
  };
  /** Eventi tristi riconosciuti da id e titolo quando manca il tag; non le morti finte né i nomi come «Foresta della Morte». */
  const GRIEF = /(?<!-fake|-faked|-of)-(death(?!-paint)|massacre|tragedy|sacrifice|funeral|murder|killed|dies|devoured|destruction)\b/;
  const GRIEF_TITLE = /'s (death|sacrifice)\b|\b(execution|death) of\b|\bsacrifices (him|her)self\b/i;
  /** Luogo dell'evento; senza luogo, la scena del suo arco o della sua nazione. */
  const event = (id: string) => {
    const e = dataset.events.find((x) => x.id === id) as TimelineEvent;
    const locId = [e.locationId, ...(e.locationIds ?? [])].find((l) => l && known.location.has(l));
    const nation = e.nationIds?.find((n) => sketches.nation.has(n));
    const place = locId ? at(locId) : e.arcId && arcs.has(e.arcId) ? inArc(e.arcId) : nation ? { id: nation, sketch: sketches.nation.get(nation) as Sketch } : { id, sketch: { fx: 'forest/night', items: [], symbolic: false } };
    const sides = e.battle?.sides.slice(0, 2).map(cast), tags = e.tags ?? [];
    return moment(id, {
      place, cast: cast(e.characterIds), power: powerIn(e), mourning: tags.includes('lutto') || (!e.battle && (tags.includes('morte') || GRIEF.test(id) || GRIEF_TITLE.test(typeof e.title === 'string' ? e.title : e.title.en ?? ''))),
      sides: sides?.length === 2 && sides.every((x) => x.length) ? [sides[0], sides[1]] : undefined,
    }, ctx);
  };
  /** Prima, ultima e la tappa di mezzo più lontana dalle altre due nell'elenco. */
  const route = (id: string) => {
    const w = dataset.routes.find((x) => x.id === id) as WorldDataset['routes'][number];
    const all = [...new Set([...w.steps].sort((a, b) => a.order - b.order).map((x) => x.locationId))].filter((l) => known.location.has(l));
    const stops = all.length > 3 ? [all[0], all[Math.floor(all.length / 2)], all[all.length - 1]] : all;
    const people = cast([...w.protagonistCharacterIds, ...(w.primaryCharacterIds ?? [])]);
    return journey(id, { stops: stops.map(at), travellers: people.length ? people : cast(w.relatedCharacterIds).slice(0, 2), color: w.color }, ctx);
  };
  const DRAW: Record<Exclude<ArtKind, 'character' | 'event' | 'route'>, [(id: string, s: Sketch, c: Ctx) => string, (i: AutoInfo) => Sketch]> = {
    jutsu: [ability, autoAbility], clan: [emblem, autoEmblem], location: [place, autoPlace], arc: [place, autoArc], nation: [place, (i) => autoPlace({ ...i, type: 'nation' })],
  };
  return {
    render(kind, id) {
      const i = info(kind, id);
      if (kind === 'character') { const look = looks.get(id); return look ? portrait({ world: slug, id, look, crest: () => crestOf(id) }) : silhouette(id); }
      if (kind === 'event') return event(id);
      if (kind === 'route') return route(id);
      const [draw, auto] = DRAW[kind];
      return draw(id, sketches[kind].get(id) ?? auto(i), ctx);
    },
    // Eventi e percorsi sono composti dai dati: contano come disegnati se c'è qualcuno o il luogo ha la sua riga.
    drawn: (kind, id) => (kind === 'event' || kind === 'route' ? true : kind === 'character' ? looks.has(id) : sketches[kind].has(id) || (kind === 'jutsu' && Boolean(fruits?.[id]))),
    symbolic: (kind, id) => (kind === 'event' || kind === 'route' ? false : kind === 'character' ? Boolean(looks.get(id)?.unsure) : Boolean(sketches[kind].get(id)?.symbolic)),
  };
}

/** Copertine dei mondi in arrivo (`src/data/comingSoonArt.ts`): `[slug, svg]`. */
export async function loadCovers(): Promise<[string, () => string][]> {
  const { heroes, covers } = await import('../../src/data/comingSoonArt');
  return [...parseSketches(covers, '')].map(([slug, sketch]) => [slug, () => place(slug, sketch, { world: slug, prefix: '', looks: parseLooks(heroes[slug] ?? '', '') })]);
}
