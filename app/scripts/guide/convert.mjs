// Rocketbox Business_Male_02 (MIT) FBX → GLB: geometry, skin, the clips we use. Textures are converted separately (Pillow).
// Everything is parsed as data with three.js in Node; no downloaded program is run.
import fs from "node:fs";
const A = new URL("../../node_modules/three/", import.meta.url).href;   // the pinned three.js of this app
const THREE = await import(A + "build/three.module.js");
THREE.TextureLoader.prototype.load = function (url) { const t = new THREE.Texture(); t.name = url; return t; };
const { FBXLoader } = await import(A + "examples/jsm/loaders/FBXLoader.js");
const { GLTFExporter } = await import(A + "examples/jsm/exporters/GLTFExporter.js");
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend && this.onloadend(); this.onload && this.onload(); }); } readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = "data:" + (b.type || "application/octet-stream") + ";base64," + Buffer.from(r).toString("base64"); this.onloadend && this.onloadend(); this.onload && this.onload(); }); } };
const DL = process.argv[2], OUT = process.argv[3];
const load = (f) => { const buf = fs.readFileSync(f); return new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), ""); };
const avatar = load(DL + "/Business_Male_02.fbx");
const names = new Set(); avatar.traverse((o) => { if (o.isBone) names.add(o.name); });
const CLIPS = [ // [file, name, from s, to s, strip root xz]
  ["m_idle_neutral_01", "Idle", 0, 11.6, false],
  ["m_walk_neutral_01", "Walk", 0, 1.2, true],
  ["m_gestic_presentation_left_01", "PresentL", 0, 6, false],
  ["m_gestic_presentation_right_01", "PresentR", 0, 7, false],
  ["m_gestic_talk_neutral_01", "Talk", 0, 12, false],
  ["m_work_table", "Table", 0, 6.5, false],
];
const clips = [];
for (const [f, nm, t0, t1, strip] of CLIPS) {
  if (!fs.existsSync(`${DL}/anim/${f}.max.fbx`)) continue;
  const c = load(`${DL}/anim/${f}.max.fbx`).animations[0];
  const tracks = [];
  for (const tr of c.tracks) {
    const [bone, prop] = tr.name.split(".");
    if (!names.has(bone) || prop === "scale") continue;
    if (prop === "position" && bone !== "Bip01") continue;
    if (strip && bone === "Bip01" && prop === "position") { const v = tr.values; for (let i = 0; i < v.length; i += 3) { v[i] = 0; v[i + 2] = 0; } }
    tracks.push(tr);
  }
  let clip = new THREE.AnimationClip(nm, -1, tracks);
  clip = THREE.AnimationUtils.subclip(clip, nm, Math.round(t0 * 30), Math.round(Math.min(t1, c.duration) * 30), 30);
  clip.optimize();
  clips.push(clip);
  console.log(nm, clip.duration.toFixed(2), clip.tracks.length, "tracks", clip.tracks.reduce((s, t) => s + t.times.length, 0), "keys");
}
avatar.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map((m) => new THREE.MeshStandardMaterial({ name: m.name })); o.material = Array.isArray(o.material) ? nm : nm[0]; } });
avatar.animations = clips;
const drop = []; avatar.traverse((o) => { if (o.isLight) drop.push(o); }); drop.forEach((o) => o.removeFromParent());
avatar.scale.setScalar(0.01);   // centimetres → metres
const ex = new GLTFExporter();
const glb = await ex.parseAsync(avatar, { binary: true, animations: clips, onlyVisible: false });
fs.writeFileSync(OUT, Buffer.from(glb));
console.log("wrote", OUT, fs.statSync(OUT).size);
