# M9: regressione completa contro la baseline M1 (2026-12-15)

Confronto della build finale di M9 con la baseline M1 (`2026-12-13-M1-baseline.md`, `2026-12-13-m1-baseline.json`).
La baseline M1 non è stata modificata né rigenerata. Nessun budget e nessuna baseline SEO sono stati cambiati.

**Ambiente.** Lo stesso di M1: Node 22, Playwright 1.60.0 con Chromium headless, Lighthouse 12.8.2
(`npx -y lighthouse@12.8.2`), proxy brotli `helpers/br-proxy.mjs`, `helpers/lh-run.sh`.

**Build misurate.**
- **M9:** l'albero finale di M9. Gate e audit leggono la `dist/` prodotta dallo smoke.
- **M1:** per gli A/B con misura reale, il commit M1 `0b4a53e` è stato ricostruito in un worktree temporaneo, fuori
  dal repository, e servito con lo stesso `serve-static.ts`.

## Tabella comparativa M1 → M9

Legenda: ▲ migliorato · ▼ peggiorato · = invariato · ◻ verifica aperta.

### Gate tecnici

| Controllo | M1 | M9 | Esito |
|---|---|---|---|
| `npm run smoke` | OK | OK, 157 ✓ 0 ✗ (nuovi scenari: tema, header, multiverso, ricerca globale, My Universe, SW, runtime SEO) | = (più copertura) |
| `seo:check` | 17.267 pagine, 15.896 indicizzabili, 428 canonicalizzate | 17.275 pagine, 15.904 indicizzabili (3.976 per lingua), 428 canonicalizzate, 1.057.593 link interni | = (+8 pagine Novità/Roadmap approvate in M8) |
| HTML prerenderizzato | — | head + body identici su 17.276 pagine prima e dopo lo split di `seo/pages.ts` (solo `fr/index.html` cambia: correzione linguistica voluta) | = |
| `audit:a11y` | 44/44 scenari, 0 violazioni | 56/56 scenari (entrambi i temi), 0 violazioni | = (più copertura) |
| `audit:contrast` | 77/77, 19.912 testi, 0 insufficienti | 117/117, 25.860 testi, 0 insufficienti, 0 da verificare (entrambi i temi) | = (più copertura) |
| `test:3d` | 48/48 | 48/48 | = |
| `validate:data`, `validate:i18n`, `i18n:audit` | OK | OK (0 errori, 0 avvisi) | = |
| `social:validate` | 141 + 34 test | 141 + 34 test | = |
| `claude:validate` / `test:ci-scope` | OK | 541 pass / 9/9 | = |
| Service worker (`check-sw` / `test:sw`) | non esisteva | 12/12 / OK | nuovo |
| `data:coverage` | 112 lacune | 112 lacune, conteggi identici | = |

### Budget (`perf:budget`, brotli, massimi su 342 pagine; budget invariati)

| Metrica | M1 | M9 | Budget | Esito |
|---|---|---|---|---|
| JS critico home | 170,6 KiB | 164,5 KiB | 175 | ▲ −6,1 (P1 preservato) |
| JS critico pagina mondo | 220,0 KiB | 219,9 KiB | 230 | = (era 229,2 a fine M8: −9,3 in M9) |
| JS critico/eager mappa | 508,1 KiB | 508,1 KiB | 540 | = |
| CSS render-blocking | 11,4 KiB | 12,8 KiB | 13 | ▼ +1,4 (tema chiaro e token V15; margine 0,2 KiB) |
| DOM massimo | 14.103 | 12.516 | 15.500 | ▲ |
| Immagine `/map` | 384 KiB | 384 KiB | 400 | = |
| Preload font | 2 | 2 | 2 | = |

### Lighthouse 12.8.2: mediana di 3, throttling simulato

