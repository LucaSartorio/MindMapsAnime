# Fullmetal Alchemist — world pipeline

- slug: `fullmetalalchemist` · urlSlug: `fullmetal-alchemist` · status in worlds.ts: available (owner approval
  2026-11-23; published in it/en/es/fr once this branch is merged)
- canon perimeter: the manga by Hiromu Arakawa (Square Enix, Monthly Shōnen Gangan, Aug 2001 issue → Jul 2010 issue;
  108 chapters, 27 tankōbon volumes). Bonus/gaiden stories in the volumes are outside the 108-chapter count and
  are added only if a batch needs them (flag them in the ledger)
- adaptations flagged as: *Fullmetal Alchemist: Brotherhood* (2009-2010, 64 ep.) = manga-faithful, used only for
  `animeEpisodes` references; the 2003 anime (51 ep.) and its film *Conqueror of Shamballa* = separate continuity
  (diverges from the manga after the early volumes), **excluded**; the film *The Sacred Star of Milos* (2011,
  anime-original) → **included** as `canonStatus: 'movie'` (owner decision 2026-11-23); live-action films excluded
- id prefix: `fma` (`char-fma-…`, `loc-fma-…`, `evt-fma-…`, `arc-fma-…`, `faction-fma-…`); dataset export `fmaDataset`
- last update: 2026-11-23 · next step: owner review + merge of the branch; then verification passes on needs_verification items (manga volumes, Norma/Kurokawa editions)

## Model mapping (discovery, to confirm per batch with sources)

