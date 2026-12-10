# Naruto — world pipeline

- slug: `naruto` · urlSlug: see `src/data/worlds.ts` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: Naruto manga (ch. 1-700) + Boruto / Two Blue Vortex manga; anime-only → `canonStatus` 'anime_only'/'filler', films → 'movie'
- last update: 2026-12-10 · next step: N2 — long descriptions for main/major characters

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| N1 | events without place / arc | done | event_no_place 36 → 32; event_no_arc 10 → 7 | see git log | only canon, clear places; wars, eras, off-screen captures and unnamed forests/hideouts left unplaced on purpose |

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

## Open issues

- Pre-existing approximate chapter refs (break editorial hygiene, to verify or drop): ev-kimimaro-vs-lee-gaara `~210-217`,
  ev-kakuzu-defeated `~338-342`, ev-hq-destroyed `~612-613`, ev-tbv-shinju `TBV ~5-10`, ev-tbv-boruto-kawaki-vs-jura `TBV ~24`.
- ev-sasuke-mangekyo-eternal `464-466` looks inconsistent with the transplant scene; ev-hidan-kakuzu duplicates
  ev-asuma-death's description; ev-tobirama-team reuses `399-402`.
- Missing-place proposals (not created): the Moon / Toneri's base (The Last, movie); the hideout where Tobi tells
  Sasuke the truth (maybe `loc-akatsuki-hq`, unconfirmed).
