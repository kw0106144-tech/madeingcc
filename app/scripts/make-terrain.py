"""Builds the map's small relief and night-light textures (run by hand; the outputs are committed, the downloads are not).

  1. Relief: NOAA ETOPO1 (public domain), the region at 2 arc-minutes, from NOAA's ERDDAP server:
       curl -o etopo.csv "https://coastwatch.pfeg.noaa.gov/erddap/griddap/etopo180.csv?altitude%5B(10.0):2:(36.0)%5D%5B(31.0):2:(64.0)%5D"
  2. Night lights: NASA Black Marble 2016 (public domain), the same frame, from NASA GIBS (WMS):
       curl -o blackmarble.png "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.3.0&LAYERS=VIIRS_Black_Marble&STYLES=&CRS=EPSG:4326&BBOX=10,31,36,64&WIDTH=1320&HEIGHT=1040&FORMAT=image/png"
  3. python3 -I scripts/make-terrain.py etopo.csv blackmarble.png public/textures

Outputs (equirectangular, lon 31..64 E, lat 10..36 N, north up; the same frame as scripts/extract-geo.mjs):
  relief-normal.jpg  tangent-space normal map of the land relief (sea flat)
  relief-tone.jpg    silver tone from the land elevation (sea level mid grey .. 2,600 m and above near white)
  lights.jpg         city lights: the warm part of Black Marble, the dark blue ground removed
Nothing is painted by hand.
"""
import csv, math, os, sys
from PIL import Image, ImageFilter

src_csv, src_png, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)

# ---- relief ----
rows = {}
with open(src_csv, newline="") as f:
    r = csv.reader(f)
    next(r); next(r)
    for lat, lon, alt in r:
        rows.setdefault(float(lat), []).append((float(lon), float(alt)))
lats = sorted(rows, reverse=True)                     # north first
H = len(lats); W = len(rows[lats[0]])
alt = [[max(0.0, a) for _, a in sorted(rows[la])] for la in lats]
print("grid", W, "x", H)

hi = Image.new("L", (W, H))
hi.putdata([int(255 * (0.42 + 0.58 * min(1.0, a / 2600.0) ** 0.6)) for row in alt for a in row])
hi.filter(ImageFilter.GaussianBlur(0.6)).save(os.path.join(out, "relief-tone.jpg"), quality=86, optimize=True)

# pixel size in metres: 2 arc-minutes of latitude ≈ 3,706 m; longitude scaled by cos(lat)
EXAG = 28.0
px_lat = 3706.0
nm = Image.new("RGB", (W, H))
data = []
for y in range(H):
    la = lats[y]
    px_lon = px_lat * math.cos(math.radians(la))
    for x in range(W):
        xl, xr = max(0, x - 1), min(W - 1, x + 1)
        yu, yd = max(0, y - 1), min(H - 1, y + 1)
        dzdx = (alt[y][xr] - alt[y][xl]) / ((xr - xl) * px_lon) * EXAG
        dzdy = (alt[yu][x] - alt[yd][x]) / ((yd - yu) * px_lat) * EXAG   # +y = north
        nx, ny, nz = -dzdx, -dzdy, 1.0
        l = math.sqrt(nx * nx + ny * ny + nz * nz)
        data.append((int((nx / l * 0.5 + 0.5) * 255), int((ny / l * 0.5 + 0.5) * 255), int((nz / l * 0.5 + 0.5) * 255)))
nm.putdata(data)
nm.save(os.path.join(out, "relief-normal.jpg"), quality=88, optimize=True)

# ---- night lights ----
bm = Image.open(src_png).convert("RGB")
px = bm.load()
lw, lh = bm.size
li = Image.new("L", (lw, lh))
vals = []
for y in range(lh):
    for x in range(lw):
        r_, g_, b_ = px[x, y]
        warm = 0.5 * r_ + 0.5 * g_ - 0.55 * b_          # the ground is dark blue (b > r); lights are warm white / orange
        v = max(0.0, (warm - 8.0) / 180.0)
        vals.append(min(255, int((v ** 0.85) * 255)))
li.putdata(vals)
li = li.resize((1024, int(1024 * lh / lw)), Image.LANCZOS)
li.save(os.path.join(out, "lights.jpg"), quality=84, optimize=True)
for n in ("relief-normal.jpg", "relief-tone.jpg", "lights.jpg"):
    print(n, os.path.getsize(os.path.join(out, n)))
