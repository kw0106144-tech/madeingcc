// Zayed's moving figure: pre-rendered clips of his own Anam avatar, cut out of the office and packed as "colour over alpha" H.264
// (the top half is the colour, the bottom half the alpha as grey), drawn to a canvas (shown on his plane behind the map table in
// the 3D scene, presenter.ts, and as his picture behind the 2D map card), the method of Reem and Sheikha on the national
// platforms (madeinomangate data/reem-live.js). Made by scripts/zayed-clips.py:
//   media/zayed/zayed-cut-idle.mp4  the avatar's idle loop: muted, always playing while the page is in view
//   media/zayed/zayed-cut-home.mp4  his welcome with his own voice and lip-sync (Anam avatar video avv_eb1d5f7d-…): at the visitor's
//                                   first tap anywhere on an Arabic page (the browser's autoplay rule), or with «▶ اسمع زايد»
//   img/zayed-cut.webp              the idle loop's first frame: shown until the clip draws, and the only picture with reduced motion
// The voice is the clip's own sound track, so voice and lips are one element; if his picture does not reach the canvas while the
// voice runs, the voice stops. iPhone Safari decodes only a video that is in the page, so both clips sit inside his figure
// (invisible: the canvas shows him). The tab hidden or no sign of the visitor for 30 s → the idle loop rests (nothing decoded).
// Save-Data → nothing loads before a tap on him.

export interface FigureApi {
  /** true when the clips can play here (not reduced motion, a canvas and H.264) */
  readonly moving: boolean;
  /** his welcome with sound; resolves true once it plays, false when the browser refused it */
  welcome(): Promise<boolean>;
  stopWelcome(): void;
  welcoming(): boolean;
  /** seconds into his welcome while it plays, else null */
  clock(): number | null;
  onWelcome(f: (on: boolean) => void): void;
  /** during a live call nothing plays here (the call's stream shows him) */
  hold(on: boolean): void;
  /** every tap or key (capture phase): unlocks the clips inside the gesture and, the first time, starts his welcome */
  firstTap(e: Event): void;
  /** true for about a second after a tap started his welcome (the same tap's click must not stop it again) */
  tapStarted(): boolean;
  /** the canvas his clips are drawn to (the 3D scene shows it on his plane, presenter.ts) */
  readonly canvas: HTMLCanvasElement | null;
  /** how many frames of his clips have been drawn (0: none yet, or the clips cannot play: his still picture shows) */
  frames(): number;
  /** the hologram's scanlines and light sweep drawn on the canvas (the 2D view); the 3D scene draws its own */
  setFx(on: boolean): void;
}

const V_IDLE = "media/zayed/zayed-cut-idle.mp4", V_HOME = "media/zayed/zayed-cut-home.mp4";

