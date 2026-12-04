// The SEO checks of the built site (run by scripts/build-site.sh after seo/build.mjs; offline, read-only):
//   node seo/check.mjs <site dir>          exit 1 on any error; SCHEMA_ORG=<schemaorg-current-https.jsonld> also checks every
//                                          JSON-LD type and property against the schema.org vocabulary file
// Checks: every registry page exists in Arabic and English; title and description present and unique; exactly one H1 (in the static
// HTML); canonical = the page's own URL on https://www.madeingcc.org; hreflang ar/en/x-default reciprocal; every sitemap URL is a
// built, indexable page whose canonical is that URL; robots.txt; no broken internal link; JSON-LD parses, uses the expected types
// and none of the forbidden claims; no Arabic in the English pages' text and no English-only blocks in the Arabic ones; images with
// alt, width and height; outbound links only to the national platforms (registration links = the snapshot's); no Egypt in the pages.
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, pages, pathOf, urlOf } from "./meta.mjs";
import { LIVE } from "./countries.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..");
const OUT = resolve(process.argv[2] || join(ROOT, "site-dist"));
const snap = JSON.parse(readFileSync(join(ROOT, "app/public/data/snapshot.json"), "utf8"));
const reg = pages(snap);
const errors = [], notes = [];
const err = (m) => errors.push(m);
let V = null; // the schema.org vocabulary (SCHEMA_ORG)

const fileFor = (path) => { let p = decodeURIComponent(path.split("#")[0].split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = join(OUT, p); if (existsSync(f) && statSync(f).isDirectory()) return join(f, "index.html"); return f; };
const read = (f) => readFileSync(f, "utf8");
const attr = (tag, a) => { const m = new RegExp(`\\s${a}="([^"]*)"`, "i").exec(tag); return m ? m[1].replace(/&amp;/g, "&").replace(/&quot;/g, '"') : null; };
const tags = (html, re) => [...html.matchAll(re)].map((m) => m[0]);
const AR_RE = /[؀-ۿ]/;
const visible = (html) => html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<head[\s\S]*?<\/head>/i, " ");
const stripLang = (html, lang) => html.replace(new RegExp(`<(\\w+)[^>]*\\slang="${lang}"[^>]*>[\\s\\S]*?<\\/\\1>`, "g"), " ");
const text = (html) => html.replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();

