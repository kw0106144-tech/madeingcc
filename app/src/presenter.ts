// Zayed in the 3D scene: he stands behind the far edge of the map table, the table in front of him hiding his lower body.
// He is one vertical plane (a ShaderMaterial) that shows, in turn:
//   - his still picture (img/zayed-cut.webp) until his clip draws, and with no clip at all;
//   - his moving figure: the canvas that figure.ts unpacks his packed «colour over alpha» clips into (his idle loop, his welcome);
//   - his live Anam call: the stream (#zayed-video) at his clips' framing, the office faded by img/zayed-mask.webp.
// The touch of the hologram stays subtle so he reads as a real man standing there: a soft cyan rim on his outline (brighter while
// he talks), faint screen-space scanlines, a light sweep every 9 s and a cool uplight from the table. His bottom dissolves into the
// table's back edge; the depth test lets the table occlude him. He turns to face the camera (a yaw only), slides a little along
// the back edge toward a country with a step's bob, and turns toward it while he presents it.
import * as THREE from "three";

export const FIG_AR = 580 / 494;           // his clips' colour half, width : height (scripts/zayed-clips.py)
// the live stream's frame (1152 x 768) and his clips' crop inside it: x 132-1032, the full height (scripts/zayed-clips.py CROP)
const CROP = new THREE.Vector4(132 / 1152, 0, 1032 / 1152, 1);

export interface PresenterOpts {
  canvas: HTMLCanvasElement | null;        // figure.ts draws his clips here (null: the still picture only)
  frames: () => number;                    // figure.ts' count of drawn frames (a new frame → the texture is uploaded again)
  video: HTMLVideoElement | null;          // the live call's <video> (#zayed-video)
  reducedMotion: boolean;
  width: number;                           // scene units, his picture's width
  hidden: number;                          // scene units of his picture below the table top (behind the table)
  z: number;                               // scene z where he stands (behind the far edge)
  x: number;                               // his home x (the table's centre)
}

export interface PresenterApi {
  group: THREE.Group;
  width: number; height: number;
  slideTo(x: number): Promise<void>;
  x(): number;
  target(): number;                        // the x he is walking to (or stands at)
  face(dir: number): void;                 // -1 … 1: turn toward a side of the table while presenting (0: toward the visitor)
  talking(on: boolean): void;
  setLive(on: boolean): void;
  isWalking(): boolean;
  /** corners of his visible part (from the table top to his head) at x, world space */
  box(x?: number): THREE.Vector3[];
  head(): THREE.Vector3;                   // just above his head
  base(): THREE.Vector3;                   // where his body meets the table top
  tick(dt: number, time: number, camera: THREE.Camera): void;
  dispose(): void;
}

