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

La specifica è in `scripts/world-art-variants.json`. Tutti i file sono AVIF e ciascuno resta entro 64 KiB, il
budget immagini della home.

| File | Misure | Uso | Tetto |
|---|---|---|---|
| `hero-640x800.avif` | 640×800 (4:5) | Hero sotto i 640 px | 28 000 B |
| `hero-1280x550.avif` | 1280×550 (21:9) | Hero tablet e desktop | 45 000 B |
| `hero-1920x820.avif` | 1920×820 (21:9) | Hero su schermi grandi e ad alta densità | 64 000 B |
| `card-480x270.avif` | 480×270 (16:9) | Card del catalogo | 22 000 B |
| `card-960x540.avif` | 960×540 (16:9) | Card in evidenza, tessera Discover, card ad alta densità | 45 000 B |

Lo script sceglie la qualità AVIF più alta, da 80 in giù, che rispetta il tetto. Se anche q20 non basta si ferma: in quel
caso va ripreso il master, non compresso oltre.

Perché AVIF e non WebP (decisione dell'owner, 14 dicembre 2026): con i master della prima serie, ricchi di texture fini,
il WebP rientrava nei tetti solo a q2-q26 sulle Hero (SSIM 0,74-0,91, blocchi visibili). L'AVIF, agli stessi tetti,
resta a q24-q48 (SSIM 0,78-0,94): l'immagine è più morbida ma pulita. I browser senza AVIF (Safari prima della 16.4,
circa il 5% del traffico) non mostrano l'artwork: al suo posto resta il gradiente del mondo, con il testo leggibile.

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

