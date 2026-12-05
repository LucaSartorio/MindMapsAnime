#!/usr/bin/env python3
"""Mappe SCHEMATICHE ORIGINALI del mondo di Solo Leveling (tre livelli).

Ricostruzione AniMapVerse: nessun artwork ufficiale, nessuna mappa dell'opera o dei fan ricalcata, nessun dato
geografico scaricato. I contorni sono scritti a mano da zero (poche decine di vertici lon/lat, grossolani e a
spigoli vivi) e sono INDICATIVI, non canonici. Nessun nome di città, nessun distretto, nessun nome di mare: i luoghi
saranno pin React Flow (`PINS`, applicati con `apply_pins`) e i confini i poligoni di `AREAS` (batch 4).

Livelli (tutti con lo stesso linguaggio "System": reticolo, cornice HUD, anelli dei Gate):
  * `sololeveling-world-map.svg`     (2000 × 1125)  Terra schematica: Corea del Sud, Giappone, Stati Uniti, Cina,
    India, Germania (le nazionalità degli Hunter di livello Nazionale). I paesi piccoli sono INGRANDITI.
  * `sololeveling-korea-map.svg`     (1000 × 1000)  Corea del Sud: Seul come UNA area e l'isola di Jeju.
    Niente distretti e niente altre città. Seul e Jeju sono disegnate più grandi del vero.
  * `sololeveling-dungeons-map.svg`  (1400 × 1000)  mappa NARRATIVA (non geografica): Terra con i Gate, Doppio
    Dungeon / Tempio di Cartenon, Castello del Demone, dungeon del Red Gate, Mondo del Caos.

Le AREE (anelli di vertici, un livello = un piano) vivono come DATI NOMINATI (`AREAS`, `AREA_LABELS`): il generatore
li scrive in `src/data/sololeveling/boundaryGeometry.ts`, da cui il batch dei confini emette i `MapBoundary` senza
ridisegnarli. Il testo nell'SVG è limitato ai nomi propri, in forma bilingue come per Fullmetal Alchemist.

    PREVIEW_DIR=<dir> python3 scripts/mapgen/sololeveling.py   → anteprima HTML (+ pin, quando esisteranno)
    python3 scripts/mapgen/sololeveling.py                     → public/assets/worlds/sololeveling/maps/*.svg
"""
from __future__ import annotations

import math
import os
import random
import sys

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from kit import (DISPLAY, ROOT, SANS, Svg, apply_pins, castle, compass, dots, ellipse_pts, f, jagged, out_path, pip,
                 poly, preview, region_label, scatter, shade, smooth, text)

WORLD_DIR = "sololeveling"
CREDIT = ("Ricostruzione originale AniMapVerse · CC0 · schema indicativo, non è materiale ufficiale di Solo Leveling "
          "· contorni scritti a mano, nessun dato geografico di terzi")

# Palette del tema del mondo (worlds.ts) + toni derivati.
INK = "#0c0d11"
PRIMARY = "#6d5ce8"
ACCENT = "#38bdf8"
HIGH = "#a78bfa"
LIGHT = "#e8ecff"
DEEP = "#12132a"
LAND = "#242850"
LAND_EDGE = "#6b72c4"

Pt = tuple[float, float]

# Pin dei luoghi: `{loc-sl-...: (x, y)}`, un dizionario per livello, scritto qui e riapplicato con `apply_pins`
# (mai a mano nei file dati). `PIN_AREA` dichiara l'AREA in cui ogni pin deve cadere (verificata da `check_pins`).
# Il pallino del pin è centrato su (x, y); l'etichetta del pin si estende a destra del pallino.
PINS_BY_LEVEL: dict[str, dict[str, Pt]] = {
    "world": {
        "loc-sl-south-korea": (1712, 344),       # penisola ingrandita, sopra il punto-guida dell'etichetta
        "loc-sl-japan": (1734, 402),             # Kyushu (sud-ovest): sotto la Corea, etichette distinte a zoom di fit
        "loc-sl-tokyo-s-rank-gate": (1811, 358), # costa orientale di Honshu, staccato dal pin del paese
        "loc-sl-united-states": (470, 415),      # Stati Uniti contigui, sotto l'etichetta (nessuna città)
        "loc-sl-china": (1680, 284),             # Cina nord-orientale: l'etichetta (a destra) sta sopra il gruppo Corea/Giappone
        "loc-sl-gates": (840, 590),              # SIMBOLICO: oceano aperto (Atlantico equatoriale), sotto l'etichetta degli USA
    },
    "korea": {
        "loc-sl-jeju": (312, 868),               # a sinistra della montagna di Jeju
        "loc-sl-seoul": (414, 318),              # sotto il baricentro del poligono di Seul
    },
    "dungeons": {
        "loc-sl-double-dungeon": (235, 520),     # centro zona (tempio)
        "loc-sl-demon-castle": (675, 500),       # centro zona (castello)
        "loc-sl-red-gate": (1150, 655),          # centro zona (anello del Gate)
        "loc-sl-chaos-world": (1120, 225),       # centro zona spostato di poco, sotto/destra del titolo
        "loc-sl-earth": (700, 840),              # sul nodo dei Gate
    },
}
PIN_AREA: dict[str, str | None] = {   # None = pin SIMBOLICO: nessuna area, regole dedicate in `check_pins`
    "loc-sl-south-korea": "south-korea", "loc-sl-japan": "japan", "loc-sl-tokyo-s-rank-gate": "japan",
    "loc-sl-united-states": "united-states", "loc-sl-china": "china", "loc-sl-jeju": "jeju", "loc-sl-seoul": "seoul",
    "loc-sl-double-dungeon": "double-dungeon", "loc-sl-demon-castle": "demon-castle", "loc-sl-red-gate": "red-gate",
    "loc-sl-chaos-world": "chaos-world", "loc-sl-earth": "earth", "loc-sl-gates": None,
}
PINS: dict[str, Pt] = {pid: pt for level in PINS_BY_LEVEL.values() for pid, pt in level.items()}
MIN_PIN_GAP = 45.0        # distanza minima tra due pin dello stesso livello (come FMA)
PIN_LABEL_CLEAR = 14.0    # distanza minima tra il pallino e il testo disegnato nell'SVG
PIN_DOT_CLEAR = 18.0      # distanza minima tra il pin e un punto-guida (cerchietto) di un'etichetta
PIN_EDGE_MIN = 4.0        # il pin sta dentro l'area con almeno questo margine dal bordo
LABEL_BOXES: dict[str, list[tuple[str, float, float, float, float]]] = {}   # livello → (nome, x0, y0, x1, y1)
LEADER_DOTS: dict[str, list[Pt]] = {}
# Etichette dei pin (React Flow) a zoom di fit: ogni pin è un riquadro a destra del punto, di dimensione COSTANTE sullo
# schermo (contro-scala 1/zoom), quindi a zoom basso i pin devono distare molte unità-mondo. `check_pins` (regola 6)
# simula il clustering a griglia del motore (`src/lib/clusterPins.ts`: celle di 54 px / zoom quantizzato a 0.05) e
# verifica che nessuna etichetta/cluster si sovrapponga a uno zoom di fit misurato.
LABEL_FIT_ZOOMS: dict[str, tuple[float, ...]] = {"world": (0.2, 0.326, 0.579)}   # 320-390 px · 768 px · 1366 px
PIN_LABEL_PX: dict[str, float] = {   # larghezza misurata dell'etichetta EN (px); mancante = PIN_LABEL_PX_DEFAULT
    "loc-sl-south-korea": 154, "loc-sl-japan": 89, "loc-sl-united-states": 131, "loc-sl-china": 76, "loc-sl-gates": 127,
}
PIN_LABEL_PX_DEFAULT = 140.0
PIN_LABEL_SLACK = 1.15    # margine per le lingue più verbose (it/es/fr)
PIN_LABEL_H_PX = 26.0     # altezza del riquadro pin (pallino + etichetta)
CLUSTER_PX = 28.0         # lato del badge del cluster
CLUSTER_CELL_PX = 54.0    # `targetPx` di clusterLocations
LABEL_GAP_PX = 2.0        # distanza minima tra due riquadri
PIN_HIDDEN_BY_DEFAULT = {"loc-sl-tokyo-s-rank-gate"}   # importance 'minor': il livello "minor villages" è spento di default
SYMBOLIC_FRAME = 40.0     # un pin simbolico sta ad almeno questo margine dal bordo della mappa
SYMBOLIC_CLEAR = 45.0     # ...e a questa distanza da terre, aree e decorazioni (anelli di Gate, targa, bussola, nota)
LAND_RINGS: dict[str, list[list[Pt]]] = {}                       # livello → contorni delle terre disegnate
DECOR_CIRCLES: dict[str, list[tuple[float, float, float]]] = {}  # livello → (cx, cy, r)
DECOR_BOXES: dict[str, list[tuple[float, float, float, float]]] = {}  # livello → (x0, y0, x1, y1)


