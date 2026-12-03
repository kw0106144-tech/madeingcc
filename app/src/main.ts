import "./style.css";
import { COUNTRIES, TOUR, byCode, type Code } from "./countries";
import { initialLang, setLang, getLang, onLang, t, tl, fmtNum } from "./i18n";
import { loadJSON, isLive, type Snapshot } from "./data";
import { canRun3D, createMap3D, type Eco, type Geo, type MapApi } from "./map3d";
import { createMap2D, type Map2DApi } from "./map2d";
import { renderPanel } from "./panel";
import { Narrator, type Line } from "./narrator";
import { Assistant } from "./chat";
import type { GuideApi } from "./guide";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phoneMQ = matchMedia("(max-width: 760px)");

const state = { selected: null as Code | null, eco: "made" as Eco, view: "3d" as "3d" | "2d", touring: false, tourId: 0 };
let snap: Snapshot, geo: Geo;
let map3: MapApi | null = null, map2: Map2DApi | null = null, guide: GuideApi | null = null, guideLoading: Promise<void> | null = null;
const narrator = new Narrator($("#subs"), $("#bubble"));

setLang(initialLang());

/* ---------- the countries list (keyboard: arrows, Home/End; Enter/Space selects) ---------- */
const list = $("#country-list ul");
function buildList() {
  list.innerHTML = COUNTRIES.map((c, i) => {
    const d = snap?.countries[c.code], ar = getLang() === "ar";
    const sub = !d ? "" : isLive(d) ? `${fmtNum(d.counts.factories)} ${ar ? "منشأة" : "companies"}` : `<span class="soon">${t("comingSoon")}</span>`;
    return `<li><button type="button" class="cbtn" data-code="${c.code}" tabindex="${(state.selected ? c.code === state.selected : i === 0) ? 0 : -1}" aria-current="${c.code === state.selected}"><span>${c.short[ar ? 0 : 1]}</span><small>${sub}</small></button></li>`;
  }).join("");
}
list.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-code]"); if (b) { stopTour(); select(b.dataset.code as Code); } });
list.addEventListener("keydown", (e) => {
  const btns = [...list.querySelectorAll<HTMLButtonElement>(".cbtn")], i = btns.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  const cols = phoneMQ.matches ? 2 : 1, rtl = document.documentElement.dir === "rtl";
  const k = e.key; let j = -1;
  if (k === "ArrowDown") j = i + cols; else if (k === "ArrowUp") j = i - cols;
  else if (k === "ArrowRight") j = cols > 1 ? i + (rtl ? -1 : 1) : i + (rtl ? -1 : 1);
  else if (k === "ArrowLeft") j = i + (rtl ? 1 : -1);
  else if (k === "Home") j = 0; else if (k === "End") j = btns.length - 1;
  if (j < 0 && k !== "Home") { if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(k)) j = (j + btns.length) % btns.length; else return; }
  j = Math.max(0, Math.min(btns.length - 1, j));
  e.preventDefault();
  btns.forEach((b, n) => (b.tabIndex = n === j ? 0 : -1)); btns[j].focus();
});

/* ---------- what the guide says about a country ---------- */
function lineFor(c: Code): Line {
  const d = snap.countries[c], m = byCode(c);
  if (!isLive(d)) return { ar: t2("guideBahrainSay", "ar"), en: t2("guideBahrainSay", "en") };
  const v = (l: "ar" | "en") => ({ n: m.official[l === "ar" ? 0 : 1], p: l === "ar" ? d.platform_ar : d.platform_en, f: fmtNum(d.counts.factories), t: fmtNum(d.counts.open_tenders) });
  return { ar: t2("guideStatsSay", "ar", v("ar")), en: t2("guideStatsSay", "en", v("en")) };
}
const t2 = (k: Parameters<typeof t>[0], l: "ar" | "en", vars?: Record<string, string>) => tl(l, k, vars);

