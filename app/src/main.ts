import "./style.css";
import "./menu.css";
import { renderMenu } from "./menu";
import { COUNTRIES, TOUR, byCode, type Code } from "./countries";
import { initialLang, setLang, getLang, onLang, t, tl, fmtNum } from "./i18n";
import { loadJSON, isLive, liveList, type Snapshot } from "./data";
import { canRun3D, createMap3D, type Eco, type Geo, type MapApi, type Pin } from "./map3d";
import { createMap2D, type Map2DApi } from "./map2d";
import { renderPanel } from "./panel";
import { renderCards, renderSections, renderHolo } from "./sections";
import { Narrator, type Line } from "./narrator";
import { Assistant } from "./chat";
import { createGuide } from "./guide";
import { initZayed, isOpen as zayedOpen, refreshCtl, hearButton } from "./zayed";
import { createFigure, V_HOME } from "./figure";
import { CLIPS } from "../../scene/src/lib/script";

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector(s) as T;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phoneMQ = matchMedia("(max-width: 760px)");
const phone = () => phoneMQ.matches;

const state = { selected: null as Code | null, eco: "made" as Eco, view: "3d" as "3d" | "2d", touring: false, tourId: 0 };
let snap: Snapshot, geo: Geo;
let map3: MapApi | null = null, map2: Map2DApi | null = null;
const narrator = new Narrator($("#subs"), $("#bubble"));
const stage = $("#stage"), hero = $("#hero"), panel = $("#panel"), holo = $("#holo"), bubble = $("#bubble"), subsEl = $("#subs");
// Zayed, the one guide: he stands behind the map table, the map on the table top in front of him (guide.ts; in the 3D scene
// presenter.ts, in the 2D layered view his picture behind the map card)
const guide = createGuide(stage, $("#zayed"), { reducedMotion, phone });
// his moving figure (figure.ts): his avatar's idle loop always, his welcome with his own voice at the first tap (Arabic pages) or
// with «▶ اسمع زايد»; reduced motion → his still picture
const figure = createFigure($("#zayed .zh-body"), { reducedMotion, autoWelcome: () => getLang() === "ar" && !state.touring && !zayedOpen() });
const liveVideo = $<HTMLVideoElement>("#zayed-video");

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

/* ---------- layout: what covers the map (the panel or the holo panels on the end side) ---------- */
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
  map3?.setInsets({ start: 0, end: end ? end + 32 : 0, bottom: 0, top: 0 });
  // the 2D card (the table top) takes the part of the stage the panels leave free
  stage.style.setProperty("--free-end", (end ? end + 32 : 0) + "px");
  if (map2) guide.relayout();
}

