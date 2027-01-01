#!/usr/bin/env python3
"""Mappe SCHEMATICHE ORIGINALI del mondo di «That Time I Got Reincarnated as a Slime» (tre livelli).

Ricostruzione AniMapVerse: nessun artwork ufficiale, nessuna mappa dell'opera o dei fan aperta, scaricata o
ricalcata. I contorni sono scritti a mano da zero e sono INDICATIVI. Rispettate solo le relazioni dichiarate dalle
fonti (`docs/world-pipeline/tensura.md`, «Map plan»); tutto il resto è schema, e ogni SVG lo dice.

Livelli:
  * `tensura-world-map.svg`  (2000 × 1250)  Mondo Centrale: Continente Magico, Continente di Ghiaccio, El Dorado.
  * `tensura-jura-map.svg`   (1600 × 1200)  Grande Foresta di Jura.
  * `tensura-rimuru-map.svg` (1800 × 1350)  città di Rimuru.

A sud di Jura le fonti dichiarano l'ordine da ovest a est: mare · Fulbrosia (oltre i Monti Kusha) · Eurazania ·
Drago Dimenticato · Jistav, che tocca anche Jura e l'Impero. Ulgracia è la punta meridionale del continente, sotto Thalion.

El Dorado è il continente a sud-ovest, oltre il mare: l'unico dominio di un re demone fuori dal continente, oltre a
quello a nord di Guy.

Posizioni SOLO INDICATIVE (nessuna direzione nelle fonti): nella foresta la posizione reciproca di grotta, lago,
Lizardmen e villaggio degli ogre; in città i distretti residenziale, di ricevimento e industriale-commerciale.

I confini in comune sono UNA sola spezzata (`edge`) percorsa dalle due aree; tra aree senza un confine dichiarato
resta terra senza nome. Le aree (un livello = un piano) vivono come DATI NOMINATI (`AREAS`, `AREA_LABELS`) e il
generatore le scrive in `src/data/tensura/boundaryGeometry.ts`. `AREA_ANCHORS` sono i centri lasciati liberi per i
pin (batch 4); `check_layout` verifica aree ed etichette, `check_pins` i pin.

    PREVIEW_DIR=<dir> python3 scripts/mapgen/tensura.py   → anteprima HTML (+ pin, quando esisteranno)
    python3 scripts/mapgen/tensura.py                     → public/assets/worlds/tensura/maps/*.svg
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from kit import (DISPLAY, ROOT, Svg, apply_pins, compass, curved_text, dots, ellipse_pts, f, jagged, near_poly,
                 out_path, pip, poly, preview, scatter, shade, smooth, text, wood)

WORLD_DIR = "tensura"
CREDIT = ("Ricostruzione originale AniMapVerse · CC0 · schema indicativo, non è materiale ufficiale di That Time I Got "
          "Reincarnated as a Slime · contorni scritti a mano, nessuna mappa di terzi")

# Palette del tema del mondo (worlds.ts) + toni derivati.
INK = "#0c0d11"
PRIMARY = "#3aa7d6"
ACCENT = "#f2c14e"
HIGH = "#7fd4c1"
LIGHT = "#eef8ff"
SUB = "#d3e6ee"
DEEP = "#0f1c26"
LAND = "#1d4038"
LAND_EDGE = "#7fd4c1"

Pt = tuple[float, float]

# Pin dei luoghi: `{loc-tsr-...: (x, y)}`, un dizionario per livello, scritto qui e riapplicato con `apply_pins`
# (mai a mano nei file dati). `PIN_AREA` dichiara l'AREA in cui ogni pin deve cadere (None = pin senza area).
# I centri liberi di ogni area sono in `AREA_ANCHORS`.
PINS_BY_LEVEL: dict[str, dict[str, Pt]] = {
    "world": {
        "loc-tsr-jura-forest": (1060, 740),
        "loc-tsr-dwargon": (1075, 492),
        "loc-tsr-eastern-empire": (1470, 500),
        "loc-tsr-blumund": (745, 692),
        "loc-tsr-falmuth": (722, 505),
        "loc-tsr-siltrosso": (440, 423),
        "loc-tsr-ingrassia": (400, 668),
        "loc-tsr-freedom-academy": (545, 586),
        "loc-tsr-lubelius": (388, 838),
        "loc-tsr-dhamargania": (206, 753),
        "loc-tsr-thalion": (656, 1010),
        "loc-tsr-dwelling-of-the-spirits": (612, 1108),   # estremo nord di Ulgracia
        "loc-tsr-eurazania": (1074, 832),
        "loc-tsr-fulbrosia": (892, 915),
        "loc-tsr-forgotten-dragon": (1300, 984),
        "loc-tsr-jistav": (1440, 912),
        "loc-tsr-amrita": (1500, 850),
        "loc-tsr-ice-continent": (980, 160),
        "loc-tsr-el-dorado": (262, 1142),
    },
    "jura": {
        "loc-tsr-rimuru-city": (830, 706),
        "loc-tsr-sealed-cave": (572, 486),
        "loc-tsr-lizardmen-domain": (1246, 690),
        "loc-tsr-ogre-village": (1188, 974),
        "loc-tsr-tengu-village": (356, 940),
    },
    "rimuru": {
        "loc-tsr-government-hall": (900, 340),
        "loc-tsr-central-plaza": (900, 746),
        "loc-tsr-arena": (1180, 890),
        "loc-tsr-labyrinth": (1180, 1074),
    },
}
PIN_AREA: dict[str, str | None] = {
    **{f"loc-tsr-{k}": k for k in (
        "jura-forest", "dwargon", "eastern-empire", "blumund", "falmuth", "siltrosso", "ingrassia", "lubelius",
        "dhamargania", "thalion", "eurazania", "fulbrosia", "forgotten-dragon", "jistav", "ice-continent", "el-dorado",
        "rimuru-city", "sealed-cave", "lizardmen-domain", "ogre-village", "government-hall", "central-plaza")},
    "loc-tsr-freedom-academy": "ingrassia",
    "loc-tsr-amrita": "jistav",
    "loc-tsr-tengu-village": "tengu-mountains",
    "loc-tsr-dwelling-of-the-spirits": "ulgracia",
    "loc-tsr-arena": "leisure-district",
    "loc-tsr-labyrinth": "leisure-district",
}
MIN_PIN_GAP = 45.0        # distanza minima tra due pin dello stesso livello
PIN_LABEL_CLEAR = 14.0    # distanza minima tra il pallino e il testo disegnato nell'SVG
PIN_EDGE_MIN = 4.0        # il pin sta dentro l'area con almeno questo margine dal bordo
# Zoom di fit per livello a cui le etichette dei pin non devono sovrapporsi.
LABEL_FIT_ZOOMS: dict[str, tuple[float, ...]] = {   # misurati nel browser: 820×1180, 1440×900, 390×844
    "world": (0.348, 0.5488, 0.6296),
    "jura": (0.435, 0.5717, 0.6558),
    "rimuru": (0.3867, 0.5081, 0.583),
}
PIN_LABEL_PX: dict[str, float] = {f"loc-tsr-{k}": w for k, w in {   # larghezze misurate nel browser (px di schermo, it)
    "jura-forest": 228, "dwargon": 119, "blumund": 101, "falmuth": 113, "siltrosso": 100, "lubelius": 119, "thalion": 93,
    "eurazania": 125, "eastern-empire": 171, "el-dorado": 110, "ingrassia": 112, "freedom-academy": 136,
    "rimuru-city": 169, "sealed-cave": 172, "government-hall": 166, "central-plaza": 139, "arena": 149, "labyrinth": 191,
    "fulbrosia": 113, "dhamargania": 135, "forgotten-dragon": 270, "jistav": 195, "amrita": 85, "dwelling-of-the-spirits": 205,
}.items()}
PIN_LABEL_PX_DEFAULT = 140.0
PIN_LABEL_SLACK = 1.04
PIN_LABEL_H_PX = 26.0
CLUSTER_PX = 28.0
CLUSTER_CELL_PX = 54.0    # `targetPx` di clusterLocations
LABEL_GAP_PX = 2.0
# Pin `needs_verification`: la mappa li mostra solo con il filtro dei dati da verificare (oggi nessuno).
PIN_HIDDEN_BY_DEFAULT: set[str] = set()

PINS: dict[str, Pt] = {}
LABEL_BOXES: dict[str, list[tuple[str, float, float, float, float]]] = {}   # livello → (nome, x0, y0, x1, y1)

LEVEL_IDS = {"world": "tsr-map-world", "jura": "tsr-map-jura", "rimuru": "tsr-map-rimuru"}
LEVEL_SIZE = {"world": (2000, 1250), "jura": (1600, 1200), "rimuru": (1800, 1350)}
AREAS: dict[str, tuple[str, list[list[Pt]]]] = {}
AREA_LABELS: dict[str, Pt] = {}
AREA_ANCHORS: dict[str, Pt] = {}


# =============================================================================
# Utilità
# =============================================================================
def rnd(pts: list[Pt]) -> list[Pt]:
    return [(round(x, 1), round(y, 1)) for x, y in pts]


def register(level: str, key: str, rings: list[list[Pt]], label: Pt, anchor: Pt) -> None:
    AREAS[key] = (level, [rnd(r) for r in rings])
    AREA_LABELS[key] = (round(label[0]), round(label[1]))
    AREA_ANCHORS[key] = (round(anchor[0]), round(anchor[1]))


def area_d(key: str) -> str:
    def n(v: float) -> str:
        s = f"{v:.1f}"
        return s[:-2] if s.endswith(".0") else s
    return " ".join("M " + " L ".join(f"{n(x)} {n(y)}" for x, y in ring) + " Z" for ring in AREAS[key][1])


def ring_of(key: str) -> list[Pt]:
    return AREAS[key][1][0]


def note_box(level: str, name: str, x: float, y: float, w: float, y0: float, y1: float) -> None:
    LABEL_BOXES.setdefault(level, []).append((name, x - w / 2, y0, x + w / 2, y1))


def label_lines(svg: Svg, level: str, name: str, x: float, y: float, main: str, sub: str | None, size: float,
                spacing: float = 2, note: str | None = None, color: str = LIGHT) -> None:
    """Etichetta (italiano in maiuscolo, inglese in corsivo, eventuale riga «posizione indicativa») e suo ingombro."""
    sub_size = max(size * 0.5, 12.0)
    svg.add(text(x, y, main.upper(), size=size, fill=color, spacing=spacing, weight="bold", family=DISPLAY, halo=INK,
                 halo_w=size * 0.22))
    w = len(main) * (size * 0.72 + spacing)
    y1 = y + size * 0.25
    if sub:
        sy = y + size * 0.3 + sub_size
        svg.add(text(x, sy, sub, size=sub_size, fill=SUB, family=DISPLAY, italic=True, halo=INK, halo_w=3.5))
        w = max(w, len(sub) * sub_size * 0.56)
        y1 = sy + sub_size * 0.3
    if note:
        ny = y1 + 11
        svg.add(text(x, ny, note, size=11, fill=ACCENT, family=DISPLAY, italic=True, halo=INK, halo_w=3))
        w = max(w, len(note) * 11 * 0.55)
        y1 = ny + 3
    note_box(level, name, x, y, w, y - size * 0.8, y1)


def area_label(svg: Svg, key: str, main: str, sub: str | None, size: float, **kw) -> None:
    x, y = AREA_LABELS[key]
    label_lines(svg, AREAS[key][0], key, x, y, main, sub, size, **kw)


def free_zone(level: str, keys: list[str], r: float = 30.0, pad: float = 6.0):
    """Predicato per le decorazioni: fuori dalle etichette del livello e lontano dai centri riservati ai pin."""
    def ok(x: float, y: float) -> bool:
        for _, x0, y0, x1, y1 in LABEL_BOXES.get(level, []):
            if x0 - pad <= x <= x1 + pad and y0 - pad <= y <= y1 + pad:
                return False
        return all(math.hypot(x - AREA_ANCHORS[k][0], y - AREA_ANCHORS[k][1]) >= r for k in keys)
    return ok


def reserve(level: str, name: str, x: float, y: float, w: float, h: float) -> None:
    """Riserva (prima di disegnare le decorazioni) lo spazio di un testo aggiunto dopo."""
    note_box(level, name, x, y, w, y - h / 2, y + h / 2)


def title_plaque(x: float, y: float, w: float, h: float, title: str, sub: str) -> list[str]:
    x0, y0 = x - w / 2, y - h / 2
    return [
        f'<rect x="{f(x0)}" y="{f(y0)}" width="{f(w)}" height="{f(h)}" rx="{f(h * 0.18)}" fill="{DEEP}" '
        f'fill-opacity="0.94" stroke="{ACCENT}" stroke-width="2.5"/>',
        f'<rect x="{f(x0 + 7)}" y="{f(y0 + 7)}" width="{f(w - 14)}" height="{f(h - 14)}" rx="{f(h * 0.13)}" fill="none" '
        f'stroke="{HIGH}" stroke-width="1" opacity="0.8"/>',
        text(x, y0 + h * 0.5, title, size=h * 0.3, fill=LIGHT, family=DISPLAY, weight="bold", spacing=2),
        text(x, y0 + h * 0.8, sub, size=h * 0.17, fill=HIGH, family=DISPLAY, italic=True, spacing=1),
    ]


def disclaimer(svg: Svg, level: str, x: float, y: float, it: str, en: str, size: float = 14) -> None:
    for i, s in enumerate((it, en)):
        yy = y + i * size * 1.35
        svg.add(text(x, yy, s, size=size, fill="#c5d6dd", family=DISPLAY, italic=True, halo=INK, halo_w=3))
    note_box(level, "disclaimer", x, y, max(len(it), len(en)) * size * 0.55, y - size, y + size * 1.7)


def frame(svg: Svg) -> None:
    w, h = svg.w, svg.h
    svg.add(f'<rect x="8" y="8" width="{w - 16}" height="{h - 16}" rx="14" fill="none" stroke="{ACCENT}" '
            f'stroke-width="3" opacity="0.85"/>',
            f'<rect x="17" y="17" width="{w - 34}" height="{h - 34}" rx="8" fill="none" stroke="{HIGH}" '
            f'stroke-width="1" opacity="0.7"/>')
    for x, y in ((17, 17), (w - 17, 17), (17, h - 17), (w - 17, h - 17)):
        svg.add(f'<path d="M{x},{y - 13} L{x + 13},{y} L{x},{y + 13} L{x - 13},{y} Z" fill="{DEEP}" stroke="{ACCENT}" '
                f'stroke-width="2"/>')


def vignette(svg: Svg) -> None:
    vg = svg.gradient("vig", [(0.62, "#04070b", 0), (1, "#04070b", 0.6)], "radial", 'cx="50%" cy="50%" r="75%"')
    svg.add(f'<rect width="{svg.w}" height="{svg.h}" fill="{vg}"/>')


def symbol(svg: Svg, sid: str, body: str) -> None:
    svg.defs.append(f'<symbol id="{sid}" overflow="visible">{body}</symbol>')


def use(sid: str, x: float, y: float, k: float = 1.0) -> str:
    if k == 1.0:
        return f'<use href="#{sid}" x="{f(x)}" y="{f(y)}"/>'
    return f'<use href="#{sid}" transform="translate({f(x)} {f(y)}) scale({k:.2f})"/>'


def common_symbols(svg: Svg) -> None:
    for sid, fill, dark, snow in (("mt", "#6d7f8c", "#43525f", "#eaf6ff"), ("mtg", "#557d68", "#335244", "#cfe8dc"),
                                  ("mts", "#b9cfdd", "#7f99ad", "#ffffff")):
        symbol(svg, sid, f'<path d="M-30,0 L0,-44 L30,0 Z" fill="{fill}" stroke="#16242c" stroke-width="1.6" '
                         f'stroke-linejoin="round"/><path d="M0,-44 L30,0 L6,0 Z" fill="{dark}"/>'
                         f'<path d="M0,-44 L-11,-28 L-3,-30 L2,-24 L7,-30 L12,-26 Z" fill="{snow}"/>')
    symbol(svg, "spark", f'<path d="M0,-7 L1.8,-1.8 L7,0 L1.8,1.8 L0,7 L-1.8,1.8 L-7,0 L-1.8,-1.8 Z" fill="{ACCENT}"/>')
    symbol(svg, "hut", '<ellipse cx="2" cy="2" rx="11" ry="4" fill="#0a1c16" opacity="0.5"/>'
                       '<rect x="-8" y="-9" width="16" height="10" fill="#d9c9a3" stroke="#2a2018" stroke-width="1"/>'
                       '<path d="M-11,-9 L0,-19 L11,-9 Z" fill="#a8563c" stroke="#2a2018" stroke-width="1" '
                       'stroke-linejoin="round"/>')


GLYPH = {"mt": (60, 44), "mtg": (60, 44), "mts": (60, 44), "hut": (22, 19), "ruin": (28, 16), "reed": (18, 19)}


def hills(svg: Svg, level: str, sid: str, pts: list[Pt], rng: random.Random, k: tuple[float, float]) -> None:
    """Glifi ripetuti (base in x,y); chi finirebbe sopra un testo del livello non viene disegnato."""
    w, h = GLYPH[sid]
    out = ["<g>"]
    for x, y in sorted(pts, key=lambda p: p[1]):
        s = rng.uniform(*k)
        if any(x - w * s / 2 < x1 and x0 < x + w * s / 2 and y - h * s < y1 and y0 < y
               for _, x0, y0, x1, y1 in LABEL_BOXES.get(level, [])):
            continue
        out.append(use(sid, x, y, s))
    out.append("</g>")
    svg.add(out)


def sparks(svg: Svg, rng: random.Random, n: int, ok, opacity: float = 0.75) -> None:
    out = [f'<g opacity="{opacity}">']
    for x, y in scatter(rng, n, (30, 30, svg.w - 30, svg.h - 30), ok, mind=60):
        out.append(use("spark", x, y, rng.uniform(0.4, 0.95)))
    out.append("</g>")
    svg.add(out)


def waves(svg: Svg, rng: random.Random, n: int, ok) -> None:
    out = [f'<g fill="none" stroke="{PRIMARY}" stroke-width="1.8" stroke-linecap="round" opacity="0.32">']
    for x, y in scatter(rng, n, (30, 30, svg.w - 30, svg.h - 30), ok, mind=55):
        w = rng.uniform(10, 18)
        out.append(f'<path d="M{f(x - w)},{f(y)} q{f(w / 2)},{f(-w * 0.45)} {f(w)},0 q{f(w / 2)},{f(w * 0.45)} {f(w)},0"/>')
    out.append("</g>")
    svg.add(out)


def box_pts(ring: list[Pt]) -> tuple[float, float, float, float]:
    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
    return min(xs), min(ys), max(xs), max(ys)


def inside(ring: list[Pt], margin: float = 0.0):
    def ok(x: float, y: float) -> bool:
        return pip(x, y, ring) and (margin <= 0 or not near_poly(x, y, ring, margin))
    return ok


def all_of(*preds):
    return lambda x, y: all(p(x, y) for p in preds)


def scat(rng: random.Random, ring: list[Pt], n: int, ok, mind: float) -> list[Pt]:
    return scatter(rng, n, box_pts(ring), ok, mind=mind)


# =============================================================================
# LIVELLO 1 · MONDO CENTRALE (2000 × 1250)
# =============================================================================
EDGES: dict[str, list[Pt]] = {}


def edge(name: str, pts: list[Pt], seed: int, rough: float = 0.07, levels: int = 2) -> None:
    EDGES[name] = rnd(jagged(pts, random.Random(seed), rough, levels, closed=False))


def chain(*names: str) -> list[Pt]:
    """Anello ottenuto concatenando spezzate condivise (`-nome` = percorsa al contrario)."""
    out: list[Pt] = []
    for n in names:
        pts = list(reversed(EDGES[n[1:]])) if n.startswith("-") else EDGES[n]
        if out and out[-1] == pts[0]:
            pts = pts[1:]
        elif out:
            raise SystemExit(f"chain: la spezzata {n} non continua da {out[-1]}")
        out += pts
    if out[0] == out[-1]:
        out.pop()
    return out


def build_world_areas() -> dict[str, list[Pt]]:
    # vertici in comune
    s1, s2 = (425, 306), (590, 296)                       # costa nord di Siltrosso
    sf = (628, 388)                                       # Siltrosso / Falmuth (alto)
    fs = (604, 482)                                       # Siltrosso / Falmuth (basso)
    i1, i2 = (378, 502), (560, 494)                       # Siltrosso / Ingrassia
    f3 = (842, 386)                                       # Falmuth / Dwargon (alto)
    f4 = (815, 545)                                       # Falmuth / Dwargon / Jura
    f5, f6 = (790, 606), (642, 600)                       # Falmuth / Blumund
    jb = (806, 718)                                       # Blumund / Jura (basso)
    de1, dj = (1150, 376), (1132, 522)                    # Dwargon / Impero / Jura
    je, jf = (1234, 668), (1212, 744)                     # Jura / Jistav / Drago Dimenticato
    ju_se, jk, ju_sw = (1172, 792), (1000, 806), (918, 812)   # Jura / Eurazania (jk: angolo ovest)
    ek, ef = (984, 858), (990, 1052)                      # Eurazania / Fulbrosia
    fe, jd = (1206, 1004), (1428, 952)                    # Drago Dimenticato: lato Eurazania, lato Jistav
    ej1, ej2 = (1500, 704), (1308, 640)                   # Jistav / Impero
    gf, fw, gt = (930, 1092), (810, 934), (778, 940)      # golfo fra Fulbrosia e Thalion
    ug1, ug2 = (774, 1094), (560, 1104)                   # Ulgracia / Thalion
    e1, e2 = (1196, 268), (1718, 690)                     # Impero sulla costa
    tb = (440, 956)                                       # Thalion sulla costa
    d1, d3 = (214, 590), (284, 950)                       # Dhamargania sulla costa
    l1, l2 = (300, 718), (302, 872)                       # Lubelius / Dhamargania

    edge("c_siltrosso", [s1, (505, 282), s2], 11, 0.1, 3)
    edge("c_north", [s2, (700, 272), (820, 292), (960, 258), (1090, 284), e1], 12, 0.09, 3)
    edge("c_empire", [e1, (1290, 246), (1400, 272), (1520, 244), (1650, 296), (1752, 372), (1796, 492), (1742, 592), e2],
         13, 0.09, 3)
    edge("c_south_east", [e2, (1660, 760), (1668, 860), (1600, 965), (1505, 1040), (1424, 1094), (1360, 1146),
                          (1240, 1164), (1102, 1152), (1000, 1136), gf], 14, 0.09, 3)
    edge("c_fulbrosia", [gf, (872, 1060), (826, 1000), fw], 53, 0.1, 3)
    edge("c_gulf_head", [fw, gt], 54)
    edge("c_gulf", [gt, (768, 1010), ug1], 55, 0.1, 3)
    edge("c_ulgracia", [ug1, (758, 1150), (690, 1186), (604, 1172), ug2], 56, 0.1, 3)
    edge("c_thalion", [ug2, (502, 1052), tb], 15, 0.1, 3)
    edge("c_south_west", [tb, (362, 932), d3], 16, 0.1, 3)
    edge("c_dhamargania", [d3, (212, 966), (142, 886), (116, 764), (152, 640), d1], 17, 0.09, 3)
    edge("c_north_west", [d1, (292, 528), (312, 430), (358, 356), s1], 18, 0.1, 3)

    edge("sf_top", [s2, sf], 21)
    edge("siltrosso_falmuth", [sf, (612, 434), fs], 22)
    edge("siltrosso_se", [fs, i2], 23)
    edge("siltrosso_ingrassia", [i2, (470, 512), i1], 24)
    edge("siltrosso_w", [i1, (388, 398), s1], 25)
    edge("falmuth_n", [sf, (720, 358), f3], 26)
    edge("falmuth_dwargon", [f3, (822, 466), f4], 27)
    edge("falmuth_jura", [f4, f5], 28)
    edge("falmuth_blumund", [f5, (716, 592), f6], 29)
    edge("falmuth_w", [f6, fs], 30)
    edge("blumund_jura", [f5, (808, 660), jb], 31)
    edge("blumund_sw", [jb, (722, 728), (648, 706), f6], 32)
    edge("dwargon_n", [f3, (950, 362), (1056, 352), de1], 33)
    edge("dwargon_empire", [de1, (1166, 450), dj], 34)
    edge("dwargon_jura", [f4, (920, 522), (1028, 534), dj], 35, 0.06)
    edge("empire_nw", [de1, (1172, 326), e1], 36)
    edge("empire_s1", [e2, (1600, 716), ej1], 37, 0.06)
    edge("empire_jistav", [ej1, (1410, 684), ej2], 57, 0.06)
    edge("empire_s2", [ej2, (1250, 556), (1182, 508), dj], 58, 0.06)
    edge("jura_e", [dj, (1216, 568), je], 38, 0.08, 3)
    edge("jura_jistav", [je, jf], 59)
    edge("jura_dragon", [jf, ju_se], 60)
    edge("jura_eurazania", [ju_se, (1088, 800), jk], 39)
    edge("jura_s", [jk, ju_sw], 61)
    edge("jura_sw", [ju_sw, (842, 784), jb], 40)
    edge("thalion_in", [tb, (472, 884), (584, 838), (684, 856), (744, 896), gt], 41, 0.06)
    edge("thalion_ulgracia", [ug2, (640, 1072), (712, 1084), ug1], 62)
    edge("eurazania_nw", [jk, ek], 63)
    edge("eurazania_fulbrosia", [ek, (966, 950), ef], 64)
    edge("eurazania_s", [ef, (1096, 1084), fe], 65)
    edge("eurazania_dragon", [fe, (1196, 900), ju_se], 66)
    edge("dragon_s", [fe, (1262, 1066), (1360, 1052), jd], 67)
    edge("dragon_jistav", [jf, (1302, 808), (1392, 858), jd], 68)
    edge("jistav_e", [jd, (1512, 938), (1566, 858), (1554, 766), ej1], 69)
    edge("jistav_n", [ej2, je], 70)
    edge("fulbrosia_s", [ef, gf], 71)
    edge("fulbrosia_n", [fw, (846, 880), (916, 856), ek], 72)
    edge("dham_ne", [d1, (284, 632), l1], 42)
    edge("dham_lubelius", [l1, (284, 796), l2], 43)
    edge("dham_se", [l2, d3], 44)

    rings = {
        "jura-forest": chain("dwargon_jura", "jura_e", "jura_jistav", "jura_dragon", "jura_eurazania", "jura_s",
                             "jura_sw", "-blumund_jura", "-falmuth_jura"),
        "dwargon": chain("dwargon_n", "dwargon_empire", "-dwargon_jura", "-falmuth_dwargon"),
        "eastern-empire": chain("c_empire", "empire_s1", "empire_jistav", "empire_s2", "-dwargon_empire", "empire_nw"),
        "blumund": chain("-falmuth_blumund", "blumund_jura", "blumund_sw"),
        "falmuth": chain("falmuth_n", "falmuth_dwargon", "falmuth_jura", "falmuth_blumund", "falmuth_w",
                         "-siltrosso_falmuth"),
        "siltrosso": chain("c_siltrosso", "sf_top", "siltrosso_falmuth", "siltrosso_se", "siltrosso_ingrassia",
                           "siltrosso_w"),
    }
    lands = chain("c_siltrosso", "c_north", "c_empire", "c_south_east", "c_fulbrosia", "c_gulf_head", "c_gulf",
                  "c_ulgracia", "c_thalion", "c_south_west", "c_dhamargania", "c_north_west")
    rings["ingrassia"] = rnd([*reversed(EDGES["siltrosso_ingrassia"])] + jagged(
        [i2, (592, 598), (546, 694), (438, 696), (350, 652), i1], random.Random(45), 0.07, 2, closed=False)[1:-1])
    rings["lubelius"] = rnd(EDGES["dham_lubelius"] + jagged(
        [l2, (398, 894), (472, 842), (478, 748), (392, 710), l1], random.Random(46), 0.07, 2, closed=False)[1:-1])
    rings["dhamargania"] = chain("c_dhamargania", "dham_ne", "dham_lubelius", "dham_se")
    rings["thalion"] = chain("c_thalion", "thalion_in", "c_gulf", "-thalion_ulgracia")
    rings["ulgracia"] = chain("c_ulgracia", "thalion_ulgracia")
    rings["fulbrosia"] = chain("fulbrosia_n", "eurazania_fulbrosia", "fulbrosia_s", "c_fulbrosia")
    rings["eurazania"] = chain("jura_eurazania", "eurazania_nw", "eurazania_fulbrosia", "eurazania_s", "eurazania_dragon")
    rings["forgotten-dragon"] = chain("-eurazania_dragon", "dragon_s", "-dragon_jistav", "jura_dragon")
    rings["jistav"] = chain("jura_jistav", "dragon_jistav", "jistav_e", "empire_jistav", "jistav_n")

    ice = rnd(jagged([(548, 128), (640, 66), (760, 84), (880, 46), (1010, 62), (1130, 40), (1260, 78), (1400, 70),
                      (1462, 132), (1370, 178), (1250, 164), (1140, 206), (1000, 184), (880, 208), (760, 182),
                      (650, 196)], random.Random(51), 0.11, 3))
    gold = rnd(jagged([(112, 1042), (196, 1016), (296, 1022), (378, 1040), (416, 1092), (396, 1158), (318, 1194),
                       (208, 1200), (122, 1176), (78, 1110)], random.Random(52), 0.08, 3))
    rings["ice-continent"] = ice
    rings["el-dorado"] = gold

    # (etichetta, centro riservato al pin)
    places = {
        "jura-forest": ((1012, 612), (1060, 740)), "dwargon": ((988, 424), (988, 490)),
        "eastern-empire": ((1470, 390), (1470, 500)), "blumund": ((718, 632), (722, 690)),
        "falmuth": ((722, 438), (722, 516)), "siltrosso": ((500, 372), (500, 438)),
        "ingrassia": ((464, 558), (464, 630)), "lubelius": ((390, 756), (388, 838)),
        "dhamargania": ((202, 694), (206, 753)), "thalion": ((650, 922), (656, 1010)),
        "eurazania": ((1086, 908), (1074, 832)), "fulbrosia": ((890, 990), (892, 915)),
        "jistav": ((1404, 780), (1430, 900)), "forgotten-dragon": ((1310, 912), (1300, 984)),
        "ulgracia": ((690, 1146), (612, 1108)),
        "ice-continent": ((980, 102), (980, 160)), "el-dorado": ((316, 1072), (262, 1142)),
    }
    for key, (lab, anc) in places.items():
        register("world", key, [rings[key]], lab, anc)
    return {"magic": lands, "ice": ice, "gold": gold}


WORLD_STYLE = {   # chiave: (riempimento, opacità, bordo)
    "jura-forest": ("#1f7a52", 0.92, HIGH), "dwargon": ("#5b6f7d", 0.9, "#cfe3ee"),
    "eastern-empire": ("#5a4a78", 0.86, "#c7b6ee"), "blumund": ("#5f8f4a", 0.9, "#d3eeb0"),
    "falmuth": ("#8a6a3c", 0.88, "#f0d595"), "siltrosso": ("#2d7584", 0.9, "#a6e6ee"),
    "ingrassia": ("#3e639a", 0.9, "#b8d2ff"), "lubelius": ("#9c8c55", 0.9, "#fbeaa8"),
    "dhamargania": ("#b48a48", 0.94, "#ffe0a0"), "thalion": ("#23705f", 0.9, HIGH),
    "eurazania": ("#93752c", 0.9, ACCENT), "fulbrosia": ("#5c7b9c", 0.9, "#d8ecff"),
    "jistav": ("#6d4560", 0.86, "#efbddd"), "forgotten-dragon": ("#6a4f88", 0.86, "#dcc6ff"),
    "ulgracia": ("#3f8a8f", 0.9, "#b6f0ee"),
}


def build_world() -> Svg:
    rng = random.Random(8101)
    W, H = LEVEL_SIZE["world"]
    svg = Svg(W, H, "That Time I Got Reincarnated as a Slime · Central World (schematic) / Mondo Centrale (schema)",
              CREDIT)
    common_symbols(svg)
    lands = build_world_areas()
    magic, ice, gold = lands["magic"], lands["ice"], lands["gold"]

    # etichette: si calcolano subito gli ingombri (le decorazioni li evitano), si disegnano alla fine
    top: list[str] = []
    tmp = Svg(W, H, "tmp")
    names = {
        "jura-forest": ("Foresta di Jura", "Great Forest of Jura", 28),
        "dwargon": ("Dwargon", "Armed Nation · Nazione armata", 25),
        "eastern-empire": ("Impero d’Oriente", "Eastern Empire", 30), "blumund": ("Blumund", None, 18),
        "falmuth": ("Falmuth", None, 23), "siltrosso": ("Siltrosso", None, 21),
        "ingrassia": ("Ingrassia", None, 23), "lubelius": ("Lubelius", None, 20),
        "dhamargania": ("Dhamargania", None, 17), "thalion": ("Thalion", "Sarion", 30),
        "eurazania": ("Eurazania", None, 23), "fulbrosia": ("Fulbrosia", None, 19),
        "jistav": ("Jistav", None, 19), "ulgracia": ("Ulgracia", None, 16),
        "forgotten-dragon": ("Drago Dimenticato", "Forgotten Dragon", 15),
        "ice-continent": ("Continente di Ghiaccio", "Ice Continent", 26), "el-dorado": ("El Dorado", None, 21),
    }
    for key, (it, en, size) in names.items():
        area_label(tmp, key, it, en, size, spacing=1 if key in ("forgotten-dragon", "dhamargania") else 2)
    top += tmp.parts
    keys = list(names)
    # testi extra (posizioni riservate)
    label_lines(tmp2 := Svg(W, H, "tmp"), "world", "canaat", 990, 318, "Monti Canaat", "Canaat Mountains", 17)
    label_lines(tmp2, "world", "magic-continent", 1236, 1114, "Continente Magico", "Magic Continent", 17, spacing=3,
                color=HIGH)
    top += tmp2.parts
    reserve("world", "north-sea", 750, 224, 330, 30)
    reserve("world", "kusha", 700, 826, 150, 60)
    reserve("world", "title", 262, 116, 420, 130)
    reserve("world", "compass", 1890, 128, 120, 150)
    disc = Svg(W, H, "tmp")
    disclaimer(disc, "world", 1090, 1200,
               "Schema indicativo AniMapVerse: contorni, distanze e proporzioni non sono canonici",
               "Indicative AniMapVerse schematic: outlines, distances and proportions are not canon")
    free = free_zone("world", keys, 30)

    # mare
    g = svg.gradient("sea", [(0, "#123a52"), (0.55, "#0d2536"), (1, "#08131e")], "radial", 'cx="50%" cy="52%" r="75%"')
    svg.add(f'<rect width="{W}" height="{H}" fill="{g}"/>')
    all_land = [magic, ice, gold]
    waves(svg, rng, 260, lambda x, y: free(x, y) and not any(pip(x, y, p) or near_poly(x, y, p, 34) for p in all_land))

    # terre: alone d'acqua bassa, costa luminosa
    for ring, fill in ((magic, LAND), (ice, "#a9cbdc"), (gold, "#8d6d2c")):
        d = poly(ring)
        svg.add(f'<path d="{d}" fill="none" stroke="{PRIMARY}" stroke-width="30" opacity="0.16" stroke-linejoin="round"/>',
                f'<path d="{d}" fill="none" stroke="{HIGH}" stroke-width="13" opacity="0.3" stroke-linejoin="round"/>',
                f'<path d="{d}" fill="{fill}" stroke="#d8f3ea" stroke-width="2.4" stroke-linejoin="round"/>')

    # aree
    for key, (fill, op, edge_c) in WORLD_STYLE.items():
        svg.add(f'<path d="{poly(ring_of(key))}" fill="{fill}" fill-opacity="{op}" stroke="{edge_c}" stroke-width="2.2" '
                f'stroke-linejoin="round"/>')

    areas_rings = [ring_of(k) for k in WORLD_STYLE]

    def unnamed(x: float, y: float) -> bool:
        return (pip(x, y, magic) and not near_poly(x, y, magic, 14)
                and not any(pip(x, y, r) or near_poly(x, y, r, 12) for r in areas_rings))

    # terre senza nome: boschetti e colline leggere
    svg.add(wood(svg, scatter(rng, 300, (110, 240, 1800, 1180), all_of(unnamed, free), mind=24), rng, r=6,
                 fill="#2c6150", dark="#16372e", light="#498b72", stroke="#10261f", kind="round"))
    hills(svg, "world", "mtg", scatter(rng, 46, (130, 250, 1790, 1160), all_of(unnamed, free), mind=55), rng, (0.3, 0.55))

    # Monti Canaat: dentro e sopra Dwargon
    dw = ring_of("dwargon")
    band = [(x, y) for x, y in scatter(rng, 300, (835, 300, 1150, 545),
                                       all_of(lambda x, y: pip(x, y, dw) or (300 < y < 372 and 850 < x < 1140), free),
                                       mind=34)]
    hills(svg, "world", "mt", band, rng, (0.5, 0.95))

    # Jura: foresta fitta
    ju = ring_of("jura-forest")
    svg.add(wood(svg, scat(rng, ju, 520, all_of(inside(ju, 9), free), 14), rng, r=8, fill="#2f9463", dark="#0f3f2c",
                 light="#7fd4a6", stroke="#0d2d20", kind="round"))
    svg.add(wood(svg, scat(rng, ju, 90, all_of(inside(ju, 12), free), 22), rng, r=6, fill="#1d6b4d", dark="#0b3526",
                 light="#4fae7c", stroke="#0a261b", kind="pine"))

    # Blumund, Falmuth, Siltrosso, Ingrassia: campi, borghi, porto
    for key, n in (("blumund", 7), ("falmuth", 20), ("siltrosso", 9), ("ingrassia", 24), ("lubelius", 7)):
        ring = ring_of(key)
        hills(svg, "world", "hut", scat(rng, ring, n, all_of(inside(ring, 13), free), 25), rng, (0.7, 0.95))
    fields = ['<g stroke="#fbe7a0" stroke-width="1.3" opacity="0.55" fill="none">']
    for key, n in (("lubelius", 22), ("blumund", 7), ("falmuth", 8)):
        ring = ring_of(key)
        for x, y in scat(rng, ring, n, all_of(inside(ring, 16), free), 26):
            fields.append(f'<path d="M{f(x - 10)},{f(y - 4)} h20 M{f(x - 10)},{f(y + 1)} h20 M{f(x - 10)},{f(y + 6)} h20"/>')
    fields.append("</g>")
    svg.add(fields)
    # porto di Siltrosso (Mare del Nord)
    for x, y in ((468, 272), (556, 270)):
        svg.add(f'<path d="M{x - 15},{y} L{x + 15},{y} L{x + 9},{y + 9} L{x - 9},{y + 9} Z" fill="#7a4f2a" stroke="{INK}" '
                f'stroke-width="1.2"/><path d="M{x},{y} V{y - 22} L{x + 14},{y - 6} Z" fill="#f4ecd8" stroke="{INK}" '
                f'stroke-width="1.2" stroke-linejoin="round"/>')

    # Dhamargania: dune e torre nella sabbia
    dh = ring_of("dhamargania")
    dunes = ['<g fill="none" stroke="#f6d796" stroke-width="2.2" stroke-linecap="round" opacity="0.75">']
    for x, y in scat(rng, dh, 60, all_of(inside(dh, 16), free), 27):
        dunes.append(f'<path d="M{f(x - 13)},{f(y + 3)} Q{f(x)},{f(y - 9)} {f(x + 13)},{f(y + 3)}"/>')
    dunes.append("</g>")
    svg.add(dunes)
    svg.add(dots(rng, box_pts(dh), 160, "#fff0c4", (0.8, 1.6), inside(dh, 6), (0.2, 0.55)))
    svg.add(f'<path d="M188,905 L194,858 L190,856 L200,838 L210,856 L206,858 L212,905 Z" fill="#6d5334" stroke="{INK}" '
            f'stroke-width="1.4" stroke-linejoin="round"/><path d="M168,908 Q200,888 234,908" fill="#c9a260" stroke="#8a6a38"/>')

    # Lubelius: santuario
    svg.add(f'<g fill="#f6efd8" stroke="#4a3f22" stroke-width="1.4" stroke-linejoin="round">'
            f'<path d="M324,860 V842 L336,832 L348,842 V860 Z"/><path d="M332,832 V814 L336,804 L340,814 V832 Z"/>'
            f'</g><path d="M336,804 v-10 M331,799 h10" stroke="{ACCENT}" stroke-width="2.2"/>')

    # Thalion: l'albero sacro della capitale
    th = ring_of("thalion")
    svg.add(wood(svg, scat(rng, th, 130, all_of(inside(th, 12), free,
                                                lambda x, y: math.hypot(x - 555, y - 960) > 60), 22), rng, r=7,
                 fill="#2f8f77", dark="#103f36", light="#9be6cf", stroke="#0c2a24", kind="round"))
    svg.add('<g stroke="#0c2a24" stroke-width="1.6" stroke-linejoin="round">'
            '<path d="M541,1004 Q553,980 549,950 L563,950 Q559,980 571,1004 Z" fill="#8a6640"/>'
            '<circle cx="528" cy="945" r="25" fill="#56b894"/><circle cx="584" cy="945" r="25" fill="#56b894"/>'
            '<circle cx="556" cy="920" r="33" fill="#6fd0a8"/><circle cx="556" cy="948" r="24" fill="#56b894"/></g>')
    for x, y in ((544, 912), (572, 930), (522, 946), (590, 952), (556, 942)):
        svg.add(use("spark", x, y, 0.7))

    # Eurazania: frutteti
    eu = ring_of("eurazania")
    orchard = scat(rng, eu, 80, all_of(inside(eu, 14), free), 23)
    svg.add(wood(svg, orchard, rng, r=6, fill="#c59a35", dark="#5b4514", light="#ffe089", stroke="#3a2b0c",
                 kind="round"))

    # Fulbrosia: alte montagne innevate
    fu = ring_of("fulbrosia")
    hills(svg, "world", "mts", scat(rng, fu, 40, all_of(inside(fu, 14), free), 30), rng, (0.45, 0.85))
    # Drago Dimenticato: tempio
    svg.add('<g fill="#e8dcff" stroke="#2a1c40" stroke-width="1.3" stroke-linejoin="round">'
            '<path d="M1222,978 L1245,960 L1268,978 Z"/><rect x="1226" y="978" width="6" height="16"/>'
            '<rect x="1242" y="978" width="6" height="16"/><rect x="1258" y="978" width="6" height="16"/>'
            '<rect x="1220" y="994" width="50" height="5"/></g>')
    # Jistav: terre coltivate e una residenza
    ji = ring_of("jistav")
    rows = ['<g stroke="#f0bfe0" stroke-width="1.4" opacity="0.5">']
    for x, y in scat(rng, ji, 16, all_of(inside(ji, 16), free), 28):
        rows.append(f'<path d="M{f(x - 11)},{f(y + 4)} l14,-10 M{f(x - 3)},{f(y + 6)} l14,-10"/>')
    rows.append("</g>")
    svg.add(rows)

    # Impero d'Oriente: capitale, ingranaggi, aeronavi
    em = ring_of("eastern-empire")
    hills(svg, "world", "hut", scat(rng, em, 26, all_of(inside(em, 20), free), 34), rng, (0.75, 1.0))
    hills(svg, "world", "mt", scat(rng, em, 22, all_of(inside(em, 30), free, lambda x, y: y < 360 or x > 1620 or y > 600), 46),
          rng, (0.4, 0.75))
    symbol(svg, "airship", f'<ellipse rx="34" ry="13" fill="#c9bde8" stroke="{INK}" stroke-width="1.5"/>'
                           f'<path d="M-30,0 H30" stroke="#6a5a92" stroke-width="1.2" fill="none"/>'
                           f'<path d="M-32,-2 l-12,-9 v20 Z" fill="#9b8ac8" stroke="{INK}" stroke-width="1.2"/>'
                           f'<rect x="-10" y="13" width="20" height="8" rx="3" fill="#574a7c" stroke="{INK}" stroke-width="1.2"/>')
    svg.add(use("airship", 1290, 318), use("airship", 1628, 460, 0.8))
    svg.add('<g fill="#d6c9fb" stroke="#241a3c" stroke-width="1.4" stroke-linejoin="round">'
            '<path d="M1568,590 V556 L1578,544 L1588,556 V590 Z"/><path d="M1588,590 V536 L1600,516 L1612,536 V590 Z"/>'
            '<path d="M1612,590 V562 L1622,550 L1632,562 V590 Z"/></g>')

    # Dwargon: ingresso orientale, rivolto al confine dell'Impero
    svg.add(f'<path d="M1122,462 V436 Q1138,418 1154,436 V462 Z" fill="#cfe0ea" stroke="{INK}" stroke-width="1.8"/>'
            f'<path d="M1130,462 V442 Q1138,432 1146,442 V462 Z" fill="#33261a"/>'
            f'<circle cx="1138" cy="426" r="3.4" fill="{ACCENT}"/>')

    # Ghiaccio: ghiacciai, monti e palazzo
    hills(svg, "world", "mts", scat(rng, ice, 46, all_of(inside(ice, 16), free,
                                                lambda x, y: math.hypot(x - 760, y - 130) > 55), 42), rng, (0.4, 0.9))
    svg.add(f'<g fill="#eefaff" stroke="#3a6a86" stroke-width="1.5" stroke-linejoin="round">'
            f'<path d="M728,152 V122 L738,104 L748,122 V152 Z"/><path d="M748,152 V108 L760,82 L772,108 V152 Z"/>'
            f'<path d="M772,152 V122 L782,104 L792,122 V152 Z"/></g>')
    svg.add(dots(rng, box_pts(ice), 130, "#ffffff", (0.8, 2.0), inside(ice, 8), (0.4, 0.9)))

    # El Dorado: vulcano centrale e città a cerchio magico
    svg.add(f'<g transform="translate(172 1108) scale(0.78) translate(-1822 -1002)">',
            f'<g fill="none" stroke="#ffe39a" stroke-width="1.8" opacity="0.75"><ellipse cx="1822" cy="1002" rx="80" ry="58"/>'
            f'<ellipse cx="1822" cy="1002" rx="66" ry="47" stroke-dasharray="5 6"/>'
            f'<path d="M1822,944 L1872,1030 H1772 Z M1822,1060 L1772,974 H1872 Z" stroke-width="1.1"/></g>')
    svg.add(f'<path d="M1784,1024 L1810,972 L1834,972 L1862,1024 Z" fill="#6b3f2a" stroke="{INK}" stroke-width="1.6" '
            f'stroke-linejoin="round"/><path d="M1810,972 L1816,986 L1822,978 L1829,990 L1834,972 Z" fill="#ff8a3d"/>'
            f'<path d="M1820,968 q-10,-12 2,-20 q-4,12 10,16 q-2,6 -12,4 Z" fill="#ffb04d" opacity="0.9"/></g>')
    gold_free = all_of(inside(gold, 14), free, lambda x, y: ((x - 172) / 70) ** 2 + ((y - 1108) / 52) ** 2 > 1)
    svg.add(wood(svg, scat(rng, gold, 50, gold_free, 17), rng, r=5, fill="#d9ab3f", dark="#6b4a12", light="#ffe9a6",
                 stroke="#4a330c", kind="round"))

    # Monti Kusha: la catena tra Jura e Thalion
    kusha = [(636, 756), (664, 764), (694, 772), (724, 784), (756, 796), (788, 808), (820, 822), (852, 834), (884, 842),
             (916, 844), (948, 842), (976, 838), (676, 790), (708, 802), (742, 814), (774, 828), (806, 842), (834, 858),
             (790, 866), (806, 886), (790, 908)]
    # catena disegnata per intero: il nome corre sul suo fianco sud-ovest
    for x, y in sorted(kusha, key=lambda p: p[1]):
        svg.add(use("mt", x, y, rng.uniform(0.6, 0.85)))

    sparks(svg, rng, 90, lambda x, y: free(x, y) and not pip(x, y, magic), 0.6)

    vignette(svg)
    svg.add(curved_text(svg, "kushaPath", [(588, 806), (668, 824), (730, 852), (768, 894), (784, 940)],
                        "Monti Kusha · Kusha Mountains", size=13, fill=LIGHT, family=DISPLAY, spacing=0, halo=INK))
    svg.add(text(750, 229, "MARE DEL NORD · North Sea", size=17, fill="#bfe4f5", family=DISPLAY, italic=True,
                 spacing=2, halo="#0d2536", halo_w=4))
    svg.add(top)
    frame(svg)
    svg.add(title_plaque(262, 116, 390, 112, "Mondo Centrale", "Central World · mappa schematica"))
    svg.add(compass(1890, 136, 44, ACCENT, DEEP, PRIMARY))
    svg.add(disc.parts)
    return svg


# =============================================================================
# LIVELLO 2 · GRANDE FORESTA DI JURA (1600 × 1200)
# =============================================================================
def build_jura_areas() -> dict[str, list[Pt]]:
    def blob(ctrl: list[Pt], seed: int) -> list[Pt]:
        return rnd(jagged(ctrl, random.Random(seed), 0.08, 2))

    rings = {
        "rimuru-city": [(696, 520), (964, 520), (964, 800), (696, 800)],
        "sealed-cave": blob([(470, 372), (568, 338), (660, 368), (690, 460), (652, 548), (548, 566), (458, 530),
                             (432, 446)], 61),
        "lizardmen-domain": blob([(1070, 356), (1220, 318), (1372, 282), (1504, 362), (1526, 520), (1466, 676),
                                  (1328, 748), (1164, 724), (1040, 640), (1022, 488)], 62),
        "ogre-village": blob([(1060, 860), (1180, 824), (1304, 862), (1330, 966), (1262, 1046), (1132, 1056),
                              (1048, 976)], 63),
        "tengu-mountains": blob([(132, 736), (262, 704), (382, 792), (498, 892), (606, 990), (640, 1088), (552, 1130),
                                 (430, 1062), (304, 996), (182, 902), (104, 814)], 64),
    }
    places = {
        "rimuru-city": ((830, 557), (830, 706)), "sealed-cave": ((560, 408), (572, 486)),
        "lizardmen-domain": ((1216, 392), (1246, 690)), "ogre-village": ((1184, 886), (1188, 974)),
        "tengu-mountains": ((336, 848), (356, 940)),
    }
    for key, (lab, anc) in places.items():
        register("jura", key, [rings[key]], lab, anc)
    return rings


def build_jura() -> Svg:
    rng = random.Random(8102)
    W, H = LEVEL_SIZE["jura"]
    svg = Svg(W, H, "That Time I Got Reincarnated as a Slime · Great Forest of Jura (schematic) / "
                    "Grande Foresta di Jura (schema)", CREDIT)
    common_symbols(svg)
    rings = build_jura_areas()
    keys = list(rings)

    labels = Svg(W, H, "tmp")
    area_label(labels, "rimuru-city", "Città di Rimuru", "City of Rimuru", 22)
    area_label(labels, "sealed-cave", "Grotta del Sigillo", "Sealed Cave", 17, spacing=1)
    area_label(labels, "lizardmen-domain", "Lizardmen", "Marshes and caverns · paludi e caverne", 21)
    area_label(labels, "ogre-village", "Villaggio ogre", "Former ogre village", 19)
    area_label(labels, "tengu-mountains", "Monti Kusha", "Tengu village · Villaggio tengu", 21)
    label_lines(labels, "jura", "canaat", 420, 132, "Monti Canaat", "Canaat Mountains", 30, spacing=5)
    label_lines(labels, "jura", "lake", 1232, 552, "Lago", "Lake", 19, color="#e2f7ff")
    label_lines(labels, "jura", "to-dwargon", 918, 62, "↑ Dwargon", None, 20, color=ACCENT)
    label_lines(labels, "jura", "to-blumund", 136, 572, "← Blumund", None, 20, color=ACCENT)
    label_lines(labels, "jura", "to-eurazania", 964, 1110, "Eurazania ↓", None, 20, color=ACCENT)
    label_lines(labels, "jura", "to-thalion", 134, 1094, "← Thalion", "Sarion", 20, color=ACCENT)
    reserve("jura", "title", 1370, 100, 390, 110)
    reserve("jura", "compass", 1500, 900, 120, 150)
    disc = Svg(W, H, "tmp")
    disclaimer(disc, "jura", 800, 1152,
               "Schema indicativo AniMapVerse: posizioni, distanze e forme non sono canoniche",
               "Indicative AniMapVerse schematic: positions, distances and shapes are not canon")
    free = free_zone("jura", keys, 34)

    g = svg.gradient("fl", [(0, "#1e5742"), (0.65, "#123a30"), (1, "#0a211e")], "radial", 'cx="50%" cy="52%" r="72%"')
    svg.add(f'<rect width="{W}" height="{H}" fill="{g}"/>')
    # radure e chiazze di sottobosco
    glade = ['<g>']
    for x, y in scatter(rng, 46, (60, 220, W - 60, H - 60), mind=150):
        glade.append(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rng.uniform(60, 130))}" ry="{f(rng.uniform(34, 70))}" '
                     f'fill="{rng.choice(("#2b6b4e", "#0d3028", "#3a7a55"))}" opacity="0.35"/>')
    glade.append("</g>")
    svg.add(glade)

    # strade (dalla città)
    roads = {
        "north": [(830, 560), (824, 440), (790, 330), (806, 220), (798, 110), (806, 0)],
        "west": [(720, 668), (600, 652), (460, 636), (330, 660), (190, 636), (0, 646)],
        "south": [(830, 780), (852, 880), (822, 980), (850, 1080), (834, 1200)],
        "south-west": [(724, 760), (636, 818), (534, 856), (440, 900), (360, 948), (282, 1008), (170, 1040), (0, 1160)],
        "cave": [(724, 600), (680, 550), (620, 524)],
    }
    road_pts: list[Pt] = []
    for pts in roads.values():
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            road_pts += [(ax + (bx - ax) * t / 8, ay + (by - ay) * t / 8) for t in range(9)]

    # lago, paludi, fiume dai monti
    lake = rnd(jagged([(1094, 536), (1150, 482), (1260, 468), (1360, 510), (1372, 580), (1300, 626), (1180, 634),
                       (1108, 598)], random.Random(65), 0.09, 3))
    liz = rings["lizardmen-domain"]
    stream = [(1180, 196), (1150, 262), (1196, 330), (1150, 420), (1190, 478)]

    def clear(x: float, y: float) -> bool:
        if not free(x, y):
            return False
        if any((x - px) ** 2 + (y - py) ** 2 < 22 ** 2 for px, py in road_pts):
            return False
        if any((x - px) ** 2 + (y - py) ** 2 < 24 ** 2 for px, py in stream):
            return False
        return not (pip(x, y, lake) or near_poly(x, y, lake, 16))

    forest_ok = all_of(clear, lambda x, y: y > 232, lambda x, y: not any(
        pip(x, y, rings[k]) for k in ("rimuru-city", "lizardmen-domain", "ogre-village", "tengu-mountains")),
        lambda x, y: math.hypot((x - 560) / 1.2, y - 452) > 92)
    back = scatter(rng, 1150, (30, 225, W - 30, H - 30), forest_ok, mind=21)
    svg.add(wood(svg, back, rng, r=10, fill="#27734f", dark="#0d372a", light="#5fbd8c", stroke="#0a261d", kind="round"))
    pines = scatter(rng, 280, (30, 235, W - 30, H - 30), forest_ok, mind=34)
    svg.add(wood(svg, pines, rng, r=8, fill="#1d5c47", dark="#0a2e23", light="#3f8f6c", stroke="#081e17", kind="pine"))

    # dominio degli Lizardmen: paludi
    svg.add(f'<path d="{poly(liz)}" fill="#2d6a66" fill-opacity="0.72" stroke="{HIGH}" stroke-width="2.4" '
            f'stroke-dasharray="10 7" stroke-linejoin="round"/>')
    pools = ['<g fill="#3f93a3" opacity="0.75">']
    for x, y in scat(rng, liz, 44, all_of(inside(liz, 20), clear, lambda x, y: y > 440), 42):
        pools.append(f'<ellipse cx="{f(x)}" cy="{f(y)}" rx="{f(rng.uniform(12, 30))}" ry="{f(rng.uniform(5, 10))}"/>')
    pools.append("</g>")
    svg.add(pools)
    symbol(svg, "reed", '<path d="M0,0 V-14 M-5,0 L-7,-11 M5,0 L8,-12" fill="none" stroke="#b7e08a" stroke-width="1.6" '
                        'stroke-linecap="round"/><ellipse cx="0" cy="-15" rx="1.8" ry="4" fill="#8a6a3a"/>')
    hills(svg, "jura", "reed", scat(rng, liz, 95, all_of(inside(liz, 12), clear, lambda x, y: y > 450), 22), rng, (0.7, 1.1))
    # il monte sopra le caverne sotterranee
    for x, y, k in ((1412, 452, 2.0), (1474, 478, 1.4), (1388, 492, 1.3), (1446, 508, 1.5)):
        svg.add(use("mt", x, y, k))
    svg.add('<path d="M1400,520 Q1416,490 1432,520 Z" fill="#07130f" stroke="#a6dccb" stroke-width="2"/>'
            '<path d="M1416,522 C1400,546 1440,556 1470,548 C1500,560 1478,600 1448,592 C1420,590 1404,606 1414,626" '
            'fill="none" stroke="#f2c14e" stroke-width="3" stroke-dasharray="3 8" stroke-linecap="round" opacity="0.9"/>')
    for x, y in ((1470, 548), (1448, 592), (1414, 628)):
        svg.add(f'<ellipse cx="{x}" cy="{y}" rx="13" ry="9" fill="#07130f" stroke="{ACCENT}" stroke-width="1.6"/>')

    # lago e corso d'acqua
    d = smooth(stream, closed=False)
    svg.add(f'<path d="{d}" fill="none" stroke="#79d3ee" stroke-width="7" stroke-linecap="round" opacity="0.9"/>')
    svg.add(f'<path d="{poly(lake)}" fill="none" stroke="#9fe3d3" stroke-width="10" opacity="0.45" stroke-linejoin="round"/>')
    lg = svg.gradient("lake", [(0, "#4fc1e6"), (1, "#1f6f99")])
    svg.add(f'<path d="{poly(lake)}" fill="{lg}" stroke="#d8f6ff" stroke-width="2" stroke-linejoin="round"/>')
    rip = ['<g fill="none" stroke="#d8f6ff" stroke-width="1.6" stroke-linecap="round" opacity="0.6">']
    for x, y in scat(rng, lake, 18, all_of(inside(lake, 20), free), 34):
        rip.append(f'<path d="M{f(x - 11)},{f(y)} q6,-5 11,0 q6,5 11,0"/>')
    rip.append("</g>")
    svg.add(rip)

    # Monti Canaat (bordo nord), con il passo della strada
    canaat_ok = all_of(free, lambda x, y: abs(x - 802) > 40 and abs(x - 1180) > 14,
                       lambda x, y: y < 186 + 26 * math.sin(x / 130))
    hills(svg, "jura", "mtg", scatter(rng, 260, (0, 170, W, 232), all_of(free, lambda x, y: abs(x - 802) > 40), mind=44), rng,
          (0.7, 1.15))
    hills(svg, "jura", "mt", scatter(rng, 300, (0, 70, W, 200), canaat_ok, mind=46), rng, (1.0, 1.75))

    # grotta del sigillo: collina con l'ingresso e i cristalli
    cave = rings["sealed-cave"]
    svg.add(f'<path d="{poly(cave)}" fill="#24455a" fill-opacity="0.8" stroke="{PRIMARY}" stroke-width="2.4" '
            f'stroke-linejoin="round"/>')
    for x, y, k in ((492, 528, 1.5), (646, 486, 1.4), (620, 538, 1.1)):
        svg.add(use("mt", x, y, k))
    gl = svg.gradient("glow", [(0, "#a8ecff", 0.95), (1, PRIMARY, 0)], "radial", 'cx="50%" cy="50%" r="50%"')
    svg.add(f'<ellipse cx="524" cy="488" rx="52" ry="40" fill="{gl}"/>'
            f'<path d="M500,504 V488 Q522,456 544,488 V504 Z" fill="#06141d" stroke="#bff0ff" stroke-width="2.4"/>')
    symbol(svg, "gem", '<path d="M0,-12 L6,0 L0,6 L-6,0 Z" fill="#9fe8ff" stroke="#1c5f80" stroke-width="1.2"/>')
    for x, y, k in ((492, 506, 0.9), (553, 506, 1.1), (566, 520, 0.7), (478, 466, 0.8), (652, 434, 0.9), (606, 534, 0.8)):
        svg.add(use("gem", x, y, k))

    # città di Rimuru: quadrata, quattro quartieri attorno alla piazza
    svg.add(f'<rect x="696" y="520" width="268" height="280" rx="6" fill="#d9c995" fill-opacity="0.28" stroke="{ACCENT}" '
            f'stroke-width="3"/>')
    svg.add('<path d="M830,580 V800 M696,668 H964" stroke="#f1dc9c" stroke-width="12" fill="none"/>')
    huts = []
    for gx in range(716, 960, 24):
        for gy in range(596, 796, 22):
            if abs(gx - 830) < 20 or abs(gy - 668) < 16 or not free(gx, gy) or not free(gx, gy - 14):
                continue
            huts.append((gx + rng.uniform(-2, 2), gy + rng.uniform(-2, 2)))
    hills(svg, "jura", "hut", huts, rng, (0.8, 0.95))
    svg.add(f'<circle cx="830" cy="668" r="20" fill="#e8d9a8" stroke="#6b552c" stroke-width="2"/>'
            f'<circle cx="830" cy="668" r="8" fill="{PRIMARY}" stroke="#e8f8ff" stroke-width="2"/>')

    # antico villaggio degli ogre: rovine
    og = rings["ogre-village"]
    svg.add(f'<path d="{poly(og)}" fill="#5c4436" fill-opacity="0.82" stroke="#e7b28a" stroke-width="2.4" '
            f'stroke-dasharray="10 7" stroke-linejoin="round"/>')
    svg.add(dots(rng, box_pts(og), 130, "#1c110c", (1.2, 3.0), inside(og, 8), (0.25, 0.6)))
    symbol(svg, "ruin", '<path d="M-13,0 V-12 L-7,-8 L-3,-15 V0 Z M5,0 V-9 L11,-6 V0 Z" fill="#b29a85" stroke="#241710" '
                        'stroke-width="1.2" stroke-linejoin="round"/><path d="M-3,-2 L12,-14" stroke="#3a2418" stroke-width="3"/>')
    hills(svg, "jura", "ruin", scat(rng, og, 22, all_of(inside(og, 20), free), 38), rng, (0.9, 1.35))

    # monti Kusha e villaggio tengu
    tg = rings["tengu-mountains"]
    svg.add(f'<path d="{poly(tg)}" fill="#3c5666" fill-opacity="0.78" stroke="#cfe3ee" stroke-width="2.4" '
            f'stroke-dasharray="10 7" stroke-linejoin="round"/>')
    # strade
    for pts in roads.values():
        d = smooth(pts, closed=False)
        svg.add(f'<path d="{d}" fill="none" stroke="#4a3d22" stroke-width="13" stroke-linecap="round" opacity="0.85"/>',
                f'<path d="{d}" fill="none" stroke="#f1dc9c" stroke-width="7" stroke-linecap="round"/>')

    sw_road = roads["south-west"]
    sw_pts = [(ax + (bx - ax) * t / 8, ay + (by - ay) * t / 8)
              for (ax, ay), (bx, by) in zip(sw_road, sw_road[1:]) for t in range(9)]
    village = (466, 976)
    hills(svg, "jura", "mt", scat(rng, tg, 60, all_of(
        inside(tg, 8), free, lambda x, y: math.hypot(x - village[0], y - village[1]) > 66,
        lambda x, y: all(math.hypot(x - px, y - 22 - py) > 30 for px, py in sw_pts)), 42), rng, (0.75, 1.4))
    symbol(svg, "shrine", '<rect x="-14" y="-16" width="28" height="16" fill="#efe2c4" stroke="#241a10" stroke-width="1.2"/>'
                          '<path d="M-22,-15 Q-10,-20 0,-34 Q10,-20 22,-15 Z" fill="#8a2f3a" stroke="#241a10" '
                          'stroke-width="1.2" stroke-linejoin="round"/><rect x="-4" y="-10" width="8" height="10" fill="#3a2418"/>')
    for x, y, k in ((452, 968, 1.25), (500, 996, 0.9), (438, 1010, 0.9)):
        svg.add(use("shrine", x, y, k))
    svg.add(f'<path d="M474,1038 V1012 M506,1038 V1012 M468,1014 Q490,1006 512,1014 M472,1022 H508" fill="none" '
            f'stroke="#e0584f" stroke-width="4" stroke-linecap="round"/>')

    sparks(svg, rng, 80, clear, 0.7)
    vignette(svg)
    svg.add(labels.parts)
    frame(svg)
    svg.add(title_plaque(1370, 100, 370, 100, "Foresta di Jura", "Great Forest of Jura · mappa schematica"))
    svg.add(compass(1500, 912, 44, ACCENT, DEEP, PRIMARY))
    svg.add(disc.parts)
    return svg


# =============================================================================
# LIVELLO 3 · CITTÀ DI RIMURU (1800 × 1350)
# =============================================================================
CITY = (350, 110, 1450, 1210)       # quadrato della città
CX, CY = 900, 660                   # piazza centrale


def build_rimuru_areas() -> dict[str, list[Pt]]:
    nw = [(372, 132), (728, 132), (728, 388), (852, 388), (852, 492), (816, 492), (732, 576), (732, 612), (372, 612)]
    ne = [(2 * CX - x, y) for x, y in nw]
    sw = [(372, 708), (732, 708), (732, 744), (816, 828), (852, 828), (852, 1188), (372, 1188)]
    se = [(2 * CX - x, y) for x, y in sw]
    rings = {
        "government-hall": [(748, 128), (1052, 128), (1052, 372), (748, 372)],
        "central-plaza": [(826, 506), (974, 506), (1054, 586), (1054, 734), (974, 814), (826, 814), (746, 734),
                          (746, 586)],
        "residential-district": nw, "guest-district": ne, "industrial-district": sw, "leisure-district": se,
    }
    places = {
        "government-hall": ((900, 162), (900, 340)), "central-plaza": ((900, 550), (900, 746)),
        "residential-district": ((548, 192), (550, 380)), "guest-district": ((1252, 192), (1250, 380)),
        "industrial-district": ((556, 764), (556, 950)), "leisure-district": ((1248, 764), (1362, 920)),
    }
    for key, (lab, anc) in places.items():
        register("rimuru", key, [rings[key]], lab, anc)
    return rings


def government_hall(svg: Svg) -> None:
    """Palazzo bianco a colonne, con frontone e cupola."""
    out = ['<g fill="#f3f1ea" stroke="#33404a" stroke-width="1.6" stroke-linejoin="round">',
           '<rect x="778" y="232" width="84" height="56"/><rect x="938" y="232" width="84" height="56"/>',
           '<rect x="850" y="224" width="100" height="68"/>',
           '<path d="M842,226 L900,196 L958,226 Z"/><path d="M876,209 a24,19 0 0,1 48,0 Z" fill="#bfe6f5"/>',
           f'<path d="M900,190 v-10" fill="none"/><circle cx="900" cy="180" r="4" fill="{ACCENT}"/>',
           '<rect x="772" y="288" width="256" height="8" fill="#d9d5c8"/></g>']
    wins = ['<g fill="#3e6a86">']
    for x in list(range(788, 846, 15)) + list(range(948, 1010, 15)):
        wins.append(f'<rect x="{x}" y="244" width="7" height="12"/><rect x="{x}" y="266" width="7" height="12"/>')
    wins.append("</g>")
    cols = ['<g stroke="#8b99a3" stroke-width="4">'] + [f'<path d="M{x},232 V286" fill="none"/>' for x in range(860, 945, 16)]
    cols.append("</g>")
    svg.add('<g transform="translate(0 16)">', out, wins, cols, '</g>')


def labyrinth(svg: Svg, x0: float, y0: float, cols: int, rows: int, s: float) -> None:
    """Labirinto (pianta) generato in modo deterministico, disegnato come spaccato sotto l'arena."""
    rng = random.Random(8104)
    right = [[True] * cols for _ in range(rows)]
    down = [[True] * cols for _ in range(rows)]
    seen = {(0, 0)}
    stack = [(0, 0)]
    while stack:
        c, r = stack[-1]
        nb = [(c + dc, r + dr) for dc, dr in ((1, 0), (-1, 0), (0, 1), (0, -1))
              if 0 <= c + dc < cols and 0 <= r + dr < rows and (c + dc, r + dr) not in seen]
        if not nb:
            stack.pop()
            continue
        nc, nr = rng.choice(nb)
        if nr == r:
            right[r][min(c, nc)] = False
        else:
            down[min(r, nr)][c] = False
        seen.add((nc, nr))
        stack.append((nc, nr))
    d = [f"M{f(x0)},{f(y0)} h{f(cols * s)} v{f(rows * s)} h{f(-cols * s)} Z"]
    for r in range(rows):
        for c in range(cols):
            if right[r][c] and c < cols - 1:
                d.append(f"M{f(x0 + (c + 1) * s)},{f(y0 + r * s)} v{f(s)}")
            if down[r][c] and r < rows - 1:
                d.append(f"M{f(x0 + c * s)},{f(y0 + (r + 1) * s)} h{f(s)}")
    svg.add(f'<rect x="{f(x0 - 8)}" y="{f(y0 - 8)}" width="{f(cols * s + 16)}" height="{f(rows * s + 16)}" rx="8" '
            f'fill="#0b1420" stroke="{ACCENT}" stroke-width="2" stroke-dasharray="8 6"/>',
            f'<path d="{" ".join(d)}" fill="none" stroke="{HIGH}" stroke-width="3" stroke-linecap="round"/>')


