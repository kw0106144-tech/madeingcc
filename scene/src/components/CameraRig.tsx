"use client";
// The cinematic camera. Named shots (the establishing shot of Zayed full body beside the table with part of the room, the shot of
// a country's screen with Zayed turned to it), eased moves between them, a slow drift so the room breathes, and a drag that can
// look around a little but only from frontal angles (a video figure must never be seen from the side). Phones (portrait) get
// their own compositions of the same scene.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { room } from "@/lib/store";
import type { Code } from "@/lib/countries";
import { screenPlace } from "./HoloScreen";
import { zayedPos } from "./layout";

interface Shot { pos: THREE.Vector3; target: THREE.Vector3; fov: number }
type ShotName = "wide" | "establish" | "country" | "live";
const V = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);

export function shotFor(name: ShotName, aspect: number, code?: Code | null): Shot {
  const portrait = aspect < 0.9;
  // checks only (?shot): a shot can be overridden from the console while composing (window.__tune[name + "P"|"L"])
  const tune = typeof window !== "undefined" ? (window as unknown as { __tune?: Record<string, { pos: number[]; target: number[]; fov: number }> }).__tune : undefined;
  const o = tune?.[name + (portrait ? "P" : "L")];
  if (o) return { pos: V(o.pos), target: V(o.target), fov: o.fov };
  const z = zayedPos(portrait);
  if (name === "wide") {
    return portrait
      ? { pos: new THREE.Vector3(0.3, 4.4, 8.6), target: new THREE.Vector3(0.3, 0.95, 0.3), fov: 50 }
      : { pos: new THREE.Vector3(1.4, 2.5, 7.2), target: new THREE.Vector3(0.45, 1.05, 0), fov: 36 };
  }
  if (name === "establish" || (name === "country" && !code)) {
    // phone: the whole table from above the front, Zayed at its front right corner, nearer the camera (larger)
    return portrait
      ? { pos: new THREE.Vector3(0.25, 4.15, 5.7), target: new THREE.Vector3(0.22, 0.78, 0.42), fov: 50 }
      : { pos: new THREE.Vector3(0.85, 1.95, 4.55), target: new THREE.Vector3(0.42, 0.98, 0.05), fov: 36 };
  }
  // a country's screen (or the live screen) and Zayed turned to it
  const p = screenPlace(name === "live" ? "LIVE" : code!, portrait);
  const sc = p.center;
  if (portrait) {
    // the screen nearly fills the width in the upper half of the frame (its top under the country strip), Zayed's head and
    // shoulders below its right side (he walks there: ZAYED_PRESENT_PHONE), the map table behind him
    const vfov = 50 * Math.PI / 180, t = Math.tan(vfov / 2), hfov = 2 * Math.atan(t * Math.max(0.4, aspect));
    const dist = (p.size.w / 2 + 0.04) / Math.tan(hfov / 2);
    const top = sc.y + p.size.h / 2;
    const ty = top - t * dist * 0.7;
    return { pos: new THREE.Vector3(sc.x + 0.03, ty + 0.06, sc.z + dist), target: new THREE.Vector3(sc.x + 0.02, ty, sc.z), fov: 50 };
  }
  // the frame holds the screen's left edge and Zayed's right side
  const left = sc.x - p.size.w / 2 - 0.1, right = z[0] + 0.52, tx = (left + right) / 2;
  const half = (right - left) / 2, vfov = 36 * Math.PI / 180, hfov = 2 * Math.atan(Math.tan(vfov / 2) * Math.max(1.2, aspect));
  const dist = Math.max(p.full ? 2.6 : 3.0, half / Math.tan(hfov / 2) + 0.15);
  return { pos: new THREE.Vector3(tx + 0.22, sc.y + 0.3, sc.z + dist), target: new THREE.Vector3(tx, sc.y - 0.16, sc.z), fov: 36 };
}

export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const { camera, gl, size } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  const cur = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; fov: number } | null>(null);
  const drag = useRef({ yaw: 0, pitch: 0, down: false, x: 0, y: 0 });
  const aspect = size.width / Math.max(1, size.height);
  const tmp = useMemo(() => ({ off: new THREE.Vector3(), sph: new THREE.Spherical() }), []);

  useEffect(() => {
    const el = gl.domElement;
    const down = (e: PointerEvent) => { drag.current.down = true; drag.current.x = e.clientX; drag.current.y = e.clientY; };
    const move = (e: PointerEvent) => {
      const d = drag.current; if (!d.down) return;
      d.yaw = Math.max(-0.3, Math.min(0.3, d.yaw - (e.clientX - d.x) * 0.0035));
      d.pitch = Math.max(-0.06, Math.min(0.1, d.pitch + (e.clientY - d.y) * 0.0025));
      d.x = e.clientX; d.y = e.clientY;
    };
    const up = () => { drag.current.down = false; };
    el.addEventListener("pointerdown", down); window.addEventListener("pointermove", move); window.addEventListener("pointerup", up);
    return () => { el.removeEventListener("pointerdown", down); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, [gl]);

  const lastKey = useRef("");
  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25), s = room.get();
    const name: ShotName = s.phase === "intro" ? "wide" : s.live !== "off" ? "live" : s.selected ? "country" : "establish";
    const want = shotFor(name, aspect, s.selected);
    const key = name + (s.selected || "") + (aspect < 0.9 ? "p" : "l");
    if (key !== lastKey.current) { lastKey.current = key; drag.current.yaw *= 0.3; drag.current.pitch *= 0.3; }
    if (!cur.current) cur.current = { pos: want.pos.clone(), target: want.target.clone(), fov: want.fov };
    const c = cur.current;
    // eased: a slow push from the wide shot; gentler, quicker moves between the table and a screen
    const tau = (s.phase === "entering" || s.phase === "greeting") && !s.selected ? 2.2 : 1.15;
    const k = reducedMotion ? 1 : 1 - Math.exp(-dt / tau);
    c.pos.lerp(want.pos, k); c.target.lerp(want.target, k); c.fov += (want.fov - c.fov) * k;
    // the drag: an orbit of a few degrees round the shot's target, frontal only
    tmp.off.subVectors(c.pos, c.target); tmp.sph.setFromVector3(tmp.off);
    const t = clock.elapsedTime;
    // a screen being read holds still (a phone's screen most of all)
    const drift = reducedMotion ? 0 : s.selected || s.live !== "off" ? (aspect < 0.9 ? 0.15 : 0.5) : 1;
    tmp.sph.theta += drag.current.yaw + Math.sin(t * 0.11) * 0.018 * drift;
    tmp.sph.phi = Math.max(0.95, Math.min(1.5, tmp.sph.phi + drag.current.pitch + Math.sin(t * 0.07) * 0.006 * drift));
    tmp.off.setFromSpherical(tmp.sph);
    cam.position.copy(c.target).add(tmp.off);
    cam.lookAt(c.target);
    if (Math.abs(cam.fov - c.fov) > 0.01) { cam.fov = c.fov; cam.updateProjectionMatrix(); }
  });
  return null;
}