/* ---------- selecting a country ---------- */
const panel = $("#panel");
function insets() {
  const open = !panel.hidden && !phoneMQ.matches;
  map3?.setInsets({ end: open ? panel.offsetWidth + 16 : 0, bottom: 0 });
  if (map2) {
    // physical left / right / bottom space taken by the panel and the countries rail (desktop) or the bottom sheet (phone)
    const host = $("#map2d").getBoundingClientRect(), ins = { left: 0, right: 0, bottom: 0 };
    for (const el of phoneMQ.matches ? [panel] : [panel, $("#country-list")]) {
      if (el.hidden) continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (phoneMQ.matches) { ins.bottom = Math.max(ins.bottom, host.bottom - r.top); continue; }
      if (r.left + r.width / 2 < host.left + host.width / 2) ins.left = Math.max(ins.left, r.right - host.left + 8);
      else ins.right = Math.max(ins.right, host.right - r.left + 8);
    }
    map2.setInsets(ins);
  }
}
async function select(c: Code | null, opts: { speak?: boolean } = {}) {
  state.selected = c;
  map3?.select(c); map2?.select(c);
  buildList();
  if (!c) { panel.hidden = true; insets(); map3?.flyTo(null); narrator.clear(); return; }
  panel.hidden = false;
  renderPanel(panel, c, snap, state.eco, false);
  insets();
  const m = byCode(c);
  map2?.guideTo(m.stop[0], m.stop[1]);
  if (!state.touring) narrator.clear();
  const fly = map3 ? map3.flyTo(c) : Promise.resolve();
  const walk = guide ? guide.walkTo(m.stop[0], m.stop[1]) : Promise.resolve();
  if (opts.speak === false) return Promise.all([fly, walk]).then(() => undefined);
  await Promise.all([fly, walk]);
  if (state.selected !== c) return;
  await narrator.say(lineFor(c), 2200);
  if (state.selected === c && !state.touring) narrator.clear();
}
panel.addEventListener("click", (e) => {
  const el = e.target as HTMLElement;
  if (el.closest("[data-act=close]")) { stopTour(); select(null); return; }
  const eb = el.closest<HTMLElement>("[data-eco]");
  if (eb && state.selected && eb.dataset.eco !== state.eco) {
    state.eco = eb.dataset.eco as Eco;
    map3?.setEco(state.eco); map2?.setEco(state.eco);
    renderPanel(panel, state.selected, snap, state.eco, true);
    (panel.querySelector(`[data-eco=${state.eco}]`) as HTMLElement | null)?.focus();
  }
});

/* ---------- the guided tour: all six, in order, a short intro at each ---------- */
const tourBtn = $("#btn-tour");
function tourLabel() { tourBtn.innerHTML = `<span aria-hidden="true">${state.touring ? "■" : "▶"}</span> <span>${t(state.touring ? "menuTourStop" : "menuTour")}</span>`; }
function stopTour() { if (!state.touring) return; state.touring = false; state.tourId++; narrator.clear(); guide?.stop(); tourLabel(); }
async function tour() {
  if (state.touring) { stopTour(); return; }
  state.touring = true; const id = ++state.tourId; tourLabel();
  if (map3 && !guide) await ensureGuide();
  for (const c of TOUR) {
    if (id !== state.tourId) return;
    await select(c, { speak: false });
    if (id !== state.tourId) return;
    await narrator.say(lineFor(c), 1800);
  }
  if (id !== state.tourId) return;
  await narrator.say({ ar: t2("guideTourEnd", "ar"), en: t2("guideTourEnd", "en") }, 2600);
  if (id === state.tourId) { state.touring = false; narrator.clear(); tourLabel(); }
}
tourBtn.addEventListener("click", tour);

/* ---------- the speech bubble follows the guide's head ---------- */
const bubble = $("#bubble"), rail = $("#country-list");
const subsEl = $("#subs");
function placeBubble() {
  subsEl.classList.toggle("dup", !bubble.hidden);
  if (!map3 || !guide || !narrator.speaking || !bubble.dataset.on) { bubble.hidden = true; return; }
  const s = map3.toScreen(guide.head());
  const host = $("#map3d");
  bubble.hidden = !s.visible || s.y < 30 || s.x < 0 || s.x > host.clientWidth;
  if (bubble.hidden) return;
  // keep the bubble on the open map: between the panel / chat sheet and the countries rail, inside the stage
  const hr = host.getBoundingClientRect(), bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  let lo = 8, hi = host.clientWidth - 8;
  for (const el of [panel, chat, rail]) {
    if (el.hidden) continue;
    const r = el.getBoundingClientRect(), top = s.y - bh - 14, bottom = s.y;
    if (r.width === 0 || r.bottom - hr.top < top || r.top - hr.top > bottom) continue;
    const left = r.left - hr.left, right = r.right - hr.left;
    if (right <= s.x) lo = Math.max(lo, right + 8); else if (left >= s.x) hi = Math.min(hi, left - 8);
  }
  const cx = hi - lo >= bw ? Math.min(Math.max(s.x, lo + bw / 2), hi - bw / 2) : s.x;
  bubble.style.setProperty("--tail", `${Math.min(bw - 18, Math.max(18, bw / 2 + s.x - cx)).toFixed(1)}px`);
  bubble.style.transform = `translate(${cx.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, calc(-100% - 14px))`;
}

