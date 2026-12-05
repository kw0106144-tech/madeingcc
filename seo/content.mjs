// The content of the generated pages, Arabic (Modern Standard Arabic) and English, written for each language (not word for word).
// Every number is read from app/public/data/snapshot.json and shown with its source and date; names, sites, assistants and fees are
// those of docs/zayed/system-prompt.md. Nothing here invents a count, price, contact, address, rating or partnership.
import { COUNTRIES, LIVE, byCode, ZONE_TYPES, PACKAGES, IDENTITY } from "./countries.mjs";
import { SITE, pathOf } from "./meta.mjs";
import { esc, L, num, out, contactLinks } from "./layout.mjs";
import { ABOUT } from "./about-text.mjs";
import { gccMap } from "./map.mjs";

const AR = (lang) => lang === "ar";
const P = (reg, key, lang) => pathOf(reg.find((x) => x.key === key), lang);
const cLink = (reg, c, lang, text) => `<a href="${P(reg, "c-" + c.code, lang)}">${esc(text || L(c.name, lang))}</a>`;
const flagImg = (c, lang, w, h, lazy) => `<img class="flag" src="/flags/${c.flag}.svg" width="${w}" height="${h}" alt="${esc(AR(lang) ? "علم " + c.official[0] : "Flag of " + (c.code === "AE" ? "the United Arab Emirates" : "the " + c.official[1]))}"${lazy ? ' loading="lazy" decoding="async"' : ""}>`;

export function srcLine(S, c, lang) {
  return AR(lang)
    ? `المصدر: ${esc(c.platform[0])} (${esc(c.site)}) · الأرقام كما تعرضها المنصة يوم ${S.today} · آخر تحديث لبيانات المنصة ${S.source.data_updated}`
    : `Source: ${esc(c.platform[1])} (${esc(c.site)}) · figures as the platform shows them on ${S.today} · platform data last updated ${S.source.data_updated}`;
}
function statList(S, c, lang) {
  const k = S.counts, a = AR(lang);
  const rows = [
    [k.factories, a ? "مصنعاً وشركة في الدليل" : "factories & companies in the directory"],
    [k.products, a ? "منتجاً في سوق المنتجات" : "products in the market"],
    [k.open_tenders, a ? "مناقصة مفتوحة" : "open tenders"],
    [k.open_rfqs, a ? "طلب عرض سعر مفتوح" : "open requests for quotation"],
    [k.projects, a ? "مشروعاً بمصدره المنشور" : "projects with their published source"],
    [k.zones, a ? "مدينة ومنطقة صناعية وحرة" : "industrial cities & zones"],
    [k.regions, a ? c.regionUnit[0] : c.regionUnit[1]],
  ];
  return `<div class="stats">${rows.filter(([n]) => n > 0).map(([n, t]) => `<div class="stat"><b>${num(n)}</b><span>${esc(t)}</span></div>`).join("")}</div>`;
}
const fees = (c, lang) => `${c.fees.values.join(" · ")} ${L(c.fees.cur, lang)} ${AR(lang) ? "سنوياً" : "a year"}${c.fees.vat ? (AR(lang) ? "، " : ", ") + L(c.fees.vat, lang) : ""}`;
const zoneSummary = (S, lang) => {
  const by = {};
  for (const z of S.zones || []) { const t = ZONE_TYPES[z.type] ? z.type === "modon" ? "industrial_city" : z.type : "other"; by[t] = (by[t] || 0) + 1; }
  return Object.entries(by).sort((a, b) => b[1] - a[1]).map(([t, n]) => `${num(n)} ${L(ZONE_TYPES[t], lang)}`).join(AR(lang) ? "، " : ", ");
};
const date = (snap) => snap.generated_at.slice(0, 10);
const registerSteps = (lang, c) => AR(lang)
  ? `<ol class="list"><li>اختر الدولة والمنصة المناسبة لنشاطك${c ? `: ${esc(c.platform[0])}` : ""}.</li><li>افتح صفحة التسجيل في موقع المنصة.</li><li>اختر الباقة.</li><li>عبّئ بيانات الشركة.</li><li>اتبع خطوات الدفع أو التفعيل التي تظهر في المنصة.</li></ol>`
  : `<ol class="list"><li>Choose the country and platform that fit your business${c ? `: ${esc(c.platform[1])}` : ""}.</li><li>Open the registration page on the platform's site.</li><li>Choose a package.</li><li>Fill in your company's data.</li><li>Follow the payment or activation steps the platform shows.</li></ol>`;

// ============================== the homepage's crawlable summary (inside the 3D room's page) ==============================
export function homeSummary(reg, snap, lang) {
  const a = AR(lang), h = (k) => P(reg, k, lang);
  const total = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.factories, 0);
  return `<section id="mig-seo-summary" class="mig-seo" lang="${lang}" dir="${a ? "rtl" : "ltr"}" aria-labelledby="mig-seo-h1">
<h1 id="mig-seo-h1">${esc(L(reg.find((x) => x.key === "home").h1, lang))}</h1>
<p>${esc(L(IDENTITY.positioning, lang))}</p>
<p>${a ? "في هذه القاعة يقدّم زايد، المرشد الرقمي للمنصة، دول مجلس التعاون الخليجي الست ومنصاتها الوطنية: المصانع والمنتجات والموردين وفرص التوريد والمناقصات وطلبات الأسعار والتصدير." : "In this room Zayed, the platform's digital guide, presents the six GCC countries and their national platforms: factories, products, suppliers, procurement opportunities, tenders, requests for quotation and export."}</p>
<h2>${a ? "المنصات الوطنية في دول الخليج" : "The national platforms of the GCC countries"}</h2>
<ul>${COUNTRIES.map((c) => { const S = snap.countries[c.code]; return `<li><a href="${P(reg, "c-" + c.code, lang)}">${esc(L(c.name, lang))}</a>: ${c.soon ? (a ? "المنصة الوطنية قريباً" : "national platform coming soon") : `${esc(L(c.platform, lang))} (${esc(c.site)}), ${num(S.counts.factories)} ${a ? "مصنعاً وشركة في الدليل" : "factories and companies in its directory"}`}</li>`; }).join("")}</ul>
<p>${a ? `مجموع ما تعرضه أدلة المنصات الخمس: ${num(total)} مصنعاً وشركة (تحديث ${date(snap)}).` : `The five directories together list ${num(total)} factories and companies (updated ${date(snap)}).`}</p>
<h2>${a ? "ابحث عن مصنع أو مورد أو فرصة توريد أو سوق للتصدير" : "Find a factory, a supplier, a procurement opportunity or an export market"}</h2>
<ul><li><a href="${h("industries")}">${a ? "القطاعات الصناعية ومصانع الخليج" : "GCC industrial sectors and manufacturers"}</a></li><li><a href="${h("suppliers")}">${a ? "الموردون وفرص التوريد والمشتريات" : "Suppliers and procurement opportunities"}</a></li><li><a href="${h("export")}">${a ? "التصدير إلى دول الخليج" : "Exporting to the GCC"}</a></li><li><a href="${h("investment")}">${a ? "المشروعات وفرص الأعمال" : "Projects and business opportunities"}</a></li><li><a href="${h("membership")}">${a ? "تسجيل المصانع والشركات" : "Register your factory or company"}</a></li><li><a href="${h("register")}">${a ? "التسجيل في باقات صنع في الخليج" : "Register on Made in GCC's packages"}</a></li><li><a href="${h("about")}">${a ? "عن منصة صنع في الخليج" : "About Made in GCC"}</a></li><li><a href="${h("faq")}">${a ? "الأسئلة الشائعة" : "FAQ"}</a></li><li><a href="${SITE.explore}?lang=${lang}">${a ? "خريطة الخليج التفاعلية" : "The interactive GCC map"}</a></li></ul>
<p>${esc(L(IDENTITY.umbrella, lang))} · ${esc(L(IDENTITY.operator, lang))}</p>
</section>`;
}
// visually hidden until a keyboard user tabs into it (then it shows as a panel): the room's look does not change
export const HOME_SUMMARY_CSS = `<style>.mig-seo{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:normal;border:0}.mig-seo:focus-within{position:fixed!important;z-index:200;inset:auto 12px 12px 12px;width:auto;height:auto;max-height:70vh;overflow:auto;margin:0;padding:16px 20px;clip:auto;clip-path:none;background:rgba(14,9,5,.96);color:#f7ede5;border:1px solid rgba(217,163,94,.6);border-radius:12px;font-size:15px;line-height:1.6}.mig-seo a{color:#f1e1d2}.mig-seo h1,.mig-seo h2{font-size:17px;color:#d9a35e;margin:8px 0}</style>`;

