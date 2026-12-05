// «كلّم زايد مباشرة / Talk to Zayed live»: Zayed's live video call (Anam, the owner's persona «زايد / Zayed») plays in his place
// behind the map table: in the 3D scene the stream (#zayed-video) is the texture of his plane (presenter.ts, at his clips' framing,
// the office faded by img/zayed-mask.webp), so he talks live from behind the table; in the 2D layered view the same <video> shows
// over his picture behind the map card. The controls stay HTML (#zayed, guide.ts places them): the state chip and the captions
// beside him, mute and end call on the table's front (on a phone along the bottom of the map, the camera closer to him). The row
// also holds «▶ اسمع زايد / Hear Zayed», his recorded welcome (main.ts).
// The page asks /api/zayed/session (a Cloudflare Pages Function, functions/_lib/zayed.js) for a short-lived session token;
// the Anam API key never reaches the browser. Without the key (or without the function, as in `npm run preview`) he stays
// as he is (his clips), the buttons read «زايد المباشر قريباً / Live Zayed coming soon» and the text assistant is offered instead.
// The Anam SDK is a separate chunk, loaded only when a call starts.
import { t, onLang, getLang } from "./i18n";
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

type Avail = "unknown" | "live" | "off";
type Phase = "idle" | "soon" | "connecting" | "live" | "ended" | "error" | "busy";
interface AnamClientLike {
  addListener(ev: string, f: (...a: never[]) => void): void;
  streamToVideoElement(id: string): Promise<unknown>;
  stopStreaming(): Promise<unknown>;
  muteInputAudio(): unknown;
  unmuteInputAudio(): unknown;
  sendDataMessage(message: string): unknown;
}

// absolute: the app is served under /explore/ and the function lives at the site root
const API = () => new URL("/api/zayed/session", location.origin).href;
let avail: Avail = "unknown", phase: Phase = "idle", muted = false, micDenied = false;
let client: AnamClientLike | null = null, callId = 0;
let capPersona = "", capUser = "";
let root: HTMLElement, callEl: HTMLElement, ctlEl: HTMLElement, video: HTMLVideoElement;
let hooks: { onOpen(): void; onClose(): void; onLive(on: boolean): void; openChat(): void; hear(): "off" | "ready" | "playing" };

/* the button used in the hero strip (phones), on the table's front, in each country panel and in the assistant section */
export function liveButton(extra = "") {
  const soon = avail === "off";
  return `<button type="button" class="btn btn-live${soon ? " soon" : ""} ${extra}" data-act="zayed"><span aria-hidden="true">🎥</span> <span class="zl-txt">${esc(soon ? t("zayedSoon") : t("zayedLive"))}</span></button>`;
}
function relabel() {
  document.querySelectorAll<HTMLElement>("[data-act=zayed]").forEach((b) => {
    b.classList.toggle("soon", avail === "off");
    const s = b.querySelector(".zl-txt"); if (s) s.textContent = avail === "off" ? t("zayedSoon") : t("zayedLive");
  });
  root.querySelector<HTMLImageElement>(".zh-still")?.setAttribute("alt", t("zAlt"));
}

/* is the live call available? GET answers without making a token; 503 zayed_off, a 404 or a network error = coming soon */
async function probe(): Promise<Avail> {
  try {
    const r = await fetch(API(), { method: "GET", headers: { accept: "application/json" }, cache: "no-store" });
    const j = r.ok ? await r.json().catch(() => null) : null;
    avail = r.ok && j && j.live === true ? "live" : "off";
  } catch { avail = "off"; }
  relabel(); render();
  return avail;
}

