# King Kai's Planet (Dragon Ball) — 3D scene ledger

- scene id: `dragonball-king-kais-planet` · location id: `loc-dbz-kaio-planet` · status: **available** (public since
  2026-11-29) · rights: **owner-approved — not verified**
- files: `src/features/explorer3d/worlds/dragonball/king-kais-planet/{config,scene}.ts`; new world-agnostic
  primitive `src/features/explorer3d/primitives/planet.ts` (+ dome floors in `engine/collision.ts`)

## Milestones
| # | Milestone | State | Notes |
|---|---|---|---|
| 1 | sources + scope | done | dataset links checked; fan wikis answer 403 (dropped); anime references from Kanzenshuu frames + public YouTube thumbnails |
| 2 | exterior + observation | done | 4 visual iterations (below), high + low checked |
| 3 | exploration | done (superseded by 7) | walkable top cap (40° from the pole) on a spherical dome floor; house, shed, well, bench, car and tree trunks block. `test:3d` found two bugs, both fixed: the tilted house's ring collider used the footprint at the top of the wall (player walked 0.4 m into the door) → footprint at body height; the road zone box was narrower than the walkable road |
| 4 | hotspots + integration | done | 6 hotspots on ids tied to `loc-dbz-kaio-planet`; prototype manifest + flag-gated loader |
| 5 | optimization + budgets | done | see measurements; real-device FPS still to measure |
| 7 | whole planet + house interior + road (owner request 2026-11-29) | done | radial-gravity walking on the whole sphere (`engine/sphereWalk.ts`); house rebuilt as the DBZ brick igloo with an open doorway and an interpretive interior (kitchen, table, bed); road redrawn as a sphere-hugging band with curbs |
| 8 | car, road fix, characters (owner request 2026-11-29) | done | car rebuilt as a red 1957 Bel Air convertible; two trees moved off the road (+ unit test: no tree on the band); King Kai, Bubbles and Gregory with halos between the car and the bench |
| 6 | publication | done | owner request 2026-11-29 ("mettilo disponibile") after the prototype renders: manifest `available`, loader ungated, `rights: 'owner-approved'` |

## Publication (2026-11-29)
The owner asked to make the scene available after reviewing the prototype renders. Recorded as
`rights: 'owner-approved'` with `provenance.publication` in `config.ts`: a publication decision, **not** a rights
clearance. Open questions:
- no licence or permission from the rights holders of Dragon Ball has been requested or verified;
- no legal review of whether a recognizable 3D reconstruction of the setting fits the site's fan-reference use;
- the fan wikis could not be read (HTTP 403): elements and the ~63 m size rely on search summaries and a fan estimate;
- anime references are fan-uploaded video thumbnails and Kanzenshuu frames, looked at only; no official production
  material was consulted;
- since 2026-11-29 the scene shows stylized figures of King Kai, Bubbles and Gregory (owner request): recognizable
  characters add their own rights question.
Moving to `rights: 'cleared'` requires these to be resolved by the owner. Rollback: set the manifest back to
`prototype`, re-gate the loader and `rights: 'pending-owner-review'` without `publication` (one commit; the build drops
the scene again).

## Dataset links (hotspots may only use these)
- location `loc-dbz-kaio-planet`: `characterIds: [char-dbz-goku]`, `arcIds: [arc-dbz-saiyan-saga, arc-dbz-cell-saga]`,
  `referenceStatus: verified`.
- events with `locationId: 'loc-dbz-kaio-planet'`: `evt-dbz-king-kai-training` (Saiyan saga), `evt-dbz-goku-sacrifice-cell`
  (Cell saga), `evt-dbz-beerus-awakens` (Battle of Gods). `char-dbz-king-kai` is linked through those events.
- Used: arc Saiyan saga, King Kai, Goku, the training, Beerus's visit (by the road/car: the racing game), the Cell
  self-destruct. Not used: the Cell saga arc (the event covers it).

## Scope & plan
Tiny grass sphere (R = 32 m) with the road on a tilted great circle; domed house near the pole, door towards an open
field; bench + table outside; small domed outbuilding; well; car parked on the road; ~24 round trees around the
sphere; Other World pink/lilac sky, warm fill light, golden cloud sea 58 m under the centre. Walking: the top cap only
(the explorer has one vertical gravity), as one analytic dome floor. Budgets: draw calls ≤ 100 (low) / ≤ 200 (high),
triangles ≤ 100k (low) / ≤ 300k (high). New code only where no primitive fitted: dome floors, surface frames,
`PartBuilder.frame`, optional fog/cloud/fill colours — all world-agnostic and unit-tested where pure.

