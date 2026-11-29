# Ichiraku Ramen (Naruto) — 3D scene ledger

- scene id: `naruto-ichiraku-ramen` · location id: `loc-konoha-ichiraku` · status: **available** (public since
  2026-11-29, at creation) · rights: **owner-approved — not verified**
- files: `src/features/explorer3d/worlds/naruto/ichiraku-ramen/{config,scene}.ts`; new generic zone kind `counter`
  (`types.ts` + `explorer3d.zoneKinds.counter` in the six locales); browser scenarios in `scripts/test-3d.ts` §8c

## Milestones
| # | Milestone | State | Notes |
|---|---|---|---|
| 1 | sources + scope | done | dataset links checked; Teuchi and Ayame added to the location's `characterIds` (their own `locationIds` already pointed here); anime references from public YouTube clip thumbnails; licensed replica photo as supplementary |
| 2 | exterior + observation | done | 4 visual iterations (below), high + low checked |
| 3 | exploration | done | street, counter side and kitchen walkable; stools, counter, kitchen fixtures, lantern, poles, houses block; staff passage at the right end of the counter |
| 4 | hotspots + integration | done | 4 hotspots (Naruto, the event, Teuchi, Ayame); manifest + ungated loader |
| 5 | optimization + budgets | done | see measurements; real-device FPS still to measure |
| 6 | publication | done | owner request with the creation command (2026-11-29): published directly, the owner reviews afterwards |