def build_rimuru() -> Svg:
    rng = random.Random(8103)
    W, H = LEVEL_SIZE["rimuru"]
    svg = Svg(W, H, "That Time I Got Reincarnated as a Slime · City of Rimuru (schematic) / Città di Rimuru (schema)", CREDIT)
    common_symbols(svg)
    rings = build_rimuru_areas()
    keys = list(rings)
    ind = "posizione indicativa · indicative"

    labels = Svg(W, H, "tmp")
    area_label(labels, "government-hall", "Palazzo di governo", "Government building", 19, spacing=1)
    area_label(labels, "central-plaza", "Piazza centrale", "Central plaza", 18, spacing=1)
    area_label(labels, "residential-district", "Quartiere residenziale", "Residential district", 21, note=ind)
    area_label(labels, "guest-district", "Quartiere ospiti", "Reception district", 21, note=ind)
    area_label(labels, "industrial-district", "Industria e commercio", "Industry and commerce district", 21, note=ind)
    area_label(labels, "leisure-district", "Quartiere svaghi", "Leisure district", 22)
    label_lines(labels, "rimuru", "arena", 1180, 976, "Arena", None, 20)
    label_lines(labels, "rimuru", "labyrinth", 1180, 1150, "Labirinto", "Labyrinth, beneath the arena", 20)
    reserve("rimuru", "title", 180, 110, 310, 100)
    reserve("rimuru", "compass", 1630, 130, 120, 150)
    disc = Svg(W, H, "tmp")
    disclaimer(disc, "rimuru", 900, 1284,
               "Schema indicativo AniMapVerse: pianta, edifici e proporzioni non sono canonici",
               "Indicative AniMapVerse schematic: plan, buildings and proportions are not canon", 15)
    free = free_zone("rimuru", keys, 36)

    g = svg.gradient("fl", [(0, "#1e5742"), (0.7, "#103429"), (1, "#0a201c")], "radial", 'cx="50%" cy="50%" r="72%"')
    svg.add(f'<rect width="{W}" height="{H}" fill="{g}"/>')
    x0, y0, x1, y1 = CITY
    out_ok = all_of(free, lambda x, y: not (x0 - 22 < x < x1 + 22 and y0 - 14 < y < y1 + 30),
                    lambda x, y: abs(x - CX) > 44 and abs(y - CY) > 44)
    svg.add(wood(svg, scatter(rng, 760, (30, 40, W - 30, H - 30), out_ok, mind=27), rng, r=12, fill="#27734f",
                 dark="#0d372a", light="#5fbd8c", stroke="#0a261d", kind="round"))
    svg.add(wood(svg, scatter(rng, 150, (30, 40, W - 30, H - 30), out_ok, mind=46), rng, r=9, fill="#1d5c47",
                 dark="#0a2e23", light="#3f8f6c", stroke="#081e17", kind="pine"))
    sparks(svg, rng, 44, out_ok, 0.7)

    # suolo della città e grandi viali (proseguono fuori città)
    svg.add(f'<rect x="{x0}" y="{y0}" width="{x1 - x0}" height="{y1 - y0}" rx="14" fill="#c8bd98" stroke="{ACCENT}" '
            f'stroke-width="4"/>')
    for d in (f"M{CX},24 V{H - 88}", f"M24,{CY} H{W - 24}"):
        svg.add(f'<path d="{d}" fill="none" stroke="#6b5a36" stroke-width="64"/>',
                f'<path d="{d}" fill="none" stroke="#efe2b8" stroke-width="54"/>',
                f'<path d="{d}" fill="none" stroke="{PRIMARY}" stroke-width="3" stroke-dasharray="14 12" opacity="0.8"/>')
    trees_av = [(CX + s * 40, y) for s in (-1, 1) for y in range(int(y0) + 24, int(y1) - 8, 46)
                if abs(y - CY) > 170 and y > 392]
    trees_av += [(x, CY + s * 40) for s in (-1, 1) for x in range(int(x0) + 28, int(x1) - 8, 46) if abs(x - CX) > 180]
    svg.add(wood(svg, trees_av, rng, r=7, fill="#3f9a62", dark="#1c4a33", light="#9be2a8", stroke="#143424", kind="round"))

    # distretti
    tint = {"residential-district": ("#dfc9a0", "#8a6a3c"), "guest-district": ("#c6d5dc", "#3f6c86"),
            "industrial-district": ("#d2bfb0", "#8a4f38"), "leisure-district": ("#cfe0bd", "#3f7a52")}
    for key, (fill, edge_c) in tint.items():
        svg.add(f'<path d="{poly(ring_of(key))}" fill="{fill}" stroke="{edge_c}" stroke-width="3.5" stroke-linejoin="round"/>')

    def roof_symbol(sid: str, w: int, h: int, roof: str) -> None:
        symbol(svg, sid, f'<rect x="{-w / 2 + 3:g}" y="{-h / 2 + 4:g}" width="{w}" height="{h}" fill="#3a2f20" opacity="0.28"/>'
                         f'<rect x="{-w / 2:g}" y="{-h / 2:g}" width="{w}" height="{h}" rx="2" fill="{roof}" stroke="#2f251a" '
                         f'stroke-width="1.2"/><rect x="{-w / 2:g}" y="0" width="{w}" height="{h / 2:g}" fill="{shade(roof, -0.28)}"/>')

    styles = {
        "residential-district": ((("r1", 24, 18, "#b5644a"), ("r2", 20, 22, "#c9844f"), ("r3", 26, 16, "#93524a")), 36, 34),
        "guest-district": ((("g1", 40, 26, "#3f7fa6"), ("g2", 34, 34, "#54a3b4"), ("g3", 48, 22, "#35658c")), 56, 46),
        "industrial-district": ((("i1", 50, 28, "#8c6a58"), ("i2", 30, 24, "#a0533c"), ("i3", 40, 32, "#6f6a66")), 58, 46),
    }
    plazas = {"residential-district": (468, 512), "guest-district": (1338, 500), "industrial-district": (466, 1080)}
    for key, (variants, sx, sy) in styles.items():
        for sid, w, h, roof in variants:
            roof_symbol(sid, w, h, roof)
        ring = ring_of(key)
        bx0, by0, bx1, by1 = box_pts(ring)
        px, py = plazas[key]
        out = ["<g>"]
        y = by0 + 30
        while y < by1 - 16:
            x = bx0 + 34
            while x < bx1 - 20:
                sid, w, h, _ = rng.choice(variants)
                ok = all(pip(cx, cy, ring) and free(cx, cy) for cx in (x - w / 2 - 4, x + w / 2 + 4)
                         for cy in (y - h / 2 - 4, y + h / 2 + 4))
                if ok and free(x, y) and math.hypot(x - px, y - py) > 58:
                    out.append(use(sid, x, y))
                x += sx
            y += sy
        out.append("</g>")
        svg.add(out)
        # piazza di quartiere con fontana e verde
        svg.add(f'<circle cx="{px}" cy="{py}" r="44" fill="#9fc48a" stroke="#4f6f3c" stroke-width="2"/>'
                f'<circle cx="{px}" cy="{py}" r="13" fill="{PRIMARY}" stroke="#f2fbff" stroke-width="3"/>')
        svg.add(wood(svg, [(px + math.cos(a * math.pi / 4) * 30, py + math.sin(a * math.pi / 4) * 30 + 4) for a in range(8)],
                     rng, r=6, fill="#3f9a62", dark="#1c4a33", light="#9be2a8", stroke="#143424", kind="round"))
    # ciminiere dell'industria
    for x, y in ((416, 900), (700, 1090)):
        svg.add(f'<rect x="{x - 7}" y="{y - 46}" width="14" height="46" fill="#7d4a38" stroke="#2f251a" stroke-width="1.4"/>'
                f'<path d="M{x},{y - 52} q-14,-12 2,-20 q-6,-16 16,-16" fill="none" stroke="#eef4f6" stroke-width="7" '
                f'stroke-linecap="round" opacity="0.8"/>')

    # quartiere svaghi: arena, labirinto sotto, padiglioni
    ring = ring_of("leisure-district")
    for sid, w, h, roof in (("p1", 30, 22, "#c9a23e"), ("p2", 24, 24, "#8c5aa0"), ("p3", 36, 20, "#c25a5a")):
        roof_symbol(sid, w, h, roof)

    def leisure_ok(x: float, y: float) -> bool:
        return (inside(ring, 24)(x, y) and free(x, y) and free(x, y - 12) and free(x, y + 12)
                and not ((x - 1180) / 172) ** 2 + ((y - 905) / 118) ** 2 < 1 and not (1010 < x < 1350 and y > 990))

    out = ["<g>"]
    for x, y in sorted(scat(rng, ring, 60, leisure_ok, 46), key=lambda p: p[1]):
        out.append(use(rng.choice(("p1", "p2", "p3")), x, y))
    out.append("</g>")
    svg.add(out)
    for rx, ry, fill in ((150, 100, "#d8c79a"), (122, 78, "#c4ac7c"), (98, 60, "#d8c79a"), (72, 42, "#caa86c")):
        svg.add(f'<ellipse cx="1180" cy="900" rx="{rx}" ry="{ry}" fill="{fill}" stroke="#4a3a20" stroke-width="2"/>')
    spokes = []
    for i in range(20):
        a = math.radians(i * 18)
        spokes.append(f"M{f(1180 + math.cos(a) * 98)},{f(900 + math.sin(a) * 60)} L{f(1180 + math.cos(a) * 150)},"
                      f"{f(900 + math.sin(a) * 100)}")
    svg.add(f'<path d="{" ".join(spokes)}" stroke="#4a3a20" stroke-width="1.6" fill="none" opacity="0.7"/>')
    labyrinth(svg, 1048, 1032, 16, 5, 16.5)
    svg.add(f'<path d="M1180,1002 V1022 M1173,1015 L1180,1023 L1187,1015" fill="none" stroke="{INK}" stroke-width="3.5"/>')

    # palazzo di governo e la sua piazza
    svg.add(f'<path d="{poly(ring_of("government-hall"))}" fill="#dfe6e8" stroke="{ACCENT}" stroke-width="3.5" '
            f'stroke-linejoin="round"/>')
    svg.add('<rect x="772" y="314" width="256" height="52" rx="4" fill="#c7d0d4" stroke="#6a7a84" stroke-width="1.5"/>')
    tiles = [f"M{x},314 V366" for x in range(804, 1028, 32)] + ["M772,340 H1028"]
    svg.add(f'<path d="{" ".join(tiles)}" stroke="#93a3ad" stroke-width="1" fill="none"/>')
    government_hall(svg)
    svg.add(wood(svg, [(x, y) for x in (764, 1036) for y in (196, 240, 284, 328, 358)], rng, r=7, fill="#3f9a62",
                 dark="#1c4a33", light="#9be2a8", stroke="#143424", kind="round"))

    # piazza centrale
    svg.add(f'<path d="{poly(ring_of("central-plaza"))}" fill="#f0e6c4" stroke="#6b5a36" stroke-width="3.5" '
            f'stroke-linejoin="round"/>')
    svg.add(f'<circle cx="900" cy="660" r="112" fill="none" stroke="{PRIMARY}" stroke-width="2.5" stroke-dasharray="6 8"/>'
            f'<circle cx="900" cy="660" r="56" fill="#9fc48a" stroke="#4f6f3c" stroke-width="2"/>'
            f'<circle cx="900" cy="660" r="33" fill="{PRIMARY}" stroke="#f2fbff" stroke-width="4"/>'
            f'<circle cx="900" cy="660" r="19" fill="none" stroke="#f2fbff" stroke-width="2" opacity="0.8"/>'
            f'<path d="M886,668 Q884,648 900,646 Q916,648 914,668 Q900,674 886,668 Z" fill="{HIGH}" stroke="#14404a" '
            f'stroke-width="1.8"/><circle cx="895" cy="660" r="2.2" fill="#14404a"/><circle cx="905" cy="660" r="2.2" fill="#14404a"/>')
    svg.add(wood(svg, [(900 + math.cos(math.radians(a)) * 80, 664 + math.sin(math.radians(a)) * 80)
                       for a in (0, 30, 60, 120, 150, 180, 210, 240, 300, 330)], rng, r=7, fill="#3f9a62",
                 dark="#1c4a33", light="#9be2a8", stroke="#143424", kind="round"))

    vignette(svg)
    svg.add(labels.parts)
    frame(svg)
    svg.add(title_plaque(180, 110, 288, 92, "Città di Rimuru", "City of Rimuru · schema"))
    svg.add(compass(1630, 142, 44, ACCENT, DEEP, PRIMARY))
    svg.add(disc.parts)
    return svg


