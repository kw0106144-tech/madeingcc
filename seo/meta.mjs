// The central SEO metadata of www.madeingcc.org: ONE registry for every public page, the homepage (the 3D room) included.
// For each page: its Arabic path (the English twin is "/en" + path), title, meta description, H1, breadcrumb label and parent,
// whether it is indexed, its sitemap priority and change frequency, its schema.org page type, and whether its text is computed from
// the data snapshot (its lastmod is then the snapshot's date). seo/build.mjs renders the pages, the head tags (canonical, hreflang,
// Open Graph, Twitter, JSON-LD), the sitemap and robots.txt from it; seo/check.mjs checks the built site against it.
import { COUNTRIES } from "./countries.mjs";

export const SITE = {
  origin: "https://www.madeingcc.org",
  name: ["صنع في الخليج", "Made in GCC"],
  alt: ["منصة صنع في الخليج", "Made in GCC · صنع في الخليج"],
  ogImage: { url: "/brand/og.jpg", width: 1200, height: 630, alt: ["صنع في الخليج · Made in GCC", "Made in GCC · صنع في الخليج"] },
  logo: { url: "/brand/icon-512.png", width: 512, height: 512 },
  locale: ["ar_AR", "en_US"],
  explore: "/explore/",
};

const fmt = (n) => Number(n).toLocaleString("en-US");

