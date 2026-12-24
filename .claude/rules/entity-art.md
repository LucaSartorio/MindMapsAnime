---
paths:
  - "scripts/art/**"
  - "scripts/{entity-art,vite/entityArtPlugin}.ts"
  - "src/components/common/EntityImage.tsx"
  - "src/utils/{entityImage,worldCursor}.ts"
  - "src/data/*/{looks,art,fruitLooks}.ts"
  - "src/assets/**"
---

# Entity images & portraits — constraints

How it works: `docs/ARCHITECTURE.md` › Entity images and portraits.

- **Original geometry only**: portraits, techniques, fruits, emblems, places and arcs never reproduce official artwork; no
  image is downloaded or traced. Real images only as licensed drop-ins `src/assets/worlds/<slug>/{characters,jutsu,
  clans,locations,arcs}/<entityId>.<ext>` (auto-discovered).
- **Style**: anime line (black outline, flat colours, one hard shadow), close to the known design; never photorealistic.
- **Build time only**: drawings are SVG files made by `scripts/art/` + `scripts/vite/entityArtPlugin.ts`; `src/` code
  never imports the engine, `looks.ts`, `art.ts` or `fruitLooks.ts` (`EntityImage` is a plain lazy `<img>`).
- **Data**: one line per entity in `src/data/<world>/looks.ts` (characters) and `art.ts` (abilities, emblems, places,
  arcs); unknown ids, marks or symbols stop the build. A trailing `?` on the id = look not documented with certainty.
  No line → automatic neutral drawing: a new world needs no component edit.
- Fruit looks (`fruitLooks.ts`): only for fruits the series actually shows, translated from textual descriptions;
  never invent a canonical-looking design.
- Every main/major character has its own line. Counts: `npm run data:coverage` and `scripts/entity-art.ts --report`.
- After editing drawings, look at them (rendered sheet or page); a green build does not prove they look right.
