"use client";
// The map ON the table: the six GCC countries extruded from Natural Earth's admin-0 borders (app/public/data/gcc-geo.json), the
// neighbours as dim low context, real relief (NOAA ETOPO1) and city lights (NASA Black Marble) on the land, glowing coasts and
// borders, the six capitals joined by glowing arcs. A country is picked on the table itself (its land, or its name on the table).
import { useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { bindUniforms } from "@/lib/three-util";
import { useFrame, useLoader, type ThreeEvent } from "@react-three/fiber";
import { Html, Line } from "@react-three/drei";
import { COUNTRIES, byIso3, byCode, L, type Code } from "@/lib/countries";
import { project, texUV, mapRect, TABLE_Y, type Geo } from "@/lib/geo";
import { C, P, hot } from "@/lib/palette";
import { room, useRoom } from "@/lib/store";
import type { SceneData } from "@/lib/data";

const GCC_H = 0.016, CTX_H = 0.005;

const uvGen = {
  generateTopUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number) {
    return [a, b, c].map((i) => { const [u, w] = texUV(v[i * 3], -v[i * 3 + 1]); return new THREE.Vector2(u, w); });
  },
  generateSideWallUV(_g: THREE.ExtrudeGeometry, v: number[], a: number, b: number, c: number, d: number) {
    return [a, b, c, d].map((i) => { const [u, w] = texUV(v[i * 3], -v[i * 3 + 1]); return new THREE.Vector2(u, w); });
  },
};

function shapesOf(coords: number[][][][], clip?: ReturnType<typeof mapRect>): THREE.Shape[] {
  const out: THREE.Shape[] = [];
  for (const poly of coords) {
    const rings = poly.map((ring) => ring.map(([lon, lat]) => { const [x, z] = project(lon, lat); return new THREE.Vector2(x, -z); }));
    if (clip) {
      // the neighbours are clipped to the display (a ring entirely outside it is dropped; the rest is clamped to its edge)
      const inside = rings[0].some((p) => p.x > clip.x0 && p.x < clip.x1 && -p.y > clip.z0 && -p.y < clip.z1);
      if (!inside) continue;
      rings.forEach((r) => r.forEach((p) => { p.x = Math.min(clip.x1, Math.max(clip.x0, p.x)); p.y = Math.min(-clip.z0, Math.max(-clip.z1, p.y)); }));
    }
    const s = new THREE.Shape(rings[0]);
    for (let i = 1; i < rings.length; i++) s.holes.push(new THREE.Path(rings[i]));
    out.push(s);
  }
  return out;
}

function outline(coords: number[][][][], y: number, minLen = 0): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (const poly of coords) {
    const ring = poly[0];
    if (ring.length < minLen) continue;
    for (let i = 0; i < ring.length - 1; i++) {
      const [x0, z0] = project(ring[i][0], ring[i][1]), [x1, z1] = project(ring[i + 1][0], ring[i + 1][1]);
      pts.push(new THREE.Vector3(x0, y, z0), new THREE.Vector3(x1, y, z1));
    }
  }
  return pts;
}

const ARC_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const ARC_FRAG = /* glsl */ `
uniform float uTime, uSpeed, uOn; uniform vec3 uCol, uHot; varying vec2 vUv;
void main(){
  float k = fract(vUv.x - uTime * uSpeed);
  float pulse = exp(-pow((k - 0.5) / 0.05, 2.0));
  float ends = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
  float a = (0.28 + pulse * 1.2) * ends * uOn;
  gl_FragColor = vec4(mix(uCol, uHot, pulse) * (0.7 + pulse * 2.2), a);
}`;

