// The immersive 3D map: the six GCC countries extruded with a slight bevel (Natural Earth admin-0 boundaries), neighbours as dim
// context, the Gulf water, gold edges, HTML labels in the visitor's language, hover/click picking, orbit controls with limits and
// smooth camera flights.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { COUNTRIES, byIso3, project, type Code } from "./countries";
import { t, getLang } from "./i18n";

export type Eco = "made" | "tenders";
interface GeoFeature { properties: { id: string; name_en: string; name_ar: string; role: "gcc" | "context" }; geometry: { coordinates: number[][][][] } }
export interface Geo { frame: [number, number, number, number]; features: GeoFeature[] }

export interface MapApi {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; renderer: THREE.WebGLRenderer;
  select(c: Code | null): void;
  setEco(e: Eco): void;
  flyTo(c: Code | null, opts?: { duration?: number }): Promise<void>;
  surfaceY(x: number, z: number): number;
  toScreen(v: THREE.Vector3): { x: number; y: number; visible: boolean };
  onPick(f: (c: Code) => void): void;
  addTick(f: (dt: number, time: number) => void): void;
  setInsets(px: { end: number; bottom: number }): void;
  relabel(): void;
  dispose(): void;
}

const GCC_DEPTH = 0.32, CTX_DEPTH = 0.1, BEVEL = 0.035;
const COL = {
  top: new THREE.Color("#183a72"), topHover: new THREE.Color("#22508f"), topSelMade: new THREE.Color("#6e5523"), topSelTend: new THREE.Color("#174f93"),
  side: new THREE.Color("#0b1d3f"), ctxTop: new THREE.Color("#0d1d3a"), ctxSide: new THREE.Color("#081429"), water: new THREE.Color("#06142d"),
  gold: new THREE.Color("#d9b45f"), gold2: new THREE.Color("#ffe3a0"), blue: new THREE.Color("#6fb6ff"), blue2: new THREE.Color("#bfe2ff"),
};

interface CountryObj { code: Code; mesh: THREE.Mesh; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; edges: Line2[]; edgeMat: LineMaterial; lift: number; liftTo: number; label: HTMLButtonElement; labelPos: THREE.Vector3 }