export function createFigure(fig: HTMLElement, o: { reducedMotion: boolean; autoWelcome: () => boolean }): FigureApi {
  const cnv = fig.querySelector("canvas") as HTMLCanvasElement;
  const SAVE = !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let can = !o.reducedMotion && !!cnv?.getContext && (() => {
    try { const v = document.createElement("video"); return !!(v.canPlayType('video/mp4; codecs="avc1.64001F, mp4a.40.2"') || v.canPlayType('video/mp4; codecs="avc1.42E01E"')); } catch { return false; }
  })();
  let cx: CanvasRenderingContext2D | null = null, bx: CanvasRenderingContext2D | null = null, out: ImageData | null = null, scan: CanvasPattern | null = null;
  let vIdle: HTMLVideoElement | null = null, vTalk: HTMLVideoElement | null = null, cur: HTMLVideoElement | null = null;
  let tmr = 0, held = false, idleOk = false, talkSeen = false, lastAct = Date.now(), lastT = -1, drawn = 0, fx = true;
  const subs: Array<(on: boolean) => void> = [];
  const emit = (on: boolean) => subs.forEach((f) => f(on));

  function mkV(src: string, loop: boolean) {
    const v = document.createElement("video");
    v.muted = loop; v.defaultMuted = loop; if (loop) v.setAttribute("muted", "");
    v.loop = loop; v.playsInline = true; v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.setAttribute("disableremoteplayback", "");
    v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v.className = "zh-clip";
    v.preload = loop && !SAVE ? "auto" : "none"; v.src = src;
    fig.insertBefore(v, fig.firstChild);
    return v;
  }

  // one frame: the colour half with the alpha half as its alpha; then the hologram's scanlines and light sweep on him only
  function draw(v: HTMLVideoElement) {
    const w = v.videoWidth, h = v.videoHeight >> 1;
    if (!cx || cnv.width !== w || cnv.height !== h) {
      cnv.width = w; cnv.height = h; cx = cnv.getContext("2d");
      const b = document.createElement("canvas"); b.width = w; b.height = h * 2;
      bx = b.getContext("2d", { willReadFrequently: true }); out = cx!.createImageData(w, h);
      const p = document.createElement("canvas"); p.width = 2; p.height = 3;
      const px = p.getContext("2d")!; px.fillStyle = "rgba(120, 230, 255, .16)"; px.fillRect(0, 0, 2, 1);
      scan = cx!.createPattern(p, "repeat");
    }
    if (!cx || !bx || !out) return false;
    bx.drawImage(v, 0, 0, w, h * 2);
    const d = bx.getImageData(0, 0, w, h * 2).data, od = out.data, n = w * h * 4;
    let a = 0;
    for (let i = 0; i < n; i += 4) { od[i] = d[i]; od[i + 1] = d[i + 1]; od[i + 2] = d[i + 2]; const al = d[n + i]; od[i + 3] = al < 6 ? 0 : al; a += al; }
    if (a < w * h * 20) return false;   // an empty frame (a video the browser did not decode) never replaces his picture
    cx.putImageData(out, 0, 0);
    if (!fx) return true;
    cx.globalCompositeOperation = "source-atop";
    if (scan) { cx.fillStyle = scan; cx.fillRect(0, 0, w, h); }
    const k = (performance.now() % 9000) / 9000;   // the sweep: a band of light down his figure, once every 9 s
    if (k < 0.4) {
      const y = (k / 0.4) * h * 1.4 - h * 0.2, g = cx.createLinearGradient(0, y - h * 0.12, 0, y + h * 0.12);
      g.addColorStop(0, "rgba(170, 240, 255, 0)"); g.addColorStop(0.5, "rgba(200, 248, 255, .22)"); g.addColorStop(1, "rgba(170, 240, 255, 0)");
      cx.fillStyle = g; cx.fillRect(0, y - h * 0.12, w, h * 0.24);
    }
    cx.globalCompositeOperation = "source-over";
    return true;
  }

  function frame() {
    tmr = 0;
    if (!cur || held || document.hidden) return;
    if (cur.readyState >= 2 && cur.videoWidth && cur.currentTime !== lastT) {
      try {
        if (draw(cur)) {
          lastT = cur.currentTime; drawn++;
          if (cur === vTalk && cur.currentTime > 0) talkSeen = true;
          fig.classList.add("on");
        }
      } catch { can = false; stopAll(); return; }
    }
    if (guard()) return;
    if (cur === vIdle && Date.now() - lastAct > 30000) { vIdle.pause(); return; }   // resting until the visitor moves again
    tmr = window.setTimeout(frame, cur === vTalk ? 40 : 50);
  }
  // his voice runs but his picture does not reach the canvas: the voice stops, his still picture stays
  function guard() {
    if (cur !== vTalk || !vTalk || talkSeen || vTalk.paused || !(vTalk.currentTime > 1)) return false;
    can = false; stopAll(); return true;
  }
  const loop = () => { if (!tmr && can) tmr = window.setTimeout(frame, 30); };

  function idle() {
    if (!can || held || (SAVE && !idleOk)) return;
    if (!vIdle) vIdle = mkV(V_IDLE, true);
    cur = vIdle; lastT = -1;
    let pr: Promise<void> | undefined;
    try { pr = vIdle.play(); } catch { pr = undefined; }
    if (pr) pr.then(idlePlayed, () => { /* Low Power Mode: the first tap starts it */ }); else idlePlayed();
    loop();
  }
  function idlePlayed() { idleOk = true; if (cur && cur !== vIdle && vIdle) try { vIdle.pause(); } catch { /* */ } }
  function stopAll() {
    const was = cur === vTalk && !!vTalk && !vTalk.paused;
    try { vTalk?.pause(); } catch { /* */ } try { vIdle?.pause(); } catch { /* */ }
    cur = null; if (tmr) { clearTimeout(tmr); tmr = 0; }
    if (!can) fig.classList.remove("on");
    if (was) emit(false);
  }

  function welcome(): Promise<boolean> {
    if (!can || held) return Promise.resolve(false);
    if (!vTalk) {
      vTalk = mkV(V_HOME, false);
      vTalk.addEventListener("ended", () => { if (cur === vTalk) { emit(false); idle(); } });
      vTalk.addEventListener("timeupdate", guard);
    }
    vTalk.muted = false; vTalk.volume = 1; try { vTalk.currentTime = 0; } catch { /* */ }
    let pr: Promise<void> | undefined;
    try { pr = vTalk.play(); } catch { pr = undefined; }
    cur = vTalk; talkSeen = false; lastT = -1;
    if (vIdle && !vIdle.paused) try { vIdle.pause(); } catch { /* */ }
    loop();
    const ok = () => { try { sessionStorage.setItem("mgcc-zw", "1"); } catch { /* */ } emit(true); return true; };
    if (!pr) return Promise.resolve(ok());
    return pr.then(ok, () => { if (cur === vTalk) { cur = null; idle(); } return false; });
  }
  function stopWelcome() { if (vTalk && cur === vTalk) { const on = !vTalk.paused; vTalk.pause(); if (on) emit(false); cur = null; idle(); } }
  const welcoming = () => !!vTalk && cur === vTalk && !vTalk.paused;
  const talked = () => { try { return sessionStorage.getItem("mgcc-zw") === "1"; } catch { return false; } };

  let tapBusy = false, tapAt = 0;
  function firstTap(e: Event) {
    lastAct = Date.now();
    if (!can || held) return;
    const el = e.target as Element | null;
    const own = !!el?.closest?.("#zayed button, #zayed [data-z], [data-act=hear], [data-act=zayed], #btn-lang, input, textarea, select, dialog");
    const onHim = !!el?.closest?.("#zayed .zh-body");
    if (SAVE && !onHim && !own) return;
    // the idle loop inside the gesture: Safari then lets it play again later without a tap
    if (!idleOk && !(vIdle && cur === vIdle && !vIdle.paused)) {
      if (!vIdle) vIdle = mkV(V_IDLE, true);
      let pi: Promise<void> | undefined; try { pi = vIdle.play(); } catch { pi = undefined; }
      if (pi) pi.then(() => { idlePlayed(); if (!cur) idle(); }, () => { /* */ }); else idlePlayed();
      if (!cur) { cur = vIdle; loop(); }
    }
    if (own || tapBusy || talked() || welcoming() || !o.autoWelcome()) return;
    tapBusy = true; tapAt = Date.now();
    welcome().then((ok) => { tapBusy = false; if (!ok) tapAt = 0; });
  }

  function wake() {
    lastAct = Date.now();
    if (cur === vIdle && vIdle && vIdle.paused && !held && !document.hidden) { vIdle.play()?.catch(() => { /* */ }); loop(); }
  }
  ["pointermove", "pointerdown", "keydown", "scroll", "touchstart"].forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { if (welcoming()) stopWelcome(); vIdle?.pause(); if (tmr) { clearTimeout(tmr); tmr = 0; } }
    else { wake(); loop(); }
  });

  if (can && !SAVE) { if (document.readyState === "complete") setTimeout(idle, 300); else window.addEventListener("load", () => setTimeout(idle, 300)); }

  return {
    get moving() { return can; },
    welcome, stopWelcome, welcoming,
    clock: () => (welcoming() && vTalk ? vTalk.currentTime : null),
    onWelcome(f) { subs.push(f); },
    hold(on) { held = on; if (on) stopAll(); else setTimeout(idle, 300); },
    firstTap,
    tapStarted: () => Date.now() - tapAt < 1200,
    canvas: cnv || null,
    frames: () => (can ? drawn : 0),
    setFx(on) { fx = on; lastT = -1; },
  };
}
