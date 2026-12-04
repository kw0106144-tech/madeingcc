// The SEO layer of www.madeingcc.org, run by scripts/build-site.sh on the assembled site folder (after the scene and the app):
//   node seo/build.mjs <site dir>
// It writes, from the central registry (seo/meta.mjs), the content (seo/content.mjs) and the data snapshot
// (app/public/data/snapshot.json):
//   - the crawlable pages, Arabic at /<path>/ and English at /en/<path>/ (plain HTML: content, links, metadata, JSON-LD);
//   - the homepage's SEO head and its crawlable summary, injected into the 3D room's static page (/index.html), and its English
//     twin /en/index.html (the same room, in English: the room reads the /en/ path);
//   - /404.html (Cloudflare Pages serves it with status 404), /sitemap.xml (ar/en alternates, real lastmod), /robots.txt and
//     /_headers (long cache for hashed assets, noindex on the framework's internal files).
// Analytics: seo/analytics.json (every id empty until the owner fills it; nothing loads while they are empty).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { SITE, pages, pathOf, urlOf } from "./meta.mjs";
import { shell, head, esc, L, CSS, TRACK_JS, platformsList, analyticsInvalid } from "./layout.mjs";
import { byCode } from "./countries.mjs";
import { BODIES, homeSummary, HOME_SUMMARY_CSS, faqItems } from "./content.mjs";
import { registerBody, registerJs, REGISTER_CSS } from "./register.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..");
const OUT = resolve(process.argv[2] || join(ROOT, "site-dist"));
if (!existsSync(join(OUT, "index.html"))) { console.error("seo: no index.html in " + OUT + " (run after the site is assembled)"); process.exit(1); }

const snap = JSON.parse(readFileSync(join(ROOT, "app/public/data/snapshot.json"), "utf8"));
const cfg = JSON.parse(readFileSync(join(here, "analytics.json"), "utf8"));
const bad = analyticsInvalid(cfg);
if (bad.length) { console.error("seo: seo/analytics.json has a malformed id: " + bad.join(", ")); process.exit(1); }
const reg = pages(snap);
const snapDate = snap.generated_at.slice(0, 10);

// lastmod: the last commit that changed the pages' text (or today when git has no answer), and the snapshot's date for the pages
// whose text is computed from the data; the later of the two
function gitDate(paths) {
  try { return execFileSync("git", ["log", "-1", "--format=%cs", "--", ...paths], { cwd: ROOT, encoding: "utf8" }).trim(); } catch { return ""; }
}
const contentDate = gitDate(["seo/content.mjs", "seo/meta.mjs", "seo/countries.mjs", "seo/layout.mjs", "seo/register.mjs"]) || new Date().toISOString().slice(0, 10);
const lastmodOf = (p) => (p.data && snapDate > contentDate ? snapDate : contentDate);

const trailOf = (p) => { const t = []; for (let x = p; x; x = x.parent ? reg.find((y) => y.key === x.parent) : null) t.unshift(x); return t; };
const write = (rel, html) => { const f = join(OUT, rel); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, html); };
const fileOf = (path) => (path.endsWith("/") ? path + "index.html" : path).replace(/^\//, "");

let n = 0;
for (const p of reg) {
  if (p.key === "home") continue;
  for (const lang of ["ar", "en"]) {
    const ctx = { reg, snap, lang, p };
    const body = p.key === "register" ? registerBody(ctx) : (p.country ? BODIES.country : BODIES[p.key])(ctx);
    const page = p.key === "register" ? { css: REGISTER_CSS, tail: registerJs(lang) } : {};
    const extraLd = [];
    if (p.key === "faq") extraLd.push({ __mergeIntoPage: { mainEntity: faqItems(ctx).map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) } });
    if (p.key === "countries" || p.key === "about") extraLd.push(platformsList(lang));
    if (p.country) extraLd.push({ __mergeIntoPage: { about: [{ "@id": SITE.origin + "/#organization" }, { "@type": "Country", name: byCode(p.country).official[1] }] } });
    write(fileOf(pathOf(p, lang)), shell(p, lang, reg, { trail: trailOf(p), lastmod: lastmodOf(p), body, extraLd, cfg, snapDate, ...page }));
    n++;
  }
}

