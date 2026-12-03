import "./style.css";
import { COUNTRIES, TOUR, byCode, type Code } from "./countries";
import { initialLang, setLang, getLang, onLang, t, tl, fmtNum } from "./i18n";
import { loadJSON, isLive, liveList, type Snapshot } from "./data";
import { canRun3D, createMap3D, type Eco, type Geo, type MapApi, type Pin } from "./map3d";
import { createMap2D, type Map2DApi } from "./map2d";
import { renderPanel } from "./panel";
import { renderCards, renderSections, renderHolo } from "./sections";
import { Narrator, type Line } from "./narrator";
import { Assistant } from "./chat";
import type { GuideApi } from "./guide";
import { initZayed, isOpen as zayedOpen } from "./zayed";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phoneMQ = matchMedia("(max-width: 760px)");
const phone = () => phoneMQ.matches;

const state = { selected: null as Code | null, eco: "made" as Eco, view: "3d" as "3d" | "2d", touring: false, tourId: 0 };
let snap: Snapshot, geo: Geo;
let map3: MapApi | null = null, map2: Map2DApi | null = null, guide: GuideApi | null = null, guideLoading: Promise<void> | null = null;
const narrator = new Narrator($("#subs"), $("#bubble"));
const stage = $("#stage"), hero = $("#hero"), panel = $("#panel"), holo = $("#holo"), bubble = $("#bubble"), subsEl = $("#subs"), tag = $("#guide-tag");

setLang(initialLang());

/* ---------- the six country chips in the journey strip (keyboard: arrows, Home/End; Enter/Space selects) ---------- */
const list = $("#country-list ul");
function buildList() {
  list.innerHTML = COUNTRIES.map((c, i) => {
    const d = snap?.countries[c.code], ar = getLang() === "ar";
    const sub = !d ? "" : isLive(d) ? fmtNum(d.counts.factories) : `<span class="soon">${t("comingSoon")}</span>`;
    return `<li><button type="button" class="cbtn" data-code="${c.code}" tabindex="${(state.selected ? c.code === state.selected : i === 0) ? 0 : -1}" aria-current="${c.code === state.selected}"><span>${c.short[ar ? 0 : 1]}</span><small>${sub}</small></button></li>`;
  }).join("");
}
list.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-code]"); if (b) { stopTour(); select(b.dataset.code as Code); } });
list.addEventListener("keydown", (e) => {
  const btns = [...list.querySelectorAll<HTMLButtonElement>(".cbtn")], i = btns.indexOf(document.activeElement as HTMLButtonElement);
  if (i < 0) return;
  const rtl = document.documentElement.dir === "rtl", n = btns.length, k = e.key;
  let j: number;
  if (k === "ArrowRight") j = i + (rtl ? -1 : 1); else if (k === "ArrowLeft") j = i + (rtl ? 1 : -1);
  else if (k === "ArrowDown") j = i + 1; else if (k === "ArrowUp") j = i - 1;
  else if (k === "Home") j = 0; else if (k === "End") j = n - 1; else return;
  j = (j + n) % n; e.preventDefault();
  btns.forEach((b, m) => (b.tabIndex = m === j ? 0 : -1)); btns[j].focus();
});

/* ---------- what the guide says about a country ---------- */
const t2 = (k: Parameters<typeof t>[0], l: "ar" | "en", vars?: Record<string, string>) => tl(l, k, vars);
function lineFor(c: Code): Line {
  const d = snap.countries[c], m = byCode(c);
  if (!isLive(d)) return { ar: t2("guideBahrainSay", "ar"), en: t2("guideBahrainSay", "en") };
  const v = (l: "ar" | "en") => ({ n: m.official[l === "ar" ? 0 : 1], p: l === "ar" ? d.platform_ar : d.platform_en, f: fmtNum(d.counts.factories), t: fmtNum(d.counts.open_tenders) });
  return { ar: t2("guideStatsSay", "ar", v("ar")), en: t2("guideStatsSay", "en", v("en")) };
}

