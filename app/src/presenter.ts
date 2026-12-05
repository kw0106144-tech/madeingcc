// Zayed in the 3D scene (owner 2026-12-04: «خليها واقف جنب الطربيزة ويشرح»): he stands on the floor beside the map table, his whole
// figure seen, and turns toward the country he explains. He is a vertical plane (a ShaderMaterial) that shows, in turn:
//   - his still picture (/img/zayed-full.webp, the room's) until his clip draws, and with no clip at all;
//   - his moving figure: the canvas that figure.ts unpacks the room's full-body «colour | alpha» clips into (idle, welcome, countries);
//   - his live Anam call: the stream (#zayed-video) is a head-and-shoulders picture, so for the call he stands behind the table's far
//     edge as before (a second plane at the stream's framing, the office faded by img/zayed-mask.webp, the table hiding his lower body).
// The touch of the hologram stays subtle so he reads as a real man standing there: a soft cyan rim on his outline (brighter while
// he talks), faint screen-space scanlines, a light sweep every 9 s and a cool uplight from the table. His bottom dissolves into the
// table's back edge; the depth test lets the table occlude him. He turns to face the camera (a yaw only), slides a little along
// the back edge toward a country with a step's bob, and turns toward it while he presents it.
import * as THREE from "three";

export const FIG_AR = 580 / 494;           // the head-and-shoulders framing (the 2D view's box, the live stream's crop): width : height
export const FULL_AR = 560 / 1600;         // the room's full-body clips' colour half, width : height (scene/public/media/zayed)
// the live stream's frame (1152 x 768) and his clips' crop inside it: x 132-1032, the full height (scripts/zayed-clips.py CROP)
const CROP = new THREE.Vector4(132 / 1152, 0, 1032 / 1152, 1);

export interface PresenterOpts {
  canvas: HTMLCanvasElement | null;        // figure.ts draws his clips here (null: the still picture only)
  frames: () => number;                    // figure.ts' count of drawn frames (a new frame → the texture is uploaded again)
  video: HTMLVideoElement | null;          // the live call's <video> (#zayed-video)
  reducedMotion: boolean;
  height: number;                          // scene units, his full figure's height (feet to the top of the picture)
  floor: number;                           // scene y of the floor he stands on
  x: number; z: number;                    // where he stands beside the table
  /** a phone: he stands on the floor BEHIND the table's far edge, so the table hides his lower body; the y of the table top, where
   *  his visible part (the fit, his hit area, his name plate) starts. Without it he stands beside the table, seen whole */
  behind?: number;
  live: { width: number; hidden: number; x: number; z: number };   // the call: his bust plane behind the far edge (as before)
}

export interface PresenterApi {
  group: THREE.Group;
  width: number; height: number;
  slideTo(x: number): Promise<void>;      // kept for the callers: he explains from where he stands (no walking)
  x(): number;
  target(): number;                        // the x he is walking to (or stands at)
  face(dir: number): void;                 // -1 … 1: turn toward a side of the table while presenting (0: toward the visitor)
  talking(on: boolean): void;
  setLive(on: boolean): void;
  isWalking(): boolean;
  /** corners of his visible part (from his feet, or the table top when he stands behind it, to his head), world space, with his
   *  lean toward the camera */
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
uniform float uTime, uTalk, uFade0, uFade1, uAlpha, uTone, uH, uFx, uLow;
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
  col = mix(col, col * vec3(0.78, 0.95, 1.08) + vec3(0.0, 0.035, 0.06), low * uLow);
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
  const FH = o.height, FW = FH * FULL_AR;                       // standing beside the table
  const LW = o.live.width, LH = LW / FIG_AR, HID = o.live.hidden;  // the call, behind the far edge
  const group = new THREE.Group(); group.rotation.order = "YXZ";
  group.position.set(o.x, o.floor, o.z);
  const body = new THREE.Group(); group.add(body);
  const fullGeo = new THREE.PlaneGeometry(FW, FH); fullGeo.translate(0, FH / 2, 0);   // anchored at his feet
  const bustGeo = new THREE.PlaneGeometry(LW, LH); bustGeo.translate(0, LH / 2, 0);

