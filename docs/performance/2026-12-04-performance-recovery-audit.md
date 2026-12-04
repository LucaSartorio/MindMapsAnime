# AniMapVerse — Performance Recovery Audit (2026-12-04)

Branch `claude/sharp-noether-b5boob`, base `main` @ `abcd239`. Stato: vedi §G. Tutti i numeri di questo documento sono
**misurati** salvo dove scritto "atteso"; nessun dato mancante è stato stimato.

## A. Executive summary

**Stato iniziale (campo, CrUX di dominio, dato preliminare del 2026-12-04, non ri-verificabile da qui: l'API PageSpeed
risponde 429 senza chiave).** Mobile: LCP 2,6 s · INP 470 ms · CLS 0 · FCP 2,2 s · TTFB 0,7 s → Core Web Vitals non
superati (INP). Desktop superati (INP 200 ms al limite).

**Cause radice confermate (lab, riproducibili):**

1. **INP — navigazioni client sincrone.** Ogni click su un link interno (le interazioni più frequenti: schede
   correlate, breadcrumb, "esplora sulla mappa") eseguiva render + commit dell'intera pagina nuova in un unico task:
   200-440 ms a CPU 4× (≈ telefono medio), con elaborazione 100-200 ms e presentazione 50-200 ms.
2. **INP — primo tap che apre una scheda.** Il grafo di conoscenza del mondo (memoizzato ma pigro) veniva costruito
   dentro il primo tap che apriva una scheda (≈ 55 % dell'elaborazione del tap sull'indice personaggi One Piece).
3. **LCP/FCP — dataset del mondo in competizione con il percorso critico.** L'HTML di ogni pagina mondo dichiarava il
   `modulepreload` del dataset (100-340 KB brotli) a priorità alta, prima del CSS bloccante.
4. **LCP landing del mondo — raster della mappa a piena risoluzione come anteprima.** La landing `/{lang}/{world}`
   scaricava la mappa interattiva intera (One Piece 4096×2048 = 738 KB, Black Clover 1,1 MB) per un'anteprima larga
   ≤ 720 px CSS: LCP 7,4 s (rete 1,6 Mbps, CPU 4×).
5. **Byte della homepage — loghi dei mondi sovradimensionati** (Dragon Ball 3840×2160 PNG mostrato a 151×85).

**Interventi (5, piccoli, reversibili, ciascuno misurato):** navigazioni come transizioni React + barra di
avanzamento immediata (PERF-05); grafo costruito in idle (PERF-08); dataset a `fetchpriority="low"` tranne su /map
(PERF-04); anteprime ridotte della mappa con `srcset` (PERF-07); loghi ridimensionati (PERF-01b). Prevenzione:
`npm run perf:budget` bloccante nella build (PERF-06) e `npm run perf:interactions` (misura manuale).

**Risultati (lab, prima → dopo, stessi strumenti e stessa macchina):**

| Indicatore | Prima | Dopo |
|---|---:|---:|
| Latenza tipo-INP, scheda → scheda correlata (mobile, CPU 4×) | 200 ms | 80 ms |
| Latenza tipo-INP, scheda → mappa | 440 ms | 64 ms |
| Latenza tipo-INP, luogo → personaggio | 264 ms | 48 ms |
| Latenza tipo-INP, landing → mappa | 264 ms | 48 ms |
| Latenza tipo-INP, timeline → evento | 248 ms | 56 ms |
| Latenza tipo-INP, indice personaggi → scheda | 168-208 ms | 128-136 ms |
| LCP landing `/en/one-piece` (throttling applicato) | 7.436 ms | 1.296 ms |
| LCP landing `/en/one-piece` (Lighthouse mobile, simulato) | 9.008 ms | 5.562 ms |
| FCP pagine entità (Lighthouse mobile, simulato) | 4.505-4.757 ms | 2.907-3.169 ms |
| FCP/LCP pagine entità (throttling applicato, ritorno) | 1.092-1.212 ms | 956-1.128 ms |
| Byte homepage | 849 KB | 542 KB |
| JS critico (alta priorità) pagine mondo esclusa /map, brotli | 477-486 KB | 198-208 KB |

**Stato finale:** interventi implementati e validati in lab; l'effetto sui dati di campo (CrUX, 28 giorni) va
verificato in produzione (§H). Restano due colli di bottiglia documentati e non risolti qui: apertura di un pin sulla
mappa (~280 ms a CPU 4×) e LCP della rotta `/map` di One Piece (raster da 738 KB) — §C, F-09 e F-10.

## B. Audit

### B.1 Architettura rilevata

