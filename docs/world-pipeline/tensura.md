# That Time I Got Reincarnated as a Slime — world pipeline

- slug: `tensura` · urlSlug: `reincarnated-as-a-slime` (already registered, permanent) · status in worlds.ts: coming_soon
- canon perimeter: the **manga** 転生したらスライムだった件 (story Fuse, art Taiki Kawakami, character design Mitz Vah;
  Monthly Shōnen Sirius / Kodansha, from 2015-03-26, ongoing) [S1][S3]. Skill default, **to be confirmed by the owner**;
  nothing done so far depends on it, because the manga is the common part of every perimeter.
- `mangaChapters` = manga chapter numbers: vol. 1-32 = ch. 1-140 (vol. 32: 2026-06-09) [S3][S5]; vol. 33 (2026-10-08) not itemized.
- adaptations flagged as: light novel (Micro Magazine, 23 vol., 2014-05-30 → 2025-11-29, complete [S3][S9]) and web novel
  (2013-2016 [S1][S6]) content that the manga has not reached → `novel`; anime-original scenes → `anime_only`; film
  *Scarlet Bond* (Raja, Towa, Hiiro) and the later film (Kaien) → `movie`; *Visions of Coleus* (Coleus) → `anime_only`;
  spin-offs (Slime Diaries, Trinity in Tempest, Clayman's Revenge…) → not modelled.
- `animeEpisodes` = continuous numbering: S1 1-24, S2 25-48, S3 49-72, S4 73-96 (aired up to 2026-09-25) [S4][S8]
- id prefix: `tsr` (`char-tsr-…`, `loc-tsr-…`, `evt-tsr-…`, `arc-tsr-…`, `faction-tsr-…`, `tec-tsr-…`); export `tensuraDataset`
- last update: 2027-01-01 · next step: batch 2 — map levels + generator; batch 3 — main characters

## Naming policy

- `name` / `en`: the spelling of the English Kodansha manga chapter titles where they attest one (Gabiru, Mjurran, Gazel,
  Yuuki Kagurazaka, Gard Mjöllmile) [S3], else en-wiki [S2]. Known variants go in `aliases` (Myulan/Mjurran, Gabil/Gabiru,
  Lubelius/Ruberios, Sarion/Thalion, Kabal/Kaval, Elen/Eren).
- `it`: the Star Comics manga ("Vita da slime") where its chapter titles attest a name (Limur, Gazehr, Bulmund, Myuran,
  Yurasania, Inglasia, Yuki Kagurazaka, Gard Mjolmair) [S5] → `names.ts` (`withSourceNames`); never guessed from other names.
- `japaneseName`: kana/kanji of en-wiki [S2].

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
| three continents | Magic Continent (largest), Ice Continent (north; Guy), El Dorado (across the sea; Leon) | S2, S7 |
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
| Fulbrosia, Forgotten Dragon, Jistav | demon-lord lands later merged under Milim; **no stated direction** | S2, S7 → needs_verification |
| Raja (film) | west of Tempest | S2 |
| Coleus (anime) | far west, between the Western Nations and the Barren Lands | S2 |
| Rimuru city | near the cave where Veldora was sealed; ~4 km square; 4 districts on crossing avenues, government building in the north centre, south-east = leisure district with arena and labyrinth | S7 |

Levels: (1) Central World; (2) Great Forest of Jura; (3) city of Rimuru.

## Batches

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| 1 | config + skeleton + loader | done | all kinds 0 | (this commit) | entry already registered (terms, theme, 6-language texts kept); `src/data/tensura/index.ts` + loader in `registry.ts`; `metadata` still names the light novel (Fuse / Mitz Vah / Micro Magazine, 2014) until the perimeter is confirmed |
| 2 | map levels + generator | todo | levels 0 | | |
| 3 | main characters | todo | chars 0 | | |
| 4 | places, nations/regions | todo | | | |
| 5 | arcs | todo | | | |
| 6 | events | todo | | | |
| 7 | factions, relations, family | todo | | | |
| 8 | battles, tournaments, markers | todo | | | |
| 9 | power system | todo | | | |
| 10 | routes, secondary chars, portraits | todo | | | |
| 11 | translations | todo | | | |
| 12 | publication gate | todo | | | owner approval required |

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
| S11 | Wikipedia (fr) "Moi, quand je me réincarne en Slime" | encyclopedia | French names | full wikitext |

Not reachable: Fandom (search summaries only), Wikipedia (ja) (HTTP 429, retry later).

## Ledger (significant claims only)

| entity id | claim | source(s) | status | note |
|---|---|---|---|---|
| world | the manga ended with vol. 32 | S10 | rejected | corrected by ANN: "latest", not "final"; vol. 33-34 listed in S3 |
| (Falmuth) | west of Dwargon vs north-west of Jura | S2, S7 | verified | compatible: Dwargon is north of Jura |
| (Jistav, Fulbrosia, Forgotten Dragon) | position | — | unknown | no direction in the sources read |

## Open issues

- Owner: confirm the canon perimeter (manga) and whether novel-only endgame content may be added later as `novel`.
