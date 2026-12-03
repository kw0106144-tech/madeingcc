// «كلّم زايد مباشرة / Talk to Zayed live»: a hologram card with Zayed's live video (Anam, the owner's persona «زايد / Zayed»).
// The page asks /api/zayed/session (a Cloudflare Pages Function, functions/_lib/zayed.js) for a short-lived session token;
// the Anam API key never reaches the browser. Without the key (or without the function, as in `npm run preview`) the
// card shows «زايد المباشر قريباً / Live Zayed coming soon» and offers the text assistant instead. The Anam SDK is a
// separate chunk, loaded only when a call starts.
import { t, onLang } from "./i18n";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Avail = "unknown" | "live" | "off";
type Phase = "idle" | "connecting" | "live" | "ended" | "error" | "busy" | "off";
interface AnamClientLike {
  addListener(ev: string, f: (...a: never[]) => void): void;
  streamToVideoElement(id: string): Promise<unknown>;
  stopStreaming(): Promise<unknown>;
  muteInputAudio(): unknown;
  unmuteInputAudio(): unknown;
}

const API = () => new URL("api/zayed/session", document.baseURI).href;
const POSTER = "img/zayed.webp";
let avail: Avail = "unknown", phase: Phase = "idle", muted = false, micDenied = false;
let client: AnamClientLike | null = null, callId = 0;
let capPersona = "", capUser = "";
let card: HTMLElement, hooks: { onOpen(): void; onClose(): void; openChat(): void };

/* the button used in the hero, in each country panel and in the assistant section */
export function liveButton(extra = "") {
  const soon = avail === "off";
  return `<button type="button" class="btn btn-live${soon ? " soon" : ""} ${extra}" data-act="zayed" aria-haspopup="dialog"><span aria-hidden="true">🎥</span> <span class="zl-txt">${esc(soon ? t("zayedSoon") : t("zayedLive"))}</span></button>`;
}
function relabel() {
  document.querySelectorAll<HTMLElement>("[data-act=zayed]").forEach((b) => {
    b.classList.toggle("soon", avail === "off");
    const s = b.querySelector(".zl-txt"); if (s) s.textContent = avail === "off" ? t("zayedSoon") : t("zayedLive");
  });
}

/* is the live call available? GET answers without making a token; 503 zayed_off, a 404 or a network error = coming soon */
async function probe(): Promise<Avail> {
  try {
    const r = await fetch(API(), { method: "GET", headers: { accept: "application/json" }, cache: "no-store" });
    const j = r.ok ? await r.json().catch(() => null) : null;
    avail = r.ok && j && j.live === true ? "live" : "off";
  } catch { avail = "off"; }
  relabel();
  return avail;
}

