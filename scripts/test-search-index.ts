/**
 * Test deterministico dell'indice/ricerca globale (M7-A): `tsx --tsconfig scripts/tsconfig.json scripts/test-search-index.ts`.
 * Nessuna rete, nessun dataset: fixture minima del formato `SearchIndexFile`.
 */
import assert from 'node:assert/strict';
import { INDEX_KINDS, editDistance, foldText, prepareIndex, searchIndex, type SearchIndexFile } from '../src/lib/searchIndex';

const K = (k: (typeof INDEX_KINDS)[number]) => INDEX_KINDS.indexOf(k);
const file: SearchIndexFile = {
  v: 1,
  lang: 'en',
  worlds: [
    { id: 'naruto', title: 'Naruto', term: 'Jutsu', base: '/en/naruto' },
    { id: 'one-piece', title: 'One Piece', term: 'Devil Fruit', base: '/en/one-piece' },
  ],
  e: [
    [K('world'), 0, 'Naruto', ''],
    [K('world'), 1, 'One Piece', ''],
    [K('character'), 0, 'Naruto Uzumaki', 'naruto-uzumaki', ['ナルト', 'Hokage']],
    [K('character'), 1, 'Monkey D. Luffy', 'monkey-d-luffy', ['Cappello di Paglia', 'Mugiwara']],
    [K('character'), 0, 'Kakashi Hatake', 'kakashi-hatake', ['Copy Ninja']],
    [K('location'), 0, 'Konohagakure', 'konohagakure', ['Villaggio della Foglia', 'Hidden Leaf Village']],
    [K('location'), 1, 'Alabasta', 'alabasta'],
    [K('jutsu'), 0, 'Rasengan', 'rasengan'],
    [K('arc'), 1, 'Arco di Alabasta', 'alabasta-arc'],
    [K('route'), 0, 'Viaggio di Naruto', 'naruto-journey'],
    [K('character'), 1, 'Édouard Néwgate', 'whitebeard', ['Barbabianca']],
    // Slug compatto: '' = slugify(nome), numero = slugify(alias i) (nome inglese). Alias de/ja nell'indice en.
    [K('character'), 0, 'Itachi Uchiha', '', ['イタチ', 'Itachi der Rächer']],
    [K('character'), 1, 'Cappello di Paglia Zoro', 0, ['Roronoa Zoro', 'ゾロ']],
  ],
};
const idx = prepareIndex(file);
const top = (q: string, opts = {}) => searchIndex(idx, q, opts).flatMap((g) => g.hits);

// Normalizzazione e accenti.
assert.equal(foldText('  Édouard  Néwgate! '), 'edouard newgate');
assert.equal(foldText('Straße'), 'strasse');
assert.equal(foldText('ナルト'), 'ナルト');
assert.equal(foldText('ガ'), 'ガ', 'dakuten giapponese preservato');
assert.equal(top('edouard')[0].href, '/en/one-piece/characters/whitebeard', 'senza accenti trova il nome accentato');
assert.equal(top('NÉWGATE')[0].name, 'Édouard Néwgate');

// Distanza Damerau-Levenshtein.
assert.equal(editDistance('naruto', 'narut', 2), 1);
assert.equal(editDistance('narutu', 'naruto', 2), 1);
assert.equal(editDistance('nraruto', 'naruto', 2), 1);
assert.equal(editDistance('abcd', 'wxyz', 1), 2, 'oltre il massimo = max+1');

// Alias, traduzioni, giapponese.
assert.equal(top('mugiwara')[0].name, 'Monkey D. Luffy');
assert.equal(top('mugiwara')[0].matchedAlias, 'Mugiwara');
assert.equal(top('villaggio foglia')[0].name, 'Konohagakure');
assert.equal(top('ナルト')[0].name, 'Naruto Uzumaki');

// Slug compatti e alias de/ja trovati dall'indice en.
assert.equal(top('itachi')[0].href, '/en/naruto/characters/itachi-uchiha', "slug '' = slugify(nome)");
assert.equal(top('roronoa')[0].href, '/en/one-piece/characters/roronoa-zoro', 'slug numerico = slugify(alias)');
assert.equal(top('itachi racher')[0].name, 'Itachi Uchiha', 'nome tedesco (accento/umlaut piegato) via indice en');
assert.equal(top('イタチ')[0].name, 'Itachi Uchiha', 'nome giapponese via indice en');

