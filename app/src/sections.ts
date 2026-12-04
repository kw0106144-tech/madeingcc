// The page below the map: the six cards, then one section per menu item (About Us, Countries, Industries, Products, Tenders &
// Projects, Suppliers, Investment). Everything is computed from the snapshot of the national platforms; what has no data shows an
// honest «قريباً» with no number. Tender details stay members-only (only the title, sector, city and closing date, as the national
// platforms show them to visitors).
import { liveButton } from "./zayed";
import { COUNTRIES, byCode, type Code } from "./countries";
import { isLive, isOpen, liveList, type Snapshot, type LiveCountry } from "./data";
import { t, tx, getLang, fmtNum, fmtDate } from "./i18n";
import { esc, oppCard, platformName, zoneType, GCC_TENDERS } from "./panel";

const ext = (href: string, label: string, cls = "btn") => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const host = (u: string) => u.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
const name = (c: Code) => byCode(c).short[getLang() === "ar" ? 0 : 1];

export interface Totals { factories: number; products: number; tenders: number; rfqs: number; projects: number; zones: number; live: number; date: string }
export function totals(s: Snapshot): Totals {
  const L = liveList(s), sum = (f: (d: LiveCountry) => number) => L.reduce((a, [, d]) => a + f(d), 0);
  return { factories: sum((d) => d.counts.factories), products: sum((d) => d.counts.products), tenders: sum((d) => d.counts.open_tenders), rfqs: sum((d) => d.counts.open_rfqs),
    projects: sum((d) => d.counts.projects), zones: sum((d) => d.zones?.length || 0), live: L.length, date: s.generated_at.slice(0, 10) };
}

/* one series, sorted, a value at the end of each bar (no legend: the title names the series) */
export function bars(s: Snapshot, pick: (d: LiveCountry) => number, unit: string) {
  const rows = COUNTRIES.map((m) => ({ c: m.code, d: s.countries[m.code] })).map((r) => ({ c: r.c, v: isLive(r.d) ? pick(r.d) : -1 }));
  const max = Math.max(1, ...rows.map((r) => r.v));
  rows.sort((a, b) => b.v - a.v);
  return `<ul class="bars" role="list">${rows.map((r) => `<li title="${esc(name(r.c))}: ${r.v < 0 ? esc(t("comingSoon")) : fmtNum(r.v) + " " + esc(unit)}"><span class="bn">${esc(name(r.c))}</span>${r.v < 0
    ? `<span class="bt"></span><span class="bv soon">${esc(t("comingSoon"))}</span>`
    : `<span class="bt"><i style="inline-size:${((r.v / max) * 100).toFixed(1)}%"></i></span><span class="bv">${fmtNum(r.v)}</span>`}</li>`).join("")}</ul>`;
}

