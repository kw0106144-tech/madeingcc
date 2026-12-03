// «المرشد / The Guide»: a realistic businessman who stands large at the side of the holographic map table (desktop: about 70 % of
// the scene's height; phone: a smaller figure in a bottom corner). Body, textures and motion are Microsoft Rocketbox
// «Business_Male_02» and its own motion-capture clips (MIT; ASSETS-LICENSES.md). He has his own scene and camera, rendered over the
// map after its bloom in the same WebGL context (MapApi.addOverlay), lit by a warm key light, a cool rim light from the hologram and
// soft shadows on a floor of his own. He walks along the table edge to the selected country's side, turns to the table and presents
// it with his hand, then turns back to the visitor and talks (his jaw moves while he speaks; he blinks).
// Swap him: put another rig with the same clip names in public/models/guide/ (README «The guide»).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { MapApi, Rect } from "./map3d";

export interface GuideApi {
  walkBeside(r: Rect | null): Promise<void>;   // walk along the table edge to stand beside a screen rectangle (a country); null = home
  gesture(): Promise<void>;                     // turn to the table and present the country with the hand on its side
  talking(on: boolean): void;
  head(): { x: number; y: number };             // canvas px, just above the head
  rect(): Rect;                                 // canvas px of the figure
  isWalking(): boolean;
  clip(n: string): void;                        // play one clip (debugging, screenshots)
  stop(): void;
  attend(px: number | null): void;              // idle and turn toward a canvas x (the live call card); null = face the visitor
}

const DIR = "models/guide/";
const FOV = 20;
const WALK_SPEED = 1.02;           // m/s: the speed of the Walk clip (Rocketbox m_walk_neutral_01, root motion removed)
const MAX_WALK = 3.2;              // a long walk is sped up to last at most this many seconds