# =============================================================================
# Utilità geometriche
# =============================================================================
def centroid(pts: list[Pt]) -> Pt:
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def grow(pts: list[Pt], k: float, c: Pt) -> list[Pt]:
    """Ingrandisce un contorno attorno a `c` (i paesi piccoli sono esagerati per restare leggibili)."""
    return [(round(c[0] + (x - c[0]) * k, 1), round(c[1] + (y - c[1]) * k, 1)) for x, y in pts]


def rnd(pts: list[Pt]) -> list[Pt]:
    return [(round(x, 1), round(y, 1)) for x, y in pts]


def hud_frame(svg: Svg, color: str = ACCENT) -> None:
    """Cornice HUD: bordo sottile e quattro staffe d'angolo."""
    w, h = svg.w, svg.h
    svg.add(f'<rect x="10" y="10" width="{w - 20}" height="{h - 20}" fill="none" stroke="{PRIMARY}" stroke-width="2" opacity="0.8"/>')
    k = 46
    for (x, y, sx, sy) in ((10, 10, 1, 1), (w - 10, 10, -1, 1), (10, h - 10, 1, -1), (w - 10, h - 10, -1, -1)):
        svg.add(f'<path d="M{x},{y + sy * k} V{y} H{x + sx * k}" fill="none" stroke="{color}" stroke-width="5" stroke-linecap="square"/>')


def sys_plaque(x: float, y: float, w: float, h: float, title: str, sub: str) -> list[str]:
    """Finestra "System": pannello scuro, bordo ciano, staffe d'angolo."""
    w = max(w, len(title) * h * 0.38 * 0.6 + 70)
    x0, y0 = x - w / 2, y - h / 2
    out = [f'<rect x="{f(x0)}" y="{f(y0)}" width="{f(w)}" height="{f(h)}" rx="4" fill="{DEEP}" fill-opacity="0.92" '
           f'stroke="{ACCENT}" stroke-width="2"/>',
           f'<rect x="{f(x0 + 6)}" y="{f(y0 + 6)}" width="{f(w - 12)}" height="{f(h - 12)}" fill="none" stroke="{PRIMARY}" '
           f'stroke-width="1" opacity="0.8"/>']
    out.append(text(x, y0 + h * 0.52, title, size=h * 0.38, fill=LIGHT, family=DISPLAY, weight="bold", spacing=3))
    out.append(text(x, y0 + h * 0.84, sub, size=h * 0.2, fill=ACCENT, family=DISPLAY, italic=True, spacing=1))
    return out


def gate_symbol(svg: Svg, sid: str, r: float, color: str) -> None:
    """Anello di Gate stilizzato: due cerchi concentrici, tacche radiali e nucleo luminoso."""
    ticks = []
    for i in range(16):
        a = math.radians(i * 22.5)
        r0, r1 = r * 0.78, r * (0.98 if i % 2 == 0 else 0.9)
        ticks.append(f"M{f(math.cos(a) * r0)},{f(math.sin(a) * r0)} L{f(math.cos(a) * r1)},{f(math.sin(a) * r1)}")
    svg.defs.append(
        f'<symbol id="{sid}" overflow="visible"><g fill="none" stroke="{color}">'
        f'<circle r="{f(r)}" stroke-width="2.5"/><circle r="{f(r * 0.7)}" stroke-width="1.6" stroke-dasharray="4 5"/>'
        f'<path d="{" ".join(ticks)}" stroke-width="2"/><circle r="{f(r * 0.4)}" fill="{color}" fill-opacity="0.25" stroke-width="1.5"/>'
        f"</g></symbol>")


def graticule(svg: Svg, step_x: float, step_y: float, opacity: float = 0.13) -> None:
    d = []
    x = 0.0
    while x <= svg.w + 0.1:
        d.append(f"M{f(x)},0 V{svg.h}")
        x += step_x
    y = 0.0
    while y <= svg.h + 0.1:
        d.append(f"M0,{f(y)} H{svg.w}")
        y += step_y
    svg.add(f'<path d="{" ".join(d)}" stroke="{ACCENT}" stroke-width="0.8" opacity="{opacity}" fill="none"/>')


def bg(svg: Svg, c0: str = "#1a1c3e", c1: str = "#0a0b14") -> None:
    g = svg.gradient("bg", [(0, c0), (1, c1)], "radial", 'cx="50%" cy="50%" r="80%"')
    svg.add(f'<rect width="{svg.w}" height="{svg.h}" fill="{g}"/>')


def vignette(svg: Svg) -> None:
    vg = svg.gradient("vig", [(0.6, "#05060a", 0), (1, "#05060a", 0.7)], "radial", 'cx="50%" cy="50%" r="75%"')
    svg.add(f'<rect width="{svg.w}" height="{svg.h}" fill="{vg}"/>')


# =============================================================================
# Esportazione delle aree (una sola fonte di verità per i confini)
# =============================================================================
# chiave area → (livello, anelli di vertici). Un'area può avere più anelli (isole, Alaska).
AREAS: dict[str, tuple[str, list[list[Pt]]]] = {}
AREA_LABELS: dict[str, Pt] = {}
LEVEL_IDS = {"world": "sl-map-world", "korea": "sl-map-korea", "dungeons": "sl-map-dungeons"}


def register(level: str, key: str, rings: list[list[Pt]], label: Pt) -> None:
    AREAS[key] = (level, [rnd(r) for r in rings])
    AREA_LABELS[key] = (round(label[0]), round(label[1]))


def area_d(key: str) -> str:
    def n(v: float) -> str:
        s = f"{v:.1f}"
        return s[:-2] if s.endswith(".0") else s
    return " ".join("M " + " L ".join(f"{n(x)} {n(y)}" for x, y in ring) + " Z" for ring in AREAS[key][1])


def area_path(key: str) -> str:
    return " ".join(poly(r) for r in AREAS[key][1])


def draw_label(svg: Svg, key: str, x: float, y: float, main: str, sub: str | None, size: float, color: str = LIGHT,
               leader: bool = False, spacing: float = 3) -> None:
    """Disegna l'etichetta di un'area e ne registra la posizione (`AREA_LABELS` = dove sta il testo)."""
    if leader:
        cx, cy = centroid(max(AREAS[key][1], key=len))
        svg.add(f'<path d="M{f(x)},{f(y + size * 0.4)} L{f(cx)},{f(cy)}" stroke="{LIGHT}" stroke-width="1.4" opacity="0.8"/>'
                f'<circle cx="{f(cx)}" cy="{f(cy)}" r="3.5" fill="{LIGHT}"/>')
    svg.add(region_label(x, y, main, sub=sub, size=size, color=color, halo=INK, family=DISPLAY, spacing=spacing))
    AREA_LABELS[key] = (round(x), round(y))
    note_text(AREAS[key][0], key, x, y, main, sub, size, spacing)
    if leader:
        LEADER_DOTS.setdefault(AREAS[key][0], []).append(centroid(max(AREAS[key][1], key=len)))


def note_text(level: str, name: str, x: float, y: float, main: str, sub: str | None, size: float, spacing: float) -> None:
    """Registra l'ingombro (stimato, per eccesso) di un'etichetta disegnata nell'SVG: serve a `check_pins`."""
    w = len(main) * (size * 0.7 + spacing)
    y1 = y + size * 0.25
    if sub:
        w = max(w, len(sub) * size * 0.45 * 0.6)
        y1 = y + size * 0.95 + size * 0.45 * 0.3
    LABEL_BOXES.setdefault(level, []).append((name, x - w / 2, y - size * 0.85, x + w / 2, y1))


def inside_area(key: str, x: float, y: float) -> bool:
    return any(pip(x, y, r) for r in AREAS[key][1])


