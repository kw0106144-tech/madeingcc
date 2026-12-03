// The country panel (a side panel on a laptop, a bottom sheet on a phone): the overview, then the two ecosystems behind two big
// switches: «صنع في <الدولة>» (gold) and «المناقصات والموردون» (blue). Every figure and record comes from the snapshot, with its source.
import { byCode, type Code } from "./countries";
import { isLive, isOpen, type Snapshot, type LiveCountry } from "./data";
import { t, tx, getLang, fmtNum, fmtDate, type Key } from "./i18n";
import type { Eco } from "./map3d";
import { liveButton } from "./zayed";

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const ext = (href: string, label: string, cls = "btn") => `<a class="${cls}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
export const GCC_TENDERS = "https://gcctendersgate.org";

export function platformName(d: LiveCountry) { return getLang() === "ar" ? d.platform_ar : d.platform_en; }

export function renderPanel(el: HTMLElement, code: Code, snap: Snapshot, eco: Eco, swap: boolean) {
  const m = byCode(code), d = snap.countries[code], ar = getLang() === "ar";
  el.classList.toggle("eco-tenders", eco === "tenders");
  el.setAttribute("aria-label", m.official[ar ? 0 : 1]);
  const head = `<div class="p-head">
    <button type="button" class="x" data-act="close" aria-label="${esc(t("close"))}">✕</button>
    <h2>${esc(m.official[ar ? 0 : 1])}</h2>
    <div class="sub">${esc(t("capital"))}: ${esc(m.capital[ar ? 0 : 1])}</div>
    <div class="eco" role="group" aria-label="${esc(t("ecosystems"))}">
      <button type="button" class="e-made" data-eco="made" aria-pressed="${eco === "made"}">${esc(t("madeIn", { c: m.inName[ar ? 0 : 1] }))}<small>${esc(ar ? "المصانع والمنتجات والقطاعات" : "Factories, products, sectors")}</small></button>
      <button type="button" class="e-tend" data-eco="tenders" aria-pressed="${eco === "tenders"}">${esc(t("tendersSuppliers"))}<small>${esc(ar ? "المناقصات وطلبات الأسعار والمشاريع" : "Tenders, RFQs, projects")}</small></button>
    </div><div class="p-live">${liveButton()}</div></div>`;
  const ov = `<div class="sec"><h3>${esc(t("overview"))}</h3><p class="ov">${esc(m.overview[ar ? 0 : 1])}</p></div>`;
  let body: string;
  if (!isLive(d)) {
    body = ov + `<div class="soonbox"><b>${esc(t("comingSoon"))}</b>${esc(t("comingSoonText"))}</div>`;
  } else {
    body = combo(d) + ov + (eco === "made" ? madeIn(d, m.inName[ar ? 0 : 1]) : tenders(d, code)) +
      `<p class="src">${esc(t("source", { p: platformName(d), d: fmtDate(d.source.data_updated) }))} · <a href="${esc(d.links.home)}" target="_blank" rel="noopener noreferrer">${esc(d.links.home.replace(/^https:\/\//, "").replace(/\/$/, ""))}</a></p>`;
  }
  el.innerHTML = head + `<div class="p-body${swap ? " swap" : ""}">${body}</div>`;
}

// the country window: its national manufacturing platform and its tenders & suppliers side, side by side
function combo(d: LiveCountry) {
  const c = d.counts;
  return `<div class="combo">
    <div class="cw cw-made"><small>${esc(t("comboMade"))}</small><b>${esc(platformName(d))}</b><span>${fmtNum(c.factories)} ${esc(t("factories"))}</span>${ext(d.links.home, t("visitPlatform", { p: d.links.home.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") }), "btn btn-gold")}</div>
    <div class="cw cw-tend"><small>${esc(t("tendersSuppliers"))}</small><b>${fmtNum(c.open_tenders)} · ${fmtNum(c.open_rfqs)}</b><span>${esc(t("openTenders"))} · ${esc(t("openRfqs"))}</span>${ext(d.links.tenders, t("linkTenders"), "btn")}${ext(GCC_TENDERS, t("gccTenders"), "btn btn-ghost")}</div>
  </div>`;
}
export function zoneType(k: string) { const key = ("zt_" + k) as Key; try { return t(key); } catch { return k; } }
export function zonesBlock(d: LiveCountry) {
  if (!d.zones?.length) return "";
  const by = new Map<string, number>(); d.zones.forEach((z) => by.set(z.type, (by.get(z.type) || 0) + 1));
  return `<div class="sec"><h3>${esc(t("zonesTitle"))} · ${esc(t("zonesN", { n: fmtNum(d.zones.length) }))}</h3><div class="chips">${[...by].sort((a, b) => b[1] - a[1]).map(([k, n]) => `<span class="chip">${esc(zoneType(k))}<i>${fmtNum(n)}</i></span>`).join("")}</div><p class="note">${esc(t("zonesPins"))}</p></div>`;
}

function stat(n: number, label: string) { return `<div class="stat"><b>${fmtNum(n)}</b><span>${esc(label)}</span></div>`; }

function madeIn(d: LiveCountry, inName: string) {
  const c = d.counts;
  let h = `<div class="sec"><h3>${esc(t("madeIn", { c: inName }))} · ${esc(t("asOf", { d: fmtDate(d.source.data_updated) }))}</h3><div class="stats">${stat(c.factories, t("factories"))}${c.products ? stat(c.products, t("products")) : ""}</div></div>`;
  h += `<div class="sec"><h3>${esc(t("topSectors"))}</h3><div class="chips">${d.top_sectors.map((s) => `<span class="chip">${esc(tx(s.ar, s.en))}<i>${fmtNum(s.count)}</i></span>`).join("")}</div></div>`;
  if (d.samples) {
    h += `<div class="sec"><h3>${esc(t("sampleFactories"))}</h3><div class="cards">${d.samples.factories.map((f) => `<a class="card" href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">
      <h4>${esc(tx(f.name_ar, f.name_en))}</h4><div class="meta"><span>🏷️ ${esc(tx(f.sector_ar, f.sector_en))}</span><span>📍 ${esc(tx(f.city_ar, f.city_en))}</span></div>
      <p class="desc">${esc(getLang() === "en" && f.products_en.length ? f.products_en.join(", ") : f.products_ar.join("، "))}</p>
      <span class="lbl">${esc(t("publicSource"))}</span><span class="go">${esc(t("openOn", { p: platformName(d) }))}</span></a>`).join("")}</div></div>`;
  } else h += `<p class="note">${esc(t("noSamplesText"))}</p>`;
  h += zonesBlock(d);
  h += `<div class="sec"><div class="links">${ext(d.links.factories, t("linkFactories"))}${d.counts.products ? ext(d.links.market, t("linkMarket")) : ""}${ext(d.links.register, t("linkRegister"), "btn btn-gold")}</div></div>`;
  return h;
}

export function oppCard(code: Code, o: { kind: string; title_ar: string; title_en: string; sector_ar: string; sector_en: string; city_ar: string; city_en: string; closing: string; url: string }, platform: string) {
  const open = isOpen(code, o.closing);
  return `<a class="card" href="${esc(o.url)}" target="_blank" rel="noopener noreferrer">
    <h4><span class="kind">${esc(o.kind === "tender" ? t("tender") : t("rfq"))}</span>${esc(tx(o.title_ar, o.title_en))}</h4>
    <span class="lock">🔒 ${esc(t("membersOnly"))}</span>
    <div class="meta">${o.sector_ar ? `<span>🏷️ ${esc(tx(o.sector_ar, o.sector_en))}</span>` : ""}<span>📍 ${esc(tx(o.city_ar, o.city_en))}</span>
    <span class="${open ? "" : "closed"}">⏳ ${esc(open ? t("closes") : t("closedNow"))}: ${esc(fmtDate(o.closing))}</span></div>
    <span class="go">${esc(t("openOn", { p: platform }))}</span></a>`;
}

function tenders(d: LiveCountry, code: Code) {
  const c = d.counts;
  let h = `<div class="sec"><h3>${esc(t("tendersSuppliers"))} · ${esc(t("asOf", { d: fmtDate(d.today) }))}</h3><div class="stats">${stat(c.open_tenders, t("openTenders"))}${stat(c.open_rfqs, t("openRfqs"))}${stat(c.projects, t("projects"))}${stat(c.factories, t("factories"))}</div>
    ${c.open_rfqs ? "" : `<p class="note">${esc(t("noRfqs"))}</p>`}</div>`;
  if (d.samples) {
    const list = d.samples.opportunities.filter((o) => isOpen(code, o.closing));
    h += `<div class="sec"><h3>${esc(t("sampleOpps"))}</h3><div class="cards">${list.map((o) => oppCard(code, o, platformName(d))).join("")}</div><p class="note">🔒 ${esc(t("membersNote"))}</p><div class="links"><button type="button" class="btn btn-gold" data-act="plans">${esc(t("menuPlans"))}</button></div></div>`;
  } else h += `<p class="note">${esc(t("noSamplesText"))}</p>`;
  if (!d.samples) h += `<p class="note">🔒 ${esc(t("membersCta"))}</p><div class="links"><button type="button" class="btn btn-gold" data-act="plans">${esc(t("menuPlans"))}</button></div>`;
  h += `<div class="sec"><div class="links">${ext(d.links.tenders, t("linkTenders"))}${ext(d.links.rfqs, t("linkRfqs"))}${ext(d.links.projects, t("linkProjects"))}${ext(d.links.factories, t("linkFactories"))}</div></div>`;
  h += `<div class="sec"><div class="links">${ext(GCC_TENDERS, t("gccTenders"), "btn btn-ghost")}</div><p class="note">${esc(t("gccTendersNote"))}</p></div>`;
  return h;
}