export async function createGuide(map: MapApi, o: { reducedMotion: boolean; phone: () => boolean }): Promise<GuideApi> {
  const url = (f: string) => new URL(DIR + f, document.baseURI).href;
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const tl = new THREE.TextureLoader();
  const tex = (f: string, srgb: boolean) => tl.loadAsync(url(f)).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; });
  const [gltf, bodyC, bodyN, bodyR, headC, headN, headR, hairC] = await Promise.all([
    loader.loadAsync(url("guide.glb")), tex("body_color.webp", true), tex("body_normal.webp", false), tex("body_orm.webp", false),
    tex("head_color.webp", true), tex("head_normal.webp", false), tex("head_orm.webp", false), tex("hair.webp", true)]);

  const model = gltf.scene;
  // the suit is drawn double-sided: one sleeve patch of the source mesh is inside-out and showed as a hole
  const mats: Record<string, THREE.Material> = {
    m008_body: new THREE.MeshStandardMaterial({ name: "suit", map: bodyC, normalMap: bodyN, roughnessMap: bodyR, roughness: 1, metalness: 0, side: THREE.DoubleSide }),
    m008_head: new THREE.MeshPhysicalMaterial({ name: "skin", map: headC, normalMap: headN, roughnessMap: headR, roughness: 0.95, metalness: 0,
      sheen: 0.35, sheenRoughness: 0.55, sheenColor: new THREE.Color("#ff9a7a"), clearcoat: 0.06, clearcoatRoughness: 0.5 }),
    m008_opacity: new THREE.MeshStandardMaterial({ name: "hair", map: hairC, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.62, metalness: 0 }),
  };
  model.traverse((x) => {
    const m = x as THREE.SkinnedMesh;
    if (!m.isMesh) return;
    m.frustumCulled = false; m.castShadow = true;
    // FBX vertices with more than four influences keep their four largest weights, which no longer sum to 1 (a dent in the sleeve)
    if (m.isSkinnedMesh) m.normalizeSkinWeights();
    // real tangents for the normal maps: the shader's screen-space fallback breaks at the sleeves' mirrored UV seams
    const g = m.geometry; if (g.index && g.attributes.uv && g.attributes.normal && !g.attributes.tangent) g.computeTangents();
    const set = (mm: THREE.Material) => mats[mm.name] || mm;
    m.material = Array.isArray(m.material) ? m.material.map(set) : set(m.material);
  });

  const mixer = new THREE.AnimationMixer(model);
  const act: Record<string, THREE.AnimationAction> = {};
  for (const c of gltf.animations) act[c.name] = mixer.clipAction(c);
  for (const n of ["PresentL", "PresentR", "Table"]) { const a = act[n]; if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
  let cur: THREE.AnimationAction | null = null;
  function play(n: string, fade = 0.45, from = 0) {
    const a = act[n] || act.Idle; if (a === cur) return a;
    a.reset(); a.time = from; a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(1); a.play();
    if (cur) cur.crossFadeTo(a, o.reducedMotion ? 0.01 : fade, false);
    cur = a; return a;
  }
  play("Idle", 0);
  mixer.update(0);

  // size: feet on the root's origin, height measured on the posed body (the scene is in metres)
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const HEIGHT = box.max.y - box.min.y;
  model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  const root = new THREE.Group(); root.add(model);
  const bones: Record<string, THREE.Bone> = {};
  model.traverse((x) => { if ((x as THREE.Bone).isBone) bones[x.name] = x as THREE.Bone; });
  const jaw = bones.Bip01_MJaw, head = bones.Bip01_Head;
  const lids = ["Bip01_LEyeBlinkTop", "Bip01_REyeBlinkTop"].map((n) => bones[n]).filter(Boolean);
  const lid0 = lids.map((b) => b.position.clone());
  root.updateMatrixWorld(true);
  if (head && bones.Bip01_LEye && bones.Bip01_REye) glasses(head, bones.Bip01_LEye, bones.Bip01_REye);

  /* ---------- his own stage: camera, PBR light, soft shadow on a floor ---------- */
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(map.renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.38;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  scene.add(new THREE.HemisphereLight(0xbcd2ff, 0x16110a, 0.55));
  const key = new THREE.DirectionalLight(0xffe9d2, 2.9);
  key.castShadow = true; key.shadow.mapSize.setScalar(o.phone() ? 512 : 1024); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -1.6, near: 0.5, far: 16 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x6fd8ff, 3.2); scene.add(rim, rim.target);       // the hologram's cool light from behind
  const holoFill = new THREE.PointLight(0x58d6ff, 1.6, 5, 2); scene.add(holoFill);          // and on the side that faces the table
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(5, 4), new THREE.ShadowMaterial({ opacity: 0.38 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  // a soft contact shadow under the feet (grounds him even where the shadow map is coarse)
  const cc = document.createElement("canvas"); cc.width = cc.height = 128;
  { const g = cc.getContext("2d")!, gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, "rgba(0,0,0,.62)"); gr.addColorStop(0.5, "rgba(0,0,0,.25)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = 0.003; root.add(contact);
  scene.add(root);
  map.addOverlay(scene, cam);

  /* ---------- layout: the camera frames the figure at a fixed screen height; x maps to canvas pixels ---------- */
  let W = 1, H = 1, vh = 1, figW = 1;
  const rtl = () => document.documentElement.dir === "rtl";
  const frac = () => (o.phone() ? 0.44 : 0.7);
  const feetPx = () => (o.phone() ? 6 : 12);
  function layout() {
    const sz = map.size(); W = sz.w || 1; H = sz.h || 1;
    const feet = 1 - feetPx() / H;
    vh = HEIGHT / frac();
    const D = vh / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const cy = (feet - 0.5) * vh;
    cam.aspect = W / H; cam.position.set(0, cy, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
    figW = (0.3 * HEIGHT / vh) * H;
  }
  const pxToX = (px: number) => (px / W - 0.5) * vh * (W / H);
  const xToPx = (x: number) => (x / (vh * (W / H)) + 0.5) * W;
  const homePx = () => { const m = (o.phone() ? 4 : 44) + figW / 2; return rtl() ? W - m : m; };
  layout();
  root.position.x = pxToX(homePx());

  /* ---------- motion ---------- */
  let path: { to: number; done: () => void; speed: number } | null = null;
  let attendPx: number | null = null;
  let gestureId = 0, yaw = 0, yawTo = 0, talkOn = false, talk = 0, homeLock = true, time = 0, blinkAt = 2, presenting = false;
  const tableSide = () => (rtl() ? -1 : 1);     // +1: the table is on the visitor's right of him (+x)

  map.addTick((dt) => {
    time += dt; layout();
    if (path) {
      const dx = path.to - root.position.x, step = path.speed * dt;
      if (Math.abs(dx) <= step) { root.position.x = path.to; const f = path; path = null; yawTo = 0; play(talkOn ? "Talk" : "Idle", 0.5); f.done(); }
      else { root.position.x += Math.sign(dx) * step; yawTo = Math.sign(dx) * Math.PI / 2; }
    } else if (homeLock) root.position.x = pxToX(homePx());
    if (!path && attendPx !== null) yawTo = Math.sign(attendPx - xToPx(root.position.x)) * 0.85;
    yaw += (yawTo - yaw) * Math.min(1, dt * (path ? 8 : 3.2));
    root.rotation.y = yaw;
    if (cur === act.Walk && path) act.Walk.setEffectiveTimeScale(Math.min(1.9, path.speed / WALK_SPEED));
    mixer.update(dt);
    // the face: the jaw follows the speech, the eyelids blink
    talk += ((talkOn ? 1 : 0) - talk) * Math.min(1, dt * 6);
    if (jaw && talk > 0.01) jaw.rotateZ(-talk * (0.05 + 0.05 * Math.abs(Math.sin(time * 9.1) * Math.sin(time * 3.7 + 1))));
    if (time > blinkAt) blinkAt = time + 2.2 + Math.random() * 3.2;
    const k = Math.max(0, 1 - Math.abs(blinkAt - time - 0.1) / 0.08);   // a short closing just before the next blink time
    lids.forEach((b, i) => { b.position.copy(lid0[i]); if (k > 0) b.position.y -= k * 0.55; });
    // lights follow him
    const gx = root.position.x, ts = tableSide();
    key.position.set(gx - ts * 1.4, 5.2, 3.4); key.target.position.set(gx, 0.9, 0);
    rim.position.set(gx + ts * 2.4, 2.6, -3.2); rim.target.position.set(gx, 1.3, 0);
    holoFill.position.set(gx + ts * 1.1, 1.0, 0.6);
    map.setOccluder(rectNow());
  });

  function rectNow(): Rect {
    const cx = xToPx(root.position.x), y1 = H - feetPx(), y0 = y1 - frac() * H * 1.01;
    return { x0: cx - figW / 2, x1: cx + figW / 2, y0, y1 };
  }

  return {
    walkBeside(r) {
      const phone = o.phone(), gap = 10;
      let px = homePx();
      if (r && !phone) {
        // the start side of the country, along the table edge: never over it, never past his home
        px = rtl() ? Math.min(homePx(), Math.max(r.x1 + gap + figW / 2, figW / 2)) : Math.max(homePx(), Math.min(r.x0 - gap - figW / 2, W - figW / 2));
      } else if (r && phone) {
        // phone: a bottom corner; the other corner when the selected country lies behind the first one
        const over = (p: number) => r.x1 > p - figW / 2 && r.x0 < p + figW / 2 && r.y1 > H * (1 - frac());
        if (over(px) && !over(W - px)) px = W - px;
      }
      const to = pxToX(px), dist = Math.abs(to - root.position.x);
      homeLock = !r || (phone && px === homePx());
      presenting = false;
      if (path) { const f = path; path = null; f.done(); }
      if (o.reducedMotion || dist < 0.03) { root.position.x = to; yawTo = 0; return Promise.resolve(); }
      play("Walk", 0.35);
      return new Promise((resolve) => { path = { to, done: resolve, speed: Math.max(WALK_SPEED, dist / MAX_WALK) }; });
    },
    gesture() {
      // turn to the table, lean in and touch it, then present it with the hand on that side while turning back to the visitor
      if (path) return Promise.resolve();
      presenting = true;
      const ts = tableSide(), my = ++gestureId;
      const later = (ms: number, f: () => void) => setTimeout(() => { if (presenting && my === gestureId) f(); }, o.reducedMotion ? Math.min(ms, 400) : ms);
      yawTo = ts * 1.1; play("Table", 0.6, 0.7);
      later(2300, () => { yawTo = ts * 0.45; play(ts > 0 ? "PresentL" : "PresentR", 0.6, ts > 0 ? 0.9 : 1.3); });   // his left hand is on the visitor's right
      later(5200, () => { presenting = false; yawTo = 0; play(talkOn ? "Talk" : "Idle", 0.8); });
      return new Promise((resolve) => setTimeout(resolve, o.reducedMotion ? 300 : 2600));
    },
    talking(on) {
      talkOn = on && attendPx === null;
      if (!path && !presenting) play(talkOn ? "Talk" : "Idle", 0.7);
    },
    head() {
      const h = (head || root).getWorldPosition(new THREE.Vector3()); h.y += 0.24;
      h.project(cam);
      return { x: (h.x * 0.5 + 0.5) * W, y: (-h.y * 0.5 + 0.5) * H };
    },
    rect: rectNow,
    clip(n: string) { play(n, 0.4); },
    isWalking() { return !!path; },
    attend(px) {
      attendPx = px; presenting = false; gestureId++; talkOn = false;
      if (!path) { yawTo = px === null ? 0 : yawTo; play("Idle", 0.6); }
    },
    stop() { talkOn = false; presenting = false; if (path) { const f = path; path = null; f.done(); } yawTo = 0; play("Idle", 0.5); },
  };
}

/* thin metal-framed glasses, built from the eye positions and attached to the head bone (the Rocketbox avatar has none) */
function glasses(head: THREE.Bone, eyeL: THREE.Object3D, eyeR: THREE.Object3D) {
  const L = eyeL.getWorldPosition(new THREE.Vector3()), R = eyeR.getWorldPosition(new THREE.Vector3());
  const across = R.clone().sub(L), ipd = across.length(); across.normalize();
  const fwd = new THREE.Vector3(0, 0, 1).sub(across.clone().multiplyScalar(across.z)).normalize();   // the face looks along +z
  const up = new THREE.Vector3().crossVectors(fwd, across).normalize().multiplyScalar(Math.sign(new THREE.Vector3().crossVectors(fwd, across).y) || 1);
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: 0x1d1f24, metalness: 0.85, roughness: 0.3 });
  const lensM = new THREE.MeshPhysicalMaterial({ color: 0xa9c4d6, metalness: 0, roughness: 0.12, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide });
  const w = ipd * 0.8, h = ipd * 0.5, r = h * 0.42, tube = ipd * 0.03, out = ipd * 0.42;
  const pt = (c: THREE.Vector3, x: number, y: number, z = 0) => c.clone().add(across.clone().multiplyScalar(x)).add(up.clone().multiplyScalar(y)).add(fwd.clone().multiplyScalar(z));
  for (const [E, s] of [[L, -1], [R, 1]] as const) {
    const c = pt(E, 0, -h * 0.1, out);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      // a soft rounded rectangle, a little narrower at the bottom inner corner
      const x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.55) * w / 2, y = Math.sign(sa) * Math.pow(Math.abs(sa), 0.7) * h / 2 * (sa < 0 ? 0.92 : 1);
      pts.push(pt(c, x, y, -Math.abs(x) * 0.18));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 64, tube, 6, true), frame));
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pts.map((p) => { const d = p.clone().sub(c); return new THREE.Vector2(d.dot(across), d.dot(up)); }))), lensM);
    const m = new THREE.Matrix4().makeBasis(across, up, fwd).setPosition(c); lens.applyMatrix4(m); g.add(lens);
    // the temple: from the outer edge back over the ear
    const o0 = pt(c, s * w / 2, h * 0.22, -w * 0.09), o1 = pt(c, s * (w / 2 + ipd * 0.12), h * 0.3, -ipd * 0.9), o2 = pt(c, s * (w / 2 + ipd * 0.14), -h * 0.1, -ipd * 1.55);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([o0, o1, o2]), 16, tube * 0.8, 5), frame));
    void r;
  }
  // the bridge
  const b0 = pt(L, w / 2 - ipd * 0.02, h * 0.12, out), b1 = pt(L.clone().lerp(R, 0.5), 0, h * 0.2, out + ipd * 0.04), b2 = pt(R, -w / 2 + ipd * 0.02, h * 0.12, out);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([b0, b1, b2]), 12, tube * 0.85, 5), frame));
  g.traverse((x) => { x.castShadow = false; });
  head.attach(g);
}
