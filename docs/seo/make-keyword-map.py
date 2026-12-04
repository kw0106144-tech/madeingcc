#!/usr/bin/env python3
"""The keyword-to-page map of www.madeingcc.org (the owner's SEO brief of 2026-12-04, section 14).

    python3 docs/seo/make-keyword-map.py      → docs/seo/keyword-map.csv, keyword-map.xlsx (openpyxl), keyword-map.md

Every seed keyword of the brief (sections 3 and 4, and the owner's priority table) is mapped to ONE target page of the central
registry (seo/meta.mjs, read through `node seo/registry.mjs`), whose real title and meta description are the suggested ones.
Priority comes from the owner's table. Search volume, difficulty and CPC are NOT given: no keyword tool was used, so every row is
"Not yet validated" (never invent them; fill them in with a tool, naming the tool and the date).
"""
import csv, json, subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "docs" / "seo"
REG = {p["key"]: p for p in json.loads(subprocess.check_output(["node", "seo/registry.mjs"], cwd=ROOT))}
VALID = "Not yet validated (no keyword tool used: volume, difficulty and CPC unknown)"

# the owner's priority table: very high = brand, industry, suppliers, procurement; high = export, registration, investment;
# medium = RFQ, trade
PRI = {"Brand": "Very high", "Industrial": "Very high", "Manufacturing": "Very high", "Suppliers": "Very high", "Procurement": "Very high",
       "Tenders": "Very high", "Exports": "High", "Imports": "High", "Company registration": "High", "Investment": "High",
       "Business opportunities": "High", "RFQ": "Medium", "Trade": "Medium"}

# content recommendation per target page
REC = {
    "home": "Keep the brand pair «صنع في الخليج / Made in GCC» in the title, H1 and summary; the summary links to every country and service page.",
    "about": "Vision, mission, the six platforms, the operator and umbrella lines; keep the entity description identical everywhere.",
    "countries": "One row per country with its platform, site and dated counts; refresh with every snapshot.",
    "industries": "Sectors per country with factory counts; add sector pages only when a platform exposes a sector listing to link to.",
    "suppliers": "Directories, open tenders/RFQs per country (members-only details), the RFQ explainer, supplier registration CTAs.",
    "export": "Market-entry steps, the five markets, export features of the higher packages; add the editorial guides (roadmap 1, 4, 10) once reviewed.",
    "investment": "Projects and industrial zones per country with sources; no investment advice or return promises.",
    "membership": "Registration steps, the five packages, each platform's fees in its currency, registration CTAs.",
    "how": "The factory → export journey and who benefits; link to registration.",
    "faq": "Visible Q&A (FAQPage JSON-LD); add questions from Search Console queries once it is verified.",
    "facts": "The AI-readable facts list; keep names, sites and counts in sync with the registry and snapshot.",
    "contact": "Route visitors to the right national platform; add Made in GCC's own contact details when the owner provides them.",
    "c-AE": "Country cluster: directory, suppliers, procurement, export and registration sections with the UAE's dated counts.",
    "c-SA": "Country cluster with the Saudi counts; keep the disclaimer that Made in Saudi Gate is not a government programme or certification.",
    "c-QA": "Country cluster with Qatar's counts; update the site when madeinqatar.qa replaces madeinqatargate.pages.dev.",
    "c-OM": "Country cluster with Oman's counts (no product market or RFQs shown yet: add when the platform has them).",
    "c-KW": "Country cluster with Kuwait's counts (tenders and RFQs lead; no product market shown yet).",
    "c-BH": "Deferred: the page is noindex until Bahrain's national platform exists and the owner names it.",
}

# (keyword, language, country, intent, category, target page key, primary?)
K = []
def add(page, lang, cat, intent, words, country="GCC", primary=None):
    for w in words:
        K.append((w, lang, country, intent, cat, page, w == primary))

