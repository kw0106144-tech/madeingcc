"use client";
// Zayed, full body, standing beside the table.
//
// TODAY: a video figure. His clips (scripts/zayed-fullbody.py) are his full-body picture (docs/scene-refs/ref2) with his own
// talking head from his Anam avatar laid over it, packed side by side (colour left, alpha right). This component draws them on
// one vertical plane in the room: his idle loop always runs; a talking clip (his welcome, his presentation of Saudi Arabia) cross-
// fades in over it with his own voice and back out when it ends. Whole-figure motion only: he turns toward what he talks about
// (a yaw of the figure, limited, because the camera only looks from the front), a subtle lean and a short step, a breath; and a
// holographic pointer beam from his hand to the screen he explains. A video figure cannot raise its arm or point.
//
// LATER: a rigged 3D GLB of Zayed (made from his photos) replaces the plane behind the SAME API (ZayedApi below: idle, talk,
// stop, turnTo, pointAt, hand, head), so the room, the camera and the flow do not change: talk() would drive the GLB's visemes
// from the same audio and pointAt() its arm (an IK target), instead of the beam.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import * as THREE from "three";
import { bindUniforms } from "@/lib/three-util";
import { useFrame, useLoader } from "@react-three/fiber";
import type { Clip } from "@/lib/script";
import { C, hot } from "@/lib/palette";
import { room } from "@/lib/store";

export interface ZayedApi {
  /** back to his idle loop (a talking clip, if any, stops) */
  idle(): void;
  /** speak one of his clips; resolves when it ends (true) or is stopped (false) */
  talk(clip: Clip): Promise<boolean>;
  stop(): void;
  /** turn toward a point of the room (null: toward the visitor) */
  turnTo(p: THREE.Vector3 | null): void;
  /** point at a point of the room (null: stop pointing) */
  pointAt(p: THREE.Vector3 | null): void;
  setMuted(m: boolean): void;
  /** inside a user gesture: lets the talking clips play with sound later (Safari) */
  unlock(): void;
  /** start loading a talking clip before it is needed */
  preload(id: string): void;
  hand(): THREE.Vector3;
  head(): THREE.Vector3;
  /** checks only (?shot): jump within the clip he is speaking */
  seek(t: number): void;
}

