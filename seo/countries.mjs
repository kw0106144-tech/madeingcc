// The six GCC countries as the SEO pages present them. Names, sites, assistants and fees are word for word those of
// docs/zayed/system-prompt.md «THE NATIONAL PLATFORMS» (the owner's list, which wins over every other document); the overview
// lines are those of app/src/countries.ts. Bahrain has no national platform yet: no name, link, figure or fee.
// The figures are NOT here: they come from app/public/data/snapshot.json at build time, with its source and date.

export const COUNTRIES = [
  {
    code: "AE", slug: "uae", flag: "ae", neighbours: ["SA", "OM", "QA"],
    name: ["الإمارات", "UAE"], inName: ["في الإمارات", "in the UAE"], official: ["دولة الإمارات العربية المتحدة", "United Arab Emirates"],
    adj: ["الإماراتية", "Emirati"],
    platform: ["منصة صنع في الإمارات", "Made in UAE Gate"], site: "madeinuaegate.ae", url: "https://madeinuaegate.ae/",
    assistants: ["شيخة (التعريف والتسجيل) وسلطان (مستشار الأعمال لأعضاء الشريك الأساسي والشريك الاستراتيجي)", "Sheikha (introduction and registration) and Sultan (the business advisor of the Core Partner and Strategic Partner members)"],
    fees: { values: ["4,000", "10,000", "25,000", "50,000", "100,000"], cur: ["درهم إماراتي", "AED"], vat: ["غير شاملة ضريبة القيمة المضافة", "VAT not included"] },
    regionUnit: ["إمارات", "emirates"],
    overview: ["دولة الإمارات العربية المتحدة اتحاد من سبع إمارات على الخليج العربي وخليج عُمان، وعاصمتها أبوظبي. منصة «صنع في الإمارات» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار والمشاريع حسب الإمارات.", "The United Arab Emirates is a federation of seven emirates on the Arabian Gulf and the Gulf of Oman; its capital is Abu Dhabi. Made in UAE Gate lists factories, products, tenders, RFQs and projects by emirate."],
    title: ["دليل المصانع والموردين في الإمارات | منصة صنع في الإمارات", "UAE Manufacturers & Suppliers Directory | Made in UAE Gate"],
    h1: ["دليل المصانع والموردين في الإمارات: منصة صنع في الإمارات", "UAE manufacturers and suppliers directory: Made in UAE Gate"],
    kw: {
      dir: ["مصانع الإمارات والشركات الصناعية في الإمارات", "UAE factories and industrial companies"],
      sup: ["الموردون في الإمارات وفرص التوريد", "UAE suppliers and procurement opportunities"],
      exp: ["فرص التصدير من الإمارات", "UAE export opportunities"],
      reg: ["تسجيل المصانع في الإمارات", "Register a factory in the UAE"],
      biz: ["منصة الأعمال الإماراتية", "a UAE business platform"],
    },
  },
  {
    code: "SA", slug: "saudi-arabia", flag: "sa", neighbours: ["KW", "QA", "AE", "OM", "BH"],
    name: ["السعودية", "Saudi Arabia"], inName: ["في السعودية", "in Saudi Arabia"], official: ["المملكة العربية السعودية", "Kingdom of Saudi Arabia"],
    adj: ["السعودية", "Saudi"],
    platform: ["منصة صنع في السعودية", "Made in Saudi Gate"], site: "madeinsaudigate.com", url: "https://madeinsaudigate.com/",
    assistants: ["فاطمة وفيصل", "Fatima and Faisal"],
    fees: { values: ["4,000", "10,000", "25,000", "50,000", "100,000"], cur: ["ريال سعودي", "SAR"], vat: ["غير شاملة ضريبة القيمة المضافة", "VAT not included"] },
    regionUnit: ["منطقة إدارية", "administrative regions"],
    overview: ["المملكة العربية السعودية أكبر دول مجلس التعاون مساحةً، وعاصمتها الرياض. منصة «صنع في السعودية» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار والمشاريع حسب المناطق الإدارية.", "The Kingdom of Saudi Arabia is the largest GCC country by area; its capital is Riyadh. Made in Saudi Gate lists factories, products, tenders, RFQs and projects by administrative region."],
    // the brief: never confuse Made in Saudi Gate with an official Saudi government initiative or certification programme
    disclaimer: ["منصة صنع في السعودية (Made in Saudi Gate) منصة أعمال رقمية خاصة. هي ليست جهة حكومية ولا برنامجاً حكومياً، ولا تمنح علامة أو شهادة منشأ أو اعتماداً رسمياً، ولا تتبع أي مبادرة حكومية.", "Made in Saudi Gate is a private digital business platform. It is not a government body or a government programme, it grants no official mark, certificate of origin or accreditation, and it is not part of any government initiative."],
    title: ["دليل المصانع السعودية والموردين | منصة صنع في السعودية", "Saudi Factories & Suppliers Directory | Made in Saudi Gate"],
    h1: ["دليل المصانع السعودية والموردين في المملكة: منصة صنع في السعودية", "Saudi factories and suppliers directory: Made in Saudi Gate"],
    kw: {
      dir: ["المصانع في السعودية والشركات الصناعية السعودية", "Saudi manufacturers and industrial companies"],
      sup: ["الموردون في السعودية وفرص التوريد", "Saudi suppliers and procurement opportunities"],
      exp: ["فرص التصدير السعودية", "Saudi export opportunities"],
      reg: ["تسجيل المصانع في السعودية", "Register a factory in Saudi Arabia"],
      biz: ["منصة الأعمال السعودية", "a Saudi business platform"],
    },
  },
  {
    code: "QA", slug: "qatar", flag: "qa", neighbours: ["SA", "BH", "AE"],
    name: ["قطر", "Qatar"], inName: ["في قطر", "in Qatar"], official: ["دولة قطر", "State of Qatar"],
    adj: ["القطرية", "Qatari"],
    platform: ["منصة صنع في قطر", "Made in Qatar Gate"], site: "madeinqatargate.pages.dev", url: "https://madeinqatargate.pages.dev/",
    siteNote: ["المنصة اليوم على madeinqatargate.pages.dev، ونطاقها الخاص madeinqatar.qa قيد النقل.", "The platform is today at madeinqatargate.pages.dev; its own domain madeinqatar.qa is being moved."],
    assistants: ["مريم وجاسم", "Maryam and Jassim"],
    fees: { values: ["4,000", "10,000", "25,000", "50,000", "100,000"], cur: ["ريال قطري", "QAR"], vat: null },
    regionUnit: ["بلديات", "municipalities"],
    overview: ["دولة قطر شبه جزيرة على الساحل الغربي للخليج العربي، وعاصمتها الدوحة. منصة «صنع في قطر» تعرض دليل المصانع والمنتجات والمناقصات وطلبات الأسعار حسب البلديات.", "The State of Qatar is a peninsula on the western coast of the Arabian Gulf; its capital is Doha. Made in Qatar Gate lists factories, products, tenders and RFQs by municipality."],
    title: ["دليل المصانع والموردين في قطر | منصة صنع في قطر", "Qatar Manufacturers & Suppliers Directory | Made in Qatar Gate"],
    h1: ["دليل المصانع والموردين في قطر: منصة صنع في قطر", "Qatar manufacturers and suppliers directory: Made in Qatar Gate"],
    kw: {
      dir: ["الشركات الصناعية القطرية", "Qatar industrial companies"],
      sup: ["الموردون في قطر وفرص التوريد", "Qatar suppliers and procurement opportunities"],
      exp: ["فرص التصدير من قطر", "Export opportunities from Qatar"],
      reg: ["تسجيل الشركات في قطر على المنصة", "Qatar business registration on the platform"],
      biz: ["منصة الأعمال القطرية", "a Qatar business platform"],
    },
  },
  {
    code: "OM", slug: "oman", flag: "om", neighbours: ["AE", "SA"],
    name: ["عُمان", "Oman"], inName: ["في سلطنة عُمان", "in Oman"], official: ["سلطنة عُمان", "Sultanate of Oman"],
    adj: ["العمانية", "Omani"],
    platform: ["منصة صنع في عُمان", "Made in Oman Gate"], site: "www.madeinomangate.com", url: "https://www.madeinomangate.com/",
    assistants: ["ريم وسالم", "Reem and Salem"],
    fees: { values: ["400", "1,000", "2,500", "5,000", "10,000"], cur: ["ريال عماني", "OMR"], vat: null },
    regionUnit: ["محافظة", "governorates"],
    overview: ["سلطنة عُمان في جنوب شرق شبه الجزيرة العربية على بحر العرب وخليج عُمان، وعاصمتها مسقط. منصة «صنع في عُمان» تعرض دليل المصانع والمناقصات والمشاريع حسب المحافظات.", "The Sultanate of Oman lies in the south-east of the Arabian Peninsula on the Arabian Sea and the Gulf of Oman; its capital is Muscat. Made in Oman Gate lists factories, tenders and projects by governorate."],
    title: ["دليل المصانع والموردين في سلطنة عُمان | منصة صنع في عُمان", "Oman Manufacturers & Suppliers Directory | Made in Oman Gate"],
    h1: ["دليل المصانع والموردين في سلطنة عُمان: منصة صنع في عُمان", "Oman manufacturers and suppliers directory: Made in Oman Gate"],
    kw: {
      dir: ["الشركات الصناعية العمانية", "Oman industrial companies"],
      sup: ["الموردون في عُمان وفرص التوريد", "Oman suppliers and procurement opportunities"],
      exp: ["فرص التصدير من عُمان", "Oman export opportunities"],
      reg: ["تسجيل المصانع في عُمان", "Register a factory in Oman"],
      biz: ["منصة الأعمال العمانية", "an Oman business platform"],
    },
  },
  {
    code: "KW", slug: "kuwait", flag: "kw", neighbours: ["SA"],
    name: ["الكويت", "Kuwait"], inName: ["في الكويت", "in Kuwait"], official: ["دولة الكويت", "State of Kuwait"],
    adj: ["الكويتية", "Kuwaiti"],
    platform: ["منصة صنع في الكويت", "Made in Kuwait Gate"], site: "www.madeinkuwaitgate.com", url: "https://www.madeinkuwaitgate.com/",
    assistants: ["دانة ومبارك", "Dana and Mubarak"],
    fees: { values: ["400", "1,000", "2,500", "5,000", "10,000"], cur: ["دينار كويتي", "KWD"], vat: null },
    regionUnit: ["محافظات", "governorates"],
    overview: ["دولة الكويت في شمال غرب الخليج العربي، وعاصمتها مدينة الكويت. منصة «صنع في الكويت» تعرض دليل المنشآت الصناعية والمناقصات وطلبات الأسعار والمشاريع حسب المحافظات.", "The State of Kuwait lies at the north-west of the Arabian Gulf; its capital is Kuwait City. Made in Kuwait Gate lists industrial establishments, tenders, RFQs and projects by governorate."],
    title: ["دليل الموردين والمصانع الكويتية | منصة صنع في الكويت", "Kuwait Suppliers & Manufacturers Directory | Made in Kuwait Gate"],
    h1: ["دليل الموردين والمصانع الكويتية: منصة صنع في الكويت", "Kuwait suppliers and manufacturers directory: Made in Kuwait Gate"],
    kw: {
      dir: ["المصانع الكويتية والشركات الصناعية الكويتية", "Kuwait manufacturers and industrial companies"],
      sup: ["المناقصات والموردون في الكويت وفرص المشتريات", "Kuwait tenders, suppliers and procurement opportunities"],
      exp: ["التصدير من الكويت", "Exporting from Kuwait"],
      reg: ["تسجيل الموردين في الكويت", "Supplier registration in Kuwait"],
      biz: ["منصة الأعمال الكويتية", "a Kuwait business platform"],
    },
  },
  {
    code: "BH", slug: "bahrain", flag: "bh", neighbours: ["SA", "QA"], soon: true,
    name: ["البحرين", "Bahrain"], inName: ["في البحرين", "in Bahrain"], official: ["مملكة البحرين", "Kingdom of Bahrain"],
    adj: ["البحرينية", "Bahraini"],
    platform: null, site: null, url: null,
    overview: ["مملكة البحرين أرخبيل في الخليج العربي، وعاصمتها المنامة.", "The Kingdom of Bahrain is an archipelago in the Arabian Gulf; its capital is Manama."],
    title: ["البحرين: المنصة الوطنية قريباً | صنع في الخليج", "Bahrain: National Platform Coming Soon | Made in GCC"],
    h1: ["مملكة البحرين: المنصة الوطنية قريباً", "Kingdom of Bahrain: national platform coming soon"],
  },
];

