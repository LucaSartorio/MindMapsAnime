#!/usr/bin/env python3
"""Anteprime ridotte delle world map raster per la landing del mondo (PERF-07).

    python3 scripts/map-previews.py           # scrive le anteprime mancanti o non aggiornate
    python3 scripts/map-previews.py --check   # verifica soltanto (exit 1 se mancano o sono vecchie)

Perché: la landing `/{lang}/{world}` mostra la mappa principale come anteprima larga al massimo ~720 px CSS (tutta
la larghezza sotto `md`, una colonna di 14rem sopra), ma scaricava il raster completo usato dalla mappa interattiva
(One Piece 4096×2048 = 738 KB, Black Clover 1,1 MB). Su mobile era l'elemento LCP: LCP Lighthouse mobile 8,7 s
(audit 2026-12-04, docs/performance/2026-12-04-performance-recovery-audit.md).

Cosa fa:
  - per ogni sorgente in `TARGETS` scrive `src/assets/worlds/map-previews/<stem>-<w>w.webp` per ogni larghezza in
    `WIDTHS` minore di quella originale (stesse proporzioni, ricampionamento Lanczos, WebP q82, metodo 6);
  - scrive anche `map-previews/hero/<stem>.webp` (M3): sfondo attenuato della Hero della home, 640 px, sfocato e
    WebP q40 (4-11 KB). È l'unica immagine prioritaria della home: la variante 480w (fino a 54 KB) allungava l'LCP
    mobile di ~0,7 s in throttling reale. Sta in una sottocartella, così `src/seo/images.ts` non la usa come anteprima;
  - NON tocca l'originale: la rotta /map e la mappa interattiva continuano a usarlo a piena risoluzione;
  - è deterministico (stessi byte a parità di Pillow/libwebp);
  - i file stanno in `src/assets/`: Vite li pubblica con hash nel nome (cache immutabile) e
    `src/seo/images.ts` li trova da solo per nome (`import.meta.glob`), quindi un mondo senza anteprima usa
    l'originale senza errori;
  - `--check` fallisce se un'anteprima manca, ha dimensioni sbagliate o non mostra più lo stesso disegno
    dell'originale (confronto su miniatura: intercetta un'anteprima rimasta vecchia dopo aver sostituito la mappa).

Aggiungi qui una nuova mappa raster principale quando pesa più di ~150 KB. Le mappe SVG non servono: sono vettoriali
e viaggiano compresse.
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
MAPS = ROOT / "public" / "assets" / "worlds"
OUT = ROOT / "src" / "assets" / "worlds" / "map-previews"

# Sorgenti relative a public/assets/worlds: le mappe principali raster dei mondi pubblicati sopra ~150 KB.
TARGETS: tuple[str, ...] = (
    "onepiece/maps/onepiece-world-map.webp",
    "blackclover/maps/blackclover-world-map.webp",
    "dragonball/maps/dragonball-world-map.webp",
    "hunterxhunter/maps/hxh-world-map.webp",
)
# 480: colonna desktop (14rem) a 2×; 800: telefoni a DPR ≤ 2; 1280: tablet sotto `md`; 2048: mappa interattiva su
# telefono in verticale, dove il piano riempie l'altezza (≈ 1400 px CSS di larghezza, vedi `worldMapProgressive`):
# senza, il raster completo (One Piece 738 KB) partiva subito e diventava il candidato LCP finale.
# La landing del mondo NON usa il 2048 (`worldMapPreviewSrcSet` si ferma a 1280).
WIDTHS: tuple[int, ...] = (480, 800, 1280, 2048)
QUALITY = 82
# Le larghezze oltre 1280 servono solo a evitare il raster completo all'avvio: se il file pesa più di così (mappe molto
# dettagliate, es. Black Clover: 2048w ≈ 713 KB contro 369 KB della 1280w) non si scrive, e la mappa resta sulla 1280w.
LARGE_PREVIEW_MIN_WIDTH = 1281
LARGE_PREVIEW_MAX_BYTES = 400 * 1024
HERO_OUT = OUT / "hero"
HERO_WIDTH = 640
HERO_BLUR = 2
HERO_QUALITY = 40


def outputs(src: Path) -> list[tuple[int, Path, bool]]:
    """(larghezza, file, hero?): le anteprime per larghezza più la variante attenuata della Hero."""
    with Image.open(src) as im:
        w = im.width
    out = [(pw, OUT / f"{src.stem}-{pw}w.webp", False) for pw in WIDTHS if pw < w]
    out.append((min(HERO_WIDTH, w), HERO_OUT / f"{src.stem}.webp", True))
    return out


def render(src: Path, width: int, hero: bool = False) -> Image.Image:
    with Image.open(src) as im:
        im = im.convert("RGB" if hero else ("RGBA" if "A" in im.getbands() else "RGB"))
        height = round(im.height * width / im.width)
        im = im.resize((width, height), Image.LANCZOS)
        return im.filter(ImageFilter.GaussianBlur(HERO_BLUR)) if hero else im


def same_drawing(a: Image.Image, b: Image.Image) -> bool:
    size = (64, max(1, round(64 * a.height / a.width)))
    ta = a.convert("RGB").resize(size, Image.BILINEAR)
    tb = b.convert("RGB").resize(size, Image.BILINEAR)
    diff = ImageChops.difference(ta, tb)
    hist = diff.convert("L").histogram()
    mean = sum(i * n for i, n in enumerate(hist)) / max(1, sum(hist))
    return mean < 6


def main() -> int:
    check = "--check" in sys.argv[1:]
    problems: list[str] = []
    OUT.mkdir(parents=True, exist_ok=True)
    HERO_OUT.mkdir(parents=True, exist_ok=True)
    # Le anteprime sono trovate per nome file (`worldMapPreviewSrcSet` in src/seo/images.ts): due mappe con lo stesso
    # nome si sovrascriverebbero e una landing mostrerebbe la mappa di un altro mondo.
    stems = [Path(rel).stem for rel in TARGETS]
    dup = sorted({s for s in stems if stems.count(s) > 1})
    if dup:
        print(f"[map-previews] nomi file duplicati in TARGETS: {', '.join(dup)} (rinomina una delle mappe)", file=sys.stderr)
        return 1
    for rel in TARGETS:
        src = MAPS / rel
        if not src.exists():
            problems.append(f"sorgente mancante: {rel}")
            continue
        for width, dst, hero in outputs(src):
            expected = render(src, width, hero)
            if not hero and width >= LARGE_PREVIEW_MIN_WIDTH:
                buf = io.BytesIO()
                expected.save(buf, "WEBP", quality=QUALITY, method=6)
                if buf.tell() > LARGE_PREVIEW_MAX_BYTES:
                    if dst.exists():
                        if check:
                            problems.append(f"anteprima oltre {LARGE_PREVIEW_MAX_BYTES // 1024} KB da rimuovere: {dst.relative_to(ROOT)}")
                        else:
                            dst.unlink()
                            print(f"rimossa {dst.relative_to(ROOT)} ({buf.tell() // 1024} KB > {LARGE_PREVIEW_MAX_BYTES // 1024} KB)")
                    continue
            ok = False
            if dst.exists():
                with Image.open(dst) as cur:
                    ok = cur.size == expected.size and same_drawing(cur, expected)
            if ok:
                continue
            if check:
                problems.append(f"anteprima mancante o non aggiornata: {dst.relative_to(ROOT)}")
                continue
            expected.save(dst, "WEBP", quality=HERO_QUALITY if hero else QUALITY, method=6)
            print(f"scritta {dst.relative_to(ROOT)} {expected.size[0]}x{expected.size[1]} {dst.stat().st_size // 1024} KB")
    for p in problems:
        print(f"[map-previews] {p}", file=sys.stderr)
    if not problems:
        print(f"[map-previews] OK ({len(TARGETS)} mappe, larghezze {', '.join(map(str, WIDTHS))} + hero {HERO_WIDTH})")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
