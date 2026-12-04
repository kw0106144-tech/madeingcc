"use client";
// The holographic presentation screens that rise from the table: a ring of light on the selected country, a beam from it up to
// the screen, and the screen itself unfolding out of the beam: warm glass with a gold frame, its content real HTML (links, both
// languages). Closing folds it back; switching countries closes one while the next rises. The live call's screen (the Anam stream
// of Zayed) rises the same way from the table next to him.
//
// Where they stand: on a desktop the screen of a country stands over the table's back half, left of Zayed (he stays in the shot
// beside it). On a phone (portrait) it stands upright just behind the table's back edge, above Zayed's head: he stands behind the
// table under its right side and explains, the map in front of him (the owner's layout, 2026-12-04), and the camera holds all three
// (CameraRig).
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { bindUniforms } from "@/lib/three-util";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { byCode, hasPlatform, type Code } from "@/lib/countries";
import { project, TABLE_Y } from "@/lib/geo";
import { hot } from "@/lib/palette";
import { useRoom } from "@/lib/store";
import type { SceneData } from "@/lib/data";
import { CountryPanel, SimplePanel } from "./ScreenPanels";
import { LivePanel } from "./LivePanel";

export interface Size { w: number; h: number; px: [number, number] }
export const SCREEN: Record<"full" | "simple" | "fullPhone" | "simplePhone" | "live" | "livePhone", Size> = {
  // desktop: 1.6 x 0.96 m; 880 px across (larger type than the 1000 px of the first version)
  full: { w: 1.6, h: 1.02, px: [880, 561] },
  simple: { w: 0.92, h: 0.44, px: [600, 287] },
  // phone: upright, the compact layout (it scrolls inside the screen); short enough to leave Zayed and the table in the frame
  fullPhone: { w: 1.08, h: 1.0, px: [372, 344] },
  simplePhone: { w: 1.0, h: 0.62, px: [372, 231] },
  // the live call: the Anam stream is 3:2 (1152 x 768), a strip for its state and the AI note below it
  live: { w: 1.25, h: 0.97, px: [700, 543] },
  livePhone: { w: 1.08, h: 1.0, px: [372, 344] },
};

export interface Place { anchor: THREE.Vector3; center: THREE.Vector3; bottom: number; size: Size; full: boolean }

// phone: the screens rise behind the table's back edge, above Zayed's head (he stands behind the table, beside its right corner)
const PHONE_SCREEN_DEF = { x: 0.15, z: -1.45, bottom: 1.97 };
// checks only (?shot): window.__tune.phoneScreen overrides it while composing
const phoneScreen = () => (typeof window !== "undefined" ? (window as unknown as { __tune?: { phoneScreen?: typeof PHONE_SCREEN_DEF } }).__tune?.phoneScreen : undefined) ?? PHONE_SCREEN_DEF;

/** where a country's screen (or, with code "LIVE", the live call's screen) stands */
export function screenPlace(code: Code | "LIVE", phone = false): Place {
  const PHONE_SCREEN = phoneScreen();
  if (code === "LIVE") {
    const size = phone ? SCREEN.livePhone : SCREEN.live;
    const cx = phone ? PHONE_SCREEN.x : 0.86 - size.w / 2 - 0.05, cz = phone ? PHONE_SCREEN.z : -0.05, bottom = phone ? PHONE_SCREEN.bottom : TABLE_Y + 0.3;
    // it rises straight from the table (the beam stands under one edge, on the side away from Zayed on a phone, not on a country)
    return { anchor: new THREE.Vector3(cx + size.w * (phone ? -0.3 : 0.3), TABLE_Y + 0.02, cz + 0.04), center: new THREE.Vector3(cx, bottom + size.h / 2, cz), bottom, size, full: true };
  }
  const c = byCode(code), full = hasPlatform(code);
  const size = phone ? (full ? SCREEN.fullPhone : SCREEN.simplePhone) : full ? SCREEN.full : SCREEN.simple;
  const [ax, az] = project(c.label[0], c.label[1]);
  let cx: number, cz: number, bottom: number;
  if (phone) {
    // one place for every country: upright behind the table's back edge, over Zayed's head (he walks under its right side,
    // ZAYED_PRESENT_PHONE), the beam comes from the country
    cx = PHONE_SCREEN.x; cz = PHONE_SCREEN.z; bottom = PHONE_SCREEN.bottom;
  } else {
    // the screen stays clear of Zayed (he stands at the table's right): its right edge is kept left of x = 0.86; the full
    // screen stands a little right of its country, over the table's back half, so that it and Zayed share the frame
    cx = Math.min(full ? ax + 0.3 : ax, 0.86 - size.w / 2);
    cz = Math.max(-0.42, Math.min(0.02, az + 0.02));
    bottom = TABLE_Y + c.screenLift;
  }
  return { anchor: new THREE.Vector3(ax, TABLE_Y + 0.02, az), center: new THREE.Vector3(cx, bottom + size.h / 2, cz), bottom, size, full };
}