# =============================================================================
# Controlli
# =============================================================================
def _edge_dist(x: float, y: float, ring: list[Pt]) -> float:
    best = 1e9
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        dx, dy = bx - ax, by - ay
        t = 0.0 if dx == dy == 0 else max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(x - ax - t * dx, y - ay - t * dy))
    return best


def _box_dist(x: float, y: float, box: tuple[float, float, float, float]) -> float:
    x0, y0, x1, y1 = box
    return math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))


def check_layout() -> None:
    """Aree ed etichette (da chiamare DOPO aver costruito i livelli): aree dello stesso livello mai sovrapposte
    (griglia di 5 unità, fuori dai confini in comune); centro del pin dentro la sua area, a ≥ 18 dal bordo e a
    ≥ PIN_LABEL_CLEAR da ogni testo; testi dentro la mappa e non sovrapposti tra loro."""
    errs: list[str] = []
    for level, (w, h) in LEVEL_SIZE.items():
        rings = {k: r[0] for k, (lv, r) in AREAS.items() if lv == level}
        boxes = {k: box_pts(r) for k, r in rings.items()}
        hits: dict[tuple[str, str], int] = {}
        for x in range(0, w, 5):
            for y in range(0, h, 5):
                here = [k for k, r in rings.items()
                        if boxes[k][0] <= x <= boxes[k][2] and boxes[k][1] <= y <= boxes[k][3] and pip(x, y, r)
                        and _edge_dist(x, y, r) > 3]
                for i, a in enumerate(here):
                    for b in here[i + 1:]:
                        hits[(a, b)] = hits.get((a, b), 0) + 1
        errs += [f"{level}: aree sovrapposte {a} / {b} ({n} campioni)" for (a, b), n in hits.items()]
        texts = LABEL_BOXES.get(level, [])
        for key, ring in rings.items():
            ax, ay = AREA_ANCHORS[key]
            if not pip(ax, ay, ring) or _edge_dist(ax, ay, ring) < 18:
                errs.append(f"{level}: centro {key} {(ax, ay)} fuori dall'area o troppo vicino al bordo")
            for name, *box in texts:
                if _box_dist(ax, ay, tuple(box)) < PIN_LABEL_CLEAR:
                    errs.append(f"{level}: il testo '{name}' copre il centro di {key}")
        for i, (a, ax0, ay0, ax1, ay1) in enumerate(texts):
            if ax0 < 20 or ay0 < 20 or ax1 > w - 20 or ay1 > h - 20:
                errs.append(f"{level}: testo '{a}' tagliato dal bordo")
            for b, bx0, by0, bx1, by1 in texts[i + 1:]:
                if ax0 < bx1 and bx0 < ax1 and ay0 < by1 and by0 < ay1:
                    errs.append(f"{level}: testi sovrapposti '{a}' / '{b}'")
    if errs:
        raise SystemExit("check_layout:\n  " + "\n  ".join(errs))
    print(f"check_layout OK: {len(AREAS)} aree")