function Arc({ from, to, speed, delay }: { from: [number, number]; to: [number, number]; speed: number; delay: number }) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const geo = useMemo(() => {
    const [x0, z0] = project(from[0], from[1]), [x1, z1] = project(to[0], to[1]);
    const a = new THREE.Vector3(x0, TABLE_Y + GCC_H + 0.004, z0), b = new THREE.Vector3(x1, TABLE_Y + GCC_H + 0.004, z1);
    const m = a.clone().lerp(b, 0.5); m.y += 0.05 + a.distanceTo(b) * 0.32;
    return new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 48, 0.0032, 6, false);
  }, [from, to]);
  const uniforms = useMemo(() => ({ uTime: { value: delay }, uSpeed: { value: speed }, uOn: { value: 0 }, uCol: { value: hot("gold", 1.2) }, uHot: { value: hot("cream", 2.4) } }), [speed, delay]);
  useFrame((_, dt) => {
    if (!mat.current) return;
    mat.current.uniforms.uTime.value += dt;
    const s = room.get(), want = s.phase === "intro" ? 0.35 : s.lit > 0.98 || s.phase === "free" ? 1 : 0.35 + s.lit * 0.65;
    mat.current.uniforms.uOn.value += (want - mat.current.uniforms.uOn.value) * Math.min(1, dt * 2);
  });
  return (
    <mesh geometry={geo} renderOrder={5}>
      <shaderMaterial ref={(m: THREE.ShaderMaterial | null) => { mat.current = m; bindUniforms(uniforms)(m); }} vertexShader={ARC_VERT} fragmentShader={ARC_FRAG} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}

interface CountryProps { code: Code; coords: number[][][][]; maps: THREE.Texture[]; index: number }

function CountryLand({ code, coords, maps, index }: CountryProps) {
  const grp = useRef<THREE.Group>(null);
  const top = useRef<THREE.MeshStandardMaterial>(null);
  const side = useRef<THREE.MeshStandardMaterial>(null);
  const glow = useRef<{ lift: number; heat: number; flash: number }>({ lift: 0, heat: 0, flash: 0 });
  const [tone, normal, lights] = maps;
  const geo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(shapesOf(coords), { depth: GCC_H, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 1, curveSegments: 1, UVGenerator: uvGen as unknown as THREE.UVGenerator });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, [coords]);
  const edge = useMemo(() => outline(coords, TABLE_Y + GCC_H + 0.0016, 4), [coords]);
  const edgeRef = useRef<{ material: { opacity: number; color: THREE.Color; linewidth: number } } | null>(null);
  const base = useMemo(() => C.sand.clone(), []);
  const selCol = useMemo(() => new THREE.Color("#f3c98a"), []);
  const tmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const s = room.get(), g = glow.current;
    const sel = s.selected === code, hov = s.hover === code;
    const litOn = s.phase === "greeting" ? (s.lit * 6 > index ? 1 : 0) : s.phase === "intro" || s.phase === "entering" ? 0 : 1;
    const f = Math.min(1, dt * 5);
    g.lift += ((sel ? 0.03 : hov ? 0.012 : 0) - g.lift) * f;
    g.heat += ((sel ? 1 : hov ? 0.55 : litOn * 0.18) - g.heat) * f;
    // the flash of the greeting's gesture: each country in turn
    const flashT = s.phase === "greeting" ? Math.max(0, 1 - Math.abs(s.lit * 6 - index - 0.5) * 1.6) : 0;
    g.flash += (flashT - g.flash) * Math.min(1, dt * 8);
    if (grp.current) grp.current.position.y = g.lift;
    if (top.current) {
      tmp.copy(base).lerp(selCol, g.heat * 0.6 + g.flash * 0.4);
      top.current.color.copy(tmp);
      top.current.emissiveIntensity = 0.9 + g.heat * 1.6 + g.flash * 2.0;
    }
    if (side.current) side.current.emissiveIntensity = 0.55 + g.heat * 2.2 + g.flash * 2.5;
    const e = edgeRef.current;
    if (e) { e.material.opacity = 0.55 + g.heat * 0.45 + g.flash * 0.4; }
  });

  const over = (e: ThreeEvent<PointerEvent>) => { e.stopPropagation(); room.set({ hover: code }); document.body.style.cursor = "pointer"; };
  const out = () => { if (room.get().hover === code) room.set({ hover: null }); document.body.style.cursor = ""; };
  const click = (e: ThreeEvent<MouseEvent>) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent("mig-pick", { detail: code })); };

  return (
    <group ref={grp}>
      <mesh geometry={geo} position={[0, TABLE_Y, 0]} onPointerOver={over} onPointerOut={out} onClick={click} renderOrder={1}>
        <meshStandardMaterial ref={top} attach="material-0" color={P.sand} map={tone} normalMap={normal} normalScale={new THREE.Vector2(0.9, 0.9)} roughness={0.62} metalness={0.25} emissive={"#ffc27a"} emissiveMap={lights} emissiveIntensity={1} />
        <meshStandardMaterial ref={side} attach="material-1" color={P.bronze} roughness={0.4} metalness={0.6} emissive={P.amber} emissiveIntensity={0.6} />
      </mesh>
      <Line ref={edgeRef as never} points={edge} segments color={hot("cream2", 1.6)} lineWidth={1.3} transparent opacity={0.6} toneMapped={false} />
    </group>
  );
}

