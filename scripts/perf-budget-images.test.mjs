// node --test scripts/perf-budget-images.test.mjs — image references of the home pages checked by perf:budget
// (srcset/picture/preload grammar, safe resolution inside dist/, per-file weight).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
  checkImageCandidates, imageElements, localizedHomePages, pageUrl, parseDescriptor, parseSrcset, resolveReference,
  srcsetProblems, win32Unsafe,
} from './perf-budget-images.mjs';

const KB = 1024;
const MAX = 64 * KB;
const urls = (list) => list.map((c) => c.url);

/** Temporary sandbox: `<tmp>/dist/…` files of the given sizes + `<tmp>/secret.webp` OUTSIDE dist (never to be read). */
function sandbox(files = {}) {
  const tmp = mkdtempSync(join(tmpdir(), 'perf-budget-images-'));
  const dist = join(tmp, 'dist');
  mkdirSync(dist);
  writeFileSync(join(tmp, 'secret.webp'), Buffer.alloc(200 * KB, 1));
  for (const [name, size] of Object.entries(files)) {
    mkdirSync(dirname(join(dist, name)), { recursive: true });
    writeFileSync(join(dist, name), Buffer.alloc(size, 1));
  }
  return { tmp, dist, done: () => rmSync(tmp, { recursive: true, force: true }) };
}
const run = (html, dist, opts = {}) => checkImageCandidates({ html, file: 'en/index.html', dist, max: MAX, ...opts });
/** Symlinks need privileges on Windows: skip those cases there instead of failing. */
function link(t, target, path) {
  try {
    symlinkSync(target, path);
    return true;
  } catch {
    t.skip('symlinks not available on this system');
    return false;
  }
}

// ---------- srcset parsing ----------

test('srcset: width and density descriptors, no descriptor, newlines', () => {
  assert.deepEqual(parseSrcset('/assets/a-1280.webp 1280w, /assets/a-1920.webp 1920w'), [
    { url: '/assets/a-1280.webp', descriptors: ['1280w'] },
    { url: '/assets/a-1920.webp', descriptors: ['1920w'] },
  ]);
  assert.deepEqual(parseSrcset('/a.webp, /b.webp 2x,\n  /c.webp 1.5x'), [
    { url: '/a.webp', descriptors: [] },
    { url: '/b.webp', descriptors: ['2x'] },
    { url: '/c.webp', descriptors: ['1.5x'] },
  ]);
  assert.deepEqual(urls(parseSrcset('/a.webp 1x,/b.webp 2x')), ['/a.webp', '/b.webp']);
  assert.deepEqual(parseSrcset(''), []);
  assert.deepEqual(parseSrcset(' , ,'), []);
});

test('srcset: commas inside a URL token do not split it (WHATWG), trailing commas do', () => {
  assert.deepEqual(urls(parseSrcset('/a.webp,/b.webp 2x')), ['/a.webp,/b.webp']);
  assert.deepEqual(urls(parseSrcset('/a.webp, /b.webp,')), ['/a.webp', '/b.webp']);
  const c = parseSrcset('data:image/svg+xml,%3Csvg%3E,x 1x, /b.webp 2x');
  assert.deepEqual(urls(c), ['data:image/svg+xml,%3Csvg%3E,x', '/b.webp']);
  assert.deepEqual(c[0].descriptors, ['1x']);
});

// ---------- descriptor grammar ----------

test('descriptors: valid width, height and density values', () => {
  assert.deepEqual(parseDescriptor('640w'), { kind: 'w', value: 640 });
  assert.deepEqual(parseDescriptor('400h'), { kind: 'h', value: 400 });
  for (const [d, v] of [['2x', 2], ['1.5x', 1.5], ['.5x', 0.5], ['1e0x', 1]]) assert.deepEqual(parseDescriptor(d), { kind: 'x', value: v }, d);
});

test('descriptors: zero width and height, non-finite or non-positive density, bad syntax are rejected', () => {
  for (const d of ['0w', '00w', '0h', '0x', '0.0x', '-1x', '1e999x', '1e400x', 'x', '1.x', '+2x', '1.5w', '-5w', '640', 'big', 'NaNx', 'Infinityx']) {
    assert.ok(parseDescriptor(d).error, `${d} should be rejected`);
  }
});