## Publication (2026-11-29)
The owner asked to publish the scene immediately ("Mettilo già approvato, così nel caso ti correggo qualcosa, ma almeno
è già rilasciato"). Recorded as `rights: 'owner-approved'` with `provenance.publication` in `config.ts`: a publication
decision, **not** a rights clearance. Open questions:
- no licence or permission from the rights holders of Naruto has been requested or verified;
- no legal review of whether a recognizable 3D reconstruction of the setting fits the site's fan-reference use;
- the shop name and "ramen" are lettered on the noren and the lantern (as in the anime): a trade-dress question;
- anime references are fan-uploaded video thumbnails, looked at only; the licensed replica is a later real-world build;
- published without a prior owner review of the renders (owner decision).
Rollback: manifest back to `prototype`, loader re-gated with `__EXPLORER_3D_PROTOTYPES__`, `rights: 'pending-owner-review'`
without `publication` (one commit; the build drops the scene again).

## Dataset links (hotspots may only use these)
- location `loc-konoha-ichiraku`: `characterIds: [char-naruto, char-teuchi, char-ayame]` (Teuchi/Ayame added in this
  milestone; both `verified`, their `locationIds` already listed the shop), `referenceStatus: verified`, no `arcIds`.
- events with `locationId: 'loc-konoha-ichiraku'`: `ev-naruto-meets-ichiraku` (ch. 1 / ep. 1).
- Used: all four. Not available: Iruka (not linked to the location in the dataset; a data change for `anime-data-curator`
  if wanted), any arc.

## Scope & plan
Street-front shop in the ground floor of a two-storey Konoha house, open front over the whole width. Exterior masses:
house (8 × 5.2 m), upper storey over the back 3 m with a gable roof of dark tiles, roof terrace with rails and two water
tanks over the front; sloping teal canopy with red lanterns; noren row "ラーメン一楽"; big paper lantern "一楽".
Interior: red-salmon counter (1 m) with 6 stools, kitchen behind (stove + 3 stock pots + hood, sink, bowl shelves,
menu tags, prep table). Surroundings: packed-earth street (11 m), 7 neighbouring houses (gable or flat roof with tank),
wooden poles with wires, forest rows. Budgets: draw calls ≤ 100 (low) / ≤ 200 (high), triangles ≤ 100k / ≤ 300k.
Only existing primitives (`PartBuilder`, `GeometryBatch`, `gableRoof`, `createSky`, `createDaylight`) + three small
canvas textures for the lettering; no engine change.

## References (looked at only — never committed, embedded or traced)
| Source | Kind | Shows | Used for | Confidence |
|---|---|---|---|---|
| Dataset (`loc-konoha-ichiraku`, `ev-naruto-meets-ichiraku`, `char-teuchi`, `char-ayame`, long description) | text | Teuchi and daughter Ayame run it; Iruka takes Naruto there; destroyed by Pain and rebuilt | hotspots, Part I look | high |
| Public YouTube thumbnails (`i.ytimg.com/vi/<id>/…`) of `nGLX473hoTo` (Naruto ep. 1 clip, auto frames hq1-3 + maxres) | anime | the shop at night from above: two-storey house with a dark tiled roof on a street corner, lit open front with a row of noren lettered in red (ラーメン一楽); Naruto at the counter with the noren behind | massing, roof, noren lettering | high |
| · `oql5FOzs24M` (Naruto, Iruka and Naruto eat ramen; sd + auto frames) | anime | Iruka and Naruto in front of cream noren with big red 一/楽; inside: salmon-red counter top and front, ochre wall, vertical menu tags (ビール, コーラ…), a price board | counter colour, lettering, menu tags | high |
| · `p_oaCqwexFs` (Kakashi/Team 7 at Ichiraku; maxres + auto frames) | anime | low angle past the noren: sloping grey-blue slatted canopy, rails and cylindrical water tanks on the roof; Team 7 at the red counter with chopstick holders and condiments | canopy, terrace rails, tanks, counter props | high |
| · `V_pFH8cAr0E` (Shippuden, "dipping noodles"; auto frames, 120 px) | anime | Teuchi and Ayame behind the counter under a metal hood, a 一楽 poster | kitchen hood | medium (tiny frames) |
| · `cqCwXbpgaB4` (Shippuden clip, auto frames) | anime | Ayame (white, headscarf) and Naruto at the counter, warm lamps, red counter | lamps, palette | high |
| Licensed replica storefront, Nijigen no Mori (Awaji): photo `naruto13-1.jpg` on the operator's article "Real-life Ichiraku Ramen Shop from Naruto on Awaji Island" (en.awajiisland.pasonagroup.co.jp) | official real-world replica (supplementary) | green standing-seam canopy, cream noren with red ラーメン, big white lantern with 一楽, red counter shelf, wooden lower front, small red lanterns along the roof edge | canopy colour/seams, lantern, red lanterns | medium (later build, not the anime) |

Not used: Boruto-era clips (`M5N3TWGthE8`, `rpgCiBQvif4`: the rebuilt, modern shop), fan dioramas and fan 3D models
(`KxSiA1Voadc`, `V5FY8zo7JZc`), game footage, cooking videos, the LEGO Ideas proposals.

Blocked or unreadable sources: none hit (fan wikis were not tried; the previous ledgers record them as HTTP 403).

## Visual iterations
| # | Captures (scratch dir) | Main differences vs references | Changes | Result |
|---|---|---|---|---|
| 1 | `it1` | default camera inside the house opposite; counter deep crimson (refs: salmon-red); lettering thin; the street ends in bare ground | — | baseline |
| 2 | `it2` | camera among tree crowns; counter still dark in shade | open lot opposite the shop (camera there), bolder lettering (fill + stroke), tree rows at both street ends | kept |
| 3 | `it3`, `it3low` | menu tags hidden on a side wall; counter dark only where the ceiling shadows it (low: correct salmon) | menu tags on the back wall over the bowl shelves; lighter counter; camera in the street | kept |
| 4 | `it4` | counter darkened by the received shadow on high | counter in its own batch that casts but does not receive shadows; more frontal default camera | kept: counter reads salmon-red on every level |

## Canon vs interpretive
| Element | Status | Why |
|---|---|---|
| Open front with a row of cream noren lettered in red (ラーメン一楽) | canon | ep. 1 frames |
| Red/salmon counter with stools under the noren, chopstick holders, condiments | canon (stylized) | ep. 1, Part I frames |
| Kitchen right behind the counter: stock pots, metal hood, ochre walls, vertical menu tags | canon (stylized) | Part I / Shippuden frames |
| Two-storey village house, dark tiled roof | canon | ep. 1 night frame |
| Sloping metal canopy, rails and water tanks on the roof | canon | `p_oaCqwexFs` frames |
| Teal colour and standing seams of the canopy, big 一楽 paper lantern, string of small red lanterns | replica (supplementary) | licensed replica photo |
| Every dimension, 6 stools, the staff passage, kitchen fixture layout, upper storey and terrace arrangement, menu labels | interpretive | not shown in measurable detail |
| Neighbouring houses, open lot, poles and wires, forest rows | interpretive | generic Konoha street |
| Part I look (the rebuilt Boruto-era shop is not modelled); no character figures | choice | the dataset's Part I event; characters are hotspots only |

## Measurements (fingerprint `f59cfdb8ac10416fc98f`, 2026-11-29; Cloud container, Chromium headless + SwiftShader)
| Metric | low | high | method |
|---|---|---|---|
| Draw calls / triangles (exterior views) | 10 / 14.7k | 23 / 131k (budget: mobile 50-100k, desktop 100-300k) | `capture:3d` (dev server), last frame |
| Draw calls / triangles at open (auto level on SwiftShader = low) | 15 / 14.9k | — | `test:3d` (48/48 passed) |
| Scene chunk | 22.2 KB raw / 9.0 KB gzip / 7.9 KB brotli | | `benchmark:3d:bundle` (production build, scene public) |
| Shared chunks | viewer 17.8 KB gzip, three.js 142.0 KB gzip, `environment` 7.9 KB gzip (unchanged) | | same |
| 3D bytes on ordinary pages | 0 | | `test:3d` §1, `smoke` |
| FPS on real devices | not measured | | manual step for the owner |

`benchmark:3d` (click → usable viewer) was not re-run: it measures the Baratie path and needs a flag-on `dist/`, which
the closing `smoke` build replaced; `test:3d` recorded the open timings for this session instead.

## Open issues / next step
- Rights: published by owner decision, not verified (see "Publication").
- Owner review of the renders (requested after publication): proportions, canopy colour (replica teal vs anime
  grey-blue), lantern placement, whether to show the Boruto-era shop instead.
- Iruka hotspot would need a dataset link (`anime-data-curator`).
- Real-device FPS (manual).
