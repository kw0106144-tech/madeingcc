// Extracts the six GCC countries (and their neighbours as dim context) from Natural Earth admin-0 (public domain) into a small
// GeoJSON for the map. Run by hand when the source is updated; the output is committed, the 13 MB source is not:
//   curl -L -o /tmp/ne10.geojson https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_0_countries.geojson
//   node scripts/extract-geo.mjs /tmp/ne10.geojson public/data/gcc-geo.json
// Nothing is drawn by hand: every vertex is a Natural Earth vertex (simplified with Douglas-Peucker, rounded). The neighbours are
// clipped to the map's frame. See public/data/GEO-SOURCE.md.
import fs from "node:fs";

const [, , input, output = "public/data/gcc-geo.json"] = process.argv;
if (!input) { console.error("usage: node scripts/extract-geo.mjs <ne_10m_admin_0_countries.geojson> [out.json]"); process.exit(1); }

const GCC = ["SAU", "ARE", "QAT", "KWT", "BHR", "OMN"];
const CONTEXT = ["IRQ", "IRN", "JOR", "YEM", "EGY", "SYR", "ISR", "PSX", "LBN", "SDN", "ERI", "DJI", "ETH", "SOM", "SOL", "TUR"];
const FRAME = [31, 10, 64, 36]; // lon/lat frame of the scene: the context countries are clipped to it
const OPT = {
  gcc: { tol: 0.0035, minArea: 0.0004, dp: 3 },     // ≈ 350 m tolerance, islands ≥ ≈ 4 km² kept (Bahrain needs this detail)
  context: { tol: 0.03, minArea: 0.02, dp: 2 },
};

const src = JSON.parse(fs.readFileSync(input, "utf8"));

function sqSegDist(p, a, b) {
  let x = a[0], y = a[1], dx = b[0] - x, dy = b[1] - y;
  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) { x = b[0]; y = b[1]; } else if (t > 0) { x += dx * t; y += dy * t; }
  }
  dx = p[0] - x; dy = p[1] - y;
  return dx * dx + dy * dy;
}
function simplifyDP(pts, tol) {
  if (pts.length < 4) return pts;
  const sq = tol * tol, keep = new Uint8Array(pts.length), stack = [[0, pts.length - 1]];
  keep[0] = keep[pts.length - 1] = 1;
  while (stack.length) {
    const [f, l] = stack.pop();
    let max = 0, idx = -1;
    for (let i = f + 1; i < l; i++) { const d = sqSegDist(pts[i], pts[f], pts[l]); if (d > max) { max = d; idx = i; } }
    if (max > sq && idx > 0) { keep[idx] = 1; stack.push([f, idx], [idx, l]); }
  }
  return pts.filter((_, i) => keep[i]);
}
function area(r) { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(s / 2); }
// Sutherland–Hodgman clip of one ring against the frame rectangle
function clipRing(ring, [x0, y0, x1, y1]) {
  const edges = [
    [(p) => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]],
    [(p) => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]],
    [(p) => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]],
    [(p) => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]],
  ];
  let out = ring.slice(0, -1);
  for (const [inside, cut] of edges) {
    const inp = out; out = [];
    if (!inp.length) break;
    for (let i = 0; i < inp.length; i++) {
      const cur = inp[i], prev = inp[(i + inp.length - 1) % inp.length];
      if (inside(cur)) { if (!inside(prev)) out.push(cut(prev, cur)); out.push(cur); }
      else if (inside(prev)) out.push(cut(prev, cur));
    }
  }
  if (out.length < 3) return null;
  out.push(out[0].slice());
  return out;
}
const round = (dp) => (p) => [+p[0].toFixed(dp), +p[1].toFixed(dp)];
function dedupe(r) { const o = []; for (const p of r) { const q = o[o.length - 1]; if (!q || q[0] !== p[0] || q[1] !== p[1]) o.push(p); } return o; }

function process1(f, role) {
  const o = OPT[role];
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
  const out = [];
  let vin = 0, vout = 0;
  for (const poly of polys) {
    const rings = [];
    for (let k = 0; k < poly.length; k++) {
      let r = poly[k]; vin += r.length;
      if (role === "context") { r = clipRing(r, FRAME); if (!r) { if (k === 0) break; continue; } }
      if (area(r) < o.minArea) { if (k === 0) break; continue; }
      r = dedupe(simplifyDP(r, o.tol).map(round(o.dp)));
      if (r.length < 4 || area(r) < o.minArea * 0.5) { if (k === 0) break; continue; }
      rings.push(r); vout += r.length;
    }
    if (rings.length) out.push(rings);
  }
  return { out, vin, vout };
}

const features = [];
for (const role of ["gcc", "context"]) {
  for (const id of role === "gcc" ? GCC : CONTEXT) {
    const f = src.features.find((x) => x.properties.ADM0_A3 === id);
    if (!f) { console.error("missing in source:", id); process.exit(1); }
    const { out, vin, vout } = process1(f, role);
    if (!out.length) { console.log("skip (outside frame):", id); continue; }
    const p = f.properties;
    features.push({ type: "Feature", properties: { id, iso2: p.ISO_A2_EH || p.ISO_A2, name_en: p.NAME_EN, name_ar: p.NAME_AR, role }, geometry: { type: "MultiPolygon", coordinates: out } });
    console.log(role.padEnd(8), id, "polygons", out.length, "vertices", vin, "→", vout);
  }
}
const fc = { type: "FeatureCollection", source: "Natural Earth 1:10m Cultural Vectors, Admin 0 – Countries (ne_10m_admin_0_countries.geojson of github.com/nvkelso/natural-earth-vector), public domain; simplified for this map", frame: FRAME, features };
fs.writeFileSync(output, JSON.stringify(fc));
console.log("wrote", output, fs.statSync(output).size, "bytes");