export function initZayed(el: HTMLElement, h: typeof hooks) {
  card = el; hooks = h;
  relabel(); probe();
  document.addEventListener("click", (ev) => {
    const tgt = ev.target as HTMLElement;
    if (tgt.closest("[data-act=zayed]")) { ev.preventDefault(); open(); return; }
    if (!card.contains(tgt)) return;
    const a = tgt.closest<HTMLElement>("[data-z]")?.dataset.z;
    if (a === "close") close();
    else if (a === "start") start();
    else if (a === "end") end();
    else if (a === "mute") toggleMute();
    else if (a === "chat") { close(); hooks.openChat(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !card.hidden) { e.stopImmediatePropagation(); close(); } }, true);
  onLang(() => { relabel(); if (!card.hidden) render(); });
}
export function isOpen() { return !!card && !card.hidden; }

async function open() {
  const wasHidden = card.hidden;
  card.hidden = false;
  if (wasHidden) hooks.onOpen();
  if (avail === "unknown") { phase = "connecting"; render(); await probe(); }
  if (avail === "off") { phase = "off"; render(); focusCard(); return; }
  if (phase === "live" || phase === "connecting") { render(); return; }
  render(); focusCard();
  start();
}
function focusCard() { (card.querySelector<HTMLElement>("[data-z=start], [data-z=chat], [data-z=close]"))?.focus(); }
async function close() {
  if (card.hidden) return;
  await end(true);
  card.hidden = true;
  hooks.onClose();
}

async function start() {
  if (phase === "connecting" || phase === "live") return;
  const my = ++callId;
  phase = "connecting"; micDenied = false; capPersona = capUser = ""; render();
  let token = "";
  try {
    const r = await fetch(API(), { method: "POST", headers: { accept: "application/json" }, cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (r.status === 503 || r.status === 404) { avail = "off"; relabel(); phase = "off"; render(); return; }
    if (r.status === 429) { phase = "busy"; render(); return; }
    if (!r.ok || typeof j.sessionToken !== "string") throw new Error("token " + r.status);
    token = j.sessionToken;
  } catch (e) { if (my === callId) { console.warn("zayed: no session", (e as Error).message); phase = "error"; render(); } return; }
  if (my !== callId) return;
  try {
    const { createClient, AnamEvent } = await import("@anam-ai/js-sdk");
    if (my !== callId) return;
    const c = createClient(token) as unknown as AnamClientLike;
    client = c;
    c.addListener(AnamEvent.SESSION_READY, () => { if (my === callId) { phase = "live"; render(); } });
    c.addListener(AnamEvent.VIDEO_PLAY_STARTED, () => { if (my === callId) { phase = "live"; render(); } });
    c.addListener(AnamEvent.CONNECTION_CLOSED, () => { if (my === callId && phase !== "ended") { phase = "ended"; client = null; render(); } });
    c.addListener(AnamEvent.MIC_PERMISSION_DENIED, () => { if (my === callId) { micDenied = true; render(); } });
    let lastId = "";
    c.addListener(AnamEvent.MESSAGE_STREAM_EVENT_RECEIVED, ((ev: { id: string; role: string; content: string }) => {
      if (my !== callId) return;
      if (ev.role === "persona") { if (ev.id !== lastId) { capPersona = ""; lastId = ev.id; } capPersona += ev.content; }
      else { capUser = ev.content; capPersona = ""; lastId = ""; }
      captions();
    }) as never);
    c.addListener(AnamEvent.MESSAGE_HISTORY_UPDATED, ((msgs: Array<{ role: string; content: string }>) => {
      if (my !== callId) return;
      const last = [...msgs].reverse().find((m) => m.role === "persona"); if (last) { capPersona = last.content; captions(); }
    }) as never);
    if (muted) c.muteInputAudio();
    await c.streamToVideoElement("zayed-video");
  } catch (e) {
    if (my === callId) { console.warn("zayed: stream failed", (e as Error).message); phase = "error"; client = null; render(); }
  }
}
async function end(silent = false) {
  callId++;
  const c = client; client = null;
  if (c) { try { await c.stopStreaming(); } catch { /* already closed */ } }
  const v = card.querySelector<HTMLVideoElement>("#zayed-video"); if (v) { v.srcObject = null; }
  if (phase === "live" || phase === "connecting") phase = "ended";
  if (!silent) render();
}
function toggleMute() {
  muted = !muted;
  if (client) { try { muted ? client.muteInputAudio() : client.unmuteInputAudio(); } catch { /* not streaming yet */ } }
  render();
}

function captions() {
  const p = card.querySelector<HTMLElement>(".z-cap"); if (!p) return;
  const txt = capPersona.trim();
  p.innerHTML = txt ? `<b>${esc(t("guideName"))}:</b> ${esc(txt.length > 220 ? "…" + txt.slice(-220) : txt)}` : capUser.trim() ? `<i>${esc(t("zYou"))}:</i> ${esc(capUser.trim())}` : "";
}

function render() {
  const off = phase === "off", live = phase === "live", conn = phase === "connecting";
  const stateTxt: Record<Phase, string> = {
    idle: t("zIdle"), connecting: t("zConnecting"), live: t("zLiveNow"), ended: t("zEnded"), error: t("zError"), busy: t("zBusy"), off: t("zayedSoon"),
  };
  const v0 = card.querySelector<HTMLVideoElement>("#zayed-video");
  const keepVideo = v0 && (live || conn);
  const controls = off
    ? `<p class="z-soon">${esc(t("zSoonText"))}</p><div class="z-ctl"><button type="button" class="btn btn-gold" data-z="chat">✦ ${esc(t("zOpenChat"))}</button></div>`
    : live || conn
      ? `<div class="z-ctl"><button type="button" class="btn" data-z="mute" aria-pressed="${muted}">${muted ? "🎙️ " + esc(t("zUnmute")) : "🔇 " + esc(t("zMute"))}</button><button type="button" class="btn z-end" data-z="end">⏹ ${esc(t("zEnd"))}</button></div>`
      : `<div class="z-ctl"><button type="button" class="btn btn-gold" data-z="start">🎥 ${esc(t("zStart"))}</button><button type="button" class="btn btn-ghost" data-z="chat">✦ ${esc(t("zOpenChat"))}</button></div>`;
  const head = `<header class="z-head"><img src="${POSTER}" alt="" width="44" height="44" class="z-ava"><div><h2 id="z-title">${esc(t("zTitle"))}</h2>
    <span class="z-state z-${phase}" role="status"><i aria-hidden="true"></i>${esc(stateTxt[phase])}</span></div>
    <button type="button" class="x" data-z="close" aria-label="${esc(t("close"))}">✕</button></header>`;
  if (keepVideo) {
    // a call is running: only the parts around the video change
    card.querySelector(".z-head")!.outerHTML = head;
    card.querySelector(".z-bottom")!.innerHTML = controls + micNote();
    card.classList.toggle("is-live", live);
    return;
  }
  card.classList.toggle("is-live", live);
  card.innerHTML = `${head}
    <div class="z-stage"><video id="zayed-video" autoplay playsinline poster="${POSTER}"></video><div class="z-scan" aria-hidden="true"></div>
      ${conn ? `<div class="z-wait"><span class="spin" aria-hidden="true"></span></div>` : ""}</div>
    <p class="z-cap" aria-live="polite"></p>
    <div class="z-bottom">${controls}${micNote()}</div>
    <p class="z-note">${esc(t("zNote"))}</p>`;
  captions();
}
function micNote() { return micDenied ? `<p class="z-warn">${esc(t("zMicDenied"))}</p>` : ""; }