# =============================================================================
# LIVELLO 1 · TERRA (2000 × 1125)
# =============================================================================
WW, WH = 2000, 1125


def wp(lon: float, lat: float) -> Pt:
    """Proiezione schematica rettangolare (non conforme): x = lon, y = lat con asse verticale dilatato."""
    return ((lon + 180) * WW / 360, (84 - lat) * 7.6)


def wring(ll: list[Pt]) -> list[Pt]:
    return [wp(*p) for p in ll]


# Continenti: poche decine di vertici lon/lat scritti a mano, grossolani. Nessun dato di terzi.
AMERICAS = [(-168, 66), (-162, 70), (-156, 71), (-141, 70), (-128, 70), (-115, 68), (-100, 68), (-90, 69), (-85, 66),
            (-94, 61), (-93, 57), (-85, 55), (-82, 52), (-79, 52), (-78, 58), (-77, 62), (-70, 61), (-64, 60), (-62, 56),
            (-56, 52), (-60, 47), (-66, 45), (-70, 43), (-70, 41.5), (-74, 40), (-76, 37), (-76, 35), (-81, 31), (-80, 26),
            (-82, 26), (-84, 30), (-89, 30), (-94, 29.5), (-97, 26), (-97.5, 22), (-95, 18.5), (-91, 18.5), (-90, 21),
            (-87, 21.5), (-88, 16), (-84, 15.5), (-83, 10), (-79.5, 9.3), (-77, 8), (-76, 10), (-72, 12), (-67, 10.5),
            (-62, 10.5), (-60, 8), (-57, 6), (-52, 5), (-50, 0), (-45, -2.5), (-35, -5), (-35, -9), (-39, -14), (-39, -18),
            (-41, -22), (-45, -23.5), (-48, -26), (-49, -29), (-53, -34), (-58, -34.5), (-57, -38), (-62, -39), (-65, -42),
            (-64, -45), (-67, -47), (-66, -50), (-69, -52), (-68, -54), (-72, -53), (-75, -50), (-74, -43), (-73, -37),
            (-71.5, -30), (-70.5, -20), (-71, -17), (-76, -14), (-79, -8), (-81, -5), (-80, -1), (-80, 2), (-77, 4),
            (-77.5, 7.5), (-80, 7.5), (-83, 8.5), (-86, 11), (-87.5, 13), (-92, 14.5), (-96, 15.7), (-101, 17.5),
            (-105.5, 20), (-105.5, 22.5), (-109.5, 26), (-114.7, 30), (-117, 32.5), (-120.5, 34.5), (-122.5, 37.5),
            (-124, 40.5), (-124, 46), (-124.5, 48.5), (-128, 51), (-133, 55), (-138, 59), (-146, 61), (-152, 59.5),
            (-158, 56.5), (-164, 54.5), (-160, 58), (-162, 60), (-165, 62), (-161, 64)]
EURASIA = [(-9, 37), (-9, 43), (-2, 43.5), (-1.5, 46), (-4.5, 48.5), (-1.5, 49.5), (2, 51), (4, 52), (8, 54), (8.5, 57),
           (10.5, 57.5), (10.5, 55), (12, 54.5), (14, 54), (19, 54.5), (21, 57), (24, 57), (24, 59.5), (29, 60), (23, 60),
           (21.5, 61), (21.5, 64), (25, 65.5), (22, 65.7), (17.5, 62.5), (18.5, 60), (16.5, 57), (13, 55.5), (11.5, 59),
           (8, 58), (5, 59), (5, 62), (10, 64), (14, 67.5), (19, 70), (26, 71), (31, 70), (41, 67.5), (43, 68), (53, 68.5),
           (60, 69), (68, 69), (73, 72), (80, 73), (88, 75.5), (100, 77.5), (112, 74), (128, 73), (140, 72.5), (150, 71),
           (160, 70), (170, 69.5), (178, 69), (178, 65), (172, 64.5), (179, 62), (170, 60), (163, 58), (163, 56), (160, 53),
           (156.5, 51), (156, 57), (160, 61), (154, 59.5), (143, 59), (137, 54), (141, 53), (140, 48), (135, 43.5),
           (131, 42.5), (129.5, 41), (128, 39), (129, 36), (126.5, 34.5), (126.5, 37.5), (125, 39.5), (121.5, 39),
           (122, 40.5), (118, 39), (119, 37.5), (122.5, 37), (120, 35), (121.8, 32), (122, 30), (120, 27), (117, 23.5),
           (113, 22), (110, 21), (108, 21.5), (106.5, 19), (109, 15), (109, 12), (105, 8.7), (103, 10.5), (100.5, 13),
           (99.5, 9.5), (101, 6.5), (103.5, 4), (104, 1.4), (101, 3), (98.5, 8), (98, 12.5), (97.5, 16.5), (94.5, 16),
           (94.5, 19), (92, 21.5), (90, 22), (86.5, 20), (84, 18), (80.5, 15.5), (80, 10), (77.5, 8), (76, 10), (73, 17),
           (72.8, 21), (70, 21), (68, 23.5), (66.5, 25.5), (61.5, 25), (57, 25.5), (56.5, 27), (54, 26.5), (51, 28),
           (48.5, 30), (48, 29.5), (50, 26.5), (51.5, 24.5), (54, 24), (56, 26), (56.5, 24.5), (59, 22.5), (57.5, 19),
           (52, 16), (45, 12.8), (43, 13), (42.7, 16), (39, 21.5), (35, 28), (32.5, 30), (34.5, 31.5), (35.5, 34),
           (36, 36.5), (32, 36.2), (28, 36.8), (26.5, 39), (26, 40.5), (24, 40.8), (23.5, 40), (24, 38), (22.5, 36.5),
           (21.5, 37.8), (21, 39), (19.5, 41), (16, 43.5), (13.5, 45.5), (12.3, 45), (16, 41.8), (18.5, 40.2), (16, 38),
           (15.5, 40), (12, 42), (9, 44.2), (6, 43), (3, 43), (3.2, 41.5), (0, 39.5), (-1, 37.5), (-5.5, 36)]
AFRICA = [(-9.5, 35.5), (-6, 35.8), (-2, 35.1), (3, 36.8), (10, 37.2), (11, 33.5), (15, 32.3), (20, 32), (20, 30.5),
          (25, 31.8), (32, 31.2), (32.5, 30), (35, 24), (37, 19), (39, 15.5), (43, 12.5), (51, 11.8), (51, 10), (48, 5),
          (42, -1), (40, -4), (39, -8), (40.5, -11), (40.5, -15), (35, -20), (35.5, -24), (32.5, -26), (32.8, -28.5),
          (30, -31.5), (27, -33.5), (22, -34.2), (18.5, -34), (17, -29), (15, -26), (14.5, -22), (11.8, -17), (13.5, -12),
          (12.2, -6), (9, -1), (9.5, 3.8), (6, 4.3), (3, 6.3), (-2, 4.7), (-7.5, 4.4), (-13, 8), (-15, 11), (-17, 14.7),
          (-16.5, 19), (-17, 21), (-14, 26), (-13, 28), (-9.7, 31)]
AUSTRALIA = [(113, -22), (114, -26), (115, -34), (118, -35), (124, -33.5), (131, -31.5), (135.5, -34.5), (138, -35.5),
             (140, -38), (146, -39), (150, -37.5), (153, -31), (153.5, -26), (150, -22), (146, -18.8), (145.5, -15),
             (143.2, -11), (141.5, -13), (141.5, -17), (139.5, -17.5), (136.5, -15.5), (137, -12.2), (132, -11.5),
             (130, -12.5), (126, -14), (122.5, -17.5), (121, -19.5), (116, -20.5)]
GREENLAND = [(-73, 78), (-60, 82), (-30, 82.8), (-20, 80), (-18, 76), (-22, 70), (-32, 68), (-40, 65), (-43, 60),
             (-48, 61), (-53, 67), (-55, 71), (-62, 76)]
