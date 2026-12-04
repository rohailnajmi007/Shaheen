"""Builds the VIP flying sprites (owner 2026-12-04) from the owner's art, with the same
cutting as the 1965 jets (tools/make_1965_sprites.py: gear legs, moving tailplane).

    python tools/make_vip_sprites.py            # all
    python tools/make_vip_sprites.py a321       # one
(needs Pillow; run from the project root)

The art is docs/reference/<name>_vip_source.png. The C-130, Phenom 100 and Gulfstream
face left (flipped; their titles, serials and flags flipped back so they read); the
Falcon 20 and A321 already face right (flip: False). Positions are SOURCE px. The
C-130's wheels slide straight up into their pods (slide) instead of swinging up.
"""
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))
from make_1965_sprites import build  # noqa: E402

CONFIGS = {
    # Embraer Phenom 100 (12.8 m): the smallest; drawn about 2x like the fighters.
    "phenom": {
        "src": "docs/reference/phenom_vip_source.png",
        "display_width": 100,
        "erase": [],
        "unflip": [(266, 128, 394, 145), (604, 99, 662, 116), (632, 72, 667, 95)],
        "parts": [
            {"name": "gear_nose", "kind": "leg", "rect": (120, 219, 153, 271), "hinge": (135, 214), "dir": "aft", "deg": 95},
            {"name": "gear_main", "kind": "leg", "rect": (388, 229, 436, 271), "hinge": (412, 220), "dir": "fwd", "deg": 90},
        ],
        "elevator": {"poly": [(650, 21), (735, 19), (782, 26), (782, 34), (700, 36), (652, 36)], "hinge": (700, 28)},
        "points": {"main_wheel_bottom": (418, 268), "nozzle": (580, 152), "beacon": (690, 24), "tail_light": (780, 29),
                   "nav_near": (420, 212), "landing": (62, 200)},
    },
    # Dassault Falcon 20 (17.2 m), faces right; the caption under it erased.
    "falcon20": {
        "src": "docs/reference/falcon20_vip_source.png",
        "flip": False,
        "display_width": 124,
        "erase": [(315, 290, 455, 317)],
        "parts": [
            {"name": "gear_main", "kind": "leg", "rect": (314, 222, 350, 271), "hinge": (332, 215), "dir": "fwd", "deg": 90},
            {"name": "gear_nose", "kind": "leg", "rect": (588, 221, 622, 271), "hinge": (604, 214), "dir": "aft", "deg": 95},
        ],
        "elevator": {"poly": [(31, 109), (70, 108), (140, 113), (140, 124), (70, 122), (31, 120)], "hinge": (92, 116)},
        "points": {"main_wheel_bottom": (332, 269), "nozzle": (178, 165), "beacon": (70, 38), "tail_light": (33, 114),
                   "nav_near": (420, 207), "landing": (718, 196)},
    },
    # Gulfstream IV-SP (26.9 m).
    "gulfstream": {
        "src": "docs/reference/gulfstream_vip_source.png",
        "display_width": 164,
        "erase": [],
        "unflip": [(184, 140, 309, 157), (672, 105, 723, 122), (703, 75, 732, 100)],
        "parts": [
            {"name": "gear_nose", "kind": "leg", "rect": (82, 211, 116, 263), "hinge": (98, 205), "dir": "aft", "deg": 95},
            {"name": "gear_main", "kind": "leg", "rect": (443, 221, 485, 263), "hinge": (463, 213), "dir": "fwd", "deg": 90},
        ],
        "elevator": {"poly": [(712, 33), (790, 29), (833, 34), (833, 41), (780, 47), (714, 50)], "hinge": (760, 40)},
        "points": {"main_wheel_bottom": (468, 262), "nozzle": (668, 150), "beacon": (722, 31), "tail_light": (832, 37),
                   "nav_near": (465, 206), "landing": (26, 190)},
    },
    # C-130 Hercules (29.8 m): four-blade props (drawn still in the art; spinning discs
    # are drawn over them in code: propDiscs). UI buttons at the top right erased.
    "c130": {
        "src": "docs/reference/c130_vip_source.png",
        "display_width": 190,
        "erase": [(655, 0, 811, 33)],
        "unflip": [(150, 219, 281, 237), (680, 142, 731, 163), (688, 108, 731, 138)],
        "parts": [
            {"name": "gear_nose", "kind": "leg", "rect": (133, 302, 197, 334), "hinge": (148, 300), "slide": 31},
            {"name": "gear_main", "kind": "leg", "rect": (352, 303, 440, 334), "hinge": (395, 300), "slide": 30},
        ],
        "elevator": {"poly": [(668, 201), (770, 199), (787, 200), (787, 209), (760, 212), (720, 213), (670, 214)], "hinge": (700, 207)},
        "points": {"main_wheel_bottom": (393, 331), "prop_near": (294, 218), "prop_far": (313, 214), "prop_top": (294, 170),
                   "beacon": (722, 36), "tail_light": (786, 204), "nav_near": (430, 196), "landing": (128, 268)},
    },
    # Airbus A321 (44.5 m), faces right: the biggest (drawn about 1.3x, not 2x, so it fits).
    "a321": {
        "src": "docs/reference/a321_vip_source.png",
        "flip": False,
        "display_width": 236,
        "erase": [],
        "parts": [
            {"name": "gear_main", "kind": "leg", "rect": (376, 209, 411, 249), "hinge": (395, 201), "dir": "fwd", "deg": 90},
            {"name": "gear_nose", "kind": "leg", "rect": (675, 208, 701, 249), "hinge": (688, 203), "dir": "aft", "deg": 95},
        ],
        "elevator": {"poly": [(29, 147), (50, 146), (80, 151), (119, 156), (121, 166), (80, 166), (45, 161), (29, 159)], "hinge": (80, 158)},
        "points": {"main_wheel_bottom": (393, 248), "nozzle": (335, 205), "beacon": (46, 36), "tail_light": (28, 153),
                   "nav_near": (470, 210), "landing": (770, 190)},
    },
}

