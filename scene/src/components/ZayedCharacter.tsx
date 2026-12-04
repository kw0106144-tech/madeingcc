"use client";
// Zayed, full body, standing beside the table.
//
// TODAY: a video figure. His clips (scripts/zayed-fullbody.py) are his full-body picture (docs/scene-refs/ref2) with his own
// talking head from his Anam avatar laid over it, packed side by side (colour left, alpha right). This component draws them on
// one vertical plane in the room, in the clip's own colours (see FRAG): his idle loop always runs; a talking clip (his welcome, a country) cross-
// fades in over it with his own voice and back out when it ends. Whole-figure motion only: he turns toward what he talks about
// (a yaw of the figure, limited, because the camera only looks from the front), a subtle lean and a short step, a breath; and a
// holographic pointer beam from his hand to the screen he explains. A video figure cannot raise its arm or point.
//
// LATER: a rigged 3D GLB of Zayed (made from his photos) replaces the plane behind the SAME API (ZayedApi below: idle, talk,
// stop, turnTo, pointAt, hand, head), so the room, the camera and the flow do not change: talk() would drive the GLB's visemes
// from the same audio and pointAt() its arm (an IK target), instead of the beam.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef } from "react";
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
  /** start loading a talking clip (its src) before it is needed */
  preload(src: string): void;
  hand(): THREE.Vector3;
  head(): THREE.Vector3;
  /** checks only (?shot): jump within the clip he is speaking */
  seek(t: number): void;
}

// his figure: 1.78 m from the top of the ghutra to the soles; the clip's frame is a little larger (scripts/zayed-fullbody.py FIG)
const FIG_H = 1.829, FIG_AR = 560 / 1600, FOOT = -0.021;
const HAND_UV = new THREE.Vector2(0.15, 0.445);    // his right hand (on the table's side) in the frame, 0..1 from the bottom-left

const VERT = /* glsl */ `
varying vec2 vUv;
void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
// He is drawn as a real person, in the normal scene pass: his clip's own colours, full opacity (only the matte cuts him out), no
// tint, rim, glow or fog. The scene's last pass applies ACES tone mapping (exposure uToneExp) to everything; for his pixels this
// shader applies its exact inverse first (three's ACESFilmicToneMapping: input matrix, RRT+ODT fit, output matrix), so the screen
// shows the clip's colours. The bloom (Effects) takes only what is brighter than 1.0 (luma): his values are kept under BLOOM_SAFE
// (only the brightest folds of his white kandura are a touch darker, about 0.88 instead of 0.94 in sRGB), so he never glows.
const FRAG = /* glsl */ `
#define BLOOM_SAFE 0.93
uniform sampler2D uIdle; uniform sampler2D uTalk; uniform sampler2D uStill;
uniform float uMix, uStillMix, uAlpha, uSharp, uToneExp;
uniform mat3 uAcesInInv, uAcesOutInv; uniform vec2 uTexel;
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
// the inverse of y = (x(x + a) - b) / (x(c x + d) + e), per channel, for 0 <= y < 1
vec3 invFit(vec3 y) {
  vec3 A = y * 0.983729 - 1.0, B = y * 0.4329510 - 0.0245786, C = y * 0.238081 + 0.000090537;
  return (-B - sqrt(max(B * B - 4.0 * A * C, 0.0))) / (2.0 * A);
}
vec3 unAces(vec3 lin) {
  vec3 y = clamp(uAcesOutInv * lin, 0.0, 0.985);
  vec3 pre = max(uAcesInInv * invFit(y), 0.0) * (0.6 / uToneExp);
  // under the bloom's threshold (UnrealBloomPass: luma 0.299/0.587/0.114, threshold 1.0): the hue is kept, only the level drops
  float l = dot(pre, vec3(0.299, 0.587, 0.114));
  return l > BLOOM_SAFE ? pre * (BLOOM_SAFE / l) : pre;
}
void main(){
  vec4 c = figure(vUv);
  if (c.a < 0.01) discard;
  // a light sharpening (the clips are H.264 at 1600 px; the room often draws him larger in its close shots)
  vec2 dx = vec2(uTexel.x, 0.0), dy = vec2(0.0, uTexel.y);
  vec4 nb = figure(vUv + dx) + figure(vUv - dx) + figure(vUv + dy) + figure(vUv - dy);
  if (nb.a > 3.6) c.rgb = clamp(c.rgb + (c.rgb * 4.0 - nb.rgb) * uSharp, 0.0, 1.0);
  gl_FragColor = vec4(unAces(c.rgb), c.a * uAlpha);
}`;

// his depth, written before his colour (renderOrder 7.49): only where he is solid (the matte above 0.6), so a hologram drawn after
// him and behind him (a screen's glass, a beam) is hidden by him, and nothing is drawn over him from behind; his soft edge blends
const DEPTH_FRAG = FRAG.replace(/void main\(\)\{[\s\S]*$/, `void main(){
  vec4 c = figure(vUv);
  if (c.a < 0.6 || uAlpha < 0.5) discard;
  gl_FragColor = vec4(0.0);
}`);

// three's ACES matrices (ToneMapping shader chunk; GLSL column-major), inverted once
const acesInv = (cols: number[][]) => new THREE.Matrix3().set(cols[0][0], cols[1][0], cols[2][0], cols[0][1], cols[1][1], cols[2][1], cols[0][2], cols[1][2], cols[2][2]).invert();
const ACES_IN_INV = acesInv([[0.59719, 0.07600, 0.02840], [0.35458, 0.90834, 0.13383], [0.04823, 0.01566, 0.83777]]);
const ACES_OUT_INV = acesInv([[1.60475, -0.10208, -0.00327], [-0.53108, 1.10813, -0.07276], [-0.07367, -0.00605, 1.07602]]);

function makeVideo(src: string, loop: boolean): HTMLVideoElement {
  const v = document.createElement("video");
  v.src = src; v.loop = loop; v.muted = loop; v.playsInline = true; v.preload = loop ? "auto" : "metadata";
  v.setAttribute("playsinline", ""); v.setAttribute("webkit-playsinline", ""); v.crossOrigin = "anonymous";
  return v;
}
function videoTex(v: HTMLVideoElement) {
  const t = new THREE.VideoTexture(v);
  // mipmaps: the figure is drawn far smaller than the clip's 1600 px, without them it shimmers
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
  float ends = smoothstep(0.0, 0.025, vUv.x) * smoothstep(1.0, 0.85, vUv.x);   // x = 0 at his hand
  gl_FragColor = vec4(uCol * (1.0 + pulse * 2.0), (core * 0.55 + pulse * core * 0.8) * ends * uOn);
}`;