// ============================== the GCC industry in figures (About page) ==============================
// Official figures only, each with its source (researched 2026-12-04 on gccstat.org): GCC-Stat Weekly Bulletin No. 343
// (6 Oct 2026, data to the end of July 2026), «آفاق الأداء الاقتصادي لمجلس التعاون 2025» and the GCC-Stat release of 9 Nov 2026.
const STAT_SRC = {
  b343: ["https://gccstat.org/publications/download/1921", "المركز الإحصائي لدول مجلس التعاون (GCC-Stat)، النشرة الأسبوعية رقم 343 «الصناعة في دول مجلس التعاون»، 6 أكتوبر 2026 (البيانات حتى نهاية يوليو 2026)", "GCC-Stat (the GCC Statistical Center), Weekly Bulletin No. 343 “Industry in the GCC countries”, 6 October 2026 (data to the end of July 2026)"],
  outlook: ["https://gccstat.org/publications/download/1920", "المركز الإحصائي لدول مجلس التعاون، «آفاق الأداء الاقتصادي لمجلس التعاون 2025»", "GCC-Stat, “GCC Economic Performance Outlook 2025”"],
  news: ["https://gccstat.org/news/1196", "المركز الإحصائي لدول مجلس التعاون، بيان 9 نوفمبر 2026 عن أداء اقتصاد المجلس في 2025", "GCC-Stat, release of 9 November 2026 on the GCC economy in 2025"],
};
const GCC_FACTORIES = [["SA", 9904], ["AE", 7330], ["OM", 1932], ["QA", 1015], ["BH", 927], ["KW", 856]];
function gccNumbers(ctx) {
  const { reg, snap, lang } = ctx, a = AR(lang);
  const tile = (v, ar, en, src) => `<div class="stat"><b${a ? "" : ' class="ltr"'}>${v}</b><span>${esc(a ? ar : en)}<sup><a href="#src-${src}">${Object.keys(STAT_SRC).indexOf(src) + 1}</a></sup></span></div>`;
  const tiles = [
    tile(a ? "نحو 22,000" : "≈ 22,000", "مصنع في دول مجلس التعاون (حتى يوليو 2026)", "factories in the GCC countries (to July 2026)", "b343"),
    tile(a ? "425.9 مليار دولار" : "$425.9 bn", "استثمارات صناعية (2026)", "industrial investment (2026)", "b343"),
    tile(a ? "أكثر من 1.7 مليون" : "1.7 m+", "عامل في المصانع الخليجية", "workers in GCC factories", "b343"),
    tile("13.0%", "مساهمة الصناعات التحويلية في الناتج المحلي (2025)", "manufacturing's share of GDP (2025)", "b343"),
    tile(a ? "217.7 مليار دولار" : "$217.7 bn", "القيمة المضافة للصناعات التحويلية (2025)", "manufacturing value added (2025)", "outlook"),
    tile("4.6%", "النمو الحقيقي للصناعات التحويلية (2025)", "real growth of manufacturing (2025)", "news"),
    tile(a ? "177.4 مليار دولار" : "$177.4 bn", "التجارة السلعية البينية الخليجية (2025، بنمو 21.5%)", "intra-GCC merchandise exports (2025, +21.5%)", "news"),
    tile(a ? "263.1 مليار دولار" : "$263.1 bn", "صادرات سلعية غير نفطية إلى العالم (2025)", "non-oil merchandise exports to the world (2025)", "outlook"),
  ].join("");
  const max = GCC_FACTORIES[0][1];
  const rows = GCC_FACTORIES.map(([code, n]) => { const c = byCode(code); return `<tr><td>${cLink(reg, c, lang, esc(L(c.name, lang)))}</td><td class="num">${num(n)}</td><td aria-hidden="true"><span class="bar" style="width:${Math.max(4, Math.round(n / max * 100))}%"></span></td></tr>`; }).join("");
  const total = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.factories, 0);
  const prods = LIVE.reduce((s, c) => s + (snap.countries[c.code].counts.products || 0), 0);
  const srcs = Object.entries(STAT_SRC).map(([k, [u, ar, en]], i) => `<li id="src-${k}">${i + 1}. <a href="${u}" target="_blank" rel="noopener">${esc(a ? ar : en)}</a></li>`).join("");
  return `<h2>${a ? "الصناعة الخليجية بالأرقام" : "Gulf industry in figures"}</h2>
<p>${a ? "أرقام رسمية منشورة عن الصناعة في دول مجلس التعاون الست، كل رقم بمصدره وتاريخه." : "Published official figures on industry in the six GCC countries, each with its source and date."}</p>
<div class="stats gn">${tiles}</div>
<h3>${a ? "عدد المصانع في كل دولة (2026، حتى نهاية يوليو)" : "Factories per country (2026, to the end of July)"}<sup><a href="#src-b343">1</a></sup></h3>
<div class="tbl"><table class="bars"><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المصانع" : "Factories"}</th><th aria-hidden="true"></th></tr></thead><tbody>${rows}</tbody></table></div>
<p>${a ? `وفي أدلة المنصات الوطنية الخمس العاملة اليوم ${num(total)} مصنعاً وشركة${prods ? ` و${num(prods)} منتجاً` : ""}، تحديث ${date(snap)} من بيانات المنصات نفسها.` : `The directories of the five national platforms live today hold ${num(total)} factories and companies${prods ? ` and ${num(prods)} products` : ""}, updated ${date(snap)}, from the platforms' own data.`}</p>
<ol class="srcs">${srcs}</ol>`;
}

// ============================== pages ==============================
export const BODIES = {
  about(ctx) {
    const { reg, lang } = ctx, a = AR(lang), A = ABOUT;
    const T = (x) => esc(L(x, lang)).replace(/\(Federation of GCC Industries – FGCCI\)/g, (m) => `<bdi class="ltr">${m}</bdi>`);
    const item = ([code, ar, en]) => {
      const c = byCode(code), nm = esc(a ? ar : en);
      return `<li>${c.soon ? nm : `${cLink(reg, c, lang, a ? ar : en)} · ${out(c.url, `<span class="ltr">${esc(c.site)}</span>`, { track: "platform_click", country: c.code })}`}</li>`;
    };
    const map = gccMap({ href: (code) => P(reg, "c-" + code, lang), name: (code) => esc(L(byCode(code).name, lang)), soon: (code) => !!byCode(code).soon, label: a ? "دول مجلس التعاون الخليجي الست ومنصاتها الوطنية" : "The six GCC countries and their national platforms" });
    return `<p class="note"><strong class="ltr" lang="en" dir="ltr">${T(A.kicker)}</strong></p>
