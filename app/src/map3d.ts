// The 3D scene: a holographic map table in a dark command room, with Zayed standing on the floor beside it (presenter.ts). The viewer looks at
// the table from the front, slightly from above; the map is the table top: the six GCC countries slightly extruded with a bevel
// (Natural Earth admin-0 boundaries), the neighbours dim context clipped to the table's edge, real relief (NOAA ETOPO1) and NASA
// Black Marble city lights in gold, gold glowing coasts and borders, the industrial zones as pins, the six capitals as one
// network. The table has a thick bevelled edge with a cyan light strip and a gold inner line, an apron, a pedestal and a glow on
// the floor. Zayed is a full-body plane standing beside its east end (behind its far edge only during a live call, whose stream is
// head-and-shoulders). The camera frames him and the whole table; a picked country lifts and glows on the table, he turns to it
// and explains it, and the camera moves gently toward it, never away from him (a fit of the
// country and of him into the part of the canvas the panels leave free). Bloom on desktop only; HTML labels in the visitor's
// language; hover/click picking; orbit controls within limits.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Line2 } from "three/examples/jsm/lines/Line2.js";
import { LineGeometry } from "three/examples/jsm/lines/LineGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { COUNTRIES, byIso3, project, type Code } from "./countries";
import { t, getLang } from "./i18n";
import { createPresenter, FULL_AR, type PresenterApi } from "./presenter";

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
  /** the shot of a country (null: Zayed and the whole table); Zayed slides toward it at the same time */
  present(c: Code | null, opts?: { duration?: number }): Promise<void>;
  toScreen(v: THREE.Vector3): { x: number; y: number; visible: boolean };
  onPick(f: (c: Code) => void): void;
  addTick(f: (dt: number, time: number) => void): void;
  setInsets(px: Insets): void;
  setPins(p: Partial<Record<Code, Pin[]>>): void;
  size(): { w: number; h: number };
  relabel(): void;
  /** Zayed in the scene: his screen rectangle (what shows over the table), the point above his head, the table's front */
  guideRect(): Rect;
  guideHead(): { x: number; y: number };
  front(): { x: number; y: number; w: number };
  guideTalking(on: boolean): void;
  guideFace(c: Code | null): void;
  guideWalking(): boolean;
  setLive(on: boolean): void;
  /** a closer shot of Zayed for the live call on a phone (false: back to the current shot) */
  callShot(on: boolean): void;
  dispose(): void;
}

export interface FigureSource { canvas: HTMLCanvasElement | null; frames: () => number; video: HTMLVideoElement | null }

const GCC_DEPTH = 0.2, CTX_DEPTH = 0.08, BEVEL = 0.03;
const TEX_FRAME = [31, 10, 64, 36];   // lon0, lat0, lon1, lat1 of the relief and night-light textures (scripts/make-terrain.py)
const TABLE = [33.5, 14, 61, 33];      // lon0, lat0, lon1, lat1 of the table top (the map inside its bezel)
const CAPITALS: Record<Code, [number, number]> = { SA: [46.68, 24.71], AE: [54.37, 24.45], QA: [51.53, 25.29], KW: [47.98, 29.38], BH: [50.59, 26.23], OM: [58.41, 23.59] };
const COL = {
  top: new THREE.Color("#d3baa4"), topHover: new THREE.Color("#e6dbd2"), topSelMade: new THREE.Color("#f0cf86"), topSelTend: new THREE.Color("#e9ccb2"),
  side: new THREE.Color("#291f16"), ctxTop: new THREE.Color("#7b593b"), ctxSide: new THREE.Color("#1e140c"), water: new THREE.Color("#120c07"),
  gold: new THREE.Color("#d9b45f"), gold2: new THREE.Color("#ffe3a0"), blue: new THREE.Color("#e2b48c"), blue2: new THREE.Color("#f1decd"),
  lights: new THREE.Color("#ffb54d"), lightsT: new THREE.Color("#f1decd"), cyan: new THREE.Color("#da9f6b"),
};
// the table (scene units; 1 unit ≈ 1° of latitude on the map): its bezel, its edge's thickness, the apron and the pedestal
const BZ = 1.0, TOP_Y = 0.12, SLAB = 1.2, APRON = 1.75, APRON_IN = 0.45, PED_IN = 4.6, FLOOR_Y = -8.5;
// Zayed: his picture's width, how much of it is below the table top, how far behind the bezel he stands
const Z_W = 13, Z_HIDDEN = 2.4, Z_BACK = 0.8;
const Z_H = 16.5;                      // his full height standing on the floor (about twice the table's height)
const Z_PHONE = 1.4, Z_BACK_PHONE = 2.4;   // a phone: drawn larger than life behind the table, this far behind its outer far edge
const EL_HOME = 0.47, EL_SEL = 0.55;   // the camera's elevation (radians above the horizon)
const EL_PHONE = 0.66;                 // a phone (portrait): from higher, so the table fills more of the height

