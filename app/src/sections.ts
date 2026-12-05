// The page below the map: the six cards (each opening its own page of the site menu), then the assistant. Everything is computed from the snapshot of the national platforms; what has no data shows an
// honest «قريباً» with no number. Tender details stay members-only (only the title, sector, city and closing date, as the national
// platforms show them to visitors).
import { liveButton } from "./zayed";
import { COUNTRIES, byCode, type Code } from "./countries";
import { isLive, isOpen, liveList, type Snapshot, type LiveCountry } from "./data";
import { t, tx, getLang, fmtNum, fmtDate } from "./i18n";
import { menuHref } from "./menu";
import { esc, platformName } from "./panel";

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
  const card = (n: number, id: string, title: string, body: string, more = true) => `<article class="g-card" data-n="${n}"><h3><span class="num">${n}</span>${esc(title)}</h3>${body}${more ? `<a class="more" href="${esc(menuHref(id, getLang() === "ar"))}">${esc(t("cardMore"))}</a>` : ""}</article>`;
  el.innerHTML = [
    card(1, "/countries/", t("c1T"), `<p>${esc(t("c1P", { n: T.live }))}</p><div class="cchips">${COUNTRIES.map((c) => `<button type="button" class="cchip" data-pick="${c.code}">${esc(name(c.code))}${isLive(s.countries[c.code]) ? "" : ` <small>${esc(t("comingSoon"))}</small>`}</button>`).join("")}</div>`),
    card(2, "/countries/", t("c2T"), `<p>${esc(t("c2P"))}</p><ul class="plinks">${L.map(([, d]) => `<li><a href="${esc(d.links.home)}" target="_blank" rel="noopener noreferrer"><b>${esc(platformName(d))}</b><small>${esc(host(d.links.home))} ↗</small></a></li>`).join("")}
      <li class="soon"><span><b>${esc(getLang() === "ar" ? s.countries.BH.platform_ar : s.countries.BH.platform_en)}</b><small>${esc(t("comingSoon"))}</small></span></li></ul>`, false),
    card(3, "/tenders/", t("c3T"), `<div class="mini"><div><b>${fmtNum(T.tenders)}</b><span>${esc(t("openTenders"))}</span></div><div><b>${fmtNum(T.rfqs)}</b><span>${esc(t("openRfqs"))}</span></div><div><b>${fmtNum(T.projects)}</b><span>${esc(t("projects"))}</span></div></div>
      <ul class="teasers">${teasers.map((x) => `<li><span class="lock">🔒 ${esc(t("membersOnly"))}</span><b>${esc(tx(x.o.title_ar, x.o.title_en))}</b><small>${esc(name(x.c))} · ${esc(x.o.kind === "tender" ? t("tender") : t("rfq"))} · ⏳ ${esc(fmtDate(x.o.closing))}</small></li>`).join("")}</ul><p class="note">${esc(t("c3P"))}</p>`),
    card(4, "/suppliers-procurement/", t("c4T"), `<div class="mini"><div><b>${fmtNum(T.factories)}</b><span>${esc(t("holoFactories"))}</span></div></div>${bars(s, (d) => d.counts.factories, t("factories"))}`),
    card(5, "/products/", t("c5T"), `<div class="mini"><div><b>${fmtNum(T.products)}</b><span>${esc(t("c5Products"))}</span></div></div>${bars(s, (d) => d.counts.products, t("products"))}<p class="soonline">${esc(t("exportSoon"))}</p>`),
    card(6, "/investment-projects/", t("c6T"), T.zones ? `<div class="mini"><div><b>${fmtNum(T.zones)}</b><span>${esc(t("holoZones"))}</span></div></div>${bars(s, (d) => d.zones?.length || 0, t("holoZones"))}<p class="note">${esc(t("c6P"))}</p>` : `<p class="soonline">${esc(t("comingSoon"))}</p>`),
  ].join("");
  el.insertAdjacentHTML("beforeend", `<p class="g-src">${esc(t("holoSrc", { d: fmtDate(T.date) }))}</p>`);
}

export function renderSections(el: HTMLElement, _s: Snapshot) {
  // every other section is its own page now (the site menu, app/src/menu.json); the map page keeps the assistant
  el.innerHTML = `<section class="g-sec" id="sec-assistant" aria-labelledby="sec-assistant-h"><h2 id="sec-assistant-h">${esc(t("navAssistant"))}</h2><p class="lead">${esc(t("assistantP"))}</p><div class="links center"><button type="button" class="btn btn-gold" data-act="chat">✦ ${esc(t("openAssistant"))}</button>${liveButton()}</div></section>`;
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