<h1>${T(A.h1)}</h1>
<p class="lead">${T(A.intro[0])}</p>
${A.intro.slice(1).map((x) => `<p>${T(x)}</p>`).join("\n")}
<div class="grid"><div class="card"><h2>${T(A.visionH)}</h2><p>${T(A.vision)}</p></div><div class="card"><h2>${T(A.missionH)}</h2><p>${T(A.mission)}</p></div></div>
<h2>${T(A.servicesH)}</h2>
<div class="grid">${A.services.map(([hA, dA, hE, dE], i) => `<div class="card"><h3>${i + 1}. ${esc(a ? hA : hE)}</h3><p>${esc(a ? dA : dE)}</p></div>`).join("")}</div>
<h2>${T(A.sixH)}</h2>
<p>${T(A.sixP)}</p>
${map}
<ul class="list">${A.six.map(item).join("")}</ul>
<p>${T(A.sixAfter)}</p>
<h2>${T(A.whoForH)}</h2>
<p>${T(A.whoFor)}</p>
<h2>${T(A.valueH)}</h2>
${A.value.map((x) => `<p>${T(x)}</p>`).join("\n")}
<p class="lead"><strong class="ltr" lang="en" dir="ltr">${T(A.close)}</strong></p>
<p class="note">${esc(L(IDENTITY.operator, lang))}. <a href="${P(reg, "contact", lang)}">${a ? "بيانات التواصل" : "Contact details"}</a></p>`;
  },

  countries(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "منظومة صنع في الخليج تغطي دول مجلس التعاون الخليجي الست. لخمس دول منصاتها الوطنية العاملة اليوم، ومنصة مملكة البحرين قريباً." : "Made in GCC covers the six Gulf Cooperation Council countries. Five have their national platform live today; the Kingdom of Bahrain's is coming soon."}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المنصة الوطنية" : "National platform"}</th><th>${a ? "المصانع والشركات" : "Factories & companies"}</th><th>${a ? "مناقصات مفتوحة" : "Open tenders"}</th><th>${a ? "تاريخ الأرقام" : "Figures as of"}</th></tr></thead><tbody>
${COUNTRIES.map((c) => { const S = snap.countries[c.code]; return c.soon ? `<tr><td>${cLink(reg, c, lang)}</td><td colspan="4">${a ? "قريباً" : "Coming soon"}</td></tr>` : `<tr><td>${cLink(reg, c, lang)}</td><td>${esc(L(c.platform, lang))}<br><span class="note ltr">${esc(c.site)}</span></td><td>${num(S.counts.factories)}</td><td>${num(S.counts.open_tenders)}</td><td>${S.today}</td></tr>`; }).join("")}
</tbody></table></div>
${COUNTRIES.map((c) => { const S = snap.countries[c.code]; return `<h2>${cLink(reg, c, lang, L(c.official, lang))}</h2><p>${esc(L(c.overview, lang))}</p>${c.soon ? `<p>${a ? "لا توجد منصة وطنية بعد؛ ستُعلن على هذه الصفحة عند إطلاقها." : "There is no national platform yet; it will be announced on this page when it launches."}</p>` : `<p>${a ? "المنصة" : "Platform"}: ${out(c.url, esc(L(c.platform, lang)), { track: "platform_click", country: c.code })} · ${a ? "المساعدون" : "Assistants"}: ${esc(L(c.assistants, lang))}</p><p class="note">${srcLine(S, c, lang)}</p>`}`; }).join("\n")}
<h2>${a ? "كيف تختار المنصة المناسبة؟" : "Which platform is right for you?"}</h2>
<p>${a ? "سجّل في منصة الدولة التي يقع فيها مصنعك أو التي تريد البيع فيها. يمكنك التسجيل في أكثر من منصة، ولكل منصة قواعدها وباقاتها وعملتها." : "Register on the platform of the country where your factory is, or where you want to sell. You can register on more than one platform; each has its own rules, packages and currency."} <a href="${P(reg, "membership", lang)}">${a ? "التسجيل والباقات" : "Registration and packages"}</a>.</p>`;
  },

  country(ctx) {
    const { reg, snap, lang, p } = ctx, a = AR(lang), c = byCode(p.country), S = snap.countries[c.code];
    if (c.soon) return bahrain(ctx);
    const nb = c.neighbours.map(byCode);
    const k = S.counts;
    const sectors = S.top_sectors.map((s) => `<li>${esc(L([s.ar, s.en], lang))}: ${num(s.count)} ${a ? "مصنعاً" : "factories"}</li>`).join("");
    const samples = (S.samples && S.samples.factories || []).map((f) => `<li>${out(f.url, esc(a ? f.name_ar : f.name_en))} · ${esc(a ? f.sector_ar : f.sector_en)} · ${esc(a ? f.city_ar : f.city_en)}</li>`).join("");
    const zones = (S.zones || []).slice(0, 8).map((z) => esc(a ? z.name_ar : (z.name_en || z.name_ar))).join(a ? "، " : ", ");
    return `<div class="hero"><div><h1>${esc(L(p.h1, lang))}</h1>
<p class="lead">${esc(L(c.overview, lang))}</p></div>${flagImg(c, lang, 120, 90, false)}</div>
<dl class="facts"><dt>${a ? "المنصة الوطنية" : "National platform"}</dt><dd>${esc(L(c.platform, lang))} · ${out(c.url, `<span class="ltr">${esc(c.site)}</span>`, { track: "platform_click", country: c.code })}${c.siteNote ? `<br><span class="note">${esc(L(c.siteNote, lang))}</span>` : ""}</dd>
<dt>${a ? "المساعدون" : "Assistants"}</dt><dd>${esc(L(c.assistants, lang))}</dd>
<dt>${a ? "الباقات السنوية" : "Yearly packages"}</dt><dd>${esc(fees(c, lang))}</dd></dl>
<div class="cta">${out(S.links.register, a ? `سجّل مصنعك على ${esc(c.platform[0])}` : `Register on ${esc(c.platform[1])}`, { track: "registration_click", country: c.code, cls: "btn btn-gold" })}${out(S.links.factories, a ? "دليل المصانع على المنصة" : "The platform's factory directory", { track: "platform_click", country: c.code, cls: "btn" })}</div>
<h2>${a ? `${esc(c.platform[0])} بالأرقام` : `${esc(c.platform[1])} in figures`}</h2>
${statList(S, c, lang)}
<p class="note">${srcLine(S, c, lang)}</p>
<h2>${esc(L(c.kw.dir, lang))}</h2>
<p>${a ? `يضم دليل ${esc(c.platform[0])} ${num(k.factories)} مصنعاً وشركة ${esc(c.inName[0])}، مصنّفة حسب القطاع و${esc(c.regionUnit[0] === "منطقة إدارية" ? "المنطقة الإدارية" : c.regionUnit[0] === "محافظة" || c.regionUnit[0] === "محافظات" ? "المحافظة" : c.regionUnit[0] === "إمارات" ? "الإمارة" : "البلدية")}. هذه القطاعات الأكثر حضوراً في الدليل:` : `The ${esc(c.platform[1])} directory lists ${num(k.factories)} factories and companies ${esc(c.inName[1])}, by sector and by ${c.regionUnit[1].replace(/s$/, "").replace(/ie$/, "y")}. The sectors most present in it:`}</p>
<ul class="list">${sectors}</ul>
${samples ? `<h3>${a ? "من الدليل: منشآت من مصادر عامة" : "From the directory: public-source entries"}</h3><ul class="list">${samples}</ul><p class="note">${a ? "منشآت من مصادر عامة في دليل المنصة – غير مسجّلة في المنصة. اسم وقطاع ومدينة فقط، دون أي بيانات تواصل." : "Public-source entries of the platform's directory – not registered on the platform. Name, sector and city only, no contact data."}</p>` : ""}
${k.products ? `<p>${a ? `وفي سوق المنتجات على المنصة ${num(k.products)} منتجاً.` : `The platform's product market shows ${num(k.products)} products.`} ${out(S.links.market, a ? "سوق المنتجات" : "The product market", { track: "platform_click", country: c.code })}</p>` : ""}
<h2>${esc(L(c.kw.sup, lang))}</h2>
<p>${a ? `تنشر ${esc(c.platform[0])} المناقصات${k.open_rfqs || S.published.rfqs ? " وطلبات عروض الأسعار" : ""} المحلية. يوم ${S.today} كانت ${num(k.open_tenders)} مناقصة مفتوحة${k.open_rfqs ? ` و${num(k.open_rfqs)} طلب عرض سعر مفتوح` : ""}، من أصل ${num(S.published.tenders)} مناقصة${S.published.rfqs ? ` و${num(S.published.rfqs)} طلب سعر` : ""} منشورة في قوائمها (مفتوحة ومغلقة).` : `${esc(c.platform[1])} publishes local tenders${k.open_rfqs || S.published.rfqs ? " and requests for quotation" : ""}. On ${S.today} it showed ${num(k.open_tenders)} open tenders${k.open_rfqs ? ` and ${num(k.open_rfqs)} open RFQs` : ""}, out of ${num(S.published.tenders)} tenders${S.published.rfqs ? ` and ${num(S.published.rfqs)} RFQs` : ""} in its lists (open and closed).`}</p>
<p>${a ? "تفاصيل المناقصات وطلبات الأسعار (الجهة الطارحة والقيمة والمستندات) للأعضاء فقط. الموردون المسجّلون يتابعونها ويردّون عليها من المنصة حسب باقاتهم." : "Tender and RFQ details (issuing body, value, documents) are for members only. Registered suppliers follow them and respond from the platform according to their package."}</p>
<div class="cta">${out(S.links.tenders, a ? "المناقصات على المنصة" : "Tenders on the platform", { track: "platform_click", country: c.code, cls: "btn" })}${k.open_rfqs || S.published.rfqs ? out(S.links.rfqs, a ? "طلبات الأسعار على المنصة" : "RFQs on the platform", { track: "platform_click", country: c.code, cls: "btn" }) : ""}</div>
<h2>${a ? "المدن والمناطق الصناعية والمشروعات" : "Industrial cities, zones and projects"}</h2>
<p>${a ? `ترصد المنصة ${num(k.zones)} مدينة ومنطقة صناعية وحرة ${esc(c.inName[0])} بمصادرها العامة (${zoneSummary(S, lang)})، منها: ${zones}.` : `The platform lists ${num(k.zones)} industrial cities and zones ${esc(c.inName[1])} with their public sources (${zoneSummary(S, lang)}), among them ${zones}.`}</p>
${k.projects ? `<p>${a ? `وتعرض ${num(k.projects)} مشروعاً، لكل منها مصدره المنشور.` : `It also shows ${num(k.projects)} projects, each with its published source.`} ${out(S.links.projects, a ? "المشروعات على المنصة" : "Projects on the platform", { track: "platform_click", country: c.code })}</p>` : ""}
<h2>${esc(L(c.kw.exp, lang))}</h2>
<p>${a ? `للمصدّرين والمستثمرين: تعرّفوا على المصانع والمنتجات ${esc(c.adj[0])} في الدليل وتواصلوا عبر المنصة. ولمن يريد التصدير إلى ${esc(c.name[0])}، يعرض الدليل الصناعات المحلية وتعرض قوائم المناقصات والطلبات ما يحتاجه السوق.` : `For exporters and investors: discover ${esc(c.adj[1])} factories and products in the directory and connect through the platform. For those exporting to ${esc(c.name[1])}, the directory shows local industry and the tender and request lists show what the market buys.`} <a href="${P(reg, "export", lang)}">${a ? "التصدير والتجارة الخليجية" : "Export and Gulf trade"}</a>.</p>
<h2>${esc(L(c.kw.reg, lang))}</h2>
<p>${a ? `${esc(c.platform[0])} ${esc(c.kw.biz[0])} للمصانع والشركات والموردين. التسجيل والدفع يتمّان على صفحة التسجيل في موقع المنصة نفسه:` : `${esc(c.platform[1])} is ${esc(c.kw.biz[1])} for factories, companies and suppliers. Registration and payment take place on the platform's own registration page:`}</p>
${registerSteps(lang, c)}
<p>${a ? "الباقات الخمس" : "The five packages"}: ${PACKAGES.map((x, i) => `${esc(a ? x.ar : x.en)} (${esc(L(x.prod, lang))}) — ${c.fees.values[i]} ${esc(L(c.fees.cur, lang))}`).join(a ? "؛ " : "; ")}. ${a ? "سنوياً" : "Yearly"}${c.fees.vat ? (a ? "، " : ", ") + esc(L(c.fees.vat, lang)) : ""}.</p>
<div class="cta">${out(S.links.register, a ? "صفحة التسجيل الرسمية" : "The official registration page", { track: "registration_click", country: c.code, cls: "btn btn-gold" })}</div>
<p class="note">${a ? "لا تطلب المنصة كلمات مرور أو رموز تحقق خارج صفحاتها الرسمية." : "The platform never asks for passwords or verification codes outside its official pages."}</p>
<h2>${a ? "الأسواق المجاورة في الخليج" : "Neighbouring Gulf markets"}</h2>
<ul class="list">${nb.map((n) => `<li>${cLink(reg, n, lang, n.soon ? (a ? `${n.official[0]} (المنصة قريباً)` : `${n.official[1]} (platform coming soon)`) : (a ? `${n.name[0]}: ${n.platform[0]}` : `${n.name[1]}: ${n.platform[1]}`))}</li>`).join("")}<li><a href="${P(reg, "countries", lang)}">${a ? "كل دول الخليج ومنصاتها" : "All GCC countries and their platforms"}</a></li></ul>
<p><a href="${P(reg, "suppliers", lang)}">${a ? "الموردون وفرص التوريد في الخليج" : "Suppliers and procurement across the GCC"}</a> · <a href="${P(reg, "industries", lang)}">${a ? "القطاعات الصناعية الخليجية" : "GCC industrial sectors"}</a> · <a href="${SITE.explore}?lang=${lang}&amp;country=${c.code}">${a ? `${c.name[0]} على الخريطة التفاعلية` : `${c.name[1]} on the interactive map`}</a></p>`;
  },

  industries(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    const total = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.factories, 0);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? `تضم أدلة المصانع في المنصات الوطنية الخمس ${num(total)} مصنعاً وشركة صناعية (مجموع ما تعرضه كل منصة، تحديث ${date(snap)}). هنا القطاعات الأكثر حضوراً في كل دليل، لمن يبحث عن مصانع في الخليج أو موردين صناعيين في قطاع بعينه.` : `The factory directories of the five national platforms list ${num(total)} factories and industrial companies (the sum of what each platform shows, updated ${date(snap)}). Below are the sectors most present in each directory, for anyone looking for factories in the Gulf or industrial suppliers in a given sector.`}</p>
<p class="note">${a ? "لكل منصة تصنيفها الخاص للقطاعات، لذلك تُعرض القطاعات دولةً دولة ولا تُجمع بين الدول." : "Each platform has its own sector classification, so sectors are shown country by country and never added up across countries."}</p>
${LIVE.map((c) => { const S = snap.countries[c.code]; return `<h2>${a ? `القطاعات الصناعية ${esc(c.inName[0])}` : `Industrial sectors ${esc(c.inName[1])}`}</h2>
<div class="tbl"><table><thead><tr><th>${a ? "القطاع" : "Sector"}</th><th>${a ? "عدد المصانع في الدليل" : "Factories in the directory"}</th></tr></thead><tbody>${S.top_sectors.map((s) => `<tr><td>${esc(L([s.ar, s.en], lang))}</td><td>${num(s.count)}</td></tr>`).join("")}</tbody></table></div>
<p>${cLink(reg, c, lang, a ? `دليل المصانع ${esc(c.inName[0])}` : `The ${c.name[1]} factory directory`)} · ${out(S.links.factories, esc(L(c.platform, lang)), { track: "platform_click", country: c.code })}</p>
<p class="note">${srcLine(S, c, lang)}</p>`; }).join("\n")}
<h2>${a ? "القطاعات المشتركة بين دول الخليج" : "Sectors shared across the GCC"}</h2>
<p>${a ? "تظهر صناعات مواد البناء والمعادن والأغذية والبلاستيك والتغليف في قوائم القطاعات الأعلى لأكثر من دولة، وهي نقطة بداية جيدة للبحث عن مصانع وموردين في أكثر من سوق خليجية." : "Building materials, metals, food and plastics & packaging appear among the top sectors of more than one country — a good starting point for finding factories and suppliers in several Gulf markets."} <a href="${P(reg, "suppliers", lang)}">${a ? "الموردون وفرص التوريد" : "Suppliers and procurement"}</a> · <a href="${P(reg, "membership", lang)}">${a ? "أضف مصنعك إلى الدليل" : "Add your factory to the directory"}</a></p>`;
  },

  suppliers(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "إذا كنت تبحث عن موردين في الخليج أو عن فرص توريد ومشتريات، فمدخلك هو المنصة الوطنية لكل دولة: فيها دليل المصانع والموردين، وسوق المنتجات، والمناقصات وطلبات عروض الأسعار." : "If you are looking for suppliers in the GCC or for procurement opportunities, your entry point is each country's national platform: its factory and supplier directory, its product market, and its tenders and requests for quotation."}</p>
