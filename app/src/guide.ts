// «المرشد الخليجي / The GCC Guide»: a large, standing Gulf man beside the map (desktop: about two thirds of the scene's height; phone: a
// smaller figure in the bottom corner). The body and its Idle/Walk animations are Quaternius' CC0 «Animated Men» character
// (ASSETS-LICENSES.md). The Gulf dress is built here, at run time, on that body's own skeleton:
//   - a white kandura: the suit is recoloured as white cloth, with a long robe skinned to the hips and legs so it sways when he
//     walks, and a subtle placket and collar;
//   - a white ghutra draped over the head and shoulders, and a black agal;
//   - a short dark beard and a Gulf skin tone, painted on the face;
//   - grey shoes.
// He has his own scene and camera, rendered over the map after its bloom in the same WebGL context (MapApi.addOverlay), with
// PBR lighting and soft shadows on a floor of his own. He walks along the map side to stand beside the selected country, turns to
// face the visitor, folds his hands while idle, points at the country and turns his head to it.
// Photoreal later: swap public/models/guide.glb for a rigged model with the same clip names (Idle, Walk) and set
// GUIDE_DRESS = false, or replace this overlay with a video loop (README «The guide: how to swap in a photoreal version»).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import type { MapApi, Rect } from "./map3d";

export interface GuideApi {
  walkBeside(r: Rect | null): Promise<void>;   // walk to stand beside a screen rectangle (the selected country); null = home
  gesture(): Promise<void>;                     // point at the map side and look there
  talking(on: boolean): void;
  head(): { x: number; y: number };             // canvas px, just above the head
  rect(): Rect;                                 // canvas px of the figure
  isWalking(): boolean;
  stop(): void;
}

export const GUIDE_MODEL = "models/guide.glb";
const GUIDE_DRESS = true;          // false for a model that already wears its own clothes
const HEIGHT = 1.8;                // metres: the scene is in real units
const FOV = 20;
const SPEED = 1.1, MAX_WALK = 3.4; // m/s at the clip's natural pace; a long walk is sped up to last at most MAX_WALK s

const C = {
  cloth: new THREE.Color("#f2f0ea"), ghutra: new THREE.Color("#fbfaf6"), agal: new THREE.Color("#121212"),
  skin: new THREE.Color("#b27f5c"), beard: new THREE.Color("#2a211c"), hair: new THREE.Color("#1d1714"), shoe: new THREE.Color("#7c8088"), eye: new THREE.Color("#1a1310"),
};

