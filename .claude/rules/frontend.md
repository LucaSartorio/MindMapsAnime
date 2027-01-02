---
paths:
  - "src/components/**"
  - "src/pages/**"
  - "src/routes/**"
  - "src/store/**"
  - "src/styles/**"
  - "src/{App,main,entry-server}.tsx"
  - "index.html"
  - "src/lib/{mapMode,navOverflow,useHydrated,lazyWithPreload,useOpenEntityRef,search}.{ts,tsx}"
  - "tailwind.config.js"
  - "scripts/{smoke,a11y-audit,a11y-contrast}.{ts,mjs}"
---

# Frontend — constraints

How it works (decisions, measurements): `docs/ARCHITECTURE.md` › Frontend. Visible text: `i18n.md`. Map canvas: `maps.md`.

- **Reuse the primitives**, never hand-roll: `FilterChip` (`aria-pressed`), `FilterSection`, `FilterSearchField`,
  `ToggleRow` (`role="switch"`), `ActiveFilterBar` (`src/components/filters/`); `Modal` (docked by default, the map stays
  visible), `Drawer`, `Tabs` (WAI-ARIA tablist), `FloatingPanel` (disclosure); classes `.panel/.chip/.btn-*/.field/
  .count-badge/.active-chip`. Colours come from the semantic tokens (CSS variables in `src/styles/globals.css`,
  mapped in `tailwind.config.js`); fixed palettes (`ink`/`chakra`/`ember`…) only in code not yet migrated, never in
  new code. One system: a palette leaves when its last use migrates.
- **Theme**: light/dark/system. The inline script in `index.html` (its hash is in the `vercel.json` CSP; change both
  together) sets `data-theme` before paint; React never reads the preference during render, the selector mounts
  after hydration. World accents come from `AnimeWorld.theme` through the build-time generated tokens (text,
  controls, links) in `src/lib/worldAccents.generated.ts` (never hand-edited: `npx tsx --tsconfig
  scripts/tsconfig.json scripts/world-accents.ts --write`, checked by `validate:data`); raw accents are decorative
  only; no dataset edit for colour.
- **Store contract**: one `activeModal` at a time; a new `ActiveModal` kind must be added to `ModalDeepLink.KINDS` +
  `entityExists` + `openModal`, or it silently closes. Filters (`FiltersDrawer`, which data) and layers
  (`LayersDrawer`, what is visible) stay separate and mutually exclusive in `useUiStore`. Result counts only through
  `selectVisibleLocations` / `useFilteredLocations`. The map mode is derived (`useMapMode`), never new state.
- **Navigation** runs as React transitions (React Router v7 default, `AppRouter.tsx`) with `NavigationProgress` for
  immediate feedback; shared UI must not reintroduce synchronous route swaps.
- **SSR/hydration**: zustand renders SSR *and* hydration from the store's INITIAL state. Stores set before the first
  render use `createSnapshotStore`; any other store read during the first render keeps an identical initial value
  on server and client or is gated by `useHydrated`. No `window`/`localStorage` during render.
- **Header (`TopNav`, V15)**: sticky, one row, three zones (logo + `WorldSwitcher` | section nav / `WorldTabs` |
  utilities: search, theme, language, reachable on mobile too); every control `h-9`, vertically centred by flex, no
  offsets/transforms. Space adapts in CSS only (`worldTabsCss()` @container rules, no
  ResizeObserver/DOM measuring, SSR-identical); labels never truncated; active tab derived from the route
  (`activeWorldTabKey`). The anime selector is neutral (blue = active tab only). Choosing a world ALWAYS opens its
  Overview and resets the previous world's context; deep links are never redirected.
- **Mobile navigation**: the site bottom bar (V15) is shown only on routes without `ToolRail` and is never stacked
  with it; fixed bars, header and cookie banner pad with `env(safe-area-inset-*)` (needs `viewport-fit=cover`); one
  scroll container (`#app-scroll` in `AppShell`, holding `<main>` and the footer; on `/map` `<main>` scrolls and the
  wrapper is `display: contents`), no document scroll behind it; content that a fixed bar can cover keeps room for
  it (footer `max-md:pb-*`), so a focused control is never hidden (WCAG 2.4.11, `audit:a11y` footer scenarios);
  long titles wrap in all six locales, never clipped. Below `md`, world pages (never `/map`) show `WorldSectionBar`
  inside the sticky header: one horizontally scrollable row of the same items and active key as `WorldTabs` (real
  links, ≥ 44 px, `aria-current`, active item scrolled into view after hydration), no new state; the ☰ menu stays.
- **Map shell**: tools live in `ToolRail` (desktop rail below the zoom `<Controls>`, mobile bottom nav ≥ 44 px, `aria-pressed`);
  no "reset view" tool (fit-view exists). On mobile closed pills are hidden (`max-md:hidden`), one floating panel
  at a time (`onMobileToolClick`), footer and site bottom bar hidden on `/map` (links in the ☰ menu); the sticky header
  never covers the map controls; onboarding only after the cookie choice.
- **A11y (WCAG 2.2 AA)**: state is never colour-only; `Modal`/`Drawer` trap Tab, close on Esc, restore focus to the
  trigger, closed `Drawer` is `inert`; ⌘K search is a combobox (`aria-activedescendant`); graph views are
  `aria-hidden` with an accessible list. Targets ≥ 24×24 (pins).
- **Contrast (UX-01), in both themes**: text ≥ 4.5:1 and UI components/focus ≥ 3:1 on the real surface, in hover,
  active, focus and disabled states and with every world accent. Informational text uses the primary/secondary text
  tokens (muted only for icons next to a label, `aria-hidden` glyphs, `aria-disabled`); panels over the map use the
  overlay token, not `.panel`; text on an accent only through its `on-accent` token; dimmed pins dim only dot + icon.
  Until a component migrates, the legacy scale applies (`ink-300` or lighter, not AA on `ink-600` or lighter;
  `bg-ink-900/90` over the map; white only on `chakra-600`/`ember-600` or darker).

Checks: `npx tsc -b` → `npm run smoke` for any visible/interaction change (it includes the full build; header: 5
routes × 6 viewports, modals, mobile, hydration kept), else `npm run build`; a11y: `npm run preview:static`, then `BASE=http://localhost:4173 npm run
audit:a11y` and `npm run audit:contrast` (each scenario declares the state it must reach), in both themes
(`COLOR_SCHEME=light` and `COLOR_SCHEME=dark`; unset = light only).