def label_overlaps(level: str, pins: dict[str, Pt], zoom: float) -> list[str]:
    """Replica deterministica del clustering a griglia di `clusterLocations` (zoom quantizzato a 0.05, celle di
    CLUSTER_CELL_PX / zoom) e restituisce le coppie di riquadri (pin: etichetta a destra del punto; cluster: badge)
    che a `zoom` si sovrappongono a meno di LABEL_GAP_PX. Pin nascosti di default (`PIN_HIDDEN_BY_DEFAULT`) esclusi."""
    cell = CLUSTER_CELL_PX / (round(zoom * 20) / 20)
    cells: dict[tuple[int, int], list[str]] = {}
    for pid, (x, y) in pins.items():
        if pid not in PIN_HIDDEN_BY_DEFAULT:
            cells.setdefault((math.floor(x / cell), math.floor(y / cell)), []).append(pid)
    boxes: list[tuple[str, float, float, float, float]] = []   # (nome, x, y, larghezza, altezza) in px di schermo
    for members in cells.values():
        if len(members) == 1:
            pid = members[0]
            w = PIN_LABEL_PX.get(pid, PIN_LABEL_PX_DEFAULT) * PIN_LABEL_SLACK
            boxes.append((pid, pins[pid][0] * zoom, pins[pid][1] * zoom, w, PIN_LABEL_H_PX))
        else:
            cx = sum(pins[m][0] for m in members) / len(members)
            cy = sum(pins[m][1] for m in members) / len(members)
            boxes.append(("cluster(" + "+".join(sorted(members)) + ")", cx * zoom, cy * zoom, CLUSTER_PX, CLUSTER_PX))
    out = []
    for i, a in enumerate(boxes):
        for b in boxes[i + 1:]:
            if (a[1] - LABEL_GAP_PX < b[1] + b[3] and b[1] - LABEL_GAP_PX < a[1] + a[3]
                    and a[2] - LABEL_GAP_PX < b[2] + b[4] and b[2] - LABEL_GAP_PX < a[2] + a[4]):
                out.append(f"{a[0]} / {b[0]}")
    return out


