"""Builds the helicopter sprites (owner 2026-12-10: Alouette III, Mi-17, Z-10ME, AW139)
from the owner's art, with the rotors taken off: the game draws them, turning
(src/render/heli.js), so they spin realistically.

    python tools/make_heli_sprites.py            # all four
    python tools/make_heli_sprites.py mi17       # one
    python tools/make_heli_sprites.py mi17 --debug   # also scratch <name>_debug.png
(needs Pillow; run from the project root)

The art (docs/reference/<name>_source.png) is on white and faces right. Each config, in
SOURCE px:
  erase  - boxes cleared to background first (the caption)
  main   - the main rotor: every opaque pixel in box is cut, except the keep boxes (the
           hub and mast, the antennas); hub = the rotor centre (x, height of the blades)
  tail   - the tail rotor: blades = (tip x, tip y, half width) segments from hub, cut;
           holes left in the tail boom / fin behind them are filled from the colours
           above and below (fill = the biggest gap filled, px)
  rotorDiaM - the real main rotor diameter: sets the scale (drawn twice true size, like
           the jets: texture px = metres x 2 x 16)
  white  - boxes where near-white is background too (gaps enclosed by the art)
  holes  - seed points: enclosed white flooded to background from there
  pivot_x - the main wheel's x (the aircraft origin; its y = the lowest wheel pixel)
Writes public/sprites/<name>_body.png (no rotors, for the game) and <name>_card.png (the
whole helicopter, rotors on, for the aircraft cards) and prints the texture-px numbers for
src/data/aircraft.js.
"""
import sys
import os
import math
from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(__file__))
from make_1965_sprites import remove_background  # noqa: E402

TEX_PER_M = 32  # 16 texture px per metre (texM = 1/16) x 2 (the art is drawn twice true size)

CONFIGS = {
    "alouette3": {
        "src": "docs/reference/alouette3_source.png",
        "erase": [(300, 268, 520, 313)],
        "main": {"box": (180, 40, 803, 105), "keep": [(470, 50, 512, 111), (700, 101, 732, 111)], "hub": (491, 74), "R": 292},
        "tail": {"hub": (95, 134), "blades": [(93, 74, 8), (45, 166, 8), (131, 159, 8)], "fill": 6},
        "white": [(196, 118, 382, 186)],  # the open tail boom frame: its gaps are white in the art
        "holes": [(80, 172), (126, 162), (113, 151), (120, 146), (91, 148), (130, 148), (138, 150), (142, 152)],
        "rotorDiaM": 11.0,
        "pivot_x": 432,
    },
    "mi17": {
        "src": "docs/reference/mi17_source.png",
        "erase": [(360, 285, 520, 321)],
        "main": {"box": (180, 30, 843, 104), "keep": [(476, 58, 534, 106)], "hub": (505, 80), "R": 300},
        "tail": {"hub": (83, 95), "blades": [(48, 43, 11), (152, 88, 11), (55, 155, 11)], "fill": 14},
        "rotorDiaM": 21.3,
        "pivot_x": 465,
    },
    "z10me": {
        "src": "docs/reference/z10me_source.png",
        "erase": [(330, 292, 520, 336)],
        "main": {"box": (180, 30, 837, 100), "keep": [(526, 60, 564, 101)], "hub": (545, 78), "R": 292},
        "tail": {"hub": (102, 95), "blades": [(127, 42, 8), (43, 80, 8), (77, 158, 8), (162, 113, 8)], "fill": 14},
        "rotorDiaM": 13.0,
        "pivot_x": 590,
    },
    "aw139": {
        "src": "docs/reference/aw139_source.png",
        "erase": [(360, 300, 520, 327)],
        "main": {"box": (180, 40, 852, 111), "keep": [(543, 68, 588, 114)], "hub": (565, 84), "R": 300},
        "tail": {"hub": (105, 99), "blades": [(112, 37, 8), (43, 88, 8), (165, 102, 8), (97, 153, 8)], "fill": 14},
        "rotorDiaM": 13.8,
        "pivot_x": 440,
    },
}


CARD_W = 480     # aircraft card picture width (px)
MIN_PIECE = 150  # loose bits of blade left after the cut (fewer px than this) are dropped


def is_bg_loose(p):
    r, g, b, a = p
    return min(r, g, b) > 200 and max(r, g, b) - min(r, g, b) < 30


def drop_specks(im, n):
    w, h = im.size
    px = im.load()
    seen = bytearray(w * h)
    for y0 in range(h):
        for x0 in range(w):
            if seen[y0 * w + x0] or not px[x0, y0][3]:
                continue
            comp, q = [], [(x0, y0)]
            seen[y0 * w + x0] = 1
            while q:
                x, y = q.pop()
                comp.append((x, y))
                for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
                    if 0 <= nx < w and 0 <= ny < h and not seen[ny * w + nx] and px[nx, ny][3]:
                        seen[ny * w + nx] = 1
                        q.append((nx, ny))
            if len(comp) < n:
                for x, y in comp:
                    px[x, y] = (0, 0, 0, 0)


