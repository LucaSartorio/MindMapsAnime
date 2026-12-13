# Visual QA (redesign V15)

Owner: `qa-performance-engineer` (no dedicated agent). The main session runs it and hands over paths and findings.

- **Matrix**: widths 320, 390, 430, 768, 1440, 3440 + mobile landscape; themes: dark now, light + system once M2
  adds them, every comparison in each; a sample of the 6 locales (it, en, plus de for long strings and ja for CJK).
- **Coverage today**: `scripts/smoke.ts` covers 320/390/412/768/1366; 1440 only for header and WorldSwitcher. Full
  page 1440, 430, 3440, landscape and the light theme: use the helpers in `docs/redesign-v15/baseline/helpers/` (README:
  procedure, env; `shots-scroll.cjs` for long pages); outputs stay in the scratchpad. A new npm script is a proposal,
  never added here.
- **Capture**: AppShell scrolls inside an `h-dvh` container, so Playwright `fullPage` is one viewport: for long pages
  scroll the inner container (expanding it is unreliable: `.cv-auto` = `content-visibility: auto` leaves off-screen
  sections unpainted). Measure on the production `dist/` built by the smoke. `npm run test:3d` rebuilds `dist/` with
  the 3D flag: run it last, move the production `dist/` aside, restore it, re-check `node scripts/perf-budget.mjs`.
- **Artifacts**: contact sheets and screenshots in the scratchpad only; never commit them. Only a short report goes
  in the repo.
- **Baseline vs after**: reference `docs/redesign-v15/baseline/2026-12-13-M1-baseline.md` (+ `2026-12-13-m1-baseline.json`), compared on
  its documented fingerprints (`node scripts/state-fingerprint.mjs` + the M1 SHA). A different state means
  re-measure. Never overwrite a historical baseline: add a new dated file.
- **No unseen approvals**: open each screenshot and write what it shows (layout, overflow, contrast, focus,
  truncation, hydration flash). Never approve a comparison you did not look at; say "not viewed".
- **Devices**: Safari iOS / Chrome Android reported only if really used; simulated runs are labelled simulated.
- **Report**: per route x viewport x theme x locale: what was seen, defects (severity, file/selector), evidence path,
  checks run and skipped.