const GLASS_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const GLASS_FRAG = /* glsl */ `
uniform float uOpen, uTime; uniform vec3 uEdge, uFill; uniform vec2 uSize; varying vec2 vUv;
void main(){
  vec2 p = vUv * uSize;                                   // metres
  float dx = min(p.x, uSize.x - p.x), dy = min(p.y, uSize.y - p.y), d = min(dx, dy);
  float frame = smoothstep(0.006, 0.0, abs(d - 0.004));
  float glow = exp(-d / 0.035) * 0.35;
  // corner brackets
  float cx = step(dx, 0.07) * step(dy, 0.07);
  float br = cx * smoothstep(0.004, 0.0, abs(d - 0.012)) * 1.4;
  // a soft sweep of light and fine horizontal lines
  float sweep = exp(-pow((vUv.y - fract(uTime * 0.12)) / 0.05, 2.0)) * 0.06;
  float lines = (0.5 + 0.5 * sin(p.y * 2200.0)) * 0.02;
  vec3 col = uFill * (0.55 + 0.45 * vUv.y) + uEdge * (frame * 1.6 + glow + br + sweep);
  float a = 0.87 + frame * 0.13 + glow * 0.5 + br + sweep + lines;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * uOpen);
}`;

const BEAM_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const BEAM_FRAG = /* glsl */ `uniform float uOn, uTime; uniform vec3 uCol; varying vec2 vUv;
void main(){ float k = fract(vUv.y * 2.0 - uTime * 0.8); float pulse = smoothstep(0.0,0.1,k)*smoothstep(0.35,0.1,k);
  gl_FragColor = vec4(uCol * (1.0 + pulse), (0.35 + pulse * 0.4) * uOn * (0.6 + 0.4 * vUv.y)); }`;

