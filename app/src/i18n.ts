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
  close: ["إغلاق", "Close"],
  madeIn: ["صنع في {c}", "Made in {c}"],
  tendersSuppliers: ["المناقصات والموردون", "Tenders & Suppliers"],
  ecosystems: ["أقسام منصة الدولة", "The country platform's sections"],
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
  noSamplesText: ["لا توجد عينة لهذه الدولة في لقطة البيانات؛ التفاصيل على منصتها الوطنية.", "There is no sample for this country in the data snapshot; the details are on its national platform."],
  noRfqs: ["لا توجد طلبات عروض أسعار مفتوحة اليوم على المنصة.", "No open RFQs on the platform today."],
  asOf: ["بتاريخ {d}", "as of {d}"],
  // chat
  chatTitle: ["المساعد الذكي للأعمال", "AI Business Assistant"],
  chatIntro: ["أبحث في بيانات المنصات الوطنية المضمّنة في هذا النموذج فقط. جرّب: «مصانع كابلات في السعودية» أو «construction tenders in Qatar».", "I search only the national platforms' data included in this prototype. Try «مصانع كابلات في السعودية» or «construction tenders in Qatar»."],
  chatPlaceholder: ["اكتب سؤالك…", "Ask a question…"],
  chatSend: ["إرسال", "Send"],
  chatThinking: ["أبحث في البيانات…", "Searching the data…"],
  chatIdentity: ["أنا زايد، المرشد الذكي لمنصة صنع في الخليج. صنعني د. محمد حمزة الحسيني، المطوّر التقني العالمي.", "I am Zayed, the AI guide of Made in GCC. I was made by Dr. Mohamed Hamza ElHouseni, the global technical developer."],
  chatNoLinks: ["لا أفتح الروابط الخارجية التي تُلصق في المحادثة، حفاظاً على الأمان. اكتب سؤالك نصاً وسأبحث في بيانات المنصات.", "For safety I do not open outside links pasted into the chat. Write your question as text and I will search the platforms' data."],
  chatNone: ["لم أجد في البيانات المتاحة لديّ ما يطابق سؤالك. لا أخمّن ولا أضيف من عندي؛ يمكنك البحث مباشرة في المنصات الوطنية:", "I found nothing in the data I have that matches your question. I do not guess or add anything of my own; you can search the national platforms directly:"],
  chatFound: ["عدد النتائج المطابقة{c}: {n}. أعرض أهمها:", "Matching results{c}: {n}. Here are the top ones:"],
  chatFoundIn: [" في {c}", " in {c}"],
  chatMore: ["والمزيد على {p}", "More on {p}"],
  chatCounts: ["حسب {p} ({d}): {f} منشأة في الدليل، {t} مناقصة مفتوحة، {r} طلب عرض سعر مفتوح، {j} مشروعاً.", "According to {p} ({d}): {f} companies in the directory, {t} open tenders, {r} open RFQs, {j} projects."],
  chatBahrain: ["منصة «صنع في البحرين» قريباً، ولا توجد لديّ بيانات عنها بعد.", "«Made in Bahrain» is coming soon; I have no data for it yet."],
  chatGreeting: ["أهلاً بك! أنا زايد. اسألني عن المصانع أو المناقصات أو طلبات الأسعار في دول الخليج.", "Welcome! I am Zayed. Ask me about factories, tenders or RFQs in the GCC countries."],
  chatCompany: ["منشأة", "Company"],
  chatLoadFail: ["تعذّر تحميل بيانات البحث. حاول مرة أخرى.", "The search data could not be loaded. Please try again."],
  // guide
  guideHello: ["مرحباً بك، أنا زايد، مرشدك في منصة صنع في الخليج. اختر دولة من الخريطة، أو ابدأ الجولة الإرشادية.", "Welcome, I am Zayed, your guide on Made in GCC. Pick a country on the map, or start the guided tour."],
  guideTourEnd: ["انتهت الجولة. اختر أي دولة لتستكشف منصتها: المصانع والمنتجات، والمناقصات وطلبات الأسعار والمشاريع.", "That ends the tour. Choose any country to explore its platform: factories and products, and tenders, RFQs and projects."],
  guideStatsSay: ["هذه {n}. على {p}: {f} منشأة في دليل المصانع، و{t} مناقصة مفتوحة اليوم.", "This is {n}. On {p}: {f} companies in the factory directory and {t} open tenders today."],
  guideBahrainSay: ["هذه مملكة البحرين. منصة صنع في البحرين قريباً.", "This is the Kingdom of Bahrain. Made in Bahrain is coming soon."],
  voiceOn: ["الصوت: مفعّل", "Voice: on"],
  voiceOff: ["الصوت: متوقف", "Voice: off"],
  subtitles: ["ترجمة نصية لكلام زايد", "Subtitles of Zayed"],
  footerData: ["الحدود: Natural Earth · التضاريس: NOAA ETOPO1 · أضواء المدن: NASA Black Marble (ملكية عامة) · زايد: صورة الأفاتار الخاصة بالمنصة على Anam، ومكالمته المباشرة من Anam · البيانات: المنصات الوطنية «صنع في»", "Boundaries: Natural Earth · Relief: NOAA ETOPO1 · City lights: NASA Black Marble (public domain) · Zayed: the platform's own Anam avatar; his live call runs on Anam · Data: the national «Made in» platforms"],
  guideName: ["زايد", "Zayed"],
  prototype: ["نموذج أولي", "Prototype"],
  fallback2d: ["يعرض المتصفح الخريطة ثنائية الأبعاد (WebGL غير متاح أو جهاز محدود الموارد).", "Showing the 2D map (WebGL unavailable or a low-end device)."],
  mapAria: ["خريطة دول مجلس التعاون الخليجي", "Map of the GCC countries"],
  selectCountry: ["اختر {c}", "Select {c}"],
  gulf: ["الخليج العربي", "Arabian Gulf"],
  redSea: ["البحر الأحمر", "Red Sea"],
  arabianSea: ["بحر العرب", "Arabian Sea"],
  // layout (redesign 2026-12-03)
  navRoom: ["قاعة العرض", "The room"],
  navAbout: ["من نحن", "About Us"],
  navCountries: ["الدول", "Countries"],
  navIndustries: ["القطاعات", "Industries"],
  navProducts: ["المنتجات", "Products"],
  navTenders: ["المناقصات والمشاريع", "Tenders & Projects"],
  navSuppliers: ["الموردون", "Suppliers"],
  navAssistant: ["المساعد الذكي للأعمال", "AI Business Assistant"],
  navInvest: ["فرص الاستثمار", "Investment Opportunities"],
  menuOpen: ["القائمة", "Menu"],
  journeyTitle: ["رحلة الأعمال الخليجية الذكية", "The AI GCC Business Journey"],
  journeySub: ["مجلس التعاون مظلة إقليمية تربط ست منصات «صنع في» وطنية. اختر دولة ليأخذك زايد إليها.", "The GCC is the regional umbrella linking six national «Made in» platforms. Pick a country and Zayed takes you there."],
  holoTitle: ["لقطة بيانات المنصات الوطنية", "National platforms snapshot"],
  holoFactories: ["منشأة في أدلة المنصات الخمس", "companies in the five platforms' directories"],
  holoZones: ["منطقة صناعية وحرة", "industrial & free zones"],
  holoBars: ["المنشآت في الدليل حسب الدولة", "Companies in the directory, by country"],
  holoSrc: ["المصدر: المنصات الوطنية «صنع في» · لقطة {d}", "Source: the national «Made in» platforms · snapshot {d}"],
  holoCountry: ["{c} · من {p}", "{c} · from {p}"],
  c1T: ["6 دول خليجية", "6 GCC Countries"],
  c1P: ["{n} منصات وطنية تعمل اليوم، والبحرين قريباً.", "{n} national platforms live today; Bahrain coming soon."],
  c2T: ["المنصات الوطنية للتصنيع", "National Manufacturing Platforms"],
  c2P: ["منصات «صنع في» الوطنية، ومنصة شقيقة للمناقصات.", "The national «Made in» platforms, and a sister platform for tenders."],
  c3T: ["المناقصات والمشاريع الخليجية", "GCC Tenders & Projects"],
  c3P: ["فرص مفتوحة اليوم على المنصات الوطنية. التفاصيل للأعضاء فقط.", "Open today on the national platforms. Details are for members only."],
  c4T: ["المصانع والموردون", "Factories & Suppliers"],
  c5T: ["المنتجات وفرص التصدير", "Products & Export Opportunities"],
  c5Products: ["منتج في أسواق المنصات", "products in the platforms' markets"],
  exportSoon: ["فرص التصدير: قريباً", "Export opportunities: coming soon"],
  c6T: ["فرص الاستثمار", "Investment Opportunities"],
  c6P: ["المناطق الصناعية والحرة كما تعرضها المنصات الوطنية، مع مصدر كل منطقة.", "Industrial and free zones as the national platforms list them, each with its source."],
  cardMore: ["التفاصيل ↓", "Details ↓"],
  cardMap: ["على الخريطة", "On the map"],
  aboutP1: ["منصة صنع في الخليج هي بوابة إقليمية متكاملة تهدف إلى تعزيز التكامل الصناعي والتجاري بين دول مجلس التعاون الخليجي، وفتح آفاق أوسع أمام المصانع والشركات والموردين للوصول إلى الأسواق والفرص التجارية والاستثمارية داخل المنطقة وخارجها.", "Made in GCC is an integrated regional gateway that aims to strengthen industrial and commercial integration among the Gulf Cooperation Council countries, and to open wider horizons for factories, companies and suppliers to reach markets and trade and investment opportunities inside the region and beyond."],
  aboutP2: ["تعمل المنصة تحت مظلة اتحاد الصناعات بدول مجلس التعاون الخليجي (Federation of GCC Industries – FGCCI)، لتكون إطاراً إقليمياً يجمع المنظومات والمنصات الوطنية للدول الخليجية الست: دولة الإمارات العربية المتحدة، والمملكة العربية السعودية، ودولة قطر، وسلطنة عُمان، ودولة الكويت، ومملكة البحرين.", "The platform operates under the umbrella of the Federation of GCC Industries (FGCCI), as a regional framework that brings together the national systems and platforms of the six Gulf countries: the United Arab Emirates, the Kingdom of Saudi Arabia, the State of Qatar, the Sultanate of Oman, the State of Kuwait and the Kingdom of Bahrain."],
  aboutP3: ["وتقوم فكرة المنصة على بناء منظومة مترابطة تتيح لكل دولة منصتها الوطنية المتخصصة، مع وجود بوابة خليجية تجمع هذه المنظومات ضمن رؤية إقليمية واحدة، بما يسهم في إبراز القدرات الصناعية الخليجية، وتعزيز حضور المنتجات الوطنية، وتسهيل الوصول إلى الموردين والمصنعين، والتعريف بالفرص والمشروعات واحتياجات الأسواق.", "The idea of the platform is a connected system that gives each country its own specialised national platform, with one Gulf gateway bringing these systems together in a single regional vision. This helps showcase Gulf industrial capabilities, strengthen the presence of national products, make suppliers and manufacturers easier to reach, and introduce opportunities, projects and market needs."],
  aboutMore: ["اقرأ «من نحن» كاملة", "Read the full About Us"],
  countriesP: ["اختر دولة لتنتقل إليها على الخريطة، أو افتح منصتها الوطنية.", "Pick a country to fly to it on the map, or open its national platform."],
  industriesP: ["القطاعات كما تسمّيها كل منصة وطنية، مع عدد المنشآت في كل قطاع.", "Sectors as each national platform names them, with the number of companies in each."],
  productsP: ["عدد المنتجات في سوق كل منصة وطنية.", "The number of products in each national platform's market."],
  productsNone: ["لا توجد منتجات في سوق المنصة ضمن هذه اللقطة.", "No market products in this snapshot."],
  tendersP: ["المناقصات وطلبات الأسعار المفتوحة اليوم، والمشاريع من مصادر منشورة. الجهة الطارحة والقيمة والوثائق للأعضاء فقط.", "Tenders and RFQs open today, and projects from published sources. The issuing body, value and documents are for members only."],
  suppliersP: ["عينة من أدلة المصانع الوطنية؛ كل منشأة بصفحتها على منصتها.", "A sample of the national factory directories; each company with its page on its platform."],
  investP: ["المناطق كما تعرضها المنصات الوطنية. لا نعرض أرقام استثمار أو مساحات لا تنشرها المنصات.", "The zones as the national platforms list them. No investment or area figures are shown that the platforms do not publish."],
  assistantP: ["اسأل المساعد عن المصانع والمناقصات وطلبات الأسعار؛ يبحث في بيانات المنصات الوطنية المضمّنة فقط ولا يخمّن.", "Ask about factories, tenders and RFQs; it searches only the national platforms' data included here, and never guesses."],
  openAssistant: ["افتح المساعد", "Open the assistant"],
  comboMade: ["المنصة الوطنية للتصنيع", "National manufacturing platform"],
  zonesTitle: ["المناطق الصناعية والحرة", "Industrial & free zones"],
  zonesN: ["{n} منطقة", "{n} zones"],
  zoneApprox: ["موقع تقريبي", "approximate location"],
  zoneSource: ["المصدر ↗", "Source ↗"],
  zonesPins: ["تظهر نقاطاً على الخريطة.", "Shown as pins on the map."],
  sister: ["منصة شقيقة", "Sister platform"],
  zt_modon: ["مدينة صناعية (مدن)", "Industrial city (MODON)"],
  zt_royal_commission: ["مدينة الهيئة الملكية", "Royal Commission city"],
  zt_sez: ["منطقة اقتصادية خاصة", "Special economic zone"],
  zt_bonded_logistics: ["منطقة إيداع ولوجستيات", "Bonded logistics zone"],
  zt_industrial_city: ["مدينة صناعية", "Industrial city"],
  zt_industrial_area: ["منطقة صناعية", "Industrial area"],
  zt_port_zone: ["منطقة مينائية", "Port zone"],
  zt_tech_park: ["مجمع تقني", "Technology park"],
  zt_free_zone: ["منطقة حرة", "Free zone"],
  zt_other: ["أخرى", "Other"],
  toMap: ["إلى الخريطة ↑", "Back to the map ↑"],
  // live Zayed (Anam)
  zayedLive: ["كلّم زايد مباشرة", "Talk to Zayed live"],
  zayedSoon: ["زايد المباشر قريباً", "Live Zayed coming soon"],
  zTitle: ["زايد · مكالمة مباشرة", "Zayed · live call"],
  zRole: ["مرشدك في منصة صنع في الخليج", "Your guide on Made in GCC"],
  zAlt: ["زايد، مرشد منصة صنع في الخليج، بالكندورة البيضاء والغترة والعقال", "Zayed, the guide of Made in GCC, in a white kandura, ghutra and agal"],
  zIdle: ["جاهز للاتصال", "Ready to call"],
  zConnecting: ["جارٍ الاتصال بزايد…", "Connecting to Zayed…"],
  zLiveNow: ["متصل الآن", "Live now"],
  zEnded: ["انتهت المكالمة", "Call ended"],
  zError: ["تعذّر الاتصال بزايد. حاول مرة أخرى.", "Could not reach Zayed. Please try again."],
  zBusy: ["طلبات كثيرة من هذا الجهاز؛ حاول بعد دقائق.", "Too many calls from this device; try again in a few minutes."],
  zStart: ["ابدأ المكالمة", "Start the call"],
  zEnd: ["إنهاء المكالمة", "End call"],
  zMute: ["كتم الميكروفون", "Mute"],
  zUnmute: ["تشغيل الميكروفون", "Unmute"],
  zOpenChat: ["اكتب للمساعد الذكي", "Write to the AI assistant"],
  zSoonText: ["المكالمة المباشرة مع زايد قريباً. حتى ذلك الحين، اكتب سؤالك للمساعد الذكي للأعمال: يبحث في بيانات المنصات الوطنية.", "The live call with Zayed is coming soon. Until then, write your question to the AI Business Assistant: it searches the national platforms' data."],
  zNote: ["زايد شخصية رقمية بالذكاء الاصطناعي (Anam). تحتاج المكالمة إذن الميكروفون.", "Zayed is an AI digital persona (Anam). The call needs your microphone."],
  zMicDenied: ["لم يُسمح بالميكروفون، فلن يسمعك زايد. اسمح به من إعدادات المتصفح ثم أعد المكالمة.", "The microphone is blocked, so Zayed cannot hear you. Allow it in the browser settings and call again."],
  zYou: ["أنت", "You"],
  // his welcome (the clip media/zayed/zayed-cut-home.mp4 says the Arabic in his own voice; the English is its subtitle)
  zHear: ["اسمع زايد", "Hear Zayed"],
  zHearStop: ["إيقاف الترحيب", "Stop the welcome"],
  zHearTitle: ["زايد يرحّب بك بصوته", "Zayed welcomes you in his own voice (in Arabic, with English subtitles)"],
  zW1: ["مرحبا الساع، وحياكم الله في منصة صنع في الخليج.", "Hello and welcome to Made in GCC."],
  zW2: ["أنا زايد، سفيركم ومرشدكم الرقمي في منظومة صنع في الخليج.", "I am Zayed, your ambassador and digital guide in the Made in GCC ecosystem."],
  zW3a: ["يسعدني أن أصحبكم في جولة نتعرف فيها على منصاتنا الوطنية في دول مجلس التعاون الخليجي،", "I am glad to take you on a tour of our national platforms in the GCC countries,"],
  zW3b: ["ونستكشف معاً كيف يمكن للمصانع والشركات والموردين والمستثمرين الاستفادة من خدماتها وفرصها.", "and to explore together how factories, companies, suppliers and investors can benefit from their services and opportunities."],
  zW4: ["خلونا نبدأ رحلتنا ونتعرف على منظومة تجمع الأسواق الخليجية وتفتح آفاقاً جديدة للأعمال والتجارة والاستثمار.", "Let us begin our journey and discover an ecosystem that brings the Gulf markets together and opens new horizons for business, trade and investment."],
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
