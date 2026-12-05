// The shell of the generated pages: <head> (title, description, canonical, hreflang, Open Graph, Twitter, JSON-LD, analytics),
// the header (logo, «قاعة العرض», the sections, /explore/, the language switch), breadcrumbs, the footer with the owner's identity
// lines, and the page CSS (inlined: no render-blocking stylesheet; the Gulf desert palette of the room, scene/src/app/globals.css).
import { SITE, pathOf, urlOf } from "./meta.mjs";
import { COUNTRIES, LIVE, IDENTITY } from "./countries.mjs";
import { MAP_CSS } from "./map.mjs";
import { readFileSync } from "node:fs";

// the site menu, shared with the map page (app/src/menu.json): groups, each with its own pages
const MENU = JSON.parse(readFileSync(new URL("../app/src/menu.json", import.meta.url), "utf8"));
const menuHref = (path, lang) => (path === "/explore/" ? `/explore/?lang=${lang}` : lang === "ar" ? path : path === "/" ? "/en/" : "/en" + path);
function menuHtml(lang, here) {
  const i = lang === "ar" ? 0 : 1;
  return `<details class="menu"><summary aria-label="${lang === "ar" ? "القائمة" : "Menu"}"><span aria-hidden="true">☰</span></summary><nav class="mega" aria-label="${lang === "ar" ? "أقسام الموقع" : "Site sections"}">${MENU.groups.map((g) => `<div class="mg"><h2>${esc(g.t[i])}</h2><ul>${g.items.map(([p, t]) => { const h = menuHref(p, lang); return `<li><a href="${esc(h)}"${h === here ? ' aria-current="page"' : ""}>${esc(t[i])}</a></li>`; }).join("")}</ul></div>`).join("")}</nav></details>`;
}

export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const L = (v, lang) => (Array.isArray(v) ? v[lang === "ar" ? 0 : 1] : v);
export const num = (n) => Number(n).toLocaleString("en-US");
// ISO dates read left to right inside Arabic text (else the bidi algorithm shows 2026-12-03 as 03-12-2026)
export const bidiDates = (html) => html.replace(/>([^<]*)</g, (m, t) => ">" + t.replace(/\b(\d{4}-\d{2}-\d{2})\b/g, '<span class="ltr">$1</span>') + "<");

/** an outbound link to a national platform (or its register page), with the analytics event the CTA fires */
export function out(href, text, { track, country, cls } = {}) {
  const t = track ? ` data-track="${esc(track)}"${country ? ` data-country="${esc(country)}"` : ""}` : "";
  return `<a href="${esc(href)}" rel="noopener" target="_blank"${cls ? ` class="${cls}"` : ""}${t}>${text}<span class="ext" aria-hidden="true">↗</span></a>`;
}

// ---------- analytics (seo/analytics.json: every id empty until the owner fills it; nothing loads while they are empty) ----------
const OK = { ga4: /^G-[A-Z0-9]{4,20}$/, gtm: /^GTM-[A-Z0-9]{4,12}$/, verify: /^[A-Za-z0-9_\-=.]{10,120}$/ };
export function analyticsHead(cfg) {
  const out = [];
  if (cfg.google_site_verification && OK.verify.test(cfg.google_site_verification)) out.push(`<meta name="google-site-verification" content="${esc(cfg.google_site_verification)}">`);
  if (cfg.bing_site_verification && OK.verify.test(cfg.bing_site_verification)) out.push(`<meta name="msvalidate.01" content="${esc(cfg.bing_site_verification)}">`);
  if (cfg.gtm_container_id && OK.gtm.test(cfg.gtm_container_id)) {
    out.push(`<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+(l!='dataLayer'?'&l='+l:'');f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${cfg.gtm_container_id}');</script>`);
  }
  if (cfg.ga4_measurement_id && OK.ga4.test(cfg.ga4_measurement_id)) {
    out.push(`<script async src="https://www.googletagmanager.com/gtag/js?id=${cfg.ga4_measurement_id}"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${cfg.ga4_measurement_id}');</script>`);
  }
  return out.join("");
}
export function analyticsInvalid(cfg) {
  const bad = [];
  if (cfg.ga4_measurement_id && !OK.ga4.test(cfg.ga4_measurement_id)) bad.push("ga4_measurement_id");
  if (cfg.gtm_container_id && !OK.gtm.test(cfg.gtm_container_id)) bad.push("gtm_container_id");
  if (cfg.google_site_verification && !OK.verify.test(cfg.google_site_verification)) bad.push("google_site_verification");
  if (cfg.bing_site_verification && !OK.verify.test(cfg.bing_site_verification)) bad.push("bing_site_verification");
  return bad;
}
// The CTA events (ES5, no network): a click on [data-track] pushes {event, country, link_url, page_lang} into window.dataLayer and
// calls gtag() when GA4 is configured. With no analytics configured it only fills a local array that nothing reads.
export const TRACK_JS = `<script>(function(){document.addEventListener('click',function(e){var a=e.target;while(a&&a.nodeType===1&&!a.getAttribute('data-track'))a=a.parentNode;if(!a||a.nodeType!==1)return;var p={event:a.getAttribute('data-track'),country:a.getAttribute('data-country')||'',link_url:a.href||'',page_lang:document.documentElement.lang||''};window.dataLayer=window.dataLayer||[];window.dataLayer.push(p);if(typeof window.gtag==='function'){window.gtag('event',p.event,{country:p.country,link_url:p.link_url,page_lang:p.page_lang});}},true);})();</script>`;