interface CountryObj { code: Code; mesh: THREE.Mesh; top: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; edges: Line2[]; edgeMat: LineMaterial; lift: number; liftTo: number; label: HTMLButtonElement; labelPos: THREE.Vector3; box: THREE.Box3 }

function roundRect(x0: number, z0: number, x1: number, z1: number, r: number): THREE.Shape {
  // in the shape's plane: x right, y = -z (the shape is rotated onto the floor afterwards)
  const s = new THREE.Shape();
  s.moveTo(x0 + r, -z1); s.lineTo(x1 - r, -z1); s.quadraticCurveTo(x1, -z1, x1, -z1 + r); s.lineTo(x1, -z0 - r); s.quadraticCurveTo(x1, -z0, x1 - r, -z0);
  s.lineTo(x0 + r, -z0); s.quadraticCurveTo(x0, -z0, x0, -z0 - r); s.lineTo(x0, -z1 + r); s.quadraticCurveTo(x0, -z1, x0 + r, -z1);
  return s;
}
function ringPts(x0: number, z0: number, x1: number, z1: number, r: number, y: number): number[] {
  const p: number[] = [], seg = 6, corner = (cx: number, cz: number, a0: number) => { for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * (Math.PI / 2); p.push(cx + Math.cos(a) * r, y, cz + Math.sin(a) * r); } };
  corner(x1 - r, z1 - r, 0); corner(x0 + r, z1 - r, Math.PI / 2); corner(x0 + r, z0 + r, Math.PI); corner(x1 - r, z0 + r, Math.PI * 1.5);
  p.push(p[0], p[1], p[2]);
  return p;
}
function glowTexture(stops: Array<[number, string]>): THREE.CanvasTexture {
  const c = document.createElement("canvas"); c.width = c.height = 256;
  const g = c.getContext("2d")!, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createMap3D(container: HTMLElement, labelsEl: HTMLElement, geo: Geo, opts: { reducedMotion: boolean; phone: boolean; figure: FigureSource }): MapApi {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.phone ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  renderer.localClippingEnabled = true;
  container.appendChild(renderer.domElement);
  renderer.domElement.tabIndex = -1;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x140e08, 40, 110);
  const camera = new THREE.PerspectiveCamera(opts.phone ? 40 : 34, 1, 0.1, 300);
  camera.position.set(0, 24, 40);

  /* ---------- light: a low cool moonlight, a warm key from the west, a blue rim ---------- */
  scene.add(new THREE.HemisphereLight(0xd9c0ab, 0x0d0905, 0.9));
  const key = new THREE.DirectionalLight(0xf8eee6, 2.2); key.position.set(-14, 9, 6); scene.add(key);   // low sun angle: the relief reads
  const rim = new THREE.DirectionalLight(0xd99b65, 1.1); rim.position.set(12, 6, -14); scene.add(rim);
  const glow = new THREE.PointLight(0xd9b45f, 0, 7, 1.6); scene.add(glow);

  /* ---------- the table: the map is its top, inside a bevelled bezel; an apron, a pedestal, a glow on the floor ---------- */
  const [fx0, fz0] = project(TEX_FRAME[0], TEX_FRAME[3]), [fx1, fz1] = project(TEX_FRAME[2], TEX_FRAME[1]);
  const FW = fx1 - fx0, FD = fz1 - fz0;
  const [tx0, tz0] = project(TABLE[0], TABLE[3]), [tx1, tz1] = project(TABLE[2], TABLE[1]);
  const TW = tx1 - tx0, TD = tz1 - tz0, TCX = (tx0 + tx1) / 2, TCZ = (tz0 + tz1) / 2;
  const ox0 = tx0 - BZ, ox1 = tx1 + BZ, oz0 = tz0 - BZ, oz1 = tz1 + BZ;   // the table's outer edge
  // the neighbours, the grid and the water stop at the table's inner edge
  const clip = [new THREE.Plane(new THREE.Vector3(1, 0, 0), -tx0), new THREE.Plane(new THREE.Vector3(-1, 0, 0), tx1), new THREE.Plane(new THREE.Vector3(0, 0, 1), -tz0), new THREE.Plane(new THREE.Vector3(0, 0, -1), tz1)];
  const res = new THREE.Vector2(1, 1);
  const table = new THREE.Group(); scene.add(table);
  let envTex: THREE.Texture | null = null;
  {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(TW, TD), new THREE.MeshStandardMaterial({ color: COL.water, roughness: 0.32, metalness: 0.6, emissive: new THREE.Color("#23170d"), emissiveIntensity: 0.6 }));
    water.rotation.x = -Math.PI / 2; water.position.set(TCX, -0.01, TCZ); table.add(water);
    // brushed dark metal with soft reflections of a room (an environment map on the table only, not on the map)
    const pm = new THREE.PMREMGenerator(renderer), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose();
    envTex = env;
    const metal = new THREE.MeshStandardMaterial({ color: 0x37281b, roughness: 0.32, metalness: 0.9, envMap: env, envMapIntensity: 0.55 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x20150c, roughness: 0.5, metalness: 0.8, envMap: env, envMapIntensity: 0.32 });
    const extrude = (sh: THREE.Shape, depth: number, yTop: number, bevel: number, mat: THREE.Material) => {
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6 });
      g.rotateX(-Math.PI / 2); g.translate(0, yTop - depth - bevel, 0);
      const m = new THREE.Mesh(g, mat); table.add(m); return m;
    };
    // the bezel: a frame around the map, its top a little above the water, its edge as thick as a table top
    const bez = roundRect(ox0, oz0, ox1, oz1, 0.55);
    bez.holes.push(new THREE.Path(roundRect(tx0, tz0, tx1, tz1, 0.12).getPoints(4)));
    extrude(bez, SLAB - 0.08, TOP_Y - 0.04, 0.04, metal);
    // under the map: a solid block (the water's underside is never seen through)
    extrude(roundRect(tx0, tz0, tx1, tz1, 0.12), SLAB - 0.3, -0.06, 0, dark);
    // the apron, set back under the edge, and the pedestal down to the floor
    extrude(roundRect(ox0 + APRON_IN, oz0 + APRON_IN, ox1 - APRON_IN, oz1 - APRON_IN, 0.9), APRON, TOP_Y - SLAB, 0, dark);
    const pedTop = TOP_Y - SLAB - APRON;
    extrude(roundRect(ox0 + PED_IN, oz0 + PED_IN, ox1 - PED_IN, oz1 - PED_IN, 1.4), pedTop - FLOOR_Y, pedTop, 0, dark);
    // light: a gold line on the map's inner edge, a cyan strip round the edge's face, a fine line under the apron, a glow at the pedestal's foot
    const line = (pts: number[], col: THREE.Color, w: number, op: number) => { const lg = new LineGeometry(); lg.setPositions(pts); const m = new LineMaterial({ color: col.getHex(), linewidth: w, transparent: true, opacity: op, resolution: res }); table.add(new Line2(lg, m)); return m; };
    line(ringPts(tx0 - 0.04, tz0 - 0.04, tx1 + 0.04, tz1 + 0.04, 0.14, TOP_Y + 0.005), COL.gold.clone().multiplyScalar(1.5), 1.5, 0.9);
    line(ringPts(ox0 - 0.02, oz0 - 0.02, ox1 + 0.02, oz1 + 0.02, 0.57, TOP_Y - 0.01), COL.cyan.clone().multiplyScalar(1.2), 1.2, 0.55);
    line(ringPts(ox0 - 0.03, oz0 - 0.03, ox1 + 0.03, oz1 + 0.03, 0.58, TOP_Y - SLAB * 0.55), COL.cyan.clone().multiplyScalar(2.4), 2.6, 0.95);
    line(ringPts(ox0 + APRON_IN - 0.01, oz0 + APRON_IN - 0.01, ox1 - APRON_IN + 0.01, oz1 - APRON_IN + 0.01, 0.9, pedTop + 0.12), COL.gold.clone().multiplyScalar(1.3), 1.2, 0.7);
    line(ringPts(ox0 + PED_IN - 0.02, oz0 + PED_IN - 0.02, ox1 - PED_IN + 0.02, oz1 - PED_IN + 0.02, 1.4, FLOOR_Y + 0.04), COL.cyan.clone().multiplyScalar(1.8), 1.6, 0.7);
    // the apron's face: dark glass, lit from above, fine lines, a cyan line along its foot (the buttons sit on it, guide.ts)
    {
      const c = document.createElement("canvas"); c.width = 512; c.height = 64;
      const g = c.getContext("2d")!, gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, "rgba(174,127,86,.34)"); gr.addColorStop(0.45, "rgba(86,58,34,.12)"); gr.addColorStop(1, "rgba(50,34,20,.05)");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 64);
      g.fillStyle = "rgba(228,185,147,.07)"; for (let y = 6; y < 58; y += 6) g.fillRect(0, y, 512, 1);
      const hz = g.createLinearGradient(0, 0, 512, 0); hz.addColorStop(0, "rgba(223,172,127,0)"); hz.addColorStop(0.5, "rgba(223,172,127,.9)"); hz.addColorStop(1, "rgba(223,172,127,0)");
      g.fillStyle = hz; g.fillRect(0, 60, 512, 2);
      const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
      const aw = ox1 - ox0 - APRON_IN * 2 - 1.6, face = new THREE.Mesh(new THREE.PlaneGeometry(aw, APRON * 0.86), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, toneMapped: false }));
      face.position.set(TCX, TOP_Y - SLAB - APRON * 0.48, oz1 - APRON_IN + 0.02); table.add(face);
    }
    // the floor: dark, with the table's glow round its foot and a faint ring
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(TW * 3.2, TD * 3.2), new THREE.MeshBasicMaterial({ map: glowTexture([[0, "rgba(216,154,99,.55)"], [0.28, "rgba(150,102,60,.22)"], [0.6, "rgba(58,39,22,.08)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false, toneMapped: false }));
    fl.rotation.x = -Math.PI / 2; fl.position.set(TCX, FLOOR_Y, TCZ); table.add(fl);
    // the room behind him: a deep blue glow, so his figure stands out of the dark
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(TW * 1.5, TW * 0.9), new THREE.MeshBasicMaterial({ map: glowTexture([[0, "rgba(168,117,72,.42)"], [0.45, "rgba(100,68,40,.16)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false, toneMapped: false, fog: false }));
    halo.position.set(TCX, 2.5, oz0 - Z_BACK - 9); table.add(halo);
  }
  // the map's grid, on the table only
  const grid: number[] = [];
  for (let lo = 35; lo < TABLE[2]; lo += 2.5) { const a = project(lo, TABLE[1]), b = project(lo, TABLE[3]); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  for (let la = 15; la < TABLE[3]; la += 2.5) { const a = project(TABLE[0], la), b = project(TABLE[2], la); grid.push(a[0], 0, a[1], b[0], 0, b[1]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute("position", new THREE.Float32BufferAttribute(grid, 3));
  scene.add(new THREE.LineSegments(gg, new THREE.LineBasicMaterial({ color: 0xa2734a, transparent: true, opacity: 0.14 })));

  /* ---------- Zayed, behind the far edge, at the table's centre ---------- */
  const HOME_X = TCX;
  // he stands on the floor beside the table's east end, a little behind its middle, and turns toward the country he explains; for
  // the live call (a head-and-shoulders stream) he stands behind the far edge as before.
  // A phone (portrait), as in the room (scene/src/components/layout.ts, the owner's layout of 2026-12-04): he stands BEHIND the
  // table at its far right (east) corner, drawn large («خلي حجمه كبير»), so the shot from above the front holds the whole table with
  // him above it, inside the frame. (Beside the table's east end he made the shot wider than the table: on a portrait screen the
  // fit then shrank everything, put him at the screen's edge, small, and let the edge cut him and his name plate.)
  const ZH = opts.phone ? Z_H * Z_PHONE : Z_H;
  const STAND_X = opts.phone ? ox1 - ZH * FULL_AR * 0.42 : ox1 + ZH * FULL_AR * 0.5 + 1.3, STAND_Z = opts.phone ? oz0 - Z_BACK_PHONE : tz1 - TD * 0.18;
  const guide: PresenterApi = createPresenter({ canvas: opts.figure.canvas, frames: opts.figure.frames, video: opts.figure.video, reducedMotion: opts.reducedMotion,
    height: ZH, floor: FLOOR_Y, x: STAND_X, z: STAND_Z, behind: opts.phone ? TOP_Y : undefined, live: { width: Z_W, hidden: Z_HIDDEN, x: HOME_X, z: oz0 - Z_BACK } });
  scene.add(guide.group);

  /* ---------- countries ---------- */
  const countries: CountryObj[] = [];
  const pickables: THREE.Mesh[] = [];
  const ctxTop = new THREE.MeshStandardMaterial({ color: COL.ctxTop, roughness: 0.85, metalness: 0.1, emissive: COL.lights.clone(), emissiveIntensity: 0, clippingPlanes: clip });
  const ctxSide = new THREE.MeshStandardMaterial({ color: COL.ctxSide, roughness: 0.95, clippingPlanes: clip });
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
  scene.add(new THREE.LineSegments(ce, new THREE.LineBasicMaterial({ color: 0x9a6f4a, transparent: true, opacity: 0.3, clippingPlanes: clip })));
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

  /* ---------- controls with limits: from the front, above the table, never behind Zayed ---------- */
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 6; controls.maxDistance = 90;
  controls.minPolarAngle = 0.5; controls.maxPolarAngle = 1.36;
  controls.minAzimuthAngle = -0.62; controls.maxAzimuthAngle = 0.62;
  controls.screenSpacePanning = false; controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.9;
  controls.target.set(TCX, 0, TCZ);
  const clampT = () => { const tg = controls.target; tg.x = THREE.MathUtils.clamp(tg.x, tx0 + 1, tx1 - 1); tg.z = THREE.MathUtils.clamp(tg.z, oz0 - 3, tz1); tg.y = THREE.MathUtils.clamp(tg.y, -3, 8); };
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
      c.side.emissive.set(sel ? (eco === "tenders" ? "#805733" : "#8a6420") : "#3a2a0a");
      c.liftTo = sel ? 0.34 : hov ? 0.07 : 0;
    }
    ctxTop.emissiveIntensity = texReady ? 0.16 : 0;
    countries.forEach((c) => { c.label.classList.toggle("on", c.code === hovered); c.label.classList.toggle("sel", c.code === selected); });
    capObjs.forEach((o) => { const sel = o.code === selected; o.beam.scale.y = sel ? 1.25 : 0.42; o.ring.scale.setScalar(sel ? 1.8 : 1); });
    const s = countries.find((c) => c.code === selected);
    if (s) { glow.position.copy(s.labelPos).setY(1.8); glow.color.copy(eco === "made" ? COL.gold : COL.blue); glow.intensity = 3.6; } else glow.intensity = 0;
    layoutPins();
  }
  style();

  /* ---------- the camera: a fit of what must be seen into the part of the canvas the panels leave free ---------- */
  let insets: Insets = { start: 0, end: 0, bottom: 0, top: 0 };
  const off = { x: 0, y: 0, tx: 0, ty: 0 };   // the view offset (the free part's centre), eased toward its target
  function free() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1, rtl = document.documentElement.dir === "rtl";
    const l = rtl ? insets.end : insets.start, r = rtl ? insets.start : insets.end;
    // a phone: the bezel's outer front corners may leave the screen a little (the map itself stays in; Zayed, behind the far edge,
    // is inside the table's width); no speech bubble in 3D on a phone (main.ts), so only a small margin over his head; the bottom
    // keeps room for the subtitle bar, which then sits under the table's front instead of over the map
    const side = opts.phone ? -w * 0.05 : 22, top = opts.phone ? 14 : 18 + insets.top, bot = opts.phone ? Math.min(80, h * 0.21) : 58 + insets.bottom;
    return { x0: l + side, x1: w - r - side, y0: top, y1: h - bot, w, h };
  }
  const fc = new THREE.PerspectiveCamera();
  const tv = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
  function fit(pts: THREE.Vector3[], el: number, az: number, fixed?: number): { pos: THREE.Vector3; tgt: THREE.Vector3; dist: number } {
    const F = free();
    fc.copy(camera); fc.aspect = F.w / F.h;
    if (off.tx || off.ty) fc.setViewOffset(F.w, F.h, off.tx, off.ty, F.w, F.h); else fc.clearViewOffset();
    fc.updateProjectionMatrix();
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const tgt = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    let dist = fixed ?? 40;
    const fw = F.x1 - F.x0, fh = F.y1 - F.y0, cx = (F.x0 + F.x1) / 2, cy = (F.y0 + F.y1) / 2;
    for (let i = 0; i < 14; i++) {
      fc.position.copy(tgt).addScaledVector(dir, dist); fc.lookAt(tgt); fc.updateMatrixWorld();
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of pts) { tv.copy(p).project(fc); const sx = (tv.x * 0.5 + 0.5) * F.w, sy = (-tv.y * 0.5 + 0.5) * F.h; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
      const s = Math.max((x1 - x0) / fw, (y1 - y0) / fh);
      const wpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(fc.fov / 2))) / F.h;
      right.setFromMatrixColumn(fc.matrixWorld, 0); up.setFromMatrixColumn(fc.matrixWorld, 1);
      tgt.addScaledVector(right, ((x0 + x1) / 2 - cx) * wpp * 0.9).addScaledVector(up, -((y0 + y1) / 2 - cy) * wpp * 0.9);
      if (fixed === undefined) dist *= 1 + (s - 1) * 0.8;
    }
    return { pos: tgt.clone().addScaledVector(dir, dist), tgt, dist };
  }
  // what the home shot holds: Zayed's head and shoulders, the whole table top and the face of its edge
  function homePts(zx = HOME_X) {
    const yb = TOP_Y - SLAB;
    return [...guide.box(zx), new THREE.Vector3(ox0, TOP_Y, oz1), new THREE.Vector3(ox1, TOP_Y, oz1), new THREE.Vector3(ox0, yb, oz1), new THREE.Vector3(ox1, yb, oz1),
      new THREE.Vector3(ox0, TOP_Y, oz0), new THREE.Vector3(ox1, TOP_Y, oz0)];
  }
  const guideX = (code: Code | null) => {
    if (!call) return guide.x();   // standing beside the table: he explains from there
    if (!code) return HOME_X;
    const m = COUNTRIES.find((c) => c.code === code)!, [lx] = project(m.label[0], m.label[1]);
    return HOME_X + THREE.MathUtils.clamp((lx - HOME_X) * 0.75, -TW * 0.28, TW * 0.28);
  };
  let homeDist = 40;
  function shot(code: Code | null): { pos: THREE.Vector3; tgt: THREE.Vector3 } {
    const h = fit(homePts(), opts.phone ? EL_PHONE : EL_HOME, 0);
    homeDist = h.dist;
    controls.maxDistance = homeDist * 1.4;
    scene.fog = new THREE.Fog(0x140e08, homeDist * 1.05, homeDist * 2.6);
    if (!code) return h;
    // the country and Zayed where he will stand, from a little higher and turned a little toward the country; never closer than
    // about two thirds of the home shot (a gentle move, not a flight away from him)
    const c = countries.find((k) => k.code === code)!, b = c.box, zx = guideX(code), pts = [...guide.box(zx)];
    for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) pts.push(new THREE.Vector3(x, GCC_DEPTH + 0.4, z));
    const m = COUNTRIES.find((k) => k.code === code)!, [lx] = project(m.label[0], m.label[1]);
    const az = THREE.MathUtils.clamp(((lx - HOME_X) / TW) * 0.2, -0.06, 0.06), el = opts.phone ? EL_PHONE + 0.04 : EL_SEL;
    let s = fit(pts, el, az);
    if (s.dist < homeDist * 0.84) s = fit(pts, el, az, homeDist * 0.84);
    if (s.dist > homeDist) s = fit(pts, el, az, homeDist);
    return s;
  }
  let flight: { t: number; d: number; p0: THREE.Vector3; p1: THREE.Vector3; t0: THREE.Vector3; t1: THREE.Vector3; done: () => void } | null = null;
  let current: Code | null = null, call = false;
  const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function fly(s: { pos: THREE.Vector3; tgt: THREE.Vector3 }, d: number): Promise<void> {
    if (flight) { const f = flight; flight = null; f.done(); }
    if (opts.reducedMotion || d === 0) { camera.position.copy(s.pos); controls.target.copy(s.tgt); controls.update(); return Promise.resolve(); }
    return new Promise((resolve) => { flight = { t: 0, d, p0: camera.position.clone(), p1: s.pos, t0: controls.target.clone(), t1: s.tgt, done: resolve }; });
  }
  function callShotOf(): { pos: THREE.Vector3; tgt: THREE.Vector3 } {
    // the live call on a phone: Zayed and the far third of the table
    const zx = guide.target(), pts = [...guide.box(zx), new THREE.Vector3(zx - TW * 0.22, TOP_Y, tz0 + TD * 0.28), new THREE.Vector3(zx + TW * 0.22, TOP_Y, tz0 + TD * 0.28)];
    return fit(pts, EL_HOME * 0.8, 0);
  }
  let refit = false;
  function present(code: Code | null, o: { duration?: number } = {}): Promise<void> {
    current = code; refit = false;
    const walk = guide.slideTo(guideX(code));
    guide.face(0);
    const s = call ? callShotOf() : shot(code);
    const cam = fly(s, o.duration ?? 1.6);
    return Promise.all([walk, cam]).then(() => { if (current === code && code) { const [lx] = project(...COUNTRIES.find((k) => k.code === code)!.label); guide.face(Math.sign(lx - guide.x()) * Math.min(1, Math.abs(lx - guide.x()) / 3)); } });
  }

  /* ---------- size, insets ---------- */
  let composer: EffectComposer | null = null;
  if (!opts.phone) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.45, 0.72));
  }
  let outputAdded = false, lastW = 0, lastH = 0;
  function targetOffset() {
    const rtl = document.documentElement.dir === "rtl";
    // positive = the free part's centre is to the right of the canvas centre
    const shiftRight = (rtl ? insets.end - insets.start : insets.start - insets.end) / 2;
    off.tx = -shiftRight; off.ty = (insets.bottom - insets.top) / 2;
  }
  function applyOffset() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    if (Math.abs(off.x) > 0.25 || Math.abs(off.y) > 0.25) camera.setViewOffset(w, h, off.x, off.y, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h;
    targetOffset(); off.x = off.tx; off.y = off.ty; applyOffset();
    res.set(w, h);
    // a new size: the same shot, fitted again
    if ((w !== lastW || h !== lastH) && lastW) { if (!flight) fly(call ? callShotOf() : shot(current), 0); }
    lastW = w; lastH = h;
  }
  const ro = new ResizeObserver(resize); ro.observe(container); resize();

  /* ---------- screen positions ---------- */
  const v = new THREE.Vector3();
  function toScreen(p: THREE.Vector3) {
    v.copy(p).project(camera);
    const w = container.clientWidth, h = container.clientHeight;
    return { x: (v.x * 0.5 + 0.5) * w, y: (-v.y * 0.5 + 0.5) * h, visible: v.z < 1 && v.z > -1 };
  }
  function guideRect(): Rect {
    const r = { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 };
    for (const p of guide.box()) { const s = toScreen(p); r.x0 = Math.min(r.x0, s.x); r.x1 = Math.max(r.x1, s.x); r.y0 = Math.min(r.y0, s.y); r.y1 = Math.max(r.y1, s.y); }
    return r;
  }
  function front() {
    // the apron's face; when a closer shot leaves it under the screen's edge, the bottom of the free part instead
    const y = TOP_Y - SLAB - APRON * 0.45, a = toScreen(new THREE.Vector3(ox0 + APRON_IN, y, oz1 - APRON_IN)), b = toScreen(new THREE.Vector3(ox1 - APRON_IN, y, oz1 - APRON_IN));
    const F = free(), sy = (a.y + b.y) / 2, under = sy > F.h - 34;
    const fx = under ? (F.x0 + F.x1) / 2 : Math.min(F.x1 - 120, Math.max(F.x0 + 120, (a.x + b.x) / 2));
    return { x: fx, y: under ? F.h - 34 : sy, w: Math.abs(b.x - a.x) };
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
      x.el.style.display = s.visible && dist > homeDist * 0.4 ? "" : "none";
    }
  }

  /* ---------- loop ---------- */
  const ticks: Array<(dt: number, time: number) => void> = [];
  let raf = 0, last = performance.now(), time = 0, first = true, settle = opts.phone ? 2 : 0;
  function frame(now = performance.now()) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(Math.max(0, (now - last) / 1000), DT_CAP); last = now; time += dt;
    if (Math.abs(off.x - off.tx) > 0.25 || Math.abs(off.y - off.ty) > 0.25) {
      const k = opts.reducedMotion ? 1 : Math.min(1, dt * 4); off.x += (off.tx - off.x) * k; off.y += (off.ty - off.y) * k; applyOffset();
    }
    if (refit) { refit = false; fly(call ? callShotOf() : shot(current), first ? 0 : 0.9); }
    if (flight) {
      flight.t += dt / flight.d;
      const k = ease(Math.min(1, flight.t));
      camera.position.lerpVectors(flight.p0, flight.p1, k);
      camera.position.y += Math.sin(Math.PI * k) * flight.p0.distanceTo(flight.p1) * 0.05;   // a gentle arc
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
    guide.tick(dt, time, camera);
    // a phone: his box leans with him (presenter.ts), and his lean follows the camera: the first shot is fitted again, at once,
    // once he has turned and leant toward it
    if (settle > 0 && !flight) { settle--; fly(call ? callShotOf() : shot(current), 0); guide.tick(0, time, camera); }
    ticks.forEach((f) => f(dt, time));
    if (composer) {
      if (!outputAdded) { composer.addPass(new OutputPass()); outputAdded = true; }
      composer.render(dt);
    } else {
      renderer.render(scene, camera);
    }
    placeLabels();
    if (first) { first = false; setTimeout(loadTextures, 60); }
  }
  fly(shot(null), 0);
  frame();

  return {
    scene, camera, renderer,
    select(c) { selected = c; style(); },
    setEco(e) { eco = e; style(); },
    present, toScreen,
    onPick(f) { pickCbs.push(f); },
    addTick(f) { ticks.push(f); },
    setInsets(p) {
      const same = p.start === insets.start && p.end === insets.end && p.top === insets.top && p.bottom === insets.bottom;
      insets = p; targetOffset(); if (opts.reducedMotion) { off.x = off.tx; off.y = off.ty; applyOffset(); }
      if (!same) refit = true;   // the shot is fitted again on the next frame, unless a new shot is asked for first
    },
    setPins,
    size: () => ({ w: container.clientWidth, h: container.clientHeight }),
    relabel,
    guideRect,
    guideHead() { const s = toScreen(guide.head()); return { x: s.x, y: s.y }; },
    front,
    guideTalking(on) { guide.talking(on); },
    guideFace(c) {
      if (!c) { guide.face(0); return; }
      const [lx] = project(...COUNTRIES.find((k) => k.code === c)!.label); guide.face(Math.sign(lx - guide.x()));
    },
    guideWalking: () => guide.isWalking(),
    setLive(on) { guide.setLive(on); },
    callShot(on) { if (call === on) return; call = on; fly(on ? callShotOf() : shot(current), 1.2); },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); controls.dispose(); composer?.dispose(); guide.dispose(); envTex?.dispose(); renderer.dispose(); renderer.domElement.remove(); labelsEl.innerHTML = ""; },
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
