---
name: analyze-data-coverage
description: Report dataset completeness for one world or all (counts, noindex pages, orphans, missing places/arcs/chapters, unverified data) and the best next enrichment. Use for "quanto è completo <anime>?", "data coverage".
argument-hint: [world]
context: fork
agent: lightweight-research
allowed-tools:
  - Bash(npm run -s data:coverage *)
  - Bash(npm run -s coverage:chapters *)
---

# Data coverage: $ARGUMENTS

You only run read-only reports and summarize them. Do not edit files.

0. Find the world's `slug` (scripts reject titles). Request empty, `all` or `tutti` → all worlds. Else run
   `rg -n -i "^    slug:|<title words>" src/data/worlds.ts`: a request equal to a printed `slug` is the slug; else take
   the `slug:` line just above the match (no match: try `src/data/worldTexts`, else say so and stop).
1. Run `npm run -s data:coverage -- <slug>` (all worlds: no argument). For a single world also run
   `npm run -s coverage:chapters -- <slug> --gap 5` and keep only the summary lines.
2. Summarize for someone deciding what to enrich next:
   - counts and SEO indexable ratio per category;
   - the top 5 gaps by impact (main/major characters and map-facing gaps first: events without place, places
     without events/arcs, characters tied to no place, thin pages), each with count, % and 3 sample ids;
   - largest uncovered chapter ranges;
   - needs_verification count.
3. End with `NEXT ACTION:` one concrete `/enrich-anime-world <world> <focus>` suggestion, where focus is one of
   characters | locations | events | arcs | factions | abilities | relations | portraits | verification.
Never claim a fact about the series itself: this report is about the dataset only.