// ---------- JSON-LD ----------
export function orgNode() {
  return {
    "@type": "Organization", "@id": SITE.origin + "/#organization",
    name: "Made in GCC", alternateName: ["صنع في الخليج", "منصة صنع في الخليج"],
    url: SITE.origin + "/",
    logo: { "@type": "ImageObject", url: SITE.origin + SITE.logo.url, width: SITE.logo.width, height: SITE.logo.height },
    description: "A GCC business ecosystem that links the national «Made in» platforms of the Gulf countries: factories, products, suppliers, procurement, trade and export.",
    areaServed: COUNTRIES.map((c) => ({ "@type": "Country", name: c.official[1] })),
  };
}
export function websiteNode() {
  return { "@type": "WebSite", "@id": SITE.origin + "/#website", name: "Made in GCC", alternateName: "صنع في الخليج", url: SITE.origin + "/", inLanguage: ["ar", "en"], publisher: { "@id": SITE.origin + "/#organization" } };
}
export function platformsList(lang) {
  return {
    "@type": "ItemList", "@id": SITE.origin + pathOf({ path: "/countries/" }, lang) + "#platforms",
    name: lang === "ar" ? "المنصات الوطنية في منظومة صنع في الخليج" : "The national platforms of the Made in GCC ecosystem",
    numberOfItems: LIVE.length,
    itemListElement: LIVE.map((c, i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "WebSite", name: c.platform[1], alternateName: c.platform[0], url: c.url } })),
  };
}
export function breadcrumbNode(trail, lang, url) {
  return { "@type": "BreadcrumbList", "@id": url + "#breadcrumb", itemListElement: trail.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: L(p.crumb, lang), item: urlOf(p, lang) })) };
}

// ---------- head ----------
export function head(p, lang, { trail, lastmod, extraLd = [], cfg, robots }) {
  const url = urlOf(p, lang), title = L(p.title, lang), desc = L(p.desc, lang);
  const page = { "@type": p.type, "@id": url + "#webpage", url, name: title, description: desc, inLanguage: lang, isPartOf: { "@id": SITE.origin + "/#website" }, about: { "@id": SITE.origin + "/#organization" }, dateModified: lastmod };
  if (trail.length > 1) page.breadcrumb = { "@id": url + "#breadcrumb" };
  const graph = [orgNode(), websiteNode(), page];
  if (trail.length > 1) graph.push(breadcrumbNode(trail, lang, url));
  for (const x of extraLd) { if (x.__mergeIntoPage) { Object.assign(page, x.__mergeIntoPage); } else graph.push(x); }
  const ld = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
  const alt = p.index
    ? `<link rel="alternate" hreflang="ar" href="${urlOf(p, "ar")}"><link rel="alternate" hreflang="en" href="${urlOf(p, "en")}"><link rel="alternate" hreflang="x-default" href="${urlOf(p, "ar")}">`
    : "";
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<meta name="robots" content="${robots || (p.index ? "index, follow, max-image-preview:large" : "noindex, follow")}">`,
    `<link rel="canonical" href="${url}">`,
    alt,
    `<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(L(SITE.alt, lang))}"><meta property="og:locale" content="${L(SITE.locale, lang)}"><meta property="og:locale:alternate" content="${L(SITE.locale, lang === "ar" ? "en" : "ar")}">`,
    `<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE.origin + SITE.ogImage.url}"><meta property="og:image:width" content="${SITE.ogImage.width}"><meta property="og:image:height" content="${SITE.ogImage.height}"><meta property="og:image:alt" content="${esc(L(SITE.ogImage.alt, lang))}">`,
    `<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(title)}"><meta name="twitter:description" content="${esc(desc)}"><meta name="twitter:image" content="${SITE.origin + SITE.ogImage.url}">`,
    `<script type="application/ld+json">${ld}</script>`,
    analyticsHead(cfg),
  ].join("");
}

