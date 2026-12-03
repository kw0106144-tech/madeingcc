// The 3D map, styled as a cinematic night view on a holographic map table. The six GCC countries are slightly extruded with a
// bevel (Natural Earth admin-0 boundaries); the neighbours are dim context. The textures, loaded after the first frame, are:
// real relief (a normal map and a silver tone from NOAA ETOPO1) and NASA Black Marble city lights as a gold emissive map. On
// top sit gold glowing coasts and borders, the industrial zones of each national platform as pins (real coordinates), and the
// six capitals linked into one network. Bloom on desktop only; HTML labels in the visitor's language; hover/click picking; orbit
// controls with limits; smooth camera flights. An overlay scene (the guide) is rendered after the bloom, in the same WebGL context.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { COUNTRIES, byIso3, project, type Code } from "./countries";
import { t, getLang } from "./i18n";

export type Eco = "made" | "tenders";
interface GeoFeature { properties: { id: string; name_en: string; name_ar: string; role: "gcc" | "context" }; geometry: { coordinates: number[][][][] } }
export interface Geo { frame: [number, number, number, number]; features: GeoFeature[] }
export interface Pin { lat: number; lon: number }
export interface Rect { x0: number; y0: number; x1: number; y1: number }
export interface Insets { start: number; end: number; bottom: number; top: number }

export interface MapApi {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
  select(c: Code | null): void;
  setEco(e: Eco): void;
  flyTo(c: Code | null, opts?: { duration?: number }): Promise<void>;
  toScreen(v: THREE.Vector3): { x: number; y: number; visible: boolean };
  countryRect(c: Code): Rect | null;
  onPick(f: (c: Code) => void): void;
  addTick(f: (dt: number, time: number) => void): void;
  addOverlay(scene: THREE.Scene, camera: THREE.Camera): void;
  setOccluder(r: Rect | null): void;
  setInsets(px: Insets): void;
  setPins(p: Partial<Record<Code, Pin[]>>): void;
  size(): { w: number; h: number };
  relabel(): void;
  dispose(): void;
}

const GCC_DEPTH = 0.2, CTX_DEPTH = 0.08, BEVEL = 0.03;
const TEX_FRAME = [31, 10, 64, 36];   // lon0, lat0, lon1, lat1 of the relief and night-light textures (scripts/make-terrain.py)
const CAPITALS: Record<Code, [number, number]> = { SA: [46.68, 24.71], AE: [54.37, 24.45], QA: [51.53, 25.29], KW: [47.98, 29.38], BH: [50.59, 26.23], OM: [58.41, 23.59] };
const COL = {
  top: new THREE.Color("#aeb8c9"), topHover: new THREE.Color("#d2dae6"), topSelMade: new THREE.Color("#f0cf86"), topSelTend: new THREE.Color("#9cc8ff"),
  side: new THREE.Color("#141c2b"), ctxTop: new THREE.Color("#4f5867"), ctxSide: new THREE.Color("#0a1120"), water: new THREE.Color("#030916"),
  gold: new THREE.Color("#d9b45f"), gold2: new THREE.Color("#ffe3a0"), blue: new THREE.Color("#6fb6ff"), blue2: new THREE.Color("#bfe2ff"),
  lights: new THREE.Color("#ffb54d"), lightsT: new THREE.Color("#bfe3ff"), cyan: new THREE.Color("#46e0ff"),
};

interface CountryObj { code: Code; mesh: THREE.Mesh; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; edges: Line2[]; edgeMat: LineMaterial; lift: number; liftTo: number; label: HTMLButtonElement; labelPos: THREE.Vector3; box: THREE.Box3 }

