"use client";
// The 3D executive presentation room: Zayed standing beside the holographic GCC table, the countries on the table, the screens
// that rise from it, and the flow: enter → Zayed greets (his voice) → he turns to the table and the countries light up → Saudi
// Arabia is selected, its screen rises, he turns to it and explains → the screen closes. The visitor can pick any country at any
// time (on the table). A slim bar keeps the ordinary site navigation apart from the scene.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { room, useRoom } from "@/lib/store";
import { loadSceneData, type SceneData } from "@/lib/data";
import type { Geo } from "@/lib/geo";
import { mapRect, TABLE_Y } from "@/lib/geo";
import { tr, SITE } from "@/lib/i18n";
import { HOME, SAUDI, cueAt, type Clip } from "@/lib/script";
import type { Code } from "@/lib/countries";
import { P } from "@/lib/palette";
import { Room } from "./Room";
import { HoloTable } from "./HoloTable";
import { GccMap } from "./GccMap";
import { HoloScreens, screenPlace } from "./HoloScreen";
import { ZayedCharacter, type ZayedApi } from "./ZayedCharacter";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { ZAYED_POS } from "./layout";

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
      <ZayedCharacter ref={zayed} position={ZAYED_POS} baseYaw={-0.35} reducedMotion={reducedMotion} />
      <CameraRig reducedMotion={reducedMotion} />
      <Effects strength={phone ? 0.5 : 0.62} />
      <Ready />
    </>
  );
}

function hasWebGL(): boolean {
  try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch { return false; }
}