- Power system (`config.ability`, term already "Alchemy"): categories to define in batch 9 from sources (e.g.
  Amestrian alchemy, Xingese alkahestry, homunculus abilities, Philosopher's Stone); none written yet.
- Rank system: Amestris military ranks (`characterRank` = "Military rank", already in `WorldConfig`); State Alchemist
  titles as data, not config.
- Map levels (plan, batch 2): one world map (Amestris + neighbouring countries) and, if sources support a layout,
  sub-maps for Central City. Original generated SVG only (`scripts/mapgen/kit.py`), no traced official maps.
- Optional kinds that make sense: battles, family (Elric / Rockbell / Armstrong / Hohenheim lines), structure
  (military, Homunculi), teams (only if a real team exists in the work). Tournaments: none in the work → skipped.

## Batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| 1 | config + skeleton + loader | done | all kinds 0 | 54bdf82 | existing `worlds.ts` entry kept (id/slug/urlSlug/theme/metadata/config unchanged, metadata matches S2); `src/data/fullmetalalchemist/index.ts` + loader in `registry.ts`; `WORLD_STYLES` placeholder entry already present |
| 2 | map levels + generator | done | levels 1 (`fma-map-world`, viewBox 1500×1000) | (this commit) | schematic original SVG (76 KB, deterministic) from `scripts/mapgen/fullmetalalchemist.py`: abstract Amestris outline, 5 areas, Drachma/Briggs N, Creta W, Aerugo S, Xing + desert E; no cities, no railways, no sub-maps. Area polygons `AMESTRIS_AREAS` (central/north/east/south/west) + `AREA_LABELS` ready for `MapBoundary` in batch 4; `PINS` empty |
| 3 | main characters | done | chars 28 (2 main, 24 major, 2 supporting; 25 canon + 3 movie); 6 needs_verification | (this commit) | files `charactersAmestris/Xing/Homunculi/Milos.ts` + `characterHelpers.ts`; `FMA_ROLES` (7 roles) in `config.ts` → `WorldConfig.characterRoles`; no nation/place/faction/event/family links yet (later batches); first manga appearance only for Ed, Al (ch. 1), Mustang (ch. 4), Scar (ch. 5); inferred Brotherhood "Ep. 1" removed by the orchestrator (not sourced) |
| 4 | places, nations/regions | done | nations 5, boundaries 5, locations 18 (15 verified area / 3 needs_verification position); 20 events placed; 6 characters with a home place; 6 derived journeys | 4 partial: dbbf1b4 · completion: c14442e + (this commit) | first pass: Central City, Fort Briggs, Ishval, Table City. Completion (owner: "enrich the map as much as possible"), from S30 (ja.wikipedia §舞台, read as raw wikitext) + S32/S34: East City, Resembool, Liore, Youswell (East); Dublith, Rush Valley, South City (South); North City (North); West City (West); Kanama (Central outskirts); ruins of Xerxes (desert, no nation); Baschool, Fotset, Pendleton needs_verification (single/community position). Pins in `PINS` with inside-area, edge and ≥ 45-unit spacing checks; positions inside areas are schematic. Excluded: Xenotime, Aquroya, Kishua (2003 anime), Asbeck (canon unconfirmed), Central landmarks (no sub-map). 8 locations thin (noindex) — not padded |
| 5 | arcs | done | arcs 18 (17 manga covering ch. 1-108 contiguously + 1 movie); all needs_verification | (this commit) | `arcs.ts`; names/boundaries are an editorial convention (no official arcs, single source S14); Brotherhood episode ranges from a community list (S15) cross-checked with episode titles (S16); Milos at `order` 13 (S6 editors place it around ep. 21); no `saga` grouping (none sourced); `eventIds` derived from events in `index.ts` |
| 6 | events | done | events 57 (53 manga with `mangaChapters` + 4 Milos `movie`); 41 verified / 16 needs_verification; manga coverage 100/108 ch. (93 %), 0 gaps ≥ 5 | (this commit) | `eventHelpers.ts`, `periods.ts` (editorial phase labels, no in-story dates), `eventsEarly.ts` (31), `eventsWar.ts` (26); ≥ 1 event per arc; backstory (Xerxes, Hohenheim, Ishval, human transmutation) at order 10-60 with the chapters where the manga shows it; no `locationId(s)`/`factionIds`/`battle` yet; `verified` = event in a Brotherhood summary + chapter pinned by ≥ 2 signals (titles S2, footnotes S9/S10); uncovered single chapters: 22, 25, 26, 28, 63, 80, 81, 98 |
| 7 | factions, relations, family | done | factions 11 (9 manga + 2 movie; 3 needs_verification); family 3 links; 13 characters got extra relations | (this commit) | `factions.ts` (types army/organization/clan/group, already labelled), `structure.ts` (`factionKit` organigrams; people without a page only as labels), `family.ts` (Hohenheim → Edward, Alphonse; Edward–Winry); membership in `Faction.characterIds` (like JJK); relations only added, none rewritten. Relatives without a page (Trisha, Rockbell and Armstrong parents, Gracia/Elicia Hughes, Sig Curtis, Emperor of Xing) → batch 10 |
| 8 | battles, markers | done | battles 11; markers 3 (deaths `morte` 16 tagged / 3 placed · homunculi `omuncoli` 26 / 3 · philosopher's stone `pietra-filosofale` 15 / 3) | (this commit) | `battles.ts` (`battleKit` → `applyBattles`), `markerTags.ts` (`withEventTags`), `config.mapMarkers` in `worlds.ts`; sides ⊂ event characterIds (no event edited); outcomes only where stated; `interrupted` for Scar vs Elrics, Olivier vs Sloth, Mustang vs Envy; Pride consuming Gluttony NOT a battle (removed by the orchestrator: an ally absorbed, not a fight); no tournaments in the work; most tagged events stay off the map until batch 4 places more cities |
| 9 | power system | done | abilities 30 (28 canon + 2 movie; 2 needs_verification); 6 categories; 29/30 indexable | (this commit) | `FMA_ABILITY_CATEGORIES` in `config.ts` → `ability.categories` (principle, amestrian_alchemy, alkahestry, forbidden_alchemy, homunculus, milos); no `ability.attribute` (source-of-power facet rests on community material); no automail entries (technology, not alchemy); `abilities.ts` with `jutsu.characterIds` → derived `character.jutsuIds`; art falls back to the world motif (`magic_circle`), no `WORLD_FORMS` mapping needed; thin: `scar-reconstruction`; orphan: `chimeric-alchemy` (no user page until batch 10). The brief's "red water" for Milos was the orchestrator's mistake (2003-anime concept): not in the sources, correctly not modelled |
| 10 | routes, secondary chars, portraits | done | part A done: +24 characters (52 total; 23 canon + 1 movie; 14 needs_verification); family 3 → 15 links; 9 organigram labels → members; 17 event `characterIds` additions; 0 hand-written routes (1 derived journey) | (this commit) | `charactersSecondary.ts` + Miranda in `charactersMilos.ts`; people linked to events only where the event text already names them; `chimeric-alchemy` orphan resolved (Tucker); Alex/Olivier now siblings (father Philip), Ling/May half-siblings (Emperor of Xing); skipped: Xiao Mei (only "May's pet panda"), Armstrong mother/sisters (unnamed), Sheska, Slicer brothers. Part B: 26/26 main/major portraits in `appearance.ts` (`withAppearance` applied last), built only from textual descriptions; colours mostly from community profile sites (S27-S29, partly 2003-anime oriented) → to recheck; unsourced details left to kit defaults (generic faces for Sloth, Julia, Melvin; default short hair makes several women look generic). Arc Mining Town text rephrased (i18n false positive) |
| 11 | translations | done | it/en 100 % (validate:i18n 0/0); es 767/767 and fr 767/767 overlay texts (15 world-config strings live inline in `worlds.ts`) | (this commit) | owner asked for it/en/es/fr: overlays `i18n/es.ts`, `i18n/fr.ts` via i18n:extract → translate → i18n:merge (0 stale); loaders in `worldTranslationLoaders`, `translatedLocales: ['es','fr']`; `i18n:index` skips non-published worlds (FMA enters the index at publication); `i18n:audit` OK. Official es/fr terms checked only against es.wikipedia / fr.vikidia (no publisher glossary): Homunculi names, place names and quoted chapter titles kept in English; many epithets are own translations. Orchestrator removed internal source ids "(S24)", "(S6)" from 6 public texts (it/en/es/fr) |
| 11b | provenance cleanup (pre-publication) | done | 17 provenance-only event `longDescription`s removed; ~20 content texts rewritten without source notes (it/en/es/fr); epilogue: Brotherhood-only Havoc detail dropped from the canon event | (this commit) | provenance lives only in this manifest (sources + ledger); entity uncertainty is carried by `referenceStatus`, not by text; overlays 750/750 per locale, 0 stale, 0 orphans; indexable counts unchanged |
| 12 | publication gate | done | 150 pages per language (it/en/es/fr) prerendered; sitemap-fullmetal-alchemist.xml | 7821b38 + (this commit) | owner approval 2026-11-23; `status: 'available'`, world description rewritten, `seo:slugs` lock imported, `i18n:index` (es/fr 0/140 untranslated), race/tag labels (homunculus, amestris, vicino, area), `social:catalog` (only FMA additions + versus summary counts) + `social:schema`, `social:validate` OK; `npm run smoke` OK (build + seo:check OK, 0 FMA warnings); spot check: world page index+canonical+5 hreflang, localized titles (Codicia, Père), thin pages (e.g. Kanama) noindex and out of the sitemap |

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | *Fullmetal Alchemist* manga, Hiromu Arakawa, Square Enix (108 ch., 27 vol.) | primary | canon perimeter | not directly consulted (no access in this session) |
| S2 | Wikipedia, "List of Fullmetal Alchemist chapters" (en.wikipedia.org/wiki/List_of_Fullmetal_Alchemist_chapters) | reputable secondary | serialization dates, 108 chapters, 27 volumes | web search summary only; the chapter table is still to be fetched (batch 5/6) |
| S3 | Anime News Network, "Manga vs. Anime: Fullmetal Alchemist" (2016-05-11); /Film, "Why the two Fullmetal Alchemist series are so drastically different" | editorial | 2003 anime diverges (manga at ~5 vol. when it began); Brotherhood follows the completed manga | web search summary |
| S4 | CBR, "Fullmetal Alchemist: Brotherhood is a masterclass in worldbuilding" (cbr.com/fullmetal-alchemist-brotherhood-masterclass-worldbuilding-anime/) | editorial | five areas (Central + 4 cardinal), Drachma larger, Briggs, Ishval in the East | web fetch |
| S5 | CBR, "10 Things You Need To Know About Amestris" (cbr.com/fullmetal-alchemist-amestris-facts-trivia/) | editorial | neighbours: Drachma N, Creta W, Aerugo S; Briggs on the Drachma border; Ishval in the East | web fetch |
| S6 | Wikipedia, "Fullmetal Alchemist the Movie: The Sacred Star of Milos" | encyclopedia | Table City on the Amestris–Creta border; the Valley | web fetch |
| S7 | Wikipedia, "Amestris (Fullmetal Alchemist)", "Fullmetal Alchemist", "Fullmetal Alchemist: Brotherhood" | encyclopedia | Central City capital; Briggs north; few foreign countries named | web fetch; no detailed geography |
| S8 | Fullmetal Alchemist Wiki (fma.fandom.com: Amestris, List of Locations, city pages, Xerxes, Nationwide Transmutation Circle) | community (discovery only) | leads on city positions (East/South/West/North City, Rush Valley, Dublith, Baschool, Reole, Xerxes) | direct fetch blocked (HTTP 402/403): only search-result summaries; nothing from here is `verified` |
| S9 | Wikipedia, "List of Fullmetal Alchemist characters" | encyclopedia | Japanese names, ranks, roles, Homunculi abilities/fates, Hohenheim, Xing characters | web fetch via summarizer; ~100k of ~188k characters read; summaries sometimes mix the 2003 anime → only manga-consistent statements used |
| S10 | Wikipedia, "Edward Elric", "Alphonse Elric", "Roy Mustang", "Scar (Fullmetal Alchemist)" | encyclopedia | first appearances (Ed/Al ch. 1, Mustang ch. 4, Scar ch. 5), Mustang's blinding, Scar's backstory | web fetch |
| S11 | Wikipedia, "Fullmetal Alchemist" (main article) | encyclopedia | manga ending summary | web fetch (first 100k characters) |
| S12 | Screen Rant, "Fullmetal Alchemist Endings Explained" (screenrant.com/fullmetal-alchemist-endings-explained-manga-brotherhood-ed-al/) | editorial | manga epilogue (Ed/Winry, Al to Xing, Havoc, Scar, Ling, Pinako) | web fetch; does not cover Olivier, Izumi, Hawkeye |
| S13 | TV Tropes (Scar), mirror of an old Wikipedia "State Military characters" article | community / mirror | discovery only | search summaries only; nothing relied on |
| S14 | Epic Stream, "All Fullmetal Alchemist Arcs in Order" (epicstream.com/article/fullmetal-alchemist-arcs-in-order) | editorial, single source | the 17 manga arc names + chapter ranges | web fetch; gives no basis for its division |
| S15 | MyAnimeList user stack "Fullmetal Alchemist Anime Watch Guide" (myanimelist.net/stacks/58056) | community, user-made | Brotherhood episode range per arc | web fetch; not authoritative |
| S16 | Wikipedia, "List of Fullmetal Alchemist: Brotherhood episodes" | encyclopedia | episode titles + summaries (descriptions; title cross-check of S15 boundaries) | web fetch |
| S18 | /Film, "How the Fullmetal Alchemist: Brotherhood anime shortchanges the manga's best arc"; Yen Press vol. 15 blurb; Goodreads review | editorial / publisher blurb | Ishval flashback = vol. 15 (ch. 58-61), condensed into ep. 30 | search snippets only |
| S19 | daddyjim.ai chapter/episode pages (ch. 1, ch. 23, ep. 40) | community / aggregator | ep. 40 ↔ ch. 74-76, ch. 23 = human transmutation, ch. 1 summary | search snippets only; low reliability |
| S20 | web search "Fort Briggs, Olivier, Buccaneer, Miles" (CBR, MyAnimeList, otakuauthor, fandom snippets) | community / editorial, snippets | corroboration only: Briggs guards the Drachma border; Miles, Buccaneer under Olivier | snippets; ranks conflict → no ranks used |
| S21 | Japanese Wikipedia, 鋼の錬金術師 | encyclopedia | Japanese terms (錬丹術 qi-based and medical, 人体錬成, 真理の扉, 錬成陣, 等価交換, 賢者の石, 合成獣, 機械鎧) | web fetch (first 100k of 155k characters) |
| S22 | CBR, "Fullmetal Alchemist: Most Powerful Alchemy, Ranked" (cbr.com/fullmetal-alchemist-most-powerful-alchemy-ranked/) | editorial | blood seal, chimeric alchemy, Scar's arms, alkahestry near Father, Stone as an item | web fetch; Scar's left-arm claim single-source |
| S23 | web search results (TV Tropes, fan wikis) on alkahestry and Kimblee | community, snippets | corroboration only | nothing relied on |
| S24 | Japanese Wikipedia, 鋼の錬金術師の登場人物一覧 (raw wikitext) | encyclopedia | Rockbell parents (Urey, Sara), Philip Gargantos Armstrong, Emperor of Xing, Miles/Buccaneer ranks, Fuery, Ross/Brosh | single detailed source for several minor facts |
| S25 | MyAnimeList character pages (Urey/Yuriy, Sara/Sarah Rockbell, Philip Gargantos Armstrong) | community database, snippets | corroboration of names / romanisation only | search snippets |
| S26 | CBR, Hohenheim backstory article (cbr.com/fullmetal-alchemist-hohenheim-edward-alphonse-dad-backstory-fathers-plan/) | editorial | Hohenheim's blond ponytail and beard | web fetch |
| S27 | absoluteanime.com FMA character profiles | community, 2003-anime oriented | hair/eye colours of most portraits | web fetch; weak — recheck before publication |
| S28 | animemanga.com character pages (Edward, Armstrong, Gluttony) | community database | Ed's braid and gold eyes; Armstrong's lock, moustache, eyes; Gluttony's look | web fetch |
| S29 | absoluteanime.com Brotherhood profiles (Lan Fan, Ling, May) | community | hair/eye colours for the Xing characters | web fetch |
| S30 | ja.wikipedia 鋼の錬金術師 §舞台 / §用語 (raw wikitext) | encyclopedia | area of each city, regional HQs, Great Eastern Desert, Xerxes, blood crests | read in full (lines ~172-275) |
| S31 | ja.wikipedia 鋼の錬金術師の登場人物一覧 / 主要な登場人物 | encyclopedia | postings (Fuery South, Breda West, Falman North), Izumi in Dublith, Devil's Nest, Envy staging the Liore riot | raw wikitext |
| S32 | it.wikipedia "Geografia di Fullmetal Alchemist" | encyclopedia | cities with positions (Baschool east of Briggs, Table City south-west), anime-only list | web fetch |
| S33 | es.wikipedia "Anexo:Lugares de Fullmetal Alchemist" | encyclopedia | corroboration only (mixed with the 2003 anime) | web fetch |
| S34 | fr.wikipedia "Fullmetal Alchemist" §Géographie | encyclopedia | five areas with their cities | web fetch |
| S35 | es.wikipedia character / glossary / volume pages; fr.wikipedia series, chapter list (Kurokawa titles, spines), Brotherhood (Dybex titles), Milos film | encyclopedia | official es/fr names | web fetch / raw |
| S36 | Livres Hebdo / Electre Kurokawa blurbs (vol. 16, 21, 26) | publisher catalogue | fr spellings "Homonculus", "Pride", "Central City" | web fetch |
| S37 | fma.fandom.com snippets (Pendleton, Fotset, circle points), daddyjim.com Aerugo war page, SpaceBattles snippet | community | Fotset / Pendleton fronts only | snippets; needs_verification |
| S17 | aggregator / search summaries for ch. 3-4 | community / aggregator | short Mining Town / Battle on the Train descriptions only | search summary only; low reliability |

Batch 3 also used S6 (Milos film characters) and S2 (full chapter table, as context).

Batch 10A re-read S9 as raw wikitext incl. footnotes (Trisha, Tucker, Marcoh, Barry, Sig, Breda/Falman/Fuery, Ross/Brosh, Greed's chimeras, Fu, Emperor) and S6 (Miranda).

Batch 9 re-read S11 (Setting section), S9 (powers), S10 (Scar, Mustang, Ed, Al), S6 (Milos alchemy, Sanguine Star).

Batch 7 re-read S9 (both halves: military, Mustang's squadron, Homunculi, Ishvalans, Xing clans, Greed's chimeras, Briggs, family facts) and S6 (Black Bats, Cretan army).

Batch 6 re-read S2 (full chapter-title table), S16 (episode summaries ep. 1-64), S9 (in full: chapter footnotes), S10 (chapter citations, partly inconsistent), S6 (Milos plot). Not reachable: supersummary.com (HTTP 429); no per-chapter summary site found.

Batch 5 also re-used S2 (volume ↔ chapter table; it names no arcs), S6 (Milos placement), S11 (plot sequence).

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| world-fullmetalalchemist | 108 chapters, 27 volumes, serialized 2001-2010 | S2 | unverified | MyAnimeList counts 116 (bonus material); 108 = main story, used as perimeter |
| map (batch 2) | Amestris = landlocked, Central + North/East/South/West areas; Drachma N (Briggs range on the border), Creta W, Aerugo S | S4, S5, S8 | verified | drawn on the world map |
| map (batch 2) | Overall shape of Amestris's border | — | unknown | map uses an abstract outline, not the official silhouette |
| map (batch 2) | Xing lies east of Amestris beyond a desert | S8 | unverified | label only; "Great Desert" vs "Eastern Desert" not reconciled |
| (batch 4) | Ishval in the East Area; its position inside the area (south-east?) | S4, S5 (area) · S8 (position) | unverified (position) | pin position must be marked needs_verification |
| (batch 4) | Resembool's area; Liore "western desert"; Dublith / Rush Valley in the South | S8 | unverified / unknown | do not place without a better source |
| (batch 4) | Table City / the Valley (Milos) on the Amestris–Creta border | S6 | verified (coarse) | `canonStatus: 'movie'` |
| char-fma-roy-mustang | rank "Brigadier General (formerly Colonel)" | S9, S10 | unverified | S9 summary garbled; epilogue rank not confirmed → needs_verification |
| char-fma-riza-hawkeye | alive at the end | search snippet only | unverified | needs_verification |
| char-fma-alex-louis-armstrong | alive at the end; rank Major | S9 (rank) | unverified (status) | needs_verification |
| char-fma-olivier-mira-armstrong | alive at the end | S10 (Scar page), review snippet | unverified | needs_verification |
| char-fma-izumi-curtis | alive; treated by Hohenheim; Sloth fight with Armstrong and Sig | S9 | unverified | needs_verification |
| char-fma-greed | order of the two incarnations (original body vs Ling's body) | S9 | unverified | one entry; text avoids claiming the order; needs_verification |
| char-fma-father | `status: 'deceased'` for being pulled back into the Gate | S9 | disputed (semantic) | description explains it; `unknown` is the alternative |
| char-fma-melvin-voyager, char-fma-ashleigh-crichton | what Atlas did to the real Ashleigh | S6 | disputed (inside the source) | text says "attacked"; he survives as Colonel Herschel |
| (batch 3) | first manga appearance of 24/28 characters | — | unknown | left blank; the "earliest chapters cited" in S9 are not first appearances |
| char-fma-may-chang, char-fma-ling-yao, char-fma-king-bradley | names "May Chang" (Viz) vs "Mei Chan"; "Ling Yao" (official English) vs "Lin Yao"; rank "Führer" | S9, S11, S12 | note | official English forms used |
| arc-fma-* (manga) | the 17-arc division and chapter boundaries | S14 | unverified (editorial) | no official arcs; all needs_verification |
| arc-fma-* (manga) | Brotherhood episode ranges | S15 + S16 title cross-check | unverified | ep. 19 and 29 shared by two arcs; ep. 1-2 sit in Dublith (Brotherhood opens out of order) |
| arc-fma-mining-town, arc-fma-battle-on-the-train | content of ch. 3 and 4 | S2 titles, S17 | unverified (thin) | check against vol. 1; no episodes listed |
| arc-fma-rush-valley | the Elrics' presence in ch. 17-19 | — | unknown | only Winry listed |
| arc-fma-sacred-star-of-milos | placement at `order` 13 (around ep. 21, range ep. 15-24) | S6 | editor estimate | not official; move to the end if a strict order is preferred |
| arc-fma-* | descriptions paraphrased from Brotherhood summaries (manga-faithful per S3) | S16, S11 | proxy source | manga not consulted directly |
| arc-fma-briggs | Xerxes flashback (ch. 75, ep. 40) kept inside the arc | S2, S16 | unverified boundaries | longDescription only |
| arc-fma-promised-day | volume gaiden (vol. 3, 4, 7, 8, 14, 23, 24, 27) outside the 108 chapters | S2 | note | not added |
| arc-fma-* | Italian arc names are own translations | — | unofficial | revisable without touching ids |
| evt-fma-* | chapter ↔ event mapping | S2 titles, S9/S10 footnotes, S16 | unverified (no manga read) | 41 verified = ≥ 2 signals; 16 needs_verification |
| evt-fma-* | Wikipedia chapter footnotes disagree by ±1 | S9, S10, S2 | disputed (sources) | e.g. Ross's faked death cited at ch. 40 and 41 though Lust dies ch. 39 → wide ranges used |
| evt-fma-ross-faked-death | ch. 36-38 | S16 ep. 17, S10 | unknown | range inferred from titles; needs_verification |
| evt-fma-xerxes-falls | who made whom (Father / Hohenheim) | S16 ep. 40, snippets | disputed (inside sources) | text kept generic; ep. 40 ↔ ch. 74-76 from S19 only |
| evt-fma-elrics-human-transmutation | ch. 23 holds the attempt; flashback may spread over ch. 22-24 | S2, S10, S19, S16 ep. 2 | unverified (extent) | |
| evt-fma-edward-becomes-state-alchemist | ch. 24 | S2 title, S16 ep. 2 | inferred | needs_verification |
| evt-fma-cornello-exposed-liore | stone real vs fake; place name Liore vs Reole | S19 vs S16 ep. 3 | disputed | text says "supposed Stone" |
| evt-fma-ishval-war-begins | Envy started the civil war (ch. 51) | S16 ep. 25, S9 | unverified | details left out; needs_verification |
| evt-fma-ishval-war-of-extermination | ch. 58-61 flashback, ch. 57 frame story | S18, S2, S10 | unverified (boundary) | Brotherhood compresses it into ep. 30 |
| evt-fma-marcoh-confesses-ishval-truth | who held Marcoh at the time | S16, S10 | unknown | text silent |
| evt-fma-kimblee-killed | Pride devours Kimblee (ch. 93) | S9 only | unverified | needs_verification |
| evt-fma-final-battle-father-defeated | Father's defeat / Greed's sacrifice at ch. 107 or 108 | S9, S10 | disputed (sources) | range 107-108 |
| evt-fma-journeys-end-epilogue | Havoc's legs request | S16 ep. 64 only | Brotherhood only | flagged in longDescription |
| evt-fma-milos-atlas-unmasked | what Atlas did to the real Ashleigh | S6 | disputed (inside source) | text: "took his face and identity" |
| evt-fma-* | Brotherhood reorders some chapters (e.g. ep. 18-19 vs ch. 39-41) | S16, S2 | note | `animeEpisodes` are references, not mappings |
| loc-fma-ishval | pin position inside the East Area | S4, S5 (area) | unverified (position) | needs_verification |
| evt-fma-* → loc-fma-central-city | events whose text says "Central" are placed in Central City | S4, S5 (capital in Central) | interpretation | 5 events; "Central" is used for the capital in the sources |
| nation-fma-creta, nation-fma-aerugo, nation-fma-xing | nation `type` (`minor_nation`, `uncertain`) | — | editorial | size not sourced; Drachma `great_nation` = "larger than Amestris" (S4) |
| map labels | area/nation names drawn in the SVG and in `labelPosition` | — | note | the "nation labels" layer is off by default (like Naruto's PNG): turning it on doubles the text; decide before publication |
| faction-fma-state-military | members Bradley, Mustang, Hawkeye, Hughes, Havoc, A. L. Armstrong, Olivier, Kimblee | S9 | verified (secondary) | Edward only in State Alchemists (no rank stated) |
| faction-fma-mustang-squadron | group and its name | S9 (section title) | editorial name | needs_verification; chess code names not used |
| faction-fma-briggs-garrison | troops answer only to Olivier; Miles, Buccaneer; Falman transferred | S9, S20 | unverified (thin) | one dataset member |
| faction-fma-homunculi | Father as leader, Greed rogue, Bradley and Pride included | S9 | verified (secondary) | origin "flaws extracted from Father" not used (possible 2003 mix) |
| faction-fma-greeds-gang | gang, members, chimera names (Dolcetto/Loa/Martel spellings vary) | S9 | unverified | needs_verification; name editorial |
| faction-fma-yao-clan, faction-fma-chang-clan | Ling / May "represent" their clans; 50 clans under one emperor | S9 | verified (secondary) | no `leaderIds` ("represents" ≠ head) |
| faction-fma-milos-black-bats | Black Bats and the Milos resistance as one movement | S6 | editorial | needs_verification; Julia's membership not stated |
| faction-fma-cretan-army-milos | Herschel commands the Cretan army | S6 | verified (secondary) | `movie` |
| battles (batch 8) | outcomes from Brotherhood summaries + event texts | S16, S9, S10 | unverified (proxy) | no outcome beyond what sources state |
| evt-fma-olivier-and-sloth | Olivier freezes/halts Sloth, does not defeat him | S16 ep. 35 | unverified | `interrupted` |
| evt-fma-mustang-burns-envy | Edward stops Mustang; Envy destroys his own stone | S16 ep. 53-54 | verified (secondary) | `interrupted` |
| evt-fma-pride-devours-gluttony | ep. 47 (Lan Fan shreds Gluttony) vs ep. 48 (Pride consumes him) | S16 | disputed (inside source) | only "Pride consumes Gluttony"; no battle record |
| evt-fma-briggs-repels-drachma | battle sides Olivier vs Kimblee (Kimblee prepares the attack with Drachma) | event text (S16 ep. 43) | verified (secondary) | |
| markers (batch 8) | tag lists follow event descriptions; `morte` includes mass deaths (Xerxes, Ishval); Bradley/Father count as Homunculi (faction) | event texts, S9 | editorial | marker labels in ja/fr/de/es are own translations |
| (batch 9) | categories and the single-facet model; no automail | S11, S21, S9, S22 | editorial | no official classification; revisable without touching ids |
| tec-fma-scar-destruction | filed under alkahestry (arm tied to his brother's research) | S9, S22 | editorial classification | power itself verified |
| tec-fma-scar-reconstruction | the left arm reconstructs what the right destroys | S22 only | unverified | needs_verification; thin page |
| tec-fma-alchemy-negation | Father negates tectonic-energy alchemy; Scar and alkahestry not blocked | S9, S22 | verified (secondary) | "tectonic" from S9 only |
| tec-fma-alchemy-without-a-circle | Alphonse gains it "eventually" | S10 | unverified (when) | |
| tec-fma-alkahestry | developed by Hohenheim; Alphonse studies it in Xing | S9, event text | unverified | |
| tec-fma-qi-sensing | filed under alkahestry | S9, S21 | editorial | sensing ≠ strictly alkahestry |
| tec-fma-homunculus-regeneration | users limited to Lust, Gluttony, Envy, Greed | S9 | unverified (users) | |
| tec-fma-ultimate-eye | the Eye's speed hampered by Bradley's aging | S9 | unverified | |
| tec-fma-sanguine-star | Stone or not; one Star or two (Ashleigh and Julia) | S6 | disputed (inside source) | needs_verification |
| tec-fma-* | Italian names/texts and some ja category labels are own translations | — | unofficial | revisable |
| char-fma-urey-rockbell, char-fma-sara-rockbell | names/romanisation (Urey/Yuriy, Sara/Sarah); Winry's parents, killed by Scar | S24, S25 | unverified (spelling) | needs_verification |
| char-fma-philip-gargantos-armstrong | father of Alex and Olivier; retired general officer | S24, S25 | unverified | mother unnamed → no page |
| char-fma-emperor-of-xing | unnamed; 43 children; dies after Ling's return | S9 (43), S24 | unverified | never appears; page named by role |
| char-fma-miles, char-fma-buccaneer | ranks Major / Captain | S24 only | unverified | conflicts noted in S20; Buccaneer's death verified (S9 + S24) |
| char-fma-sig-curtis, -heymans-breda, -vato-falman, -kain-fuery, -denny-brosh | alive at the end | S9, S24 | unverified | needs_verification |
| char-fma-gracia-hughes, char-fma-elicia-hughes | fate after the story | — | unknown | `status: 'unknown'` |
| char-fma-dolcetto, -loa, -martel, -bido | spellings and species; deaths | S9, S24 | unverified (spelling) | 2003-anime variants ignored |
| tec-fma-chimeric-alchemy | Tucker as user | S9 | editorial | ability text does not name him |
| char-fma-* (portraits) | hair/eye colours | S27, S28, S29, ACDB snippets | unverified (community, partly 2003-anime oriented) | the manga is B&W; recheck against official colour art or drop colours |
| char-fma-alphonse-elric | closed steel helm with slit | S9/S10 ("large suit of armor") | approximation | human form not portrayed (sources conflict on colours) |
| char-fma-scar | red eyes, white hair; X scar on the brow | S27, S10 | unverified (colours) | `scar_x_forehead` |
| char-fma-father, char-fma-pride | cyclops-like form; multi-eyed shadow | S9 | verified (secondary) | closest kit shapes |
| char-fma-greed | purplish-pink eyes | S27 | unverified | hex is an approximation |
| char-fma-sloth, -julia-crichton, -melvin-voyager | no appearance sourced | — | unknown | kit default face; not canonical |
| (portraits) | hairstyles mostly unsourced → kit default short hair | — | gap | several female characters look generic; needs a text source for hairstyles |
| loc-fma-baschool | abandoned mining town east of Fort Briggs | S32 (position), S16 | unverified | needs_verification |
| loc-fma-fotset, loc-fma-pendleton | towns on the Aerugo / Creta fronts | S37 (community) | unverified | needs_verification; the border wars themselves are verified (S30) |
| loc-fma-resembool | in the East Area ("south-east of Central" in it/es wikis) | S30, S32, S33, S34 | verified (area) | |
| evt-fma-xerxes-falls → loc-fma-ruins-of-xerxes | the fall of Xerxes placed on its ruins | event title | interpretation | |
| (es names) | Lujuria, Gula, Envidia, Codicia, Pereza, Orgullo, Ira, Padre, Ishbal | es.wikipedia | unverified (edition not cited) | only "Generalísimo" is attributed to the Spanish manga edition |
| (fr names) | Ranfan; "Commandant" for every Major | Kurokawa spine (S35) | unverified | Ranfan single source; Commandant generalized from Armstrong |
| (batch 3) | Italian renderings of titles/epithets (e.g. «Alchimista d'Acciaio») | — | unverified | no official Italian edition consulted; aliases/descriptions only, revisable without touching ids |

## Open issues

- Source access: the FMA fandom wiki refuses direct fetches; no primary (manga) access. City positions for batch 4
  need a better source (e.g. the manga chapter that shows the country map, or an authorised wiki read).
- Translations: es/fr official names applied (768e3a3). es rests on es.wikipedia only (Lujuria, Gula, Envidia, Codicia, Pereza, Orgullo, Ira, Padre, Generalísimo, Ishbal) → check a Norma volume before publishing /es; fr from the Kurokawa chapter list/spines and Dybex titles (Père, Homonculus, Ishbal, Lin Yao, Ranfan — single source, Commandant generalized from Armstrong).
- Map: 18 places; 37/57 events still without a place (their text names no place); 8 thin location pages stay noindex.
- Portraits: owner decision 2026-11-23 — accepted as placeholders (colours from community profiles, hairstyles largely unsourced); revisit if official colour art / databook text becomes available.
- Batch 4 partial: the nation-labels layer (off by default) duplicates the SVG labels when enabled — decide before publication whether to drop SVG labels or the `labelPosition`s.
- No sourced railway lines and no sourced Central City layout → no railway layer, no Central sub-map for now.
- `npm run data:coverage -- fullmetalalchemist` prints nothing while the dataset is empty.

## SEO content batch (2026-12-11)

- EN parity: `arc-fma-rush-valley` (+ "Brotherhood tells it in a stand-alone episode", from `evt-fma-winry-in-rush-valley` ep. 11) and 5 abilities (`strong-arm-alchemy`, `may-ranged-alkahestry`, `devouring-maw`, `shapeshifting`, `alchemy-negation`) extended it+en with facts already stated in the linked characters' texts (Sloth kill, May with Scar/Alphonse, Gluttony's origin and end, Envy's death, Father as creator of the Homunculi); item7 6 → 0.
- Editorial hygiene: removed "in this dataset" from `char-fma-father` longDescription (it+en). es/fr overlays refreshed (7 texts each).