function CountryLabel({ code }: { code: Code }) {
  const lang = useRoom((s) => s.lang);
  const sel = useRoom((s) => s.selected === code);
  const hov = useRoom((s) => s.hover === code);
  const phase = useRoom((s) => s.phase);
  const c = byCode(code);
  const at = c.tag ?? c.label;
  const [x, z] = project(at[0], at[1]);
  if (phase === "intro") return null;
  return (
    <Html position={[x, TABLE_Y + GCC_H + 0.02, z]} center zIndexRange={[20, 10]} style={{ pointerEvents: "auto" }}>
      <button
        className={"land-label" + (sel ? " is-sel" : "") + (hov ? " is-hov" : "") + (code === "BH" ? " is-small" : "")}
        onClick={() => window.dispatchEvent(new CustomEvent("mig-pick", { detail: code }))}
        onPointerEnter={() => room.set({ hover: code })}
        onPointerLeave={() => { if (room.get().hover === code) room.set({ hover: null }); }}
        aria-pressed={sel}
      >
        {L(c.name, lang)}
      </button>
    </Html>
  );
}

function Capitals() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const pts = useMemo(() => COUNTRIES.map((c) => { const [x, z] = project(c.capital[0], c.capital[1]); return new THREE.Vector3(x, TABLE_Y + GCC_H + 0.004, z); }), []);
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return;
    const o = new THREE.Object3D();
    pts.forEach((p, i) => { o.position.copy(p); const s = 1 + 0.35 * Math.sin(clock.elapsedTime * 2.4 + i); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, pts.length]} renderOrder={6}>
      <sphereGeometry args={[0.009, 12, 8]} />
      <meshBasicMaterial color={hot("cream", 3)} toneMapped={false} />
    </instancedMesh>
  );
}

