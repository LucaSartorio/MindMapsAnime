# Dragon Ball — world pipeline

- slug: `dragonball` · status in worlds.ts: available (it/en bundled; es/fr via overlays)
- canon perimeter: the manga (Dragon Ball, Dragon Ball Super manga arcs: Moro, Granolah); Dragon Ball Super films and Daima flagged by their arcs; GT, TV specials and the 1990s films flagged `anime_only` / `movie` / `filler`
- last update: 2026-12-11 · next step: SEO content pass done for item2/4/7; verify the `needs_verification` places (Silver Platoon base) against the manga volumes

## Batches (enrichment)

| # | Batch | Status | Counts | Commit | Notes |
|---|---|---|---|---|---|
| SEO-1 | SEO content batch (2026-12-11) | done | +27 `longDescription` on main/major characters (item2 27 → 0); 3 places with longDescription (item4 3 → 0); 4 EN-parity pages lengthened (item7 4 → 0); es/fr overlays refreshed (35 texts each) | — | movie/GT/anime-only items keep their `canonStatus`; texts state when a fact is manga vs anime (Kefla, Android 17) |

## Sources

| id | source | type | used for |
| --- | --- | --- | --- |
| S1 | en.dragon-ball-official.com news pages 01_730 (Pirate Cave), 01_1866 (Red Ribbon Army saga: Jingle Village, Muscle Tower, Colonel Silver) | official | places |
| S2 | Kanzenshuu wiki / community wikis (discovery) via search summaries | community | arcs, Daima (Gomah, Evil Third Eye), Moro/Granolah arcs, Zamasu/Goku Black, GT sagas |
| S3 | existing dataset event/arc texts | internal | cross-checks (Kefla vs Goku, Moro, Granolah, GT) |

## Ledger (significant claims only)

| claim | evidence | status | note |
| --- | --- | --- | --- |
| Kefla's exit: anime = eliminated by Goku (Ultra Instinct); manga = double knockout with Gohan | search summaries | verified (secondary) | text states both |
| Android 17 wins the Tournament of Power and wishes back the erased universes | existing `super-dragon-balls` entry + search | verified (anime) | text says "in the anime" |
| Pirates' Cave is an underwater cave with a pirate robot, giant octopus, borrowed submarine | official site 01_730 | verified | old text "small coastal cave, hideout of minor pirates" replaced; entity keeps `canonStatus: 'uncertain'` (manga vs anime-only placement not established) |
| Silver Platoon's base: location "snowy peaks east of Muscle Tower" | no source found (official page mentions Silver only as the first officer who tries to steal the Six-Star ball) | unverified | `referenceStatus: 'needs_verification'`; description of Silver is verified |
| Moro's defeat: sources conflict on how it ends | search summaries | unknown | text keeps the existing "defeated by Goku with the Galactic Patrol's help" |
| Rabbit Mob leader is "Monster Carrot / Boss Rabbit" in sources; dataset calls him "General Rabbit" | search summaries | disputed | name left untouched; added only Goku defeating the gang and stranding it on the Moon |
| Arc `arc-dbz-resurrection-f` listed on Future Trunks | not supported by sources consulted | unverified | left untouched, to review |

## Open issues

- Review the `char-dbz-future-trunks` arc list (Resurrection F) and the "General Rabbit" naming.
