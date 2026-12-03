"""Rocketbox Business_Male_02 textures (MIT) -> WebP for the web: the hair greyed (salt and pepper), specular -> roughness."""
import sys, os, random
from PIL import Image, ImageChops, ImageFilter
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
random.seed(7)
def grey_hair(im, mask=None, keep=0.16):
    px = im.load(); w, h = im.size
    for y in range(h):
        for x in range(w):
            p = px[x, y]
            if mask and not mask(x, y, p): continue
            r, g, b = p[:3]; lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255.0
            t = min(1.0, lum / 0.32)
            n = random.uniform(-22, 22) if random.random() < 0.6 else random.uniform(-45, 10)
            v = max(28, min(200, 72 + 104 * t + n))
            q = (int(v * (1 - keep) + r * keep), int(v * (1 - keep) + g * keep), int(v * (1 - keep) + b * keep * 1.05))
            px[x, y] = q + tuple(p[3:])
    return im
head = Image.open(os.path.join(src, "m008_head_color.tga")).convert("RGB")
W = head.size[0]
def hair_mask(x, y, p):
    if y > 0.56 * W: return False
    r, g, b = p; lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255.0
    if lum > 0.36: return False
    mx, mn = max(p), min(p)
    if mx > 0 and (mx - mn) / mx > 0.55 and lum > 0.12: return False     # skin shadow, not hair
    # the face: keep the eye sockets, brows and lips as they are
    if 0.37 * W < x < 0.63 * W and 0.24 * W < y < 0.5 * W: return False
    return True
grey_hair(head, hair_mask)
head.save(os.path.join(out, "head_color.webp"), quality=86, method=6)
op = Image.open(os.path.join(src, "m008_opacity_color.tga")).convert("RGBA")
op = op.resize((1024, 1024), Image.LANCZOS)
grey_hair(op, lambda x, y, p: p[3] > 8, keep=0.12)
op.save(os.path.join(out, "hair.webp"), quality=86, method=6)
for part in ("head", "body"):
    n = Image.open(os.path.join(src, f"m008_{part}_normal.tga")).convert("RGB").resize((1024, 1024), Image.LANCZOS)
    n.save(os.path.join(out, f"{part}_normal.webp"), quality=90, method=6)
    s = Image.open(os.path.join(src, f"m008_{part}_specular.tga")).convert("L").resize((1024, 1024), Image.LANCZOS)
    rough = s.point(lambda v: int(255 * max(0.32, min(0.95, 0.95 - (v / 255.0) * 0.75))))
    Image.merge("RGB", (Image.new("L", s.size, 255), rough, Image.new("L", s.size, 0))).save(os.path.join(out, f"{part}_orm.webp"), quality=88, method=6)
Image.open(os.path.join(src, "m008_body_color.tga")).convert("RGB").resize((2048, 2048), Image.LANCZOS).save(os.path.join(out, "body_color.webp"), quality=84, method=6)
for f in sorted(os.listdir(out)): print(f, os.path.getsize(os.path.join(out, f)))