  const L = new THREE.TextureLoader(), root = location.origin + "/", base = document.baseURI;
  const still = L.load(new URL("img/zayed-full.webp", root).href, () => { if (!usingCanvas) setMap(still); });
  still.colorSpace = THREE.SRGBColorSpace; still.anisotropy = 4;
  const mask = L.load(new URL("img/zayed-mask.webp", base).href);
  const cnv = o.canvas ? new THREE.CanvasTexture(o.canvas) : null;
  if (cnv) { cnv.colorSpace = THREE.SRGBColorSpace; cnv.anisotropy = 4; }
  const vid = o.video ? new THREE.VideoTexture(o.video) : null;
  if (vid) vid.colorSpace = THREE.SRGBColorSpace;

  const shared = { uTime: { value: 0 }, uTalk: { value: 0 }, uAlpha: { value: 0 }, uTone: { value: 0.86 }, uFx: { value: o.reducedMotion ? 0.5 : 1 } };
  const mk = (map: THREE.Texture | null, mode: number, texel: [number, number], h: number, f0: number, f1: number, low: number) => new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { ...shared, uMap: { value: map }, uMask: { value: mask }, uMode: { value: mode }, uCrop: { value: CROP }, uTexel: { value: new THREE.Vector2(...texel) }, uH: { value: h }, uFade0: { value: f0 }, uFade1: { value: f1 }, uLow: { value: low } },
  });
  // standing: whole down to his feet (a short fade at the soles); the table's uplight is on his side, not his chest
  const fullMat = mk(still, 0, [1 / 560, 1 / 1600], FH, -0.05, 0.22, 0);
  // the call: his picture dissolves into the table's back edge, the table hides what is below it
  const bustMat = mk(vid, 1, [1 / 900, 1 / 768], LH, HID - 0.55, HID + 1.0, 0.7);
  const full = new THREE.Mesh(fullGeo, fullMat); full.renderOrder = 2; full.frustumCulled = false; body.add(full);
  const bust = new THREE.Mesh(bustGeo, bustMat); bust.renderOrder = 2; bust.frustumCulled = false; bust.visible = false; body.add(bust);

  // the light round his feet on the floor, and (for the call) the glow along the back edge behind him
  const gc = document.createElement("canvas"); gc.width = gc.height = 128;
  { const g = gc.getContext("2d")!, gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, "rgba(228,185,147,.75)"); gr.addColorStop(0.35, "rgba(218,159,107,.25)"); gr.addColorStop(1, "rgba(212,143,83,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const glowTex = new THREE.CanvasTexture(gc); glowTex.colorSpace = THREE.SRGBColorSpace;
  const glowMat = () => new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.5, toneMapped: false });
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(FW * 1.9, FW * 1.9), glowMat());
  floorGlow.rotation.x = -Math.PI / 2; floorGlow.position.set(0, 0.03, 0); floorGlow.renderOrder = 1; group.add(floorGlow);
  const edgeGlow = new THREE.Mesh(new THREE.PlaneGeometry(LW * 1.5, LW * 0.42), glowMat());
  edgeGlow.position.set(0, HID, -0.4); edgeGlow.renderOrder = 1; edgeGlow.visible = false; group.add(edgeGlow);

  let usingCanvas = false, live = false, lastFrames = -1, alpha = 0;
  function setMap(t: THREE.Texture) {
    fullMat.uniforms.uMap.value = t;
    const img = t.image as { width?: number; height?: number } | undefined;
    if (img && img.width && img.height) fullMat.uniforms.uTexel.value.set(1 / img.width, 1 / img.height);
  }
  const at = () => (live ? o.live : o);
  const curH = () => (live ? LH : FH);
  const y0 = () => (live ? -HID : o.floor);
  let faceDir = 0, turn = 0, talk = 0, talkTo = 0;

  const v = new THREE.Vector3();
  function box(): THREE.Vector3[] {
    const p = at(), w = (live ? LW : FW) * 0.45, b = live ? 0 : o.behind ?? o.floor, t = live ? LH - HID : o.floor + FH * 0.97;
    if (live || o.behind === undefined) return [new THREE.Vector3(p.x - w, b, p.z), new THREE.Vector3(p.x + w, b, p.z), new THREE.Vector3(p.x - w, t, p.z), new THREE.Vector3(p.x + w, t, p.z)];
    // behind the table (a phone): his plane as it stands, turned to the camera and leaning toward it (tick), so that the camera fit,
    // his hit area and his name plate follow his picture: his head comes forward over the table and a little down
    const yaw = group.rotation.y, lean = group.rotation.x, c = Math.cos(lean), sn = Math.sin(lean);
    const pt = (side: number, y: number) => {
      const h = y - o.floor, fwd = h * sn;
      return new THREE.Vector3(p.x + side * w * Math.cos(yaw) + fwd * Math.sin(yaw), o.floor + h * c, p.z - side * w * Math.sin(yaw) + fwd * Math.cos(yaw));
    };
    // b: where he rises over the table top, measured on his leaning plane (the table's height above his feet along it)
    const hb = (b - o.floor) / Math.max(0.5, c);
    return [pt(-1, o.floor + hb), pt(1, o.floor + hb), pt(-1, t), pt(1, t)];
  }

  return {
    group, width: FW, height: FH,
    // he no longer walks along the table: he explains from where he stands, turned toward the country (face)
    slideTo() { return Promise.resolve(); },
    x: () => at().x, target: () => at().x,
    face(d) { faceDir = Math.max(-1, Math.min(1, d)); },
    talking(on) { talkTo = on ? 1 : 0; },
    setLive(on) {
      const was = live; live = on && !!vid;
      full.visible = floorGlow.visible = !live; bust.visible = edgeGlow.visible = live;
      if (was !== live) alpha = 0;
      group.position.set(at().x, y0(), at().z);
    },
    isWalking: () => false,
    box,
    head: () => group.localToWorld(v.set(0, curH() * 0.97, 0)).clone(),
    base: () => new THREE.Vector3(at().x, live ? 0 : o.behind ?? o.floor, at().z),
    tick(dt, time, camera) {
      // his moving figure: a newly drawn frame of the canvas is uploaded; the still picture until the first one
      if (cnv) {
        const f = o.frames();
        if (f !== lastFrames) { lastFrames = f; if (f > 0) { if (!usingCanvas) { usingCanvas = true; setMap(cnv); } cnv.needsUpdate = true; } }
        if (f === 0 && usingCanvas) { usingCanvas = false; setMap(still); }
      }
      const ready = live || usingCanvas || !!(still.image as HTMLImageElement | undefined)?.complete;
      alpha += ((ready ? 1 : 0) - alpha) * Math.min(1, dt * 4); shared.uAlpha.value = o.reducedMotion ? (ready ? 1 : 0) : alpha;
      shared.uTime.value = o.reducedMotion ? 0 : time;
      talk += (talkTo - talk) * Math.min(1, dt * 4); shared.uTalk.value = talk;
      const p = at();
      // he faces the visitor (a yaw toward the camera), turned toward the country he explains
      const yaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
      if (!o.reducedMotion) turn += ((live ? faceDir * 0.16 : faceDir * 0.42) - turn) * Math.min(1, dt * 3);
      group.rotation.y = yaw + turn;
      // a lean toward the camera of a third of its elevation: the flat picture is not squashed when seen from above
      const el = Math.atan2(camera.position.y - (y0() + curH() * 0.5), Math.hypot(camera.position.x - p.x, camera.position.z - p.z));
      group.rotation.x = el * (live ? 0.33 : 0.25);
    },
    dispose() { fullGeo.dispose(); bustGeo.dispose(); fullMat.dispose(); bustMat.dispose(); still.dispose(); mask.dispose(); cnv?.dispose(); vid?.dispose(); glowTex.dispose(); for (const g of [floorGlow, edgeGlow]) { g.geometry.dispose(); (g.material as THREE.Material).dispose(); } },
  };
}