/* ---------- selecting a country: the camera flies there, the guide walks over, points and introduces it ---------- */
async function select(c: Code | null, opts: { speak?: boolean } = {}) {
  state.selected = c;
  map3?.select(c); map2?.select(c);
  buildList();
  if (!c) { if (figure.speaking() && figure.speaking() !== V_HOME) figure.stopWelcome(); panel.hidden = true; insets(); guide.present(null); if (!figure.welcoming()) { narrator.clear(); guide.talking(false); } return; }
  panel.hidden = false;
  renderPanel(panel, c, snap, state.eco, false);
  insets();
  const m = byCode(c);
  map2?.guideTo(m.stop[0], m.stop[1]);
  if (!state.touring && !figure.welcoming()) narrator.clear();
  // the country lifts and glows on the table; he slides along its back edge toward it while the camera moves gently to it
  await guide.present(c);
  if (state.selected !== c) return;
  if (!zayedOpen()) guide.gesture(c);
  // while his welcome plays he keeps talking as he walks over (the panel shows the country); no second voice over it
  if (opts.speak === false || zayedOpen() || (figure.welcoming() && figure.speaking() === V_HOME)) return;
  // he explains the country in his own voice (the room's clip of it, with its captions); the short line when it cannot play
  const clip = c === "BH" ? null : CLIPS[c];
  if (clip && !state.touring && figure.moving && (await figure.speak(clip.src))) return;
  if (state.selected !== c) return;
  await speak(lineFor(c), 2200);
  if (state.selected === c && !state.touring && !figure.welcoming()) narrator.clear();
}
async function speak(l: Line, hold: number) { guide.talking(true); try { await narrator.say(l, hold); } finally { if (!figure.welcoming()) guide.talking(false); } }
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
function stopTour() { if (!state.touring) return; state.touring = false; state.tourId++; narrator.clear(); guide.stop(); tourLabel(); }
async function tour() {
  if (state.touring) { stopTour(); return; }
  figure.stopWelcome();
  if (figure.speaking()) figure.stopWelcome();
  state.touring = true; const id = ++state.tourId; tourLabel();
  hero.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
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

/* ---------- the speech bubble from Zayed's head (beside his head when there is no room above it) ---------- */
function placeBubble() {
  const W = stage.clientWidth;
  subsEl.classList.toggle("dup", !bubble.hidden);
  // he walked in under the subtitle bar: the bubble over his head already shows the line, so the bar fades (it stays for screen readers)
  { const g = guide.rect(), sr = stage.getBoundingClientRect(), b = subsEl.getBoundingClientRect(); subsEl.classList.toggle("over", b.width > 0 && b.right - sr.left > g.x0 && b.left - sr.left < g.x1); }
  if (!narrator.speaking || !bubble.dataset.on) { bubble.hidden = true; return; }
  const s = guide.head(), g = guide.rect();
  bubble.hidden = false;
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
  let lo = 8, hi = W - 8;
  for (const el of [panel, holo]) {
    if (el.hidden || el.parentElement !== stage) continue;
    const pr = el.getBoundingClientRect(), sr = stage.getBoundingClientRect(); if (!pr.width) continue;
    if (pr.left - sr.left > s.x) hi = Math.min(hi, pr.left - sr.left - 8); else lo = Math.max(lo, pr.right - sr.left + 8);
  }
  if (phone() && state.view === "3d") { bubble.hidden = true; subsEl.classList.remove("dup"); return; }   // the map stays clear; the subtitle bar shows the line
  if (s.y - bh - 22 >= 6) {
    // above his head, the tail down to it
    const cx = hi - lo >= bw ? Math.min(Math.max(s.x, lo + bw / 2), hi - bw / 2) : s.x;
    bubble.dataset.side = "top";
    bubble.style.setProperty("--tail", `${Math.min(bw - 18, Math.max(18, bw / 2 + s.x - cx)).toFixed(1)}px`);
    bubble.style.transform = `translate(${cx.toFixed(1)}px, ${s.y.toFixed(1)}px) translate(-50%, calc(-100% - 14px))`;
    return;
  }
  // beside his head, on the side with more room, the tail toward his face (the 2D view); a phone with no room there: the subtitle bar only
  const fw = g.x1 - g.x0, room0 = g.x0 + fw * 0.2 - lo, room1 = hi - (g.x1 - fw * 0.2);
  // in 3D he stands beside the table: a bubble beside his head would cover the map, so the subtitle bar alone shows the line
  if (state.view === "3d" || (phone() && Math.max(room0, room1) < bw * 0.9)) { bubble.hidden = true; subsEl.classList.remove("dup"); return; }
  const right = room1 >= bw || room1 >= room0, y = Math.min(stage.clientHeight - bh - 8, Math.max(8, g.y0 + (g.y1 - g.y0) * 0.12));
  const x = right ? Math.min(hi - bw, g.x1 - fw * 0.2) : Math.max(lo, g.x0 + fw * 0.2 - bw);
  bubble.dataset.side = right ? "right" : "left";
  bubble.style.setProperty("--tail", `${Math.min(bh - 14, Math.max(14, s.y + (g.y1 - g.y0) * 0.16 - y)).toFixed(1)}px`);
  bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
}

/* ---------- 3D / 2D ---------- */
const viewBtn = $("#btn-view");
function viewLabel() { viewBtn.textContent = state.view === "3d" ? t("view2d") : t("view3d"); viewBtn.setAttribute("aria-pressed", String(state.view === "2d")); }
function pins(): Partial<Record<Code, Pin[]>> {
  const p: Partial<Record<Code, Pin[]>> = {};
  for (const [c, d] of liveList(snap)) p[c] = (d.zones || []).filter((z) => Number.isFinite(z.lat) && Number.isFinite(z.lon)).map((z) => ({ lat: z.lat, lon: z.lon }));
  return p;
}
function show3d(): boolean {
  try {
    map2?.dispose(); map2 = null; $("#map2d").hidden = true;
    const host = $("#map3d"); host.hidden = false; $("#labels").hidden = false;
    map3 = createMap3D(host, $("#labels"), geo, { reducedMotion, phone: phone(), figure: { canvas: figure.canvas, frames: figure.frames, video: liveVideo } });
    guide.attach(map3); figure.setFx(false);
    if (zayedOpen() && liveVideo.srcObject) map3.setLive(true);
    map3.onPick((c) => { stopTour(); select(c); });
    map3.setEco(state.eco);
    map3.setPins(pins());
    state.view = "3d"; viewLabel();
    insets();
    if (state.selected) { map3.select(state.selected); guide.present(state.selected, { duration: 0 }); }
    return true;
  } catch (e) {
    console.warn("3D map failed, 2D fallback", e);
    map3?.dispose(); map3 = null; guide.attach(null); figure.setFx(true);
    return false;
  }
}
function show2d() {
  map3?.dispose(); map3 = null; bubble.hidden = true; subsEl.classList.remove("dup");
  guide.attach(null); figure.setFx(true);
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
  guide.relayout(); guide.present(state.selected, { duration: 0 });
  paintHear(); if (figure.welcoming()) followWelcome();
  const u = new URL(location.href); u.searchParams.set("lang", getLang()); history.replaceState(null, "", u);
  roomLinks();
});
// the links back to the presentation room (the homepage, /) keep the language
function roomLinks() { document.querySelectorAll<HTMLAnchorElement>(".nav-room, .foot-logo").forEach((a) => { a.href = "/?lang=" + getLang(); }); }
roomLinks();

renderMenu($("#mega")); onLang(() => renderMenu($("#mega")));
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

