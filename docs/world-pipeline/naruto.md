# Naruto — world pipeline

- slug: `naruto` · urlSlug: see `src/data/worlds.ts` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: Naruto manga (ch. 1-700) + Boruto / Two Blue Vortex manga; anime-only → `canonStatus` 'anime_only'/'filler', films → 'movie'
- last update: 2026-12-11 · next step: founding Kage / 2nd Kage with a verified source; 27 characters without place (Ōtsutsuki, Kara, Senju/Uchiha ancestors); anime-only regions; chapter gaps

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| N1 | events without place / arc | done | event_no_place 36 → 32; event_no_arc 10 → 7 | see git log | only canon, clear places; wars, eras, off-screen captures and unnamed forests/hideouts left unplaced on purpose |
| N2 | long descriptions for 31 main/major characters (Sannin, Hokage, Kage, Akatsuki, Ōtsutsuki, Hanzō, Mifune) | done | main_char_no_long 41 → 10 | see git log | review fixed: Nagato had the Rinnegan since childhood (Yahiko founded Akatsuki); Madara dies after Kaguya is sealed; Infinite Tsukuyomi is Madara's; Killer B escapes Taka with a tentacle substitute; Danzō only nominated as Sixth Hokage candidate; Gaara leads the Fourth Division; Kakuzu's capture of Fū removed |
| N4 | thin/orphan regions and places | done | thin locations 43 → 35; thin regions 18 → 12; orphan locations 14 → 3; orphan regions 12 → 2 | see git log | canon text for Iron, Waves, Grass, Hot Water, Rivers, Rice Fields; Otogakure, whirlpools, Bloody Mist academy, mission room; anime-only/movie places left untouched |
| N3 | thin characters, characters tied to no place, remaining main long texts | done | thin chars 35 → 9; char_no_place 40 → 27; main_char_no_long 10 → 1 (Jura, needs_verification) | see git log | village/place links, arcs and canon relationships; long texts for Shukaku, Son Gokū, Boruto, Sarada, Mitsuki, Toneri, Momoshiki, Isshiki, Kawaki; Yota's 'tragic end' removed in review |
| T1 | es/fr overlays for N2-N4 texts | done | 71 texts × 2 locales; overlays 100 % | see git log | terms aligned with existing overlays (fr circumflex romanization, 'Mode ermite') |
| T2 | SEO content batch: thin / weak pages | done (partial) | noindex pages 70 → 54; indexable pages with <80 chars 26 → 1; EN<IT 6 → 0 | see git log | step descriptions for 20 journeys; longDescription for Hatake, Yuki, Intelligence Division, Sannin; richer text for 9 places, 3 regions, 7 abilities, Ao/Iwabe; Raidō linked to the Chunin Exams arc; es/fr overlays 85 texts × 2 (2026-12-11) |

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
| char-ibuse | fights the Sannin alongside Hanzō (enemies Jiraiya, Tsunade, Orochimaru) | S1 (Hanzō vs Sannin flashback) | unverified | |
| char-amaru / char-shinno | placed in `loc-sora` (film "Bonds") | dataset ev-sky-movie | unverified | location is movie + needs_verification |
| char-toneri | The Last plot (Hanabi abduction, Moon plan, Hinata as bride) | film | unverified | ending left out |
| route steps (20 journeys) | step descriptions written from manga facts (Itachi/Sasuke/Pain/Konan/Danzō, Minato/Kushina/Hashirama, Hidan/Kakuzu/Sasori, Tsunade/Hinata/Shikamaru/Lee/Killer B, Pain assault, Five Kage Summit, Turtle Island) | S1 | verified | no locations named where the step place conflicts with the event (e.g. Itachi vs Sasuke is placed at `loc-orochimaru-hideout`, but the fight is at the Uchiha hideout) |
| loc-konoha-training-3 / ev-team-7-formed | bell test place: dataset says Training Ground 7 (`loc-konoha-training-7`), a secondary wiki says the Third Training Ground | secondary wiki only | disputed | not linked; location left thin |
| nation-frost / loc-shimo | nation text says between Lightning and Fire, location text says between Lightning and Hot Water; canon status of the Land of Frost not confirmed | — | unverified | left untouched |
| char-first-*/second-* Kage | names (Ishikawa, Byakuren, Reto, Shamon) from databook-level sources with a reported First/Second Kazekage swap in the 3rd databook | secondary wiki | disputed | stay needs_verification and thin |
| jutsu-magnet-iron-sand / jutsu-cat-claws | Shinki and Wasabi look Boruto-anime-only; canonStatus is 'canon' | — | unverified | not edited; check canonStatus |
| loc-suna-hospital | "Gaara treated here after Shukaku's extraction" looks inconsistent with the manga (Chiyo revives him elsewhere) | — | unverified | not edited |

## Open issues

- Pre-existing approximate chapter refs (break editorial hygiene, to verify or drop): ev-kimimaro-vs-lee-gaara `~210-217`,
  ev-kakuzu-defeated `~338-342`, ev-hq-destroyed `~612-613`, ev-tbv-shinju `TBV ~5-10`, ev-tbv-boruto-kawaki-vs-jura `TBV ~24`.
- ev-sasuke-mangekyo-eternal `464-466` looks inconsistent with the transplant scene; ev-hidan-kakuzu duplicates
  ev-asuma-death's description; ev-tobirama-team reuses `399-402`.
- Missing-place proposals (not created): the Moon / Toneri's base (The Last, movie); the hideout where Tobi tells
  Sasuke the truth (maybe `loc-akatsuki-hq`, unconfirmed).
- Still thin: founders/2nd Kage (needs_verification), char-raido, char-menma, char-hanare; 35 locations (mostly sub-places without verifiable specifics, anime-only/movie places); 12 regions (anime-only/movie + frost/mountains/forests/bears).
- Not in dataset: Fire Temple (Chiriku), Cat village (Nekobaa) — candidate new places.