ISLANDS = {
    "uk": [(-5, 50), (1.5, 51), (1.7, 53), (-0.5, 54.5), (-2, 56), (-2, 57.6), (-3.5, 58.6), (-5, 58.5), (-6, 56.5),
           (-5, 55), (-3, 54.5), (-3.2, 53.4), (-4.5, 53.3), (-5, 51.7), (-3, 51.4)],
    "ireland": [(-10, 52), (-6, 52), (-6, 54.5), (-8, 55.2), (-10, 54)],
    "iceland": [(-24, 65), (-22, 66.4), (-16, 66.5), (-13.5, 65), (-18, 63.4), (-22, 63.8)],
    "madagascar": [(44, -25), (47, -25), (50, -15), (49.5, -12), (47, -15), (44, -20)],
    "newzealand-n": [(172.7, -34.5), (175.5, -37), (178, -37.7), (176, -41.5), (174.8, -41), (174.5, -37.5)],
    "newzealand-s": [(172.7, -40.5), (174, -41.8), (171, -45), (169, -46.6), (166.5, -46), (168.5, -44), (172, -41)],
    "borneo": [(109, 1), (111, 2), (115, 5), (117.5, 7), (119, 5), (117.5, 1), (116, -3.5), (112, -3.5), (109.5, -1)],
    "sumatra": [(95.3, 5.5), (98, 4), (101, 1), (104, -2), (106, -5.8), (104, -5.8), (101, -3), (97, 2)],
    "java": [(105.2, -6.8), (108, -6.3), (112, -6.8), (114.4, -7.8), (112, -8.4), (108, -7.8)],
    "newguinea": [(131, -1), (135, -3.3), (141, -2.6), (147, -6), (150.5, -10.5), (146, -9), (141, -9), (138, -8.3), (134, -4)],
    "philippines": [(120.5, 18.5), (122.3, 17), (124, 12.5), (126.5, 8), (125.5, 6), (123, 8), (122, 11), (120.5, 14)],
    "srilanka": [(79.8, 9.5), (81.8, 7.5), (81, 6), (80, 6)],
}

# Contorni dei paesi (aree). Il confine himalayano è una lista condivisa Cina/India (nessun buco né sovrapposizione).
_HIM = [(97, 28), (92, 28), (88, 27.8), (84, 28.5), (81, 30.2), (79, 32.5), (79, 34.5)]
US_CONTIG = [(-124.7, 48.4), (-123, 49), (-95, 49), (-94.5, 48.7), (-89.5, 48), (-84.5, 46.5), (-83, 45.5), (-82.5, 42.5),
             (-79, 43), (-76, 43.6), (-74.7, 45), (-71.5, 45), (-70, 46.8), (-67.8, 47.1), (-67, 44.8), (-70, 43.7),
             (-70.5, 41.8), (-74, 40.5), (-75.5, 38), (-76, 35.5), (-78, 34), (-81, 32), (-80, 27), (-80.5, 25.2),
             (-82.8, 27.8), (-83.5, 29.7), (-85.5, 29.7), (-89, 30.2), (-90, 29), (-94, 29.6), (-97.2, 27.5),
             (-99.5, 27.5), (-101, 29.7), (-103, 29), (-104.5, 29.7), (-106.5, 31.8), (-108.2, 31.8), (-108.2, 31.3),
             (-111, 31.3), (-114.8, 32.5), (-117.1, 32.5), (-118.5, 34), (-120.6, 34.6), (-122.5, 37.7), (-124.2, 40.3),
             (-124.5, 42.8), (-124, 46.2)]
ALASKA = [(-168, 65.6), (-162, 70), (-156, 71.3), (-141, 69.7), (-141, 60), (-135, 58.5), (-130, 55.5), (-134, 56.5),
          (-140, 59.5), (-146, 60.5), (-151, 59), (-154, 57), (-158, 56), (-163, 54.8), (-160, 58.5), (-162, 60),
          (-165, 62), (-161, 64)]
CHINA = [(73.5, 39.5), (75, 37)] + list(reversed(_HIM)) + [
    (97, 28), (98.5, 24), (100, 21.5), (102, 22.4), (105.5, 23.2), (108, 21.7), (109.5, 21.5), (111, 21.2), (113, 22.2),
    (117, 23.5), (120, 27), (122, 30), (121.8, 32), (120, 35), (119, 37.5), (122.5, 37), (121, 38.8), (121.5, 40.5),
    (124.2, 40), (126, 41.6), (128.5, 42), (130.5, 42.5), (131, 44.5), (133, 48), (135, 48.4), (131, 47.7), (130, 48.5),
    (127.5, 50), (125.5, 53), (122, 53.5), (120, 52), (117.5, 49.7), (116, 49.8), (115.5, 47.8), (119.5, 46.7),
    (112, 45), (111.5, 43.5), (105, 41.8), (97, 42.7), (95, 44.2), (91, 45.2), (90.5, 47.6), (87.5, 49.2), (85, 47),
    (83, 47.2), (82.5, 45.2), (80.5, 45), (80, 42.5), (77, 41), (74, 40.5)]
# CHINA parte da (73.5,39.5),(75,37) e percorre _HIM al contrario fino a (97,28): la prima occorrenza di (97,28) va tolta.
CHINA = CHINA[:2 + len(_HIM)] + CHINA[2 + len(_HIM) + 1:]
INDIA = [(68.2, 23.7), (70, 21), (72.8, 21), (73, 17), (76, 10), (77.5, 8), (80, 10), (80.5, 15.5), (84, 18), (86.5, 20),
         (88.5, 21.8), (91.8, 22.6), (93, 23.5), (94.5, 25)] + _HIM + [
    (78.5, 35), (77, 35.5), (75, 34.5), (74, 34), (74, 31), (71.5, 28), (70, 27.5), (70.2, 25)]
GERMANY = [(5.9, 50.8), (6.4, 53.5), (7, 53.7), (8.6, 53.9), (8.6, 55), (10, 54.5), (12, 54.4), (14.2, 53.9), (14.8, 51),
           (12, 50.2), (13.8, 48.8), (13, 47.5), (10.5, 47.5), (7.6, 47.6), (8.2, 49), (6.3, 49.5)]
JAPAN = {
    "honshu": [(130.9, 34.0), (132.5, 35.5), (134.5, 35.6), (136.0, 36.0), (136.8, 37.3), (138.5, 37.5), (139.8, 39.8),
               (140.0, 41.3), (141.2, 41.4), (141.9, 40.0), (141.5, 38.3), (140.9, 36.8), (140.8, 35.7), (139.8, 35.1),
               (137.5, 34.6), (136.8, 34.4), (135.6, 33.5), (135.2, 34.3), (133.5, 34.3), (131.5, 33.9)],
    "hokkaido": [(140.0, 42.5), (140.4, 43.3), (141.4, 45.3), (142.5, 44.5), (145.3, 44.2), (145.3, 43.2), (143.3, 42.0),
                 (141.5, 42.5), (140.4, 41.9)],
    "kyushu": [(129.6, 33.3), (130.3, 33.9), (131.0, 33.7), (131.9, 33.3), (131.6, 31.6), (130.7, 31.0), (130.2, 32.0)],
    "shikoku": [(132.5, 33.5), (134.0, 34.2), (134.7, 33.7), (133.4, 33.0)],
}
SOUTH_KOREA_W = [(126.65, 37.77), (126.45, 37.65), (126.6, 37.45), (126.7, 37.1), (126.9, 36.9), (126.4, 36.9),
                 (126.15, 36.7), (126.4, 36.2), (126.55, 35.95), (126.7, 35.8), (126.5, 35.45), (126.4, 35.0), (126.3, 34.7),
                 (126.5, 34.35), (127.0, 34.45), (127.45, 34.6), (127.9, 34.8), (128.4, 34.85), (128.8, 35.05), (129.15, 35.25),
                 (129.4, 35.55), (129.4, 36.0), (129.5, 36.5), (129.3, 37.0), (129.0, 37.55), (128.7, 38.0), (128.37, 38.62),
                 (128.0, 38.3), (127.5, 38.3), (127.1, 37.95)]


def build_world_areas() -> None:
    us = [rnd(wring(US_CONTIG)), rnd(wring(ALASKA))]
    register("world", "united-states", us, wp(-98, 38.5))
    register("world", "china", [rnd(wring(CHINA))], wp(103.5, 35.2))
    register("world", "india", [rnd(wring(INDIA))], wp(79.5, 21.5))
    ger = wring(GERMANY)
    register("world", "germany", [grow(ger, 1.7, centroid(ger))], wp(10.2, 51.2))
    jp_c = wp(137.5, 37.5)
    jp = [grow(wring(r), 1.5, jp_c) for r in JAPAN.values()]
    jp = [[(x + 26, y - 4) for x, y in r] for r in jp]
    register("world", "japan", jp, centroid(jp[0]))
    kr = wring(SOUTH_KOREA_W)
    kr_c = centroid(kr)
    register("world", "south-korea", [[(x - 3, y + 6) for x, y in grow(kr, 2.3, kr_c)]], (kr_c[0] - 3, kr_c[1] + 6))