export default function Experience() {
  const lang = useRoom((s) => s.lang);
  const phase = useRoom((s) => s.phase);
  const selected = useRoom((s) => s.selected);
  const speaking = useRoom((s) => s.speaking);
  const clipTime = useRoom((s) => s.clipTime);
  const muted = useRoom((s) => s.muted);
  const ready = useRoom((s) => s.ready);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [data, setData] = useState<SceneData | null>(null);
  const [webgl, setWebgl] = useState(true);
  const [phone, setPhone] = useState(false);
  const zayed = useRef<ZayedApi | null>(null);
  const token = useRef(0);
  const timers = useRef<number[]>([]);
  const reducedMotion = useMemo(() => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useEffect(() => {
    setWebgl(hasWebGL());
    const q = new URLSearchParams(location.search);
    const l = q.get("lang") === "en" ? "en" : "ar";
    const onSize = () => { const p = window.innerWidth / Math.max(1, window.innerHeight) < 0.9 || window.innerWidth < 700; setPhone(p); room.set({ phone: p }); };
    onSize(); window.addEventListener("resize", onSize);
    room.set({ lang: l });
    fetch("data/gcc-geo.json").then((r) => r.json()).then(setGeo).catch(() => setGeo(null));
    loadSceneData().then((d) => { setData(d); room.set({ dataReady: true }); });
    return () => window.removeEventListener("resize", onSize);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.title = lang === "ar" ? "قاعة العرض · صنع في الخليج" : "Presentation room · Made in GCC";
  }, [lang]);

  /* ---------- the director ---------- */
  const clearTimers = () => { timers.current.forEach((t) => clearTimeout(t)); timers.current = []; };
  const later = (ms: number, f: () => void) => { const my = token.current; timers.current.push(window.setTimeout(() => { if (my === token.current) f(); }, ms)); };
  const tableCentre = useMemo(() => { const R = mapRect(); return new THREE.Vector3(R.cx - 0.1, TABLE_Y + 0.05, R.cz); }, []);

  const presentCountry = useCallback((code: Code, speak: boolean) => {
    const z = zayed.current; if (!z) return;
    const p = screenPlace(code, room.get().phone);
    room.set({ selected: code, focus: null });
    z.turnTo(p.center);
    if (code === "SA" && speak) {
      const my = token.current;
      later(1150, () => {
        z.pointAt(new THREE.Vector3(p.center.x + p.size.w * 0.42, p.center.y - p.size.h * 0.38, p.center.z));
        z.talk(SAUDI).then((done) => {
          if (my !== token.current) return;
          z.pointAt(null); z.turnTo(null); room.set({ focus: null });
          if (done) later(2600, () => { room.set({ selected: null }); });
        });
      });
    } else {
      z.stop();
      later(1100, () => z.pointAt(new THREE.Vector3(p.center.x + p.size.w * 0.4, p.center.y - p.size.h * 0.36, p.center.z)));
      later(3600, () => z.pointAt(null));
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const startGreeting = useCallback(() => {
    const z = zayed.current; if (!z) return;
    token.current++; clearTimers();
    z.stop(); z.pointAt(null); z.turnTo(null);
    room.set({ selected: null, lit: 0, focus: null });
    const my = token.current;
    later(reducedMotion ? 200 : 1500, () => {
      room.set({ phase: "greeting" });
      z.preload("saudi");
      z.talk(HOME).then((done) => {
        if (my !== token.current) return;
        z.pointAt(null); z.turnTo(null);
        room.set({ lit: 1, phase: "free" });
        if (done) later(700, () => presentCountry("SA", true));
      });
    });
  }, [presentCountry, reducedMotion]); // eslint-disable-line react-hooks/exhaustive-deps

  const enter = () => {
    // unlock both talking clips' sound inside the gesture (Safari), then the camera pushes in and he greets
    zayed.current?.setMuted(room.get().muted);
    zayed.current?.unlock();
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
  // the Saudi clip: the tile of what he speaks about lights
  useEffect(() => {
    if (speaking !== "saudi") return;
    const c = cueAt(SAUDI, clipTime);
    room.set({ focus: c?.focus ?? null });
  }, [clipTime, speaking]);

  // a country picked on the table
  useEffect(() => {
    const onPick = (e: Event) => {
      const code = (e as CustomEvent<Code>).detail;
      const s = room.get();
      if (s.phase === "intro") return;
      token.current++; clearTimers();
      if (s.phase === "greeting" || s.phase === "entering") { zayed.current?.stop(); room.set({ phase: "free", lit: 1 }); }
      if (s.selected === code) { closeScreen(); return; }
      presentCountry(code, true);
    };
    window.addEventListener("mig-pick", onPick);
    return () => window.removeEventListener("mig-pick", onPick);
  }, [presentCountry]); // eslint-disable-line react-hooks/exhaustive-deps

  const closeScreen = () => {
    token.current++; clearTimers();
    const z = zayed.current;
    if (room.get().speaking === "saudi") z?.stop();
    z?.pointAt(null); z?.turnTo(null);
    room.set({ selected: null, focus: null });
  };
  // checks only: ?shot exposes the director to the screenshot script (scene/scripts/shots.mjs)
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("shot")) return;
    (window as unknown as Record<string, unknown>).__mig = { room, zayed: () => zayed.current, enter, pick: (c: Code) => window.dispatchEvent(new CustomEvent("mig-pick", { detail: c })) };
  });
  const toggleMute = () => { const m = !room.get().muted; room.set({ muted: m }); zayed.current?.setMuted(m); };
  const skip = () => { zayed.current?.stop(); };

  const clip: Clip | null = speaking === "home" ? HOME : speaking === "saudi" ? SAUDI : null;
  const cue = clip ? cueAt(clip, clipTime) : null;
  const R = (k: Parameters<typeof tr>[0]) => tr(k, lang);
  const nav: Array<[Parameters<typeof tr>[0], string]> = [["navAbout", "#sec-about"], ["navCountries", "#sec-countries"], ["navIndustries", "#sec-industries"], ["navTenders", "#sec-tenders"], ["navSuppliers", "#sec-suppliers"]];

  return (
    <div className={"room" + (phone ? " is-phone" : "")} data-phase={phase}>
      <header className="bar">
        <a className="brand" href={SITE}>
          <svg viewBox="0 0 64 64" width="26" height="26" aria-hidden><path d="M32 8l20 11v26L32 56 12 45V19z" fill="none" stroke="currentColor" strokeWidth="4" /><circle cx="32" cy="32" r="6" fill="currentColor" /></svg>
          <span><b>{R("brand")}</b><small>{R("brandSub")}</small></span>
        </a>
        <nav className="nav" aria-label={R("navHome")}>
          {nav.map(([k, h]) => <a key={k} href={SITE + h}>{R(k)}</a>)}
        </nav>
        <button className="lang" onClick={() => room.set({ lang: lang === "ar" ? "en" : "ar" })} aria-label={R("langSwitchAria")}>{R("langSwitch")}</button>
      </header>

      <div className="stage">
        {webgl && geo ? (
          <Canvas
            dpr={[1, phone ? 1.5 : 1.75]}
            gl={{ antialias: false, powerPreference: "high-performance", toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
            camera={{ fov: 36, near: 0.05, far: 60, position: [1.4, 2.5, 7.2] }}
            onPointerMissed={() => room.set({ hover: null })}
          >
            <Suspense fallback={null}>
              <Scene geo={geo} data={data} zayed={zayed} phone={phone} reducedMotion={reducedMotion} />
            </Suspense>
          </Canvas>
        ) : null}
        {!webgl ? (
          <div className="nogl"><img src="img/zayed-full.webp" alt="" /><p>{R("noWebgl")}</p><a className="btn btn-gold" href={SITE}>www.madeingcc.org</a></div>
        ) : null}
        <div className="vignette" aria-hidden />
      </div>

      {phase === "intro" && webgl ? (
        <div className="enter">
          <div className="enter-card">
            <div className="kicker">{R("enterKicker")}</div>
            <h1>{R("enterTitle")}</h1>
            <p>{R("enterSub")}</p>
            <button className="btn btn-gold btn-lg" onClick={enter} disabled={!ready}>{ready ? R("enterBtn") : R("loading")}</button>
            <small>{R("enterNote")}</small>
          </div>
        </div>
      ) : null}

      {cue ? (
        <div className="captions" aria-live="polite"><span dir={lang === "ar" ? "rtl" : "ltr"}>{lang === "ar" ? cue.text[0] : cue.text[1]}</span></div>
      ) : null}

      {phase !== "intro" ? (
        <div className="controls">
          <button className="ctl" onClick={toggleMute} aria-pressed={muted}>{muted ? "🔇 " + R("unmute") : "🔊 " + R("mute")}</button>
          {speaking ? <button className="ctl" onClick={skip}>⏭ {R("skip")}</button> : <button className="ctl" onClick={startGreeting}>↺ {R("replay")}</button>}
          {selected ? <button className="ctl" onClick={closeScreen}>✕ {R("closeScreen")}</button> : null}
        </div>
      ) : null}

      {phase === "free" && !selected && !speaking ? <div className="hint">{R("hintPick")}</div> : null}
    </div>
  );
}
