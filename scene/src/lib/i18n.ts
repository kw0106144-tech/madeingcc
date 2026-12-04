// Every visible string of the room, Arabic first and its English twin.
import type { L2, Lang } from "./countries";

export const SITE = "https://www.madeingcc.org/";

export const S = {
  brand: ["صنع في الخليج", "Made in GCC"],
  brandSub: ["قاعة العرض", "Presentation room"],
  navAbout: ["من نحن", "About Us"],
  navCountries: ["الدول", "Countries"],
  navIndustries: ["القطاعات", "Industries"],
  navTenders: ["المناقصات والمشاريع", "Tenders & Projects"],
  navSuppliers: ["الموردون", "Suppliers"],
  navHome: ["الموقع", "Website"],
  langSwitch: ["English", "العربية"],
  langSwitchAria: ["Switch to English", "التبديل إلى العربية"],

  enterKicker: ["منظومة صنع في الخليج", "The Made in GCC ecosystem"],
  enterTitle: ["قاعة العرض التنفيذية", "The Executive Presentation Room"],
  enterSub: ["زايد يستقبلكم عند طاولة الخليج: ست دول، ومنصاتها الوطنية، وفرصها.", "Zayed welcomes you at the GCC table: six countries, their national platforms and their opportunities."],
  enterBtn: ["ادخل القاعة", "Enter the room"],
  enterNote: ["يتحدث زايد بالعربية بصوته، مع ترجمة مكتوبة.", "Zayed speaks Arabic in his own voice, with English captions."],
  loading: ["تجهيز القاعة…", "Preparing the room…"],
  noWebgl: ["هذا المتصفح لا يعرض المشهد ثلاثي الأبعاد. تفضلوا بزيارة الموقع.", "This browser cannot show the 3D room. Please visit the website."],

  hintPick: ["اختر دولة على الطاولة", "Select a country on the table"],
  mute: ["كتم الصوت", "Mute"],
  unmute: ["تشغيل الصوت", "Unmute"],
  replay: ["أعد الترحيب", "Replay the welcome"],
  skip: ["تخطَّ", "Skip"],
  closeScreen: ["إغلاق الشاشة", "Close the screen"],
  countriesAria: ["الدول الست على الطاولة", "The six countries on the table"],

  // the screens
  nationalPlatform: ["المنصة الوطنية", "National platform"],
  visit: ["زيارة المنصة", "Visit the platform"],
  register: ["سجّل شركتك", "Register your company"],
  factories: ["المصانع والمنشآت الصناعية", "Factories & manufacturers"],
  factoriesUnit: ["مصنعاً في الدليل", "factories in the directory"],
  products: ["المنتجات", "Products"],
  productsUnit: ["منتجاً", "products"],
  sectors: ["القطاعات الصناعية", "Industrial sectors"],
  sectorsNote: ["الأكثر حضوراً في الدليل (عدد المصانع)", "Most present in the directory (factories)"],
  tenders: ["المناقصات والمشتريات", "Tenders & procurement"],
  openTenders: ["مناقصة مفتوحة", "open tenders"],
  openRfqs: ["طلب سعر مفتوح", "open RFQs"],
  membersOnly: ["التفاصيل للأعضاء فقط", "Details for members only"],
  suppliers: ["الموردون والمشترون", "Suppliers & buyers"],
  suppliersText: ["المصانع الموردة في الدليل، وطلبات أسعار المشترين على المنصة.", "Supplying factories in the directory, and buyers' requests for quotation on the platform."],
  market: ["السوق", "Market"],
  projects: ["المشاريع والاستثمار", "Projects & investment"],
  projectsUnit: ["مشروعاً", "projects"],
  zonesUnit: ["مدينة ومنطقة صناعية", "industrial cities & zones"],
  regionsUnit: ["منطقة إدارية", "administrative regions"],
  export: ["فرص التصدير", "Export opportunities"],
  exportText: ["على المنصة", "On the platform"],
  links: ["روابط", "Links"],
  tendersGate: ["المناقصات الخليجية", "Gulf tenders"],
  samples: ["من الدليل (مصادر عامة)", "From the directory (public sources)"],
  source: ["المصدر", "Source"],
  dataUpdated: ["بيانات المنصة محدّثة", "platform data updated"],
  counted: ["عُدّت", "counted"],
  todayShows: ["حسب ما تعرضه المنصة", "As the platform shows"],
  soon: ["قريباً", "Coming soon"],
  soonText: ["لا توجد منصة وطنية بعد.", "No national platform yet."],
  simpleNote: ["الشاشة الكاملة لهذه الدولة قريباً.", "The full screen of this country is coming soon."],
  explains: ["زايد يشرح", "Zayed explains"],
} satisfies Record<string, L2>;

export type Key = keyof typeof S;
export const tr = (k: Key, lang: Lang) => S[k][lang === "ar" ? 0 : 1];