/** the industrial cities and zones of the country whose screen is open (snapshot.json, each with its source) */
function Zones({ data }: { data: SceneData | null }) {
  const sel = useRoom((s) => s.selected);
  const [code, setCode] = useState<Code | null>(null);
  if (sel && sel !== code && data?.countries[sel]?.zones?.length) setCode(sel);
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  const zones = (code && data?.countries[code]?.zones) || [];
  useFrame((_, dt) => {
    const m = ref.current; if (!m || !mat.current) return;
    const on = room.get().selected === code;
    mat.current.opacity += ((on ? 1 : 0) - mat.current.opacity) * Math.min(1, dt * 3);
    m.visible = mat.current.opacity > 0.01;
    const o = new THREE.Object3D();
    zones.forEach((z, i) => { const [x, zz] = project(z.lon, z.lat); o.position.set(x, TABLE_Y + GCC_H + 0.03 + 0.012 * mat.current!.opacity, zz); o.scale.set(1, mat.current!.opacity, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true;
  });
  if (!zones.length) return null;
  return (
    <instancedMesh key={code ?? ""} ref={ref} args={[undefined, undefined, zones.length]} renderOrder={6}>
      <cylinderGeometry args={[0.0028, 0.0028, 0.05, 6]} />
      <meshBasicMaterial ref={mat} color={hot("gold", 2.6)} transparent opacity={0} toneMapped={false} depthWrite={false} />
    </instancedMesh>
  );
}

export function GccMap({ geo, data }: { geo: Geo; data: SceneData | null }) {
  const maps = useLoader(THREE.TextureLoader, ["/textures/relief-tone.jpg", "/textures/relief-normal.jpg", "/textures/lights.jpg"]);
  useMemo(() => {
    maps[0].colorSpace = THREE.SRGBColorSpace; maps[2].colorSpace = THREE.SRGBColorSpace;
    maps.forEach((t) => { t.anisotropy = 4; t.needsUpdate = true; });
  }, [maps]);
  const R = mapRect();
  const gcc = geo.features.filter((f) => f.properties.role === "gcc");
  const ctx = geo.features.filter((f) => f.properties.role === "context");
  const ctxGeo = useMemo(() => {
    const shapes = ctx.flatMap((f) => shapesOf(f.geometry.coordinates, R));
    const g = new THREE.ExtrudeGeometry(shapes, { depth: CTX_H, bevelEnabled: false, curveSegments: 1, UVGenerator: uvGen as unknown as THREE.UVGenerator });
    g.rotateX(-Math.PI / 2);
    return g;
  }, [geo]); // eslint-disable-line react-hooks/exhaustive-deps
  const ctxEdge = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (const f of ctx) for (const p of outline(f.geometry.coordinates, TABLE_Y + CTX_H + 0.001, 6)) pts.push(p);
    // keep only the segments inside the display
    const keep: THREE.Vector3[] = [];
    for (let i = 0; i < pts.length; i += 2) { const a = pts[i], b = pts[i + 1]; const ins = (p: THREE.Vector3) => p.x > R.x0 && p.x < R.x1 && p.z > R.z0 && p.z < R.z1; if (ins(a) && ins(b)) keep.push(a, b); }
    return keep;
  }, [geo]); // eslint-disable-line react-hooks/exhaustive-deps
  const grid = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let lo = 35; lo < 61; lo += 2.5) { const [x] = project(lo, 0); pts.push(new THREE.Vector3(x, TABLE_Y + 0.0008, R.z0), new THREE.Vector3(x, TABLE_Y + 0.0008, R.z1)); }
    for (let la = 15; la < 33; la += 2.5) { const [, z] = project(0, la); pts.push(new THREE.Vector3(R.x0, TABLE_Y + 0.0008, z), new THREE.Vector3(R.x1, TABLE_Y + 0.0008, z)); }
    return pts;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const SA = byCode("SA").capital;
  const arcs: Array<[[number, number], [number, number]]> = COUNTRIES.filter((c) => c.code !== "SA").map((c) => [SA, c.capital]);
  arcs.push([byCode("AE").capital, byCode("OM").capital], [byCode("KW").capital, byCode("BH").capital], [byCode("QA").capital, byCode("AE").capital]);

  return (
    <group>
      {/* the sea: dark warm glass */}
      <mesh rotation-x={-Math.PI / 2} position={[R.cx, TABLE_Y, R.cz]} receiveShadow>
        <planeGeometry args={[R.w, R.d]} />
        <meshStandardMaterial color={P.sea} roughness={0.22} metalness={0.7} emissive={"#1c130b"} emissiveIntensity={0.6} />
      </mesh>
      <Line points={grid} segments color={hot("gold", 0.9)} lineWidth={0.6} transparent opacity={0.12} toneMapped={false} />
      {/* the neighbours: dim, low, clipped to the display */}
      <mesh geometry={ctxGeo} position={[0, TABLE_Y, 0]}>
        <meshStandardMaterial color={P.ctx} map={maps[0]} normalMap={maps[1]} roughness={0.85} metalness={0.15} emissive={"#ffb060"} emissiveMap={maps[2]} emissiveIntensity={0.28} />
      </mesh>
      <Line points={ctxEdge} segments color={hot("amber", 1.0)} lineWidth={0.7} transparent opacity={0.35} toneMapped={false} />
      {gcc.map((f) => {
        const c = byIso3(f.properties.id);
        if (!c) return null;
        return <CountryLand key={c.code} code={c.code} coords={f.geometry.coordinates} maps={maps} index={COUNTRIES.findIndex((x) => x.code === c.code)} />;
      })}
      {arcs.map(([a, b], i) => <Arc key={i} from={a} to={b} speed={0.22 + (i % 3) * 0.05} delay={i * 0.37} />)}
      <Capitals />
      <Zones data={data} />
      {COUNTRIES.map((c) => <CountryLabel key={c.code} code={c.code} />)}
    </group>
  );
}
