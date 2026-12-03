# قرارات المالك — Owner decisions (2026-12-03)

The owner's answers to the five open questions at the end of `ROADMAP.md`. They override any recommendation in the other docs.

| # | Question | Decision |
|---|---|---|
| 1 | Members-only on GCC | **Members only.** Tenders, RFQs, projects, procurement and awards show a teaser; the details are for members only, like on the national platforms. |
| 2 | Membership | **Made in GCC has its own plans, the same as Made in UAE's, with «الخليج / GCC» in place of «الإمارات / UAE».** Source: `madeinuaegate/config/plans.json` (profile 4,000 · basic 10,000 · premium 25,000 · core partner 50,000 · strategic partner 100,000 AED a year, VAT not included, 5 % on the invoice; the same gates: tenders/RFQ/products/awards/winners/projects/procurement/leads at basic, intl at premium, radar/export at core partner). The GCC copy becomes `config/plans.json` here, with its texts changed only from UAE to GCC. |
| 3 | Identity text | **Yes: the same lines as Made in UAE, with GCC in place of UAE.** Umbrella, word for word from madeinuaegate (`about.part.py`): «تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي». Operator, word for word from madeinuaegate (`legal.part.py`): «المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي» / "Operator: ETENDER GATE PORTAL CO. L.L.C, Dubai, United Arab Emirates". Any other legal line still needs the owner's exact words. |
| 4 | GCC Tenders Gate | **It is the owner's platform.** Its data may be pulled directly as a first-party source (its public JSON files first, then an export from its own code once that repository is attached). |
| 5 | Map and guide | **Approved:** the boundary rendering of `MADE_IN_GCC_ARCHITECTURE.md`, the guide's look and name as proposed there, and the Anam cost of a live GCC guide persona. Every Anam write is still logged with a rollback, as on the national platforms. |
