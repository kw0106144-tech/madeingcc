// The six GCC countries: names, capitals and a short factual overview (no statistics: the figures come from the snapshot, with
// their source). Order of the guided tour: north to south-east along the Gulf coast.
export type Code = "SA" | "AE" | "QA" | "KW" | "BH" | "OM";

export interface CountryMeta {
  code: Code;
  iso3: string;
  short: [string, string];      // label on the map
  official: [string, string];
  inName: [string, string];     // the word after «صنع في» / "Made in"
  capital: [string, string];
  overview: [string, string];
  label: [number, number];      // lon, lat of the map label
  stop: [number, number];       // lon, lat where the guide stands
  view: number;                 // camera distance when the country is selected
}

export const COUNTRIES: CountryMeta[] = [
  {
    code: "KW", iso3: "KWT", short: ["الكويت", "Kuwait"], official: ["دولة الكويت", "State of Kuwait"], inName: ["الكويت", "Kuwait"],
    capital: ["مدينة الكويت", "Kuwait City"],
    overview: ["دولة الكويت في شمال غرب الخليج العربي، وعاصمتها مدينة الكويت. منصة «صنع في الكويت» تعرض دليل المنشآت الصناعية والمناقصات وطلبات الأسعار والمشاريع حسب المحافظات.", "The State of Kuwait lies at the north-west of the Arabian Gulf; its capital is Kuwait City. Made in Kuwait Gate lists industrial establishments, tenders, RFQs and projects by governorate."],
    label: [47.55, 29.4], stop: [47.75, 29.15], view: 5.5,
  },
  {
    code: "SA", iso3: "SAU", short: ["السعودية", "Saudi Arabia"], official: ["المملكة العربية السعودية", "Kingdom of Saudi Arabia"], inName: ["السعودية", "Saudi Arabia"],
    capital: ["الرياض", "Riyadh"],
    overview: ["المملكة العربية السعودية أكبر دول مجلس التعاون مساحةً، وعاصمتها الرياض. منصة «صنع في السعودية» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار والمشاريع حسب المناطق الإدارية.", "The Kingdom of Saudi Arabia is the largest GCC country by area; its capital is Riyadh. Made in Saudi Gate lists factories, products, tenders, RFQs and projects by administrative region."],
    label: [44.2, 23.6], stop: [46.7, 24.6], view: 20,
  },
  {
    code: "BH", iso3: "BHR", short: ["البحرين", "Bahrain"], official: ["مملكة البحرين", "Kingdom of Bahrain"], inName: ["البحرين", "Bahrain"],
    capital: ["المنامة", "Manama"],
    overview: ["مملكة البحرين أرخبيل في الخليج العربي، وعاصمتها المنامة.", "The Kingdom of Bahrain is an archipelago in the Arabian Gulf; its capital is Manama."],
    label: [50.55, 26.45], stop: [50.56, 26.05], view: 3.2,
  },
  {
    code: "QA", iso3: "QAT", short: ["قطر", "Qatar"], official: ["دولة قطر", "State of Qatar"], inName: ["قطر", "Qatar"],
    capital: ["الدوحة", "Doha"],
    overview: ["دولة قطر شبه جزيرة على الساحل الغربي للخليج العربي، وعاصمتها الدوحة. منصة «صنع في قطر» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار حسب البلديات.", "The State of Qatar is a peninsula on the western coast of the Arabian Gulf; its capital is Doha. Made in Qatar Gate lists factories, products, tenders and RFQs by municipality."],
    label: [51.2, 25.45], stop: [51.2, 25.2], view: 4.6,
  },
  {
    code: "AE", iso3: "ARE", short: ["الإمارات", "UAE"], official: ["دولة الإمارات العربية المتحدة", "United Arab Emirates"], inName: ["الإمارات", "the UAE"],
    capital: ["أبوظبي", "Abu Dhabi"],
    overview: ["دولة الإمارات العربية المتحدة اتحاد من سبع إمارات على الخليج العربي وخليج عُمان، وعاصمتها أبوظبي. منصة «صنع في الإمارات» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار والمشاريع حسب الإمارات.", "The United Arab Emirates is a federation of seven emirates on the Arabian Gulf and the Gulf of Oman; its capital is Abu Dhabi. Made in UAE Gate lists factories, products, tenders, RFQs and projects by emirate."],
    label: [54.2, 23.75], stop: [54.75, 24.1], view: 8.5,
  },
  {
    code: "OM", iso3: "OMN", short: ["عُمان", "Oman"], official: ["سلطنة عُمان", "Sultanate of Oman"], inName: ["عُمان", "Oman"],
    capital: ["مسقط", "Muscat"],
    overview: ["سلطنة عُمان في جنوب شرق شبه الجزيرة العربية على بحر العرب وخليج عُمان، وعاصمتها مسقط. منصة «صنع في عُمان» تعرض دليل المصانع والمناقصات والمشاريع حسب المحافظات.", "The Sultanate of Oman lies in the south-east of the Arabian Peninsula on the Arabian Sea and the Gulf of Oman; its capital is Muscat. Made in Oman Gate lists factories, tenders and projects by governorate."],
    label: [56.6, 20.9], stop: [57.2, 22.3], view: 12,
  },
];

export const byCode = (c: Code) => COUNTRIES.find((x) => x.code === c)!;
export const byIso3 = (c: string) => COUNTRIES.find((x) => x.iso3 === c);
export const TOUR: Code[] = ["KW", "SA", "BH", "QA", "AE", "OM"];

// map projection (equirectangular, x scaled by cos of the central latitude): lon/lat → scene x/z (1 unit ≈ 1° of latitude)
export const LON0 = 49.5, LAT0 = 23.5;
const K = Math.cos((LAT0 * Math.PI) / 180);
export function project(lon: number, lat: number): [number, number] { return [(lon - LON0) * K, -(lat - LAT0)]; }
