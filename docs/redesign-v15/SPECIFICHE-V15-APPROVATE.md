# AniMapVerse 2.0 — Specifiche di progettazione

**Revisione:** V15 approvata — 13 dicembre 2026  
**Stato:** riferimento grafico V15 approvato dall’owner; affinamenti possibili sulla Preview con dati reali. Non è approvato alcun rilascio in produzione.  
**Riferimento visivo:** `animapverse-hybrid-v15.html` (prototipo HTML locale; riferimento grafico ufficiale, conservato dall'owner e volutamente non incluso nel repository: contiene artwork illustrativi senza licenza verificata).  
**Repository:** `LucaSartorio/MindMapsAnime` — preparazione dello sviluppo; nessun rilascio autorizzato.  
**Obiettivo:** restyling completo dell'esperienza utente, conservando dati, architettura, URL, SEO, mappe e automazioni social.

## 1. Identità grafica
- Identità ibrida: struttura e componenti condivisi, accenti cromatici e artwork distintivi per ogni mondo. Palette di riferimento dark: sfondo #0A1018, superficie #142332, oro #E9C58F, ciano #83E5ED, testo #F1F5F9. Light: #F4F6F8, #FFFFFF, #80551B, #086B79, #172A38. Verificare contrasto per ogni token e stato.
- Tema automatico iniziale in base al sistema; selettore manuale chiaro/scuro/automatico persistente, applicato prima del rendering per evitare flash.
- Animazioni bilanciate, transizioni brevi (~120–250 ms), rispetto di `prefers-reduced-motion`. Nessun video automatico, loader artificiale o 3D permanente in homepage.
- Modernizzare il logo in direzione Multiverse (orbite); predisporre wordmark, simbolo compatto, favicon e varianti di tema. Il watermark social e le immagini dei profili non cambiano automaticamente.
- Tipografia proposta: Cinzel per titoli cinematografici, Inter per UI e testi, JetBrains Mono per dettagli tecnici. Verificare i font realmente disponibili e i budget prima di introdurre asset; massimo due preload font.
- Card con bordi moderati (12–16 px), icone coerenti, ombre leggere, glassmorphism limitato. Layout leggibile anche ultrawide.

## 2. Header e navigazione
- Header sticky, a tutta larghezza; ricerca modale (Ctrl/Cmd+K), selettore tema, selettore lingua visibile anche su mobile e accessi alle preferenze. Conservare tutte le lingue, le rotte localizzate e la preferenza utente.
- Home, Worlds, Multiverse e Discover devono raggiungere le sezioni della stessa homepage, senza rimontare inutilmente la pagina. Da una pagina interna si ritorna alla sezione appropriata. What’s New apre invece una pagina dedicata con due tab navigabili: What’s New e Roadmap. Link effettivi, scroll offset e focus accessibile; preservare lo stato di navigazione ove ragionevole.
- Mobile: header compatto e barra inferiore Home / Worlds / Search / Saved / More; adattamento o rimozione della barra durante l'esplorazione immersiva delle mappe. Logo Multiverse.

## 3. Homepage
- Hero cinematografica con artwork di un mondo diverso ogni giorno, altezza bilanciata (~60–70% viewport, adattata su mobile). Slogan EN: “Explore the worlds you love.”; tradurre nelle lingue supportate.
- Rotazione deterministica senza AI né richieste esterne; un solo artwork iniziale prioritario. Verificare coerenza SSR/prerender e hydration, definire fuso/data e fallback durante l'implementazione.
- Statistiche reali generate durante la build a partire dai dataset, non valori statici inventati.
- Ordine: Hero, statistiche, catalogo mondi disponibili, multiverso, Discover, footer. Nessuna timeline delle novità in homepage. Coming Soon trasferito nel tab Roadmap della pagina dedicata, con collegamento leggero dal catalogo e dal footer; nessuna griglia Coming Soon in homepage. La scelta successiva della fase 10 sostituisce la sezione partnership in homepage con una pagina dedicata raggiungibile dal footer.
- Discover: mondo, personaggio, luogo e curiosità del giorno, indipendenti dal Social Engine. Rotazione da contenuti verificati, con protezione spoiler.

## 4. Catalogo mondi
- Card panoramiche ibride e spazio per un mondo in evidenza. Quattro colonne desktop, adattamento a 2–3 su tablet e 1–2 su smartphone; informazioni bilanciate (titolo, artwork, genere, statistiche essenziali, preferiti, CTA).
- Ordinamento alfabetico predefinito; filtri combinabili per tipo (anime/manga/manhwa), genere, preferiti, aggiunti recentemente, ambienti 3D disponibili. Metadati reali e fallback per valori assenti.
- Primi 12 risultati, poi Mostra altri. Tutti i mondi pubblicati devono essere scopribili tramite link HTML indicizzabili e/o pagine catalogo prerenderizzate, sitemap e collegamenti interni; nessuna dipendenza dai clic per l'indicizzazione.
- Intera card cliccabile tramite link nativo → Overview del mondo; il pulsante preferiti resta indipendente. Preservare focus, tastiera e apertura in nuova scheda, preservando gli URL canonici esistenti. Nessuna importazione anticipata dei dataset completi in homepage.

## 5. Multiverso interattivo
- Sistema orbitale con simbolo AniMapVerse centrale; nodi con loghi anime esistenti, accenti cromatici, nomi accessibili. Orbite puramente grafiche, non relazioni canoniche.
- Mondi in arrivo visibili ma bloccati, separati dalle orbite dei disponibili. Clic su nodo disponibile apre anteprima in homepage; CTA verso Overview.
- Zoom, pan, reset, ricerca dei nodi, selezione casuale dei mondi disponibili. Animazioni leggere; tastiera e alternativa testuale. Nessuna modalità fullscreen del multiverso; mantenere il fullscreen delle mappe dei mondi.
- SVG/CSS/React, niente Three.js o motore fisico. Posizionamento automatico e test a 50–100 mondi; progressive disclosure dei dettagli e asset lazy.

## 6. Pagine dei mondi
- Hero cinematografica, accento e artwork per anime, struttura comune. CTA principale Start exploring → scorrimento alla Bento Grid, non navigazione immediata alla mappa.
- Navigazione interna orizzontale sticky, scorrevole su mobile, senza coprire i contenuti. Mantenere sezioni e rotte attuali.
- Overview Bento Grid: anteprima della mappa principale prioritaria, statistiche, personaggi, luoghi, archi narrativi, viaggi, fazioni e abilità. Terminologia e contenuti secondo la configurazione reale di ogni mondo.
- Preferenza spoiler globale integrata con il sistema esistente; nessun contenuto protetto esposto attraverso preview, ricerca, grafi o Discover.

## 7. Mappe interattive
- Layout immersivo; pannello filtri richiudibile, controlli flottanti. Marker adattivi allo zoom, mantenendo simboli narrativi e funzionalità correnti. Pannello informativo per il luogo, Bottom Sheet su mobile.
- Timeline interattiva dei viaggi: sincronizzazione di tappa, mappa e dettaglio, controlli navigazione. Non modificare itinerari e ordine canonico dei dati.
- Schermo intero, minimappa, legenda, ricerca, filtri, selettore livelli geografici, accesso 3D dove disponibile, luoghi preferiti e coordinate interne.
- Preservare React Flow, posizioni, mappe, collegamenti, livelli, percorsi, filtri e scene 3D reali. Three.js caricato solo quando richiesto. Le coordinate del prototipo sono schematiche e non sostituiscono quelle reali.
- Verificare zoom, pan, selezione, back/forward, deep links, filtri, touch, framerate e latenza sui dataset maggiori.

## 8. Enciclopedie
- Card adattive: verticali per personaggi, panoramiche per luoghi, compatte per fazioni e poteri. Anteprima rapida + pagina completa con URL indicizzabile.
- Profilo cinematografico/editoriale: biografia, informazioni personali e statistiche disponibili, relazioni, posizione sulla mappa, viaggio, poteri, archi, fazioni, personaggi correlati. Nessun Reel in scheda.
- Ricerca e filtri avanzati specifici per mondo (ruolo, categoria, fazione, arco e altri attributi realmente disponibili). Toggle griglia/elenco.
- Relazioni: elenco + grafo caricato a richiesta con relazioni effettive e spoiler rispettati. Nessuna relazione, classifica di potere o dato inventato.
- Luoghi orientati all'esplorazione, link alla posizione in mappa e alle scene 3D esistenti. Fazioni e abilità usano categorie e terminologia specifiche del mondo, senza perdere informazioni.

## 9. Ricerca e personalizzazione
- Ricerca globale in mondi, personaggi, luoghi, fazioni, poteri, archi, viaggi. Risultati raggruppati per categoria, navigazione da tastiera, ranking locale e tolleranza a piccoli errori, alias, traduzioni e accenti. Indice sintetico per lingua generato durante la build e caricato su richiesta, senza AI.
- Preferiti: mondi, personaggi, luoghi, fazioni, poteri. My Universe con raccolta, contatori e cronologia estesa; eliminazione e disattivazione cronologia. Proposta limite cronologia: 30 elementi (come nel prototipo).
- Nessun account o backend nuovo. Persistenza locale, backup JSON import/export con schema, versione, dimensione massima, validazione tipi/ID e compatibilità con preferenze correnti. Non importare HTML o codice; evitare dati personali non necessari.
- Surprise Me su mondi, personaggi, luoghi e abilità selezionabili nel rispetto degli spoiler.

## 10. Social, partnership, novità
- **Nessun Social Showcase, feed, player o riproduzione video**, neppure on demand. I social acquisiscono visite, il sito offre esplorazione e approfondimento. *Decisione owner (13 dicembre 2026, gate M0):* il vincolo vale per i video social; il componente esistente `YouTubeEmbed` negli eventi narrativi della timeline resta per ora invariato. Nessun nuovo video social incorporato. Soltanto collegamenti ai profili nel footer; conservare i profili verificati e verificare gli URL mancanti prima di pubblicarli.
- Partner: pagina dedicata, nessun banner promozionale in homepage. Anime Art Academy e link affiliati effettivi, disclosure trasparente. Nessun banner pubblicitario invasivo; non introdurre nuovi sistemi pubblicitari.
- Novità: tab What’s New della pagina dedicata, con timeline cronologica alimentata da metadati/changelog strutturati durante la build, con selezione editoriale. Solo aggiornamenti realmente pubblicati; non riportare commit interni come novità utente indiscriminatamente.
- Roadmap pubblica esclusivamente nel secondo tab della stessa pagina dedicata, accessibile dal footer e tramite link Coming Soon del catalogo; contiene mondi in arrivo e stati pianificato, in corso, rilasciato; niente date inventate. Distinguere preview e produzione.
- Community: feedback, suggerimenti di mondi, segnalazioni di errori e supporto. Collegare i meccanismi esistenti; mantenere validazione, privacy e protezione antiabuso. Non introdurre newsletter o nuovi flussi di condivisione non richiesti.
- Nessuna nuova automazione social né sincronizzazione delle pubblicazioni. Non alterare schedulazioni, token, backlog, copertine social, audio, video, renderer Remotion o asset condivisi senza necessità verificata e approvazione separata.

## 11. Mobile
- Catalogo adattivo 1–2 colonne su smartphone, Hero ritagliata per mobile, filtri in Bottom Sheet accessibile. Pinch, pan e swipe nelle aree appropriate senza impedire lo scroll ordinario. Layout immersivo in orizzontale, safe-area, comportamento coerente con tastiera virtuale.
- PWA installabile: manifest, icone, HTTPS, strategia prudente di caching e aggiornamento; verificare installabilità Safari iOS/Chrome Android. Non è stato richiesto supporto offline esteso; non precache di tutti i mondi/scene.
- Ottimizzazioni adattive: immagini responsive, dimensioni riservate, lazy loading, animazioni ridotte quando richiesto, progressive loading. Supporto minimo 320 px; obiettivo touch target 44×44 px; niente overflow della pagina (sono consentiti scorrimenti orizzontali intenzionali dei tab e delle timeline).

## 12. Requisiti definitivi e rilascio
- Conservare tutte le lingue attuali, rotte, traduzioni e fallback; verificare inventario aggiornato del repository. Nessuna rimozione o modifica degli slug per ragioni estetiche.
- Artwork ibridi: nuovi asset cinematografici per Hero/copertine, conservare immagini di personaggi/luoghi, mappe e 3D. Asset con provenienza e diritti verificati; nuove varianti ottimizzate senza sovrascrivere file usati dal Social Engine. Il logo del prototipo è una proposta, non il master definitivo.
- Footer completo: Explore, Project, Community, profili social e collegamenti alle informative Privacy/Cookies/Disclaimer esistenti. I placeholder legali del prototipo non sono informative utilizzabili.
- Monetizzazione tramite partnership e affiliazioni, niente pubblicità invasiva.
- Sviluppo solo dopo approvazione grafica, branch dedicato proposto `feat/animapverse-2.0`, Vercel Preview protetta dalla pubblicazione/indicizzazione, sincronizzazione periodica con main, nessun deploy produzione senza approvazione separata. Mantenere il sito attuale operativo.
- Controlli obbligatori: SEO, performance, accessibilità, social, dati, sicurezza e regressione visiva.

## Criteri di accettazione tecnici

I budget seguenti sono quelli rilevati nel precedente audit di progetto; prima dello sviluppo leggere gli script effettivi su main e applicare i gate vigenti. Non alzare limiti o aggiornare baseline per far passare il restyling senza motivazione e approvazione.

| Area | Criterio |
|---|---|
| SEO | Inventario URL prima/dopo; preservare canonical, hreflang, metadata, structured data, sitemap, prerender e link interni. Eseguire i controlli in `scripts/seo-check.ts`. Preview non indicizzabile; nessun noindex accidentale in produzione. |
| Performance | Rispettare `scripts/perf-budget.mjs`: budget precedentemente rilevati 175 KiB JS Brotli homepage, 230 KiB world critical, 540 KiB map, 13 KiB CSS, 64 KiB singolo asset `<img>` homepage, 170 KiB preview mappa, massimo 2 preload font, 15.500 DOM. Misurare in condizioni comparabili; rivalidare le unità e l'esatta semantica dei budget sul codice attuale. |
| Core Web Vitals | Obiettivi al 75° percentile LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1. Distinguere test di laboratorio e dati reali post-rilascio. Nessuna garanzia derivata dal prototipo. |
| Accessibilità | WCAG 2.2 AA come obiettivo, contrasto di temi/accenti/stati, focus, tastiera, screen reader, modali, touch target, reduced motion. |
| Social | Verificare build/render Remotion, asset e contratti dati esistenti; nessuna modifica automatica a pubblicazioni o schedulazioni. |
| Dati | Confrontare ID, quantità e riferimenti delle entità, coordinate e percorsi; mantenere dataset, configurazioni e filtri narrativi. |
| Sicurezza/privacy | Validazione input/import, niente token nel client, link esterni sicuri, form esistenti protetti, informative/consenso preservati, cache PWA senza segreti. |
| Test visivi | Playwright e screenshot in light/dark, mobile portrait/landscape, tablet, desktop e ultrawide; test reali Safari iOS/Chrome Android ove disponibili. Risoluzioni proposte 320, 390, 430, 768, 1440, 3440 px più landscape. |

## Piano successivo (proposto, non avviato)
1. Approvazione grafica V15: completata.
2. Audit aggiornato di main e baseline di SEO, performance, dati, visual e Social Engine. Leggere `CLAUDE.md` e configurazioni agenti/skill attuali.
3. Consolidamento design system, token, componenti, regole responsive e artwork; definire implementazione React/Tailwind coerente con repo, senza riscrittura architetturale.
4. Configurazione orchestratore e agenti esistenti (frontend, mappe, SEO, performance, 3D, social, sicurezza) con review indipendente. Proposta: agenti UI/UX architect e visual reviewer read-only e skill di redesign/design-system/visual-review/asset optimization/regression, da verificare rispetto a quelle già disponibili. Evitare sovrapposizioni e scritture concorrenti.
5. Implementazione incrementale su branch, prima design system/header/home, poi catalogo/multiverso, pagine mondo/mappe/enciclopedie, ricerca/preferiti, pagine progetto e PWA. Gate per milestone, preview separata e review dell'owner.
6. Suite completa di regressione, Vercel Preview, confronto con baseline e approvazione finale esplicita prima del merge/deploy in produzione.

## Limiti del prototipo e decisioni da validare nello sviluppo
- HTML standalone, sei mondi campione, artwork illustrativi, monogrammi al posto di loghi/ritratti reali; mappe, coordinate, percorsi, relazioni, contatori e notizie dimostrativi. Non trasferire dati fittizi nei dataset reali.
- Interfaccia campione parzialmente localizzata (EN/IT/JA/FR/DE/ES: navigazione e alcune etichette della homepage; contenuti dimostrativi in inglese), routing hash, font locali di sistema; non rappresenta il sistema multilingue/prerender o i font definitivi.
- PWA, backend form, link affiliati reali, informative legali, URL mancanti dei social e generazione changelog in build non collegati. Scene 3D non incorporate. I form demo non inviano dati.
- Persistenza fra aperture locali non verificata completamente; test touch sintetici, non hardware. I test Chromium su HTML non validano React/SEO/Core Web Vitals reali, contrasto completo o tutti i browser.
- Ultima verifica mirata V14: 216 combinazioni di tema, viewport, lingua e rotte (home, roadmap, mappa); zero errori JavaScript e zero overflow orizzontali rilevati. Verificati cambio lingua, clic sull’immagine della card, preferiti indipendenti, zoom multiverso senza fullscreen e fullscreen della mappa ancora disponibile. Non equivale a una suite di regressione esaustiva.
- La rotazione giornaliera, i metadati per filtri, la scalabilità a 50–100 mondi e i token di colore per ogni anime richiedono validazione con dati di produzione. I breakpoint e la gerarchia di dettaglio possono essere affinati dopo la revisione visiva.

**Revisione V14:** modifiche richieste dall’owner dopo la V13: selettore lingua, card interamente cliccabili, rimozione fullscreen del multiverso, roadmap separata con Coming Soon. Interpretazione esplicita: spostare le card Coming Soon, mantenendo un semplice collegamento e i nodi bloccati nella rete orbitale. Traduzioni complete e persistenza tra aperture locali da verificare.

**Gate attuale:** preparazione dell’ecosistema e baseline tecnica. Approvazione separata prima di modificare file protetti, iniziare milestone applicative e rilasciare in produzione.


**Revisione V15:** What’s New spostato dalla homepage a un hub informativo condiviso con Roadmap, con due tab a link nativi e URL distinti nel prototipo (`#updates`, `#roadmap`). Accesso diretto dal menu superiore (What’s New), dal menu mobile e dal footer; i link Coming Soon continuano ad aprire Roadmap. Nessuna modifica al sito pubblico. In produzione mantenere gli URL esistenti o predisporre redirect solo se necessari, senza regressioni SEO.


## Verifica tecnica M0 (13 dicembre 2026, base `0b4a53e`)

I requisiti approvati sopra restano invariati. Il gate M0 ha corretto i seguenti fatti tecnici, senza modificare
alcuna scelta UX:
- **Accenti mondo.** La fonte è `AnimeWorld.theme` in `src/data/worlds.ts`, non `WorldConfig`.
  - Gli accenti reali non raggiungono 4,5:1 sulla pagina chiara per 32 mondi su 33.
  - Sulla pagina scura restano sotto soglia 5 dei 10 mondi disponibili.
  - Requisito owner: accenti accessibili in entrambi i temi senza modificare i dataset. Dettagli in `DESIGN-SYSTEM.md`.
- **Tema.** Oggi il sito è solo scuro. Il tema chiaro e il selettore sono nuovi.
- **Metadati per i filtri del catalogo** (§4).
  - Disponibili: `tags` (es. `shonen`); `metadata` con author, publisher, yearStart, yearEnd; scene 3D per mondo
    (`countWorldScenes` nel launcher 3D).
  - Assenti: tipo (anime/manga/manhwa) e data di aggiunta.
  - I filtri senza dati reali non si mostrano. Nessun metadato inventato; un'eventuale aggiunta ai dati è una
    richiesta separata.
- **Catalogo.** Oggi: 10 mondi `available`, 23 `coming_soon`.
- **PWA.** Manifest e icone esistono già; non esiste un service worker.
- **Budget.** I budget di `scripts/perf-budget.mjs` coincidono con la tabella dei criteri. Semantica e margini sono in
  `PIANO-SVILUPPO.md`.
- **Lint.** `package.json` contiene `"lint": "eslint ."`, ma ESLint non è installato né configurato. Non è un controllo
  disponibile.
- **Branch.** M0 sul branch di sessione `claude/elegant-hypatia-4rlcaw`. Lo sviluppo su `feat/animapverse-2.0`,
  quando i vincoli della sessione Cloud lo consentono, senza aggirare restrizioni di push.

Le decisioni implementative aperte, con opzione raccomandata e test, sono in `PIANO-SVILUPPO.md`
§ "Decisioni tecniche ancora aperte".

**Nota operativa dopo approvazione:** il piano iniziale di due agenti e cinque skill è una proposta storica, non un obbligo. Applicare la policy reuse-first di `/auto-config`: una nuova componente per ciclo, solo con beneficio verificabile. Il documento `PIANO-SVILUPPO.md` aggiorna questa parte operativa; le scelte grafiche V15 rimangono invariate.
