# Solo Leveling — world pipeline

- slug: `sololeveling` · urlSlug: `solo-leveling` (owner decision 2026-12-05) · status in worlds.ts: available (published with owner approval 2026-12-05)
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
- last update: 2026-12-05 (batch 14) · next step: enrichment only — remaining `needs_verification` (94) rest mostly on S1 alone or on S25; Korea/dungeons levels have no label-clearance rule yet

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
| 3 | main characters | done | chars 32 (2 main, 17 major, 12 supporting, 1 minor; all canon); 23 verified / 9 needs_verification | (this commit) | files `charactersKorea/Shadows/World/Monarchs.ts` + `characterHelpers.ts`; `SL_ROLES` (8) + `SL_RANKS` (E→S, National Level) in `config.ts` → `characterRoles`, `characterRank.options`; rank (`ninjaRank`) only where S1/S3 state it (Jinwoo none: his rank changes, described in `rank`); Hangul `nameLocal` for 27 from S3; no `japaneseName` (Japanese-edition names), no first chapter/episode (no source: S2 has titles only), no places/factions/events/family yet. Romanization: Korean order, given names unhyphenated as in the it/es/fr editions and Tapas (Sung Jinwoo, Yoo Jinho, Go Gunhee) except "Cha Hae-In" (edition form); en-wiki hyphenated forms as `aliases`; Park Kyunghye and Sung Ilhwan follow the rule (edition spelling not checked). Greed = Hwang Dongsoo (one entity). Deferred to batch 10: Ragnarok figures (Suho, Esil, …), Tarnak, Yogumunt (thin), Fang (name contested), secondary guild masters and hunters; not modelled: Jima, Norma Selner, Yoo Soohyun, Architect, Ant King, Kamish (unverified mirror only, or not people). Thin (noindex): Choi Jongin, Querehsha; graph orphans: Reed, Siddharth, Goto, Matsumoto |
| 4 | places, nations/regions | done | nations 4 (South Korea, Japan, United States, China; all verified); boundaries 14 (world 6 incl. India/Germany without nation, korea 3, dungeons 5 `special_area`); locations 13 (10 verified / 3 needs_verification: Tokyo S-rank Gate, Seoul, Chaos World; Chaos World also `uncertain`); `nationId` on 10 characters | 83d3e6d (data) · ffd12bc (pins) · 5cb55aa (texts, Gate) · (this commit) | `nations.ts`, `boundaries.ts` (geometry only from generated `SL_AREA_GEOMETRY`), `locations.ts`; `sl-map-korea` opened by `loc-sl-south-korea`, `sl-map-dungeons` by the **symbolic** `loc-sl-gates` (owner decision 2026-12-05: a marker of the Gate phenomenon placed in the open Atlantic, not a place). Pins only from the generator (`PINS_BY_LEVEL` + `check_pins`: inside its area ≥ 4 from the edge, clear of drawn labels, ≥ 45 apart; symbolic pins outside every area/land/decoration). Korea HQ of the Association, Seoul districts, Busan, Brazil, Cartenon Temple (name only in S25) not modelled. Public texts made provenance-free (like FMA 11b): 30 entities rewritten; this made 4 pages thin (Siddharth, Legia, Sillad, United States) — not padded, to be enriched by events/factions. Browser check (temporary local `available`, restored): no console errors, pins clickable, Korea and dungeons levels render; needs_verification pins hidden by default (`showUnverified`) |
| 5 | arcs | done | arcs 22 (all canon, all needs_verification; 21 webtoon ch. 1-179 contiguous + side story 180-200); `saga` Season 1 (arcs 1-14, ch. 1-110) / Season 2 (15-21) / side story | (this commit) | `arcs.ts`; editorial 22-arc division (S20-S24, one lineage: arcs 14-20 NOT confirmable — Kakao/Tapas show no chapter titles); ch. 61 kept shared by arcs 9/10 as all lists do; arc 22 named "Side story", not the community label "Academy" (S13 describes side episodes + epilogue); anime episodes for arcs 1-14 from S22/S24 (+ S18/S34/S35: S2 ends at ch. 110 = ep. 25), approximate; no arc for ReAwakening (recap, no story of its own); `eventIds` derived in `index.ts`; links: arc `characterIds`/`locationIds`/`nationIds` + `arcIds` on 7 locations. Effect: characters indexable 28 → 30/32 (Legia, Sillad), loc_no_arc 13 → 6. Kang Taeshik, Kargalgan, the Architect named in arc text only (no entity yet) |
| 6 | events | done | events 59 (all canon; 0 verified / 59 needs_verification); ≥ 1 per arc (A19 8, A13/A15/A17/A20 4); 4 backstory; webtoon coverage 200/200 ch. (100 %), 0 gaps ≥ 5 | (this commit) | `eventHelpers.ts`, `periods.ts` (7 editorial phases, no in-story dates), `eventsSeason1.ts` (29), `eventsSeason2.ts` (30); `mangaChapters` = the arc's range only (no source pins a narrower chapter), 3 backstory events without chapter/arc; `animeEpisodes` arc-level for arcs 1-13. **Caveat**: about a dozen events rest only on S25 (fandom-derived mirror, discovery-grade) — kept as needs_verification, listed in the ledger; first candidates for removal if a check contradicts them. Effects: orphans 0 (chars, locations, arcs), char_no_event 32 → 2 (Baek Yoonho, Iron), loc_no_event 13 → 1, Choi Jongin indexable (31/32); still thin: Siddharth, nations United States and China. Orchestrator aligned two arc texts with the events (Kamish's Wrath not in the conference arc; Final Battle: Ashborn's succession happens earlier, the Rulers kill Antares) |
| 7 | factions, relations, family | done | factions 11 (8 organization, 1 army, 2 race; 4 verified / 7 needs_verification); structure 9 factions (2 successions); family 3 links; `factionIds` on 28 events; relations added for 7 characters | (this commit) | `factions.ts`, `structure.ts` (`factionKit`), `family.ts` (`familyKit`); `config.featured.factions` (6) in `worlds.ts`. Family = Ilhwan + Park Kyunghye → Jinwoo, Jinah; revised-timeline marriages NOT in the tree (the model cannot carry the single-source caveat: they stay in `relationships` labels). Skipped: Fiend, Fame, Reapers (master's name only), "China Guild Association" (fan label), Asura Guild and Itarim (Ragnarok), US Federal Bureau of Hunters (fan database). Knights Guild kept with no member entity. `evt-sl-red-gate-incident` got Iron and Baek Yoonho (+ one sentence it/en). Effects: factions 11/11 indexable, characters 32/32, char_no_event 0; still thin: nations United States, China |
| 8 | battles, tournaments, markers | done | battles 10; markers 3 (deaths `morte` 11 tagged / 5 placed · Gate openings `apertura-gate` 7 / 7 · shadow extraction `ombra-estratta` 5 / 4); tournaments none (not in the work) | (this commit) | `battles.ts` (`battleKit` → `applyBattles`), `markerTags.ts` (`withEventTags`), `config.mapMarkers` in `worlds.ts`; sides ⊂ event `characterIds` (no event edited); outcomes from the event texts (all needs_verification); `interrupted` for the Querehsha/Rakan/Sillad fight (Ashborn steps in). Ant King fought through Beru's page (the extracted shadow), Kim Chul's death tagged through Iron; the Rulers deal Antares' killing blow (no page) → Jinwoo's side wins. Skipped: Kasaka, Baruka, Kargalgan, Kang Taeshik, Giants, orcs (no page); Reed and Go Gunhee killings (no fight described, only `morte`); training, invasions without combat. Weakest battle: Hwang Dongsoo. 34/59 events have no place, which caps marker reach. Orchestrator translated one Italian title/text left in English ("Holy Water of Life" → "Acqua Santa della Vita", i18n:audit) |
| 9 | power system | done | abilities 18 (all canon; 10 verified / 8 needs_verification); 5 categories; 10/18 indexable | (this commit) | `SL_ABILITY_CATEGORIES` in `config.ts` (system, shadow_monarch, rulers, character_skills, artifacts; labels it/en/fr/de/es, fr/de/es to recheck in batch 11, no ja) → `ability.categories`; no `ability.attribute` (nothing sourced); `abilities.ts` with `characterIds` → derived `character.jutsuIds`; ids `tec-sl-…`. Items: only Kamish's Wrath and the Cup of Reincarnation (own effect + an existing event); Holy Water of Life skipped (name S25-only). Skipped: Hunter classes as categories (no class sourced for Fighter/Assassin/Mage/Ranger; Tank/Healer covered by taunt and healing magic), Monarchs' powers (titles only, no abilities), stats, quests/store/inventory, "Arise" as a skill name, Dagger Rush/Stealth/Dominator's Touch (no fetched source). Thin (noindex): level-up-ability, shadow-preservation, transformation-magic, fire-magic, healing-magic, taunt, kaisel-flight, cup-of-reincarnation — not padded. Art falls back to the world motif `spark` |
| 10 | routes, secondary chars, portraits | done | part A: +17 characters (49 total; 15 canon + Esil canon + Sung Suho `uncertain`; all 17 needs_verification); 49/49 indexable; family +1 (Yoo Myunghan → Jinho); 7 structure labels → members; 0 hand-written routes | (this commit) | `charactersSecondary.ts`: Park Jongsoo, Kang Taeshik, Hwang Dongsuk, Yoo Myunghan, Min Byunggu, Lee Eunseok, Ahn Sangmin, Son Kihoon, Sugimoto Reiji, Hoshino Minoru, Lennart Niermann, Tarnak, Yogumunt, Kargalgan (aliases Fang/Tusk), Kamish, Esil Radiru, Sung Suho. Ragnarok: Suho only (`uncertain`, text says sequel by other authors, no `mangaChapters`, relationships only — not in the family tree since the parents' marriage is kept out of it); Esil is a webtoon/anime character (`canon`), her Baran-succession sentence is labelled as sequel content. Event/arc `characterIds` added only where the text already names the person. Skipped: Lim Taegyu, Ma Dongwook (no link), Yoo Soohyun (no source), Gray, Ammut, Arsha, Sirka (sequel-only), Baruka, Kasaka, Architect, Kandiaru (no reputable source). Part B: 18/19 main/major portraits in `appearance.ts` (`withAppearance` applied last), built only from textual descriptions; colours and clothes from community profile pages (S53-S56, discovery-grade → to recheck); Bellion left to the world motif (no description found); kit approximations: Beru (no insect shape), Igris (faceless helm + plume), Baran (2 horns vs 4), Ilhwan (no curly hair); conflicts: Woo Jinchul dirty blond vs orange (dirty blond used), Jinah brown in the webtoon vs purple in the anime (brown used); base looks only (no revised-timeline ageing). Rendered in isolation (grid screenshot): OK; in-app check at the publication gate |
| 11 | translations | done | it/en 100 % (validate:i18n 0/0); es 723/723 and fr 723/723 overlay texts (35 config labels inline) | 72842bd (fr) + (this commit) | owner asked for it/en/es/fr: overlays `i18n/es.ts`, `i18n/fr.ts` via i18n:extract → translate → i18n:merge (0 warnings); loaders in `worldTranslationLoaders`, `translatedLocales: ['es','fr']`; `i18n:index` skips non-published worlds (Solo Leveling enters the index at publication); `i18n:audit` OK. Terms from es/fr Wikipedia only (Norma and Delcourt/KBooks glossaries not consulted): es cazador, puerta, mazmorra, Gobernantes; fr chasseur, portail, donjon, Dirigeants (fr Rulers label fixed from "Souverains"); skill/item proper names kept in English unless a localized form is attested; glossaries added to `docs/I18N.md` |
| 12 | publication gate | done | 117 slugs frozen (`slugs.ts`); 516 prerendered SL pages in it/en/es/fr (476 indexable, 40 noindex thin); 468 URLs in `sitemap-solo-leveling.xml` | (this commit) | owner approval 2026-12-05 ("Pubblicalo"). `status: 'available'`, published description in 6 UI languages; `seo:slugs` + `i18n:index` (es/fr 0/119 untranslated); 11 shown-tag labels in `tagLabels.ts`; `social:catalog` + `social:schema` (world enum) → `social:validate` 141/141; `seo:baseline` rewritten (new SL groups; every other change is an increase from hub links, 0 decreases); `smoke` OK; Playwright: South Korea pin (inside a cluster at fit view) and Gate pin → modal → sub-map opens korea / dungeons SVG, 0 page errors |
| 13 | quality enrichment (PR #385 standard) | done | classifier A 94 → 117, B 11 → 0, C 1 → 0, noindex 11 → 0; needs_verification 125 → 94 (16 events, 12 characters, 2 abilities, Seoul flipped to verified); char_no_event 10 → 3, char_no_place 18 → 14, loc_no_char 3 → 1 | (this commit) | texts + relations only, no new entity: 15 ability long texts, users added (healing: Min Byunggu; swordsmanship: Song Chiyul), `jutsuIds` on Shadow Army and Rulers factions, nation texts (US, China), Hoshino/Esil/Son Kihoon/Ahn Sangmin/Hwang Dongsuk/Park Jongsoo/Tarnak/Yogumunt linked to events, 3 arc long texts, Seoul/Earth characters. New sources S57-S60 (below). Overlays es/fr stale for the changed texts (owner refresh) |
| 14 | new-standards pass (PRs #385/#392/#386) | done | es/fr overlays refreshed (100 %); estimated anime episode ranges removed (editorial hygiene); battle notes no longer mention pages; ja labels for roles/ranks/categories; world-map pins re-placed by the generator with a label-clearance rule (0 label overlaps at fit view 320-1920 px except a cluster badge touch at ~600 px); Cinzel metric-adjusted fallback (CLS world page 0.058 → 0) | (this PR) | code review + security review run; Lighthouse/real-throttling A/B in the PR description |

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
| S33 | Sportskeeda, "What is the Korean Hunters Association" | editorial | Association HQ in Seoul (Guro district per another guide) | search summary only (fetch 403); unverified |
| S34 | EpicDope, how far Solo Leveling S2 adapted the manhwa (epicdope.com/how-far-did-solo-leveling-season-2-adapt-the-manhwa) | editorial | season 1 of the webtoon ends at ch. 110; anime S2 = ch. 46-110 | web fetch |
| S35 | The Mary Sue, S2 finale chapter (themarysue.com/?p=883391) | editorial | anime S2 ends at ch. 110 (ep. 13 of S2) | web fetch |
| S36 | search summaries: Sportskeeda arc/episode pages, Beebom (Retesting Rank), Twinfinite, Fandom arc snippets | mixed | arc contents | search only (Fandom 402, Sportskeeda/esports.gg 403) |
| S37 | Beebom, "The First S-Rank Gate in Solo Leveling, Explained" (beebom.com/solo-leveling-first-s-rank-gate-explained) | editorial | Kamish, first S-rank Gate | web fetch |
| S38 | Beebom, "National Level Hunters, Explained" (beebom.com/solo-leveling-national-level-hunters-explained) | editorial | National Level Hunters, Gates ≈ 10 years before | web fetch |
| S39 | AnimeHunch, "What are Gates & Dungeons in Solo Leveling" | editorial | Gates and dungeons (no year given) | web fetch |
| S40 | search summaries (TV Tropes, AnimeHunch, Fandom) on when the Gates appeared | mixed | "about ten years ago" | search only |
| S41 | Beebom, "10 Most Powerful Hunter Guilds in Solo Leveling, Ranked" (beebom.com/strongest-hunter-guilds-solo-leveling) | editorial | guilds, masters, members | web fetch |
| S42 | FandomWire, "Solo Leveling: Strongest Guilds in the Series, Ranked" | editorial | guilds | web fetch |
| S43 | search summaries on the Red Gate arc (Sportskeeda and others) | mixed | White Tiger, Kim Chul, Baek Yoonho | search only |
| S44 | search summaries on the Scavenger Guild | mixed | Scavenger Guild | search only |
| S45 | search summaries on the Draw Sword Guild | mixed | Draw Sword Guild | search only |
| S46 | Beebom, Shadow Exchange explained (beebom.com/solo-leveling-sung-jinwoo-shadow-exchange-ability-explained) | editorial | Shadow Exchange | web fetch |
| S47 | Beebom, Monarch's Domain explained (beebom.com/solo-leveling-monarchs-domain-explained) | editorial | Monarch's Domain | web fetch |
| S48 | Beebom, how Jinwoo became the Shadow Monarch (beebom.com/solo-leveling-sung-jinwoo-shadow-monarch) | editorial | Extraction / Preservation / Exchange | web fetch |
| S49 | Beebom, the System explained (beebom.com/solo-leveling-system-explained) | editorial | System, quests, rewards | web fetch (S32 was search-only) |
| S50 | search summaries on Shadow Storage, Ruler's Authority, Domain (Sportskeeda, Fandom, Deltia, FandomWire) | mixed | skill names | search only; nothing verified from here |
| S51 | search summaries on Kargalgan/Fang/Tusk and Kang Taeshik/Son Kihoon (TechWiser, TheReviewGeek, ComingSoon, Sportskeeda, MAL) | mixed | names, episode summaries | search only |
| S52 | search summaries on Esil Radiru and Sung Suho (MAL, Fandom, TheReviewGeek, AniList, Sportskeeda, Destructoid, The Mary Sue) | mixed | Esil, Suho | search only |
| S53 | quotetheanime.com character pages (Sung Jin-woo, Cha Hae-in, Igris, Beru, Sung Il-hwan) | community | appearance | web fetch; discovery only |
| S54 | daddyjim.ai character pages, Appearance sections | community, fandom-derived (same family as S25) | appearance of 14 characters | web fetch; discovery only |
| S55 | mywaifulist.moe, Choi Jong-in | community | appearance | web fetch; discovery only |
| S56 | search summaries (Sportskeeda, Heroes Wiki, Otaku's Notes, FandomWire) | mixed | Go Gunhee eyes, Woo Jinchul hair cross-check | search only |
| S57 | Wikipedia (en) "Solo Leveling season 1" / "season 2" episode summaries | encyclopedia | anime S1/S2 episode plots (Dongsuk raid, Red Gate, Jeju) | web fetch (summarised by the fetch tool, details paraphrased); same lineage as S7 |
| S58 | Beebom hunters/guilds and Shadow Monarch explainers (hunters-guilds-explained, solo-leveling-sung-jinwoo-shadow-monarch) | editorial | classes (no named examples), Extraction / Preservation (Storage) / Exchange | web fetch |
| S59 | search summaries: Sportskeeda/Fandom (Iron taunt, Baek Yoonho forms, Min Byung-gyu), allthings.how/anihk (Kamish's Wrath daggers), criticalhits.com.br (Choi on Jeju) | mixed | taunt, transformation, healer, weapon origin | search only |
| S60 | S3 (ko), S4 (ja), S5 (it), S7 (fr) re-read in full from the saved copies | encyclopedia | per-character data (Scavenger Guild, Iron taunt, Baek white-tiger form, Min Byunggu S-rank healer, Sillad kills Go Gunhee, Tarnak/Yogumunt in the final battle, Liu 7 stars, Ilhwan in a US Gate, Seoul as setting); S7 anime synopses carry exact chapter ranges (ep. 1-25 = ch. 1-110) | already fetched |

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
| char-sl-sung-jinwoo | E-rank, then Shadow Monarch | S1, S3 | verified | ko-wiki adds "S-rank after re-awakening"; text follows S1, no `ninjaRank` |
| char-sl-cha-hae-in | S-rank, only female S-rank in Korea | S1, S3 | verified | spelling "Cha Hae-In" per editions S5-S7 and Tapas |
| char-sl-cha-hae-in, char-sl-sung-jinah, char-sl-yoo-jinho | marriages in the revised timeline (Jinwoo–Cha Hae-In, Jinah–Jinho) | S1 | unverified | single source; text says "revised timeline/epilogue" |
| char-sl-sung-ilhwan | S-rank, vanished ≈ 10 years before; dies, alive again in the new timeline; Rulers' vessel | S1 (S3 lists him, no rank) | unverified | dataset needs_verification, `status: varies_by_era` |
| char-sl-go-gunhee | S-rank, Association chairman; death and "Rulers' vessel" | S1, S3 (rank) | verified (rank) / unverified (death, vessel) | |
| char-sl-song-chiyul | C-rank, kumdo teacher | S1 | unverified | not in ko-wiki; dataset needs_verification |
| char-sl-thomas-andre, char-sl-christopher-reed, char-sl-siddharth-bachchan | National Level ranks 1, 3, 4; Rulers' vessels | S1 (Andre also S3) | unverified | dataset needs_verification |
| char-sl-liu-zhigang | National Level rank 2 | S1, S3 | verified | "7 stars" in China's own system: S3 only, unverified |
| char-sl-hwang-dongsoo | S-rank in the US, becomes the shadow Greed | S1, S3 | verified | Korean nationality from S3 |
| char-sl-goto-ryuji | S-rank, killed by the Ant King in the 4th Jeju raid | S1, S3 | verified (rank) / unverified (death) | |
| char-sl-matsumoto-shigeo | chairman of the Japanese Hunters Association | S1 | unverified | dataset needs_verification |
| char-sl-bellion | Grand Marshal, strongest shadow | S1 (S3 lists him) | unverified | dataset needs_verification |
| char-sl-ashborn | "Monarch of Shadows" and "strongest Ruler" | S1 | disputed | wording inconsistent inside S1; both stated in the text |
| char-sl-legia | hidden boss of the Tokyo S-rank gate | S1 | unverified | place link waits for batch 4 |
| char-sl-sillad | Frost Monarch / king of the snow folk | S1 | unverified | dataset needs_verification |
| char-sl-igris, char-sl-iron | Kim Chul killed in the Baruka fight, becomes Iron (formerly A-rank tank) | S1, S3 | verified | |
| (all) | `status: alive` when no death is stated | S1 | inference | shadows with no stated fate → `unknown` |
| loc-sl-seoul | Seoul as a story place, seat of the Hunters Association | S25, S33 (S1/S3 do not name it) | unverified | dataset needs_verification; corrects the batch 2 plan that took Seoul as given |
| loc-sl-tokyo-s-rank-gate | the Japan-crisis S-rank Gate (hidden boss Legia) is in Tokyo | S1 ("Tokyo S-Rank Gate"), S25; S3 only "a huge Japanese gate" | unverified | Japan level verified (S1, S3); corrects the note "Tokyo is S25-only" |
| nation-sl-united-states | International Guild Conference held in the US; no US city named | S23 (S1 names no place) | unverified | not stated in public text |
| loc-sl-double-dungeon | nearly wipes out Jinwoo's party; survivors Lee Joohee, Song Chiyul | S1, S3 | verified | no Earth position sourced; "Cartenon Temple" name only in S25 → not an entity |
| loc-sl-demon-castle | built by the Architect; Jinwoo defeats Baran; item that cures his mother | S1, S3 | verified | |
| loc-sl-red-gate | "Red Gate incident" (Tank); an A-rank winter-forest Red Gate | S1, S3 | verified | S27 mechanics (sealing, time flow) not written: single editorial source |
| loc-sl-chaos-world | Sirka stranded there, met Cha Hae-In | S1 (Sirka entry) | unverified | possibly sequel-line material → `uncertain` + needs_verification |
| bnd-sl-india, bnd-sl-germany | home countries of Siddharth Bachchan / Lennart Niermann | S1 | unverified | areas without nation |
| arcs 1-22 | 22-arc division and chapter ranges | S20-S24, S36 | unverified | single editorial lineage; no official chapter list consulted |
| arc-sl-side-story | named "Side story", not "Academy" | S13, S29 vs S20-S24 | disputed | "Academy" appears only as a bare label |
| arc-sl-recruitment (+ saga) | ch. 110 ends webtoon season 1; anime S2 ends at ch. 110 (ep. 25) | S34, S35, S18; S1 dates | unverified | single source + date arithmetic (≈ 110 ch. in 107 weeks, 69 in 74) |
| arc-sl-return-to-demon-castle | Baran defeated here (not in arc 9); mother cured | S1, S3, S36 | unverified | |
| arc-sl-hunters-guild-gate | A-rank gate turns into a Red Gate; Choi Jongin, Cha Hae-In | S36 | unverified | search summary only |
| arc-sl-monarchs-war | Go Gunhee killed; Reed first Rulers' vessel to die; Jinwoo kills three Monarchs | S1, S36 | unverified | some fan pages put Reed's death at the end of arc 18: text follows S1 |
| arc-sl-d-rank-dungeon | the D-rank dungeon of arc 1 is the Double Dungeon | S1 (order of events) + arc name | inference | |
| evt-sl-gates-appear | Gates open ≈ 10 years before the story | S38, S40 | unverified | no chapter, no arc |
| evt-sl-kamish-first-s-rank-gate | first S-rank Gate on the US west coast ≈ 8 years before; Kamish kills 100+ S-rank Hunters; National Level Hunters emerge | S37, S38 | unverified | Siddharth's role "most likely" (S38): text only lists him as National Level |
| evt-sl-ashborn-revives-jinwoo | Ashborn revives Jinwoo and passes on his powers in the Monarchs War arc | S25 (S1 unspecific) | disputed | arc-sl-final-battle text aligned to it |
| evt-sl-christopher-reed-killed | Reed dies in the Monarchs War arc | S1 vs S25 (conference arc) | disputed | follows S1 |
| evt-sl-andre-gives-kamish-wrath | gift after the Monarchs War | S25 vs earlier arc text (conference) | disputed | conference arc text no longer mentions it |
| evt-sl-giant-escapes-to-china | a Giant is killed in China by Liu Zhigang | S25 | unverified | only China link in the dataset |
| evt-sl-holy-water-cures-yoo-myunghan, evt-sl-hwang-dongsoo-becomes-greed, evt-sl-jinah-school-attack, evt-sl-cha-hae-in-joins-ahjin, evt-sl-ahjin-guild-founded, evt-sl-seoul-gate-and-shadow-army, evt-sl-no-growth-limit-found, evt-sl-ashborn-black-heart-chaos-world | event details | S25 only | unverified | discovery-grade mirror: candidates for removal if contradicted |
| evt-sl-jeju-fourth-raid-goto-dies | Goto and Min Byung-gu die; Choi Jongin present | S1, S25 | unverified | Choi only from S25 |
| evt-sl-time-rewound-cup-of-reincarnation | the Rulers rewind time by 10 years | S1 ("revised timeline"), S25 ("10 years") | unverified | |
| evt-sl-side-story-* | Giants vs shadow army; Jinwoo and Cha Hae-In | S13 | unverified | generic press-release content |
| faction-sl-korean-hunters-association | chairmen Go Gunhee → Woo Jinchul; surveillance team (Woo, Kang Taeshik) | S1, S36 | verified (chairmen) / unverified (team) | no HQ modelled |
| faction-sl-japanese-hunters-association | Matsumoto chairman; sends Goto's group to Jeju | S1 | unverified | |
| faction-sl-hunters-guild | master Choi Jongin; Cha Hae-In vice master; Strike Team B | S1; S41, S42 | verified (master) / unverified (Cha's role, team) | |
| faction-sl-white-tiger-guild | master Baek Yoonho; Kim Chul (Iron) member; founded by Hunters who left Fiend | S1, S41, S42, S27, S43 | unverified | |
| faction-sl-ahjin-guild | Jinwoo founder, Yoo Jinho vice; name suggested by Jinah; Cha Hae-In joins | S1 (unnamed), S41, S42, S25 | unverified | |
| faction-sl-knights-guild | master Park Jongsoo, A-ranks only; Jinwoo's first contract | S1, S41, S25 | unverified | no member entity |
| faction-sl-scavenger-guild | US guild; Thomas Andre head; Hwang Dongsoo member | S41, S42, S44 | unverified | S1 silent; FandomWire says master unnamed |
| faction-sl-draw-sword-guild | Japan; Goto master; 7 of 11 S-ranks killed by the Ant King; Reiji Sugimoto succeeds | S41, S42, S45 | unverified | S1 silent |
| faction-sl-rulers | vessels: Andre, Liu, Reed, Siddharth, Go Gunhee, Ilhwan | S1 | unverified | Ashborn not a member (disputed wording) |
| faction-sl-shadow-army | Bellion Grand Marshal; Igris, Beru marshals | S1 | verified | |
| (family) | revised-timeline marriages | S1 | unverified | not in the family tree, only in relationship labels |
| tec-sl-shadow-extraction | Jinwoo extracts shadows from the dead (Iron, Kaisel, Greed, Beru) | S1 (unnamed), S48 (name) | verified | |
| tec-sl-shadow-preservation | skill name "Preservation" | S48 vs S50 ("Storage") | disputed | dataset needs_verification |
| tec-sl-shadow-exchange | swap places with a shadow, cooldown | S1 (name only), S46 | unverified | |
| tec-sl-monarchs-domain | obtained at the Demon Castle | S47 | unverified | numeric bonus not written |
| tec-sl-rulers-authority | telekinesis; Ilhwan; Jinwoo's use | S1; S50 (Jinwoo) | unverified | |
| tec-sl-cup-of-reincarnation | who uses it: Jinwoo (S1) vs the Rulers (event text) | S1, S25 | disputed | ability text neutral, only Jinwoo linked |
| tec-sl-transformation-magic, tec-sl-fire-magic | specialties of Baek Yoonho / Choi Jongin | S1 | unverified | specialty lists only |
| char-sl-min-byunggu | spelling Byung-gyu (S1) vs Byung-gu (S25) | S1, S25 | disputed | name "Min Byunggu", both as aliases |
| char-sl-kargalgan | boss Kargalgan = shadow "Fang" (anime, Yen Press) / "Tusk" (Tappytoon, game) | S1, S51 | unverified | one entity, aliases |
| char-sl-kamish | Antares's servant, "greatest calamity" | S37 | unverified | not called a dragon in the text |
| char-sl-esil-radiru | webtoon/anime character (anime S2 ep. 8); succeeds Baran in the sequel | S1, S52 | unverified | canon; sequel sentence labelled as such |
| char-sl-sung-suho | protagonist of *Ragnarok*, son of Jinwoo and Cha Hae-In | S11, S1, S52 | unverified | `uncertain` (owner decision) |
| (portraits) | hair/eye colours and clothes of 18 characters | S3, S4 (Igris plume, Beru ant form, Antares red hair/beard); S53-S56 (rest) | unverified | appearance is not a fact page, but recheck against official character art descriptions |
| (batch 10 secondary) | Kang Taeshik, Hwang Dongsuk, Yoo Myunghan, Ahn Sangmin, Park Jongsoo, Son Kihoon, Sugimoto, Hoshino, Lennart, Tarnak, Yogumunt, Lee Eunseok, Min Byunggu | S1 character list | unverified | single source → needs_verification |
| (batch 13) arcs 1-13 | arc chapter boundaries agree with the chapter ranges printed in the fr-wiki anime synopses (ep. 5-6 = 18-24, 7-9 = 25-34, 10 = 34-37, 11-12 = 37-45, 13-14 = 46-55, 15 = 56-61, 16-18 = 61-76, 20 = 82-87, 21-25 = 88-110) | S7 vs S20-S24 | corroborated | arcs stay `needs_verification` (the 22-arc division itself is editorial); arcs 14-20 still not confirmable; chapter 166 (father reunion), 177 (Antares) and 178 (return to the past) appear in CBR/Sportskeeda titles |
| evt-sl-lizard-dungeons-c-rank-clear, arc-sl-dungeon-and-lizards | ch. 18-24 = the C-rank insect dungeon with Hwang Dongsuk's party (S7, S1, S4); the "lizard monsters" of the community label are NOT confirmed | S7, S1, S4 vs S36 | disputed | event stays needs_verification; "lizard" claim removed from the public descriptions and the event title (2026-12-05); the arc keeps its community label "Dungeon & Lizards" as a name only |
| 16 events flipped to verified | double-dungeon-wipe-out, system-chooses-jinwoo, jinwoo-can-level-up, job-change-quest, igris-first-shadow, red-gate-incident, tank-joins, baran-defeated, mother-cured, jeju-fourth-raid-goto-dies, ant-king-beru, go-gunhee-killed-woo-jinchul-chairman, ashborn-revives-jinwoo, christopher-reed-killed, ilhwan-dies-in-jinwoos-arms, antares-invades | S1 + S3/S4/S5 (two independent encyclopedias agree on the fact) | verified (facts) | `mangaChapters` of events in arcs 14-20 remain the editorial arc range; Choi Jongin's presence in the 4th Jeju raid rests on S25 + S59 (criticalhits); Kim Chul's White Tiger membership S41/S43/S59 |
| char-sl-bellion, thomas-andre, christopher-reed, sillad, song-chiyul, kang-taeshik, hwang-dongsuk, min-byunggu, kargalgan, esil-radiru, tarnak, yogumunt | verified | S1 + S3 and/or S4 (+ S5/S6/S7) | verified | Min Byunggu: ko-wiki spells 민병구 = Byung-gu, supports the dataset spelling; Sillad text rewritten (kills Go Gunhee, S3+S4; the old "investigates Jinwoo after Jeju" sentence dropped); ko-wiki calls the Frost Monarch "Baruka" (conflicts with S1/S4 Sillad; Sillad kept) |
| tec-sl-transformation-magic, tec-sl-fire-magic | white-tiger/beast form of Baek Yoonho; fire-type mage Choi Jongin | S1, S3, S4 | verified | |
| tec-sl-taunt | Iron uses a taunt and a hammer | S3 (ko), S59 | verified (already default) | |
| tec-sl-kamishs-wrath | twin daggers made from Kamish's remains | S59 (3 editorial) | verified (already default) | the earlier "S37" support for "made from Kamish" does not hold: S37 only describes the Gate; wording now rests on S59 |
| tec-sl-cup-of-reincarnation, evt-sl-time-rewound-cup-of-reincarnation | ten-year rewind; who uses the Cup (Jinwoo S1 / Rulers at Jinwoo's request S59) | S1, S59 | disputed | ability text says "the use that creates the revised timeline"; stays needs_verification |
| nation-sl-china | Liu Zhigang is 7-star in China's star ranking (max 5) | S3, S4 | verified (was S3 only) | |
| nation-sl-united-states | Andre heads the Scavenger Guild; Dongsoo emigrated and belongs to it; Ilhwan appears in a US Gate | S3, S4, S7 (ep. 15 "a strange individual captured in the US") | verified | the 2nd-order claim that the conference is in the US stays unwritten in the nation text |
| loc-sl-seoul | Seoul as the story's setting (Jinwoo works there as an E-rank Hunter; "Seoul" is an official Korean volume section title) | S5, S33 | verified | nothing of the S25-only Gate event written in the location text; bnd-sl-seoul and the event stay needs_verification |
| char-sl-hoshino-minoru | survives the Ant King thanks to Goto; Ishida Mari in the same group | S1 | unverified | linked to the 4th-raid event, Jeju arc and place |

## Open issues

- Checked at the publication gate (2026-12-05): the modal's "zoom into location" button on the South Korea and Gate pins opens the korea / dungeons sub-maps (Playwright, 0 page errors). The raw double-click gesture is still exercised only through that button, not directly.
- Thin pages: none left after batch 13 (classifier A 117 / B 0 / C 0 / noindex 0).
- Still open after batch 13: 34/59 events without place (no sourced place entity; sub-places of Seoul/US are not modelled), Sugimoto, Lennart and Suho linked to no event, `needs_verification` events 43, S25-only events (Seoul Gate, no-growth-limit, holy water, Greed's place, Jinah school attack, earth-holds, Cha Hae-In joins).
- Public texts carry no provenance (sources/ledger only here): keep it that way in every batch.
- Ragnarok flag decided (owner 2026-12-05): Ragnarok entities (Sung Suho, …) get `canonStatus: 'uncertain'` + a
  ledger row "official sequel by other authors, outside the webtoon perimeter"; their chapters are never written in
  `mangaChapters`. Planned for batch 10.
- Spot check of the chapter list (Kakao/Tapas) for numbering 180-200 and arc boundaries 14-20.
- Character first chapters/episodes: unsourced so far (Hangul names now from S3 for 27 characters). Official Kakao/Tapas pages and Namuwiki/Fandom unreachable: the 9 needs_verification characters wait for a spot check.
- Pin label collisions on `sl-map-world` (2026-12-05, fixed in the generator, data only): at fit view the East Asia pins, the China label and the symbolic Gate pin overlapped (390 px: `loc-sl-united-states` vs `loc-sl-gates`, cluster vs `loc-sl-china`; 1366 px: South Korea vs Japan). Pins moved in `scripts/mapgen/sololeveling.py` (`PINS_BY_LEVEL["world"]`): South Korea (1710,340) → (1712,344), Japan (1750,381) → (1734,402; Kyushu), China (1530,327) → (1680,284; north-east), Gates (760,430) → (840,590; equatorial Atlantic, ≥ 45 from land/decoration). New `check_pins` rule 6 (`label_overlaps`): replicates the engine's grid clustering (54 px cells / zoom quantized to 0.05) and requires no pin-label or cluster box overlap at the fit zooms of 320-390 px (0.2), 768 px (0.326) and 1366 px (0.579). Measured in Playwright: 0 overlaps at 320, 390, 768, 1366, 480, 1024, 1440, 1920 wide. Known trade-offs: at 320-390 px the three East Asia pins (China, South Korea, Japan) merge into one "3" cluster (no placement inside the areas keeps China's label clear of the Korea/Japan cluster at zoom 0.2, the areas are too small); at intermediate widths (~600 px, fit zoom ≈ 0.25-0.4) Japan's label can still touch the Korea/Japan cluster badge. The widths in `PIN_LABEL_PX` are measured EN labels: update them when a label changes. The `sl-map-korea` / `sl-map-dungeons` buttons ("Zoom into location") re-checked after the move: both open.