export const byCode = (c) => COUNTRIES.find((x) => x.code === c);
export const LIVE = COUNTRIES.filter((c) => !c.soon);

// the zone types of the platforms' researched lists (data/zones.js of each platform)
export const ZONE_TYPES = {
  modon: ["مدن صناعية", "industrial cities"],
  industrial_city: ["مدن صناعية", "industrial cities"],
  industrial_area: ["مناطق صناعية", "industrial areas"],
  royal_commission: ["مدن الهيئة الملكية", "Royal Commission cities"],
  sez: ["مناطق اقتصادية خاصة", "special economic zones"],
  free_zone: ["مناطق حرة", "free zones"],
  port_zone: ["مناطق موانئ", "port zones"],
  tech_park: ["مجمعات تقنية", "technology parks"],
  bonded_logistics: ["مناطق لوجستية", "logistics zones"],
  other: ["مناطق أخرى", "other zones"],
};

// the sister platform for Gulf tenders (system prompt)
export const TENDERS_GATE = { name: ["بوابة مناقصات الخليج", "GCC Tenders Gate"], site: "gcctendersgate.org", url: "https://gcctendersgate.org/" };

// the five packages of each national platform (the coordinator's facts of 2026-12-04, the same as app/config/plans.json)
export const PACKAGES = [
  { ar: "تسجيل بيانات الشركة فقط", en: "Company data only", prod: ["بدون منتجات: ملف الشركة في الدليل", "no products: the company's profile in the directory"] },
  { ar: "الباقة الأساسية", en: "Basic", prod: ["حتى 20 منتجاً", "up to 20 products"] },
  { ar: "الباقة المميزة", en: "Premium", prod: ["حتى 80 منتجاً", "up to 80 products"] },
  { ar: "باقة الشريك الأساسي", en: "Core Partner", prod: ["حتى 200 منتج", "up to 200 products"] },
  { ar: "باقة الشريك الاستراتيجي", en: "Strategic Partner", prod: ["منتجات بلا حد", "unlimited products"] },
];