| Pagina | Form factor | Perf M1 → M9 | FCP ms | LCP ms | TBT ms | CLS | KiB trasferiti | Esito |
|---|---|---|---|---|---|---|---|---|
| `/en` | mobile | 84 → 77 | 2.860 → 3.059 | 3.760 → 4.665 | 47 → 74 | 0 → 0 | 564 → 831 | ▼ |
| `/en` | desktop | 99 → 99 | 607 → 647 | 748 → 907 | 0 → 0 | 0 → 0,0002 | 540 → 798 | = punteggio, ▼ byte |
| `/en/one-piece` | mobile | 73 → 70 | 3.215 → 3.471 | 5.422 → 6.030 | 68 → 123 | 0 → 0 | 824 → 879 | ▼ |
| `/en/one-piece` | desktop | 98 → 97 | 737 → 806 | 1.114 → 1.219 | 0 → 0 | 0,0003 → 0,0018 | 801 → 912 | ≈ |
| `/en/one-piece/map` | mobile | 66 → 58 | 4.814 → 4.874 | 5.573 → 6.774 | 120 → 307 | 0 → 0,0002 | 1.651 → 1.631 | ▼ |
| `/en/one-piece/map` | desktop | 95 → 95 | 1.025 → 1.071 | 1.256 → 1.291 | 0 → 0 | 0,001 → 0,0023 | 1.701 → 1.698 | = |

Accessibilità, Best Practices e SEO restano a 100 su tutte le 6 combinazioni.

### LCP reale: A/B nella stessa sessione

Condizioni:
- Chromium con CPU 4× e rete 1,6 Mbps / 150 ms (CDP).
- Viewport 412×823, DPR 1,75, proxy brotli.
- 5 giri alternati, mediana.
- Consenso cookie e onboarding già dati, con le stesse chiavi di `perf:interactions`. Una prima serie con chiavi
  errate (banner visibile su entrambe le build) dava valori entro ±25 ms da questi.

Questa misura fa da riferimento nel PIANO, perché il throttling simulato di Lighthouse conta come costo ogni richiesta
partita prima dell'LCP.

| Pagina | LCP M1 | LCP M9 | Esito |
|---|---|---|---|
| `/en` | 968 ms | 1.052 ms | ▼ +84 ms (Hero AVIF, noto da M3) |
| `/en/one-piece` | 2.028 ms | 1.776 ms | ▲ −252 ms |
| `/en/one-piece/map`, anteprima 800w | 2.028 ms | 2.564 ms | ▼ +536 ms |
| `/en/one-piece/map`, LCP finale | anteprima, nessun candidato successivo | raster completo da 738 KB, 315.592 px, a ~9,2 s | ▼ **regressione di campo** |

### Interazioni (`perf:interactions`, INP-like)

Condizioni: CPU 4×, mobile 412×823. Per gli scenari con un A/B, 3 giri alternati da 3 run contro la build M1
ricostruita.

