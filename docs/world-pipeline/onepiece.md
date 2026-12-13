# One Piece — world pipeline

- slug: `onepiece` · urlSlug: `one-piece` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: manga (ch. 1-1140+); anime-only → `canonStatus` 'anime_only', films → 'movie'
- last update: 2026-12-11 · next step: film places for the 11 film characters (needs owner decision); minor thin locations with real canon content; chapter gaps

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| E1 | 21 thin `secondary` locations (sub-places of Skypiea, Alabasta, Dressrosa, Impel Down, Mary Geoise, Egghead, Elbaf, God Valley, Germa, Water Seven, Thriller Bark, Fish-Man Island, Loadstar) | done | thin locations 193 → 172; 0 secondary thin | see git log | canon `longDescription` + location-side `arcIds`/`eventIds`/characters; no new entities |
| E2 | 9 thin characters + 8 Supernova/Marine/Blackbeard characters tied to no place; 6 thin Supernova crews + Galley-La | done | thin chars 9 → 0; char_no_place 19 → 11; thin factions 10 → 4 | see git log | canon locationIds/arcIds + long descriptions; unverifiable details removed in review (Stelly at Reverie, Yamakaji with Akainu, Miss Monday after Crocodile, Wicca crew) |
| E3 | 4 thin vessels/Sea Kings, 6 orphan devil fruits, orphan concepts, World Government members | done | thin factions 4 → 0; thin abilities 6 → 0; orphan abilities 6 → 1; orphan concepts 2 → 0 | see git log | fruits linked through the factions that use them (Marines, CP9, Blackbeard Pirates); WG members Imu + Five Elders; concepts linked to places/arcs only (no 'member' for objects) |
| E4 | SEO batch: 81 thin minor locations lifted with real graph links (arcs, present characters, events) via new `locationLinks.ts` (additive merge, like `characterLinks.ts`); 8 weak indexable pages + 13 EN-parity pages given real text/relations | done | item1 114 → 33 open; item4 4 → 0; item7 14 → 0 | pending commit | 2026-12-11; sources S1 + secondary summaries (S3); 15 texts × es/fr merged, overlays 100 % |
| T1 | es/fr overlays for E1-E3 texts | done | 46 texts × 2 locales; overlays 100 % | see git log | terms aligned with existing overlays |

