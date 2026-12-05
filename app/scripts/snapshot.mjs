// Snapshot of the five national «Made in» platforms (first-party, authorised sources) for the MADE IN GCC prototype.
//   node scripts/snapshot.mjs            (npm run snapshot)  →  public/data/snapshot.json
// Reads each platform's own repository (data/*.js) and counts the records WITH THE PLATFORM'S OWN CODE, so every number here is
// the number that platform prints:
//   factories  = the companies its factory directory lists (pages.part.py FAC_DIR_JS, or data/lists.js MIGLIST.dir() on the
//                Saudi platform) — the same rule as its site.py N_DIR;
//   products   = every product of its market (data/oldprod.js MIGOLDP: members' products and the public-source rows
//                of directory companies, emptied slots not counted);
//   tenders / RFQs = the merged list of its tenders / RFQ page (oldlists.part.py OL_JS: data/real.js REAL.tenders + the platform's
//                own lists, repeats removed), local market only, OPEN = closing date strictly after today's local date;
//   projects   = data/projects.js MIG.PROJECTS_REAL (each with its published source);
//   sectors    = the sector of every directory company, the 6 most frequent.
// Public fields only: the platforms lock the issuing entity, values, documents, official links and RFQ details for members
// (tools/opps_split.mjs, tools/lock_split.mjs). Nothing of those is read into the snapshot, nor any phone, e-mail or address.
// Repository paths can be overridden: MIG_REPO_SA, MIG_REPO_AE, MIG_REPO_QA, MIG_REPO_OM, MIG_REPO_KW. MIG_TODAY=YYYY-MM-DD sets
// "today" (default: each country's local date now).
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const OUT = path.join(ROOT, "public/data/snapshot.json");
const H = "/home/user/";

const COUNTRIES = [
  { code: "SA", repo: process.env.MIG_REPO_SA || H + "madeinsaudigate-git", site: "https://madeinsaudigate.com/", tz: 3, platform_ar: "منصة صنع في السعودية", platform_en: "Made in Saudi Gate", dir: "sa", pilot: true },
  { code: "AE", repo: process.env.MIG_REPO_AE || H + "madeinuaegate", site: "https://madeinuaegate.ae/", tz: 4, platform_ar: "منصة صنع في الإمارات", platform_en: "Made in UAE Gate", dir: "generic", pilot: true },
  { code: "QA", repo: process.env.MIG_REPO_QA || H + "madeinqatargate", site: "https://madeinqatargate.pages.dev/", tz: 3, platform_ar: "منصة صنع في قطر", platform_en: "Made in Qatar Gate", dir: "generic" },
  { code: "KW", repo: process.env.MIG_REPO_KW || H + "madeinkuwaitgate", site: "https://www.madeinkuwaitgate.com/", tz: 3, platform_ar: "منصة صنع في الكويت", platform_en: "Made in Kuwait Gate", dir: "generic" },
  { code: "OM", repo: process.env.MIG_REPO_OM || H + "madeinomangate", site: "https://www.madeinomangate.com/", tz: 4, platform_ar: "منصة صنع في عمان", platform_en: "Made in Oman Gate", dir: "generic" },
  { code: "BH", repo: null, platform_ar: "منصة صنع في البحرين", platform_en: "Made in Bahrain Gate" },
];
const SAMPLES = 6;
const OUT_INDEX = path.join(ROOT, "public/data/search-index.json");
const NATIONWIDE = "على مستوى الدولة";

const todayAt = (tz) => process.env.MIG_TODAY || new Date(Date.now() + tz * 36e5).toISOString().slice(0, 10);
const die = (m) => { console.error("snapshot: " + m); process.exit(1); };

