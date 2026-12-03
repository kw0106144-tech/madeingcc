// «زايد / Zayed», the one guide of the page: the owner's own photoreal Anam avatar (public/img/zayed.webp, a white kandura,
// ghutra and black agal) standing beside the map table in a tall holographic frame, like the standing assistants of the
// national platforms. The office background of the photo is faded out by a soft silhouette mask (public/img/zayed-mask.webp,
// scripts/zayed-mask.py), so he reads as a hologram projected beside the table: a thin glow edge, scanlines, a floor light
// ring, a slow breathing and a light sweep (no animation with reduced motion).
// When a country is picked he glides along the table edge to that country's side; the speech bubble comes from his head.
// His live call (zayed.ts) plays the Anam video stream inside this same frame (#zayed-video).
// Desktop: about 64 % of the stage height on the start side. Phone: a smaller hologram in a bottom corner, never over the
// selected country. It is HTML over the map, so it is the same in the 3D view and the 2D fallback.
import type { Rect } from "./map3d";

export interface GuideApi {
  walkBeside(r: Rect | null): Promise<void>;   // glide along the table edge to stand beside a screen rectangle (a country); null = home
  gesture(): Promise<void>;                     // turn toward the table and present the country
  talking(on: boolean): void;
  head(): { x: number; y: number };             // stage px, just above his head (the speech bubble's tail)
  rect(): Rect;                                 // stage px of the hologram
  lane(): number;                               // the width his home place takes on the start side (the map's inset)
  isWalking(): boolean;
  stop(): void;
  onFrame(f: () => void): void;                 // called on every animation frame (bubble, label occlusion)
  relayout(): void;
}

const FRAME_H = { desk: 0.64, phone: 0.42 };   // the frame's height, a share of the stage height
const ASPECT = 0.6;                              // frame width : height
const BASE = { desk: 58, phone: 10 };           // px under the frame: the light ring and the button row
const MARGIN = { desk: 40, phone: 6 };
const GAP = 14;                                  // px between him and the country

export function createGuide(stage: HTMLElement, el: HTMLElement, o: { reducedMotion: boolean; phone: () => boolean }): GuideApi {
  let W = 1, H = 1, fw = 1, fh = 1, x = NaN, home = true;
  let glide = null as { from: number; to: number; t: number; d: number; done: () => void } | null;
  let gestureId = 0;
  const frames: Array<() => void> = [];
  const rtl = () => document.documentElement.dir === "rtl";
  const ph = () => o.phone();

  function relayout() {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    fh = Math.round(H * (ph() ? FRAME_H.phone : FRAME_H.desk));
    fw = Math.round(fh * ASPECT);
    if (!ph()) { const cap = Math.round(W * 0.26); if (fw > cap) { fw = cap; fh = Math.round(fw / ASPECT); } }
    el.style.setProperty("--zh-w", fw + "px"); el.style.setProperty("--zh-h", fh + "px");
    if (home || Number.isNaN(x)) x = homeX();
    x = clampX(x);
    place();
  }
  const margin = () => (ph() ? MARGIN.phone : MARGIN.desk);
  const homeX = () => (rtl() ? W - margin() - fw / 2 : margin() + fw / 2);
  const otherX = () => (rtl() ? margin() + fw / 2 : W - margin() - fw / 2);
  const clampX = (v: number) => Math.min(W - fw / 2 - 4, Math.max(fw / 2 + 4, v));
  function place() { el.style.transform = `translate3d(${(x - fw / 2).toFixed(1)}px, 0, 0)`; }
  function rect(at = x): Rect {
    const y1 = H - (ph() ? BASE.phone : BASE.desk), y0 = y1 - fh;
    return { x0: at - fw / 2, x1: at + fw / 2, y0, y1 };
  }

  const ro = new ResizeObserver(() => relayout()); ro.observe(stage);
  relayout();
  el.hidden = false;

  const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  let last = performance.now();
  (function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    if (glide) {
      glide.t += dt / glide.d;
      const k = Math.min(1, glide.t);
      x = glide.from + (glide.to - glide.from) * ease(k); place();
      if (k >= 1) { const g = glide; glide = null; el.classList.remove("glide"); g.done(); }
    }
    for (const f of frames) f();
  })(last);

  function moveTo(to: number): Promise<void> {
    to = clampX(to);
    if (glide) { const g = glide; glide = null; g.done(); }
    const dist = Math.abs(to - x);
    if (o.reducedMotion || dist < 2) { x = to; place(); el.classList.remove("glide"); return Promise.resolve(); }
    el.classList.add("glide");
    el.style.setProperty("--zh-dir", to < x ? "-1" : "1");
    return new Promise((resolve) => { glide = { from: x, to, t: 0, d: Math.min(1.5, Math.max(0.5, dist / 650)), done: resolve }; });
  }

  return {
    walkBeside(r) {
      relayout();
      if (!r) { home = true; return moveTo(homeX()); }
      if (ph()) {
        // a bottom corner: the other one when the country lies behind the first; else the one it covers least
        const cover = (cx: number) => { const b = rect(cx); return Math.max(0, Math.min(b.x1, r.x1) - Math.max(b.x0, r.x0)) * Math.max(0, Math.min(b.y1, r.y1) - Math.max(b.y0, r.y0)); };
        const a = homeX(), b = otherX();
        home = cover(a) <= cover(b);
        return moveTo(home ? a : b);
      }
      // the start side of the country, along the table edge: never over it, never past his home place
      home = false;
      const to = rtl() ? Math.min(homeX(), r.x1 + GAP + fw / 2) : Math.max(homeX(), r.x0 - GAP - fw / 2);
      if (Math.abs(to - homeX()) < 1) home = true;
      return moveTo(to);
    },
    gesture() {
      if (glide) return Promise.resolve();
      const my = ++gestureId;
      el.classList.add("present");
      setTimeout(() => { if (my === gestureId) el.classList.remove("present"); }, o.reducedMotion ? 600 : 3200);
      return new Promise((resolve) => setTimeout(resolve, o.reducedMotion ? 200 : 900));
    },
    talking(on) { el.classList.toggle("talk", on); },
    head() { const r = rect(); return { x: (r.x0 + r.x1) / 2, y: r.y0 + fh * 0.2 }; },
    rect: () => rect(),
    lane() { relayout(); return ph() ? Math.round(fw * 0.9) : fw + margin() + 16; },   // a phone: the country moves away from his corner
    isWalking: () => !!glide,
    stop() { gestureId++; el.classList.remove("present", "talk"); },
    onFrame(f) { frames.push(f); },
    relayout,
  };
}
