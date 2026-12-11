# Map zoom: cluster node churn (2026-12-11)

Branch `claude/cool-dijkstra-3cz2mo`, base `main` @ `07adbc6`. Lab only (CPU 4× via CDP, Event Timing API, same
machine, builds served side by side and alternated per run). Field data (Speed Insights / CrUX) not available here.

## Status of the 2026-12-04 open findings (re-measured on `main`)

| Finding | 2026-12-04 | Now | Classification |
|---|---:|---:|---|
| F-09 pin tap `/en/naruto/map` (desktop) | 280-296 ms | 120-136 ms (pres. ~110) | FIXED (focus store `mapPinFocus.ts` + modal after paint, landed after the audit) |
| F-10 `/en/one-piece/map` image in HTML | 738 KB raster | 15 KB progressive `srcset` | FIXED (progressive raster) |
| Heaviest `/map` image (JJK SVG, 384 KB raw) | — | 46 KB brotli on the wire | ACCEPTED (budget counts raw bytes) |

A/B of CSS hypotheses (pin label `backdrop-blur`, pin `transition`s): no effect beyond noise → not changed.

## Cause found

`clusterLocations` named clusters `__cluster-${cellX}:${cellY}` on a grid of `54 / zoom` world units. Every quantized
zoom step (0.05) changed every key, so React Flow unmounted, remounted and re-measured every cluster even when its
members were unchanged. One zoom-in click on the One Piece map (desktop) mounted 56-92 and removed 45-87 nodes out of
~100. Fix: cluster id = `__cluster-` + smallest member id (unique, clusters partition the locations); the existing
`samePinNode` cache then keeps unchanged clusters as the same node. Grouping and visuals are identical.

## Results (median; 5-7 alternated runs)

| Metric | Before | After | Method |
|---|---:|---:|---|
| Nodes mounted per zoom-in, One Piece desktop (3 clicks) | 59 / 56 / 92 | 42 / 78 / 71 | MutationObserver on `.react-flow__nodes` |
| Nodes mounted per zoom-in, One Piece mobile (3 clicks) | 34 / 44 / 43 | 23 / 25 / 28 | idem |
| Long tasks, 4 zoom-ins, One Piece mobile | 418 ms | 283 ms | `longtask` observer |
| Long tasks, 3 zoom-ins, One Piece desktop | 494 ms | 446 ms | idem |
| INP-like worst, 4 zoom-ins, mobile | 208 ms | 176 ms | Event Timing |
| INP-like, 1 zoom-in, desktop | 208-272 ms | 200 ms | idem (noisy) |
| INP-like, pin tap Naruto desktop | 120 ms | 128 ms | idem (within 8 ms granularity) |
| `perf:budget` | OK | OK, identical | `npm run smoke` |

The gain is real but modest: memberships still reshuffle at most zoom steps, because the grid is anchored at (0,0)
and on a wide map the cell boundaries far from the origin move by more than one cell per 0.05 step.

## Tested and NOT adopted: octave (quadtree) grid

Cell snapped to powers of two of the zoom (screen cell 38-76 px) → nested grids, no reshuffle inside an octave.
Desktop 1 zoom-in 208 → 112 ms, 3 zoom-ins 248 → 120 ms, long tasks → 0; mobile 4 zoom-ins worst 208 → 160 ms. But a
single zoom-in from the default mobile view got worse (112 → 152 ms: every cluster splits at once on the octave
boundary), the overview is more cluttered (55 pins vs 38 on desktop), and zooming in reveals no new pins until 2×.
Needs a product decision and the `scripts/mapgen/sololeveling.py` clustering replica kept in sync; left as an option.

Rollback: revert the commit that introduced this report (one file of code, `src/lib/clusterPins.ts`).