/* the value of a top-level string assignment of a Python part file, read with Python's own parser (never executed) */
function pyString(file, name) {
  const code = "import ast,sys\nt=ast.parse(open(sys.argv[1],encoding='utf-8').read())\nfor n in t.body:\n if isinstance(n,ast.Assign) and any(getattr(x,'id',None)==sys.argv[2] for x in n.targets) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,str):\n  sys.stdout.write(n.value.value);break\nelse: sys.exit(3)";
  try { return execFileSync("python3", ["-I", "-c", code, file, name], { encoding: "utf8", maxBuffer: 64 << 20 }); }
  catch { die(`${name} not found in ${file}`); }
}
function box() { const b = {}; b.window = b; b.MIG = {}; b.MIGLOCK = { fill() {}, on: false, open() { return false; }, mask() { return ""; } }; b.console = { log() {}, warn() {}, error() {} }; vm.createContext(b); return b; }
function load(b, repo, files) {
  for (const f of files) {
    const p = path.join(repo, "data", f + ".js");
    if (!fs.existsSync(p)) continue;
    try { vm.runInContext(fs.readFileSync(p, "utf8"), b, { filename: p }); } catch (e) { die(`could not load ${p}: ${e.message}`); }
  }
}
function dictionary(repo) {
  const p = path.join(repo, "data/i18n-en.js");
  if (!fs.existsSync(p)) return {};
  const s = fs.readFileSync(p, "utf8"), i = s.indexOf("window.I18N_EN=");
  try { return JSON.parse(s.slice(i + 15).trim().replace(/;\s*$/, "")); } catch { return {}; }
}
function git(repo, args) { try { return execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim(); } catch { return ""; } }
const AR = /[؀-ۿ]/;
const clean = (s) => String(s == null ? "" : s).replace(/\s+/g, " ").trim();
const enOf = (D, ar) => { ar = clean(ar); if (!ar) return ""; const e = D[ar]; return typeof e === "string" && !AR.test(e) ? e : ""; };

/* the platform's directory: [name_ar, sector_ar, place, kind, slugInfo] in its own order */
function directory(c, D) {
  const b = box();
  if (c.dir === "sa") {
    load(b, c.repo, ["regions", "factories", "oldfac", "oldrfq", "oldprod", "lists"]);
    if (!b.MIGLIST || !b.MIGLIST.dir) die("SA: data/lists.js MIGLIST.dir() missing");
    return { b, rows: b.MIGLIST.dir().map((d) => (d.o ? { kind: "m", i: d.i, name: d.o[0], sector: d.o[1] } : { kind: "f", i: d.i, name: d.f.name_ar, sector: d.f.sector_ar })) };
  }
  load(b, c.repo, ["regions", "factories", "oldfac"]);
  const js = pyString(path.join(c.repo, "pages.part.py"), "FAC_DIR_JS");
  vm.runInContext(js + ";var __FAC=FAC;", b);
  return { b, rows: b.__FAC.map((f) => ({ kind: f[10] === "old" ? "m" : "f", name: f[0], sector: f[1], slug: f[13] || "" })) };
}

/* the merged tender (K "t") / RFQ (K "r") list of the platform's own list pages, up to its status rule */
function lists(c) {
  const ol = pyString(path.join(c.repo, "oldlists.part.py"), "OL_JS");
  const cut = ol.indexOf("function stOf(");
  if (cut < 0) die(c.code + ": OL_JS has no stOf()");
  const site = fs.readFileSync(path.join(c.repo, "site.py"), "utf8");
  const mk = /window\.MIGOPPKEY=function\(s\)\{.*?\};/.exec(site);
  const out = {};
  for (const K of ["t", "r"]) {
    const b = box();
    load(b, c.repo, ["regions", "real", "oldtend", "oldrfq", "lists"]);
    if (mk) vm.runInContext(mk[0], b);
    vm.runInContext(ol.slice(0, cut).split("%KIND%").join(K) + ";var __D=D;", b);
    out[K] = { D: b.__D, R: b.MIGREG };
  }
  return out;
}