React 18.3.1 + React Router 6.30.3 (`BrowserRouter`) + Zustand 4 + `@xyflow/react` 12 + i18next 23 + Vite 5.4,
Tailwind 3. SSG: ogni pagina pubblica è pre-renderizzata (`scripts/prerender.ts`) e idratata (`hydrateRoot`) dopo
aver caricato chunk della rotta + dataset del mondo (`src/main.tsx` → `preloadRoute`). Dataset per-mondo già lazy
(`src/data/registry.ts`); React Flow solo sulla rotta /map (chunk `style-*.js`, 178 KB raw); three.js solo dopo
click (guardie esistenti). Font self-hosted (`@fontsource`, `font-display: swap`, 2 preload). Terze parti: solo Vercel
Analytics + Speed Insights, montati **solo dopo consenso**. Nessun service worker. Cache: `/assets/*` immutabile,
`/assets/worlds/*` 1 giorno + SWR 7. Monitoraggio reale esistente: Vercel Speed Insights (consenso-dipendente).

### B.2 Pagine e configurazioni

Campione (una per tipologia + casi peggiori): `/en` (home), `/en/one-piece` (landing mondo), `/en/one-piece/map`,
`/it/naruto/map` (altra lingua, mappa PNG), scheda personaggio grande (`monkey-d-luffy`, 1.417 nodi), indice
personaggi (`/en/one-piece/characters`, **15.734 nodi**, HTML 1,2 MB non compresso), luogo con 3D (`baratie`),
tecnica, fazione, arco, timeline (1.764 nodi), scheda `/es`.