// the owner's identity lines, word for word as the site already shows them (app/src/i18n.ts umbrella / operator)
export const IDENTITY = {
  umbrella: ["تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي", "Operating under the umbrella of the Federation of GCC Industries"],
  operator: ["المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي", "Operator: ETENDER GATE PORTAL CO. L.L.C, Dubai, United Arab Emirates"],
  // the operator's contact details, word for word from uaebusinessgate.ae (the owner, 2026-12-04: «بيانات التواصل والملكية»)
  address: ["مكتب رقم 103، الطابق الأول، طريق أم هرير، مبنى المخاوي، عود ميثاء، مقابل نادي النصر، دبي، الإمارات العربية المتحدة · ص.ب 80744 دبي", "Office 103, First Floor, Umm Hurair Road, Al Makhawi Building, Oud Metha, opposite Al Nasr Club, Dubai, United Arab Emirates · P.O. Box 80744 Dubai"],
  email: "info@uaebusinessgate.ae",
  phones: ["+971 4 398 4283", "+971 56 985 5558"],
  // the owner's positioning (2026-12-04), in Modern Standard Arabic on the pages
  positioning: ["منصة صنع في الخليج هي المنصة الرقمية المتطورة الوحيدة التي تربط أسواق دول مجلس التعاون الخليجي في سوق واحدة: من المصنع إلى المنفذ والمورد مباشرة، دون قيود.", "Made in GCC is the only advanced digital platform that links the GCC markets into one market — from the factory to the outlet and the supplier, directly, without restrictions."],
};