def check_pins() -> None:
    """Regole dei pin (da chiamare DOPO aver costruito i livelli, che registrano le etichette):
    1. ogni pin ha la sua area dichiarata (`PIN_AREA`), sullo stesso livello (None = nessuna area);
    2. il pin sta dentro i poligoni della SUA area, a ≥ PIN_EDGE_MIN dal bordo;
    3. il pallino sta a ≥ PIN_LABEL_CLEAR dal testo disegnato nell'SVG e dentro la mappa;
    4. due pin dello stesso livello distano ≥ MIN_PIN_GAP;
    5. a ogni zoom di fit di `LABEL_FIT_ZOOMS` i riquadri dei pin e dei cluster non si sovrappongono."""
    errs: list[str] = []
    if set(PINS) != set(PIN_AREA):
        errs.append(f"PINS e PIN_AREA non coincidono: {sorted(set(PINS) ^ set(PIN_AREA))}")
    for level, pins in PINS_BY_LEVEL.items():
        w, h = LEVEL_SIZE[level]
        for pid, (x, y) in pins.items():
            key = PIN_AREA.get(pid)
            if not (0 < x < w and 0 < y < h):
                errs.append(f"{pid} {(x, y)}: fuori dalla mappa")
            if key is not None:
                lv, rings = AREAS[key]
                if lv != level:
                    errs.append(f"{pid}: l'area {key} è del livello {lv}, il pin è in {level}")
                    continue
                if not any(pip(x, y, r) for r in rings):
                    errs.append(f"{pid} {(x, y)}: fuori dall'area {key}")
                elif min(_edge_dist(x, y, r) for r in rings if pip(x, y, r)) < PIN_EDGE_MIN:
                    errs.append(f"{pid} {(x, y)}: a meno di {PIN_EDGE_MIN} dal bordo di {key}")
            for name, *box in LABEL_BOXES.get(level, []):
                d = _box_dist(x, y, tuple(box))
                if d < PIN_LABEL_CLEAR:
                    errs.append(f"{pid} {(x, y)}: sul testo dell'etichetta '{name}' (distanza {d:.0f})")
        ids = list(pins)
        for i, a in enumerate(ids):
            for b in ids[i + 1:]:
                d = math.hypot(pins[a][0] - pins[b][0], pins[a][1] - pins[b][1])
                if d < MIN_PIN_GAP:
                    errs.append(f"{a} / {b}: troppo vicini ({d:.0f} < {MIN_PIN_GAP:.0f})")
        for z in LABEL_FIT_ZOOMS.get(level, ()):
            for pair in label_overlaps(level, pins, z):
                errs.append(f"etichette sovrapposte a zoom di fit {z}: {pair}")
    if errs:
        raise SystemExit("check_pins:\n  " + "\n  ".join(errs))
    print(f"check_pins OK: {len(PINS)} pin")


