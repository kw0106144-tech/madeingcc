# تحليل المواقع المرجعية — Reference analysis

**Made in GCC · منصة صنع في الخليج** — `www.madeingcc.org`
Fetched on 2026-12-03. This file records what was actually fetched and seen. Where a fetch failed, it says so.

## 0. ما تم جلبه فعلاً — What was fetched

| URL | Method | Result |
|---|---|---|
| `https://www.madeinuaegate.ae/` and `https://madeinuaegate.ae/` | `curl` with a desktop Chrome user agent | **403**: a Cloudflare managed challenge ("Just a moment… Enable JavaScript and cookies"). This is the platform's own firewall, which blocks scripted clients. |
| `https://www.madeinuaegate.ae/` | WebFetch | **200**: the menus and homepage sections below come from this fetch. |
| Made in UAE Gate source | local repo `/home/user/madeinuaegate` (we built it) | Read directly: `site.py`, `pages.part.py`, `home2.part.html`, `functions/`, `schema/`, `data/`. This repo is the code behind the live site, so it is the authoritative description. |
| `https://www.gcctendersgate.org/` | `curl` | **200** after one redirect to `https://gcctendersgate.org/` (153 KB HTML). |
| `gcctendersgate.org/` `gcc-countries.html`, `tenders.html`, `platforms.html`, `membership.html`, `companies.html`, `english.html`, `robots.txt`, `sitemap.xml`, `/data/tenders.json` | `curl` (one GET each, for analysis only) | All **200**. The listing pages are empty HTML shells that a script fills from static JSON files. |
| `https://madeingcc.org/`, `https://www.madeingcc.org/` | `curl` | **TLS failure**: the certificate does not cover `madeingcc.org`. No site is live on the domain yet. The five national platforms already link to `https://madeingcc.org` (Saudi `pages.part.py`, «المنصات الدولية»), so those links fail today. Attaching the domain early fixes them (see ROADMAP). |

## 1. منصة صنع في الإمارات — madeinuaegate.ae

### 1.1 Navigation (القائمة الرئيسية)

| Menu | Items |
|---|---|
| الرئيسية Home | (none) |
| عن المنصة About | About us; Sheikha (registration / help assistant); Sultan (partner advisor); vision and mission; plans and registration; international platforms; industrial bourse; legal centre; official references |
| المنتجات Products | Marketplace; RFQ market; government tenders; winning companies; government entities; all open opportunities; finance / shipping / insurance guide; order tracking |
| المشاريع Projects | UAE projects; contractor material requests; consultant requests; contractor and supplier directory; project news |
| المصانع Factories | Factory directory |
| الإمارات Regions | The seven emirates; opportunity map; industrial and free zones |
| المركز الإعلامي Media | News portal; videos and industrial meetings; events calendar |
| تواصل Contact | (none) |

A top utility bar carries contact links, suppliers / outlets links, the RFQ form and the AR/EN language switch.

### 1.2 Homepage sections, in order

1. Utility bar (contacts, RFQ, language).
2. Hero: a tagline about linking UAE factories to Gulf markets, with headline counters.
3. Search bar.
4. Live counters (products, RFQs, closing this week, markets).
5. Emirate selector (the seven emirates).
6. Opportunity radar, filtered by sector and time window.
7. Strategic partner banner.
8. Promotional video.
9. Export map by market.
10. Core partners.
11. Factory directory strip.
12. Featured products and time-limited offers.
13. Product search.
14. Industrial observatory (statistics).
15. Deal journey.
16. Awards register.
17. Projects and material leads.
18. Media centre.
19. Platform description and partner links.
20. Footer: contacts, social links, legal links.

### 1.3 Services and journeys

- **Factory:** register and choose a plan, pay, then manage the profile, products and incoming requests from the dashboard.
- **Bidder:** find tenders and RFQs by sector and emirate. Members see the details (issuing entity, official link, documents).
  Visitors see a teaser: title, sector, emirate, deadline. This is the owner's decision of 2026-11-28, enforced in
  `functions/_lib/opps.js` and `tools/opps_split.mjs`.
- **Buyer:** search products or factories, then send an RFQ with an items table. The RFQ is routed to matching registered
  members. A member quotes from the dashboard; the buyer accepts the quote and receives a purchase order. The order then moves
  through shipped → delivered → received → rating. Buyer and supplier exchange messages through the platform relay, and contacts
  are never exposed.
- **Exporter:** choose a target market, see the route and the open demand, then follow the deal stages.
- **Contractor / consultant:** browse material requests per project.
- **Assistants:** two Anam live-video personas. The visitor assistant (Sheikha) handles registration and conversion; the partner
  advisor (Sultan) serves paying partner members.

### 1.4 Visual identity

- Colours, from the source: UAE green `#00843D` / `#005A2B`, gold `#E2BE72` / `#FFCC00`, red accent `#D2172A`, dark navy `#0F172A`.
- Imagery: the logo, a "proud of the UAE" badge, factory and production-line photos and video, partner banners. Emoji are used as
  icons.
- Tone: formal, institutional and data-driven, with urgency labels («مباشر الآن», «عاجل»).
- Arabic first (RTL). English is produced by a dictionary at runtime (`?lang=en`) plus generated `/en/` pages.

### 1.5 Keep or avoid for Made in GCC

