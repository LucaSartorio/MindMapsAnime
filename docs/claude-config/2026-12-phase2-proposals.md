# Phase 2 / SEO batch 1 config proposals, base 66f7754

Produced by `configuration-manager` (optimize mode). The skill changes (`enrich-anime-world`, `seo-opportunities`,
`optimize-performance`) are applied in this PR. Everything below is owner-level (CLAUDE.md, rules) or depends on the
unmerged performance PR (`perf2-map`): none of it is applied. Each item was checked against the base rules and is
not already present (superseded: see "Status" below, all applied in PR #391). Source of the facts: Performance Recovery Phase 2 and SEO content batch 1 reviews.

## a) `CLAUDE.md`

`CLAUDE.md` is 10790 chars (`claudeMdChars` of `claude:bench`); the policy §7 limit of 2 % applies to startup
context (`startupChars` 15271), so ~170 chars is ≈ 1.1 %. The two requested command lines are merged into the matrix
row: `perf:budget` already runs inside `build`, and the standalone `perf:interactions` line below is optional (~+85
chars, ≈ 1.7 % in total, still under 2 %).

```diff
-npm run build            # validate:data → … → i18n:audit → vite (+3D chunk guard) → SSR → prerender → seo:check (ALL blocking)
+npm run build            # validate:data → … → i18n:audit → vite (+3D chunk guard) → SSR → prerender → seo:check → perf:budget (ALL blocking)
@@ validation matrix, before the `.claude/` config row
+| Performance (chunks, images, hydration, map render) | build (`perf:budget`) → `perf:interactions` A/B + Lighthouse median of 3 (`/optimize-performance`) |
```

Optional: `npm run perf:interactions  # INP-like A/B on preview:static; never a gate` in Commands.

## c) `.claude/rules/data-integrity.md`

After the "Write every new narrative text in both `it` and `en`" bullet. If adopted, shorten the
`enrich-anime-world` editorial check to a pointer to this rule (no duplicate text):

```diff
+- **Editorial hygiene**: narrative text never refers to the site or dataset ("in the dataset", "sources consulted");
+  no approximate chapter/episode refs (omit rather than guess); verify deaths, defeats and who-does-what.
```

## d) `.claude/rules/frontend.md`

In the routing/store bullet list:

```diff
+- **Navigation** runs in React Router `future.v7_startTransition` (`AppRouter.tsx`) with `NavigationProgress` for
+  immediate feedback; shared UI must not reintroduce synchronous route swaps.
```

## Apply with/after the performance PR (perf2-map)

`worldMapProgressive` and `src/components/map/mapZoomScale.ts` exist only on the unmerged branch `perf2-map`
(`git grep` there: scripts/prerender.ts, InteractiveWorldMap.tsx, MapNode.tsx, MapClusterNode.tsx,
WorldMapBackground.tsx, entry-server.tsx, MapPage.tsx, seo/images.ts), not on this base. Apply both items below only
once those paths exist, so no instruction cites a missing file. (b) `maps.md` needs the owner's approval; the
`optimize-map` text goes through a later `/auto-config` run after the merge.

### b) `.claude/rules/maps.md` (after the "Composition" bullet)

```diff
+- **Progressive raster**: the prerender preload, the static preview and the React Flow `<img>` use the same
+  `srcset`/`sizes` (one request, `worldMapProgressive`); load the full raster only after `decode()` when zoom needs
+  more pixels or on the first gesture.
+- **Counter-scale** is written through the registered wrappers of `src/components/map/mapZoomScale.ts` on each
+  quantized zoom step; never a CSS variable on the container (measured +100 ms style recalc per pin click).
```

### `.claude/skills/optimize-map/SKILL.md` (insert before step 5 "Report")

```diff
+**Verified patterns (2026-12-04, measured; check before re-inventing)**: the map raster is progressive
+(`worldMapProgressive` previews): the prerender preload, the static preview and the React Flow `<img>` carry the
+same `srcset`/`sizes` strings (one request); swap to the full raster only after `decode()`, when zoom needs more
+pixels or on the first gesture. Pin counter-scale goes through registered wrappers
+(`src/components/map/mapZoomScale.ts`) written on each quantized zoom step, not a CSS variable on the container
+(measured: +100 ms style recalc per pin click, no net gain). Measure with CDP `Performance.getMetrics`, A/B in
+alternating rounds, median.
+
 5. **Report**
```

## Status (2026-12-05)

The performance PR (#392) is merged and every identifier cited above resolves on `main`. The owner approved (a)-(d)
explicitly in the session of PR #391 (ask prompt, 2026-12-05); they were applied there from the main session, since
`config-path-guard.mjs` keeps `CLAUDE.md` and `.claude/rules/` out of the manager's reach.

| Item | Status |
| --- | --- |
| a) `CLAUDE.md` | applied (owner approval 2026-12-05, PR #391), optional `perf:interactions` line included |
| b) `.claude/rules/maps.md` | applied (owner approval 2026-12-05, PR #391) |
| c) `.claude/rules/data-integrity.md` (+ `enrich-anime-world` pointer) | applied (owner approval 2026-12-05, PR #391); the skill keeps the example cases and the pronoun check, which the rule does not carry |
| d) `.claude/rules/frontend.md` | applied (owner approval 2026-12-05, PR #391) |
| `optimize-map` "Verified patterns" paragraph | applied (drafted by `configuration-manager`, committed with the items above in PR #391) |

## Notes

- Posture: no privilege-bearing key changed; the applied skill edits touch bodies only.
- The `enrich-anime-world` `generatedAt` exception does not contradict `data-integrity.md` "Derived artifacts"
  (that text covers conflicts: keep `main`'s version and re-run); it adds restoring a no-op regeneration.
- The overlay-refresh step references `i18n.md` instead of repeating the extract/merge commands.
- Reviewer: check that every identifier cited above resolves on the branch where it lands.