/** the registry: built once per build, from the snapshot (the country pages' descriptions carry their real counts) */
export function pages(snap) {
  const P = [
    {
      key: "home", path: "/", type: "WebPage", index: true, priority: 1.0, changefreq: "weekly", data: true,
      title: ["صنع في الخليج | منظومة الأعمال والصناعة والتجارة في دول الخليج", "Made in GCC | GCC Business, Industry & Trade Platform"],
      desc: ["اكتشف منظومة صنع في الخليج، التي تربط المصانع والشركات والموردين والأسواق وفرص التوريد والتجارة والتصدير والاستثمار في دول مجلس التعاون الخليجي الست.", "Discover Made in GCC, an integrated GCC business ecosystem connecting manufacturers, suppliers, procurement, trade, exports and investment opportunities across the six GCC countries."],
      h1: ["صنع في الخليج: منظومة الأعمال والصناعة والتجارة في دول مجلس التعاون الخليجي", "Made in GCC: the business, industry and trade ecosystem of the GCC countries"],
      crumb: ["الرئيسية", "Home"],
    },
    {
      key: "about", path: "/about/", parent: "home", type: "AboutPage", index: true, priority: 0.8, changefreq: "monthly",
      title: ["من نحن | منصة صنع في الخليج", "About Us | Made in GCC"],
      desc: ["منصة صنع في الخليج بوابة إقليمية تحت مظلة اتحاد الصناعات بدول مجلس التعاون الخليجي، تربط الصناعة الخليجية بالأسواق والمشتريات والتصدير عبر المنصات الوطنية للدول الست.", "Made in GCC is a regional gateway under the Federation of GCC Industries that connects Gulf industry with markets, procurement and export through the national platforms of the six countries."],
      h1: ["بوابة خليجية موحدة للصناعة والتجارة والتوريد والتصدير", "One Gulf gateway for industry, trade, supply and export"],
      crumb: ["من نحن", "About"],
    },
    {
      key: "countries", path: "/countries/", parent: "home", type: "CollectionPage", index: true, priority: 0.9, changefreq: "weekly", data: true,
      title: ["دول الخليج الست ومنصاتها الوطنية | صنع في الخليج", "The Six GCC Countries & Their National Platforms | Made in GCC"],
      desc: ["دول مجلس التعاون الخليجي الست في منصة صنع في الخليج: منصة كل دولة وموقعها وأرقامها الحقيقية من المصانع والمناقصات وطلبات الأسعار، وطريقة التسجيل فيها.", "The six GCC countries on Made in GCC: each country's national platform, its site, its real counts of factories, tenders and RFQs, and how to register on it."],
      h1: ["دول مجلس التعاون الخليجي ومنصاتها الوطنية", "The GCC countries and their national platforms"],
      crumb: ["دول الخليج", "GCC countries"],
    },
    {
      key: "industries", path: "/industries/", parent: "home", type: "CollectionPage", index: true, priority: 0.8, changefreq: "weekly", data: true,
      title: ["القطاعات الصناعية ومصانع الخليج | صنع في الخليج", "GCC Industries, Sectors & Manufacturers | Made in GCC"],
      desc: ["القطاعات الصناعية الأكثر حضوراً في أدلة المصانع الخليجية، دولةً دولة، بعدد المصانع في كل قطاع من بيانات المنصات الوطنية ومع تاريخها.", "The industrial sectors most present in the GCC factory directories, country by country, with the number of factories in each sector from the national platforms' data and its date."],
      h1: ["القطاعات الصناعية ومصانع دول الخليج", "GCC industrial sectors and manufacturers"],
      crumb: ["القطاعات", "Industries"],
    },
    {
      key: "suppliers", path: "/suppliers-procurement/", parent: "home", type: "CollectionPage", index: true, priority: 0.9, changefreq: "weekly", data: true,
      title: ["الموردون وفرص التوريد والمشتريات في الخليج | صنع في الخليج", "GCC Suppliers & Procurement Opportunities | Made in GCC"],
      desc: ["ابحث عن موردين في الخليج وتعرّف على فرص التوريد والمشتريات: أدلة الموردين والمصانع، والمناقصات وطلبات عروض الأسعار RFQ المنشورة على المنصات الوطنية للأعضاء.", "Find suppliers in the GCC and procurement opportunities: the national platforms' supplier and factory directories, and the tenders and requests for quotation (RFQ) they publish for members."],
      h1: ["الموردون وفرص التوريد والمشتريات في دول الخليج", "Suppliers and procurement opportunities in the GCC"],
      crumb: ["الموردون والمشتريات", "Suppliers & procurement"],
    },
    {
      key: "products", path: "/products/", parent: "home", type: "CollectionPage", index: true, priority: 0.8, changefreq: "weekly", data: true,
      title: ["المنتجات الوطنية الخليجية وأسواقها | صنع في الخليج", "Gulf National Products & Their Markets | Made in GCC"],
      desc: ["منتجات مصانع وشركات دول الخليج في أسواق المنصات الوطنية: عدد المنتجات في كل دولة، والقطاعات الأكثر حضوراً، وروابط أسواق المنتجات.", "Products of the Gulf countries' factories and companies on the national platforms' markets: the number of products in each country, the leading sectors and links to the product markets."],
      h1: ["المنتجات الوطنية في دول الخليج", "National products in the Gulf countries"],
      crumb: ["المنتجات", "Products"],
    },
    {
      key: "tenders", path: "/tenders/", parent: "home", type: "CollectionPage", index: true, priority: 0.9, changefreq: "daily", data: true,
      title: ["المناقصات وطلبات الأسعار والمشاريع في الخليج | صنع في الخليج", "GCC Tenders, RFQs & Projects | Made in GCC"],
      desc: ["المناقصات وطلبات عروض الأسعار المفتوحة اليوم والمشاريع على المنصات الوطنية لدول الخليج، دولةً دولة، مع روابط كل منصة.", "The tenders and requests for quotation open today, and the projects, on the national platforms of the Gulf countries, country by country, with each platform's links."],
      h1: ["المناقصات وطلبات الأسعار والمشاريع في دول الخليج", "Tenders, RFQs and projects in the GCC"],
      crumb: ["المناقصات والمشاريع", "Tenders & projects"],
    },
    {
      key: "export", path: "/export-trade/", parent: "home", type: "WebPage", index: true, priority: 0.8, changefreq: "monthly", data: true,
      title: ["التصدير إلى دول الخليج والتجارة الخليجية | صنع في الخليج", "Export to GCC Countries & Gulf Trade | Made in GCC"],
      desc: ["كيف تدخل الأسواق الخليجية وتجد فرص التصدير والتجارة: المنصات الوطنية الخمس، ومصانعها ومنتجاتها، وطريق المصدّرين والمستوردين إلى السوق الخليجية.", "How to enter the Gulf markets and find export and trade opportunities: the five national platforms, their factories and products, and the route for exporters and importers into the GCC market."],
      h1: ["التصدير إلى دول الخليج والتجارة الخليجية", "Exporting to the GCC countries and Gulf trade"],
      crumb: ["التصدير والتجارة", "Export & trade"],
    },
    {
      key: "investment", path: "/investment-projects/", parent: "home", type: "WebPage", index: true, priority: 0.7, changefreq: "monthly", data: true,
      title: ["المشروعات الصناعية وفرص الأعمال في الخليج | صنع في الخليج", "GCC Industrial Projects & Business Opportunities | Made in GCC"],
      desc: ["المشروعات المنشورة بمصادرها على المنصات الوطنية، والمدن والمناطق الصناعية والحرة في دول الخليج كما ترصدها كل منصة، لمن يبحث عن فرص الأعمال والتوسع في الخليج.", "Projects published with their sources on the national platforms, and the GCC's industrial cities and free zones as each platform lists them: a start for business and expansion opportunities in the Gulf."],
      h1: ["المشروعات الصناعية وفرص الأعمال في دول الخليج", "Industrial projects and business opportunities in the GCC"],
      crumb: ["المشروعات والاستثمار", "Projects & investment"],
    },
    {
      key: "membership", path: "/membership/", parent: "home", type: "WebPage", index: true, priority: 0.9, changefreq: "monthly",
      title: ["تسجيل المصانع والشركات والموردين | عضوية صنع في الخليج", "Register Your Factory or Company | Made in GCC Membership"],
      desc: ["كيف تسجّل مصنعك أو شركتك كمورد في منصة دولتك الخليجية: الباقات الخمس، والرسوم السنوية لكل منصة بعملتها، وروابط صفحات التسجيل الرسمية.", "How to register your factory or company as a supplier on your GCC country's platform: the five packages, each platform's yearly fees in its currency, and the official registration pages."],
      h1: ["العضوية وتسجيل المصانع والشركات", "Membership: register your factory or company"],
      crumb: ["العضوية والتسجيل", "Membership"],
    },
    {
      key: "register", path: "/register/", parent: "membership", type: "WebPage", index: true, priority: 0.8, changefreq: "monthly",
      title: ["التسجيل في صنع في الخليج | الباقات واستمارة تسجيل الشركات", "Register on Made in GCC | Packages & Company Registration Form"],
      desc: ["سجّل مصنعك أو شركتك في باقات صنع في الخليج: خمس باقات سنوية من 4,000 إلى 100,000 درهم غير شاملة الضريبة، واستمارة تسجيل في ست خطوات تصدر رقم الطلب والفاتورة.", "Register your factory or company on Made in GCC: five yearly packages from AED 4,000 to 100,000 (VAT not included) and a six-step form that issues your request number and invoice."],
      h1: ["التسجيل في منصة صنع في الخليج", "Register on Made in GCC"],
      crumb: ["التسجيل", "Register"],
    },
    {
      key: "how", path: "/how-it-works/", parent: "home", type: "WebPage", index: true, priority: 0.7, changefreq: "monthly",
      title: ["كيف تعمل منصة صنع في الخليج | من المصنع إلى التصدير", "How Made in GCC Works | From Factory to Export"],
      desc: ["خطوة بخطوة: كيف تربط منصة صنع في الخليج المصانع بالمشترين والموردين، من الدليل وطلب عرض السعر والمناقصة إلى التعاقد والتصدير، عبر المنصات الوطنية.", "Step by step: how Made in GCC connects factories with buyers and suppliers, from the directory, the RFQ and the tender to the contract and export, through the national platforms."],
      h1: ["كيف تعمل منصة صنع في الخليج", "How Made in GCC works"],
      crumb: ["كيف تعمل المنصة", "How it works"],
    },
    {
      key: "faq", path: "/faq/", parent: "home", type: "FAQPage", index: true, priority: 0.7, changefreq: "monthly",
      title: ["الأسئلة الشائعة عن منصة صنع في الخليج", "Made in GCC: Frequently Asked Questions"],
      desc: ["إجابات مختصرة: ما هي منصة صنع في الخليج، وما الدول التي تغطيها، وكيف تسجّل مصنعك، وكم الرسوم، وكيف تجد موردين ومصانع وفرص توريد في الخليج.", "Short answers: what Made in GCC is, which countries it covers, how to register your factory, what the fees are, and how to find suppliers, factories and procurement opportunities in the GCC."],
      h1: ["الأسئلة الشائعة", "Frequently asked questions"],
      crumb: ["الأسئلة الشائعة", "FAQ"],
    },
    {
      key: "facts", path: "/platform-facts/", parent: "about", type: "WebPage", index: true, priority: 0.6, changefreq: "monthly", data: true,
      title: ["حقائق عن منصة صنع في الخليج | ملخص المنظومة", "Made in GCC Platform Facts | Ecosystem Summary"],
      desc: ["ملخص واقعي لمنصة صنع في الخليج: ما هي، وأهدافها، والدول الست، ومن يستفيد منها، وخدماتها، وطريقة التسجيل، وكيف تعمل المنصات الوطنية.", "A factual summary of Made in GCC: what it is, its objectives, the six countries, who benefits, its services, how to register and how the national platforms work."],
      h1: ["حقائق عن منصة صنع في الخليج", "Made in GCC: platform facts"],
      crumb: ["حقائق المنصة", "Platform facts"],
    },
    {
      key: "contact", path: "/contact/", parent: "home", type: "ContactPage", index: true, priority: 0.5, changefreq: "monthly",
      title: ["تواصل مع صنع في الخليج والمنصات الوطنية", "Contact Made in GCC & the National Platforms"],
      desc: ["كيف تصل إلى المنصة المناسبة لنشاطك: مواقع المنصات الوطنية وصفحات التسجيل فيها، ومكالمة زايد المرشد الرقمي، والمساعد النصي على خريطة الخليج.", "How to reach the right platform for your business: the national platforms' sites and registration pages, a call with Zayed, the digital guide, and the text assistant on the GCC map."],
      h1: ["تواصل معنا", "Contact"],
      crumb: ["تواصل معنا", "Contact"],
    },
  ];
  for (const c of COUNTRIES) {
    const s = snap.countries[c.code];
    const live = !c.soon && s && s.status === "live";
    const d = live ? s.today : "";
    P.push({
      key: "c-" + c.code, path: "/countries/" + c.slug + "/", parent: "countries", type: "WebPage", country: c.code,
      // Bahrain: no platform yet, so nothing thin is indexed (noindex, follow) until the owner names its platform
      index: live, priority: live ? 0.9 : 0, changefreq: "weekly", data: live,
      title: c.title,
      desc: live
        ? [`${c.platform[0]}: ${fmt(s.counts.factories, "ar")} مصنعاً وشركة في دليل المصانع، و${fmt(s.counts.open_tenders, "ar")} مناقصة مفتوحة${s.counts.open_rfqs ? ` و${fmt(s.counts.open_rfqs, "ar")} طلب عرض سعر` : ""} (حتى ${d}). القطاعات والموردون وفرص التوريد والتصدير وطريقة التسجيل ${c.inName[0]}.`,
           `${c.platform[1]}: ${fmt(s.counts.factories, "en")} factories in its directory, ${fmt(s.counts.open_tenders, "en")} open tenders${s.counts.open_rfqs ? `, ${fmt(s.counts.open_rfqs, "en")} RFQs` : ""} (as of ${d}). Sectors, suppliers, procurement, export and how to register ${c.inName[1]}.`]
        : ["المنصة الوطنية لمملكة البحرين على منظومة صنع في الخليج قريباً. حتى ذلك الحين: المنصات الوطنية الخمس العاملة في دول الخليج وروابطها.", "The Kingdom of Bahrain's national platform on Made in GCC is coming soon. Until then: the five national platforms live in the GCC countries and their links."],
      h1: c.h1,
      crumb: c.name,
    });
  }
  return P;
}

export const pathOf = (p, lang) => (lang === "ar" ? p.path : "/en" + p.path);
export const urlOf = (p, lang) => SITE.origin + pathOf(p, lang);
