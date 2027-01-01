# That Time I Got Reincarnated as a Slime — world pipeline

- slug: `tensura` · urlSlug: `reincarnated-as-a-slime` (already registered, permanent) · status in worlds.ts: available
- canon perimeter (**owner decision 2027-01-01: manga and light novel**): the **manga** 転生したらスライムだった件 (story Fuse,
  art Taiki Kawakami, character design Mitz Vah; Monthly Shōnen Sirius / Kodansha, from 2015-03-26, ongoing) [S1][S3] is the
  base and gives the numbering; the **light novel** (Fuse / Mitz Vah, Micro Magazine, 23 volumes, 2014-2025, complete
  [S3][S9]) continues the story where the manga has not arrived yet: that content is included and flagged
  `canonStatus: 'novel'`, with light-novel volumes named in the text/period and never in `mangaChapters`.
  The web novel (2013-2016, different ending and details) is NOT a continuity source: only its arc names are used [S6].
- `mangaChapters` = manga chapter numbers: vol. 1-32 = ch. 1-140 (vol. 32: 2026-06-09) [S3][S5]; vol. 33 (2026-10-08) not itemized.
- adaptations flagged as: light-novel content that the manga has not reached → `novel`; anime-original scenes → `anime_only`; film
  *Scarlet Bond* (Raja, Towa, Hiiro) and the later film (Kaien) → `movie`; *Visions of Coleus* (Coleus) → `anime_only`;
  spin-offs (Slime Diaries, Trinity in Tempest, Clayman's Revenge…) → not modelled.
- `animeEpisodes` = continuous numbering: S1 1-24, S2 25-48, S3 49-72, S4 73-96 (aired up to 2026-09-25) [S4][S8]
- id prefix: `tsr` (`char-tsr-…`, `loc-tsr-…`, `evt-tsr-…`, `arc-tsr-…`, `faction-tsr-…`, `tec-tsr-…`); export `tensuraDataset`
- last update: 2027-01-01 · published and live · enrichment E1-E5 done · next step: new manga chapters (vol. 33 onwards) and the open issues below

## Naming policy

- `name` / `en`: the spelling of the English Kodansha manga chapter titles where they attest one (Gabiru, Mjurran, Gazel,
  Yuuki Kagurazaka, Gard Mjöllmile) [S3], else en-wiki [S2]. Known variants go in `aliases` (Myulan/Mjurran, Gabil/Gabiru,
  Lubelius/Ruberios, Sarion/Thalion, Kabal/Kaval, Elen/Eren).
- `it`: two official Italian editions disagree. Star Comics manga "Vita da slime": Limur, Gazehr, Bulmund, Myuran,
  Yurasania, Inglasia, Yuki Kagurazaka, Gard Mjolmair [S5]; Dokusho light novel: Rimuru, Gazel Dwargo, Milim Nava,
  "Grande Foresta di Jura", "Grande Alleanza della Foresta di Jura" [S12]. The dataset keeps the Dokusho/international form
  as the displayed name and lists the Star Comics forms as Italian `aliases`.
- `japaneseName`: kana/kanji of en-wiki [S2].
- **World title** (owner request 2027-01-01: official localized titles only): one rule for every language, the title of the
  local manga edition, because the manga is the base of the perimeter [S24].
  en "That Time I Got Reincarnated as a Slime" (Kodansha USA) · it "Vita da slime" (Star Comics) · es "Aquella vez que me
  convertí en slime" (Norma; Panini México uses "La vez que reencarné en Slime") · fr "Moi, quand je me réincarne en Slime"
  (Kurokawa) · de "Meine Wiedergeburt als Schleim in einer anderen Welt" (Altraverse) · ja 転生したらスライムだった件.
  Italy has three official titles: the light novel is "Mi sono reincarnato in uno slime" (Dokusho) and the anime keeps the
  English one (Crunchyroll); both stay in the Italian world description, so the site search finds them. The URL slug is permanent.

## Model mapping (from sources)

- Power system: `config.ability.term` = Abilità / Skills (already set); categories in batch 9.
- Threat ranks exist in the sources ("Catastrophe-level" for True Dragons and for Milim/Guy [S2]); decide in batch 3
  whether they become `characterRank` (only where a source states the rank).
- Nations with capital and position [S7]; factions: Tempest, Octagram, Moderate Harlequin Alliance, Five Fingers, Ten Great
  Saints, Seven Luminaries, Five Elders, Council of the West, Black Numbers, Three Beastketeers, Cerberus… [S2]
- Optional kinds: family (Rigurd, Abil, Benimaru/Shuna, Hakuro/Momiji, Rozzo, Valentine, Dagruel), battles, structure,
  tournament (fighting tournament of the Founder's Festival, ch. 113-115), markers.

## Map plan (relations stated by sources only; exact spots are schematic)

| place | stated position | source |
|---|---|---|
| three continents | Magic Continent (largest), Ice Continent (north; Guy), El Dorado (across the sea, to the south-west; Leon) | S2, S7, S23 |
| Great Forest of Jura | centre of the Central World | S2 |
| Dwargon | north of Jura, inside the Canaat Mountains, in the north of the continent | S2, S7 |
| Blumund | due west of Jura, on its border; neighbours Falmuth | S2, S7 |
| Falmuth / Farmenas | north-west of Jura; west of Dwargon; gateway to the east of the continent | S2, S7 |
| Ingrassia | far west of Jura | S2, S7 |
| Siltrosso | borders Farmenas and Ingrassia, faces the North Sea | S2 |
| Lubelius | west side of the Western Nations, dry land; hostile neighbour of Dhamargania | S7 |
| Dhamargania (Dagruel) | west of the continent, expanding desert | S2, S7 |
| Thalion / Sarion | south-west of Jura, beyond a mountain range | S7 |
| Eurazania | south of Jura | S2, S7 |
| Eastern Empire | north-east of the continent | S7 |
| Fulbrosia | south of Jura beyond the Kusha Mountains; sea to the west, Eurazania to the east | S23 |
| City of the Forgotten Dragon | south of Jura, between Eurazania (west) and Jistav (east) | S23 |
| Jistav | borders Jura, the Forgotten Dragon and the Eastern Empire, with steep mountains towards the Empire | S23 |
| Ulgracia | borders Thalion; southern tip of the central continent; entrance of the Dwelling of the Spirits in its far north | S23 |
| Raja (film) | west of Tempest | S2 |
| Coleus (anime) | far west, between the Western Nations and the Barren Lands | S2 |
| Rimuru city | near the cave where Veldora was sealed; ~4 km square; 4 districts on crossing avenues, government building in the north centre, south-east = leisure district with arena and labyrinth | S7 |

Levels: (1) Central World; (2) Great Forest of Jura; (3) city of Rimuru.

## Batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| 1 | config + skeleton + loader | done | all kinds 0 | (this commit) | entry already registered (terms, theme, 6-language texts kept); `src/data/tensura/index.ts` + loader in `registry.ts`; `metadata` still names the light novel (Fuse / Mitz Vah / Micro Magazine, 2014) until the perimeter is confirmed |
| 2 | map levels + generator | done | levels 3, areas 27 | S2, S4, S6 (text notes), S7 | `scripts/mapgen/tensura.py`; viewBox 2000×1250, 1600×1200, 1800×1350; previews inspected |
| 3 | main characters | done | characters 85 (1 main, 31 major, 53 supporting) | S2, S4 | 84 verified, 1 needs_verification |
| 4 | places, nations/regions | done | nations 16, locations 28, boundaries 27 | S2, S4, S7 | pins from the generator; unknown directions → needs_verification and stated in the text |
| 5 | arcs | done | arcs 10 (ch. 1-140, ep. 1-96) | S3, S4, S6 | names from the author's own division where it exists [S6]; boundaries = alignment of chapter and episode titles, editorial → needs_verification |
| 6 | events | done | events 94 (6 backstory, 36 arcs 1-5, 52 arcs 6-10) | S4, S2, S3 | only ch. 133 has no event; ep. 91-96 (7 events) → `novel`, no chapter |
| 7 | factions, relations, family | done | factions 42, family links 8 | S2, S4, S7, S14 | 36 verified, 6 needs_verification; membership declared once in the factions, `factionIds` derived in `index.ts` |
| 8 | battles, tournaments, markers | done | battles 31, tournaments 1 (7 matches), markers 3 | S4, S16 | 17 battle events left without an outcome (opponent without an entry, or unclear); markers: deaths, namings, alliances (`markerTags.ts`) |
| 9 | power system | done | abilities 45 (unique 22, ultimate 7, extra 2, magic 7, arts 3, items 4) | S16, S2, S4 | 45/45 above the content threshold |
| 6b | light-novel extension (vol. 12-23) | done | arcs +3, characters +18, events +28 | S13, S14, S15, S17 | `canonStatus: novel`; all arcs and characters and 16 events needs_verification; the ending (vol. 23) rests on secondary sources only |
| 10 | routes, secondary chars, portraits | done | hand-written routes 4 (28 steps), portraits 82, drawings for every skill, faction, place, arc and nation | S18, S19, S4 | other main characters get a derived journey; 12 characters without a documented look keep the neutral drawing |
| 11 | translations | done (it/en/es/fr) | 2,159 texts per language, 0 missing (2,085 in the overlay, 74 labels in `worlds.ts`/`config.ts`) | S21, S22 | `{ it, en }` in the dataset; es/fr as overlays (`src/data/tensura/i18n/`), loaders in `registry.ts`, `translatedLocales: ['es', 'fr']`; glossary in `docs/I18N.md` |
| 12 | publication gate | done | 251 slugs frozen (`slugs.ts`); 1128 prerendered pages in it/en/es/fr (282 per language, 21 of them canonicalized to another page); 1044 URLs in `sitemap-reincarnated-as-a-slime.xml` (261 per language) | (this commit) | owner approval 2027-01-01 ("Pubblica Tensura"). `status: 'available'`, published description in 6 UI languages, What's new entry, `comingSoonArt.ts` entry removed; `seo:slugs` + `i18n:index` (es/fr 0/272 untranslated); `social:catalog` + `social:schema` → `social:validate` 474/474; `seo:baseline` rewritten; `smoke` 100/100 (its What's new date now comes from `updates.ts`). The long English title exposed a gap in the social engine: hooks and CTAs were limited in characters but not in speaking time (`MAX_HOOK_SECONDS`, `MAX_CTA_SECONDS` in `config/defaults.ts`) |
| E1 | enrichment: map and placement | done | nations 16 → 17, events without a place 32 → 13 (the rest happen in no mapped place), places without events 7 → 3 | S23, S4 | south of the world map redrawn on attested borders; journeys' steps rechecked |
| E2 | enrichment: missing characters and battle outcomes | done | characters 103 → 141, events 122 → 133, battles with an outcome 31 → 54 | S2, S4, S17, S23 | `charactersWest.ts`, `charactersRetinues.ts`, `eventsExtra.ts`; memberships in the factions, 3 new family links |
| E3 | enrichment: verification | done | entries to verify 71/353 → 14/402 | S23, S17, S15 | 16 characters, 22 events, 13 arcs, 6 factions confirmed by two sources; 45 character pages extended with their light-novel story; every arc now names the matching light-novel volume |
| E4 | enrichment: power system, portraits | done | abilities 45 → 81 (`abilitiesNovel.ts`), 12 portraits, 36 ability drawings, 1 event | S23 (name, reading, holder, volume), S17 (use in the story) | 81/81 abilities above the threshold; main characters without a portrait 2 → 0. Looks marked `?` are symbolic: only traits the sources state are drawn on purpose (Michael has Ludora's body, Sylvia looks like Elmesia, Feldway has no described face) |
| E5 | enrichment: translations and closing checks | done | es/fr overlays 79/346 → 0/346 entities untranslated (569 texts per language) | S21, S22 | labels of the nation tags `spiriti` and `ramiris`; `social:catalog` regenerated; build and `smoke` 100/100, `social:validate` green; 1044 → 1344 indexable URLs (261 → 336 per language), 0 noindex; `seo:baseline` rewritten |

## Sources

| id | source | type | used for | access notes |
|---|---|---|---|---|
| S1 | Wikipedia (en) "That Time I Got Reincarnated as a Slime" | encyclopedia | credits, dates, premise | full wikitext |
| S2 | Wikipedia (en) "List of … characters" | encyclopedia | characters, Japanese names, places | full wikitext |
| S3 | Wikipedia (en) "List of … volumes" | encyclopedia | manga chapters 1-117 with English titles, volume dates | full wikitext |
| S4 | Wikipedia (en) seasons 1-4 | encyclopedia | 96 episodes, titles, summaries | full wikitext |
| S5 | Wikipedia (it) "Mi sono reincarnato in uno slime" | encyclopedia | Italian editions (Star Comics, Dokusho), Italian chapter titles 1-124, chapter numbers to 140 | full wikitext |
| S6 | Shōsetsuka ni Narō n6316bn (ncode.syosetu.com/n6316bn), table of contents | primary (author) | the author's own arc division | web page, titles only |
| S7 | Wikipedia (zh) 關於我轉生變成史萊姆這檔事, "國家" section | encyclopedia | nations: capital, position, population | full wikitext |
| S8 | Anime News Network / Anime Corner (season 4 schedule) | editorial | season 4: 2 cours Apr-Sep 2026, next cours Jul 2027 and Apr 2028 | search results |
| S9 | Anime News Network, 2025-09-22 "Novels End in 23rd Volume" | editorial | end of the light novel | search results |
| S10 | Anime News Network, 2026-04-14 correction on vol. 32 | editorial | the manga does not end with vol. 32 | search results |
| S13 | GC Novels (Micro Magazine) volume pages 12-22 | official publisher | light-novel synopses (Japanese) | gcnovels.jp/book/112, 136, 157, 590, 628, 702, 1164, 1245, 1403, 1578, 1807 |
| S14 | Yen Press volume pages 12-22 | official publisher (US) | light-novel synopses, English spelling of names (Feldway, Ludora, Ivalage, Caligulio, Deeno…) | yenpress.com/titles/… |
| S15 | ciatr, "転スラ最終回までネタバレ解説" | entertainment press | plot of every light-novel volume, 1-23, with the subtitle of each | ciatr.jp/topics/313559 |
| S12 | Dokusho Edizioni, vol. 3 blurb (bookshop listing) | publisher text via shop | Italian light novel names | search result summary |
| S11 | Wikipedia (fr) "Moi, quand je me réincarne en Slime" | encyclopedia | French names | full wikitext |

| S16 | Official anime portal, glossary (ten-sura.com/keyword) | official | skills, terms, Japanese names | web page |
| S17 | kashiwa1969.online, reviews of vol. 12-23 | fan blog | second source for the plot of vol. 12-23 | detailed but partly inconsistent: never used alone for a `verified` fact |
| S18 | Moegirlpedia (en), anibase, MyWaifuList, animemanga.com | community | hair, eyes, clothing of the portraits | textual descriptions only, no image opened |
| S19 | mystiqora.com (?p=22970), anibase (Misery, Rain, Zegion) | community | look of Velgrynd, Raine, Misery, Zegion | search result summaries |
| S20 | Google Books "common terms" of vol. 15, 18, 19, 20 | publisher text | spelling of Veldanava, Zegion, Zeranus, Gadora, Kondo, Obela, Zarario, Pico, Garasha | search view |
| S21 | ludum.fr, mollat.com (Kurokawa blurbs of the French volumes), fr.wikipedia, fr.vikidia, manga-news.com | publisher texts on retailer pages + secondary | French names and terms (batch 11) | blurbs quoted by the shops, edition not read |
| S23 | Wikipedia (ja) 転生したらスライムだった件, full article (characters, countries, organisations, terms, plot), cites light novel 1-20 and guidebooks 8.5 and 13.5 volume by volume | encyclopedia | borders, populations, volume names, secondary characters, second source for vol. 12-20 | full wikitext, read on 2027-01-01 |
| S22 | es.wikipedia, bookish.org (Norma Editorial blurb) | secondary + publisher text | Spanish title and terms (batch 11) | edition not read |
| S24 | starcomics.com, dokusho.it, normaeditorial.com, lisez.com (Kurokawa), altraverse.de product pages; it/de.wikipedia | official publishers + secondary | localized titles of the work | publisher pages through search results, it/de.wikipedia read |

Not reachable: Fandom (search summaries only), Wikipedia (ja) answered HTTP 429 at first and was read later (S23).

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| world | the manga ended with vol. 32 | S10 | rejected | corrected by ANN: "latest", not "final"; vol. 33-34 listed in S3 |
| char-tsr-mariabel-rozzo | killed by Yuuki, who takes her Greed skill | S4 ep. 82 | verified | S2 not yet cross-checked |
| (map) | the web novel has a map by the author (part 47) | S6 | not used | image not opened (no official map may be copied); only its text notes: eastern entrance of Dwargon on the Empire's border, lizardmen dwelling under the mountains |
| loc-tsr-dwelling-of-the-spirits | inside the Great Forest of Jura, or in the republic of Ulgracia | S2 vs S23 (guidebook 8.5), anibase (es) | S23 followed | moved to the world level, far north of Ulgracia; S4 ep. 21: even the dryads no longer know the entrance |
| nation-tsr-ulgracia | Latin spelling of ウルグレイシア | anibase (es): "Ulgracia" | single source | |
| nation-tsr-el-dorado | direction across the sea | S23: demon-lord lands on the northern continent and on the south-western one | verified | moved from the south-east to the south-west |
| char-tsr-roy-valentine | emperor of Lubelius | S2 (Roy) vs S2 (Louis), S4 ep. 48, 50 | rejected | Louis is emperor, Roy the puppet demon lord |
| char-tsr-kagali | leader of the Moderate Harlequin Alliance | S4 ep. 38, S2 (Kagali) vs S2 (Clayman) | verified | Kagali founder and president, Clayman a leading member |
| char-tsr-footman / gelmud | who led the orcs against the ogre village | S4 ep. 10 (Gelmud) vs S2 (Footman) | disputed | characters leave it out |
| char-tsr-yuuki-kagurazaka | head of the Free Guild or of the Freedom Academy | S2 vs S7 | disputed | "grandmaster" in Ingrassia |
| char-tsr-yuuki-kagurazaka | was he really controlled by Mariabel | S4 ep. 82 vs 83 | needs_verification | ep. 82 followed (he was pretending) |
| char-tsr-mariabel-rozzo | reincarnation of Maria | S2, S4 ep. 84 vs ep. 75 | disputed | link not stated |
| char-tsr-masayuki-honjo | 本城 or 本条 | ABEMA TIMES, MyAnimeList vs anibase | verified | 本城 |
| char-tsr-hakuro | relation with Kaede: husband or former lover | S2 (two entries), S4 ep. 64 | disputed | only the daughter Momiji is stated: decide before batch 7 |
| char-tsr-geld | High Orc or Orc King | S2 vs S4 ep. 15 | S4 followed | |
| char-tsr-kurobe | appears only in the spin-off manga | S2 vs S4 ep. 10, 62, 75, 84 | rejected | |
| char-tsr-veldora-tempest | four or five True Dragons | S2, S4 ep. 83 | disputed | "one of the True Dragons" |
| evt-tsr-clayman-army-crushed | fought in Eurazania or in Milim's domain | S4 ep. 43 vs 45, S23 (vol. 6: battlefield in Eurazania) | S23 followed | placed in Eurazania |
| evt-tsr-paladins-march-on-tempest | Leonard follows Hinata or leads a separate force | S2 vs S4 ep. 55 | S4 followed | |
| evt-tsr-attack-on-tempest | Shogo kills Shion | S2 | single source | S4 does not name the killer |
| evt-tsr-milim-loses-her-dragon | the nation that killed the dragon is the elven capital | S4 ep. 81 vs 83 | needs_verification | wording kept to what each episode says |
| evt-tsr-shizu-duels-black | manga, novel or anime-original (ep. 24) | S4 | `uncertain` | |
| evt-tsr-fighting-tournament | winner of the final | S4 ep. 70 (Masayuki forfeits, Gobta wins) vs S15 (Masayuki wins) | disputed | S4 followed: S15 describes the novel |
| (Falmuth) | west of Dwargon vs north-west of Jura | S2, S7 | verified | compatible: Dwargon is north of Jura |
| (capitals) | names of most capitals | S7 | unverified | only Chinese transcriptions → omitted from the texts |
| nation-tsr-dhamargania | Latin spelling of ダマルガニア | S7 | unverified | no edition spelling read |
| faction-tsr-five-elders | Mariabel co-leads the Five Elders | S2 vs S7, S23 (list without her) | two sources followed | Granville, Gaban, Johann Rostia, シードル (margrave of Ingrassia, no attested Latin spelling: unnamed) and the king of Doran; Mariabel only steers them |
| faction-tsr-ten-great-demon-lords | eleven members for ten seats | S2, S4 | verified | Roy sits as the double of Luminous |
| faction-tsr-five-fingers | which finger Kumara is; who the fifth member is | — | unknown | not stated |
| faction-tsr-milim-army, tempest-army-corps | composition | S7, S23 | verified | the strategist of Milim's four heavenly kings is Obela |
| faction-tsr-labyrinth-ten, twelve-guardian-lords, eastern-imperial-army | members | S7, S14, S2, S23 | verified | the last four labyrinth guardians are the dragon kings of floors 96-99 |
| (Gabiru and Suphia) | they marry and have a child | S2 | left out | endgame spoiler, single source |
| tec-tsr-severer | Kyoya's unique skill: Severer or All-Seeing Eye | S16 vs S2 | S16 followed | the Eye is an extra skill |
| tec-tsr-anti-skill | inborn constitution or skill | S16 vs S4 ep. 82 | S16 followed | classed as extra skill |
| (skill names) | English names of Degenerate, Mathematician, Usurper, Chosen One, Severer, Bewilderer, Generalissimo, Analyst, Cook, Covert Operative, Manipulator, Tempter, Demon Wolf Summon, Time Traveller, Lord of Storms | S16 (Japanese only) | unverified | renderings, no edition read |
| evt-tsr-fall-of-eurazania | Carrion's defeat was staged | S4 ep. 36, 47 | verified | outcome note says so |
| evt-tsr-walpurgis-against-the-angels | "eight demon lords" meet although Dino is dominated | S14, S13 vs S17 | disputed | Dino left out of the event |
| char-tsr-vega | who traps him in the void; final fate | S15 vs S17 | disputed | not stated; status unknown |
| char-tsr-dagruel | dies in vol. 20 | search summary vs S15, S17 | rejected | |
| char-tsr-ludora | gone for good, yet a Ludora persona acts through Masayuki | S15, S17, S23 | verified | status deceased: Masayuki only calls him back for a while |
| char-tsr-kondo | commander of the Imperial Guardians | S15, S7, S23 vs S17 (second in rank) | three sources followed | |
| char-tsr-zegion | first manga appearance (ch. 30) | search summary | not recorded | |
| char-tsr-ivalage | annihilated or sealed | S15 vs S17 | disputed | the text only says Rimuru brings her down |
| char-tsr-veldanava | absorbed by Ivalage; final fate | S15, S17 | needs_verification | |
| (vol. 23) | name of the merged being ("Ruvelge") | S15, S17 | omitted | no official spelling |
| (portraits) | Michael, Feldway and ten others | — | no documented look | neutral drawing on purpose |
| (Jistav, Fulbrosia, Forgotten Dragon) | position | S23 | verified | borders stated country by country |
| evt-tsr-obela-joins-milim | "Obela" among the lords of the last Walpurgis | S17 | rejected | S23: she reaches Milim only after the break with Feldway |
| evt-tsr-frey-becomes-queen | who loses the duel | S23 | left out | the previous queen has no name: no battle outcome recorded |
| nation-tsr-ulgracia | system of government | S23 | verified | democratic republic that trades with Thalion |
| char-tsr-damrada | dies in the imperial war | S23 (vol. 15), S17 | verified | status deceased; he only comes back for a moment as a summoned hero (vol. 19) |
| char-tsr-footman | fate after Jahil takes his body | S23 | unknown | status unknown |
| (7 events of ch. 43-131) | exact manga chapter | chapter titles vs S4 | needs_verification | the events are certain, the chapter is inferred from titles that do not name the scene: 43-48, 76, 82, 87, 98, 107, 130-131. No chapter synopsis could be read (K MANGA and Kodansha refuse automated readers) |
| (arcs) | boundaries | S23 | verified | each arc equals whole light-novel volumes with their own official name (guidebooks 8.5 and 13.5) |
| evt-tsr-attack-on-masayuki | Ranga fights in Ingrassia | S17, S23: Ranga is in El Dorado, then with Gobta | corrected | Masayuki's escort is Venom, Minitz, Bernie and Jiwu |
| tec-tsr-belphegor | when Sloth evolves: against Beretta and Apito, or against Zegion | S17 vs S23 (same battle) | S17 followed | |
| tec-tsr-hero-king | 英雄之王 read シンナルエイユウ | S23 | rendered as "True Hero" | no attested English name |

## Open issues

- Rule for the map: a place is `needs_verification` (hidden by default) when no source gives its direction; today no place is.
  Where the area is attested but the spot is not (ogre village, Lizardmen's Domain, tengu village, Ice Continent, Amrita) the
  text says so and the place is `verified`.
- `metadata` in `worlds.ts` names the light novel (Fuse, Mitz Vah, Micro Magazine, 2014); the manga is drawn by Taiki Kawakami
  (Kodansha, 2015).
- Publication rehearsed in an isolated copy (status `available`, slugs generated there): it exposed 21 missing tag labels and a
  landing description over 200 characters; both fixed (`src/lib/tagLabels.ts`, shorter nation names with the epithet in `nameLocal`).
- Rehearsal repeated on 2027-01-01 with es/fr (isolated copy, status `available`): validators, `test:seo`, `i18n:audit`, build,
  `seo:check`, `perf:budget` and the browser smoke all pass, including the 4 checks that need every published world on /es and
  /fr. 261 indexable pages per language; a word scan of the 564 built es/fr pages found none with English sentences.
- World artwork supplied by the owner on 2027-01-01: 5 AVIF variants in `src/assets/worlds/art/tensura/`, used by the landing page
  and, once published, by the home (hero, card, portal, Discover). Provenance row in `src/assets/worlds/art/README.md`: **tool,
  generation date, prompt summary and terms still to be filled in by the owner**; it shows recognisable elements (slime, dragon).
- Named in the sources but without an entry (no attested event, or a walk-on part): Girard, Takt, Dagruel's three sons, Haruna, Tiss,
  Gaiye, Hermes, Gobwa, Kanzas, Cornu, Arios, Mai Furuki, the officers of the insectors.
