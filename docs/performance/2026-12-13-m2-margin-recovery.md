# M2 (Hybrid V15): margin recovery before M3 (2026-12-13)

Branch `claude/elegant-hypatia-4rlcaw`, base `40c4eda` (M2 closed PARTIAL). Goal set by the owner: recover the M1
margins with unchanged budgets; stretch goal home ≤ 165 KiB and CSS ≤ 11 KiB, only if proportionate. No budget raised,
no feature removed, no weight moved out of the measured metrics (the new locale preload IS counted as critical JS).

## Cause analysis (sourcemap attribution of the home entry chunk, M1 `7264995` vs M2 `40c4eda`)

- Entry chunk +1.7 KB brotli: the new shell (Footer +3.0 KB raw, ThemeSwitcher +2.1, MobileBottomBar +2.0, TopNav
  +0.8, theme.ts +0.6, CookieConsent +0.4, AppShell +0.3). These are features, not waste.
- The single largest movable block in the entry was the UI strings: `it` (36.3 KB raw) **and** `en` (33.7 KB raw)
  were both bundled on every page, while a visitor uses one.
- CSS +1.1 KB brotli: the two theme variable blocks (light + dark, 2.5 KB raw ≈ 0.7 KB brotli: the cost of the light
  theme itself), var-backed colour utilities, safe-area utilities (0.25 KB brotli), and two avoidable items: a
  duplicated body gradient and the `--tw-*-opacity: 1` declaration emitted with every colour utility (106×) by the
  legacy `*-opacity-N` plugins, which no file uses (all opacities are written `/N`).
- Pre-existing, found on the way: every `@font-face` also declared a `.woff` fallback that no browser of the build
  target (Chrome 87, Firefox 78, Safari 14, Edge 88) ever downloads.

## Changes (one at a time, each measured with the same build)

| # | Change | Files |
|---|---|---|
| 1 | Disable the unused Tailwind opacity plugins (`textOpacity`, `backgroundOpacity`, `borderOpacity`, `placeholderOpacity`, `ringOpacity`, `divideOpacity`) | `tailwind.config.js` |
| 2 | One rule for the body gradient and its light-theme map repaint (`body, :root[data-theme='light'] .theme-dark-bg`) | `src/styles/globals.css` |
| 3 | `woff2` only in the generated `@font-face` rules (generator change, file regenerated, `--check` OK) | `scripts/font-faces.mjs`, `src/styles/fonts.generated.css` |
| 4 | Every UI locale is a lazy chunk (`LAZY_RESOURCES` for all six); the pre-render adds a normal-priority `modulepreload` of the page language's chunk to every page, home and 404 included; SSR loads all of them | `src/i18n/index.ts`, `scripts/prerender.ts` |

## Results (`perf:budget`, brotli q9, max over the 342 pages of each template)

| Metric | M1 baseline | M2 `40c4eda` | After | Δ vs M2 | Δ vs M1 | Budget |
|---|---:|---:|---:|---:|---:|---:|
| Home critical JS | 170.6 KB | 172.3 KB | **164.3 KB** | −8.0 | −6.3 | 175 |
| World critical JS | 220.0 KB | 221.7 KB | **213.7 KB** | −8.0 | −6.3 | 230 |
| Map critical JS | 508.1 KB | 509.9 KB | **501.9 KB** | −8.0 | −6.2 | 540 |
| Head CSS | 11.4 KB | 12.5 KB | **12.1 KB** | −0.4 | +0.7 | 13 |

Method: `npm run build` (the blocking `perf:budget` step) and `node scripts/perf-budget.mjs --report`; CSS steps also
measured individually with `npx vite build` into a scratch directory: opacity plugins + gradient 12801 → 12599 B,
woff2-only 12599 → 12352 B. The home figure includes the locale preload (e.g. `/it` = entry + `it-*.js`).

- Home ≤ 165 KiB: **reached** (164.3). JS margins: better than M1 on every template.
- CSS ≤ 11 KiB / back to 11.4: **not reached** (12.1). The remaining +0.7 KB is the light theme's variable blocks;
  removing it means removing the feature. Shortening the variable values or dropping the three still-unused design
  tokens (`--c-page`, `--c-on-interactive`, `--c-overlay`, ≈ 40 B, reserved for M3) is not proportionate.

## Trade-offs and risks

- One more request on the critical path (the locale chunk), preloaded in parallel with the entry over HTTP/2; the
  entry no longer carries the other language. Measured effect below (Lighthouse and real Chromium).
- A visitor whose UI preference differs from the URL language (e.g. `ja` on `/en`) downloads the preloaded URL
  language and their own (before: `it` + `en` in the entry, then their own) — not worse than before.