| Fonte | Configurazione |
|---|---|
| **Produzione, Lighthouse lab** | Lighthouse 12.8.2, Chromium 1243 headless, throttling simulato (Lantern, = PSI), mobile e desktop, 3 esecuzioni per scenario, mediana; 72 esecuzioni |
| **Locale, Lighthouse lab** | idem, `npm run preview:static` + proxy brotli (emula la compressione Vercel), prima = `main` @ `abcd239`, dopo = questo branch; 72 + 72 esecuzioni |
| **Locale, throttling applicato** | Chromium reale con CPU 4× e rete 1,6 Mbps / 150 ms (CDP), `PerformanceObserver` LCP, mediana di 3; visitatore nuovo e di ritorno |
| **Interazioni (INP-like)** | `scripts/perf-interactions.mjs` (+ versione di lavoro con profilo CPU): viewport 412×823 touch, CPU 4×, Event Timing API (`durationThreshold: 16`), scomposizione ritardo/elaborazione/presentazione, 5 esecuzioni, build prima/dopo servite in parallelo e alternate |
| **Profili** | CDP `Profiler` su build non minificata con source map, per attribuire il tempo a funzioni |
| **Campo** | non disponibile da qui (API PSI/CrUX: quota anonima esaurita, 429; Search Console e Speed Insights richiedono l'account del proprietario) |

Benchmark index Lighthouse della macchina: ~1.750 (più veloce di un Moto G Power): i tempi assoluti di lab sono
ottimistici rispetto al campo; contano i confronti.

### B.3 Metriche di produzione (Lighthouse, prima, mediana di 3)

| Pagina | Mobile perf · FCP · LCP · TBT | Desktop perf · FCP · LCP |
|---|---|---|
| `/en` | 89 · 2.310 · 3.360 · 121 | 100 · 570 · 730 |
| `/en/one-piece` | 63 · 4.113 · 8.763 · 179 | 95 · 844 · 1.464 |
| `/en/one-piece/map` | 65 · 4.018 · 8.470 · 104 | 94 · 865 · 1.565 |
| `/it/naruto/map` | 80 · 3.356 · 3.881 · 205 | 99 · 754 · 858 |
| `/en/one-piece/characters/monkey-d-luffy` | 74 · 4.108 · 4.408 · 72 | 98 · 895 · 935 |
| `/en/one-piece/characters` | 71 · 4.425 · 4.702 · 105 | 97 · 934 · 1.000 |
| `/en/one-piece/locations/baratie` | 69 · 3.952 · 4.269 · 266 | 98 · 856 · 1.016 |
| `/en/one-piece/abilities/armament-haki` | 76 · 3.963 · 4.113 · 102 | 98 · 860 · 906 |
| `/en/one-piece/factions/baroque-works` | 76 · 3.968 · 4.118 · 98 | 98 · 849 · 889 |
| `/en/one-piece/arcs/alabasta` | 77 · 3.967 · 4.117 · 130 | 98 · 864 · 910 |
| `/en/one-piece/timeline` | 74 · 4.110 · 4.409 · 119 | 98 · 897 · 903 |
| `/es/one-piece/characters/roronoa-zoro` | 71 · 4.392 · 4.677 · 119 | 98 · 854 · 894 |

Accessibility, Best Practices e SEO: **100/100/100 su tutte le 24 combinazioni**. CLS ≤ 0,037 ovunque.

### B.4 Diagnostica Lighthouse (sintesi)

- *Render-blocking*: solo il CSS (27 KB brotli), stima 300-630 ms.
- *Network dependency tree*: pagine mondo con 10-12 `modulepreload` alla stessa priorità del CSS; il dataset
  (338 KB brotli su One Piece) è la richiesta più pesante della catena.
- *LCP breakdown*: home → `<h1>` testo (render delay); entità → testo (banner cookie o paragrafo); landing e /map →
  immagine della mappa (load duration dominante).
- *Image delivery*: home 445 KiB di risparmio stimato (loghi); landing ~700 KiB (mappa).
- *Unused JS*: 50-105 KiB (entry + dataset), *Unused CSS*: 23 KiB (Tailwind, invariato).
- *Font*: 2 preload + 3-4 file scoperti dal CSS, tutti `swap`; nessun problema di FOIT.
- *Forced reflow*: 84 ms non attribuiti (home); *DOM size*: 15.734 nodi sull'indice personaggi (`cv-auto` già usato).
- *Third parties*: nessuna senza consenso. *Cache*: corretta. *Layout shift*: nessuno rilevante.
- Bootup (Lighthouse): entry chunk 0,8-1,2 s simulati; long task principale = idratazione.

### B.5 Profilazione delle interazioni (prima)

| Interazione (mobile, CPU 4×) | Latenza | Ritardo / elaborazione / presentazione | Causa (profilo) |
|---|---:|---|---|
| scheda → scheda correlata | 200 ms | 39 / 130 / 48 | render+commit sincrono della pagina: `removeChild` della vecchia pagina 64 ms, ~100 `<Link>` 27 ms, `t()` 20 ms |
| scheda → mappa | 440 ms | 40 / 200 / 120-196 | come sopra + montaggio mappa |
| indice → scheda (modale) | 208 ms | 46 / 101 / 53 | `buildWorldGraph` (prima costruzione) ~55 % dell'elaborazione |
| pin sulla mappa (desktop) | 280-296 ms | 13 / 3 / 270 | re-render di tutti i pin (flag `dimmed`), `updateNodeInternals`, animazione zoom, modale |
| apertura ricerca / lingua / menu | 56-80 ms | — | nessun problema |
| digitazione in ricerca e filtro | 40-48 ms | — | nessun problema |
| consenso cookie | 120 ms | 50 / 85 / 58 | montaggio Speed Insights/Analytics (accettato, non modificato) |

Boot (CPU 4×, totale long task): home 111 ms · scheda 624 ms · indice 510 ms · timeline 464 ms · mappa 942 ms.

### B.6 Bundle (build di produzione)

Entry `index-*.js` 538 KB raw / 180 KB gzip / 159 KB brotli: react-dom 130 KB, i18next 87 KB, risorse UI it+en
80 KB, `worlds.ts` 63 KB, router 57 KB, shell. Dataset per-mondo separati (One Piece 808 KB raw / 203 KB gzip);
overlay es/fr separati; React Flow solo /map; three.js mai sulle pagine ordinarie (verificato da `validate:3d` e
dalla guardia di build). Nessun dataset di un altro mondo caricato durante la navigazione dello stesso mondo
(verificato dal waterfall). Nessuna dipendenza duplicata rilevante.

## C. Findings

| ID | Gravità | Componente | Evidenza | Causa radice | Impatto | Soluzione | Stato |
|---|---|---|---|---|---|---|---|
| F-01 | CRITICAL | `src/routes/AppRouter.tsx` | §B.5: navigazioni 200-440 ms a CPU 4× | `BrowserRouter` aggiorna la posizione con un update sincrono: render+commit della pagina intera nel task del click | INP mobile (interazione più frequente) | `future.v7_startTransition` + `NavigationProgress` (PERF-05) | **Risolto** (lab) |
| F-02 | HIGH | `src/lib/graph` via schede/ricerca | profilo: `buildWorldGraph` 78/141 ms del tap | grafo pigro costruito nel primo tap | primo tap su schede/ricerca | costruzione in `requestIdleCallback` dopo il montaggio della rotta mondo (PERF-08) | **Risolto** (lab) |
| F-03 | HIGH | `scripts/prerender.ts` | waterfall: dataset 338 KB `High` prima del CSS | priorità del `modulepreload` uguale al JS critico | FCP/LCP pagine mondo (simulato −1,5 s; reale −80…−150 ms) | `fetchpriority="low"` sul solo chunk dataset, non su /map (PERF-04) | **Risolto** |
| F-04 | HIGH | `WorldLandingPage` | LCP landing 7,4 s (applicato), 8,8 s (PSI) | raster della mappa interattiva usato come anteprima | LCP landing mondo | anteprime 480/800/1280 w + `srcset` (PERF-07) | **Risolto** |
| F-05 | MEDIUM | `src/assets/worlds/logos` | image-delivery 445 KiB | loghi fino a 3840×2160 | byte/banda home | ridimensionati a ≤ 960×320 WebP q90 (−527 KB) | **Risolto** |
| F-06 | MEDIUM | CI | nessuna guardia su priorità/peso del percorso critico | — | regressioni silenziose | `perf:budget` bloccante (PERF-06) | **Risolto** |
| F-07 | LOW | `src/main.tsx` | lingue it+en entrambe nell'entry (80 KB raw) | scelta per idratazione sincrona | ~10 KB brotli per chi non usa it | non modificato: beneficio piccolo, rischio di mismatch di idratazione | Accettato |
| F-08 | LOW | `/en/one-piece/characters` | 15.734 nodi DOM | un indice di ~1.000 voci in una pagina SEO | memoria/stile su mobile | non modificato: è il contenuto indicizzato, `content-visibility` già attivo | Accettato |
| F-09 | HIGH | mappa interattiva | pin 280-296 ms (desktop, CPU 4×), 270 ms di presentazione | la selezione cambia `dimmed` su quasi tutti i pin → tutti i nodi React Flow ricreati e rimisurati + animazione | INP sulla mappa | **non implementato** qui: richiede di spostare l'oscuramento in CSS (motore mappa, `map-engineer` / `/optimize-map`) | Aperto, follow-up |
| F-10 | HIGH | `/en/one-piece/map` | LCP 7,9 s (applicato) | raster 4096×2048 da 738 KB necessario alla mappa | LCP rotta /map One Piece | anteprima `srcset` sul primo fotogramma, raster completo dopo l'idratazione (follow-up, `2026-12-04-map-lcp-f10.md`) | **Risolto**: LCP applicato 8,2 → 2,7 s (One Piece), 8,9 → 4,8 s (Black Clover) |
| F-11 | INFO | consenso cookie | 120 ms | montaggio script Vercel dopo consenso | singolo tap | invariato (fuori soglia) | — |
| F-12 | INFO | 3D | `validate:3d`, `test:3d` | già isolato e lazy | — | nessuna modifica | — |

## D. Confronto prima/dopo

Tutti i confronti: stessa macchina, stessa sessione, build `main` @ `abcd239` vs questo branch, server locale con
brotli, alternati.

### D.1 Mobile — Lighthouse (simulato, mediana di 3)

| Pagina | Perf | FCP (ms) | LCP (ms) | TBT (ms) | SI (ms) | KB | Fonte |
|---|---|---|---|---|---|---|---|
| `/en` | 79 → 84 | 2.786 → 2.859 | 4.446 → 3.760 (−15 %) | 74 → 56 | 2.786 → 2.859 | 849 → 542 (−36 %) | LH locale |
| `/en/one-piece` | 63 → 74 | 4.561 → 2.903 (−36 %) | 9.008 → 5.562 (−38 %) | 128 → 92 | 4.561 → 2.903 | 1.473 → 775 (−47 %) | LH locale |
| `/en/one-piece/map` | 59 → 61 | 4.943 → 4.410 | 9.308 → 8.637 | 220 → 291 | 4.943 → 4.410 | 1.558 → 1.559 | LH locale (finale) |
| `/it/naruto/map` | 71 → 70 | 4.146 → 4.153 | 5.030 → 5.018 | 100 → 122 | 4.146 → 4.153 | 732 → 733 | LH locale (finale) |
| `/en/one-piece/characters/monkey-d-luffy` | 68 → 72 | 4.722 → 3.169 (−33 %) | 5.022 → 5.114 | 92 → 152 | 4.722 → 3.169 | 767 → 768 | LH locale |
| `/en/one-piece/characters` | 68 → 71 | 4.757 → 3.135 (−34 %) | 5.439 → 5.401 | 62 → 180 | 4.757 → 3.135 | 779 → 779 | LH locale |
| `/en/one-piece/locations/baratie` | 68 → 76 | 4.712 → 2.950 (−37 %) | 5.407 → 4.961 | 88 → 71 | 4.712 → 2.950 | 806 → 807 | LH locale |
| `/en/one-piece/abilities/armament-haki` | 71 → 75 | 4.576 → 3.016 (−34 %) | 4.860 → 4.827 | 66 → 116 | 4.576 → 3.016 | 729 → 730 | LH locale |
| `/en/one-piece/factions/baroque-works` | 70 → 76 | 4.508 → 2.911 (−35 %) | 4.808 → 4.822 | 99 → 116 | 4.508 → 2.911 | 730 → 731 | LH locale |
| `/en/one-piece/arcs/alabasta` | 70 → 76 | 4.505 → 2.938 (−35 %) | 4.846 → 4.830 | 97 → 110 | 4.505 → 2.938 | 731 → 732 | LH locale |
| `/en/one-piece/timeline` | 68 → 75 | 4.632 → 3.118 (−33 %) | 5.382 → 5.117 | 99 → 96 | 4.632 → 3.118 | 745 → 746 | LH locale |
| `/es/one-piece/characters/roronoa-zoro` | 71 → 77 | 4.409 → 2.907 (−34 %) | 4.854 → 4.817 | 96 → 90 | 4.409 → 2.907 | 877 → 878 | LH locale |

CLS invariato (0-0,029). Accessibility / Best Practices / SEO 100/100/100 prima e dopo su tutte le pagine.

Lettura onesta: (1) la riduzione dell'FCP simulato è in gran parte un effetto del modello Lantern (un `modulepreload`
a priorità alta conta come potenzialmente bloccante); nel browser reale (D.3) il guadagno è 80-150 ms. (2) L'LCP
simulato delle pagine entità non scende perché Lantern include nel grafo pessimistico dell'LCP ogni richiesta avviata
prima dell'LCP, anche a bassa priorità; nel browser reale LCP = FCP. (3) Il TBT simulato oscilla di ±60 ms fra
esecuzioni (nessuna modifica al lavoro di boot); include ora la costruzione del grafo in idle (~50 ms a CPU 4×).
Le righe `/map` sono misurate sulla build finale (priorità del dataset invariata rispetto a `main`, D.3): nessuna
differenza oltre la variabilità del lab, come atteso; l'LCP di /map One Piece resta il problema aperto F-10.

