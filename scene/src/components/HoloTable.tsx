"use client";
// The holographic table: a heavy executive console in dark bronze metal with gold trim. A chamfered bezel round the horizontal
// display (the map), a recessed amber light line under the bezel, a faceted pedestal with gold seams and a lit name plate, a plinth
// and its glow on the floor, small lit control panels on the bezel, and the warm haze of the projection above the display.
import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { mapRect, TABLE_Y, BEZEL } from "@/lib/geo";
import { C, P, hot } from "@/lib/palette";
import { room } from "@/lib/store";

function rrect(x0: number, z0: number, x1: number, z1: number, r: number, cut = false): THREE.Shape {
  // in the shape's plane: x, y = −z (rotated onto the floor afterwards). cut: chamfered corners (an octagon-like console)
  const s = new THREE.Shape();
  if (cut) {
    s.moveTo(x0 + r, -z1); s.lineTo(x1 - r, -z1); s.lineTo(x1, -z1 + r); s.lineTo(x1, -z0 - r); s.lineTo(x1 - r, -z0); s.lineTo(x0 + r, -z0); s.lineTo(x0, -z0 - r); s.lineTo(x0, -z1 + r); s.closePath();
    return s;
  }
  s.moveTo(x0 + r, -z1); s.lineTo(x1 - r, -z1); s.quadraticCurveTo(x1, -z1, x1, -z1 + r); s.lineTo(x1, -z0 - r); s.quadraticCurveTo(x1, -z0, x1 - r, -z0);
  s.lineTo(x0 + r, -z0); s.quadraticCurveTo(x0, -z0, x0, -z0 - r); s.lineTo(x0, -z1 + r); s.quadraticCurveTo(x0, -z1, x0 + r, -z1);
  return s;
}
function ring(x0: number, z0: number, x1: number, z1: number, r: number, y: number, cut = false): THREE.Vector3[] {
  const s = rrect(x0, z0, x1, z1, r, cut);
  return s.getPoints(cut ? 1 : 6).map((p) => new THREE.Vector3(p.x, y, -p.y)).concat([]);
}
function extrude(shape: THREE.Shape, depth: number, yTop: number, bevel = 0, seg = 2) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 8 });
  g.rotateX(-Math.PI / 2); g.translate(0, yTop - depth - bevel, 0);
  return g;
}

function plateTexture(): THREE.CanvasTexture {
  // the name plate: a cream enamel plate carrying the Made in GCC logo in its own colours (docs/brand), a gold rule under it
  const W = 1024, H = 160, c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, W, H);
  const pw = 520, ph = 128, px = (W - pw) / 2, py = 6, r = 18;
  g.beginPath(); g.moveTo(px + r, py); g.arcTo(px + pw, py, px + pw, py + ph, r); g.arcTo(px + pw, py + ph, px, py + ph, r); g.arcTo(px, py + ph, px, py, r); g.arcTo(px, py, px + pw, py, r); g.closePath();
  const fill = g.createLinearGradient(0, py, 0, py + ph); fill.addColorStop(0, "#fbf4ec"); fill.addColorStop(1, "#ead8c4");
  g.fillStyle = fill; g.fill();
  g.strokeStyle = "rgba(217,163,94,.95)"; g.lineWidth = 4; g.stroke();
  const gr = g.createLinearGradient(0, 0, W, 0);
  gr.addColorStop(0, "rgba(217,163,94,0)"); gr.addColorStop(0.5, "rgba(217,163,94,.9)"); gr.addColorStop(1, "rgba(217,163,94,0)");
  g.fillStyle = gr; g.fillRect(80, H - 6, W - 160, 2);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const logo = new Image();
  logo.onload = () => { const lh = 100, lw = logo.width * lh / logo.height; g.drawImage(logo, (W - lw) / 2, py + (ph - lh) / 2, lw, lh); t.needsUpdate = true; };
  logo.src = "/brand/logo-256.webp";
  return t;
}

function hazeTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 64; c.height = 256;
  const g = c.getContext("2d")!, gr = g.createLinearGradient(0, 256, 0, 0);
  gr.addColorStop(0, "rgba(255,214,160,.55)"); gr.addColorStop(0.25, "rgba(217,163,94,.16)"); gr.addColorStop(1, "rgba(217,163,94,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function radialTexture(stops: Array<[number, string]>, size = 256): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d")!, gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function HoloTable({ phone }: { phone: boolean }) {
  const R = mapRect();
  const ox0 = R.x0 - BEZEL, ox1 = R.x1 + BEZEL, oz0 = R.z0 - BEZEL, oz1 = R.z1 + BEZEL;
  const strip = useRef<THREE.MeshBasicMaterial>(null);
  const hazeMat = useRef<THREE.MeshBasicMaterial>(null);

  const parts = useMemo(() => {
    const bez = rrect(ox0, oz0, ox1, oz1, 0.22, true);
    bez.holes.push(new THREE.Path(rrect(R.x0, R.z0, R.x1, R.z1, 0.02).getPoints(4)));
    const bezel = extrude(bez, 0.07, TABLE_Y + 0.022, 0.012, 3);
    const under = extrude(rrect(R.x0, R.z0, R.x1, R.z1, 0.02), 0.06, TABLE_Y - 0.002);
    const lip = extrude(rrect(ox0 + 0.05, oz0 + 0.05, ox1 - 0.05, oz1 - 0.05, 0.2, true), 0.05, TABLE_Y - 0.06);
    const body = extrude(rrect(ox0 + 0.3, oz0 + 0.3, ox1 - 0.3, oz1 - 0.3, 0.26, true), TABLE_Y - 0.11 - 0.16, TABLE_Y - 0.11);
    const plinth = extrude(rrect(ox0 + 0.2, oz0 + 0.2, ox1 - 0.2, oz1 - 0.2, 0.3, true), 0.14, 0.14, 0.01, 2);
    return { bezel, under, lip, body, plinth };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const lines = useMemo(() => ({
    inner: ring(R.x0 - 0.008, R.z0 - 0.008, R.x1 + 0.008, R.z1 + 0.008, 0.025, TABLE_Y + 0.024),
    outer: ring(ox0 - 0.004, oz0 - 0.004, ox1 + 0.004, oz1 + 0.004, 0.22, TABLE_Y + 0.01, true),
    under: ring(ox0 + 0.045, oz0 + 0.045, ox1 - 0.045, oz1 - 0.045, 0.2, TABLE_Y - 0.085, true),
    foot: ring(ox0 + 0.19, oz0 + 0.19, ox1 - 0.19, oz1 - 0.19, 0.3, 0.004, true),
    bodyTop: ring(ox0 + 0.295, oz0 + 0.295, ox1 - 0.295, oz1 - 0.295, 0.26, TABLE_Y - 0.115, true),
  }), []); // eslint-disable-line react-hooks/exhaustive-deps

  // vertical gold seams on the pedestal's chamfered corners
  const seams = useMemo(() => {
    const a = 0.3, r = 0.26, pts: THREE.Vector3[] = [];
    const corners: Array<[number, number]> = [
      [ox0 + a, oz1 - a - r], [ox0 + a + r, oz1 - a], [ox1 - a - r, oz1 - a], [ox1 - a, oz1 - a - r],
      [ox0 + a, oz0 + a + r], [ox1 - a, oz0 + a + r],
    ];
    for (const [x, z] of corners) pts.push(new THREE.Vector3(x, 0.15, z), new THREE.Vector3(x, TABLE_Y - 0.12, z));
    return pts;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const plate = useMemo(() => plateTexture(), []);
  const haze = useMemo(() => hazeTexture(), []);
  const floorGlow = useMemo(() => radialTexture([[0, "rgba(255,200,130,.55)"], [0.3, "rgba(217,163,94,.22)"], [0.65, "rgba(122,78,38,.08)"], [1, "rgba(0,0,0,0)"]]), []);
  const panel = useMemo(() => {
    const c = document.createElement("canvas"); c.width = 256; c.height = 96;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(247,237,229,${0.55 + 0.4 * ((i + j) % 2)})`; g.fillRect(14 + i * 60, 14 + j * 38, 48, 26); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);

  useFrame(({ clock }, dt) => {
    const s = room.get();
    const k = s.phase === "intro" ? 0.55 : 1;
    if (strip.current) strip.current.color.copy(C.gold).multiplyScalar((2.2 + 0.25 * Math.sin(clock.elapsedTime * 1.3)) * k);
    if (hazeMat.current) hazeMat.current.opacity += ((s.phase === "intro" ? 0.2 : s.selected ? 0.42 : 0.32) - hazeMat.current.opacity) * Math.min(1, dt * 2);
  });

  const metal = <meshStandardMaterial color={P.metal} roughness={0.3} metalness={0.92} envMapIntensity={0.9} />;
  const dark = <meshStandardMaterial color={P.room2} roughness={0.42} metalness={0.85} envMapIntensity={0.55} />;
  const W = ox1 - ox0, D = oz1 - oz0;

  return (
    <group>
      <mesh geometry={parts.bezel} castShadow receiveShadow>{metal}</mesh>
      <mesh geometry={parts.under}>{dark}</mesh>
      <mesh geometry={parts.lip}>{dark}</mesh>
      <mesh geometry={parts.body}>{dark}</mesh>
      <mesh geometry={parts.plinth}>{metal}</mesh>
      {/* gold trim and the amber light line */}
      <Line points={lines.inner} color={hot("gold", 1.7)} lineWidth={1.6} toneMapped={false} />
      <Line points={lines.outer} color={hot("gold", 1.3)} lineWidth={1.2} toneMapped={false} transparent opacity={0.8} />
      <Line points={lines.bodyTop} color={hot("amber", 1.4)} lineWidth={1.0} toneMapped={false} transparent opacity={0.7} />
      <Line points={lines.foot} color={hot("gold", 2.2)} lineWidth={1.6} toneMapped={false} />
      <Line points={seams} segments color={hot("gold", 1.8)} lineWidth={1.2} toneMapped={false} transparent opacity={0.75} />
      {/* the recessed light line under the bezel (a thin band all round, it blooms) */}
      <mesh position={[R.cx, TABLE_Y - 0.085, R.cz]}>
        <boxGeometry args={[W - 0.08, 0.012, D - 0.08]} />
        <meshBasicMaterial ref={strip} color={hot("gold", 2.2)} toneMapped={false} />
      </mesh>
      {/* the name plate on the pedestal's front face */}
      <mesh position={[R.cx, TABLE_Y - 0.36, oz1 - 0.3 + 0.004]}>
        <planeGeometry args={[1.1, 0.172]} />
        <meshBasicMaterial map={plate} transparent toneMapped={false} color={"#d9d0c6"} depthWrite={false} />
      </mesh>
      {/* lit control panels on the bezel's front corners */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} rotation-x={-Math.PI / 2} position={[R.cx + sx * (W / 2 - 0.42), TABLE_Y + 0.0235, oz1 - BEZEL / 2]}>
          <planeGeometry args={[0.2, 0.075]} />
          <meshBasicMaterial map={panel} transparent toneMapped={false} color={hot("gold", 1.6)} depthWrite={false} />
        </mesh>
      ))}
      {/* the projection's warm haze over the display */}
      {[0, 1, 2, 3].map((i) => {
        const horiz = i < 2, sgn = i % 2 ? 1 : -1;
        return (
          <mesh key={i} position={horiz ? [R.cx, TABLE_Y + 0.2, R.cz + sgn * R.d / 2] : [R.cx + sgn * R.w / 2, TABLE_Y + 0.2, R.cz]} rotation-y={horiz ? 0 : Math.PI / 2}>
            <planeGeometry args={[horiz ? R.w : R.d, 0.4]} />
            <meshBasicMaterial ref={i === 0 ? hazeMat : undefined} map={haze} transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        );
      })}
      {/* the plinth's glow on the floor */}
      <mesh rotation-x={-Math.PI / 2} position={[R.cx, 0.003, R.cz]} renderOrder={1}>
        <planeGeometry args={[W * 2.1, D * 2.1]} />
        <meshBasicMaterial map={floorGlow} transparent depthWrite={false} toneMapped={false} opacity={phone ? 0.8 : 0.65} blending={THREE.AdditiveBlending} />
      </mesh>
      {/* the display's own light on the room (warm) */}
      <pointLight position={[R.cx, TABLE_Y + 0.45, R.cz]} color={P.gold} intensity={2.2} distance={4.5} decay={1.6} />
    </group>
  );
}