def build_world() -> Svg:
    rng = random.Random(7101)
    svg = Svg(WW, WH, "Solo Leveling · Earth (schematic) / Terra (schema)", CREDIT)
    bg(svg, "#191b3b", "#0a0b14")
    graticule(svg, WW / 24, WH / 15)
    # equatore e tropici, appena accennati
    for lat, op in ((0, 0.4), (23.4, 0.18), (-23.4, 0.18)):
        y = wp(0, lat)[1]
        svg.add(f'<path d="M0,{f(y)} H{WW}" stroke="{HIGH}" stroke-width="1.2" stroke-dasharray="3 9" opacity="{op}"/>')

    # anelli di Gate decorativi negli oceani
    gate_symbol(svg, "gt", 60, ACCENT)
    for x, y, k in ((300, 760, 1.0), (1560, 900, 1.3), (880, 880, 0.8), (130, 250, 0.7)):
        svg.add(f'<use href="#gt" transform="translate({x} {y}) scale({k})" opacity="0.28"/>')
        DECOR_CIRCLES.setdefault("world", []).append((x, y, 60 * k))

    lands = [AMERICAS, EURASIA, AFRICA, AUSTRALIA, GREENLAND] + list(ISLANDS.values())
    plane = [rnd(wring(l)) for l in lands]
    LAND_RINGS["world"] = plane
    for pts in plane:
        svg.add(f'<path d="{poly(pts)}" fill="{LAND}" stroke="{LAND_EDGE}" stroke-width="1.6" stroke-linejoin="round"/>')
    # granulosità sulle terre (stelle di mana)
    big = plane[:5]
    svg.add(dots(rng, (0, 0, WW, WH), 900, "#aab3ff", (0.6, 1.5), lambda x, y: any(pip(x, y, p) for p in big), (0.1, 0.35)))

    build_world_areas()
    tint = {"south-korea": ACCENT, "japan": HIGH, "united-states": PRIMARY, "china": PRIMARY, "india": PRIMARY,
            "germany": HIGH}
    for key in ("united-states", "china", "india", "germany", "japan", "south-korea"):
        c = tint[key]
        hero = key == "south-korea"
        svg.add(f'<path d="{area_path(key)}" fill="{c}" fill-opacity="{0.78 if hero else 0.5}" stroke="{LIGHT if hero else "#c9cdfa"}" '
                f'stroke-width="{2.4 if hero else 1.8}" stroke-linejoin="round"/>')

    names = {"united-states": ("Stati Uniti", "United States", 30, None), "china": ("Cina", "China", 30, (1545, 372)),
             "india": ("India", None, 24, None), "germany": ("Germania", "Germany", 20, (1040, 168)),
             "japan": ("Giappone", "Japan", 22, (1868, 468)), "south-korea": ("Corea del Sud", "South Korea", 20, (1690, 508))}
    for key, (it, en, size, pos) in names.items():
        x, y = pos or AREA_LABELS[key]
        draw_label(svg, key, x, y, it, en, size, leader=key in ("germany", "japan", "south-korea"), spacing=2)

    vignette(svg)
    hud_frame(svg)
    svg.add(sys_plaque(300, 966, 470, 112, "Terra", "Mappa schematica · Schematic map"))
    svg.add(compass(1880, 100, 40, ACCENT, DEEP, HIGH))
    DECOR_BOXES["world"] = [(300 - 235, 966 - 56, 300 + 235, 966 + 56), (1880 - 50, 100 - 60, 1880 + 50, 100 + 50),
                            (560, 1070, 1880, 1100)]
    svg.add(text(1220, 1090, "Schema indicativo AniMapVerse: contorni e proporzioni non sono canonici; i paesi piccoli sono ingranditi · "
                              "Indicative AniMapVerse schematic: outlines are not canon; small countries are enlarged",
                 size=15, fill="#c9cfdd", family=DISPLAY, italic=True, halo=INK, halo_w=3))
    return svg


# =============================================================================
# LIVELLO 2 · COREA DEL SUD (1000 × 1000)
# =============================================================================
KW, KH = 1000, 1000
KS = 140.0


def kp(lon: float, lat: float) -> Pt:
    return ((lon - 123.39) * KS * 0.81, (39.6 - lat) * KS)


def kchain(ll: list[Pt], seed: int, rough: float = 0.07, levels: int = 2) -> list[Pt]:
    return rnd(jagged([kp(*p) for p in ll], random.Random(seed), rough, levels, closed=False))


DMZ = [(126.65, 37.77), (127.1, 37.95), (127.5, 38.3), (128.0, 38.3), (128.37, 38.62)]
SK_COAST = [(126.65, 37.77), (126.45, 37.65), (126.6, 37.45), (126.7, 37.1), (126.9, 36.9), (126.4, 36.9), (126.15, 36.7),
            (126.4, 36.2), (126.55, 35.95), (126.7, 35.8), (126.5, 35.45), (126.4, 35.0), (126.3, 34.7), (126.5, 34.35),
            (127.0, 34.45), (127.45, 34.6), (127.9, 34.8), (128.4, 34.85), (128.8, 35.05), (129.15, 35.25), (129.4, 35.55),
            (129.4, 36.0), (129.5, 36.5), (129.3, 37.0), (129.0, 37.55), (128.7, 38.0), (128.37, 38.62)]
NK_E = [(128.37, 38.62), (128.6, 39.1), (128.7, 39.8)]
NK_W = [(124.5, 39.8), (124.9, 38.9), (125.3, 38.05), (126.1, 37.85), (126.65, 37.77)]
SEOUL_OFFS = [(-0.17, 0.02), (-0.05, 0.13), (0.10, 0.14), (0.18, 0.01), (0.12, -0.10), (-0.02, -0.13), (-0.14, -0.08)]
SEOUL_C = (127.0, 37.47)
SEOUL_K = 1.8


def build_korea_areas() -> dict[str, list[Pt]]:
    dmz = [kp(*p) for p in DMZ]
    coast = kchain(SK_COAST, 311)
    # il tratto DMZ è fatto di vertici condivisi con la Corea del Nord: nessun tremolio
    coast = coast[:len(coast)]
    sk = coast + list(reversed(dmz))[1:-1]
    nk = dmz + kchain(NK_E, 312) [1:] + kchain(NK_W, 313)[:-1]
    seoul = [kp(SEOUL_C[0] + dx * SEOUL_K, SEOUL_C[1] + dy * SEOUL_K) for dx, dy in SEOUL_OFFS]
    jc = kp(126.55, 33.38)
    jeju = rnd(ellipse_pts(jc[0], jc[1], 0.45 * KS * 0.81 * 1.5, 0.19 * KS * 1.5, 24, random.Random(321), 0.05, rot=-6))
    register("korea", "korea-mainland", [sk], kp(128.2, 36.2))
    register("korea", "seoul", [seoul], (centroid(seoul)[0], centroid(seoul)[1]))
    register("korea", "jeju", [jeju], jc)
    return {"nk": rnd(nk)}


def mountain_symbols(svg: Svg) -> None:
    for i, (w, h) in enumerate(((46, 38), (36, 30), (56, 46))):
        svg.defs.append(
            f'<symbol id="mt{i}" overflow="visible"><path d="M{-w / 2},0 L0,{-h} L{w / 2},0 Z" fill="#4b5399" stroke="#1a1d3d" '
            f'stroke-width="1.4" stroke-linejoin="round"/><path d="M0,{-h} L{w / 2},0 L{w * 0.08},0 Z" fill="#2c3170" opacity="0.9"/>'
            f'<path d="M0,{-h} L{-w * 0.14},{-h * 0.68} L{w * 0.02},{-h * 0.6} L{w * 0.14},{-h * 0.7} Z" fill="#dfe3ff" opacity="0.85"/></symbol>')