<h2>${a ? "دليل الموردين الخليجيين" : "The GCC supplier directories"}</h2>
<p>${a ? "كل منصة وطنية تعرض دليلاً للمصانع والشركات يمكن البحث فيه حسب القطاع والمنطقة. المشتري يجد فيه الموردين، والمورد يضيف فيه شركته ومنتجاته." : "Each national platform shows a directory of factories and companies, searchable by sector and region. Buyers find suppliers there; suppliers add their company and products."}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المصانع والشركات" : "Factories & companies"}</th><th>${a ? "المنتجات" : "Products"}</th><th>${a ? "الدليل" : "Directory"}</th></tr></thead><tbody>${LIVE.map((c) => { const S = snap.countries[c.code]; return `<tr><td>${cLink(reg, c, lang)}</td><td>${num(S.counts.factories)}</td><td>${S.counts.products ? num(S.counts.products) : "—"}</td><td>${out(S.links.factories, esc(L(c.platform, lang)), { track: "platform_click", country: c.code })}</td></tr>`; }).join("")}</tbody></table></div>
<p class="note">${a ? `الأرقام كما تعرضها المنصات يوم ${date(snap)}. «—» تعني أن المنصة لا تعرض سوق منتجات بعد.` : `Figures as the platforms show them on ${date(snap)}. «—» means the platform shows no product market yet.`}</p>
<h2>${a ? "فرص التوريد والمشتريات: المناقصات وطلبات الأسعار" : "Procurement opportunities: tenders and RFQs"}</h2>
<p>${a ? "تنشر المنصات الوطنية المناقصات وطلبات عروض الأسعار المحلية. يرى الزائر عنوان الفرصة وقطاعها ومدينتها وتاريخ إغلاقها، وتبقى تفاصيلها (الجهة الطارحة والقيمة والمستندات) للأعضاء فقط." : "The national platforms publish local tenders and requests for quotation. Visitors see an opportunity's title, sector, city and closing date; its details (issuing body, value, documents) are for members only."}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "مناقصات مفتوحة" : "Open tenders"}</th><th>${a ? "طلبات أسعار مفتوحة" : "Open RFQs"}</th><th>${a ? "تاريخ الأرقام" : "As of"}</th></tr></thead><tbody>${LIVE.map((c) => { const S = snap.countries[c.code]; return `<tr><td>${cLink(reg, c, lang)}</td><td>${out(S.links.tenders, num(S.counts.open_tenders), { track: "platform_click", country: c.code })}</td><td>${S.published.rfqs ? out(S.links.rfqs, num(S.counts.open_rfqs), { track: "platform_click", country: c.code }) : "—"}</td><td>${S.today}</td></tr>`; }).join("")}</tbody></table></div>
<h2>${a ? "ما هو طلب عرض السعر RFQ؟" : "What is a request for quotation (RFQ)?"}</h2>
<p>${a ? "طلب عرض السعر طلب ينشره مشترٍ يصف ما يحتاجه من منتج أو خدمة، فيقدّم الموردون المهتمون عروضهم. على المنصات الوطنية يتابع الموردون المسجّلون الطلبات التي تطابق نشاطهم ويردّون عليها من المنصة حسب باقاتهم. والمناقصة طرح رسمي لعقد توريد أو تنفيذ تحكمه شروط الجهة الطارحة." : "An RFQ is a request a buyer publishes to describe the product or service they need, so that interested suppliers send their offers. On the national platforms, registered suppliers follow the requests that match their activity and respond from the platform according to their package. A tender is a formal call for a supply or works contract under the issuing body's own conditions."}</p>
<h2>${a ? "تسجيل الموردين" : "Supplier registration"}</h2>
<p>${a ? "ليصل إليك المشترون ولتتابع فرص التوريد، سجّل شركتك كمورد في منصة دولتك. التسجيل والدفع على صفحة التسجيل في موقع المنصة." : "To be found by buyers and to follow procurement opportunities, register your company as a supplier on your country's platform. Registration and payment take place on the platform's registration page."}</p>
<div class="cta">${LIVE.map((c) => out(snap.countries[c.code].links.register, a ? `التسجيل ${esc(c.inName[0])}` : `Register ${esc(c.inName[1])}`, { track: "registration_click", country: c.code, cls: "btn" })).join("")}</div>
`;
  },

  products(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    const tot = LIVE.reduce((s, c) => s + (snap.countries[c.code].counts.products || 0), 0);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? `تعرض أسواق المنصات الوطنية ${num(tot)} منتجاً من مصانع وشركات دول الخليج (تحديث ${date(snap)}). اختر الدولة وافتح سوق منتجاتها.` : `The national platforms' markets show ${num(tot)} products from factories and companies of the Gulf countries (updated ${date(snap)}). Choose a country and open its product market.`}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المنتجات" : "Products"}</th><th>${a ? "سوق المنتجات" : "Product market"}</th></tr></thead><tbody>${LIVE.map((c) => { const S = snap.countries[c.code]; return `<tr><td>${cLink(reg, c, lang)}</td><td>${S.counts.products ? num(S.counts.products) : "—"}</td><td>${S.counts.products ? out(S.links.market, esc(L(c.platform, lang)), { track: "platform_click", country: c.code }) : (a ? "قريباً" : "Coming soon")}</td></tr>`; }).join("")}<tr><td>${cLink(reg, byCode("BH"), lang)}</td><td colspan="2">${a ? "قريباً" : "Coming soon"}</td></tr></tbody></table></div>