test('srcset grammar: invalid combinations are reported', () => {
  const p = (set, hasSizes = true) => srcsetProblems(parseSrcset(set), { hasSizes });
  assert.deepEqual(p('/a.webp 480w, /b.webp 960w'), []);
  assert.deepEqual(p('/a.webp, /b.webp 2x'), []);
  assert.deepEqual(p('/a.webp 640w 400h', true), []);
  assert.match(p('/a.webp 480w 2x').join(), /width and density descriptors together/);
  assert.match(p('/a.webp 400h').join(), /height descriptor without a width descriptor/);
  assert.match(p('/a.webp 480w 960w').join(), /more than one w descriptor/);
  assert.match(p('/a.webp 480w, /b.webp 2x').join(), /width descriptors on some candidates only/);
  assert.match(p('/a.webp 480w, /b.webp').join(), /width descriptors on some candidates only/);
  assert.match(p('/a.webp 480w, /b.webp 480w').join(), /duplicate width 480/);
  assert.match(p('/a.webp, /b.webp 1x').join(), /duplicate density 1/);
  assert.match(p('/a.webp 480w', false).join(), /width descriptors without a sizes attribute/);
  assert.match(p('/a.webp 0w').join(), /width must be greater than zero/);
  assert.match(p('/a.webp 640w 0h').join(), /height must be greater than zero/);
  assert.match(p('/a.webp 1e999x').join(), /finite number greater than zero/);
});

// ---------- element extraction ----------

test('elements: React srcSet, lowercase srcset, <picture><source>, image preloads, entities', () => {
  const html = `
    <picture><source media="(max-width: 639px)" srcSet="/assets/m.webp" width="640"/>
    <img src="/assets/d.webp" srcSet="/assets/d.webp 1280w, /assets/w.webp 1920w" sizes="100vw" alt=""/></picture>
    <img src='/assets/x.webp' srcset='/assets/x.webp 1x, /assets/x2.webp?v=1&amp;q=2 2x' alt="">
    <link rel="preload" as="image" href="/assets/p.webp" imagesrcset="/assets/p.webp 480w, /assets/p2.webp 800w" imagesizes="50vw"/>
    <link rel="preload" as="font" href="/assets/f.woff2"/>`;
  const els = imageElements(html);
  assert.deepEqual(els.map((e) => e.from), ['source', 'img', 'img', 'preload']);
  assert.equal(els[0].src, undefined);
  assert.deepEqual(urls(els[0].srcset), ['/assets/m.webp']);
  assert.equal(els[1].hasSizes, true);
  assert.deepEqual(urls(els[2].srcset), ['/assets/x.webp', '/assets/x2.webp?v=1&q=2']);
  assert.equal(els[3].src, '/assets/p.webp');
  assert.equal(els[3].hasSizes, true);
});

test('elements: <source> counts only inside <picture> and with an image type (not <video>/<audio>)', () => {
  const html = `<video><source src="/assets/v.mp4" type="video/mp4"></video><audio><source src="/assets/a.ogg"></audio>
    <picture><source srcset="/assets/p.avif" type="image/avif"><source srcset="/assets/p.mp4" type="video/mp4">
    <img src="/assets/p.webp" alt=""></picture><source srcset="/assets/orphan.webp">`;
  assert.deepEqual(imageElements(html).map((e) => e.src ?? e.srcset[0].url), ['/assets/p.avif', '/assets/p.webp']);
});

// ---------- base URL and reference resolution ----------

test('base URL: the public URL of the page (cleanUrls), trailingSlash and <base href>', () => {
  assert.equal(pageUrl('en/index.html'), 'http://site.invalid/en');
  assert.equal(pageUrl('index.html'), 'http://site.invalid/');
  assert.equal(pageUrl('en/index.html', '', { trailingSlash: true }), 'http://site.invalid/en/');
  assert.equal(pageUrl('en/index.html', '<head><base href="/static/"></head>'), 'http://site.invalid/static/');
  assert.equal(pageUrl('en\\index.html'), 'http://site.invalid/en', 'Windows separators in the file name');
  assert.equal(pageUrl('en/index.html', '<base target="_blank"><base href="/static/">'), 'http://site.invalid/static/', 'first <base> WITH href');
  assert.throws(() => pageUrl('en/index.html', '<base href="http://[::1">'));
});

