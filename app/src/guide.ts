// «زايد / Zayed», the one guide of the page: the owner's own photoreal Anam avatar, standing behind the map table with the GCC map
// on the table top in front of him (owner, 2026-12-03: «عايز زايد واقف وقدامه طربيزه والطربيزه عليها الخريطه»).
//   3D (map3d.ts + presenter.ts): he is a plane in the scene behind the table's far edge; the table hides his lower body. This file
//   keeps the HTML that goes with him over his projected place: the hit area (a tap on him = «▶ اسمع زايد»), his name plate, the
//   live call's state and captions beside him, and the row of buttons on the table's front (the live call, his welcome).
//   2D (no WebGL, a low-end device, reduced motion, or the menu's choice): a static layered version: his picture (figure.ts' canvas
//   or his still) behind a 2D map card styled as the table top (map2d.ts), his bottom hidden by the card.
// The speech bubble comes from his head (main.ts). On a phone the buttons are in the hero strip; during a call its controls run
// along the bottom of the map.
import type { MapApi, Rect } from "./map3d";
import type { Code } from "./countries";
import { FIG_AR } from "./presenter";

export interface GuideApi {
  attach(m: MapApi | null): void;                              // the 3D scene, or null for the 2D layered view
  present(c: Code | null, o?: { duration?: number }): Promise<void>;   // the shot of a country (he slides toward it); null = home
  gesture(c: Code | null): void;                               // he turns toward the country he presents
  talking(on: boolean): void;
  head(): { x: number; y: number };                            // stage px, just above his head (the speech bubble's tail)
  rect(): Rect;                                                // stage px of what shows of him
  isWalking(): boolean;
  stop(): void;
  onFrame(f: () => void): void;                                // called on every animation frame (the bubble)
  relayout(): void;
}

export function createGuide(stage: HTMLElement, el: HTMLElement, o: { reducedMotion: boolean; phone: () => boolean }): GuideApi {
  const fig = el.querySelector(".zh-fig") as HTMLElement, ctl = el.querySelector(".zh-ctl") as HTMLElement, call = el.querySelector(".zh-call") as HTMLElement;
  const card = stage.querySelector("#map2d") as HTMLElement;
  let map: MapApi | null = null, lastH = 0, r: Rect = { x0: 0, y0: 0, x1: 1, y1: 1 }, r2: Rect = r;
  const frames: Array<() => void> = [];
  const rtl = () => document.documentElement.dir === "rtl";

  /* the 2D layered view: his picture centred over the card's far edge, the card covering the bottom quarter of it */
  function relayout() {
    if (map) return;
    const H = stage.clientHeight || 1, W = stage.clientWidth || 1;
    const h = Math.round(o.phone() ? Math.min(H * 0.4, (W - 40) / FIG_AR) : Math.min(H * 0.44, 360));
    if (h !== lastH) { lastH = h; stage.style.setProperty("--zh2-h", h + "px"); }
    const sr = stage.getBoundingClientRect(), cr = card.getBoundingClientRect();
    const w = h * FIG_AR, cx = cr.left - sr.left + cr.width / 2, bottom = cr.top - sr.top + h * 0.26;
    r2 = { x0: cx - w / 2, x1: cx + w / 2, y0: bottom - h, y1: bottom };
  }
  new ResizeObserver(() => relayout()).observe(stage);

  function place() {
    if (!map) relayout();   // the card moves with the panels (and their own layout): followed every frame
    r = map ? map.guideRect() : r2;
    const w = Math.max(1, r.x1 - r.x0), h = Math.max(1, r.y1 - r.y0);
    fig.style.transform = `translate3d(${r.x0.toFixed(1)}px, ${r.y0.toFixed(1)}px, 0)`;
    fig.style.width = w.toFixed(1) + "px"; fig.style.height = h.toFixed(1) + "px";
    if (o.phone()) { ctl.style.transform = call.style.transform = ""; return; }
    // the buttons: on the table's front (3D), on the card's near edge (2D)
    const W = stage.clientWidth, cw = ctl.offsetWidth;
    let fx: number, fy: number;
    if (map) { const f = map.front(); fx = f.x; fy = f.y - 20; } else { const sr = stage.getBoundingClientRect(), cr = card.getBoundingClientRect(); fx = cr.left - sr.left + cr.width / 2; fy = cr.bottom - sr.top - 52; }
    fx = Math.min(W - cw / 2 - 8, Math.max(cw / 2 + 8, fx)); fy = Math.min(stage.clientHeight - 48, fy);
    ctl.style.transform = `translate3d(${(fx - cw / 2).toFixed(1)}px, ${fy.toFixed(1)}px, 0)`;
    // the call's state and captions: beside him, on his start side (the panels are on the end side)
    const pw = call.offsetWidth, x = rtl() ? Math.min(W - pw - 8, r.x1 - w * 0.06) : Math.max(8, r.x0 + w * 0.06 - pw);
    call.style.transform = `translate3d(${x.toFixed(1)}px, ${(r.y0 + h * 0.18).toFixed(1)}px, 0)`;
  }

  (function frame() {
    requestAnimationFrame(frame);
    place();
    for (const f of frames) f();
  })();

  let presentId = 0;
  return {
    attach(m) {
      map = m;
      stage.classList.toggle("v3d", !!m); stage.classList.toggle("v2d", !m);
      relayout();
    },
    present(c, opt = {}) {
      const my = ++presentId;
      if (map) return map.present(c, opt);
      // the 2D card zooms by itself (map2d.ts); he stays where he stands
      return new Promise((res) => setTimeout(res, o.reducedMotion || opt.duration === 0 ? 0 : 900)).then(() => { if (my === presentId) relayout(); });
    },
    gesture(c) { map?.guideFace(c); el.classList.add("present"); setTimeout(() => el.classList.remove("present"), 3200); },
    talking(on) { el.classList.toggle("talk", on); map?.guideTalking(on); },
    head() {
      if (map) return map.guideHead();
      return { x: (r.x0 + r.x1) / 2, y: r.y0 + (r.y1 - r.y0) * 0.04 };
    },
    rect: () => r,
    isWalking: () => !!map && map.guideWalking(),
    stop() { el.classList.remove("present", "talk"); map?.guideTalking(false); map?.guideFace(null); },
    onFrame(f) { frames.push(f); },
    relayout,
  };
}