/* ---------- 3D / 2D ---------- */
const viewBtn = $("#btn-view");
function viewLabel() { viewBtn.textContent = state.view === "3d" ? t("view2d") : t("view3d"); viewBtn.setAttribute("aria-pressed", String(state.view === "2d")); }
function ensureGuide(): Promise<void> {
  if (!map3) return Promise.resolve();
  if (!guideLoading) {
    const m = map3;
    guideLoading = import("./guide").then(({ createGuide }) => createGuide(m, [46.7, 24.6], reducedMotion)).then((g) => {
      if (map3 !== m) return;
      guide = g;
      if (state.selected) { const s = byCode(state.selected).stop; g.walkTo(s[0], s[1]); }
      m.addTick(placeBubble);
    }).catch((e) => { console.warn("guide not loaded", e); });
  }
  return guideLoading;
}
function show3d(): boolean {
  try {
    map2?.dispose(); map2 = null; $("#map2d").hidden = true;
    const host = $("#map3d"); host.hidden = false; $("#labels").hidden = false;
    map3 = createMap3D(host, $("#labels"), geo, { reducedMotion, phone: phoneMQ.matches });
    map3.onPick((c) => { stopTour(); select(c); });
    map3.setEco(state.eco);
    if (state.selected) { map3.select(state.selected); map3.flyTo(state.selected, { duration: 0 }); }
    insets();
    state.view = "3d"; viewLabel();
    // the guide is loaded after the map is on screen (lazy: its code and model are separate files)
    setTimeout(() => ensureGuide(), 300);
    return true;
  } catch (e) {
    console.warn("3D map failed, 2D fallback", e);
    map3?.dispose(); map3 = null;
    return false;
  }
}
function show2d() {
  map3?.dispose(); map3 = null; guide = null; guideLoading = null; bubble.hidden = true; subsEl.classList.remove("dup");
  $("#map3d").hidden = true; $("#labels").hidden = true;
  const host = $("#map2d"); host.hidden = false; host.innerHTML = "";
  map2 = createMap2D(host, geo, reducedMotion);
  map2.onPick((c) => { stopTour(); select(c); });
  map2.setEco(state.eco); map2.select(state.selected); insets();
  if (state.selected) { const s = byCode(state.selected).stop; map2.guideTo(s[0], s[1]); }
  state.view = "2d"; viewLabel();
}
viewBtn.addEventListener("click", () => {
  const want = state.view === "3d" ? "2d" : "3d";
  try { localStorage.setItem("mgcc-view", want); } catch { /* ignore */ }
  if (want === "3d") { if (!canRun3D() || !show3d()) { notice(t("fallback2d")); show2d(); } } else show2d();
});

/* ---------- voice, language, chat ---------- */
const voiceBtn = $("#btn-voice");
function voiceLabel() { voiceBtn.textContent = (narrator.voice ? "🔊 " : "🔇 ") + t(narrator.voice ? "voiceOn" : "voiceOff"); voiceBtn.setAttribute("aria-pressed", String(narrator.voice)); }
if (!("speechSynthesis" in window)) voiceBtn.hidden = true;
voiceBtn.addEventListener("click", () => { narrator.voice = !narrator.voice; if (!narrator.voice) window.speechSynthesis?.cancel(); voiceLabel(); });
$("#btn-lang").addEventListener("click", () => setLang(getLang() === "ar" ? "en" : "ar"));
onLang(() => {
  tourLabel(); viewLabel(); voiceLabel();
  if (!snap) return;
  buildList(); map3?.relabel(); map2?.relabel(); narrator.clear();
  if (state.selected) renderPanel(panel, state.selected, snap, state.eco, false);
  insets();
  const u = new URL(location.href); u.searchParams.set("lang", getLang()); history.replaceState(null, "", u);
});

