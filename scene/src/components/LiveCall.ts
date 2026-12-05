// «🎥 كلّم زايد مباشرة / Talk to Zayed live» in the room: Zayed's live video call (Anam, the owner's persona «زايد / Zayed»).
// The same flow as the site's (app/src/zayed.ts): the page asks the Pages Function /api/zayed/session (app/functions, it holds the
// Anam API key and answers only { sessionToken }) — GET says whether the call is available, POST makes one short-lived token —
// then the Anam SDK (@anam-ai/js-sdk 4.29.3, its own chunk, loaded only when a call starts) streams Zayed into the <video> of the
// live screen (LivePanel, a holographic screen that rises from the table next to him). Without the key (503 zayed_off), without
// the function (a static preview: 404) or on a network error, the screen says «قريباً». The figure in the room idles meanwhile.
import { useSyncExternalStore } from "react";
import { room } from "@/lib/store";

export const LIVE_VIDEO_ID = "zayed-live-video";
const API = "/api/zayed/session";

interface AnamClientLike {
  addListener(ev: string, f: (...a: never[]) => void): void;
  streamToVideoElement(id: string): Promise<unknown>;
  stopStreaming(): Promise<unknown>;
  muteInputAudio(): unknown;
  unmuteInputAudio(): unknown;
  sendUserMessage(content: string): void;
  sendDataMessage(message: string): unknown;
}

let avail: "unknown" | "live" | "off" = "unknown";
let client: AnamClientLike | null = null, callId = 0;
let ui = { muted: false, micDenied: false, capPersona: "", capUser: "", avail: avail as string };
const subs = new Set<() => void>();
const emit = (p: Partial<typeof ui>) => { ui = { ...ui, ...p }; subs.forEach((f) => f()); };
export function useLive<T>(sel: (s: typeof ui) => T): T {
  return useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => sel(ui), () => sel(ui));
}

/** GET: is the call available? (no token is made) */
export async function probe(): Promise<string> {
  try {
    const r = await fetch(API, { method: "GET", headers: { accept: "application/json" }, cache: "no-store" });
    const j = r.ok ? await r.json().catch(() => null) : null;
    avail = r.ok && j && j.live === true ? "live" : "off";
  } catch { avail = "off"; }
  emit({ avail });
  return avail;
}

/** the button: opens the live screen and starts the call (or shows «قريباً») */
export async function openLive() {
  const s = room.get().live;
  if (s === "live" || s === "connecting") return;
  if (avail === "unknown") {
    room.set({ live: "connecting" });            // the screen rises at once, with its spinner
    await probe();
    if (room.get().live === "off") return;       // closed while asking
  }
  if (avail === "off") { room.set({ live: "soon" }); return; }
  start();
}

/* the ears follow the room's language (as app/src/zayed.ts): Anam hears one language at a time, Arabic by default; English switches it */
function listenIn(c: AnamClientLike, l: string) {
  try { c.sendDataMessage(JSON.stringify({ message_type: "persona_config", data: { languageCode: l === "en" ? "en" : "ar" } })); } catch { /* the call goes on in Arabic */ }
}
let heardLang = room.get().lang;
room.subscribe(() => { const l = room.get().lang; if (l !== heardLang) { heardLang = l; if (client && room.get().live === "live") listenIn(client, l); } });

export async function start() {
  if (room.get().live === "live") return;
  const my = ++callId;
  emit({ micDenied: false, capPersona: "", capUser: "" });
  room.set({ live: "connecting" });
  let token = "";
  try {
    const r = await fetch(API, { method: "POST", headers: { accept: "application/json" }, cache: "no-store" });
    const j = await r.json().catch(() => ({}));
    if (my !== callId) return;
    if (r.status === 503 || r.status === 404) { avail = "off"; emit({ avail }); room.set({ live: "soon" }); return; }
    if (r.status === 429) { room.set({ live: "busy" }); return; }
    if (!r.ok || typeof j.sessionToken !== "string") throw new Error("token " + r.status);
    token = j.sessionToken;
  } catch (e) { if (my === callId) { console.warn("zayed: no session", (e as Error).message); room.set({ live: "error" }); } return; }
  try {
    const { createClient, AnamEvent } = await import("@anam-ai/js-sdk");
    if (my !== callId) return;
    // the live screen (and its <video>) must be in the page before the stream is attached
    for (let i = 0; i < 40 && !document.getElementById(LIVE_VIDEO_ID); i++) await new Promise((r) => setTimeout(r, 100));
    const c = createClient(token) as unknown as AnamClientLike;
    client = c;
    c.addListener(AnamEvent.SESSION_READY, () => { if (my === callId) { room.set({ live: "live" }); listenIn(c, room.get().lang); } });
    c.addListener(AnamEvent.VIDEO_PLAY_STARTED, () => { if (my === callId) room.set({ live: "live" }); });
    c.addListener(AnamEvent.CONNECTION_CLOSED, () => { if (my === callId && room.get().live !== "ended") { client = null; room.set({ live: "ended" }); } });
    c.addListener(AnamEvent.MIC_PERMISSION_DENIED, () => { if (my === callId) emit({ micDenied: true }); });
    let lastId = "";
    c.addListener(AnamEvent.MESSAGE_STREAM_EVENT_RECEIVED, ((ev: { id: string; role: string; content: string }) => {
      if (my !== callId) return;
      if (ev.role === "persona") { const base = ev.id !== lastId ? "" : ui.capPersona; lastId = ev.id; emit({ capPersona: base + ev.content }); }
      else { lastId = ""; emit({ capUser: ev.content, capPersona: "" }); }
    }) as never);
    c.addListener(AnamEvent.MESSAGE_HISTORY_UPDATED, ((msgs: Array<{ role: string; content: string }>) => {
      if (my !== callId) return;
      const last = [...msgs].reverse().find((m) => m.role === "persona"); if (last) emit({ capPersona: last.content });
    }) as never);
    if (ui.muted) c.muteInputAudio();
    await c.streamToVideoElement(LIVE_VIDEO_ID);
  } catch (e) {
    if (my === callId) { console.warn("zayed: stream failed", (e as Error).message); client = null; room.set({ live: "error" }); }
  }
}

export async function endCall() {
  callId++;
  const c = client; client = null;
  if (c) { try { await c.stopStreaming(); } catch { /* already closed */ } }
  const v = document.getElementById(LIVE_VIDEO_ID) as HTMLVideoElement | null;
  if (v) v.srcObject = null;
  const ph = room.get().live;
  if (ph === "live" || ph === "connecting") room.set({ live: "ended" });
}

export async function closeLive() {
  await endCall();
  room.set({ live: "off" });
}

export function toggleMic() {
  const m = !ui.muted;
  if (client) { try { m ? client.muteInputAudio() : client.unmuteInputAudio(); } catch { /* not streaming yet */ } }
  emit({ muted: m });
}

/** checks only (?shot): a typed message to Zayed in the running call (the SDK's sendUserMessage), as if the visitor had said it */
export function sayText(text: string): boolean {
  if (!client || room.get().live !== "live") return false;
  try { client.sendUserMessage(text); emit({ capUser: text, capPersona: "" }); return true; } catch { return false; }
}

/** checks only (?shot): show the screen in a state without calling anyone */
export function mockLive(p: "soon" | "connecting" | "live", caption = "") { room.set({ live: p }); if (p === "live") emit({ capPersona: caption, capUser: "" }); }
