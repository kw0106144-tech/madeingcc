// The real data of the screens: public/data/scene-data.json, made by scripts/prepare.mjs from app/public/data/snapshot.json.
import type { Code, Lang } from "./countries";

export interface Counts { factories: number; products: number; open_tenders: number; open_rfqs: number; projects: number; regions: number; zones: number }
export interface Sector { ar: string; en: string; count: number }
export interface SampleFactory { name_ar: string; name_en: string; sector_ar: string; sector_en: string; city_ar: string; city_en: string; url: string; label: string }
export interface CountryData {
  status: "live" | "coming_soon";
  platform_ar: string; platform_en: string;
  today?: string;
  counts?: Counts;
  published?: { tenders: number; rfqs: number };
  top_sectors?: Sector[];
  links?: Record<string, string>;
  source?: { name_ar: string; name_en: string; url: string; data_updated: string; commit?: string };
  sample_factories?: SampleFactory[];
  zones?: Array<{ name_ar: string; name_en: string; lat: number; lon: number; approx: boolean }>;
}
export interface SceneData { generated_at: string; method: string; countries: Partial<Record<Code, CountryData>> }

export async function loadSceneData(): Promise<SceneData | null> {
  try {
    const r = await fetch("/data/scene-data.json", { cache: "no-cache" });
    if (!r.ok) return null;
    return (await r.json()) as SceneData;
  } catch { return null; }
}

export const fmtNum = (n: number) => n.toLocaleString("en-US");
export function fmtDate(iso: string | undefined, lang: Lang): string {
  if (!iso) return "";
  const d = new Date(iso.slice(0, 10) + "T00:00:00Z");
  return d.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** a count the screen may show: a number of the snapshot above zero. Zero (a list the platform does not have, or an empty one)
 *  is not shown as a figure: the screen gives the link to that list instead. */
export const shown = (n: number | undefined): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