# --- the owner's table (very high / high / medium)
add("home", "EN", "Brand", "Navigational", ["Made in GCC"], primary="Made in GCC")
add("home", "AR", "Brand", "Navigational", ["صنع في الخليج"], primary="صنع في الخليج")
add("industries", "EN", "Manufacturing", "Commercial", ["GCC Manufacturers"], primary="GCC Manufacturers")
add("industries", "AR", "Manufacturing", "Commercial", ["مصانع الخليج"], primary="مصانع الخليج")
add("suppliers", "EN", "Suppliers", "Commercial", ["Gulf Suppliers"])
add("suppliers", "AR", "Suppliers", "Commercial", ["دليل الموردين"])
add("suppliers", "EN", "Procurement", "Commercial", ["Procurement GCC"])
add("suppliers", "AR", "Procurement", "Commercial", ["فرص التوريد"], primary="فرص التوريد")
add("export", "EN", "Exports", "Informational", ["Export to GCC"], primary="Export to GCC")
add("export", "AR", "Exports", "Informational", ["التصدير إلى الخليج"], primary="التصدير إلى الخليج")
add("membership", "EN", "Company registration", "Transactional", ["Register Factory"], primary="Register Factory")
add("membership", "AR", "Company registration", "Transactional", ["تسجيل المصانع"], primary="تسجيل المصانع")
add("investment", "EN", "Investment", "Commercial", ["GCC Investment Opportunities"], primary="GCC Investment Opportunities")
add("suppliers", "EN", "RFQ", "Commercial", ["RFQ GCC"])
add("suppliers", "AR", "RFQ", "Commercial", ["طلب عرض سعر"])
add("export", "EN", "Trade", "Informational", ["Gulf Trade"])
add("export", "AR", "Trade", "Informational", ["التجارة الخليجية"])

# --- A. brand
add("home", "EN", "Brand", "Navigational", ["Made in Gulf", "Made in Gulf platform", "Made in Gulf business platform", "Gulf business platform", "GCC business platform", "Gulf business directory"])
add("about", "EN", "Brand", "Informational", ["GCC business ecosystem", "Gulf industrial ecosystem", "Gulf industry network", "GCC industrial network"], primary="GCC business ecosystem")
add("industries", "EN", "Brand", "Commercial", ["GCC industrial platform", "Gulf manufacturing platform"])
add("export", "EN", "Brand", "Commercial", ["Gulf trade platform", "GCC trade platform"])
add("home", "AR", "Brand", "Navigational", ["منصة صنع في الخليج", "منصة الأعمال الخليجية", "بوابة الأعمال الخليجية", "دليل الأعمال الخليجي"])
add("about", "AR", "Brand", "Informational", ["منظومة صنع في الخليج", "منصة الأعمال والصناعة الخليجية", "المنظومة الصناعية الخليجية"], primary="منظومة صنع في الخليج")
add("industries", "AR", "Brand", "Commercial", ["المنصة الصناعية الخليجية", "بوابة الصناعة الخليجية", "دليل المصانع الخليجية", "الشركات الخليجية", "المصانع الخليجية"])
add("export", "AR", "Brand", "Commercial", ["منصة التجارة الخليجية"])
add("suppliers", "AR", "Brand", "Commercial", ["منصة الموردين الخليجية"])

# --- B. manufacturing and industry
add("industries", "EN", "Manufacturing", "Commercial", ["Gulf manufacturers directory", "GCC factory directory", "factories in the Gulf", "manufacturing companies in GCC", "find manufacturers in GCC", "find factories in the Gulf", "Gulf industrial companies directory"])
add("industries", "EN", "Industrial", "Commercial", ["industrial companies in Gulf countries", "industrial suppliers GCC"])
add("investment", "EN", "Industrial", "Informational", ["manufacturing opportunities GCC", "GCC industrial development"])
add("export", "EN", "Industrial", "Informational", ["industrial market access GCC"])
add("about", "EN", "Industrial", "Informational", ["industrial business network"])
add("industries", "AR", "Manufacturing", "Commercial", ["مصانع دول الخليج", "المصانع والشركات الصناعية", "دليل الشركات الصناعية", "البحث عن مصانع في الخليج"])
add("industries", "AR", "Industrial", "Commercial", ["الشركات الصناعية الخليجية", "البحث عن موردين صناعيين", "القطاع الصناعي الخليجي", "الصناعة في دول الخليج"])
add("investment", "AR", "Industrial", "Informational", ["فرص التصنيع في الخليج", "التوسع الصناعي في الخليج"])
add("export", "AR", "Manufacturing", "Commercial", ["تسويق المنتجات الصناعية"])
add("how", "AR", "Industrial", "Informational", ["ربط المصانع الخليجية"], primary="ربط المصانع الخليجية")

