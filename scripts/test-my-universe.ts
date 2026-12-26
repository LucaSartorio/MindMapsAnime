/**
 * Test di My Universe (M7-B): `npx tsx --tsconfig scripts/tsconfig.json scripts/test-my-universe.ts`.
 * Import del backup (input non fidato), cronologia, preferiti, "Sorprendimi". Nessuna rete, nessun DOM, nessun dataset.
 */
import assert from 'node:assert/strict';
import { animeWorlds } from '../src/data/worlds';
import { worldPath } from '../src/seo/paths';
import {
  BACKUP_MAX_BYTES,
  buildBackup,
  buildLookup,
  mergeData,
  parseBackup,
  type Known,
} from '../src/lib/myUniverse';
import { FAV_MAX, HISTORY_MAX, emptyData, pushHistory, setHistoryEnabled, toggleFav, type HistoryItem } from '../src/lib/myUniverseCore';
import { sanitizeData } from '../src/lib/myUniverseSanitize';
import { INDEX_KINDS, prepareIndex, type SearchIndexFile } from '../src/lib/searchIndex';
import { momentFilter, pickSurprise } from '../src/lib/surprise';
import { locationAppearedBy } from '../src/lib/storyMoment';
import { entitySlug } from '../src/seo/slug';
import { loadWorldDatasetWithTranslations } from '../src/data/registry';

const W = animeWorlds[0];
const wid = W.id;
const base = worldPath('en', W);
const K = (k: (typeof INDEX_KINDS)[number]) => INDEX_KINDS.indexOf(k);
const file: SearchIndexFile = {
  v: 1,
  lang: 'en',
  worlds: [{ id: wid, title: 'W', term: 'T', base }],
  e: [
    [K('world'), 0, 'W', ''],
    [K('character'), 0, 'Alpha One', 'alpha-one'],
    [K('character'), 0, 'Beta Two', 'beta-two'],
    [K('location'), 0, 'Gamma Town', 'gamma-town'],
    [K('jutsu'), 0, 'Delta Move', 'delta-move'],
    [K('faction'), 0, 'Eps Clan', 'eps-clan'],
    [K('character'), 0, 'Hidden Thin', 'hidden-thin'],
  ],
  x: [6], // l'ultima voce (indice 6) non è indicizzabile
};
const index = prepareIndex(file);
const { known } = buildLookup(index);
const charKey = `${wid}/alpha-one`;
const histItem = (slug: string, kind: HistoryItem['kind'] = 'character', name = 'N'): HistoryItem => ({
  path: `${base}/${kind === 'ability' ? 'abilities' : kind + 's'}/${slug}`,
  kind,
  worldId: wid,
  slug,
  name,
});
const good = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    app: 'animapverse',
    schema: 'my-universe',
    version: 1,
    exportedAt: '2026-12-15T10:00:00.000Z',
    favourites: { worlds: [wid], characters: [charKey], locations: [], factions: [], abilities: [] },
    history: [histItem('alpha-one')],
    settings: { historyEnabled: true },
    ...over,
  });

// --- Backup valido: round-trip con buildBackup.
{
  const r = parseBackup(good(), known);
  assert.ok(r.ok);
  if (r.ok) {
    assert.deepEqual(r.data.favourites.worlds, [wid]);
    assert.deepEqual(r.data.favourites.characters, [charKey]);
    assert.equal(r.data.history.length, 1);
    assert.equal(r.skipped, 0);
    const again = parseBackup(JSON.stringify(buildBackup(r.data)), known);
    assert.ok(again.ok && again.imported === r.imported);
  }
}

// --- File non valido o troppo grande.
assert.deepEqual(parseBackup('{not json', known), { ok: false, error: 'malformed' });
assert.deepEqual(parseBackup('', known), { ok: false, error: 'malformed' });
assert.deepEqual(parseBackup(good(), known, BACKUP_MAX_BYTES + 1), { ok: false, error: 'tooLarge' }, 'dimensione dichiarata oltre il limite: rifiutato prima di fidarsi del testo');
assert.deepEqual(parseBackup(' '.repeat(BACKUP_MAX_BYTES + 1), known), { ok: false, error: 'tooLarge' });
for (const bad of ['[]', 'null', '"x"', '42']) assert.deepEqual(parseBackup(bad, known), { ok: false, error: 'schema' });

// --- Schema e versione esatti.
assert.deepEqual(parseBackup(good({ app: 'other' }), known), { ok: false, error: 'schema' });
assert.deepEqual(parseBackup(good({ schema: 'x' }), known), { ok: false, error: 'schema' });
assert.deepEqual(parseBackup(good({ version: 2 }), known), { ok: false, error: 'version' });
assert.deepEqual(parseBackup(good({ version: '1' }), known), { ok: false, error: 'version' });
assert.deepEqual(parseBackup(good({ exportedAt: 'ieri' }), known), { ok: false, error: 'schema' });
assert.deepEqual(parseBackup(good({ favourites: [] }), known), { ok: false, error: 'schema' });
assert.deepEqual(parseBackup(good({ history: {} }), known), { ok: false, error: 'schema' });

