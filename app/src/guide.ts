// The animated human guide (Quaternius «Animated Men» suit character, CC0; see ASSETS-LICENSES.md). Loaded lazily after the map:
// it walks over the map to the selected country (Walk clip), blends to Idle, turns to face the camera, and carries the speech
// bubble above its head.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { MapApi } from "./map3d";
import { project } from "./countries";

export interface GuideApi {
  walkTo(lon: number, lat: number): Promise<void>;
  head(): THREE.Vector3;
  isWalking(): boolean;
  stop(): void;
}

const HEIGHT = 0.8;      // map units at scale 1; the figure is rescaled with the camera distance so it keeps about the same
                         // size on screen, from the whole Gulf down to Bahrain (SIZE_K = camera distance at scale 1)
const SIZE_K = 11.5, SIZE_MIN = 0.26, SIZE_MAX = 2.4;
const SPEED = 1.5, MAX_WALK = 4.5;   // map units per second at scale 1; a long walk is sped up to last at most MAX_WALK seconds

export async function createGuide(map: MapApi, start: [number, number], reducedMotion: boolean): Promise<GuideApi> {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const gltf = await loader.loadAsync(new URL("models/guide.glb", document.baseURI).href);
  const model = gltf.scene;
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; }
  });
  const mixer = new THREE.AnimationMixer(model);
  const clip = (n: string) => gltf.animations.find((a) => a.name === n) || gltf.animations[0];
  const idle = mixer.clipAction(clip("Idle")), walk = mixer.clipAction(clip("Walk"));
  idle.play(); walk.play(); walk.setEffectiveWeight(0); idle.setEffectiveWeight(1);
  mixer.update(0);

  // scale to HEIGHT, feet on the group's origin (measured on the posed, skinned mesh)
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model, true);
  const s = HEIGHT / Math.max(0.001, box.max.y - box.min.y);
  model.scale.setScalar(s);
  model.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
  const root = new THREE.Group(); root.add(model);

  // a soft contact shadow under the feet and a faint gold ring
  const sh = document.createElement("canvas"); sh.width = sh.height = 64;
  const g = sh.getContext("2d")!; const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, "rgba(0,0,0,.65)"); grd.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(HEIGHT * 0.7, HEIGHT * 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sh), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; root.add(shadow);
  const ring = new THREE.Mesh(new THREE.RingGeometry(HEIGHT * 0.33, HEIGHT * 0.37, 48), new THREE.MeshBasicMaterial({ color: 0xd9b45f, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006; root.add(ring);
  // a little light of its own so the suit reads on the dark map
  const fill = new THREE.PointLight(0xfff2dc, 1.4, HEIGHT * 4, 2); fill.position.set(0, HEIGHT * 1.4, HEIGHT * 0.9); root.add(fill);
  map.scene.add(root);

  const p = new THREE.Vector3(...xz(start));
  p.y = map.surfaceY(p.x, p.z); root.position.copy(p);
  let path: { from: THREE.Vector3; to: THREE.Vector3; len: number; d: number; done: () => void } | null = null;
  let walkW = 0, yaw = 0, size = 1;
  const camDir = new THREE.Vector3();

  function xz([lon, lat]: [number, number]): [number, number, number] { const [x, z] = project(lon, lat); return [x, 0, z]; }
  const angleTo = (a: number, b: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };

  map.addTick((dt, time) => {
    let targetYaw = yaw;
    if (path) {
      path.d = Math.min(path.len, path.d + Math.max(SPEED * size, path.len / MAX_WALK) * dt);
      const k = path.len ? path.d / path.len : 1;
      root.position.x = path.from.x + (path.to.x - path.from.x) * k;
      root.position.z = path.from.z + (path.to.z - path.from.z) * k;
      const dir = new THREE.Vector3().subVectors(path.to, path.from);
      targetYaw = Math.atan2(dir.x, dir.z);
      if (path.d >= path.len) { const f = path; path = null; f.done(); }
    } else {
      // idle: turn to face the camera
      camDir.subVectors(map.camera.position, root.position);
      targetYaw = Math.atan2(camDir.x, camDir.z);
    }
    size = Math.min(SIZE_MAX, Math.max(SIZE_MIN, map.camera.position.distanceTo(root.position) / SIZE_K));
    root.scale.setScalar(size); fill.distance = HEIGHT * 4 * size;
    const gy = map.surfaceY(root.position.x, root.position.z);
    root.position.y += (gy - root.position.y) * Math.min(1, dt * 12);
    yaw += angleTo(yaw, targetYaw) * Math.min(1, dt * (path ? 10 : 3.5));
    root.rotation.y = yaw;
    walkW += ((path ? 1 : 0) - walkW) * Math.min(1, dt * 5);   // the Walk ↔ Idle blend
    walk.setEffectiveWeight(walkW); idle.setEffectiveWeight(1 - walkW);
    walk.timeScale = path ? Math.min(2.2, Math.max(1, path.len / MAX_WALK / (SPEED * size))) : 1;   // stride follows the pace
    mixer.update(dt);
    ring.scale.setScalar(1 + Math.sin(time * 2.2) * 0.06);
  });

  return {
    walkTo(lon, lat) {
      const to = new THREE.Vector3(...xz([lon, lat])); to.y = root.position.y;
      if (path) { path.done(); path = null; }
      if (reducedMotion) { root.position.set(to.x, map.surfaceY(to.x, to.z), to.z); return Promise.resolve(); }
      const from = root.position.clone();
      const len = Math.hypot(to.x - from.x, to.z - from.z);
      if (len < 0.05) return Promise.resolve();
      return new Promise((resolve) => { path = { from, to, len, d: 0, done: resolve }; });
    },
    head() { return new THREE.Vector3(root.position.x, root.position.y + HEIGHT * 1.08 * size, root.position.z); },
    isWalking() { return !!path; },
    stop() { if (path) { const f = path; path = null; f.done(); } },
  };
}
