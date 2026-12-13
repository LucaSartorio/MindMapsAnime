# AniMapVerse 2.0 — Design system candidato

Stato: specifica di implementazione da verificare sui componenti esistenti, non CSS pronto da copiare. Riferimenti: HTML V15 e SPECIFICHE-V15-APPROVATE.md. Se divergono, valgono le scelte approvate nel Markdown, poi il comportamento effettivo del sito e i suoi invarianti. Nessuna modifica a asset o dati social.

> **Legenda (dal gate M0, 13 dicembre 2026, base `0b4a53e`).** Il testo originale resta il requisito approvato. Le note
> **[Verificato M0]** correggono fatti tecnici sul codice reale; le note **[Aperto]** sono decisioni implementative non
> ancora prese (opzioni e test in `PIANO-SVILUPPO.md`). Il prototipo HTML V15 è il riferimento grafico ufficiale ma
> resta locale all'owner: non è nel repository.

## Token semantici

| Ruolo | Dark | Light |
|---|---|---|
| page | #0A1018 | #F4F6F8 |
| surface | #142332 | #FFFFFF |
| text-primary | #F1F5F9 | #172A38 |
| brand-gold | #E9C58F | #80551B |
| interactive | #83E5ED | #086B79 |

Token da derivare e misurare: surface-raised, text-secondary, border, focus, disabled, danger, warning, success, on-accent, overlay. Verificare contrasto in ogni stato e tema (inclusi accenti di tutti i mondi); non assumere conformità dai soli colori sopra. Preferire token CSS semantici integrati con Tailwind e primitive già presenti; non introdurre un secondo design system. `AnimeWorld.theme` (`src/data/worlds.ts`) è fonte degli accenti mondo e WorldConfig della terminologia (correzione M0); nessun if su slug e nessuna modifica alle configurazioni narrative per motivi estetici. Separare le eventuali varianti cromatiche UI dagli asset social.

**[Verificato M0] Stato attuale dei token.**
- Nessun token semantico: `tailwind.config.js` ha solo palette fisse (`ink`, `chakra`, `ember`, `sharingan`, `scroll`).
- Il sito è solo scuro (`color-scheme: dark` in `src/styles/globals.css`).
- `.claude/rules/frontend.md` dichiara i token "additive only" e lega le regole di contrasto alla scala `ink-*`. Prima
  di M2 serve una modifica della regola, approvata separatamente dall'owner.

**[Verificato M0] Fonte degli accenti mondo.**
- Gli accenti non stanno in `WorldConfig`: stanno in `AnimeWorld.theme` (`primary`, `accent`, `highlight`,
  `background`) in `src/data/worlds.ts`, con il tipo in `src/types/index.ts`.
- `WorldConfig` resta la fonte di terminologia e categorie.
- Il vincolo resta: nessun `if` su slug e nessuna modifica ai dataset per ragioni estetiche.

**[Verificato M0] Contrasto degli accenti reali (rapporto WCAG).**
- Su pagina chiara `#F4F6F8`: 32 mondi su 33 hanno `primary` o `accent` sotto 4,5:1.
- Su pagina scura `#0A1018`: 15 `primary` su 33 sono sotto 4,5:1. Tra i mondi disponibili: onepiece 4,47,
  attackontitan 4,29, fullmetalalchemist 3,02, jujutsukaisen 2,66, sololeveling 3,95.
- I token base V15 superano la soglia: oro 11,7 (scuro) / 6,0 (chiaro), ciano 13,1 / 5,7, testo 14,6 / 14,7.
- Requisito dell'owner: accenti accessibili in entrambi i temi **senza modificare i dataset**.
- Conseguenza: il pattern del prototipo `--gold: var(--world-accent)` non va usato per testo o controlli. Servono
  varianti derivate per tema (≥ 4,5:1 per il testo, ≥ 3:1 per i componenti UI), calcolate da una funzione pura senza
  toccare `worlds.ts`. L'accento grezzo resta solo decorativo.
- **Decisione owner (preparazione M2):** calcolo al build, con token generati per testo, controlli e link. Test:
  `npm run audit:contrast` su tutti i mondi disponibili, in entrambi i temi, negli stati hover/active/focus/disabled.

- Tipografia: Cinzel per titoli editoriali, Inter per UI e corpo, JetBrains Mono solo per dettagli tecnici. Usare font e subset esistenti; massimo 2 preload. Gerarchia proposta: H1 fluido ~30–56 px, H2 ~24–36 px, body 14–16 px. Validare testo lungo, traduzioni e zoom browser al 200%. **[Verificato M0]** Cinzel, Inter e JetBrains Mono sono già self-hosted in subset latin/latin-ext con fallback metrici (`src/styles/fonts.generated.css`, generato da `scripts/font-faces.mjs`): nessun nuovo asset font necessario.
- Spaziature: scala proposta 4/8/12/16/24/32/48/64 px; card radius 12–16 px, controlli 8–12 px; no ombre e blur pesanti. Adattare ai token esistenti, senza imporre nuovi valori a ogni componente.
- Motion: 120–250 ms, trasformazioni/opacità leggere; reduced motion disabilita animazioni decorative e scroll fluido. Nessuna animazione persistente di scene 3D o video. Nodi orbitanti fermi, pulsazioni leggere solo se utili e non disturbanti.
- Layout: max-width da misurare sul prototipo e sul sito; spazio ultrawide utile senza righe di testo troppo lunghe. 1–2 colonne smartphone, 2–3 tablet, 4 desktop per i mondi; breakpoint basati sul contenuto. Aree touch obiettivo 44×44 px; safe-area; niente overflow globale.

