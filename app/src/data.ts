import type { Code } from "./countries";

export interface Sector { ar: string; en: string; count: number }
export interface SampleFactory { name_ar: string; name_en: string; sector_ar: string; sector_en: string; city_ar: string; city_en: string; products_ar: string[]; products_en: string[]; label: string; url: string }
export interface SampleOpp { kind: "tender" | "rfq"; title_ar: string; title_en: string; sector_ar: string; sector_en: string; city_ar: string; city_en: string; published: string; closing: string; url: string }
export interface Zone { id: string; name_ar: string; name_en: string; type: string; city: string; lat: number; lon: number; approx: boolean; source: string }
export interface Source { name_ar: string; name_en: string; url: string; data_updated: string; commit: string }
export interface LiveCountry {
  status: "live"; platform_ar: string; platform_en: string; pilot: boolean; today: string;
  counts: { factories: number; products: number; open_tenders: number; open_rfqs: number; projects: number; regions: number; zones: number };
  published: { tenders: number; rfqs: number };
  top_sectors: Sector[];
  links: { home: string; factories: string; tenders: string; rfqs: string; projects: string; market: string; register: string };
  source: Source;
  samples?: { factories: SampleFactory[]; opportunities: SampleOpp[] };
  zones?: Zone[];
}
export interface SoonCountry { status: "coming_soon"; platform_ar: string; platform_en: string; source: null }
export type CountryData = LiveCountry | SoonCountry;
export interface Snapshot { generated_at: string; method: string; countries: Record<Code, CountryData> }

export type IndexCompany = [string, string, string, string, string, string, string, string, string];
export type IndexOpp = ["tender" | "rfq", string, string, string, string, string, string, string, string, string];
export interface SearchIndex { generated_at: string; countries: Partial<Record<Code, { site: string; companies: IndexCompany[]; opportunities: IndexOpp[] }>> }

export function isLive(d: CountryData | undefined): d is LiveCountry { return !!d && d.status === "live"; }
export function liveList(s: Snapshot): Array<[Code, LiveCountry]> { return (Object.entries(s.countries) as Array<[Code, CountryData]>).filter((e): e is [Code, LiveCountry] => isLive(e[1])); }

/* today's date (YYYY-MM-DD) in the country's time zone: «open» is re-checked in the browser, so an old snapshot never shows a
   closed notice as open */
const TZ: Record<Code, number> = { SA: 3, QA: 3, KW: 3, BH: 3, AE: 4, OM: 4 };
export function todayIn(c: Code): string { return new Date(Date.now() + TZ[c] * 36e5).toISOString().slice(0, 10); }
export function isOpen(c: Code, closing: string): boolean { return !!closing && closing > todayIn(c); }

export async function loadJSON<T>(url: string): Promise<T> {
  const r = await fetch(url, { cache: "no-cache" });
  if (!r.ok) throw new Error(url + ": " + r.status);
  return (await r.json()) as T;
}
