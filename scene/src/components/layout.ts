// Where things stand in the room (metres). Desktop: Zayed beside the table's right edge (as seen by the visitor), a little toward
// the visitor, so he and the whole table are in one shot. Phone (portrait): he stands BEHIND the table, at its far right corner, so
// that the phone's shot from above the front shows the whole table with him above it, presenting it toward the visitor (the owner's
// layout, 2026-12-04: not in front of the table at the bottom of the frame).
export const ZAYED_POS: [number, number, number] = [1.74, 0, 0.28];
export const ZAYED_POS_PHONE: [number, number, number] = [1.0, 0, -1.4];
export const zayedPos = (phone: boolean): [number, number, number] => {
  // checks only (?shot): his place can be overridden from the console while composing (window.__tune.zayedP|zayedL)
  const o = typeof window !== "undefined" ? (window as unknown as { __tune?: Record<string, [number, number, number]> }).__tune?.[phone ? "zayedP" : "zayedL"] : undefined;
  return o ?? (phone ? ZAYED_POS_PHONE : ZAYED_POS);
};
// phone: while a screen is open (it rises just behind the table's back edge) he walks along the back of the table to stand under
// its right side, beside the table, explaining; the screen's shot holds the screen, him and the map; he walks back when it closes
export const ZAYED_PRESENT_PHONE: [number, number, number] = [0.64, 0, -1.3];
export const zayedPresent = (phone: boolean): [number, number, number] | undefined => {
  if (!phone) return undefined;
  const o = typeof window !== "undefined" ? (window as unknown as { __tune?: Record<string, [number, number, number]> }).__tune?.presentP : undefined;
  return o ?? ZAYED_PRESENT_PHONE;
};
// his size: drawn larger than life on a phone, where he stands behind the table far from the camera (the owner, 2026-12-04:
// «خلي حجمه كبير»), a little larger on a desktop; checks only (?shot): window.__tune.zscaleP|zscaleL
export const zayedScale = (phone: boolean): number => {
  const o = typeof window !== "undefined" ? (window as unknown as { __tune?: Record<string, number> }).__tune?.[phone ? "zscaleP" : "zscaleL"] : undefined;
  return o ?? (phone ? 1.25 : 1.12);
};