export async function createGuide(map: MapApi, o: { reducedMotion: boolean; phone: () => boolean }): Promise<GuideApi> {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(new URL(GUIDE_MODEL, document.baseURI).href);
  const model = gltf.scene;
  const meshes: Record<string, THREE.SkinnedMesh> = {};
  model.traverse((x) => { const m = x as THREE.SkinnedMesh; if (m.isSkinnedMesh) { meshes[(m.material as THREE.Material).name] = m; m.frustumCulled = false; m.castShadow = true; } });

  const mixer = new THREE.AnimationMixer(model);
  const clip = (n: string) => gltf.animations.find((a) => a.name === n) || gltf.animations[0];
  const idle = mixer.clipAction(clip("Idle")), walk = mixer.clipAction(clip("Walk"));
  idle.play(); walk.play(); walk.setEffectiveWeight(0); idle.setEffectiveWeight(1);
  mixer.update(0);

  // size: HEIGHT metres, feet on the root's origin (measured on the posed, skinned body before the dress is added)
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const s = HEIGHT / Math.max(0.001, box.max.y - box.min.y);
  model.scale.setScalar(s);
  model.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  const root = new THREE.Group(); root.add(model);

  const first = Object.values(meshes)[0];
  const skel = first.skeleton;
  const bone = (n: string) => skel.bones.find((b) => b.name === n)!;
  if (GUIDE_DRESS && meshes.Skin && meshes.Shirt) dress(meshes, skel);

  /* ---------- the guide's own stage: camera, PBR light, soft shadow on a floor ---------- */
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(map.renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.32;
  const cam = new THREE.PerspectiveCamera(FOV, 1, 0.5, 60);
  scene.add(new THREE.HemisphereLight(0xc4d6ff, 0x1b150d, 0.55));
  const key = new THREE.DirectionalLight(0xfff0da, 2.7);
  key.castShadow = true; key.shadow.mapSize.setScalar(o.phone() ? 512 : 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  Object.assign(key.shadow.camera, { left: -1.4, right: 1.4, top: 2.4, bottom: -0.4, near: 0.5, far: 14 });
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x7fc2ff, 2.4); scene.add(rim, rim.target);
  const bounce = new THREE.PointLight(0xffc870, 1.1, 4.5, 2); scene.add(bounce);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), new THREE.ShadowMaterial({ opacity: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; root.add(floor);
  const glowC = document.createElement("canvas"); glowC.width = glowC.height = 128;
  { const g = glowC.getContext("2d")!; const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, "rgba(255,210,130,.55)"); gr.addColorStop(0.45, "rgba(255,190,100,.16)"); gr.addColorStop(1, "rgba(255,190,100,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }
  const stage = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.75), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(glowC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  stage.rotation.x = -Math.PI / 2; stage.position.y = 0.002; root.add(stage);
  scene.add(root);
  map.addOverlay(scene, cam);

  /* ---------- layout: the camera frames the figure at a fixed screen height; x maps to canvas pixels ---------- */
  let W = 1, H = 1, vh = 1, figW = 1;
  const rtl = () => document.documentElement.dir === "rtl";
  function layout() {
    const sz = map.size(); W = sz.w || 1; H = sz.h || 1;
    const phone = o.phone(), frac = phone ? 0.42 : 0.66, feet = 1 - (phone ? 8 : 16) / H;
    vh = HEIGHT / frac;
    const D = vh / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    const cy = (feet - 0.5) * vh;
    cam.aspect = W / H; cam.position.set(0, cy, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix();
    figW = (0.36 * HEIGHT / vh) * H;   // px: shoulders and the ghutra's drape
  }
  const pxToX = (px: number) => (px / W - 0.5) * vh * (W / H);
  const xToPx = (x: number) => (x / (vh * (W / H)) + 0.5) * W;
  const homePx = () => { const m = (o.phone() ? 6 : 34) + figW / 2; return rtl() ? W - m : m; };
  layout();
  root.position.x = pxToX(homePx());

  /* ---------- motion state ---------- */
  let path: { to: number; done: () => void; speed: number } | null = null;
  let yaw = 0, walkW = 0, fold = 1, point = 0, pointTo = 0, talk = 0, talkOn = false, homeLock = true, time = 0;
  let side = 1;   // the arm that points: +1 = his left (+x, the visitor's right)
  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion();

  // aim a bone so that the direction to its child points along dir (world), blended by w
  function aim(b: THREE.Bone, child: THREE.Object3D, dir: THREE.Vector3, w: number) {
    b.getWorldPosition(tmpA); child.getWorldPosition(tmpB);
    const cur = tmpB.sub(tmpA).normalize();
    qA.setFromUnitVectors(cur, dir.clone().normalize());
    b.getWorldQuaternion(qB); b.parent!.getWorldQuaternion(qC);
    const target = qC.invert().multiply(qA.multiply(qB));
    b.quaternion.slerp(target, w);
    b.updateMatrixWorld(true);
  }
  // two-bone arm: the hand to a world point, the elbow towards a pole
  function arm(sideK: "L" | "R", hand: THREE.Vector3, pole: THREE.Vector3, w: number) {
    if (w <= 0.001) return;
    const up = bone("UpperArm" + sideK), lo = bone("LowerArm" + sideK), palm = bone("Palm" + sideK);
    const S = up.getWorldPosition(new THREE.Vector3()), E0 = lo.getWorldPosition(new THREE.Vector3()), P0 = palm.getWorldPosition(new THREE.Vector3());
    const a = S.distanceTo(E0), b = E0.distanceTo(P0);
    const d = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 1e-4, S.distanceTo(hand)));
    const u = hand.clone().sub(S).normalize();
    const x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x));
    const p = pole.clone().sub(u.clone().multiplyScalar(pole.dot(u))).normalize();
    const E = S.clone().add(u.clone().multiplyScalar(x)).add(p.multiplyScalar(h));
    aim(up, lo, E.clone().sub(S), w);
    const Hn = S.clone().add(u.multiplyScalar(d));
    aim(lo, palm, Hn.sub(lo.getWorldPosition(new THREE.Vector3())), w);
  }
  // a point / direction given in the body's bind space (x = his left, -y = front, z = up) → world
  const bindInv = new THREE.Matrix4().copy(first.bindMatrix).invert();
  const fromBind = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(bindInv).applyMatrix4(first.matrixWorld);
  const dirBind = (x: number, y: number, z: number) => fromBind(x, y, z).sub(fromBind(0, 0, 0)).normalize();

  map.addTick((dt) => {
    time += dt;
    layout();
    // walking along the map side
    let targetYaw = 0;
    if (path) {
      const dx = path.to - root.position.x, step = path.speed * dt;
      if (Math.abs(dx) <= step) { root.position.x = path.to; const f = path; path = null; f.done(); }
      else { root.position.x += Math.sign(dx) * step; targetYaw = Math.sign(dx) * Math.PI / 2; }
    } else if (homeLock) root.position.x = pxToX(homePx());
    yaw += (targetYaw - yaw) * Math.min(1, dt * (path ? 9 : 4));
    root.rotation.y = yaw;
    walkW += ((path ? 1 : 0) - walkW) * Math.min(1, dt * 6);
    walk.setEffectiveWeight(walkW); idle.setEffectiveWeight(1 - walkW);
    walk.timeScale = path ? Math.min(2, path.speed / SPEED) : 1;
    mixer.update(dt);

    // idle: hands folded in front; pointing: the arm on the map side reaches towards it, the head turns there
    fold += ((path ? 0 : 1) - fold) * Math.min(1, dt * 3);
    point += (pointTo - point) * Math.min(1, dt * (pointTo ? 4 : 3));
    talk += ((talkOn ? 1 : 0) - talk) * Math.min(1, dt * 3);
    root.updateMatrixWorld(true);
    const wArm = fold * (1 - walkW);
    if (wArm > 0.01) {
      for (const k of ["L", "R"] as const) {
        const sg = k === "L" ? 1 : -1;
        const handFold = fromBind(sg * 0.025, -0.175, k === "L" ? 0.07 : 0.045);
        const poleFold = dirBind(sg * 0.85, 0.45, -0.3);
        let hand = handFold, pole = poleFold, w = wArm;
        if (point > 0.01 && sg === side) {
          const sh = bone("UpperArm" + k).getWorldPosition(new THREE.Vector3());
          const reach = fromBind(0.18 * sg, 0, 0.54).distanceTo(fromBind(0.785 * sg, 0, 0.54)) * 0.96;
          const handPoint = sh.clone().add(dirBind(sg * 0.78, -0.52, 0.16).multiplyScalar(reach));
          hand = handFold.clone().lerp(handPoint, point); pole = poleFold.clone().lerp(dirBind(0, 0.25, -1), point).normalize();
          w = Math.max(w, point);
        }
        arm(k, hand, pole, w);
      }
    }
    // head: towards the map while pointing, a small nod while talking
    const head = bone("Head");
    const turn = side * 0.42 * point, nod = talk * Math.sin(time * 5.3) * 0.035 + talk * 0.03;
    if (Math.abs(turn) + Math.abs(nod) > 0.001) {
      head.getWorldQuaternion(qB); head.parent!.getWorldQuaternion(qC);
      qA.setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn);
      const pitch = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw + turn), nod);
      head.quaternion.copy(qC.invert().multiply(pitch.multiply(qA.multiply(qB))));
    }
    // lights follow him
    const gx = root.position.x;
    key.position.set(gx - 2.2, 4.2, 4.6); key.target.position.set(gx, 0.9, 0);
    rim.position.set(gx + (rtl() ? -2.6 : 2.6), 2.8, -3.2); rim.target.position.set(gx, 1.2, 0);
    bounce.position.set(gx, 0.25, 1.1);
    // labels under the figure are hidden
    map.setOccluder(rectNow());
  });

  function rectNow(): Rect {
    const cx = xToPx(root.position.x), feetY = H * (1 - (o.phone() ? 8 : 16) / H), headY = feetY - (o.phone() ? 0.42 : 0.66) * H * 1.02;
    return { x0: cx - figW / 2, x1: cx + figW / 2, y0: headY, y1: feetY };
  }

  return {
    walkBeside(r) {
      const phone = o.phone(), gap = 18;
      let px = homePx();
      if (r && !phone) {
        // stand on the start side of the country (between it and his home), never over it, never past his home
        px = rtl() ? Math.min(homePx(), Math.max(r.x1 + gap + figW / 2, figW / 2)) : Math.max(homePx(), Math.min(r.x0 - gap - figW / 2, W - figW / 2));
      } else if (r && phone) {
        // phone: a bottom corner; the other corner when the selected country lies behind the first one
        const over = (p: number) => r.x1 > p - figW / 2 && r.x0 < p + figW / 2 && r.y1 > H * 0.56;
        if (over(px) && !over(W - px)) px = W - px;
      }
      side = rtl() ? -1 : 1;
      const to = pxToX(px), dist = Math.abs(to - root.position.x);
      homeLock = !r || (phone && px === homePx());
      if (path) { path.done(); path = null; }
      if (o.reducedMotion || dist < 0.02) { root.position.x = to; return Promise.resolve(); }
      return new Promise((resolve) => { path = { to, done: resolve, speed: Math.max(SPEED, dist / MAX_WALK) }; });
    },
    gesture() {
      side = rtl() ? -1 : 1;
      pointTo = 1;
      return new Promise((resolve) => { setTimeout(resolve, o.reducedMotion ? 300 : 1100); setTimeout(() => { pointTo = 0; }, 2600); });
    },
    talking(on) { talkOn = on; },
    head() {
      const h = bone("Head").getWorldPosition(new THREE.Vector3()); h.y += 0.2;
      h.project(cam);
      return { x: (h.x * 0.5 + 0.5) * W, y: (-h.y * 0.5 + 0.5) * H };
    },
    rect: rectNow,
    isWalking() { return !!path; },
    stop() { pointTo = 0; talkOn = false; if (path) { const f = path; path = null; f.done(); } },
  };
}

