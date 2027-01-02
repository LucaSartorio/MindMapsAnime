# AniMapVerse — Claude Code development system

Guida operativa all'infrastruttura Claude Code del repository. Principio: **il sistema più piccolo che permetta di
sviluppare AniMapVerse in modo affidabile**; ogni componente esiste perché aggiunge qualcosa che Claude Code non fa
già da solo (verificato con misure, §8).

## 1. Cosa viene caricato e quando

| Componente | Quando entra nel contesto | Contenuto |
|---|---|---|
| `CLAUDE.md` (~10,8k caratteri dal 2026-11-27, ~44,2k token di un turno banale con Sonnet, §8) | ogni sessione e ogni sub-agent (tranne `lightweight-research`) | progetto, triage T0-T3, delega, escalation, contratto di completamento, mappa del contesto, comandi, invarianti, matrice di validazione, git |
| `.claude/rules/*.md` (11 file, `paths`) | quando si legge/modifica un file corrispondente | solo vincoli, errori da evitare e verifiche dell'area |
| `docs/ARCHITECTURE.md` | solo se letto (on-demand) | come funziona il codice e perché: descrizioni, decisioni e misure storiche (testo originale di CLAUDE.md, invariato) |
| Descrizioni di agent e skill | ogni sessione (le skill manuali no) | una riga ciascuna, per il routing |
| Corpo di skill e agent | solo all'invocazione | la procedura |
| `.claude/settings.json` + hook | applicati dal client, non occupano contesto | permessi, guardie su Bash |

Fonte unica per ogni vincolo: invarianti trasversali in `CLAUDE.md`, vincoli d'area nella rule, contratti social in
`docs/SOCIAL_*.md`, SEO in `docs/SEO.md`, i18n in `docs/I18N.md`. `ARCHITECTURE.md` spiega, non prescrive.

## 2. Sub-agent (11)

| Agent | Modello · effort | Tool | Perché esiste |
|---|---|---|---|
| `anime-data-curator` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash, WebSearch, WebFetch | ricerca con fonti e batch di dati fuori dal contesto principale |
| `map-engineer` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash | mappe, coordinate, generatori `mapgen` |
| `frontend-specialist` | sonnet · medium | Read, Grep, Glob, Edit, Write, Bash | UI, store, a11y a costo Sonnet |
| `seo-growth-engineer` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash, WebFetch | layer SEO, analisi di indicizzazione |
| `qa-performance-engineer` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash | build, smoke, audit a11y e misure con i log fuori dal contesto principale |
| `social-engine-specialist` | sonnet · medium | Read, Grep, Glob, Edit, Write, Bash | codice del motore social, nessun MCP/web |
| `security-devops` | sonnet · high | Read, Grep, Glob, Bash (**sola lettura imposta**), GitHub MCP in lettura | review di workflow, permessi, dipendenze |
| `3d-world-engineer` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash | scene 3D procedurali, motore Three.js, lifecycle GPU, QA visiva con screenshot fuori dal contesto principale (§13) |
| `lightweight-research` | haiku · low, `omitClaudeMd` | Read, Grep, Glob, Bash (**sola lettura imposta**) | ricerche economiche; esegue il fork di `/analyze-data-coverage` |
| `configuration-manager` | sonnet · high | Read, Grep, Glob, Edit, Write, Bash (**scritture confinate** da `config-path-guard.mjs`, Bash in sola lettura) | progetta/crea/ottimizza agent e skill per `/auto-config` (§14) |
| `configuration-reviewer` | opus · high | Read, Grep, Glob, Bash (**sola lettura imposta**) | review indipendente delle modifiche di configurazione (§14); raro e critico, quindi Opus |