/* ---------- layout: what covers the map (the guide on the start side, the panel or the holo panels on the end side) ---------- */
function guideLane() {
  // the width the standing guide needs (guide.ts: 0.3 × his height; 70 % of the canvas on desktop, 44 % on a phone) + margins
  const h = stage.clientHeight || 600;
  return phone() ? Math.round(0.3 * 0.44 * h * 0.6) : Math.round(0.3 * 0.7 * h + 44 + 16);
}
function placePanel() {
  // the phone shows the country window in the page flow, under the map; a laptop shows it over the map's end side
  const want = phone() ? hero : stage;
  if (panel.parentElement !== want) want.appendChild(panel);
}
function insets() {
  placePanel();
  const ph = phone(), open = !panel.hidden && !ph;
  holo.hidden = ph || !!state.selected || !snap;
  const end = open ? panel.offsetWidth : !holo.hidden ? (holo.querySelector(".holo") as HTMLElement | null)?.offsetWidth ?? 0 : 0;
  map3?.setInsets({ start: state.view === "3d" ? guideLane() : 0, end: end ? end + 32 : 0, bottom: 0, top: 0 });
  if (map2) {
    const host = $("#map2d").getBoundingClientRect(), ins = { left: 0, right: 0, bottom: 0 };
    for (const el of ph ? [] : [panel, holo]) {
      if (el.hidden) continue;
      const r = el.getBoundingClientRect(); if (!r.width) continue;
      if (r.left + r.width / 2 < host.left + host.width / 2) ins.left = Math.max(ins.left, r.right - host.left + 8);
      else ins.right = Math.max(ins.right, host.right - r.left + 8);
    }
    map2.setInsets(ins);
  }
}

/* ---------- selecting a country: the camera flies there, the guide walks over, points and introduces it ---------- */
async function select(c: Code | null, opts: { speak?: boolean } = {}) {
  state.selected = c;
  map3?.select(c); map2?.select(c);
  buildList();
  if (!c) { panel.hidden = true; insets(); map3?.flyTo(null); guide?.walkBeside(null); narrator.clear(); guide?.talking(false); return; }
  panel.hidden = false;
  renderPanel(panel, c, snap, state.eco, false);
  insets();
  const m = byCode(c);
  map2?.guideTo(m.stop[0], m.stop[1]);
  if (!state.touring) narrator.clear();
  await (map3 ? map3.flyTo(c) : Promise.resolve());
  if (state.selected !== c) return;
  if (guide && map3) { await guide.walkBeside(map3.countryRect(c)); if (state.selected !== c) return; if (!zayedOpen()) guide.gesture(); }
  if (opts.speak === false || zayedOpen()) return;
  await speak(lineFor(c), 2200);
  if (state.selected === c && !state.touring) narrator.clear();
}
async function speak(l: Line, hold: number) { guide?.talking(true); try { await narrator.say(l, hold); } finally { guide?.talking(false); } }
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
  hero.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  if (map3 && !guide) await ensureGuide();
  for (const c of TOUR) {
    if (id !== state.tourId) return;
    await select(c, { speak: false });
    if (id !== state.tourId) return;
    await speak(lineFor(c), 1800);
  }
  if (id !== state.tourId) return;
  await speak({ ar: t2("guideTourEnd", "ar"), en: t2("guideTourEnd", "en") }, 2600);
  if (id === state.tourId) { state.touring = false; narrator.clear(); tourLabel(); }
}
tourBtn.addEventListener("click", tour);

/* ---------- the speech bubble over the guide's head, his name plate at his feet ---------- */
function placeBubble() {
  if (!map3 || !guide) { bubble.hidden = true; tag.hidden = true; return; }
  const r = guide.rect(), W = stage.clientWidth;
  tag.hidden = false;
  tag.style.transform = `translate(${((r.x0 + r.x1) / 2).toFixed(1)}px, ${(r.y1 - 2).toFixed(1)}px) translate(-50%, -100%)`;
  subsEl.classList.toggle("dup", !bubble.hidden);
  if (!narrator.speaking || !bubble.dataset.on) { bubble.hidden = true; return; }
  const s = guide.head();
  bubble.hidden = false;
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  let lo = 8, hi = W - 8;
  if (!panel.hidden && panel.parentElement === stage) {
    const pr = panel.getBoundingClientRect(), sr = stage.getBoundingClientRect();
    if (pr.left - sr.left > s.x) hi = Math.min(hi, pr.left - sr.left - 8); else lo = Math.max(lo, pr.right - sr.left + 8);
  }
  const cx = hi - lo >= bw ? Math.min(Math.max(s.x, lo + bw / 2), hi - bw / 2) : s.x;
  const y = Math.max(bh + 22, s.y);
  bubble.style.setProperty("--tail", `${Math.min(bw - 18, Math.max(18, bw / 2 + s.x - cx)).toFixed(1)}px`);
  bubble.style.transform = `translate(${cx.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, calc(-100% - 14px))`;
}