# Nur Khan's board (owner's photo 2026-12-05: the base crest over HOME OF AIR MOBILITY on a
# plastered wall): the photo, cropped, becomes the face of a freestanding wall with a
# coping on top and a stone plinth. -> public/sprites/nurkhan_board_body.png
BOARD = {"src": "docs/reference/nurkhan_board_source.jpg", "crop": (40, 18, 600, 250), "width": 560,
         "coping": (8, (168, 160, 146)), "plinth": (22, (122, 114, 102))}


def board():
    from PIL import Image, ImageDraw
    b = BOARD
    face = Image.open(b["src"]).convert("RGBA").crop(b["crop"])
    face = face.resize((b["width"], round(face.height * b["width"] / face.width)), Image.LANCZOS)
    ch, cc = b["coping"]
    ph, pc = b["plinth"]
    W, H = face.width + 12, ch + face.height + ph
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(out)
    d.rectangle((0, 0, W - 1, ch - 1), fill=cc + (255,))
    d.rectangle((0, ch - 2, W - 1, ch - 1), fill=tuple(v - 30 for v in cc) + (255,))
    out.paste(face, (6, ch))
    d.rectangle((0, ch, 5, ch + face.height - 1), fill=tuple(v - 18 for v in cc) + (255,))
    d.rectangle((W - 6, ch, W - 1, ch + face.height - 1), fill=tuple(v - 18 for v in cc) + (255,))
    d.rectangle((0, H - ph, W - 1, H - 1), fill=pc + (255,))
    for x in range(0, W, 28):  # stone joints
        d.line((x, H - ph, x, H - 1), fill=tuple(v - 25 for v in pc) + (255,))
    d.line((0, H - ph // 2, W, H - ph // 2), fill=tuple(v - 25 for v in pc) + (255,))
    out.save("public/sprites/nurkhan_board_body.png")
    print("== nurkhan_board: %dx%d" % out.size)


if __name__ == "__main__":
    names = sys.argv[1:] or list(CONFIGS) + ["board"]
    for n in names:
        board() if n == "board" else build(n, CONFIGS[n])
