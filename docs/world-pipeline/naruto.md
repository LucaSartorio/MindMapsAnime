# Naruto — world pipeline

- slug: `naruto` · urlSlug: see `src/data/worlds.ts` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: Naruto manga (ch. 1-700) + Boruto / Two Blue Vortex manga; anime-only → `canonStatus` 'anime_only'/'filler', films → 'movie'
- last update: 2026-12-10 · next step: N3 — thin characters, characters tied to no place, 10 remaining main long texts

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| N1 | events without place / arc | done | event_no_place 36 → 32; event_no_arc 10 → 7 | see git log | only canon, clear places; wars, eras, off-screen captures and unnamed forests/hideouts left unplaced on purpose |
| N2 | long descriptions for 31 main/major characters (Sannin, Hokage, Kage, Akatsuki, Ōtsutsuki, Hanzō, Mifune) | done | main_char_no_long 41 → 10 | see git log | review fixed: Nagato had the Rinnegan since childhood (Yahiko founded Akatsuki); Madara dies after Kaguya is sealed; Infinite Tsukuyomi is Madara's; Killer B escapes Taka with a tentacle substitute; Danzō only nominated as Sixth Hokage candidate; Gaara leads the Fourth Division; Kakuzu's capture of Fū removed |
| N4 | thin/orphan regions and places | done | thin locations 43 → 35; thin regions 18 → 12; orphan locations 14 → 3; orphan regions 12 → 2 | see git log | canon text for Iron, Waves, Grass, Hot Water, Rivers, Rice Fields; Otogakure, whirlpools, Bloody Mist academy, mission room; anime-only/movie places left untouched |

Baseline (data:coverage, 2026-12-10, before N1): characters noindex 35/253, locations 43/108, regions 18/27,
abilities 9/153, journeys 5/43; char_no_place 40; main/major without longDescription 41; event_no_place 36;
manga chapter coverage 600/700 (86 %, 7 gaps ≥ 5); Boruto 23/80; TBV 11/24.

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | Naruto manga (Masashi Kishimoto, Shueisha) | primary | events, places | chapter refs already in the dataset reused |

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| ev-rasengan-mastery | Naruto completes the Rasengan in Tanzaku Town, during Tsunade's one-week wager | S1 (Search for Tsunade arc) | verified | `locationId: loc-tanzaku-town` |
| ev-hq-destroyed | Allied HQ placed in the Fourth War theatre | S1 | unverified | HQ position is not the front line; broad `loc-fourth-war-battlefield` used, as for ev-neji-sacrifice |
| loc-konoha-mission-room | Team 7 receives Tazuna's escort mission here | S1 (Land of Waves arc opening) | unverified | stays needs_verification |
| loc-konoha-orphanage | Nono Yakushi raises Kabuto in the orphanage | S1 (Kabuto's flashback, Fourth War) | unverified | stays needs_verification |
| nation-grass | Karin's Kusagakure origin | — | unverified | removed from text in review (possibly anime-only) |
| char-hanzo | the ambush on Yahiko's group was arranged with Danzō's support; Hanzō's own death left out | S1 + conflicting secondary | disputed | |
| char-black-zetsu | sealed together with Kaguya | S1 (finale of the Kaguya fight) | verified | |

## Open issues

- Pre-existing approximate chapter refs (break editorial hygiene, to verify or drop): ev-kimimaro-vs-lee-gaara `~210-217`,
  ev-kakuzu-defeated `~338-342`, ev-hq-destroyed `~612-613`, ev-tbv-shinju `TBV ~5-10`, ev-tbv-boruto-kawaki-vs-jura `TBV ~24`.
- ev-sasuke-mangekyo-eternal `464-466` looks inconsistent with the transplant scene; ev-hidan-kakuzu duplicates
  ev-asuma-death's description; ev-tobirama-team reuses `399-402`.
- Missing-place proposals (not created): the Moon / Toneri's base (The Last, movie); the hideout where Tobi tells
  Sasuke the truth (maybe `loc-akatsuki-hq`, unconfirmed).