### D.2 Desktop — Lighthouse (simulato, mediana di 3)

| Pagina | Perf | FCP (ms) | LCP (ms) | Fonte |
|---|---|---|---|---|
| `/en` | 99 → 99 | 616 → 582 | 876 → 768 (−12 %) | LH locale |
| `/en/one-piece` | 93 → 98 | 904 → 704 (−22 %) | 1.647 → 1.021 (−38 %) | LH locale |
| `/en/one-piece/map` | 92 → 92 | 935 → 945 | 1.728 → 1.733 | LH locale (finale) |
| `/it/naruto/map` | 97 → 97 | 904 → 898 | 1.097 → 1.079 | LH locale (finale) |
| `/en/one-piece/characters/monkey-d-luffy` | 97 → 99 | 952 → 668 (−30 %) | 1.054 → 979 | LH locale |
| `/en/one-piece/characters` | 97 → 98 | 952 → 724 | 1.079 → 1.086 | LH locale |
| `/en/one-piece/locations/baratie` | 97 → 98 | 921 → 700 | 1.028 → 1.031 | LH locale |
| `/en/one-piece/timeline` | 97 → 98 | 942 → 706 | 1.015 → 1.053 | LH locale |
| `/es/one-piece/characters/roronoa-zoro` | 96 → 97 | 979 → 773 | 1.147 → 1.129 | LH locale |

