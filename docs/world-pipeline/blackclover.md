# Black Clover — world pipeline

- slug: `blackclover` · status in worlds.ts: see `src/data/worlds.ts` · canon perimeter: manga (Yuki Tabata)
- last update: 2026-12-11 · next step: verification pass on dispute items below

## Batches (SEO content)

| # | Batch | Status | Counts | Notes |
|---|---|---|---|---|
| SEO-1 | `longDescription` for 8 major characters + EN/IT parity | done 2026-12-11 | +8 `longDescription` (Nozel, Mereoleona, Lumiere, Licht, Vanica, Zenon, Lucifero, Megicula); 2 characters + 5 abilities got fuller `shortDescription` (Alecdora, Gnome, Gel, Recovery, Vortex, Black Divider, Silver Rain); es/fr overlays re-merged | `char-bc-zenon` status `alive` → `deceased` |

## Sources

| id | source | type | used for |
|---|---|---|---|
| S1 | Wikipedia, "List of Black Clover characters" | reputable secondary | magic, affiliations, fights, fates of the 8 characters, Alecdora |
| S2 | Sportskeeda / IBTimes / FandomWire chapter articles (ch. 359, 371, 373, 305-311) | secondary | Silva siblings vs Acier, Mereoleona vs Moris, Yuno vs Zenon |
| S3 | Sportskeeda "Black Clover manga finally reveals the Earth Spirit and its host" | secondary | Gnome's host Feremena |
| S4 | Black Clover Fandom | community | not fetchable (HTTP 402); discovery via search snippets only |

## Ledger

| entity id | claim | source | status | note |
|---|---|---|---|---|
| char-bc-zenon | dies in the fight against Yuno (second grimoire) | S1, FandomWire deaths ranking | verified (2 secondary) | status set to `deceased`; no chapter ref given |
| char-bc-gnome | host is Feremena, one of Diamond's Eight Shining Generals | S3 (single source) | unverified | in shortDescription; entity stays `verified`, consider re-check |
| char-bc-hamon, char-bc-siren | S1 says Zenon's forces killed them; dataset has `alive` | S1 | disputed | NOT stated in text (kept "many knights fall"); status left untouched |
| char-bc-megicula, char-bc-lucifero | destroyed / defeated in the story; dataset status `alive` | S1 | disputed | text says destroyed/defeated; status untouched (devil status convention) |
| char-bc-lumiere | Secre seals him in stone; revived to fight Zagred in the Shadow Palace | S1 + existing event text | verified | |
