# Zayed's silhouette mask (public/img/zayed-mask.webp) from his photo (public/img/zayed.webp): the page applies it to the photo and to
# the live video, so the office behind him fades away and he reads as a hologram. Run by hand, once per new photo:
#   python3 -I scripts/zayed-mask.py public/img/zayed.webp public/img/zayed-mask.webp preview.png
# Needs OpenCV (opencv-python-headless 4.10) and Pillow. GrabCut is seeded with a silhouette drawn by eye for THIS photo (960 x 640):
# redraw the polygons below for another photo, and look at preview.png.
import sys, cv2, numpy as np
from PIL import Image
src, out, prev = sys.argv[1], sys.argv[2], sys.argv[3]
img = cv2.imread(src, cv2.IMREAD_COLOR)  # webp ok in opencv 4.10
h, w = img.shape[:2]
m = np.full((h, w), cv2.GC_PR_BGD, np.uint8)
# probable foreground: the silhouette by eye (ghutra, shoulders)
sil = np.array([[400,30],[560,30],[640,80],[640,140],[670,300],[720,420],[800,520],[870,600],[880,640],[90,640],[110,590],[200,510],[260,430],[300,300],[320,140],[320,80]], np.int32)
cv2.fillPoly(m, [sil], cv2.GC_PR_FGD)
# sure foreground: face, neck, chest, the ghutra crown
for poly in ([[360,150],[600,150],[600,420],[360,420]], [[300,520],[700,520],[760,640],[220,640]], [[420,50],[540,50],[600,120],[360,120]], [[400,420],[560,420],[620,520],[340,520]]):
    cv2.fillPoly(m, [np.array(poly, np.int32)], cv2.GC_FGD)
# sure background: the sides and the ceiling
for poly in ([[0,0],[300,0],[230,300],[60,560],[0,560]], [[960,0],[680,0],[700,150],[760,330],[900,470],[960,470]], [[0,0],[960,0],[960,22],[0,22]]):
    cv2.fillPoly(m, [np.array(poly, np.int32)], cv2.GC_BGD)
bg, fg = np.zeros((1,65), np.float64), np.zeros((1,65), np.float64)
cv2.grabCut(img, m, None, bg, fg, 8, cv2.GC_INIT_WITH_MASK)
a = np.where((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(a)
k = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); a = np.where(lab == k, 255, 0).astype(np.uint8)
# fill holes
inv = 255 - a; n, lab, st, _ = cv2.connectedComponentsWithStats(inv)
for i in range(1, n):
    x, y, ww, hh, ar = st[i]
    if not (x == 0 or y == 0 or x + ww >= w or y + hh >= h): a[lab == i] = 255
a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
a = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))   # a margin: the live video moves a little
a = cv2.GaussianBlur(a, (0, 0), 9).astype(np.float32) / 255
# the chest fades toward the bottom edge of the picture
yy = np.linspace(0, 1, h)[:, None]
a *= np.clip((1 - yy) / 0.2, 0, 1) ** 0.8
a = (a * 255).astype(np.uint8)
small = Image.fromarray(cv2.resize(a, (480, 320), interpolation=cv2.INTER_AREA), "L")
Image.merge("RGBA", [small.point(lambda v: 255)] * 3 + [small]).save(out, quality=80, method=6)   # white, the mask in the alpha
p = img.astype(np.float32) * (a[:, :, None] / 255) + np.array([40, 20, 5], np.float32) * (1 - a[:, :, None] / 255)
cv2.imwrite(prev, p.astype(np.uint8))