// ---------- the homepage: the 3D room's static page gets the SEO head and the crawlable summary ----------
const home = reg.find((p) => p.key === "home");
const room = readFileSync(join(OUT, "index.html"), "utf8");
if (room.includes('id="mig-seo-summary"')) { console.error("seo: index.html was already processed"); process.exit(1); }
const stripped = room
  .replace(/<title>[\s\S]*?<\/title>/g, "")
  .replace(/<meta (?:name|property)="(?:description|robots|keywords|og:[^"]+|twitter:[^"]+)"[^>]*\/?>/g, "")
  .replace(/<link rel="(?:canonical|alternate)"[^>]*\/?>/g, "");
for (const lang of ["ar", "en"]) {
  const ld = [platformsList(lang)];
  const headHtml = head(home, lang, { trail: [home], lastmod: lastmodOf(home), extraLd: ld, cfg }) + HOME_SUMMARY_CSS;
  let html = stripped.replace("</head>", headHtml + "</head>").replace("</body>", homeSummary(reg, snap, lang) + TRACK_JS + "</body>");
  if (lang === "en") {
    if (!/<html lang="ar" dir="rtl">/.test(html)) { console.error("seo: the room's <html> tag changed; update seo/build.mjs"); process.exit(1); }
    html = html.replace('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">').replace('<div class="boot"><span>صنع في الخليج · Made in GCC</span></div>', '<div class="boot"><span>Made in GCC</span></div>');
  }
  write(lang === "ar" ? "index.html" : "en/index.html", html);
}

// ---------- 404 ----------
const nf = reg.map((p) => p).filter((p) => ["countries", "suppliers", "membership", "about"].includes(p.key));
write("404.html", `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>الصفحة غير موجودة · Page not found | صنع في الخليج</title><meta name="robots" content="noindex, follow"><link rel="icon" href="/brand/icon-32.png" sizes="32x32" type="image/png"><style>${CSS}</style></head>
<body><header class="top"><div class="wrap top-in"><a class="brand" href="/"><span class="plate"><img src="/brand/logo-64.webp" srcset="/brand/logo-64.webp 1x, /brand/logo-128.webp 2x" width="78" height="30" alt="صنع في الخليج · Made in GCC"></span></a></div></header>
<main id="main" class="wrap"><h1>الصفحة غير موجودة</h1><p class="lead">لم نجد هذه الصفحة. ربما نُقلت أو كُتب الرابط بشكل مختلف.</p>
<ul class="list"><li><a href="/">قاعة العرض: الصفحة الرئيسية</a></li>${nf.map((p) => `<li><a href="${pathOf(p, "ar")}">${esc(p.crumb[0])}</a></li>`).join("")}</ul>
<div lang="en" dir="ltr"><h2>Page not found</h2><p>We could not find this page. It may have moved, or the link may be spelled differently.</p>
<ul class="list"><li><a href="/en/">The presentation room: home</a></li>${nf.map((p) => `<li><a href="${pathOf(p, "en")}">${esc(p.crumb[1])}</a></li>`).join("")}</ul></div></main></body></html>
`);

// ---------- sitemap, robots, headers ----------
const idx = reg.filter((p) => p.index);
const alt = (p) => ["ar", "en"].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${urlOf(p, l)}"/>`).join("") + `<xhtml:link rel="alternate" hreflang="x-default" href="${urlOf(p, "ar")}"/>`;
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${idx.flatMap((p) => ["ar", "en"].map((l) => `<url><loc>${urlOf(p, l)}</loc>${alt(p)}<lastmod>${lastmodOf(p)}</lastmod><changefreq>${p.changefreq}</changefreq><priority>${p.priority.toFixed(1)}</priority></url>`)).join("\n")}
</urlset>
`);
write("robots.txt", `# www.madeingcc.org: every public page may be crawled; the API is not a page.
User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${SITE.origin}/sitemap.xml
`);
// Cloudflare Pages applies _headers to static files (not to the Pages Function). The framework's internal payloads are no pages.
write("_headers", `/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
/explore/assets/*
  Cache-Control: public, max-age=31536000, immutable
/index.txt
  X-Robots-Tag: noindex
/__next*
  X-Robots-Tag: noindex
/404/*
  X-Robots-Tag: noindex
/_not-found/*
  X-Robots-Tag: noindex
`);

console.log(`seo: ${n} pages + / and /en/ (the room), 404.html, sitemap.xml (${idx.length * 2} URLs), robots.txt, _headers · snapshot ${snapDate} · text ${contentDate} · analytics: ${["ga4_measurement_id", "gtm_container_id", "google_site_verification", "bing_site_verification"].filter((k) => cfg[k]).join(", ") || "none configured"}`);