${LIVE.filter((c) => snap.countries[c.code].counts.products).map((c) => { const S = snap.countries[c.code]; return `<h2>${a ? `المنتجات الوطنية ${esc(c.inName[0])}` : `National products ${esc(c.inName[1])}`}</h2>
<p>${a ? `القطاعات الأكثر حضوراً في دليل ${esc(c.platform[0])}:` : `The sectors most present in the ${esc(c.platform[1])} directory:`} ${S.top_sectors.slice(0, 6).map((x) => esc(L([x.ar, x.en], lang))).join(a ? "، " : ", ")}.</p>
<p>${out(S.links.market, a ? `سوق المنتجات ${esc(c.inName[0])}` : `The product market ${esc(c.inName[1])}`, { track: "platform_click", country: c.code, cls: "btn" })}</p>`; }).join("\n")}
<h2>${a ? "اعرض منتجاتك" : "Show your products"}</h2>
<p>${a ? "سجّل مصنعك أو شركتك في منصة دولتك وأضف منتجاتك حسب باقتك، لتظهر للمشترين في الأسواق الخليجية." : "Register your factory or company on your country's platform and add your products according to your package, so buyers in the Gulf markets can find them."} <a href="${P(reg, "membership", lang)}">${a ? "الباقات والعضوية" : "Packages and membership"}</a> · <a href="${P(reg, "industries", lang)}">${a ? "القطاعات" : "Industries"}</a></p>`;
  },

  tenders(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    const openOf = (c) => (snap.countries[c.code].samples?.opportunities || []).filter((o) => o.closing >= snap.countries[c.code].today && (a || o.title_en)).slice(0, 4);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "المناقصات وطلبات عروض الأسعار المفتوحة اليوم والمشاريع على المنصات الوطنية لدول الخليج، دولةً دولة." : "The tenders and requests for quotation open today, and the projects, on the national platforms of the Gulf countries, country by country."}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "مناقصات مفتوحة" : "Open tenders"}</th><th>${a ? "طلبات أسعار مفتوحة" : "Open RFQs"}</th><th>${a ? "المشاريع" : "Projects"}</th><th>${a ? "التاريخ" : "Date"}</th></tr></thead><tbody>${LIVE.map((c) => { const S = snap.countries[c.code]; return `<tr><td>${cLink(reg, c, lang)}</td><td>${out(S.links.tenders, num(S.counts.open_tenders), { track: "platform_click", country: c.code })}</td><td>${S.published.rfqs ? out(S.links.rfqs, num(S.counts.open_rfqs), { track: "platform_click", country: c.code }) : "—"}</td><td>${out(S.links.projects, num(S.counts.projects), { track: "platform_click", country: c.code })}</td><td>${S.today}</td></tr>`; }).join("")}</tbody></table></div>
${LIVE.map((c) => { const S = snap.countries[c.code], ops = openOf(c); return `<h2>${a ? `المناقصات وطلبات الأسعار ${esc(c.inName[0])}` : `Tenders and RFQs ${esc(c.inName[1])}`}</h2>
${ops.length ? `<ul class="list">${ops.map((o) => `<li><strong>${esc(a ? o.title_ar : o.title_en)}</strong> · ${esc(o.kind === "rfq" ? (a ? "طلب أسعار" : "RFQ") : (a ? "مناقصة" : "Tender"))}${(a ? o.sector_ar : o.sector_en) ? ` · ${esc(a ? o.sector_ar : o.sector_en)}` : ""}${(a ? o.city_ar : o.city_en) ? ` · ${esc(a ? o.city_ar : o.city_en)}` : ""} · ${a ? "تُغلق" : "closes"} ${esc(o.closing)}</li>`).join("")}</ul>` : ""}
<p>${out(S.links.tenders, a ? `كل المناقصات ${esc(c.inName[0])}` : `All tenders ${esc(c.inName[1])}`, { track: "platform_click", country: c.code, cls: "btn" })}${S.published.rfqs ? ` ${out(S.links.rfqs, a ? "طلبات الأسعار" : "RFQs", { track: "platform_click", country: c.code, cls: "btn" })}` : ""} ${out(S.links.projects, a ? "المشاريع" : "Projects", { track: "platform_click", country: c.code, cls: "btn" })}</p>`; }).join("\n")}
<p><a href="${P(reg, "suppliers", lang)}">${a ? "الموردون والمشتريات" : "Suppliers and procurement"}</a> · <a href="${P(reg, "investment", lang)}">${a ? "المشروعات والاستثمار" : "Projects and investment"}</a> · <a href="${P(reg, "membership", lang)}">${a ? "الباقات والعضوية" : "Packages and membership"}</a></p>`;
  },

  export(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "التصدير إلى دول الخليج يبدأ بمعرفة السوق: من يصنع ماذا في كل دولة، وما الذي يشتريه السوق. المنصات الوطنية تعرض الأمرين: أدلة المصانع والمنتجات، وقوائم المناقصات وطلبات الأسعار." : "Exporting to the GCC starts with knowing the market: who makes what in each country, and what the market buys. The national platforms show both: factory and product directories, and tender and request lists."}</p>
