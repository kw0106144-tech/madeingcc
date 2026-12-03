// Every visible string, in Arabic (default, RTL) and English (LTR). Data texts come with their own two languages from the snapshot.
export type Lang = "ar" | "en";

const DICT = {
  brand: ["منصة صنع في الخليج", "MADE IN GCC"],
  tagline: ["نربط صناعات الخليج ومصنّعيه ومورديه ومشتريه وفرصه", "Connecting GCC Industries, Manufacturers, Suppliers, Buyers and Opportunities"],
  menuMap: ["الخريطة", "Map"],
  menuCountries: ["الدول", "Countries"],
  menuTour: ["ابدأ الجولة الإرشادية", "Start guided tour"],
  menuTourStop: ["إيقاف الجولة", "Stop tour"],
  menuAssistant: ["المساعد الذكي", "AI assistant"],
  view2d: ["خريطة ثنائية الأبعاد", "2D map"],
  view3d: ["خريطة ثلاثية الأبعاد", "3D map"],
  langToggle: ["English", "العربية"],
  langToggleAria: ["التبديل إلى الإنجليزية", "Switch to Arabic"],
  countriesList: ["دول مجلس التعاون الخليجي", "GCC countries"],
  skip: ["تخطَّ إلى قائمة الدول", "Skip to the countries list"],
  loading: ["جارٍ تحميل الخريطة…", "Loading the map…"],
  guideLoading: ["جارٍ تحضير المرشد…", "Preparing the guide…"],
  close: ["إغلاق", "Close"],
  madeIn: ["صنع في {c}", "Made in {c}"],
  tendersSuppliers: ["المناقصات والموردون", "Tenders & Suppliers"],
  ecosystems: ["منظومتا الدولة", "The country's two ecosystems"],
  overview: ["نبذة", "Overview"],
  capital: ["العاصمة", "Capital"],
  factories: ["منشأة ومصنع في الدليل", "companies in the factory directory"],
  products: ["منتج في السوق", "products in the market"],
  openTenders: ["مناقصة مفتوحة", "open tenders"],
  openRfqs: ["طلب عرض سعر مفتوح", "open RFQs"],
  projects: ["مشروع من مصادر منشورة", "projects from published sources"],
  topSectors: ["أبرز القطاعات في الدليل", "Top sectors in the directory"],
  sampleFactories: ["مصانع من الدليل (عينة)", "Factories from the directory (sample)"],
  sampleOpps: ["فرص مفتوحة (عينة)", "Open opportunities (sample)"],
  publicSource: ["بيانات من مصادر عامة – غير مسجّل في المنصة", "Public-source data – not registered on the platform"],
  tender: ["مناقصة", "Tender"],
  rfq: ["طلب عرض سعر", "RFQ"],
  closes: ["آخر موعد", "Closes"],
  closedNow: ["انتهى موعدها", "Closed"],
  published: ["نُشرت", "Published"],
  openOn: ["افتح على {p} ↗", "Open on {p} ↗"],
  visitPlatform: ["زيارة {p} ↗", "Visit {p} ↗"],
  linkFactories: ["دليل المصانع", "Factory directory"],
  linkMarket: ["السوق والمنتجات", "Market & products"],
  linkTenders: ["المناقصات", "Tenders"],
  linkRfqs: ["طلبات عروض الأسعار", "RFQs"],
  linkProjects: ["المشاريع", "Projects"],
  linkRegister: ["سجّل مصنعك", "Register your factory"],
  membersNote: ["الجهة الطارحة والقيمة والوثائق والروابط الرسمية متاحة لأعضاء المنصة الوطنية فقط، كما تعرضها المنصة.", "The issuing body, value, documents and official links are for members of the national platform, as that platform shows them."],
  gccTenders: ["منصة شقيقة: بوابة مناقصات الخليج ↗", "Sister platform: GCC Tenders Gate ↗"],
  gccTendersNote: ["بوابة مناقصات الخليج منصة شقيقة؛ بياناتها غير مربوطة بعد في هذا النموذج الأولي.", "GCC Tenders Gate is a sister platform; its data is not connected in this prototype yet."],
  membersOnly: ["للأعضاء فقط", "Members only"],
  membersCta: ["التفاصيل للأعضاء فقط: اشترك في الباقات أو افتح المنصة الوطنية.", "Details are for members only: see the plans, or open the national platform."],
  menuPlans: ["الباقات", "Plans"],
  plansTitle: ["باقات منصة صنع في الخليج", "Made in GCC plans"],
  plansNote: ["الرسوم سنوية بالدرهم، غير شاملة ضريبة القيمة المضافة (5% تُضاف على الفاتورة). التسجيل والدفع غير مفعّلين في هذا النموذج الأولي.", "Fees are yearly in AED, VAT not included (5% is added on the invoice). Registration and payment are not active in this prototype."],
  plansYear: ["درهم سنوياً", "AED a year"],
  plansProducts: ["المنتجات", "Products"],
  umbrella: ["تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي", "Operating under the umbrella of the Federation of GCC Industries"],
  operator: ["المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي", "Operator: ETENDER GATE PORTAL CO. L.L.C, Dubai, United Arab Emirates"],
  source: ["المصدر: {p} · محدّث {d}", "Source: {p} · updated {d}"],
  comingSoon: ["قريباً", "Coming soon"],
  comingSoonText: ["منصة «صنع في البحرين» قيد الإعداد. لا نعرض أرقاماً قبل إطلاقها.", "The «Made in Bahrain» platform is in preparation. No figures are shown before it launches."],
  noSamplesText: ["عمق البيانات التجريبي لهذه المرحلة للسعودية والإمارات. لهذه الدولة نعرض الأرقام والقطاعات من منصتها الوطنية، والتفاصيل على المنصة نفسها.", "The pilot depth of this phase is Saudi Arabia and the UAE. For this country we show the figures and sectors of its national platform; the details are on the platform itself."],
  noRfqs: ["لا توجد طلبات عروض أسعار مفتوحة اليوم على المنصة.", "No open RFQs on the platform today."],
  asOf: ["بتاريخ {d}", "as of {d}"],
  // chat
  chatTitle: ["المساعد الذكي", "AI assistant"],
  chatIntro: ["أبحث في بيانات المنصات الوطنية المضمّنة في هذا النموذج فقط. جرّب: «مصانع كابلات في السعودية» أو «construction tenders in Qatar».", "I search only the national platforms' data included in this prototype. Try «مصانع كابلات في السعودية» or «construction tenders in Qatar»."],
  chatPlaceholder: ["اكتب سؤالك…", "Ask a question…"],
  chatSend: ["إرسال", "Send"],
  chatThinking: ["أبحث في البيانات…", "Searching the data…"],
  chatIdentity: ["طوّر هذه المنصة د. محمد حمزة الحسيني، المطوّر التقني العالمي.", "This platform was developed by Dr. Mohamed Hamza ElHouseni, the global technical developer."],
  chatNoLinks: ["لا أفتح الروابط الخارجية التي تُلصق في المحادثة، حفاظاً على الأمان. اكتب سؤالك نصاً وسأبحث في بيانات المنصات.", "For safety I do not open outside links pasted into the chat. Write your question as text and I will search the platforms' data."],
  chatNone: ["لم أجد في البيانات المتاحة لديّ ما يطابق سؤالك. لا أخمّن ولا أضيف من عندي؛ يمكنك البحث مباشرة في المنصات الوطنية:", "I found nothing in the data I have that matches your question. I do not guess or add anything of my own; you can search the national platforms directly:"],
  chatFound: ["عدد النتائج المطابقة{c}: {n}. أعرض أهمها:", "Matching results{c}: {n}. Here are the top ones:"],
  chatFoundIn: [" في {c}", " in {c}"],
  chatMore: ["والمزيد على {p}", "More on {p}"],
  chatCounts: ["حسب {p} ({d}): {f} منشأة في الدليل، {t} مناقصة مفتوحة، {r} طلب عرض سعر مفتوح، {j} مشروعاً.", "According to {p} ({d}): {f} companies in the directory, {t} open tenders, {r} open RFQs, {j} projects."],
  chatBahrain: ["منصة «صنع في البحرين» قريباً، ولا توجد لديّ بيانات عنها بعد.", "«Made in Bahrain» is coming soon; I have no data for it yet."],
  chatGreeting: ["أهلاً بك! اسألني عن المصانع أو المناقصات أو طلبات الأسعار في دول الخليج.", "Welcome! Ask me about factories, tenders or RFQs in the GCC countries."],
  chatCompany: ["منشأة", "Company"],
  chatLoadFail: ["تعذّر تحميل بيانات البحث. حاول مرة أخرى.", "The search data could not be loaded. Please try again."],
  // guide
  guideHello: ["مرحباً بك في منصة صنع في الخليج. اختر دولة من الخريطة، أو ابدأ الجولة الإرشادية.", "Welcome to Made in GCC. Pick a country on the map, or start the guided tour."],
  guideTourEnd: ["انتهت الجولة. اختر أي دولة لتستكشف منظومتيها: صنع فيها، والمناقصات والموردون.", "That ends the tour. Choose any country to explore its two ecosystems: Made in, and Tenders & Suppliers."],
  guideStatsSay: ["هذه {n}. على {p}: {f} منشأة في دليل المصانع، و{t} مناقصة مفتوحة اليوم.", "This is {n}. On {p}: {f} companies in the factory directory and {t} open tenders today."],
  guideBahrainSay: ["هذه مملكة البحرين. منصة صنع في البحرين قريباً.", "This is the Kingdom of Bahrain. Made in Bahrain is coming soon."],
  voiceOn: ["الصوت: مفعّل", "Voice: on"],
  voiceOff: ["الصوت: متوقف", "Voice: off"],
  subtitles: ["ترجمة نصية لكلام المرشد", "Subtitles of the guide"],
  footerData: ["الحدود: Natural Earth (ملكية عامة) · المرشد: Quaternius (CC0) · البيانات: المنصات الوطنية «صنع في»", "Boundaries: Natural Earth (public domain) · Guide: Quaternius (CC0) · Data: the national «Made in» platforms"],
  guideName: ["المرشد", "The guide"],
  prototype: ["نموذج أولي", "Prototype"],
  fallback2d: ["يعرض المتصفح الخريطة ثنائية الأبعاد (WebGL غير متاح أو جهاز محدود الموارد).", "Showing the 2D map (WebGL unavailable or a low-end device)."],
  mapAria: ["خريطة دول مجلس التعاون الخليجي", "Map of the GCC countries"],
  selectCountry: ["اختر {c}", "Select {c}"],
  gulf: ["الخليج العربي", "Arabian Gulf"],
  redSea: ["البحر الأحمر", "Red Sea"],
  arabianSea: ["بحر العرب", "Arabian Sea"],
} as const;