// his figure: 1.78 m from the top of the ghutra to the soles; the clip's frame is a little larger (scripts/zayed-fullbody.py FIG)
const FIG_H = 1.829, FIG_AR = 496 / 1408, FOOT = -0.021;
const HAND_UV = new THREE.Vector2(0.15, 0.445);    // his right hand (on the table's side) in the frame, 0..1 from the bottom-left

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D uIdle; uniform sampler2D uTalk; uniform sampler2D uStill;
uniform float uMix, uStillMix, uAlpha, uExposure, uSide, uTalking, uTime;
uniform vec3 uWarm, uRim; uniform vec2 uTexel;
varying vec2 vUv;
vec4 figTex(sampler2D t, vec2 uv) {
  float x = clamp(uv.x, 0.004, 0.996) * 0.5;
  return vec4(texture2D(t, vec2(x, uv.y)).rgb, texture2D(t, vec2(x + 0.5, uv.y)).r);
}
vec4 figure(vec2 uv) {
  vec4 a = figTex(uIdle, uv);
  vec4 b = figTex(uTalk, uv);
  vec4 v = mix(a, b, uMix);
  vec4 s = texture2D(uStill, uv);
  return mix(v, s, uStillMix);
}
void main(){
  vec4 c = figure(vUv);
  if (c.a < 0.01) discard;
  vec3 col = c.rgb * uExposure * uWarm;
  // the table's warm light on the side of him that faces it (the left of his frame), strongest at the table's height
  float side = pow(1.0 - vUv.x, 1.6) * smoothstep(0.15, 0.5, vUv.y) * (1.0 - smoothstep(0.62, 0.95, vUv.y) * 0.6);
  col += uRim * side * uSide * 0.22 * (0.4 + 0.6 * dot(c.rgb, vec3(0.33)));
  // a thin rim of that light on his outline
  float n = min(figure(vUv + vec2(uTexel.x * 3.0, 0.0)).a, figure(vUv - vec2(uTexel.x * 3.0, 0.0)).a);
  float rim = clamp((c.a - n) * 2.0, 0.0, 1.0) * (1.0 - vUv.x * 0.7);
  col += uRim * rim * (0.35 + 0.25 * uTalking);
  // the floor is dark: his feet and the hem sit a little in shadow
  col *= mix(0.72, 1.0, smoothstep(0.0, 0.12, vUv.y));
  gl_FragColor = vec4(col, c.a * uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

function makeVideo(src: string, loop: boolean): HTMLVideoElement {
  const v = document.createElement("video");
  v.src = src; v.loop = loop; v.muted = loop; v.playsInline = true; v.preload = loop ? "auto" : "metadata";
  v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.crossOrigin = "anonymous";
  return v;
}
function videoTex(v: HTMLVideoElement) {
  const t = new THREE.VideoTexture(v);
  // mipmaps: the figure is drawn far smaller than the clip's 1408 px, without them it shimmers
  t.colorSpace = THREE.SRGBColorSpace; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true;
  return t;
}

const BEAM_FRAG = /* glsl */ `
uniform float uTime, uOn; uniform vec3 uCol; varying vec2 vUv;
void main(){
  float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
  float core = pow(across, 3.0);
  float k = fract(vUv.x * 3.0 - uTime * 1.4);
  float pulse = smoothstep(0.0, 0.08, k) * smoothstep(0.3, 0.08, k);
  float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.85, vUv.x);
  gl_FragColor = vec4(uCol * (1.0 + pulse * 2.0), (core * 0.55 + pulse * core * 0.8) * ends * uOn);
}`;

export const ZayedCharacter = forwardRef<ZayedApi, { position: [number, number, number]; baseYaw?: number; reducedMotion: boolean }>(function ZayedCharacter({ position, baseYaw = 0, reducedMotion }, ref) {
  const grp = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const still = useLoader(THREE.TextureLoader, "img/zayed-full.webp");
  useMemo(() => { still.colorSpace = THREE.SRGBColorSpace; still.anisotropy = 4; }, [still]);

  const vids = useMemo(() => {
    if (typeof document === "undefined") return null;
    const idle = makeVideo("media/zayed/zayed-full-idle.mp4", true);
    // one element per talking clip, so the next one is already loaded when he starts it
    const home = makeVideo("media/zayed/zayed-full-home.mp4", false); home.preload = "auto";
    const saudi = makeVideo("media/zayed/zayed-full-saudi.mp4", false);
    const talks: Record<string, { v: HTMLVideoElement; tex: THREE.VideoTexture }> = { home: { v: home, tex: videoTex(home) }, saudi: { v: saudi, tex: videoTex(saudi) } };
    return { idle, idleTex: videoTex(idle), talks, talk: home as HTMLVideoElement };
  }, []);

  const W = FIG_H * FIG_AR;
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(W, FIG_H); g.translate(0, FIG_H / 2 + FOOT, 0); return g; }, [W]);
  const uniforms = useMemo(() => ({
    uIdle: { value: vids?.idleTex ?? still }, uTalk: { value: (vids?.talks.home.tex as THREE.Texture | undefined) ?? still }, uStill: { value: still },
    uMix: { value: 0 }, uStillMix: { value: 1 }, uAlpha: { value: 0 }, uExposure: { value: 0.8 }, uSide: { value: 1 }, uTalking: { value: 0 }, uTime: { value: 0 },
    uWarm: { value: new THREE.Color(1.0, 0.93, 0.84) }, uRim: { value: hot("gold", 1.5) }, uTexel: { value: new THREE.Vector2(1 / 496, 1 / 1408) },
  }), [vids, still]);

  const st = useRef({
    talking: false, mix: 0, idleReady: false, turn: 0, turnWant: 0, lookAt: null as THREE.Vector3 | null,
    point: null as THREE.Vector3 | null, beam: 0, step: 0, stepFrom: 0, stepTo: 0, stepT: 1, resolve: null as ((b: boolean) => void) | null, muted: false,
  });

  useEffect(() => {
    if (!vids) return;
    const { idle } = vids;
    const onIdle = () => { st.current.idleReady = true; };
    idle.addEventListener("playing", onIdle);
    idle.addEventListener("loadeddata", onIdle);
    idle.play().catch(() => { /* muted autoplay may still wait for the first gesture */ });
    const ended = () => { st.current.talking = false; room.set({ speaking: null }); const r = st.current.resolve; st.current.resolve = null; r?.(true); };
    Object.values(vids.talks).forEach(({ v }) => v.addEventListener("ended", ended));
    const kick = () => { if (idle.paused) idle.play().catch(() => {}); };
    window.addEventListener("pointerdown", kick, { once: true });
    return () => {
      idle.pause(); idle.removeEventListener("playing", onIdle); idle.removeEventListener("loadeddata", onIdle); vids.idleTex.dispose();
      Object.values(vids.talks).forEach(({ v, tex }) => { v.pause(); v.removeEventListener("ended", ended); tex.dispose(); });
    };
  }, [vids]);

  const tmpV = useMemo(() => new THREE.Vector3(), []);
  const api: ZayedApi = useMemo(() => ({
    idle() { api.stop(); },
    talk(clip) {
      if (!vids) return Promise.resolve(false);
      const s = st.current;
      if (!vids.talk.paused) vids.talk.pause();
      s.resolve?.(false); s.resolve = null;
      const slot = vids.talks[clip.id], t = slot.v;
      vids.talk = t; uniforms.uTalk.value = slot.tex;
      try { t.currentTime = 0; } catch { /* not loaded yet */ }
      t.muted = s.muted;
      if (vids.idle.paused) vids.idle.play().catch(() => {});
      const p = t.play();
      s.talking = true;
      room.set({ speaking: clip.id, clipTime: 0 });
      const done = new Promise<boolean>((res) => { s.resolve = res; });
      p?.catch(() => {
        // the browser refused sound without a gesture: he speaks muted (captions on) and the unmute button shows
        t.muted = true; s.muted = true; room.set({ muted: true });
        t.play().catch(() => { s.talking = false; room.set({ speaking: null }); s.resolve?.(false); s.resolve = null; });
      });
      return done;
    },
    stop() {
      const s = st.current;
      if (vids && !vids.talk.paused) vids.talk.pause();
      if (s.talking) { s.talking = false; room.set({ speaking: null }); }
      const r = s.resolve; s.resolve = null; r?.(false);
    },
    turnTo(p) { st.current.lookAt = p ? p.clone() : null; },
    pointAt(p) { st.current.point = p ? p.clone() : null; },
    setMuted(m) { st.current.muted = m; if (vids) Object.values(vids.talks).forEach(({ v }) => { v.muted = m; }); },
    unlock() {
      if (!vids) return;
      if (vids.idle.paused) vids.idle.play().catch(() => {});
      Object.values(vids.talks).forEach(({ v }) => {
        if (!v.paused) return;
        const vol = v.volume; v.volume = 0; v.muted = false;
        v.play().then(() => { if (vids.talk !== v || !st.current.talking) { v.pause(); try { v.currentTime = 0; } catch { /* */ } } v.volume = vol; v.muted = st.current.muted; }).catch(() => { v.volume = vol; });
      });
    },
    preload(id: string) { const t = vids?.talks[id]; if (t && t.v.preload !== "auto") { t.v.preload = "auto"; t.v.load(); } },
    seek(t) { if (vids && st.current.talking) { try { vids.talk.currentTime = t; } catch { /* */ } } },
    hand() { return body.current ? body.current.localToWorld(new THREE.Vector3((HAND_UV.x - 0.5) * W, FOOT + HAND_UV.y * FIG_H, 0.04)) : new THREE.Vector3(...position); },
    head() { return body.current ? body.current.localToWorld(new THREE.Vector3(0, FOOT + FIG_H * 0.985, 0)) : new THREE.Vector3(...position); },
  }), [vids, W, position, uniforms]);
  useImperativeHandle(ref, () => api, [api]);
  useEffect(() => { if (new URLSearchParams(location.search).has("shot")) (window as unknown as Record<string, unknown>).__zdbg = { vids, uniforms, grp, body }; }, [vids, uniforms]);

  // the pointer beam (a ribbon that always faces the camera, from his hand to the target)
  const beamGeo = useMemo(() => new THREE.PlaneGeometry(1, 1, 24, 1), []);
  const beamMesh = useRef<THREE.Mesh>(null);
  const beamUni = useMemo(() => ({ uTime: { value: 0 }, uOn: { value: 0 }, uCol: { value: hot("cream", 2.0) } }), []);
  const handGlow = useRef<THREE.Mesh>(null);
  const shadowTex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "rgba(0,0,0,.85)"); gr.addColorStop(0.45, "rgba(0,0,0,.45)"); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); return t;
  }, []);

  useFrame(({ camera, clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25), s = st.current, g = grp.current, b = body.current;
    if (!g || !b) return;
    const u = uniforms;
    // which picture: the still until the idle loop draws; the talking clip cross-faded over the loop while he speaks
    const tv = vids?.talk;
    const talkDrawn = !!tv && s.talking && tv.readyState >= 2 && tv.currentTime > 0.02;
    s.mix += ((talkDrawn ? 1 : 0) - s.mix) * Math.min(1, dt * 7);
    u.uMix.value = s.mix;
    const idleOk = s.idleReady && !!vids && vids.idle.readyState >= 2;
    u.uStillMix.value += ((idleOk || talkDrawn ? 0 : 1) - u.uStillMix.value) * Math.min(1, dt * 6);
    u.uAlpha.value += (1 - u.uAlpha.value) * Math.min(1, dt * 2.5);
    u.uTalking.value += ((s.talking ? 1 : 0) - u.uTalking.value) * Math.min(1, dt * 3);
    u.uTime.value = clock.elapsedTime;
    if (s.talking && tv) room.set({ clipTime: Math.round(tv.currentTime * 10) / 10 });

    // he faces the visitor; turned toward what he talks about (limited: a flat figure must stay frontal to the camera)
    const camYaw = Math.atan2(camera.position.x - position[0], camera.position.z - position[2]);
    let want = 0;
    if (s.lookAt) {
      const toT = Math.atan2(s.lookAt.x - position[0], s.lookAt.z - position[2]);
      let d = toT - camYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      want = Math.max(-0.42, Math.min(0.42, d * 0.5));
    }
    if (reducedMotion) s.turn = want; else s.turn += (want - s.turn) * Math.min(1, dt * 2.2);
    g.rotation.y = camYaw * 0.92 + baseYaw * 0.08 + s.turn;
    // a short step toward the table when he turns to it, back when he faces the visitor
    const stepWant = s.lookAt ? -0.07 : 0;
    if (Math.abs(stepWant - s.stepTo) > 0.001) { s.stepFrom = s.step; s.stepTo = stepWant; s.stepT = 0; }
    if (s.stepT < 1) { s.stepT = Math.min(1, s.stepT + dt / 0.9); const k = s.stepT < 0.5 ? 2 * s.stepT * s.stepT : 1 - Math.pow(-2 * s.stepT + 2, 2) / 2; s.step = s.stepFrom + (s.stepTo - s.stepFrom) * k; }
    g.position.set(position[0] + s.step, position[1], position[2]);
    const bob = reducedMotion ? 0 : Math.sin(s.stepT * Math.PI) * 0.012;
    // a breath, a slight lean toward what he points at
    const breath = reducedMotion ? 0 : Math.sin(clock.elapsedTime * 1.25) * 0.0022;
    b.scale.set(1, 1 + breath, 1);
    b.position.y = bob;
    const lean = s.point ? -0.018 : 0;
    b.rotation.z += (lean - b.rotation.z) * Math.min(1, dt * 2);

    // the beam
    const on = s.point && !reducedMotion ? 1 : 0;
    s.beam += (on - s.beam) * Math.min(1, dt * 3);
    beamUni.uOn.value = s.beam; beamUni.uTime.value = clock.elapsedTime;
    const bm = beamMesh.current;
    if (bm) {
      bm.visible = s.beam > 0.01;
      if (bm.visible && s.point) {
        const h = api.hand(), t = s.point, mid = tmpV.copy(h).add(t).multiplyScalar(0.5);
        const len = h.distanceTo(t);
        bm.position.copy(mid);
        // orient: x along the beam, the ribbon's face toward the camera
        const xAxis = new THREE.Vector3().subVectors(t, h).normalize();
        const toCam = new THREE.Vector3().subVectors(camera.position, mid).normalize();
        const yAxis = new THREE.Vector3().crossVectors(toCam, xAxis).normalize();
        const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
        bm.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
        bm.scale.set(len, 0.022, 1);
      }
    }
    if (handGlow.current) {
      handGlow.current.visible = s.beam > 0.01;
      handGlow.current.position.copy(api.hand());
      handGlow.current.quaternion.copy(camera.quaternion);
      (handGlow.current.material as THREE.MeshBasicMaterial).opacity = s.beam * (0.75 + 0.25 * Math.sin(clock.elapsedTime * 5));
    }
  });

  const glowTex = useMemo(() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d")!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,240,220,1)"); gr.addColorStop(0.3, "rgba(240,190,120,.5)"); gr.addColorStop(1, "rgba(217,163,94,0)");
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }, []);

  return (
    <>
      <group ref={grp} position={position}>
        <group ref={body}>
          <mesh geometry={geo} renderOrder={4} frustumCulled={false}>
            <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} ref={bindUniforms(uniforms)} transparent depthWrite={false} />
          </mesh>
        </group>
        {/* his contact shadow on the floor and the soft shadow cast away from the table's light */}
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.004, 0.02]} renderOrder={2}>
          <planeGeometry args={[0.62, 0.26]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.85} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} rotation-z={-0.5} position={[0.3, 0.003, -0.12]} renderOrder={2}>
          <planeGeometry args={[1.1, 0.32]} />
          <meshBasicMaterial map={shadowTex} transparent depthWrite={false} opacity={0.4} />
        </mesh>
      </group>
      <mesh ref={beamMesh} geometry={beamGeo} renderOrder={8} visible={false} frustumCulled={false}>
        <shaderMaterial vertexShader={VERT} fragmentShader={BEAM_FRAG} ref={bindUniforms(beamUni)} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={handGlow} renderOrder={9} visible={false} frustumCulled={false}>
        <planeGeometry args={[0.09, 0.09]} />
        <meshBasicMaterial map={glowTex} color={C.cream} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </>
  );
});
