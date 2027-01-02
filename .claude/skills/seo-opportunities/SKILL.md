---
name: seo-opportunities
description: Find and rank SEO issues and opportunities (thin/noindex, orphans, internal links, /es /fr /de /ja translation gaps, titles, sitemap/hreflang/canonical) without inventing traffic data. Use for "controlla il SEO".
argument-hint: [world] [quick] [path-to-search-console-export(.csv|dir)] [--split YYYY-MM-DD]
---

# SEO opportunities: $ARGUMENTS

Owner: `seo-growth-engineer` (read `.claude/rules/seo.md`, `docs/SEO.md`). Never change thresholds, slugs or the
index/noindex policy to "win" pages.

**Mode**: FULL (default, all of step 1) unless the arguments contain the word `quick`. A request for a complete
check, a release, or anything about canonical/hreflang/sitemap/titles/links in the HTML is always FULL. QUICK skips
`npm run build` and the `dist/` sample: it uses `data:coverage` (incl. its per-category indexable counts),
`i18n:status`, `translatedLocales` and `test:seo`, and every item that needs the generated HTML (canonical, hreflang,
sitemap, duplicate titles, broken links, the prerender per-language summary) is reported as
`not verified — needs FULL`, never as verified or absent.

1. **Facts from the repo** (no Google data unless the owner provides an export path in the arguments; `<slug>` /
   `<urlSlug>` come from `src/data/worlds.ts`, titles are rejected):
   - `npm run data:coverage -- <slug>` → thin pages per category, orphans;
   - `npm run i18n:status` (es; others: `-- --locale fr|de|ja`) + `translatedLocales` in `worlds.ts` → pages
     blocked from /es /fr /de /ja indexing;
   - `npm run test:seo`; then `npm run build` → `seo:check` output (canonical, hreflang, duplicate titles, broken
     links), prerender per-language indexable summary;
   - sample `dist/<lang>/<urlSlug>/...` HTML (grep `<title>`, `rel="canonical"`, `hreflang`) only for suspicious pages;
   - `[baseline]` lines of `seo:check` (mass changes vs `scripts/seo-baseline.json`): a regression is a verified issue.
2. **If an export (CSV or folder) is given**: `npm run seo:gsc -- <path> [--split YYYY-MM-DD] --out <scratch>/gsc.md`
   (Compare-mode UI exports in it/en, or API/BigQuery rows), then rank with its real impressions/clicks/positions:
   losses by page, query, template, language and world, position buckets, control group, lost pages that are now
   404/noindex in `dist/`. Never read the CSV by hand row by row; never estimate numbers it does not contain.
   For a traffic DROP follow the playbook in `.claude/agents/seo-growth-engineer.md` before proposing fixes.
3. **Classify every item**: `verified issue` (failing check / evidence in dist) · `opportunity` (data-backed: e.g.
   40 character pages just under the threshold whose relations exist) · `hypothesis` (needs field data).
   **Content-quality method** (thin/enrichment work): classify each entity page A-E from deterministic signals only
   (own `en` text chars, graph relations, events/arcs/places, inbound entity links, presence in the thin list).
   E = text < 80 and ≤ 4 relations (checked first, subset of the thin list); C = text < 120; B = text ≥ 120 but
   templated (4-word shingles, Jaccard ≥ 0.6 in the same world+category), or text < 180 with ≥ 8 relations, or
   ≤ 2 relations and text < 220; A = text ≥ 120 and no defect; D = derived journey canonicalized to its protagonist.
   Keep `noindex` (thin_content) pages in a separate bucket. When proposing an enrichment batch, also pick a matched control group of
   the same size and category, left untouched, so the owner can compare both in GSC at 28/60/90 days. Never claim
   traffic impact; list the GSC exports to pull and hand that list to the owner (never invent GSC data).
4. **Rank** by (pages affected × likely value) / effort; prefer fixes that improve real content and links
   (enrichment, relation groups, hub pages) over template text.
5. **Report** a table: item · class · evidence · pages affected · fix · owner skill (`/enrich-anime-world`,
   `/sync-translations`, `/optimize-map`). Implement only if the owner asks.