export type Key = keyof typeof DICT;
let lang: Lang = "ar";
const listeners: Array<() => void> = [];

export function getLang(): Lang { return lang; }
export function t(k: Key, vars?: Record<string, string | number>): string {
  let s: string = DICT[k][lang === "ar" ? 0 : 1];
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.split("{" + a + "}").join(String(b));
  return s;
}
/* a dictionary text in a given language (the narrator keeps both and speaks the visitor's) */
export function tl(l: Lang, k: Key, vars?: Record<string, string | number>): string {
  let s: string = DICT[k][l === "ar" ? 0 : 1];
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.split("{" + a + "}").join(String(b));
  return s;
}
/* a data text in the current language: the English when there is one, else the Arabic */
export function tx(ar: string | undefined, en: string | undefined): string {
  return lang === "en" ? en || ar || "" : ar || en || "";
}
export function setLang(l: Lang) {
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === "ar" ? "rtl" : "ltr";
  try { localStorage.setItem("mgcc-lang", l); } catch { /* private mode */ }
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n as Key); });
  document.querySelectorAll<HTMLElement>("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria as Key)); });
  document.querySelectorAll<HTMLInputElement>("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh as Key); });
  listeners.forEach((f) => f());
}
export function onLang(f: () => void) { listeners.push(f); }
export function initialLang(): Lang {
  const q = new URLSearchParams(location.search).get("lang");
  if (q === "en" || q === "ar") return q;
  try { const s = localStorage.getItem("mgcc-lang"); if (s === "en" || s === "ar") return s; } catch { /* ignore */ }
  return "ar";
}
export function fmtNum(n: number): string { return n.toLocaleString("en-US"); }
export function fmtDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}