// ---------- the registry pages ----------
const seenTitle = new Map(), seenDesc = new Map();
const OUT_HOSTS = new Set(LIVE.map((c) => new URL(c.url).host).concat(["gcctendersgate.org", "gccstat.org"]));
const REGISTER = new Set(LIVE.map((c) => snap.countries[c.code].links.register));
const pagesHtml = [];
for (const p of reg) for (const lang of ["ar", "en"]) {
  const path = pathOf(p, lang), f = fileFor(path), url = urlOf(p, lang);
  if (!existsSync(f)) { err(`${path}: missing`); continue; }
  const html = read(f); pagesHtml.push([path, html, lang, p]);
  const title = (/<title>([^<]*)<\/title>/.exec(html) || [])[1];
  const desc = attr(tags(html, /<meta name="description"[^>]*>/g)[0] || "", "content");
  if (!title) err(`${path}: no <title>`); if (!desc) err(`${path}: no meta description`);
  if ((html.match(/<title>/g) || []).length !== 1) err(`${path}: ${(html.match(/<title>/g) || []).length} <title> tags`);
  if (title) { if (seenTitle.has(title)) err(`${path}: title also on ${seenTitle.get(title)}`); seenTitle.set(title, path); }
  if (desc) { if (seenDesc.has(desc)) err(`${path}: description also on ${seenDesc.get(desc)}`); seenDesc.set(desc, path); }
  if (title && title.length > 75) notes.push(`${path}: title is ${title.length} characters`);
  if (desc && (desc.length < 70 || desc.length > 200)) notes.push(`${path}: description is ${desc.length} characters`);
  const h1 = (html.match(/<h1[\s>]/g) || []).length; if (h1 !== 1) err(`${path}: ${h1} H1`);
  const htmlTag = /<html[^>]*>/.exec(html)[0];
  if (attr(htmlTag, "lang") !== lang) err(`${path}: <html lang="${attr(htmlTag, "lang")}">`);
  if (attr(htmlTag, "dir") !== (lang === "ar" ? "rtl" : "ltr")) err(`${path}: <html dir="${attr(htmlTag, "dir")}">`);
  const can = tags(html, /<link rel="canonical"[^>]*>/g);
  if (can.length !== 1 || attr(can[0], "href") !== url) err(`${path}: canonical ${can.map((c) => attr(c, "href")).join(",") || "missing"} ≠ ${url}`);
  const robots = attr(tags(html, /<meta name="robots"[^>]*>/g)[0] || "", "content") || "";
  if (tags(html, /<meta name="robots"[^>]*>/g).length !== 1) err(`${path}: ${tags(html, /<meta name="robots"[^>]*>/g).length} robots tags`);
  if (p.index !== !/noindex/.test(robots)) err(`${path}: robots "${robots}" but the registry says index=${p.index}`);
  if (p.index) {
    const alts = Object.fromEntries(tags(html, /<link rel="alternate" hreflang="[^"]+"[^>]*>/g).map((t) => [attr(t, "hreflang"), attr(t, "href")]));
    if (alts.ar !== urlOf(p, "ar") || alts.en !== urlOf(p, "en") || alts["x-default"] !== urlOf(p, "ar")) err(`${path}: hreflang ${JSON.stringify(alts)}`);
  }
  for (const pr of ["og:title", "og:description", "og:url", "og:image"]) if (!new RegExp(`<meta property="${pr}" content="[^"]+"`).test(html)) err(`${path}: no ${pr}`);
  if (!/<meta name="twitter:card"/.test(html)) err(`${path}: no twitter:card`);
  // JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!blocks.length) err(`${path}: no JSON-LD`);
  for (const b of blocks) {
    let j; try { j = JSON.parse(b); } catch (e) { err(`${path}: JSON-LD does not parse: ${e.message}`); continue; }
    ldCheck(j, path, p, url);
  }
  // images
  for (const t of tags(visible(html), /<img\b[^>]*>/g)) { if (attr(t, "alt") === null || !attr(t, "width") || !attr(t, "height")) err(`${path}: image without alt/width/height: ${t.slice(0, 90)}`); }
  // language of the visible text
  const body = visible(html);
  if (lang === "en") {
    const t = text(stripLang(body, "ar"));
    const m = t.match(/[^\s]*[؀-ۿ][^\s]*/g);
    if (m) err(`${path}: Arabic in the English page: ${[...new Set(m)].slice(0, 6).join(" ")}`);
  } else {
    for (const blk of stripLang(body, "en").match(/<(p|li|h1|h2|h3|td|dd|th|summary)\b[^>]*>[\s\S]*?<\/\1>/g) || []) {
      const t = text(blk); const words = t.match(/[A-Za-z]{2,}/g) || [];
      if (words.length >= 4 && !AR_RE.test(t)) err(`${path}: English-only block in the Arabic page: «${t.slice(0, 80)}»`);
    }
  }
  // outbound links
  for (const t of tags(body, /<a\b[^>]*>/g)) {
    const href = attr(t, "href"); if (!href || !/^https?:/.test(href)) continue;
    const h = new URL(href).host;
    if (!OUT_HOSTS.has(h)) err(`${path}: outbound link to ${h}`);
    if (attr(t, "data-track") === "registration_click" && !REGISTER.has(href)) err(`${path}: registration CTA to ${href}`);
  }
  if (!/data-track="registration_click"/.test(body) && /^c-(?!BH)/.test(p.key)) err(`${path}: a country page without a registration CTA`);
}

// ---------- every HTML file of the site (the app and the framework's own included): internal links resolve ----------
const all = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) walk(f); else if (e.name.endsWith(".html")) all.push(f); } })(OUT);
let links = 0;
for (const f of all) {
  const html = read(f), rel = "/" + relative(OUT, f);
  if (rel.startsWith("/explore/")) continue; // the app's links are relative to its base and checked by its own build
  for (const t of tags(visible(html), /<a\b[^>]*>/g)) {
    const href = attr(t, "href"); if (!href || !href.startsWith("/") || href.startsWith("//")) continue;
    links++; if (!existsSync(fileFor(href))) err(`${rel}: broken link ${href}`);
  }
}

