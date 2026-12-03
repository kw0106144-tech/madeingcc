// «زايد / Zayed», the one guide of the page: the owner's own photoreal Anam avatar, cut out of his office and standing on the page
// beside the map table like Reem and Sheikha stand on the national platforms' pages. His figure moves by itself (figure.ts: his
// avatar's idle loop, and his welcome with his own voice), and as projected light: a cyan edge, scanlines and a light sweep on him
// only, gold corner brackets, a cone of light from a floor ring.
// He walks: when a country is picked he goes along the table edge to that country's side, with a step's bob and sway, turned
// toward where he goes, then turns toward the table to present it. The speech bubble comes from his head.
// His live call (zayed.ts) plays the Anam video stream in his place (#zayed-video, the same framing as his clips).
// Desktop: about a quarter of the stage width on the start side. Phone: a smaller figure in a bottom corner, never over the
// selected country. It is HTML over the map, so it is the same in the 3D view and the 2D fallback. Reduced motion: his still
// picture, and he moves to a place at once.
import type { Rect } from "./map3d";

export interface GuideApi {
  walkBeside(r: Rect | null): Promise<void>;   // walk along the table edge to stand beside a screen rectangle (a country); null = home
  gesture(): Promise<void>;                     // turn toward the table and present the country
  talking(on: boolean): void;
  head(): { x: number; y: number };             // stage px, just above his head (the speech bubble's tail)
  rect(): Rect;                                 // stage px of his figure
  lane(): number;                               // the width his home place takes on the start side (the map's inset)
  isWalking(): boolean;
  stop(): void;
  onFrame(f: () => void): void;                 // called on every animation frame (bubble, label occlusion)
  relayout(): void;
}

export const FIG_AR = 580 / 494;                // his clips' colour half, width : height (scripts/zayed-clips.py)
const BASE = { desk: 58, phone: 8 };            // px under him: the light ring and the button row
const MARGIN = { desk: 34, phone: 4 };
const GAP = 10;                                  // px between him and the country
const STRIDE = 78;                               // px of the page per step of his walk

export function createGuide(stage: HTMLElement, el: HTMLElement, o: { reducedMotion: boolean; phone: () => boolean }): GuideApi {
  const body = el.querySelector(".zh-body") as HTMLElement;
  let W = 1, H = 1, fw = 1, fh = 1, x = NaN, home = true;
  let glide = null as { from: number; to: number; t: number; d: number; done: () => void } | null;
  let gestureId = 0, presenting = false;
  let turn = 0, lean = 0, bobA = 0, phase = 0;
  const frames: Array<() => void> = [];
  const rtl = () => document.documentElement.dir === "rtl";
  const ph = () => o.phone();

  function relayout() {
    W = stage.clientWidth || 1; H = stage.clientHeight || 1;
    fw = Math.round(ph() ? Math.min(W * 0.4, H * 0.44 * FIG_AR, 190) : Math.min(W * 0.25, (H - BASE.desk - 40) * 0.62 * FIG_AR, 420));
    fh = Math.round(fw / FIG_AR);
    el.style.setProperty("--zh-w", fw + "px"); el.style.setProperty("--zh-h", fh + "px");
    el.classList.toggle("slim", !ph() && fw < 300);   // a narrow desktop: his name plate shows his name only
    if (home || Number.isNaN(x)) x = homeX();
    x = clampX(x);
    place();
  }
  const margin = () => (ph() ? MARGIN.phone : MARGIN.desk);
  const homeX = () => (rtl() ? W - margin() - fw / 2 : margin() + fw / 2);
  const otherX = () => (rtl() ? margin() + fw / 2 : W - margin() - fw / 2);
  const clampX = (v: number) => Math.min(W - fw / 2 - 2, Math.max(fw / 2 + 2, v));
  function place() { el.style.transform = `translate3d(${(x - fw / 2).toFixed(1)}px, 0, 0)`; }
  function rect(at = x): Rect {
    const y1 = H - (ph() ? BASE.phone : BASE.desk), y0 = y1 - fh;
    return { x0: at - fw / 2, x1: at + fw / 2, y0, y1 };
  }

  const ro = new ResizeObserver(() => relayout()); ro.observe(stage);
  relayout();
  el.hidden = false;

  const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
  let last = performance.now();
  (function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    let vx = 0;
    if (glide) {
      glide.t += dt / glide.d;
      const k = Math.min(1, glide.t), nx = glide.from + (glide.to - glide.from) * ease(k);
      vx = dt ? (nx - x) / dt : 0; phase += (Math.abs(nx - x) / STRIDE) * Math.PI; x = nx; place();
      if (k >= 1) { const g = glide; glide = null; el.classList.remove("glide"); g.done(); }
    }
    if (!o.reducedMotion) {
      // his body: the bob and sway of a step while he walks, a lean into the walk, and a turn toward where he goes (or the table)
      const dir = glide ? Math.sign(glide.to - glide.from) : 0, table = rtl() ? -1 : 1;
      const want = glide ? dir * 20 : presenting ? table * 15 : 0, f = Math.min(1, dt * 5);
      turn += (want - turn) * f;
      lean += ((glide ? Math.max(-1, Math.min(1, vx / 700)) * 3 : 0) - lean) * f;
      bobA += ((glide ? 1 : 0) - bobA) * Math.min(1, dt * 4);
      if (!glide && bobA < 0.02) phase = 0;
      const y = -Math.abs(Math.sin(phase)) * 6 * bobA, rot = Math.sin(phase) * 1.4 * bobA + lean;
      body.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) rotate(${rot.toFixed(2)}deg) rotateY(${turn.toFixed(2)}deg)`;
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
    // a walking pace, not a jump: about 420 px a second, at most 2.2 s
    return new Promise((resolve) => { glide = { from: x, to, t: 0, d: Math.min(2.2, Math.max(0.7, dist / 420)), done: resolve }; });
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
      presenting = true; el.classList.add("present");
      setTimeout(() => { if (my === gestureId) { presenting = false; el.classList.remove("present"); } }, o.reducedMotion ? 600 : 3400);
      return new Promise((resolve) => setTimeout(resolve, o.reducedMotion ? 200 : 900));
    },
    talking(on) { el.classList.toggle("talk", on); },
    head() { const r = rect(); return { x: (r.x0 + r.x1) / 2, y: r.y0 + fh * 0.06 }; },
    rect: () => rect(),
    lane() { relayout(); return ph() ? Math.round(fw * 0.8) : fw + margin() + 10; },   // a phone: the country moves away from his corner
    isWalking: () => !!glide,
    stop() { gestureId++; presenting = false; el.classList.remove("present", "talk"); },
    onFrame(f) { frames.push(f); },
    relayout,
  };
}
