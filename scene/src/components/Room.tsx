"use client";
// The executive room: warm darks (deep bronze, charcoal brown), a polished dark stone floor that reflects the table's light,
// a back wall of vertical bronze panels with recessed warm light slits, a large dark wall display carrying the Made in GCC logo,
// a ceiling cove of cream light over the table and small downlights. No blue anywhere (ref5, the Gulf desert palette).
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { room } from "@/lib/store";
import * as THREE from "three";
import { MeshReflectorMaterial } from "@react-three/drei";
import { P, hot } from "@/lib/palette";

const W = 13, D = 11, H = 4.2, BACK = -3.6;

function panelTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = 512; c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = P.wall; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) {
    const x = i * 64;
    const gr = g.createLinearGradient(x, 0, x + 64, 0);
    gr.addColorStop(0, "rgba(0,0,0,.55)"); gr.addColorStop(0.06, "rgba(255,220,170,.05)"); gr.addColorStop(0.5, "rgba(255,220,170,.02)"); gr.addColorStop(0.94, "rgba(0,0,0,.18)"); gr.addColorStop(1, "rgba(0,0,0,.55)");
    g.fillStyle = gr; g.fillRect(x, 0, 64, 512);
  }
  // a faint grain of brushed bronze
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(255,220,170,${Math.random() * 0.025})`; g.fillRect(Math.random() * 512, Math.random() * 512, 1, 6 + Math.random() * 30); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

function wallDisplayTexture(): THREE.CanvasTexture {
  const w = 1600, h = 900, c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#1a110a"); bg.addColorStop(1, "#0d0805"); g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // dune lines (the palette's dunes as fine contour strokes)
  for (let k = 0; k < 18; k++) {
    g.beginPath();
    const y0 = h * 0.58 + k * 16;
    for (let x = 0; x <= w; x += 20) { const y = y0 + Math.sin(x / 230 + k * 0.6) * 26 + Math.sin(x / 90 + k) * 6; if (x === 0) g.moveTo(x, y); else g.lineTo(x, y); }
    g.strokeStyle = `rgba(217,163,94,${0.05 + 0.03 * (k % 3)})`; g.lineWidth = 1.2; g.stroke();
  }
  // the Made in GCC logo (the owner's, docs/brand: its light variant, the wordmark in cream; the emblem in its own colours) on a
  // soft warm glow, a gold rule and the address
  const glow = g.createRadialGradient(w / 2, h * 0.4, 0, w / 2, h * 0.4, w * 0.36);
  glow.addColorStop(0, "rgba(247,237,229,.16)"); glow.addColorStop(0.55, "rgba(217,163,94,.06)"); glow.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  const rule = g.createLinearGradient(w * 0.3, 0, w * 0.7, 0);
  rule.addColorStop(0, "rgba(217,163,94,0)"); rule.addColorStop(0.5, "rgba(217,163,94,.8)"); rule.addColorStop(1, "rgba(217,163,94,0)");
  g.fillStyle = rule; g.fillRect(w * 0.3, h * 0.64, w * 0.4, 2);
  g.textAlign = "center"; g.fillStyle = "rgba(217,163,94,.9)"; g.direction = "ltr";
  g.font = "500 38px Tajawal, 'Segoe UI', Arial, sans-serif"; g.fillText("www.madeingcc.org", w / 2, h * 0.64 + 62);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const logo = new Image();
  logo.onload = () => { const lh = 300, lw = logo.width * lh / logo.height; g.drawImage(logo, (w - lw) / 2, h * 0.4 - lh / 2 - 20, lw, lh); t.needsUpdate = true; };
  logo.src = "/brand/logo-light-256.webp";
  return t;
}

export function Room({ phone, reflect }: { phone: boolean; reflect: boolean }) {
  const panels = useMemo(() => { const t = panelTexture(); t.repeat.set(W / 2.4, 1); return t; }, []);
  const sidePanels = useMemo(() => { const t = panelTexture(); t.repeat.set(D / 2.4, 1); return t; }, []);
  const display = useMemo(() => wallDisplayTexture(), []);
  const slits = [-4.6, -3.2, 3.6, 5.0];
  // the wall's mark steps back while a screen is open, so that the screen reads alone
  const disp = useRef<THREE.MeshBasicMaterial>(null);
  const full = useMemo(() => new THREE.Color("#e6ddd4"), []);
  const dim = useMemo(() => new THREE.Color("#4a3e33"), []);
  useFrame((_, dt) => {
    if (!disp.current) return;
    const k = 1 - Math.exp(-Math.min(dt, 0.25) / 0.5);
    disp.current.color.lerp(room.get().selected ? dim : full, k);
  });
  return (
    <group>
      {/* floor */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        {reflect ? (
          <MeshReflectorMaterial
            blur={[320, 90]} resolution={phone ? 256 : 512} mixBlur={1.1} mixStrength={2.2} roughness={0.72} depthScale={0.9}
            minDepthThreshold={0.4} maxDepthThreshold={1.3} color={P.room1} metalness={0.55} mirror={0.6}
          />
        ) : (
          <meshStandardMaterial color={P.room1} roughness={0.35} metalness={0.5} />
        )}
      </mesh>
      {/* back wall */}
      <mesh position={[0, H / 2, BACK]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial map={panels} color={"#8a7058"} roughness={0.6} metalness={0.35} />
      </mesh>
      {/* side walls */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * W / 2, H / 2, BACK + D / 2]} rotation-y={-s * Math.PI / 2}>
          <planeGeometry args={[D, H]} />
          <meshStandardMaterial map={sidePanels} color={"#6e5946"} roughness={0.7} metalness={0.3} />
        </mesh>
      ))}
      {/* ceiling */}
      <mesh position={[0, H, BACK + D / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color={P.room0} roughness={0.9} />
      </mesh>
      {/* recessed light slits in the back wall (warm cream, they bloom) and their wash on the wall */}
      {slits.map((x) => (
        <group key={x} position={[x, 0, BACK + 0.012]}>
          <mesh position={[0, H / 2, 0]}><planeGeometry args={[0.035, H - 0.4]} /><meshBasicMaterial color={hot("cream2", 2.2)} toneMapped={false} /></mesh>
          <mesh position={[0, H / 2, -0.002]}><planeGeometry args={[0.7, H]} /><meshBasicMaterial color={hot("amber", 0.35)} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
        </group>
      ))}
      {/* the wall display: dark glass with the mark, a gold frame */}
      <group position={[-0.35, 2.45, BACK + 0.02]}>
        <mesh position={[0, 0, -0.005]}><planeGeometry args={[3.3, 1.92]} /><meshStandardMaterial color={"#2a1d12"} metalness={0.9} roughness={0.3} /></mesh>
        <mesh><planeGeometry args={[3.2, 1.8]} /><meshBasicMaterial ref={disp} map={display} toneMapped={false} color={"#e6ddd4"} /></mesh>
      </group>
      {/* the ceiling cove over the table and its downlights */}
      <mesh position={[0.15, H - 0.02, -0.1]} rotation-x={Math.PI / 2}>
        <ringGeometry args={[1.55, 1.62, 64]} />
        <meshBasicMaterial color={hot("cream", 2.0)} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[[-2.6, -1.6], [2.9, -1.6], [-2.6, 1.6], [2.9, 1.6], [0.15, 2.6]].map(([x, z], i) => (
        <mesh key={i} position={[x, H - 0.01, z]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.07, 24]} />
          <meshBasicMaterial color={hot("cream", 2.6)} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* a low credenza against the back wall, left (a premium office detail, like ref1) */}
      <group position={[-3.9, 0, BACK + 0.45]}>
        <mesh position={[0, 0.38, 0]}><boxGeometry args={[2.2, 0.76, 0.5]} /><meshStandardMaterial color={P.metal} roughness={0.35} metalness={0.85} /></mesh>
        <mesh position={[0, 0.765, 0.251]}><boxGeometry args={[2.2, 0.01, 0.004]} /><meshBasicMaterial color={hot("gold", 1.6)} toneMapped={false} /></mesh>
      </group>
    </group>
  );
}

export const ROOM = { W, D, H, BACK };
