---
name: redesign-animapverse
description: Manual router for the AniMapVerse 2.0 (V15) redesign, one milestone per run (M1..M10 or status). Loads plan, specs and design system on demand. Invoke only as /redesign-animapverse.
argument-hint: <M1..M10|status>
disable-model-invocation: true
---

# Redesign V15: $ARGUMENTS

Source of truth, read only what the milestone needs: `docs/redesign-v15/PIANO-SVILUPPO.md` (milestones, "Vincoli
dell'owner", "Decisioni tecniche ancora aperte"), `SPECIFICHE-V15-APPROVATE.md` (UX), `DESIGN-SYSTEM.md` (tokens,
primitives). The V15 HTML prototype is the owner's local reference, not in the repo: never invent specs, ask the owner.

## Rules
- `status`: read the PIANO and `git log`, report the next milestone, change nothing.
- Always T3: risks + plan before editing; read the area rule (`frontend.md`, `maps.md`, `i18n.md`, `seo.md`,
  `explorer-3d.md`, `social-safety.md`) if not in context. Apply the PIANO owner constraints; an open decision is
  settled in its milestone with the listed test, not silently.
- Each milestone starts only after explicit owner approval; never chain into the next. Closing the one asked is not
  approval for the following.
- Depth 1, edits serialized (never two agents on the same files). A delegation prompt carries paths, spec excerpt and
  failing output; never ask an agent to preload skills or spawn agents.
- The main session runs the deterministic checks, once per `node scripts/state-fingerprint.mjs` value, cheapest
  first, stopping at the first failure.
- Never raise a perf budget, never run `npm run seo:baseline`, never touch social automations/engine/backlog or
  production. Protected files (`frontend.md`, `package.json`, `CLAUDE.md`, `settings.json`, `vercel.json`): propose
  the diff only.
- Visual QA protocol: `references/visual-qa.md`.

## Routing (existing components only)
| M | Route | Gate |
|---|---|---|
| 1 | main session baseline, no edits; `/optimize-performance` for Lighthouse | PIANO M1 command list: `npm run smoke`, `node scripts/perf-budget.mjs --report`, `npm run audit:a11y`, `npm run audit:contrast`, `npm run data:coverage -- --json`, `npm run social:validate` |
| 2 | `frontend-specialist`; review `qa-performance-engineer`, `seo-growth-engineer` | `npx tsc -b`, `npm run validate:i18n`, `npm run audit:contrast`, `npm run smoke` |
| 3 | same as 2 | as 2 + `npm run test:seo`, `node scripts/perf-budget.mjs --report` |
| 4 | `frontend-specialist`; QA | `npx tsc -b`, `npm run audit:a11y`, `npm run smoke` |
| 5 | as 3 | as 3 + `npm run validate:data` |
| 6 | `map-engineer`, then `frontend-specialist`; `/optimize-map`; QA + `3d-world-engineer` verify only | `npx tsc -b`, `npm run test:3d`, `npm run smoke` |
| 7 | `frontend-specialist`; `/sync-translations ui`; QA + `security-devops` (read-only) | `npx tsc -b`, `npm run validate:i18n`, `npm run audit:a11y`, `npm run smoke` |
| 8 | `frontend-specialist`; QA, `seo-growth-engineer`, `security-devops` | as 3; new URLs change the SEO baseline: owner decision |
| 9 | main session; `/audit-animapverse release`, `/code-review`, `/security-review`; `social-engine-specialist` verify only | all gates, compare with the M1 baseline, `npm run social:validate` |
| 10 | owner only: separate explicit approval, rollback plan, post-deploy check | none from here |

Use `Plan` for design questions before editing. M10 is never started or prepared here beyond the checklist.

## Closing
`STATUS: PASS|FAIL|PARTIAL|BLOCKED`, SHA, files, checks run (real results) and skipped (why), risks, owner steps,
then the next command `/redesign-animapverse M<n+1>`, to run only after the owner approves.