def build_korea() -> Svg:
    rng = random.Random(7102)
    svg = Svg(KW, KH, "Solo Leveling · South Korea (schematic) / Corea del Sud (schema)", CREDIT)
    bg(svg, "#171a3a", "#090a12")
    graticule(svg, 100, 100, 0.1)
    extra = build_korea_areas()
    sk = AREAS["korea-mainland"][1][0]
    nk = extra["nk"]

    # terra della Corea del Nord, spenta (vicino parziale ai bordi, nessun dettaglio)
    svg.add(f'<path d="{poly(nk)}" fill="#1b1e3b" stroke="#4a4f94" stroke-width="2" stroke-dasharray="10 7" stroke-linejoin="round"/>')
    svg.add(dots(rng, (0, 0, KW, 330), 120, "#8a93ff", (0.6, 1.3), lambda x, y: pip(x, y, nk), (0.08, 0.25)))

    # terra della Corea del Sud
    svg.add(f'<path d="{poly(sk)}" fill="#30387a" fill-opacity="0.55" stroke="{ACCENT}" stroke-width="10" stroke-opacity="0.18" stroke-linejoin="round"/>')
    svg.add(f'<path d="{poly(sk)}" fill="{LAND}" stroke="{ACCENT}" stroke-width="3" stroke-linejoin="round"/>')
    svg.add(dots(rng, (300, 240, 800, 800), 520, "#aab3ff", (0.7, 1.7), lambda x, y: pip(x, y, sk), (0.1, 0.35)))

    # fiumi (indicativi, non nominati)
    han = [kp(127.9, 37.45), kp(127.45, 37.5), kp(127.1, 37.52), kp(126.85, 37.58), kp(126.6, 37.72)]
    geum = [kp(127.75, 36.0), kp(127.4, 36.2), kp(127.0, 36.0), kp(126.7, 35.95)]
    nak = [kp(128.7, 36.9), kp(128.55, 36.3), kp(128.4, 35.6), kp(128.6, 35.3), kp(128.8, 35.05)]
    yeong = [kp(126.9, 35.3), kp(126.65, 35.0), kp(126.5, 34.7)]
    for r in (han, geum, nak, yeong):
        d = smooth([(round(x, 1), round(y, 1)) for x, y in r], closed=False)
        svg.add(f'<path d="{d}" fill="none" stroke="{ACCENT}" stroke-width="3.2" stroke-linecap="round" opacity="0.65"/>')

    # montagne: dorsale orientale (Taebaek), Sobaek e massiccio meridionale
    mountain_symbols(svg)
    ridge = [(128.3, 38.1), (128.45, 37.85), (128.6, 37.55), (128.78, 37.2), (128.88, 36.9), (128.85, 36.55), (128.85, 36.2),
             (128.7, 35.85), (128.35, 36.15), (128.05, 36.0), (127.85, 35.75), (127.7, 35.4), (127.45, 35.3), (127.15, 35.1),
             (127.5, 36.6), (127.9, 37.1), (127.75, 37.55), (128.1, 37.7)]
    pts = []
    for lon, lat in ridge:
        x, y = kp(lon, lat)
        pts.append((x + rng.uniform(-8, 8), y + rng.uniform(-8, 8)))
    # le montagne non coprono Seul né il suo bordo
    sc = centroid(AREAS["seoul"][1][0])
    out = ["<g>"]
    for x, y in sorted(pts, key=lambda p: p[1]):
        if not pip(x, y, sk) or math.hypot(x - sc[0], y - sc[1]) < 80:
            continue
        out.append(f'<use href="#mt{rng.randrange(3)}" x="{f(x)}" y="{f(y)}"/>')
    out.append("</g>")
    svg.add(out)

    # Seul (una sola area) e Jeju
    seoul, jeju = AREAS["seoul"][1][0], AREAS["jeju"][1][0]
    svg.add(f'<path d="{poly(jeju)}" fill="{ACCENT}" fill-opacity="0.18" stroke="{ACCENT}" stroke-width="9" stroke-opacity="0.2" stroke-linejoin="round"/>')
    svg.add(f'<path d="{poly(jeju)}" fill="{LAND}" stroke="{ACCENT}" stroke-width="3" stroke-linejoin="round"/>')
    jc = AREA_LABELS["jeju"]
    svg.add(f'<use href="#mt2" x="{jc[0]}" y="{jc[1] + 14}"/>')
    svg.add(f'<path d="{poly(seoul)}" fill="{PRIMARY}" fill-opacity="0.65" stroke="{LIGHT}" stroke-width="2.6" stroke-linejoin="round"/>')
    svg.add(f'<path d="{poly([(x, y) for x, y in seoul])}" fill="none" stroke="{ACCENT}" stroke-width="1" stroke-dasharray="4 5" opacity="0.7" transform="translate(0 0)"/>')

    # etichette
    sx, sy = AREA_LABELS["seoul"]
    draw_label(svg, "seoul", 262, sy - 4, "Seul", "Seoul", 26, leader=True)
    draw_label(svg, "jeju", jc[0] + 120, jc[1] - 6, "Jeju", "Jeju Island", 22, leader=True)
    draw_label(svg, "korea-mainland", 800, 536, "Corea del Sud", "South Korea", 20, color="#c9cdfa", spacing=3)
    svg.add(region_label(560, 80, "Corea del Nord", sub="North Korea", size=22, color="#8a93e6", halo=INK, family=DISPLAY, spacing=4))
    note_text("korea", "north-korea", 560, 80, "Corea del Nord", "North Korea", 22, 4)

    vignette(svg)
    hud_frame(svg)
    svg.add(sys_plaque(770, 880, 380, 96, "Corea del Sud", "Mappa schematica · Schematic map"))
    svg.add(compass(910, 100, 36, ACCENT, DEEP, HIGH))
    svg.add(text(500, 958, "Schema indicativo AniMapVerse: coste e proporzioni non sono canoniche; Seul e Jeju sono ingrandite",
                 size=13, fill="#c9cfdd", family=DISPLAY, italic=True, halo=INK, halo_w=3))
    svg.add(text(500, 976, "Indicative schematic: coasts and proportions are not canon; Seoul and Jeju are enlarged",
                 size=13, fill="#c9cfdd", family=DISPLAY, italic=True, halo=INK, halo_w=3))
    return svg


# =============================================================================
# LIVELLO 3 · DUNGEON E ALTRI MONDI (1400 × 1000) — mappa NARRATIVA, non geografica
# =============================================================================
DW, DH = 1400, 1000
ZONES = {  # chiave: (cx, cy, rx, ry, rot, seed, fill, edge)
    "double-dungeon": (235, 520, 205, 175, -6, 401, "#252b57", ACCENT),
    "demon-castle": (675, 500, 205, 170, 4, 402, "#33194a", HIGH),
    "red-gate": (1150, 655, 205, 165, -4, 403, "#4a1626", "#f87171"),
    "chaos-world": (1085, 205, 300, 140, 3, 404, "#141235", PRIMARY),
    "earth": (700, 840, 108, 100, 0, 405, "#10364a", ACCENT),
}


def build_dungeon_areas() -> dict[str, list[Pt]]:
    rings = {}
    for key, (cx, cy, rx, ry, rot, seed, _, _) in ZONES.items():
        rng = random.Random(seed)
        base = ellipse_pts(cx, cy, rx, ry, 14, rng, 0.05, rot)
        ring = rnd(jagged(base, rng, 0.05, 2))
        rings[key] = ring
        register("dungeons", key, [ring], (cx, cy))
    return rings


def boundary_toward(ring: list[Pt], c: Pt, target: Pt, margin: float = 0.0) -> Pt:
    """Punto sul bordo della zona, lungo il segmento centro → bersaglio."""
    dx, dy = target[0] - c[0], target[1] - c[1]
    ln = math.hypot(dx, dy)
    ux, uy = dx / ln, dy / ln
    t = 0.0
    while pip(c[0] + ux * (t + 1), c[1] + uy * (t + 1), ring):
        t += 1
    t += margin
    return (c[0] + ux * t, c[1] + uy * t)