export function renderCards(el: HTMLElement, s: Snapshot) {
  const T = totals(s), L = liveList(s);
  const opps = L.flatMap(([c, d]) => (d.samples?.opportunities || []).filter((o) => isOpen(c, o.closing)).map((o) => ({ c, o, d }))).sort((a, b) => (a.o.closing < b.o.closing ? -1 : 1));
  const teasers = [opps.find((x) => x.o.kind === "tender"), opps.find((x) => x.o.kind === "rfq"), ...opps].filter((x, i, a) => x && a.indexOf(x) === i).slice(0, 3) as typeof opps;
  const card = (n: number, id: string, title: string, body: string, more = true) => `<article class="g-card" data-n="${n}"><h3><span class="num">${n}</span>${esc(title)}</h3>${body}${more ? `<a class="more" href="#${id}">${esc(t("cardMore"))}</a>` : ""}</article>`;
  el.innerHTML = [
    card(1, "sec-countries", t("c1T"), `<p>${esc(t("c1P", { n: T.live }))}</p><div class="cchips">${COUNTRIES.map((c) => `<button type="button" class="cchip" data-pick="${c.code}">${esc(name(c.code))}${isLive(s.countries[c.code]) ? "" : ` <small>${esc(t("comingSoon"))}</small>`}</button>`).join("")}</div>`),
    card(2, "sec-countries", t("c2T"), `<p>${esc(t("c2P"))}</p><ul class="plinks">${L.map(([, d]) => `<li><a href="${esc(d.links.home)}" target="_blank" rel="noopener noreferrer"><b>${esc(platformName(d))}</b><small>${esc(host(d.links.home))} ↗</small></a></li>`).join("")}
      <li class="soon"><span><b>${esc(getLang() === "ar" ? s.countries.BH.platform_ar : s.countries.BH.platform_en)}</b><small>${esc(t("comingSoon"))}</small></span></li>
      <li class="sis"><a href="${GCC_TENDERS}" target="_blank" rel="noopener noreferrer"><b>${esc(t("gccTenders").replace(/ ↗$/, ""))}</b><small>gcctendersgate.org ↗</small></a></li></ul>`, false),
    card(3, "sec-tenders", t("c3T"), `<div class="mini"><div><b>${fmtNum(T.tenders)}</b><span>${esc(t("openTenders"))}</span></div><div><b>${fmtNum(T.rfqs)}</b><span>${esc(t("openRfqs"))}</span></div><div><b>${fmtNum(T.projects)}</b><span>${esc(t("projects"))}</span></div></div>
      <ul class="teasers">${teasers.map((x) => `<li><span class="lock">🔒 ${esc(t("membersOnly"))}</span><b>${esc(tx(x.o.title_ar, x.o.title_en))}</b><small>${esc(name(x.c))} · ${esc(x.o.kind === "tender" ? t("tender") : t("rfq"))} · ⏳ ${esc(fmtDate(x.o.closing))}</small></li>`).join("")}</ul><p class="note">${esc(t("c3P"))}</p>`),
    card(4, "sec-suppliers", t("c4T"), `<div class="mini"><div><b>${fmtNum(T.factories)}</b><span>${esc(t("holoFactories"))}</span></div></div>${bars(s, (d) => d.counts.factories, t("factories"))}`),
    card(5, "sec-products", t("c5T"), `<div class="mini"><div><b>${fmtNum(T.products)}</b><span>${esc(t("c5Products"))}</span></div></div>${bars(s, (d) => d.counts.products, t("products"))}<p class="soonline">${esc(t("exportSoon"))}</p>`),
    card(6, "sec-invest", t("c6T"), T.zones ? `<div class="mini"><div><b>${fmtNum(T.zones)}</b><span>${esc(t("holoZones"))}</span></div></div>${bars(s, (d) => d.zones?.length || 0, t("holoZones"))}<p class="note">${esc(t("c6P"))}</p>` : `<p class="soonline">${esc(t("comingSoon"))}</p>`),
  ].join("");
  el.insertAdjacentHTML("beforeend", `<p class="g-src">${esc(t("holoSrc", { d: fmtDate(T.date) }))}</p>`);
}

