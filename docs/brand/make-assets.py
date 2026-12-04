# The Made in GCC logo (the owner's files in this folder: logo-original.jpg as sent, logo.png = the full lockup on transparency,
# logo-mark.png = the emblem alone; green #346b43, red #9d3826) → the sized web copies used by the room (scene/public/brand) and
# the site (app/public/brand). Run from the repository root:  python3 -I docs/brand/make-assets.py
#   logo-<h>.webp               the full lockup in its own colours (for light grounds: the cream plates)
#   logo-light-<h>.webp         the same lockup with the WORDMARK in cream (#f7ede5) for the dark room; the emblem keeps its colours
#   mark-<s>.png                the emblem, square canvas (transparent)
#   icon-<s>.png                the emblem on a cream tile (favicon, apple-touch-icon, PWA sizes)
#   og.jpg                      1200 x 630 share picture: the lockup on the cream/sand ground
# The emblem is never recoloured.
import os
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUTS = [os.path.join(ROOT, "scene", "public", "brand"), os.path.join(ROOT, "app", "public", "brand")]
CREAM = (247, 237, 229)
WORD_X = 292              # in the trimmed lockup: the emblem ends at x 279, the wordmark starts at x 312

lock = Image.open(os.path.join(HERE, "logo.png")).convert("RGBA")
lock = lock.crop(lock.getbbox())
mark = Image.open(os.path.join(HERE, "logo-mark.png")).convert("RGBA")
mark = mark.crop(mark.getbbox())

light = lock.copy()
px = light.load()
for y in range(light.height):
    for x in range(WORD_X, light.width):
        r, g, b, a = px[x, y]
        if a: px[x, y] = CREAM + (a,)


def save(im, base, outs, webp=True):
    for d in outs:
        os.makedirs(d, exist_ok=True)
        if webp: im.save(os.path.join(d, base + ".webp"), quality=92, method=6)
        else: (im.quantize(128, method=Image.FASTOCTREE) if im.mode == "RGBA" else im.quantize(128)).save(os.path.join(d, base + ".png"), optimize=True)


def height(im, h):
    return im.resize((round(im.width * h / im.height), h), Image.LANCZOS)


for h in (64, 128, 256):
    save(height(lock, h), "logo-%d" % h, OUTS)
    save(height(light, h), "logo-light-%d" % h, OUTS)
for s in (64, 256):
    m = height(mark, round(s * 0.92)); c = Image.new("RGBA", (s, s), (0, 0, 0, 0)); c.alpha_composite(m, ((s - m.width) // 2, (s - m.height) // 2))
    save(c, "mark-%d" % s, OUTS, webp=False)
for s in (32, 180, 192, 512):
    c = Image.new("RGBA", (s, s), CREAM + (255,))
    m = height(mark, round(s * 0.74)); c.alpha_composite(m, ((s - m.width) // 2 + round(s * 0.02), (s - m.height) // 2))
    save(c.convert("RGB"), "icon-%d" % s, OUTS, webp=False)

# the share picture
W, H = 1200, 630
og = Image.new("RGB", (W, H), CREAM)
d = ImageDraw.Draw(og)
for y in range(H):  # cream → light sand
    t = y / H; d.line([(0, y), (W, y)], fill=tuple(round(CREAM[i] * (1 - t * 0.35) + (196, 153, 112)[i] * t * 0.35) for i in range(3)))
for k in range(9):  # dune lines
    pts = [(x, int(H * 0.72 + k * 13 + 22 * __import__("math").sin(x / 160 + k * 0.7))) for x in range(0, W + 20, 20)]
    d.line(pts, fill=(217, 163, 94), width=2)
L = height(lock, 250); og.paste(L, ((W - L.width) // 2, 120), L)
for dd in OUTS: og.save(os.path.join(dd, "og.jpg"), quality=88, optimize=True, progressive=True)
for dd in OUTS:
    print(dd, sorted((f, os.path.getsize(os.path.join(dd, f))) for f in os.listdir(dd)))