def build_dungeons() -> Svg:
    rng = random.Random(7103)
    svg = Svg(DW, DH, "Solo Leveling · Dungeons and other worlds (narrative layout) / Dungeon e altri mondi (schema narrativo)", CREDIT)
    bg(svg, "#14163a", "#08090f")
    graticule(svg, 100, 100, 0.07)
    rings = build_dungeon_areas()
    gate_symbol(svg, "gt", 26, ACCENT)
    gate_symbol(svg, "gtr", 26, "#f87171")
    gate_symbol(svg, "gtp", 26, HIGH)

    # il "vuoto" attorno alle zone: stelle sparse
    svg.add(dots(rng, (0, 0, DW, DH), 260, "#c9cdfa", (0.5, 1.3), None, (0.1, 0.4)))

    # collegamenti dalla Terra (Gate → dungeon): linee tratteggiate, disegnate sotto le zone
    ec = (ZONES["earth"][0], ZONES["earth"][1])
    links = {"double-dungeon": ((420, 780), ACCENT, "#gt"), "demon-castle": ((690, 640), HIGH, "#gtp"),
             "red-gate": ((1000, 780), "#f87171", "#gtr")}
    ends: dict[str, tuple[Pt, Pt]] = {}
    for key, (via, col, sym) in links.items():
        zc = (ZONES[key][0], ZONES[key][1])
        a = boundary_toward(rings["earth"], ec, zc, 6)
        b = boundary_toward(rings[key], zc, ec, 6)
        ends[key] = (a, b)
        d = smooth([a, via, b], closed=False)
        svg.add(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="7" opacity="0.14" stroke-linecap="round"/>')
        svg.add(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="2.6" stroke-dasharray="3 9" stroke-linecap="round" opacity="0.9"/>')

    # zone
    for key in ("chaos-world", "double-dungeon", "demon-castle", "red-gate", "earth"):
        _, _, _, _, _, _, fill, edge = ZONES[key]
        ring = rings[key]
        svg.add(f'<path d="{poly(ring)}" fill="{edge}" fill-opacity="0.12" stroke="{edge}" stroke-width="14" stroke-opacity="0.16" stroke-linejoin="round"/>')
        svg.add(f'<path d="{poly(ring)}" fill="{fill}" stroke="{edge}" stroke-width="3" stroke-linejoin="round"/>')

    # Mondo del Caos: nebulosa, stelle, spirali e una crepa verso il vuoto
    ch = rings["chaos-world"]
    cx, cy = ZONES["chaos-world"][:2]
    ng = svg.gradient("neb", [(0, PRIMARY, 0.55), (0.6, "#3a2a9a", 0.18), (1, "#141235", 0)], "radial", 'cx="50%" cy="50%" r="50%"')
    svg.add(f'<ellipse cx="{cx}" cy="{cy}" rx="250" ry="105" fill="{ng}"/>')
    svg.add(dots(rng, (cx - 300, cy - 140, cx + 300, cy + 140), 320, "#e8ecff", (0.6, 1.8), lambda x, y: pip(x, y, ch), (0.25, 0.9)))
    for k, (rr, a0) in enumerate(((50, 20), (90, 60), (130, 100))):
        pts = [(cx + math.cos(math.radians(a0 + t * 14)) * (rr + t * 3) * 1.6, cy + math.sin(math.radians(a0 + t * 14)) * (rr + t * 3) * 0.7)
               for t in range(0, 22)]
        svg.add(f'<path d="{smooth(rnd(pts), closed=False)}" fill="none" stroke="{HIGH}" stroke-width="2" opacity="{0.55 - k * 0.12:.2f}"/>')
    svg.add(f'<use href="#gtp" transform="translate({cx + 150} {cy - 20}) scale(1.6)" opacity="0.6"/>')

    # Doppio Dungeon / Tempio di Cartenon: pavimento a lastre, colonnato, tempio a gradoni
    dd = rings["double-dungeon"]
    dcx, dcy = ZONES["double-dungeon"][:2]
    svg.defs.append(f'<clipPath id="ddc"><path d="{poly(dd)}"/></clipPath>')
    tiles = []
    for x in range(int(dcx - 220), int(dcx + 221), 34):
        tiles.append(f"M{x},{dcy - 190} V{dcy + 190}")
    for y in range(int(dcy - 190), int(dcy + 191), 34):
        tiles.append(f"M{dcx - 220},{y} H{dcx + 220}")
    svg.add(f'<g clip-path="url(#ddc)"><path d="{" ".join(tiles)}" stroke="{ACCENT}" stroke-width="1" opacity="0.2" fill="none"/></g>')
    svg.defs.append('<symbol id="col" overflow="visible"><rect x="-6" y="-26" width="12" height="26" fill="#8f9ad8" stroke="#1a1d3d" stroke-width="1.4"/>'
                    '<rect x="-9" y="-30" width="18" height="6" fill="#b7c0f0" stroke="#1a1d3d" stroke-width="1.2"/>'
                    '<rect x="-9" y="-2" width="18" height="4" fill="#6f78bb" stroke="#1a1d3d" stroke-width="1"/></symbol>')
    cols = ["<g>"]
    for row in range(3):
        for side in (-1, 1):
            for i in range(5):
                x = dcx + side * (105 + row * 32)
                y = dcy - 70 + i * 48
                if pip(x, y, dd) and pip(x + side * 12, y, dd):
                    cols.append(f'<use href="#col" x="{x}" y="{y}"/>')
    cols.append("</g>")
    svg.add(cols)
    # tempio a gradoni al centro
    tx, ty = dcx, dcy + 52
    for i, (w, h) in enumerate(((120, 22), (92, 22), (64, 22), (36, 26))):
        svg.add(f'<rect x="{f(tx - w / 2)}" y="{f(ty - 18 - i * 22)}" width="{w}" height="{h}" fill="{shade("#7f8ad0", -0.05 * i)}" '
                f'stroke="#1a1d3d" stroke-width="1.6"/>')
    svg.add(f'<path d="M{tx - 22},{ty - 18 - 3 * 22 - 4} L{tx},{ty - 18 - 3 * 22 - 38} L{tx + 22},{ty - 18 - 3 * 22 - 4} Z" fill="#b7c0f0" stroke="#1a1d3d" stroke-width="1.6" stroke-linejoin="round"/>')
    svg.add(f'<use href="#gt" transform="translate({tx} {ty + 12}) scale(0.8)" opacity="0.75"/>')

    # Castello del Demone
    dm = rings["demon-castle"]
    mcx, mcy = ZONES["demon-castle"][:2]
    svg.add(dots(rng, (mcx - 210, mcy - 170, mcx + 210, mcy + 170), 200, HIGH, (0.7, 1.6), lambda x, y: pip(x, y, dm), (0.1, 0.35)))
    svg.add(castle(mcx, mcy + 40, 1.5, wall="#5a4682", roof="#22103a", stroke="#10061c", flag=HIGH))
    spikes = []
    for i in range(-5, 6):
        x = mcx + i * 32
        spikes.append(f"M{x - 9},{mcy + 64} L{x},{mcy + 64 - 20 - (i % 3) * 7} L{x + 9},{mcy + 64}")
    svg.add(f'<path d="{" ".join(spikes)}" fill="#22103a" stroke="#10061c" stroke-width="1.4" stroke-linejoin="round"/>')

    # Red Gate: cristalli di ghiaccio sul rosso, anello del Gate al centro
    rg = rings["red-gate"]
    rcx, rcy = ZONES["red-gate"][:2]
    svg.defs.append('<symbol id="crys" overflow="visible"><path d="M0,-18 L5,-5 L18,0 L5,5 L0,18 L-5,5 L-18,0 L-5,-5 Z" fill="#fde2e2" fill-opacity="0.85" '
                    'stroke="#7f1d1d" stroke-width="1.2" stroke-linejoin="round"/></symbol>')
    ringpts = scatter(rng, 46, (rcx - 205, rcy - 165, rcx + 205, rcy + 165),
                      lambda x, y: pip(x, y, rg) and math.hypot(x - rcx, y - rcy) > 70 and not (y > rcy + 92 and abs(x - rcx) < 120), mind=34)
    cr = ["<g>"]
    for x, y in sorted(ringpts, key=lambda p: p[1]):
        cr.append(f'<use href="#crys" transform="translate({f(x)} {f(y)}) scale({rng.uniform(0.35, 0.8):.2f})"/>')
    cr.append("</g>")
    svg.add(cr)
    svg.add(f'<use href="#gtr" transform="translate({rcx} {rcy}) scale(2.2)"/>')

    # Terra: anello del Gate grande e piccoli segnali
    ex, ey = ec
    svg.add(f'<use href="#gt" transform="translate({ex} {ey}) scale(3.1)" opacity="0.9"/>')
    for key in links:
        a, b = ends[key]
        sym = links[key][2]
        svg.add(f'<use href="{sym}" x="{f(a[0])}" y="{f(a[1])}"/>')
        svg.add(f'<use href="{sym}" x="{f(b[0])}" y="{f(b[1])}"/>')

    # etichette (nomi propri: inglese principale, italiano in sottotitolo)
    labs = {
        "double-dungeon": ("Double Dungeon", "Doppio Dungeon · Cartenon Temple", (dcx, dcy - 122), 26),
        "demon-castle": ("Demon Castle", "Castello del Demone", (mcx, mcy + 116), 26),
        "red-gate": ("Red Gate", "Dungeon del Red Gate", (rcx, rcy + 112), 26),
        "chaos-world": ("Chaos World", "Mondo del Caos", (cx - 130, cy - 40), 30),
        "earth": ("Earth", "Terra · Gate", (548, ey + 76), 24),
    }
    for key, (main, sub, (lx, ly), size) in labs.items():
        draw_label(svg, key, lx, ly, main, sub, size)

    vignette(svg)
    hud_frame(svg)
    svg.add(sys_plaque(335, 100, 420, 104, "Dungeon e altri mondi", "Schema narrativo · Narrative layout"))
    svg.add(text(700, 972, "Schema NARRATIVO AniMapVerse, non una geografia: posizioni e distanze non hanno significato · "
                           "AniMapVerse NARRATIVE layout, not geography: positions and distances carry no meaning",
                 size=14, fill="#c9cfdd", family=DISPLAY, italic=True, halo=INK, halo_w=3))
    return svg


# =============================================================================
# Geometria esportata (batch dei confini) + anteprima
# =============================================================================
GEOMETRY_TS = "boundaryGeometry.ts"


def write_boundary_geometry() -> None:
    path = os.path.join(ROOT, "src", "data", WORLD_DIR, GEOMETRY_TS)
    keys = list(AREAS)
    lines = [
        "/**",
        " * GENERATO da `python3 scripts/mapgen/sololeveling.py` (non modificare a mano).",
        " * Geometria SCHEMATICA delle aree dei tre livelli (stessi poligoni e stesse etichette disegnati negli SVG).",
        " * I contorni sono indicativi, non canonici; i paesi piccoli, Seul e Jeju sono ingranditi. Il livello",
        " * `sl-map-dungeons` è un layout narrativo, non geografia.",
        " */",
        "export type SlAreaKey =",
        *[f"  | '{k}'" for k in keys[:-1]],
        f"  | '{keys[-1]}';",
        "",
        "export const SL_AREA_GEOMETRY: Record<",
        "  SlAreaKey,",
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


def _edge_dist(x: float, y: float, ring: list[Pt]) -> float:
    best = 1e9
    for (ax, ay), (bx, by) in zip(ring, ring[1:] + ring[:1]):
        dx, dy = bx - ax, by - ay
        t = 0.0 if dx == dy == 0 else max(0.0, min(1.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = min(best, math.hypot(x - ax - t * dx, y - ay - t * dy))
    return best


LEVEL_SIZE = {"world": (WW, WH), "korea": (KW, KH), "dungeons": (DW, DH)}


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
    """Regole dei pin (da chiamare DOPO aver costruito i livelli, che registrano etichette e punti-guida):
    1. ogni luogo ha un pin e ogni pin ha la sua area dichiarata (`PIN_AREA`), sullo stesso livello;
    2. il pin sta dentro i poligoni della SUA area, a ≥ PIN_EDGE_MIN dal bordo;
    3. il pallino sta a ≥ PIN_LABEL_CLEAR dal testo disegnato nell'SVG e a ≥ PIN_DOT_CLEAR dai punti-guida;
    4. due pin dello stesso livello distano ≥ MIN_PIN_GAP;
    5. pin SIMBOLICO (`PIN_AREA[id] is None`, es. i Gate): niente area; dentro la cornice (≥ SYMBOLIC_FRAME dai bordi),
       fuori da ogni terra e area del livello e a ≥ SYMBOLIC_CLEAR da terre, aree, anelli di Gate decorativi, targa,
       bussola e nota a piè di mappa (le regole 3 e 4 valgono comunque);
    6. a ogni zoom di fit di `LABEL_FIT_ZOOMS` (320-390 · 768 · 1366 px) i riquadri dei pin e dei cluster (quelli che il
       motore formerebbe) non si sovrappongono (`label_overlaps`)."""
    errs: list[str] = []
    if set(PINS) != set(PIN_AREA):
        errs.append(f"PINS e PIN_AREA non coincidono: {sorted(set(PINS) ^ set(PIN_AREA))}")
    for level, pins in PINS_BY_LEVEL.items():
        for pid, (x, y) in pins.items():
            key = PIN_AREA[pid]
            if key is None:
                w, h = LEVEL_SIZE[level]
                if not (SYMBOLIC_FRAME <= x <= w - SYMBOLIC_FRAME and SYMBOLIC_FRAME <= y <= h - SYMBOLIC_FRAME):
                    errs.append(f"{pid} {(x, y)}: fuori dalla cornice (margine {SYMBOLIC_FRAME})")
                lands = [r for lv, rs in AREAS.values() if lv == level for r in rs] + LAND_RINGS.get(level, [])
                for r in lands:
                    if pip(x, y, r) or _edge_dist(x, y, r) < SYMBOLIC_CLEAR:
                        errs.append(f"{pid} {(x, y)}: a meno di {SYMBOLIC_CLEAR:.0f} da una terra/area")
                        break
                for cx, cy, cr in DECOR_CIRCLES.get(level, []):
                    if math.hypot(x - cx, y - cy) < cr + SYMBOLIC_CLEAR:
                        errs.append(f"{pid} {(x, y)}: su un anello di Gate decorativo ({cx:.0f}, {cy:.0f})")
                for x0, y0, x1, y1 in DECOR_BOXES.get(level, []):
                    if math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1)) < SYMBOLIC_CLEAR:
                        errs.append(f"{pid} {(x, y)}: su targa/bussola/nota ({x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f})")
            else:
                lv, rings = AREAS[key]
                if lv != level:
                    errs.append(f"{pid}: l'area {key} è del livello {lv}, il pin è in {level}")
                    continue
                if not any(pip(x, y, r) for r in rings):
                    errs.append(f"{pid} {(x, y)}: fuori dall'area {key}")
                elif min(_edge_dist(x, y, r) for r in rings if pip(x, y, r)) < PIN_EDGE_MIN:
                    errs.append(f"{pid} {(x, y)}: a meno di {PIN_EDGE_MIN} dal bordo di {key}")
            for name, x0, y0, x1, y1 in LABEL_BOXES.get(level, []):
                d = math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))
                if d < PIN_LABEL_CLEAR:
                    errs.append(f"{pid} {(x, y)}: sul testo dell'etichetta '{name}' (distanza {d:.0f})")
            for dx, dy in LEADER_DOTS.get(level, []):
                if math.hypot(x - dx, y - dy) < PIN_DOT_CLEAR:
                    errs.append(f"{pid} {(x, y)}: sul punto-guida ({dx:.0f}, {dy:.0f})")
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


if __name__ == "__main__":
    outputs = (("world", build_world, "sololeveling-world-map.svg", WW, WH),
               ("korea", build_korea, "sololeveling-korea-map.svg", KW, KH),
               ("dungeons", build_dungeons, "sololeveling-dungeons-map.svg", DW, DH))
    built = [(level, builder(), fname, w, h) for level, builder, fname, w, h in outputs]
    check_pins()
    for level, svg, fname, w, h in built:
        svg.save(out_path(WORLD_DIR, fname))
        preview(svg.path, PINS_BY_LEVEL[level], w, h)
    write_boundary_geometry()
    apply_pins(WORLD_DIR, PINS)
    print("\nAree (livello · chiave · label x,y):")
    for k, (lv, rings) in AREAS.items():
        print(f"  {LEVEL_IDS[lv]:<20} {k:<16} label=({AREA_LABELS[k][0]}, {AREA_LABELS[k][1]})  anelli={len(rings)}")