<h2>${a ? "دخول الأسواق الخليجية خطوة بخطوة" : "Entering the Gulf markets, step by step"}</h2>
<ol class="list">${(a ? ["اختر السوق: لكل دولة منصتها الوطنية وأرقامها في صفحة الدولة.", "ادرس القطاع: القطاعات الأكثر حضوراً في كل دليل تبيّن الصناعات المحلية والمنافسة.", "تابع الطلب: المناقصات وطلبات الأسعار المنشورة تبيّن ما يشتريه السوق (تفاصيلها للأعضاء).", "اعرض منتجاتك: بالتسجيل في المنصة الوطنية وإضافة منتجاتك حسب باقتك.", "تواصل عبر المنصة مع المشترين والموردين."] : ["Choose the market: each country's national platform and its figures are on the country page.", "Study the sector: the sectors most present in each directory show local industry and competition.", "Follow demand: published tenders and requests for quotation show what the market buys (details for members).", "Show your products: register on the national platform and add your products according to your package.", "Connect with buyers and suppliers through the platform."]).map((x) => `<li>${x}</li>`).join("")}</ol>
<h2>${a ? "الأسواق الخمس وفرص التجارة الخليجية" : "The five markets and Gulf trade opportunities"}</h2>
<div class="grid">${LIVE.map((c) => { const S = snap.countries[c.code]; return `<div class="card"><h3>${cLink(reg, c, lang, a ? `التصدير إلى ${c.name[0]}` : `Export to ${c.name[1]}`)}</h3><p>${a ? `${num(S.counts.factories)} مصنعاً وشركة في الدليل، و${num(S.counts.open_tenders)} مناقصة مفتوحة (${S.today}).` : `${num(S.counts.factories)} factories and companies in the directory, ${num(S.counts.open_tenders)} open tenders (${S.today}).`}</p><p>${out(S.links.home, esc(L(c.platform, lang)), { track: "platform_click", country: c.code })}</p></div>`; }).join("")}</div>
<h2>${a ? "التصدير من الخليج إلى الأسواق الأخرى" : "Exporting from the GCC to other markets"}</h2>
<p>${a ? "للمصنّع الخليجي: الباقات الأعلى في المنصات تتيح الظهور في أسواق أوسع (الخليجية والعربية ثم أفريقيا وآسيا وأوروبا والعالم، حسب الباقة)، ويُدرج الشريك الأساسي والشريك الاستراتيجي في دليل المصدّرين بالمنصة. التفاصيل في صفحة الباقات بكل منصة." : "For GCC manufacturers: the higher packages on the platforms open wider markets (the GCC and Arab markets, then Africa, Asia, Europe and the world, depending on the package), and Core Partner and Strategic Partner members are listed in the platform's exporters directory. Details are on each platform's packages page."} <a href="${P(reg, "membership", lang)}">${a ? "الباقات" : "Packages"}</a></p>
<h2>${a ? "للمستوردين والشركات العالمية" : "For importers and international companies"}</h2>
<p>${a ? "الشركة العالمية التي تريد دخول السوق الخليجية تبدأ من صفحة الدولة: اسم المنصة الوطنية وموقعها، والقطاعات، وطريقة التسجيل. ويمكن سؤال زايد في قاعة العرض بأي لغة." : "An international company that wants to enter the Gulf market starts from the country page: the national platform's name and site, its sectors and how to register. Zayed in the presentation room answers in any language."} <a href="${a ? "/" : "/en/"}">${a ? "قاعة العرض" : "The presentation room"}</a></p>
<p class="note">${a ? "لا تقدّم المنصات استشارة جمركية أو قانونية." : "The platforms give no customs or legal advice."}</p>`;
  },

  investment(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    const totP = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.projects, 0), totZ = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.zones, 0);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? `تنشر المنصات الوطنية الخمس ${num(totP)} مشروعاً، لكل منها مصدره المنشور، وترصد ${num(totZ)} مدينة ومنطقة صناعية وحرة بمصادرها العامة (تحديث ${date(snap)}). هذه نقطة بداية لمن يبحث عن فرص الأعمال والتوسع الصناعي في الخليج.` : `The five national platforms publish ${num(totP)} projects, each with its published source, and list ${num(totZ)} industrial cities and zones with their public sources (updated ${date(snap)}). A starting point for anyone looking for business and industrial expansion opportunities in the Gulf.`}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المشروعات" : "Projects"}</th><th>${a ? "المدن والمناطق الصناعية والحرة" : "Industrial cities & zones"}</th></tr></thead><tbody>${LIVE.map((c) => { const S = snap.countries[c.code]; return `<tr><td>${cLink(reg, c, lang)}</td><td>${out(S.links.projects, num(S.counts.projects), { track: "platform_click", country: c.code })}</td><td>${num(S.counts.zones)}<br><span class="note">${zoneSummary(S, lang)}</span></td></tr>`; }).join("")}</tbody></table></div>
${LIVE.map((c) => { const S = snap.countries[c.code]; const z = (S.zones || []).slice(0, 6).map((x) => esc(a ? x.name_ar : (x.name_en || x.name_ar))).join(a ? "، " : ", "); return `<h2>${a ? `فرص الأعمال والمناطق الصناعية ${esc(c.inName[0])}` : `Business opportunities and industrial zones ${esc(c.inName[1])}`}</h2><p>${a ? `من المدن والمناطق التي ترصدها ${esc(c.platform[0])}: ${z}.` : `Among the cities and zones ${esc(c.platform[1])} lists: ${z}.`}</p><p class="note">${srcLine(S, c, lang)}</p>`; }).join("\n")}
<h2>${a ? "ملاحظة للمستثمرين" : "A note for investors"}</h2>
<p>${a ? "تفاصيل المشروعات والمشتريات والترسيات للأعضاء فقط. المنصات نافذة على المعلومات والفرص المنشورة ومدخل للتواصل." : "Project, procurement and award details are for members only. The platforms are a window on published information and opportunities and a way to connect."} <a href="${P(reg, "membership", lang)}">${a ? "العضوية" : "Membership"}</a> · <a href="${P(reg, "countries", lang)}">${a ? "دول الخليج" : "GCC countries"}</a></p>`;
  },

  membership(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${esc(L(IDENTITY.positioning, lang))}</p>
<p>${a ? "سجّل مصنعك أو شركتك كمورد في منصة دولتك الخليجية ليظهر في دليل المصانع، وتعرض منتجاتك في الأسواق الخليجية، وتتابع فرص التوريد. التسجيل والدفع يتمّان على صفحة التسجيل في موقع المنصة الوطنية." : "Register your factory or company as a supplier on your GCC country's platform: be listed in the factory directory, show your products in the Gulf markets and follow procurement opportunities. Registration and payment take place on the national platform's registration page."}</p>
<h2>${a ? "خطوات التسجيل" : "How to register"}</h2>
${registerSteps(lang)}
<h2>${a ? "الباقات الخمس في كل منصة وطنية" : "The five packages on each national platform"}</h2>
<div class="tbl"><table><thead><tr><th>${a ? "الباقة" : "Package"}</th><th>${a ? "المنتجات" : "Products"}</th></tr></thead><tbody>${PACKAGES.map((x) => `<tr><td>${esc(a ? x.ar : x.en)}</td><td>${esc(L(x.prod, lang))}</td></tr>`).join("")}</tbody></table></div>
<h2>${a ? "الرسوم السنوية لكل منصة بعملتها" : "Yearly fees of each platform, in its currency"}</h2>
<div class="tbl"><table><thead><tr><th>${a ? "المنصة" : "Platform"}</th><th>${a ? "الرسوم السنوية للباقات الخمس" : "Yearly fees of the five packages"}</th><th>${a ? "التسجيل" : "Register"}</th></tr></thead><tbody>${LIVE.map((c) => `<tr><td>${cLink(reg, c, lang, L(c.platform, lang))}</td><td>${esc(fees(c, lang))}</td><td>${out(snap.countries[c.code].links.register, a ? "صفحة التسجيل" : "Registration page", { track: "registration_click", country: c.code })}</td></tr>`).join("")}<tr><td>${cLink(reg, byCode("BH"), lang, a ? "البحرين" : "Bahrain")}</td><td colspan="2">${a ? "قريباً" : "Coming soon"}</td></tr></tbody></table></div>
<p class="note">${a ? "الرسوم بالترتيب: تسجيل بيانات الشركة فقط، الأساسية، المميزة، الشريك الأساسي، الشريك الاستراتيجي. لا تُخلط رسوم دولة أو عملتها بأخرى، ولا توجد رسوم أو خصومات غير المذكورة هنا." : "Fees in order: Company data only, Basic, Premium, Core Partner, Strategic Partner. One country's fees or currency never apply to another, and there are no fees or discounts other than those listed here."}</p>
<h2>${a ? "باقات صنع في الخليج" : "Made in GCC's own packages"}</h2>
<p>${a ? "لمنصة صنع في الخليج باقاتها الخليجية أيضاً: 4,000 · 10,000 · 25,000 · 50,000 · 100,000 درهم سنوياً، غير شاملة ضريبة القيمة المضافة. سجّل منشأتك في باقات صنع في الخليج من" : "Made in GCC has its own Gulf packages too: 4,000 · 10,000 · 25,000 · 50,000 · 100,000 AED a year, VAT not included. Register your company on Made in GCC's packages on"} <a href="${P(reg, "register", lang)}">${a ? "صفحة التسجيل في صنع في الخليج" : "the Made in GCC registration page"}</a>${a ? "، أو سجّل في منصة دولتك:" : ", or register on your country's platform:"}</p>
<div class="cta">${LIVE.map((c) => out(snap.countries[c.code].links.register, a ? `سجّل ${esc(c.inName[0])}` : `Register ${esc(c.inName[1])}`, { track: "registration_click", country: c.code, cls: "btn btn-gold" })).join("")}</div>
<p class="note">${a ? "لا تشارك كلمات المرور أو بيانات البطاقات أو رموز التحقق إلا في صفحة الدفع الرسمية للمنصة." : "Never share passwords, card details or verification codes except on the platform's official payment page."} <a href="${P(reg, "faq", lang)}">${a ? "الأسئلة الشائعة" : "FAQ"}</a></p>`;
  },

  how(ctx) {
    const { reg, lang } = ctx, a = AR(lang);
    const steps = a
      ? [["المصنع", "يسجّل المصنع أو الشركة في منصة دولته فيظهر في دليل المصانع."], ["المنتج", "يضيف منتجاته إلى سوق المنتجات حسب باقته."], ["المشتري", "يبحث المشتري في الدليل والسوق عن المورد المناسب."], ["طلب عرض السعر", "ينشر المشتري طلب عرض سعر، فيرد الموردون المسجّلون."], ["المناقصة", "تُنشر المناقصات، وتفاصيلها للأعضاء."], ["المشتريات", "يتابع المورد فرص الشراء التي تطابق نشاطه."], ["التعاقد", "يتم التعاقد بين الطرفين وفق شروطهما."], ["التصدير", "ينتقل المنتج إلى أسواق الخليج وما بعدها."]]
      : [["Factory", "A factory or company registers on its country's platform and appears in the factory directory."], ["Product", "It adds its products to the product market according to its package."], ["Buyer", "A buyer searches the directory and the market for the right supplier."], ["Request for quotation", "The buyer publishes an RFQ and registered suppliers respond."], ["Tender", "Tenders are published; their details are for members."], ["Procurement", "The supplier follows the purchasing opportunities that match its activity."], ["Contract", "The parties contract on their own terms."], ["Export", "The product moves into the Gulf markets and beyond."]];
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "صنع في الخليج مدخل واحد إلى المنصات الوطنية لدول مجلس التعاون. كل منصة تدير دليلها وسوقها وفرصها، وصنع في الخليج تربطها في رحلة واحدة من المصنع إلى التصدير." : "Made in GCC is one entrance to the national platforms of the GCC countries. Each platform runs its own directory, market and opportunities; Made in GCC links them into one journey from factory to export."}</p>
<h2>${a ? "الرحلة: من المصنع إلى التصدير" : "The journey: from factory to export"}</h2>
<ol class="list">${steps.map(([t, d]) => `<li><strong>${t}</strong>: ${d}</li>`).join("")}</ol>
<h2>${a ? "من يستفيد؟" : "Who benefits?"}</h2>
<div class="grid">${(a ? [["المصانع والمصنّعون", "حضور أوسع في الأسواق الخليجية، وعرض المنتجات، ومتابعة طلبات المشترين."], ["الموردون والموزعون", "الظهور في دليل الموردين والرد على المناقصات وطلبات الأسعار."], ["المشترون والمشتريات", "العثور على مصانع وموردين حسب القطاع والدولة."], ["المصدّرون والمستثمرون", "معرفة الصناعات والمشروعات والمناطق الصناعية في كل دولة."]] : [["Factories and manufacturers", "A wider presence in the Gulf markets, products on show and buyer requests to follow."], ["Suppliers and distributors", "A place in the supplier directory and access to tenders and RFQs."], ["Buyers and procurement teams", "Factories and suppliers by sector and country."], ["Exporters and investors", "Each country's industries, projects and industrial zones."]]).map(([t, d]) => `<div class="card"><h3>${t}</h3><p>${d}</p></div>`).join("")}</div>
<h2>${a ? "الأدوات" : "The tools"}</h2>
<ul class="list"><li><a href="${a ? "/" : "/en/"}">${a ? "قاعة العرض" : "The presentation room"}</a>: ${a ? "زايد يقدّم الدول ومنصاتها على طاولة الخليج، مع مكالمة مباشرة عندما تكون متاحة." : "Zayed presents the countries and their platforms at the GCC table, with a live call when it is available."}</li><li><a href="${SITE.explore}?lang=${lang}">${a ? "خريطة الخليج التفاعلية" : "The interactive GCC map"}</a>: ${a ? "لوحة كل دولة بأرقامها، ومساعد نصي يبحث في بيانات المنصات." : "each country's panel with its figures, and a text assistant that searches the platforms' data."}</li><li><a href="${P(reg, "countries", lang)}">${a ? "صفحات الدول" : "The country pages"}</a>: ${a ? "المنصة والأرقام والتسجيل لكل دولة." : "each country's platform, figures and registration."}</li></ul>
<p><a href="${P(reg, "membership", lang)}">${a ? "ابدأ التسجيل" : "Start registering"}</a> · <a href="${P(reg, "faq", lang)}">${a ? "الأسئلة الشائعة" : "FAQ"}</a></p>`;
  },

  faq(ctx) {
    const { lang } = ctx;
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
${faqItems(ctx).map(([q, ans]) => `<details open><summary><h2 class="q">${esc(q)}</h2></summary><p>${esc(ans)}</p></details>`).join("\n")}`;
  },

  facts(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    const total = LIVE.reduce((s, c) => s + snap.countries[c.code].counts.factories, 0);
    const rows = a
      ? [["الاسم", "صنع في الخليج · منصة صنع في الخليج (Made in GCC)"], ["الموقع", "www.madeingcc.org"], ["ما هي؟", "منظومة أعمال رقمية تربط المنصات الوطنية «صنع في» لدول مجلس التعاون الخليجي: المصانع والمنتجات والموردون والمشتريات والتجارة والتصدير."], ["الأهداف", "ربط الأسواق الخليجية، وإبراز المصانع والشركات، وتسهيل الوصول إلى فرص الأعمال والتوريد، وفتح قنوات للتوسع التجاري والتصديري."], ["الدول", "الإمارات، السعودية، قطر، عُمان، الكويت، والبحرين (قريباً)."], ["المنصات الوطنية", LIVE.map((c) => `${c.platform[0]} (${c.site})`).join("، ")], ["المستفيدون", "المصانع والشركات الصناعية، والموردون والموزعون، والمشترون وفرق المشتريات، والمصدّرون والمستوردون، والمستثمرون، والشركات العالمية الراغبة في دخول السوق الخليجية."], ["الخدمات", "دليل المصانع والشركات، وسوق المنتجات، والمناقصات وطلبات الأسعار والمشروعات (تفاصيلها للأعضاء)، وخمس باقات سنوية في كل منصة."], ["التسجيل", "في صفحة التسجيل بموقع المنصة الوطنية: اختيار الباقة، ثم بيانات الشركة، ثم الدفع أو التفعيل."], ["كيف تعمل المنصات الوطنية؟", "لكل دولة منصتها بهويتها وباقاتها وعملتها ومساعديها، وتنشر بياناتها بنفسها؛ صنع في الخليج تعرض أرقامها بمصدرها وتاريخها وتحيل إليها."], ["كيف يصل المصنّع إلى أسواق الخليج؟", "بالتسجيل في منصة دولته أو منصة السوق التي يستهدفها، وعرض منتجاته، ومتابعة طلبات المشترين والمناقصات."], ["البيانات", `${num(total)} مصنعاً وشركة في أدلة المنصات الخمس، تحديث ${date(snap)}، من بيانات المنصات نفسها.`], ["المرشد الرقمي", "زايد، شخصية رقمية بالذكاء الاصطناعي، يتحدث العربية افتراضياً ويجيب بلغة الزائر."], ["الهوية", IDENTITY.umbrella[0] + "."], ["المشغّل", IDENTITY.operator[0].replace("المشغّل: ", "")]]
      : [["Name", "Made in GCC · صنع في الخليج"], ["Website", "www.madeingcc.org"], ["What is it?", "A digital business ecosystem that links the national «Made in» platforms of the Gulf Cooperation Council countries: factories, products, suppliers, procurement, trade and export."], ["Objectives", "Connect the Gulf markets, showcase factories and companies, make business and procurement opportunities easier to reach, and open channels for commercial and export expansion."], ["Countries", "The UAE, Saudi Arabia, Qatar, Oman, Kuwait, and Bahrain (coming soon)."], ["National platforms", LIVE.map((c) => `${c.platform[1]} (${c.site})`).join(", ")], ["Who benefits", "Factories and industrial companies, suppliers and distributors, buyers and procurement teams, exporters and importers, investors, and international companies entering the Gulf market."], ["Services", "A factory and company directory, a product market, tenders, RFQs and projects (details for members), and five yearly packages on each platform."], ["How to register", "On the national platform's registration page: choose a package, enter the company data, then pay or activate."], ["How do the national platforms work?", "Each country has its own platform with its own identity, packages, currency and assistants, and publishes its own data; Made in GCC shows their figures with source and date and links to them."], ["How do manufacturers reach GCC markets?", "By registering on their country's platform, or on the platform of the market they target, showing their products and following buyer requests and tenders."], ["Data", `${num(total)} factories and companies in the five platforms' directories, updated ${date(snap)}, from the platforms' own data.`], ["Digital guide", "Zayed, an AI digital persona; he speaks Arabic by default and answers in the visitor's language."], ["Identity", IDENTITY.umbrella[1] + "."], ["Operator", IDENTITY.operator[1].replace("Operator: ", "")]];
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "ملخص واقعي ومختصر للمنظومة، بالأسماء والمواقع الصحيحة، للزوار ولمحركات البحث والمساعدات الذكية." : "A short factual summary of the ecosystem, with the correct names and sites, for visitors, search engines and AI assistants."}</p>
<dl class="facts">${rows.map(([t, d]) => `<dt>${esc(t)}</dt><dd>${esc(d).replace("Made in GCC · صنع في الخليج", 'Made in GCC (in Arabic: <span lang="ar">صنع في الخليج</span>)')}</dd>`).join("")}</dl>
<p><a href="${P(reg, "about", lang)}">${a ? "عن المنصة" : "About the platform"}</a> · <a href="${P(reg, "countries", lang)}">${a ? "الدول ومنصاتها" : "Countries and platforms"}</a> · <a href="${P(reg, "faq", lang)}">${a ? "الأسئلة الشائعة" : "FAQ"}</a></p>`;
  },

  contact(ctx) {
    const { reg, snap, lang } = ctx, a = AR(lang);
    return `<h1>${esc(L(ctx.p.h1, lang))}</h1>
<p class="lead">${a ? "أسرع طريق إلى إجابة هو المنصة الوطنية للدولة التي يهمّك سوقها: فيها التسجيل وطلبات الأسعار والتواصل مع فريقها ومساعديها." : "The quickest way to an answer is the national platform of the country whose market matters to you: registration, requests for quotation and its team and assistants are there."}</p>
<div class="tbl"><table><thead><tr><th>${a ? "الدولة" : "Country"}</th><th>${a ? "المنصة" : "Platform"}</th><th>${a ? "المساعدون" : "Assistants"}</th><th>${a ? "التسجيل" : "Register"}</th></tr></thead><tbody>${LIVE.map((c) => `<tr><td>${cLink(reg, c, lang)}</td><td>${out(c.url, `<span class="ltr">${esc(c.site)}</span>`, { track: "platform_click", country: c.code })}</td><td>${esc(L(c.assistants, lang))}</td><td>${out(snap.countries[c.code].links.register, a ? "صفحة التسجيل" : "Registration page", { track: "registration_click", country: c.code })}</td></tr>`).join("")}</tbody></table></div>
<h2>${a ? "تواصل مع المنصة" : "Contact the platform"}</h2>
<p>${esc(L(IDENTITY.operator, lang))}</p>
<p>${esc(L(IDENTITY.address, lang))}</p>
<ul class="list"><li>${a ? "البريد الإلكتروني" : "E-mail"}: ${contactLinks().mail}</li><li>${a ? "الهاتف" : "Phone"}: ${contactLinks().tels}</li></ul>
<h2>${a ? "تحدّث مع زايد" : "Talk to Zayed"}</h2>
<p>${a ? "في" : "In"} <a href="${a ? "/" : "/en/"}">${a ? "قاعة العرض" : "the presentation room"}</a>${a ? " يجيب زايد، المرشد الرقمي للمنصة، عن أسئلتك بالصوت والصورة عندما تكون المكالمة متاحة، وعلى" : " Zayed, the platform's digital guide, answers your questions by voice and video when the call is available, and on"} <a href="${SITE.explore}?lang=${lang}">${a ? "خريطة الخليج" : "the GCC map"}</a> ${a ? "مساعد نصي يبحث في بيانات المنصات." : "a text assistant searches the platforms' data."}</p>
<p class="note">${a ? "للأمان: لا تُرسل كلمات مرور أو بيانات بطاقات أو رموز تحقق، ولا يُفتح أي رابط أو ملف يُرسل إلى المساعدين. " : "For your safety: never send passwords, card details or verification codes; the assistants never open links or files sent to them. "}${esc(L(IDENTITY.operator, lang))}.</p>`;
  },
};