export function initZayed(el: HTMLElement, h: typeof hooks) {
  root = el; hooks = h;
  callEl = el.querySelector(".zh-call")!; ctlEl = el.querySelector(".zh-ctl")!; video = el.querySelector("#zayed-video")!;
  relabel(); render(); probe();
  document.addEventListener("click", (ev) => {
    const tgt = ev.target as HTMLElement;
    if (tgt.closest("[data-act=zayed]")) { ev.preventDefault(); open(); return; }
    if (!root.contains(tgt)) return;
    const a = tgt.closest<HTMLElement>("[data-z]")?.dataset.z;
    if (a === "close") close();
    else if (a === "start") start();
    else if (a === "end") end();
    else if (a === "mute") toggleMute();
    else if (a === "chat") { close(); hooks.openChat(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && phase !== "idle") { e.stopImmediatePropagation(); close(); } }, true);
  onLang(() => { relabel(); render(); });
}
export function isOpen() { return !!root && phase !== "idle"; }
/* the row under him changes with his welcome (playing or not) */
export function refreshCtl() { render(); }
/* «▶ اسمع زايد / ■ إيقاف الترحيب»: on the table's front and in the hero strip (phones) */
export function hearButton(extra = "") {
  const st = hooks ? hooks.hear() : "off";
  if (st === "off") return "";
  const on = st === "playing";
  return `<button type="button" class="btn btn-hear ${extra}" data-act="hear" aria-pressed="${on}" title="${esc(t("zHearTitle"))}"><span aria-hidden="true">${on ? "■" : "▶"}</span> <span class="zw-txt">${esc(on ? t("zHearStop") : t("zHear"))}</span></button>`;
}

function setPhase(p: Phase) {
  const was = phase; phase = p; render();
  if (was !== "live" && p === "live") hooks.onLive(true);
  if (was === "live" && p !== "live") hooks.onLive(false);
  if (was === "idle" && p !== "idle") hooks.onOpen();
  if (was !== "idle" && p === "idle") hooks.onClose();
}
async function open() {
  if (phase === "live" || phase === "connecting") { focus(); return; }
  if (avail === "unknown") await probe();
  if (avail === "off") { setPhase("soon"); focus(); return; }
  start();
}
function focus() { root.querySelector<HTMLElement>("[data-z=end], [data-z=chat], [data-z=start], [data-z=close]")?.focus({ preventScroll: true }); }
async function close() {
  if (phase === "idle") return;
  await end(true);
  setPhase("idle");
}

async function start() {
  if (phase === "connecting" || phase === "live") return;
  const my = ++callId;
  micDenied = false; capPersona = capUser = ""; setPhase("connecting"); focus();
  let token = "";
  try {
    const r = await fetch(API(), { method: "POST", headers: { accept: "application/json" }, cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (my !== callId) return;
    if (r.status === 503 || r.status === 404) { avail = "off"; relabel(); setPhase("soon"); return; }
    if (r.status === 429) { setPhase("busy"); return; }
    if (!r.ok || typeof j.sessionToken !== "string") throw new Error("token " + r.status);
    token = j.sessionToken;
  } catch (e) { if (my === callId) { console.warn("zayed: no session", (e as Error).message); setPhase("error"); } return; }
  try {
    const { createClient, AnamEvent } = await import("@anam-ai/js-sdk");
    if (my !== callId) return;
    const c = createClient(token) as unknown as AnamClientLike;
    client = c;
    c.addListener(AnamEvent.SESSION_READY, () => { if (my === callId) { setPhase("live"); listenIn(c, getLang()); } });
    c.addListener(AnamEvent.VIDEO_PLAY_STARTED, () => { if (my === callId) setPhase("live"); });
    c.addListener(AnamEvent.CONNECTION_CLOSED, () => { if (my === callId && phase !== "ended") { client = null; setPhase("ended"); } });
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
    if (my === callId) { console.warn("zayed: stream failed", (e as Error).message); client = null; setPhase("error"); }
  }
}
/* the ears follow the page: Anam's speech recognition hears one language at a time (the persona's, Arabic), so an English page
   switches it to English (Anam mid-session persona_config, languageCode) and back; his change_language tool does the same in the call */
function listenIn(c: AnamClientLike, l: string) {
  try { c.sendDataMessage(JSON.stringify({ message_type: "persona_config", data: { languageCode: l === "en" ? "en" : "ar" } })); } catch { /* the call goes on in Arabic */ }
}
onLang(() => { if (client && phase === "live") listenIn(client, getLang()); });
async function end(silent = false) {
  callId++;
  const c = client; client = null;
  if (c) { try { await c.stopStreaming(); } catch { /* already closed */ } }
  video.srcObject = null;
  if (phase === "live" || phase === "connecting") { const wasLive = phase === "live"; if (silent) { phase = "ended"; if (wasLive) hooks.onLive(false); } else setPhase("ended"); }
}
function toggleMute() {
  muted = !muted;
  if (client) { try { muted ? client.muteInputAudio() : client.unmuteInputAudio(); } catch { /* not streaming yet */ } }
  render();
}

function captions() {
  const p = callEl.querySelector<HTMLElement>(".zh-cap"); if (!p) return;
  const txt = capPersona.trim();
  // he answers in the visitor's language: his words keep their own direction (bdi), only the label is the page's
  p.innerHTML = txt ? `<b>${esc(t("guideName"))}:</b> <bdi>${esc(txt.length > 180 ? "…" + txt.slice(-180) : txt)}</bdi>` : capUser.trim() ? `<i>${esc(t("zYou"))}:</i> <bdi>${esc(capUser.trim())}</bdi>` : "";
}

function render() {
  if (!root) return;
  const live = phase === "live", conn = phase === "connecting", inCall = live || conn;
  root.dataset.phase = phase;
  root.classList.toggle("open", phase !== "idle");
  root.classList.toggle("call", inCall);
  root.classList.toggle("live", live);
  const stateTxt: Record<Phase, string> = {
    idle: "", soon: t("zayedSoon"), connecting: t("zConnecting"), live: t("zLiveNow"), ended: t("zEnded"), error: t("zError"), busy: t("zBusy"),
  };
  // beside him: the state chip, the captions (or the coming-soon text), the AI note
  callEl.innerHTML = phase === "idle" ? "" : `<span class="z-state z-${phase}" role="status"><i aria-hidden="true"></i>${esc(stateTxt[phase])}</span>
    ${conn ? `<span class="zh-wait" aria-hidden="true"><span class="spin"></span></span>` : ""}
    <div class="zh-low">${phase === "soon" ? `<p class="zh-soon">${esc(t("zSoonText"))}</p>` : inCall ? `<p class="zh-cap" aria-live="polite"></p>` : ""}
      ${micDenied ? `<p class="z-warn">${esc(t("zMicDenied"))}</p>` : ""}
      ${phase !== "soon" ? `<p class="z-note">${esc(t("zNote"))}</p>` : ""}</div>`;
  const x = `<button type="button" class="btn btn-ghost zh-x" data-z="close" aria-label="${esc(t("close"))}">✕</button>`;
  ctlEl.innerHTML = phase === "idle" ? liveButton("zh-go") + hearButton("zh-hear")
    : phase === "soon" ? `<button type="button" class="btn btn-gold" data-z="chat">✦ ${esc(t("zOpenChat"))}</button>${x}`
    : inCall ? `<button type="button" class="btn" data-z="mute" aria-pressed="${muted}">${muted ? "🎙️ " + esc(t("zUnmute")) : "🔇 " + esc(t("zMute"))}</button><button type="button" class="btn z-end" data-z="end">⏹ ${esc(t("zEnd"))}</button>`
    : `<button type="button" class="btn btn-gold" data-z="start">🎥 ${esc(t("zStart"))}</button><button type="button" class="btn btn-ghost" data-z="chat">✦</button>${x}`;
  if (phase === "ended" || phase === "error" || phase === "busy") ctlEl.querySelector("[data-z=chat]")?.setAttribute("aria-label", t("zOpenChat"));
  captions();
}