/* ======================================================================================================================
   The Gulf dress, built on the body's skeleton in its bind space (x = his left, -y = front, z = up; soles at z ≈ -0.94,
   crown at z ≈ 0.94). Each new part is a SkinnedMesh bound with the body's own bind matrix, so it follows the animation.
   ====================================================================================================================== */
function dress(M: Record<string, THREE.SkinnedMesh>, skel: THREE.Skeleton) {
  const body = M.Skin, bindInv = new THREE.Matrix4().copy(body.bindMatrix).invert(), nrmM = new THREE.Matrix3().getNormalMatrix(bindInv);
  const bi = (n: string) => Math.max(0, skel.bones.findIndex((b) => b.name === n));
  const cloth = (c: THREE.Color, sheen = 0.55) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.86, metalness: 0, sheen, sheenRoughness: 0.75, sheenColor: new THREE.Color("#ffffff") });

  // 1. the suit becomes a white garment; the tie goes; skin tone, beard, dark hair, grey shoes as vertex colours
  for (const n of ["Shirt", "Pants", "Details"]) if (M[n]) M[n].material = cloth(C.cloth);
  if (M.TieTexture) M.TieTexture.visible = false;
  if (M.Hair) M.Hair.material = new THREE.MeshStandardMaterial({ color: C.hair, roughness: 0.9 });
  const paint = (m: THREE.SkinnedMesh, f: (v: THREE.Vector3) => THREE.Color, mat: THREE.MeshStandardMaterial) => {
    const p = m.geometry.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.bindMatrix); const c = f(v); col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    m.geometry.setAttribute("color", new THREE.BufferAttribute(col, 3)); mat.vertexColors = true; m.material = mat;
  };
  const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  paint(body, (v) => {
    if (v.z < 0.6 || Math.abs(v.x) > 0.115 || v.y > 0.03) return C.skin;
    // a short full beard on the jaw and chin, a moustache above the lip, sideburns up to the ghutra
    const jaw = sm(0.758, 0.735, v.z) * sm(0.645, 0.675, v.z) * sm(0.03, -0.01, v.y);
    const tash = sm(0.718, 0.726, v.z) * sm(0.745, 0.737, v.z) * sm(0.045, 0.028, Math.abs(v.x)) * sm(-0.06, -0.08, v.y);
    const side = sm(0.08, 0.095, Math.abs(v.x)) * sm(0.81, 0.79, v.z) * sm(0.7, 0.72, v.z);
    const lips = sm(0.735, 0.72, v.z) * sm(0.705, 0.715, v.z) * sm(0.028, 0.018, Math.abs(v.x)) * sm(-0.07, -0.085, v.y);
    const k = Math.min(1, Math.max(jaw, tash, side)) * (1 - 0.85 * lips);
    return C.skin.clone().lerp(C.beard, k * 0.92);
  }, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.62 }));
  if (M.Eyes) paint(M.Eyes, (v) => (v.z < -0.6 ? C.shoe : C.eye), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45, metalness: 0.05 }));

  // helpers: grid surfaces given in bind space → skinned geometry in the body's mesh space
  type W4 = [number, number, number, number];
  function make(pos: number[], uv: number[], idx: number[], skin: (x: number, y: number, z: number) => [number[], number[]], mat: THREE.Material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    g.computeVertexNormals();
    const si: number[] = [], sw: number[] = [];
    for (let i = 0; i < pos.length; i += 3) { const [a, b] = skin(pos[i], pos[i + 1], pos[i + 2]); si.push(...a); sw.push(...b); }
    g.applyMatrix4(bindInv);
    const n = g.attributes.normal; const nv = new THREE.Vector3();
    for (let i = 0; i < n.count; i++) { nv.fromBufferAttribute(n, i).applyMatrix3(nrmM).normalize(); n.setXYZ(i, nv.x, nv.y, nv.z); }
    g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
    const m = new THREE.SkinnedMesh(g, mat); m.frustumCulled = false; m.castShadow = true;
    body.parent!.add(m); m.bind(skel, body.bindMatrix);
    return m;
  }
  const weights = (list: Array<[string, number]>): [number[], number[]] => {
    const l = list.filter(([, w]) => w > 1e-4).sort((a, b) => b[1] - a[1]).slice(0, 4);
    const sum = l.reduce((s, [, w]) => s + w, 0) || 1;
    const ids = l.map(([n]) => bi(n)), ws = l.map(([, w]) => w / sum);
    while (ids.length < 4) { ids.push(0); ws.push(0); }
    return [ids, ws];
  };
  const lerpProfile = (P: number[][], z: number) => {       // rows [z, rx, ryFront, ryBack, cy], z descending
    if (z >= P[0][0]) return P[0].slice(1);
    for (let i = 1; i < P.length; i++) if (z >= P[i][0]) { const a = P[i - 1], b = P[i], k = (z - a[0]) / (b[0] - a[0]), e = k * k * (3 - 2 * k); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * e); }
    return P[P.length - 1].slice(1);
  };
  const ring = (r: number[], th: number): [number, number] => { const c = Math.cos(th); return [r[0] * Math.sin(th), r[3] - (c > 0 ? r[1] : r[2]) * c]; };

  // cloth folds: a small normal map of soft vertical folds (procedural)
  const fc = document.createElement("canvas"); fc.width = 256; fc.height = 8;
  {
    const g = fc.getContext("2d")!, img = g.createImageData(256, 8), ph = [Math.random() * 6, Math.random() * 6, Math.random() * 6];
    for (let x = 0; x < 256; x++) {
      const u = (x / 256) * Math.PI * 2;
      const d = 0.55 * Math.cos(u * 3 + ph[0]) * 3 + 0.35 * Math.cos(u * 7 + ph[1]) * 7 + 0.18 * Math.cos(u * 13 + ph[2]) * 13;
      const nx = -d * 0.045, l = Math.hypot(nx, 1);
      for (let y = 0; y < 8; y++) { const o = (y * 256 + x) * 4; img.data[o] = ((nx / l) * 0.5 + 0.5) * 255; img.data[o + 1] = 128; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255; }
    }
    g.putImageData(img, 0, 0);
  }
  const folds = new THREE.CanvasTexture(fc); folds.wrapS = folds.wrapT = THREE.RepeatWrapping; folds.colorSpace = THREE.NoColorSpace;

  // 2. the robe: waist to ankles, elliptic, weighted to the hips and both legs (the centre front follows both: it sways)
  const ROBE = [[0.34, 0.128, 0.078, 0.11, 0.022], [0.16, 0.152, 0.098, 0.15, 0.03], [0.05, 0.198, 0.122, 0.2, 0.04], [-0.06, 0.208, 0.128, 0.19, 0.03],
    [-0.28, 0.214, 0.13, 0.168, 0.0], [-0.56, 0.226, 0.138, 0.16, -0.004], [-0.86, 0.24, 0.15, 0.17, -0.01]];
  {
    const NT = 56, NZ = 34, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let i = 0; i <= NZ; i++) {
      const z = 0.34 + (-0.86 - 0.34) * (i / NZ), r = lerpProfile(ROBE, z);
      for (let j = 0; j <= NT; j++) { const th = (j / NT) * Math.PI * 2, [x, y] = ring(r, th); pos.push(x, y, z); uv.push((j / NT) * 3, i / NZ); }
    }
    for (let i = 0; i < NZ; i++) for (let j = 0; j < NT; j++) { const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const mat = cloth(C.cloth); mat.normalMap = folds; mat.normalScale.set(0.9, 0.9);
    make(pos, uv, idx, (x, _y, z) => {
      const leg = sm(0.02, -0.4, z), low = 0.4 * sm(-0.42, -0.86, z), sL = sm(-0.6, 0.6, x / 0.22);
      const up = z > 0.16 ? "Torso" : "Hips";
      return weights([[up, 1 - leg], ["UpperLegL", leg * sL * (1 - low)], ["UpperLegR", leg * (1 - sL) * (1 - low)], [sL > 0.5 ? "LowerLegL" : "LowerLegR", leg * low]]);
    }, mat);
  }

  // 3. placket and collar on the chest (Torso), a band of buttons; a stand-up collar around the neck (Neck)
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const quad = (x0: number, x1: number, z0: number, z1: number, y: number) => { const b = pos.length / 3; pos.push(x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1); uv.push(0, 0, 1, 0, 0, 1, 1, 1); idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); };
    quad(-0.014, 0.014, 0.33, 0.612, -0.081);
    const m = make(pos, uv, idx, () => weights([["Torso", 1]]), new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#e6e2d8"), roughness: 0.8, sheen: 0.4, sheenColor: new THREE.Color("#ffffff"), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
    m.castShadow = false;
    const btn = new THREE.SphereGeometry(1, 10, 8); const bp: number[] = [], bu: number[] = [], bx: number[] = [];
    [0.58, 0.52, 0.46, 0.40].forEach((z) => { const off = bp.length / 3; const p = btn.attributes.position; for (let i = 0; i < p.count; i++) { bp.push(p.getX(i) * 0.0055, -0.083 + p.getY(i) * 0.003, z + p.getZ(i) * 0.0055); bu.push(0, 0); } const ix = btn.index!; for (let i = 0; i < ix.count; i++) bx.push(off + ix.getX(i)); });
    make(bp, bu, bx, () => weights([["Torso", 1]]), new THREE.MeshPhysicalMaterial({ color: new THREE.Color("#f7f4ec"), roughness: 0.3, clearcoat: 0.6 }));
    const cp: number[] = [], cu: number[] = [], cx: number[] = [], NT = 40;
    for (let i = 0; i <= 1; i++) { const z = i ? 0.668 : 0.612, rr = i ? 0.06 : 0.07; for (let j = 0; j <= NT; j++) { const th = (j / NT) * Math.PI * 2; cp.push(rr * 1.02 * Math.sin(th), 0.052 - rr * Math.cos(th), z); cu.push(j / NT, i); } }
    for (let j = 0; j < NT; j++) { const a = j, b = j + NT + 1; cx.push(a, b, a + 1, a + 1, b, b + 1); }
    const cm = cloth(C.cloth, 0.4); cm.side = THREE.DoubleSide;
    make(cp, cu, cx, (_x, _y, z) => weights([["Torso", z < 0.64 ? 1 : 0.4], ["Neck", z < 0.64 ? 0 : 0.6]]), cm);
  }

  // 4. the ghutra: a cap over the head, then a drape over the shoulders and the upper back; the face stays open
  {
    const R = 0.138, CZ = 0.815, CY = 0.02, FORE = 0.852, OPEN = THREE.MathUtils.degToRad(52);
    const DRAPE = [[CZ, R, R, R, CY], [0.74, 0.145, 0.128, 0.15, 0.028], [0.66, 0.2, 0.118, 0.168, 0.034], [0.585, 0.29, 0.118, 0.182, 0.036], [0.5, 0.305, 0.112, 0.184, 0.036], [0.36, 0.285, 0.108, 0.175, 0.034]];
    const rows: number[][] = [];
    for (let i = 1; i <= 14; i++) { const ph = (i / 14) * (Math.PI / 2); rows.push([CZ + R * Math.cos(ph), R * Math.sin(ph), R * Math.sin(ph), R * Math.sin(ph), CY]); }
    for (let i = 1; i <= 20; i++) { const z = CZ + (0.36 - CZ) * (i / 20); rows.push([z, ...lerpProfile(DRAPE, z)]); }
    const NT = 64, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    rows.forEach((r, i) => { for (let j = 0; j <= NT; j++) { const th = -Math.PI + (j / NT) * Math.PI * 2; const [x, y] = ring([r[1], r[2], r[3], r[4]], th); const sag = r[0] < 0.6 ? 0.012 * Math.sin(th * 9) : 0; pos.push(x * (1 + sag), y, r[0] - Math.max(0, Math.cos(th)) * 0.0 + (r[0] < 0.6 ? -0.025 * Math.max(0, Math.cos(th)) : 0)); uv.push((j / NT) * 4, i / rows.length); } });
    for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < NT; j++) {
      const th = -Math.PI + ((j + 0.5) / NT) * Math.PI * 2, zLow = rows[i + 1][0];
      if (Math.abs(th) < OPEN && zLow < FORE) continue;   // the face opening, down the front between the two ends
      const a = i * (NT + 1) + j, b = a + NT + 1; idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const mat = cloth(C.ghutra, 0.65); mat.side = THREE.DoubleSide; mat.normalMap = folds; mat.normalScale.set(0.55, 0.55);
    make(pos, uv, idx, (_x, _y, z) => { const k = sm(0.74, 0.6, z); return weights([["Head", 1 - k], ["Torso", k]]); }, mat);
  }

  // 5. the agal: two black cords around the crown, a little higher at the back
  {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (const z0 of [0.878, 0.898]) {
      const tg = new THREE.TorusGeometry(1, 0.075, 8, 56); const p = tg.attributes.position, off = pos.length / 3;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i) * 0.118, y0 = p.getY(i) * 0.126 + 0.024, zz = p.getZ(i) * 0.118; const a = 0.1; pos.push(x, y0 * Math.cos(a) - 0, z0 + zz + (y0 - 0.024) * Math.sin(a)); uv.push(0, 0); }
      const ix = tg.index!; for (let i = 0; i < ix.count; i++) idx.push(off + ix.getX(i));
    }
    make(pos, uv, idx, () => weights([["Head", 1]]), new THREE.MeshStandardMaterial({ color: C.agal, roughness: 0.55, metalness: 0.1 }));
  }
  void (0 as unknown as W4);
}
