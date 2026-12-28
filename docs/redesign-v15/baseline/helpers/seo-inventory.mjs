// SEO inventory from dist/: URL list hash per locale, canonical/hreflang/robots counts, sitemap URLs. Usage: node seo-inventory.mjs <dist> <out.json>
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
const dist = process.argv[2];
const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(join(d, e.name)) : [join(d, e.name)]);
const html = walk(dist).filter((f) => f.endsWith('.html'));
const byLang = {}; const sum = { pages: 0, indexable: 0, noindex: 0, selfCanonical: 0, canonicalElsewhere: 0, missingCanonical: 0, withHreflang: 0, hreflangLinks: 0, jsonLd: 0 };
const urls = [];
for (const f of html) {
  const s = readFileSync(f, 'utf8'); const rel = '/' + relative(dist, f).replace(/(^|\/)index\.html$/, '').replace(/\.html$/, '');
  const lang = rel.split('/')[1] || '(root)'; byLang[lang] ??= { pages: 0, indexable: 0 };
  byLang[lang].pages++; sum.pages++;
  const robots = /<meta name="robots" content="([^"]*)"/.exec(s)?.[1] ?? '';
  const canon = /<link rel="canonical" href="([^"]*)"/.exec(s)?.[1];
  const noindex = /noindex/.test(robots);
  if (noindex) sum.noindex++; else { sum.indexable++; byLang[lang].indexable++; }
  if (!canon) sum.missingCanonical++; else if (new URL(canon).pathname.replace(/\/$/, '') === rel.replace(/\/$/, '') || (rel === '/' + lang && new URL(canon).pathname === rel)) sum.selfCanonical++; else sum.canonicalElsewhere++;
  const hl = s.match(/<link rel="alternate" hreflang="/g)?.length ?? 0; if (hl) { sum.withHreflang++; sum.hreflangLinks += hl; }
  if (s.includes('application/ld+json')) sum.jsonLd++;
  urls.push(`${rel}\t${noindex ? 'noindex' : 'index'}\t${canon ?? ''}`);
}
urls.sort();
const sitemaps = walk(dist).filter((f) => /sitemap.*\.xml$/.test(f));
const smUrls = sitemaps.flatMap((f) => [...readFileSync(f, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
const out = { htmlPages: sum, byLang, urlListSha256: createHash('sha256').update(urls.join('\n')).digest('hex').slice(0, 16),
  sitemaps: { files: sitemaps.map((f) => relative(dist, f)).sort(), locEntries: smUrls.length, pageLocs: smUrls.filter((u) => !u.endsWith('.xml')).length,
    pageLocSha256: createHash('sha256').update(smUrls.filter((u) => !u.endsWith('.xml')).sort().join('\n')).digest('hex').slice(0, 16) } };
writeFileSync(process.argv[3], JSON.stringify(out, null, 1) + '\n'); console.log(JSON.stringify(out));
