"""Builds the fifth-generation fighters (owner 2026-12-10: the J-35 and the KAAN, rumoured
for the PAF; air to air only, unlocked by the tutorial / Scramble) from the owner's art,
with the 1965 tool's cutting (tools/make_1965_sprites.py: gear legs that fold up, a
moving tailplane).

    python tools/make_5thgen_sprites.py          # both
    python tools/make_5thgen_sprites.py kaan     # one
(needs Pillow; run from the project root)

The art (docs/reference/<name>_source.png) is on white and already faces right (flip:
False). Positions are SOURCE px.
"""
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))
from make_1965_sprites import build  # noqa: E402

CONFIGS = {
    # Shenyang J-35 (about 17 m), twin engines, all-moving tailplane.
    "j35": {
        "src": "docs/reference/j35_source.png",
        "flip": False,
        "display_width": 132,
        "erase": [],
        "parts": [
            {"name": "gear_main", "kind": "leg", "rect": (284, 190, 331, 241), "hinge": (305, 188), "dir": "fwd", "deg": 90},
            {"name": "gear_nose", "kind": "leg", "rect": (499, 189, 557, 241), "hinge": (510, 188), "dir": "aft", "deg": 95},
        ],
        "elevator": {"poly": [(8, 146), (60, 143), (140, 140), (172, 143), (182, 150), (140, 156), (60, 158), (8, 156)], "hinge": (120, 148)},
        "points": {"main_wheel_bottom": (307, 239), "nozzle": (72, 150), "cockpit": (600, 100), "beacon": (130, 22),
                   "tail_light": (24, 151), "nav_near": (430, 160), "landing": (545, 200), "gun": (640, 140), "bay": (400, 185)},
    },
    # TAI KAAN (about 21 m); the caption under it erased.
    "kaan": {
        "src": "docs/reference/kaan_source.png",
        "flip": False,
        "display_width": 156,
        "erase": [(330, 262, 470, 305)],
        "parts": [
            {"name": "gear_main", "kind": "leg", "rect": (297, 200, 341, 251), "hinge": (320, 198), "dir": "fwd", "deg": 90},
            {"name": "gear_nose", "kind": "leg", "rect": (535, 197, 571, 251), "hinge": (553, 196), "dir": "aft", "deg": 95},
        ],
        "elevator": {"poly": [(10, 158), (60, 154), (120, 149), (175, 147), (200, 152), (190, 159), (120, 164), (60, 167), (10, 167)], "hinge": (140, 157)},
        "points": {"main_wheel_bottom": (320, 249), "nozzle": (82, 160), "cockpit": (640, 130), "beacon": (100, 32),
                   "tail_light": (36, 163), "nav_near": (440, 175), "landing": (590, 210), "gun": (680, 160), "bay": (420, 195)},
    },
}

if __name__ == "__main__":
    for n in sys.argv[1:] or list(CONFIGS):
        build(n, CONFIGS[n])
