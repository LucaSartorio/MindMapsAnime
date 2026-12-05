#!/usr/bin/env python3
"""Varianti responsive dei loghi dei mondi per le card della home (PERF: "improve image delivery").

    python3 scripts/logo-variants.py           # scrive le varianti mancanti o non aggiornate
    python3 scripts/logo-variants.py --force   # riscrive tutte le varianti
    python3 scripts/logo-variants.py --check   # verifica soltanto (exit 1 se mancano, sono vecchie o orfane)

Perche: i loghi originali sono larghi fino a 931 px ma la card li mostra al massimo ~255 px CSS (altezza ~85 px su
desktop). `WorldCard` usa `srcset` + `sizes`: il browser sceglie la variante piu piccola sufficiente; l'originale
resta `src` di fallback e lo srcset ne dichiara la larghezza reale.

Cosa fa (nessun elenco per mondo: scopre i file da solo):
  - per ogni `src/assets/worlds/logos/<slug>.<ext>` scrive `logos/variants/<slug>-<w>w.webp` per ogni larghezza in
    `WIDTHS` che sia almeno ~15% piu piccola dell'originale e la cui variante pesi meno del 90% dell'originale (altrimenti non fa risparmiare);
  - ricampionamento Lanczos con alpha (Pillow premoltiplica l'RGBA), WebP q80, alpha_quality 75, metodo 6;
  - NON tocca gli originali; deterministico a parita di Pillow/libwebp; `--check` rifa il rendering e lo confronta con il suo round-trip WebP;
  - non e `npm run optimize:images` (distruttivo): qui si scrivono solo file nuovi in `variants/`.
Aggiungere un logo = rilanciare lo script (poi `npm run logos:sizes`).
"""
from __future__ import annotations

import io
import sys
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
LOGOS = ROOT / "src" / "assets" / "worlds" / "logos"
OUT = LOGOS / "variants"
EXTS = {".png", ".webp", ".jpg", ".jpeg"}
WIDTHS = (320, 480, 640)  # 320 ~1x desktop (max ~255 px), 480 ~2x desktop / mobile dpr<=1.75, 640 ~2x mobile
QUALITY = 80
ALPHA_QUALITY = 75  # l'alpha (aloni/ombre) pesa piu del colore: 100 raddoppia quasi il file
MIN_SAVING = 0.85  # genera solo se larghezza < originale * 0.85


def render(src: Path, width: int) -> Image.Image:
    with Image.open(src) as im:
        im = im.convert("RGBA")
        height = max(1, round(im.height * width / im.width))
        return im.resize((width, height), Image.LANCZOS)


def flat(im: Image.Image) -> Image.Image:
    """Compone su uno sfondo scuro come nelle card: i colori dei pixel trasparenti non contano."""
    bg = Image.new("RGBA", im.size, (12, 13, 17, 255))
    return Image.alpha_composite(bg, im.convert("RGBA")).convert("RGB")


def encode(im: Image.Image) -> bytes:
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=QUALITY, alpha_quality=ALPHA_QUALITY, method=6)
    return buf.getvalue()


def same(a: Image.Image, b: Image.Image) -> bool:
    """`a` = variante su disco, `b` = rendering atteso: confronta con il round-trip di `b`, non con `b`.

    Un logo saturo (rosso/blu, sottocampionamento croma) si allontana dal sorgente oltre la soglia anche quando la
    variante e aggiornata; la tolleranza assorbe solo le differenze tra versioni di libwebp.
    """
    if a.size != b.size:
        return False
    with Image.open(io.BytesIO(encode(b))) as rt:
        hist = ImageChops.difference(flat(a), flat(rt)).convert("L").histogram()
    mean = sum(i * n for i, n in enumerate(hist)) / max(1, sum(hist))
    return mean < 4


def sources() -> list[Path]:
    return sorted(p for p in LOGOS.iterdir() if p.suffix.lower() in EXTS)


def variants(src: Path) -> list[tuple[int, Path]]:
    with Image.open(src) as im:
        w = im.width
    size = src.stat().st_size
    out = []
    for x in WIDTHS:
        if x >= w * MIN_SAVING:
            continue
        if len(encode(render(src, x))) < size * 0.9:  # una variante piu pesante dell'originale non serve a nulla
            out.append((x, OUT / f"{src.stem}-{x}w.webp"))
    return out


def main() -> int:
    check = "--check" in sys.argv[1:]
    force = "--force" in sys.argv[1:]  # riscrive tutto (dopo aver cambiato QUALITY/WIDTHS)
    problems: list[str] = []
    OUT.mkdir(parents=True, exist_ok=True)
    stems = [p.stem for p in sources()]
    dup = sorted({s for s in stems if stems.count(s) > 1})
    if dup:
        print(f"[logo-variants] logo con lo stesso nome: {', '.join(dup)}", file=sys.stderr)
        return 1
    expected_files: set[Path] = set()
    total = 0
    for src in sources():
        for width, dst in variants(src):
            expected_files.add(dst)
            total += 1
            img = render(src, width)
            ok = False
            if dst.exists() and not force:
                with Image.open(dst) as cur:
                    ok = same(cur, img)
            if ok:
                continue
            if check:
                problems.append(f"variante mancante o non aggiornata: {dst.relative_to(ROOT)}")
                continue
            dst.write_bytes(encode(img))
            print(f"scritta {dst.relative_to(ROOT)} {img.size[0]}x{img.size[1]} {dst.stat().st_size} B")
    for f in sorted(OUT.glob("*.webp")):
        if f not in expected_files:
            problems.append(f"variante orfana: {f.relative_to(ROOT)}")
    for p in problems:
        print(f"[logo-variants] {p}", file=sys.stderr)
    if not problems:
        print(f"[logo-variants] OK ({total} varianti)")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