// ---------- sitemap and robots ----------
const sm = existsSync(join(OUT, "sitemap.xml")) ? read(join(OUT, "sitemap.xml")) : (err("no sitemap.xml"), "");
const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
for (const loc of locs) {
  if (!loc.startsWith(SITE.origin + "/")) { err(`sitemap: ${loc} is not on ${SITE.origin}`); continue; }
  const f = fileFor(loc.slice(SITE.origin.length));
  if (!existsSync(f)) { err(`sitemap: ${loc} → no file`); continue; }
  const html = read(f);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) err(`sitemap: ${loc} is noindex`);
  if (attr(tags(html, /<link rel="canonical"[^>]*>/g)[0] || "", "href") !== loc) err(`sitemap: ${loc} has another canonical`);
}
if (new Set(locs).size !== locs.length) err("sitemap: duplicate URLs");
if (!/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/.test(sm)) err("sitemap: no lastmod");
const robots = existsSync(join(OUT, "robots.txt")) ? read(join(OUT, "robots.txt")) : "";
if (!robots.includes(`Sitemap: ${SITE.origin}/sitemap.xml`) || !/Disallow: \/api\//.test(robots) || /Disallow: \/\s*$/m.test(robots)) err("robots.txt is not as expected");
if (!existsSync(join(OUT, "404.html")) || !/noindex/.test(read(join(OUT, "404.html")))) err("404.html missing or indexable");

// ---------- Egypt (Egypt is not part of Made in GCC) ----------
const EG = /(^|[^؀-ۿ])(مصر|مصري|مصرية|المصري|المصرية)([^؀-ۿ]|$)|\bEgypt/;
for (const [path, html] of pagesHtml) if (EG.test(text(visible(html))) || EG.test(html)) err(`${path}: mentions Egypt`);
const egypt = [];
(function walk(d) { for (const e of readdirSync(d, { withFileTypes: true })) { const f = join(d, e.name); if (e.isDirectory()) walk(f); else if (/\.(html|json|js|txt|xml|css)$/.test(e.name) && statSync(f).size < 8e6 && EG.test(read(f))) egypt.push("/" + relative(OUT, f)); } })(OUT);

// ---------- JSON-LD ----------
function ldCheck(j, path, p, url) {
  if (j["@context"] !== "https://schema.org") err(`${path}: JSON-LD @context ${j["@context"]}`);
  const nodes = j["@graph"] || [j];
  const types = nodes.map((n) => n["@type"]);
  for (const t of ["Organization", "WebSite"]) if (!types.includes(t)) err(`${path}: JSON-LD without ${t}`);
  const page = nodes.find((n) => n["@id"] === url + "#webpage");
  if (!page) err(`${path}: JSON-LD without its WebPage node`); else {
    if (page["@type"] !== p.type) err(`${path}: page type ${page["@type"]} ≠ ${p.type}`);
    for (const k of ["name", "description", "url", "inLanguage", "isPartOf"]) if (!page[k]) err(`${path}: WebPage without ${k}`);
    if (p.type === "FAQPage" && !(page.mainEntity || []).length) err(`${path}: FAQPage without questions`);
    if (p.type === "FAQPage") { const html = read(fileFor(pathOf(p, page.inLanguage))); for (const q of page.mainEntity) if (!html.includes(q.name.replace(/&/g, "&amp;"))) err(`${path}: FAQ question not visible: ${q.name}`); }
  }
  if (p.key !== "home" && !nodes.some((n) => n["@type"] === "BreadcrumbList")) err(`${path}: no BreadcrumbList`);
  const FORBID = /"(aggregateRating|review|award|address|telephone|email|foundingDate|memberOf|parentOrganization|hasCredential|sameAs)"/;
  if (FORBID.test(JSON.stringify(j))) err(`${path}: JSON-LD has a forbidden claim: ${FORBID.exec(JSON.stringify(j))[1]}`);
  for (const m of JSON.stringify(j).matchAll(/"(?:url|item|@id)":"([^"]+)"/g)) if (!/^https:\/\//.test(m[1])) err(`${path}: JSON-LD relative URL ${m[1]}`);
  if (process.env.SCHEMA_ORG) vocab(j, path);
}
function vocab(j, path) {
  if (!V) {
    const g = JSON.parse(read(process.env.SCHEMA_ORG))["@graph"]; V = { cls: new Map(), props: new Map() };
    const ids = (x) => (x ? (Array.isArray(x) ? x : [x]).map((y) => y["@id"]) : []);
    for (const n of g) { const t = [].concat(n["@type"]); if (t.includes("rdfs:Class")) V.cls.set(n["@id"], ids(n["rdfs:subClassOf"])); if (t.includes("rdf:Property")) V.props.set(n["@id"], ids(n["schema:domainIncludes"])); }
  }
  const sup = (c, acc = new Set()) => { if (acc.has(c)) return acc; acc.add(c); for (const s of V.cls.get(c) || []) sup(s, acc); return acc; };
  const walk = (n) => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!n || typeof n !== "object") return;
    if (n["@type"]) {
      const c = "schema:" + n["@type"];
      if (!V.cls.has(c)) err(`${path}: schema.org has no type ${n["@type"]}`);
      const chain = sup(c);
      for (const k of Object.keys(n)) if (!k.startsWith("@")) {
        const dom = V.props.get("schema:" + k);
        if (!dom) err(`${path}: schema.org has no property ${k}`);
        else if (!dom.some((d) => chain.has(d))) err(`${path}: ${k} is not a property of ${n["@type"]}`);
      }
    }
    for (const [k, v] of Object.entries(n)) if (k !== "@context") walk(v);
  };
  walk(j["@graph"] || j);
}

console.log(`seo check: ${reg.length * 2} registry pages, ${all.length} HTML files, ${links} internal links, ${locs.length} sitemap URLs${process.env.SCHEMA_ORG ? ", JSON-LD checked against the schema.org vocabulary" : ""}`);
if (egypt.length) console.log("files that mention Egypt (none may be a generated page): " + egypt.join(", "));
for (const n of notes) console.log("note: " + n);
if (errors.length) { console.error(errors.map((e) => "ERROR " + e).join("\n")); console.error(`seo check: ${errors.length} error(s)`); process.exit(1); }
console.log("seo check: 0 errors");