function bahrain(ctx) {
  const { reg, snap, lang, p } = ctx, a = AR(lang), c = byCode("BH");
  return `<div class="hero"><div><h1>${esc(L(p.h1, lang))}</h1><p class="lead">${esc(L(c.overview, lang))}</p></div>${flagImg(c, lang, 120, 90, false)}</div>
<p>${a ? "المنصة الوطنية لمملكة البحرين قريباً، وستُعلن على هذه الصفحة عند إطلاقها." : "The national platform of the Kingdom of Bahrain is coming soon, and will be announced on this page when it launches."}</p>
<h2>${a ? "حتى ذلك الحين: المنصات الخليجية العاملة" : "Until then: the Gulf platforms that are live"}</h2>
<ul class="list">${LIVE.map((n) => `<li>${cLink(reg, n, lang, a ? `${n.name[0]}: ${n.platform[0]}` : `${n.name[1]}: ${n.platform[1]}`)}</li>`).join("")}</ul>
<p><a href="${P(reg, "countries", lang)}">${a ? "كل دول الخليج" : "All GCC countries"}</a> · <a href="${P(reg, "suppliers", lang)}">${a ? "الموردون وفرص التوريد" : "Suppliers and procurement"}</a></p>`;
}

/** the FAQ: visible on /faq/ and the source of its FAQPage JSON-LD (same text) */
export function faqItems(ctx) {
  const { reg, snap, lang } = ctx, a = AR(lang);
  const list = (f) => LIVE.map(f).join(a ? "، " : ", ");
  const qa = a ? [
    ["ما هي منصة صنع في الخليج؟", `هي منظومة أعمال رقمية تربط المنصات الوطنية للصناعة والتوريد والمشتريات والتصدير في دول مجلس التعاون الخليجي، وتساعد الشركات على التعرف على الخدمات والفرص وطرق التسجيل في كل سوق. ${IDENTITY.positioning[0]}`],
    ["ما الدول التي تغطيها المنصة؟", `دول مجلس التعاون الخليجي الست: الإمارات والسعودية وقطر وعُمان والكويت، ولكل منها منصتها الوطنية، ومملكة البحرين ومنصتها قريباً. المنصات: ${list((c) => `${c.platform[0]} (${c.site})`)}.`],
    ["كيف أسجّل مصنعي أو شركتي؟", "اختر الدولة والمنصة، وافتح صفحة التسجيل في موقع المنصة، واختر الباقة، وعبّئ بيانات الشركة، ثم اتبع خطوات الدفع أو التفعيل التي تظهر في المنصة."],
    ["كم رسوم الاشتراك؟", `حسب الدولة والباقة، سنوياً: ${LIVE.map((c) => `${c.platform[0]}: ${fees(c, "ar")}`).join("؛ ")}.`],
    ["هل أستطيع التسجيل في أكثر من دولة؟", "نعم، تختار الأسواق المناسبة لنشاطك وتسجّل في منصة كل دولة حسب قواعدها وباقاتها وعملتها."],
    ["كيف أجد مصانع أو موردين في الخليج؟", "من دليل المصانع في المنصة الوطنية لكل دولة، حسب القطاع والمنطقة. صفحات الدول هنا تعرض عدد المصانع والقطاعات الأكثر حضوراً وروابط الأدلة."],
    ["أين أجد فرص التوريد والمناقصات؟", "تنشر كل منصة وطنية المناقصات وطلبات عروض الأسعار المحلية. يرى الزائر عنوان الفرصة وتاريخ إغلاقها، وتفاصيلها للأعضاء فقط."],
    ["ما المستندات المطلوبة للتسجيل؟", "تختلف حسب الدولة ونوع العضوية، وتوضّحها صفحة التسجيل في موقع المنصة."],
    ["من هو زايد؟", "زايد المرشد الرقمي لمنصة صنع في الخليج، شخصية رقمية بالذكاء الاصطناعي تقدّم الدول ومنصاتها في قاعة العرض، ويتحدث العربية افتراضياً ويجيب بلغة الزائر."],
    ["من أين تأتي الأرقام؟", `من بيانات المنصات الوطنية نفسها، كما تعرضها كل منصة، مع مصدرها وتاريخها (تحديث ${date(snap)}). لا تُقرَّب الأرقام ولا تُخترع.`],
    ["متى تُطلق منصة البحرين؟", "منصة مملكة البحرين قريباً، وستُعلن على صفحة البحرين عند إطلاقها."],
  ] : [
    ["What is Made in GCC?", `A digital business ecosystem that links the national platforms for industry, supply, procurement and export of the Gulf Cooperation Council countries, and helps companies learn the services, opportunities and registration of each market. ${IDENTITY.positioning[1]}`],
    ["Which countries does it cover?", `The six GCC countries: the UAE, Saudi Arabia, Qatar, Oman and Kuwait, each with its national platform, and the Kingdom of Bahrain, whose platform is coming soon. The platforms: ${list((c) => `${c.platform[1]} (${c.site})`)}.`],
    ["How do I register my factory or company?", "Choose the country and platform, open the registration page on the platform's site, choose a package, fill in your company's data, then follow the payment or activation steps the platform shows."],
    ["What are the fees?", `By country and package, per year: ${LIVE.map((c) => `${c.platform[1]}: ${fees(c, "en")}`).join("; ")}.`],
    ["Can I register in more than one country?", "Yes. Choose the markets that fit your business and register on each country's platform under its own rules, packages and currency."],
    ["How do I find factories or suppliers in the GCC?", "In each national platform's factory directory, by sector and region. The country pages here show the number of factories, the leading sectors and links to the directories."],
    ["Where are the procurement opportunities and tenders?", "Each national platform publishes local tenders and requests for quotation. Visitors see an opportunity's title and closing date; the details are for members only."],
    ["Which documents are needed to register?", "They differ by country and membership type; the platform's registration page lists them."],
    ["Who is Zayed?", "Zayed is the digital guide of Made in GCC, an AI digital persona who presents the countries and their platforms in the presentation room. He speaks Arabic by default and answers in the visitor's language."],
    ["Where do the figures come from?", `From the national platforms' own data, as each platform shows it, with source and date (updated ${date(snap)}). Figures are never rounded or invented.`],
    ["When will Bahrain's platform launch?", "The Kingdom of Bahrain's platform is coming soon and will be announced on the Bahrain page when it launches."],
  ];
  return qa;
}
