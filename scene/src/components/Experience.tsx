"use client";
// The 3D executive presentation room — the homepage of www.madeingcc.org. Zayed standing beside the holographic GCC table, the
// countries on the table, the screens that rise from it, and the flow: enter → Zayed greets (his voice) → he turns to the table and
// the countries light up → the tour: Saudi Arabia, the UAE, Qatar, Kuwait and Oman each rise on their screen while he explains
// them (one clip each), Bahrain «قريباً» (a caption line, no clip) → back to the establishing shot. Next / stop controls; any
// country can be picked at any time (on the table or in the tour strip) and he explains it. «🎥 كلّم زايد مباشرة» opens his live
// call on a holographic screen next to him. The slim bar keeps the site's navigation (the site itself is at /explore/).
import { PerformanceMonitor } from "@react-three/drei";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { room, useRoom } from "@/lib/store";
import { loadSceneData, type SceneData } from "@/lib/data";
import type { Geo } from "@/lib/geo";
import { mapRect, TABLE_Y } from "@/lib/geo";
import { tr, EXPLORE, S } from "@/lib/i18n";
import { HOME, CLIPS, clipOf, cueAt, type Clip } from "@/lib/script";
import { byCode, L, TOUR, type Code } from "@/lib/countries";
import { P } from "@/lib/palette";
import { Room } from "./Room";
import { HoloTable } from "./HoloTable";
import { GccMap } from "./GccMap";
import { HoloScreens, screenPlace } from "./HoloScreen";
import { ZayedCharacter, type ZayedApi } from "./ZayedCharacter";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { zayedPos, zayedPresent, zayedScale } from "./layout";
import { Fallback } from "./Fallback";
import { closeLive, endCall, mockLive, openLive, probe, sayText, start as startLive, toggleMic, useLive } from "./LiveCall";

function Env() {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env; scene.environmentIntensity = 0.32;
    scene.background = new THREE.Color(P.room0);
    scene.fog = new THREE.FogExp2(P.room0, 0.055);
    pm.dispose();
    return () => { env.dispose(); scene.environment = null; };
  }, [gl, scene]);
  return null;
}

function Ready() {
  const { gl, scene, camera } = useThree();
  useEffect(() => { if (new URLSearchParams(location.search).has("shot")) Object.assign(window as unknown as Record<string, unknown>, { __gl: gl, __scene: scene, __cam: camera }); }, [gl, scene, camera]);
  useEffect(() => { const t = setTimeout(() => room.set({ ready: true }), 300); return () => clearTimeout(t); }, []);
  return null;
}

function Scene({ geo, data, zayed, phone, reducedMotion }: { geo: Geo; data: SceneData | null; zayed: React.RefObject<ZayedApi | null>; phone: boolean; reducedMotion: boolean }) {
  return (
    <>
      <Env />
      <hemisphereLight args={["#f1e1d2", "#1a0f07", 0.35]} />
      {/* the key light: a warm cream spot from the ceiling cove onto the table and Zayed */}
      <spotLight position={[0.6, 4.1, 1.6]} angle={0.75} penumbra={0.8} intensity={22} distance={9} decay={1.6} color={"#f7e3c8"} target-position={[0.4, 0.9, 0]} />
      <directionalLight position={[-3, 3, 4]} intensity={0.35} color={"#e8c9a2"} />
      <Room phone={phone} reflect={!phone} />
      <HoloTable phone={phone} />
      <GccMap geo={geo} data={data} />
      <HoloScreens data={data} />
      <ZayedCharacter ref={zayed} position={zayedPos(phone)} presentAt={zayedPresent(phone)} scale={zayedScale(phone)} baseYaw={phone ? -0.15 : -0.35} reducedMotion={reducedMotion} />
      <CameraRig reducedMotion={reducedMotion} />
      <Effects strength={phone ? 0.5 : 0.62} />
      <Ready />
    </>
  );
}

/** the room needs WebGL 2 (three.js r163+); without it (or with ?nogl, checks only) the page shows the poster (Fallback) */
function hasWebGL(): boolean {
  if (new URLSearchParams(location.search).has("nogl")) return false;
  try { const c = document.createElement("canvas"); return !!c.getContext("webgl2"); } catch { return false; }
}