## Primitive e contratti UI

| Componente | Comportamento e criterio |
|---|---|
| Header / WorldTabs | Sticky, lingua sempre raggiungibile, tema system/light/dark, Ctrl/Cmd+K; navigazione Home/Worlds/Network/Discover a sezioni senza rimontare inutilmente; What's New a pagina dedicata. Mantieni WorldSwitcher, deep links, focus e offset scroll. **[Verificato M0]** `frontend.md` prescrive oggi un header a una riga in tre zone e una bottom nav mobile della mappa (`ToolRail`): la barra inferiore V15 va nascosta sulle rotte mappa e la regola aggiornata con approvazione separata. Il tema senza flash richiede uno script inline prima del paint: la CSP di `vercel.json` ammette solo l'hash dell'attuale script inline del consenso cookie (decisione owner: script unico consenso + tema, hash aggiornato; diff protetto da approvare, vedi piano). |
| WorldCard | Un vero link che copre l'area della card, preferiti come button fratello indipendente; niente button dentro anchor; tastiera, middle click, Ctrl/Cmd click, focus visibile. |
| FeaturedWorld | Evidenza editoriale senza duplicare statistiche o compromettere ordinamento alfabetico del catalogo. |
| Hero / Daily Discovery | Artwork responsive con dimensioni riservate, copy localizzato, rotazione deterministica, contenuti spoiler-safe; una sola immagine Hero prioritaria. |
| OrbitalAtlas | SVG, layout stabile e scalabile, loghi reali ottimizzati; zoom/pan/reset/search/random, preview; coming soon non navigabili. NO fullscreen; alternativa testuale, accesso da tastiera. |
| WorldOverview | Hero per mondo, CTA scroll alla Bento Grid, mappa centrale, sezioni configurate dai dati. |
| MapShell | Reuse React Flow, ToolRail, drawers e store; pannelli richiudibili, minimappa, legenda, livelli, fullscreen, marker adattivi, timeline, preferiti e coordinate reali. Touch e landscape; preserva comportamento geografico. |
| EntityCard / EntityDetail | Verticale personaggi, panoramica luoghi, compatta fazioni/poteri; anteprima + link alla scheda vera; griglia/elenco. Relazioni grafo lazy + elenco. |
| SearchDialog | Indice sintetico su richiesta per lingua, 7 categorie, ranking e alias, no spoiler; keyboard navigation, focus restore, escape. **[Verificato M0]** Oggi ⌘K apre una combobox a dropdown (`TopNav`, `GlobalSearchDropdown`) e `src/lib/search.ts` cerca in un solo dataset; l'indice globale per lingua è nuovo (file generato al build, chunk lazy). |
| My Universe | Preferiti locali per 5 categorie, cronologia limitata, import/export JSON validato, Surprise Me; nessun account. **[Verificato M0]** Non esiste oggi uno store dei preferiti: nuovo store con `createSnapshotStore`/`useHydrated`, chiave versionata. |
| ProjectHub | What's New e Roadmap: due tab con URL veri, timeline delle release reali e Coming Soon separato dalla home. |
| Footer | Explore / Project / Community / legale / social. Partner dedicati con disclosure; nessun video o feed. |
| MobileSheet | Riusa Modal/Drawer/Tabs accessibili, focus e scroll lock; bottom sheet con chiusura esplicita, filtri applicabili, tastiera e safe-area. |

## Asset
- Nuovi artwork Hero e cover mondo originali con provenienza e licenza registrate; conservare ritratti, mappe, luoghi e scene 3D esistenti. Non copiare le immagini demo come asset finali senza verifica.
- Riutilizzare varianti responsive, WebP/AVIF quando opportuno. Verificare ogni `<img>` homepage sotto `/assets/` rispetto al budget 64 KiB, anche se lazy (script attuale). Non usare background CSS per eludere il budget. Misurare LCP e peso anche per risorse non coperte dallo script. **[Verificato M0]** `scripts/perf-budget.mjs` controlla solo l'attributo `src` dei `<img>` sotto `/assets/` nella home `en` e `it`, lazy incluse. Non copre i candidati `srcset`, `<picture>/<source>`, gli sfondi CSS, i percorsi fuori da `/assets/` né le altre lingue: queste risorse vanno misurate a parte.
- Logo Multiverse: SVG accessibile, master light/dark, wordmark, favicon e icone PWA. Watermark, profili social e asset condivisi restano invariati.

## Regole di implementazione
Estendere le primitive esistenti (FilterChip, FilterSection, Tabs, Modal, Drawer, FloatingPanel, classi .panel/.chip/.btn-*). Conservare SSR identico al primo render, preferenze browser con pattern di hydration già adottati, stringhe i18n in 6 lingue. Non riutilizzare il routing hash, il JS monolitico o i dati dimostrativi dell'HTML V15. Non creare un secondo store per stati già esistenti. Verificare ogni token sui mondi reali e ogni flusso su layout responsive prima di congelare il design system.
