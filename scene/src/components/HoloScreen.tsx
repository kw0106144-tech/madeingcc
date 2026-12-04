"use client";
// The holographic presentation screen that rises from the table above the selected country: a ring of light on the country, a
// beam (the stem) up to the screen, and the screen itself unfolding out of the beam: warm glass with a gold frame, its content
// real HTML (links, both languages). Closing folds it back into the beam; switching countries closes one while the next rises.
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { bindUniforms } from "@/lib/three-util";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import { byCode, type Code } from "@/lib/countries";
import { project, TABLE_Y } from "@/lib/geo";
import { hot } from "@/lib/palette";
import { room, useRoom } from "@/lib/store";
import type { SceneData } from "@/lib/data";
import { SaudiPanel, SimplePanel } from "./ScreenPanels";

export const SCREEN = {
  full: { w: 1.6, h: 0.96, px: [1000, 600] as [number, number] },
  simple: { w: 0.92, h: 0.44, px: [700, 335] as [number, number] },
  // on a phone the Saudi screen stands upright (portrait), with the compact layout and larger type
  fullPhone: { w: 0.9, h: 1.2, px: [460, 613] as [number, number] },
};

/** where a country's screen stands: its anchor on the table and the screen's centre */
export function screenPlace(code: Code, phone = false) {
  const c = byCode(code), full = code === "SA", sz = full ? (phone ? SCREEN.fullPhone : SCREEN.full) : SCREEN.simple;
  const [ax, az] = project(c.label[0], c.label[1]);
  // the screen stays clear of Zayed (he stands at the table's right): its right edge is kept left of x = 0.86; the full
  // screen stands a little right of its stem so that it and Zayed share the frame
  const cx = Math.min(full && !phone ? ax + 0.3 : ax, 0.86 - sz.w / 2);
  const bottom = TABLE_Y + c.screenLift;
  return { anchor: new THREE.Vector3(ax, TABLE_Y + 0.02, az), center: new THREE.Vector3(cx, bottom + sz.h / 2, az + 0.02), bottom, size: sz, full };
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
  float sweep = exp(-pow((vUv.y - fract(uTime * 0.12)) / 0.05, 2.0)) * 0.08;
  float lines = (0.5 + 0.5 * sin(p.y * 2200.0)) * 0.025;
  vec3 col = uFill * (0.55 + 0.45 * vUv.y) + uEdge * (frame * 1.6 + glow + br + sweep);
  float a = 0.62 + frame * 0.35 + glow * 0.5 + br + sweep + lines;
  gl_FragColor = vec4(col, clamp(a, 0.0, 1.0) * uOpen);
}`;

function Screen({ code, data, closing, onGone }: { code: Code; data: SceneData | null; closing: boolean; onGone: () => void }) {
  const phone = useRoom((s) => s.phone);
  const place = useMemo(() => screenPlace(code, phone), [code, phone]);
  const pivot = useRef<THREE.Group>(null);
  const panel = useRef<THREE.Group>(null);
  const stem = useRef<THREE.Mesh>(null);
  const ringM = useRef<THREE.Mesh>(null);
  const prog = useRef(0);
  const [contentOn, setContentOn] = useState(false);
  const goneRef = useRef(false);
  const { w, h, px } = place.size;
  const uniforms = useMemo(() => ({ uOpen: { value: 0 }, uTime: { value: 0 }, uEdge: { value: hot("gold", 1.6) }, uFill: { value: new THREE.Color("#2a1a0c") }, uSize: { value: new THREE.Vector2(w, h) } }), [w, h]);
  const stemUni = useMemo(() => ({ uOn: { value: 0 }, uTime: { value: 0 }, uCol: { value: hot("cream2", 1.6) } }), []);
  const stemH = place.bottom - place.anchor.y;

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25);
    const target = closing ? 0 : 1;
    const speed = closing ? 1 / 0.6 : 1 / 1.25;
    prog.current = Math.max(0, Math.min(1, prog.current + Math.sign(target - prog.current) * dt * speed));
    const p = prog.current;
    const stemK = Math.min(1, p / 0.45), open = Math.max(0, Math.min(1, (p - 0.32) / 0.68));
    const e = (k: number) => 1 - Math.pow(1 - k, 3);
    if (stem.current) { stem.current.scale.set(1, Math.max(0.001, e(stemK)), 1); stemUni.uOn.value = e(stemK); stemUni.uTime.value = clock.elapsedTime; }
    if (ringM.current) { const k = e(stemK); ringM.current.scale.setScalar(0.4 + 0.6 * k); (ringM.current.material as THREE.MeshBasicMaterial).opacity = k * (0.8 + 0.2 * Math.sin(clock.elapsedTime * 3)); }
    if (panel.current) {
      const k = e(open);
      panel.current.scale.set(0.15 + 0.85 * k, Math.max(0.002, k), 1);
      panel.current.position.y = -h / 2 * (1 - k);     // it unfolds upward from the beam's top
      uniforms.uOpen.value = k; uniforms.uTime.value = clock.elapsedTime;
    }
    if (pivot.current) {
      // the screen faces the visitor (a yaw toward the camera), leaning back a little
      const yaw = Math.atan2(camera.position.x - place.center.x, camera.position.z - place.center.z);
      pivot.current.rotation.set(-0.04, yaw * 0.85, 0, "YXZ");
    }
    const show = !closing && open > 0.82;
    if (show !== contentOn) setContentOn(show);
    if (closing && p <= 0 && !goneRef.current) { goneRef.current = true; onGone(); }
  });

  const lang = useRoom((s) => s.lang);
  return (
    <group>
      {/* the ring of light on the country and the beam up to the screen */}
      <mesh ref={ringM} position={place.anchor} rotation-x={-Math.PI / 2} renderOrder={7}>
        <ringGeometry args={[0.05, 0.062, 48]} />
        <meshBasicMaterial color={hot("cream", 2.4)} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <group position={[place.anchor.x, place.anchor.y, place.anchor.z]}>
        <mesh ref={stem} position={[0, 0, 0]} renderOrder={7}>
          <cylinderGeometry args={[0.012, 0.03, stemH, 16, 1, true]} />
          <shaderMaterial
            vertexShader={`varying vec2 vUv; void main(){ vUv = uv; vec3 p = position; p.y += ${(stemH / 2).toFixed(4)}; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`}
            fragmentShader={`uniform float uOn, uTime; uniform vec3 uCol; varying vec2 vUv; void main(){ float k = fract(vUv.y * 2.0 - uTime * 0.8); float pulse = smoothstep(0.0,0.1,k)*smoothstep(0.35,0.1,k); gl_FragColor = vec4(uCol * (1.0 + pulse), (0.35 + pulse * 0.4) * uOn * (0.6 + 0.4 * vUv.y)); }`}
            ref={bindUniforms(stemUni)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide}
          />
        </mesh>
      </group>
      <group position={[place.center.x, place.bottom, place.center.z]}>
        <group ref={pivot}>
          <group position={[0, h / 2, 0]}>
            <group ref={panel}>
              <mesh renderOrder={8}>
                <planeGeometry args={[w, h]} />
                <shaderMaterial vertexShader={GLASS_VERT} fragmentShader={GLASS_FRAG} ref={bindUniforms(uniforms)} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
              </mesh>
              <Html transform wrapperClass="h3d" distanceFactor={(w / px[0]) * 400} position={[0, 0, 0.004]} zIndexRange={[40, 30]} pointerEvents={contentOn ? "auto" : "none"}>
                <div className={"holo" + (contentOn ? " is-on" : "")} style={{ width: px[0], height: px[1] }} dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
                  {place.full ? <SaudiPanel data={data} compact={phone} /> : <SimplePanel code={code} />}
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
  const [items, setItems] = useState<Array<{ code: Code; closing: boolean; key: number }>>([]);
  const keyRef = useRef(0);
  useEffect(() => {
    setItems((cur) => {
      const next = cur.map((it) => (it.code === selected && !it.closing ? it : { ...it, closing: true }));
      if (selected && !next.some((it) => it.code === selected && !it.closing)) next.push({ code: selected, closing: false, key: ++keyRef.current });
      return next;
    });
  }, [selected]);
  void room;
  return (
    <>
      {items.map((it) => (
        <Screen key={it.key} code={it.code} data={data} closing={it.closing} onGone={() => setItems((cur) => cur.filter((x) => x.key !== it.key))} />
      ))}
    </>
  );
}
