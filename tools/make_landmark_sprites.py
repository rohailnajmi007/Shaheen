"""Builds the Islamabad landmark and parade sprites from the owner's art (2026-12-05):
the Pakistan Monument, the Faisal Mosque, the Shuhada monument, and the parade (troops
with flags, the review jeep). Used behind the Sherdils display (the parade ground) and,
faintly, behind Nur Khan.

    python tools/make_landmark_sprites.py          # all
    python tools/make_landmark_sprites.py parade   # one
(needs Pillow; run from the project root)

The art is on white. Each picture is cropped (SOURCE px: the caption and the plaza in
front are cut off, so it stands on its base line in the side view), the white joined to
the edges is made transparent (flood fill, so white walls inside the building stay), the
soft fringe left by the fill is faded, and it is scaled to `width` px.
-> public/sprites/<name>.png
"""
import sys
from PIL import Image, ImageDraw, ImageFilter

CONFIGS = {
    # Pakistan Monument (Shakarparian): the four petals, to the dark ledge at their foot.
    "lm_monument": {"src": "docs/reference/pakistan_monument_source.jpg", "crop": (282, 232, 2565, 1185), "width": 760},
    # Faisal Mosque with its trees; the plaza and pools in front cut off.
    "lm_faisal": {"src": "docs/reference/faisal_mosque_source.jpg", "crop": (118, 36, 2936, 965), "width": 900, "white": 247},
    # Shuhada monument (the arched memorial with the frieze), pillars and trees.
    "lm_shuhada": {"src": "docs/reference/shuhada_source.jpg", "crop": (130, 47, 2913, 1030), "width": 860},
    # The parade: a block of troops under their flags (no jeep: drawn repeated along the square)...
    "parade_troops": {"src": "docs/reference/parade_source.jpg", "crop": (0, 155, 1902, 1227), "width": 640, "ground": (0.8, 175)},
    # ...and the review jeep with the officers taking the salute (once, at the show centre).
    "parade_jeep": {"src": "docs/reference/parade_source.jpg", "crop": (1902, 310, 2848, 1448), "width": 300, "ground": (0.86, 175)},
}

# Per config: "white" (default WHITE) for art whose building is nearly white itself;
# "ground": (from, level): below that share of the height, light grey pixels (the parade
# ground and its shadows) are cleared too.
WHITE = 228   # a pixel counts as background when all of r, g, b are at least this...
GREY = 18     # ...and they are within this of each other (not cream or pale blue)


def cut(img, white=WHITE, ground=None):
    img = img.convert("RGB")
    W, H = img.size
    mask = Image.new("L", (W, H), 0)
    px, mp = img.load(), mask.load()
    for y in range(H):
        for x in range(W):
            r, g, b = px[x, y]
            if min(r, g, b) >= white and max(r, g, b) - min(r, g, b) <= GREY:
                mp[x, y] = 255
            elif ground and y > H * ground[0] and min(r, g, b) >= ground[1] and max(r, g, b) - min(r, g, b) <= GREY + 8:
                mp[x, y] = 255
    # Background = the white reachable from the picture's edges.
    for x in range(0, W, 4):
        for y in (0, H - 1):
            if mp[x, y] == 255:
                ImageDraw.floodfill(mask, (x, y), 128, thresh=0)
    for y in range(0, H, 4):
        for x in (0, W - 1):
            if mp[x, y] == 255:
                ImageDraw.floodfill(mask, (x, y), 128, thresh=0)
    alpha = mask.point(lambda v: 0 if v == 128 else 255)
    # Fade the one-pixel fringe so the edge doesn't keep a white rim.
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    out = img.convert("RGBA")
    out.putalpha(alpha)
    return out


def build(name, c):
    img = Image.open(c["src"]).crop(c["crop"])
    out = cut(img, c.get("white", WHITE), c.get("ground"))
    bbox = out.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    out = out.crop(bbox)
    w = c["width"]
    out = out.resize((w, round(out.height * w / out.width)), Image.LANCZOS)
    out.save("public/sprites/%s.png" % name)
    print("== %s: %dx%d" % ((name,) + out.size))


if __name__ == "__main__":
    for n in sys.argv[1:] or list(CONFIGS):
        build(n, CONFIGS[n])