// ---------- the page shell ----------

// css: extra CSS of the page (appended to the shared CSS); tail: HTML after <main> (a page script; not passed through bidiDates)
export function shell(p, lang, reg, { trail, lastmod, body, extraLd, cfg, snapDate, robots, noTwin, css = "", tail = "" }) {
  const byKey = (k) => reg.find((x) => x.key === k);
  const twin = noTwin ? (lang === "ar" ? "/en/" : "/") : pathOf(p, lang === "ar" ? "en" : "ar");
  const crumbs = trail.length > 1
    ? `<nav class="crumbs" aria-label="${lang === "ar" ? "مسار التنقل" : "Breadcrumb"}"><ol>${trail.map((t, i) => i === trail.length - 1 ? `<li aria-current="page">${esc(L(t.crumb, lang))}</li>` : `<li><a href="${pathOf(t, lang)}">${esc(L(t.crumb, lang))}</a></li>`).join("")}</ol></nav>`
    : "";
  const foot = (k) => { const x = byKey(k); return `<li><a href="${pathOf(x, lang)}">${esc(L(x.crumb, lang))}</a></li>`; };
  return `<!doctype html>
<html lang="${lang}" dir="${lang === "ar" ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${head(p, lang, { trail, lastmod, extraLd, cfg, robots })}
<meta name="theme-color" content="#140d08">
<link rel="icon" href="/brand/icon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="/brand/icon-192.png" sizes="192x192" type="image/png"><link rel="apple-touch-icon" href="/brand/icon-180.png">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&amp;display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Tajawal:wght@400;500;700;800&amp;display=swap"></noscript>
<style>${CSS}${css}</style>
</head>
<body>
<a class="skip" href="#main">${lang === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content"}</a>
<header class="top">
<div class="wrap top-in">
<a class="brand" href="${lang === "ar" ? "/" : "/en/"}"><span class="plate"><img src="/brand/logo-64.webp" srcset="/brand/logo-64.webp 1x, /brand/logo-128.webp 2x" width="78" height="30" alt="${lang === "ar" ? "صنع في الخليج · Made in GCC" : "Made in GCC · صنع في الخليج"}"></span><span class="room">${lang === "ar" ? "قاعة العرض" : "Presentation room"}</span></a>
<a class="explore" href="${SITE.explore}?lang=${lang}">${lang === "ar" ? "استكشف الخريطة" : "Explore the map"}</a>
<a class="lang" href="${twin}" hreflang="${lang === "ar" ? "en" : "ar"}" lang="${lang === "ar" ? "en" : "ar"}">${lang === "ar" ? "English" : "العربية"}</a>
${menuHtml(lang, pathOf(p, lang))}
</div>
</header>
<main id="main" class="wrap">
${crumbs}
${bidiDates(body)}
</main>${tail}
<footer class="foot">
<div class="wrap">
<div class="cols">
<div><h2>${lang === "ar" ? "المنظومة" : "The ecosystem"}</h2><ul><li><a href="${lang === "ar" ? "/" : "/en/"}">${lang === "ar" ? "قاعة العرض مع زايد" : "The presentation room with Zayed"}</a></li>${["about", "how", "facts", "faq", "contact"].map(foot).join("")}</ul></div>
<div><h2>${lang === "ar" ? "دول الخليج" : "GCC countries"}</h2><ul>${COUNTRIES.map((c) => foot("c-" + c.code)).join("")}</ul></div>
<div><h2>${lang === "ar" ? "الخدمات" : "Services"}</h2><ul>${["industries", "suppliers", "export", "investment", "membership", "register"].map(foot).join("")}</ul></div>
<div><h2>${lang === "ar" ? "المنصات الوطنية" : "National platforms"}</h2><ul>${LIVE.map((c) => `<li>${out(c.url, esc(L(c.platform, lang)), { track: "platform_click", country: c.code })}</li>`).join("")}</ul></div>
</div>
<p class="ident">${esc(L(IDENTITY.umbrella, lang))} · ${esc(L(IDENTITY.operator, lang))}</p>
<p class="small">${esc(L(IDENTITY.address, lang))} · ${contactLinks().tels} · ${contactLinks().mail}</p>
<p class="small">${bidiDates(">" + (lang === "ar" ? `البيانات: المنصات الوطنية «صنع في»، تحديث ${snapDate}.` : `Data: the national «Made in» platforms, updated ${snapDate}.`) + "<").slice(1, -1)}</p>
</div>
</footer>
${TRACK_JS}
</body>
</html>
`;
}