Baseline (data:coverage, 2026-12-10, before E1): locations noindex 193/330, characters 9/418, factions 10/83,
abilities 6/125; char_no_place 19; event_no_place 1; manga chapter coverage 941/1140 (83 %, 18 gaps ≥ 5).

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | One Piece manga (Eiichiro Oda, Shueisha) | primary | events, places, chapter refs | chapter numbers already in dataset reused where present |
| S2 | episode/chapter listings (TVDB) | secondary | anime ↔ chapter mapping | discovery only |
| S3 | One Piece Wiki (Fandom) and Sportskeeda wiki summaries, via search snippets | secondary | discovery/cross-check of E4 claims (Gaimon ch. 22, Spiders Café ch. 160, Katorea HQ of the rebels, Dobon at the Udon prison mine, Chinjao family from Kano) | Fandom pages return HTTP 402 to the fetch tool; only snippets seen |

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| loc-op-mg-national-treasure | giant straw hat in a frozen chamber under Pangaea Castle | S1 ch. 906 | verified | link to "National Treasure"/Joy Boy left explicitly unconfirmed; stays needs_verification |
| loc-op-gv-hunt | hunting-ground internal geography never shown | S1 ch. 1095-1096 | unknown | text describes only the God Valley setting; stays needs_verification |
| loc-op-eg-fabriophase | factory/production level of Egghead, next to Labophase | S2 (anime ep. 1094-1095) | unverified | stays needs_verification; unverified junkyard claim removed in review |
| loc-op-loadstar-island | last island reachable by Log Pose; Laugh Tale needs the 4 Road Poneglyphs | S1 (Oden flashback, Road Poneglyph reveal) | unverified | add exact chapter refs |
| evt-op-sanji-vs-wanze | fight on the Puffing Tom between Water Seven and Enies Lobby | S2 ≈ ch. 368-371 | unverified | left without `locationId` (no sea-train place; Water Seven would mislead the map); chapter range `~363-375` kept |
| fruit-op-sabi-sabi / beri-beri / shari-shari | users Shu, Very Good, Sharinguru are Marine captains at Enies Lobby during the Buster Call (aggregators: ch. 426, 426, 428) | S2-type aggregators | unverified | chapter numbers kept out of the text; stays needs_verification |
| fruit-op-zou-zou / sara-sara-axolotl / uma-uma-pegasus | users Funkfreed (Spandam's sword), Smiley (Caesar's slime), Stronger (Doc Q's horse) | memory + aggregators | unverified | stays needs_verification; Smiley fruit still orphan (no honest link target) |
| char-op-stelly | `firstMangaAppearance` '588' questioned by a secondary source; Reverie arrival ch. 905 | aggregator | disputed | pre-existing field left unchanged |
| char-op-gasparde | it says "ex ammiraglio", en "vice admiral" | — | disputed | pre-existing inconsistency, film character; verify rank |

| loc-op-al-spiders-cafe | Officer Agents gather at the café (Mr. 1, Miss Doublefinger, Mr. 2, Mr. 4, Miss Merry Christmas; Mr. 3 listening outside); Crocodile is NOT there (they leave for Rainbase to meet Mr. 0) | S1 ch. 160 (via S3) | verified | links to Crocodile/Robin deliberately not added |
| loc-op-katorea | HQ of the Alabasta rebel army led by Koza; Vivi goes there to stop him | S1 ch. 167-171 (via S3) | verified | rebel army size differs between wikis: not stated |
| char-op-dobon | vice warden of the Udon Prisoner Mine; Luffy held in Udon | S3 | disputed | dataset says "Headliner" (tags: 'gifter'), a wiki says "Shinuchi"; first manga appearance dataset 922 vs wiki 926; rank left out of the new text, fields untouched |
| loc-op-kano-country | Chinjao family hails from Kano Country | S3 | verified | dataset text also says Dr. Hiluluk hailed from Kano (existing, unconfirmed): not linked/changed |
| loc-op-beef-kingdom, loc-op-roshwan-kingdom | North Blue kingdoms | none found | unverified | no secondary source mentions the names; possibly invented: left untouched, no links, to verify against the manga |
| loc-op-cozia-island | Germa 66 attacked Cozia (WCI flashback) | S3 | disputed | wikis disagree on the geography; dataset text ("western edge of East Blue near the Red Line") unconfirmed: left open |
| loc-op-eb-dueling-ground / eb-forge / eb-hall | generic Elbaf places | none | unverified | not shown in the arc as far as known: no arc link added |

## Open issues

- E4 leftovers (33 locations still with <3 relations, left noindex on purpose): no verifiable character/arc/event link for Cozia, Oykot, San Faldo, St. Poplar, Spider Miles, Church, Pucci, Raijin, Beef, Roshwan, Ukkari, Newbari, Edge Town (Goa), Loguetown lighthouse, Elbaf dueling ground/forge/hall; arc added but one link still missing for Shift Station, Cloud End, Sabaody Park/Chambord, Coral Hill, Gyoverly Hills, Sandora River, Sunflower Fields, Flower Hill, Hakumai, Kibi, Okobore, Enies Lobby courthouse, Aqua Laguna, Gyasta, Sacred Tree of Elbaf.

- `loc-op-space-polar-star`: orphan in the graph; no canon event/arc/character places it → left as is.
- 172 `minor` locations remain thin (many are map/cover-only names: enrich only with real canon content).
- Manga chapter gaps ≥ 5: 218-222, 281-289, 303-307, 322-330, 335-340, 349-355, 442-448, 490-500, 603-607,
  650-654, 666-674, 794-801, 825-831, 872-877, 900-904, 934-959, 973-984, 1072-1078.
- 11 film characters (Uta, Tesoro, Bullet, Zephyr, Shiki, Gasparde, Saga, Omatsuri, Ratchet, Bear King, El Drago) tied to no place: the dataset has no film locations (Elegia, Gran Tesoro, …); adding them = new entities with `canonStatus: 'movie'` → owner decision.
- `fruit-op-sara-sara-axolotl` stays a graph orphan.