// Un refuso (token >= 4) e prefisso.
assert.equal(top('rasegan')[0].name, 'Rasengan', 'un carattere mancante');
assert.equal(top('kakashi hatkae')[0].name, 'Kakashi Hatake', 'trasposizione');
assert.equal(top('kaka')[0].name, 'Kakashi Hatake', 'prefisso');
assert.equal(top('ras').length > 0, true);
assert.equal(top('xyz').length, 0, 'sotto 4 caratteri nessuna tolleranza');
assert.equal(top('rasxxxxx').length, 0);

// Gruppi: ordine fisso, intestazioni per categoria, nessun contenuto di descrizione nel formato.
const kinds = searchIndex(idx, 'naruto').map((g) => g.kind);
assert.deepEqual(kinds, ['world', 'character', 'route']);
assert.equal(searchIndex(idx, 'alabasta').map((g) => g.kind).join(), 'location,arc');

// Ranking: esatto > prefisso > refuso; mondo con boost sale; esclusione del mondo corrente.
const exact = top('naruto')[0];
assert.equal(exact.kind, 'world');
assert.equal(top('naruto', { excludeWorldId: 'naruto' }).length, 0);
const tied = file.worlds.map((w) => ({ ...w }));
const twin: SearchIndexFile = { ...file, worlds: tied, e: [[K('character'), 0, 'Luffy', 'luffy-a'], [K('character'), 1, 'Luffy', 'luffy-b']] };
const twinIdx = prepareIndex(twin);
const names = (o = {}) => searchIndex(twinIdx, 'luffy', o)[0].hits.map((h) => h.worldId);
assert.deepEqual(names(), ['naruto', 'one-piece'], 'a parità: ordine deterministico per URL');
assert.deepEqual(names({ boostWorldId: 'one-piece' }), ['one-piece', 'naruto'], 'il mondo corrente sale');

// Determinismo e limiti.
assert.deepEqual(searchIndex(idx, 'a'), searchIndex(idx, 'a'));
assert.ok(searchIndex(idx, 'a', { perGroup: 1 }).every((g) => g.hits.length <= 1));
assert.equal(searchIndex(idx, '   ').length, 0);

// URL: base + suffisso (mai ricostruiti a runtime), tutti sotto /en/.
for (const g of searchIndex(idx, 'a', { perGroup: 99, limit: 99 })) for (const h of g.hits) assert.ok(h.href.startsWith('/en/'));

// Giapponese: nome e cognome senza spazi, si cerca spesso il solo nome proprio (2 kanji finali).
const jaIdx = prepareIndex({
  v: 1,
  lang: 'ja',
  worlds: [{ id: 'dbz', title: 'ドラゴンボール', term: '技', base: '/jp/dragon-ball' }],
  e: [
    [K('character'), 0, '孫悟空', 'son-goku'],
    [K('character'), 0, '松本乱菊', 'rangiku'],
    [K('location'), 0, '悟空の家', 'goku-house'],
    [K('location'), 0, '天下一武道会場', 'arena'],
  ],
});
const jaHits = (q: string) => searchIndex(jaIdx, q).flatMap((g) => g.hits.map((h) => h.href));
assert.ok(jaHits('悟空').includes('/jp/dragon-ball/characters/son-goku'), 'nome proprio di 2 kanji');
assert.deepEqual(jaHits('乱菊'), ['/jp/dragon-ball/characters/rangiku']);
assert.ok(jaHits('武道会').includes('/jp/dragon-ball/locations/arena'), 'parte interna');

// Difesa in profondità: un indice manomesso non produce mai href esterni o con schema/query.
const hostile: SearchIndexFile = {
  v: 1,
  lang: 'en',
  worlds: [
    { id: 'evil', title: 'Evil', term: 'x', base: '//evil.example' },
    { id: 'js', title: 'Js', term: 'x', base: 'javascript:alert(1)' },
    { id: 'ok', title: 'Ok', term: 'x', base: '/en/ok' },
  ],
  e: [
    [K('world'), 0, 'Evil', ''],
    [K('world'), 1, 'Js', ''],
    [K('character'), 2, 'Query', 'a?b=1'],
    [K('character'), 2, 'Dots', '../../x'],
    [K('character'), 2, 'Fine', 'fine'],
  ],
};
const hostileIdx = prepareIndex(hostile);
assert.deepEqual(hostileIdx.entries.map((e) => e.href), ['/en/ok/characters/fine'], 'solo href interni e kebab-case');

console.log('search-index tests passed');
