// The room's shared state (a tiny external store: React reads it with useRoom, the 3D components read room.get() every frame).
import { useSyncExternalStore } from "react";
import type { Code, Lang } from "./countries";
import type { Focus } from "./script";

export type Phase = "intro" | "entering" | "greeting" | "free";
export interface RoomState {
  lang: Lang;
  phase: Phase;
  selected: Code | null;            // the country whose screen is open
  hover: Code | null;
  speaking: "home" | "saudi" | null;
  clipTime: number;
  focus: Focus | null;
  lit: number;                      // 0..1: the countries lighting up one after the other (the greeting's gesture)
  muted: boolean;
  phone: boolean;
  ready: boolean;                   // the scene drew its first frames
  dataReady: boolean;
}

let state: RoomState = { lang: "ar", phase: "intro", selected: null, hover: null, speaking: null, clipTime: 0, focus: null, lit: 0, muted: false, phone: false, ready: false, dataReady: false };
const subs = new Set<() => void>();

export const room = {
  get: () => state,
  set(p: Partial<RoomState>) {
    let changed = false;
    for (const k in p) if ((p as Record<string, unknown>)[k] !== (state as unknown as Record<string, unknown>)[k]) { changed = true; break; }
    if (!changed) return;
    state = { ...state, ...p };
    subs.forEach((f) => f());
  },
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};

export function useRoom<T>(sel: (s: RoomState) => T): T {
  return useSyncExternalStore(room.subscribe, () => sel(state), () => sel(state));
}
