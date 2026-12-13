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
  come controllo; la rimozione è una modifica a `package.json`, da approvare separatamente.

**Esito M0 (approvato dall'owner il 13 dicembre 2026).**
- Nessun nuovo agente.
- Una sola nuova componente: la skill manuale `/redesign-animapverse` (`disable-model-invocation: true`), router
  delle milestone di questo piano.
- La QA visiva resta a `qa-performance-engineer`.
- Le estensioni di `frontend-specialist` e `qa-performance-engineer` sono rinviate a un ciclo successivo.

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
  landscape e il tema chiaro richiedono un helper Playwright nello scratchpad. Un nuovo script nel repository è una
  proposta separata.
- Hash e artefatti pesanti restano fuori dal repository; nel repository va solo un report sintetico.

Checkout pulito su branch `feat/animapverse-2.0`, base aggiornata da origin/main, SHA registrato. Isolare i propri cambi, non toccare branch o file delle automazioni. Salvare inventario rotte/locali e URL, canonical/hreflang, sitemap, conteggi entità/ID e riferimenti, hash dataset/asset/contratti social, screenshot rappresentativi (temi, desktop, mobile portrait/landscape, 320/390/430/768/1440/3440), build time, report bundle, performance lab e audit a11y/contrast. Non salvare segreti, artefatti pesanti o dati personali nel repo. Un `npm run smoke` include build, perciò non ripetere build prima. Usare fingerprint per evidenze valide. Eseguire `social:validate` e dry-run rappresentativi solo con procedure esistenti e scope approvato. Nessuna pubblicazione o stato produzione.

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
| 9 | Preview integrata e regressione completa | orchestratore / specialist review | tutti i gate, confronto baseline, revisione owner con dati reali |
| 10 | Rilascio | owner | approvazione esplicita distinta; piano rollback, verifica post-deploy |

Sequenziare scritture sulle stesse aree. Milestone con commit coerenti, test mirati prima del gate completo. Non introdurre feature flag permanente o framework nuovo senza motivazione. Sincronizzare main senza perdere aggiornamenti social, verificare conflitti e aggiornare baseline solo per cambi indipendenti documentati. Preview privata/non indicizzabile mediante configurazione verificata, senza applicare noindex alle pagine di produzione. Non creare deploy, progetto Vercel o nuovi permessi senza richiesta.

## Gate tecnici

Budget attuali rilevati in `scripts/perf-budget.mjs`: JS critical Brotli 175 KiB home, 230 world, 540 map; eager 175 home, 540 world/map; CSS Brotli 13 KiB; font preload ≤2; ogni `<img>` homepage in `/assets/` ≤64 KiB; DOM ≤15.500 elementi; preview mappa minima ≤170 KiB; raster mappa senza preview ≤400 KiB. Non aumentare budget né aggiornare baseline SEO per far passare il restyling. Controllare anche risorse fuori dalla copertura del guard. Obiettivi CWV p75: LCP ≤2,5 s, INP ≤200 ms, CLS ≤0,1. Misure lab (mediana di 3 con condizioni identiche) non equivalgono a field data e non sono gate CI rigidi nel repo.

**[Verificato M0] Budget, semantica e margini.** I valori coincidono con `scripts/perf-budget.mjs`.
- I massimi registrati nei commenti dello script (2026-12-04, non rimisurati in M0) sono: JS critico della home
  159,0 KiB su 175 e CSS 11,1 KiB su 13. Il margine per il tema chiaro e i token semantici è quindi di circa
  1,9 KiB di CSS; il multiverso, la ricerca globale e i preferiti vanno in chunk lazy.
- Il controllo immagini legge solo l'attributo `src` dei `<img>` sotto `/assets/`, nella sola home `en`/`it`. Non
  copre `srcset`, `<picture>`, sfondi CSS, altri percorsi né le altre lingue.
- Il campione di pagine comprende ogni tipo di pagina dei mondi pubblicati, in `en` e `it`, più la home.

- `npm run claude:validate`, `npm run -s claude:bench -- --base <sha>` per config, nessuna nuova warning, crescita contesto sempre caricato ≤2% salvo motivazione accettata. Misure token solo se richieste, non dedurre token da caratteri.
- UI: `npx tsc -b` mentre si itera; `npm run smoke` a chiusura. Smoke include build, che include validate:data, validate:i18n, validate:3d, test:3d:unit, tsc, test:seo, i18n:audit, Vite, SSR, prerender, seo:check, perf:budget. Fermarsi al primo errore; riutilizzare risultati solo con fingerprint identico.
- A11y: `npm run preview:static` e `npm run audit:a11y`, `npm run audit:contrast` contro BASE locale secondo guide; contrasto su tutti gli accenti, keyboard e screen reader, Safari iOS e Chrome Android reali quando disponibili. Non dichiarare test fisici se simulati.
- SEO: confronto inventario URL, canonical/hreflang, metadata, structured data, sitemap, 404, link HTML, tutte le traduzioni esistenti. Nessuna modifica slug.
- Social: `npm run social:validate`; dry-run ammessi da regole correnti, confrontare asset e contract, nessuna modifica a history, queue, catalog, receipts, publication, analytics, token, orari o automazioni. Nessun import Remotion da src.
- 3D: `npm run test:3d` quando l'area è coinvolta, verificare lazy loading esplicito, lifecycle e screenshot. Non introdurre 3D in home.
- PWA: manifest, scope e HTTPS; SW non cachea segreti/form, versionamento cache e update, non cachea tutte le mappe. Test aggiornamento release, offline fallback, rotte localizzate e 404. Nessun offline esteso richiesto.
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
   - *Raccomandazione:* estendere quello script inline e aggiornare l'hash. È una modifica protetta di `vercel.json`,
     con review di `security-devops`.
   - Da verificare: che la cookie policy copra la preferenza salvata in localStorage.
   - Test: nessun flash nei due temi, smoke con hydration, CSP senza violazioni in console.
5. **Artwork e logo finali.** Rispettare le licenze; verificare il contrasto reale su tutti i mondi. Pagine partner,
   social mancanti e changelog: solo fonti verificate, mai dati demo in produzione.
6. **Accenti accessibili.** Varianti per tema derivate da `AnimeWorld.theme` senza toccare i dataset, calcolate al
   build oppure a runtime (M2).
   - Test: `audit:contrast` su tutti i mondi disponibili, in entrambi i temi.
7. **Nuove pagine statiche** (What's New, Roadmap, Partner).
   - Diventano nuovi `StaticPage` in `src/seo/paths.ts`, sotto `/:lang/<page>`, nello stesso spazio di
     `:worldSlug/*`. Servono un test sui nomi riservati rispetto agli `urlSlug` e veri 404.
   - Le nuove URL cambiano `scripts/seo-baseline.json`: aggiornarlo è una decisione dell'owner (M8).
8. **Preview non indicizzabile.**
   - Vercel Preview con Deployment Protection, configurata dall'owner. Verificare `X-Robots-Tag: noindex` con
     `curl -I` sull'URL di preview.
   - Nessun `noindex` nel codice di produzione, nessun nuovo progetto.