export const CSS = `:root{--cream:#f7ede5;--cream2:#f1e1d2;--sand:#c49970;--gold:#d9a35e;--amber:#b87a3d;--room0:#0b0705;--room1:#140d08;--room2:#1e140c;--ink:#f7ede5;--ink2:rgba(247,237,229,.78);--ink3:rgba(247,237,229,.6);--line:rgba(217,163,94,.32);--card:rgba(247,237,229,.045);--font:"Tajawal","Segoe UI",system-ui,-apple-system,Arial,sans-serif}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}body{margin:0;background:var(--room1);background-image:radial-gradient(ellipse 120% 60% at 50% -10%,#2a1b0f 0%,var(--room1) 60%);color:var(--ink);font-family:var(--font);font-size:17px;line-height:1.75;overflow-x:hidden}
a{color:var(--cream2)}a:hover{color:#fff}img{max-width:100%;height:auto}
.wrap{max-width:1120px;margin:0 auto;padding:0 16px}
.skip{position:absolute;inset-inline-start:8px;top:-60px;background:var(--gold);color:#1a1008;padding:8px 14px;border-radius:8px;z-index:9}.skip:focus{top:8px}
.top{position:sticky;top:0;z-index:5;background:rgba(11,7,5,.92);border-bottom:1px solid var(--line);backdrop-filter:blur(8px)}
.top-in{display:flex;align-items:center;gap:10px;min-height:58px;flex-wrap:nowrap;padding-top:6px;padding-bottom:6px}
.brand{display:flex;align-items:center;gap:10px;text-decoration:none;color:var(--gold);flex:none}
.plate{display:inline-flex;padding:4px 9px;border-radius:9px;background:linear-gradient(180deg,#fbf5ee,#efe2d3);box-shadow:0 0 0 1px rgba(217,163,94,.55)}.plate img{display:block;height:30px;width:auto}
.room{font-size:13px;color:var(--gold);white-space:nowrap}
details.menu{flex:none;background:none;border:0;border-radius:0;padding:0;margin:0}.menu summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;width:40px;height:36px;border:1px solid var(--line);border-radius:10px;color:var(--cream);font-size:18px}.menu summary::-webkit-details-marker{display:none}.menu[open] summary{background:rgba(217,163,94,.16)}
.mega{position:absolute;inset-inline:0;top:100%;max-height:calc(100vh - 70px);overflow-y:auto;background:rgba(10,7,4,.98);border-bottom:1px solid var(--line);box-shadow:0 18px 40px rgba(0,0,0,.5);padding:8px max(18px,calc((100% - 1180px)/2)) 16px;display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:4px 28px}
.mg{padding:10px 0 6px;border-bottom:1px solid rgba(217,163,94,.14)}.mg h2{margin:0 0 6px;font-size:16px;font-weight:800;color:var(--gold)}.mg ul{list-style:none;margin:0;padding:0}
.mg a{display:block;padding:9px 4px;border-radius:8px;text-decoration:none;color:var(--cream);font-size:15px}.mg a:hover,.mg a[aria-current]{color:var(--gold);background:rgba(217,163,94,.1)}
.explore{flex:none;margin-inline-start:auto;text-decoration:none;color:#1a1008;font-weight:700;font-size:13.5px;padding:7px 14px;border-radius:999px;background:linear-gradient(180deg,#ecc58c,var(--gold) 55%,var(--amber))}
.lang{flex:none;text-decoration:none;font-size:13.5px;border:1px solid var(--line);border-radius:999px;padding:6px 13px}
.crumbs ol{list-style:none;display:flex;flex-wrap:wrap;gap:4px 8px;margin:18px 0 0;padding:0;font-size:14px;color:var(--ink3)}.crumbs li+li::before{content:"›";margin-inline-end:8px;color:var(--gold)}[dir=rtl] .crumbs li+li::before{content:"‹"}.crumbs a{color:var(--ink2);text-decoration:none}
h1{font-size:clamp(28px,4.4vw,44px);line-height:1.25;margin:18px 0 12px;color:#fff6ec;font-weight:800}
h2{font-size:clamp(22px,2.8vw,29px);line-height:1.35;margin:42px 0 12px;color:var(--gold);font-weight:800}
h3{font-size:19px;margin:22px 0 8px;color:var(--cream);font-weight:700}
p{margin:0 0 14px;color:var(--ink2)}.lead{font-size:19px;color:var(--cream)}
.hero{display:grid;grid-template-columns:1fr auto;gap:22px;align-items:center;padding:6px 0 8px}.hero .flag{border-radius:8px;box-shadow:0 0 0 1px rgba(247,237,229,.35),0 0 26px rgba(217,163,94,.3)}
.note{font-size:14.5px;color:var(--ink3)}.ext{font-size:.75em;margin-inline-start:3px;opacity:.75}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:14px;margin:14px 0}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px 18px}.card h3{margin-top:0;color:var(--gold)}.card p:last-child{margin-bottom:0}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:10px;margin:12px 0}
.stat{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 14px}.stat b{display:block;font-size:30px;line-height:1.1;color:#fff6ec}.stat span{font-size:14.5px;color:var(--ink2)}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:15.5px}th,td{text-align:start;padding:9px 10px;border-bottom:1px solid rgba(217,163,94,.22);vertical-align:top}th{color:var(--gold);font-weight:700}
.tbl{overflow-x:auto}
ul.list,ol.list{padding-inline-start:22px;margin:0 0 14px;color:var(--ink2)}ul.list li,ol.list li{margin:4px 0}
.btn{display:inline-flex;align-items:center;gap:6px;text-decoration:none;border-radius:10px;padding:10px 18px;font-weight:700;border:1px solid var(--line);color:var(--cream);background:rgba(217,163,94,.1);margin:4px 0}
.btn-gold{color:#1a1008;background:linear-gradient(180deg,#ecc58c,var(--gold) 55%,var(--amber));border-color:#f3d2a0}.btn-gold:hover{color:#1a1008}
.cta{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}
.ltr{direction:ltr;unicode-bidi:isolate;white-space:nowrap}
details{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:10px 16px;margin:10px 0}summary{cursor:pointer;font-weight:700;color:var(--cream)}details[open] summary{margin-bottom:6px}h2.q{display:inline;font-size:18px;margin:0;color:var(--cream)}
dl.facts{display:grid;grid-template-columns:minmax(120px,max-content) 1fr;gap:8px 18px;margin:10px 0}dl.facts dt{color:var(--gold);font-weight:700}dl.facts dd{margin:0;color:var(--ink2)}
.foot{margin-top:56px;border-top:1px solid var(--line);background:rgba(11,7,5,.6);padding:26px 0 30px;font-size:15px}.foot h2{font-size:16px;margin:0 0 8px}.foot ul{list-style:none;margin:0;padding:0}.foot li{margin:3px 0}.foot a{color:var(--ink2);text-decoration:none}.foot a:hover{color:#fff}
.cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:18px}
.ident{margin-top:20px;color:var(--cream2);font-size:14.5px}.small{font-size:13.5px;color:var(--ink3)}
@media (max-width:760px){body{font-size:16px}.room{display:none}.top-in{gap:8px}.mega{grid-template-columns:1fr;gap:0}.mg ul{display:grid;grid-template-columns:1fr 1fr;column-gap:14px}.mg a{border-bottom:1px solid rgba(217,163,94,.08)}.explore{margin-inline-start:auto;font-size:12.5px;padding:6px 11px}.hero{grid-template-columns:1fr}.hero .flag{width:64px;height:48px;order:-1}dl.facts{grid-template-columns:1fr}dl.facts dd{margin-bottom:6px}}
${MAP_CSS}`;

// the operator's e-mail and phones as links (LTR inside Arabic text)
export function contactLinks() {
  return {
    mail: `<a class="ltr" href="mailto:${IDENTITY.email}">${IDENTITY.email}</a>`,
    tels: IDENTITY.phones.map((t) => `<a class="ltr" href="tel:${t.replace(/\s+/g, "")}">${t}</a>`).join(" · "),
  };
}