// --- HTML, id sconosciuti, tipi sbagliati: scartati e contati, mai resi.
{
  const r = parseBackup(
    good({
      favourites: {
        worlds: ['<img src=x onerror=alert(1)>', wid, 7, null, 'UPPER', 'nuovo-mondo'],
        characters: [`${wid}/<script>`, `${wid}/sconosciuto`, charKey, charKey, 'x/y/z', { a: 1 }, `${wid}/hidden-thin`],
        locations: 'non-un-array',
        factions: [`${wid}/eps-clan`],
        abilities: [`${wid}/delta-move`, `${wid}/alpha-one`],
      },
      history: [
        { ...histItem('alpha-one'), name: '<b>x</b>' },
        { ...histItem('beta-two'), path: 'https://evil.example/en/x/characters/beta-two' },
        { ...histItem('beta-two'), path: '//evil.example/en/x' },
        { ...histItem('beta-two'), path: `${base}/characters/beta-two?x=1` },
        { ...histItem('beta-two'), path: `${base}/characters/alpha-one` },
        { ...histItem('beta-two'), path: 'javascript:alert(1)' },
        { ...histItem('beta-two'), kind: 'arc' },
        { ...histItem('beta-two'), worldId: 'nope' },
        'stringa',
        histItem('beta-two'),
      ],
      settings: { historyEnabled: 'sì' },
    }),
    known,
  );
  assert.ok(r.ok);
  if (r.ok) {
    assert.deepEqual(r.data.favourites.worlds, [wid]);
    assert.deepEqual(r.data.favourites.characters, [charKey, `${wid}/hidden-thin`], 'una pagina esistente ma non indicizzabile resta un preferito valido');
    assert.deepEqual(r.data.favourites.locations, []);
    assert.deepEqual(r.data.favourites.factions, [`${wid}/eps-clan`]);
    assert.deepEqual(r.data.favourites.abilities, [`${wid}/delta-move`], 'abilità solo se è un jutsu conosciuto');
    // HTML nel nome: voce tenuta ma nome vuoto (inerte); gli altri percorsi scartati.
    assert.deepEqual(r.data.history.map((h) => h.slug), ['alpha-one', 'beta-two']);
    assert.equal(r.data.history[0].name, '');
    assert.equal(r.data.historyEnabled, true, 'impostazione non booleana ignorata');
    assert.ok(r.skipped >= 14);
    assert.ok(!JSON.stringify(r.data).includes('<'), 'nessun markup nei dati puliti');
  }
}

// --- Prototype pollution: `__proto__`/`constructor` ignorati, oggetti sempre nuovi.
{
  const evil = `{"app":"animapverse","schema":"my-universe","version":1,"exportedAt":"2026-12-15T10:00:00Z","__proto__":{"polluted":1},"constructor":{"prototype":{"polluted":2}},"favourites":{"__proto__":{"characters":["${charKey}"]},"worlds":[],"characters":[],"locations":[],"factions":[],"abilities":[]},"history":[],"settings":{"__proto__":{"historyEnabled":false}}}`;
  const r = parseBackup(evil, known);
  assert.ok(r.ok);
  assert.equal(({} as Record<string, unknown>).polluted, undefined);
  assert.equal((Object.prototype as Record<string, unknown>).polluted, undefined);
  if (r.ok) {
    assert.deepEqual(r.data.favourites.characters, []);
    assert.equal(r.data.historyEnabled, true);
    assert.equal(Object.getPrototypeOf(r.data), Object.prototype);
    assert.deepEqual(Object.keys(r.data).sort(), ['favourites', 'history', 'historyEnabled']);
  }
}

// --- Limiti: 500 preferiti per categoria, 30 di cronologia (con un `known` permissivo per generare molti id).
{
  const open: Known = { fav: () => true, history: () => true };
  const many = Array.from({ length: FAV_MAX + 50 }, (_, i) => `${wid}/c-${i}`);
  const hist = Array.from({ length: HISTORY_MAX + 10 }, (_, i) => histItem(`c-${i}`));
  const r = parseBackup(good({ favourites: { worlds: [], characters: many, locations: [], factions: [], abilities: [] }, history: hist }), open);
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.data.favourites.characters.length, FAV_MAX);
    assert.equal(r.data.history.length, HISTORY_MAX);
    assert.equal(r.skipped, 50 + 10);
  }
}