| Scenario | M1 | M9 | Esito |
|---|---|---|---|
| `entity:search-open` (dall'M7 apre la ricerca globale) | 40 (A/B: 40-48) | 40-56 | = |
| `lang-open` / `nav-to-list` / `nav-to-map` / `location:nav-related` / `list:filter-type` / `hub:nav-map` / `timeline:nav-event` / `home:nav-world` / `home:consent-accept` | 64/48/48/40/48/48/56/80/96 | identici | = |
| `menu-open` | 80 | 72 | ▲ |
| `nav-related` | 56 (A/B: 56) | 48 | ▲ |
| `list:open-card` | 120 (A/B: 104-112) | 104-112 | = |
| `map:pin-open` | 112 (A/B: 104-112) | 120-136 | ▼ +16-24 ms |
| `map:zoom-in` | 104 (A/B: 96-104) | 160-176 | ▼ **+64 ms**, comunque sotto la soglia "buono" di 200 ms |

## Cause dei peggioramenti (diagnosi; nessuna correzione in M9)

### 1. Mappa su telefono (M6)

L'inquadratura verticale "fill height" porta lo zoom iniziale da 0,20 a 0,77 e i nodi resi da 30 a 97. Ne seguono:
- **TBT:** 120 → 307 ms.
- **Zoom:** a ogni zoom si rendono più nodi.
- **LCP finale:** il raster completo, mostrato più grande dell'anteprima 800w ingrandita, diventa il nuovo candidato
  LCP solo a download finito.

A parità di zoom iniziale (~0,72-0,77, 91-97 nodi), lo zoom costa comunque 128 → 176 ms. Il trace CDP mostra:
- `RunTask` 164 → 283 ms;
- `EventDispatch` 43 → 73 ms;
- `FunctionCall` 56 → 85 ms;
- ricalcolo stile 23 → 35 ms.

C'è quindi anche più JavaScript per ogni zoom.

La review indipendente non trova codice per-zoom cambiato in `src/components/map`: `mapZoomScale`, nodi, cluster e
selettore dello zoom sono invariati, e la minimappa non è montata su mobile. Le cause probabili sono due:
- **Churn dei cluster:** dipende dallo zoom di partenza, perché i passi quantizzati sono diversi (vedi
  `docs/performance/2026-12-11-map-zoom-cluster-churn.md`).
- **Shell V15 più grande:** spiega parte del ricalcolo stile.

Il test che le distingue: nodi montati e rimossi per click a zoom identici impostati con `setViewport`, più una build
con `fitView`.

Proposte per l'owner, da affidare al `map-engineer` con misura A/B:
- una variante intermedia del raster per telefoni (ad esempio ~1600w);
- oppure il raster completo solo oltre una soglia di zoom;
- il profilo del JavaScript dello zoom.

### 2. Home su mobile (M3)

Su 412 px a DPR 1,75 il `srcset` sceglie le 8 copertine `card-960x540` (~43 KB ciascuna, priorità bassa, richieste
subito). Altri due contributi:
- font da 223 KB, tra cui Inter 700 aggiunto in M3;
- in Lighthouse, la richiesta di `icon-192.png` per il manifest PWA (M8).

Nella misura reale l'LCP cresce di +92 ms (Hero AVIF, già accettato in M3). Lighthouse simulato pesa di più perché
conta i byte delle copertine partite prima dell'LCP.

Il punto resta da confermare: in M1, M2 e dopo M2 l'LCP Lighthouse della home era stabile (3.760 ms), quindi il
+905 ms è probabilmente reale nel modello simulato. La proposta "variante card 720w" (−13,6 KB per card,
stimati) resta il primo intervento consigliato.

### 3. Pagina mondo (M5)

Nel test reale l'LCP migliora. Lighthouse peggiora per l'artwork Hero AVIF dell'overview, che diventa l'elemento LCP
(LCP reale −260 ms rispetto a M1 in questo A/B).

## Service worker: controlli manuali (non automatizzabili qui)

Tutti i controlli automatizzabili sono verdi: `check-sw` 12/12 e `test:sw`. Restano da fare, dall'owner, su una
Preview Vercel reale (con la protezione SSO) e su dispositivi fisici:
1. Prima visita e visita successiva:
   - il SW si registra con scope `/`;
   - solo `/assets/*-hash.(js|css|woff2)` finiscono nella cache `amv-*`.
2. Deploy successivo: le pagine passano agli asset nuovi senza mescolare versioni, e `sw.js` viene servito `no-cache`.
3. Offline:
   - la pagina offline appare con risposta 503;
   - "Riprova" ricarica la pagina corrente;
   - nessuna pagina HTML viene servita dalla cache.
4. Kill-switch `VITE_SW_KILL=1` su una Preview: deregistra il SW e svuota le cache `amv-*`.
5. Safari iOS e Firefox Android: registrazione e modalità offline.

## Verifiche ancora aperte

- **Dispositivi fisici:** decodifica AVIF su dispositivi lenti, puntatore ibrido, multiverso al tocco.
- **Invio reale** del modulo di segnalazione (Web3Forms).
- **Runtime SEO fuori da Chromium:** il retry dopo un errore di caricamento è verificato solo in Chromium (smoke). Un
  motore che memorizza in cache un `import()` fallito ritenta senza successo. In quel caso la head torna corretta al
  successivo caricamento completo; l'HTML di server e prerender è sempre corretto.
- **Preload del chunk WorldRoute:** `WorldRoute` (26,1 KB br) non è in modulepreload, perché il manifest non ha una
  chiave facade. Aggiungerlo porterebbe il JS critico della pagina mondo oltre 230. Serve una decisione dell'owner.
- **Peso dei loghi del multiverso** (−53 KB stimati a q70): non applicato, perché alimentano anche le card della home.
- **Testi:**
  - contrazione dell'articolo ("di L’Attacco dei Giganti", fr "de L’Attaque") da decidere;
  - testi de/ja delle Novità e testi offline non rivisti da madrelingua.
- **Legacy rimasto:**
  - badge success/danger e `.chip-warning`: non esistono token semantici di stato;
  - `.panel`/`.panel-soft`: condivisi;
  - `font-display` in timeline, altre mappe e modali.
- **Soglie di scala non ancora raggiunte:** metadati artwork (~60 mondi), dimensione dei nodi del multiverso
  (~45 mondi).

## Review finali

- **`/code-review`:** 1 nota importante e 7 minori. Correzioni applicate:
  - scenario smoke delle navigazioni rapide;
  - click con tasti modificatori;
  - gesto del multiverso;
  - token del testo informativo;
  - codice morto.

  La nota importante riguarda la cache di un `import()` fallito nei motori non Chromium. È documentata come verifica
  aperta: l'HTML di server e prerender non ne dipende.
- **`/security-review`:** su tutta la diff del branch contro `main` nessuna vulnerabilità sopra soglia.
  - Nessun sink HTML nuovo.
  - CSP invariata salvo l'hash dello script del tema.
  - Il SW mette in cache solo asset con hash, mai HTML.
  - L'import di My Universe è validato e limitato a 256 KB.
- **`/audit-animapverse release`:** tutti i passi verdi.
  - `claude:validate`, `test:ci-scope`, `social:validate`, smoke con build, a11y e contrasto.
  - Nessun `dist/`, `.env` o lockfile nella diff.
  - `main` ha solo commit social successivi.
- **Review indipendente `qa-performance-engineer` (sola lettura): GO per M10, nessun blocco.** Note recepite:
  1. Lo scenario smoke "navigazioni rapide" non distingueva il ticket, perché l'ultima scrittura era comunque
     corretta.
     - Ora registra ogni scrittura di `document.title` dopo il rilascio del chunk.
     - **Controllo negativo eseguito:** senza il ticket lo smoke fallisce con le scritture obsolete «Interactive Maps
       | Naruto — Overview | One Piece — Overview».
     - Con il ticket passa, con 0 scritture obsolete.
  2. Gli script A/B usavano chiavi di consenso errate. Le misure sono state ripetute con le chiavi corrette: i
     valori in tabella sono quelli ripetuti, e le conclusioni non cambiano.
  3. Un errore di `syncHead` diventa un rejection non gestito invece di risalire all'effetto. È un'informazione, non
     un problema: il comportamento è voluto e annotato.
  4. Da riportare nelle note di rilascio:
     - LCP e TBT mobile in laboratorio sopra M1;
     - `map:zoom-in` 96-104 → 160-176 ms;
     - variante card 720w.

## Aggiornamento del 16 dicembre: correzione della mappa su telefono

La regressione della mappa su telefono (sezione "Cause dei peggioramenti", punto 1) è stata corretta dopo M9. Il
dettaglio è in PIANO, "Correzione della mappa su telefono".

**Interventi**
- anteprima 2048w (≤ 400 KB);
- ramo `sizes` per il telefono in verticale;
- raster completo solo al primo gesto, o quando l'ingrandimento supera 1,75× sul telefono e 1,5× altrove;
- solo i nodi visibili sul telefono.

**Risultati** (A/B contro `f567ec1`, misura reale)

| Caso | Prima | Dopo |
|---|---|---|
| LCP telefono, One Piece | 9,3 s | 6,6 s |
| LCP telefono, Black Clover | 10,5 s | 5,5 s |
| Byte mappa telefono, One Piece | 777 KB | 221 KB |
| `map:zoom-in` | 184-224 ms | 112-152 ms (M1 ~104) |

Il desktop non peggiora in nessun profilo misurato. Lighthouse `/map` mobile resta a 62 con il throttling simulato.
