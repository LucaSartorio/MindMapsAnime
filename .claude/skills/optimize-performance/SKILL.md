---
name: optimize-performance
description: Measure then improve performance (bundle/chunks, images, lazy loading, hydration, React/map rendering, build time, mobile) with baseline and after numbers. Use for "migliora le performance", "reduce bundle".
argument-hint: [target: bundle|map|hydration|images|build|mobile|3d|all]
---

# Optimize performance: $ARGUMENTS

Owner: `qa-performance-engineer` measures; `frontend-specialist` / `map-engineer` implement. No claim without two
measurements taken the same way.

1. **Baseline** (pick what the target needs, save numbers in the scratchpad):
   - bundle: `npx vite build` → sizes of entry, vendor, map route and lazy chunks (gzip column);
   - build: `/usr/bin/time -v npm run build` (wall time, max RSS) or individual steps (`npm run prerender`);
   - runtime: Playwright script in the scratchpad on `npm run preview:static` (`performance.now()` around
     interactions, `PerformanceObserver` for long tasks, React commit counts via a temporary profiler only if needed);
   - images: list the largest files (`find public/assets -type f -size +200k -exec ls -lh {} +`). Never run
     `npm run optimize:images` (destructive: deletes originals, needs `sharp`, PERF-02); map rasters go through
     `python3 scripts/optimize-map-images.py` (selective, non-destructive) only after a baseline.
   - 3d (a scene of `src/features/explorer3d`): `npm run test:3d` once (flag-on build), then `npm run benchmark:3d`
     (open ms, build ms, draw calls, triangles, frame time), `npm run benchmark:3d:bundle` (chunk gzip/brotli,
     eager JS per page) and `npm run benchmark:3d:lab` (ordinary pages: LCP/CLS/TBT, 3D requests = 0). Budgets and
     levers: `docs/3D_EXPLORER.md`; geometry changes go to `3d-world-engineer`.
   - budgets: `npm run perf:budget` is the **blocking** last step of `npm run build` (reads `dist/` only, ~1 s;
     `-- --report` prints the per-page table). Budgets live in `scripts/perf-budget.mjs` = measured maxima + ~10 %;
     raising one needs a justification in the PR, never to get green. It is a guard, not a measurement.
   - interactions (INP-like): `npm run perf:interactions` on a running `npm run preview:static` (env `BASE`, `RUNS`=3,
     `CPU`=4; argv = scenario list). Event Timing API under CDP CPU 4×; **never a gate**. Compare builds on the same
     machine, alternating, ≥ 3 runs. Options and scenarios: header of `scripts/perf-interactions.mjs`.
   - Lighthouse (not a dependency): `CHROME_PATH=<Chromium path from .claude/rules/testing.md> npx lighthouse@12 <url>
     --form-factor=mobile` (and `--preset=desktop`) `--chrome-flags="--headless --no-sandbox"`; never install a
     browser; **median of 3** per form factor. `scripts/serve-static.ts` does not compress: a brotli/gzip proxy in
     front (scratchpad helper, not a repo script) or bytes are overstated. Simulated (Lantern) throttling counts
     high-priority modulepreloads for FCP and every request started before LCP for LCP, so it can blame fixes that
     help in reality: confirm in real Chromium with CDP CPU 4× + network 1.6 Mbps / 150 ms (a scratchpad helper, not
     in the repo). Lighthouse `--throttling-method=devtools` also throttles for real but with its own values
     (562.5 ms / 1.44 Mbps mobile): don't compare it with CDP runs.
   - map previews: `python3 scripts/map-previews.py [--check]` regenerates
     `src/assets/worlds/map-previews/<stem>-{480,800,1080,1280,1920}w.webp` (landing srcset + first view of `/map`); run
     it after a main map raster changes, `--check` verifies; not in CI. A new main raster over ~150 KB: add it to
     `TARGETS` in the script first.
   Lab numbers ≠ field data (LCP/INP/CLS for real users live in Vercel Speed Insights, not in the repo).
2. **Find the cause** before changing code (largest module in the chunk, unnecessary eager import, re-render on
   every zoom tick, unmemoized dataset scans, oversized SVG/PNG).
3. **Change one thing at a time**, keep readability; respect SSR/hydration (lazy chunks go through `lazyWithPreload`
   in `src/routes/lazyPages.tsx` so pre-render keeps working).
4. **Re-measure** with the same command; keep the change only if it helps and nothing regresses (`npm run smoke`,
   which runs the full build first, `perf:budget` included: no separate `npm run build`).
5. **Report** table: metric · baseline · after · delta · method; regressions; rollback note (commit to revert).
   Dated reports go in `docs/performance/` (see `2026-12-04-performance-recovery-audit.md`).

## Lessons (2026-12-04 audit; check before re-inventing)
- A world dataset `modulepreload` must not be high priority before the CSS: `scripts/prerender.ts` sets
  `fetchpriority="low"` on it, except on `/map` (there low priority delayed hydration ~320 ms, no LCP gain).
- Navigations are React transitions (`future.v7_startTransition` in `src/routes/AppRouter.tsx`) with immediate
  feedback from `NavigationProgress`: keep new routing code inside that model.
- Memoizable per-dataset work (e.g. `buildWorldGraph`) is warmed in `requestIdleCallback` (`WorldRoute.tsx`), not on
  the first tap.
- `/map` LCP (F-10): the static preview, its preload and the React Flow preview layer share `mapViewImage`
  (`src/seo/images.ts`) → one viewport-sized candidate; the full raster loads after hydration and replaces the
  preview once decoded. Keep the three in sync (smoke checks "candidati scaricati"). AVIF re-encoding of the main
  rasters and tiling were measured and rejected (`docs/performance/2026-12-04-map-lcp-f10.md`).
- Images ≤ ~3× their displayed size (retina headroom); the budget only caps home `<img>` weight (≤ 64 KB), the rest is on you.