| Mondo (slug) | Master (SHA-256) | Autore / approvazione | Strumento | Data | Soggetto | Diritti / licenza | Stato |
|---|---|---|---|---|---|---|---|
| attackontitan | `attackontitan.png` 2400×1350, `15b67763ab1954bd…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Città medievale con mura e portone monumentali. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| blackclover | `blackclover.png` 2400×1350, `8218edfd8969f581…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Capitale fantasy, castello e simboli del trifoglio. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| bleach | `bleach.png` 2400×1350, `eeb9b8819ea0e55c…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Seireitei, mura bianche e architettura tradizionale. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| dragonball | `dragonball.png` 2400×1350, `39f8e63bd941b737…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Torre di Karin, santuario sospeso e architettura a cupola. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| fullmetalalchemist | `fullmetalalchemist.png` 2400×1350, `238e511a18bbc145…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Amestris, ferrovia a vapore e motivi alchemici. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| hunterxhunter | `hunterxhunter.png` 2400×1350, `d2f194f3d03a13ed…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Albero del Mondo e frontiera inesplorata. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| jujutsukaisen | `jujutsukaisen.png` 2400×1350, `2f9e1fe2a2da3e8d…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Tokyo, torii e atmosfera di energia maledetta. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| naruto | `naruto.png` 2400×1350, `caf5db7eb08b1bc1…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Villaggio di Konoha e monumento degli Hokage. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| onepiece | `onepiece.png` 2400×1350, `a1ac700658852c4a…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Porto insulare al tramonto, nave ispirata alla Thousand Sunny. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| sololeveling | `sololeveling.png` 2400×1350, `366cb5991ab5dfc4…` | generata su richiesta dell'owner, approvata dall'owner | ChatGPT, generazione immagini OpenAI (versione non verificata) | 2026-12-14 | Seoul notturna e grande portale dimensionale. | non verificata (vedi sotto) | master verificato, 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |
| tensura | `tensura.png` 2400×1350, `f2009cf054211d45…` | consegnata dall'owner con la richiesta di inserirla | non dichiarato dall'owner (da completare) | consegnata il 2027-01-01 | Città di Tempest al tramonto: portone, ponte, fontana, edificio a cupola e foresta di Jura. | non verificata (vedi sotto) | 5 varianti AVIF generate e verificate (tetti, dimensioni, ritagli) |

Note sulla serie del 14 dicembre 2026 (dal documento di consegna dell'owner, `PROVENIENZA.md`):

- **Origine**: illustrazioni generate a 1672×941 (RGB, senza profilo ICC), portate a 2400×1350 con interpolazione
  Lanczos, ritaglio centrale minimo per il 16:9 e profilo sRGB assegnato. Nessun dettaglio nativo aggiunto.
- **Prompt**: il testo dei prompt non è stato consegnato; la colonna «Soggetto» riporta la sintesi del soggetto.
- **Diritti**: nessuna licenza è attribuita qui. Sono composizioni originali generate con IA, non screenshot né
  immagini ufficiali, ma richiamano mondi, luoghi e simboli di franchise preesistenti. In alcuni master compaiono
  elementi riconoscibili, in contrasto con i requisiti sopra («niente personaggi, loghi»):
  - `naruto`: volti del monumento degli Hokage e simbolo della Foglia;
  - `onepiece`: polena della nave ispirata alla Thousand Sunny;
  - `blackclover`: trifoglio su stendardi e scudi.
  I diritti d'uso vanno verificati dall'owner prima della pubblicazione in produzione. Il documento di consegna
  non costituisce una licenza dei franchise. Termini dello strumento da verificare:
  https://openai.com/policies/terms-of-use/.
- **Master**: non sono nel repository (≈ 45 MB). L'owner conserva il pacchetto originale. Le varianti si rigenerano
  con `python3 scripts/world-art.py --masters <cartella>`; l'impronta SHA-256 completa identifica ogni master:
  - `attackontitan.png`: `15b67763ab1954bd34680da9a47324d4845d30f6526ac53a83acdb4cc55d027b`
  - `blackclover.png`: `8218edfd8969f581d237f3acff7f97e95d33ac984d9ba8c01b5343a52e441733`
  - `bleach.png`: `eeb9b8819ea0e55c1503acf29d7d98f308b5902906431931dd5eec0f4e8808f0`
  - `dragonball.png`: `39f8e63bd941b7379d20d839d38dbae5bda3f93bc820627e3d5310478daf8de9`
  - `fullmetalalchemist.png`: `238e511a18bbc14533808367c6fb808eed8d7f8b707f2bf1af3421ad0a7c27d3`
  - `hunterxhunter.png`: `d2f194f3d03a13ed56580f7101e576b4bd7c1e09e7304750869b0a535884bc55`
  - `jujutsukaisen.png`: `2f9e1fe2a2da3e8d91baef254d0e4e3c95790fb9f816298696762f54eec60326`
  - `naruto.png`: `caf5db7eb08b1bc1c6da577fb1342ed674acb18cf79ac76e8612ac91c3dc0cd8`
  - `onepiece.png`: `a1ac700658852c4aab0c070b7ead5c11a0a104836f3878d144c77c8b6c83f57d`
  - `sololeveling.png`: `366cb5991ab5dfc4e73c2a7a8902a38259a57c9535a47fb1d4a8bfc3a267bd98`

Note su `tensura` (1 gennaio 2027):

- **Origine**: WebP 1672×941 sRGB, SHA-256 `adf61b4e7a78618d63654c6007ccda041f6e948ed66f459baed1c99f85ce4c8b`, portato a
  2400×1350 come la serie del 14 dicembre (ritaglio centrale minimo per il 16:9, Lanczos, profilo sRGB). Master:
  `f2009cf054211d45b045430e261c7ad8ad82c65debd8a95b23bb5ca2f037cbaf`, non nel repository.
- **Da completare dall'owner**: strumento e versione, data di generazione, sintesi del prompt, termini d'uso.
- **Elementi riconoscibili**, in contrasto con «niente personaggi, loghi»: lo slime in basso a destra (Rimuru; fuori dal
  ritaglio mobile), la sagoma di drago fra le nuvole e lo slime sugli stendardi. I diritti d'uso vanno verificati
  dall'owner prima della pubblicazione, come per gli altri mondi.

Gli asset del Social Engine (`tools/social-engine/`) sono separati e questa cartella non li modifica.