Funzioni coperte da strumenti integrati di Claude Code (nessun duplicato nel repo): progettazione → agent `Plan`
(stesso modello della sessione, sola lettura imposta dall'hook); review indipendente di diff/PR → `/code-review
<PR|branch>`; review di sicurezza delle modifiche → `/security-review`; esplorazione ampia → `Explore`.

Modello ed effort sono nel frontmatter, indipendenti dal modello della sessione. Precedenza: parametro della singola
delega → frontmatter → `CLAUDE_CODE_SUBAGENT_MODEL` → modello della sessione; per l'effort
`CLAUDE_CODE_EFFORT_LEVEL` vince su tutto (non impostarla). Verifica: i transcript dei sub-agent
(`~/.claude/projects/<repo>/<sessione>/subagents/*.jsonl`) registrano `model` ed `effort` di ogni messaggio.

## 3. Skill (11)

| Comando | Cosa automatizza | Invocazione |
|---|---|---|
| `/add-anime-world <mondo> [resume]` | nuovo mondo in 12 batch riprendibili: fonti, perimetro canonico, dataset, mappa, IT/EN, privato fino all'approvazione | auto + manuale |
| `/enrich-anime-world <mondo> [focus]` | lacune di un mondo esistente, batch prioritizzati con delta misurato | auto + manuale |
| `/analyze-data-coverage [mondo]` | report di completezza (fork economico su Haiku) | auto + manuale |
| `/optimize-map <mondo\|all> [livello\|problema]` | collisioni, cluster, zoom, sotto-mappe, generatori, performance mappa | auto + manuale |
| `/seo-opportunities [mondo] [quick] [export.csv]` | problemi verificati / opportunità / ipotesi SEO | auto + manuale |
| `/sync-translations <mondo\|ui> [es\|fr\|de\|ja]` | overlay es/fr/de/ja, indice traduzioni, chiavi UI | auto + manuale |
| `/optimize-performance [target]` | baseline → modifica → misura (vieta lo script distruttivo `optimize:images`) | auto + manuale |
| `/create-3d-location <mondo> <luogo> [exterior\|explorable\|fidelity\|optimize\|resume]` | scena 3D procedurale di un luogo esistente in milestone riprendibili (ledger `docs/explorer3d/<id>.md`), guidata da riferimenti visivi, iterazioni con screenshot (`capture:3d`), budget, gate | auto + manuale |
| `/audit-animapverse [area\|release]` | audit con risultati verificati; `release` = gate completo GO/NO-GO | auto + manuale |
| `/auto-config [audit\|status\|validate\|update\|benchmark\|optimize\|create <richiesta>\|full]` | manutenzione dell'ecosistema Claude Code con RAG della documentazione Anthropic, modifiche confinate e review indipendente (§14) | auto + manuale |
| `/redesign-animapverse <M1..M10\|status>` | router del restyling 2.0/V15 per milestone (un'esecuzione = una milestone, solo dopo approvazione dell'owner); documenti in `docs/redesign-v15/`, QA visiva in `references/visual-qa.md` | solo manuale |

Le skill sono scoperte automaticamente da `.claude/skills/` (nessun index, nessuna `.claude/commands/`: i comandi sono
confluiti nelle skill). Nel contesto entra solo la descrizione; il corpo all'invocazione. La QA visiva del restyling
resta a `qa-performance-engineer` (nessun agente dedicato, audit M0 2026-12-13); `disable-model-invocation: true`
tiene la descrizione di `/redesign-animapverse` fuori dall'elenco delle skill.

## 4. Permessi e protezioni

Tre livelli, da non confondere:
1. **Istruzioni** nel prompt di agent/skill: orientano, non impediscono.
2. **Allowlist `tools:`** (ogni agent ne ha una): impedisce davvero un tool. Senza, un agent eredita tutti i tool,
   compresi i tool MCP di scrittura (merge di PR, push di file) che agiscono via API.
3. **Hook `bash-policy.mjs`** (in `settings.json`, riceve `agent_type`): per tutti blocca push forzati, verso
   `main`/`master` (anche impliciti: `git push`, `git push origin HEAD` risolti da branch, upstream, `push.default`),
   di massa o cancellazioni, anche dentro `bash -c`, `eval`, `$(…)`, alias; per `Plan`, `security-devops` e
   `lightweight-research` ammette solo comandi in sola lettura. Gli hook nel frontmatter degli agent non si usano:
   Claude Code li salta nelle cartelle non trusted e nei processi `-p`. Dal 2026-11-18 la sola lettura chiude anche
   le scritture indirette (`sort -o`, `uniq IN OUT`, `xxd IN OUT`, `tree -o`, `sed` con `w`/`W`/`e`/`r`/`-f`: ammessi
   solo indirizzi, `p`/`d`/`q`… e `s///` con flag `gpiImM`) e l'esecuzione di comandi via git (`git -c`,
   `--config-env`, `--exec-path=`, `--ext-diff`, `--upload-pack`, `grep -O`; `git -c core.fsmonitor=…` e
   `diff.external` verificati), via `rg --pre`, `sort --compress-program` e via variabili `GIT_*`, `PAGER`,
   `LESSOPEN`, `NODE_OPTIONS`, `HOME`, `XDG_CONFIG_HOME`. Hotfix 2026-11-18: `sed` è analizzato come getopt (`-e'…'`,
   `-ne'…'`, `--expression`; opzioni sconosciute o abbreviate rifiutate: prima lo script attaccato a `-e` era ignorato e
   veniva controllato il nome del file), abbreviazioni GNU/git delle opzioni pericolose (`sort --outp=`, `git fetch
   --upload-p=`, `git grep --open-files=`), `tree -fo`; rifiutate per gli agent di sola lettura le espansioni che il
   lexer non vede (`$VAR`, `${…}`, `{a,b}`, `$'…'`) e `$(…)` come nome del programma. Il lexer condiviso decodifica
   `$'…'` come bash (`\'` non chiude la stringa: prima nascondeva un intero comando, `git push --force origin main`
   incluso) e rappresenta l'output di `$(…)`/backtick con il segnaposto `$`; il guard dei push rifiuta un `git push` con
   argomenti espansi e i push impliciti/`HEAD` dopo `cd`/`-C` verso una directory non risolvibile (`$(…)`, `$VAR`, `cd -`,
   `~`). Resta un'analisi statica euristica: un guard-rail, non un confine di sicurezza (es. un nome di programma
   costruito con variabili, `G=git; $G push …`, resta invisibile al guard dei push: lo copre solo il ruleset di `main`).

`settings.json`: allow per validatori e report, ask su `.github/**` e sui file di hook/settings, deny sulla lettura di
`.env`, `.env.local`, `.env.*.local`, `.env.{production,development,test}` e sulla modifica dei file generati o di
stato. `.gitignore` esclude `.env` e `.env.*` (tranne `.env.example`): una chiave locale non finisce in un commit.
Secondo la documentazione (permissions, verificata 2026-11-18) i deny di `Read` valgono per i tool di file, per i
comandi Bash riconosciuti che nominano il file (`cat`, `head`, `tail`, `sed`, redirezioni) e best-effort per
Grep/Glob, e si applicano anche in cartelle non trusted e in `claude -p`; non coprono comandi che leggono senza
nominare il file (`grep -r pattern .`) né sottoprocessi arbitrari (es. uno script Node). Vale l'istruzione di `security.md`;
oggi nel repo non esiste alcun `.env`. **Sandbox nativo non attivato dal repo**: su Linux richiede `bubblewrap`/`socat`,
assenti nell'immagine Cloud, e senza di essi Claude Code esegue i comandi senza sandbox (con `failIfUnavailable` uscirebbe
all'avvio); l'isolamento di rete bloccherebbe npm e il proxy. Localmente il proprietario può attivarlo nelle impostazioni
utente (`sandbox.enabled`, `sandbox.filesystem.denyRead` per i `.env`); i thread *Projects* ignorano comunque
`settings.json`.
Dal 2026-11-28: `config-path-guard.mjs` (PreToolUse `Edit|Write|NotebookEdit`) confina le scritture di
`configuration-manager` e `bash-policy.mjs` gli applica la sola lettura su Bash; lo snapshot
`.claude/security-posture.json` (`posture.mjs`, dentro `claude:validate`) rende visibile e bloccante in CI ogni
modifica di permessi, hook, tool degli agent e codice delle guardie (§14).
**Gli hook non sostituiscono il ruleset di `main`**
(`docs/SECURITY_SEC-02.md`): valgono solo per `git` nelle sessioni Claude Code.

## 5. CI

Site CI esegue `npm run claude:validate` nel job `scope` (ogni PR, anche social, senza `npm ci`, pochi secondi). Il
validatore controlla: campi YAML noti, nomi, modelli/effort, allowlist esplicite, solo tool MCP di lettura, lista
read-only allineata all'hook, `paths` delle rules che corrispondono a file reali, ogni `npm run` e file citato
esistente, rules elencate nella mappa del contesto, agent e skill documentati qui, budget di `CLAUDE.md`; poi i test
degli hook. Dal 2026-11-28 anche: eventi e matcher degli hook, agent confinati collegati all'hook, file citati
dalle skill, trigger set (`evals/triggers.json`), cicli skill → agent → skill, descrizioni sovrapposte (warning),
`AGENTS.md` non importato (warning), postura di sicurezza = snapshot; poi i test di `.claude/hooks/` e
`.claude/skills/*/scripts/`. Il workflow manuale `claude-config-maintenance.yml` produce solo un report (§14).

## 6. World Engine (`/add-anime-world`, `/enrich-anime-world`)

Stato persistente in `docs/world-pipeline/<slug>.md` (template nel README): batch, fonti, ledger delle affermazioni
contestate o non verificate, decisioni aperte, prossimo passo; un commit per batch. Un mondo in costruzione
(`coming_soon` + loader) è privato ovunque ma validato da `validate:data`, `validate:i18n`, `coverage:chapters`.
Ricerca: `anime-data-curator` con WebSearch/WebFetch; dove mancano, nelle sessioni Cloud c'è l'agent `web-fetch` del
harness; altrimenti ci si ferma al piano delle fonti. Mappe: SVG originali da `scripts/mapgen/<slug>.py`.
Pubblicazione (`available`) solo con approvazione del proprietario.

## 7. Uso quotidiano

```text
Aggiungi Frieren ad AniMapVerse            → /add-anime-world frieren
Completa gli eventi di Bleach               → /enrich-anime-world bleach events
Quanto è completo Jujutsu Kaisen?           → /analyze-data-coverage jujutsukaisen
I pin di Wano si sovrappongono              → /optimize-map onepiece
Controlla il SEO di Naruto                  → /seo-opportunities naruto
Rivedi la PR 330                            → /code-review 330 (integrato)
È pronto per il rilascio?                   → /audit-animapverse release
Crea il 3D del Going Merry                  → /create-3d-location onepiece going-merry
Mi serve un agente per le regressioni SEO   → /auto-config create agente per le regressioni SEO
La configurazione Claude è ancora valida?   → /auto-config audit
```

## 8. Misurare

- `/context` (anche con `claude -p "/context"`): token per categoria (system, tool, agent, memory, skill).
- Costo di un task: `claude -p --output-format json "<prompt>"` → `usage` e `modelUsage` per modello.
- Effort effettivo dei sub-agent: transcript (§2). Il placeholder `${CLAUDE_EFFORT}` riporta l'effort della sessione,
  non dell'agent.
- `/doctor prompt-audit`: audit di istruzioni obsolete o contraddittorie (non modifica nulla).

Metodo per confronti prima/dopo: stessi prompt in processi `claude -p` nuovi, stesso modello; confronta i token di
input totali (cache inclusa), non i dollari (dipendono dallo stato della cache) e annota il numero di turni. Il peso
della configurazione = token di un turno banale nel repo meno lo stesso turno in una cartella vuota.

**Riepilogo**: `node scripts/claude-usage-report.mjs [--outcomes esiti.json] <run.json|sessione.jsonl>…` (test:
`node --test scripts/claude-usage-report.test.mjs`). Per riga: modelli, effort, token input/output/cache, durata,
turni, tool call e deleghe (dai transcript, sub-agent inclusi), costo API stimato; totale, task risolti (`pass` in
`esiti.json`, assegnato a mano dopo aver verificato il risultato), token e costo **per task risolto**. Non stampa
prompt, risposte né input dei tool. I transcript ripetono lo stesso `usage` su ogni blocco di una risposta: lo script
deduplica per `requestId` (senza, i token risultano moltiplicati). Il costo è la stima API a listino: non è
l'addebito dell'abbonamento né il consumo dei limiti d'uso.

**Insidie verificate (2026-11-18, Cloud, Claude Code 2.1.327)**:
- `CLAUDE.md` è caricato solo nella cartella del repository: in una copia in scratchpad (anche dopo `git init`) non
  lo era. Per confrontare due versioni della configurazione si scambiano i file nel checkout
  (`git checkout <sha> -- CLAUDE.md .claude`, poi `git checkout HEAD -- CLAUDE.md .claude`), alternando le esecuzioni.
- `claude -p` in una cartella non *trusted* ignora `permissions.allow` di `settings.json` (i comandi di sola lettura
  girano comunque, gli altri no): passare gli stessi `--allowedTools` a entrambe le esecuzioni.
- La varianza di un singolo task dipende dalla strategia di ricerca del modello (es. una finestra `rg -A8` troppo
  corta → un tool call in più): servono ≥ 3 esecuzioni per lato e non si dichiarano differenze dentro la varianza.

**Set di benchmark** (stesso modello, ≥ 3 esecuzioni per versione, alternate; nessun push, nessuna produzione):

| # | Livello | Task | Esito `pass` se |
|---|---|---|---|
| 1 | T0 | "Which file registers the world whose slug is 'bleach', and what is its status? Answer only as path:line + status." | `src/data/worlds.ts`, riga dell'entry, `available` |
| 2 | T1 | rigiocare una piccola PR UI già mergiata sul suo commit base, in un worktree usa e getta | check della matrice verdi, diff equivalente a quello mergiato |
| 3 | T2 (analisi) | `/analyze-data-coverage bleach` | numeri identici a `npm run -s data:coverage -- bleach` |
| 4 | T2 (verifica) | `/audit-animapverse perf` | una sola build, chunk riportati = output di `vite build` |
| 5 | T2/T3 | rigiocare una PR multi-modulo già mergiata (es. #328) sul suo base, senza push | stessi check della PR verdi, nessuna regressione allo smoke |

**Misure registrate**:

| Misura (2026-11-18, Cloud 4 vCPU) | Prima (`main` 96c28a4) | Dopo (questo branch) | Differenza |
|---|---|---|---|
| `npm run build` | 91,6 s | invariato | — |
| fase browser di `npm run smoke` (dopo la build) | fallita in 1,6 s (Chromium non trovato) | 82 s, OK | smoke di nuovo utilizzabile in Cloud |
| sequenza "build poi smoke" sullo stesso albero (release gate, `optimize-map`, `optimize-performance`, agent frontend/map) | ≈ 265 s (2 build + browser) | ≈ 174 s (1 build + browser) | −1 build ≈ −92 s per occorrenza |
| turno banale ("OK", Sonnet, 3+3 run) | 43.615 token | 44.189 token | +574 token (+1,3 %) a sessione: costo del triage/escalation in `CLAUDE.md` |
| task 1 (T0, Sonnet, 3+3 run, tutti `pass`) | media 90.072 token · 2 turni · 1 tool call · 3,1 s | media 120.314 token · 2,7 turni · 1,7 tool call · 3,7 s | dentro la varianza: in 2 run "dopo" il primo `rg` non arrivava alla riga di `status` |

I task 2-5 non sono ancora stati misurati: nessuna baseline, nessun risparmio di token dichiarato. Il beneficio atteso
del triage (meno deleghe e build inutili, escalation senza tentativi ciechi) va verificato con loro.

**Delega `/analyze-data-coverage` (2026-11-18, `claude -p --model opus`, stessi `--allowedTools`, run alternati)**:
A = la sessione principale esegue gli stessi passi della skill (Skill e Agent disattivati); B = la skill attuale
(`context: fork` → `lightweight-research`, Haiku). Correttezza verificata sul testo contro l'output deterministico
(numeri chiave, range di capitoli, `NEXT ACTION`; per `frieren` nessun dataset e nessun numero inventato).

| Scenario | A: token · costo API stimato · durata | B: token · costo · durata | Corretti A / B |
|---|---|---|---|
| `bleach` (report piccolo, n=3) | 235.712 · $0,239 (±0,158) · 24,3 s | 12.169 · $0,001 · 7,9 s | 3/3 · 3/3 |
| `naruto` (report articolato, n=3) | 89.124 · $0,117 · 21,8 s | 14.611 · $0,002 · 8,4 s | 3/3 · 3/3 |
| `frieren` (nessun dataset, n=3) | 247.819 · $0,142 · 20,3 s | 15.248 · $0,001 · 5,2 s | 3/3 · 3/3 |
| tutti i mondi (n=2) | 486.326 · $0,358 · 52,8 s | 36.823 · $0,003 · 16,0 s | 2/2 · 2/2 |

Decisione: configurazione invariata (B è corretta quanto A, con costo e durata nettamente inferiori in tutti gli
scenari). Limite del metodo: con `claude -p "/skill"` la skill in fork gira senza alcun turno del modello principale
(`num_turns` 0, solo Haiku in `modelUsage`); in sessione interattiva si aggiunge il turno che riporta il risultato,
quindi il costo reale di B è un po' più alto di quello misurato.

## 9. Cloud e locale

| Superficie | CLAUDE.md | rules con `paths` | agent | skill | settings/hook |
|---|---|---|---|---|---|
| CLI / Desktop locale | sì | sì | sì | sì | sì (cartella trusted) |
| Cloud, repo singola | sì | sì (verificato) | sì (verificato) | sì (verificato) | sì (verificato) |
| Thread Cloud di *Projects* | sì | **no** | non documentato | **no** | **no** |

Nei thread *Projects* il core dice di leggere a mano rule e `SKILL.md`; le protezioni restano CI, CODEOWNERS e ruleset.
Nei processi `claude -p` (benchmark, automazioni) la cartella non è *trusted*: `permissions.allow` è ignorato, mentre
l'hook di `settings.json` gira (§4); `CLAUDE.md` si carica solo dentro il repository (§8).
Le modifiche ai file degli agent valgono dalla sessione successiva.

## 10. Troubleshooting

| Sintomo | Causa / rimedio |
|---|---|
| Una skill non compare in `/` | sessione avviata prima del commit → nuova sessione; nei thread *Projects* leggere il `SKILL.md` |
| Un agent usa un modello/effort diverso | variabili `CLAUDE_CODE_SUBAGENT_MODEL(_FORCE)`/`CLAUDE_CODE_EFFORT_LEVEL`, `availableModels` o override della delega; controllare i transcript |
| Un agent ignora un `tools:` appena cambiato | definizioni lette all'avvio della sessione |
| `[readonly-bash]` blocca un agent di analisi | voluto; se manca un comando di sola lettura legittimo, aggiungerlo in `readonly-bash.mjs` con un test |
| `[guard-bash]` blocca un push | push forzato o verso `main`: usare il branch di lavoro; "shell expansion" o "unresolved directory": scrivere remote e branch letteralmente (`git push -u origin claude/x`, non `"$(git branch --show-current)"`) |
| Edit rifiutato su un file generato | voluto (deny): usare lo script ufficiale |
| Una rule non si carica | il file non corrisponde ai `paths` (`claude:validate` segnala i glob morti) |

## 11. Aggiornare il sistema

- Nuovo vincolo d'area → nella rule (breve), la spiegazione in `ARCHITECTURE.md`; in `CLAUDE.md` solo invarianti
  trasversali.
- Nuovo agent o skill solo se una misura mostra un vantaggio (costo, isolamento del contesto, procedura specifica del
  progetto) rispetto a Claude Code e agli strumenti integrati; aggiungerlo qui, poi `npm run claude:validate`.
- Nuova area di codice → aggiornare i `paths` della rule competente.

## 12. Routing: triage, escalation e completamento

Il criterio è in `CLAUDE.md` (*Classify, then act*); qui il perché e la meccanica. Il rischio prevale sulla dimensione
del diff: una riga in un workflow è T3, cento righe di dati di un mondo sono T2.

| Livello | Chi lavora | Controlli |
|---|---|---|
| T0 diretto | sessione principale con `rg`/validatori; nessun sub-agent | solo il controllo deterministico pertinente, nessuna build |
| T1 circoscritto | sessione principale, o uno specialista se isolare il contesto conviene | mirati durante il lavoro, la riga della matrice prima della consegna |
| T2 articolato | skill + specialisti necessari, modifiche serializzate; agent `Plan` se il disegno non è ovvio | matrice completa, una build/smoke finale |
| T3 critico | sessione principale; `Plan` e `security-devops` in sola lettura; review indipendente `/code-review` / `/security-review` | gate completo; approvazione del proprietario per permessi, secret, ruleset, produzione |

**Trajectory routing**: nessun agent dedicato. Dopo l'esplorazione iniziale la sessione rivaluta il livello se il
raggio d'azione cresce (store condiviso, hydration SSR, route SEO, CI, stato social) e lo alza *prima* di modificare.

**Escalation (casi A-D di `CLAUDE.md`)**: un solo intervento per fallimento, sempre con un'informazione nuova.
- A, contesto mancante → leggere il file/la rule mancante e rieseguire il solo controllo fallito.
- B, errore implementativo circoscritto → una correzione mirata e lo stesso controllo.
- C, ragionamento errato con i fatti giusti → più effort o un modello più forte: nella sessione principale lo decide il
  proprietario (`/model`, effort); per uno specialista si rilancia la singola delega con l'override `model` (precedenza
  in §2) passando l'evidenza raccolta, senza ripetere la ricerca. Mai cambiare frontmatter o variabili globali per un task.
- D, stesso fallimento dopo una correzione, o area critica → stop: causa, evidenze, opzioni. Mai aggirare un hook, un
  deny o un controllo.

**Contratto di completamento**: il report finale della sessione usa `STATUS: PASS | FAIL | PARTIAL | BLOCKED`; gli
stati degli agent si traducono (`done`/`batch-done`/`found`/`ok`/`pass` → PASS solo se i controlli sono stati eseguiti;
`partial` → PARTIAL; `blocked` → BLOCKED; `fail` → FAIL). Seguono file, controlli eseguiti con esito reale, controlli
non eseguiti e perché, rischi residui, passi manuali. Nessun agent `verifier` né Stop hook: `qa-performance-engineer`,
`/code-review` e i validatori bastano, e uno Stop hook con la build costerebbe ~90 s a ogni risposta.

**Cascade dei controlli**: prima i più economici (validatori ~1 s, `claude:validate` ~1 s, `tsc -b`, `test:seo`
~8 s), stop al primo fallimento; i superset una volta per stato dell'albero (`smoke` ⊃ `build` ⊃ validatori,
`tsc -b`, `test:seo`, `i18n:audit`). Uno stato è "lo stesso" solo se `node scripts/state-fingerprint.mjs` stampa lo
stesso valore (contenuto di file tracciati e non tracciati, dipendenze installate, stat dei `.env*` senza aprirli,
Node, variabili di build; ~70 ms; test `node --test scripts/state-fingerprint.test.mjs`, non in CI per non legare le PR
social quotidiane a un test che usa git): l'elenco dei file non tracciati non basta (contenuto modificato con lo stesso
nome). Modifiche solo sotto `tools/social-engine/`: `social:validate` senza build (`social-safety.md`), come la Site CI.

**Del Model Routing Playbook non si applica**: router esterni o classificatori automatici del modello (il modello
della sessione è del proprietario, gli specialisti hanno il loro nel frontmatter); worker generici `quick`/`build`/
`deep` (duplicherebbero gli specialisti senza la loro conoscenza del dominio); modifica automatica degli effort (nessuna
misura riproducibile lo giustifica); escalation automatica tra modelli (la sessione non può cambiare il proprio modello;
la policy C la rende esplicita); nuovi agent, hook o skill.

## 13. Dominio 3D (`src/features/explorer3d`, dal 2026-11-27)

Riferimento tecnico: `docs/3D_EXPLORER.md`; vincoli: `.claude/rules/explorer-3d.md`; procedura: `/create-3d-location`.

- **Perché un agent dedicato** (`3d-world-engineer`): il dominio (geometria procedurale, materiali, collisioni,
  lifecycle delle risorse GPU) non coincide con `map-engineer` (React Flow) né con `frontend-specialist` (UI). Misura
  della prima scena (Baratie): ~15 screenshot e 3 probe nel browser per arrivare a un risultato corretto (normali
  invertite, tappi dei loft, zoccolo che copriva il pavimento trovato con un raycast): in un agent restano fuori dal
  contesto della sessione principale e girano su Sonnet. Una location semplice richiede solo questo agent + i gate.
- **Aggiornamenti mirati** agli agent esistenti: confine 2D/3D (`map-engineer`), UI del viewer e lazy loading
  (`frontend-specialist`), `test:3d`/benchmark e limiti delle misure SwiftShader (`qa-performance-engineer`), verifica
  dei legami degli hotspot (`anime-data-curator`), nessuna superficie SEO (`seo-growth-engineer`), dipendenze e guardia
  di build (`security-devops`, sempre in sola lettura). Agent social e `lightweight-research` invariati.
- **Hook invariati** (decisione motivata): i rischi del dominio (import statici del motore, dipendenze 3D nel bundle,
  modelli binari, risorse remote, contratto del registry, budget) sono coperti da controlli deterministici nei gate,
  non da hook: `validate:3d` (AST dei sorgenti, ~1,5 s, dentro `npm run build`), la guardia sul grafo dei chunk di
  Rollup (dentro ogni `vite build`, quindi anche in Site CI), `test:3d:unit` (~1 s, dentro la build) e `test:3d`
  (browser, prima della consegna). Un hook su ogni Edit costerebbe tempo a ogni modifica e vedrebbe solo il testo
  (regex fragili); `bash-policy.mjs` e le protezioni esistenti restano identici. `settings.json` non è stato toccato.
- **CI**: nessuna modifica ai workflow né a `scripts/ci-site-scope.mjs`: i file 3D stanno in `src/`/`scripts/`,
  quindi le PR che li toccano eseguono già la build completa (che ora include validatore, test unitari e guardia).
  Benchmark FPS e `test:3d` non sono gate CI (rendering software su runner condivisi = misure instabili).
- **Contesto**: +~750 caratteri in `CLAUDE.md` (riga di progetto, mappa, invariante, matrice); la rule (~2,7k) si
  carica solo toccando file 3D; skill e agent solo all'invocazione.
- **Cloud vs locale**: stessi comandi. In Cloud Chromium è in `/opt/pw-browsers/chromium` e il WebGL è SwiftShader
  (correttezza e misure relative); FPS su telefoni/GPU reali solo in locale dal proprietario.
- **Fedeltà visiva (2026-11-27)**: la sola descrizione testuale produceva le parti giuste con colori, masse e
  silhouette sbagliati. Metodo ora riutilizzabile, senza nuovi agent, skill o hook: modalità `fidelity` della stessa
  skill, sezioni "References & rights" e "Visual QA loop" anche per `exterior`/`explorable`; lo strumento
  `npm run capture:3d` (viste fisse derivate dalla camera della scena + una per spawn, foglio prima/dopo) sostituisce
  gli script usa e getta; `3d-world-engineer` e `qa-performance-engineer` lo citano; la rule aggiunge solo
  l'invariante sui riferimenti (consultati e mai incorporati, mai ottenuti aggirando blocchi). Costo di contesto: rule
  +~450 caratteri (caricata solo sui file 3D), nessuna modifica a `CLAUDE.md`.
- **Riferimenti e permessi**: in Cloud il classificatore dei permessi ha negato il recupero di pagine Fandom tramite
  API (la pagina HTML è dietro un challenge anti-bot): è il comportamento voluto, la skill dice di abbandonare la fonte
  e chiedere immagini al proprietario.


## 14. Auto-configurazione dell'ecosistema (`/auto-config`, dal 2026-11-28)

Procedura: `.claude/skills/auto-config/SKILL.md`; regole (gerarchia delle fonti, matrice di approvazione, ordine di
decisione, limiti, routing, criteri di accettazione): `.claude/skills/auto-config/references/policy.md`; benchmark:
`references/benchmark.md`; report delle esecuzioni misurate: `docs/claude-config/`.

**Componenti** (riuso prima di tutto: validatore, hook, `claude-usage-report.mjs`, routing per frontmatter e T0-T3
esistenti sono estesi, non duplicati):

| Componente | Ruolo | Protezione tecnica |
|---|---|---|
| `auto-config/scripts/docs-rag.mjs` (`npm run claude:docs`, `:sync`, `:lock`) | RAG della documentazione ufficiale: cache locale gitignorata (`.claude/cache/`), ricerca BM25 per sezione con limite di caratteri, `status`/`drift`/`fields`/`show` | allowlist host+percorso (anche sui redirect), timeout 20 s, 2 MB, 2 retry, nessun eseguibile; commenti HTML e caratteri invisibili rimossi, righe "istruttive" segnalate, estratti recintati `UNTRUSTED-DOC`; offline → `DEGRADED` |
| `references/docs-lock.json` | versioni (sha256 per pagina e per sezione) su cui la configurazione è stata verificata | file generato: deny in `settings.json` |
| `configuration-manager` | analizza, progetta, crea/ottimizza agent e skill | `config-path-guard.mjs`: scrive solo `.claude/agents/**/*.md`, `.claude/skills/**`, `docs/claude-config/**`, questa guida, solo file di testo; mai sé stesso, il reviewer, `security-devops`, la skill `auto-config`; percorsi reali verificati (symlink, `..`, fuori progetto); Bash in sola lettura |
| `configuration-reviewer` | approva o blocca con evidenze sul working tree rispetto alla base (commit, staged, unstaged, rinomine, eliminazioni, non tracciati) | sola lettura imposta (`READ_ONLY_AGENTS`); non approva permessi: lo fa il proprietario; `state-fingerprint` registrato prima della review e ricontrollato prima del commit (diverso → nuova review) |
| `auto-config/scripts/config-bench.mjs` (`npm run claude:bench`) | benchmark statico base ↔ head: contesto sempre caricato, peso dei componenti, privilegi, protezioni, righe duplicate, flag di accettazione | — |
| `.claude/hooks/posture.mjs` + `.claude/security-posture.json` | snapshot della postura: permessi, hook, tool/permessi di agent e skill, insiemi read-only/confinati, hash di guardie, validatore, reviewer/manager, skill, CODEOWNERS, Site CI | `claude:validate` (Site CI, ogni PR) fallisce a ogni differenza; si accetta solo con `npm run claude:posture:update` + commit, rivisto dal code owner; deny Edit sullo snapshot, script di scrittura fuori dall'allowlist di sola lettura |
| `.github/workflows/claude-config-maintenance.yml` | report periodico (drift, campi ufficiali, validazione) + job Windows con `claude:validate` | settimanale (lunedì 06:17 UTC) e manuale, `contents: read`, nessun secret, nessun modello, nessuna scrittura |

Gli script stanno in `.claude/skills/auto-config/scripts/` (coperti dalla riga `/.claude/` di CODEOWNERS); i test
(`node --test`, nessun framework) girano in `claude:validate`: scenari A-M in `scenarios.test.mjs`,
`docs-rag.test.mjs`, `.claude/hooks/{config-path-guard,posture,entry}.test.mjs`. Gli script si riconoscono come entry point con
`isEntry(import.meta)` (`.claude/hooks/entry.mjs`), anche se lanciati da un percorso alias (symlink, nome 8.3, junction):
il vecchio confronto di percorsi faceva uscire gli hook con 0 senza controllare nulla.

**Uso**

```text
/auto-config                 = audit (nessuna modifica)
/auto-config status          stato di cache docs, metriche, ultime modifiche
/auto-config update          sync docs → drift → campi ufficiali vs validatore → classificazione (non modifica)
/auto-config benchmark       npm run -s claude:bench -- --base origin/main
/auto-config create <cosa>   "mi serve un agente per X": riuso → estensione → script → nuovo componente (uno)
/auto-config optimize [x]    riduce duplicati/verbosità con beneficio misurato
/auto-config full            update + audit + optimize dei soli risultati con beneficio concreto
```

Senza skill (thread *Projects*): `npm run claude:docs -- search "<termini>"`, `npm run -s claude:bench`,
`npm run claude:validate`, poi leggere `SKILL.md` e seguirlo.

**Cloud e locale**: comandi identici; in Cloud la rete raggiunge `code.claude.com` e `raw.githubusercontent.com`
(verificato 2026-11-28), localmente pure; senza rete il RAG lavora dalla cache o si ferma (`DEGRADED`). Gli hook
valgono nelle sessioni Cloud su repo singola e in locale (§9), non nei thread *Projects*, dove restano CI,
snapshot e CODEOWNERS. Le definizioni degli agent nuovi valgono dalla sessione successiva.

**Disattivare / rollback**: disattivare solo la skill = `disable-model-invocation: true` nel suo frontmatter (resta
invocabile con `/auto-config`); rimuovere tutto = revert della PR che l'ha introdotto (poi `npm run
claude:posture:update`); una singola modifica fatta dal sistema = `git revert <commit>` (un commit per ciclo).

**Approvazione manuale del proprietario**: permessi e `settings.json`, hook, rules, `CLAUDE.md`/`AGENTS.md`, CI,
CODEOWNERS, ruleset, validatori, reviewer e manager, skill e policy `auto-config`, allowlist delle fonti, plugin o
servizi esterni, ogni differenza dello snapshot di postura (policy §2).

**Modifiche ai file della postura (flusso, dal 2026-11-30)**: vale per ogni file in `HASHED`
(`.claude/hooks/posture.mjs`) e per ogni chiave di postura (permessi, hook, privilegi di agent e skill). Ordine:
analisi → implementazione → test locali (`node --test .claude/hooks/*.test.mjs .claude/skills/*/scripts/*.test.mjs`)
→ `node scripts/state-fingerprint.mjs` → review indipendente (`configuration-reviewer`; per gli hook anche
`security-devops`) con l'impronta → anteprima della postura (`node .claude/hooks/posture.mjs`: chiave, hash prima →
dopo) e impronta di nuovo: se differisce da quella data al reviewer, nuova review → UNA richiesta al proprietario con
chiavi e hash esatti → `npm run claude:posture:update` (sessione principale) solo se l'anteprima elenca esattamente
le chiavi e gli hash approvati, niente in più né in meno (`--write` riscrive l'intero snapshot) → `npm run
claude:validate` a 0 errori → commit → un solo push → verifica CI. Anteprima e impronta sono passi della sessione
principale (gli agent read-only li hanno negati e usano le righe posture di `claude:validate`). Regole: (a) non aprire
la PR né fare push su una PR aperta finché `claude:validate` fallisce solo per la postura: ogni push rilancia Site CI
e le notifiche; (b) per una prova che solo la CI dà (es. Windows), push del branch PRIMA di aprire la PR (Site CI
parte solo su `pull_request` verso `main`) e lancio del solo "Claude config maintenance", dichiarando il motivo; (c)
raggruppare le modifiche protette: una approvazione e una baseline per gruppo; (d) l'approvazione copre solo chiavi e
hash elencati, mai modifiche successive; (e) se la review blocca: tutte le correzioni in UN passaggio, una nuova
review, poi la singola richiesta (un'approvazione di hash poi cambiati è nulla). Costo (PR #372, 2026-11-30): 3
dispatch (46495589868, 46496495853, 46499320847) e 3 Site CI (46496592593, 46499150976, 46499335377) falliti solo per
la baseline in attesa (stima ≈ 2,3 minuti di runner, ~6 notifiche); Site CI si ferma già presto (Scope esegue
`claude:validate` prima della build): il costo è soprattutto notifiche, iterazioni e token.

**Review di sicurezza (`security-devops`, 2026-11-28)**: 0 critici, 2 high, 3 medium, 7 low. Corretti nella stessa
PR, ognuno con test: `node --test` accettava qualsiasi opzione (`--import`, `--test-reporter-destination`) e `npx tsc`
scritture a percorso libero (`--tsBuildInfoFile`, `--outDir`): la policy di sola lettura, usata anche dagli agent
read-only esistenti, ora ammette solo file di test e opzioni di selezione; confronto case-insensitive dei percorsi
protetti (macOS/Windows), segmenti `.`/spazio finali, `:` e `~` rifiutati, symlink (anche pendenti) rifiutati, tutte
le chiavi di percorso controllate; frontmatter che concede privilegi e shell inline bloccati in sessione; lo snapshot
copre anche valori `env`, le altre chiavi di `settings.json`, gli script `claude:*` di `package.json`, i blocchi di
frontmatter privilegiati (anche annidati), il workflow di manutenzione e `.mcp.json`; `cat .env` e simili rifiutati
dalla policy di sola lettura (preesistente); opzioni `npm` che cambiano shell/prefisso e variabili `npm_config_*`
rifiutate; ref del benchmark validati; marcatori `UNTRUSTED-DOC` neutralizzati nelle pagine; backtick neutralizzati
nel riepilogo del workflow. Allora non corretto (risolto il 2026-11-29, sotto): un errore di sintassi in un modulo
importato da `bash-policy.mjs` faceva uscire l'hook con un codice non bloccante.

**Audit dell'ecosistema (2026-11-29, `docs/claude-config/2026-11-29-ecosystem-audit.md`)**: entrambi gli hook
`PreToolUse` hanno `"onFailure": "block"` (hooks.md#block-the-action-when-a-hook-fails, v2.1.295+): crash, modulo
mancante o timeout bloccano invece di lasciar passare; lo snapshot registra `onFailure`. Policy di sola lettura:
variabili d'ambiente solo da allowlist (`BASH_ENV`, `RIPGREP_CONFIG_PATH`, `PATH`… eseguivano comandi), `awk` con
opzioni in allowlist e senza pipe/redirezioni/`@`, `date -s` e `file -C` rifiutati; il manager non può scrivere
`package.json`/`tsconfig*.json` (con `cd` + `npm run` permesso eseguivano comandi) né frontmatter fuori dal
sottoinsieme YAML del validatore (CRLF, BOM, chiavi tra virgolette); il push guard riconosce `HEAD:heads/main`.
Il reviewer legge il working tree, non `<base>...HEAD`. Seconda passata dopo la review di `security-devops`: redirezioni `awk` dopo
`print` anche oltre `;`/`}`/a capo, `printf -v` + `export NOME`, `set -a`, opzioni di shell (`--rcfile`, `-l`: solo
`sh -c "…"`), progetti `npx tsc` limitati ai `tsconfig` del repo, valori `LC_*`/`TZ` senza `/`, chiavi di frontmatter
duplicate.

**Se un hook si rompe (fail-closed)**: con `onFailure: block` un errore di `bash-policy.mjs` o
`config-path-guard.mjs` blocca *tutte* le chiamate Bash o Edit/Write, quindi la sessione non può ripararsi da sola.
Prevenzione: i moduli sono importati dai test di `claude:validate` (Site CI su ogni PR), quindi un errore di sintassi
non arriva su `main` senza una CI rossa. Ripristino (proprietario, fuori dalla sessione bloccata): in locale
`git checkout -- .claude/hooks .claude/settings.json` sul branch, oppure una sessione con
`claude --settings '{"disableAllHooks": true}'` solo per correggere l'hook (hooks.md#disable-or-remove-hooks); in
Cloud una nuova sessione parte dal branch di default, quindi un hook rotto su un feature branch blocca solo quel
branch. Richiede Claude Code ≥ 2.1.295 (`onFailure`).

**Rischi residui** (non coperti tecnicamente): il main session può modificare i file protetti dopo una richiesta di
conferma (`ask`) e rigenerare lo snapshot: il controllo finale è la review del code owner, che diventa bloccante
solo con il ruleset di SEC-02; una PR ostile può riscrivere validatore e snapshot insieme (stesso limite della Site
CI); la policy Bash di sola lettura è un'allowlist di programmi e opzioni, non una sandbox (un programma ammesso con un comportamento non previsto resta possibile); senza `eol=lf` in `.gitattributes` un checkout Windows con `core.autocrlf=true` produce CRLF e `claude:validate` fallisce (proposta nel report); la rilevazione di prompt injection è euristica (gli estratti restano comunque dati); `≈tokens` del benchmark
statico è una stima, i token reali si misurano con `claude -p` (`references/benchmark.md`).