test('an invalid <base href> is a violation, not a crash', () => {
  const s = sandbox({ 'assets/a.webp': 10 * KB });
  try {
    assert.deepEqual(run('<base href="http://[::1"><img src="/assets/a.webp" alt="">', s.dist), ['en/index.html: <base href> is not a valid URL: image references cannot be resolved']);
  } finally {
    s.done();
  }
});

test('Windows: components Win32 would rewrite are recognised (rejected before any filesystem call on win32)', () => {
  for (const p of ['.. ', '...', '. ', 'a.', 'a ', 'C:', 'a.webp:stream', 'CON', 'con.webp', 'NUL', 'com1.png', 'LPT9', 'aux.txt']) assert.ok(win32Unsafe(p), p);
  for (const p of ['a.webp', 'console.webp', 'com.webp', 'hero-1920x820.webp', 'nul-x.webp', '.well-known']) assert.ok(!win32Unsafe(p), p);
});

test('references: query/fragment dropped, percent-decoding, dot segments, external and invalid URLs', () => {
  const base = pageUrl('en/index.html');
  assert.deepEqual(resolveReference('/assets/a.webp?v=../../x#..', base), { kind: 'local', segments: ['assets', 'a.webp'] });
  assert.deepEqual(resolveReference('assets/a.webp', base), { kind: 'local', segments: ['assets', 'a.webp'] }, 'relative to /en → /assets');
  assert.deepEqual(resolveReference('/en/../assets/a.webp', base), { kind: 'local', segments: ['assets', 'a.webp'] });
  assert.deepEqual(resolveReference('/assets/%2e%2e/%2e%2e/a.webp', base), { kind: 'local', segments: ['a.webp'] }, 'URL dot segments stop at /');
  assert.deepEqual(resolveReference('/assets/a%20b.webp', base), { kind: 'local', segments: ['assets', 'a b.webp'] });
  assert.deepEqual(resolveReference('/assets%2F..%2F..%2Fsecret.webp', base).segments, ['assets', '..', '..', 'secret.webp']);
  assert.deepEqual(resolveReference('/assets%5C..%5C..%5Csecret.webp', base).segments, ['assets', '..', '..', 'secret.webp']);
  assert.deepEqual(resolveReference('/assets\\a.webp', base), { kind: 'local', segments: ['assets', 'a.webp'] });
  for (const u of ['data:image/png;base64,AAAA', 'https://cdn.example.com/a.webp', '//cdn.example.com/a.webp', 'blob:x']) {
    assert.deepEqual(resolveReference(u, base), { kind: 'external' }, u);
  }
  assert.equal(resolveReference('/assets/%E0%A4%A.webp', base).kind, 'invalid');
  assert.equal(resolveReference('/assets/a%00.webp', base).kind, 'invalid');
  assert.equal(resolveReference('http://[::1', base).kind, 'invalid');
});

// ---------- end-to-end on a temporary dist ----------

const HERO = `<picture><source media="(max-width: 639px)" srcSet="/assets/hero-640.webp"/>
  <img src="/assets/hero-1280.webp" srcSet="/assets/hero-1280.webp 1280w, /assets/hero-1920.webp 1920w" sizes="100vw" alt=""/></picture>
  <img src="/assets/card-480.webp" srcSet="/assets/card-480.webp 480w, /assets/card-960.webp 960w" sizes="310px" loading="lazy" alt=""/>`;
const SERIES = { 'assets/hero-640.webp': 27 * KB, 'assets/hero-1280.webp': 44 * KB, 'assets/hero-1920.webp': 62 * KB, 'assets/card-480.webp': 21 * KB, 'assets/card-960.webp': 44 * KB };

