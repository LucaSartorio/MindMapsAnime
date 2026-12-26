/**
 * Homepage image candidates for `scripts/perf-budget.mjs`: every local file the browser may download for an image
 * declared in the pre-rendered HTML, not only `<img src>`. Responsive markup lets the browser pick ANY candidate
 * (viewport, DPR, `media`), so each one must respect the same per-image cap.
 *
 * Checked (in the HTML of each localized home page, see `localizedHomePages`):
 *  - `<img src>` and `<img srcset>` (React serialises it as `srcSet`);
 *  - `<picture><source srcset>` (and `<source src>`);
 *  - `<link rel="preload" as="image" href | imagesrcset>`.
 * NOT checked: CSS `background-image`/`image-set()`, images added only at runtime by JavaScript (e.g. Daily
 * Discovery after a client-day swap, lazy chunks), other origins and `data:`/`blob:` URLs (not files of `dist/`).
 *
 * Every reference is validated on its own (URL, then `srcset` grammar: width `640w` > 0, density `2x`/`1.5x` finite
 * and > 0, height `550h` > 0 only with a width, no mixing of width and density, no duplicate values, `sizes` with
 * width descriptors). The FILE check (inside `dist/`, exists, weight) runs once per file.
 * URLs resolve against the page's public URL (Vercel `cleanUrls`: `en/index.html` is served at `/en`) or its
 * `<base href>`, then the decoded path is walked component by component under the real `dist/` directory: `..`,
 * encoded separators (`%2F`, `%5C`, both `/` and `\` are separators on every OS) and symlinks are followed only
 * while they stay inside it, so no file outside `dist/` is ever stat-ed or read. On Windows, components that Win32
 * would silently rewrite (trailing dot or space, `:` streams/drives, device names such as `CON`) are rejected before
 * any filesystem call, since they could stand for `..` or another location.
 */