const chat = $("#chat"), chatBtn = $("#btn-chat");
let assistant: Assistant | null = null;
function openChat(open: boolean) {
  chat.hidden = !open; chatBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    if (!assistant) { assistant = new Assistant($("#chat-log"), snap); assistant.greet(); }
    if (phoneMQ.matches && !panel.hidden) panel.hidden = true;
    $<HTMLInputElement>("#chat-input").focus();
  }
}
chatBtn.addEventListener("click", () => openChat(!!chat.hidden));
$("#chat-close").addEventListener("click", () => { openChat(false); chatBtn.focus(); });
$("#chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const inp = $<HTMLInputElement>("#chat-input"), v = inp.value; inp.value = "";
  assistant?.ask(v);
});
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!chat.hidden) { openChat(false); chatBtn.focus(); return; }
  if (!panel.hidden) { stopTour(); const c = state.selected; select(null); if (c) (list.querySelector(`[data-code=${c}]`) as HTMLElement | null)?.focus(); }
});
phoneMQ.addEventListener("change", insets);
new ResizeObserver(insets).observe(panel);

/* ---------- the plans (config/plans.json: the GCC copy of Made in UAE's plans, owner decision 2026-12-03) ---------- */
const plansDlg = $<HTMLDialogElement>("#plans");
async function openPlans() {
  const { default: P } = await import("../config/plans.json");
  const ar = getLang() === "ar", e = (x: unknown) => String(x ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
  $("#plans-body").innerHTML = `<div class="pgrid">${P.plans.map((p) => `<div class="plan"><h3>${e(ar ? p.ar : p.en)}</h3>
    <div class="fee">${fmtNum(p.fee)} <small>${e(t("plansYear"))}</small></div><p>${e(ar ? p.for_ar : p.for_en)}</p>
    <p><b>${e(t("plansProducts"))}:</b> ${e(ar ? p.products_ar : p.products_en)}</p>${(ar ? p.inherits_ar : p.inherits_en) ? `<p>${e(ar ? p.inherits_ar : p.inherits_en)}</p>` : ""}
    <ul>${(ar ? p.features_ar : p.features_en).map((f) => `<li>${e(f)}</li>`).join("")}</ul></div>`).join("")}</div>`;
  if (!plansDlg.open) plansDlg.showModal();
}
$("#btn-plans").addEventListener("click", openPlans);
plansDlg.addEventListener("click", (ev) => { if (ev.target === plansDlg || (ev.target as HTMLElement).closest("[data-act=close-plans]")) plansDlg.close(); });
document.addEventListener("click", (ev) => { if ((ev.target as HTMLElement).closest("[data-act=plans]")) openPlans(); });
onLang(() => { if (plansDlg.open) openPlans(); });

function notice(msg: string) { const n = $("#notice"); n.textContent = msg; n.hidden = false; setTimeout(() => (n.hidden = true), 7000); }

/* ---------- start ---------- */
(async function start() {
  tourLabel(); viewLabel(); voiceLabel();
  try {
    [snap, geo] = await Promise.all([loadJSON<Snapshot>(new URL("data/snapshot.json", document.baseURI).href), loadJSON<Geo>(new URL("data/gcc-geo.json", document.baseURI).href)]);
  } catch (e) {
    $("#loader").innerHTML = `<span>⚠ ${String((e as Error).message)}</span>`; return;
  }
  buildList();
  const q = new URLSearchParams(location.search).get("view");
  let saved: string | null = null; try { saved = localStorage.getItem("mgcc-view"); } catch { /* ignore */ }
  const want = q === "2d" || q === "3d" ? q : saved === "2d" ? "2d" : "3d";
  if (want === "2d") show2d();
  else if (!canRun3D() || !show3d()) { show2d(); notice(t("fallback2d")); }
  $("#loader").classList.add("done");
  const sel = new URLSearchParams(location.search).get("country")?.toUpperCase() as Code | undefined;
  const eco = new URLSearchParams(location.search).get("eco");
  if (eco === "tenders") { state.eco = "tenders"; (map3 as MapApi | null)?.setEco("tenders"); (map2 as Map2DApi | null)?.setEco("tenders"); }
  if (sel && COUNTRIES.some((c) => c.code === sel)) select(sel, { speak: false });
  else setTimeout(() => { if (!state.selected && !state.touring) narrator.say({ ar: t2("guideHello", "ar"), en: t2("guideHello", "en") }, 3500).then(() => { if (!state.selected && !state.touring) narrator.clear(); }); }, 1400);
  (window as unknown as { __mgcc: unknown }).__mgcc = { state, select, tour, guide: () => guide, ensureGuide };
})();