export function renderSections(el: HTMLElement, s: Snapshot) {
  const ar = getLang() === "ar";
  const sec = (id: string, title: string, lead: string, body: string) => `<section class="g-sec" id="${id}" aria-labelledby="${id}-h"><h2 id="${id}-h">${esc(title)}</h2><p class="lead">${esc(lead)}</p>${body}<a class="tomap" href="#hero">${esc(t("toMap"))}</a></section>`;
  const per = (f: (c: Code, d: LiveCountry) => string, soon = true) => `<div class="cgrid">${COUNTRIES.map((m) => {
    const d = s.countries[m.code];
    if (!isLive(d)) return soon ? `<div class="cbox soon"><h3>${esc(m.short[ar ? 0 : 1])}</h3><p class="soonline">${esc(t("comingSoon"))}</p></div>` : "";
    return `<div class="cbox"><h3>${esc(m.short[ar ? 0 : 1])} <small>${esc(platformName(d))} · ${esc(fmtDate(d.source.data_updated))}</small></h3>${f(m.code, d)}</div>`;
  }).join("")}</div>`;
  const umb = t("umbrella");
  el.innerHTML = [
    sec("sec-about", t("navAbout"), t("aboutP1"), `<p class="txt">${esc(t("aboutP2"))}</p><p class="txt gold">${esc(umb)}.</p><p class="txt">${esc(t("gccTendersNote"))}</p>`),
    sec("sec-countries", t("navCountries"), t("countriesP"), per((c, d) => `<p class="txt">${esc(byCode(c).overview[ar ? 0 : 1])}</p><div class="links"><button type="button" class="btn btn-gold" data-pick="${c}">${esc(t("cardMap"))}</button>${ext(d.links.home, host(d.links.home) + " ↗")}</div>`)),
    sec("sec-industries", t("navIndustries"), t("industriesP"), per((_c, d) => `<div class="chips">${d.top_sectors.map((x) => `<a class="chip" href="${esc(d.links.factories)}" target="_blank" rel="noopener noreferrer" title="${esc(t("linkFactories"))}">${esc(tx(x.ar, x.en))}<i>${fmtNum(x.count)}</i></a>`).join("")}</div><div class="links">${ext(d.links.factories, t("linkFactories"))}</div>`)),
    sec("sec-products", t("navProducts"), t("productsP"), per((_c, d) => d.counts.products ? `<div class="mini"><div><b>${fmtNum(d.counts.products)}</b><span>${esc(t("products"))}</span></div></div><div class="links">${ext(d.links.market, t("linkMarket"))}</div>` : `<p class="note">${esc(t("productsNone"))}</p>`) + `<p class="soonline">${esc(t("exportSoon"))}</p>`),
    sec("sec-tenders", t("navTenders"), t("tendersP"), per((c, d) => {
      const list = (d.samples?.opportunities || []).filter((o) => isOpen(c, o.closing)).slice(0, 2);
      return `<div class="mini"><div><b>${fmtNum(d.counts.open_tenders)}</b><span>${esc(t("openTenders"))}</span></div><div><b>${fmtNum(d.counts.open_rfqs)}</b><span>${esc(t("openRfqs"))}</span></div><div><b>${fmtNum(d.counts.projects)}</b><span>${esc(t("projects"))}</span></div></div>
        <div class="cards">${list.map((o) => oppCard(c, o, platformName(d))).join("")}</div><div class="links">${ext(d.links.tenders, t("linkTenders"))}${ext(d.links.projects, t("linkProjects"))}</div>`;
    }) + `<div class="links center"><button type="button" class="btn btn-gold" data-act="plans">${esc(t("menuPlans"))}</button>${ext(GCC_TENDERS, t("gccTenders"), "btn btn-ghost")}</div><p class="note center">🔒 ${esc(t("membersNote"))}</p>`),
    sec("sec-suppliers", t("navSuppliers"), t("suppliersP"), per((_c, d) => `<div class="cards">${(d.samples?.factories || []).slice(0, 2).map((f) => `<a class="card" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer"><h4>${esc(tx(f.name_ar, f.name_en))}</h4><div class="meta"><span>🏷️ ${esc(tx(f.sector_ar, f.sector_en))}</span><span>📍 ${esc(tx(f.city_ar, f.city_en))}</span></div><span class="lbl">${esc(t("publicSource"))}</span></a>`).join("")}</div><div class="links">${ext(d.links.factories, t("linkFactories"))}${ext(d.links.register, t("linkRegister"), "btn btn-gold")}</div>`)),
    sec("sec-invest", t("navInvest"), t("investP"), per((_c, d) => d.zones?.length ? `<details><summary>${esc(t("zonesN", { n: fmtNum(d.zones.length) }))}</summary><ul class="zlist">${d.zones.map((z) => `<li><b>${esc(tx(z.name_ar, z.name_en))}</b><small>${esc(zoneType(z.type))}${z.city ? " · " + esc(z.city) : ""}${z.approx ? " · " + esc(t("zoneApprox")) : ""}</small>${/^https?:\/\//.test(z.source) ? `<a href="${esc(z.source)}" target="_blank" rel="noopener noreferrer">${esc(t("zoneSource"))}</a>` : ""}</li>`).join("")}</ul></details>` : `<p class="soonline">${esc(t("comingSoon"))}</p>`)),
    `<section class="g-sec" id="sec-assistant" aria-labelledby="sec-assistant-h"><h2 id="sec-assistant-h">${esc(t("navAssistant"))}</h2><p class="lead">${esc(t("assistantP"))}</p><div class="links center"><button type="button" class="btn btn-gold" data-act="chat">✦ ${esc(t("openAssistant"))}</button>${liveButton()}</div></section>`,
  ].join("");
}

/* the holographic glass panels over the map: the GCC totals, or the selected country's own figures */
export function renderHolo(el: HTMLElement, s: Snapshot, sel: Code | null) {
  const T = totals(s), d = sel ? s.countries[sel] : null;
  const st = (n: number, l: string) => `<div><b>${fmtNum(n)}</b><span>${esc(l)}</span></div>`;
  let a: string;
  if (d && isLive(d)) a = `<h3>${esc(t("holoCountry", { c: name(sel!), p: platformName(d) }))}</h3><div class="hstats">${st(d.counts.factories, t("factories"))}${st(d.counts.open_tenders, t("openTenders"))}${st(d.counts.open_rfqs, t("openRfqs"))}${st(d.zones?.length || 0, t("holoZones"))}</div><p class="hsrc">${esc(t("source", { p: platformName(d), d: fmtDate(d.source.data_updated) }))}</p>`;
  else if (d) a = `<h3>${esc(name(sel!))}</h3><p class="soonline">${esc(t("comingSoon"))}</p>`;
  else a = `<h3>${esc(t("holoTitle"))}</h3><div class="hstats">${st(T.factories, t("holoFactories"))}${st(T.tenders, t("openTenders"))}${st(T.rfqs, t("openRfqs"))}${st(T.zones, t("holoZones"))}</div><p class="hsrc">${esc(t("holoSrc", { d: fmtDate(T.date) }))}</p>`;
  el.innerHTML = `<div class="holo h-a">${a}</div><div class="holo h-b"><h3>${esc(t("holoBars"))}</h3>${bars(s, (x) => x.counts.factories, t("factories"))}</div>`;
  el.querySelectorAll<HTMLElement>(".bars li").forEach((li) => { if (sel && li.querySelector(".bn")?.textContent === name(sel)) li.classList.add("on"); });
}
