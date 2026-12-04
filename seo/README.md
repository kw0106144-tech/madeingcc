# seo/ — the SEO layer of www.madeingcc.org

The owner's SEO brief of 2026-12-04 (brand «صنع في الخليج / Made in GCC», GCC factories and manufacturers, suppliers, procurement;
then export, registration, investment; then RFQ and Gulf trade). The 3D room at `/` is a client-rendered canvas, so this folder
gives crawlers and visitors real HTML: content, links, metadata and structured data, in Arabic (default, RTL) and English (`/en/`, LTR).

`scripts/build-site.sh` runs it on the assembled site folder, after the scene and the app:

```bash
node seo/build.mjs site-dist     # writes the pages, the homepage head + summary, /en/, 404.html, sitemap.xml, robots.txt, _headers
node seo/check.mjs site-dist     # the checks below; exit 1 on any error
SCHEMA_ORG=schemaorg-current-https.jsonld node seo/check.mjs site-dist   # also every JSON-LD type/property against schema.org
node seo/shots.mjs site-dist <dir> [paths]   # screenshots at 390 and 1440 px (local review)
node seo/registry.mjs            # the registry as JSON (docs/seo/make-keyword-map.py reads it)
```

| File | What |
|---|---|
| `meta.mjs` | **The central metadata registry**: every public page (the homepage included) with its Arabic path (English = `/en` + path), title, description, H1, breadcrumb, index flag, sitemap priority, schema.org page type. Change a title or description here only |
| `countries.mjs` | The six countries: platform names, sites, assistants and fees word for word from `docs/zayed/system-prompt.md`; Bahrain has no platform (no name, link, figure or fee); the owner's identity and positioning lines |
| `content.mjs` | The page bodies, Arabic and English written for each language. Every number comes from `app/public/data/snapshot.json`, with its platform and date |
| `layout.mjs` | `<head>` (canonical, hreflang ar/en/x-default, Open Graph, Twitter, JSON-LD), header, breadcrumbs, footer, the inlined CSS (the room's desert-gold palette), analytics |
| `build.mjs` | Writes everything; the homepage's head is injected into the scene's static `index.html` (its old title/description/robots tags are removed: `scene/src/app/layout.tsx` sets none) together with a visually hidden summary (real H1/H2 and links; it shows as a panel when a keyboard user tabs into it), and `/en/index.html` is the same room in English (the room reads the `/en` path) |
| `register.mjs` | `/register/`: the plans grid, the "company data only" row and the six-step form (ES5 page script, strings per language), built like Made in UAE Gate's `/register`. Fees: the membership page's 4,000 · 10,000 · 25,000 · 50,000 · 100,000 AED a year + 5 % VAT; the server keeps its own table (`app/functions/_lib/register.js`, `app/test/register.test.mjs` checks both agree) |
| `check.mjs` | Titles and descriptions present and unique, one H1, canonical, reciprocal hreflang, sitemap URLs = built indexable pages, robots, internal links, JSON-LD (parses, expected types, no ratings/reviews/awards/addresses/sameAs), no Arabic in English pages and no English-only blocks in Arabic ones, image alt/width/height, outbound links only to the national platforms (registration CTAs = the snapshot's `/register` links), no Egypt |
| `analytics.json` | GA4, GTM, Search Console and Bing verification ids: **all empty**; nothing loads while they are empty |

## Pages

`/` and `/en/` (the room), `/about/`, `/countries/` and `/countries/{uae,saudi-arabia,qatar,oman,kuwait,bahrain}/`, `/industries/`,
`/suppliers-procurement/`, `/export-trade/`, `/investment-projects/`, `/membership/`, `/how-it-works/`, `/faq/` (FAQPage),
`/platform-facts/`, `/contact/`, `/register/` (Made in GCC's own packages and the six-step registration form, `register.mjs`; it posts
to the Pages Function `/api/register`, `app/functions/api/register.js`), each with its `/en/` twin. `/countries/bahrain/` is `noindex, follow` (and out of the sitemap)
until Bahrain's platform exists: set `index` in `meta.mjs` and give the country its platform in `countries.mjs` then.

Not made, on purpose: a GCC-wide directory (the directories are the national platforms'), a News & Insights hub (no reviewed
articles yet: `docs/seo/editorial-roadmap.md`), privacy and terms pages (they need the owner's legal text).

## Analytics

Fill `analytics.json` (public ids, never secrets) and push: `ga4_measurement_id` (G-…), `gtm_container_id` (GTM-…, then GA4 usually
lives inside GTM), `google_site_verification`, `bing_site_verification` (the meta-tag methods). Every CTA carries `data-track`
(`registration_click` for a national platform's `/register`, `platform_click` for a platform link) and `data-country`; a click pushes
`{event, country, link_url, page_lang}` to `window.dataLayer` and calls `gtag('event', …)` when GA4 is set. Completed registrations
happen on the national platforms and are not tracked here.

## Data refresh

The pages are rebuilt from the snapshot at every build: after `cd app && npm run snapshot`, the counts, dates and the sitemap's
`lastmod` of the data pages follow. The other pages' `lastmod` is the last commit that changed `seo/` text.
