# Helper della baseline (M1 → M9)

Codice per ripetere le misure della baseline M1 (`../2026-12-13-M1-baseline.md`, manifest
`../2026-12-13-m1-baseline.json`). Non sono script npm, non aggiungono dipendenze e non fanno parte della build.
Gli output (JSON, PNG, log) vanno in una cartella temporanea fuori dal repository. La baseline storica non si
sovrascrive: ogni nuova misura va in un file datato.

## Ambiente di riferimento (M1, 13 dicembre 2026)

- Node 22.23.5, npm 10.9.9, Playwright 1.60.0 con il suo Chromium, Lighthouse 12.8.2 tramite `npx -y lighthouse@12.8.2`
  (richiede rete, non è una dipendenza del repository).
- Container Linux condiviso, Chromium headless: tempi e Lighthouse sono misure di laboratorio, confrontabili solo
  nello stesso ambiente e con mediana di 3.
- Stato del codice: `node scripts/state-fingerprint.mjs` prima e dopo; un fingerprint diverso invalida il confronto.

## Procedura

Comandi dalla radice del repository; `$OUT` è una cartella temporanea, `$H` questa cartella.

```bash
npm ci
node scripts/state-fingerprint.mjs
npm run smoke 2>&1 | node $H/ts.mjs > $OUT/smoke.log          # comprende la build; tempi per fase
node scripts/perf-budget.mjs --report > $OUT/perf-report.txt
node $H/manifest.mjs . $OUT/manifest.json                      # hash aggregati di dataset, asset, mapgen, 3D, social, i18n, SEO
node $H/seo-inventory.mjs dist $OUT/seo-inventory.json          # pagine, indicizzabili, canonical, hreflang, sitemap
npm run preview:static &                                        # :4173, semantica Vercel (404 reali, header)
BASE=http://localhost:4173 npm run audit:a11y
BASE=http://localhost:4173 npm run audit:contrast
npm run perf:interactions
node $H/br-proxy.mjs 4174 4173 &                                # preview:static non comprime: brotli per Lighthouse
bash $H/lh-run.sh $OUT/lh http://localhost:4174
node $H/shots.cjs http://localhost:4173 $OUT/shots              # matrice 8 viewport × 5 rotte + lingue + prime visite
node $H/shots-scroll.cjs http://localhost:4173 $OUT/scroll      # pagine lunghe: scorrimento reale del contenitore
node $H/sheets.cjs $OUT/shots                                   # contact sheet per gruppo
npm run data:coverage -- --json > $OUT/coverage.json
npm run social:validate && npm run social:agent:dry
npm run test:3d                                                 # per ultimo: ricostruisce dist/ con il flag 3D
```

- Dal tema chiaro in poi (M2): ripetere `shots.cjs` e `shots-scroll.cjs` con `COLOR_SCHEME=light` e
  `COLOR_SCHEME=dark` (modalità automatica), poi con `THEME=light` e `THEME=dark` (preferenza salvata).
- `shots.cjs` cattura a pagina intera, ma l'AppShell scorre dentro `main` (`h-dvh`): per le pagine lunghe vale
  `shots-scroll.cjs`. Questo scorre davvero il contenitore, così le sezioni `.cv-auto` vengono dipinte, e ricompone
  header, porzioni e footer. Oltre 32.000 px la cattura è tagliata (`truncated: true` in `scroll.json`).
- Il manifest di M1 confronta aree che cambiano ogni giorno per le automazioni social (`catalog/`, `history/`,
  `publication/`): vanno lette a parte, non come regressioni.

## File

| File | Cosa fa |
|---|---|
| `ts.mjs` | Prefissa ogni riga di stdin con i secondi trascorsi |
| `manifest.mjs` | SHA-256 aggregati per area (solo hash, nessun contenuto) |
| `seo-inventory.mjs` | Inventario SEO da `dist/` |
| `br-proxy.mjs` | Proxy brotli davanti a `preview:static` |
| `lh-run.sh` | Lighthouse 12, 3 pagine × mobile/desktop × 3 esecuzioni |
| `shots.cjs` | Matrice di screenshot con metriche (stato, overflow, altezza, DOM, errori console) |
| `shots-scroll.cjs` | Catture delle pagine lunghe per scorrimento reale del contenitore interno |
| `sheets.cjs` | Contact sheet dagli screenshot di `shots.cjs` |