export function createMap3D(container: HTMLElement, labelsEl: HTMLElement, geo: Geo, opts: { reducedMotion: boolean; phone: boolean }): MapApi {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.phone ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;            // only the guide's key light casts shadows (onto its own floor)
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = -1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x040a18, 30, 74);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 200);
  camera.position.set(0.5, 24, 21);

  /* ---------- light: a low cool moonlight, a warm key from the west, a blue rim ---------- */
  scene.add(new THREE.HemisphereLight(0x9cb8e8, 0x03060f, 0.9));
  const key = new THREE.DirectionalLight(0xdfe8ff, 2.2); key.position.set(-14, 9, 6); scene.add(key);   // low sun angle: the relief reads
  const rim = new THREE.DirectionalLight(0x3f8cff, 1.1); rim.position.set(12, 6, -14); scene.add(rim);
  const glow = new THREE.PointLight(0xd9b45f, 0, 7, 1.6); scene.add(glow);

  /* ---------- the map table: the water inside the frame, a dark block under it, cyan glowing edges ---------- */
  const [fx0, fz0] = project(TEX_FRAME[0], TEX_FRAME[3]), [fx1, fz1] = project(TEX_FRAME[2], TEX_FRAME[1]);
  const FW = fx1 - fx0, FD = fz1 - fz0, FCX = (fx0 + fx1) / 2, FCZ = (fz0 + fz1) / 2;
  const water = new THREE.Mesh(new THREE.PlaneGeometry(FW, FD), new THREE.MeshStandardMaterial({ color: COL.water, roughness: 0.32, metalness: 0.6 }));
  water.rotation.x = -Math.PI / 2; water.position.set(FCX, -0.01, FCZ); scene.add(water);
  const block = new THREE.Mesh(new THREE.BoxGeometry(FW, 0.6, FD), new THREE.MeshStandardMaterial({ color: 0x050c1c, roughness: 0.7, metalness: 0.4 }));
  block.position.set(FCX, -0.32, FCZ); scene.add(block);
  const res = new THREE.Vector2(1, 1);
  const frameMat = new LineMaterial({ color: COL.cyan.clone().multiplyScalar(1.6).getHex(), linewidth: 1.6, transparent: true, opacity: 0.9, resolution: res });
  {
    const y0 = 0.0, y1 = -0.62, c = [[fx0, fz0], [fx1, fz0], [fx1, fz1], [fx0, fz1], [fx0, fz0]];
    const top: number[] = [], bot: number[] = [];
    c.forEach(([x, z]) => { top.push(x, y0, z); bot.push(x, y1, z); });
    for (const p of [top, bot]) { const g = new LineGeometry(); g.setPositions(p); scene.add(new Line2(g, frameMat)); }
    for (let i = 0; i < 4; i++) { const g = new LineGeometry(); g.setPositions([c[i][0], y0, c[i][1], c[i][0], y1, c[i][1]]); scene.add(new Line2(g, frameMat)); }
  }
  // the console under the terrain block: a dark octagonal table with lit edges (the reference's holographic map table)
  {
    const m = 1.3, c = 3.2, x0 = fx0 - m, x1 = fx1 + m, z0 = fz0 - m, z1 = fz1 + m;
    const oct = [[x0 + c, z0], [x1 - c, z0], [x1, z0 + c], [x1, z1 - c], [x1 - c, z1], [x0 + c, z1], [x0, z1 - c], [x0, z0 + c]];
    const sh = new THREE.Shape(); oct.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
    const TOP = -0.64, DEPTH = 1.5;
    const g = new THREE.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: true, bevelSize: 0.18, bevelThickness: 0.12, bevelSegments: 2 });
    g.rotateX(-Math.PI / 2); g.translate(0, TOP - DEPTH - 0.12, 0);
    const con = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x060b16, roughness: 0.38, metalness: 0.75 }));
    scene.add(con);
    const ring = (y: number, grow: number, mat: LineMaterial) => {
      const pts: number[] = []; [...oct, oct[0]].forEach(([x, z]) => { const dx = x - FCX, dz = z - FCZ, l = Math.hypot(dx, dz) || 1; pts.push(x + (dx / l) * grow, y, z + (dz / l) * grow); });
      const lg = new LineGeometry(); lg.setPositions(pts); scene.add(new Line2(lg, mat));
    };
    const rimMat = new LineMaterial({ color: COL.cyan.clone().multiplyScalar(2.2).getHex(), linewidth: 2.2, transparent: true, opacity: 0.95, resolution: res });
    const goldMat = new LineMaterial({ color: new THREE.Color(0xd9b45f).multiplyScalar(1.6).getHex(), linewidth: 1.4, transparent: true, opacity: 0.8, resolution: res });
    ring(TOP + 0.02, 0.22, rimMat); ring(TOP - 0.55, 0.3, goldMat); ring(TOP - DEPTH - 0.1, 0.25, rimMat);
  }
  const grid: number[] = [];
  for (let lo = 32.5; lo < 64; lo += 2.5) { const a = project(lo, TEX_FRAME[1]), b = project(lo, TEX_FRAME[3]); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  for (let la = 12.5; la < 36; la += 2.5) { const a = project(TEX_FRAME[0], la), b = project(TEX_FRAME[2], la); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(grid, 3));
  scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x2c8fc0, transparent: true, opacity: 0.14 })));

  /* ---------- countries ---------- */
  const countries: CountryObj[] = [];
  const pickables: THREE.Mesh[] = [];
  const ctxTop = new THREE.MeshStandardMaterial({ color: COL.ctxTop, roughness: 0.85, metalness: 0.1, emissive: COL.lights.clone(), emissiveIntensity: 0 });
  const ctxSide = new THREE.MeshStandardMaterial({ color: COL.ctxSide, roughness: 0.95 });
  const ctxEdge: number[] = [];
  const textured: THREE.MeshStandardMaterial[] = [ctxTop];

  // UVs of the textures' frame (equirectangular, north up), from the scene x/z of each vertex
  function frameUV(g: THREE.BufferGeometry) {
    const p = g.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) - fx0) / FW; uv[i * 2 + 1] = 1 - (p.getZ(i) - fz0) / FD; }
    g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  }
  function shapesOf(f: GeoFeature): THREE.Shape[] {
    const shapes: THREE.Shape[] = [];
    for (const poly of f.geometry.coordinates) {
      const toV = (p: number[]) => { const [x, z] = project(p[0], p[1]); return new THREE.Vector2(x, -z); };
      const outer = poly[0].map(toV); outer.pop();
      if (outer.length < 3) continue;
      const sh = new THREE.Shape(outer);
      for (let h = 1; h < poly.length; h++) { const hole = poly[h].map(toV); hole.pop(); if (hole.length >= 3) sh.holes.push(new THREE.Path(hole)); }
      shapes.push(sh);
    }
    return shapes;
  }
  for (const f of geo.features) {
    const gcc = f.properties.role === "gcc";
    const depth = gcc ? GCC_DEPTH : CTX_DEPTH;
    const g = new THREE.ExtrudeGeometry(shapesOf(f), { depth, bevelEnabled: gcc, bevelThickness: BEVEL, bevelSize: 0.01, bevelSegments: 2, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    frameUV(g);
    if (!gcc) {
      scene.add(new THREE.Mesh(g, [ctxTop, ctxSide]));
      for (const poly of f.geometry.coordinates) for (const ring of poly) for (let i = 1; i < ring.length; i++) {
        const a = project(ring[i - 1][0], ring[i - 1][1]), b = project(ring[i][0], ring[i][1]);
        ctxEdge.push(a[0], depth + 0.004, a[1], b[0], depth + 0.004, b[1]);
      }
      continue;
    }
    const meta = byIso3(f.properties.id); if (!meta) continue;
    const top = new THREE.MeshStandardMaterial({ color: COL.top.clone(), roughness: 0.7, metalness: 0.18, emissive: COL.lights.clone(), emissiveIntensity: 0 });
    const side = new THREE.MeshStandardMaterial({ color: COL.side.clone(), roughness: 0.6, metalness: 0.35, emissive: new THREE.Color("#3a2a0a"), emissiveIntensity: 0.4 });
    textured.push(top);
    const mesh = new THREE.Mesh(g, [top, side]);
    mesh.position.y = BEVEL;
    mesh.userData.code = meta.code;
    scene.add(mesh); pickables.push(mesh);
    const edgeMat = new LineMaterial({ color: COL.gold.getHex(), linewidth: 1.4, transparent: true, opacity: 0.95, resolution: res, worldUnits: false });
    const edges: Line2[] = [];
    for (const poly of f.geometry.coordinates) for (const ring of poly) {
      const pos: number[] = [];
      ring.forEach((p) => { const [x, z] = project(p[0], p[1]); pos.push(x, 0, z); });
      const lg = new LineGeometry(); lg.setPositions(pos);
      const ln = new Line2(lg, edgeMat); ln.position.y = depth + BEVEL * 2 + 0.004; ln.computeLineDistances();
      scene.add(ln); edges.push(ln);
    }
    g.computeBoundingBox();
    const [lx, lz] = project(meta.label[0], meta.label[1]);
    const label = document.createElement("button");
    label.type = "button"; label.className = "mlabel" + (meta.code === "BH" || meta.code === "QA" || meta.code === "KW" ? " small" : "");
    label.tabIndex = -1; label.dataset.code = meta.code;
    labelsEl.appendChild(label);
    countries.push({ code: meta.code, mesh, top, side, edges, edgeMat, lift: 0, liftTo: 0, label, labelPos: new THREE.Vector3(lx, GCC_DEPTH + 0.25, lz), box: g.boundingBox!.clone() });
  }
  const ce = new THREE.BufferGeometry(); ce.setAttribute("position", new THREE.Float32BufferAttribute(ctxEdge, 3));
  scene.add(new THREE.LineSegments(ce, new THREE.LineBasicMaterial({ color: 0x55708f, transparent: true, opacity: 0.3 })));
  const surf = (c?: CountryObj) => GCC_DEPTH + BEVEL * 2 + (c ? c.lift : 0);

  /* ---------- the six capitals as one network (arcs flow while the scene is idle) ---------- */
  const capGroup = new THREE.Group(); scene.add(capGroup);
  const beamMat = new THREE.MeshBasicMaterial({ color: COL.gold2.clone().multiplyScalar(1.4), transparent: true, opacity: 0.85, depthWrite: false });
  const capObjs: Array<{ code: Code; beam: THREE.Mesh; ring: THREE.Mesh }> = [];
  (Object.keys(CAPITALS) as Code[]).forEach((code) => {
    const [x, z] = project(...CAPITALS[code]);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 8, 1, true), beamMat); beam.position.set(x, 0, z); capGroup.add(beam);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.09, 28), new THREE.MeshBasicMaterial({ color: COL.gold2.clone().multiplyScalar(1.3), transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(x, 0, z); capGroup.add(ring);
    capObjs.push({ code, beam, ring });
  });
  const arcMat = new LineMaterial({ color: COL.gold2.clone().multiplyScalar(1.25).getHex(), linewidth: 1.3, transparent: true, opacity: 0.75, resolution: res, dashed: true, dashSize: 0.35, gapSize: 0.22 });
  const ARCS: Array<[Code, Code]> = [["SA", "KW"], ["SA", "BH"], ["SA", "QA"], ["SA", "AE"], ["SA", "OM"], ["KW", "BH"], ["BH", "QA"], ["QA", "AE"], ["AE", "OM"]];
  for (const [a, b] of ARCS) {
    const [ax, az] = project(...CAPITALS[a]), [bx, bz] = project(...CAPITALS[b]);
    const d = Math.hypot(bx - ax, bz - az), pos: number[] = [];
    for (let i = 0; i <= 32; i++) { const k = i / 32; pos.push(ax + (bx - ax) * k, surf() + 0.02 + Math.sin(Math.PI * k) * (0.35 + d * 0.16), az + (bz - az) * k); }
    const lg = new LineGeometry(); lg.setPositions(pos); const ln = new Line2(lg, arcMat); ln.computeLineDistances(); scene.add(ln);
  }

  /* ---------- industrial zone pins (each national platform's own list, real coordinates) ---------- */
  const pinGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 5, 1, true); pinGeo.translate(0, 0.5, 0);
  const headGeo = new THREE.SphereGeometry(0.03, 10, 8);
  let pins: Array<{ code: Code; x: number; z: number }> = [];
  let pinMesh: THREE.InstancedMesh | null = null, headMesh: THREE.InstancedMesh | null = null;
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3(), p3 = new THREE.Vector3(), cTmp = new THREE.Color();
  function setPins(map: Partial<Record<Code, Pin[]>>) {
    pinMesh?.removeFromParent(); headMesh?.removeFromParent();
    pins = [];
    (Object.keys(map) as Code[]).forEach((code) => (map[code] || []).forEach((p) => { const [x, z] = project(p.lon, p.lat); pins.push({ code, x, z }); }));
    if (!pins.length) return;
    pinMesh = new THREE.InstancedMesh(pinGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }), pins.length);
    headMesh = new THREE.InstancedMesh(headGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), pins.length);
    scene.add(pinMesh, headMesh);
    layoutPins();
  }
  function layoutPins() {
    if (!pinMesh || !headMesh) return;
    pins.forEach((p, i) => {
      const c = countries.find((k) => k.code === p.code), sel = p.code === selected;
      const h = sel ? 0.34 : 0.13, y = surf(c);
      m4.compose(p3.set(p.x, y, p.z), q0, s3.set(1, h, 1)); pinMesh!.setMatrixAt(i, m4);
      m4.compose(p3.set(p.x, y + h, p.z), q0, s3.setScalar(sel ? 1.25 : 0.8)); headMesh!.setMatrixAt(i, m4);
      cTmp.copy(sel ? (eco === "made" ? COL.gold2 : COL.blue2) : COL.cyan).multiplyScalar(sel ? 1.6 : 0.75);
      pinMesh!.setColorAt(i, cTmp); headMesh!.setColorAt(i, cTmp);
    });
    pinMesh.instanceMatrix.needsUpdate = true; headMesh.instanceMatrix.needsUpdate = true;
    if (pinMesh.instanceColor) pinMesh.instanceColor.needsUpdate = true;
    if (headMesh.instanceColor) headMesh.instanceColor.needsUpdate = true;
  }

  /* water labels; no neighbouring country is labelled (docs/MADE_IN_GCC_ARCHITECTURE.md §7.1, boundary policy) */
  const extra: Array<{ el: HTMLElement; pos: THREE.Vector3; key: "gulf" | "redSea" | "arabianSea" }> = [];
  ([["gulf", 52.7, 26.85], ["redSea", 38.2, 20.6], ["arabianSea", 60.2, 17.2]] as const).forEach(([k, lo, la]) => {
    const el = document.createElement("span"); el.className = "wlabel"; labelsEl.appendChild(el);
    const [x, z] = project(lo, la); extra.push({ el, pos: new THREE.Vector3(x, 0.05, z), key: k });
  });
  function relabel() {
    const ar = getLang() === "ar";
    countries.forEach((c) => { const m = COUNTRIES.find((x) => x.code === c.code)!; c.label.textContent = m.short[ar ? 0 : 1]; c.label.setAttribute("aria-label", t("selectCountry", { c: m.short[ar ? 0 : 1] })); });
    extra.forEach((x) => { x.el.textContent = t(x.key); });
  }
  relabel();

  /* ---------- textures after the first frame: relief (normal map + silver tone) and city lights ---------- */
  function loadTextures() {
    const L = new THREE.TextureLoader(), base = new URL("textures/", document.baseURI).href, an = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    const get = (n: string, srgb: boolean) => L.loadAsync(base + n).then((tx) => { tx.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; tx.anisotropy = an; return tx; });
    Promise.all([get("relief-normal.jpg", false), get("relief-tone.jpg", true), get("lights.jpg", true)]).then(([nrm, tone, lights]) => {
      for (const m of textured) { m.normalMap = nrm; m.normalScale.set(1.5, 1.5); m.map = tone; m.emissiveMap = lights; m.needsUpdate = true; }
      texReady = true; style();
    }).catch((e) => console.warn("map textures not loaded", e));
  }
  let texReady = false;

  /* ---------- controls with limits ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 2.2; controls.maxDistance = 44;
  controls.minPolarAngle = 0.12; controls.maxPolarAngle = 1.18;
  controls.screenSpacePanning = false; controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.9;
  const HOME_T = new THREE.Vector3(project(50.5, 23.2)[0], 0, project(50.5, 23.2)[1]);
  controls.target.copy(HOME_T);
  const clampT = () => { const tg = controls.target; tg.x = THREE.MathUtils.clamp(tg.x, fx0 + 2, fx1 - 2); tg.z = THREE.MathUtils.clamp(tg.z, fz0 + 2, fz1 - 2); tg.y = THREE.MathUtils.clamp(tg.y, 0, 1); };
  controls.addEventListener("change", clampT);

  /* ---------- picking ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let hovered: Code | null = null, selected: Code | null = null, eco: Eco = "made";
  const pickCbs: Array<(c: Code) => void> = [];
  function pickAt(clientX: number, clientY: number): Code | null {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return hit ? (hit.object.userData.code as Code) : null;
  }
  let down: { x: number; y: number } | null = null;
  const dom = renderer.domElement;
  dom.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const c = pickAt(e.clientX, e.clientY);
    if (c !== hovered) { hovered = c; dom.style.cursor = c ? "pointer" : ""; style(); }
  });
  dom.addEventListener("pointerleave", () => { hovered = null; style(); });
  dom.addEventListener("pointerdown", (e) => { down = { x: e.clientX, y: e.clientY }; });
  dom.addEventListener("pointerup", (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
    down = null;
    const c = pickAt(e.clientX, e.clientY);
    if (c) pickCbs.forEach((f) => f(c));
  });
  labelsEl.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-code]"); if (b) pickCbs.forEach((f) => f(b.dataset.code as Code)); });
  labelsEl.addEventListener("mouseover", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-code]"); const c = b ? (b.dataset.code as Code) : null; if (c !== hovered) { hovered = c; style(); } });

  function style() {
    for (const c of countries) {
      const sel = c.code === selected, hov = c.code === hovered;
      c.top.color.copy(sel ? (eco === "made" ? COL.topSelMade : COL.topSelTend) : hov ? COL.topHover : COL.top);
      // the city lights (Black Marble) glow gold; the selected country's cities light up
      c.top.emissive.copy(sel && eco === "tenders" ? COL.lightsT : COL.lights);
      c.top.emissiveIntensity = texReady ? (sel ? 1.15 : hov ? 1.3 : 1.0) : sel ? 0.12 : 0;
      c.edgeMat.color.copy(sel ? (eco === "made" ? COL.gold2 : COL.blue2) : hov ? COL.gold2 : COL.gold).multiplyScalar(sel ? 1.45 : 1.35);
      c.edgeMat.linewidth = sel ? 2.6 : hov ? 2 : 1.4;
      c.side.emissive.set(sel ? (eco === "tenders" ? "#1a4f99" : "#8a6420") : "#3a2a0a");
      c.liftTo = sel ? 0.2 : hov ? 0.06 : 0;
    }
    ctxTop.emissiveIntensity = texReady ? 0.16 : 0;
    countries.forEach((c) => { c.label.classList.toggle("on", c.code === hovered); c.label.classList.toggle("sel", c.code === selected); });
    capObjs.forEach((o) => { const sel = o.code === selected; o.beam.scale.y = sel ? 1.1 : 0.42; o.ring.scale.setScalar(sel ? 1.6 : 1); });
    const s = countries.find((c) => c.code === selected);
    if (s) { glow.position.copy(s.labelPos).setY(1.6); glow.color.copy(eco === "made" ? COL.gold : COL.blue); glow.intensity = 3.2; } else glow.intensity = 0;
    layoutPins();
  }
  style();

  /* ---------- camera flights ---------- */
  let flight: { t: number; d: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; done: () => void } | null = null;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function flyTo(code: Code | null, o: { duration?: number } = {}): Promise<void> {
    const meta = code ? COUNTRIES.find((c) => c.code === code)! : null;
    const target = meta ? (() => { const [x, z] = project(meta.label[0], meta.label[1]); return new THREE.Vector3(x, 0.2, z); })() : HOME_T.clone();
    const dist = meta ? meta.view : 31;
    const az = 0.1, pol = meta ? 0.9 : 0.8;
    const pos = new THREE.Vector3(target.x + dist * Math.sin(pol) * Math.sin(az), target.y + dist * Math.cos(pol), target.z + dist * Math.sin(pol) * Math.cos(az));
    if (opts.reducedMotion || o.duration === 0) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return Promise.resolve(); }
    if (flight) flight.done();
    return new Promise((resolve) => {
      flight = { t: 0, d: o.duration ?? 1.7, p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, done: resolve };
    });
  }

  /* ---------- size, insets (the guide, the panel and the top strip take part of the canvas: the view centre moves) ---------- */
  let insets: Insets = { start: 0, end: 0, bottom: 0, top: 0 };
  let composer: EffectComposer | null = null;
  const overlays: Array<{ scene: THREE.Scene; camera: THREE.Camera }> = [];
  if (!opts.phone) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.55, 0.45, 0.62));
  }
  let outputAdded = false;
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    const rtl = document.documentElement.dir === "rtl";
    // positive = the free part's centre is to the right of the canvas centre
    const shiftRight = (rtl ? insets.end - insets.start : insets.start - insets.end) / 2;
    const ox = -shiftRight, oy = (insets.bottom - insets.top) / 2;
    if (ox || oy) camera.setViewOffset(w, h, ox, oy, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    res.set(w, h);
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  /* ---------- screen positions ---------- */
  const v = new THREE.Vector3();
  function toScreen(p: THREE.Vector3) {
    v.copy(p).project(camera);
    const w = container.clientWidth, h = container.clientHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 && v.z > -1 };
  }
  function countryRect(code: Code): Rect | null {
    const c = countries.find((k) => k.code === code); if (!c) return null;
    const b = c.box, r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y + c.lift, b.max.y + c.lift + BEVEL]) for (const z of [b.min.z, b.max.z]) {
      const s = toScreen(new THREE.Vector3(x, y, z)); r.x0 = Math.min(r.x0, s.x); r.x1 = Math.max(r.x1, s.x); r.y0 = Math.min(r.y0, s.y); r.y1 = Math.max(r.y1, s.y);
    }
    return r;
  }
  let occ: Rect | null = null;
  function placeLabels() {
    const dist = camera.position.distanceTo(controls.target);
    const hidden = (s: { x: number; y: number }) => !!occ && s.x > occ.x0 && s.x < occ.x1 && s.y > occ.y0 && s.y < occ.y1;
    for (const c of countries) {
      const s = toScreen(c.labelPos.clone().setY(c.labelPos.y + c.lift));
      c.label.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
      c.label.style.display = s.visible && !hidden(s) ? "" : "none";
    }
    for (const x of extra) {
      const s = toScreen(x.pos);
      x.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
      x.el.style.display = s.visible && dist > 6 && !hidden(s) ? "" : "none";
    }
  }

  /* ---------- loop ---------- */
  const ticks: Array<(dt: number, time: number) => void> = [];
  let raf = 0, last = performance.now(), time = 0, first = true;
  function frame(now = performance.now()) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, (now - last) / 1000), DT_CAP); last = now; time += dt;
    if (flight) {
      flight.t += dt / flight.d;
      const k = ease(Math.min(1, flight.t));
      camera.position.lerpVectors(flight.p0, flight.p1, k);
      camera.position.y += Math.sin(Math.PI * k) * flight.p0.distanceTo(flight.p1) * 0.12;   // a gentle arc
      controls.target.lerpVectors(flight.t0, flight.t1, k);
      if (flight.t >= 1) { const f = flight; flight = null; f.done(); }
    }
    controls.update();
    let moved = false;
    for (const c of countries) {
      if (Math.abs(c.lift - c.liftTo) > 0.0005) {
        c.lift += (c.liftTo - c.lift) * Math.min(1, dt * 7); moved = true;
        c.mesh.position.y = BEVEL + c.lift; c.edges.forEach((e) => { e.position.y = GCC_DEPTH + BEVEL * 2 + 0.004 + c.lift; });
        const cap = capObjs.find((o) => o.code === c.code);
        if (cap) { cap.beam.position.y = surf(c) + cap.beam.scale.y / 2; cap.ring.position.y = surf(c) + 0.004; }
      }
    }
    if (first) capObjs.forEach((o) => { const c = countries.find((k) => k.code === o.code); o.beam.position.y = surf(c) + o.beam.scale.y / 2; o.ring.position.y = surf(c) + 0.004; });
    if (moved) layoutPins();
    if (!opts.reducedMotion) arcMat.dashOffset -= dt * 0.35;
    ticks.forEach((f) => f(dt, time));
    if (composer) {
      if (!outputAdded) {
        for (const o of overlays) { const rp = new RenderPass(o.scene, o.camera); rp.clear = false; rp.clearDepth = true; composer.addPass(rp); }
        composer.addPass(new OutputPass()); outputAdded = true;
      }
      composer.render(dt);
    } else {
      renderer.autoClear = true; renderer.render(scene, camera);
      if (overlays.length) { renderer.autoClear = false; renderer.clearDepth(); for (const o of overlays) renderer.render(o.scene, o.camera); renderer.autoClear = true; }
    }
    placeLabels();
    if (first) { first = false; setTimeout(loadTextures, 60); }
  }
  flyTo(null, { duration: 0 });
  frame();

  return {
    scene, camera, renderer,
    select(c) { selected = c; style(); },
    setEco(e) { eco = e; style(); },
    flyTo, toScreen, countryRect,
    onPick(f) { pickCbs.push(f); },
    addTick(f) { ticks.push(f); },
    addOverlay(s, c) {
      overlays.push({ scene: s, camera: c });
      // the composer's passes are fixed once the output pass is in: rebuild them for an overlay added later
      if (composer && outputAdded) { while (composer.passes.length > 2) composer.removePass(composer.passes[composer.passes.length - 1]); outputAdded = false; }
    },
    setOccluder(r) { occ = r; },
    setInsets(p) { insets = p; resize(); },
    setPins,
    size: () => ({ w: container.clientWidth, h: container.clientHeight }),
    relabel,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); composer?.dispose(); renderer.dispose(); renderer.domElement.remove(); labelsEl.innerHTML = ""; },
  };
}

// the longest step of one frame (a slow frame does not make things jump); ?dtcap= raises it for software-rendered screenshots
const DT_CAP = Math.min(0.5, Math.max(0.05, Number(new URLSearchParams(location.search).get("dtcap")) || 0.05));

/* WebGL available and the device not too weak for the 3D scene? */
export function canRun3D(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return false;
    const nav = navigator as Navigator & { deviceMemory?: number };
    if (nav.deviceMemory !== undefined && nav.deviceMemory < 2) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency < 2) return false;
    return true;
  } catch { return false; }
}