# --- C. suppliers and procurement
add("suppliers", "EN", "Suppliers", "Commercial", ["GCC suppliers directory", "Gulf suppliers platform", "find suppliers in GCC", "B2B suppliers GCC", "wholesale suppliers Gulf", "business sourcing GCC"], primary="GCC suppliers directory")
add("suppliers", "EN", "Procurement", "Commercial", ["procurement opportunities GCC", "procurement platform Gulf", "industrial procurement GCC"])
add("suppliers", "EN", "RFQ", "Commercial", ["RFQ platform GCC", "request for quotation GCC"])
add("suppliers", "EN", "Tenders", "Commercial", ["tenders and suppliers Gulf"])
add("membership", "EN", "Company registration", "Transactional", ["supplier registration Gulf"])
add("c-AE", "EN", "Procurement", "Commercial", ["procurement opportunities in UAE"], country="UAE")
add("c-SA", "EN", "Procurement", "Commercial", ["procurement opportunities in Saudi Arabia"], country="Saudi Arabia")
add("suppliers", "AR", "Suppliers", "Commercial", ["دليل الموردين الخليجيين", "منصة الموردين", "الموردون في الخليج", "البحث عن موردين في الخليج", "ربط المشترين بالموردين"])
add("suppliers", "AR", "Procurement", "Commercial", ["فرص التوريد في الخليج", "المشتريات الصناعية", "فرص المشتريات الخليجية"])
add("suppliers", "AR", "RFQ", "Commercial", ["منصة طلبات الأسعار", "طلب عرض سعر RFQ", "طلبات عروض الأسعار"])
add("suppliers", "AR", "Tenders", "Commercial", ["المناقصات والموردين"])
add("membership", "AR", "Company registration", "Transactional", ["تسجيل الموردين", "تسجيل الشركات في منصات الموردين"])

# --- D. trade, export, import
add("export", "EN", "Exports", "Informational", ["export to GCC countries", "export opportunities Gulf", "GCC export market", "Gulf export platform", "expand business in GCC", "enter Gulf markets", "Gulf market access"])
add("export", "EN", "Imports", "Informational", ["import and export companies Gulf", "international suppliers GCC"])
add("export", "EN", "Trade", "Informational", ["international trade GCC", "GCC trade opportunities"])
add("c-AE", "EN", "Exports", "Commercial", ["export products to UAE"], country="UAE")
add("c-SA", "EN", "Exports", "Commercial", ["export products to Saudi Arabia"], country="Saudi Arabia")
add("export", "AR", "Exports", "Informational", ["التصدير إلى دول الخليج", "فرص التصدير في الخليج", "الأسواق الخليجية", "التوسع في الأسواق الخليجية", "التصدير من الخليج", "منصة التصدير الخليجية", "دخول الأسواق الخليجية", "تسويق المنتجات في الخليج", "التوسع التجاري في دول مجلس التعاون"])
add("export", "AR", "Imports", "Informational", ["الاستيراد والتصدير", "ربط المصدرين بالمستوردين"])
add("export", "AR", "Trade", "Informational", ["التجارة الدولية في الخليج", "فرص التجارة الخليجية"])

# --- E. investment and business opportunities
add("investment", "EN", "Investment", "Commercial", ["investment opportunities GCC", "Gulf investment opportunities", "industrial investment Gulf", "industrial projects Gulf", "investment and trade Gulf"])
add("investment", "EN", "Business opportunities", "Commercial", ["business opportunities in GCC", "business expansion GCC", "GCC market opportunities", "international business GCC"])
add("investment", "AR", "Investment", "Commercial", ["الفرص الاستثمارية في الخليج", "فرص الاستثمار الخليجي", "الاستثمار الصناعي في الخليج", "المشروعات الصناعية الخليجية", "الاستثمار والتجارة في الخليج"], primary="المشروعات الصناعية الخليجية")
add("investment", "AR", "Business opportunities", "Commercial", ["فرص الأعمال في الخليج", "فرص التوسع في الخليج", "فرص الشركات في دول الخليج", "فرص الأعمال للمستثمرين"])
add("export", "AR", "Business opportunities", "Informational", ["دخول السوق الخليجي"])

# --- F. registration and membership
add("membership", "EN", "Company registration", "Transactional", ["register company in GCC business platform", "register factory in Gulf", "supplier registration GCC", "manufacturer registration Gulf", "join Gulf business platform", "GCC company directory registration", "list your products in Gulf markets", "business membership GCC", "factory listing Gulf"])
add("membership", "AR", "Company registration", "Transactional", ["تسجيل الشركات في الخليج", "تسجيل المصانع الخليجية", "الانضمام إلى منصة صنع في الخليج", "عضوية منصة الأعمال الخليجية", "إضافة مصنع إلى دليل المصانع", "تسجيل المنتجات الصناعية", "عرض المنتجات في الأسواق الخليجية", "إدراج الشركات في دليل الأعمال"])