# =============================================================================
# Geometria esportata (batch dei confini) + anteprima
# =============================================================================
GEOMETRY_TS = "boundaryGeometry.ts"


def write_boundary_geometry() -> None:
    path = os.path.join(ROOT, "src", "data", WORLD_DIR, GEOMETRY_TS)
    keys = list(AREAS)
    lines = [
        "/**",
        " * GENERATO da `python3 scripts/mapgen/tensura.py` (non modificare a mano).",
        " * Geometria SCHEMATICA delle aree dei tre livelli (stessi poligoni e stesse etichette disegnati negli SVG).",
        " * Contorni, distanze e proporzioni sono indicativi, non canonici.",
        " */",
        "export type TsrAreaKey =",
        *[f"  | '{k}'" for k in keys[:-1]],
        f"  | '{keys[-1]}';",
        "",
        "export const TSR_AREA_GEOMETRY: Record<",
        "  TsrAreaKey,",
        "  { levelId: string; svgPathD: string; labelPosition: { x: number; y: number } }",
        "> = {",
    ]
    for k in keys:
        lv, _ = AREAS[k]
        x, y = AREA_LABELS[k]
        lines += [f"  '{k}': {{", f"    levelId: '{LEVEL_IDS[lv]}',", f"    svgPathD: '{area_d(k)}',",
                  f"    labelPosition: {{ x: {x}, y: {y} }},", "  },"]
    lines += ["};", ""]
    new = "\n".join(lines)
    if not os.path.exists(path) or open(path, encoding="utf-8").read() != new:
        open(path, "w", encoding="utf-8").write(new)


if __name__ == "__main__":
    PINS.update({pid: pt for level in PINS_BY_LEVEL.values() for pid, pt in level.items()})
    outputs = (("world", build_world, "tensura-world-map.svg"), ("jura", build_jura, "tensura-jura-map.svg"),
               ("rimuru", build_rimuru, "tensura-rimuru-map.svg"))
    built = [(level, builder(), fname) for level, builder, fname in outputs]
    check_layout()
    check_pins()
    for level, svg, fname in built:
        svg.save(out_path(WORLD_DIR, fname))
        preview(svg.path, PINS_BY_LEVEL[level], *LEVEL_SIZE[level])
    write_boundary_geometry()
    if PINS:
        apply_pins(WORLD_DIR, PINS)
    print("\nAree (livello · chiave · etichetta x,y · centro pin x,y):")
    for k, (lv, _) in AREAS.items():
        print(f"  {LEVEL_IDS[lv]:<16} {k:<22} label={AREA_LABELS[k]}  anchor={AREA_ANCHORS[k]}")