test('positive: every variant within the cap → no violation', () => {
  const s = sandbox(SERIES);
  try {
    assert.deepEqual(run(HERO, s.dist), []);
  } finally {
    s.done();
  }
});

test('negative: an oversized srcset variant fails even when <img src> is small', () => {
  const s = sandbox({ ...SERIES, 'assets/hero-1920.webp': 68 * KB });
  try {
    const v = run(HERO, s.dist);
    assert.equal(v.length, 1);
    assert.match(v[0], /^en\/index\.html: img srcset \/assets\/hero-1920\.webp is 68 KB > 64 KB/);
  } finally {
    s.done();
  }
});

test('negative: an oversized <picture><source> variant and a density variant fail', () => {
  const html = `<picture><source media="(max-width: 639px)" srcSet="/assets/m.webp"/><img src="/assets/d.webp" alt=""/></picture>
    <img src="/assets/l.webp" srcset="/assets/l.webp 1x, /assets/l2.webp 2x" alt="">`;
  const s = sandbox({ 'assets/m.webp': 70 * KB, 'assets/d.webp': 10 * KB, 'assets/l.webp': 10 * KB, 'assets/l2.webp': 65 * KB });
  try {
    const v = run(html, s.dist);
    assert.equal(v.length, 2);
    assert.match(v[0], /source srcset \/assets\/m\.webp is 70 KB/);
    assert.match(v[1], /img srcset \/assets\/l2\.webp is 65 KB/);
  } finally {
    s.done();
  }
});

test('relative URLs resolve against the public URL (/en), not the file directory (en/)', () => {
  const html = '<img src="assets/a.webp" alt="">';
  const s = sandbox({ 'assets/a.webp': 10 * KB, 'en/assets/b.webp': 10 * KB });
  try {
    assert.deepEqual(run(html, s.dist), []);
    assert.match(run('<img src="assets/b.webp" alt="">', s.dist).join(), /references a missing file/, 'en/assets/ is not where /en resolves');
    assert.deepEqual(run('<img src="assets/b.webp" alt="">', s.dist, { trailingSlash: true }), [], 'with trailingSlash the page is /en/');
    assert.deepEqual(run('<base href="/en/"><img src="assets/b.webp" alt="">', s.dist), [], '<base href> wins');
  } finally {
    s.done();
  }
});

test('valid paths with ".." in the query or relative navigation that stays inside dist/ are not reported', () => {
  const html = `<img src="/assets/a.webp?v=1..2" srcset="/en/../assets/a.webp 1x, ../assets/b.webp?x=../../y 2x" alt="">
    <img src="/assets/%2e%2e/assets/a.webp" alt="">`;
  const s = sandbox({ 'assets/a.webp': 10 * KB, 'assets/b.webp': 10 * KB });
  try {
    assert.deepEqual(run(html, s.dist), []);
  } finally {
    s.done();
  }
});

