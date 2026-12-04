# Editorial roadmap — Made in GCC (www.madeingcc.org)

From the owner's SEO brief of 2026-12-04, section 11. **Nothing here is published.** The brief forbids publishing AI-generated
articles in bulk without editorial review: each article goes live only after the owner (or an editor he names) has reviewed it,
named its author, and approved its facts. Until there are reviewed articles there is no «News & Insights» hub on the site (an empty
hub would be a thin page).

Rules for every article (the brief, sections 9 and 11, and the site's data rules):

- One search intent, one primary keyword, a few secondary ones (from `keyword-map.csv`), no keyword stuffing.
- Numbers only from the platforms' snapshot (`app/public/data/snapshot.json`), always with the platform and the date; no invented
  statistics, studies, quotes, case studies, prices or promises of contracts, awards or returns.
- Fees only as `docs/zayed/system-prompt.md` states them, each country with its own currency.
- Each national platform keeps its own identity; Made in Saudi Gate is never presented as a government programme or certification;
  Bahrain is «coming soon» with no name, link or figure; Egypt is not part of Made in GCC.
- Editorial attribution (author name and role, chosen by the owner), the publication date and the data date on the page;
  `Article` JSON-LD with the same author and dates once published.
- Internal links to the country pages and the services, a clear CTA to the national platform's registration page.

Proposed URL pattern once reviewed: `/insights/<slug>/` (Arabic) and `/en/insights/<slug>/` (English), added to `seo/meta.mjs`, with an
`/insights/` hub that lists only published articles.

| # | Lang | Title | Search intent | Primary keyword | Secondary keywords | Landing page it supports | Internal links | CTA | Status |
|---|---|---|---|---|---|---|---|---|---|
| 1 | EN | How to Expand Your Manufacturing Business Across GCC Markets | Informational | expand business in GCC | enter Gulf markets, GCC export market, Gulf market access | /en/export-trade/ | /en/countries/, each /en/countries/<country>/, /en/membership/ | Register on the platform of your target market | Planned |
| 2 | EN | The Complete Guide to Finding Suppliers in the Gulf | Informational / commercial | find suppliers in GCC | GCC suppliers directory, B2B suppliers GCC, request for quotation GCC | /en/suppliers-procurement/ | /en/industries/, the five country pages, /en/membership/ | Search the national directories; register as a supplier | **Draft** (`drafts/en-02-finding-suppliers-in-the-gulf.md`) |
| 3 | EN | How Manufacturers Can Reach Buyers Across GCC Countries | Informational | GCC manufacturers | list your products in Gulf markets, factory listing Gulf | /en/industries/ | /en/membership/, /en/how-it-works/ | Add your factory and products | Planned |
| 4 | EN | Export Opportunities Across the Six GCC Countries | Informational | export opportunities Gulf | export to GCC countries, export products to UAE, export products to Saudi Arabia | /en/export-trade/ | the five country pages, /en/countries/bahrain/ | Visit each national platform | Planned |
| 5 | EN | How to Register Your Factory in a GCC Business Platform | Transactional / informational | register factory in Gulf | supplier registration GCC, manufacturer registration Gulf, business membership GCC | /en/membership/ | the five country pages, /en/faq/ | The official registration pages | **Draft** (`drafts/en-05-register-your-factory.md`) |
| 6 | EN | Understanding Procurement Opportunities in Gulf Markets | Informational | procurement opportunities GCC | tenders and suppliers Gulf, procurement opportunities in UAE, procurement opportunities in Saudi Arabia | /en/suppliers-procurement/ | /en/countries/kuwait/, /en/countries/oman/, GCC Tenders Gate | Register to see members-only details | Planned |
| 7 | EN | How RFQs Help Companies Find the Right Suppliers | Informational | request for quotation GCC | RFQ platform GCC, business sourcing GCC | /en/suppliers-procurement/ | /en/countries/kuwait/ (most open RFQs on 2026-12-03), /en/countries/uae/, /en/countries/saudi-arabia/ | Follow RFQs on the platform | Planned |
| 8 | EN | Building Business Relationships Across GCC Markets | Informational | GCC business ecosystem | Gulf industry network, GCC trade opportunities | /en/about/ | /en/how-it-works/, /en/countries/ | Talk to Zayed in the presentation room | Planned |
| 9 | EN | Industrial Development and Manufacturing Opportunities in the Gulf | Informational | manufacturing opportunities GCC | GCC industrial development, industrial projects Gulf | /en/investment-projects/ | /en/industries/, the country pages (industrial zones) | Explore the projects on the platforms | Planned |
| 10 | EN | How International Companies Can Enter GCC Markets | Informational | enter Gulf markets | international suppliers GCC, international business GCC | /en/export-trade/ | /en/countries/, /en/membership/, /en/faq/ | Choose a market and register | Planned |
| 1 | AR | كيف توسع نشاط مصنعك في الأسواق الخليجية؟ | معلوماتي | التوسع في الأسواق الخليجية | دخول الأسواق الخليجية، التوسع التجاري في دول مجلس التعاون | /export-trade/ | /countries/ وصفحات الدول، /membership/ | التسجيل في منصة السوق المستهدفة | Planned |
| 2 | AR | دليل البحث عن الموردين في دول الخليج | معلوماتي / تجاري | البحث عن موردين في الخليج | دليل الموردين الخليجيين، الموردون في الخليج، طلبات عروض الأسعار | /suppliers-procurement/ | /industries/، صفحات الدول الخمس، /membership/ | البحث في الأدلة الوطنية؛ التسجيل كمورد | **Draft** (`drafts/ar-02-finding-suppliers.md`) |
| 3 | AR | كيف تصل المصانع إلى المشترين في الأسواق الخليجية؟ | معلوماتي | المصانع الخليجية | عرض المنتجات في الأسواق الخليجية، ربط المشترين بالموردين | /industries/ | /membership/، /how-it-works/ | أضف مصنعك ومنتجاتك | Planned |
| 4 | AR | فرص التصدير في دول مجلس التعاون الخليجي | معلوماتي | فرص التصدير في الخليج | التصدير إلى دول الخليج، فرص التصدير من الإمارات، فرص التصدير السعودية | /export-trade/ | صفحات الدول الخمس | زيارة المنصات الوطنية | Planned |
| 5 | AR | كيفية تسجيل مصنعك في منصات الأعمال الخليجية | إجرائي | تسجيل المصانع الخليجية | تسجيل الموردين، تسجيل الشركات في الخليج، الانضمام إلى منصة صنع في الخليج | /membership/ | صفحات الدول الخمس، /faq/ | صفحات التسجيل الرسمية | **Draft** (`drafts/ar-05-register-your-factory.md`) |
| 6 | AR | كيف تستفيد الشركات من فرص التوريد والمشتريات؟ | معلوماتي | فرص التوريد في الخليج | فرص المشتريات الخليجية، المناقصات والموردين | /suppliers-procurement/ | /countries/kuwait/، /countries/oman/، بوابة مناقصات الخليج | التسجيل لرؤية تفاصيل الأعضاء | Planned |
| 7 | AR | ما هي طلبات عروض الأسعار RFQ وكيف تستفيد منها الشركات؟ | معلوماتي | طلب عرض سعر RFQ | منصة طلبات الأسعار، طلبات عروض الأسعار | /suppliers-procurement/ | /countries/kuwait/، /countries/uae/، /countries/saudi-arabia/ | متابعة الطلبات على المنصة | Planned |
| 8 | AR | بناء العلاقات التجارية بين الشركات الخليجية | معلوماتي | منظومة صنع في الخليج | فرص التجارة الخليجية، ربط المصانع الخليجية | /about/ | /how-it-works/، /countries/ | تحدّث مع زايد | Planned |
| 9 | AR | فرص التنمية الصناعية والتصنيع في الخليج | معلوماتي | فرص التصنيع في الخليج | التوسع الصناعي في الخليج، المشروعات الصناعية الخليجية | /investment-projects/ | /industries/، صفحات الدول (المناطق الصناعية) | استكشاف المشروعات على المنصات | Planned |
| 10 | AR | كيف تدخل الشركات العالمية إلى الأسواق الخليجية؟ | معلوماتي | دخول السوق الخليجي | الأسواق الخليجية، الاستيراد والتصدير | /export-trade/ | /countries/، /membership/، /faq/ | اختيار السوق والتسجيل | Planned |

## Before publishing any article

1. The owner names the author (and role) and approves the text and every figure.
2. Re-read the figures against the latest snapshot and write its date.
3. Add the page to `seo/meta.mjs` (title, description, breadcrumb under an `/insights/` hub, `Article` JSON-LD with author and dates)
   and its body to `seo/content.mjs`; `seo/check.mjs` then checks it like every other page.
4. Link to it from the landing page it supports, and from the hub.
