---
name: sync-translations
description: Update es/fr/de/ja dataset overlays and the translation index for a world, or fix UI i18n key drift across the six locales. Use for "aggiorna le traduzioni spagnole di <anime>", "i18n:audit fails".
argument-hint: <world|ui> [locale: es|fr|de|ja]
---

# Sync translations: $ARGUMENTS

Read `.claude/rules/i18n.md` and `docs/I18N.md` (workflow + glossaries) first. Never edit dataset files to add
`es`/`fr`/`de`/`ja`; never translate ids, slugs or tag values; never mark a language complete when it is not.

## Dataset overlays (`<world> es|fr|de|ja`)
`<slug>` = `slug` in `src/data/worlds.ts` (from slug, `urlSlug` or title); `<locale>` = `es`|`fr`|`de`|`ja`. Finish the
`it`/`en` edits first: a later one makes the extraction stale.

1. `npm run i18n:status -- --world <slug> --locale <locale>` → missing / stale / orphan counts (without `--locale`
   it reports only `es`).
2. `npm run i18n:extract -- --world <slug> --locale <locale> --out <scratch>/<slug>-<locale>.json` (session
   scratchpad: a repo `tmp/` is not git-ignored).
3. Translate the extracted `{ key: { en, it } }` into a flat `{ "<key>": "<translated text>" }` file, the merge
   input (keep keys, placeholders and proper nouns per the glossary in docs/I18N.md; official localized names where
   they exist). Large files: batches of ~200 keys, delegated to `anime-data-curator` when terminology needs lore
   knowledge.
4. `npm run i18n:merge -- --world <slug> --locale <locale> --from <translated.json>` (repeatable) → `npm run i18n:index`.
5. Publishing the world in a new URL language (only with owner approval): 100 % overlay + loader in
   `worldTranslationLoaders` + locale in `translatedLocales` (`worlds.ts`) + `npm run i18n:index`.
6. Checks: step 1 again (0 missing/stale; it prints no row for a `coming_soon` world: there step 2 again must report
   `0 testi da tradurre`), then `npm run build`.

## UI keys (`ui`)
`npm run validate:i18n` lists missing/orphan keys against `it`; add the key to all six `src/i18n/resources/*.ts`
(real translations, not English copies, unless it is a proper noun) → re-run until green.

Report: keys translated/merged, coverage before → after, files changed, checks + results, items left.
