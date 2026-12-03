// One-off asset conversion (run by hand, not part of the build):
//   node scripts/convert-guide.mjs <Smooth_Male_Suit.fbx> public/models/guide.glb
// Converts Quaternius' CC0 "Animated Men" suit character (FBX) to a small GLB with only the Idle and Walk clips, using the
// FBXLoader and GLTFExporter of the pinned three.js package (no external converter binary). The FBX is parsed as data.
import fs from "node:fs";
import * as THREE from "three";
import { FBXLoader } from "three/examples/jsm/loaders/FBXLoader.js";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { mergeGroups, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const [, , input, output] = process.argv;
if (!input || !output) { console.error("usage: node scripts/convert-guide.mjs <in.fbx> <out.glb>"); process.exit(1); }

// Node has no DOM: textures are not needed (the suit uses flat colours), so texture loads return an empty texture.
THREE.TextureLoader.prototype.load = function () { return new THREE.Texture(); };
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend && this.onloadend(); }); } readAsDataURL(b) { b.arrayBuffer().then((r) => { this.result = "data:application/octet-stream;base64," + Buffer.from(r).toString("base64"); this.onloadend && this.onloadend(); }); } };

const buf = fs.readFileSync(input);
const root = new FBXLoader().parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), "");
const keep = (n) => /Man_Idle$|Man_Walk$/.test(n);
const clips = root.animations.filter((c) => keep(c.name)).map((c) => { c.name = /Idle/.test(c.name) ? "Idle" : "Walk"; return c; });
console.log("clips in file:", root.animations.map((c) => c.name).join(", "), "→ kept:", clips.map((c) => c.name).join(", "));

// The FBX colours come out far too dark through FBXLoader, so the suit is given its colours here by material name (a charcoal
// suit, white shirt details, a gold tie in the platform's colours). Geometry: the FBX groups of one material are merged and the
// vertices welded (FBXLoader gives a non-indexed mesh), which makes the file several times smaller without changing the shape.
const COL = { Shirt: 0x2b303b, Pants: 0x23272f, Eyes: 0x141414, Skin: 0xc8976b, Hair: 0x2a201b, Details: 0xf1efe9, TieTexture: 0xc9a24a };
root.traverse((o) => {
  if (!o.isMesh) return;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const out = mats.map((m) => new THREE.MeshStandardMaterial({ name: m.name, color: new THREE.Color(COL[m.name] ?? 0x888888), roughness: m.name === "TieTexture" ? 0.45 : 0.75, metalness: m.name === "TieTexture" ? 0.25 : 0.02 }));
  o.material = Array.isArray(o.material) ? out : out[0];
  let g = o.geometry;
  const before = g.attributes.position.count;
  if (g.groups.length > 1) g = mergeGroups(g);
  g.deleteAttribute("uv"); // no textures
  const groups = g.groups.slice();
  g = mergeVertices(g, 1e-4);
  if (!g.groups.length && groups.length) groups.forEach((gr) => g.addGroup(gr.start, gr.count, gr.materialIndex));
  o.geometry = g;
  console.log("mesh", o.name, "vertices", before, "→", g.attributes.position.count, "groups", g.groups.length);
});
const exp = new GLTFExporter();
const glb = await exp.parseAsync(root, { binary: true, animations: clips, onlyVisible: true });
fs.writeFileSync(output, Buffer.from(glb));
console.log("wrote", output, fs.statSync(output).size, "bytes");