### D.3 Browser reale con throttling applicato (CPU 4×, 1,6 Mbps, 150 ms; mediana di 3)

| Pagina | FCP prima → dopo | LCP prima → dopo | Inizio idratazione prima → dopo |
|---|---|---|---|
| `/en` (nuovo visitatore) | 1.288 → 1.280 | 1.288 → 1.280 | — |
| `/en/one-piece` | 1.104 → 988 | **7.472 → 1.296 (−83 %)** | **5.176 → 4.078** |
| `/en/one-piece/map` (con priorità bassa, poi tolta) | 1.064 → 944 | 7.892 → 7.896 | 5.354 → 5.675 (+320) |
| `/en/one-piece/characters/monkey-d-luffy` (ritorno) | 1.208 → 1.080 | 1.208 → 1.080 | 4.116 → 4.121 |
| `/en/one-piece/characters` (ritorno) | 1.212 → 1.128 | 1.212 → 1.128 | — |
| `/en/one-piece/timeline` (ritorno) | 1.092 → 956 | 1.092 → 956 | — |

La riga `/map` ha motivato l'esclusione della rotta dalla priorità bassa (nessun guadagno di LCP, idratazione più
tarda): su /map il preload è ora identico a `main`.

### D.4 Interazioni (tipo-INP, mobile 412 px touch, CPU 4×, mediana di 5)