function regionEn(R, D, code) {
  if (!R || !code) return "";
  const row = (R.list || []).find((r) => r[0] === code);
  if (!row) return "";
  return enOf(D, row[1]) || (row[3] || []).find((a) => /^[A-Z][A-Za-z' -]+$/.test(a)) || "";
}

/* the address of a directory company's own page on its platform (the platform's profiles.part.py rules) */
function profilePaths(c, dirRows, b, D) {
  const M = {};
  if (c.code !== "SA") {
    // profiles.part.py build_profiles(): a public-source row with a slug gets /company-<slug>, the first row of a slug wins
    const taken = {};
    (b.MIGFAC || []).forEach((f) => {
      if (!f || !f.slug) return;
      const s = String(f.slug).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
      if (!s || taken[s]) return;
      taken[s] = 1; M[f.slug] = c.site + "company-" + s;
    });
    return (f) => (f && f.slug && M[f.slug]) || "";
  }
  if (c.code === "SA") {
    // profiles.part.py profile_entries(): the member rows of MIGLIST.dir() first, then every MIGFAC row; slug from the English name
    const slug = (t) => String(t || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").replace(/-{2,}/g, "-").slice(0, 70).replace(/^-+|-+$/g, "");
    const ents = [];
    dirRows.forEach((d) => { if (d.kind === "m") ents.push(["m", d.i, D[d.name] || ""]); });
    (b.MIGFAC || []).forEach((f, i) => { if (f && f.name_ar) ents.push(["f", i, f.name_en || D[f.name_ar] || ""]); });
    const used = new Set();
    ents.forEach(([k, i, en]) => {
      let s = slug(en) || "company-" + (k === "m" ? "m" : "") + i; const base = s; let n = 2;
      while (used.has(s)) { s = base + "-" + n; n++; }
      used.add(s); M[k + i] = c.site + "companies/" + s;
    });
    return (f, i) => M["f" + i] || "";
  }
  return () => "";
}

function topSectors(rows, D, n = 6) {
  const cnt = {};
  rows.forEach((r) => { const s = clean(r.sector); if (s) cnt[s] = (cnt[s] || 0) + 1; });
  return Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, n).map(([ar, count]) => ({ ar, en: enOf(D, ar), count }));
}

function sampleFactories(c, b, D, urlOf) {
  const F = (b.MIGFAC || []).map((f, i) => [f, i]).filter(([f]) => f && f.name_ar && f.sector_ar && (f.main_products_ar || []).length);
  const seen = new Set(), out = [];
  for (const [f, i] of F) {
    const url = urlOf(f, i);
    if (!url || seen.has(f.sector_ar)) continue;
    seen.add(f.sector_ar);
    const prods = (f.main_products_ar || []).slice(0, 4);
    const prodsEn = prods.map((p) => enOf(D, p)).filter(Boolean);
    out.push({
      name_ar: clean(f.name_ar), name_en: clean(f.name_en || enOf(D, f.name_ar)),
      sector_ar: clean(f.sector_ar), sector_en: enOf(D, f.sector_ar),
      city_ar: clean(f.city), city_en: enOf(D, f.city) || regionEn(b.MIGREG, D, f.region_code),
      products_ar: prods, products_en: prodsEn.length === prods.length ? prodsEn : [],
      label: "public_source", // the platform's own label: «بيانات من مصادر عامة – غير مسجّل في المنصة»
      url,
    });
    if (out.length >= SAMPLES) break;
  }
  return out;
}

function openItems(L, K, today) {
  return L[K].D.filter((o) => o && o.mk === "local" && o.close && o.close > today);
}
function oppRecord(c, L, D, K, o) {
  const reg = L[K].R && o.rg ? L[K].R.name(o.rg) : "";
  return [K === "t" ? "tender" : "rfq", clean(o.ti), clean(o.te) || enOf(D, o.ti), clean(o.sec), clean(o.sece) || enOf(D, o.sec),
    clean(o.pl) || reg, clean(o.ple) || regionEn(L[K].R, D, o.rg) || (clean(o.pl) === NATIONWIDE ? "Nationwide" : ""), o.pub || "", o.close,
    c.site + (K === "t" ? "tenders" : "rfqs") + (o.rg ? "#" + o.rg : "")];
}
function companyRecord(b, D, f, url) {
  const prods = (f.main_products_ar || []).slice(0, 4);
  return [clean(f.name_ar), clean(f.name_en || enOf(D, f.name_ar)), clean(f.sector_ar), enOf(D, f.sector_ar), clean(f.city), enOf(D, f.city) || regionEn(b.MIGREG, D, f.region_code),
    prods.join("، "), prods.map((p) => enOf(D, p)).filter(Boolean).join(", "), url];
}
function sampleOpen(c, L, D, today) {
  const pick = (K, n) => {
    const seen = new Set(), out = [];
    const list = openItems(L, K, today).slice().sort((a, b) => (a.close < b.close ? 1 : a.close > b.close ? -1 : 0));
    for (const o of list) {
      const sec = o.sec || "-";
      if (seen.has(sec) && list.length > n * 2) continue;
      seen.add(sec);
      const reg = L[K].R && o.rg ? L[K].R.name(o.rg) : "";
      out.push({
        kind: K === "t" ? "tender" : "rfq",
        title_ar: clean(o.ti), title_en: clean(o.te) || enOf(D, o.ti),
        sector_ar: clean(o.sec), sector_en: clean(o.sece) || enOf(D, o.sec),
        city_ar: clean(o.pl) || reg, city_en: clean(o.ple) || regionEn(L[K].R, D, o.rg) || (clean(o.pl) === NATIONWIDE ? "Nationwide" : ""),
        published: o.pub || "", closing: o.close,
        url: c.site + (K === "t" ? "tenders" : "rfqs") + (o.rg ? "#" + o.rg : ""),
      });
      if (out.length >= n) break;
    }
    return out;
  };
  const t = pick("t", 4), r = pick("r", SAMPLES - Math.min(4, t.length));
  return t.concat(r).slice(0, SAMPLES);
}

const index = { generated_at: new Date().toISOString(), note: "Public fields only. companies: the public-source rows of each directory (data/factories.js) that have their own page: [name_ar, name_en, sector_ar, sector_en, city_ar, city_en, products_ar, products_en, path] (url = site + path). opportunities: the OPEN local tenders and RFQs: [kind, title_ar, title_en, sector_ar, sector_en, city_ar, city_en, published, closing, path].", fields: { companies: ["name_ar", "name_en", "sector_ar", "sector_en", "city_ar", "city_en", "products_ar", "products_en", "url"], opportunities: ["kind", "title_ar", "title_en", "sector_ar", "sector_en", "city_ar", "city_en", "published", "closing", "url"] }, countries: {} };
const snapshot = { generated_at: new Date().toISOString(), method: "Counted with each national platform's own listing code (see scripts/snapshot.mjs). Open = closing date strictly after today's local date; a notice closing today is closed.", countries: {} };

for (const c of COUNTRIES) {
  if (!c.repo) {
    snapshot.countries[c.code] = { status: "coming_soon", platform_ar: c.platform_ar, platform_en: c.platform_en, source: null };
    console.log(c.code, "coming soon (no platform yet)");
    continue;
  }
  if (!fs.existsSync(path.join(c.repo, "data"))) die(c.code + ": repository not found at " + c.repo + " (set MIG_REPO_" + c.code + ")");
  const today = todayAt(c.tz), D = dictionary(c.repo);
  const { b, rows } = directory(c, D);
  const L = lists(c);
  const pb = box(); load(pb, c.repo, ["projects", "oldprod"]);
  const proj = (pb.MIG.PROJECTS_REAL || []).filter(Boolean);
  const prods = (pb.MIGOLDP || []).filter(Boolean);
  const regs = (b.MIGREG && b.MIGREG.list) || [];
  const entry = {
    status: "live",
    platform_ar: c.platform_ar, platform_en: c.platform_en, pilot: !!c.pilot,
    today,
    counts: {
      factories: rows.length,
      products: prods.length,
      open_tenders: openItems(L, "t", today).length,
      open_rfqs: openItems(L, "r", today).length,
      projects: proj.length,
      regions: regs.length,
    },
    published: { tenders: L.t.D.filter((o) => o.mk === "local").length, rfqs: L.r.D.filter((o) => o.mk === "local").length },
    top_sectors: topSectors(rows, D),
    links: {
      home: c.site, factories: c.site + "factories", tenders: c.site + "tenders", rfqs: c.site + "rfqs", projects: c.site + "projects", market: c.site + "market", register: c.site + "register",
    },
    source: { name_ar: c.platform_ar, name_en: c.platform_en, url: c.site, data_updated: git(c.repo, ["log", "-1", "--format=%cs", "--", "data"]), commit: git(c.repo, ["rev-parse", "--short", "HEAD"]) },
  };
  const urlOf = profilePaths(c, rows, b, D);
  const rel = (r) => { r[r.length - 1] = r[r.length - 1].replace(c.site, ""); return r; };
  index.countries[c.code] = {
    site: c.site,
    companies: (b.MIGFAC || []).map((f, i) => [f, i]).filter(([f, i]) => f && f.name_ar && urlOf(f, i)).map(([f, i]) => rel(companyRecord(b, D, f, urlOf(f, i)))),
    opportunities: ["t", "r"].flatMap((K) => openItems(L, K, today).map((o) => rel(oppRecord(c, L, D, K, o)))),
  };
  // real samples for every live country (the panel and the cards below the map show them); Saudi Arabia and the UAE stay the pilots
  entry.samples = { factories: sampleFactories(c, b, D, urlOf), opportunities: sampleOpen(c, L, D, today) };
  // industrial cities, industrial areas, free / economic / port zones: each platform's own researched list (data/zones.js) with
  // its public source; only the name, type, place and source leave here
  const zb = box(); load(zb, c.repo, ["zones"]);
  entry.zones = (zb.MIGZONES || []).filter((z) => z && z.name_ar && Number.isFinite(+z.lat) && Number.isFinite(+z.lon)).map((z) => ({
    id: String(z.id), name_ar: String(z.name_ar), name_en: String(z.name_en || ""), type: String(z.type || "other"), city: String(z.city || ""),
    lat: +(+z.lat).toFixed(3), lon: +(+z.lon).toFixed(3), approx: !!z.approx, source: /^https?:\/\//.test(z.source_url || "") ? String(z.source_url) : "",
  }));
  entry.counts.zones = entry.zones.length;
  snapshot.countries[c.code] = entry;
  console.log(c.code, JSON.stringify(entry.counts), "sectors:", entry.top_sectors.map((s) => s.ar + " " + s.count).join(" · "), entry.samples ? `samples: ${entry.samples.factories.length} factories, ${entry.samples.opportunities.length} opportunities` : "");
}

/* privacy guard: no phone number or e-mail address may leave in the snapshot or the index */
snapshot.generated_at = index.generated_at;
const txt = JSON.stringify(snapshot) + JSON.stringify(index);
const bad = txt.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|(?:\+|00)9\d{2}[\s-]?\d{6,}|\b05\d{8}\b/);
if (bad) die("refused: contact-like value in the snapshot: " + bad[0]);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify(snapshot, null, 1));
console.log("wrote", path.relative(ROOT, OUT), fs.statSync(OUT).size, "bytes");
fs.writeFileSync(OUT_INDEX, JSON.stringify(index));
console.log("wrote", path.relative(ROOT, OUT_INDEX), fs.statSync(OUT_INDEX).size, "bytes:", Object.entries(index.countries).map(([k, v]) => `${k} ${v.companies.length} companies / ${v.opportunities.length} open`).join(", "));