export const ZayedCharacter = forwardRef<ZayedApi, { position: [number, number, number]; presentAt?: [number, number, number]; baseYaw?: number; reducedMotion: boolean }>(function ZayedCharacter({ position, presentAt, baseYaw = 0, reducedMotion }, ref) {
  const grp = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const still = useLoader(THREE.TextureLoader, "/img/zayed-full.webp");
  useMemo(() => { still.colorSpace = THREE.SRGBColorSpace; still.anisotropy = 4; }, [still]);

  // his idle loop, and two players for the talking clips: a clip is loaded only when it is about to be needed (the tour preloads
  // the next one into the player that is not speaking), and both players are unlocked for sound in the visitor's first gesture
  // (Safari), so a later clip can play with his voice.
  const vids = useMemo(() => {
    if (typeof document === "undefined") return null;
    const idle = makeVideo("/media/zayed/zayed-full-idle.mp4", true);
    const players = [0, 1].map(() => { const v = makeVideo("", false); v.removeAttribute("src"); v.preload = "auto"; return { v, tex: videoTex(v), id: "" as string, used: 0 }; });
    return { idle, idleTex: videoTex(idle), players, talk: players[0] };
  }, []);
  const W = FIG_H * FIG_AR;
  const geo = useMemo(() => { const g = new THREE.PlaneGeometry(W, FIG_H); g.translate(0, FIG_H / 2 + FOOT, 0); return g; }, [W]);
  const uniforms = useMemo(() => ({
    uIdle: { value: vids?.idleTex ?? still }, uTalk: { value: (vids?.players[0].tex as THREE.Texture | undefined) ?? still }, uStill: { value: still },
    uMix: { value: 0 }, uStillMix: { value: 1 }, uAlpha: { value: 0 }, uSharp: { value: 0.28 }, uToneExp: { value: 1 },
    uAcesInInv: { value: ACES_IN_INV }, uAcesOutInv: { value: ACES_OUT_INV }, uTexel: { value: new THREE.Vector2(1 / 560, 1 / 1600) },
  }), [vids, still]);

  const st = useRef({
    talking: false, mix: 0, idleReady: false, turn: 0, turnWant: 0, lookAt: null as THREE.Vector3 | null,
    point: null as THREE.Vector3 | null, beam: 0, step: 0, stepFrom: 0, stepTo: 0, stepT: 1, resolve: null as ((b: boolean) => void) | null, muted: false,
    px: position[0], pz: position[2], walk: 0,
  });

  useEffect(() => {
    if (!vids) return;
    const { idle } = vids;
    const onIdle = () => { st.current.idleReady = true; };
    idle.addEventListener("playing", onIdle);
    idle.addEventListener("loadeddata", onIdle);
    idle.play().catch(() => { /* muted autoplay may still wait for the first gesture */ });
    const ended = () => { st.current.talking = false; room.set({ speaking: null }); const r = st.current.resolve; st.current.resolve = null; r?.(true); };
    vids.players.forEach(({ v }) => v.addEventListener("ended", ended));
    const kick = () => { if (idle.paused) idle.play().catch(() => {}); };
    window.addEventListener("pointerdown", kick, { once: true });
    return () => {
      idle.pause(); idle.removeEventListener("playing", onIdle); idle.removeEventListener("loadeddata", onIdle); vids.idleTex.dispose();
      vids.players.forEach(({ v, tex }) => { v.pause(); v.removeEventListener("ended", ended); tex.dispose(); });
    };
  }, [vids]);

  const tmpV = useMemo(() => new THREE.Vector3(), []);
  /** the player that holds this clip: loaded into the least recently used player that is not speaking, if none holds it */
  const load = useCallback((src: string, forTalk: boolean) => {
    const P = vids!.players, now = performance.now();
    let p = P.find((x) => x.id === src);
    if (!p) {
      const speaking = st.current.talking ? vids!.talk : null;
      p = P.filter((x) => x !== speaking).sort((a, b) => a.used - b.used)[0];
      p.id = src; p.v.src = src; p.v.load();
    }
    p.used = forTalk ? now + 1e9 : now;   // the speaking player stays the most recently used
    return p;
  }, [vids]);
  const api: ZayedApi = useMemo(() => ({
    idle() { api.stop(); },
    talk(clip) {
      if (!vids) return Promise.resolve(false);
      const s = st.current;
      if (!vids.talk.v.paused) vids.talk.v.pause();
      s.resolve?.(false); s.resolve = null;
      const slot = load(clip.src, true);
      vids.talk = slot; uniforms.uTalk.value = slot.tex;
      const t = slot.v;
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
      if (vids && !vids.talk.v.paused) vids.talk.v.pause();
      if (s.talking) { s.talking = false; room.set({ speaking: null }); }
      const r = s.resolve; s.resolve = null; r?.(false);
    },
    turnTo(p) { st.current.lookAt = p ? p.clone() : null; },
    pointAt(p) { st.current.point = p ? p.clone() : null; },
    setMuted(m) { st.current.muted = m; if (vids) vids.players.forEach(({ v }) => { v.muted = m; }); },
    unlock() {
      if (!vids) return;
      if (vids.idle.paused) vids.idle.play().catch(() => {});
      vids.players.forEach(({ v }) => {
        if (!v.paused || !v.src) return;
        const vol = v.volume; v.volume = 0; v.muted = false;
        v.play().then(() => { if (vids.talk.v !== v || !st.current.talking) { v.pause(); try { v.currentTime = 0; } catch { /* */ } } v.volume = vol; v.muted = st.current.muted; }).catch(() => { v.volume = vol; });
      });
    },
    preload(src: string) { load(src, false); },
    seek(t) { if (vids && st.current.talking) { try { vids.talk.v.currentTime = t; } catch { /* */ } } },
    hand() { return body.current ? body.current.localToWorld(new THREE.Vector3((HAND_UV.x - 0.5) * W, FOOT + HAND_UV.y * FIG_H, 0.04)) : new THREE.Vector3(...position); },
    head() { return body.current ? body.current.localToWorld(new THREE.Vector3(0, FOOT + FIG_H * 0.985, 0)) : new THREE.Vector3(...position); },
  }), [vids, W, position, uniforms, load]);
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

  useFrame(({ camera, clock, gl }, dtRaw) => {
    const dt = Math.min(dtRaw, 0.25), s = st.current, g = grp.current, b = body.current;
    if (!g || !b) return;
    const u = uniforms;
    // which picture: the still until the idle loop draws; the talking clip cross-faded over the loop while he speaks
    const tv = vids?.talk.v;
    const talkDrawn = !!tv && s.talking && tv.readyState >= 2 && tv.currentTime > 0.02;
    s.mix += ((talkDrawn ? 1 : 0) - s.mix) * Math.min(1, dt * 7);
    u.uMix.value = s.mix;
    const idleOk = s.idleReady && !!vids && vids.idle.readyState >= 2;
    u.uStillMix.value += ((idleOk || talkDrawn ? 0 : 1) - u.uStillMix.value) * Math.min(1, dt * 6);
    u.uAlpha.value += (1 - u.uAlpha.value) * Math.min(1, dt * 2.5);
    u.uToneExp.value = gl.toneMappingExposure;
    if (s.talking && tv) room.set({ clipTime: Math.round(tv.currentTime * 10) / 10 });

    // he faces the visitor; turned toward what he talks about (limited: a flat figure must stay frontal to the camera)
    // where he stands: his place, or (phone) the presenting place under an open screen, reached with a short walk
    const rs = room.get(), spot = presentAt && (rs.selected || rs.live !== "off") ? presentAt : position;
    const dx = spot[0] - s.px, dz = spot[2] - s.pz, far = Math.hypot(dx, dz);
    if (reducedMotion || far < 0.002) { s.px = spot[0]; s.pz = spot[2]; s.walk = 0; }
    else { const v = Math.min(far, dt * Math.min(0.9, 0.4 + far)); s.px += dx / far * v; s.pz += dz / far * v; s.walk += dt; }
    const camYaw = Math.atan2(camera.position.x - s.px, camera.position.z - s.pz);
    let want = 0;
    if (s.lookAt) {
      const toT = Math.atan2(s.lookAt.x - s.px, s.lookAt.z - s.pz);
      let d = toT - camYaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
      want = Math.max(-0.42, Math.min(0.42, d * 0.5));
    }
    if (reducedMotion) s.turn = want; else s.turn += (want - s.turn) * Math.min(1, dt * 2.2);
    g.rotation.y = camYaw * 0.92 + baseYaw * 0.08 + s.turn;
    // a short step toward the table when he turns to it, back when he faces the visitor
    const stepWant = s.lookAt ? -0.07 : 0;
    if (Math.abs(stepWant - s.stepTo) > 0.001) { s.stepFrom = s.step; s.stepTo = stepWant; s.stepT = 0; }
    if (s.stepT < 1) { s.stepT = Math.min(1, s.stepT + dt / 0.9); const k = s.stepT < 0.5 ? 2 * s.stepT * s.stepT : 1 - Math.pow(-2 * s.stepT + 2, 2) / 2; s.step = s.stepFrom + (s.stepTo - s.stepFrom) * k; }
    g.position.set(s.px + s.step, position[1], s.pz);
    const walking = far >= 0.002 && !reducedMotion;
    const bob = reducedMotion ? 0 : Math.sin(s.stepT * Math.PI) * 0.012 + (walking ? Math.abs(Math.sin(s.walk * 6.5)) * 0.014 : 0);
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
          <mesh geometry={geo} renderOrder={7.49} frustumCulled={false}>
            <shaderMaterial vertexShader={VERT} fragmentShader={DEPTH_FRAG} ref={bindUniforms(uniforms)} transparent colorWrite={false} depthWrite fog={false} toneMapped={false} />
          </mesh>
          <mesh geometry={geo} renderOrder={7.5} frustumCulled={false}>
            <shaderMaterial vertexShader={VERT} fragmentShader={FRAG} ref={bindUniforms(uniforms)} transparent depthWrite={false} depthFunc={THREE.LessEqualDepth} fog={false} toneMapped={false} />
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
      {/* the pointer beam is drawn before his figure (where it crosses him, he covers it); the small glow at his hand after him, so
          the beam visibly starts at his hand. Neither is hidden by the table's rim (his hand is often just behind its corner in the
          camera's view): light in the air, not objects */}
      <mesh ref={beamMesh} geometry={beamGeo} renderOrder={7.4} visible={false} frustumCulled={false}>
        <shaderMaterial vertexShader={VERT} fragmentShader={BEAM_FRAG} ref={bindUniforms(beamUni)} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={handGlow} renderOrder={9} visible={false} frustumCulled={false}>
        <planeGeometry args={[0.075, 0.075]} />
        <meshBasicMaterial map={glowTex} color={C.cream} transparent depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </>
  );
});