| Interazione | Prima | Dopo | Differenza | Long task dopo l'input (prima → dopo) |
|---|---:|---:|---:|---|
| scheda → scheda correlata | 200 | 80 | −60 % | 144 → 50 |
| scheda → indice | 104 | 72 | −31 % | 80 → 66 |
| scheda → mappa | 440 | 64 | −85 % | 742 → 514 |
| luogo → personaggio | 264 | 48 | −82 % | 218 → 0 |
| landing → mappa | 264 | 48 | −82 % | 621 → 248 |
| timeline → evento | 248 | 56 | −77 % | 507 → 274 |
| indice personaggi → scheda (modale) | 168-208 | 128-136 | −24…−35 % | 425 → 79 |
| home → mondo (10 esecuzioni) | 88 | 88 | 0 | — |
| apertura ricerca | 56 | 56 | 0 | 0 → 0 |
| apertura lingua (dopo idle) | 72 | 72 | 0 | 0 → 0 |
| apertura menu (dopo idle) | 80 | 80-96 | rumore | 0-69 → 0-52 |
| digitazione ricerca / filtro | 40 / 48 | 40 / 48 | 0 | 0 |
| consenso cookie | 120 | 128 | rumore | 64 → 78 |
| zoom mappa | 160-176 | 144-160 | rumore | ~100 |
| pin mappa (desktop) | 280-296 | 280-296 | 0 | ~600 (F-09) |

Il lavoro totale di una navigazione non sparisce: diventa interrompibile (render a fette di 5 ms) e il commit
finale resta un task unico più breve. L'utente vede subito la barra di avanzamento e la pagina resta reattiva.

### D.5 Bundle, risorse, pipeline

| Misura | Prima | Dopo | Fonte |
|---|---:|---:|---|
| Entry JS (brotli) | 158,8 KB | 159,0 KB (+0,2: `NavigationProgress`) | `perf:budget` |
| JS critico pagine mondo esclusa /map (brotli, max) | 486,4 KB | 207,7 KB (−57 %) | `perf:budget` |
| JS caricato prima dell'idratazione (max) | 486,4 KB | 487,2 KB (invariato) | `perf:budget` |
| CSS (brotli) | 25,2 KB | 25,2 KB | `perf:budget` |
| Loghi home (somma 6 file) | 715 KB | 188 KB (−74 %) | file |
| Anteprima mappa landing One Piece (telefono DPR ≤ 2) | 738 KB | 38 KB (800w) | file |
| Richieste home | 19 | 19 | LH |
| `npm run build` (4 vCPU) | 130 s | 120-124 s (+0,7 s di `perf:budget`, entro il rumore) | wall clock |
| Repository | — | +1,3 MB di anteprime WebP, −527 KB di loghi | git |
| 3D | invariato (`validate:3d`, guardia di build, `test:3d`) | | §G |

Memoria: non misurata in modo comparabile (nessuna modifica a strutture dati persistenti; il grafo era già
memoizzato per dataset e viene solo costruito prima).

## E. Modifiche al codice

| File | Motivazione | Impatto | Rischio / note |
|---|---|---|---|
| `src/routes/AppRouter.tsx` | F-01: `future.v7_startTransition` | navigazioni interrompibili, click risposto al frame successivo | comportamento di default di React Router v7; con un chunk lazy non ancora scaricato la pagina precedente resta visibile (con la barra) invece del testo "Caricamento…" |
| `src/components/layout/NavigationProgress.tsx` (nuovo), `AppShell.tsx`, `tailwind.config.js` | feedback immediato della navigazione | barra di 2 px in alto, `aria-hidden`, nessun testo; con "riduci animazioni" resta ferma | listener `click`/`popstate` su `document` che confronta solo `window.location` con la posizione del router; nessun dato letto o inviato |
| `src/routes/WorldRoute.tsx` | F-02 | grafo costruito in idle (timeout 5 s; Safari: `setTimeout` 2 s) | il lavoro (~12-15 ms a CPU 1×) avviene comunque, ma fuori da un tap |
| `scripts/prerender.ts` | F-03 | `fetchpriority="low"` sul solo chunk dataset, non su /map | chunk ancora precaricato (nessuna cascata); su connessioni veloci nessuna differenza |
| `scripts/map-previews.py` (nuovo), `src/assets/worlds/map-previews/*` (12 WebP), `src/seo/images.ts`, `WorldLandingPage.tsx` | F-04 | `srcset`/`sizes` sull'anteprima; /map usa sempre il raster completo | stesse proporzioni → nessun CLS; un mondo senza anteprima usa l'originale; rigenerare con lo script se la mappa cambia (`--check` lo rileva) |
| `src/assets/worlds/logos/*` | F-05 | ≤ 960×320 WebP q90 (≥ 3× la dimensione mostrata, `logoScale` incluso) | confronto visivo eseguito; originali nella cronologia git |
| `scripts/perf-budget.mjs` (nuovo), `package.json` (`build` → `… && npm run perf:budget`, `perf:budget`, `perf:interactions`) | F-06 | gate deterministico 0,7 s | soglie = massimi misurati + ~10 %; alzarle è una decisione da motivare nella PR |
| `scripts/perf-interactions.mjs` (nuovo) | misura INP-like ripetibile | manuale, mai in CI | dipende dalla macchina: confrontare solo build sulla stessa macchina |

