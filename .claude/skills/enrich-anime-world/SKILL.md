---
name: enrich-anime-world
description: Fill data gaps of an existing world (relations, thin pages, unplaced events, chapters, unverified data, portraits) in prioritized verified batches. Use for "completa i dati di <anime>", "enrich <world>".
argument-hint: <world> [focus: characters|locations|events|arcs|factions|abilities|relations|portraits|verification]
---

# Enrich world: $ARGUMENTS

Data only: never creates 3D scenes (that is `/create-3d-location`, on explicit request). If a location has a
scene (`src/features/explorer3d/launcher/manifests.ts`), keep the ids its hotspots use; `npm run validate:3d` checks them.

`<slug>` = the `slug` of the requested world in `src/data/worlds.ts` (match slug, `urlSlug` or a localized title;
scripts reject titles, `coverage:chapters` silently ignores a `urlSlug`); the rest of the request is the focus.

1. **Measure (deterministic, cheap):** `npm run data:coverage -- <slug> --json --limit 40`, `npm run validate:data`
   (errors/warnings for this world), `npm run coverage:chapters -- <slug>`. Read `docs/world-pipeline/<slug>.md` if it
   exists (previous batches, ledger). Do not open whole dataset files: grep for the ids you need.
2. **Prioritize** (write the plan in 5-10 lines, ask nothing unless scope is ambiguous):
   narrative importance (main/major first) > broken or missing relations that hurt the map (events without
   place, places without events, characters tied to no place) > thin pages that real content can lift above the
   SEO threshold > chapter gaps in the story > needs_verification items > portraits/art.
   Usefulness for maps, social journeys and SEO beats the raw number of new entities. Never pad text to pass a threshold.
3. **Batches** of one kind or one arc (≈ 10-30 entities), delegated to `anime-data-curator` with the exact ids and
   gaps to address. Each batch: research/verify → edit using the world's existing files/kits → `npm run validate:data`
   → `npm run validate:i18n` → `npm run seo:slugs` + `npm run i18n:index` if entities were added → `npx tsc -b` → re-run
   `data:coverage` to prove the delta → update the manifest (create it from `docs/world-pipeline/README.md` if
   missing) → commit.
   **Editorial check before each commit**: the "Editorial hygiene" rule in `data-integrity.md` (who kills or dies,
   origin chapters) and pronoun ambiguity in long sentences ("until she is sealed").
4. World published in es/fr/de/ja (`translatedLocales` in `worlds.ts`): new or edited narrative text makes the overlays
   stale (those pages are noindex until 100 % translated). After the last text edit, run `/sync-translations` for
   each language in the same PR.
5. **Finish:** bring the branch up to date with `main` (`git fetch origin main`; branch already pushed →
   `git merge origin/main`, else rebase; never force-push). Then `npm run social:catalog`
   and commit `tools/social-engine/catalog/*.json`, except when
   `git diff -I '"generatedAt"' --quiet -- tools/social-engine/catalog/` succeeds (only timestamps changed): then
   `git checkout -- tools/social-engine/catalog/` (they only conflict with the daily automations)
   → `npm run social:validate` → `npm run build`, or `npm run smoke` instead if map or pin data changed. New nation
   tags need a label in `src/lib/tagLabels.ts` (`i18n:audit` blocks the build). On a `[baseline]` growth warning of
   `seo:check`: quality-check the new pages, `npm run seo:baseline`, commit it and explain it in the PR. Report gap counts before → after
   (from data:coverage), entities added/edited, sources, remaining needs_verification and disputes, SEO impact
   (indexable before → after), checks run.