def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - (ax + t * dx), py - (ay + t * dy))


def build(name, cfg, debug=False):
    im = Image.open(cfg["src"]).convert("RGBA")
    for box in cfg.get("erase", []):
        im.paste((255, 255, 255, 255), box)
    remove_background(im)
    w, h = im.size
    px = im.load()
    # White enclosed by the art (inside the Alouette's tail rotor guard): flood from seeds.
    for sx, sy in cfg.get("holes", []):
        q = [(sx, sy)]
        while q:
            x, y = q.pop()
            if 0 <= x < w and 0 <= y < h and px[x, y][3] and is_bg_loose(px[x, y]):
                px[x, y] = (0, 0, 0, 0)
                q += [(x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)]
    # Near-white inside these boxes is background (enclosed gaps the flood fill can't reach).
    for bx0, by0, bx1, by1 in cfg.get("white", []):
        for y in range(by0, by1):
            for x in range(bx0, bx1):
                if px[x, y][3] and is_bg_loose(px[x, y]):
                    px[x, y] = (0, 0, 0, 0)
    # The aircraft card picture: the whole helicopter, rotors on (owner 2026-12-10: the
    # cards showed the bare bodies). Background and caption gone, CARD_W px wide.
    card = im.crop(im.getbbox())
    card.resize((CARD_W, round(card.height * CARD_W / card.width)), Image.LANCZOS).save("public/sprites/%s_card.png" % name)
    # Main rotor: everything in the box except the keep boxes.
    m = cfg["main"]
    x0, y0, x1, y1 = m["box"]
    keep = lambda x, y: any(a <= x < c and b <= y < d for a, b, c, d in m["keep"])
    for y in range(y0, min(h, y1)):
        for x in range(x0, min(w, x1)):
            if not keep(x, y):
                px[x, y] = (0, 0, 0, 0)
    # Tail rotor blades (and the hub: drawn by the game over the blades).
    t = cfg["tail"]
    hx, hy = t["hub"]
    cut = []
    for tx, ty, hw in t["blades"]:
        for y in range(max(0, min(hy, ty) - hw - 1), min(h, max(hy, ty) + hw + 2)):
            for x in range(max(0, min(hx, tx) - hw - 1), min(w, max(hx, tx) + hw + 2)):
                if px[x, y][3] > 0 and seg_dist(x, y, hx, hy, tx, ty) <= hw:
                    px[x, y] = (0, 0, 0, 0)
                    cut.append((x, y))
    # Holes in the boom / fin behind the blades: blend the colours above and below.
    cutset = set(cut)
    lim = t["fill"]
    for x, y in cut:
        up = next((yy for yy in range(y - 1, max(-1, y - lim), -1) if px[x, yy][3] > 0 and (x, yy) not in cutset), None)
        dn = next((yy for yy in range(y + 1, min(h, y + lim)) if px[x, yy][3] > 0 and (x, yy) not in cutset), None)
        if up is None or dn is None:
            continue
        k = (y - up) / (dn - up)
        a, b = px[x, up], px[x, dn]
        px[x, y] = tuple(round(a[i] * (1 - k) + b[i] * k) for i in range(3)) + (255,)
    drop_specks(im, MIN_PIECE)
    # Ground: the lowest opaque pixel.
    box = im.getbbox()
    ground_y = box[3] - 1
    # Scale from the rotor: R source px = rotorDiaM / 2 metres.
    k = cfg["rotorDiaM"] / 2 * TEX_PER_M / m["R"]
    out_w, out_h = round((box[2] - box[0]) * k), round((box[3] - box[1]) * k)
    tp = lambda x, y: (round((x - box[0]) * k, 1), round((y - box[1]) * k, 1))
    im.crop(box).resize((out_w, out_h), Image.LANCZOS).save("public/sprites/%s_body.png" % name)
    tail_r = max(math.hypot(tx - hx, ty - hy) for tx, ty, _ in t["blades"])
    print("== %s: texture %dx%d (x%.3f)" % (name, out_w, out_h, k))
    print("  pivot: [%s, %s]," % tp(cfg["pivot_x"], ground_y + 1))
    print("  rotor: { hub: [%s, %s], r: %s }," % (tp(*m["hub"]) + (round(m["R"] * k, 1),)))
    print("  tailRotor: { hub: [%s, %s], r: %s }," % (tp(hx, hy) + (round(tail_r * k, 1),)))
    if debug:
        d = im.copy()
        g = ImageDraw.Draw(d)
        mx, my = m["hub"]
        g.line([(mx - m["R"], my), (mx + m["R"], my)], fill=(255, 0, 0, 255))
        g.ellipse([hx - tail_r, hy - tail_r, hx + tail_r, hy + tail_r], outline=(255, 0, 0, 255))
        bg = Image.new("RGBA", d.size, (200, 220, 240, 255))
        bg.alpha_composite(d)
        out = os.environ.get("HELI_DEBUG_DIR", ".")
        bg.save(os.path.join(out, "%s_debug.png" % name))


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    for n in args or list(CONFIGS):
        build(n, CONFIGS[n], "--debug" in sys.argv)