import { existsSync, lstatSync, readFileSync, readlinkSync, realpathSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

/** Placeholder origin of the site: only URLs that resolve to it are files of `dist/`. */
export const SITE_ORIGIN = 'http://site.invalid';
const MAX_SYMLINK_HOPS = 40;
const WIN32 = process.platform === 'win32';

/** A path component Win32 would rewrite or treat as a device/stream (`.. `, `...`, `a:b`, `CON.webp`): not portable. */
export function win32Unsafe(part) {
  return /[. ]$/.test(part) || part.includes(':') || /^(?:con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(?:\.|$)/i.test(part);
}

/** HTML `srcset` → `[{ url, descriptors }]`, per the WHATWG "parse a srcset attribute" algorithm. */
export function parseSrcset(value) {
  const out = [];
  const s = value ?? '';
  let i = 0;
  const isSpace = (c) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '\f';
  while (i < s.length) {
    while (i < s.length && (isSpace(s[i]) || s[i] === ',')) i++;
    if (i >= s.length) break;
    const start = i;
    while (i < s.length && !isSpace(s[i])) i++;
    let url = s.slice(start, i);
    const descriptors = [];
    if (url.endsWith(',')) {
      // `a.webp,` : trailing commas end the candidate (no descriptors). A comma INSIDE the URL token does not split.
      url = url.replace(/,+$/, '');
    } else {
      // Descriptors up to the next comma outside parentheses.
      let current = '';
      let inParens = false;
      for (; i < s.length; i++) {
        const c = s[i];
        if (inParens) { current += c; if (c === ')') inParens = false; continue; }
        if (c === ',') { i++; break; }
        if (c === '(') { current += c; inParens = true; continue; }
        if (isSpace(c)) { if (current) { descriptors.push(current); current = ''; } continue; }
        current += c;
      }
      if (current) descriptors.push(current);
    }
    if (url) out.push({ url, descriptors });
  }
  return out;
}

// HTML "valid non-negative integer" and "valid floating-point number" (no leading '+', no trailing '.').
const INT = /^\d+$/;
const FLOAT = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:[eE][+-]?\d+)?$/;

/** One descriptor → `{ kind: 'w'|'x'|'h', value }`, or `{ error }`. */
export function parseDescriptor(d) {
  const kind = d.slice(-1);
  const num = d.slice(0, -1);
  if (kind === 'w' || kind === 'h') {
    if (!INT.test(num)) return { error: `"${d}" is not a valid ${kind === 'w' ? 'width' : 'height'} descriptor` };
    const value = Number(num);
    if (value <= 0) return { error: `"${d}": ${kind === 'w' ? 'width' : 'height'} must be greater than zero` };
    return { kind, value };
  }
  if (kind === 'x') {
    if (!FLOAT.test(num)) return { error: `"${d}" is not a valid density descriptor` };
    const value = Number(num);
    if (!Number.isFinite(value) || value <= 0) return { error: `"${d}": density must be a finite number greater than zero` };
    return { kind, value };
  }
  return { error: `"${d}" is not a width (w), density (x) or height (h) descriptor` };
}

/** Problems of one candidate's descriptor list (per-candidate grammar). */
export function candidateProblems(descriptors) {
  const problems = [];
  const seen = new Map();
  for (const d of descriptors) {
    const p = parseDescriptor(d);
    if (p.error) { problems.push(p.error); continue; }
    if (seen.has(p.kind)) problems.push(`more than one ${p.kind} descriptor`);
    seen.set(p.kind, p.value);
  }
  if (seen.has('w') && seen.has('x')) problems.push('width and density descriptors together');
  if (seen.has('h') && !seen.has('w')) problems.push('height descriptor without a width descriptor');
  return { problems, w: seen.get('w'), x: seen.get('x') };
}

/** Problems of a whole `srcset` (set-level grammar): mixed kinds, duplicate values, width without `sizes`. */
export function srcsetProblems(candidates, { hasSizes }) {
  const problems = [];
  const parsed = candidates.map((c) => ({ c, ...candidateProblems(c.descriptors) }));
  for (const p of parsed) for (const msg of p.problems) problems.push(`candidate ${p.c.url}: ${msg}`);
  const withW = parsed.filter((p) => p.w !== undefined);
  if (withW.length && withW.length !== parsed.length) problems.push('width descriptors on some candidates only');
  if (withW.length && !hasSizes) problems.push('width descriptors without a sizes attribute');
  const dup = (values, label) => {
    const seen = new Set();
    for (const v of values) {
      if (seen.has(v)) problems.push(`duplicate ${label} ${v}`);
      seen.add(v);
    }
  };
  if (withW.length) dup(withW.map((p) => p.w), 'width');
  else dup(parsed.filter((p) => !p.problems.length).map((p) => p.x ?? 1), 'density'); // no descriptor = 1x
  return problems;
}

const decodeEntities = (v) =>
  v.replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
/** Attribute value, case-insensitive name (`srcSet` and `srcset`), HTML entities decoded. */
const attrOf = (tag, name) => {
  const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(tag);
  return m ? decodeEntities(m[1] ?? m[2]) : undefined;
};

/**
 * Image elements of the page: `[{ from, src, srcset, hasSizes }]` (`srcset`: parsed candidates or null). A `<source>`
 * counts only inside `<picture>` (not `<video>`/`<audio>`) and when its `type`, if any, is an image type.
 */
export function imageElements(html) {
  const out = [];
  const open = [];
  for (const tag of html.match(/<\/?(?:img|source|picture|video|audio)\b[^>]*>/gi) ?? []) {
    const name = /^<\/?(\w+)/.exec(tag)[1].toLowerCase();
    if (name === 'picture' || name === 'video' || name === 'audio') {
      if (tag[1] !== '/') open.push(name);
      else if (open.lastIndexOf(name) !== -1) open.splice(open.lastIndexOf(name));
      continue;
    }
    const el = name;
    if (el === 'source') {
      const type = attrOf(tag, 'type');
      if (open.at(-1) !== 'picture' || (type !== undefined && !/^\s*image\//i.test(type))) continue;
    }
    const set = attrOf(tag, 'srcset');
    out.push({ from: el, src: attrOf(tag, 'src'), srcset: set === undefined ? null : parseSrcset(set), hasSizes: attrOf(tag, 'sizes') !== undefined });
  }
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attrOf(tag, 'rel') ?? '').toLowerCase().split(/\s+/);
    if (!rel.includes('preload') || attrOf(tag, 'as')?.toLowerCase() !== 'image') continue;
    const set = attrOf(tag, 'imagesrcset');
    out.push({ from: 'preload', src: attrOf(tag, 'href'), srcset: set === undefined ? null : parseSrcset(set), hasSizes: attrOf(tag, 'imagesizes') !== undefined });
  }
  return out;
}

/** Public URL of a pre-rendered page (Vercel `cleanUrls`), honouring `<base href>`: base for relative URLs. */
export function pageUrl(file, html = '', { trailingSlash = false } = {}) {
  const dir = file.replace(/\\/g, '/').replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  let path = dir ? `/${dir}` : '/';
  if (trailingSlash && path !== '/') path += '/';
  const url = new URL(path, SITE_ORIGIN);
  // The first <base> WITH an href counts (HTML spec); an invalid one throws (reported by checkImageCandidates).
  const href = (html.match(/<base\b[^>]*>/gi) ?? []).map((t) => attrOf(t, 'href')).find((h) => h !== undefined);
  return href !== undefined ? new URL(href, url).href : url.href;
}

/**
 * Reference → `{ kind: 'external' }` (other origin, `data:`, `blob:`), `{ kind: 'invalid', reason }` or
 * `{ kind: 'local', segments }`: the decoded path components, query and fragment dropped. `..` produced by
 * DECODED separators stays in `segments` and is checked by `resolveInDist`.
 */
export function resolveReference(url, base) {
  let u;
  try {
    u = new URL(url, base);
  } catch {
    return { kind: 'invalid', reason: 'not a valid URL' };
  }
  if (u.origin !== SITE_ORIGIN) return { kind: 'external' };
  const segments = [];
  for (const raw of u.pathname.split('/')) {
    let seg;
    try {
      seg = decodeURIComponent(raw);
    } catch {
      return { kind: 'invalid', reason: 'malformed percent-encoding' };
    }
    if (seg.includes('\0')) return { kind: 'invalid', reason: 'NUL byte in the path' };
    for (const part of seg.split(/[/\\]/)) if (part !== '' && part !== '.') segments.push(part);
  }
  return { kind: 'local', segments };
}

const inside = (root, p) => {
  const r = relative(root, p);
  return r === '' || (!isAbsolute(r) && r !== '..' && !r.startsWith(`..${sep}`));
};

/**
 * Walks `segments` under `root` (the REAL path of `dist/`) one component at a time with `lstat`, following symlinks
 * only when their target stays inside `root`. Nothing outside `root` is ever stat-ed or read.
 * → `{ status: 'file', path, size }` | `{ status: 'missing' }` | `{ status: 'not-file' }` | `{ status: 'outside' }`
 *   | `{ status: 'unportable' }` (Windows only, see `win32Unsafe`).
 */
export function resolveInDist(root, segments) {
  const queue = [...segments];
  let cur = root;
  let hops = 0;
  while (queue.length) {
    const part = queue.shift();
    if (WIN32 && part !== '..' && win32Unsafe(part)) return { status: 'unportable' };
    if (part === '..') {
      cur = dirname(cur);
      if (!inside(root, cur)) return { status: 'outside' };
      continue;
    }
    const next = join(cur, part);
    if (!inside(root, next)) return { status: 'outside' };
    let st;
    try {
      st = lstatSync(next);
    } catch {
      return { status: 'missing' };
    }
    if (st.isSymbolicLink()) {
      if (++hops > MAX_SYMLINK_HOPS) return { status: 'outside' };
      const target = readlinkSync(next);
      const abs = isAbsolute(target) ? resolve(target) : resolve(cur, target);
      if (!inside(root, abs)) return { status: 'outside' };
      queue.unshift(...relative(root, abs).split(sep).filter(Boolean));
      cur = root;
      continue;
    }
    if (queue.length && !st.isDirectory()) return { status: 'missing' };
    cur = next;
  }
  const st = lstatSync(cur);
  return st.isFile() ? { status: 'file', path: cur, size: st.size } : { status: 'not-file' };
}

/**
 * The home pages to check: `index.html` (served at `/`) and every `hreflang` alternate declared by `entry`
 * (x-default included, deduplicated). A declared alternate missing from `dist/` is reported.
 */
export function localizedHomePages(dist, entry = 'en/index.html') {
  const files = ['index.html', entry];
  const missing = [];
  const html = existsSync(join(dist, entry)) ? readFileSync(join(dist, entry), 'utf8') : '';
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    if ((attrOf(tag, 'rel') ?? '').toLowerCase() !== 'alternate' || !attrOf(tag, 'hreflang')) continue;
    let path;
    try {
      path = new URL(attrOf(tag, 'href')).pathname;
    } catch {
      continue;
    }
    const file = path === '/' ? 'index.html' : `${path.replace(/^\/+|\/+$/g, '')}/index.html`;
    if (!files.includes(file)) files.push(file);
  }
  const present = files.filter((f) => existsSync(join(dist, f)) || (missing.push(f), false));
  return { files: present, missing };
}

