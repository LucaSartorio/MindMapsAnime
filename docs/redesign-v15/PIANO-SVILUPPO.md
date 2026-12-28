# AniMapVerse 2.0 — Piano operativo

Rischio T3. Design V15 approvato; sviluppo reale e rilascio ancora da autorizzare secondo i gate. Source of truth: main aggiornato per architettura/dati/invarianti, SPECIFICHE-V15-APPROVATE.md per le decisioni UX, HTML V15 per la resa visiva. Il design system è candidato da verificare. Classificare eventuali conflitti e non risolverli alterando silenziosamente i requisiti.

## Audit documentale effettuato (13 dicembre 2026)

Lettura in sola lettura tramite GitHub di CLAUDE.md, package.json, scripts/perf-budget.mjs, docs/CLAUDE_DEVELOPMENT_SYSTEM.md (estratto), docs/claude-config/2026-11-29-ecosystem-audit.md (estratto), .claude/skills/auto-config/SKILL.md e references/policy.md, configuration-manager/reviewer, frontend-specialist, qa-performance-engineer, rules/frontend.md e social-safety.md (estratti). L'inventario documentato è 11 agenti, 10 skill, 11 regole nel report storico; non è un conteggio verificato sull'intero albero corrente. CLAUDE.md dichiara che lint non è configurato, package.json contiene `lint: eslint .`: incongruenza da controllare senza dichiarare il comando funzionante. Nessuna build, benchmark, test o scrittura Git è stata eseguita da ChatGPT in questa fase. Verificare inventario e SHA locale prima di agire.

### Verifica M0 sul repository (13 dicembre 2026, base `0b4a53e`, state-fingerprint `2f5ca2e584981dca9e27`)

Sostituisce gli inventari storici citati sopra.
- **Configurazione Claude Code** (verificata da `npm run claude:validate`, 541/541 test): 11 agenti, 10 skill, 11 regole.
- **Hook:** 2 `PreToolUse`, `bash-policy` e `config-path-guard`, entrambi con `onFailure: block`.
- **Lint:** `package.json` contiene `"lint": "eslint ."`, ma ESLint non è nelle dipendenze e non esiste una
  configurazione. `.claude/rules/testing.md` vieta di aggiungerlo. Va trattato come script morto e mai riportato
  come controllo; la rimozione è una modifica a `package.json`, da approvare separatamente. *Aggiornamento:* rimosso
  con approvazione dell'owner (commit `ea31e67`, 13 dicembre 2026).

**Esito M0 (approvato dall'owner il 13 dicembre 2026).**
- Nessun nuovo agente.
- Una sola nuova componente: la skill manuale `/redesign-animapverse` (`disable-model-invocation: true`), router
  delle milestone di questo piano.
- La QA visiva resta a `qa-performance-engineer`.
- Le estensioni di `frontend-specialist` (token semantici, temi, accenti accessibili) e `qa-performance-engineer`
  (regressione visiva, due temi, matrice responsive, confronto con M1) sono state fatte nella preparazione di M2.

## Vincoli dell'owner per le milestone (registrati al gate M0)

- Nessun aumento dei budget di performance senza approvazione dell'owner.
- Accenti grafici accessibili in entrambi i temi, senza modificare i dataset.
- Tutte e sei le lingue preservate.
- URL esistenti, slug, canonical, hreflang e indicizzazione preservati.
- Nessun nuovo video social incorporato nel sito. `YouTubeEmbed`, già presente negli eventi narrativi, resta per ora.
- Nessuna modifica alle automazioni social, al Social Engine o al backlog.
- Nessun dato dimostrativo del prototipo nei dataset reali. Nessun metadato mancante inventato.
- La rotazione giornaliera della Hero va verificata senza dipendere dalle automazioni social e senza regressioni LCP.
- Nessun nuovo backend.
- Nessuna modifica al sito in produzione.
- Le modifiche protette a `.claude/rules/frontend.md`, `package.json`, `CLAUDE.md`, `.claude/settings.json` e
  `vercel.json` si propongono e si approvano separatamente, quando servono.
- Nessuna risorsa spostata artificialmente fuori dalla copertura dei controlli (`perf:budget`, `seo:check`,
  `audit:*`) per rientrare nei limiti.
- I problemi interni a mappe e marker vanno in M6. Dataset e contenuti non si modificano per correggere il layout.

## M0 — Preparazione configurazione (gate dell'owner prima di M1)

- Sessione principale come orchestratore, skill-first, profondità delega 1. Non creare un agente orchestratore separato.
- Riutilizzare frontend-specialist (Sonnet medium), map-engineer e seo-growth-engineer (Sonnet high), qa-performance-engineer (Sonnet high), social-engine-specialist (Sonnet medium, verifica solo), 3d-world-engineer (Sonnet high, verifica mirata), security-devops (read-only), configuration-manager/reviewer, anime-data-curator solo per audit metadati senza edit ai dataset, lightweight-research per inventari utili.
- Proporre **una skill manuale `/redesign-animapverse`** per coordinare milestone e caricare i documenti su richiesta. Verificare sintassi e campo di invocazione manuale nella docs cache; se richiede un campo protetto, proposta esatta all'owner. Niente preload di skill in agenti, Agent tool negli specialisti, MCP aggiuntivi o override globali dei modelli. Nessun audit automatico a ogni sessione.
- Design system, visual-review, asset optimization, regression: inizialmente riferimenti della skill, non quattro skill separate; riuso di `/optimize-performance`, `/optimize-map`, `/code-review`, `/security-review` dove pertinenti. Un UI/UX architect separato è opzionale: Plan/Explore + frontend + orchestratore coprono il design; un visual-ux-reviewer distinto può servire per review indipendente se il QA attuale non copre il confronto visivo. Non creare entrambi a priori. Read-only effettivo richiede verifica della guardia e approvazione owner su chiavi protette, non soltanto dichiarazione nel prompt.
- Rispettare policy §3: una nuova componente per ciclo, benefit concreto, almeno 5 trigger positivi e 5 negativi per nuova skill, ≤~200 caratteri descrizione, ≤~6k corpo, riferimenti on demand. Manager→gate→reviewer→fingerprint→commit, max 1 fix + 1 re-review. Posture, hook, rules, CLAUDE.md, settings, CI e validator solo con approvazione esplicita specifica. Non aggirare guardie. Nessun merge, push main, deploy.
- In modalità audit/proposta non editare. Dopo approvazione owner separata del diff, usare `/auto-config create ...` per la singola componente giustificata. Nuove proposte ulteriori in cicli separati. Prevedere PR solo su richiesta dell'owner.

## M1 — Baseline riproducibile

**[Verificato M0] Branch e comandi.**
- Branch: `feat/animapverse-2.0` quando i vincoli della sessione Cloud lo consentono; altrimenti il branch assegnato
  alla sessione. Mai aggirare le restrizioni di push.
- Comandi reali in ordine:
  1. `npm ci`
  2. `node scripts/state-fingerprint.mjs`
  3. `npm run smoke` (comprende la build)
  4. `node scripts/perf-budget.mjs --report`
  5. `npm run preview:static`, poi `BASE=http://localhost:4173 npm run audit:a11y` e `npm run audit:contrast`
     (`CONTRAST_JSON` per il dettaglio)
  6. `npm run perf:interactions` (A/B, mai un gate) e Lighthouse in mediana di 3 tramite `/optimize-performance`
  7. `npm run data:coverage -- --json`
  8. confronto, senza aggiornarlo, con `scripts/seo-baseline.json`
  9. `npm run social:validate`, più i soli dry-run ammessi da `.claude/rules/social-safety.md`
- Viewport: lo smoke copre 320/390/412/768/1366, più le larghezze dell'header. Le larghezze 430, 1440 e 3440, il
  landscape e il tema chiaro usano gli helper di `docs/redesign-v15/baseline/helpers/` (non script npm).
- Hash e artefatti pesanti restano fuori dal repository; nel repository va solo un report sintetico.

Checkout pulito su branch `feat/animapverse-2.0`, base aggiornata da origin/main, SHA registrato. Isolare i propri cambi, non toccare branch o file delle automazioni. Salvare inventario rotte/locali e URL, canonical/hreflang, sitemap, conteggi entità/ID e riferimenti, hash dataset/asset/contratti social, screenshot rappresentativi (temi, desktop, mobile portrait/landscape, 320/390/430/768/1440/3440), build time, report bundle, performance lab e audit a11y/contrast. Non salvare segreti, artefatti pesanti o dati personali nel repo. Un `npm run smoke` include build, perciò non ripetere build prima. Usare fingerprint per evidenze valide. Eseguire `social:validate` e dry-run rappresentativi solo con procedure esistenti e scope approvato. Nessuna pubblicazione o stato produzione.

### Esito M1 (13 dicembre 2026, approvato dall'owner)

- Report `docs/redesign-v15/baseline/2026-12-13-M1-baseline.md` e manifest `2026-12-13-m1-baseline.json` (commit
  `880f1e7`, base `0b4a53e`). Sono il riferimento storico: non si sovrascrivono; ogni nuova misura va in file datati.
- Nessun controllo fallito: smoke, `perf:budget`, `seo:check` (17.267 pagine, 15.896 indicizzabili; 17.254 prerenderizzate), a11y 44/44,
  contrasto 77/77, `validate:data` 0/0, `social:validate`, `test:3d` 48/48. Valori di performance in "Gate tecnici".
- Anomalie preesistenti assegnate a M2: doppio scroll della home in landscape, footer sopra la Hero a 320×640, titoli
  lunghi a 390 px, banner cookie sopra la mappa a 1440 px. Mappa su mobile ed etichette sovrapposte: M6.

### Helper della baseline (approvati dall'owner, 13 dicembre 2026)

- Gli helper di M1 sono versionati in `docs/redesign-v15/baseline/helpers/` (solo codice, nessuno script npm, nessuna
  dipendenza nuova; README con ambiente, versioni e procedura). Gli output restano fuori dal repository.
- `shots-scroll.cjs` sostituisce le catture "espanse" di M1: scorre davvero il contenitore interno, così le sezioni
  `.cv-auto` sono dipinte. Le evidenze visive M1 sono un archivio scaricabile separato, non nel repository.

## Decisioni approvate per M2 (13 dicembre 2026)

- **Design system.** CSS Custom Properties con token semantici condivisi da Tailwind; migrazione progressiva, mai due
  sistemi permanenti. Temi chiaro, scuro e automatico; preferenza salvata localmente; nessun flash e nessun mismatch
  di hydration. Font esistenti riutilizzati.
- **Accenti.** Varianti accessibili calcolate al build da `AnimeWorld.theme`, senza modificare i dataset. Colori
  originali solo decorativi; testo, controlli e link usano i token generati. Contrasto verificato su superfici reali,
  anche negli stati hover, active, focus e disabled, in entrambi i temi.
- **Performance.** Riferimento M1 (home 170,6 KiB, mondo 220, mappa 508,1, CSS 11,4); budget invariati; sostituzione
  e riuso prima dell'aggiunta; lazy per tutto ciò che non serve al primo render; nessuno spostamento artificiale fuori
  dai controlli. Obiettivo: non peggiorare M1, migliorarlo dove possibile.

## Piano dettagliato M2 (da avviare con `/redesign-animapverse M2` dopo l'approvazione dei diff protetti)

**Prerequisiti dell'owner.** Diff protetti proposti nella preparazione di M2 e approvati dall'owner il 13 dicembre 2026:
- **A** (applicato, commit `61334c5`) `.claude/rules/frontend.md`: token semantici al posto di "additive only", tema, header V15, navigazione mobile
  e safe area, contrasto in entrambi i temi (scala `ink-*` solo per il codice non ancora migrato), `index.html` tra i
  percorsi della regola.
- **B** (approvato, da applicare solo dentro M2) `index.html` + `vercel.json`: script inline unico consenso + tema e
  sostituzione dell'hash in `script-src` con `sha256-HcTNuZVmYSgQkmUrsWeIhJj9BMv71JDz7hOa37xbVL0=` (review
  `security-devops`: approvata, CSP non indebolita). I due file cambiano sempre nello stesso commit. Se lo script
  definitivo differisce da quello revisionato, nuovo diff e nuovo hash all'owner prima di applicarlo. Verifica finale
  di `security-devops`. Approvata anche l'estensione mirata di `scripts/test-seo.ts`, senza indebolire i controlli.
- **C** (applicato, commit `ea31e67`) rimozione dello script `lint` da `package.json` (+ `CLAUDE.md` e `README.md`).
- **Testi di privacy e cookie policy** nelle sei lingue: da preparare in M2 e approvare dall'owner prima di applicarli.
- **Possibili diff protetti da decidere all'inizio di M2**, non a metà: lo script npm del generatore di accenti e del
  suo test (`package.json`); l'aggiunta del file di token generato all'elenco "Generated files" di `CLAUDE.md` e al
  deny di `.claude/settings.json`. Preferenza dell'owner: integrare il generatore in uno script di build già
  esistente; ogni altra modifica protetta si presenta prima come diff esatto.

Prima di iniziare: `git fetch origin main`, confronto con `0b4a53e` separando i commit del sito da quelli delle
automazioni social, nuovo `state-fingerprint`.

**Sequenza** (edit serializzati, `frontend-specialist`; review `qa-performance-engineer` e `seo-growth-engineer`):
1. **Token.** Variabili CSS semantiche in `src/styles/globals.css` (`:root` = scuro, `[data-theme=light]`) e mappatura in
   `tailwind.config.js`. Le palette `ink`/`chakra`/`ember` restano finché i componenti migrano, poi si rimuove l'alias
   rimasto senza utilizzi. Misurare il CSS a ogni passo (margine 1,6 KiB): i token sostituiscono classi, non si sommano.
2. **Tema prima del paint.** Script inline unico (consenso + tema) in `index.html` e hash in `vercel.json` (diff B).
   `data-theme` sempre impostato prima del primo paint; `color-scheme` coerente; nessuna lettura di `localStorage` nel
   render React. Commento accanto allo script: ogni byte cambiato richiede il nuovo hash nello stesso commit. Estendere
   il test dello script in `scripts/test-seo.ts` (oggi copre solo il consenso) con `window.matchMedia` e la chiave del
   tema: light, dark, `system`, valore non valido, chiave assente, `getItem` che lancia.
3. **Selettore tema** (chiaro/scuro/automatico). Store o snapshot esistente, montato solo dopo l'hydration
   (`useHydrated`), etichette i18n nelle sei lingue, chiave `animeInteractiveMaps.theme`, nessun nuovo store per stati
   già esistenti. La chiave si scrive solo quando l'utente sceglie chiaro o scuro (automatico = chiave rimossa), senza
   identificativi: è una preferenza funzionale come la lingua, senza consenso.
4. **Accenti al build.** Funzione pura (contrasto WCAG) e script di generazione che scrive un modulo di token per
   mondo e tema da `AnimeWorld.theme`; nessuna modifica a `worlds.ts`; test `node:assert` sui casi limite. Il file
   generato non si modifica a mano.
5. **Header e footer V15** secondo il nuovo `frontend.md`: header sticky, lingua raggiungibile anche su mobile,
   selettore tema, ricerca solo come punto d'ingresso (la ricerca globale arriva lazy in M7). Footer con le informative
   esistenti.
6. **Navigazione mobile.** Barra inferiore V15 solo dove non c'è `ToolRail`, nascosta sulle rotte mappa; nessuna
   sovrapposizione con il banner cookie (già spostato sopra la barra della mappa).