/* ---------- live Zayed (Anam): the call plays inside his hologram frame; the tour and the narration stop meanwhile ---------- */
initZayed($("#zayed"), {
  onOpen() {
    figure.stopWelcome(); stopTour(); narrator.clear(); guide.stop();
    const r = hero.getBoundingClientRect();
    if (r.bottom < 120 || r.top > innerHeight - 120) hero.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    if (phone()) map3?.callShot(true);   // a phone: closer to him for the call
  },
  onClose() { map3?.callShot(false); },   // he stays where he stands
  onLive(on) { figure.hold(on); map3?.setLive(on); },   // the stream plays on his plane behind the table; his clips rest meanwhile
  openChat() { openChat(true); },
  hear: () => (!figure.moving ? "off" : figure.welcoming() ? "playing" : "ready"),
});

/* ---------- his welcome: the clip speaks, the bubble and the subtitles follow its clock (paragraph by paragraph) ---------- */
// the paragraphs' times in media/zayed/zayed-cut-home.mp4 (seconds; measured on its pauses with ffmpeg silencedetect, -32 dB)
// (the third paragraph in two, at its pause after «الخليجي،»)
const WELCOME_T: Array<[number, number]> = [[0.3, 3.5], [3.8, 8.0], [8.5, 14.3], [14.75, 21.95], [22.5, 30.6]];
const WELCOME = (["zW1", "zW2", "zW3a", "zW3b", "zW4"] as const).map((k, i) => ({ ar: t2(k, "ar"), en: t2(k, "en"), t0: WELCOME_T[i][0], t1: WELCOME_T[i][1] }));
// a country's clip: its cues (scene/src/lib/script.ts), the Arabic he says and its English subtitle
const CUES: Record<string, typeof WELCOME> = { [V_HOME]: WELCOME };
for (const c of Object.values(CLIPS)) if (c.id !== "home") CUES[c.src] = c.cues.map((q) => ({ ar: q.text[0], en: q.text[1], t0: q.t0, t1: q.t1 }));
function followWelcome() { const src = figure.speaking() || V_HOME; guide.talking(true); narrator.follow(CUES[src] || WELCOME, figure.clock).then(() => { if (!figure.welcoming()) guide.talking(false); }); }
figure.onWelcome((on) => {
  if (on) { if (figure.speaking() === V_HOME) stopTour(); followWelcome(); } else { if (narrator.speaking && !state.touring) narrator.clear(); guide.talking(false); }
  paintHear();
});
const hearStrip = $(".j-ctl .btn-hear");
function paintHear() {
  refreshCtl();
  const h = hearButton();
  hearStrip.hidden = !h;
  if (h) { const on = figure.welcoming(); hearStrip.setAttribute("aria-pressed", String(on)); hearStrip.title = t("zHearTitle"); hearStrip.innerHTML = `<span aria-hidden="true">${on ? "■" : "▶"}</span> <span class="zw-txt">${t(on ? "zHearStop" : "zHear")}</span>`; }
}
document.addEventListener("click", (ev) => {
  const el = ev.target as HTMLElement;
  if (!el.closest("[data-act=hear], #zayed .zh-body")) return;
  if (el.closest("#zayed .zh-body") && (zayedOpen() || !figure.moving)) return;
  if (el.closest("#zayed .zh-body") && figure.tapStarted()) return;   // this very tap already started it (the first tap anywhere)
  if (figure.welcoming()) { figure.stopWelcome(); return; }
  stopTour(); figure.welcome();
});
// the first tap or key anywhere (the browser's autoplay rule): his idle loop is unlocked inside it and, once per tab on an
// Arabic page, his welcome starts
["pointerdown", "touchend", "click", "keydown"].forEach((ev) => document.addEventListener(ev, (e) => figure.firstTap(e), true));
paintHear();
guide.onFrame(placeBubble);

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
  // reduced motion: the static layered view (his still picture behind the 2D map card), unless the 3D view was chosen
  const want = q.get("view") === "2d" || q.get("view") === "3d" ? q.get("view") : saved === "2d" || saved === "3d" ? saved : reducedMotion ? "2d" : "3d";
  if (want === "2d") show2d();
  else if (!canRun3D() || !show3d()) { show2d(); notice(t("fallback2d")); }
  $("#loader").classList.add("done");
  const sel = q.get("country")?.toUpperCase() as Code | undefined;
  if (q.get("eco") === "tenders") { state.eco = "tenders"; (map3 as MapApi | null)?.setEco("tenders"); (map2 as Map2DApi | null)?.setEco("tenders"); }
  if (sel && COUNTRIES.some((c) => c.code === sel)) select(sel);
  else setTimeout(() => { if (!state.selected && !state.touring && !figure.welcoming()) speak({ ar: t2("guideHello", "ar"), en: t2("guideHello", "en") }, 3500).then(() => { if (!state.selected && !state.touring && !figure.welcoming()) narrator.clear(); }); }, 1600);
  (window as unknown as { __mgcc: unknown }).__mgcc = { state, select, tour, guide: () => guide, map: () => map3, figure: () => figure };
})();
