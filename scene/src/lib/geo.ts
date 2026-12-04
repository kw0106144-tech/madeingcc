// The room's units are metres. The map lies on the table top: an equirectangular projection centred on the table (x scaled by
// the cosine of the central latitude, as in app/src/countries.ts), 1° of latitude = MAP_SCALE metres, north away from the visitor
// (−z).
export const LON0 = 47.25, LAT0 = 23.5;
export const MAP_SCALE = 0.1;
const K = Math.cos((LAT0 * Math.PI) / 180);
export function project(lon: number, lat: number): [number, number] {
  return [(lon - LON0) * K * MAP_SCALE, -(lat - LAT0) * MAP_SCALE];
}

// The table: the map's frame (lon0, lat0, lon1, lat1), the frame of the relief/night-light textures, its height
export const MAP_FRAME = [33.5, 14, 61, 33] as const;
export const TEX_FRAME = [31, 10, 64, 36] as const;   // app/scripts/make-terrain.py
export const TABLE_Y = 0.92;                          // the display surface, metres above the floor
export const BEZEL = 0.16;                            // the metal frame round the display

export function mapRect() {
  const [x0, z0] = project(MAP_FRAME[0], MAP_FRAME[3]);
  const [x1, z1] = project(MAP_FRAME[2], MAP_FRAME[1]);
  return { x0, z0, x1, z1, w: x1 - x0, d: z1 - z0, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2 };
}

/** texture uv (0..1, v up) of a scene x/z for the relief/lights textures */
export function texUV(x: number, z: number): [number, number] {
  const lon = x / (K * MAP_SCALE) + LON0, lat = -z / MAP_SCALE + LAT0;
  return [(lon - TEX_FRAME[0]) / (TEX_FRAME[2] - TEX_FRAME[0]), (lat - TEX_FRAME[1]) / (TEX_FRAME[3] - TEX_FRAME[1])];
}

export interface GeoFeature { properties: { id: string; iso2: string; name_en: string; name_ar: string; role: "gcc" | "context" }; geometry: { type: string; coordinates: number[][][][] } }
export interface Geo { frame: number[]; features: GeoFeature[] }