# --- section 4: the country clusters (the first keyword of each list is the page's primary)
COUNTRY = {
    "c-AE": ("UAE", ["UAE manufacturers directory", "UAE factories directory", "UAE industrial companies", "UAE suppliers directory", "UAE procurement opportunities", "UAE business platform", "UAE export opportunities", "register factory UAE", "Made in UAE Gate"],
             ["دليل المصانع في الإمارات", "مصانع الإمارات", "الشركات الصناعية في الإمارات", "الموردون في الإمارات", "منصة الأعمال الإماراتية", "فرص التوريد في الإمارات", "فرص التصدير من الإمارات", "تسجيل المصانع في الإمارات", "منصة صنع في الإمارات"]),
    "c-SA": ("Saudi Arabia", ["Saudi factories directory", "Saudi manufacturers directory", "Saudi industrial companies", "Saudi suppliers directory", "Saudi procurement opportunities", "Saudi business platform", "Saudi export opportunities", "register factory Saudi Arabia", "Made in Saudi Gate"],
             ["دليل المصانع السعودية", "المصانع في السعودية", "الشركات الصناعية السعودية", "الموردون في السعودية", "منصة الأعمال السعودية", "فرص التوريد في السعودية", "فرص التصدير السعودية", "تسجيل المصانع في السعودية", "منصة صنع في السعودية"]),
    "c-QA": ("Qatar", ["Qatar manufacturers directory", "Qatar suppliers directory", "Qatar industrial companies", "Qatar business platform", "Qatar procurement opportunities", "Qatar business registration"],
             ["دليل المصانع في قطر", "الموردون في قطر", "الشركات الصناعية القطرية", "منصة الأعمال القطرية", "فرص التوريد في قطر", "تسجيل الشركات في قطر"]),
    "c-OM": ("Oman", ["Oman manufacturers directory", "Oman suppliers directory", "Oman industrial companies", "Oman business platform", "Oman procurement opportunities", "Oman export opportunities"],
             ["دليل المصانع في سلطنة عمان", "الموردون في عمان", "الشركات الصناعية العمانية", "منصة الأعمال العمانية", "فرص التوريد في عمان", "فرص التصدير من عمان"]),
    "c-KW": ("Kuwait", ["Kuwait suppliers directory", "Kuwait manufacturers directory", "Kuwait tenders and suppliers", "Kuwait procurement opportunities", "Kuwait business platform", "Kuwait industrial companies"],
             ["دليل الموردين في الكويت", "دليل المصانع الكويتية", "منصة المناقصات والموردين في الكويت", "فرص المشتريات في الكويت", "الشركات الصناعية الكويتية", "تسجيل الموردين في الكويت"]),
    "c-BH": ("Bahrain", ["Bahrain manufacturers directory", "Bahrain suppliers directory", "Bahrain industrial companies", "Bahrain business platform", "Bahrain procurement opportunities", "Bahrain export opportunities"],
             ["دليل المصانع في البحرين", "الموردون في البحرين", "الشركات الصناعية البحرينية", "منصة الأعمال البحرينية", "فرص التوريد في البحرين", "فرص التصدير من البحرين"]),
}
def ccat(w):
    w2 = w.lower()
    if any(x in w2 for x in ["procurement", "توريد", "مشتريات", "tender", "مناقصات"]): return "Procurement"
    if any(x in w2 for x in ["supplier", "موردين", "الموردون"]): return "Suppliers"
    if any(x in w2 for x in ["export", "تصدير"]): return "Exports"
    if any(x in w2 for x in ["register", "registration", "تسجيل"]): return "Company registration"
    if any(x in w2 for x in ["platform", "gate", "منصة"]): return "Brand"
    return "Manufacturing"
for page, (country, en, ar) in COUNTRY.items():
    for lang, words in (("EN", en), ("AR", ar)):
        for i, w in enumerate(words):
            cat = ccat(w)
            intent = "Transactional" if cat == "Company registration" else "Navigational" if w.startswith("Made in") or w.startswith("منصة صنع") else "Commercial"
            K.append((w, lang, country, intent, "Country-specific · " + cat, page, i == 0))

def priority(cat, page):
    if page == "c-BH": return "Deferred (no platform yet)"
    base = cat.split(" · ")[-1]
    return PRI.get(base, "High")

