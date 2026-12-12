"""Builds the frigate sprite for the sea rescue (owner 2026-12-12: PNS Tughril, F261, the
owner's art in docs/reference/frigate_source.jpg). The helicopter lands on its stern deck.

    python tools/make_ship_sprite.py [--debug]     (needs Pillow; run from the project root)

The art is on white, bow to the right. Cropped above the caption and at the bottom of the
dark boot-top stripe (the waterline in the game), background removed, trimmed.
Writes public/sprites/frigate_body.png and prints, in texture px of that sprite:
  deck     - the stern helideck: x from, x to, y of its surface
  skyline  - the solid outline (masts, rails and aerials left out), the top y per BIN px
             column, for collisions (helicopter body and rotor against the ship)
  texM     - metres per texture px: the real length (134 m) drawn twice true size
"""
import sys
import os
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from make_1965_sprites import remove_background  # noqa: E402

SRC = "docs/reference/frigate_source.jpg"
OUT = "public/sprites/frigate_body.png"
CROP = (0, 300, 2688, 1023)   # source px: above the caption, down to the waterline
DECK_SRC = (200, 590, 926)    # source px: stern deck x from, x to, surface y
LENGTH_M = 134.0              # Type 054A/P
SCALE = 2.0                   # twice true size, like the aircraft
BIN = 40                      # skyline column width (texture px)
OPEN = 11                     # thin parts (masts, rails) narrower than this are left out


def main():
    im = Image.open(SRC).convert("RGBA").crop(CROP)
    remove_background(im)
    box = im.getbbox()
    im = im.crop(box)
    im.save(OUT)
    ox, oy = CROP[0] + box[0], CROP[1] + box[1]
    w, h = im.size
    tex_m = LENGTH_M * SCALE / w
    alpha = im.getchannel("A").point(lambda a: 255 if a > 128 else 0)
    solid = alpha.filter(ImageFilter.MinFilter(OPEN)).filter(ImageFilter.MaxFilter(OPEN))
    px = solid.load()
    sky = []
    for b in range(0, w, BIN):
        top = h
        for x in range(b, min(w, b + BIN)):
            for y in range(h):
                if px[x, y]:
                    top = min(top, y)
                    break
        sky.append(top)
    d0, d1, dy = DECK_SRC
    print(f"size {w}x{h}  texM {tex_m:.5f}  (length {w * tex_m:.0f} m, deck height {(h - (dy - oy)) * tex_m:.1f} m)")
    print(f"deck: [{d0 - ox}, {d1 - ox}, {dy - oy}]")
    print(f"skyline (bin {BIN}): {sky}")
    if "--debug" in sys.argv:
        dbg = im.copy()
        from PIL import ImageDraw
        g = ImageDraw.Draw(dbg)
        for i, t in enumerate(sky):
            g.line([(i * BIN, t), (i * BIN + BIN, t)], fill=(255, 0, 0, 255), width=3)
        g.line([(d0 - ox, dy - oy), (d1 - ox, dy - oy)], fill=(0, 200, 0, 255), width=3)
        dbg.save("frigate_debug.png")


if __name__ == "__main__":
    main()
