#!/usr/bin/env python3
"""Artwork del restyling V15: dal master di ogni mondo alle cinque varianti WebP pubblicate.

    python3 scripts/world-art.py                 # genera le varianti mancanti o non aggiornate
    python3 scripts/world-art.py --check         # verifica soltanto (exit 1 su qualsiasi problema)
    python3 scripts/world-art.py --masters DIR   # master in un'altra cartella (default: src/assets/worlds/art/masters)

Master: `<masters>/<slug>.png` (o `.webp` lossless), 16:9, almeno 2400×1350, sRGB, nome = slug del mondo
(`src/data/worlds.ts`). Requisiti grafici e provenienza: `src/assets/worlds/art/README.md`. Il master non viene
pubblicato: la home importa solo le varianti.

Varianti (`scripts/world-art-variants.json`, letto anche da `scripts/home-data.ts` che le verifica al build):
`src/assets/worlds/art/<slug>/{hero-640x800,hero-1280x550,hero-1920x820,card-480x270,card-960x540}.webp`.

Procedura, deterministica (stessi byte a parità di Pillow/libwebp):
  1. ritaglio al rapporto della variante: orizzontale centrato su `focusX` (hero mobile 4:5 → soggetto a destra),
     verticale centrato (21:9); nessun ritaglio per il 16:9;
  2. ricampionamento Lanczos alla misura esatta;
  3. WebP `method=6`, qualità più alta da 86 in giù (passo 2, minimo 50) che rispetta `maxBytes`: la qualità scende
     solo quanto serve al tetto, mai di più. Se nemmeno q50 basta, lo script si ferma: il master ha troppo dettaglio
     fine per quel formato (vedi README) e va ripreso, non compresso oltre.

`--check` fallisce se una serie è incompleta, se un file ha misure sbagliate o supera il tetto e, quando il master è
presente, se la variante non corrisponde più ai byte che il master produrrebbe (master sostituito senza rigenerare).
"""
from __future__ import annotations

import io
import json
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SPEC = json.loads((ROOT / "scripts" / "world-art-variants.json").read_text(encoding="utf-8"))
ART = ROOT / "src" / "assets" / "worlds" / "art"
DEFAULT_MASTERS = ART / "masters"
MASTER_EXT = (".png", ".webp")
QUALITIES = tuple(range(86, 49, -2))
ASPECT_TOLERANCE = 0.01


def fail(msg: str) -> None:
    print(f"world-art: {msg}", file=sys.stderr)


def load_master(path: Path) -> Image.Image:
    im = Image.open(path)
    im.load()
    mw, mh = SPEC["master"]["width"], SPEC["master"]["height"]
    if im.width < mw or im.height < mh:
        raise ValueError(f"{path.name}: {im.width}×{im.height}, servono almeno {mw}×{mh}")
    if abs(im.width / im.height - mw / mh) > ASPECT_TOLERANCE * (mw / mh):
        raise ValueError(f"{path.name}: rapporto {im.width}:{im.height}, serve 16:9")
    return im.convert("RGB")


def crop_to(im: Image.Image, width: int, height: int, focus_x: float) -> Image.Image:
    target = width / height
    w, h = im.size
    if abs(w / h - target) < 1e-6:
        box = (0, 0, w, h)
    elif w / h > target:  # variante più stretta: si taglia in orizzontale attorno a focusX
        cw = round(h * target)
        x0 = min(max(round(focus_x * w - cw / 2), 0), w - cw)
        box = (x0, 0, x0 + cw, h)
    else:  # variante più larga (21:9): si taglia in verticale, centrato
        ch = round(w / target)
        y0 = (h - ch) // 2
        box = (0, y0, w, y0 + ch)
    return im.crop(box).resize((width, height), Image.Resampling.LANCZOS)


def encode(im: Image.Image, max_bytes: int) -> tuple[bytes, int]:
    for q in QUALITIES:
        buf = io.BytesIO()
        im.save(buf, "WEBP", quality=q, method=6)
        data = buf.getvalue()
        if len(data) <= max_bytes:
            return data, q
    raise ValueError(f"oltre {max_bytes} B anche a q{QUALITIES[-1]}")


def variants_for(master: Image.Image) -> list[tuple[dict, bytes, int]]:
    out = []
    for v in SPEC["variants"]:
        img = crop_to(master, v["width"], v["height"], v["focusX"])
        data, q = encode(img, v["maxBytes"])
        out.append((v, data, q))
    return out


def check_existing(slug: str) -> list[str]:
    problems = []
    folder = ART / slug
    for v in SPEC["variants"]:
        f = folder / v["file"]
        if not f.exists():
            problems.append(f"{slug}/{v['file']} manca")
            continue
        size = f.stat().st_size
        if size > v["maxBytes"]:
            problems.append(f"{slug}/{v['file']} pesa {size} B (> {v['maxBytes']})")
        with Image.open(f) as im:
            if im.size != (v["width"], v["height"]):
                problems.append(f"{slug}/{v['file']} è {im.width}×{im.height}, atteso {v['width']}×{v['height']}")
    return problems


def main() -> int:
    args = sys.argv[1:]
    check = "--check" in args
    masters = DEFAULT_MASTERS
    if "--masters" in args:
        masters = Path(args[args.index("--masters") + 1]).resolve()

    master_files = {p.stem: p for p in sorted(masters.glob("*")) if p.suffix.lower() in MASTER_EXT} if masters.exists() else {}
    published = sorted(p.name for p in ART.iterdir() if p.is_dir() and p.name != "masters") if ART.exists() else []
    slugs = sorted(set(master_files) | set(published))
    if not slugs:
        print("world-art: nessun master e nessuna variante (i mondi usano i ripieghi della home)")
        return 0

    errors: list[str] = []
    for slug in slugs:
        master_path = master_files.get(slug)
        if master_path is None:  # varianti senza master in questa cartella: si verificano solo misure e pesi
            errors += check_existing(slug)
            continue
        try:
            generated = variants_for(load_master(master_path))
        except ValueError as e:
            errors.append(f"{slug}: {e}")
            continue
        folder = ART / slug
        for v, data, q in generated:
            f = folder / v["file"]
            current = f.read_bytes() if f.exists() else None
            if current == data:
                continue
            if check:
                errors.append(f"{slug}/{v['file']} {'manca' if current is None else 'non corrisponde al master'}")
                continue
            folder.mkdir(parents=True, exist_ok=True)
            f.write_bytes(data)
            print(f"world-art: {slug}/{v['file']} {len(data)} B (q{q})")

    for e in errors:
        fail(e)
    if errors:
        return 1
    print(f"world-art: OK ({len(slugs)} mondi)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