/**
 * Violations for the image references of one page. Every reference is validated (URL, `srcset` grammar); each
 * file is resolved and weighed once. `alreadyWeighed`: dist-relative paths (`assets/x.webp`) whose weight an existing
 * check already reports, so the same oversized file is not reported twice (it is still resolved and must exist).
 */
export function checkImageCandidates({ html, file, dist, max, alreadyWeighed = new Set(), trailingSlash = false }) {
  const violations = new Set();
  const root = realpathSync(dist);
  let base;
  try {
    base = pageUrl(file, html, { trailingSlash });
  } catch {
    return [`${file}: <base href> is not a valid URL: image references cannot be resolved`];
  }
  const fileStatus = new Map();
  for (const el of imageElements(html)) {
    const refs = [];
    if (el.src !== undefined) refs.push({ url: el.src, from: `${el.from} src` });
    if (el.srcset) {
      const what = el.from === 'preload' ? 'preload imagesrcset' : `${el.from} srcset`;
      for (const p of srcsetProblems(el.srcset, { hasSizes: el.hasSizes })) violations.add(`${file}: ${what}: ${p}`);
      for (const c of el.srcset) refs.push({ url: c.url, from: what });
    }
    for (const { url, from } of refs) {
      if (url.trim() === '') { violations.add(`${file}: ${from} is empty`); continue; }
      const ref = resolveReference(url, base);
      if (ref.kind === 'external') continue;
      if (ref.kind === 'invalid') { violations.add(`${file}: ${from} ${url}: ${ref.reason}`); continue; }
      // File-level check: once per resolved path (the first reference names it in the message).
      const key = ref.segments.join('/');
      if (fileStatus.has(key)) continue;
      const res = resolveInDist(root, ref.segments);
      fileStatus.set(key, res);
      if (res.status === 'outside') violations.add(`${file}: ${from} ${url} resolves outside dist/`);
      else if (res.status === 'unportable') violations.add(`${file}: ${from} ${url} has a path component Windows would rewrite`);
      else if (res.status === 'missing' || res.status === 'not-file') violations.add(`${file}: ${from} ${url} references a missing file`);
      else if (res.size > max && !alreadyWeighed.has(key)) {
        violations.add(`${file}: ${from} ${url} is ${(res.size / 1024).toFixed(0)} KB > ${max / 1024} KB (every responsive variant counts: resize or recompress it)`);
      }
    }
  }
  return [...violations];
}