- If the locale chunk fails to load the UI shows keys instead of Italian strings (before: Italian fallback was in
  the entry). The entry chunk can fail the same way; accepted.
- Rollback: revert the R3 commit on the branch (the four changes are independent and can be reverted one by one).

## Lighthouse (median of 3, M1 procedure)

Lighthouse 12.8.2, simulated throttling, `preview:static` behind a brotli proxy, final tree `25b6852` (build identical
for every metric below). Columns: M1 → M2 `40c4eda` → after.

| Page | Perf | A11y | SEO | FCP (ms) | LCP (ms) | TBT (ms) |
|---|---|---|---|---|---|---|
| `/en` desktop | 99 → 99 → 99 | 100 → 97 → 100 | 100 | 607 → 580 → 569 | 748 → 749 → 747 | 0 |
| `/en` mobile | 84 → 84 → 85 | 100 → 97 → 100 | 100 | 2860 → 2857 → 2709 | 3760 → 3760 → 3759 | 46 → 82 → 61 |
| `/en/one-piece` desktop | 98 → 97 → 98 | 100 → 97 → 100 | 100 | 737 → 765 → 763 | 1114 → 1145 → 1111 | 0 |
| `/en/one-piece` mobile | 73 → 72 → 73 | 100 → 97 → 100 | 100 | 3215 → 3354 → 3180 | 5422 → 5315 → 5427 | 68 → 104 → 94 |
| `/en/one-piece/map` desktop | 95 | 100 → 97 → 100 | 100 | 1025 → 1024 → 1030 | 1256 → 1260 → 1250 | 0 |
| `/en/one-piece/map` mobile | 66 → 66 → 65 | 100 → 97 → 100 | 100 | 4814 → 4870 → 5106 | 5573 → 5320 → 6020 | 120 → 142 → 73 |

The only remaining a11y item, `label-content-name-mismatch`, was already present in M1 and does not lower the score.
`/map` mobile LCP varies widely between runs: per-run values were M1 5414 / 5573 / 6160; M2 5305 / 5320 / 5408;
after 5418 / 6020 / 6160. Six more runs on the same build gave a median of 9 = 5859 ms.
Only the "after" build got the extra runs, so Lighthouse is not conclusive either way for `/map` mobile. The decision
below rests on the real-Chromium A/B, not on these medians.

### Real-Chromium check

Simulated throttling (Lantern) counts every high-priority request started before LCP, so the method itself can
exaggerate this delta. The skill's confirmation method is Playwright Chromium with CDP CPU 4×, 1.6 Mbps, 150 ms RTT
and a 412×823 mobile viewport. The two builds (after vs M2 `40c4eda`) were served side by side through the same proxy,
with 5 alternating rounds per page:

| Page | FCP M2 → after | LCP M2 → after | LCP element |
|---|---|---|---|
| `/en` | 1068 → 1044 | 1068 → 1044 (−24) | hero logo `<img>` |
| `/en/one-piece` | 920 → 972 | 1876 → 1952 (+76) | cover `<img>` |
| `/en/one-piece/map` | 964 → 980 | 2380 → 2448 (+68, every round) | map preview `<img>` |

Cause: the locale chunk (≈13 KB brotli) is fetched at high priority and finishes at ≈650 ms, so it shares the link
with the LCP image. The entry finishes at the same time on both builds (map ≈4.47 s), so hydration is not delayed.
**Classification: ACCEPTED.** The trade-off is −8 KB of critical JS on every page against +70 ms LCP on world and map
pages and −24 ms on home, under strong mobile throttling.

Rejected alternative: `fetchpriority="low"` on the locale preload. A fair A/B, with both variants served through the
same interception, showed no real gain (map 1968 → 1980 ms, world 1864 → 1856 ms, home 1064 → 980 ms; noise level).
It would also have dropped the chunk out of the `perf:budget` critical-JS figure (−13 KB) without a measured benefit.
A first A/B had favoured it, but only the modified variant was intercepted (`route.fulfill` bypasses network
throttling for the HTML), so that result was an artefact and was discarded.

## Final state and owner decision (2026-12-14)

The owner accepted the results, the CSS increase (light theme) and the locale-loading trade-off measured in real
Chromium. The Lighthouse `/map` mobile result stays documented as **not conclusive**; no further optimisation cycle
in M2. The locale-chunk robustness added afterwards (retry, recovery of the pre-rendered page, `src/main.tsx`) costs
+0.5 KB brotli of critical JS. Final `perf:budget`: home 164.8, world 214.2, map 502.3, CSS 12.1 KB, with budgets
unchanged (175 / 230 / 540 / 13).
