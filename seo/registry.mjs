// Prints the central SEO registry (seo/meta.mjs) as JSON, for docs/seo/make-keyword-map.py:  node seo/registry.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pages, pathOf } from "./meta.mjs";
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const snap = JSON.parse(readFileSync(join(root, "app/public/data/snapshot.json"), "utf8"));
console.log(JSON.stringify(pages(snap).map((p) => ({ key: p.key, index: p.index, ar: { path: pathOf(p, "ar"), title: p.title[0], desc: p.desc[0] }, en: { path: pathOf(p, "en"), title: p.title[1], desc: p.desc[1] } }))));