test('encoded separators cannot leave dist/ (the file outside is never weighed)', () => {
  const s = sandbox({ 'assets/a.webp': 10 * KB });
  try {
    for (const u of ['/assets%2F..%2F..%2Fsecret.webp', '/assets%5C..%5C..%5Csecret.webp', '/%2E%2E%2Fsecret.webp']) {
      const v = run(`<img src="${u}" alt="">`, s.dist);
      assert.equal(v.length, 1, u);
      assert.match(v[0], /resolves outside dist\//, u);
    }
  } finally {
    s.done();
  }
});

test('symlinks: followed only while the target stays inside dist/', (t) => {
  const s = sandbox({ 'assets/a.webp': 70 * KB });
  try {
    if (!link(t, join(s.tmp, 'secret.webp'), join(s.dist, 'assets', 'out.webp'))) return;
    link(t, s.tmp, join(s.dist, 'up'));
    link(t, join(s.dist, 'assets', 'a.webp'), join(s.dist, 'assets', 'in.webp'));
    link(t, 'loop2', join(s.dist, 'loop1'));
    link(t, 'loop1', join(s.dist, 'loop2'));
    assert.match(run('<img src="/assets/out.webp" alt="">', s.dist).join(), /resolves outside dist\//);
    assert.match(run('<img src="/up/secret.webp" alt="">', s.dist).join(), /resolves outside dist\//);
    assert.match(run('<img src="/assets/in.webp" alt="">', s.dist).join(), /in\.webp is 70 KB/, 'inside target is weighed');
    assert.match(run('<img src="/loop1" alt="">', s.dist).join(), /resolves outside dist\//, 'symlink loop stops');
  } finally {
    s.done();
  }
});

test('missing file, directory, empty and malformed references are reported', () => {
  const s = sandbox({ 'assets/a.webp': 10 * KB });
  try {
    const v = run(`<img src="/assets/a.webp" srcSet="/assets/a.webp 480w, /assets/gone.webp 960w" sizes="100vw" alt="">
      <img src="/assets" alt=""><img src="" alt=""><img src="/assets/a.webp/x.webp" alt=""><img src="/a%E0%A4%A.webp" alt="">`, s.dist);
    assert.equal(v.length, 5, v.join('\n'));
    assert.match(v[0], /\/assets\/gone\.webp references a missing file/);
    assert.match(v[1], /img src \/assets references a missing file/);
    assert.match(v[2], /img src is empty/);
    assert.match(v[3], /\/assets\/a\.webp\/x\.webp references a missing file/);
    assert.match(v[4], /malformed percent-encoding/);
  } finally {
    s.done();
  }
});

// ---------- deduplication ----------

test('dedupe: an invalid descriptor is reported even when the same URL was already checked through src', () => {
  const s = sandbox({ 'assets/a.webp': 10 * KB });
  try {
    const v = run('<img src="/assets/a.webp" srcset="/assets/a.webp 0w" sizes="100vw" alt="">', s.dist, { alreadyWeighed: new Set(['assets/a.webp']) });
    assert.equal(v.length, 1);
    assert.match(v[0], /img srcset: candidate \/assets\/a\.webp: "0w": width must be greater than zero/);
  } finally {
    s.done();
  }
});

test('dedupe: each file is weighed and reported once; files already weighed are not reported twice but must exist', () => {
  const html = `${HERO}<img src="/assets/hero-1280.webp" alt=""><img src="/assets/gone.webp" alt="">`;
  const s = sandbox({ ...SERIES, 'assets/hero-1280.webp': 70 * KB });
  try {
    const v = run(html, s.dist);
    assert.equal(v.filter((m) => /hero-1280\.webp is 70 KB/.test(m)).length, 1, 'one weight violation per file');
    const w = run(html, s.dist, { alreadyWeighed: new Set(['assets/hero-1280.webp', 'assets/gone.webp']) });
    assert.equal(w.filter((m) => /hero-1280/.test(m)).length, 0, 'weighed by the existing rule: not reported twice');
    assert.equal(w.filter((m) => /gone\.webp references a missing file/.test(m)).length, 1, 'still resolved');
  } finally {
    s.done();
  }
});

test('non-local references are ignored (data:, other origins)', () => {
  const s = sandbox();
  try {
    assert.deepEqual(run('<img src="data:image/gif;base64,R0lGOD" srcset="https://cdn.example.com/a.webp 1x, data:image/png;base64,AAAA 2x" alt="">', s.dist), []);
  } finally {
    s.done();
  }
});

// ---------- coverage ----------

test('home pages: / plus every hreflang alternate of /en; a declared alternate missing from dist/ is reported', () => {
  const s = sandbox();
  try {
    const alt = (l, p) => `<link rel="alternate" hreflang="${l}" href="https://animapverse.com${p}" data-seo />`;
    mkdirSync(join(s.dist, 'en'));
    writeFileSync(join(s.dist, 'index.html'), '');
    writeFileSync(join(s.dist, 'en', 'index.html'), alt('it', '/it') + alt('en', '/en') + alt('es', '/es') + alt('x-default', '/en'));
    mkdirSync(join(s.dist, 'it'));
    writeFileSync(join(s.dist, 'it', 'index.html'), '');
    assert.deepEqual(localizedHomePages(s.dist), { files: ['index.html', 'en/index.html', 'it/index.html'], missing: ['es/index.html'] });
  } finally {
    s.done();
  }
});
