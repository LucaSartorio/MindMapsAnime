# Performance Recovery Phase 2 & SEO Content Quality Recovery — report (04-05/12/2026)

Base: `main` 66f7754 (dopo le PR #383 e #384). Tre PR separate, nessun merge automatico:

| PR | Branch | Contenuto |
| --- | --- | --- |
| 1 — Performance Recovery Phase 2 | `claude/sharp-noether-b5boob` | mappa progressiva (F-10), pin senza re-render React, loghi responsive, DOM, font, budget estesi, questo report |
| 2 — SEO & Content Quality Recovery, lotto 1 ([#385](https://github.com/LucaSartorio/MindMapsAnime/pull/385)) | `claude/seo-content-recovery-batch1` | 20 entità arricchite + es/fr, About/E-E-A-T, canale di correzione, link fra abilità |
| 3 — Ecosistema Claude ([#386](https://github.com/LucaSartorio/MindMapsAnime/pull/386)) | `claude/claude-config-phase2` | lezioni in 3 skill (`/auto-config`), proposte per CLAUDE.md e rules (non applicate) |

Metodo di misura (riproducibile, nessun servizio esterno):

- **Lighthouse 12.8.2**, throttling simulato (Lantern), dietro un proxy brotli locale (`dist/` servito con semantica
  Vercel da `scripts/serve-static.ts`).
  - Baseline e "dopo" sono stati misurati in **A/B alternato**: base `main` e branch, 3 round, stessa macchina, stessa finestra temporale.
  - Si riporta la mediana; Lighthouse non è mai un gate bloccante.
- **Interazioni:** `npm run perf:interactions` (Event Timing, CPU 4×) e CDP `Performance.getMetrics`, A/B alternato, mediana.
- **Applied throttling** (CPU 4×, 1,6 Mbps/150 ms) per l'LCP reale delle mappe.
- **Nessun dato di campo** (CrUX/GSC) è disponibile in questa sessione: nessun numero di campo è riportato o stimato.

---

## A. Performance

### A.1 Le 13 segnalazioni PageSpeed

| # | Segnalazione | Causa individuata (file) | Intervento | Esito |
| --- | --- | --- | --- | --- |
| 1 | Latenza download documento (190 ms stimati) | Lato server/CDN (Vercel), non nel codice; in locale non riproducibile. Il `www → 308` è stato corretto dal proprietario | nessuno nel repository | NOT_REPRODUCIBLE (in locale; da verificare sul campo) |
| 2 | Risorse render-blocking (220 ms) | solo il CSS (`index.css`), 25,8 KB br, di cui 14 KB di `@font-face` cirillico/greco/vietnamita inutilizzati | `scripts/font-faces.mjs` → `src/styles/fonts.generated.css`: solo latin + latin-ext **con `unicode-range`**; CSS 25,8 → 11,1 KB br. Inlining del CSS critico valutato e scartato (+25 KB per HTML × 16k pagine, nuova dipendenza) | IMPROVED |
| 3 | Forced reflow | `CookieConsent`: `focus()` e `getBoundingClientRect()` sincroni subito dopo l'idratazione | focus dopo il primo paint (rAF + timeout, solo se nessun altro elemento ha il focus), altezza solo via `ResizeObserver` | FIXED (lab) |
| 4 | Albero dipendenze di rete | dataset del mondo precaricato ad alta priorità (risolto in fase 1); su /map raster a piena risoluzione come risorsa LCP | preload `imagesrcset` delle anteprime su /map; nuovo chunk `images-*.js` 2,4 KB già nel modulepreload | IMPROVED |
| 5 | Ottimizzazione immagini (111 KiB) | loghi 931×320 mostrati a ~85 px; raster mappe 738 KB–1,1 MB | varianti 320/480/640w (`scripts/logo-variants.py`), `srcset`/`sizes`; anteprime progressive delle mappe. Home: −52 % byte immagine desktop, −26 % mobile (DPR 1,75); a DPR ≥ 2,6 il browser sceglie gli originali (corretto) | IMPROVED |
| 6 | Variazioni del layout | loghi senza dimensioni intrinseche | `width`/`height` generati (`npm run logos:sizes`); CLS mediano invariato ≈ 0 | FIXED |
| 7 | Dimensioni DOM | 4 nodi `<linearGradient>` inutilizzati per ogni segnaposto SVG | `EntityImage` emette solo il gradiente usato: `/en/one-piece/characters` 15.802 → 14.106 elementi (−10,7 %). Paginazione degli indici **non** introdotta (vincolo SEO: serve analisi e review dedicata) | IMPROVED |
| 8 | Suddivisione LCP | /map: il "resource load delay/duration" era il raster completo | anteprime responsive e preload con `imagesrcset`: vedi A.2 | FIXED su /map (pagine di contenuto: LCP = testo, dipende da FCP) |
| 9 | Immagini senza width/height | loghi home | come #6 | FIXED |
| 10 | CSS inutilizzato (23 KiB) | `@font-face` di subset non usati + utility per pagine diverse (Tailwind, un solo foglio) | subset font rimossi (−14 KB br); il resto è CSS di altre rotte nello stesso file: split per rotta non giustificato (più richieste, rischio FOUC) | IMPROVED / residuo ACCEPTED |
| 11 | JavaScript inutilizzato (49 KiB) | `ReportModal` nel bundle principale; resto = codice di rotta/condiviso eseguito solo su interazione | `ReportModal` lazy, montato solo all'apertura (con retry se il chunk manca); entry −0,8 KB br. Ulteriori split rimandati: guadagno < rischio di waterfall | IMPROVED (marginale) / residuo ACCEPTED |
| 12 | Long task (3) | idratazione home (~100-150 ms a CPU 4×); su /map re-render di ogni pin a ogni passo di zoom | pin contro-scalati via wrapper registrati (`mapZoomScale.ts`), nessun render React per pin; idratazione home invariata entro il rumore | IMPROVED (mappa) / ACCEPTED (idratazione) |
| 13 | Source map mancanti | `sourcemap: false` per scelta | **non** pubblicate solo per togliere l'avviso (vincolo del brief) | ACCEPTED |

I risparmi stimati da Lighthouse non sono stati sommati: ogni riga riporta solo la misura propria.

### A.2 Mappe (F-10 e zoom) — `map-engineer`, `/optimize-map`

Soluzione scelta: **caricamento progressivo**, non tile. Le anteprime 480/800/1280w esistevano già. Lo stesso
`srcset`/`sizes` è usato in tre punti, quindi il browser fa una sola richiesta:
- nel preload pre-renderizzato;
- nell'anteprima statica;
- nell'`<img>` di React Flow.

Il raster completo arriva dopo `decode()` quando:
- lo zoom richiede più pixel dell'anteprima caricata (anche zoom programmatici da ricerca/pannelli);
- oppure al primo gesto sulla mappa.

Un sistema a tile non è giustificato: la stessa misura che i tile darebbero (pochi KB nel primo paint) si ottiene
senza cambiare coordinate, marker, clustering o deep link.

| Misura (applied throttling, mediana di 3) | prima | dopo |
| --- | --- | --- |
| LCP `/en/one-piece/map` (proxy brotli) | 8.224 ms | 2.092 ms |
| LCP `/en/black-clover/map` (proxy brotli) | 8.944 ms | 3.600 ms |
| Immagine LCP One Piece / Black Clover | 738 KB / 1.070 KB | 39 KB / 152 KB (800w) |

Zoom e click sui pin, CPU 4×, mediane A/B alternate:

| Misura | prima | dopo |
| --- | --- | --- |
| click su pin: script | 551 ms | 342 ms |
| click su pin: task totale | 1.004 ms | 876 ms |
| click su pin: long task dopo l'input | 331 ms | 122 ms |
| click su pin: scheda visibile | 176 ms | 163 ms |

- Nella prima versione l'approccio con variabile CSS sul contenitore (proposto nel brief) è stato **misurato e
  scartato**: +100 ms di ricalcolo stile per click (invalidava tutto il sottoalbero, SVG dei confini incluso), nessun guadagno netto.
- Compatibilità:
  - Naruto (PNG senza anteprime) e i mondi SVG restano su `<img>` singola;
  - coordinate, cluster, deep link, mobile e a11y sono invariati (smoke: 4 scenari mappa, UX-02 a 5 larghezze, focus mode);
  - le mappe di sotto-livello non sono toccate.
- Rischi residui:
  - desktop DPR ≥ 2 scarica anteprima + raster (nessun guadagno LCP lì);
  - il primo tocco sulla mappa scarica il raster completo a bassa priorità;
  - Jujutsu Kaisen precarica un raster da 384 KB senza anteprime → backlog.

### A.3 Lighthouse prima/dopo (mobile, mediana, A/B alternato)

_Tabella in A.3.1 (compilata dalla misura A/B finale)._

### A.4 Controlli permanenti aggiunti (`npm run perf:budget`, bloccante dentro `build`)

- **Elementi HTML per pagina** ≤ 15.500. Massimo oggi 14.102 (`/en/one-piece/characters`).
- **/map**: un mondo con anteprime deve precaricarle (`imagesrcset`, candidato più piccolo ≤ 170 KB). Fallisce anche:
  - un raster > 400 KB senza anteprime;
  - un preload che punta a un file mancante.
- **CSS render-blocking**: budget 28 → 13 KB (11,1 KB misurati).
- **Generatori con `--check`:** `logos:sizes`, `scripts/logo-variants.py`, `scripts/font-faces.mjs`. Non sono ancora
  nella build: la proposta per il proprietario è aggiungere il controllo TS/Node a `build` (Python non è garantito in CI).

### A.5 Verifiche eseguite (PR 1)

| Controllo | Risultato |
| --- | --- |
| `npx tsc -b` | ✅ |
| `npm run smoke` (build completa + browser), sullo stato finale | ✅ 102 controlli, `seo:check` OK (14.348 indicizzabili = baseline), `perf:budget` OK |
| `npm run audit:a11y` | ✅ 44/44 scenari, 0 violazioni |
| `npm run audit:contrast` | ✅ 77/77 scenari, 0 insufficienti |
| `npm run perf:interactions` (A/B) | nessuna regressione; pin-open e nav-related migliori, il resto entro il rumore |
| `/code-review` (medium) | 3 important + 6 nit → corretti i 3 important e 4 nit (raster: fallback sull'anteprima, soglia sull'anteprima caricata, abort del download; modale lazy con retry; focus; NaN nel budget; `sizes` arrotondato) |
| `security-devops` (package.json, scripts) | ok; `test:ci-scope` 9/9 |
| `test:3d` | non eseguito: nessun file di `src/features/explorer3d/` modificato; lo smoke verifica 0 byte 3D prima del click |
| `npm run lint` | non configurato, non eseguito |

---

## B. SEO & qualità dei contenuti

### B.1 Cause del calo: verifica

Nessuna attribuzione automatica a penalizzazioni, performance o uso dell'AI.

Verificato sul build attuale:
- non c'è duplicazione di massa (0 duplicati esatti, 14 pagine con testo quasi identico);
- hreflang reciproco (campione 1/12: 0 errori);
- canonical = URL su tutte le indicizzabili;
- 53 avvisi `seo:check`, tutti "title > 110 caratteri" in it/es/fr.

Ipotesi che richiedono GSC:
- la cannibalizzazione delle 69 coppie di H1 omonimi;
- l'effetto dei 7.174 URL es/fr tradotti automaticamente;
- il peso delle 722 pagine sottili.

### B.2 Classificazione A–E (pagine entità /en, deterministica)

Regole:
- **A** = testo proprio ≥ 120 caratteri senza difetti.
- **B** = testo ≥ 120 ma templato/quasi duplicato, oppure < 180 con ≥ 8 relazioni, oppure ≤ 2 relazioni e < 220.
- **C** = testo < 120.
- **E** = testo < 80 e ≤ 4 relazioni.
- **D** = percorso derivato canonicalizzato.
- **noindex** = pagina sottile già esclusa.

| Mondo | A | B | C | D | E | noindex |
| --- | --- | --- | --- | --- | --- | --- |
| attack-on-titan | 165 | 70 | 17 | 19 | 0 | 0 |
| black-clover | 142 | 102 | 139 | 12 | 0 | 11 |
| bleach | 330 | 47 | 15 | 18 | 1 | 0 |
| dragon-ball | 286 | 111 | 52 | 6 | 3 | 33 |
| fullmetal-alchemist | 104 | 10 | 7 | 6 | 0 | 13 |
| hunter-x-hunter | 156 | 23 | 113 | 4 | 0 | 88 |
| jujutsu-kaisen | 162 | 59 | 9 | 12 | 0 | 6 |
| naruto | 236 | 64 | 236 | 4 | 27 | 110 |
| one-piece | 612 | 90 | 99 | 24 | 4 | 218 |
| **Totale** | **2.193** | **576** | **687** | **105** | **35** | **479** |

Le 35 E restano tutte presenti e indicizzabili. **Nessun noindex o rimozione applicati**: prima va tentato
l'arricchimento. La decisione sui 2 personaggi di sfondo One Piece e sui percorsi Naruto scritti a mano spetta al proprietario.

### B.3 Lotto 1 (arricchito, PR 2) e gruppo di controllo (non toccato)

| # | Lotto 1 | Controllo abbinato |
| --- | --- | --- |
| 1 | /en/naruto/locations/hokage-monument | /en/naruto/locations/raikage-office |
| 2 | /en/naruto/characters/sakura-haruno | /en/naruto/characters/madara-uchiha |
| 3 | /en/naruto/locations/fourth-war-battlefield | /en/naruto/locations/amegakure |
| 4 | /en/naruto/characters/obito-uchiha | /en/naruto/characters/orochimaru |
| 5 | /en/dragon-ball/characters/gohan | /en/dragon-ball/characters/krillin |
| 6 | /en/dragon-ball/characters/frieza | /en/dragon-ball/characters/trunks |
| 7 | /en/hunter-x-hunter/locations/east-gorteau-palace | /en/hunter-x-hunter/locations/heavens-arena |
| 8 | /en/black-clover/characters/mimosa-vermillion | /en/black-clover/characters/fana-the-hateful |
| 9 | /en/black-clover/characters/charlotte-roselei | /en/black-clover/characters/megicula |
| 10 | /en/hunter-x-hunter/locations/greed-island | /en/hunter-x-hunter/locations/kukuroo-mountain-zoldyck-estate |
| 11 | /en/black-clover/locations/magic-knights-headquarters | /en/black-clover/locations/grand-magic-zone |
| 12 | /en/hunter-x-hunter/characters/silva-zoldyck | /en/hunter-x-hunter/characters/menthuthuyoupi |
| 13 | /en/hunter-x-hunter/factions/kakin-royal-family | /en/hunter-x-hunter/factions/chimera-ants |
| 14 | /en/black-clover/factions/spirit-guardians | /en/black-clover/factions/the-ryuzen-seven |
| 15 | /en/naruto/factions/uchiha-clan | /en/naruto/factions/senju-clan |
| 16 | /en/black-clover/abilities/salamanders-breath | /en/black-clover/abilities/spirit-dive |
| 17 | /en/hunter-x-hunter/abilities/ren | /en/hunter-x-hunter/abilities/hatsu |
| 18 | /en/bleach/abilities/dirty-boots | /en/bleach/abilities/the-iron |
| 19 | /en/dragon-ball/abilities/kamehameha | /en/dragon-ball/abilities/fusion-dance |
| 20 | /en/one-piece/abilities/stitch-stitch-fruit | /en/one-piece/abilities/barrier-barrier-fruit |

**Testi.**
- Ogni testo è originale `{ it, en }` + overlay es/fr; il gruppo resta al 100 % es/fr.
- Tutti i testi sono collegati a luoghi, archi e personaggi già nel dataset; l'incertezza è marcata `needs_verification`.

**Revisione editoriale.**
- Rimossi:
  - meta-commenti ("nel dataset…");
  - riferimenti a capitoli approssimativi.
- Corretti 5 errori fattuali:
  - origine della Kamehameha;
  - Freezer e Nail;
  - morte di Obito;
  - Silva;
  - Sakura/Kaguya.

**Contaminazione lieve:** il lotto linka alcuni controlli (annotata).

**Abilità** (il template più debole, mediana 2 link in ingresso): ogni pagina abilità elenca fino a 8 altre abilità
degli stessi utilizzatori (dal grafo, ordine deterministico). Le 757 pagine ricevono nuovi `<a href>`.

### B.4 Valore distintivo, E-E-A-T e correzioni

**Valore distintivo** di AniMapVerse: mappe interattive collegate a luoghi, eventi, archi e personaggi; nessuna wiki
offre quel grafo navigabile.

**About** riscritto:
- metodo (fonti, `canonStatus`, `needs_verification`);
- chi cura il progetto (`SITE.author`, nessuna qualifica inventata);
- diritti;
- sezione `#corrections`.

Rimossi l'"architettura" da sviluppatore e la frase "initial seeds, to verify before publication".

**Canale di correzione:** ogni pagina entità linka `/<lang>/about#corrections` (link reale nell'HTML statico). La
segnalazione inviata da About registra la pagina di provenienza. Il testo dichiara che passa via Web3Forms.

### B.5 SEO tecnico e multilingue

- **www → 308:** corretto dal proprietario.
- **Nessuna modifica** a URL, slug, canonical, noindex, redirect, sitemap o dati strutturati.
- **Title lunghi (53 it/es/fr):** proposta di accorciare i suffissi di template in `src/seo/strings.ts`. È una
  modifica globale, va fatta in una PR dedicata con baseline.
- **es/fr:** 7.174 URL indicizzabili tradotti automaticamente con glossari. Le strade possibili:
  - mantenere;
  - ridurre ai gruppi rivisti;
  - attendere.

  È una **decisione del proprietario** basata sul segmento per lingua in GSC. Nessuna azione automatica.

### B.6 Autorità esterna (strategia, nessun contatto eseguito)

**Canali propri esistenti:** Instagram, YouTube, Discord, X, e la pipeline social (non toccata).

**Idee, da approvare:**
- Pagine-mappa di riferimento citabili (le mappe sono il contenuto unico).
- Condivisione nelle community di fan **solo dove le regole lo consentono, fatta dal proprietario**.
- Collaborazioni con creator per le mappe.

Nessun backlink acquistato, nessuna PBN, nessun contatto autonomo.

---

## C. Ecosistema Claude (PR 3)

**Skill aggiornate** (`/auto-config optimize`):
- `enrich-anime-world`: controllo editoriale, overlay es/fr nella stessa PR, catalogo social con soli timestamp → ripristino;
- `seo-opportunities`: metodo A–E con soglie, gruppo di controllo, mai promettere traffico;
- `optimize-performance`: A/B alternato, conteggio DOM, classificazione a 5 stati, niente source map per Lighthouse.

**Controlli:** `claude:validate` 541/541; `claude:bench` senza flag. Reviewer: block → fix → approve.

**Proposte (file protetti, non applicate):** `docs/claude-config/2026-12-phase2-proposals.md`
- riga della matrice in CLAUDE.md (+1,1 % del contesto di avvio);
- `data-integrity.md` (igiene editoriale);
- `frontend.md` (transizioni);
- `maps.md` e il testo di `optimize-map`, dopo il merge di questa PR.

---

## D. Export Search Console da fornire (nessun dato GSC inventato)

1. Proprietà usata (dominio o prefisso) e data del cambio www → 308.
2. Prestazioni → Web, **Confronta** 28/09–25/10 vs 26/10–22/11, più 23/11–oggi. Esportare query, pagine, paesi,
   dispositivi, aspetto e date (16 mesi).
3. API/BigQuery query × pagina, poi `npm run seo:gsc -- <cartella> --split 2026-10-26`.
4. Indicizzazione → Pagine: esempi di
   - "Rilevata/Scansionata, non indicizzata";
   - noindex;
   - Soft 404 / 404;
   - "Canonical diversa scelta da Google".
5. Statistiche di scansione 01/10–oggi; sitemap: inviati vs indicizzati per lingua.
6. CWV di campo (mobile) per tipo di URL.
7. **Prima del deploy della PR 2:** registrare impressioni, clic e posizione delle 40 URL di B.3 (baseline lotto/controllo).

---

## E. Backlog (non fatto in questa fase, con motivo)

**Dati da verificare, non corretti** (servono le fonti; competenza di `anime-data-curator`):
- naruto:
  - `ev-sasuke-defection`: capitoli 172-175 → ~176-180;
  - `ev-ten-tails-revived`: ~609-610;
  - nome di `loc-akatsuki-rivers`.
- dragonball:
  - `evt-dbz-gohan-defeats-cell`: 416-420 vs 414;
  - trigger SSJ2 in `evt-dbz-gohan-vs-cell-juniors`.
- hxh:
  - `ev-hxh-zeno-dragon-dive`;
  - intervalli di episodi "selection broadcast" e cheetu-vs-morel;
  - netero-vs-meruem e rose-poison ancorati al palazzo.
- Black Clover:
  - `arcIds` del QG dei Cavalieri Magici;
  - nota sulla maledizione di Charlotte.

**Contenuti:**
- lotti successivi C → A (140 sottili con ≥ 15 relazioni), da ~20-100 al mese, ognuno con il proprio controllo;
- differenziare le 14 pagine templato;
- decidere le 35 E dopo il tentativo.

**Performance:**
- anteprime per Jujutsu Kaisen (384 KB) e Bleach (261 KB);
- anteprima BC più leggera (152 KB a 800w);
- controlli `--check` dei generatori nella build;
- preload del chunk del modale al passaggio del mouse;
- paginazione degli indici molto grandi (One Piece 14k elementi), solo con analisi SEO dedicata.

**SEO:** suffissi dei title, strategia es/fr, cannibalizzazione delle 69 coppie (dopo GSC).

---

## F. Monitoraggio

| Quando | Cosa | Dove |
| --- | --- | --- |
| 24 h dopo ogni deploy | 404/5xx, errori JS, Speed Insights (LCP/INP per rotta, mobile), pagine /map | Vercel |
| 7 giorni | indicizzazione delle 20 pagine del lotto (Controllo URL), copertura sitemap per lingua, CWV laboratorio vs campo | GSC, Vercel |
| 14 giorni | prima lettura lotto vs controllo (solo tendenza, campioni piccoli) | `seo:gsc` |
| 28 giorni | confronto lotto/controllo su impressioni, clic, posizione e stato di indicizzazione; CWV di campo (CrUX a 28 gg) | GSC, PageSpeed (campo) |
| 60 giorni | decisione sul lotto 2 (scelto su impressioni reali); strategia es/fr col segmento per lingua | GSC |
| 90 giorni | bilancio: recupero o no, per gruppo; aggiornare questo report | GSC, report |

---

## Stato per area

| Area | Stato | Note |
| --- | --- | --- |
| A — Performance | _vedi chiusura_ | |
| B — SEO & contenuti | PASS (PR #385) | effetto sul traffico non dimostrabile senza GSC: misura a 28/60/90 gg |
| C — Ecosistema Claude | PASS (PR #386) | proposte su file protetti in attesa del proprietario |
