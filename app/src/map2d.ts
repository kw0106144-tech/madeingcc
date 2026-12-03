// The 2D map (SVG from the same Natural Earth GeoJSON and the same projection): the fallback when WebGL is unavailable or the
// device is low-end, and a choice in the top menu. It zooms to the selected country (a small gold marker on it); Zayed's hologram stands
// beside it as in 3D (countryRect gives its screen rectangle once the zoom has finished).
import { COUNTRIES, byIso3, project, type Code } from "./countries";
import type { Geo, Eco, Rect } from "./map3d";
import { t, getLang } from "./i18n";

export interface Map2DApi { select(c: Code | null): void; setEco(e: Eco): void; onPick(f: (c: Code) => void): void; relabel(): void; guideTo(lon: number, lat: number): void;
  setInsets(px: { left: number; right: number; bottom: number }): void; countryRect(c: Code): Rect | null; dispose(): void }
const NS = "http://www.w3.org/2000/svg";

export function createMap2D(host: HTMLElement, geo: Geo, reducedMotion: boolean): Map2DApi {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("role", "group");
  svg.setAttribute("aria-label", t("mapAria"));
  const [lo0, la0, lo1, la1] = [33, 12, 62, 32.5];
  const [x0, z0] = project(lo0, la1), [x1, z1] = project(lo1, la0);
  const HOME = [x0, z0, x1 - x0, z1 - z0];
  let vb = HOME.slice();
  // labels, strokes and the guide marker keep their size on screen while the map zooms: --u = map units per CSS pixel
  let guideIn: SVGGElement | null = null;
  const setVB = (b: number[]) => {
    vb = b; svg.setAttribute("viewBox", b.map((n) => n.toFixed(3)).join(" "));
    const W = host.clientWidth || 1, H = host.clientHeight || 1, u = Math.max(b[2] / W, b[3] / H);
    svg.style.setProperty("--u", u.toFixed(5));
    guideIn?.setAttribute("transform", `scale(${(u / 0.024).toFixed(4)})`);
  };
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const path = (rings: number[][][]) => rings.map((r) => "M" + r.map((p) => { const [x, z] = project(p[0], p[1]); return x.toFixed(3) + " " + z.toFixed(3); }).join("L") + "Z").join("");
  const add = (tag: string, attrs: Record<string, string>, parent: Element = svg) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.appendChild(e); return e; };

  add("rect", { x: String(x0 - 40), y: String(z0 - 40), width: String(x1 - x0 + 80), height: String(z1 - z0 + 80), class: "m2-water" });
  let grid = "";
  for (let lo = 30; lo <= 65; lo += 2.5) { const a = project(lo, 8), b = project(lo, 38); grid += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }
  for (let la = 8; la <= 38; la += 2.5) { const a = project(28, la), b = project(66, la); grid += `M${a[0]} ${a[1]}L${b[0]} ${b[1]}`; }
  add("path", { d: grid, class: "m2-grid" });
  const gccEls: Record<string, SVGPathElement> = {};
  const bboxes: Record<string, number[]> = {};
  for (const f of geo.features) {
    const d = f.geometry.coordinates.map(path).join("");
    if (f.properties.role !== "gcc") { add("path", { d, class: "m2-ctx" }); continue; }
    const meta = byIso3(f.properties.id); if (!meta) continue;
    const el = add("path", { d, class: "m2-gcc", "data-code": meta.code }) as SVGPathElement;
    gccEls[meta.code] = el;
    let bx0 = 1e9, bz0 = 1e9, bx1 = -1e9, bz1 = -1e9;
    f.geometry.coordinates.forEach((poly) => poly[0].forEach((p) => { const [x, z] = project(p[0], p[1]); bx0 = Math.min(bx0, x); bz0 = Math.min(bz0, z); bx1 = Math.max(bx1, x); bz1 = Math.max(bz1, z); }));
    bboxes[meta.code] = [bx0, bz0, bx1, bz1];
  }
  const labels: Array<{ el: SVGTextElement; code?: Code; key?: "gulf" | "redSea" | "arabianSea" }> = [];
  ([["gulf", 51.4, 27.4], ["redSea", 38.2, 20.6], ["arabianSea", 60.2, 17.2]] as const).forEach(([k, lo, la]) => {
    const [x, z] = project(lo, la); labels.push({ el: add("text", { x: String(x), y: String(z), class: "m2-wl" }) as SVGTextElement, key: k });
  });
  COUNTRIES.forEach((c) => {
    const [x, z] = project(c.label[0], c.label[1]);
    labels.push({ el: add("text", { x: String(x), y: String(z), class: "m2-lbl" + (c.code === "BH" || c.code === "QA" || c.code === "KW" ? " small" : "") }) as SVGTextElement, code: c.code });
  });
  const guide = add("g", { class: "m2-guide" });
  guideIn = add("g", {}, guide) as SVGGElement;
  add("circle", { r: ".32", fill: "none", stroke: "#d9b45f", "stroke-width": ".06" }, guideIn);
  add("circle", { r: ".14", fill: "#f3d891" }, guideIn);
  function guideTo(lon: number, lat: number) { const [x, z] = project(lon, lat); guide.setAttribute("transform", `translate(${x} ${z})`); }
  guideTo(46.7, 24.6);
  host.appendChild(svg);
  setVB(HOME);
  const ro = new ResizeObserver(() => setVB(sel ? target() : vb)); ro.observe(host);

  const cbs: Array<(c: Code) => void> = [];
  svg.addEventListener("click", (e) => { const p = (e.target as Element).closest("[data-code]"); if (p) cbs.forEach((f) => f(p.getAttribute("data-code") as Code)); });
  svg.addEventListener("mouseover", (e) => { Object.values(gccEls).forEach((el) => el.classList.remove("on")); const p = (e.target as Element).closest("[data-code]"); if (p) p.classList.add("on"); });

  let anim = 0, sel: Code | null = null, ins = { left: 0, right: 0, bottom: 0 };
  // the selected country fills the part of the map that the panel and the countries rail leave free
  function target(): number[] {
    if (!sel) return HOME;
    const [bx0, bz0, bx1, bz1] = bboxes[sel]; const pad = Math.max(bx1 - bx0, bz1 - bz0) * 0.35 + 0.5;
    const w = bx1 - bx0 + 2 * pad, h = bz1 - bz0 + 2 * pad;
    const W = host.clientWidth || 1, H = host.clientHeight || 1;
    const fw = Math.max(120, W - ins.left - ins.right), fh = Math.max(120, H - ins.bottom);
    const k = Math.min(fw / w, fh / h);   // CSS pixels per map unit
    const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2;
    return [cx - (ins.left + fw / 2) / k, cz - (fh / 2) / k, W / k, H / k];
  }
  function zoomTo(b: number[]) {
    cancelAnimationFrame(anim);
    if (reducedMotion) { setVB(b); return; }
    const a = vb.slice(), t0 = performance.now();
    const step = (now: number) => { const k = Math.min(1, (now - t0) / 900), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; setVB(a.map((v, i) => v + (b[i] - v) * e)); if (k < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step);
  }
  function relabel() {
    const ar = getLang() === "ar";
    labels.forEach((l) => { l.el.textContent = l.key ? t(l.key) : COUNTRIES.find((c) => c.code === l.code)!.short[ar ? 0 : 1]; });
    svg.setAttribute("aria-label", t("mapAria"));
  }
  relabel();
  return {
    select(c) {
      Object.entries(gccEls).forEach(([k, el]) => el.classList.toggle("sel", k === c));
      sel = c; zoomTo(target());
    },
    setInsets(p) { ins = p; if (sel) zoomTo(target()); else setVB(vb); },
    setEco(e) { svg.classList.toggle("eco-t", e === "tenders"); },
    onPick(f) { cbs.push(f); },
    relabel, guideTo,
    countryRect(c) {
      // where the country will be on screen once the map has zoomed to the current selection (preserveAspectRatio meet)
      const bb = bboxes[c]; if (!bb) return null;
      const b = sel ? target() : HOME, W = host.clientWidth || 1, H = host.clientHeight || 1, k = Math.min(W / b[2], H / b[3]);
      const ox = (W - b[2] * k) / 2, oy = (H - b[3] * k) / 2;
      return { x0: (bb[0] - b[0]) * k + ox, y0: (bb[1] - b[1]) * k + oy, x1: (bb[2] - b[0]) * k + ox, y1: (bb[3] - b[1]) * k + oy };
    },
    dispose() { cancelAnimationFrame(anim); ro.disconnect(); svg.remove(); },
  };
}
