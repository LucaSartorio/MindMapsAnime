/**
 * "Sorprendimi" (M7-B): scelta casuale di una pagina fra i candidati dell'indice di ricerca. Modulo lazy (si carica al
 * clic, mai nel bundle iniziale) e PURO: il caso (`rng`) e il filtro anti-spoiler sono parametri, quindi è testabile.
 *
 * Candidati = voci con `eligible` (tipo mondo/personaggio/luogo/abilità E pagina `isIndexable` nella lingua, deciso al
 * build). Il tipo si sceglie PRIMA (uniforme fra quelli con candidati) così i mondi, pochi, non spariscono tra migliaia
 * di personaggi.
 */
import type { WorldDataset } from '@/types';
import { SURPRISE_KINDS, type PreparedIndex } from '@/lib/searchIndex';
import { locationAppearedBy } from '@/lib/storyMoment';
import { entityIdFromSlug } from '@/seo/slug';

export interface SurpriseOptions {
  /** `Math.random` di default; nei test una sequenza fissa. */
  rng?: () => number;
  /** Esclude la pagina corrente (nuova proposta). */
  excludeHref?: string;
  /** Filtro anti-spoiler (vedi `momentFilter`). */
  allow?: (entry: PreparedIndex['entries'][number], worldId: string) => boolean;
}

export function pickSurprise(index: PreparedIndex, opts: SurpriseOptions = {}): { href: string; name: string } | null {
  const rng = opts.rng ?? Math.random;
  const byKind = new Map<string, PreparedIndex['entries']>();
  for (const e of index.entries) {
    if (!e.eligible || e.href === opts.excludeHref) continue;
    if (opts.allow && !opts.allow(e, index.worlds[e.worldIdx].id)) continue;
    const list = byKind.get(e.kind);
    if (list) list.push(e);
    else byKind.set(e.kind, [e]);
  }
  const kinds = SURPRISE_KINDS.filter((k) => byKind.has(k));
  if (kinds.length === 0) return null;
  const list = byKind.get(kinds[Math.min(kinds.length - 1, Math.floor(rng() * kinds.length))])!;
  const e = list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  return { href: e.href, name: e.name };
}

/**
 * Filtro anti-spoiler del "momento della storia" (`filters.untilArcId`) per il mondo di `dataset` (il dataset in
 * memoria, qualunque sia la pagina corrente). Le voci di altri mondi passano sempre. Dentro quel mondo, con un momento attivo:
 *  - luoghi: `locationAppearedBy` (regola di mappa e timeline);
 *  - personaggi: solo se il primo arco in cui compaiono è ≤ momento (senza `arcIds` → NON proposti: nessun dato = nessuna garanzia);
 *  - abilità: solo se almeno un utilizzatore (`characterIds`) rispetta la regola dei personaggi (senza utilizzatori → non proposte);
 *  - il mondo stesso passa.
 * Momento non attivo: nessun filtro. Momento attivo ma il suo mondo non è in memoria (es. dalla home dopo averlo
 * impostato sulla mappa) o l'arco non è di `dataset`: non si sa a quale mondo appartenga, quindi si propongono SOLO
 * mondi (mai uno spoiler).
 */
const worldsOnly: NonNullable<SurpriseOptions['allow']> = (e) => e.kind === 'world';

export function momentFilter(dataset: WorldDataset | null | undefined, untilArcId: string | null | undefined): SurpriseOptions['allow'] | undefined {
  if (!untilArcId) return undefined;
  if (!dataset) return worldsOnly;
  const rank = new Map([...dataset.arcs].sort((a, b) => a.order - b.order).map((a, i) => [a.id, i]));
  const limit = rank.get(untilArcId);
  if (limit === undefined) return worldsOnly;
  const charOk = (arcIds: string[] | undefined) => {
    const first = Math.min(...(arcIds ?? []).map((a) => rank.get(a) ?? Infinity));
    return Number.isFinite(first) && first <= limit;
  };
  return (e, worldId) => {
    if (worldId !== dataset.world.id || e.kind === 'world') return true;
    if (e.kind === 'location') {
      const id = entityIdFromSlug(dataset, 'locations', e.slug);
      const loc = id ? dataset.locations.find((l) => l.id === id) : undefined;
      return !!loc && locationAppearedBy(dataset, loc, untilArcId);
    }
    if (e.kind === 'character') {
      const id = entityIdFromSlug(dataset, 'characters', e.slug);
      const c = id ? dataset.characters.find((x) => x.id === id) : undefined;
      return !!c && charOk(c.arcIds);
    }
    if (e.kind === 'jutsu') {
      const id = entityIdFromSlug(dataset, 'abilities', e.slug);
      const j = id ? (dataset.jutsu ?? []).find((x) => x.id === id) : undefined;
      return !!j && (j.characterIds ?? []).some((cid) => charOk(dataset.characters.find((x) => x.id === cid)?.arcIds));
    }
    return true;
  };
}
