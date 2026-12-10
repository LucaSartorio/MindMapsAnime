# One Piece — world pipeline

- slug: `onepiece` · urlSlug: `one-piece` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: manga (ch. 1-1140+); anime-only → `canonStatus` 'anime_only', films → 'movie'
- last update: 2026-12-10 · next step: batch E3 — ships, Sea Kings, orphan devil fruits/concepts, film characters

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| E1 | 21 thin `secondary` locations (sub-places of Skypiea, Alabasta, Dressrosa, Impel Down, Mary Geoise, Egghead, Elbaf, God Valley, Germa, Water Seven, Thriller Bark, Fish-Man Island, Loadstar) | done | thin locations 193 → 172; 0 secondary thin | see git log | canon `longDescription` + location-side `arcIds`/`eventIds`/characters; no new entities |
| E2 | 9 thin characters + 8 Supernova/Marine/Blackbeard characters tied to no place; 6 thin Supernova crews + Galley-La | done | thin chars 9 → 0; char_no_place 19 → 11; thin factions 10 → 4 | see git log | canon locationIds/arcIds + long descriptions; unverifiable details removed in review (Stelly at Reverie, Yamakaji with Akainu, Miss Monday after Crocodile, Wicca crew) |

Baseline (data:coverage, 2026-12-10, before E1): locations noindex 193/330, characters 9/418, factions 10/83,
abilities 6/125; char_no_place 19; event_no_place 1; manga chapter coverage 941/1140 (83 %, 18 gaps ≥ 5).

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | One Piece manga (Eiichiro Oda, Shueisha) | primary | events, places, chapter refs | chapter numbers already in dataset reused where present |
| S2 | episode/chapter listings (TVDB) | secondary | anime ↔ chapter mapping | discovery only |

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| loc-op-mg-national-treasure | giant straw hat in a frozen chamber under Pangaea Castle | S1 ch. 906 | verified | link to "National Treasure"/Joy Boy left explicitly unconfirmed; stays needs_verification |
| loc-op-gv-hunt | hunting-ground internal geography never shown | S1 ch. 1095-1096 | unknown | text describes only the God Valley setting; stays needs_verification |
| loc-op-eg-fabriophase | factory/production level of Egghead, next to Labophase | S2 (anime ep. 1094-1095) | unverified | stays needs_verification; unverified junkyard claim removed in review |
| loc-op-loadstar-island | last island reachable by Log Pose; Laugh Tale needs the 4 Road Poneglyphs | S1 (Oden flashback, Road Poneglyph reveal) | unverified | add exact chapter refs |
| evt-op-sanji-vs-wanze | fight on the Puffing Tom between Water Seven and Enies Lobby | S2 ≈ ch. 368-371 | unverified | left without `locationId` (no sea-train place; Water Seven would mislead the map); chapter range `~363-375` kept |

## Open issues

- `loc-op-space-polar-star`: orphan in the graph; no canon event/arc/character places it → left as is.
- 172 `minor` locations remain thin (many are map/cover-only names: enrich only with real canon content).
- Manga chapter gaps ≥ 5: 218-222, 281-289, 303-307, 322-330, 335-340, 349-355, 442-448, 490-500, 603-607,
  650-654, 666-674, 794-801, 825-831, 872-877, 900-904, 934-959, 973-984, 1072-1078.