Nessuna migrazione di dati, nessuna nuova dipendenza, nessun servizio esterno, nessun cambio di hosting.

## F. Ecosistema Claude

- **Usati**: `CLAUDE.md` (triage: T2/T3 per `package.json` e build), skill `optimize-performance` (procedura
  baseline → causa → una modifica → misura), rules `frontend.md`, `seo.md`, `maps.md`, `security.md`, `testing.md`;
  hook `bash-policy.mjs` e `config-path-guard.mjs` (attivi su ogni comando, nessun blocco); agent `security-devops`
  (review di `package.json`/CI: *approve-with-notes*, nota sui percorsi `..` applicata); review indipendente del diff
  e della configurazione (vedi §G).
- **Non creati**: nessun nuovo agent o rule. I ruoli logici richiesti mappano su agent esistenti
  (`qa-performance-engineer` misure, `frontend-specialist`/`map-engineer` implementazione, `seo-growth-engineer`,
  `security-devops`, `/code-review`); le misure sono state eseguite nella sessione principale per evitare di
  ricaricare lo stesso contesto in più sub-agent (CLAUDE.md, "Delegate only when it pays off").
- **Aggiornati**: skill `optimize-performance` e agent `qa-performance-engineer` tramite `/auto-config`
  (`configuration-manager` → `configuration-reviewer`), per rendere riutilizzabili `perf:budget`,
  `perf:interactions`, la procedura Lighthouse via `npx` e le lezioni di questo audit. Dettaglio e verdetto in §G.
- **Proposte per il proprietario** (non applicate: rules e `CLAUDE.md` richiedono approvazione esplicita secondo la
  policy di `/auto-config`):
  1. `CLAUDE.md` › Commands: aggiungere `perf:budget` alla descrizione di `npm run build` e la riga
     `npm run perf:interactions`; matrice di validazione: "UI / routing → `perf:interactions` sulle interazioni
     toccate".
  2. `.claude/rules/frontend.md`: "Le navigazioni sono transizioni (`v7_startTransition`): non contare su un
     aggiornamento sincrono della posizione; il feedback immediato è `NavigationProgress`. Lavoro costoso e
     memoizzabile per dataset va precalcolato in idle, non nel primo tap."
  3. `.claude/rules/seo.md` o una rule `performance.md` con `paths` su `scripts/prerender.ts`, `src/assets/**`:
     "nessun `modulepreload` di dati a priorità alta prima del CSS; immagini ≤ 3× la dimensione mostrata;
     anteprime da `scripts/map-previews.py`".
  4. `.github/workflows/site-ci.yml`: aggiungere `perf:budget` al commento d'intestazione (cosmetico).

Impatto sul contesto: il diff della skill/agent è nell'ordine di poche righe (vedi `npm run -s claude:bench` in §G);
nessun nuovo file caricato in ogni sessione.

## G. Validazione

Comandi eseguiti sull'albero di questo branch (4 vCPU, Chromium 1243 di sistema):