export function createMap3D(container: HTMLElement, labelsEl: HTMLElement, geo: Geo, opts: { reducedMotion: boolean; phone: boolean }): MapApi {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.phone ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = -1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x061230, 34, 78);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200);
  camera.position.set(0.5, 24, 21);

  /* ---------- light: cool blue ambience, a warm key light, a blue rim ---------- */
  scene.add(new THREE.HemisphereLight(0x8fb8ff, 0x050a18, 1.15));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.1); key.position.set(-8, 18, 12); scene.add(key);
  const rim = new THREE.DirectionalLight(0x4ea4ff, 1.4); rim.position.set(12, 6, -14); scene.add(rim);
  const glow = new THREE.PointLight(0xd9b45f, 0, 6, 1.6); scene.add(glow);

  /* ---------- water + graticule ---------- */
  const [lon0, lat0, lon1, lat1] = geo.frame;
  const [fx0, fz0] = project(lon0, lat1), [fx1, fz1] = project(lon1, lat0);
  const water = new THREE.Mesh(new THREE.PlaneGeometry((fx1 - fx0) + 60, (fz1 - fz0) + 60), new THREE.MeshStandardMaterial({ color: COL.water, roughness: 0.42, metalness: 0.35 }));
  water.rotation.x = -Math.PI / 2; water.position.set((fx0 + fx1) / 2, -0.01, (fz0 + fz1) / 2); scene.add(water);
  const grid: number[] = [];
  for (let lo = 30; lo <= 65; lo += 2.5) { const a = project(lo, 8), b = project(lo, 38); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  for (let la = 8; la <= 38; la += 2.5) { const a = project(28, la), b = project(66, la); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(grid, 3));
  scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0x2a5aa0, transparent: true, opacity: 0.16 })));

  /* ---------- countries ---------- */
  const countries: CountryObj[] = [];
  const pickables: THREE.Mesh[] = [], ground: THREE.Mesh[] = [];
  const ctxTop = new THREE.MeshStandardMaterial({ color: COL.ctxTop, roughness: 0.9, metalness: 0.05 });
  const ctxSide = new THREE.MeshStandardMaterial({ color: COL.ctxSide, roughness: 0.95 });
  const ctxEdge: number[] = [];
  const res = new THREE.Vector2(1, 1);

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
    const g = new THREE.ExtrudeGeometry(shapesOf(f), { depth, bevelEnabled: gcc, bevelThickness: BEVEL, bevelSize: 0.012, bevelSegments: 2, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    if (!gcc) {
      const mesh = new THREE.Mesh(g, [ctxTop, ctxSide]);
      scene.add(mesh); ground.push(mesh);
      for (const poly of f.geometry.coordinates) for (const ring of poly) for (let i = 1; i < ring.length; i++) {
        const a = project(ring[i - 1][0], ring[i - 1][1]), b = project(ring[i][0], ring[i][1]);
        ctxEdge.push(a[0], depth + 0.004, a[1], b[0], depth + 0.004, b[1]);
      }
      continue;
    }
    const meta = byIso3(f.properties.id); if (!meta) continue;
    const top = new THREE.MeshStandardMaterial({ color: COL.top.clone(), roughness: 0.55, metalness: 0.25, emissive: new THREE.Color(0x000000) });
    const side = new THREE.MeshStandardMaterial({ color: COL.side.clone(), roughness: 0.6, metalness: 0.3, emissive: new THREE.Color("#3a2a0a"), emissiveIntensity: 0.35 });
    const mesh = new THREE.Mesh(g, [top, side]);
    mesh.position.y = BEVEL;
    mesh.userData.code = meta.code;
    scene.add(mesh); pickables.push(mesh); ground.push(mesh);
    const edgeMat = new LineMaterial({ color: COL.gold.getHex(), linewidth: 1.4, transparent: true, opacity: 0.95, resolution: res, worldUnits: false });
    const edges: Line2[] = [];
    for (const poly of f.geometry.coordinates) for (const ring of poly) {
      const pos: number[] = [];
      ring.forEach((p) => { const [x, z] = project(p[0], p[1]); pos.push(x, 0, z); });
      const lg = new LineGeometry(); lg.setPositions(pos);
      const ln = new Line2(lg, edgeMat); ln.position.y = depth + BEVEL * 2 + 0.004; ln.computeLineDistances();
      scene.add(ln); edges.push(ln);
    }
    const [lx, lz] = project(meta.label[0], meta.label[1]);
    const label = document.createElement("button");
    label.type = "button"; label.className = "mlabel" + (meta.code === "BH" || meta.code === "QA" || meta.code === "KW" ? " small" : "");
    label.tabIndex = -1; label.dataset.code = meta.code;
    labelsEl.appendChild(label);
    countries.push({ code: meta.code, mesh, top, side, edges, edgeMat, lift: 0, liftTo: 0, label, labelPos: new THREE.Vector3(lx, GCC_DEPTH + 0.25, lz) });
  }
  const ce = new THREE.BufferGeometry(); ce.setAttribute("position", new THREE.Float32BufferAttribute(ctxEdge, 3));
  scene.add(new THREE.LineSegments(ce, new THREE.LineBasicMaterial({ color: 0x4f6a96, transparent: true, opacity: 0.35 })));

  /* water and neighbour labels (names only: the neighbours are context, not part of the platform) */
  const extra: Array<{ el: HTMLElement; pos: THREE.Vector3; key?: "gulf" | "redSea" | "arabianSea"; ar?: string; en?: string }> = [];
  ([["gulf", 51.6, 27.4], ["redSea", 38.2, 20.6], ["arabianSea", 60.2, 17.2]] as const).forEach(([k, lo, la]) => {
    const el = document.createElement("span"); el.className = "wlabel"; labelsEl.appendChild(el);
    const [x, z] = project(lo, la); extra.push({ el, pos: new THREE.Vector3(x, 0.05, z), key: k });
  });
  const CTX_LABELS: Array<[string, string, number, number]> = [["العراق", "Iraq", 44.2, 32.6], ["إيران", "Iran", 54.5, 31.2], ["الأردن", "Jordan", 36.6, 30.9], ["اليمن", "Yemen", 46.5, 15.6], ["مصر", "Egypt", 32.8, 26.8]];
  CTX_LABELS.forEach(([ar, en, lo, la]) => {
    const el = document.createElement("span"); el.className = "clabel"; labelsEl.appendChild(el);
    const [x, z] = project(lo, la); extra.push({ el, pos: new THREE.Vector3(x, CTX_DEPTH + 0.05, z), ar, en });
  });
  function relabel() {
    const ar = getLang() === "ar";
    countries.forEach((c) => { const m = COUNTRIES.find((x) => x.code === c.code)!; c.label.textContent = m.short[ar ? 0 : 1]; c.label.setAttribute("aria-label", t("selectCountry", { c: m.short[ar ? 0 : 1] })); });
    extra.forEach((x) => { x.el.textContent = x.key ? t(x.key) : (ar ? x.ar : x.en) || ""; });
  }
  relabel();

  /* ---------- controls with limits ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 2.2; controls.maxDistance = 46;
  controls.minPolarAngle = 0.12; controls.maxPolarAngle = 1.18;
  controls.screenSpacePanning = false; controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.9;
  const HOME_T = new THREE.Vector3(project(50.5, 23.2)[0], 0, project(50.5, 23.2)[1]);
  controls.target.copy(HOME_T);
  const clampT = () => { const tg = controls.target; tg.x = THREE.MathUtils.clamp(tg.x, -16, 14); tg.z = THREE.MathUtils.clamp(tg.z, -11, 12); tg.y = THREE.MathUtils.clamp(tg.y, 0, 1); };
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
      c.top.emissive.copy(sel ? (eco === "made" ? COL.gold : COL.blue) : COL.gold).multiplyScalar(sel ? 0.16 : hov ? 0.05 : 0);
      c.edgeMat.color.copy(sel ? (eco === "made" ? COL.gold2 : COL.blue2) : hov ? COL.gold2 : COL.gold);
      c.edgeMat.linewidth = sel ? 2.6 : hov ? 2 : 1.4;
      c.side.emissive.set(sel && eco === "tenders" ? "#0b2c5a" : "#3a2a0a");
      c.liftTo = sel ? 0.12 : hov ? 0.05 : 0;
      c.label.classList.toggle("on", hov); c.label.classList.toggle("sel", sel);
    }
    const s = countries.find((c) => c.code === selected);
    if (s) { glow.position.copy(s.labelPos).setY(1.6); glow.color.copy(eco === "made" ? COL.gold : COL.blue); glow.intensity = 6; } else glow.intensity = 0;
  }
  style();

  /* ---------- camera flights ---------- */
  let flight: { t: number; d: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; done: () => void } | null = null;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function flyTo(code: Code | null, o: { duration?: number } = {}): Promise<void> {
    const meta = code ? COUNTRIES.find((c) => c.code === code)! : null;
    const target = meta ? (() => { const [x, z] = project(meta.label[0], meta.label[1]); return new THREE.Vector3(x, 0.2, z); })() : HOME_T.clone();
    const dist = meta ? meta.view : 31;
    const az = 0.12, pol = meta ? 0.86 : 0.78;
    const pos = new THREE.Vector3(target.x + dist * Math.sin(pol) * Math.sin(az), target.y + dist * Math.cos(pol), target.z + dist * Math.sin(pol) * Math.cos(az));
    if (opts.reducedMotion || o.duration === 0) { camera.position.copy(pos); controls.target.copy(target); controls.update(); return Promise.resolve(); }
    if (flight) flight.done();
    return new Promise((resolve) => {
      flight = { t: 0, d: o.duration ?? 1.7, p0: camera.position.clone(), p1: pos, t0: controls.target.clone(), t1: target, done: resolve };
    });
  }

  /* ---------- ground height for the guide ---------- */
  const down3 = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3();
  function surfaceY(x: number, z: number): number {
    from.set(x, 5, z); ray.set(from, down3);
    const hit = ray.intersectObjects(ground, false)[0];
    return hit ? hit.point.y : 0;
  }

  /* ---------- size, insets (the panel covers part of the canvas: the view centre moves into the free part) ---------- */
  let insets = { end: 0, bottom: 0 };
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const rtl = document.documentElement.dir === "rtl";
    const ox = insets.end ? (rtl ? -insets.end / 2 : insets.end / 2) : 0;
    if (ox || insets.bottom) camera.setViewOffset(w, h, ox, insets.bottom / 2, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    res.set(w, h);
    countries.forEach((c) => c.edgeMat.resolution.set(w, h));
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  /* ---------- labels follow the camera ---------- */
  const v = new THREE.Vector3();
  function toScreen(p: THREE.Vector3) {
    v.copy(p).project(camera);
    const w = container.clientWidth, h = container.clientHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 && v.z > -1 };
  }
  function placeLabels() {
    const dist = camera.position.distanceTo(controls.target);
    for (const c of countries) {
      const s = toScreen(c.labelPos.clone().setY(c.labelPos.y + c.lift));
      c.label.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
      c.label.style.display = s.visible ? "" : "none";
    }
    for (const x of extra) {
      const s = toScreen(x.pos);
      x.el.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, -50%)`;
      x.el.style.display = s.visible && dist > 6 ? "" : "none";
    }
  }

  /* ---------- loop ---------- */
  const ticks: Array<(dt: number, time: number) => void> = [];
  const clock = new THREE.Clock();
  let raf = 0;
  function frame() {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
    if (flight) {
      flight.t += dt / flight.d;
      const k = ease(Math.min(1, flight.t));
      camera.position.lerpVectors(flight.p0, flight.p1, k);
      // a gentle arc: the camera rises a little mid-flight
      camera.position.y += Math.sin(Math.PI * k) * flight.p0.distanceTo(flight.p1) * 0.12;
      controls.target.lerpVectors(flight.t0, flight.t1, k);
      if (flight.t >= 1) { const f = flight; flight = null; f.done(); }
    }
    controls.update();
    for (const c of countries) {
      if (Math.abs(c.lift - c.liftTo) > 0.0005) {
        c.lift += (c.liftTo - c.lift) * Math.min(1, dt * 8);
        c.mesh.position.y = BEVEL + c.lift; c.edges.forEach((e) => { e.position.y = GCC_DEPTH + BEVEL * 2 + 0.004 + c.lift; });
      }
    }
    ticks.forEach((f) => f(dt, time));
    renderer.render(scene, camera);
    placeLabels();
  }
  flyTo(null, { duration: 0 });
  frame();

  return {
    scene, camera, renderer,
    select(c) { selected = c; style(); },
    setEco(e) { eco = e; style(); },
    flyTo, surfaceY, toScreen,
    onPick(f) { pickCbs.push(f); },
    addTick(f) { ticks.push(f); },
    setInsets(p) { insets = p; resize(); },
    relabel,
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); renderer.dispose(); renderer.domElement.remove(); labelsEl.innerHTML = ""; },
  };
}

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