## References (looked at only — never committed, embedded or traced)
| Source | Kind | Shows | Used for | Confidence |
|---|---|---|---|---|
| Dataset (`loc-dbz-kaio-planet`, the three events above, `char-dbz-king-kai`) | text | 10× gravity, Bubbles/Gregory training, end of Snake Way | hotspots | high |
| [Kanzenshuu wiki, "North Kaiō's Planet"](https://www.kanzenshuu.com/wiki/Kai%C5%8D%27s_Planet) (text; its images are broken links) | text | grassy fields and roads; the current planet is a leftover fragment whittled into a sphere with a new road | road, grass | high |
| WebSearch summaries of fan wikis (fandom pages themselves answer 403) | text | grass, "a half dozen or so trees", a road around the planet, the house, the car, a well, "some other small building"; ~63 m diameter (fan estimate from the car length) | list of elements, radius | medium (elements) / low (size) |
| [Kanzenshuu, Dragon Ball Super episode 5](https://www.kanzenshuu.com/wiki/Dragon_Ball_Super_Episode_5): 12 frames from the errata/correction section (downloaded to the scratchpad only) | anime (DBS) | Goku and Beerus fighting on the planet: golden cloud sea, magenta sky | sky + cloud palette | high for palette; the planet itself is not visible |
| Public YouTube video thumbnails (`i.ytimg.com/vi/<id>/hqdefault.jpg`), found through YouTube search results, scratchpad only | anime clips uploaded by fans | see below | see below | per row |
| · `_9UrSyf7d4k` (DBZ, Goku leaves for Earth) | anime (DBZ) | the planet behind Goku: green sphere, white road band with grey edges, domed house with round windows on top, trees on the limb | silhouette, road, house | high |
| · `EpjhWr7zIzA` (DBZ, Goku catches Bubbles) | anime (DBZ) | close limb: light green with darker grass strokes and soft bands, lilac sky, golden clouds | grass texture, palette | high |
| · `tteDn8Sn7qA` (DBZ dub comparison, meal scene) | anime (DBZ) | cream wall with arched opening and lavender curtains, white bench, grass | house wall colour, bench | high |
| · `lbydBtvK7z4`, `Z8xtqQYl0N8` (DBZ / DBS clips) | anime | rolling bright-green turf, round dark-green trees, pink/magenta sky | palette, trees | high |
| · `0iPoD3lTP9k`, `QsGpV8vNDC0` ("DBS ambient" videos) | anime-derived (uploader edit, frame source unclear) | far view: sphere with a pale tilted band, a fringe of bushy trees, a house at the top, golden cloud sea under a starry sky | silhouette, tree fringe | medium |
| · `IWQOPWPj7ec` (DBS dub clip, edited thumbnail) | anime-derived | planet with domed buildings and a tree | domed buildings | medium |

Not used: fan art and fan-made thumbnails (`p7nl6aXo9lo`, `8KL8WlwDmcw`), 3D fan models (Sketchfab/CGTrader/3D
Warehouse listings seen in search results), games.

Blocked or unreadable sources (dropped, never worked around): dragonball.fandom.com, ultradragonball.fandom.com,
animated-character-database.fandom.com, giantbomb.com, tvtropes.org, fandomwire.com, comicvine.gamespot.com (all HTTP
403 to the fetcher). Bing image search ignored the query (irrelevant results). YouTube watch pages did not expose the
storyboard (hover preview) data to the fetcher; not pursued.

### Round 2 references (2026-11-29: house interior, house exterior, road)
| Source | Kind | Shows | Used for | Confidence |
|---|---|---|---|---|
| YouTube thumbnails + auto frames (`hq1/2/3.jpg`) of `4KjF1XAsv9Y` (DBZ Kai clip) | anime (DBZ) | King Kai in front of the house: the wall is pale yellow brickwork curving like a dome, a rounded doorway with a white shutter, a tree behind | house = brick dome, shutter | high |
| · `iCYNDx78BTs` (DBZ, Goku catches Bubbles) | anime (DBZ) | far view: green sphere, white-blue road band next to the house, yellow domes, red car, trees | road colour/edge, red car | high |
| · `OZqwTlWTeXI` (DBZ, King Kai and South Kai) | anime (DBZ) | the house in the background: igloo-like brick dome with an arched doorway hung with a lilac curtain, a smaller dome attached, a white shuttered window, a small antenna on top, a red car parked beside it | house shape, doorway, curtain, antenna, window | high |
| · `ULMQMZdGEek`, `tteDn8Sn7qA`, `6VTdWcsIEZU` (DBZ meal scenes) | anime (DBZ) | yellow brick wall with a lilac curtain at an opening, meals outside on a white bench | brick colour, curtain | high |
| Searches for the interior (`king kai house inside / kitchen / bed`, 6 queries, ~36 videos) | — | no frame of the inside of the house among the accessible thumbnails | — | interior = interpretive |

### Round 3 references (2026-11-29: car, characters)
| Source | Kind | Shows | Used for | Confidence |
|---|---|---|---|---|
| Owner image (King Kai, Bubbles, Gregory on the grass) | owner-provided (anime frame) | King Kai: light-blue skin, black skullcap, antennae, round dark glasses, whiskers, black robe with gold edges and red collar; Bubbles: dark-brown gorilla-like monkey, peach face and ears, bigger than King Kai; Gregory: olive cricket, huge black eyes, long antennae, brown collar | the three figures | high |
| YouTube thumbnail frames of `rx8NrWgMI9o` (DBS ep. 5, the car ride) | anime (DBS) | King Kai driving (red sleeves, white cuffs, beige seats), Gregory with a halo, Bubbles | colours, halos, seat colour | high |
| · `WzxntuxzzZw` (DBS clip) | anime (DBS) | the car from the rear quarter: red 1950s American car, tail fins with chrome, chrome side spear, chrome bumper, whitewall hubcap; it has a roof | car shape and trim | high (but not a convertible) |
| WebSearch summaries: fan wiki ("red 1957 Chevrolet Bel Air hardtop", 196 in long); [Jalopnik](https://jalopnik.com/these-are-some-of-akira-toriyamas-best-automotive-creat-1851321944) ("King Kai's beloved Chevy Bel Air convertible") | text | model, length | model, 5 m length, convertible (owner request) | medium |
| `9asYYff-DSA` (a fan 3D model of the car) | fan model | — | not used (fan work) | — |

## Visual iterations
| # | Captures (scratch dir) | Main differences vs references | Changes | Result |
|---|---|---|---|---|
| 1 | `it1` | trees small, sparse, stick-like (refs: big round crowns on short trunks, a fringe around the limb); grass texture pinched at the walkable pole; cloud sea flat, reads as a desert; door arch drawn as a full disc | — | baseline |
| 2 | `it2` | trees: big lumpy crowns, short trunks, 24 trees; texture poles moved onto the road axis (strokes run along the road, the top gets mid-latitude resolution), bands fade at the poles; lit lumpy cloud mounds; half-disc arches; house 8 m wide | kept: all visibly closer | grazing-light shadows still smear long dark stains over the far side |
| 3 | `it3` | stains (refs: none) | the sphere and the road receive no cast shadows; anime-style contact patches (thin spherical caps) under house, shed, well, bench, trees and car; warmer cloud palette | kept; car patch was grass-green on the road |
| 4 | `it4`, `it4low` | car patch colour | road-toned patch; tree crowns 12/9 segments (outlines double their triangles) | kept; low checked (fog heavier at low, as on every scene) |

| 5 | `v2-it1` | owner: road too plain, whole planet walkable, open house with an interior; refs: the house is a brick igloo, not a drum + dome | sphere walking; road band with curbs and inner lines; brick dome (outer + inner shell, canvas bricks), porch arch with curtains drawn aside, shutter, antenna; interior | kept; grass visible inside at the wall base (ground curves under the dome) |
| 6 | `v2-it2`, `v2-it3` | gap at the wall base, no porch floor | floor patch to the outer radius, porch floor + step, skirts under both shells (open at the doorway) | kept; low checked |

| 7 | `r3-it1` … `r3-it4`, `r3-full`, `r3-low` | owner: car must be a sports convertible; a tree on the road; add King Kai, Bubbles, Gregory with halos | Bel Air convertible (fins, chrome grille/bumpers, side spear, cove, whitewalls, cream seats, windscreen, folded top); trees [124,214]→[124,234], [146,322]→[146,2]; three figures. Fixes along the way: thin antennae/whiskers moved to the unlit batch (the outline shell turned them into black blades); Bubbles' arms rebuilt as ellipsoids (the cylinders read as a flat panel), face rebuilt from the owner image, Bubbles ×1.3 | kept; the loop test now walks the road's outer lane (the characters stand on the old route) |

## Canon vs interpretive
| Element | Status | Why |
|---|---|---|
| Tiny green sphere with darker grass strokes | canon | DBZ frames |
| Pale road band around the planet | canon | DBZ/DBS frames, Kanzenshuu text |
| House: igloo-like dome of pale yellow bricks, arched doorway with a lilac curtain, white shuttered window, small antenna, bench outside | canon (stylized) | DBZ frames (round 2) |
| House proportions, the brick porch over the doorway, the open doorway | interpretive | frames show it small or partially; open on owner request |
| House interior: kitchen (counter, stove, sink, shelf), round table with stools, bed, rug, hanging lamp | interpretive | owner request; no reference frame of the inside found |
| The small attached dome of the anime | not modelled | the separate small outbuilding was kept unchanged on owner request |
| Car on the road | canon (it exists) | sources; model and red colour interpretive |
| Well, small outbuilding | canon (mentioned) | text sources only: shapes interpretive |
| Round dark-green trees | canon | frames; number and positions interpretive |
| Pink/lilac sky, golden cloud sea | canon | DBZ/DBS frames |
| Radius 32 m | interpretive | fan estimate (~63 m diameter) |
| Road tilt (closest to the pole at 26°), curbs and inner lines, every position | interpretive | layout choice; anime shows a plain pale band with a thin darker edge |
| Car: red 1957 Chevrolet Bel Air with the top down | canon model (sources), convertible on owner request | DBS ep. 5 shows it with a roof |
| King Kai, Bubbles, Gregory with halos between the car and the bench | canon characters, stylized; positions and poses interpretive | owner request |
| Whole planet walkable, radial gravity | canon behaviour (characters walk all round it) | owner request; engine `sphereWalk.ts` |
| Contact shadows instead of cast shadows on the sphere | interpretive (rendering choice) | anime look, no grazing stains |

## Measurements (fingerprint `305f75bc901b79e902aa`, 2026-11-29, round 2: whole-planet walking + house interior; Cloud container, Chromium headless + SwiftShader)
| Metric | low | high | method |
|---|---|---|---|
| Draw calls / triangles, walking views (house interior loaded) | 7 / 15.2k | 14 / 107k (budget: mobile 50-100k, desktop 100-300k) | `capture:3d` (dev server), last frame |
| Draw calls / triangles at open (auto level on SwiftShader = low) | 18 / 21.1k | — | `test:3d` (41/41 passed) |
| Planet scene chunk | 24.3 KB raw / 9.8 KB gzip / 8.6 KB brotli | | `benchmark:3d:bundle` (production build, scene public) |
| Viewer chunk (engine, now with `sphereWalk`) | 60.2 KB raw / 17.8 KB gzip (was 16.7) | | same; three.js 141.6 KB gzip, shared `environment` 7.7 KB gzip |
| Full loop round the planet (straight, running) | ~31 s, back within 2.0 m of the start | | `test:3d` |
| 3D bytes on ordinary pages | 0 | | `test:3d` §1, `smoke` |
| FPS on real devices | not measured | | manual step for the owner |

Round 3 (car + characters, fingerprint `7f93fc7c4482edca8bf3`): low 7 / 15.4k, high 14 / 115k (walking views); 18 / 24.2k at
open on SwiftShader; planet scene chunk 30.3 KB raw / 11.7 KB gzip; `test:3d` 41/41, `smoke` passed.

Round 1 (top-cap walking, drum house): low 12 / 16.8k, high 20 / 123k; scene chunk 6.6 KB gzip (fingerprint
`e43b2b5680b508cfe3b4`).

## Open issues / next step
- Rights: published by owner decision, not verified (see "Publication").
- No reference shows the house interior: the interior is interpretive (owner request). Owner frames of the inside, if any exist, would allow a fidelity round.
- Real-device FPS (manual).
- Possible fidelity round with owner-provided frames (episodes DBZ 18-20, DBS 5): car shape/colour, house details,
  road edge pattern, tree layout.
