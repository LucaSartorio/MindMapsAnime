---
name: add-anime-world
description: Create a new anime/manga world in resumable, verified batches (sources, canon perimeter, dataset, map, IT/EN, private until approved). Use for "aggiungi <anime>", "add <manga> world", or to resume one.
argument-hint: <world slug, url slug or title> [resume]
---

# Add an anime world: $ARGUMENTS

Goal: maximum **verifiable** coverage, never an artificial 100 %. The site must stay green after every batch and
the world stays unpublished (`status: 'coming_soon'`) until the publication gate (batch 12) passes.

## 0. Resolve and resume
1. Resolve the world against `src/data/worlds.ts` (`slug`, `urlSlug` or localized title). Registered as
   `coming_soon` (e.g. `frieren`): extend that entry, keep `id`/`slug`/`urlSlug` (permanent), review
   `config`/`theme`, fill `availableMapLevelIds`/default level in batch 2. Not registered: propose `slug`
   (lowercase, no dashes) + `urlSlug` (kebab-case) and confirm with the owner before writing. Already `available`:
   use `/enrich-anime-world`.
2. Open `docs/world-pipeline/<slug>.md`. If it exists, **resume** from its first batch not marked `done`; never redo a
   `done` batch. If it does not exist, create it from `docs/world-pipeline/README.md` (template section).
3. `npm run data:coverage -- <slug>` shows whether a dataset already exists.
4. `coming_soon` **with a loader in `registry.ts`** = "in progress": private everywhere, yet already checked by
   `validate:data` and `validate:i18n` (`data-integrity.md`), so `main` stays green batch after batch. SEO slug
   locks and thin-content checks start at publication (batch 12).

## 1. Discovery (no data written yet) → manifest sections "Scope" and "Sources"
- Identify the work: original title, Japanese title, author, publisher, years, adaptations (manga, anime series,
  reboots such as FMA 2003 vs Brotherhood, films, spin-offs). **Pick one canon perimeter** (usually the manga) and
  record how adaptations are flagged (`canonStatus`). Never merge incompatible continuities.
- **World title** (owner rule): the official title of each local edition (default: that of the base work, e.g. the
  manga), else keep the name the owner gave; record the sources (example: `docs/world-pipeline/tensura.md`).
- Map the work onto the real model (`src/types/index.ts`, `.claude/rules/data-integrity.md`): power system term
  and categories (`config.ability`), rank system, roles, nation/places/factions terms, map levels needed, which
  optional kinds make sense (teams, tournaments, battles, family, structure). Skip categories with no real use.
- Sources (preference order): official material → databooks/editorial → official adaptation material →
  reputable secondary sources → community wikis for discovery only. Respect licences, robots, rate limits; never
  bypass protections; never copy prose or images. Model memory is never a source.
- Research tools: delegate to `anime-data-curator` (WebSearch + WebFetch; a tool missing on this surface is silently
  dropped, so check what it used). Without web tools, in Claude Code Cloud the harness `web-fetch` agent type (not a
  repo agent, present only where WebFetch is missing) can read pages: hand URLs + facts to the curator. Otherwise
  stop at a source plan and say so: no data without a consulted source.

## 2. Batches (default order; adapt per world, one batch per step, each resumable)
| # | Batch | Owner | Exit check |
|---|---|---|---|
| 1 | `worlds.ts` entry (status stays `coming_soon`; `title`/`subtitle`/`description` it/en there, ja/fr/de/es in `src/data/worldTexts/<lang>.ts`), `WorldConfig`, theme, `metadata.author/publisher`, `src/data/<slug>/` skeleton + `index.ts` + loader in `registry.ts` | orchestrator (built-in `Plan` agent if config needs new shapes) | `npx tsc -b`, `npm run validate:data` |
| 2 | Map levels + map plan: original SVG via a new `scripts/mapgen/<slug>.py` on `kit.py` (or a clearly licensed asset) | map-engineer | generator runs, preview checked, viewBox recorded in `mapConstants.ts` |
| 3 | Main characters (main/major) | anime-data-curator | validate:data + validate:i18n |
| 4 | Places, nations/regions (pins from the generator) | anime-data-curator + map-engineer | validate:data, coordinates in range |
| 5 | Arcs/sagas in order | anime-data-curator | validate:data |
| 6 | Timeline events (with `mangaChapters`) | anime-data-curator | validate:data, `coverage:chapters -- <slug>` |
| 7 | Factions/teams/structure, relations, family | anime-data-curator | validate:data |
| 8 | Battles, tournaments, map markers (`markerTags.ts`) | anime-data-curator | validate:data |
| 9 | Power system (abilities) | anime-data-curator | validate:data |
| 10 | Routes/journeys, secondary characters, enrichment, `looks.ts` portraits + `art.ts` drawings | curator + frontend for art checks | data:coverage gaps reviewed |
| 11 | Translations: `{ it, en }` everywhere + es/fr/de/ja overlays (`/sync-translations`) | curator | validate:i18n, es/fr/de/ja `i18n:extract` → 0 texts |
| 12 | Publication gate (below), **only with owner approval** | orchestrator + qa-performance-engineer | build + smoke green |

Batch rules (`data-integrity.md`): ids with the world prefix (`char-<abbr>-…`), never renamed; narrative text
`{ it, en }`; uncertain → `referenceStatus: 'needs_verification'`; filler/anime-only/movie → `canonStatus`.

**Publication gate, in order:**
1. es/fr/de/ja overlays complete (batch 11 check) + `translatedLocales`: `npm run smoke` expects every published
   world on /es, /fr, /de and /jp (publishing without them needs an owner decision and a smoke change).
2. Flip `status: 'available'` → `npm run seo:slugs` + import `slugs.ts` → `npm run i18n:index` (both skip other
   statuses) → `npm run i18n:status -- --world <slug> --locale es`, then `fr`, `de`, `ja`: 0 missing/stale.
3. Remove it from `src/data/comingSoonArt.ts` (`heroes` and `covers`); replace its coming-soon `description`
   (`worlds.ts`, `src/data/worldTexts/`); add its news entry (`src/data/updates.ts` + `src/pages/updatesTexts.ts`);
   label its nation tags in `src/lib/tagLabels.ts`.
4. `npm run social:catalog` + `npm run social:schema` → `npm run social:validate`.
5. `npm run smoke` (includes the build) → check the new pages → `npm run seo:baseline` → commit the generated
   files → `seo-growth-engineer` spot check.

## 3. Checkpoint after EVERY batch (this is what makes the work resumable)
Update `docs/world-pipeline/<slug>.md`: batch status (`done` / `in-progress` / `blocked`), entity counts,
sources used, ledger entries for disputed/unverified facts, open errors, next step. Commit the batch
(`feat(<slug>): batch N - <what>`). The manifest + git history are the state, never the conversation.

## 4. Done / report
Report: entity counts per kind (from `npm run data:coverage -- <slug>`), verified vs needs_verification, sources,
gaps and disputes, map status, languages, SEO pages indexable vs noindex, checks run with results, residual issues.
Do not mark the world complete just because it compiles. Never publish (flip `status`) without the owner's go-ahead.
