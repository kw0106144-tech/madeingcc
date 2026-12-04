// The six GCC countries of the room. Names, platforms and sites are those of docs/zayed/system-prompt.md («THE NATIONAL
// PLATFORMS», the owner's list); Bahrain has no national platform yet («قريباً»: no name, link or figure). Coordinates are the
// capitals (for the arcs) and a label point inside each country (where its screen rises).
export type Code = "SA" | "AE" | "QA" | "KW" | "BH" | "OM";
export type Lang = "ar" | "en";
export type L2 = [string, string];

export interface Country {
  code: Code;
  iso3: string;
  name: L2;
  official: L2;
  platform: L2 | null;       // null: no platform yet (Bahrain)
  site: string | null;       // the platform's address as the system prompt gives it
  url: string | null;
  capital: [number, number]; // lon, lat
  label: [number, number];   // lon, lat of the screen's anchor
  tag?: [number, number];    // lon, lat of the name on the map, when it is not the anchor (Qatar and Bahrain sit too close)
  screenLift: number;        // metres from the table top to the screen's bottom edge
  regionUnit: L2;            // what the platform's regions are (its data/regions.js: the 13 regions, 7 emirates, …)
}

export const COUNTRIES: Country[] = [
  {
    code: "SA", iso3: "SAU", name: ["السعودية", "Saudi Arabia"], official: ["المملكة العربية السعودية", "Kingdom of Saudi Arabia"],
    platform: ["منصة صنع في السعودية", "Made in Saudi Gate"], site: "madeinsaudigate.com", url: "https://madeinsaudigate.com/",
    capital: [46.68, 24.71], label: [44.6, 23.9], screenLift: 0.3, regionUnit: ["منطقة إدارية", "administrative regions"],
  },
  {
    code: "AE", iso3: "ARE", name: ["الإمارات", "UAE"], official: ["دولة الإمارات العربية المتحدة", "United Arab Emirates"],
    platform: ["منصة صنع في الإمارات", "Made in UAE Gate"], site: "madeinuaegate.ae", url: "https://madeinuaegate.ae/",
    capital: [54.37, 24.45], label: [54.3, 23.8], screenLift: 0.3, regionUnit: ["إمارات", "emirates"],
  },
  {
    code: "QA", iso3: "QAT", name: ["قطر", "Qatar"], official: ["دولة قطر", "State of Qatar"],
    platform: ["منصة صنع في قطر", "Made in Qatar Gate"], site: "madeinqatargate.pages.dev", url: "https://madeinqatargate.pages.dev/",
    capital: [51.53, 25.29], label: [51.2, 25.3], tag: [51.25, 24.45], screenLift: 0.3, regionUnit: ["بلديات", "municipalities"],
  },
  {
    code: "KW", iso3: "KWT", name: ["الكويت", "Kuwait"], official: ["دولة الكويت", "State of Kuwait"],
    platform: ["منصة صنع في الكويت", "Made in Kuwait Gate"], site: "www.madeinkuwaitgate.com", url: "https://www.madeinkuwaitgate.com/",
    capital: [47.98, 29.38], label: [47.6, 29.3], screenLift: 0.3, regionUnit: ["محافظات", "governorates"],
  },
  {
    code: "BH", iso3: "BHR", name: ["البحرين", "Bahrain"], official: ["مملكة البحرين", "Kingdom of Bahrain"],
    platform: null, site: null, url: null,
    capital: [50.59, 26.23], label: [50.55, 26.05], tag: [50.15, 26.6], screenLift: 0.26, regionUnit: ["", ""],
  },
  {
    code: "OM", iso3: "OMN", name: ["عُمان", "Oman"], official: ["سلطنة عُمان", "Sultanate of Oman"],
    platform: ["منصة صنع في عُمان", "Made in Oman Gate"], site: "www.madeinomangate.com", url: "https://www.madeinomangate.com/",
    capital: [58.41, 23.59], label: [56.9, 21.2], screenLift: 0.3, regionUnit: ["محافظة", "governorates"],
  },
];

// the tour after the greeting (the system prompt's order of presentation is free; the owner's: Saudi first, Bahrain last)
export const TOUR: Code[] = ["SA", "AE", "QA", "KW", "OM", "BH"];
export const hasPlatform = (c: Code) => c !== "BH";

export const byCode = (c: Code): Country => COUNTRIES.find((x) => x.code === c)!;
export const byIso3 = (s: string): Country | undefined => COUNTRIES.find((x) => x.iso3 === s);
export const L = (v: L2, lang: Lang) => (lang === "ar" ? v[0] : v[1]);

// The sister platform for Gulf tenders (system prompt): the only tenders platform named on the screens.
export const TENDERS_GATE = { name: ["بوابة مناقصات الخليج", "GCC Tenders Gate"] as L2, site: "gcctendersgate.org", url: "https://gcctendersgate.org/" };
