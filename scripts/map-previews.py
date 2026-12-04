#!/usr/bin/env python3
"""Anteprime ridotte delle world map raster: landing del mondo (PERF-07) e primo fotogramma di /map (F-10).

    python3 scripts/map-previews.py           # scrive le anteprime mancanti o non aggiornate
    python3 scripts/map-previews.py --check   # verifica soltanto (exit 1 se mancano o sono vecchie)

Perché: la landing `/{lang}/{world}` mostra la mappa principale come anteprima larga al massimo ~720 px CSS (tutta
la larghezza sotto `md`, una colonna di 14rem sopra), ma scaricava il raster completo usato dalla mappa interattiva
(One Piece 4096×2048 = 738 KB, Black Clover 1,1 MB). Su mobile era l'elemento LCP: LCP Lighthouse mobile 8,7 s
(audit 2026-12-04, docs/performance/2026-12-04-performance-recovery-audit.md).

Cosa fa:
  - per ogni sorgente in `TARGETS` scrive `src/assets/worlds/map-previews/<stem>-<w>w.webp` per ogni larghezza in
    `WIDTHS` minore di quella originale (stesse proporzioni, ricampionamento Lanczos, WebP q82, metodo 6);
  - NON tocca l'originale: la mappa interattiva lo carica dopo l'idratazione e lo usa a piena risoluzione per lo
    zoom; su /map l'anteprima serve solo al primo fotogramma (LCP) finché il raster completo non è caricato;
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

import sys
from pathlib import Path

from PIL import Image, ImageChops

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
# 480: colonna desktop (14rem) a 2×; 800: telefoni a DPR ≤ 2; 1080: primo fotogramma di /map sui telefoni a DPR
# 2,6-3 (la mappa è larga ~330-400 px CSS → 920-1050 px; F-10); 1280: telefoni a DPR 3 e tablet sotto `md`, desktop
# fino a ~1500 px; 1920: primo fotogramma di /map su desktop 1920×1080 (`mapViewImage` in src/seo/images.ts, F-10).
# Sopra, il browser sceglie il raster completo.
WIDTHS: tuple[int, ...] = (480, 800, 1080, 1280, 1920)
QUALITY = 82


def outputs(src: Path) -> list[tuple[int, Path]]:
    with Image.open(src) as im:
        w = im.width
    return [(pw, OUT / f"{src.stem}-{pw}w.webp") for pw in WIDTHS if pw < w]


def render(src: Path, width: int) -> Image.Image:
    with Image.open(src) as im:
        im = im.convert("RGBA" if "A" in im.getbands() else "RGB")
        height = round(im.height * width / im.width)
        return im.resize((width, height), Image.LANCZOS)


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
        for width, dst in outputs(src):
            expected = render(src, width)
            ok = False
            if dst.exists():
                with Image.open(dst) as cur:
                    ok = cur.size == expected.size and same_drawing(cur, expected)
            if ok:
                continue
            if check:
                problems.append(f"anteprima mancante o non aggiornata: {dst.relative_to(ROOT)}")
                continue
            expected.save(dst, "WEBP", quality=QUALITY, method=6)
            print(f"scritta {dst.relative_to(ROOT)} {expected.size[0]}x{expected.size[1]} {dst.stat().st_size // 1024} KB")
    for p in problems:
        print(f"[map-previews] {p}", file=sys.stderr)
    if not problems:
        print(f"[map-previews] OK ({len(TARGETS)} mappe, larghezze {', '.join(map(str, WIDTHS))})")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