| Keep | Avoid |
|---|---|
| Arabic-first with a complete English twin | A 20-section homepage: the GCC homepage is the map plus a short set of sections |
| The members-only rule for tender details (consistent with the five platforms) | Emoji as icons: use one icon set with labels |
| The RFQ → quote → PO → delivery → rating lifecycle and the contact-free relay | Typed headline counters: every count is computed from synced data, otherwise it is hidden |
| The "public source, not registered" label on researched rows | Urgency labels with no data behind them |
| Sector × place filters, the opportunity radar, the export map by market | Duplicating national item pages on GCC: link to the national page instead (canonical) |
| Two assistant roles (visitor vs member advisor) | Pages that fail without JavaScript: hubs are static HTML |

## 2. بوابة الخليج للمناقصات والموردين — gcctendersgate.org

### 2.1 What the site is

- Title: «مناقصات الخليج اليوم وطلبات عروض الأسعار | بوابة الخليج».
- Description: the latest government and private Gulf tenders, RFQs and supply opportunities in Saudi Arabia, the UAE, Qatar,
  Kuwait, Oman and Bahrain.
- Locale `ar_AR`, with an English page at `english.html`. `robots.txt` disallows `/admin/` and `/api/`. The sitemap lists 85 URLs:
  the hubs, `gcc-pages.html?page=…` content pages and about 26 `legal/` pages.
- **Hosting:** the brief says its DNS is at Hostinger. **We have no repo and no API for it.**

### 2.2 Navigation

الرئيسية · دول المجلس · الفرص · المركز الإعلامي · الأعضاء · الباقات · عن المنصة. There is also a legal-links navigation in the footer.

### 2.3 Homepage structure (H1–H3 seen)

1. H1: «بوابة الخليج للمناقصات والموردين — مناقصات الخليج وطلبات عروض الأسعار: من رؤية السوق إلى فرص الأعمال».
2. Opportunity cards by type (equipment and industrial supplies, operation and maintenance services).
3. «ستة أسواق. صورة إقليمية واحدة.» (one block for the six markets).
4. Members.
5. «خطوات واضحة. فرص أقرب.»: choose the market → study the opportunity → contact and submit your offer.
6. «شركات وخدمات تدعم أعمالك»: building materials, equipment and industry, engineering services, technology solutions.
7. News and video (Gulf economy topics).
8. Plans: three tiers (أساسية / احترافية / شاملة).
9. Recently joined companies; platform members.

### 2.4 Content pages and data

- `tenders.html` («كل المناقصات الخليجية في مكان واحد»), `gcc-countries.html`, `companies.html` (members and suppliers directory,
  sector filter), `platforms.html` (a directory of government and international tender platforms), `membership.html`,
  `request.html?type=rfq|membership|verify|contact`, and legal pages (terms, privacy, procurement disclaimer, no-guarantee,
  cancellation, membership policy).
- The listing pages load static JSON files for their own rendering: `/data/tenders.json`, `/data/companies.json` and
  `/data/platforms.json`.
- `tenders.json` (fetched once, for analysis) holds `{updated, count, records}`, with `updated` = 2026-12-02. Each record is a
  positional array: id (`GTG-<cc>-…`), country code, sector, type (government / …), title AR, title EN, two empty fields, entity AR,
  entity EN, publish date, deadline, link.
- **These files are the site's own page data. They are not a published API**, and we found no terms that allow reuse. Made in GCC
  does not ingest them until the operator gives written authorisation or an export (API-INTEGRATION-PLAN §S7).

### 2.5 Visual identity

- A "desert" palette: browns `#795234` / `#59371F`, sand `#F8EFE2` / `#E7D2B4`, gold `#C8A16C` / `#C9A34A`, deep green accent
  `#075C3B`.
- Font: Cairo (Google Fonts). Tailwind-style utility classes; a fixed rounded top navigation.
- The site carries third-party company logos and links in its members strip.

### 2.6 Keep or avoid

| Keep | Avoid |
|---|---|
| One regional view of six markets, then a drill-down per country | Client-only rendering of lists: no HTML for crawlers, and empty pages without JavaScript |
| A simple three-step journey (market → opportunity → offer) | Query-string content pages (`gcc-pages.html?page=…`): use clean URLs |
| A directory of official tender platforms per country, as outbound links | Third-party logos without a membership record behind them |
| Clear procurement disclaimers ("not a procurement authority", "no guarantee") | Mixing private and government tenders without a type label |

## 3. ما نأخذه للمنصة — What Made in GCC takes from both

1. **Two sides per country**, as the brief asks. The «صنع في» side mirrors the national platform. The «المناقصات والموردين» side
   mirrors the tenders, RFQs, projects, suppliers and awards that the same national platform already collects from official
   purchaser sources.
2. **A regional layer on top:** one search across six countries, cross-border RFQs, GCC sector hubs, and the Egypt → GCC export
   corridor.
3. **Identity:** a neutral regional palette that is neither one country's flag nor the desert browns. Each country screen picks
   up an accent from its national platform, so moving to a national site feels continuous.
4. **Honesty:**
   - Counts are computed from synced data.
   - Bahrain shows «قريباً / Coming soon».
   - Country facts appear only with an official source URL; otherwise «غير متاح حالياً / Not available yet».
   - GCC Tenders Gate is an outbound link until an authorised integration exists.