/* ---------- 3D / 2D ---------- */
const viewBtn = $("#btn-view");
function viewLabel() { viewBtn.textContent = state.view === "3d" ? t("view2d") : t("view3d"); viewBtn.setAttribute("aria-pressed", String(state.view === "2d")); }
function pins(): Partial<Record<Code, Pin[]>> {
  const p: Partial<Record<Code, Pin[]>> = {};
  for (const [c, d] of liveList(snap)) p[c] = (d.zones || []).filter((z) => Number.isFinite(z.lat) && Number.isFinite(z.lon)).map((z) => ({ lat: z.lat, lon: z.lon }));
  return p;
}
function ensureGuide(): Promise<void> {
  if (!map3) return Promise.resolve();
  if (!guideLoading) {
    const m = map3, poster = $<HTMLImageElement>("#guide-poster");
    poster.hidden = false;
    guideLoading = import("./guide").then(({ createGuide }) => createGuide(m, { reducedMotion, phone })).then((g) => {
      if (map3 !== m) return;
      guide = g;
      if (state.selected) g.walkBeside(m.countryRect(state.selected));
      if (zayedOpen()) g.attend(zayedX());
      m.addTick(placeBubble);
    }).catch((e) => { console.warn("guide not loaded", e); }).finally(() => { poster.hidden = true; });
  }
  return guideLoading;
}
function show3d(): boolean {
  try {
    map2?.dispose(); map2 = null; $("#map2d").hidden = true;
    const host = $("#map3d"); host.hidden = false; $("#labels").hidden = false;
    map3 = createMap3D(host, $("#labels"), geo, { reducedMotion, phone: phone() });
    map3.onPick((c) => { stopTour(); select(c); });
    map3.setEco(state.eco);
    map3.setPins(pins());
    state.view = "3d"; viewLabel();
    insets();
    if (state.selected) { map3.select(state.selected); map3.flyTo(state.selected, { duration: 0 }); }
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
  map3?.dispose(); map3 = null; guide = null; guideLoading = null; bubble.hidden = true; tag.hidden = true; $("#guide-poster").hidden = true; subsEl.classList.remove("dup");
  $("#map3d").hidden = true; $("#labels").hidden = true;
  const host = $("#map2d"); host.hidden = false; host.innerHTML = "";
  map2 = createMap2D(host, geo, reducedMotion);
  map2.onPick((c) => { stopTour(); select(c); });
  state.view = "2d"; viewLabel();
  map2.setEco(state.eco); map2.select(state.selected); insets();
  if (state.selected) { const s = byCode(state.selected).stop; map2.guideTo(s[0], s[1]); }
}
viewBtn.addEventListener("click", () => {
  const want = state.view === "3d" ? "2d" : "3d";
  try { localStorage.setItem("mgcc-view", want); } catch { /* ignore */ }
  if (want === "3d") { if (!canRun3D() || !show3d()) { notice(t("fallback2d")); show2d(); } } else show2d();
});

/* ---------- voice, language, menu, chat ---------- */
const voiceBtn = $("#btn-voice");
function voiceLabel() { voiceBtn.textContent = (narrator.voice ? "🔊 " : "🔇 ") + t(narrator.voice ? "voiceOn" : "voiceOff"); voiceBtn.setAttribute("aria-pressed", String(narrator.voice)); }
if (!("speechSynthesis" in window)) voiceBtn.hidden = true;
voiceBtn.addEventListener("click", () => { narrator.voice = !narrator.voice; if (!narrator.voice) window.speechSynthesis?.cancel(); voiceLabel(); });
$("#btn-lang").addEventListener("click", () => setLang(getLang() === "ar" ? "en" : "ar"));
function renderPage() {
  if (!snap) return;
  renderCards($("#cards"), snap); renderSections($("#sections"), snap);
  renderHolo(holo, snap, null);
}
onLang(() => {
  tourLabel(); viewLabel(); voiceLabel();
  if (!snap) return;
  buildList(); map3?.relabel(); map2?.relabel(); narrator.clear(); renderPage();
  if (state.selected) renderPanel(panel, state.selected, snap, state.eco, false);
  insets();
  if (guide && map3) guide.walkBeside(state.selected ? map3.countryRect(state.selected) : null);
  const u = new URL(location.href); u.searchParams.set("lang", getLang()); history.replaceState(null, "", u);
});

const top = $(".top"), menuBtn = $("#btn-menu");
function openMenu(o: boolean) { top.classList.toggle("open", o); menuBtn.setAttribute("aria-expanded", String(o)); }
menuBtn.addEventListener("click", () => openMenu(!top.classList.contains("open")));
$("#nav").addEventListener("click", (e) => { if ((e.target as HTMLElement).closest("a, button")) openMenu(false); });

const chat = $("#chat"), chatBtn = $("#btn-chat");
let assistant: Assistant | null = null;
function openChat(open: boolean) {
  chat.hidden = !open; chatBtn.setAttribute("aria-expanded", String(open));
  if (open) {
    if (!assistant) { assistant = new Assistant($("#chat-log"), snap); assistant.greet(); }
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
  if (top.classList.contains("open")) { openMenu(false); menuBtn.focus(); return; }
  if (!chat.hidden) { openChat(false); chatBtn.focus(); return; }
  if (!panel.hidden) { stopTour(); const c = state.selected; select(null); if (c) (list.querySelector(`[data-code=${c}]`) as HTMLElement | null)?.focus(); }
});
// the cards and the sections: «on the map» buttons fly to the country; «open the assistant»
document.addEventListener("click", (ev) => {
  const el = ev.target as HTMLElement;
  const p = el.closest<HTMLElement>("[data-pick]");
  if (p) { stopTour(); hero.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" }); select(p.dataset.pick as Code); return; }
  if (el.closest("[data-act=chat]")) openChat(true);
});
phoneMQ.addEventListener("change", insets);
new ResizeObserver(() => insets()).observe(stage);
new ResizeObserver(() => insets()).observe(panel);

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

/* ---------- live Zayed (Anam): while his call card is open the 3D figure stops, idles and turns toward it ---------- */
const zcard = $("#zayed");
function zayedX() { const r = zcard.getBoundingClientRect(), s = stage.getBoundingClientRect(); return r.left + r.width / 2 - s.left; }
initZayed(zcard, {
  onOpen() { stopTour(); narrator.clear(); guide?.attend(zayedX()); },
  onClose() { guide?.attend(null); },
  openChat() { openChat(true); },
});
window.addEventListener("resize", () => { if (zayedOpen()) guide?.attend(zayedX()); });

function notice(msg: string) { const n = $("#notice"); n.textContent = msg; n.hidden = false; setTimeout(() => (n.hidden = true), 7000); }

/* ---------- start ---------- */
(async function start() {
  tourLabel(); viewLabel(); voiceLabel();
  try {
    [snap, geo] = await Promise.all([loadJSON<Snapshot>(new URL("data/snapshot.json", document.baseURI).href), loadJSON<Geo>(new URL("data/gcc-geo.json", document.baseURI).href)]);
  } catch (e) {
    $("#loader").innerHTML = `<span>⚠ ${String((e as Error).message)}</span>`; return;
  }
  buildList(); renderPage();
  const q = new URLSearchParams(location.search);
  let saved: string | null = null; try { saved = localStorage.getItem("mgcc-view"); } catch { /* ignore */ }
  const want = q.get("view") === "2d" || q.get("view") === "3d" ? q.get("view") : saved === "2d" ? "2d" : "3d";
  if (want === "2d") show2d();
  else if (!canRun3D() || !show3d()) { show2d(); notice(t("fallback2d")); }
  $("#loader").classList.add("done");
  const sel = q.get("country")?.toUpperCase() as Code | undefined;
  if (q.get("eco") === "tenders") { state.eco = "tenders"; (map3 as MapApi | null)?.setEco("tenders"); (map2 as Map2DApi | null)?.setEco("tenders"); }
  if (sel && COUNTRIES.some((c) => c.code === sel)) { if (map3) await ensureGuide(); select(sel); }
  else setTimeout(() => { if (!state.selected && !state.touring) speak({ ar: t2("guideHello", "ar"), en: t2("guideHello", "en") }, 3500).then(() => { if (!state.selected && !state.touring) narrator.clear(); }); }, 1600);
  (window as unknown as { __mgcc: unknown }).__mgcc = { state, select, tour, guide: () => guide, ensureGuide, map: () => map3 };
})();