const VERT = /* glsl */ `
varying vec2 vUv; varying float vY;
void main() { vUv = uv; vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FRAG = /* glsl */ `
uniform sampler2D uMap; uniform sampler2D uMask; uniform int uMode; uniform vec4 uCrop; uniform vec2 uTexel;
uniform float uTime, uTalk, uFade0, uFade1, uAlpha, uTone, uH, uFx;
varying vec2 vUv; varying float vY;
vec4 src(vec2 uv) {
  if (uMode == 1) { vec2 s = vec2(mix(uCrop.x, uCrop.z, uv.x), mix(uCrop.y, uCrop.w, uv.y)); return vec4(texture2D(uMap, s).rgb, texture2D(uMask, s).a); }
  return texture2D(uMap, uv);
}
void main() {
  vec4 c = src(vUv);
  float a = c.a;
  if (a < 0.004) discard;
  // the rim: where his alpha falls off within a few pixels (his outline), lit by the table's cyan light
  vec2 o = uTexel * 2.5;
  float n = min(min(src(vUv + vec2(o.x, 0.0)).a, src(vUv - vec2(o.x, 0.0)).a), min(src(vUv + vec2(0.0, o.y)).a, src(vUv - vec2(0.0, o.y)).a));
  float rim = clamp((a - n) * 1.6, 0.0, 1.0);
  vec3 col = c.rgb * uTone;
  float low = 1.0 - smoothstep(uFade0, uFade0 + uH * 0.45, vY);          // the table's cool uplight on his chest
  col = mix(col, col * vec3(0.78, 0.95, 1.08) + vec3(0.0, 0.035, 0.06), low * 0.7);
  col = mix(col, vec3(0.55, 0.92, 1.0) * 1.15, rim * (0.35 + 0.4 * uTalk) * uFx);
  // faint scanlines (screen space, every 3 px) and a band of light down his figure once every 9 s
  col *= 1.0 - 0.045 * uFx * (0.5 + 0.5 * sin(gl_FragCoord.y * 2.0944));
  float k = mod(uTime, 9.0) / 9.0;
  if (k < 0.4) { float y = 1.15 - k / 0.4 * 1.4; float b = exp(-pow((vUv.y - y) / 0.07, 2.0)); col += vec3(0.5, 0.85, 1.0) * b * 0.1 * uFx; }
  float fade = smoothstep(uFade0, uFade1, vY);
  gl_FragColor = vec4(col, a * fade * uAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function createPresenter(o: PresenterOpts): PresenterApi {
  const W = o.width, H = W / FIG_AR;
  const group = new THREE.Group(); group.rotation.order = "YXZ";
  group.position.set(o.x, -o.hidden, o.z);
  const body = new THREE.Group(); group.add(body);   // the bob and the lean of a step
  const geo = new THREE.PlaneGeometry(W, H); geo.translate(0, H / 2, 0);   // anchored at his feet (the bottom of his picture)

  const L = new THREE.TextureLoader(), base = document.baseURI;
  const still = L.load(new URL("img/zayed-cut.webp", base).href, () => { if (!usingCanvas && !live) setMap(still, 0); });
  still.colorSpace = THREE.SRGBColorSpace; still.anisotropy = 4;
  const mask = L.load(new URL("img/zayed-mask.webp", base).href);
  const cnv = o.canvas ? new THREE.CanvasTexture(o.canvas) : null;
  if (cnv) { cnv.colorSpace = THREE.SRGBColorSpace; cnv.anisotropy = 4; }
  const vid = o.video ? new THREE.VideoTexture(o.video) : null;
  if (vid) vid.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uMap: { value: still }, uMask: { value: mask }, uMode: { value: 0 }, uCrop: { value: CROP }, uTexel: { value: new THREE.Vector2(1 / 580, 1 / 494) },
      uTime: { value: 0 }, uTalk: { value: 0 }, uAlpha: { value: 0 }, uTone: { value: 0.86 }, uH: { value: H }, uFx: { value: o.reducedMotion ? 0.5 : 1 },
      // his picture dissolves into the table's back edge: transparent at the bottom of what can be seen over it, whole a little higher
      uFade0: { value: o.hidden - 0.55 }, uFade1: { value: o.hidden + 1.0 },
    },
  });
  const mesh = new THREE.Mesh(geo, mat); mesh.renderOrder = 2; mesh.frustumCulled = false;
  body.add(mesh);

  // the light where he rises over the table: a soft cyan glow along the back edge behind him (its lower half hidden by the table)
  const gc = document.createElement("canvas"); gc.width = gc.height = 128;
  { const g = gc.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(228,185,147,.75)"); gr.addColorStop(0.35, "rgba(218,159,107,.25)"); gr.addColorStop(1, "rgba(212,143,83,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, W * 0.42), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, toneMapped: false }));
  glow.position.set(0, o.hidden, -0.4); glow.renderOrder = 1;
  group.add(glow);

  let usingCanvas = false, live = false, lastFrames = -1, alpha = 0;
  function setMap(t: THREE.Texture, mode: number) {
    mat.uniforms.uMap.value = t; mat.uniforms.uMode.value = mode;
    const img = t.image as { videoWidth?: number; width?: number; height?: number; videoHeight?: number } | undefined;
    if (mode === 0 && img && img.width && img.height) mat.uniforms.uTexel.value.set(1 / img.width, 1 / img.height);
    if (mode === 1) mat.uniforms.uTexel.value.set(1 / 900, 1 / 768);
  }

  let x = o.x, slide: { from: number; to: number; t: number; d: number; done: () => void } | null = null;
  let target = o.x, phase = 0, bobA = 0, turn = 0, faceDir = 0, talk = 0, talkTo = 0;
  const STRIDE = 1.15;   // scene units per step
  const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

  function slideTo(to: number): Promise<void> {
    target = to;
    if (slide) { const s = slide; slide = null; s.done(); }
    const dist = Math.abs(to - x);
    if (o.reducedMotion || dist < 0.02) { x = to; group.position.x = x; return Promise.resolve(); }
    return new Promise((resolve) => { slide = { from: x, to, t: 0, d: Math.min(1.9, Math.max(0.8, dist / 3.2)), done: resolve }; });
  }

  const v = new THREE.Vector3();
  function box(at = x): THREE.Vector3[] {
    const y0 = 0, y1 = H - o.hidden, z = o.z;
    return [new THREE.Vector3(at - W * 0.45, y0, z), new THREE.Vector3(at + W * 0.45, y0, z), new THREE.Vector3(at - W * 0.45, y1, z), new THREE.Vector3(at + W * 0.45, y1, z)];
  }

  return {
    group, width: W, height: H,
    slideTo, x: () => x, target: () => target,
    face(d) { faceDir = Math.max(-1, Math.min(1, d)); },
    talking(on) { talkTo = on ? 1 : 0; },
    setLive(on) {
      live = on && !!vid;
      if (live) setMap(vid!, 1); else if (usingCanvas && cnv) setMap(cnv, 0); else setMap(still, 0);
    },
    isWalking: () => !!slide,
    box,
    head: () => group.localToWorld(v.set(0, H * 0.97, 0)).clone(),
    base: () => new THREE.Vector3(x, 0, o.z),
    tick(dt, time, camera) {
      // his moving figure: a newly drawn frame of the canvas is uploaded; the still picture until the first one
      if (cnv && !live) {
        const f = o.frames();
        if (f !== lastFrames) { lastFrames = f; if (f > 0) { if (!usingCanvas) { usingCanvas = true; setMap(cnv, 0); } cnv.needsUpdate = true; } }
        if (f === 0 && usingCanvas) { usingCanvas = false; setMap(still, 0); }
      }
      const ready = live || usingCanvas || !!(still.image as HTMLImageElement | undefined)?.complete;
      alpha += ((ready ? 1 : 0) - alpha) * Math.min(1, dt * 4); mat.uniforms.uAlpha.value = o.reducedMotion ? (ready ? 1 : 0) : alpha;
      mat.uniforms.uTime.value = o.reducedMotion ? 0 : time;
      talk += (talkTo - talk) * Math.min(1, dt * 4); mat.uniforms.uTalk.value = talk;
      let vx = 0;
      if (slide) {
        slide.t += dt / slide.d;
        const k = Math.min(1, slide.t), nx = slide.from + (slide.to - slide.from) * ease(k);
        vx = dt ? (nx - x) / dt : 0; phase += (Math.abs(nx - x) / STRIDE) * Math.PI; x = nx;
        if (k >= 1) { const s = slide; slide = null; s.done(); }
      }
      group.position.x = x;
      // he faces the visitor (a yaw toward the camera), turned a little toward where he walks or the country he presents
      const yaw = Math.atan2(camera.position.x - x, camera.position.z - o.z);
      if (!o.reducedMotion) {
        const f = Math.min(1, dt * 4);
        const want = slide ? Math.sign(slide.to - slide.from) * 0.26 : faceDir * 0.16;
        turn += (want - turn) * f;
        bobA += ((slide ? 1 : 0) - bobA) * Math.min(1, dt * 5);
        if (!slide && bobA < 0.02) phase = 0;
        body.position.y = Math.abs(Math.sin(phase)) * 0.09 * bobA;
        body.rotation.z = -(Math.sin(phase) * 0.018 * bobA + Math.max(-1, Math.min(1, vx / 4)) * 0.025);
      }
      group.rotation.y = yaw + turn;
      // a lean toward the camera of a third of its elevation: the flat picture is not squashed when seen from above
      const el = Math.atan2(camera.position.y - H * 0.5, Math.hypot(camera.position.x - x, camera.position.z - o.z));
      group.rotation.x = el * 0.33;
    },
    dispose() { geo.dispose(); mat.dispose(); still.dispose(); mask.dispose(); cnv?.dispose(); vid?.dispose(); glowTex.dispose(); glow.geometry.dispose(); (glow.material as THREE.Material).dispose(); },
  };
}
