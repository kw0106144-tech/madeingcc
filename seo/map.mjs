// The GCC map of the About page: an inline SVG of the six GCC countries only (no other country is drawn), made at build time
// from app/public/data/gcc-geo.json (Natural Earth 1:10m admin-0, public domain: app/public/data/GEO-SOURCE.md). Each country links
// to its page; Bahrain is drawn lighter (its national platform is coming soon). No figure is shown on the map.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const GEO = JSON.parse(readFileSync(join(ROOT, "app/public/data/gcc-geo.json"), "utf8"));
const GCC = ["SA", "AE", "QA", "KW", "BH", "OM"];
const W = 640, LON0 = 34.4, LON1 = 60.2, LAT0 = 16.2, LAT1 = 32.4, K = Math.cos((22 * Math.PI) / 180);
const SX = W / ((LON1 - LON0) * K), H = Math.round((LAT1 - LAT0) * SX);
const xy = ([lon, lat]) => [(lon - LON0) * K * SX, (LAT1 - lat) * SX];
// where each name sits (lon, lat), and a short leader for the small states
const LABEL = { SA: [44.6, 23.4], AE: [54.4, 23.3], OM: [57.4, 20.2], KW: [47.0, 30.6, 47.7, 29.4], QA: [52.1, 25.9, 51.2, 25.3], BH: [50.0, 27.3, 50.55, 26.05] };

function pathOf(geom) {
  const polys = geom.type === "MultiPolygon" ? geom.coordinates : [geom.coordinates];
  let d = "";
  for (const poly of polys) for (const ring of poly) {
    let last = null, part = "";
    for (const pt of ring) {
      const [x, y] = xy(pt).map((v) => Math.round(v * 10) / 10);
      if (last && Math.abs(x - last[0]) < 0.6 && Math.abs(y - last[1]) < 0.6) continue;
      part += (part ? "L" : "M") + x + " " + y; last = [x, y];
    }
    if (part.split("L").length > 2) d += part + "Z";
  }
  return d;
}

// href(code) → the country page of this language; name(code) → its name; soon(code) → true for Bahrain
export function gccMap({ href, name, soon, label }) {
  const feats = GCC.map((c) => GEO.features.find((f) => f.properties.iso2 === c));
  const shapes = feats.map((f) => {
    const c = f.properties.iso2;
    return `<a href="${href(c)}" class="m-c${soon(c) ? " m-soon" : ""}" aria-label="${name(c)}"><path d="${pathOf(f.geometry)}"/></a>`;
  }).join("");
  const names = GCC.map((c) => {
    const [lo, la, plo, pla] = LABEL[c], [x, y] = xy([lo, la]);
    const lead = plo ? (() => { const [px, py] = xy([plo, pla]); return `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + 4).toFixed(1)}"/><circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="2.6"/>`; })() : "";
    return `${lead}<text x="${x.toFixed(1)}" y="${y.toFixed(1)}">${name(c)}</text>`;
  }).join("");
  return `<figure class="gccmap"><svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="group" aria-label="${label}">${shapes}<g class="m-l" aria-hidden="true">${names}</g></svg><figcaption>${label}</figcaption></figure>`;
}

export const MAP_CSS = `.gccmap{margin:18px 0;background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px}.gccmap svg{display:block;width:100%;height:auto}.card h2{margin-top:0}
.bars td:last-child{width:45%}.bars .bar{display:block;height:10px;border-radius:6px;background:linear-gradient(90deg,#d9a35e,#b8742f)}.srcs{list-style:none;padding:0;font-size:13.5px;color:var(--ink2)}.srcs li{margin:4px 0}.gn .stat b{font-size:23px}.stat sup a{font-size:11px;margin-inline-start:3px}.gccmap figcaption{font-size:14px;color:var(--ink3);margin-top:6px;text-align:center}
.m-c path{fill:rgba(217,163,94,.30);stroke:var(--gold);stroke-width:1.2;stroke-linejoin:round;transition:fill .2s}.m-c:hover path,.m-c:focus path{fill:rgba(217,163,94,.6)}.m-soon path{fill:rgba(217,163,94,.12);stroke-dasharray:3 2}
.m-l text{fill:currentColor;font-size:22px;font-weight:700;text-anchor:middle;paint-order:stroke;stroke:var(--room1);stroke-width:4px}.m-l line{stroke:var(--gold);stroke-width:1}.m-l circle{fill:var(--gold)}`;