// --- Dati salvati corrotti: sanitizeData non lancia mai e ripristina il vuoto.
for (const junk of [null, undefined, 5, 'x', [], { favourites: 3, history: 'x', settings: 1 }]) {
  assert.deepEqual(sanitizeData(junk).data, emptyData());
}

// --- Cronologia: recente per primo, senza doppioni per URL, max 30, spegnerla la svuota.
{
  let d = emptyData();
  for (let i = 0; i < 40; i += 1) d = pushHistory(d, histItem(`c-${i}`));
  assert.equal(d.history.length, HISTORY_MAX);
  assert.equal(d.history[0].slug, 'c-39');
  d = pushHistory(d, histItem('c-20'));
  assert.equal(d.history[0].slug, 'c-20');
  assert.equal(d.history.filter((h) => h.slug === 'c-20').length, 1, 'doppione per URL rimosso, non duplicato');
  // Stessa pagina in un'altra lingua (slug permanenti): resta UNA voce, con il percorso più recente.
  const other = { ...histItem('c-20'), path: histItem('c-20').path.replace(/^\/en\//, '/it/') };
  d = pushHistory(d, other);
  assert.equal(d.history.filter((h) => h.slug === 'c-20').length, 1, 'cambio lingua: nessun doppione');
  assert.equal(d.history[0].path, other.path);
  assert.equal(d.history.length, HISTORY_MAX);
  const off = setHistoryEnabled(d, false);
  assert.deepEqual(off.history, []);
  assert.equal(pushHistory(off, histItem('x')), off, 'a cronologia spenta nulla viene registrato');
  assert.equal(setHistoryEnabled(off, true).history.length, 0);
}

// --- Preferiti: toggle, limite, unione con doppioni (l'esistente ha la precedenza, l'impostazione non cambia).
{
  let d = toggleFav(emptyData(), 'characters', charKey);
  assert.deepEqual(d.favourites.characters, [charKey]);
  d = toggleFav(d, 'characters', charKey);
  assert.deepEqual(d.favourites.characters, []);
  const a = toggleFav(toggleFav(emptyData(), 'worlds', wid), 'characters', charKey);
  const inc = emptyData();
  inc.favourites.characters = [`${wid}/beta-two`, charKey];
  inc.history = [histItem('beta-two')];
  inc.historyEnabled = false;
  const m = mergeData(a, inc);
  assert.deepEqual(m.data.favourites.characters, [charKey, `${wid}/beta-two`]);
  assert.equal(m.added, 2);
  assert.equal(m.data.historyEnabled, true);
  // La stessa pagina in un'altra lingua è la stessa voce di cronologia (come in `pushHistory`): resta quella attuale.
  const itItem = histItem('beta-two');
  const enItem = { ...itItem, path: itItem.path.replace(/^\/[a-z]{2}\//, (p) => (p === '/en/' ? '/it/' : '/en/')) };
  assert.notEqual(enItem.path, itItem.path);
  const same = mergeData({ ...emptyData(), history: [itItem] }, { ...emptyData(), history: [enItem] });
  assert.deepEqual(same.data.history, [itItem]);
  assert.equal(same.added, 0);
  const off = mergeData(setHistoryEnabled(a, false), inc);
  assert.deepEqual(off.data.history, [], 'cronologia importata ignorata se spenta');
}

// --- Sorprendimi: solo pagine eleggibili (indicizzabili), tipi ammessi, nessuna fazione, esclude la pagina corrente.
{
  const hrefs = new Set<string>();
  for (let i = 0; i < 200; i += 1) {
    const p = pickSurprise(index, { rng: () => (i * 0.6180339887) % 1 });
    assert.ok(p);
    hrefs.add(p!.href);
  }
  assert.ok(!hrefs.has(`${base}/characters/hidden-thin`), 'pagina non indicizzabile mai proposta');
  assert.ok(!hrefs.has(`${base}/factions/eps-clan`), 'tipo non ammesso mai proposto');
  assert.ok(hrefs.has(base) && hrefs.has(`${base}/locations/gamma-town`) && hrefs.has(`${base}/abilities/delta-move`), 'tutti i tipi ammessi compaiono');
  for (let i = 0; i < 50; i += 1) assert.notEqual(pickSurprise(index, { excludeHref: base, rng: () => (i * 0.37) % 1 })!.href, base);
  assert.equal(pickSurprise(prepareIndex({ ...file, e: [], x: [] })), null);
  assert.equal(momentFilter({ world: { id: wid }, arcs: [] } as never, null), undefined, 'senza momento nessun filtro');
  // Momento attivo ma il suo mondo non è in memoria (dalla home) o l'arco non è del dataset: solo mondi.
  const worldEntry = index.entries.find((e) => e.kind === 'world')!;
  const charEntry = index.entries.find((e) => e.kind === 'character')!;
  for (const allow of [momentFilter(undefined, 'arc-1'), momentFilter({ world: { id: wid }, arcs: [] } as never, 'arc-x')]) {
    assert.ok(allow, 'momento attivo: c\'è sempre un filtro');
    assert.equal(allow!(worldEntry, wid), true);
    assert.equal(allow!(charEntry, 'another-world'), false, 'mondo del momento sconosciuto: nessuna entità di nessun mondo');
  }
}

// --- Surprise Me, momento della storia su un dataset reale (Naruto): personaggi, luoghi e abilità oltre il momento esclusi.
{
  const w = animeWorlds.find((x) => x.slug === 'naruto')!;
  const ds = await loadWorldDatasetWithTranslations(w.slug);
  const arcs = [...ds.arcs].sort((a, b) => a.order - b.order);
  const rank = new Map(arcs.map((a, i) => [a.id, i]));
  const limit = Math.floor(arcs.length / 3);
  const allow = momentFilter(ds, arcs[limit].id)!;
  const entry = (kind: (typeof INDEX_KINDS)[number], category: 'characters' | 'locations' | 'abilities', id: string) =>
    ({ kind, slug: entitySlug(ds, category, id) }) as never;
  const first = (ids: string[] | undefined) => Math.min(...(ids ?? []).map((a) => rank.get(a) ?? Infinity));
  let before = 0;
  let after = 0;
  let noArcs = 0;
  for (const c of ds.characters) {
    const f = first(c.arcIds);
    const ok = allow(entry('character', 'characters', c.id), ds.world.id);
    assert.equal(ok, Number.isFinite(f) && f <= limit, `personaggio ${c.id}`);
    if (!Number.isFinite(f)) noArcs += 1;
    else if (f <= limit) before += 1;
    else after += 1;
  }
  assert.ok(before > 0 && after > 0 && noArcs > 0, 'il fixture copre i tre casi');
  for (const loc of ds.locations) {
    assert.equal(allow(entry('location', 'locations', loc.id), ds.world.id), locationAppearedBy(ds, loc, arcs[limit].id), `luogo ${loc.id}`);
  }
  for (const j of ds.jutsu ?? []) {
    const users = (j.characterIds ?? []).map((cid) => ds.characters.find((c) => c.id === cid));
    const expected = users.some((c) => !!c && Number.isFinite(first(c.arcIds)) && first(c.arcIds) <= limit);
    assert.equal(allow(entry('jutsu', 'abilities', j.id), ds.world.id), expected, `abilità ${j.id}`);
  }
  assert.equal(allow(entry('character', 'characters', ds.characters[0].id), 'another-world'), true, 'altri mondi non filtrati');
}

// Store: i dati salvati non si sovrascrivono mai se non sono leggibili ora (formato di una versione più recente);
// JSON corrotto riparte da vuoto. localStorage simulato, nessun DOM.
{
  const mem = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => void mem.set(k, v),
  };
  const { useMyUniverse, MY_UNIVERSE_KEY } = await import('../src/store/useMyUniverse');
  const settle = () => new Promise((r) => setTimeout(r, 20));
  const future = JSON.stringify({ v: 2, favourites: { worlds: ['naruto'] } });
  mem.set(MY_UNIVERSE_KEY, future);
  useMyUniverse.getState().load();
  await settle();
  assert.equal(useMyUniverse.getState().loaded, false, 'versione più recente: lo store non si carica');
  const s0 = useMyUniverse.getState();
  s0.toggle('worlds', 'one-piece');
  s0.remove('worlds', 'naruto');
  s0.visit(histItem('alpha-one'));
  s0.clearHistory();
  s0.setHistoryEnabled(false);
  s0.replace(emptyData());
  assert.equal(mem.get(MY_UNIVERSE_KEY), future, 'nessuna scrittura sopra dati non letti');

  mem.set(MY_UNIVERSE_KEY, JSON.stringify({ v: 1, ...toggleFav(emptyData(), 'worlds', 'naruto') }));
  useMyUniverse.getState().load();
  await settle();
  assert.equal(useMyUniverse.getState().loaded, true, 'riprova al load successivo');
  assert.deepEqual(useMyUniverse.getState().favourites.worlds, ['naruto']);

  mem.set(MY_UNIVERSE_KEY, '{not json');
  useMyUniverse.setState({ loaded: false });
  useMyUniverse.getState().load();
  await settle();
  assert.equal(useMyUniverse.getState().loaded, true, 'JSON corrotto: riparte da vuoto');
  assert.deepEqual(useMyUniverse.getState().favourites.worlds, []);
}

console.log('test-my-universe: OK');
