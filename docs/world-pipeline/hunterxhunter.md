# Hunter x Hunter — world pipeline

- slug: `hunterxhunter` · urlSlug: see `src/data/worlds.ts` · status in worlds.ts: available · translatedLocales: es, fr
- canon perimeter: Hunter x Hunter manga; films/anime-only content flagged with the matching `canonStatus`
- last update: 2026-12-11 · next step: Greed Island towns (Aiai, Rubicuta, Dorias, Bunzen, Port, Badlands), Jappon, Hass, West Gorteau, Bushidora and Masta need verified manga facts before they can leave `noindex`

## Enrichment batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| H1 | SEO content batch: thin / weak pages | done (partial) | noindex pages 88 → 11; main/major without longDescription 4 → 0; indexable pages with < 80 chars of text: 2 (Kukan'yu, Saherta) → 0; EN < IT: 2 → 0 | see git log | extended text in `seoEnrichment.ts` (applied only where `longDescription` is missing); new links in `relations.ts` (faction members, faction techniques, allies/enemies, event extras), sub-map locations given events/characters, five Dark Continent site locations linked to their Calamity, region descriptions rewritten; Kite's team members given individual text; es/fr overlays 70 texts × 2 (2026-12-11) |

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | Hunter x Hunter manga (Yoshihiro Togashi, Shueisha) | primary | events and character roles already in the dataset | chapter refs already in the dataset reused; no chapter text re-read in this batch |
| S2 | CBR, "Hunter x Hunter: The Five Threats, Explained" (cbr.com) | secondary | Pap / Brion / Hellbell / Zobae and the expeditions that met them | read 2026-12-11 |
| S3 | Community wiki summaries via web search (hunterxhunter.fandom.com, MyAnimeList, Anibase) | community (discovery only) | Kite's amateur Hunters, Geretta, Linssen, Khara | the fandom wiki itself was not reachable; only search-engine summaries were available |

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| char-hxh-geretta | killed by Hisoka after shooting Gon with a blowgun (status changed `alive` → `deceased`; the long text only says Hisoka steps in) | S3, existing event ev-hxh-zevil-island | unverified | check the manga phase-four chapters |
| loc-hxh-saherta-site | linked to Brion (Saherta expedition searching for herbs) | S2 | verified (secondary) | |
| loc-hxh-begerosse-site, loc-hxh-ochima-site | linked to Pap and Hellbell | S2 | verified (secondary) | |
| loc-hxh-kukanyu-site | linked to Zobae Disease: Beyond's earlier expedition for Kukan'yu, inferred from S2 + S3 | S2, S3 | unverified | dataset: needs_verification |
| loc-hxh-mimbo-site, nation-hxh-mimbo, loc-hxh-mimbo | Mimbo expedition sent to retrieve the Trinity Elixir; which Calamity it met is unknown | S3 | unverified | dataset: needs_verification |
| char-hxh-masta | no source confirms "examiner of the 287th Exam"; description softened | S3 | unknown | dataset: needs_verification; stays noindex |
| char-hxh-khara | appears voting in the first round of the 13th Chairman election; role in the 287th Exam not confirmed | S3 | unverified | dataset: needs_verification; linked to ev-hxh-chairman-election |
| char-hxh-bushidora | no source found for the Single-Star Blacklist Hunter claim | S3 | unknown | dataset: needs_verification; stays noindex |
| char-hxh-gyro | sources conflict about his fate (escaped vs. absorbed by the Queen); text untouched | S3 | disputed | |
| char-hxh-zobae | Japanese name corrected from a garbled string to ゾバエ病 | memory | unverified | |

## Open issues

- Still noindex: Bushidora, Masta, Jappon, Greed Island towns Aiai/Rubicuta/Dorias/Bunzen/Port/Badlands, nations Hass and West Gorteau.
- `route-journey-silva` / `route-journey-zeno` are derived journeys (canonical target is the character page); left as generated.
- Palm's `Wink Blue` still has a single relation and is indexable only through its IT text.
