# Artwork del restyling V15 (Hero, card del catalogo, Discover)

Un artwork originale per ogni mondo disponibile. La home lo usa così:

- **Hero**: è l'unica immagine ad alta priorità, servita in tre varianti responsive;
- **card del catalogo**: caricamento differito;
- **tessera mondo di Discover**: caricamento differito.

Finché un mondo non ha la sua serie, la home usa i ripieghi esistenti: gradiente del mondo, anteprima della mappa e
logo. Nessun mondo resta senza immagine.

## Procedura

1. Salva il master in `masters/<slug>.png` (o `.webp` lossless). `<slug>` è lo slug del mondo in
   `src/data/worlds.ts`, per esempio `hunterxhunter`.
2. Esegui `python3 scripts/world-art.py`: scrive le cinque varianti in `<slug>/`.
3. Registra la provenienza nella tabella qui sotto. È obbligatoria, come per ogni immagine del repository.
4. Esegui `npm run build`. `scripts/home-data.ts` verifica la serie: se è incompleta, se un file ha misure diverse
   dalla specifica o supera il suo tetto, il build si ferma.
5. Prima del commit, verifica il contrasto del testo sopra l'artwork reale in entrambi i temi
   (`npm run preview:static`, poi `npm run audit:contrast` e `COLOR_SCHEME=light npm run audit:contrast`): Hero
   mobile e desktop, sottotitolo e badge delle card. Gli scrim sono tarati per tenere l'AA anche su zone chiare,
   ma la misura va fatta sui pixel veri. Controlla anche la resa a occhio a 390, 1440 e 3440 px.

Il master non viene pubblicato: la home importa solo le varianti. Se un master pesa troppo per il repository, puoi
tenerlo altrove e passarlo con `--masters <cartella>`. In quel caso `--check` verifica solo misure e pesi delle
varianti.

## Specifica delle varianti

La specifica è in `scripts/world-art-variants.json`. Tutti i file sono WebP e ciascuno resta entro 64 KiB, il
budget immagini della home.

| File | Misure | Uso | Tetto |
|---|---|---|---|
| `hero-640x800.webp` | 640×800 (4:5) | Hero sotto i 640 px | 28 000 B |
| `hero-1280x550.webp` | 1280×550 (21:9) | Hero tablet e desktop | 45 000 B |
| `hero-1920x820.webp` | 1920×820 (21:9) | Hero su schermi grandi e ad alta densità | 64 000 B |
| `card-480x270.webp` | 480×270 (16:9) | Card del catalogo | 22 000 B |
| `card-960x540.webp` | 960×540 (16:9) | Card in evidenza, tessera Discover, card ad alta densità | 45 000 B |

Lo script sceglie la qualità più alta, da 86 in giù, che rispetta il tetto. Se anche q50 non basta si ferma: in quel
caso va ripreso il master, non compresso oltre.

## Requisiti del master

- **Contenuto**: paesaggio originale e pittorico, in stile anime, che evoca il luogo simbolo del mondo.
  - Niente personaggi, loghi, testo, firme o filigrane.
  - Nessuna copia o ricalco di immagini ufficiali.
  - Nessun riuso degli artwork del prototipo V15.
- **Composizione**: soggetto nel 55% destro; il 45% sinistro più calmo e scuro, perché ci va il testo; orizzonte a
  metà altezza. Il master deve reggere tre ritagli:
  - 21:9 centrato in verticale;
  - 4:5 centrato al 62% della larghezza, quindi verso destra;
  - 16:9 intero.
- **Resa**: luce calda e cinematografica, palette coerente con i colori del mondo, dettaglio medio. Le texture molto
  fini pesano e si perdono sotto il velo scuro della Hero.
- **Formato**: 2400×1350 o superiore in 16:9, sRGB, PNG o WebP lossless.

## Provenienza e diritti

Compila una riga per ogni master **prima** di pubblicarlo. Per le immagini generate con IA indica:

- lo strumento, con il modello o la versione;
- la data;
- chi ha generato e approvato l'immagine;
- la sintesi del prompt, che non deve citare artisti viventi né immagini ufficiali;
- i termini d'uso dello strumento al momento della generazione.

| Mondo (slug) | Master | Autore / approvazione | Strumento | Data | Sintesi del prompt | Diritti / licenza | Stato |
|---|---|---|---|---|---|---|---|
| attackontitan | — | — | — | — | — | — | in attesa |
| blackclover | — | — | — | — | — | — | in attesa |
| bleach | — | — | — | — | — | — | in attesa |
| dragonball | — | — | — | — | — | — | in attesa |
| fullmetalalchemist | — | — | — | — | — | — | in attesa |
| hunterxhunter | — | — | — | — | — | — | in attesa |
| jujutsukaisen | — | — | — | — | — | — | in attesa |
| naruto | — | — | — | — | — | — | in attesa |
| onepiece | — | — | — | — | — | — | in attesa |
| sololeveling | — | — | — | — | — | — | in attesa |

Gli asset del Social Engine (`tools/social-engine/`) sono separati e questa cartella non li modifica.
