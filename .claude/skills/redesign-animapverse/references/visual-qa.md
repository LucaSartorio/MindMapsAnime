# Visual QA (redesign V15)

Owner: `qa-performance-engineer` (no dedicated agent). The main session runs it and hands over paths and findings.

- **Matrix**: widths 320, 390, 430, 768, 1440, 3440 + mobile landscape; dark theme (light too once it exists); a
  sample of the 6 locales (it, en, plus de for long strings and ja for CJK, per touched area).
- **Coverage today**: `scripts/smoke.ts` covers 320/390/412/768/1366. 430, 1440, 3440, landscape and the light
  theme need a Playwright helper in the scratchpad. A new repo script is a proposal for the owner, never added here.
- **Artifacts**: contact sheets and screenshots in the scratchpad only; never commit them. Heavy artifacts stay out
  of the repo; only a short report goes in.
- **Baseline vs after**: compare on the documented fingerprints (`node scripts/state-fingerprint.mjs` + the M1 SHA).
  A different state means re-measure, not compare.
- **No unseen approvals**: open each screenshot and write what it shows (layout, overflow, contrast, focus,
  truncation, hydration flash). Never approve a comparison you did not look at; say "not viewed".
- **Devices**: Safari iOS / Chrome Android reported only if really used; simulated runs are labelled simulated.
- **Report**: per route x viewport x theme x locale: what was seen, defects (severity, file/selector), evidence path,
  checks run and skipped.