/** a control: its icon, and its label (on phones only the icon shows, the label stays its accessible name) */
function Ctl({ icon, label, className = "", ...rest }: { icon: string; label: string } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={"ctl " + className} aria-label={label} title={label} {...rest}><span className="ctl-i" aria-hidden>{icon}</span><span className="ctl-t">{label}</span></button>;
}

/** the logo on its cream plate (the top bar) */
function Brand({ lang }: { lang: "ar" | "en" }) {
  return (
    <a className="brand" href="/" aria-label={tr("logoAlt", lang)}>
      <span className="brand-plate"><img src="/brand/logo-64.webp" srcSet="/brand/logo-64.webp 1x, /brand/logo-128.webp 2x" alt={tr("logoAlt", lang)} height={32} width={78} /></span>
      <small>{tr("brandSub", lang)}</small>
    </a>
  );
}

export default function Experience() {
  const lang = useRoom((s) => s.lang);
  const phase = useRoom((s) => s.phase);
  const selected = useRoom((s) => s.selected);
  const speaking = useRoom((s) => s.speaking);
  const clipTime = useRoom((s) => s.clipTime);
  const muted = useRoom((s) => s.muted);
  const ready = useRoom((s) => s.ready);
  const tour = useRoom((s) => s.tour);
  const line = useRoom((s) => s.line);
  const live = useRoom((s) => s.live);
  const liveAvail = useLive((s) => s.avail);
  const micMuted = useLive((s) => s.muted);
  const capPersona = useLive((s) => s.capPersona);
  const capUser = useLive((s) => s.capUser);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [data, setData] = useState<SceneData | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [lost, setLost] = useState(false);
  const [dpr, setDpr] = useState<number | [number, number]>(() => [1, typeof window !== "undefined" && window.innerWidth < 760 ? 2 : 1.5]);
  const [phone, setPhone] = useState(false);
  const zayed = useRef<ZayedApi | null>(null);
  const token = useRef(0);
  const timers = useRef<number[]>([]);
  const tourAt = useRef(-1);
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    setWebgl(hasWebGL());
    const q = new URLSearchParams(location.search);
    // /en/ is the room in English (seo/build.mjs writes it); ?lang= still wins
    const l = q.get("lang") === "en" || (q.get("lang") !== "ar" && location.pathname.startsWith("/en")) ? "en" : "ar";
    const onSize = () => { const p = window.innerWidth / Math.max(1, window.innerHeight) < 0.9 || window.innerWidth < 700; setPhone(p); room.set({ phone: p }); };
    onSize(); window.addEventListener("resize", onSize);
    room.set({ lang: l });
    fetch("/data/gcc-geo.json").then((r) => r.json()).then(setGeo).catch(() => setGeo(null));
    loadSceneData().then((d) => { setData(d); room.set({ dataReady: true }); });
    probe();
    return () => window.removeEventListener("resize", onSize);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    // the homepage titles of the central SEO registry (seo/meta.mjs, key "home")
    document.title = lang === "ar" ? "صنع في الخليج | منظومة الأعمال والصناعة والتجارة في دول الخليج" : "Made in GCC | GCC Business, Industry & Trade Platform";
  }, [lang]);

  /* ---------- the director ---------- */
  const clearTimers = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; };
  const later = (ms: number, f: () => void) => { const my = token.current; timers.current.push(window.setTimeout(() => { if (my === token.current) f(); }, ms)); };
  const tableCentre = useMemo(() => { const R = mapRect(); return new THREE.Vector3(R.cx - 0.1, TABLE_Y + 0.05, R.cz); }, []);
  const pointAtScreen = (code: Code | "LIVE") => {
    const p = screenPlace(code, room.get().phone);
    zayed.current?.pointAt(new THREE.Vector3(p.center.x + p.size.w * 0.42, p.center.y - p.size.h * 0.38, p.center.z));
  };

  // one country: its screen rises, he turns to it, points and (if it has a clip) explains it; resolves when he is done
  const presentCountry = useCallback((code: Code, then?: () => void) => {
    const z = zayed.current; if (!z) return;
    const p = screenPlace(code, room.get().phone);
    room.set({ selected: code, focus: null, line: null });
    z.stop();
    z.turnTo(p.center);
    const clip = clipOf(code), my = token.current;
    if (clip) {
      z.preload(clip.src);
      later(1150, () => {
        pointAtScreen(code);
        z.talk(clip).then((done) => {
          if (my !== token.current) return;
          z.pointAt(null); z.turnTo(null); room.set({ focus: null });
          if (done && then) later(1300, then);
        });
      });
    } else {
      // Bahrain: no platform yet, one line («قريباً») and no clip
      later(1000, () => { pointAtScreen(code); room.set({ line: S.bahrainLine as [string, string] }); });
      later(5200, () => { z.pointAt(null); z.turnTo(null); room.set({ line: null }); if (then) later(600, then); });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const endTour = useCallback(() => {
    tourAt.current = -1;
    zayed.current?.pointAt(null); zayed.current?.turnTo(null);
    room.set({ tour: false, selected: null, line: null, focus: null });
  }, []);
  const tourStep = useCallback((i: number) => {
    if (i >= TOUR.length) { endTour(); return; }
    tourAt.current = i;
    room.set({ tour: true });
    // the next country's clip loads while this one plays
    const nxt = TOUR[i + 1] ? clipOf(TOUR[i + 1]) : null;
    presentCountry(TOUR[i], () => tourStep(i + 1));
    if (nxt) later(2500, () => zayed.current?.preload(nxt.src));
  }, [presentCountry, endTour]); // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { token.current++; clearTimers(); zayed.current?.stop(); };
  const startTour = (from = 0) => { reset(); if (room.get().live !== "off") void closeLive(); room.set({ phase: "free", lit: 1 }); tourStep(from); };
  const nextStep = () => { const i = tourAt.current; reset(); if (i < 0) { endTour(); return; } tourStep(i + 1); };
  const stopTour = () => { reset(); endTour(); };

  const startGreeting = useCallback(() => {
    const z = zayed.current; if (!z) return;
    token.current++; clearTimers();
    z.stop(); z.pointAt(null); z.turnTo(null);
    tourAt.current = -1;
    room.set({ selected: null, lit: 0, focus: null, tour: false, line: null });
    const my = token.current;
    later(reducedMotion ? 200 : 1500, () => {
      room.set({ phase: "greeting" });
      z.talk(HOME).then((done) => {
        if (my !== token.current) return;
        z.pointAt(null); z.turnTo(null);
        room.set({ lit: 1, phase: "free" });
        if (done) later(700, () => tourStep(0));
      });
    });
  }, [tourStep, reducedMotion]); // eslint-disable-line react-hooks/exhaustive-deps

  const enter = () => {
    // inside the gesture: load his welcome and the first country, and unlock both players for sound (Safari); then the camera
    // pushes in and he greets
    const z = zayed.current;
    z?.setMuted(room.get().muted);
    z?.preload(HOME.src); z?.preload(CLIPS.SA.src);
    z?.unlock();
    room.set({ phase: "entering" });
    startGreeting();
  };

  // the greeting's gesture: at the words «منصاتنا الوطنية» he turns to the table and points; the countries light up in turn
  useEffect(() => {
    const z = zayed.current;
    if (!z || speaking !== "home") return;
    const t = clipTime;
    if (t >= 8.3 && t < 14.6) {
      if (room.get().focus !== "countries") { z.turnTo(tableCentre); z.pointAt(tableCentre); room.set({ focus: "countries" }); }
      room.set({ lit: Math.min(1, (t - 8.3) / 5.2) });
    } else if (t >= 14.6 && room.get().focus === "countries") {
      z.pointAt(null); z.turnTo(null); room.set({ focus: "table", lit: 1 });
    }
  }, [clipTime, speaking, tableCentre]);
  // a country's clip: the tile of what he speaks about lights
  useEffect(() => {
    if (!speaking || speaking === "home") return;
    const c = cueAt(CLIPS[speaking], clipTime);
    room.set({ focus: c?.focus ?? null });
  }, [clipTime, speaking]);

  // a country picked (on the table, its name, or the tour strip): he explains it (the tour stops)
  const pick = useCallback((code: Code) => {
    const s = room.get();
    if (s.phase === "intro") return;
    reset();
    if (s.live !== "off") void closeLive();
    tourAt.current = -1;
    room.set({ tour: false, line: null });
    if (s.phase === "greeting" || s.phase === "entering") room.set({ phase: "free", lit: 1 });
    if (s.selected === code && s.live === "off") { closeScreen(); return; }
    presentCountry(code);
  }, [presentCountry]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onPick = (e: Event) => pick((e as CustomEvent<Code>).detail);
    window.addEventListener("mig-pick", onPick);
    return () => window.removeEventListener("mig-pick", onPick);
  }, [pick]);

  const closeScreen = () => {
    reset();
    tourAt.current = -1;
    zayed.current?.pointAt(null); zayed.current?.turnTo(null);
    room.set({ selected: null, focus: null, tour: false, line: null });
  };

  // the live call: the tour and his clips stop, he turns toward the live screen and idles while the stream plays there
  const goLive = () => {
    reset(); tourAt.current = -1;
    room.set({ tour: false, line: null, selected: null, focus: null, phase: "free", lit: 1 });
    void openLive();
    const z = zayed.current;
    if (z) { const p = screenPlace("LIVE", room.get().phone); z.turnTo(p.center); later(900, () => pointAtScreen("LIVE")); later(3200, () => z.pointAt(null)); }
  };
  const leaveLive = () => { void closeLive(); zayed.current?.turnTo(null); zayed.current?.pointAt(null); };

  // checks only: ?shot exposes the director to the screenshot script (scene/scripts/shots.mjs)
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("shot")) return;
    (window as unknown as Record<string, unknown>).__mig = { room, zayed: () => zayed.current, enter, pick, tour: startTour, next: nextStep, goLive, mockLive, sayText, endCall };
  });
  const toggleMute = () => { const m = !room.get().muted; room.set({ muted: m }); zayed.current?.setMuted(m); };
  const skip = () => {
    if (room.get().speaking === "home") { startTour(0); return; }
    if (room.get().tour) { nextStep(); return; }
    zayed.current?.stop();
  };

  const clip: Clip | null = speaking ? CLIPS[speaking] : null;
  const cue = clip ? cueAt(clip, clipTime) : null;
  const R = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const nav: Array<[Parameters<typeof tr>[0], string]> = [["navAbout", "#sec-about"], ["navCountries", "#sec-countries"], ["navIndustries", "#sec-industries"], ["navTenders", "#sec-tenders"], ["navSuppliers", "#sec-suppliers"]];
  const inLive = live !== "off";
  const inCall = live === "live" || live === "connecting";
  // the live call's captions are in the language he speaks (he answers in the visitor's language): only the label is the page's
  const pc = capPersona.trim(), uc = capUser.trim();
  const liveCap: [string, string] | null = pc ? [R("zayed"), pc.length > 200 ? "…" + pc.slice(-200) : pc] : uc ? [R("liveYou"), uc] : null;
  const capText = inLive ? "" : cue ? cue.text[lang === "ar" ? 0 : 1] : line ? line[lang === "ar" ? 0 : 1] : "";

  return (
    <div className={"room" + (phone ? " is-phone" : "") + (inLive ? " is-live" : "")} data-phase={phase}>
      <header className="bar">
        <Brand lang={lang} />
        <nav className="nav" aria-label={R("navHome")}>
          {nav.map(([k, h]) => <a key={k} href={EXPLORE + "?lang=" + lang + h}>{R(k)}</a>)}
        </nav>
        <a className="explore" href={EXPLORE + "?lang=" + lang}>{R("navExplore")}</a>
        <button className="lang" onClick={() => room.set({ lang: lang === "ar" ? "en" : "ar" })} aria-label={R("langSwitchAria")}>{R("langSwitch")}</button>
      </header>

      <div className="stage">
        {webgl && geo ? (
          <Canvas
            onCreated={({ gl }) => {
              // a lost context (the GPU reset, too many tabs): the poster instead of a frozen or blank room
              gl.domElement.addEventListener("webglcontextlost", (e) => { e.preventDefault(); void closeLive(); zayed.current?.stop(); setLost(true); setWebgl(false); }, { once: true });
            }}
            dpr={dpr}
            gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
            camera={{ fov: 36, near: 0.05, far: 60, position: [1.4, 2.5, 7.2] }}
            onPointerMissed={() => room.set({ hover: null })}
          >
            {/* a GPU that cannot keep up (a large screen, a laptop's integrated GPU): fewer pixels before it stalls or resets */}
            <PerformanceMonitor flipflops={2} onDecline={() => setDpr(1)} onFallback={() => setDpr(1)} />
            <Suspense fallback={null}>
              <Scene geo={geo} data={data} zayed={zayed} phone={phone} reducedMotion={reducedMotion} />
            </Suspense>
          </Canvas>
        ) : null}
        {!webgl ? <Fallback data={data} phone={phone} lost={lost} /> : null}
        <div className="vignette" aria-hidden />
      </div>

      {phase === "intro" && webgl ? (
        <div className="enter">
          <div className="enter-card">
            <img className="enter-logo" src="/brand/logo-light-128.webp" srcSet="/brand/logo-light-128.webp 1x, /brand/logo-light-256.webp 2x" alt={R("logoAlt")} width={310} height={128} />
            <div className="kicker">{R("enterKicker")}</div>
            <h1>{R("enterTitle")}</h1>
            <p>{R("enterSub")}</p>
            <button className="btn btn-gold btn-lg" onClick={enter} disabled={!ready}>{ready ? R("enterBtn") : R("loading")}</button>
            <small>{R("enterNote")}</small>
          </div>
        </div>
      ) : null}

      {phase !== "intro" && !inLive && webgl ? (
        <nav className={"tourbar" + (tour ? " is-tour" : "")} aria-label={R("countriesAria")}>
          {TOUR.map((c) => (
            <button key={c} className={"tb" + (selected === c ? " is-on" : "")} onClick={() => pick(c)} aria-pressed={selected === c}>
              <img src={`/flags/${c.toLowerCase()}.svg`} alt="" width={22} height={16} /><span>{L(byCode(c).name, lang)}</span>
            </button>
          ))}
        </nav>
      ) : null}

      {!webgl ? null : capText ? (
        <div className="captions" aria-live="polite"><span dir={lang === "ar" ? "rtl" : "ltr"}>{capText}</span></div>
      ) : liveCap ? (
        <div className="captions" aria-live="polite"><span dir={lang === "ar" ? "rtl" : "ltr"}><b>{liveCap[0]}:</b> <bdi>{liveCap[1]}</bdi></span></div>
      ) : null}

      {phase !== "intro" && webgl ? (
        <div className="controls">
          {inLive ? (
            <>
              {inCall ? <Ctl onClick={toggleMic} aria-pressed={micMuted} icon={micMuted ? "🎙️" : "🔇"} label={micMuted ? R("liveUnmute") : R("liveMute")} /> : null}
              {inCall ? <Ctl className="ctl-end ctl-keep" onClick={() => void endCall()} icon="⏹" label={R("liveEnd")} /> : null}
              {live === "ended" || live === "error" || live === "busy" ? <Ctl className="ctl-gold ctl-keep" onClick={() => void startLive()} icon="🎥" label={R("liveStart")} /> : null}
              <Ctl onClick={leaveLive} icon="✕" label={R("liveClose")} />
            </>
          ) : (
            <>
              <Ctl onClick={toggleMute} aria-pressed={muted} icon={muted ? "🔇" : "🔊"} label={muted ? R("unmute") : R("mute")} />
              {speaking || tour ? (
                <>
                  <Ctl onClick={skip} icon="⏭" label={tour || speaking === "home" ? R("next") : R("skip")} />
                  {tour ? <Ctl onClick={stopTour} icon="⏹" label={R("stopTour")} /> : null}
                </>
              ) : (
                <>
                  <Ctl className="ctl-keep" onClick={() => startTour(0)} icon="▶" label={R("startTour")} />
                  <Ctl onClick={startGreeting} icon="↺" label={R("replay")} />
                </>
              )}
              {selected && !tour ? <Ctl onClick={closeScreen} icon="✕" label={R("closeScreen")} /> : null}
              <Ctl className={"ctl-live ctl-keep" + (liveAvail === "off" ? " is-soon" : "")} onClick={goLive} icon="🎥" label={liveAvail === "off" ? R("liveSoon") : R("live")} />
            </>
          )}
        </div>
      ) : null}

      {phase === "free" && webgl && !selected && !speaking && !tour && !inLive ? <div className="hint">{R("hintPick")}</div> : null}
    </div>
  );
}