/** a beam of light from a to b (a cylinder along the segment), growing from a with k (0..1) */
function Beam({ a, b, k }: { a: THREE.Vector3; b: THREE.Vector3; k: React.RefObject<number> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const len = a.distanceTo(b);
  const geo = useMemo(() => { const g = new THREE.CylinderGeometry(0.012, 0.03, 1, 16, 1, true); g.translate(0, 0.5, 0); return g; }, []);
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()), [a, b]);
  const uni = useMemo(() => ({ uOn: { value: 0 }, uTime: { value: 0 }, uCol: { value: hot("cream2", 1.6) } }), []);
  useFrame(({ clock }) => {
    const v = Math.max(0.001, k.current ?? 0);
    if (mesh.current) mesh.current.scale.set(1, len * v, 1);
    uni.uOn.value = v; uni.uTime.value = clock.elapsedTime;
  });
  return (
    <mesh ref={mesh} geometry={geo} position={a} quaternion={quat} renderOrder={7}>
      <shaderMaterial vertexShader={BEAM_VERT} fragmentShader={BEAM_FRAG} ref={bindUniforms(uni)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Screen({ code, data, closing, onGone }: { code: Code | "LIVE"; data: SceneData | null; closing: boolean; onGone: () => void }) {
  const phone = useRoom((s) => s.phone);
  const place = useMemo(() => screenPlace(code, phone), [code, phone]);
  const pivot = useRef<THREE.Group>(null);
  const panel = useRef<THREE.Group>(null);
  const ringM = useRef<THREE.Mesh>(null);
  const prog = useRef(0);
  const stemK = useRef(0);
  const [contentOn, setContentOn] = useState(false);
  const goneRef = useRef(false);
  const { w, h, px } = place.size;
  const uniforms = useMemo(() => ({ uOpen: { value: 0 }, uTime: { value: 0 }, uEdge: { value: hot("gold", 1.6) }, uFill: { value: new THREE.Color("#22150a") }, uSize: { value: new THREE.Vector2(w, h) } }), [w, h]);
  // the beam ends under the screen's bottom edge, at the point nearest the country
  const beamTop = useMemo(() => new THREE.Vector3(Math.max(place.center.x - w * 0.42, Math.min(place.center.x + w * 0.42, place.anchor.x)), place.bottom, place.center.z), [place, w]);

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25);
    const target = closing ? 0 : 1;
    const speed = closing ? 1 / 0.6 : 1 / 1.25;
    prog.current = Math.max(0, Math.min(1, prog.current + Math.sign(target - prog.current) * dt * speed));
    const p = prog.current;
    const sk = Math.min(1, p / 0.45), open = Math.max(0, Math.min(1, (p - 0.32) / 0.68));
    const e = (x: number) => 1 - Math.pow(1 - x, 3);
    stemK.current = e(sk);
    if (ringM.current) { const k = e(sk); ringM.current.scale.setScalar(0.4 + 0.6 * k); (ringM.current.material as THREE.MeshBasicMaterial).opacity = k * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 3)); }
    if (panel.current) {
      const k = e(open);
      panel.current.scale.set(0.15 + 0.85 * k, Math.max(0.002, k), 1);
      panel.current.position.y = -h / 2 * (1 - k);     // it unfolds upward from the beam's top
      uniforms.uOpen.value = k; uniforms.uTime.value = clock.elapsedTime;
    }
    if (pivot.current) {
      // the screen faces the visitor (a yaw toward the camera), leaning back a little
      const yaw = Math.atan2(camera.position.x - place.center.x, camera.position.z - place.center.z);
      pivot.current.rotation.set(phone ? -0.02 : -0.04, yaw * 0.85, 0, "YXZ");
    }
    const show = !closing && open > 0.82;
    if (show !== contentOn) setContentOn(show);
    if (closing && p <= 0 && !goneRef.current) { goneRef.current = true; onGone(); }
  });

  const lang = useRoom((s) => s.lang);
  const body = code === "LIVE" ? <LivePanel /> : place.full ? <CountryPanel code={code} data={data} compact={phone} /> : <SimplePanel code={code} />;
  return (
    <group>
      {/* the ring of light on the country and the beam up to the screen */}
      <mesh ref={ringM} position={place.anchor} rotation-x={-Math.PI / 2} renderOrder={7}>
        <ringGeometry args={[0.05, 0.062, 48]} />
        <meshBasicMaterial color={hot("cream", 2.4)} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Beam a={place.anchor} b={beamTop} k={stemK} />
      <group position={[place.center.x, place.bottom, place.center.z]}>
        <group ref={pivot}>
          <group position={[0, h / 2, 0]}>
            <group ref={panel}>
              <mesh renderOrder={8}>
                <planeGeometry args={[w, h]} />
                <shaderMaterial vertexShader={GLASS_VERT} fragmentShader={GLASS_FRAG} ref={bindUniforms(uniforms)} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
              <Html transform wrapperClass="h3d" distanceFactor={(w / px[0]) * 400} position={[0, 0, 0.004]} zIndexRange={[40, 30]} pointerEvents={contentOn ? "auto" : "none"}>
                <div className={"holo" + (contentOn ? " is-on" : "") + (phone ? " is-phone" : "")} data-screen={code} style={{ width: px[0], height: px[1] }} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
                  {body}
                </div>
              </Html>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}

export function HoloScreens({ data }: { data: SceneData | null }) {
  const selected = useRoom((s) => s.selected);
  const live = useRoom((s) => s.live !== "off");
  const want: Code | "LIVE" | null = live ? "LIVE" : selected;
  const [items, setItems] = useState<Array<{ code: Code | "LIVE"; closing: boolean; key: number }>>([]);
  const keyRef = useRef(0);
  useEffect(() => {
    setItems((cur) => {
      const next = cur.map((it) => (it.code === want && !it.closing ? it : { ...it, closing: true }));
      if (want && !next.some((it) => it.code === want && !it.closing)) next.push({ code: want, closing: false, key: ++keyRef.current });
      return next;
    });
  }, [want]);
  return (
    <>
      {items.map((it) => (
        <Screen key={it.key} code={it.code} data={data} closing={it.closing} onGone={() => setItems((cur) => cur.filter((x) => x.key !== it.key))} />
      ))}
    </>
  );
}