7. **Problemi preesistenti** (layout e CSS, senza toccare dataset o testi):
   - doppio scroll della home in landscape (documento alto 627 px fuori dall'AppShell `h-dvh`): un solo contenitore
     di scroll;
   - footer sopra la Hero a 320×640 (documento alto 706 px): stessa causa da verificare, altezze minime solo `dvh`;
   - safe area: oggi `env(safe-area-inset-*)` vale 0 su iOS perché il meta viewport non ha `viewport-fit=cover`;
     aggiungerlo insieme ai padding sulle barre fisse (header, barra inferiore, banner cookie);
   - titoli lunghi nelle sei lingue: `text-wrap: balance`, `hyphens`/`overflow-wrap`, nessun troncamento delle
     etichette (regola header), verifica a 320 e 390 px in tutte le lingue;
   - header e controlli della mappa: nessuna sovrapposizione tra header sticky, `ToolRail`, pannelli e banner cookie.
     I problemi interni di mappe e marker restano a M6.
8. **Privacy e cookie policy.** Aggiungere il tema alle preferenze salvate localmente nelle sei lingue (oggi sono citate
   solo lingua e scelte cookie): elenco delle preferenze locali, finalità "memorizzazione delle preferenze" e elenco
   della cookie policy (`src/i18n/resources/*.ts`). È testo legale: bozza per l'approvazione dell'owner prima del merge.

**Gate M2** (una volta per fingerprint, dal più economico): `npx tsc -b` → `npm run validate:i18n` → `npm run smoke` →
`node scripts/perf-budget.mjs --report` (delta rispetto a M1, nessun budget alzato) → `npm run preview:static` +
`npm run audit:a11y` + `npm run audit:contrast` in entrambi i temi e con gli accenti di tutti i mondi disponibili →
QA visiva (`references/visual-qa.md`, matrice nei due temi più automatico, home e titoli lunghi nelle sei lingue) →
controllo CSP: nessuna violazione in console con l'hash nuovo, `seo:check` verde. Lighthouse mediana di 3 solo
sulle pagine M1, confrontata con M1.

**Fuori da M2:** multiverso (M4), ricerca globale e preferiti (M7), interni delle mappe (M6), nuove pagine (M8).

### Esito M2 (14 dicembre 2026, chiusura approvata dall'owner salvo revisione della Preview)

Branch `claude/elegant-hypatia-4rlcaw` (nessuna PR, nessun merge, `main` intatto). Dettagli delle misure:
`docs/performance/2026-12-13-m2-margin-recovery.md`; testi e diff approvati: `M2-APPROVAZIONI-PENDENTI.md`.

- **Performance** (budget invariati), M1 → finale: JS critico home 170,6 → 164,8 KiB, mondo 220,0 → 214,2, mappa
  508,1 → 502,4; CSS 11,4 → 12,1 (aumento accettato dall'owner: blocchi di variabili del tema chiaro). Le stringhe UI
  sono un chunk per lingua con preload a priorità normale (contato nel JS critico). Compromesso accettato: in Chromium
  reale (CPU 4×, 1,6 Mbps) LCP +68 ms mappa e +76 ms mondo, −24 ms home rispetto a M2 iniziale. Lighthouse `/map`
  mobile (mediana 6020 ms contro 5320 di M2, run molto dispersi) resta **non conclusivo**: la decisione si basa sull'A/B
  in Chromium reale. Nessun altro ciclo di ottimizzazione in M2.
- **Accessibilità**: controllo `ux02-footer-obscured` sulla parte visibile dei link (clipping incluso), scenari footer
  (fine scroll, Tab); `audit:contrast` distingue coperti / parziali / sotto velo / insufficienti / da verificare
  (questi ultimi bloccanti). Correzione reale: copertina di `WorldCard` nel tema chiaro (2,84:1). Audit su
  `dbc0f89` (stessa interfaccia dello stato finale; le modifiche successive riguardano solo il caricamento): a11y 48/48 e
  contrasto 77/77 in entrambi i temi, 0 violazioni, 0 insufficienti, 0 da verificare. `test:audits` 29/29.
- **Caricamento lingue robusto**: mai chiavi al posto dei testi. Se al boot mancano le stringhe o il chunk/dataset
  della rotta, resta l'HTML pre-renderizzato e si idrata quando arrivano (tentativi a 3/15/60 s e a ogni `online`);
  un cambio lingua fallito tiene lingua e URL attuali; vince l'ultima richiesta. Nove scenari di smoke con richieste
  interrotte (sei falliscono sul codice precedente). Prima della correzione, un chunk di rotta mancante al boot
  mostrava l'ErrorBoundary al posto della pagina.
- **Privacy**: tema citato in privacy e cookie policy nelle sei lingue; con «Automatico» non si salva la preferenza
  del tema. La preferenza non compare in nessuna richiesta di rete né in cookie.
- **Configurazione**: `worldAccents.generated.ts` protetto (deny + postura, una sola voce), regole aggiornate,
  script `test:audits` (non in CI).
- **Smoke**: M1 riportava 130 righe ✓ (56 dei test eseguiti dalla build + 73 controlli browser + la riga finale); il
  "23 passed" del report intermedio era il riepilogo di `test:3d:unit` dentro la build, non lo smoke. Stato finale
  140 ✓: 57 nella build (+1, il controllo tema/CSP), 82 browser (gli stessi 73 di M1, elenco identico, più 9 scenari
  di rete), la riga finale. Nessun controllo rimosso.
- **Limiti residui** (accettati dall'owner; restano nel piano e si rivalutano soltanto nella milestone che tocca
  l'area, al più tardi nella regressione completa di M9): un browser che memorizza un `import()` fallito (non
  Chromium) resta sulla pagina statica fino alla navigazione successiva, sempre senza chiavi; l'ErrorBoundary usa
  testi italiani anche su `/en` (preesistente, non toccato); banner cookie molto alto in landscape 844×390
  (preesistente).
  Risolto dopo la chiusura: la regola `.claude/rules/i18n.md` ora descrive il caricamento reale (sei lingue in chunk
  lazy, ruoli delle lingue, i due fallback, il recupero).

## Piano M3 — Home, artwork, contatori, catalogo, Daily Discovery (avviato dall'owner il 14 dicembre 2026)

**Decisioni dell'owner all'avvio (14 dicembre 2026):**
- Hero: solo asset già presenti nel repository (colori del mondo, logo, anteprima della mappa dove esiste); nessun
  nuovo artwork finché l'owner non fornisce file con licenza.
- Preferiti: in M3 la card è un unico link nativo, predisposta per un pulsante separato; il pulsante "salva", lo
  storage versionato e il filtro Preferiti arrivano in M7.
- Coming Soon: nessuna griglia in home; una riga compatta di link HTML alle pagine "in arrivo" esistenti sotto il
  catalogo, che in M8 punterà alla Roadmap.
- Curiosità di Discover: mostrata solo se il mondo del giorno ha `trivia` verificate; altrimenti assente.

**Scelte tecniche (decisioni aperte 1–3):**
- Dati generati al build da un plugin Vite (`virtual:home-data`, piccolo, nel bundle della home;
  `virtual:home-discovery`, il pool completo, chunk lazy). Nessun file generato committato, nessun dataset
  importato in home, server e client identici.
- Hero: mondo scelto in base alla data UTC del build, senza swap sul client (una sola richiesta per l'immagine);
  ruota quindi a ogni build. Immagine: la variante più grande dell'anteprima mappa ≤ 64 KiB, come `src`
  (nessuna variante più pesante in `srcset`); altrimenti gradiente + logo.
- Discover: le scelte del giorno del build sono nel primo render; dopo l'hydration, se il giorno UTC del client è
  diverso, carica il pool lazy e aggiorna solo il contenuto, con dimensioni riservate. Pool: personaggi e luoghi
  verificati, canon, apparsi nei primi archi del mondo (protezione spoiler); solo nome, tipo, mondo e link.
- Catalogo: ordine alfabetico, filtri combinabili solo con dati reali (genere dai `tags`, scene 3D da
  `countWorldScenes`); tipo e "aggiunti di recente" nascosti; primi 12, poi "Mostra altri" con le card in eccesso
  `hidden` sia in SSR sia sul client; mondo in evidenza = mondo della Hero; 4/3/2/1 colonne.
- Statistiche reali dei mondi disponibili (mondi, personaggi, luoghi, archi, eventi) calcolate al build.

**Rischi:** LCP della home (la Hero diventa l'elemento LCP; misura prima/dopo, mediana di 3); margine JS critico
home (164,8 su 175 KiB); hydration identica (dati del build, mai `Date` nel render); SEO della home (link HTML a tutti
i mondi, nessun cambio di URL o metadata; H1 descrittivo invariato); spoiler in Discover.

**Fasi:** A) plugin dati + statistiche + Hero; B) catalogo + Coming Soon + Discover; poi QA e review SEO, gate M3.

### Esito M3 (14 dicembre 2026, chiusa: vedi «Chiusura definitiva M3»)

**Commit:** `f7bece0` (dati al build, statistiche, Hero) · `04ebe7e` · `e4c0b8d` (catalogo, Coming Soon, Discover) ·
`a904c6b` + `77dc0a6` (correzioni dal gate: LCP mobile, Hero in orizzontale).

**Gate:**
- `npm run smoke`: 140 ✓ / 0 ✗, nessun warning React nel prerender. Lo scenario "Mostra tutti" (espandeva i mondi in
  arrivo, funzione rimossa per decisione dell'owner) è sostituito da uno scenario sui filtri del catalogo.
- `seo:check` OK (17.267 pagine, 15.896 indicizzabili, invariate); `test:seo` dentro la build.
- `perf:budget`: JS critico home 167,5 KiB su 175 (M2 164,8; +2,7), CSS 12,2 su 13 (+0,1), world 216,8, map 504,9.
  Il pool di Discover è un chunk lazy (10,7 KiB brotli), mai scaricato al primo caricamento.
- `audit:a11y` 48/48, 0 violazioni; `audit:contrast` 77/77, 0 insufficienti, 0 da verificare. Entrambi i temi.
- Test `node:test`: 16/16 (selezione giornaliera; catalogo con 13, 50 e 100 mondi sintetici per "12 + Mostra altri").
- Review SEO: approvata con note, applicate (pool di Discover limitato alle pagine indicizzabili in ogni lingua SEO,
  logo delle card decorativo, titoli delle card `h3`).
- QA: approvata con note, applicate. LCP home `/en` mobile in throttling reale (CPU 4×, 1,6 Mbps/150 ms, mediana di 5):
  M2 1004 ms → M3 984 ms. Con l'anteprima 480w (54 KB) era 1700 ms: la Hero usa ora una variante dedicata da 640 px,
  sfocata, 4-14 KB (`scripts/map-previews.py`, tetto 16 KiB nello script dati). Lighthouse mobile (simulato, mediana
  di 3) 84 → 82, LCP 3,76 → 3,98 s, in disaccordo con la misura reale; desktop 99 → 99. CLS 0.
- Hero: una sola richiesta per l'immagine, unica `<img>` ad alta priorità; Hero a 0,65× del viewport su desktop,
  0,71× in orizzontale 844×390 (era 1,32×). Discover: con un giorno client diverso dal build il pool si carica dopo
  l'hydration e i contenuti cambiano senza spostamenti di layout (CLS ≤ 0,0003).
- Tastiera: ordine hero → ricerca → filtri → per ogni card link della card e link della mappa → Coming Soon → Discover;
  filtri con Invio/Spazio e `aria-pressed`; conteggio in `aria-live`; nessun elemento interattivo annidato in un link.

**Limiti noti:**
- La Hero ruota solo a ogni build (data UTC del build, decisione aperta 1); Discover ruota anche sul client.
- Statistiche e Discover riflettono i dataset al momento del build.
- Personaggio e luogo del giorno possono appartenere a mondi diversi dal mondo del giorno.
- La curiosità compare solo nei giorni di One Piece (unico mondo con `trivia`).
- Tre mondi (Attack on Titan, Fullmetal Alchemist, Jujutsu Kaisen) non hanno voci nel pool: nessuna entità verificata,
  canon e con archi nei primi archi del mondo.
- Lighthouse simulato peggiora l'LCP mobile di ~0,2 s per via della nuova immagine; la misura reale no.
- Screenshot della QA visiva valutati con metriche, non rivisti a occhio: la revisione visiva resta all'owner
  sulla Preview.

**Registrazioni dell'owner dopo l'approvazione tecnica di M3 (14 dicembre 2026):**
- **Rotazione della Hero: implementazione parziale.** La specifica §3 chiede un artwork di un mondo diverso ogni
  giorno; oggi la Hero cambia solo a ogni build (data UTC del build), quindi resta ferma nei giorni senza deploy.
  Va rivalutata prima del rilascio (M9, al più tardi prima di M10), con le opzioni della decisione aperta 1.
- **Riga Coming Soon: temporanea.** In M8 viene sostituita dal collegamento alla Roadmap previsto dalla V15
  (tab Roadmap della pagina What's New), raggiungibile anche dal footer; i nodi bloccati restano nel multiverso (M4).
- **Revisione visiva:** la Preview `0a014d5` è protetta da Vercel Authentication; gli screenshot di revisione sono
  stati presi dalla build locale dello stesso commit (servita con le regole Vercel). Il prototipo V15 non è nel
  repository: il confronto visivo diretto con il prototipo resta all'owner.

### Revisione grafica M3 (14 dicembre 2026, decisioni dell'owner dopo il confronto con il prototipo V15)

**Decisioni dell'owner:**
- **Tipografia:** Cinzel per lo slogan della Hero, con la seconda riga in oro e senza corsivo. Inter 700 per i titoli
  di sezione, i titoli delle card e le statistiche. Inter per il testo. JetBrains Mono per occhielli, numerazioni e
  sottotitoli tecnici. Font self-hosted e al massimo due preload.
- **Hero:**
  - testo a sinistra, occhiello oro con trattino;
  - slogan su due righe traducibili (`heroSloganLead` + `heroSloganAccent`), CTA "Explore worlds";
  - didascalia "Daily artwork" con link al mondo, artwork a tutta larghezza in tema scuro locale;
  - Hero compatta in orizzontale; Surprise Me rinviato a M7;
  - H1 descrittivo invariato e visibile.
- **Statistiche:** quattro (Mondi, Personaggi, Luoghi, **Mappe interattive**). Si contano i livelli di mappa con uno
  sfondo e almeno un pin: oggi 82 su 10 mondi. 4 colonne su desktop, 2×2 su mobile.
- **Catalogo:**
  - contenitore 82rem, intestazioni V15, ricerca a tutta larghezza, filtri solo su dati reali;
  - card panoramiche con copertina uniforme;
  - card in evidenza più larga e non più alta, terza su desktop anche con filtri attivi (dal 21/12/2026 prima: vedi
    «Catalogo: mondo del giorno in prima posizione»);
  - sottotitolo reale, conteggi con icone, CTA "Explore world" e link mappa separato;
  - slot per il cuore (M7).
- **Coming Soon:** `<details>` nativo con i link nell'HTML prerenderizzato. In M8 lo sostituisce la Roadmap.
- **Daily Discovery a Bento:**
  - mondo con descrizione e immagine;
  - personaggio con ritratto o placeholder esistente;
  - luogo con immagine esistente o ritaglio della mappa;
  - curiosità solo se verificata, CTA per tipo e filtri anti-spoiler invariati;
  - "Continua a esplorare" in M7.
- **Header:** Home, Mondi, Scopri con ancore reali nella lingua corrente. Multiverse arriva in M4, What's New in M8.
- **Artwork:**
  - i 10 master sono approvati e vengono generati a parte;
  - qui ci sono solo pipeline, fallback e registro della provenienza;
  - nessun artwork del prototipo, nessuna immagine ufficiale, Social Engine intatto.

**Commit:** `d80a41c` (pipeline artwork) · `99331d6` (Hero, statistiche, catalogo, Discover, header) · `b7c5729`
(`<dl>` delle statistiche, contrasto H1 mobile, peso dei font) · `750984d` (card oltre le 12 davvero nascoste, focus
dalle ancore) · `997d7f0` (il build verifica le misure delle varianti).

**Artwork: pipeline e fallback.**
- `scripts/world-art.py` trasforma un master 2400×1350 in cinque varianti (WebP fino all'integrazione degli artwork, AVIF da allora): Hero 640×800, 1280×550 e 1920×820; card
  480×270 e 960×540.
- La specifica è in `scripts/world-art-variants.json`. Ogni variante ha un tetto di peso (28/45/64/22/45 kB) e la
  qualità più alta che lo rispetta.
- Lo script è deterministico e ha un `--check`. Il registro di provenienza, autore, strumento e diritti è in
  `src/assets/worlds/art/README.md`.
- Al build, `scripts/home-data.ts` ferma la compilazione se una serie è incompleta, troppo pesante o di misure
  diverse dalla specifica.
- Senza artwork:
  - la Hero usa l'anteprima sfocata della mappa;
  - le card usano gradiente e logo;
  - Discover usa l'anteprima della mappa del mondo.
- Oggi nessun mondo ha artwork. La pipeline è stata provata con un master sintetico, mai committato.

**Gate sul commit `997d7f0`:**
- `npm run smoke`: 141 ✓ / 0 ✗, stesso fingerprint dall'inizio alla fine.
  - Nuovi controlli: `<details>` chiuso con i link presenti, card nascoste con `display:none`, link di sezione
    dell'header con focus sulla sezione.
- `seo:check` OK: 17.267 pagine, 15.896 indicizzabili, invariate.
- Home prerenderizzata en/it/es/fr confrontata con M3: title, description, canonical, robots, hreflang, OG, JSON-LD,
  H1 e H2 identici. Link interni unici 50 → 51 (il link "Trova sulla mappa", query non indicizzabile).
- `perf:budget` OK, budget invariati:

  | | M1 | M2 | M3 | finale |
  |---|---|---|---|---|
  | JS critico home (KiB) | 170,6 | 164,8 | 167,5 | 170,2 |
  | CSS (KiB) | 11,4 | 12,1 | 12,2 | 12,7 |

  World 219,4, map 507,6. Il CSS è tornato sotto 13 spostando i valori una tantum in stile inline (consentito
  dalla CSP esistente) e sostituendo le pseudo-classi con elementi reali.
- `audit:a11y`: 0 violazioni in entrambi i temi.
- `audit:contrast`:
  - tema scuro: 0 insufficienti;
  - tema chiaro: 1 falso positivo, il titolo "Solo Leveling" con il menu lingua aperto a 390 px. Il pannello bianco
    del menu copre in parte il titolo, e lo scanner ne usa i pixel come sfondo (`elementsFromPoint` mette il menu
    sopra l'H3). La resa reale è bianco su copertina scura;
  - con l'artwork sintetico, gli scenari home in entrambi i temi danno 0 insufficienti.
- LCP reale `/en` (Chromium, CPU 4×, 1,6 Mbps/150 ms, 412×823 DPR 1,75, mediana di 5 a rotazione):

  | | M1 | M2 | M3 | finale | finale + artwork sintetico |
  |---|---|---|---|---|---|
  | mobile (ms) | 972 | 1008 | 984 | 1032 | 1072 |
  | desktop (ms) | 368 | 376 | 352 | 408 | 400 |

  Obiettivo provvisorio mobile ≤ ~1104 ms, rispettato. CLS ≤ 0,0002.
- Traffico iniziale mobile rispetto a M3: circa +30 kB.
  - +24,7 kB per Inter 700, richiesto a ~880 ms, dopo l'LCP e senza preload (i preload restano due);
  - +2,6 kB di JS, +2 kB di HTML, +0,5 kB di CSS;
  - JetBrains Mono 500 eliminato: gli occhielli sono a 400 (−22 kB).
  - Lo scroll scarica le copertine lazy (200 kB contro 159 in M3).
- A 1440×900 la prima riga di card è sotto la piega; a 3440×1440 è visibile. Le copertine restano lazy: l'LCP è la
  Hero e il CLS è nullo.
- Lighthouse 12.8.2 (throttling simulato, mediana di 3):
  - mobile: 82 in M3 e nel finale (LCP 3,98 → 4,07 s; 4,15 s con l'artwork sintetico);
  - desktop: 99 in entrambi;
  - CLS ≤ 0,0002, TBT 59 → 71 ms.
  - Come in M3, la misura reale fa da riferimento per l'obiettivo LCP.
- Review indipendenti, tutte con note:
  - SEO approvato: H1 a 14 px anche su mobile, applicato;
  - QA approvato:
    - corretta la card oltre la 12ª che restava visibile con `hidden` (latente con più di 12 mondi);
    - aggiunto il focus sulla sezione raggiunta dalle ancore;
    - aggiunto il controllo delle misure degli artwork.

**Estensione di `perf:budget`, applicata dopo l'approvazione dell'owner (commit `4aa4cfe`):**
- ora controlla tutte le varianti `srcset` e `<picture><source>` e i preload di immagini di ogni home localizzata;
- è stata provata su una variante gonfiata a 68 KB, che viene intercettata, e sulla build reale, che passa.

La copertura è descritta in "Gate tecnici".

**Limiti e note per le milestone successive:**
- Il master sintetico è di luminosità media (picco 173/255). Prima di committare gli artwork reali va ripetuta la
  verifica del contrasto sui pixel veri (passo 5 del README). Fatto con gli artwork reali: vedi "Integrazione degli artwork reali".
- `virtual:home-data` contiene gli URL di tutti gli artwork, nel JS critico. Con molti mondi conviene spostare nel
  chunk lazy quelli diversi dalla Hero (stima: il budget si avvicina tra 60 e 100 mondi).
- Gli occhielli JetBrains Mono e Inter non hanno un fallback metrico. Il CLS misurato è nullo nel primo viewport.
- Discover sul client in un giorno diverso dal build: le altezze sono minime, non fisse. Un cambio di composizione
  può spostare la sezione se è nel viewport (caso raro, non misurato).

### Integrazione degli artwork reali (14 dicembre 2026, commit `99a6431`)

**Master e provenienza.**
- 10 master PNG 2400×1350 sRGB, uno per mondo `available`. SHA-256, slug e risoluzione sono stati verificati
  sul documento di provenienza dell'owner.
- I master restano fuori dal repository e dal sito (circa 45 MB).
- Il registro in `src/assets/worlds/art/README.md` riporta autore e approvazione dell'owner, lo strumento (generazione
  immagini OpenAI, versione non verificata), la data e il soggetto.
- I diritti restano **non verificati**: nessuna licenza è stata attribuita. Il registro elenca gli elementi
  riconducibili ai franchise (volti degli Hokage, polena tipo Sunny, quadrifoglio).

**Formato: AVIF, decisione dell'owner.** A tetti invariati (28/45/64/22/45 kB) il WebP rientrava solo a q2-q26 sulle
Hero, con SSIM 0,74-0,91 e blocchi visibili. L'AVIF (Pillow, speed 4, qualità da 80 a 20) rientra a q22-q62:

| Variante | Qualità | Peso (kB) | SSIM |
|---|---|---|---|
| Hero 640×800 | q22-q34 | 25,9-27,8 | 0,778 (naruto)-0,876 |
| Hero 1280×550 | q36-q44 | 41,5-44,3 | 0,878-0,927 |
| Hero 1920×820 | q30-q38 | 59,7-63,5 | 0,884-0,931 |
| Card 480×270 | q54-q62 | 20,0-22,0 | 0,946-0,967 |
| Card 960×540 | q42-q48 | 40,2-44,8 | 0,896-0,935 |

- Le 50 varianti pesano in tutto 1,96 MB. Nessuna supera il tetto, quindi nessuna è stata documentata come fuori
  requisito.
- La più morbida è la Hero mobile di Naruto: a 2× si nota, ma sta sotto il velo della Hero, che copre dal 40 al 98%.
- Senza supporto AVIF (Safari < 16,4, circa 5%) l'immagine non si decodifica: restano il gradiente e il velo, il
  testo resta leggibile e non compare l'icona di immagine rotta.
- Il build verifica formato e misure: il parser ISOBMFF percorre `meta` → `iprp` → `ipco` → `ispe` ed è coperto
  dai test. `world-art.py --check` rifiuta i file che non sono AVIF.

**Correzioni di contrasto emerse sui pixel reali.**
- Hero: composizione verticale con il velo mobile fino a `lg`. A 768 px il velo orizzontale dava 2,72:1 su Bleach.
- Discover: un velo sotto il testo della tessera mondo. A 320 px l'occhiello dava 2,43:1 su Fullmetal Alchemist.

**Verifica per mondo.** Ogni mondo è stato forzato come Hero con una build di test (`HOME_DAY`, mai committata).
- Contrasto sui pixel reali per ciascuno dei 10 mondi:
  - temi scuro e chiaro;
  - viewport dell'audit e 640/1024/1180/1280;
  - Discover con il mondo del giorno;
  - telefono e tablet in orizzontale: 844×390, 932×430, 1023×768.
- Risultato: 30/30 scenari superati per ogni mondo, 0 testi insufficienti. Il margine minimo della Hero è 5,4:1
  (Black Clover, 320 px); lo slogan oro grande arriva a 3,52:1 (Bleach, 1024 px; la soglia è 3:1).
- Screenshot di Hero (390, 1440, 3440), catalogo e Discover in entrambi i temi, consegnati all'owner e non committati.

**Gate (stato `99a6431`).**
- `npm run smoke`: 0 ✗.
- `seo:check` OK: 17.267 pagine, 15.896 indicizzabili, invariate.
- `test:seo` 30/30.
- `perf:budget` OK con budget invariati: JS critico home 171,0 kB, CSS 12,7 kB, nessuna immagine della home oltre i
  64 kB.
- `audit:a11y`: 0 violazioni in entrambi i temi.
- `audit:contrast`: scuro 0 insufficienti; chiaro 1, il falso positivo noto (vedi sotto).
- Review indipendenti approvate con note:
  - SEO: head, H1, `og:image` PNG, alt vuoti e link invariati;
  - QA: parser e controllo del formato irrobustiti come suggerito.

**LCP reale** (Chromium, CPU 4×, 1,6 Mbps/150 ms, brotli, 7 giri alternati), stessa build con e senza artwork:

| | senza artwork | con artwork AVIF |
|---|---|---|
| mobile (ms) | 1092 | 1112 |
| desktop (ms) | 424 | 456 |

- Le distribuzioni si sovrappongono e il CLS resta ≤ 0,0002.
- Su mobile l'elemento LCP è la Hero AVIF da 26 kB.
- Le copertine delle card sono lazy, ma sul mobile 1,75× scelgono correttamente la 960×540. Le immagini scaricate
  vicino al viewport passano da 178 a 371 kB, dopo l'LCP.
- **Proposta, non applicata:** una variante card a 720 px dimezzerebbe quel peso.

**CLS di Discover al cambio di data.** Misurato con l'orologio del client spostato di un giorno: 0,0000 su mobile,
≤ 0,0004 su desktop. Il chunk `virtual:home-discovery` si carica solo quando la data cambia.

**Scalabilità dei metadati artwork nel JS critico** (brotli):

| Mondi | Mappa artwork | HTML delle card |
|---|---|---|
| 10 | ~0,7 kB | 0,35 kB |
| 50 | ~2,7 kB | 0,98 kB |
| 100 | ~5,1 kB | 1,77 kB |

- Oggi il margine della home è di 4,1 kB: verrebbe superato verso i 100 mondi, perché gli hash degli URL non si
  comprimono.
- **Proposta, non applicata:** nel JS critico solo l'artwork della Hero, il resto nel chunk lazy (oppure percorsi
  deterministici con una sola versione di build).

**Ottimizzazioni registrate per M9 (decisione dell'owner, non implementate):**
- **Variante card a 720 px.** Da valutare in M9 misurando il risparmio reale sui diversi DPR: 1, 1,5, 1,75, 2 e 3,
  sui viewport mobile e tablet. Oggi sul mobile 1,75× le copertine scelgono la 960×540. I tetti di peso restano
  invariati.
- **Architettura dei metadati artwork.** Oggi tutti gli URL sono nel JS critico della home. Va rivalutata prima di
  arrivare a circa 60 mondi, oppure prima se il margine residuo del JS critico lo rende necessario. Opzioni:
  - solo l'artwork della Hero nel JS critico;
  - percorsi deterministici con una sola versione di build.

**Limiti residui, documentati:**
- **Compatibilità AVIF e fallback.** Senza supporto AVIF (Safari < 16,4, circa 5%) l'artwork non si decodifica.
  Restano gradiente e velo, il testo resta leggibile e non compare l'icona di immagine rotta. Non esiste una variante
  di ripiego: con i tetti invariati un WebP non è di qualità accettabile.
- **Hero mobile di Naruto.** È la variante più morbida (q22, SSIM 0,778). A 2× si nota, sotto il velo della Hero.
  Rigenerarla richiede un master meno ricco di texture o un tetto diverso, e il tetto resta invariato.
- **Decodifica AVIF su dispositivi lenti.** Non ancora misurata. Da verificare in M9 su dispositivi reali e, dopo il
  rilascio, con Speed Insights.
- **Rotazione giornaliera della Hero.** Il mondo della Hero si sceglie con la data UTC del build, quindi la Preview e
  la produzione mostrano il mondo del giorno in cui sono state costruite. Discover segue invece la data del client
  (chunk lazy). Ognuno dei 10 mondi è stato verificato come Hero con build di test.
- **Lighthouse e dispositivi reali.** Rinviati alla regressione completa di M9. In M3 il riferimento è la misura
  reale in Chromium (CPU 4×, rete mobile).
- **Diritti degli artwork.** Non verificati, da chiarire prima del rilascio pubblico (M10). Nessuna licenza è
  attribuita: il registro elenca gli elementi riconducibili ai franchise.

**Falso positivo del contrasto: causa e correzione del validator (approvata dall'owner).**

*Causa.*
- Scenario: menu lingua aperto, tema chiaro, 390 px.
- La griglia di occlusione 5×2 campiona solo i centri delle celle. Il pannello del menu copre i 5 px superiori del
  titolo "Solo Leveling", sopra la prima fila di centri: il testo risultava tutto visibile e il ritaglio includeva il
  bianco del pannello (1:1).

*Correzione* (`scripts/a11y-contrast-scan.mjs`): sonde sui bordi del testo a 1 px, una per colonna sopra e sotto, poi
una per riga a sinistra e a destra sulla porzione già ristretta.
- Pannello opaco: la ricerca binaria esistente ferma la porzione 1 px prima.
- Velo: entra nel caso peggiore.
- Lato coperto fino al centro in tutte le sonde: "da verificare", mai "ok".
- Porzione ridotta dalle sonde sotto 2 px: coperta.

Restano invariati soglie WCAG, regola del 10° percentile, esenzioni, stati e ogni altro validator. Non ci sono
eccezioni per testi, mondi, componenti o pagine.

*Test di regressione* (`scripts/a11y-contrast-scan.test.mjs`): 7 nuovi, 23 in tutto. `test:audits` dà 36/36; 6 dei
7 nuovi falliscono sullo scanner precedente. Coprono:
- fasce sui quattro bordi con pannello opaco e quasi opaco;
- contrasto davvero insufficiente su sfondo pieno e su immagine;
- velo traslucido sulla fascia;
- fascia fino al centro, che dà "da verificare";
- icona su una sola colonna;
- occlusione su metà lato, con le colonne visibili misurate e un problema reale rilevato;
- striscia sottile, che non dà mai "ok".

*Audit completo* (stessa build, entrambi i temi): 77/77 scenari, 0 insufficienti, 0 da verificare. Confronto testo per
testo con il validator precedente:
- unico passaggio a "ok": il falso positivo, misurato a 18,53:1 sulla porzione visibile;
- "Long Ring Long Land" (etichetta della mappa sotto un altro pannello, striscia visibile sotto i 2 px) passa da
  "ok" a "coperto";
- nessun altro cambio di stato;
- 4 nomi dell'archivio personaggi restano "ok" con un rapporto più basso, perché il velo di bordo ora entra nel caso
  peggiore.

*Caso intermedio risolto* (`/en/dragon-ball/map`, 1366 px, pannelli aperti, etichetta del pin "Future Trunks' Time
Machine").
- Il pallino di un secondo pin sovrapposto copre i 2/3 alti del testo su una sola colonna; la sua etichetta copre la
  parte destra.
- La seconda versione della proposta lo dava "da verificare". La regola finale tratta un occlusore su una sola colonna
  come oggi.
- L'esito è "ok" a 8,72:1, su evidenza analitica: lo sfondo proprio dell'etichetta all'80% garantisce il rapporto
  qualunque sia l'immagine sotto.

*Limite documentato.* La porzione misurata resta un rettangolo.
- Con un pannello che copre la fascia solo su una parte del lato, si esclude la fascia (meno di mezza riga) su tutta
  la larghezza, più 1 px di margine. Le colonne visibili restano misurate (test).
- Sull'audit reale le sonde escludono una mediana dell'8% dei punti visibili (p90 23%). La quota è maggiore sui glifi
  minuscoli, per via del margine.
- Prima quei pixel erano misurati mescolati con quelli del pannello.
- Il campionamento con maschera dei soli pixel visibili è un'evoluzione possibile, non necessaria ora.

Review indipendente: approvata con note. La nota sulla striscia sottile è stata recepita con un test.

**Chiusura definitiva M3 (14 dicembre 2026).**
- Home, artwork reali, contatori, catalogo, Daily Discovery e correzione dell'audit di contrasto completati.
- Tutti i gate sono verdi con budget invariati.
- Restano aperte la revisione visiva della Preview da parte dell'owner e le voci registrate per M9 e M10 (sopra).
- M4 non è avviata: la avvia l'owner.

## Piano M4 — Multiverso SVG (avviato dall'owner il 14 dicembre 2026)

**Decisioni dell'owner (14 dicembre 2026, prima delle modifiche):**
- **Anteprima:** pannello laterale a destra del multiverso su desktop, scheda sotto l'area SVG su mobile. CTA verso la
  Overview, più il link alla mappa se il mondo ne ha una.
- **Nodo bloccato** (mondo in arrivo): lucchetto, raggiungibile da tastiera. L'anteprima dice "In arrivo" e linka la
  pagina Coming Soon già esistente del mondo.
- **Immagini dei nodi:** logo esistente nella variante 320w, caricato solo con la parte interattiva. Monogramma con
  accento per i mondi senza logo (20 su 33). Nessun nuovo asset.
- **Orbite statiche:** solo transizioni brevi su selezione, zoom e hover; nessuna rotazione continua.

**Piano:**
- **Posizionamento:** modulo puro `src/lib/multiverseLayout.ts` a orbite concentriche. I disponibili stanno sulle
  orbite interne, i mondi in arrivo su orbite esterne separate; l'ordine segue gli id, uguale in ogni lingua.
  - Test `scripts/multiverse-layout.test.ts` con 10, 33, 50 e 100 mondi sintetici: nessuna sovrapposizione,
    separazione delle orbite, contenuto nell'area, determinismo.
  - I dati sintetici restano nel test.
- **Sezione** tra catalogo e Discover. L'HTML prerenderizzato contiene:
  - titolo con ancora;
  - area con dimensioni riservate;
  - alternativa testuale con link reali a tutti i mondi.

  La parte interattiva (SVG, zoom, spostamento, ricerca, mondo casuale, pannello) è un chunk caricato dopo
  l'hydration, quando la sezione si avvicina allo schermo. Il JS critico della home non cresce oltre poche centinaia
  di byte. Il peso del chunk e dei loghi è fuori dalla copertura di `perf:budget`: va misurato e riportato.
- **Interazione:**
  - Ctrl/⌘ + rotella per lo zoom; la rotella da sola scorre la pagina;
  - trascinamento con un dito solo a mappa ingrandita;
  - tastiera: frecce, +/−, 0;
  - nessuna modalità fullscreen;
  - `prefers-reduced-motion` rispettato.
- **Header:** link "Multiverse" (solo un'ancora, nessuna nuova URL), chiavi di testo nelle sei lingue.
- **Gate:**
  - `npx tsc -b`, `npm run audit:a11y` e `npm run audit:contrast` in entrambi i temi;
  - `npm run smoke` con scenari sul multiverso: tastiera, zoom/pan, nodo bloccato, nessun fullscreen, alternativa
    senza JS;
  - test del posizionamento, review QA.

### Esito M4 (14 dicembre 2026, risultati tecnici approvati dall'owner; revisione visiva sulla Preview all'owner)

**Fatto.**
- **Sezione Multiverso** tra catalogo e Discover (`MultiverseSection.tsx`, shell nell'HTML prerenderizzato). Contiene:
  - titolo con ancora `#multiverse-heading` e area con dimensioni riservate;
  - alternativa testuale: `<details>` con 33 link reali, i mondi in arrivo verso la loro pagina Coming Soon.
- **Vista interattiva** (`multiverse/MultiverseView.tsx`): chunk caricato a 400 px dalla sezione o al primo
  focus/puntatore. Contiene:
  - nodi SVG focalizzabili, logo 320w o monogramma, accento del mondo;
  - nodi bloccati con lucchetto, contorno tratteggiato e "(coming soon, locked)" nel nome accessibile;
  - zoom, spostamento e reset; Ctrl/⌘ + rotella; pizzico; un dito sposta solo a vista ingrandita;
  - tastiera: frecce, +/−, 0, Esc;
  - ricerca sui soli titoli (lingua corrente + inglese), mondo casuale;
  - pannello di anteprima laterale (sotto su mobile); nessun fullscreen; orbite statiche.
- **Posizionamento** `src/lib/multiverseLayout.ts`, deterministico e ordinato per id.
  - Test `scripts/multiverse-layout.test.ts`: 7/7, con 10, 33, 50, 100 e 400 mondi sintetici.
  - Misure: viewBox 450 / 566 / 606 unità con 33 / 50 / 100 mondi; raggio del nodo 22 (18 oltre i 60 mondi).
- **Header:** link Multiverse (ancora, nessuna nuova URL); 23 chiavi nuove in tutte e sei le lingue.

**Verifiche (stato `05ab188a20db47b8221d`).**
- `npx tsc -b` 0, `validate:i18n` 0.
- `npm run smoke` EXIT 0, 0 scenari falliti. Lo scenario del multiverso verifica:
  - 33/33 link nell'HTML e chunk assente al caricamento; altezza della sezione 868 → 868 px;
  - 33 nodi, di cui 23 bloccati; zoom e reset; rotella che scorre e Ctrl + rotella che zooma;
  - ricerca "one" → One Piece; Invio ed Esc; nodo bloccato che porta solo alla pagina Coming Soon;
  - 0 chiamate fullscreen;
  - focus di nuovo sul nodo alla chiusura, nodo raggiunto col Tab visibile anche a vista ingrandita, barra dentro
    lo schermo a 320 px. Questi tre controlli falliscono sulla build precedente alle correzioni.
- Pizzico via CDP touch a 390 px: viewBox da 450 a 150 unità, nessun salto quando si solleva un dito.
- `audit:a11y`: 50/50 scenari (2 nuovi sul multiverso), 0 violazioni in entrambi i temi.
- `audit:contrast`: 81/81 scenari, 0 insufficienti e 0 da verificare in entrambi i temi.
  - Etichette dei nodi: sono nel livello SVG `aria-hidden` e l'audit le dà come esenti, quindi le ho misurate a
    parte sui colori calcolati: 14,6–16,0:1 (scuro) e 14,7–18,3:1 (chiaro), alone uguale allo sfondo. Badge del
    conteggio 14,1 / 15,8:1.
- `perf:budget` OK.
  - JS critico della home 172,1 KB (era 171,0, budget 175); CSS 12,9 su 13 KB (era 12,7: margine 0,1 KB).
  - Fuori dalla copertura del controllo: chunk del multiverso 18,4 KB raw / 6,3 KB brotli; 13 loghi, circa
    160–190 KB, scaricati solo dopo il montaggio della vista.
- Review indipendente (`qa-performance-engineer`): primo giro approvato con note, 4 correzioni chieste (barra a
  320 px, focus perso alla chiusura, focus fuori vista con lo zoom, salto dopo il pizzico), tutte applicate.
  Secondo giro sulle correzioni: approvato con note, nessun blocco.

**Decisioni dell'owner dopo il gate tecnico (14 dicembre 2026).** Risultati tecnici e compromessi di performance
approvati.
- Accettati: JS critico della home 172,1 KiB, CSS 12,9 KiB, chunk lazy del multiverso 6,3 KiB (brotli).
- Budget invariati; nessun altro ciclo di ottimizzazione generale in M4.

**Focus da tastiera (proposta della QA, approvata e applicata).**
- **Selezione da tastiera** (Invio/Spazio su un nodo, Invio nella ricerca, "Mondo casuale" attivato da tastiera): il
  focus passa al titolo del pannello di anteprima, focalizzabile solo da script e con contorno di focus visibile.
  - Un contatore di richieste, non un flag sulla selezione, così anche Invio su un mondo già selezionato porta il
    focus al pannello.
- **Mouse e touch:** nessuno spostamento di focus.
- **Chiusura** (pulsante o Esc dal pannello): il focus torna sul nodo selezionato. La vista lo riporta al centro se
  è fuori, anche con lo zoom attivo.
- `setPointerCapture` protetto da try/catch: lanciava un'eccezione con un puntatore non più attivo.
- **Test:** controllo "multiverso focus" nello smoke.
  - Copre: Spazio a zoom ×4 → titolo; vista spostata con un trascinamento sintetico, focus ancora sul titolo, Esc →
    nodo focalizzato e dentro l'area; ricerca Invio → titolo, anche sullo stesso mondo; casuale da tastiera →
    titolo, col mouse il focus resta sul pulsante; clic del mouse su un nodo → selezione senza spostare il focus.
  - Sulla build precedente (`45428bf`) i 5 controlli da tastiera falliscono e i 2 del mouse passano.
- **Verifiche** (stato `253bbe261a1f989dfece`):
  - `npx tsc -b` 0; test del posizionamento 7/7;
  - `npm run smoke` EXIT 0, tutti gli scenari verdi;
  - `perf:budget` OK: home 172,1 KB, CSS 12,9 KB; chunk 18,8 KB raw / 6,4 KB brotli.
- **Review indipendente mirata** (`qa-performance-engineer`, terzo giro): approvata con note, nessun blocco e
  nessuna correzione richiesta. Note:
  - possibile doppio annuncio per i lettori di schermo (regione live "Selezionato X" + titolo con il focus): non
    riprodotto, da verificare in M9 sui dispositivi;
  - dopo "Mondo casuale" o Invio nella ricerca il focus lascia il controllo: per sceglierne un altro si torna con
    Shift+Tab, come da specifica;
  - la chiusura col mouse o col touch riporta il focus sul nodo e la pagina sull'area del multiverso;
  - non coperti dai test: Invio per deselezionare, chiusura da tastiera, Esc da un pulsante della barra.
- **Riusati senza ripeterli**: `audit:a11y` e `audit:contrast`. La modifica non cambia colori, testi o struttura
  della pagina: aggiunge solo il contorno di focus già usato altrove.

**Limiti registrati.**
- **Dimensione dei nodi:** da rivalutare **prima di raggiungere circa 45 mondi**.
  - Oggi nessuna sovrapposizione; a 320 px senza zoom il nodo scende a circa 21 px con 50 mondi e 16 px con 100,
    sotto i 24 px minimi per il tocco.
  - I test sintetici a 50, 100 e 400 mondi restano.
- **Per M9:**
  - valutazione del roving tabindex (oggi 33 fermate del Tab; l'elenco in `<details>` resta l'alternativa);
  - ottimizzazione del peso dei loghi caricati dopo (circa 160–190 KB);
  - revisione linguistica delle chiavi nuove in es/fr/de/ja;
  - gestione del puntatore residuo sui dispositivi ibridi mouse + touch (pressione rilasciata fuori dall'area);
  - verifiche su dispositivi fisici (touch, pizzico, lettori di schermo).
- **CSS al limite** (0,1 KB): la prossima aggiunta deve riusare classi esistenti (`.btn-*`) o compensare.
- **Monogrammi dei mondi in arrivo:** opacità 0,55, sostituiscono un logo. Il nome vero è nell'etichetta e nel
  nome accessibile.

### Revisione grafica M4 (14 dicembre 2026, dopo la revisione visiva dell'owner e il confronto con il prototipo V15)

**Problemi rilevati dall'owner:**
- spazio orizzontale inutilizzato su desktop;
- mondi disponibili compressi attorno al centro, loghi piccoli;
- etichette sovrapposte o troncate;
- mondi in arrivo troppo dominanti;
- pannello vuoto all'apertura;
- orbite e collegamenti poco evidenti, atmosfera piatta.

**Cause misurate:**
- Layout in unità quadrate scalato in modo uniforme: a 1366 px si usa il 61% della larghezza dell'area (543 su
  895 px).
- L'anello esterno dei 23 mondi in arrivo fissa la scala: i disponibili stanno su un anello di 208 px di diametro,
  con nodo di 53 px e logo largo circa 42 px.
- Etichette fisse sotto il nodo, senza controllo delle collisioni (il test controllava solo i cerchi).
- Mondi in arrivo con lo stesso raggio dei disponibili e monogramma grande.
- Nessuna selezione iniziale; orbite con `stroke-line` e nessun raggio dal centro.

**Decisioni dell'owner:**
- area orbitale sempre scura in entrambi i temi (come V15 e Hero);
- cerchi grandi con logo per i disponibili;
- il filtro Tutti / Disponibili / In arrivo nasconde i mondi esclusi, gli altri restano fermi;
- etichette dei mondi in arrivo solo dove entrano senza sovrapposizioni, sempre al passaggio del mouse, al focus e
  con lo zoom.

**Direzione:**
- **Layout:** adattivo in pixel del contenitore, con orbite ellittiche.
  - Desktop e ultrawide (contenitore 82rem): nodi disponibili circa 72 px, in arrivo circa 30 px.
  - Mobile: nodi disponibili 52 px, in arrivo 24 px.
- **Collegamenti:** raggi sottili dal centro ai disponibili.
- **Etichette:** a pillola con controllo delle collisioni.
- **Sfondo spaziale:** gradienti e stelle SVG nel codice, nessuna immagine nuova e nessuna animazione continua.
- **Pannello:** all'apertura mostra il mondo della Hero, senza focus né zoom, con l'artwork AVIF esistente,
  statistiche e CTA.
- **Altro:** filtro, legenda.
- **Test geometrici:** nodi ed etichette visibili, con 33, 50 e 100 mondi su 320, 390, 1366 e 2560 px, più il test
  a 400 mondi.
- **Invariati:** budget, dataset e funzionalità di M4.

#### Esito della revisione grafica

**Implementazione:** `frontend-specialist`, poi correzioni nella sessione principale dopo la review QA.
- **Layout ellittico in pixel del contenitore** (`layoutMultiverse(nodes, {width, height})`, ricalcolato con
  `ResizeObserver`).
  - Disponibili al 58% dei semiassi (62% su mobile), in arrivo al 90%.
  - Se i nodi minimi (44 / 24 px) non entrano, il contenuto cresce oltre il riquadro e la vista lo adatta.
- **Nodi misurati:**

  | Riquadro | 10 mondi | 33 mondi | 50 mondi | 100 mondi |
  |---|---|---|---|---|
  | 896×560 (1366 e 2560, contenitore 82rem) | 72 / 30 px | 72 / 30 px | 48 / 24 px | 48 / 24 px, contenuto 1075×672 |
  | 390 px | | 52 / 24 px | | |
  | 320 px | | 48 / 24 px | | |

- **Etichette:** pillole da 12 px mai troncate, con controllo delle collisioni sotto, sopra e di lato.
  - Desktop, 33 mondi: 27 etichette su 33 visibili, tutte e 10 quelle dei disponibili.
  - Mobile, 33 mondi: 3–6 etichette visibili. Le altre compaiono su hover, focus, ricerca e zoom ≥ 1,6.
  - La sola selezione non forza l'etichetta: su mobile copriva i nodi vicini, e il nome è già nel pannello.
- **Area e pannello:**
  - area sempre scura (`theme-dark`), raggi tratteggiati, orbite visibili, simbolo centrale con alone, 64 stelle
    statiche con seme fisso;
  - filtro con `aria-pressed`; legenda condivisa tra guscio e vista;
  - anteprima iniziale del mondo della Hero, senza focus, centratura o annuncio, con artwork AVIF `card480/960`,
    statistiche, CTA e link alla mappa.
- **i18n:** 5 chiavi nuove nelle 6 lingue. Le traduzioni es/fr/de/ja vanno nella revisione linguistica di M9.

**Review QA indipendente:** esito approve-with-notes, nessun blocker. Corretti nella sessione principale:
1. **Etichette con contenuto più grande del riquadro.** Il layout calcolava le collisioni a 1 px per unità, mentre le
   pillole hanno dimensione di schermo costante. Ora `labelScale` le misura in unità di contenuto.
   - Il test delle etichette ora copre anche 400 mondi.
   - Il test fallisce senza la correzione (verificato).
2. **Invio o clic sul mondo dell'anteprima iniziale.** Prima chiudeva l'anteprima; ora la conferma e, da tastiera,
   porta il focus al titolo.
   - Nuova asserzione nello smoke.
   - Gli script `audit:a11y` e `audit:contrast` tornano identici a prima: il filtro `:not([aria-pressed])`
     dell'agente non serve più, e nello scenario di contrasto puntava a un altro nodo dopo Invio.
3. **Cambio di filtro:** la regione live annuncia il numero di mondi, con la chiave esistente `multiverseSearchCount`.
4. **Smoke:** l'anteprima iniziale deve usare l'artwork AVIF. La "nessuna centratura" è coperta dal reset, che deve
   tornare al viewBox iniziale.

**Verifiche:**
- `tsc` 0; test di layout 9/9; `validate:i18n` OK.
- Smoke EXIT 0, 117 ✓ e 0 ✗.
  - Multiverso: filtro, focus, anteprima iniziale, Invio sul mondo iniziale verso il titolo.
  - 33/33 link SSR; altezza della sezione 912 → 912.
- Perf: JS critico della home 172,4 KiB; CSS 12,9 KiB; chunk lazy 26,2 KB grezzo / 8,9 KB brotli (prima
  6,4 KB). Budget invariati.
- `audit:a11y`: 50/50 scenari e 0 violazioni in entrambi i temi.
- `audit:contrast`, entrambi i temi: 19.059 testi, 0 insufficienti, 0 da verificare.
  - 2 scenari "anteprima mondo" non sono stati eseguiti con il selettore dell'agente (vedi punto 2 della review).
  - Rieseguiti con gli script ripristinati (`ONLY=multiverso`): 4/4 scenari di contrasto e 2/2 di a11y in entrambi
    i temi, 0 insufficienti e 0 violazioni.
- Filtro a 320 px in fr, de, ja ed es: nessun testo tagliato né uscita dallo schermo.
- Contrasto delle pillole su area scura: testo `#f8fafc` / `#cbd5e1` su `rgb(6 13 24 / .88)`, circa 18:1 / 13:1.

#### Approvazione dell'owner (commit `e69e7b1`)

**Approvato:** revisione grafica M4. Preview `mind-maps-anime-h0gpsg68w`: deployment Vercel `Preview` con sha
`e69e7b13bd9b8629f8446ef32d4fb77f7ef88469`, stato `success`.

**Accettati:**
- JS critico della home 172,4 KiB, CSS 12,9 KiB, chunk lazy del multiverso 8,9 KiB;
- disposizione delle orbite, gerarchia tra mondi disponibili e in arrivo, etichette dinamiche;
- filtri e anteprima iniziale.

Nessuna altra ottimizzazione in M4.

**Conteggio dello smoke (117 contro 141 di M3):** il numero è più basso solo perché è contato in modo diverso.
- 141 contava tutte le righe con ✓, comprese le sotto-verifiche indentate.
- 117 conta solo le righe che iniziano con ✓.
- Con lo stesso metodo la serie è:

  | Momento | Righe con ✓ | Righe che iniziano con ✓ |
  |---|---|---|
  | M3 | 141 | 114 |
  | M4 | 142 | 115 |
  | Correzione del focus | 143 | 116 |
  | Revisione grafica | 144 | 117 |

**Nessun controllo è stato rimosso:**
- Il confronto delle etichette dei controlli tra il log di M3 e quello attuale non ha differenze, a parte 3 righe
  nuove del multiverso: principale, focus e filtro.
- Da `915ff0c` a oggi `scripts/smoke.ts` ha 255 righe aggiunte e 1 rimossa: un commento dell'header, aggiornato per
  includere il link al Multiverso.

**Limiti residui:** questi aggiornano i "Limiti registrati" di M4 sopra; i monogrammi dei mondi in arrivo non ci sono
più, al loro posto c'è il lucchetto.
- **Etichette su mobile:** con 33 mondi a 320–390 px entrano solo 3–6 etichette. Le altre compaiono al passaggio
  del mouse, al focus, con la ricerca e con lo zoom ≥ 1,6; il nome del mondo selezionato è nel pannello.
- **Molti mondi su mobile:** con 50 o più mondi il contenuto cresce oltre il riquadro. A vista intera i nodi
  scendono sotto i 24 px finché non si ingrandisce.
  - Dimensione dei nodi da rivalutare prima di circa 45 mondi.
  - Restano i test a 50, 100 e 400 mondi.
- **Desktop oltre 50 mondi:** i disponibili passano da 72 a 48 px.
- **Annuncio del filtro:** riusa "Mondi trovati: N", che è più adatto alla ricerca che al filtro. Una chiave dedicata
  va valutata con la revisione linguistica.
- **CSS:** resta 0,1 KB di margine.
- **Pillole delle etichette:** colori fissi, corretti perché l'area è sempre scura.

**Rinviato a M9** (oltre all'elenco M4 sopra):
- revisione linguistica delle 5 chiavi nuove (`multiverseFilterLabel`, `multiverseFilterAll`, `multiverseAvailable`,
  `multiverseAvailableWorld`, `multiverseLegendNote`) in es/fr/de/ja;
- testo dell'annuncio del filtro;
- verifica su dispositivi fisici delle etichette mobili e del filtro;
- rivalutazione della dimensione dei nodi prima di circa 45 mondi.

## Piano M5 — Pagine dei mondi, Bento, navigazione, enciclopedie (avviato dall'owner il 14 dicembre 2026)

**Stato di partenza, rilevato su `6ba2c1b`:**
- **Panoramica** (`WorldLandingPage`): titolo SEO in maiuscoletto Cinzel, miniatura della mappa, `FactList` e un
  lungo indice con link interni reali: mappe, regioni, 12 luoghi, 12 personaggi, archi, viaggi, fazioni, abilità.
  Nessuna Hero con artwork, nessuna Bento Grid.
- **Navigazione:**
  - le schede del mondo sono nell'header sticky solo da `md` (decisione M2);
  - su mobile sono solo nel menu ☰.
- **Enciclopedie** (`src/components/archive/`): card in stile legacy, `<select>` nativi o pillole fatte a mano,
  nessun cambio griglia/elenco; anteprima rapida tramite `CardLink` (link reale, clic semplice apre la modale).
- **Schede** (`EntityPage`): `PageShell` legacy, sezioni in elenco verticale. Il grafo delle relazioni è solo nella
  modale lazy.
- **Spoiler:** l'unico filtro è il "momento della storia" della mappa (in memoria). I dati non hanno campi spoiler.
- **Dati:** la pagina mondo carica tutto il dataset (chunk per mondo, `fetchpriority="low"` fuori da `/map`).
- **Budget:** JS critico della pagina mondo 221,6 KiB su 230 (**margine 8,4**); CSS 12,9 su 13.

**Decisioni dell'owner:**
1. Panoramica con Hero V15, statistiche e Bento Grid in alto; sotto, l'indice attuale ristilizzato V15 con tutti i
   link reali (nessuna perdita SEO).
2. H1 con lo stesso testo di oggi: il nome del mondo grande in Cinzel e la parte descrittiva ("Interactive map:
   locations & characters") come riga più piccola dentro lo stesso H1. Title, meta e testo SEO invariati.
3. Su mobile, barra orizzontale scorrevole delle sezioni del mondo sotto l'header, solo nelle pagine dei mondi e non
   sulla mappa. Il menu ☰ resta.
4. Spoiler: nessun nuovo meccanismo in M5. Bento e anteprime mostrano solo contenuti già visibili oggi, verificato
   con test. La preferenza globale e persistente va in M7.

**Sotto-fasi** (commit separati, una alla volta con `frontend-specialist`):
- **M5-A — Panoramica e navigazione mobile.**
  - Hero con l'artwork AVIF esistente (`src/assets/worlds/art/<slug>/hero-*`), fallback sull'anteprima della mappa.
  - "Start exploring" scorre alla Bento con il focus; statistiche dal dataset.
  - Bento: anteprima della mappa in evidenza e moduli personaggi, luoghi, archi, viaggi, fazioni, abilità, con
    termini da `WorldConfig` e solo i dati già presenti nell'indice.
  - Indice ristilizzato.
  - Barra mobile delle sezioni del mondo.
- **M5-B — Elenchi delle enciclopedie.**
  - Intestazione V15 e barra filtri coerente (ricerca, select stilizzate, conteggio).
  - Card adattive: verticali per i personaggi, panoramiche per i luoghi, compatte per fazioni e abilità.
  - Cambio griglia/elenco con `aria-pressed` (stato locale, griglia nel primo render).
  - Anteprima rapida e link alla scheda completa invariati.
- **M5-C — Schede.**
  - Intestazione con ritratto, eyebrow, H1, sintesi e CTA.
  - Sezioni in pannelli (biografia, profilo, fazioni, abilità, archi, luoghi, relazioni con il pulsante del grafo,
    correlati).
  - Stesso contenuto e stessi link di oggi.

**Vincoli:**
- URL, slug, canonical, hreflang, metadata, structured data e indicizzazione invariati;
- nessun dataset modificato; budget invariati (ogni aggiunta al bundle della pagina mondo va compensata o resa lazy);
- sei lingue; primo render identico su server e client;
- nessun 3D in più; mappa interna fuori ambito (M6).

**Gate:**
- **Durante il lavoro:** `npx tsc -b`, `npm run validate:data`, `npm run test:seo`.
- **A chiusura di ogni sotto-fase:** `npm run smoke`, `node scripts/perf-budget.mjs --report`.
- **A chiusura di M5:**
  - `audit:a11y` e `audit:contrast` in entrambi i temi, su tutti i mondi disponibili;
  - confronto degli screenshot con V15 a 320, 390, 768, 1366 e 2560 px;
  - review QA e SEO;
  - confronto dell'inventario SEO (`seo:check` sulla baseline esistente, mai `seo:baseline`).

### Esito M5 (14 dicembre 2026; risultati tecnici e compromessi di performance approvati dall'owner il 15 dicembre)

**Commit:**
- `a0e3313` M5-A: panoramica V15 (Hero con artwork AVIF, H1 diviso, statistiche, Bento) e barra mobile delle sezioni.
- `6ee5ffc` M5-B: elenchi delle enciclopedie (intestazione, barra filtri, conteggio `role=status`, griglia/elenco).
- `df4ab40` M5-C: schede entità (ritratto a sinistra, fatti a tessere, sezioni in pannelli su due colonne da `lg`).
- Commit del gate: correzioni emerse da audit e review, nuovi scenari di contrasto, questo esito.

**Correzioni dal gate:**
- **Contrasto su immagine** (`audit:contrast`, entrambi i temi, 19 scenari falliti alla prima corsa, tutti causati da M5):
  - etichetta «Map» della tessera mappa sopra i pixel non velati della mappa (fino a 1,02:1): il blocco di testo ha ora
    un velo proprio, alto quanto il testo, che resta valido anche quando i titoli vanno a capo;
  - breadcrumb della Hero su mobile (lo scrim mobile è al 40% in alto): banda scura sotto la breadcrumb, solo sotto `lg`;
  - sottotitolo della Hero in accento (4,2–4,49:1 sullo scrim): testo neutro `fg-strong`, trattino decorativo
    nell'accento;
  - tendina della ricerca traslucida (`.panel`) sopra l'artwork: fondo opaco `bg-ink-900`, come il selettore anime;
    sottotitolo dei risultati `ink-200` (la riga attiva era a 3,5:1);
  - tema chiaro, menu aperti: l'ombra `shadow-pop` (nero al 70%) scuriva le etichette d'accento sotto il menu fino a
    3,2:1. `--pop-a` vale 0,7 nel tema scuro e negli scope `.theme-dark`, 0 nel tema chiaro: lì il menu è separato
    solo dal bordo.
- **Link nel testo** (`audit:a11y`, `link-in-text-block`, scheda Akatsuki): in M5-C i nomi linkati erano passati
  all'accento del mondo, che non si distingue dal testo circostante. Ora hanno la sottolineatura permanente
  (`underline underline-offset-2`), perché l'accento cambia per mondo.
- **«1 maps»** sui mondi con una sola mappa (review QA): il conteggio delle mappe nella tessera compare solo se le
  mappe sono più di una. Le chiavi i18n non hanno forme plurali; `modals.locationCount` ha lo stesso limite, che resta
  da M1.
- **Audit esteso, non indebolito:** `audit:contrast` ha ora la panoramica di ogni mondo disponibile (390 e 1366 px) e
  una scheda personaggio per mondo (1366 px). I mondi sono letti da `dist/en/*/map`, senza una lista da mantenere a
  mano; se `dist/en` manca, l'audit lo segnala.

**Risultati finali (stesso albero, dopo le correzioni):**
- `npm run smoke`: EXIT 0, 118 righe che iniziano con ✓ (145 ✓ in totale), 0 ✗. Su M4 erano 117 e 144: il blocco
  «M5-A» aggiunge una riga. Nessun controllo rimosso.
- `seo:check` invariato: 17.267 pagine, 15.896 indicizzabili (3.974 per lingua), 428 canonicalizzate, 1.040.166 link
  interni. Mai eseguito `seo:baseline`.
- `perf:budget` OK, budget invariati:
  - JS critico home 172,6 KiB / 175; mondo 226,4 KiB / 230 (era 221,6 a inizio M5); mappa 514,6 KiB / 540;
  - CSS 13.281 B brotli su 13.312 (**31 B di margine**); DOM massimo 12.508 / 15.500.
- `audit:a11y`:
  - scuro: 50 scenari, 0 violazioni;
  - chiaro: 50 scenari, una violazione `color-contrast` nel drawer «livelli» della mappa (codice non toccato in M5).
    Ripetuto da solo 3 volte: 0 violazioni su 3. È instabilità della misura durante l'animazione del drawer, da seguire
    in M6.
- `audit:contrast`: scuro e chiaro, 109 scenari ciascuno, tutti eseguiti; 0 testi insufficienti e 0 da verificare.
- LCP reale `/en/one-piece` (Chromium, CPU 4×, mediana di 5 a rotazione, build pre-M5 `0aa6961` contro M5):
  - mobile (1,6 Mbps / 150 ms): da 2.708 a 2.788 ms (+80 ms), FCP da 2.684 a 2.788 ms;
  - l'elemento LCP mobile passa dall'anteprima della mappa all'artwork `hero-640x800.avif`; immagini al caricamento da
    39 a 66 KB;
  - desktop (10 Mbps / 40 ms): da 608 a 676 ms (+68 ms); l'elemento LCP resta il titolo (h1);
  - CLS ≤ 0,002 in entrambe le build.
- Screenshot di panoramica (One Piece, Jujutsu Kaisen), elenco personaggi, scheda personaggio, scheda fazione e
  directory dei luoghi:
  - 320, 390, 768, 1366 e 2560 px nel tema scuro; 390 e 1366 px nel tema chiaro;
  - nessun overflow orizzontale della pagina e un solo h1 per pagina.
  - Gli elementi oltre il bordo a 320 px erano card `cv-auto` non ancora renderizzate (dimensione intrinseca
    segnaposto). Lo stesso succede prima di M5; a schermo le card sono nei margini.
- Review:
  - SEO (`seo-growth-engineer`): PASS, nessun blocco;
  - QA (`qa-performance-engineer`): nessun blocco; il bug «1 maps» è corretto, le note sono qui sotto.

**Limiti residui e attività rinviate:**
- **CSS a 31 B dal budget.** M6 (mappa) dovrà compensare ogni classe nuova o recuperare margine prima (unificare i
  `tracking-[…]` arbitrari condivisi con la home; migrare i componenti legacy e poi eliminare le palette).
  Il budget non va alzato.
- **Componenti legacy dentro le schede:** `BattleList`, `FamilyTreeSvg`, `FactionStructure` e `TournamentView` (ink,
  chakra, Cinzel); i badge `bg-chakra-500/20` delle tappe; il bordo hover di `RefLinks`. Da M9, oppure quando
  l'owner lo chiede.
- **Altri residui grafici:** `Badge` con la palette legacy; Cinzel nei titoli di gruppo delle directory e nelle tessere
  `FeaturedStrip`; chip griglia/elenco a 36 px (≥ 24 px, WCAG 2.2 AA rispettato).
- **«Start exploring»** è un `<button>` e prima dell'idratazione non fa nulla; la pagina resta comunque leggibile
  scorrendo. Diventare un `<a href="#world-overview">` cambierebbe il conteggio dei link e il test dello smoke: M9.
- **Tessera mappa del Bento:** finisce con «See all →» come le altre (nota QA, cosmetica).
- **Revisione linguistica (M9):** le chiavi nuove `seoPages.{startExploring,overviewEyebrow,overviewTitle,mapCount}`,
  `nav.worldSections` e `archive.{count,view,viewGrid,viewList}` in es, fr, de e ja.

**Decisioni dell'owner alla chiusura (15 dicembre 2026):**
- **Regola `.claude/rules/frontend.md`:** applicato esattamente il diff proposto, che documenta `WorldSectionBar` nel
  punto «Mobile navigation». Nessun'altra regola, permesso, hook o configurazione protetta è stata toccata.
  `claude:validate` 541 test superati, `claude:bench` senza flag, review `configuration-reviewer`: approve.
- **Titolo della panoramica:** il titolo generico «Your journey starts here» è sostituito da un titolo con il nome
  reale del mondo, sulla stessa chiave condivisa `seoPages.overviewTitle` con il parametro `{{worldName}}` (il titolo
  localizzato del mondo), senza testi nei dataset:
  - it: «Esplora il mondo di {{worldName}}»; en: «Explore the world of {{worldName}}»;
  - es: «Explora el mondo de {{worldName}}»; fr: «Explorez le monde de {{worldName}}»;
  - de: «Entdecke die Welt von {{worldName}}»; ja: «{{worldName}}の世界を探索しよう».
  H1, title, description, canonical, hreflang, slug e dati strutturati invariati.
  Resa su mobile verificata: 120 titoli (10 mondi × 6 lingue × 320 e 390 px), nessun ritaglio né overflow, al
  massimo 3 righe a 320 px (fr «L’Attaque des Titans», de «Fullmetal Alchemist», ja «Solo Leveling»).
  `seo:check` invariato rispetto allo stesso giorno di build: 0 pagine con link diversi su 17.267. Il valore
  1.040.161 contro 1.040.166 dipende dalla rotazione giornaliera della home (Hero e Discover); lo stesso commit
  `54d11ee` dà 1.040.166 il 14 dicembre e 1.040.161 il 15.

**Prima attività tecnica di M6: recupero del margine CSS** (31 B su 13.312 alla chiusura di M5). Budget e
performance guard invariati: nessun aumento e nessun aggiramento. Priorità, in quest'ordine:
1. riuso delle classi esistenti al posto di classi nuove;
2. eliminazione degli stili effettivamente inutilizzati, verificata sul CSS generato;
3. unificazione delle classi arbitrarie equivalenti (per esempio i `tracking-[…]` condivisi con la home);
4. sostituzione progressiva degli stili legacy (`ink`, `chakra`, `panel-soft`) con i token, poi rimozione delle
   palette rimaste senza uso;
5. caricamento differito degli stili specifici, solo dove compatibile con SSR (primo render identico, nessun flash
   senza stile) e accessibilità.

**Da verificare in M6: violazione intermittente `color-contrast` del drawer «livelli» nel tema chiaro.** Comparsa
una volta in `audit:a11y` (1280 px, testo `text-chakra-300` «Naruto»), 0 su 3 ripetendo lo scenario da solo. Va
misurata sia durante l'animazione di apertura sia a fine animazione. Non si considera un falso positivo senza evidenze.

**Attività registrate per M9** (in aggiunta ai limiti elencati sopra, che restano tutti):
- migrazione dei componenti legacy delle schede (`BattleList`, `FamilyTreeSvg`, `FactionStructure`,
  `TournamentView`, badge delle tappe, `RefLinks`, `Badge`);
- «Start exploring» funzionante anche prima dell'idratazione;
- revisione linguistica delle chiavi nuove in es, fr, de e ja, incluso il nuovo titolo della panoramica. Con i nomi
  che iniziano con un articolo il testo approvato non si contrae: «Esplora il mondo di L’Attacco dei Giganti»
  (it, corretto sarebbe «dell’»), «Explorez le monde de L’Attaque des Titans» (fr). Serve una decisione dell'owner
  sul testo, non una correzione nei dataset;
- ottimizzazioni AVIF e LCP (LCP mobile della panoramica +80 ms in M5; decodifica AVIF su dispositivi lenti);
- verifiche su dispositivi fisici (barra delle sezioni, Hero, Bento, schede).

## Piano M6 — Mappe interattive (avviato dall'owner il 15 dicembre 2026)

**Stato di partenza, rilevato su `a41e03f`:**
- **Mappa:** immersiva a tutto schermo.
  - Strumenti in `ToolRail`: barra a sinistra su desktop, barra inferiore su mobile.
  - Livello in una pillola in alto, guida della mappa in alto a destra.
  - Legenda, timeline e percorsi in pillole in basso.
  - Scheda del luogo in `Modal` ancorato, bottom sheet su mobile; accesso 3D dalla scheda luogo (launcher lazy).
- **Funzioni:** cluster e contro-scala dei pin già adattivi allo zoom; nessuna minimappa e nessuno schermo intero.
- **Grafica legacy** (`ink`/`chakra`) in 15 componenti della mappa, dei drawer e della timeline (fino a 26 classi
  per file: `StoryModePanel`, `TimelineBottomSheet`, `MapNode`, `RoutesFloatingPanel`, `FiltersDrawer`…).
- **Mobile in verticale:** la mappa si adatta alla larghezza e lascia fasce vuote sopra e sotto.
- **Budget:** JS della mappa 514,6 KiB su 540 (**margine 25,4**); CSS 13.281 B su 13.312 (**margine 31 B**).
- **Riferimenti registrati per il gate** (scratchpad di sessione, non committati):
  - geometria della mappa a 1366×860 per i 10 mondi: nodi, pin, confini e tracciati di un percorso per mondo.
    Deterministica: due corse identiche byte per byte.
  - latenza delle interazioni (CPU 4×, mobile, mediana di 3): apertura pin 128 ms, zoom 160 ms, entità → mappa
    48 ms, hub → mappa 48 ms.

**Decisioni dell'owner:**
1. **Layout:** resta immersivo con la `ToolRail` attuale; la regola «Map shell» di `frontend.md` è invariata. Si
   rifanno in stile V15, con i token nei due temi, controlli, pannelli, drawer, timeline, stepper e scheda luogo.
2. **Funzioni nuove:**
   - schermo intero con la Fullscreen API, nascosto dove non è supportato;
   - minimappa di React Flow, solo da desktop e richiudibile, tenuta solo se rientra nel budget della mappa;
   - niente bussola decorativa.
3. **Mobile in verticale:** l'inquadratura iniziale riempie l'altezza, centrata, con pan per il resto. Coordinate, pin
   e percorsi invariati: cambia solo la vista iniziale.
4. **Luoghi preferiti:** rinviati a M7, con lo store versionato di My Universe.

**Sotto-fasi** (commit separati, scritture in sequenza):
- **M6-0 — Recupero del margine CSS** (prima attività, decisa alla chiusura di M5). Nell'ordine:
  1. riuso delle classi esistenti;
  2. eliminazione degli stili inutilizzati, verificata sul CSS generato;
  3. unificazione delle classi arbitrarie equivalenti;
  4. sostituzione progressiva degli stili legacy;
  5. caricamento differito degli stili specifici, solo se compatibile con SSR e accessibilità.

  Obiettivo: un margine misurato che finanzi M6, senza cambi visivi (screenshot prima e dopo). Budget invariato.
- **M6-A — Motore della mappa** (`map-engineer`):
  - inquadratura iniziale su mobile in verticale;
  - schermo intero;
  - minimappa (peso misurato);
  - verifica del `color-contrast` intermittente del drawer «livelli» nel tema chiaro, durante e dopo l'animazione,
    senza dichiararlo falso positivo senza evidenze.
- **M6-B — Interfaccia V15 della mappa** (`frontend-specialist`):
  - `ToolRail`, controlli, selettore del livello, indicatore di modalità, breadcrumb del focus, guida;
  - pannelli flottanti di legenda, percorsi e timeline; bottom sheet della timeline; stepper dei percorsi;
    modalità storia; drawer filtri e livelli; scheda del luogo;
  - i simboli narrativi dei pin e i colori per tipo (`LOCATION_TYPE_COLOR`) restano.

**Vincoli:**
- coordinate, percorsi, livelli, marker, cluster e deep link identici;
- nessun dataset modificato; nessun Three.js eager (`validate:3d`, guardia di build, `test:3d`);
- budget invariati; sei lingue; primo render identico su server e client;
- regole `maps.md` e `frontend.md` rispettate (eventuali modifiche solo come diff protetto da approvare);
- touch verificato con test sintetici: i dispositivi fisici restano in M9.

**Gate:**
- **Durante il lavoro:** `npx tsc -b`, `npm run validate:data`, `npm run validate:3d`.
- **A chiusura di ogni sotto-fase:** `npm run smoke`, `node scripts/perf-budget.mjs --report`.
- **A chiusura di M6:**
  - `npm run test:3d`;
  - geometria identica al riferimento sui 10 mondi;
  - `audit:a11y` e `audit:contrast` nei due temi;
  - latenza delle interazioni A/B sugli stessi scenari;
  - screenshot a 320, 390, 768, 1366 e 2560 px e su mobile in orizzontale, confrontati con V15;
  - review QA e verifica in sola lettura del collegamento 3D (`3d-world-engineer`).

### Esito M6 (15 dicembre 2026; approvato dall'owner il 15 dicembre, inclusi i tre punti «Da decidere»)

**Commit:**
- `52f590a` M6-0: recupero del margine CSS, senza cambi visivi.
- `0d56124` M6-A: inquadratura in verticale, schermo intero, minimappa, contrasto del drawer.
- `8d0a218` M6-B1: barra degli strumenti, selettore dei livelli, indicatori, legenda, percorsi, drawer e controlli in
  token V15.
- `30f4563` M6-B2: timeline, stepper dei percorsi, modalità storia, scheda del luogo e guida della mappa in token V15.
- `a262bdf` Correzioni dalla review QA.
- Commit di chiusura: questo esito.

**M6-0 — margine CSS** (CSS bloccante da 13.281 a 12.952 B brotli; margine da 31 a 360 B):
- rimossi `MapControls` e `IconButton`, non montati da nessuna parte;
- riformulati due commenti che facevano generare classi Tailwind inesistenti nel markup;
- `max-w-[48rem]` → `max-w-3xl` e `max-w-[24rem]` → `max-w-sm` (valori identici);
- gli stili del canvas React Flow (override, pin attenuati, controlli, minimappa) sono in `src/styles/map-canvas.css`,
  caricato con il chunk lazy di React Flow. Il canvas monta solo dopo il boot e l'HTML pre-renderizzato non ha nodi
  React Flow; ciò che l'SSR rende resta in `globals.css`;
- 24 screenshot prima/dopo identici al pixel (due temi, 1366 e 390 px; mappa, luogo, grafo delle relazioni, home,
  panoramica, elenco); regole spostate verificate attive a runtime.

**Contrasto intermittente del drawer «livelli» nel tema chiaro: causa trovata, non un falso positivo.**
- Misura: axe `color-contrast` a 0, 50, 100, 200 e 400 ms dall'apertura e a riposo, 20 corse per istante
  (`/en/naruto/map`, 1280 px, tema chiaro).
- Prima: violazioni in 0/20, 8/20, 20/20, 19/20, 0/20 e 0/20 corse. Le intestazioni delle sezioni scendevano a
  2,41:1 (#8a90a3 su #525356) e l'eyebrow a 3,45:1.
- Causa: il pannello `.panel` era traslucido (`ink-900/70`) sopra lo scrim in dissolvenza, sopra una mappa chiara; a
  metà dissolvenza il fondo composto è un grigio intermedio. L'audit lo coglieva solo quando misurava durante
  l'animazione.
- Correzione: pannello del `Drawer` opaco (`bg-overlay`), come vuole `frontend.md` per i pannelli sopra la mappa.
  Dopo: 0 violazioni su 120 campioni; `ONLY='layers drawer'` 6 corse su 6 pulite. L'audit non è stato modificato.

**Mappa:**
- **Telefono in verticale:** la vista iniziale, il cambio di livello e il pulsante «inquadra» riempiono l'altezza,
  centrata, con pan per il resto (`fillHeightViewport` in `mapViewport.ts`). Lo zoom minimo scende sotto 0,2 solo
  quanto serve a vedere per intero la mappa più larga sul lato corto. L'anteprima statica occupa lo stesso rettangolo
  (scarto massimo 0,2 px). Desktop e orizzontale invariati: geometria dei 10 mondi identica byte per byte al
  riferimento, sia nella vista iniziale sia con un percorso aperto (`?route=`).
- **Schermo intero:** ultimo pulsante dei controlli di zoom, su `documentElement` (barra, pannelli e modali restano
  usabili), reso solo dove l'API esiste (non su iPhone Safari) e dopo l'idratazione; etichetta entra/esci.
- **Minimappa:** solo da 1024×600 in su, quindi non sui telefoni in orizzontale; aperta all'avvio da 1280×720,
  altrimenti chiusa; pulsante con `aria-expanded`. Mostra il raster del livello e il riquadro della vista, non i pin.
- **Controlli:** etichette di zoom, inquadra e minimappa nelle sei lingue (prima i tre pulsanti di React Flow erano in
  inglese in ogni lingua); pulsanti a 44 px sotto `md`.
- **Barra degli strumenti desktop:** 32 px più in basso per i quattro pulsanti di zoom; sugli schermi bassi il
  pannello scorre, così ogni strumento resta raggiungibile. Prima, a 844×390, «Aiuto» e «Deseleziona» erano già fuori
  dallo schermo.

**Interfaccia V15** (token semantici al posto di `ink`/`chakra`/`ember`; struttura, ARIA, chiavi i18n, posizioni e
dimensioni invariate):
- barra degli strumenti, selettore dei livelli, indicatore di modalità, breadcrumb del focus;
- `FloatingPanel`, legenda, percorsi, drawer di filtri e livelli, controlli React Flow;
- timeline e bottom sheet, card degli eventi, stepper dei percorsi, modalità storia, scheda del luogo, guida della
  mappa;
- pannelli sopra la mappa opachi (`bg-overlay`); accento `interactive`, percorsi in `brand`;
- testo informativo in `fg`, `fg-muted` solo per icone e righe attenuate (regola di `frontend.md`);
- la card attiva della timeline ha un anello di 2 px e `aria-current`, quindi lo stato non è solo cromatico;
- invariati: simboli narrativi, `LOCATION_TYPE_COLOR`, badge del Poneglyph, ordine di tappe ed eventi, launcher 3D;
- la mappa resta uno scope `.theme-dark`, scura nei due temi del sito. Le primitive condivise `.btn-*`, `.chip` e
  `.panel-soft` sono ancora legacy e migrano con le primitive.

**Risultati finali (albero `a262bdf`):**
- `npm run smoke`: EXIT 0, 145 ✓, 0 ✗.
- `seo:check` invariato: 17.267 pagine, 15.896 indicizzabili, 1.040.161 link interni (stesso valore del giorno, vedi
  M5). Mai eseguito `seo:baseline`.
- `perf:budget` OK, budget invariati:
  - JS critico home 172,7 KiB / 175, mondo 226,5 / 230, mappa 514,7 / 540;
  - CSS 13.012 B brotli su 13.312 (300 B di margine; inizio M6: 13.281, margine 31 B);
  - CSS lazy della mappa 3.051 B brotli.
- `audit:a11y`: 50/50 scenari senza violazioni nel tema scuro e nel chiaro.
- `audit:contrast`: 0 testi insufficienti e 0 da verificare nei due temi.
- `validate:i18n`, `validate:3d`, `tsc -b` OK; `npm run test:3d`: 48/48 (build con le scene 3D attive).
- Geometria della mappa (nodi, pin, confini, tracciati) dei 10 mondi a 1366×860, vista iniziale e `?route=`:
  identica al riferimento registrato su `a41e03f`.
- Latenza delle interazioni A/B (CPU 4×, mobile 412×823, due round alternati da 3 corse, `a41e03f` contro M6,
  mediane):

  | Scenario | `a41e03f` | M6 |
  |---|---|---|
  | apertura pin | 152 e 160 ms | 168 e 152 ms |
  | zoom | 112 e 120 ms | 176 e 176 ms |
  | entità → mappa | 64 e 56 ms | 48 e 64 ms |
  | hub → mappa | 48 e 48 ms | 48 e 48 ms |

  Lo zoom su telefono costa circa 60 ms in più, tutti nel paint (presentation da circa 100 a 165 ms; elaborazione JS
  4–5 ms contro 6–7). Causa: con la vista che riempie l'altezza, lo stesso raster (2977 px) è dipinto a 1532 px di
  larghezza invece di 400 (circa 14 volte i pixel), mentre i nodi visibili scendono da 30 a 26. È l'effetto diretto
  della decisione 3 dell'owner; resta sotto i 200 ms. Desktop non misurato da questo script (vista invariata).
- Screenshot del gate a 320, 390, 768, 1366 e 2560 px e a 844×390, nei due temi (scratchpad, non committati).

**Review:**
- QA: nessun blocco. Corretti 1 (inquadratura dopo una rotazione), 3 (minimappa), 4 (etichette in inglese),
  5 (stato solo cromatico), 6 (`fg-muted` su testo informativo), 7 (schermo intero); 2 (barra fuori schermo su schermi
  bassi, preesistente) mitigato con lo scorrimento.
- 3D (sola lettura): PASS. Nessun import di Three.js fuori dal launcher; il pulsante 3D della scheda luogo è invariato e
  carica il viewer solo al clic. Nota: con la mappa a schermo intero il primo Esc esce dallo schermo intero e il
  secondo chiude il viewer; il pulsante di chiusura funziona sempre.

**Punti sottoposti all'owner (approvati con M6):**
- Su telefono in verticale `?route=` ora inquadra il percorso; prima il fit generale lo sovrascriveva, e su desktop
  succede ancora (comportamento invariato, confermato dalla geometria).
- Il costo di paint dello zoom su telefono (+60 ms) è il prezzo della vista a tutta altezza.
- La minimappa da 1280×720 è aperta all'avvio e copre l'angolo in alto a destra del piano; nessun pin coperto nella
  vista iniziale.
- Restano per M9: test su dispositivi fisici (schermo intero su Safari, rotazione, Esc), migrazione delle primitive
  legacy condivise.

## Piano M7 — Ricerca globale, My Universe, backup, Surprise Me (avviato dall'owner il 15 dicembre 2026)

**Stato di partenza, rilevato su `d1e8be4`:**
- **Ricerca:** la lente compare solo nelle pagine di un mondo e cerca solo nel dataset caricato (`src/lib/search.ts`,
  `GlobalSearchDropdown`, combobox con `aria-activedescendant`). Nessun indice globale.
- **Preferiti e cronologia:** non esistono. L'angolo 44×44 delle card mondo è già riservato al pulsante preferito.
- **Spoiler:** esiste il «momento della storia» (`src/lib/storyMoment.ts`, `filters.untilArcId`), usato da mappa e
  timeline.
- **Archiviazione locale:** lingua, tema e consenso cookie; l'informativa privacy cita solo questi.
- **Budget:** JS critico home 172,7 KiB su 175 (**margine 2,3**), mondo 226,5 su 230 (**3,5**), mappa 514,7 su 540;
  CSS 13.012 B su 13.312 (**300 B**).

**Decisioni dell'owner:**
1. **My Universe** in un pannello laterale aperto da un'icona dell'header e caricato solo al clic: nessun URL nuovo,
   nessun cambio a SEO, sitemap o baseline.
2. **Cronologia** attiva, con un limite di 30 elementi e solo nel browser; si può svuotare e disattivare.
   L'informativa privacy va aggiornata nelle sei lingue: il testo si presenta all'owner prima del commit.
3. **Ricerca** unica in tutte le pagine, home compresa:
   - indice sintetico per lingua generato al build e scaricato all'apertura;
   - contiene nomi, alias e tipo, senza descrizioni;
   - nelle pagine di un mondo quel mondo è il primo gruppo; ⌘K resta.
4. **Surprise Me** nella home e in My Universe:
   - propone mondi, personaggi, luoghi e abilità, solo tra le pagine indicizzabili;
   - rispetta il momento della storia dove è attivo;
   - la scelta avviene dopo l'idratazione.

**Sotto-fasi** (commit separati, scritture in sequenza):
- **M7-A — Ricerca globale** (`frontend-specialist`):
  - indice per lingua al build, caricato su richiesta;
  - risultati per categoria, ranking locale, tolleranza a piccoli errori, accenti e alias;
  - stessa navigazione di oggi verso schede, mappa e modali;
  - nessun JS dell'indice nel critico.
- **M7-B — Preferiti, cronologia, My Universe, backup, Surprise Me** (`frontend-specialist`):
  - store versionato con `useHydrated` e primo render identico;
  - pulsanti preferito su card mondo, schede e scheda luogo;
  - pannello lazy;
  - export/import JSON con schema, versione, dimensione massima, validazione di tipi e ID, niente HTML;
  - informativa privacy da approvare.

**Vincoli:**
- budget invariati: il JS nuovo va in chunk lazy, nella home e nelle pagine mondo entra solo il minimo (pulsanti e
  store);
- primo render identico su server e client; sei lingue; nessun backend, account o dato personale non necessario;
- `audit:contrast` e `audit:a11y` nei due temi; nessun URL nuovo.

**Gate:**
- **Durante il lavoro:** `npx tsc -b`, `npm run validate:i18n`.
- **A chiusura di ogni sotto-fase:** `npm run smoke`, `node scripts/perf-budget.mjs --report`.
- **A chiusura di M7:**
  - `audit:a11y` e `audit:contrast` nei due temi;
  - test mirati: indice (alias, accenti, refusi), import di file malformati, troppo grandi, con HTML o ID sconosciuti;
  - review QA e `security-devops` in sola lettura (storage e input non fidato);
  - latenza dell'apertura della ricerca;
  - screenshot nei due temi.

### Esito M7 (15 dicembre 2026; approvato dall'owner il 15 dicembre)

**Commit:**
- `e2168e6` M7-A: ricerca globale in tutte le pagine, con indice per lingua caricato su richiesta.
- `2280f6c` M7-B: preferiti, cronologia, pannello My Universe, backup, Surprise Me.
- `ce35cfd` Correzioni dalle review QA e `security-devops`, scenari aggiunti agli audit.
- Commit di chiusura: questo esito.

**Ricerca globale (M7-A):**
- lente, «/» e ⌘K in ogni pagina, home compresa; dropdown e client dell'indice in chunk lazy, scaricati al
  passaggio o al focus sulla lente (0 richieste prima dell'intento, verificato da `smoke`);
- indice sintetico per lingua SEO generato al build (`scripts/search-index.ts`, plugin Vite): nomi, alias, tipo e
  slug, senza descrizioni; ogni URL è verificato con `resolveSeoPath`; 4.102 voci per lingua; brotli it 63,8 KB, en
  48,8, es 64,4, fr 64,8 (obiettivo ~60 KB superato su it/es/fr perché ogni indice contiene anche i nomi inglesi);
  de e ja usano l'indice en, che contiene anche i loro nomi;
- ranking: accenti, alias, un refuso (Damerau-Levenshtein), il mondo corrente per primo nelle sue pagine;
- latenza (telefono 412 px, CPU 4×, rete 1,6 Mbps / 150 ms, mediana di 3): campo pronto 428 ms e primo risultato per
  «itachi» 1.839 ms a freddo; 294 / 1.721 ms dopo il prefetch da hover o focus.

**My Universe (M7-B):**
- store solo nel browser (`animapverse.myUniverse.v1`), letto dopo l'idratazione: primo render identico;
- preferiti in cinque categorie: card mondo (pulsante 44×44 fratello del link), schede di personaggi, luoghi,
  fazioni e abilità, scheda del luogo sulla mappa;
- cronologia delle ultime 30 pagine, attiva per default, svuotabile e disattivabile (spegnerla la svuota); la stessa
  pagina in un'altra lingua è una sola voce;
- pannello laterale lazy dall'icona dell'header (primitiva `Drawer`), senza nuovi URL;
- backup JSON: export locale; import trattato come input non fidato (dimensione massima prima della lettura, schema
  e versione esatti, charset e ID noti tramite l'indice, percorsi relativi ricostruiti dagli helper, limiti, solo
  oggetti nuovi); l'import unisce, non sovrascrive mai;
- Surprise Me nella Hero e nel pannello: scelta al clic dopo l'idratazione, solo pagine indicizzabili (marcatore
  calcolato al build con `isIndexable`), rispetta il momento della storia; se il momento è attivo ma il suo mondo non
  è in memoria propone solo mondi.

**Correzioni dalle review:**
- `security-devops` (nessun problema critico o alto): lo store non sovrascrive più dati salvati che non riesce a
  leggere (chunk del validatore non scaricato, formato più recente); href dell'indice validati anche a runtime; filtro
  sugli eventi `storage`; revoca dell'URL del backup differita;
- QA: momento della storia rispettato fuori dalla pagina del mondo; cronologia senza doppioni tra lingue; «/» e ⌘K
  inattivi con un dialogo modale aperto; Esc riporta il focus sulla lente; ricerca e pannello si chiudono a ogni
  navigazione, avanti/indietro compresi; scenario Surprise Me in `smoke`; test del filtro anti-spoiler sul dataset
  Naruto. Ogni nuovo test è stato verificato fallire sul comportamento precedente.

**Header:** l'icona di My Universe ha preso il posto dell'icona «About» (About resta nel footer, anche in quello
sottile di `/map`, e nel menu ☰). Un'icona in più fa comparire «Altro» a 1366 px su molte pagine: misurato su 3 delle 5
rotte di `smoke` e, sulle mappe, su 9 dei 10 mondi in almeno una lingua (su 7 dei 10 compare già oggi). «Segnala»
resta nell'header perché il footer sottile di `/map` non lo contiene.

**Verifiche (stato `04b8327d1eedb562acaa`, poi commit `ce35cfd`):**
- `npx tsc -b` pass; `npm run validate:i18n` exit 0;
- `scripts/test-search-index.ts` e `scripts/test-my-universe.ts` pass;
- `npm run smoke` EXIT 0, 148 ✓ (nuovi: ricerca globale, My Universe, Sorprendimi);
- `perf:budget` OK: home 173,7 KiB su 175 (margine 1,3), mondo 227,7 su 230 (2,3), mappa 515,9 su 540; CSS 13.070 B
  su 13.312 (242 B). Budget invariati;
- `audit:a11y` 53/53 scenari, 0 violazioni, nei due temi (nuovi: ricerca globale dalla home, pannello My Universe
  desktop e mobile);
- `audit:contrast` 113/113 scenari, 0 testi insufficienti, nei due temi (nuovi: ricerca globale, pannello);
- screenshot della ricerca e del pannello nei due temi a 1366 e 390 px (nello scratchpad, non committati).

**Limiti e rischi residui:**
- margini di budget sottili: home 1,3 KiB, CSS 242 B;
- il dropdown della ricerca resta un componente legacy (`bg-ink-900`, scuro anche nel tema chiaro; contrasto
  conforme): da migrare con gli altri legacy in M9; anche `ToggleRow` usa ancora la palette legacy;
- personaggi senza `arcIds` e abilità senza utilizzatori non vengono proposti da Surprise Me quando il momento della
  storia è attivo (scelta prudente anti-spoiler);
- un preferito il cui slug venisse ritirato resta visibile come slug, senza link, e si può rimuovere.

**Punti sottoposti all'owner** (tutti approvati il 15 dicembre: M7, header, testo privacy e cookie applicato nelle
sei lingue, i due script in `package.json` senza cambiare la catena di `build`):
1. testo aggiornato di informativa privacy e cookie policy (sei lingue) per preferiti e cronologia: non ancora
   applicato, in attesa di approvazione;
2. header: icona About sostituita da My Universe, «Segnala» mantenuto;
3. `package.json` (file protetto): aggiungere `test:search-index` e `test:my-universe` agli script, ed eventualmente
   alla catena di `build`.

## Piano M8 — Novità, Roadmap, community, PWA (avviato dall'owner il 15 dicembre 2026)

**Decisioni dell'owner:**
1. **URL indicizzabili:** `/{lang}/whats-new` e `/{lang}/roadmap` in it/en/es/fr, con canonical, hreflang e sitemap; un
   test impedisce che un mondo usi gli stessi nomi; `seo:check` deve passare senza aggiornare la baseline
   (aggiornarla è una decisione separata dell'owner).
2. **Novità:** solo aggiornamenti reali e pubblicati, ricavati dalla storia di `main`, in un file strutturato letto al
   build; il testo nelle sei lingue si presenta all'owner prima del commit.
3. **Partner:** rimandato finché l'owner non fornisce URL reale, condizioni e testo di disclosure; nessun segnaposto.
4. **PWA, «SW prudente»:** solo produzione; navigazioni dalla rete con pagina offline di riserva; cache solo degli
   asset con hash, versionata; nessun precache di mappe, mondi o scene; aggiornamento automatico a ogni deploy; mai
   in cache form o API esterne.

### Esito M8 (15 dicembre 2026; approvato dall'owner il 15 dicembre)

**Commit:**
- `df22977` M8-A: hub Novità + Roadmap, footer con la colonna Community, link della home alla Roadmap.
- Commit M8-B: service worker prudente, correzioni dalle review e questo esito.

**Novità e Roadmap (M8-A):**
- due URL indicizzabili per lingua SEO in un unico chunk lazy con due tab (link reali, `aria-current`); de e ja
  usano gli URL inglesi;
- Novità: 8 aggiornamenti reali di `main` (`src/data/updates.ts`), testi approvati dall'owner nelle sei lingue in
  `src/pages/updatesTexts.ts`, fuori dalle risorse i18n per non pesare sul JS della home (completezza verificata da
  `test:seo`);
- Roadmap: mondi pubblicati e in programma, tutti link reali; il blocco «In arrivo» della home è sostituito da un
  link alla Roadmap (i 23 mondi in arrivo sono `noindex`: nessuna perdita di link utili, profondità da 1 a 2);
- header: «What's New» da 1024 px in su e nel menu ☰; footer a colonne Explore / Project / Community (Discord,
  «Segnala un errore», «Suggerisci un mondo», questi due aprono il modulo di segnalazione esistente);
- correzione WCAG 2.4.11 trovata dall'audit: sotto 768 px il controllo con il focus poteva restare sotto la barra
  mobile fissa (`scroll-padding-bottom` su `#app-scroll`).

**Service worker (M8-B):**
- `dist/sw.js` generato al build client di produzione (`scripts/vite/serviceWorkerPlugin.ts`), registrato da
  `src/main.tsx` dopo `load`; mai in dev né in SSR;
- navigazioni sempre dalla rete (navigation preload), risposte intatte (404 compresi), nessun HTML in cache; solo se
  la rete fallisce: pagina offline sintetica (503, `no-store`, `nosniff`, CSP propria senza `unsafe-inline`, nessuno
  script), lingua dal prefisso dell'URL, testi in `src/pwa/offlineTexts.ts`;
- cache `amv-assets-<hash del build>` solo per GET same-origin `/assets/<nome>-<hash>.(js|css|woff2)`, cache-first,
  massimo 80 voci, scrittura in background e mai bloccante; immagini, `/assets/worlds/**`, mappe, 3D, JSON,
  cross-origin (Web3Forms), non-GET e Range non passano dalla cache;
- `skipWaiting` + `clients.claim`; `activate` elimina le altre cache `amv-*`;
- kill-switch: build con `VITE_SW_KILL=1` (variabile Vercel dell'ambiente Production + redeploy) → `sw.js` che
  svuota le cache e si disregistra, e il sito smette di registrarlo (`docs/ARCHITECTURE.md`).

**Correzioni dalle review (in sola lettura):**
- `security-devops` (nessun problema critico o alto): cache mai fatale; sostituzione letterale dell'URL nel link
  «Riprova» e una sola barra iniziale (niente link verso altri siti); CSP della pagina offline più stretta;
  risposte reindirizzate escluse dalla cache;
- QA: `test:3d` blocca il service worker nei suoi contesti (misurano la rete e usano `route.abort`, che non vede le
  richieste del service worker), come i 6 scenari di rete di `smoke`; test di cache-first reale, risposte non
  `basic`, rete assente, navigation preload; registrazione anche se `load` è già passato;
- SEO: test dei nomi riservati esteso a tutte le pagine statiche.
Ogni nuovo test di `scripts/test-sw.ts` è stato verificato fallire su una versione rotta del service worker.

**Verifiche (stato `df5675077bcd19e8ef8e`):**
- `npx tsc -b` pass; `npm run test:seo` 32 test; `scripts/test-sw.ts` pass;
- `npm run test:3d` 48/48;
- `npm run smoke` EXIT 0, 154 ✓, 0 ✗ (nuovi: hub Novità + Roadmap, service worker);
- `seo:check` OK: 17.275 pagine, 15.904 indicizzabili (+8), 8 note «nuovo gruppo», baseline non aggiornata;
- `perf:budget` OK: home 174,8 KiB su 175 (**margine 0,2**), mondo 228,8 su 230, mappa 517,0 su 540; CSS 13.103 B
  su 13.312. Budget invariati;
- `audit:a11y` 56/56 scenari, 0 violazioni, nei due temi (nuovi: Novità, Roadmap, Roadmap mobile); lo scenario
  «footer: navigazione da tastiera @390» falliva prima della correzione dello `scroll-padding`;
- `audit:contrast` 117/117 scenari, 0 testi insufficienti, nei due temi (nuovi: Novità, Roadmap); 1 testo «da
  verificare a mano» (vedi rischi), per cui lo script esce con codice 1;
- screenshot di Novità e Roadmap nei due temi a 1366 e 390 px e della pagina offline (nello scratchpad, non committati).

**Limiti e rischi residui:**
- margine del JS della home quasi esaurito (0,2 KiB): M9 deve recuperare spazio prima di aggiungere codice eager;
- «What's New» non è nell'header tra 768 e 1023 px (solo footer e menu);
- testi de/ja delle Novità da far rivedere a un madrelingua; i testi delle Novità e della pagina offline sono fuori
  da `validate:i18n` (completezza delle Novità controllata da `test:seo`);
- `perf:interactions` e Lighthouse ora girano con il service worker attivo: i confronti con la baseline M1 in M9 vanno
  letti tenendone conto;
- `audit:contrast` segnala 1 testo «da verificare a mano» (nota del mondo Naruto sul bordo del pannello di ricerca a
  390 px, sfondo non determinabile): verificato conforme nello scenario «landing Naruto»; l'audit esce con codice 1;
- comportamento del service worker su Vercel (CSP reale, offline) da verificare a mano sulla Preview;
- pagina Partner rimandata (decisione dell'owner).

**Punti per l'owner** (M8 approvato il 15 dicembre; le proposte sui file protetti restano in sospeso, non applicate):
vedi il report di chiusura M8 (diff proposti per file protetti: `package.json` `test:sw`,
`vercel.json` `Cache-Control` per `/sw.js`, `scripts/seo-baseline.ts` gruppi delle pagine statiche; riga facoltativa
nella cookie policy sulla cache tecnica).

### Interventi dopo l'approvazione di M8 (15 dicembre 2026, autorizzati esplicitamente dall'owner)

**Applicati:**
1. `package.json`: script `test:sw` (fuori dalla catena di `build`).
2. `vercel.json`: `Cache-Control: no-cache` per `/sw.js`; le intestazioni globali (CSP compresa) restano invariate.
3. `scripts/seo-baseline.ts`: `groupOf` ricava le pagine statiche da `STATIC_PAGES`; Novità e Roadmap sono nel gruppo
   `<lingua>|-|static` invece di comparire come mondi. Test di regressione in `test-seo` (ogni pagina statica in ogni
   lingua SEO), verificato fallire con la lista precedente. Soglie invariate, baseline non rigenerata: `seo:check`
   non mostra più le 8 note «nuovo gruppo».
4. Cookie policy, sei lingue: un paragrafo nella sezione 1 («Cosa sono i cookie») descrive la cache tecnica del
   service worker (solo file tecnici; niente pagine né dati personali; versioni precedenti eliminate a ogni
   aggiornamento; cancellabile dalle impostazioni del browser). Volutamente fuori dall'elenco della sezione 2, che
   cita l'esenzione dal consenso dell'art. 122: nessuna nuova affermazione legale. Versione del consenso (2) e data
   «Ultimo aggiornamento» invariate.

**Caso indeterminato di `audit:contrast` (nota del mondo Naruto, ricerca aperta a 390 px):**
- causa: l'audit scorre a passi dell'85 % dell'altezza; con il footer più alto, la nota (115 px) cade in ogni
  passaggio a cavallo del pannello di ricerca o della barra in basso, quindi lo sfondo resta indeterminato;
- misura diretta sui pixel reali con la nota nella fascia libera: 16,90:1 (scuro) e 14,46:1 (chiaro), minimo 4,5:1;
- correzione dell'audit approvata dall'owner e applicata (`scripts/a11y-contrast.mjs`): un secondo giro sfalsato di
  mezzo passo, solo quando restano testi «da verificare» dopo il primo; nessuna eccezione per pagina o testo;
- risultato: `audit:contrast` exit 0 nei due temi, 117/117 scenari, 25.860 testi controllati (prima 25.683), 0
  insufficienti, 0 da verificare; test dell'audit (`a11y-contrast-scan`, `a11y-own-checks`) 36/36.

**Verifiche (stato `68cbda232b96862de69d`):** JSON di `vercel.json` valido; `validate:i18n` exit 0; `tsc -b` pass;
`test:seo` 32 test; `test:sw` pass; `test:ci-scope` 9/9; `claude:validate` exit 0; `npm run smoke` EXIT 0, 154 ✓,
0 ✗; `seo:check` OK (15.904 indicizzabili, nessuna nota); `perf:budget` OK con budget invariati (home 174,8 KiB,
mondo 228,8, mappa 517,0, CSS 12,8 KiB); `audit:a11y` della cookie policy senza violazioni nei due temi; review
indipendente `security-devops` dei file protetti senza problemi critici o alti.

### Interventi documentali finali di M8 (15 dicembre 2026, autorizzati dall'owner)

L'owner ha approvato in via definitiva la correzione di `audit:contrast` e i risultati del commit `30a0a28`.

**Applicati, nelle sei lingue:**
1. Cookie policy: data «Ultimo aggiornamento» portata al 15 dicembre 2026 (data effettiva delle modifiche).
2. Informativa privacy, sezione 2 («Tipologie di dati trattati»): voce «Risorse tecniche memorizzate localmente» sul
   service worker, coerente con la cookie policy e con il codice (solo file tecnici `js`/`css`/`woff2` con hash, nessun
   dato personale né pagina visitata, nulla trasmesso al Titolare o a terzi, versioni precedenti eliminate agli
   aggiornamenti, cancellabile dalle impostazioni del browser). Nessuna base giuridica aggiunta in sezione 3.
- Versione del consenso invariata (2). La data «Ultimo aggiornamento» dell'informativa privacy resta 16 giugno 2026:
  non era tra gli interventi autorizzati (decisione dell'owner).
- In giapponese «ブラウザ» uniformato a «ブラウザー» nel paragrafo della cookie policy, come nel resto del testo.

**Verifiche:** `validate:i18n` exit 0; `tsc -b` pass; `npm run build` EXIT 0 (`test:seo` 32, `i18n:audit`, `seo:check`
OK con 15.904 indicizzabili, `perf:budget` OK: home **174,9 KiB su 175, margine 0,1**, mondo 229,0, mappa 517,1);
`audit:a11y` delle pagine privacy e cookie policy senza violazioni nei due temi; testi presenti nell'HTML prerenderizzato.
Riutilizzati, perché il solo testo dei documenti legali non li tocca: smoke di `981151e` (154 ✓), audit completi di
`30a0a28`, `test:3d` di M8-B.

**Controllo manuale del service worker:** registrato come obbligatorio prima del rilascio in «Gate tecnici»; NON
ancora eseguito.

### Chiusura definitiva della fase M8 (15 dicembre 2026, richiesta dall'owner prima di M9)

**Applicati:**
1. Informativa privacy: data «Ultimo aggiornamento» portata al 15 dicembre 2026 nelle sei lingue (il contenuto era
   cambiato con la voce sul service worker; supera la nota precedente sul 16 giugno). Versione del consenso invariata (2).
2. `scripts/check-sw.ts` (nuovo, fuori dalla build e da `package.json`): verifica Playwright del service worker su
   una build di produzione servita da `preview:static`. Uso: `PORT=4173 npm run preview:static`, poi
   `npx tsx --tsconfig scripts/tsconfig.json scripts/check-sw.ts` (`BASE` per un altro indirizzo). Le richieste a
   Web3Forms sono intercettate (nessun invio reale); la simulazione di nuovo deploy e kill-switch riscrive
   temporaneamente `dist/sw.js` e lo ripristina sempre.
3. Extra richiesto dall'owner: scroll-spy dell'header sulla home. Le voci Home / Mondi / Multiverso / Scopri si
   illuminano in base alla sezione in vista (`aria-current="location"` per le sezioni, `page` per Home in cima). Il
   modulo `src/components/layout/homeScrollSpy.ts` è caricato con `import()` solo sulla home, dopo il mount; il
   primo render resta identico tra server e client. Nuovo scenario smoke «scroll-spy home»; l'asserzione di
   «header sezioni» ora attende Scopri attiva dopo il clic (comportamento voluto).

**Controlli del service worker (PIANO «Gate tecnici»), eseguiti il 15 dicembre 2026 in locale, 12/12 sulla build finale** (`preview:static`
su `dist/` di produzione, Chromium/Playwright; le intestazioni sono quelle di `vercel.json` emulate da
`serve-static`, non quelle reali di Vercel):

| Controllo | Esito |
|---|---|
| SW-1 `/sw.js` registrato con scope `/`, controlla la pagina | SUPERATO |
| SW-2 `/sw.js`: 200, `text/javascript`, `Cache-Control: no-cache`, CSP uguale a quella delle pagine, `nosniff` | SUPERATO (emulazione locale) |
| SW-3 una sola cache `amv-assets-<12 hex>` | SUPERATO |
| SW-4 solo file `/assets/…-<hash>.(js\|css\|woff2)` dello stesso dominio, presenti in `dist/assets`, status 200 (42 voci dopo home, mondo, scheda, mappa, ricerca aperta con indice, hub, pagine legali, 404, modulo di segnalazione) | SUPERATO |
| SW-4b nessuna pagina visitata, JSON/risposta API, query string, immagine, risorsa di altri domini o chiave di `localStorage` in cache | SUPERATO |
| SW-5 offline: `/it/…`, `/fr/…`, `/en/…` già visitate → pagina offline localizzata (503), nessuno script, CSP propria senza `unsafe-inline`, 0 errori CSP in console (le pagine visitate non sono in cache) | SUPERATO |
| SW-6 di nuovo online: la pagina vera si carica (200, un `h1`) | SUPERATO |
| SW-7 URL inesistente → 404 con il service worker attivo | SUPERATO |
| SW-8 modulo di segnalazione inviato dall'interfaccia: POST a Web3Forms non passa dal service worker né finisce in cache (risposta simulata da Playwright) | SUPERATO (consegna reale a Web3Forms NON verificata) |
| SW-9 nuovo deploy simulato (VERSION diversa + `registration.update()`): nuova cache, la precedente eliminata | SUPERATO (simulato) |
| SW-10 kill-switch simulato: nessuna registrazione, nessuna cache `amv-*` | SUPERATO (simulato) |
| SW-4c canarini: un asset `/assets/…-<hash>.js?canary=1`, un'immagine con hash di `/assets/` e `/sitemap.xml` richiesti dalla pagina non finiscono in cache | SUPERATO dopo la correzione qui sotto (FALLITO sulla build precedente) |
| Test mutante: un service worker che mette in cache tutto fa fallire SW-4 e SW-4b | SUPERATO (il controllo non passa a vuoto) |

**Controlli falliti e corretti:** la review `security-devops` ha rilevato che il service worker ignorava la query
string. Un asset con hash richiesto con `?…` finiva in cache con la query: non sono dati personali, ma non
corrispondeva a quanto documentato. Il canarino SW-4c lo ha confermato sulla build precedente (1 voce in cache).
- Correzione in `scripts/vite/serviceWorkerPlugin.ts`: un URL con query non è mai servito né messo in cache.
- Nuovo caso in `scripts/test-sw.ts`, verificato fallire senza la correzione.

**Controlli falliti ancora aperti:** nessuno.

**Ancora da eseguire** (non verificabili dalla sessione: Preview protette da SSO):
- intestazioni reali di `/sw.js` e CSP servite da Vercel su una Preview;
- pagina offline e assenza di errori CSP con le intestazioni reali di Vercel;
- invio reale del modulo di segnalazione a Web3Forms con il service worker attivo;
- sostituzione della cache dopo un deploy reale (Preview → Preview successiva);
- Safari iOS e Chrome Android reali.

**Verifiche dello stato finale:**
- `npm run smoke` EXIT 0 (155 ✓, 0 ✗, incluso il nuovo scenario «scroll-spy home»), con build completa: `validate:*`, `tsc -b`, `test:seo`, `i18n:audit`, `seo:check` e
  `perf:budget` OK. Home **179.188 B brotli su 179.200** (175,0 KiB, margine **12 B**), mondo 229,0, mappa 517,2,
  CSS 12,8.
- `audit:a11y` completo: 56/56 scenari, 0 violazioni in entrambi i temi (home, privacy, cookie policy comprese).
- `audit:contrast` sugli scenari home, privacy e cookie: exit 0 in entrambi i temi, 0 insufficienti, 0 da verificare.
- `check-sw` sulla build finale: **12/12 superati** (44 voci in cache, 0 fuori regola, 0 canarini in cache); `test:sw`
  superato; `validate:i18n` exit 0.

**Review indipendenti finali:**
- `qa-performance-engineer`: approva con note. Recepite: commento di `check-sw` più preciso; SW-8 fallisce se il
  modulo non è raggiungibile dall'interfaccia; ripristino di `dist/sw.js` anche con Ctrl+C.
  Nota aperta (decisione di design): quando una sezione è attiva, Home perde `aria-current="page"`; resta una
  sola voce evidenziata.
- `security-devops`: nessun problema critico o alto. Recepiti:
  - query string esclusa dal service worker;
  - SW-9/SW-10 non eseguibili in locale contano come fallimento;
  - SW-8 verifica che la richiesta intercettata contenga il testo inviato;
  - canarini SW-4c;
  - ogni dominio diverso dal sito e da Web3Forms è bloccato durante il controllo;
  - `dist/` risolto dalla posizione dello script.

**Bundle iniziale della home** (analisi di `qa-performance-engineer`, solo proposte, nulla applicato). Il critico è
l'entry (164,1 KB brotli) più il chunk della lingua (15,1 KB).
- Moduli principali:
  - react-dom ≈ 37,8;
  - `src/data/worlds.ts` ≈ 20,0;
  - i18next ≈ 15,5;
  - risorse `it` ≈ 15,1;
  - react-router ≈ 11,5;
  - `seo/strings.ts` ≈ 6,3;
  - `utils/localization.ts` ≈ 6,0;
  - `lib/tagLabels.ts` ≈ 4,3.
- Proposte:
  - **P1** runtime SEO di `<Seo>` caricato in differita, nell'effetto dopo l'idratazione: **−10,8 KB, misurato**.
    Rischio medio (strato SEO, T3); va misurato l'effetto sulle pagine mondo (229,0 su 230).
  - **P2** `config` dei mondi fuori dal registro eager: **−12,1 KB, misurato**. Rischio medio-alto, file condivisi.
  - **P3** risorse UI divise in nucleo + pagine: −3,4 KB con le sole pagine legali, fino a −11,5. Calcolato, non
    misurato in build. Tocca il validator protetto.
  - **P4** tabelle di etichette (tag, razze) per lingua: circa −3/−5 KB, stima.
  - **P5** voci minori (ricerca locale del catalogo, consenso lazy): stima.
- P1+P2 insieme: 151,8 KB (−23,1, misurato).
- Ordine consigliato: P1, poi la parte legale di P3, P2 in una milestone successiva.
- **Con 12 B di margine, qualunque nuovo byte nel critico della home fa fallire `perf:budget`: almeno P1 va applicata
  prima di aggiungere funzioni alla home.** (P1 applicata: vedi sotto.)

### Ottimizzazione P1 del bundle della home (15 dicembre 2026, approvata dall'owner: «Applica P1»)

**Applicata:**
- Il runtime SEO del client (`resolveSeoPath`, `buildPageMeta`, `buildTabTitle`, `applyHead` e i moduli che
  trascinano: stringhe, descrizioni, indici di traduzione) esce dall'entry.
  - `<Seo>` lo carica con `import('@/seo/runtime')` nell'effetto, dopo l'idratazione, e scarta un caricamento
    superato da una navigazione successiva.
  - La logica è la stessa, spostata in `src/seo/runtime.ts`; `entry-server` e il prerender non cambiano.
- `worldHasCategory` è ora in `src/seo/categories.ts`. `metadata.ts` lo importa e lo riesporta, così gli altri
  import non cambiano; l'header lo prende da `categories.ts`.

**Verifiche:**
- `tsc -b` pulito; `test:seo` superato.
- `npm run smoke` EXIT 0 (155 ✓, 0 ✗), con build completa:
  - `seo:check` OK (17.275 pagine, 15.904 indicizzabili);
  - `perf:budget` OK.
- JavaScript critico (brotli):

  | Tipo di pagina | Prima | Dopo | Budget |
  |---|---|---|---|
  | home | 175,0 | **164,3** (`/it`: 168.235 B, margine **10.965 B**) | 175 |
  | mondo | 229,0 | 229,2 | 230 |
  | mappa | 517,2 | 517,3 | 540 |

  Il nuovo chunk condiviso `metadata` è precaricato dalle pagine dei mondi.
- Ricostruzione completa del commit precedente confrontata con P1 su 17.276 file HTML: `<head>` (esclusi i tag
  `modulepreload`/`script` dei moduli e gli hash degli asset) e `<body>` **identici byte per byte**.
- Navigazione SPA con Playwright su 7 rotte (mondo, categoria, scheda, 404, about, mappa `/it`, home): canonical,
  robots, description e hreflang dopo la navigazione client uguali all'HTML prerenderizzato; 0 errori di pagina.
- Compromesso noto: durante la navigazione SPA il `<head>` si aggiorna un attimo dopo (il tempo di un `import()`,
  in cache dopo la prima volta). Non tocca l'HTML servito ai crawler.
- Review indipendente `seo-growth-engineer`: approva con note.
  - Verificati: metadati solo da `buildPageMeta`, sicurezza SSR, 404, nessun import circolare, gestione delle
    navigazioni rapide.
  - Note recepite: documentazione aggiornata (`docs/ARCHITECTURE.md`, `docs/SEO.md`); compromesso del chunk non
    caricato annotato in `Seo.tsx`. Se manca la rete, il `<head>` resta quello della pagina precedente fino alla
    navigazione successiva; l'HTML servito ai crawler non cambia.
  - Lasciata aperta: retry o `vite:preloadError`, da valutare in M9.
- Non eseguiti:
  - `perf:interactions` e Lighthouse (non sono gate; da includere nel confronto M9 con la baseline M1);
  - audit a11y: l'interfaccia non è cambiata.

## Esito M9: regressione completa (15 dicembre 2026; avviato dall'owner, in attesa della sua revisione)

Report completo con la tabella M1 → M9: `docs/redesign-v15/baseline/2026-12-15-M9-regression.md`. La baseline M1 non
è stata modificata; budget e baseline SEO invariati.

**Interventi**
- **Runtime SEO** (`Seo.tsx`): `import()` in cache con retry limitato (600 ms e 3 s), poi riprova alla navigazione
  successiva o all'evento `online`. Un ticket a livello di modulo fa scrivere la head solo all'ultima richiesta:
  copre chunk lenti, navigazioni rapide, smontaggio e cambio lingua. Gli errori di `syncHead` non vengono ritentati.
- **Prova delle protezioni:** smoke "runtime SEO: retry" e "navigazioni rapide". Il secondo trattiene il chunk finché
  le tre navigazioni non sono partite e registra ogni scrittura di `document.title`.
  - Controllo negativo: senza il ticket lo smoke fallisce con 3 scritture obsolete.
- **Server e prerender invariati:** head e body identici su 17.276 pagine.
- **Bundle della pagina mondo:** `src/seo/pages.ts` è stato separato da `metadata.ts` (riesportato). JS critico mondo
  229,2 → 219,9 KiB; home 164,5 KiB, P1 preservato.
- **Analisi del resto del bundle:** le altre proposte (chunk di rotta a bassa priorità, split di `EntityImage` e
  `SeoPageSwitch`, sezioni della home lazy) non sono consigliate. Il chunk `WorldRoute` non è in modulepreload (vedi
  "Decisioni aperte").
- **Voci M9 registrate:**
  - componenti legacy migrati ai token semantici;
  - "Start exploring" diventa un link reale prima dell'idratazione (Ctrl/⌘-click nativo);
  - puntatore del multiverso: il rilascio fuori dall'area e il puntatore ibrido azzerano il gesto, compresi il pan
    in coda e il pinch;
  - correzioni linguistiche fr/ja.
- **Esito della `/code-review`, tutte le correzioni applicate:**
  - testo informativo da `text-fg-muted` a `text-fg` (regola `frontend.md`);
  - titolo dei risultati di ricerca in `text-fg-strong`;
  - codice morto rimosso.
- **`perf:interactions`:** lo scenario `entity:search-open` riconosce anche il pulsante della ricerca globale (M7).

**Controlli eseguiti sull'albero finale (risultati reali)**
- **Smoke e build:** smoke 157 ✓ 0 ✗.
  - `perf:budget` OK: home 164,5, mondo 219,9, mappa 508,1, CSS 12,8 KiB, DOM 12.516.
  - `seo:check` OK: 17.275 pagine, 15.904 indicizzabili.
- **Accessibilità e contrasto:** `audit:a11y` 56/56 con 0 violazioni; `audit:contrast` 117/117 con 0 testi
  insufficienti, in entrambi i temi.
- **Altri gate:**
  - `check-sw` 12/12, `test:sw` OK, `test:3d` 48/48;
  - `claude:validate` 541, `test:ci-scope` 9/9;
  - `social:validate` 141 + 34 test, `social:agent:dry` OK;
  - `validate:data` e `validate:i18n` OK.
- **Review e audit:**
  - `/security-review`: nessuna vulnerabilità sopra soglia;
  - `/audit-animapverse release`: tutti i passi verdi;
  - review indipendente finale `qa-performance-engineer`: GO per M10, nessun blocco; note recepite (scenario smoke reso
    discriminante, misure A/B ripetute con le chiavi di consenso corrette).
- **Informativa privacy:** data 15 dicembre 2026 in tutte e 6 le lingue, coerente con l'ultima modifica dei testi
  legali (testo SW, M8). In M9 nessun testo legale è cambiato.

**Peggioramenti misurati** (non sono gate; dettagli e cause nel report)
- **Lighthouse mobile simulato:**
  - home 84 → 77;
  - overview One Piece 73 → 70;
  - mappa 66 → 58 (TBT 120 → 307 ms).
- **Mappa su telefono (LCP reale):**
  - l'anteprima arriva +536 ms più tardi;
  - il raster completo diventa l'LCP finale (~9,2 s in throttling), effetto dell'inquadratura verticale M6.
- **`map:zoom-in`:** 104 → 168 ms (+64 ms, sotto i 200 ms). Contano l'inquadratura M6 e più JavaScript per ogni zoom.
- **`map:pin-open`:** +16-24 ms.

**Miglioramenti**
- JS critico della home −6,1 KiB rispetto a M1.
- DOM massimo 14.103 → 12.516.
- LCP reale dell'overview −252 ms.
- `menu-open` e `nav-related` −8 ms.
- Più copertura di a11y, contrasto e smoke.

**Decisioni aperte per l'owner (prima di M10)**
1. Mappa su telefono, da affidare al `map-engineer` con A/B:
   - raster intermedio per i telefoni, oppure raster completo solo oltre una soglia di zoom;
   - profilo del JavaScript dello zoom.
   Va deciso se è un prerequisito di M10.
2. Variante `card-720` delle copertine della home (−13,6 KB stimati per card su mobile DPR 1,5-2).
3. Preload del chunk `WorldRoute`: non è in modulepreload; aggiungerlo supererebbe il budget mondo di 230 KiB.
4. Peso dei loghi del multiverso.
5. Contrazione dell'articolo ("di L’Attacco dei Giganti").
6. Token semantici di stato (badge success/danger e `.chip-warning`); `.panel`.

**Verifiche manuali ancora aperte**
- Controlli SW su Preview reale e dispositivi (elenco nel report).
- Decodifica AVIF su dispositivi lenti.
- Invio reale Web3Forms.
- Retry del runtime SEO fuori da Chromium.

## Correzione della mappa su telefono (16 dicembre 2026, richiesta dall'owner dopo M9: «Prima correggi la mappa su telefono, poi M10»)

**Causa** (dal report M9): l'inquadratura a tutta altezza di M6 mostra il piano molto più grande. Ne seguono tre
effetti:
- **Raster completo subito:** l'anteprima 800w scelta da `sizes` non bastava, quindi partiva il raster completo (One
  Piece 738 KB), che diventava il candidato LCP finale (~9,3 s in throttling).
- **Più nodi montati:** 97 contro 30.
- **Zoom più lento.**

**Interventi** (`map-engineer`, rifiniti dopo la `/code-review`)
- **Anteprima 2048w** (`scripts/map-previews.py`): solo dove l'originale è più largo e il file resta ≤ 400 KB.
  - One Piece 220 KB, Hunter x Hunter 121 KB.
  - Black Clover (693 KB) non la ha e resta sulla 1280w.
- **`sizes`** (`worldMapProgressive`): nuovo ramo per il telefono in verticale, uguale all'inquadratura a tutta
  altezza (90vh × proporzione del piano).
  - Il ramo desktop non cambia.
  - Stessa stringa per preload, anteprima statica e canvas.
  - La landing resta limitata a 1280w.
- **Raster completo prima di un gesto** (`RasterBackground`): parte solo se l'anteprima andrebbe ingrandita oltre
  1,75× sul telefono in verticale, oltre 1,5× altrove (DPR considerato ≤ 2). Al primo gesto il raster arriva comunque,
  a priorità bassa.
  - Corretto anche un bug: `naturalWidth` di un'immagine con `w` + `sizes` è in pixel CSS e sottostimava
    l'anteprima. Ora si legge la larghezza reale da `currentSrc`.
- **Solo nodi visibili:** `onlyRenderVisibleElements` sul telefono in verticale (One Piece all'avvio 97 → 26 nodi).
  Desktop e orizzontale invariati: lì il piano è già quasi tutto visibile.

**Misure: A/B con la build `f567ec1`** (Chromium reale, CPU 4×, 1,6 Mbps/150 ms, brotli, mediana di 3)

| Caso | LCP prima → dopo | Byte mappa prima → dopo | Raster completo prima di un gesto |
|---|---|---|---|
| Telefono DPR 1,75, One Piece | 9,29 → 6,61 s | 777 → 221 KB | 3/3 → 0/3 |
| Telefono DPR 3, One Piece | 9,46 → 6,54 s | 828 → 221 KB | 3/3 → 0/3 |
| Telefono DPR 1,75, Black Clover | 10,52 → 5,51 s | 1.224 → 361 KB | 3/3 → 0/3 |
| Telefono, Naruto (PNG) | 2,38 → 2,38 s | 28 → 28 KB | invariato |
| Desktop 1440×900 DPR 2, One Piece | 1,81 → 1,24 s | 844 → 238 KB | 3/3 → 0/3 |
| Desktop 1440×900 DPR 2, Black Clover | 2,12 → 2,12 s | invariato | invariato |
| Desktop 2560×1440 DPR 1, One Piece / Black Clover | 1,88 → 1,31 s / 1,11 → 1,12 s | 844 → 238 / 415 → 415 KB | 3/3 → 0/3 / invariato |

- **Interazioni** (`perf:interactions`, 3 giri alternati × 3 run): `map:zoom-in` 184-224 → 112-152 ms (M1: ~104);
  `map:pin-open` 128-144 → 120-136 ms; `hub:nav-map` invariato.
- **Lighthouse `/en/one-piece/map`** (simulato, mediana di 3):
  - mobile 62 → 62, LCP 6.849 → 6.620 ms, TBT 171 → 156 ms, 1.631 → 1.076 KiB;
  - desktop 95 → 95, 1.698 → 960 KiB.
  Il throttling simulato non rispecchia il guadagno reale: vale la misura reale sopra.
- **Controlli:**
  - `npx tsc -b`, `map-previews.py --check`, `validate:data` (0/0);
  - smoke 157 ✓ 0 ✗;
  - `perf:budget` OK (budget invariati; mappa 508,3 KiB);
  - `seo:check` OK;
  - `audit:a11y` 56/56, `audit:contrast` 117/117 (0 insufficienti);
  - `check-sw` 12/12.
  - `test:3d` non rieseguito: `src/features/explorer3d/` non è cambiato, e lo smoke verifica l'apertura del 3D.

**Compromessi noti**
- **Telefono:**
  - prima, su rete lenta, a ~2,6 s compariva un'anteprima 800w sfocata, poi a ~9,3 s quella nitida;
  - ora la prima immagine è già la 2048w e compare a ~6,5 s;
  - la vista iniziale è leggermente più morbida del raster completo (verificata leggibile a DPR 3), che arriva al
    primo gesto.
- **Accessibilità:** sul telefono in verticale i pin fuori schermo non sono nel DOM, quindi il Tab non li raggiunge
  finché non si sposta la mappa.
  - Restano raggiungibili dall'elenco dei luoghi di `MapGuide` (link reali) e dalla ricerca globale.
  - Un pin focalizzato che esce dallo schermo per un trascinamento perde il focus.
  - Desktop e orizzontale invariati. È da rivalutare se l'owner vuole la parità completa da tastiera sul telefono.
- **Black Clover sul telefono:** resta sulla 1280w (369 KB).
- **Costo per zoom:** il JavaScript in più a parità di zoom non ha una causa unica (profilo: costo nativo di
  stile/layout/paint). Il miglioramento viene dai nodi montati.

## Checklist M10: rilascio (solo con approvazione esplicita e distinta dell'owner; nessun merge da parte di Claude)

**Prerequisiti dell'owner, prima del merge**
1. **Approvazioni:** M9 e correzione della mappa su telefono, dopo la revisione visiva della Preview di questo commit.
2. **Diritti degli artwork** (registrazione M3): da chiarire prima del rilascio pubblico.
3. **Rotazione della Hero** (registrazione M3): oggi cambia a ogni build. Va accettata così o decisa.
4. **Controlli manuali del SW su Preview reale e dispositivi**, obbligatori (elenco in
   `baseline/2026-12-15-M9-regression.md`).
5. **Altre verifiche manuali:** invio reale Web3Forms; decodifica AVIF su un telefono lento.
6. **Decisioni aperte non bloccanti:**
   - copertine `card-720`;
   - preload di `WorldRoute`;
   - peso dei loghi del multiverso;
   - contrazione dell'articolo;
   - token di stato.

**Rilascio** (owner)
- PR dal branch `claude/elegant-hypatia-4rlcaw` verso `main`. `main` ha solo commit social successivi, in
  `tools/social-engine/`: nessun conflitto atteso.
- CI Site verde. Merge fuori dalle finestre delle automazioni social. Deploy di produzione Vercel da `main`.
- Il consenso cookie resta alla versione 2: nessuna nuova richiesta di consenso.

**Piano di rollback**
1. **Problema generico:** Vercel Instant Rollback al deployment di produzione precedente (nessuna nuova build), poi
   revert del merge su `main` con una PR.
2. **Problema del service worker** (asset obsoleti, offline errato):
   - build con `VITE_SW_KILL=1`, che deregistra il SW e svuota le cache `amv-*`;
   - `/sw.js` è servito `no-cache`, quindi la correzione arriva alla visita successiva;
   - un rollback del solo deployment lascia attivo nei client il SW già installato, finché non arriva un `sw.js` di
     kill-switch.
3. **URL nuove:** con un rollback le 8 URL nuove (Novità e Roadmap × 4 lingue) tornano 404. La sitemap del
   deployment precedente non le elenca.

**Verifica dopo il deploy** (owner, con supporto in sola lettura)
- **Pagine:** home, mondo, mappa e scheda in it/en/es/fr.
- **SEO:**
  - `canonical`/`hreflang` uguali all'HTML;
  - `sitemap.xml` e `robots.txt` raggiungibili;
  - 404 reali.
- **Sicurezza:** nessuna violazione CSP in console.
- **Service worker:** registrato; in cache solo `/assets/*`.
- **Mappa su telefono:** si apre sull'anteprima 2048w e nessun raster completo parte prima di un gesto.
- **Dati di campo:** Speed Insights (LCP, INP, CLS) a 7 e 28 giorni contro il periodo precedente; Search Console
  (copertura, nuove URL). Le misure di laboratorio non sostituiscono i dati di campo.

## Esito M10: PR aperta (16 dicembre 2026; autorizzata dall'owner, in attesa delle sue verifiche e del suo merge)

**PR:** https://github.com/LucaSartorio/MindMapsAnime/pull/446, «AniMapVerse 2.0».
- Da `claude/elegant-hypatia-4rlcaw` a `main` (base `e0412f3`, head `e444116`).
- 92 commit, 278 file.
- Non è una bozza. Auto-merge non attivo. Nessun merge e nessun deploy di produzione da parte di Claude.
- GitHub la segnala mergeable, stato `clean`.

**Site CI sulla head `e444116`** (run 49755036391): tutti i controlli `success`.

| Controllo | Esito |
| --- | --- |
| Scope (site vs social-only), che include `test:ci-scope` e `claude:validate` | success |
| Validate & build site: `npm ci` + `npm run build` completo, cioè validator, `tsc`, `test:seo`, `i18n:audit`, SSR, prerender, `seo:check`, `perf:budget` | success |
| Site CI (risultato complessivo) | success |
| Validate social queue | success |
| Vercel (deploy della Preview), Vercel Preview Comments | success |

La CI non esegue smoke, `test:3d`, `test:sw`, `test:search-index`, `test:my-universe`, `test:audits`: sono stati
eseguiti in locale sul tree integrato (sotto).

**Tree finale integrato con `main`:** merge locale di `e444116` con `origin/main` `e0412f3`, non pubblicato.

| Controllo | Esito |
| --- | --- |
| `test:3d` | 48/48 |
| `test:sw` | OK |
| `claude:validate` | 541 pass, 0 fail |
| `test:ci-scope` | 9/9 |
| `social:validate` | OK |
| `test:search-index` | OK |
| `test:my-universe` | OK |
| `test:audits` | 36/36 |
| `test:perf-budget` | 23/23 |
| `npm run smoke` (build completa + browser) | 157 ✓, 0 ✗ |
| `perf:budget` (dentro la build) | OK: home 164,5, world 220,1, map 508,3 KiB, CSS 12,8, DOM 12.516, immagine `/map` 384 KB; identici al branch |
| `seo:check` (dentro la build) | OK: 17.275 pagine, 15.904 indicizzabili |

**Social engine preservato**
- I 45 commit di `main` successivi al merge-base `0b4a53e` sono tutti antenati del merge integrato.
- Quei commit toccano solo `tools/social-engine/`, che nel tree integrato è identico a `main`.
- La PR non tocca alcun file social, di automazione o di stato di produzione.

**Vincoli rispettati**
- **Rotazione della Hero:** invariata. Nessuna modifica alla logica in M9, nella correzione della mappa o in M10.
- **Budget e baseline:** costanti di `scripts/perf-budget.mjs` invariate dal M1. `seo-baseline.json` e baseline storiche
  M1 non toccate.
- **Nessuna funzionalità nuova in M10:** solo documentazione.

**Igiene del diff**
- Assenti: `.env`, segreti, chiavi, log, file temporanei, `dist/`, `node_modules`, file dello scratchpad, file oltre i
  400 KB, codice di debug o `localhost` in `src/`.
- Nessuna modifica a `.github/`.
- `package.json`: solo script (aggiunti test, rimosso `lint`), nessuna dipendenza, lockfile invariato.
- `vercel.json`: solo l'hash CSP dello script inline del tema (coincide con `index.html`) e l'header `no-cache` di
  `/sw.js`. Nessun `unsafe-inline`.
- Settings e posture: solo un `deny` in più, cioè più restrittivi.

**Review indipendente finale** (`security-devops`, sola lettura): **GO con note**, nessun bloccante.
1. Lo stato della CI andava confermato: fatto, è verde.
2. Rollback del SW: il solo Instant Rollback non basta, serve un deploy con `VITE_SW_KILL=1`.
3. Le suite che la CI non esegue vanno eseguite sul tree integrato: fatto.
4. `package.json` contiene solo script.

**Checklist definitiva delle verifiche manuali dell'owner:** consegnata nel messaggio di chiusura di M10. I punti
restano quelli di «Checklist M10: rilascio» qui sopra, con le istruzioni passo passo.

## Logo «Sigillo kira» (16 dicembre 2026; scelto dall'owner prima del merge: «Integriamo il 4 intanto»)

Micro-intervento di branding nella PR #446, senza cambiare il layout del sito. La PR resta in attesa dell'owner
(«Aspetta il logo»): nessun merge, auto-merge o rilascio da parte di Claude.

**Simbolo:** stella a quattro punte (il «kira» degli anime), rosa dei venti, linee di messa a fuoco da manga, un
mondo ciano in orbita.

**Componenti**
- `src/components/layout/BrandMark.tsx`: un solo SVG inline (viewBox 40×40), senza `id` e senza byte di rete.
  - I colori vengono dai token (`--c-brand`, `--c-nav`, `--c-interactive`) via `style`, quindi nessuna classe CSS
    nuova.
  - Usato da `TopNav` e dal centro del Multiverso (`MultiverseView`, `CenterMark`).
- Wordmark: «「ANIMAPVERSE」», maiuscolo spaziato in Cinzel (font già caricato), con «Verse» nel colore brand.
  - Nelle pagine mondo, sotto `2xl`, il wordmark è compatto: senza parentesi e con `tracking-wide`. Sul tablet
    (md–lg) è nascosto, come prima.
  - Motivo: il lockup completo (~199 px contro i 158 px del vecchio logo) faceva comparire «Altro» a 1366 px; lo
    smoke «header responsive» lo rileva. È risolto solo con CSS; nessun controllo è stato indebolito.

**Icone**
- Generate da `scripts/brand-icons.mjs` (Playwright, colori fissi, forme sincronizzate con `BrandMark`):
  - `favicon-16/32/48.png` e `favicon.ico` (PNG incorporati);
  - `apple-touch-icon.png` e `icon-192.png`;
  - il nuovo `app-icon-512.png`, sicuro anche come maskable.
- Il manifest punta le due voci 512 ad `app-icon-512.png`.

**Asset lasciati invariati (decisioni aperte dell'owner)**
- `icon-512.png`: è il marchio usato dal Social Engine e il `logo` JSON-LD di `src/seo/config.ts`.
- `favicon.png`: vecchio master.
- og-image e watermark social.

**Verifiche sul tree prima del commit**
- `npx tsc -b`: pulito.
- `npm run smoke`: 157/0, con `seo:check` OK (17.275 / 15.904).
- `perf:budget`: OK (home 164,8, world 220,4, map 508,6 KiB; CSS 12,8 invariato; DOM 12.520).
- `audit:a11y`: 56/0. `audit:contrast`: 117/0.
- Screenshot di header desktop 1920/1366, mobile e centro del Multiverso, in tema chiaro e scuro (solo nello
  scratchpad, non committati).

### Controllo di coerenza del branding prima del merge (16 dicembre 2026; logo approvato dall'owner)

Nessuna modifica al design e nessuna nuova funzionalità.

**1. Logo nel JSON-LD**
- `SITE.logo` (`src/seo/config.ts`) passa da `/icon-512.png` (vecchio marchio) a `/app-icon-512.png`.
- Requisiti Google per `Organization.logo`, tutti verificati:
  - PNG 512×512, quindi ≥ 112 px;
  - stesso origin, senza `noindex` e senza blocchi in `robots.txt`;
  - `width`/`height` dichiarati uguali al file;
  - fondo pieno, leggibile anche su bianco.
- Nuovo test in `test:seo` («brand: …»):
  - il logo del JSON-LD esiste, è PNG, ha le dimensioni dichiarate ed è ≥ 112 px, e non è più l'asset del social
    engine;
  - `icon-512.png` resta presente;
  - ogni icona del manifest esiste con le `sizes` dichiarate, compresa la maskable 512;
  - ogni favicon di `index.html` esiste ed è quadrata alla dimensione dichiarata.
  - Il test fallisce con la configurazione precedente (verificato) e passa con quella nuova.

**2. Riferimenti ai vecchi asset del logo**

| Asset | Usato da | Stato |
| --- | --- | --- |
| `public/icon-512.png` (vecchio marchio) | social engine: `BrandMark`, `CallToAction`, `publicAssets` di 3 template | **in uso, solo social**: invariato |
| `public/favicon.png` (master 1024 del vecchio logo) | solo `scripts/header-logo.py`; esempio di percorso in `ci-site-scope.test.mjs` | legacy, non servito da nessuna pagina |
| `src/assets/brand/animapverse-logo-{72,108}.webp` | nessun import in `src/`; li genera solo `header-logo.py` | legacy, fuori dal bundle |
| `scripts/header-logo.py` | nessuno script npm | legacy |
| `public/og-image.png` / `og-image.svg` | `SITE.ogImage` (Open Graph e Twitter di tutte le pagine) | in uso, vecchia grafica: invariato su richiesta |
| `docs/SEO-AUDIT.md` (righe 27 e 49) | storico | solo documentazione |

**3. Coerenza dei punti di contatto**
- **Header:** `BrandMark` inline, nessun `id`, simbolo `aria-hidden`, link con nome accessibile «AniMapVerse».
- **Multiverso:** stesso `BrandMarkShapes` al centro, `role="img"` con `aria-label`.
- **Footer:** solo testo, nessun logo; invariato.
- **Pagina offline del SW:** HTML minimale solo testo, con CSP propria (`style-src` con hash), nessun logo; invariata.
  - Offline il favicon della scheda non si vede, perché il SW mette in cache solo `/assets/*` con hash. È una scelta
    prudente di M8.
- **Favicon:** `favicon.ico` (16/32/48) e `favicon-16/32/48.png` dichiarati in `index.html`.
- **Apple Touch Icon:** `apple-touch-icon.png` (180).
- **Manifest:** `icon-192.png`, poi `app-icon-512.png` per `any` e per `maskable`.
- **Cache:** le icone alla radice non hanno `Cache-Control` immutabile e il SW non le mette in cache, quindi
  l'aggiornamento arriva subito.
- **Colori:** `theme_color`/`background_color` del manifest (`#070709`) restano quelli di M2. Sono quasi uguali al
  fondo delle icone (`#0B141F`); nessun ritocco estetico.

**4. Resa delle icone**
- 16/32/48 a dimensione reale su tab chiara e scura: a 16 px senza le linee radiali, come previsto dal generatore.
- 180 con la maschera iOS, 192, 512.
- Maskable 512 con maschera a cerchio e a squircle: il simbolo occupa il 72,7 % del raggio, dentro la safe zone
  dell'80 %.
- Foglio di verifica nello scratchpad, non committato.

**5. CSP, accessibilità, overflow e responsive**
- Script Playwright su `preview:static`, con le intestazioni di `vercel.json` e quindi con la CSP reale.
- Copertura: 7 pagine (home it/fr, mondo, scheda, elenco, mappa, privacy) × 9 larghezze (320–1920) × 2 temi = 126
  combinazioni.
- Esito: 0 problemi.
  - Nessuna violazione CSP e nessun errore in console.
  - Simbolo di 36 px dentro l'header; wordmark mai tagliato né sovrapposto.
  - Nessun overflow orizzontale (documento, `#app-scroll`, header).
  - Nessun «Altro» da 1366 px in su; nessun `id` negli SVG.
- Asset serviti con 200 e `Content-Type` corretto (`image/png`, `image/x-icon`, `application/manifest+json`).
- Il JSON-LD prerenderizzato contiene `https://animapverse.com/app-icon-512.png`.

**Interventi successivi (non fatti ora, su richiesta dell'owner)**
1. **Social engine:** marchio dei video (`BrandMark`, `CallToAction`, `publicAssets` → `icon-512.png`).
   - Serve una variante del nuovo simbolo (es. `social-mark-512.png` trasparente) e un passaggio dalla pipeline
     social con dry run (`social-safety.md`).
   - `icon-512.png` non va sovrascritto finché i template lo usano.
2. **Watermark social:** nei video pubblicati restano il vecchio marchio e il vecchio watermark. Si aggiornano solo
   con il punto 1.
3. **Open Graph:** `og-image.png`/`og-image.svg` (1200×630) hanno ancora la vecchia grafica.
   - Serve una nuova immagine con il «Sigillo kira» e il wordmark.
   - Dopo la sostituzione le anteprime già in cache nei social si aggiornano solo con un nuovo scrape.
4. **Pulizia legacy:** rimuovere `favicon.png`, `src/assets/brand/*.webp` e `scripts/header-logo.py` dopo il punto 1,
   oppure tenerli come archivio.
5. **Facoltativo:** favicon nella pagina offline, solo inline con CSP adeguata, oppure niente; da valutare insieme al
   SW.

**Verifiche** (tree con le modifiche, prima del commit)
- `test:seo`: 33/33.
- `npm run smoke`: 158 ✓ 0 ✗.
  - `seo:check` OK (17.275 / 15.904).
  - `perf:budget` OK: home 164,8, world 220,4, map 508,6 KiB; CSS 12,8; DOM 12.520.
- `audit:a11y`: 56/56, 0 violazioni. `audit:contrast`: 0 insufficienti.
- `test:sw`: OK. `social:validate`: 34/34.
- Social engine e OG: diff vuoto rispetto al merge-base.
- Merge di prova con `main`: nessun conflitto.
- Budget e baseline invariati.

## Correzioni da segnalazioni degli utenti (20 dicembre 2026; PR #446 ancora aperta)

**Segnalazione:**
- «alcune card sono troppo grandi e compare la scrollbar orizzontale»;
- «alcune ancore sono da sistemare»;
- su telefono, cliccando un personaggio in fondo alla pagina si resta in basso.

Tutti e tre i bug c'erano già su `main`; non nascono dal redesign.

**1. Scrollbar orizzontale nelle griglie di card**
- Causa: `.cv-auto` (`content-visibility: auto`, sui `li` delle liste) aveva `contain-intrinsic-size: auto 320px`.
  Il valore valeva per entrambi gli assi, quindi le card non ancora disegnate erano larghe 320 px e allargavano la
  colonna della griglia.
- Effetto: il contenitore interno di `WorldLayout` arrivava a 336 px su 320 e mostrava la scrollbar orizzontale in
  71 pagine mondo campionate (tutti i mondi, liste e panoramiche).
- Correzione: `contain-intrinsic-size: none auto 320px`. Resta stimata solo l'altezza, che serve alla stabilità
  dello scroll verticale.
- Nella panoramica, la tessera Bento con un nome lungo in una sola parola («Konohagakure») sbordava a 320 px. Ora il
  nome va a capo (`overflowWrap: anywhere` con `hyphens: auto`, stile inline senza CSS nuovo).

**2. e 3. Scroll alla navigazione e ancore**
- Causa: la pagina scorre in `#app-scroll` (o in `<main>` sulla mappa), che resta montato fra le rotte. Nessuno lo
  riportava in cima.
  - Una nuova pagina si apriva quindi all'altezza della precedente: in fondo, su telefono.
  - I link `…/timeline#event-…` non portavano all'evento.
- Correzione: nuovo hook `useRouteScroll` (`src/components/layout/`), usato da `AppShell`:
  - cambio di percorso: in cima, oppure sull'ancora dell'URL;
  - Indietro/Avanti: torna dove la voce era stata lasciata. Il ripristino è ancorato al link che stava in cima,
    perché con `content-visibility` lo stesso `scrollTop` cadrebbe su un'altra card;
  - cambio della sola query (schede `?character=…`, filtri): nessuno scroll;
  - primo render: niente, l'ancora la gestisce il browser.
- Il riallineamento dura al massimo ~0,5 s e si ferma a qualsiasi input dell'utente.
- SSR invariato: l'hook non rende nulla e usa il layout effect isomorfo.

**Verifiche (script Playwright su `preview:static`)**

| Verifica | Prima | Dopo |
| --- | --- | --- |
| Scrollbar orizzontali, 241 pagine × 320/360/640/700/1024 | 71 pagine a 320 px | 0 nelle griglie |
| Ancore del sito (28 link, mobile e desktop, partendo dal fondo) | 4 ✗ (eventi della timeline) | 28/28 |
| Ancore aperte da zero | — | 6/6 |
| Navigazione dal fondo (footer → nuova pagina) | `scrollTop` 2951 | 0 |
| Schede (108 aperte a 320/390/1280) | — | nessun overflow |

- Restano due casi voluti:
  - l'albero genealogico scorre in orizzontale nella sua cornice (alberi fino a 1892 px, es. famiglia Charlotte);
  - il popover della guida della mappa sta nello schermo (12–308 px su 320).
- Smoke: nuovo scenario «scroll alla navigazione (320 px)» con sei controlli:
  - nessuna scrollbar orizzontale;
  - una scheda aperta con un tocco non sposta la pagina;
  - una nuova pagina si apre in cima, dal fondo e dal logo;
  - Indietro rimette in cima la stessa card;
  - l'ancora della timeline porta all'evento.
- `npm run smoke`: 159 ✓ 0 ✗.
  - `seo:check` OK.
  - `perf:budget` OK: home 165,6, world 221,2, map 509,3 KiB (+0,4 KiB per l'hook); CSS 12,8 invariato.
- `audit:a11y`: 56/56, 0 violazioni. `audit:contrast`: 0 insufficienti.

## Cambio lingua e «Home» dalla home (21 dicembre 2026; PR #446 ancora aperta)

**Segnalazioni:**
- da IT a JA la lingua a volte non cambia: si passa a EN e solo riscegliendo JA funziona;
- sulla home, dalle sezioni in basso (es. Multiverso), «Home» nella barra in basso non torna su, in nessuna lingua.

Entrambi i bug c'erano già su `main`.

**1. Cambio verso le lingue solo-UI (ja, de)**
- Riproduzione: matrice Playwright di 180 cambi (6 lingue di partenza × 5 di arrivo × 6 tipi di pagina). Prima:
  36 errori, tutti e soli i passaggi da it/es/fr verso ja o de, su ogni tipo di pagina. L'URL diventava `/en/…`
  e la preferenza salvata era quella giusta, ma l'interfaccia restava in inglese.
- Causa: `setLocale` è asincrono e la navigazione è una transizione.
  - La pagina `/it` che stava per essere sostituita vedeva la nuova lingua ja, incompatibile col suo prefisso, e la
    riallineava a `it` (`LangRoutes`).
  - La pagina `/en` riallineava poi `it` a `en`.
- Correzione:
  - il selettore applica e salva subito la lingua, nello stesso tick della navigazione (`chooseLoadedLocale` in
    `useLocaleStore`, risorse già caricate);
  - `LangRoutes` riallinea la lingua solo quando cambia l'URL, non quando cambia la lingua.
- Dopo: 180/180 cambi corretti; con CPU 4× 86/86 (i 4 casi esclusi erano solo il test che misurava il `lang`
  iniziale prima che il runtime SEO lo applicasse).

**2. «Home» (o il logo) sulla pagina già aperta**
- Causa: un link alla stessa pagina non cambia percorso, quindi `useRouteScroll` non scorreva.
- Correzione: un clic vero su un link alla pagina corrente (stessa query, senza ancora) riporta in cima, come un
  link normale del browser. Il clic si legge in fase di cattura, perché il router aggiorna `location` nel suo gestore.
  Le riscritture della query fatte dal codice (`ModalDeepLink`) non spostano la pagina.
- Una prima versione basata sulla navigazione è stata scartata: avrebbe riportato in cima anche alle riscritture
  della query, cioè all'apertura di una scheda.

**Verifiche**
- Smoke, due scenari nuovi:
  - «cambio lingua al primo colpo»: it → ja → it → de → es → ja → fr → de → en → it, con URL, `<html lang>`,
    etichetta del selettore e preferenza a ogni passo;
  - «Home dalla home torna in cima (mobile)»: it/en/es/fr, da `#multiverse-heading` e dopo uno scorrimento.
- `npm run smoke`: 161 ✓ 0 ✗. `seo:check` OK. `perf:budget` OK: home 165,5, world 221,1, map 509,3 KiB; CSS 12,8.

## Catalogo: mondo del giorno in prima posizione (21 dicembre 2026; PR #446 ancora aperta)

Richiesta dell'owner: la card in evidenza (il mondo della Hero, che cambia ogni giorno al build) era la terza, quindi
a destra su desktop e terza su mobile, e si distingueva poco.

- `CATALOG_FEATURED_INDEX` passa da 2 a 0 (`src/lib/homeCatalog.ts`): la card apre la prima riga su desktop (2 colonne
  su 4), ha una riga sua a 2 colonne ed è la prima su mobile. Ordine nel DOM = ordine visivo, nessun `order` CSS.
  Sotto `CATALOG_FEATURED_MIN` = 3 card (filtri stretti) è una card normale al suo posto alfabetico.
- Evidenza: bordo di 2 px, anello e alone nel colore accessibile del mondo (`--wa-ui`, entrambi i temi) ed etichetta
  «Mondo del giorno» (chiave già presente nelle 6 lingue) accanto al badge 3D: lo stato non è affidato al solo colore.
- Le variabili dell'accento arrivano già calcolate in `homeData.heroAccent` (`scripts/home-data.ts`), così la home non
  importa l'intera tabella `worldAccents.generated.ts`.
- Test: `scripts/home-catalog.test.ts` (prima posizione, soglia minima) e nuovo controllo nello smoke del catalogo
  (prima card nell'HTML prerenderato, 2 colonne, bordo diverso dalle altre, etichetta).

## Multiverso: «Portali» al posto delle orbite (22 dicembre 2026; PR #446 ancora aperta)

Scelta dell'owner (opzione C fra tre proposte mostrate su canvas): la vista a orbite del M4 non convinceva e aveva due
difetti su desktop (filtro «In arrivo» su due righe, etichette mancanti o sovrapposte a 1024 px). Sostituisce i piani e
le note M4/M9 sul multiverso qui sopra, che restano come storico.

- **Desktop (da 1024 px):** una riga di fette alte con l'artwork 4:5, nome in verticale; quella aperta è 5,2 volte più
  larga, con sottotitolo, titolo, conteggi, «Esplora il mondo» e «Mappa», bordo e alone nel colore del mondo. Si apre
  al passaggio del mouse (90 ms), al clic o con Invio. **Sotto 1024 px:** fisarmonica di strisce da 64 px; la striscia
  toccata resta ferma sotto il dito (scorrimento compensato prima del paint).
- Una sola fetta sempre aperta; all'inizio il mondo del giorno (`homeData.heroWorldId`, uguale su server e client).
- **Ultima fetta «+23 · In arrivo»:** si apre come le altre e contiene i link alle pagine Coming Soon e alla Roadmap.
  Sostituisce l'elenco `<details>`: ogni mondo registrato mantiene un link reale nell'HTML prerenderato. Senza
  JavaScript si apre solo il portale iniziale; i mondi disponibili restano nel catalogo, gli altri nella Roadmap.
- **Nessun layout shift al passaggio del mouse** (non conta come input per il CLS): fette posizionate con `transform` e
  larghezze da container query (`portalsCss.ts`, in un `<style>` della
  sola home come `worldTabsCss`: nel foglio globale superava il budget CSS di 13 KiB); senza unità `cqw` resta la fisarmonica.
- **Accessibilità:** `<h3><button aria-expanded>` con il pannello fratello (nessun link dentro un pulsante), pannelli
  chiusi `visibility: hidden`, «Mondo casuale» annunciato, movimento ridotto rispettato.
- **Rimossi:** `MultiverseView` (chunk lazy), `multiverse/shared.tsx`, `multiverseLayout.ts` e il suo test, 22 chiavi di
  testo per lingua. Nuovo `homeData.portalAccents` (solo le due variabili del bordo per mondo).
- **Limite di scala:** la riga regge circa 16 mondi disponibili (fette da 40 px a 1024 px); oltre serve una seconda riga.
- **Audit:** scenari del multiverso in `scripts/a11y-audit.mjs` e `scripts/a11y-contrast.mjs` (file protetti) riscritti
  per i Portali con l'approvazione dell'owner: mondo aperto e fetta «In arrivo», desktop e mobile.

## Correzioni dal controllo completo della PR (22 dicembre 2026; approvate dall'owner: «Correggi tutto»)

Controllo di `4422d99b` unito a `main`: titoli, descrizioni, canonical, hreflang, robots e Open Graph identici a `main` su
tutte le pagine già esistenti; in più solo le 8 pagine Novità/Roadmap. Difetti trovati e corretti:

- **Menu ☰ mobile aperto dopo la navigazione** (barra in basso, link nel contenuto, indietro): `TopNav` lo chiude a ogni
  cambio di `location.key`.
- **Home `/it` ricreata dal client sui browser con dati CLDR ≤ 45** (1559 → «1.559», nell'HTML «1559»): i numeri usano
  `formatNumber` (`src/lib/formatNumber.ts`), con regole fisse per lingua. Nel render non usare `Intl.NumberFormat`.
- **Anno del footer** diverso da quello del build dopo Capodanno: `suppressHydrationWarning` sui due paragrafi, cambia
  solo quel testo.
- **Testo alternativo della mappa** di nuovo presente nella Panoramica dei mondi (`seoPages.mapImageAlt`).
- **Import di My Universe**: la stessa pagina in due lingue non crea più una voce doppia nella cronologia.

Test: due scenari nuovi in `scripts/smoke.ts` (menu ☰; idratazione con `Intl` e anno diversi dal build), casi nuovi in
`scripts/test-my-universe.ts` e `scripts/home-catalog.test.ts`.

## Milestone applicative (solo dopo gate M0/M1)

| M | Scope | Owner/reviewer | Gate aggiuntivo |
|---|---|---|---|
| 2 | Token, primitive, logo, header/footer, tema/lingua, layout mobile | frontend / QA + SEO | hydration, focus, 6 lingue, rotte invariate, contrasto |
| 3 | Home, artwork, contatori, catalogo, Daily Discovery | frontend / QA + SEO | 12+more, card intera e save separato, crawler vede tutti i mondi, image budget |
| 4 | Multiverso SVG | frontend / QA | 50 e 100 mondi sintetici, no fullscreen, tastiera, zoom/pan, nodo bloccato |
| 5 | World overview, Bento, nav, enciclopedie | frontend / QA + SEO | tutti i mondi disponibili, categorie WorldConfig, URL e spoiler |
| 6 | MapShell, timeline, pannelli, touch e link 3D | map-engineer + frontend in sequenza / QA + 3D | coordinate e percorsi identici, livelli e marker, deep links, no Three.js eager |
| 7 | Ricerca globale, My Universe, backup, Surprise Me | frontend / QA + security | indice lazy, alias/locali, spoiler, storage versionato e input non fidato |
| 8 | What's New/Roadmap, partners, community, PWA | frontend / QA + SEO + security | link reali, form esistenti, disclosure, cache e deploy isolation |
| 9 | Preview integrata e regressione completa | orchestratore / specialist review | tutti i gate, confronto baseline, revisione owner con dati reali; Lighthouse e dispositivi reali, decodifica AVIF, variante card 720 px (risparmio per DPR), metadati artwork prima di circa 60 mondi; multiverso: roving tabindex, peso dei loghi, revisione linguistica es/fr/de/ja (incluse le 5 chiavi della revisione grafica e il testo dell'annuncio del filtro), puntatore residuo su dispositivi ibridi, dispositivi fisici (etichette mobili e filtro inclusi), dimensione dei nodi prima di circa 45 mondi |
| 10 | Rilascio | owner | approvazione esplicita distinta; piano rollback, verifica post-deploy |

Sequenziare scritture sulle stesse aree. Milestone con commit coerenti, test mirati prima del gate completo. Non introdurre feature flag permanente o framework nuovo senza motivazione. Sincronizzare main senza perdere aggiornamenti social, verificare conflitti e aggiornare baseline solo per cambi indipendenti documentati. Preview privata/non indicizzabile mediante configurazione verificata, senza applicare noindex alle pagine di produzione. Non creare deploy, progetto Vercel o nuovi permessi senza richiesta.

## Gate tecnici

Budget attuali rilevati in `scripts/perf-budget.mjs`: JS critical Brotli 175 KiB home, 230 world, 540 map; eager 175 home, 540 world/map; CSS Brotli 13 KiB; font preload ≤2; immagini della home ≤64 KiB (copertura in "Budget, semantica e margini"); DOM ≤15.500 elementi; preview mappa minima ≤170 KiB; raster mappa senza preview ≤400 KiB. Non aumentare budget né aggiornare baseline SEO per far passare il restyling. Controllare anche risorse fuori dalla copertura del guard. Obiettivi CWV p75: LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1. Misure lab (mediana di 3 con condizioni identiche) non equivalgono a field data e non sono gate CI rigidi nel repo.

**[Misurato M1] Budget, semantica e margini.** I budget coincidono con `scripts/perf-budget.mjs`. I massimi
misurati in M1 (`docs/redesign-v15/baseline/2026-12-13-M1-baseline.md`) sostituiscono le stime nei commenti dello
script (159,0 / 11,1 KiB, non più attuali):
- JS critico: home 170,6 KiB su 175 (margine **4,4**), pagina mondo 220,0 su 230, mappa 508,1 su 540.
- CSS render-blocking 11,4 KiB su 13 (margine **1,6**); preload font 2 su 2; DOM 14.103 su 15.500; immagine `/map`
  384 KiB su 400.
- Lighthouse mobile (mediana di 3, laboratorio): home 84 / LCP 3,76 s; overview One Piece 73 / 5,42 s; mappa 66 /
  5,57 s. Desktop 99 / 98 / 95. CLS: 0 su mobile; desktop home 0, overview 0,0003, mappa 0,001.
- Regola: ogni milestone non peggiora questi valori e li migliora dove può. Ogni aggiunta al bundle iniziale si
  compensa (sostituzione e riuso) oppure va in un chunk lazy: multiverso, ricerca globale, preferiti e tutto ciò che
  non serve al primo render.
- Copertura delle immagini. In M1 il controllo leggeva solo `<img src>` sotto `/assets/`, nelle home `en` e `it`.
  Dal commit `4aa4cfe` copre, su ogni home localizzata (`/` più le alternative hreflang: en, it, es, fr), ogni
  riferimento a immagine dell'HTML:
  - `<img src>` e `srcset`;
  - `<picture><source srcset>`;
  - i preload di immagini.

  Ne valida la grammatica di `srcset`, e ogni file locale deve esistere in `dist/` e restare ≤ 64 KiB
  (`scripts/perf-budget-images.mjs`, test `scripts/perf-budget-images.test.mjs`). Restano fuori le immagini CSS,
  quelle caricate solo a runtime e quelle di altri domini. Il limite `<img>` caricabile subito resta sulle home
  `en`/`it`.
- Il campione di pagine comprende ogni tipo di pagina dei mondi pubblicati, in `en` e `it`, più la home.

- `npm run claude:validate`, `npm run -s claude:bench -- --base <sha>` per config, nessuna nuova warning, crescita contesto sempre caricato ≤2% salvo motivazione accettata. Misure token solo se richieste, non dedurre token da caratteri.
- UI: `npx tsc -b` mentre si itera; `npm run smoke` a chiusura. Smoke include build, che include validate:data, validate:i18n, validate:3d, test:3d:unit, tsc, test:seo, i18n:audit, Vite, SSR, prerender, seo:check, perf:budget. Fermarsi al primo errore; riutilizzare risultati solo con fingerprint identico.
- A11y: `npm run preview:static` e `npm run audit:a11y`, `npm run audit:contrast` contro BASE locale secondo guide; contrasto su tutti gli accenti, keyboard e screen reader, Safari iOS e Chrome Android reali quando disponibili. Non dichiarare test fisici se simulati.
- SEO: confronto inventario URL, canonical/hreflang, metadata, structured data, sitemap, 404, link HTML, tutte le traduzioni esistenti. Nessuna modifica slug.
- Social: `npm run social:validate`; dry-run ammessi da regole correnti, confrontare asset e contract, nessuna modifica a history, queue, catalog, receipts, publication, analytics, token, orari o automazioni. Nessun import Remotion da src.
- 3D: `npm run test:3d` quando l'area è coinvolta, verificare lazy loading esplicito, lifecycle e screenshot. Non introdurre 3D in home.
- PWA: manifest, scope e HTTPS; SW non cachea segreti/form, versionamento cache e update, non cachea tutte le mappe. Test aggiornamento release, offline fallback, rotte localizzate e 404. Nessun offline esteso richiesto.
- Controlli automatici del service worker in locale (`scripts/check-sw.ts`): 12/12 superati il 15 dicembre 2026
  (dettaglio in «Chiusura definitiva della fase M8»). Non sostituiscono il controllo su Vercel qui sotto.
- **Controllo manuale obbligatorio prima del rilascio (registrato il 15 dicembre 2026, NON ancora eseguito):**
  verifica del service worker su una Preview Vercel reale, da loggati (le Preview sono protette da SSO e non sono
  raggiungibili dalla sessione). Da registrare con data ed esito solo quando eseguito:
  - DevTools → Application → Service Workers: `/sw.js` attivo con scope `/`; risposta di `/sw.js` con
    `Cache-Control: no-cache` e le intestazioni di sicurezza globali (CSP compresa);
  - Cache Storage: una sola cache `amv-assets-<hash>` con soli file `/assets/…-<hash>.(js|css|woff2)`, nessuna pagina,
    immagine o risorsa di altri domini;
  - rete offline (DevTools → Network → Offline): una pagina `/it/…` mostra la pagina offline in italiano, senza errori
    CSP in console; tornati online la pagina vera si carica;
  - un URL inesistente risponde ancora 404; il modulo di segnalazione funziona (richiesta a Web3Forms non intercettata);
  - dopo un nuovo deploy la cache precedente viene sostituita.
- Security: validazione backup JSON con schema/versione/limite/ID, no HTML/codice, prototype-pollution e input malformati; form, consenso, legale e link affiliate conservati.
- Report di ogni milestone: STATUS, SHA, file, prove reali, test skipped/why, rischi, owner steps. Non inventare PASS; stop e diagnosi secondo CLAUDE.md.

## Decisioni tecniche ancora aperte
Queste sono decisioni implementative, non requisiti approvati. "Raccomandazione M0" indica l'opzione proposta; la
scelta si fa nella milestone indicata, con il test elencato.

1. **Rotazione giornaliera Hero/Discovery su sito statico.** Scegliere tra manifest/date deterministiche e
   aggiornamento post-hydration controllato, oppure build programmata solo se già disponibile e autorizzata. Non
   promettere rotazione vera a runtime con la sola data della build; evitare hydration mismatch, doppio fetch Hero o
   costo aggiuntivo. Misurare. Nessuna nuova automazione AI.
   - *Raccomandazione M0 (M3):* Hero scelto in SSR in base alla data di build (UTC), senza swap sul client, quindi
     un solo fetch LCP. Discovery, sotto la piega, ruota dopo l'hydration in base alla data UTC, con dimensioni
     riservate.
   - Non dipendere dai commit quotidiani delle automazioni social su `main`, anche se dovessero già provocare deploy:
     va verificato, ma senza farne un meccanismo.
   - Test: smoke con hydration, CLS, una sola richiesta per l'immagine Hero.
2. **Metadati tipo/genere/recent/3D.** Inventario dei campi effettivi; fallback espliciti, nessuna data inventata,
   nessuna modifica ai dataset di produzione senza richiesta separata. Contatori generati al build.
   - *Verificato M0:* disponibili `tags`, `metadata` (author, publisher, yearStart, yearEnd) e `countWorldScenes`;
     assenti tipo e data di aggiunta.
   - *Raccomandazione:* i filtri senza dati restano nascosti.
3. **Indicizzazione del catalogo espandibile.** Link HTML a tutti i mondi con una strategia compatibile col prerender,
   testata anche senza JS. Non usare il solo sitemap come sostituto della navigazione.
   - *Raccomandazione M0 (M3):* tutte le card in SSR come link; quelle oltre la dodicesima con `hidden` sia sul server
     sia sul client, così il primo render è identico.
   - Test: HTML prerenderizzato senza JS, `seo:check`.
4. **Migrazione preferenze.** Schema versionato e compatibile con lo store reale; scelte browser-only dopo
   l'hydration; tema senza flash con una strategia SSR/CSP verificata.
   - *Verificato M0:* la CSP (`vercel.json`) ammette solo l'hash dell'attuale script inline del consenso cookie.
   - **Decisione owner (preparazione M2):** un solo script inline (consenso + tema) che sostituisce l'attuale, con
     il nuovo hash al posto del vecchio in `vercel.json`. Diff protetto B, da approvare.
   - *Verificato:* la privacy policy cita solo lingua e scelte cookie tra le preferenze locali. In M2 va aggiunto il
     tema nelle sei lingue; il testo legale richiede l'approvazione dell'owner.
   - Test: nessun flash nei due temi, smoke con hydration, CSP senza violazioni in console.
5. **Artwork e logo finali.** Rispettare le licenze; verificare il contrasto reale su tutti i mondi. Pagine partner,
   social mancanti e changelog: solo fonti verificate, mai dati demo in produzione.
6. **Accenti accessibili.** Varianti per tema derivate da `AnimeWorld.theme` senza toccare i dataset.
   **Decisione owner (preparazione M2):** calcolate al build.
   - Test: `audit:contrast` su tutti i mondi disponibili, in entrambi i temi.
7. **Nuove pagine statiche** (What's New, Roadmap, Partner).
   - Diventano nuovi `StaticPage` in `src/seo/paths.ts`, sotto `/:lang/<page>`, nello stesso spazio di
     `:worldSlug/*`. Servono un test sui nomi riservati rispetto agli `urlSlug` e veri 404.
   - Le nuove URL cambiano `scripts/seo-baseline.json`: aggiornarlo è una decisione dell'owner (M8).
8. **Preview non indicizzabile.**
   - Vercel Preview con Deployment Protection, configurata dall'owner. Verificare `X-Robots-Tag: noindex` con
     `curl -I` sull'URL di preview.
   - Nessun `noindex` nel codice di produzione, nessun nuovo progetto.
