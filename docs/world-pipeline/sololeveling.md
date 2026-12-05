# Solo Leveling — world pipeline

- slug: `sololeveling` · urlSlug: `solo-leveling` (owner decision 2026-12-05) · status in worlds.ts: coming_soon
- canon perimeter: the **webtoon** 나 혼자만 레벨업 (story Chugong, adaptation h-goon, art DUBU = Jang Sung-rak /
  REDICE STUDIO; KakaoPage 2018-03-04 → 2021-12-29, season 1 ended 2020-03-19, season 2 from 2020-08-01) [S1][S3][S12],
  plus its **side story** (2023-01-21 → 2023-06-01, 21 chapters, art DISCIPLES) [S13][S14][S29]. Owner decision
  2026-12-05. The Korean original setting is used; the Japanese edition (俺だけレベルアップな件, Piccoma/KADOKAWA)
  moves the story to Japan and renames characters (Jinwoo = 水篠旬) [S4] → not used for names or places.
- `mangaChapters` = webtoon chapter numbers: **main story 1-179, side story 180-200** (179 + 21, the numbering of the
  community arc lists). MAL (201) and Tapas (202 "episodes") also count specials, which stay unnumbered. Default
  adopted in batch 1; spot check on the Kakao/Tapas chapter list still open.
- adaptations flagged as (owner: all included, flagged): anime (A-1 Pictures; S1 12 ep. 2024, S2 "Arise from the
  Shadow" 13 ep. 2025, ≈ ch. 1-110) = webtoon-faithful, used for `animeEpisodes`; anime-original scenes →
  `anime_only`; film *Solo Leveling -ReAwakening-* (2024, compilation of S1 + preview of S2 ep. 1-2) → `movie`;
  web-novel-only details → `novel` (only when a batch needs them); *Solo Leveling: Ragnarok* (official sequel by other
  authors: web novel by Daul 2023-2025, webtoon by Daul/JIN/Brix from 2024, protagonist Sung Suho) →
  **`uncertain`** (owner decision 2026-12-05), never feeds `mangaChapters` (separate numbering); film *Beyond the System* (announced 2026-07-03, no content known) → not modelled.
- id prefix: `sl` (`char-sl-…`, `loc-sl-…`, `evt-sl-…`, `arc-sl-…`, `faction-sl-…`); dataset export `slDataset`
- last update: 2026-12-05 · next step: batch 3 — main characters (≈ 30 from S1)

## Model mapping (discovery, to confirm per batch with sources)

- Power system: `config.ability.term` = Abilità / Skills; categories in batch 9 from sources. Candidates: the System
  (Player, quests, Penalty Zone) [S1][S32]; Hunter classes Fighter/Tanker/Assassin/Mage/Ranger/Healer [S26, single
  editorial source]; Shadow Extraction and the shadow army [S1]; Rulers' Authority [S1]; Monarchs' powers [S1].
  Stat names are NOT modelled (game guides disagree). No rune system found.
- Rank system: `characterRank` = Hunter rank; E → S, then National Level Hunters [S1][S26]. Gates use the same scale;
  Red Gate and Double Dungeon are story elements (events/places), not ranks [S1][S27].
- Factions: Korean Hunters Association; Japanese Hunters Association; Korean guilds (White Tiger, Hunters, Fiend, Fame,
  Knights, Reapers, Ahjin); Scavenger Guild (US), China Guild Association; Monarchs, Rulers, shadow army [S1][S26].
- Optional kinds: family (Sung family), battles, structure (guilds/association, only with per-guild sources).
  Tournaments: none in the work → skipped. Teams: no real team beyond raid parties/guilds → factions.
- Map levels (plan, batch 2): (1) schematic Earth with country-level markers (Korea, Japan, United States, China;
  India/Germany only as hunters' nationalities); (2) Korea sub-map with Seoul as one area + Jeju Island; (3) a
  non-geographic narrative layer for dungeons and other worlds (Double Dungeon / Cartenon Temple, Demon Castle, Red
  Gate, Chaos World). No Seoul district, US city, Tokyo or Busan pin without a reputable source.

## Batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| 1 | config + skeleton + loader | done | all kinds 0 | (this commit) | `worlds.ts` entry (`coming_soon`, no map levels yet, no `translatedLocales` until the es/fr overlays exist in batch 11); metadata author Chugong, artist DUBU (REDICE STUDIO), publisher D&C Media, 2018-2023 [S1][S3][S12][S29]; `WorldConfig` terms (Skills, Hunter rank, Country, Guilds & Organizations); theme violet/blue original palette; placeholder style `sololeveling` (existing motifs aura/spark/badge, no new shared motif); `src/data/sololeveling/index.ts` (empty `slDataset`) + loader in `registry.ts` |
| 2 | map levels + generator | done | levels 3 (`sl-map-world` 2000×1125 root · `sl-map-korea` 1000×1000 · `sl-map-dungeons` 1400×1000, both `parentLevelId: sl-map-world`) | (this commit) | original schematic SVGs (CC0, hand-typed coarse coastlines, no third-party geodata) from `scripts/mapgen/sololeveling.py`, deterministic (2 runs byte-identical), 70 / 49 / 72 KB; it/en proper-name labels + "not canon" disclaimers in the image. Areas for batch 4 in generated `boundaryGeometry.ts` (`SL_AREA_GEOMETRY`): world = united-states, china, india, germany, japan, south-korea (small countries enlarged; India outline folds in Bangladesh/Nepal); korea = korea-mainland, seoul, jeju (both enlarged; Seoul pin at or below the polygon centroid, the polygon is close to the DMZ line); dungeons = double-dungeon, demon-castle, red-gate, chaos-world, earth (a NARRATIVE layout: Gate links from Earth are presentation only, no spatial claim). `PINS` empty, `apply_pins` wired. A level with no locations was not exercised in the browser (the world is private) → check in batch 4 |
| 3 | main characters | todo | chars 0 | | ≈ 30 from S1 cast list (family 4, allies 10, guild/association heads 6, shadows 7, National Level Hunters 4, Monarchs); first chapters unsourced so far |
| 4 | places, nations/regions | todo | | | country level only unless a reputable source names a city |
| 5 | arcs | todo | | | 22-arc editorial list [S20-S24]: no official division; arcs 9/10 share ch. 61; arcs 14-20 need a spot check |
| 6 | events | todo | | | |
| 7 | factions, relations, family | todo | | | |
| 8 | battles, tournaments, markers | todo | | | no tournaments |
| 9 | power system | todo | | | |
| 10 | routes, secondary chars, portraits | todo | | | |
| 11 | translations | todo | | | owner asked for it/en/es/fr: overlays + `translatedLocales: ['es','fr']` |
| 12 | publication gate | todo | | | owner approval required |

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | Wikipedia (en) "Solo Leveling" (en.wikipedia.org/wiki/Solo_Leveling) | encyclopedia | titles, dates, chapters, credits, anime, ranks, guilds, characters, Ragnarok | web fetch (first 100k of 194k chars) |
| S2 | Wikipedia (en) "List of Solo Leveling episodes" | encyclopedia | 25 episodes, titles, air dates | web fetch |
| S3 | Wikipedia (ko) 나_혼자만_레벨업 | encyclopedia | Korean title, novel/webtoon dates | web fetch |
| S4 | Wikipedia (ja) 俺だけレベルアップな件 | encyclopedia | Japanese title, setting change, Japanese names, 179 chapters | web fetch |
| S5 | Wikipedia (it) "Solo Leveling" | encyclopedia | Star Comics edition, Italian names | web fetch |
| S6 | Wikipedia (es) "Solo Leveling" | encyclopedia | Norma Editorial edition, Spanish names | web fetch |
| S7 | Wikipedia (fr) "Solo Leveling" | encyclopedia | Delcourt/Kbooks edition, French names | web fetch |
| S8 | MyAnimeList manga 121496 | community database | 201 chapters, 15 volumes, end 2023-05-31 | web fetch; discovery/cross-check |
| S9 | MyAnimeList manga 172429 (Ragnarok) | community database | Ragnarok credits and dates | web fetch |
| S10 | MyAnimeList manga 155115 (novel side story) | community database | novel side story (not the webtoon one) | web fetch |
| S11 | Tapas "Solo Leveling: Ragnarok" info (tapas.io/series/solo-leveling-ragnarok/info) | official publisher page | Ragnarok credits Daul/JIN/Brix, premise | web fetch |
| S12 | Tapas "Solo Leveling" info (tapas.io/series/solo-leveling-comic/info) | official publisher page | credits h-goon/DUBU/Chugong/DISCIPLES, 202 episodes | web fetch |
| S13 | Kakao Entertainment newsroom, side story launch | official press | side story credits, content, launch | web fetch |
| S14 | Anime Corner, side story in honour of DUBU | editorial | side story launch 2023-01-21 | web fetch |
| S15 | Anime Corner, Ragnarok web novel ends | editorial | 375 chapters, 2025-07-23 | web fetch |
| S16 | Korea Times, Ragnarok spin-off webtoon (2024-07-18) | editorial | Ragnarok creators, Suho | web fetch |
| S17 | ComicBook.com, Ragnarok creators | editorial | disputed writer credit (Chugong) | web fetch |
| S18 | ComicBook.com, where to read after S2 | editorial | S2 ends ≈ ch. 110 | web fetch |
| S19 | ComicBook.com, S2 Jeju arc (pre-air) | editorial | outdated prediction; S1 = 45 chapters | web fetch |
| S20 | Epicstream, story arcs guide | editorial | 22 arcs + chapter ranges | web fetch |
| S21 | Fiction Horizon, 22 arcs | editorial | arcs + chapters | web fetch |
| S22 | Beebom, arcs in order | editorial | arcs + chapters + anime episode estimate | web fetch |
| S23 | Beebom, arcs ranked | editorial | arc settings (Japan, US, Jeju) | web fetch |
| S24 | The Escapist, arcs in order | editorial | arcs, anime episodes | web fetch |
| S25 | daddyjim.com arc pages (fandom-derived mirror) | community, unverified | discovery only (places, chapters) | web fetch; nothing relied on as verified |
| S26 | Beebom, hunters and guilds explained | editorial | classes, ranks, guild names | web fetch |
| S27 | Beebom, Red Gates explained | editorial | Red Gate rules | web fetch |
| S28 | TheWrap, *Beyond the System* film | editorial | film status | web fetch |
| S29 | AnimeHunch, side story ends with chapter 21 | editorial | 21 side-story chapters, 2023-06-01 | web fetch |
| S30 | ANN press release / Animation Magazine / Rotten Tomatoes (ReAwakening) | press/editorial | film content, runtime 116/120 min | search summaries only (ANN 403) |
| S31 | misc search summaries (Sportskeeda, GamesRadar, Kakao pages, animeclick.it, Fandom) | mixed | unverified supporting details | search only; nothing `verified` from here |
| S32 | Beebom / Sportskeeda System explainers | editorial | System, quests, shadow skills | search only |

Not reachable (no bypass attempted): Fandom wiki (402), Namuwiki, ANN, Crunchyroll, official anime site, Wikiwand,
SciFi Japan (403), KakaoPage content (client-side app). Rejected: notices.mce.ca.gov "season 3" pages (spam mirrors).
Full discovery notes (with section-by-section source ids) were produced in the session scratchpad; the decisions that
matter are recorded here.

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| world | main story ends at ch. 179; side story 21 ch. | S1, S4, S29 | disputed | MAL 201, Tapas 202 (specials); policy 1-179 + 180-200 |
| world | webtoon Korean volumes: 15 | S1, S8 | disputed | ko-wiki 9, ja-wiki 13 (stale snapshots) |
| world | anime S2 ends ≈ ch. 110 | S18 | unverified | editorial estimate; S1 = ch. 1-45 [S19, S20] |
| world | season 3 "2027-2028" | S31 | unverified | not written in the dataset |
| (Ragnarok) | writer Daul (not Chugong) | S9, S11, S15, S16 vs S17 | disputed | dataset would follow Tapas (official) |
| (Ragnarok) | web novel ended with 375 chapters | S15, S31 vs S1 (357) | disputed | 357 likely a typo |
| (arcs) | 22-arc division, ch. 61 shared by arcs 9/10 | S20-S24 | unverified | editorial convention, no official arcs |
| (places) | Tokyo, Busan, Brazil, Double Dungeon location | S25 | unverified | not used until a reputable source is found |

## Open issues

- Ragnarok flag decided (owner 2026-12-05): Ragnarok entities (Sung Suho, …) get `canonStatus: 'uncertain'` + a
  ledger row "official sequel by other authors, outside the webtoon perimeter"; their chapters are never written in
  `mangaChapters`. Planned for batch 10.
- Spot check of the chapter list (Kakao/Tapas) for numbering 180-200 and arc boundaries 14-20.
- Character first chapters and Hangul names: unsourced so far.