rows = []
seen = set()
for (w, lang, country, intent, cat, page, prim) in K:
    key = (w.lower(), lang)
    assert key not in seen, "duplicate keyword: " + w
    seen.add(key)
    p = REG[page][lang.lower()]
    rec = REC[page]
    rows.append({
        "Keyword": w, "Language": lang, "Country": country, "Search intent": intent, "Keyword category": cat,
        "Primary/secondary": "Primary" if prim else "Secondary",
        "Target landing page": "https://www.madeingcc.org" + p["path"],
        "Suggested SEO title": p["title"], "Suggested meta description": p["desc"],
        "Content recommendation": rec, "Priority": priority(cat, page),
        "Validation status": "Not indexed until the platform exists (page is noindex)" if page == "c-BH" else VALID,
    })
# one primary per page and language
prim = {}
for r in rows:
    if r["Primary/secondary"] == "Primary":
        k = (r["Target landing page"], r["Language"])
        assert k not in prim, "two primaries for " + str(k) + ": " + prim.get(k, "") + " / " + r["Keyword"]
        prim[k] = r["Keyword"]

COLS = list(rows[0].keys())
with open(OUT / "keyword-map.csv", "w", newline="", encoding="utf-8-sig") as f:
    w = csv.DictWriter(f, fieldnames=COLS); w.writeheader(); w.writerows(rows)

try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment
    wb = Workbook(); ws = wb.active; ws.title = "Keyword map"
    ws.append(COLS)
    for r in rows: ws.append([r[c] for c in COLS])
    for c in ws[1]: c.font = Font(bold=True, color="FFFFFF"); c.fill = PatternFill("solid", fgColor="7A4E26"); c.alignment = Alignment(wrap_text=True, vertical="top")
    widths = [34, 9, 13, 14, 26, 11, 44, 50, 70, 60, 14, 40]
    for i, wdt in enumerate(widths): ws.column_dimensions[chr(65 + i)].width = wdt
    for row in ws.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=True, vertical="top")
    ws.freeze_panes = "A2"; ws.auto_filter.ref = ws.dimensions
    wb.save(OUT / "keyword-map.xlsx")
    xlsx = True
except ImportError:
    xlsx = False

# the Markdown document
by_page = {}
for r in rows: by_page.setdefault(r["Target landing page"], []).append(r)
md = ["# Keyword map — www.madeingcc.org", "",
      "Made by `docs/seo/make-keyword-map.py` from the owner's SEO brief (2026-12-04) and the central registry `seo/meta.mjs`. "
      "Spreadsheet: `keyword-map.csv` / `keyword-map.xlsx` (the brief's 12 columns).", "",
      f"**{len(rows)} seed keywords**, each mapped to one target page; one primary keyword per page and language. "
      "**Search volume, difficulty and CPC are not given: no keyword tool was used, so every row is «Not yet validated».** "
      "Validate with Google Keyword Planner, Search Console (once verified) or another tool, and write the tool and date in the sheet.", "",
      "Priority follows the owner's table: very high = brand, industry/manufacturing, suppliers, procurement (and tenders); "
      "high = export, company registration, investment; medium = RFQ, trade. Country-specific keywords inherit the priority of their topic. "
      "Bahrain's keywords are deferred: its page is noindex until a national platform exists.", "",
      "## Summary by page", "", "| Target page | Keywords | Primary (AR / EN) | Priority mix |", "|---|---|---|---|"]
for url, rs in by_page.items():
    pr = " / ".join(x["Keyword"] for x in rs if x["Primary/secondary"] == "Primary") or "—"
    mix = ", ".join(f"{k}: {v}" for k, v in sorted({p: sum(1 for x in rs if x["Priority"] == p) for p in {x["Priority"] for x in rs}}.items()))
    md.append(f"| {url} | {len(rs)} | {pr} | {mix} |")
md += ["", "## All keywords", ""]
for url, rs in by_page.items():
    md += [f"### {url}", "", f"Title (AR/EN pages differ by language): {rs[0]['Suggested SEO title']}", "",
           f"Content: {rs[0]['Content recommendation']}", "", "| Keyword | Lang | Country | Intent | Category | P/S | Priority |", "|---|---|---|---|---|---|---|"]
    md += [f"| {x['Keyword']} | {x['Language']} | {x['Country']} | {x['Search intent']} | {x['Keyword category']} | {x['Primary/secondary']} | {x['Priority']} |" for x in rs]
    md.append("")
(OUT / "keyword-map.md").write_text("\n".join(md), encoding="utf-8")
print(f"{len(rows)} keywords → keyword-map.csv, keyword-map.md" + (", keyword-map.xlsx" if xlsx else " (openpyxl missing: no .xlsx)"))
