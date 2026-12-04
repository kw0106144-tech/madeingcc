// The last step of scripts/build-site.sh: protects the assembled site before it is uploaded (owner 2026-12-04, firewall of Made in GCC).
//   1. /protect/guard.js + guard.css (the anti-copy guard) are copied in and loaded by EVERY HTML page (a <link> and a deferred
//      <script> right before </head>, with ?v=<content hash>); the page text itself is never changed.
//   2. _headers (security/_headers): no framing, nosniff, HSTS, referrer and permissions policy, no cross-origin reads of the data.
//   3. No source: every *.map is deleted and the sourceMappingURL comments are removed; the build stops when a repository file
//      (dot files such as .git / .env, package*.json, tsconfig, TypeScript sources, src/ or node_modules/) is in the folder.
// Usage: node security/harden.mjs <site dir>
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, unlinkSync, statSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2];
if (!OUT || !existsSync(OUT) || !statSync(OUT).isDirectory()) { console.error("usage: node security/harden.mjs <site dir>"); process.exit(2); }

function walk(dir, list = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, list); else list.push(p);
  }
  return list;
}
const hash = (buf) => createHash("sha256").update(buf).digest("hex").slice(0, 10);

// 3. repository files never ship (checked before anything is written)
const bad = [];
for (const p of walk(OUT)) {
  const rel = relative(OUT, p).split("\\").join("/");
  const parts = rel.split("/"), name = parts[parts.length - 1];
  if (parts.some((s) => s.startsWith(".") && s !== ".well-known")) bad.push(rel);
  else if (parts.includes("node_modules") || parts.includes("src")) bad.push(rel);
  else if (/^(package(-lock)?\.json|tsconfig.*\.json|next\.config\.\w+|vite\.config\.\w+|wrangler\.toml)$/i.test(name)) bad.push(rel);
  else if (/\.(tsx?|mts|cts|py|sh|pem|key|sql)$/i.test(name) && !/\.d\.ts$/.test(name)) bad.push(rel);
}
if (bad.length) { console.error("repository files in the site folder, refused:\n  " + bad.slice(0, 30).join("\n  ")); process.exit(1); }

let maps = 0, stripped = 0;
for (const p of walk(OUT)) {
  if (p.endsWith(".map")) { unlinkSync(p); maps++; continue; }
  if (/\.(m?js|css)$/.test(p)) {
    const s = readFileSync(p, "utf8");
    const t = s.replace(/\n?\/\/[#@] sourceMappingURL=[^\n]*\s*$/, "").replace(/\n?\/\*[#@] sourceMappingURL=[^*]*\*\/\s*$/, "");
    if (t !== s) { writeFileSync(p, t); stripped++; }
  }
}

// 1. the guard
mkdirSync(join(OUT, "protect"), { recursive: true });
const v = {};
for (const f of ["guard.js", "guard.css"]) {
  const src = join(HERE, f);
  copyFileSync(src, join(OUT, "protect", f));
  v[f] = hash(readFileSync(src));
}
const TAG = `<link rel="stylesheet" href="/protect/guard.css?v=${v["guard.css"]}"><script src="/protect/guard.js?v=${v["guard.js"]}" defer></script>`;
let pages = 0;
for (const p of walk(OUT)) {
  if (!p.endsWith(".html")) continue;
  const s = readFileSync(p, "utf8");
  if (s.includes("/protect/guard.js")) { pages++; continue; }
  const i = s.search(/<\/head\s*>/i);
  let t;
  if (i >= 0) t = s.slice(0, i) + TAG + s.slice(i);
  else { const b = s.search(/<body[^>]*>/i); t = b >= 0 ? s.replace(/<body[^>]*>/i, (m) => m + TAG) : TAG + s; }
  writeFileSync(p, t); pages++;
}

// 2. headers (appended after any _headers the parts already ship)
const H = readFileSync(join(HERE, "_headers"), "utf8");
const hp = join(OUT, "_headers");
writeFileSync(hp, (existsSync(hp) ? readFileSync(hp, "utf8").trimEnd() + "\n\n" : "") + H);

const left = walk(OUT).filter((p) => p.endsWith(".map")).length;
if (left) { console.error("source maps left: " + left); process.exit(1); }
console.log(`hardened: guard on ${pages} page(s), ${maps} source map(s) deleted, ${stripped} sourceMappingURL comment(s) removed, _headers written`);
