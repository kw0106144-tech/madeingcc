// Copies the platform's real data into the scene (run before every build and dev start; the copies are not committed):
//   ../app/public/data/gcc-geo.json        → public/data/gcc-geo.json   (Natural Earth borders, app/public/data/GEO-SOURCE.md)
//   ../app/public/data/snapshot.json       → public/data/scene-data.json (only what the room shows: per country its status,
//                                             platform, counts, top sectors, links, source and dates; its sample factories and industrial zones)
//   ../app/public/textures/*.jpg           → public/textures/            (NOAA ETOPO1 relief, NASA Black Marble lights)
// Nothing is added or rounded: every number on the screens is a number of snapshot.json, shown with its source and date.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = join(here, "..", "..", "app", "public");
const pub = join(here, "..", "public");
mkdirSync(join(pub, "data"), { recursive: true });
mkdirSync(join(pub, "textures"), { recursive: true });

copyFileSync(join(app, "data", "gcc-geo.json"), join(pub, "data", "gcc-geo.json"));
for (const f of readdirSync(join(app, "textures"))) if (f.endsWith(".jpg")) copyFileSync(join(app, "textures", f), join(pub, "textures", f));

const snap = JSON.parse(readFileSync(join(app, "data", "snapshot.json"), "utf8"));
const out = { generated_at: snap.generated_at, method: snap.method, countries: {} };
for (const [code, c] of Object.entries(snap.countries)) {
  const o = { status: c.status, platform_ar: c.platform_ar, platform_en: c.platform_en };
  if (c.status === "live") {
    Object.assign(o, { today: c.today, counts: c.counts, published: c.published, top_sectors: c.top_sectors, links: c.links, source: c.source });
    // the industrial cities and zones, each with its source (pins on the country when its screen is open), and two public-source
    // factories of the directory (name + its page on the platform: no contact, no figure)
    if (Array.isArray(c.zones)) o.zones = c.zones.map((z) => ({ name_ar: z.name_ar, name_en: z.name_en, lat: z.lat, lon: z.lon, approx: !!z.approx }));
    if (c.samples && Array.isArray(c.samples.factories)) o.sample_factories = c.samples.factories.map((f) => ({ name_ar: f.name_ar, name_en: f.name_en, sector_ar: f.sector_ar, sector_en: f.sector_en, city_ar: f.city_ar, city_en: f.city_en, url: f.url, label: f.label }));
  }
  out.countries[code] = o;
}
writeFileSync(join(pub, "data", "scene-data.json"), JSON.stringify(out));
console.log("scene data:", Object.keys(out.countries).join(" "), "· snapshot", snap.generated_at);
