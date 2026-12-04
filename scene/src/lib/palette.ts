// The Gulf desert palette (the owner, 2026-12-03: «خلي اللون بدل الأزرق لون الخليج ده», docs/scene-refs/ref5-gulf-desert-palette.jpg):
// golden sand dunes under a warm cream sky. No blue anywhere in the room; the sea of the map is a dark warm neutral.
import * as THREE from "three";

export const P = {
  cream: "#f7ede5",        // the sky, high
  cream2: "#f1e1d2",       // the sky, low
  sand: "#c49970",         // the sand
  gold: "#d9a35e",         // a sunlit dune
  amber: "#b87a3d",        // a dune's flank
  bronze: "#7a4e26",       // a dune's shadow
  // the room: warm darks (deep bronze / charcoal brown)
  room0: "#0b0705",
  room1: "#140d08",
  room2: "#1e140c",
  wall: "#20160e",
  metal: "#2b1f15",
  sea: "#15110d",
  ctx: "#4b3a29",
} as const;

export const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, new THREE.Color(v)])) as Record<keyof typeof P, THREE.Color>;
/** a colour of the palette, brighter than 1 (it blooms) */
export const hot = (k: keyof typeof P, s: number) => C[k].clone().multiplyScalar(s);