| Controllo | Risultato |
|---|---|
| `npm run smoke` (= `build` completo: validate:data, validate:i18n, validate:3d, test:3d:unit, `tsc -b`, test:seo, i18n:audit, vite, SSR, prerender, seo:check, **perf:budget**; poi scenari browser: rotte, idratazione, lingua, 404, modali, header, mappa, 3D) | ✅ exit 0 · `seo:check` OK (16.713 pagine, 14.348 indicizzabili, invariato) · `perf:budget` OK (308 pagine) · `SMOKE OK` |
| `npm run test:3d` (build flag-on completa, `perf:budget` incluso, + 48 scenari Chromium) | ✅ 48/48 · 0 richieste 3D prima del click |
| `BASE=http://localhost:4173 npm run audit:a11y` | ✅ 44/44 scenari, 0 violazioni |
| `BASE=http://localhost:4173 npm run audit:contrast` | ✅ 77/77 scenari, 0 testi insufficienti, axe color-contrast 0 |
| `npx tsc -b` (dopo le ultime modifiche) | ✅ |
| `node scripts/perf-budget.mjs` (dopo la correzione della review) | ✅ OK · verificato anche che **fallisce** sulla build di `main` (JS critico pagine mondo 270-486 KB > 230) e su un `dist/` incompleto |
| `python3 scripts/map-previews.py --check` | ✅ 4 mappe aggiornate |
| `npm run test:ci-scope` | ✅ 9/9 |
| `npm run claude:validate` | ✅ 541/541 |
| Lighthouse Accessibility / Best Practices / SEO | ✅ 100/100/100 su tutte le pagine campione, prima e dopo |
| CLS (Lighthouse e throttling applicato) | invariato (≤ 0,037) |
| Riapertura rapida di due schede (doppio tap 10-300 ms, CPU 4×) | ✅ sul branch vince l'ultimo tap (11/11); su `main` la gara esisteva (3/3 errati a 60 ms): le transizioni la eliminano |

Review indipendenti:

- **`/code-review` (high) sul diff applicativo**: 5 segnalazioni. 1 *important* non confermata dalla misura (gara della
  modale: assente sul branch, presente su `main`); 2 *nit* corrette (`map-previews.py` rifiuta nomi file duplicati;
  `perf-budget.mjs` segnala un `dist/` incompleto invece di andare in crash); 2 *nit* accettate e documentate (fallback
  Safari del warm-up; descrittore `w` dell'originale nel `srcset`).
- **`security-devops`** su `package.json`/script/CI: *approve-with-notes*; nota sui percorsi con `..` applicata;
  `site-ci.yml` non modificato (il gate gira già dentro `npm run build`, nessuna duplicazione).
- **`configuration-reviewer`** sulle modifiche `.claude/`: *approve*; le 4 note minori (valori del throttling
  `devtools` di Lighthouse, percorso di Chromium, proxy di compressione, `TARGETS` delle anteprime) applicate con un
  passaggio del `configuration-manager` e riesaminate.

Non eseguiti: `npm run lint` (non configurato nel progetto, CLAUDE.md); Lighthouse in CI (troppo rumoroso per un
gate bloccante, scelta di §F); dati di campo (§H).

## H. Monitoraggio post-deploy

Gli obiettivi CrUX non si possono dichiarare raggiunti da misure di lab: CrUX usa una finestra mobile di 28 giorni.

| Quando | Cosa | Dove |
|---|---|---|
| Deploy (giorno 0) | `npm run perf:budget` verde in Site CI; anteprima Vercel: aprire `/en/one-piece` su un telefono, una navigazione fra schede (barra visibile), un pin | Vercel preview |
| +24 h | Speed Insights (solo utenti con consenso): INP p75 per route `/[lang]/[world]/characters/[slug]`, `/map`; nessuna regressione di LCP/CLS | Vercel → Speed Insights |
| +7 giorni | Speed Insights: INP mobile p75 per tipologia; se `/map` domina, priorità a F-09 | Vercel |
| +14 giorni | PageSpeed Insights (URL e origine): tendenza CrUX a metà finestra | pagespeed.web.dev |
| +28 giorni | CrUX completo post-deploy: INP mobile ≤ 200 ms? LCP ≤ 2,5 s? Search Console › Core Web Vitals (URL "scarsi"/"da migliorare") | PSI, Search Console, CrUX Vis |

**Correlazione con il calo SEO 15-27 ottobre 2026.** Nella finestra non c'è alcuna modifica al caricamento (solo
footer e pubblicazioni `/fr` del 09/10). Le cause F-03/F-04 esistevano già prima del 1° ottobre (limite della
cronologia disponibile) e quindi prima e dopo il calo; l'unica modifica vicina che aggiunge JS alle pagine entità è
l'arte SVG procedurale del 13/10 (chunk `EntityImage`, ~36 KB brotli). Correlazione temporale debole, **nessuna
relazione causale dimostrata**: il rapporto `docs/SEO-RECOVERY-2026-11.md` resta la spiegazione principale (scala dei
contenuti sottili). I CWV del dominio possono contribuire solo come fattore secondario.

**RUM.** Esiste già Vercel Speed Insights (web-vitals con attribuzione per route), caricato solo dopo il consenso
(GDPR). Non è stato aggiunto un secondo sistema né una nuova destinazione di dati: il campione è distorto verso chi
accetta i cookie, limite da tenere presente leggendo i dati. Un endpoint proprio per web-vitals con attribuzione
(INP target/LCP element) richiederebbe un backend o un servizio nuovo e una valutazione privacy: decisione del
proprietario.
