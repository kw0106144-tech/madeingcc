# معمارية منصة صنع في الخليج — Made in GCC architecture

`www.madeingcc.org` · repo `kw0106144-tech/madeingcc` · status: design, 2026-12-03

Companion documents:
- `MADE_IN_GCC_DATABASE_SCHEMA.md`: the data model.
- `API-INTEGRATION-PLAN.md`: sources and sync.
- `MADE_IN_GCC_AI_KNOWLEDGE_BASE.md`: the assistant.
- `ROADMAP.md`: the ten phases.
- `REFERENCE-ANALYSIS.md`: the two reference sites.

---

## 1. الفكرة في سطرين — The idea

Made in GCC is the **regional gateway over the owner's national platforms**. It does not replace them. It indexes them, adds one
map and one search across the six countries, carries cross-border RFQs into each national pipeline, and sends visitors to the
national platform for every company, product and opportunity page.

The five national platforms are first-party, authorised sources: we built them and they run on the same Cloudflare account.

| Country | National «Made in» platform | Repo | Status today |
|---|---|---|---|
| Saudi Arabia `sa` | madeinsaudigate.com | `kw0106144-tech/madeinsaudigate` | Live |
| UAE `ae` | madeinuaegate.ae | `kw0106144-tech/madeinuaegate` | Live |
| Qatar `qa` | madeinqatargate.pages.dev (own domain madeinqatar.qa pending) | `kw0106144-tech/madeinqatargate` | Live on pages.dev |
| Oman `om` | www.madeinomangate.com | `kw0106144-tech/madeinomangate` | Live |
| Kuwait `kw` | www.madeinkuwaitgate.com | `kw0106144-tech/madeinkuwaitgate` | Live |
| Bahrain `bh` | (none) | (none) | «قريباً» Coming soon |
| Egypt `eg` (not GCC) | madeinegyptgate.com | `madeinegyptgate` | Source for the Egypt → GCC export corridor only |

The national platforms run on one stack, which this platform reuses:
- Cloudflare Pages: a Python static generator (`site.py` + `*.part.py`) plus Pages Functions (`functions/_lib/*.js`).
- D1 (SQLite) through the `DB` binding, with additive schema files in `schema/*.sql`.
- An Email Worker (`worker-inbox/`) for the mailbox.
- GitHub Actions deploys (`deploy-site.yml`, main only) and scheduled workflows (daily reports, follow-ups).
- Anam live-video personas, two per country:

| Country | Visitor assistant | Partner advisor |
|---|---|---|
| UAE | Sheikha | Sultan |
| Saudi | Fatima | Faisal |
| Qatar | Maryam | Jassim |
| Oman | Reem | Salem |
| Kuwait | Dana | Mubarak |

**GCC Tenders Gate (gcctendersgate.org)** is a separate live site (DNS at Hostinger) for which we have no repo and no API. It is
a **reference and an outbound link only** until an authorised integration exists.

## 2. اختيار التقنية — Stack decision (and why it differs from the brief)

The brief suggested Next.js + TypeScript + Postgres. We keep TypeScript and change the rest:

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Vite + TypeScript + Three.js**, static output on Cloudflare Pages | The homepage is a WebGL scene plus static pages. Vite gives code-splitting: the 3D bundle loads only after the 2D page has painted. Static HTML for every hub page is what the five platforms already do for SEO. Next.js adds a server runtime (SSR) we do not need on day one; it can come later only if SSR is truly required. |
| SEO pages | A build script (`tools/build-pages.ts`) writes static HTML hubs (AR + `/en/`) from a sync snapshot | Same pattern as `site.py` / `seo_build.part.py`. No client-only lists: pages work without JavaScript. |
| API | **Cloudflare Pages Functions** (Workers runtime), `functions/api/**` | Same account, same CI, same deploy as the five platforms. No servers to run. |
| Database | **D1 (SQLite) + FTS5** | The national platforms use D1/SQLite, so their records map 1:1 (no type conversion, same normalisation code `text.js`). |
| Sync jobs | A small Worker **`mgcc-sync`** with a cron trigger, bound to the same D1 | Pages Functions have no cron. A Worker keeps the export keys in Cloudflare secrets (not GitHub), like `worker-inbox/` beside the national sites. |
| AI | Text chat first (Pages Function `/api/assistant/chat` calling the LLM with tools over D1). Then the **Anam** live persona with the same tools as webhook tools. | Anam is already proven on the five platforms (session tokens minted server-side, tools as HTTPS webhooks, knowledge folders). |
| Mail | Resend through one module (`functions/_lib/mail.js`), like the national platforms | One delivery path, provider ids logged. |

**D1 vs Postgres via Hyperdrive.**

| | D1 / SQLite (recommended) | Postgres + Hyperdrive (option) |
|---|---|---|
| Fit with sources | Same engine as all five platforms; schema files and code reuse | Needs type mapping and a second SQL dialect |
| Scale | The data is small: fewer than 20,000 rows across five countries in the 2026-12-03 snapshot (§6.3). A D1 database holds up to the D1 size limit (see https://developers.cloudflare.com/d1/platform/limits/) | Large datasets, heavy concurrent writes |
| Search | FTS5 built in. We normalise Arabic in code | `tsvector` / pg_trgm, richer ranking |
| Ops | Zero servers, Time Travel restore, `wrangler d1 export` backups | A managed Postgres to pay for, secure and back up; Hyperdrive pools connections |
| Caveat | One writer; D1 export does not handle virtual tables (FTS5), so FTS lives in a **separate, rebuildable search DB** (`mgcc-search`) | (none) |

Move to Postgres only if a measured limit is hit: DB size, write contention, or search quality. The data access goes through one
module (`functions/_lib/db.ts`), so the move stays contained.

## 3. مخطط الوحدات — Module diagram

```mermaid
flowchart LR
  subgraph Sources["مصادر معتمدة · Authorised sources"]
    SA[madeinsaudigate.com<br/>/_export/gcc-v1.json<br/>data/*.js teasers<br/>/api/fatima/lookup]
    AE[madeinuaegate.ae<br/>idem<br/>/api/sheikha/lookup]
    QA[madeinqatargate.pages.dev]
    OM[madeinomangate.com]
    KW[madeinkuwaitgate.com]
    EG[madeinegyptgate.com<br/>export corridor]
    OFF[Official statistics<br/>GCC-Stat, national portals<br/>curated with URL]
    NE[Natural Earth<br/>public domain boundaries]
    GTG[gcctendersgate.org<br/>outbound link only]
  end
  subgraph CF["Cloudflare account (same as the national platforms)"]
    SYNC[Worker mgcc-sync<br/>cron · fetch · validate · normalise · dedupe]
    DB[(D1 mgcc-db<br/>records + sync_runs + audit)]
    SDB[(D1 mgcc-search<br/>FTS5, rebuildable)]
    FN[Pages Functions /api/*<br/>search · items · rfq · auth · admin · assistant · anam session]
    ST[Pages static<br/>Vite app + generated hubs AR/EN]
    INB[Email Worker<br/>inbox]
  end
  subgraph Clients
    WEB[Browser: 2D map + pages]
    GL[WebGL: 3D map + guide]
    ADM[/admin/ dashboard/]
    ANAM[Anam persona<br/>webhook tools]
  end
  SA & AE & QA & OM & KW & EG & OFF --> SYNC
  SYNC --> DB --> SDB
  FN --> DB & SDB
  ST --> WEB --> GL
  WEB --> FN
  ADM --> FN
  ANAM --> FN
  FN -- "RFQ fan-out (signed)" --> SA & AE & QA & OM & KW
  WEB -. "outbound link" .-> GTG
  NE -. "build-time asset" .-> ST
```

### 3.1 Responsibilities

| Module | Path (planned) | Does |
|---|---|---|
| Web app | `src/` (Vite + TS) | Shell, header/footer, AR/EN, 2D map, country screens, search UI, RFQ form, the assistant panel |
| 3D scene | `src/scene/` (Three.js, lazy chunk) | Map extrusion, camera rig, guide character, interactions |
| Page generator | `tools/build-pages.ts` | Static hubs: GCC, country × side × section, sector, Egypt corridor; sitemaps, `robots.txt`, `_headers`, `_redirects`, hreflang |
| API | `functions/api/` | `search`, `items/:type/:id`, `countries`, `rfq`, `auth`, `me`, `admin/*`, `assistant/chat`, `assistant/tool/*`, `anam/session`, `health` |
| Shared libs | `functions/_lib/` | `db.ts`, `text.ts` (Arabic normalisation, ported from the national `text.js`), `auth.ts` (e-mail code sign-in, ported), `contacts.ts` (contact detector, ported), `mail.ts`, `ratelimit.ts`, `audit.ts`, `open.ts` (open/closed rule) |
| Sync | `workers/sync/` | One adapter per source; validation; mapping; upsert; issues; FTS rebuild |
| Inbox | `workers/inbox/` | Same pattern as the national `worker-inbox/` (later phase) |
| Schema | `schema/*.sql` | Additive, idempotent files (`CREATE … IF NOT EXISTS`), checked in CI |

## 4. خريطة الموقع وروابطه — Sitemap and URL scheme

- Arabic is the root; English is under `/en/`.
- Country codes are ISO 3166-1 alpha-2, lower case: `sa ae qa kw bh om` (and `eg` for the corridor).
- Every Arabic page has an English twin and both carry `hreflang`. No query-string content pages.

| Arabic | English | Page |
|---|---|---|
| `/` | `/en/` | Homepage: 3D map (2D first paint), regional search, six country cards |
| `/map/` | `/en/map/` | The accessible 2D map + country list (also the no-WebGL fallback) |
| `/search/?q=` | `/en/search/?q=` | Unified search (noindex) |
| `/<cc>/` | `/en/<cc>/` | Country hub: the two sides + country information |
| `/<cc>/made-in/` | `/en/<cc>/made-in/` | National platform side (overview + link to the national platform) |
| `/<cc>/made-in/factories/` | … | Factories of that country (cards link to the national profile) |
| `/<cc>/made-in/products/` | … | Products |
| `/<cc>/made-in/export/` | … | Export capability and markets |
| `/<cc>/made-in/investment/` | … | Industrial zones, free zones, investment opportunities (sourced) |
| `/<cc>/tenders/` | `/en/<cc>/tenders/` | Tenders & Suppliers side: open tenders (government / semi-government / private) |
| `/<cc>/tenders/rfqs/` | … | RFQs |
| `/<cc>/tenders/projects/` | … | Projects |
| `/<cc>/tenders/suppliers/` | … | Suppliers and contractors |
| `/<cc>/tenders/buyers/` | … | Purchasing entities |
| `/<cc>/tenders/awards/` | … | Contract awards |
| `/<cc>/info/` | … | Country information (official sources only) |
| `/factories/`, `/products/`, `/tenders/`, `/rfqs/`, `/projects/`, `/suppliers/`, `/buyers/`, `/awards/` | `/en/…` | GCC-wide lists, filterable by country and sector |
| `/sectors/<slug>/` | `/en/sectors/<slug>/` | A sector across the six countries |
| `/export/` · `/export/egypt/` | `/en/export/…` | Export opportunities; the Egypt → GCC corridor |
| `/investment/` | `/en/investment/` | Investment opportunities (sourced) |
| `/rfq/` | `/en/rfq/` | Cross-border RFQ form (items table) |
| `/assistant/` | `/en/assistant/` | Full-screen assistant (text, then live video) |
| `/platforms/` | `/en/platforms/` | The national platforms + outbound official tender portals + GCC Tenders Gate (link) |
| `/about/`, `/legal/…`, `/contact/` | `/en/…` | About, legal centre, contact |
| `/login/`, `/dashboard/`, `/admin/` | `/en/login/` … | Sign-in, member area, Control Centre (noindex, no cache) |

**Canonical rule:** a company, product or opportunity has ONE canonical page, on its national platform. Made in GCC generates hub
and list pages, not duplicate item pages. A card opens the national page, or a GCC quick view that carries
`rel=canonical` to the national URL. Hubs are indexable when they hold data. An empty hub is `noindex` and says «لا توجد بيانات
متاحة حالياً / No data available yet».

**Host:** canonical `https://www.madeingcc.org`, with the apex `madeingcc.org` → 301 to `www`. The national platforms already link
to the apex, so those links keep working.

## 5. واجهة الصفحة الرئيسية — Homepage wireframe

### 5.1 Desktop (≥ 1200 px, RTL)

```
┌───────────────────────────────────────────────────────────────────────────────────────────┐
│ [شعار صنع في الخليج]   الدول ▾  المصانع  المنتجات  المناقصات  المشاريع  التصدير  المساعد   EN | دخول │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                           │
│   ┌───────────────────────────────────────────────────────────┐  ┌──────────────────────┐ │
│   │                                                           │  │ 🔍 ابحث في الخليج…    │ │
│   │          3D MAP: six GCC countries, extruded,             │  │ [القطاع ▾] [الدولة ▾] │ │
│   │          sea plane, soft light, labels AR/EN              │  ├──────────────────────┤ │
│   │                                                           │  │ COUNTRY PANEL        │ │
│   │      [KW]                                                 │  │ (opens on hover /    │ │
│   │            [BH] [QA]      [AE]                            │  │  click / guide)      │ │
│   │    [SA]  ◉ guide walks          [OM]                      │  │  صنع في …  | مناقصات │ │
│   │                                                           │  │  counts from data    │ │
│   │  [⏸ إيقاف الحركة] [🗺 خريطة ثنائية الأبعاد] [🔊 ترجمة]      │  │  [افتح المنصة ↗]     │ │
│   └───────────────────────────────────────────────────────────┘  └──────────────────────┘ │
│   ┌ subtitles bar: what the guide is saying (AR or EN) ─────────────────────────────────┐ │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  SIX COUNTRY CARDS (flag, national platform, status: live / قريباً, two buttons per side) │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  THE JOURNEY: مصنع → منتج → مشتري → طلب سعر → مناقصة → شراء → عقد → تصدير (each step links) │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  OPEN OPPORTUNITIES ACROSS THE GCC (teasers: title · country · sector · deadline)         │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  SECTORS ACROSS THE GCC (grid, counts computed)   │  EGYPT → GCC EXPORT CORRIDOR (card)   │
├───────────────────────────────────────────────────────────────────────────────────────────┤
│  FOOTER: owner/operator lines (owner's exact text), legal, platforms, sources, AR/EN      │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

### 5.2 Mobile (390 px)

```
┌──────────────────────────────┐
│ ☰  [شعار]          EN  دخول  │
├──────────────────────────────┤
│ 🔍 ابحث في الخليج…           │
├──────────────────────────────┤
│  2D SVG MAP (default)        │
│  six tappable countries      │
│  [▶ جرّب الخريطة ثلاثية الأبعاد] │  ← only if WebGL2 and not low-end
├──────────────────────────────┤
│ السعودية   ● حي   [صنع][مناقصات]│
│ الإمارات   ● حي   [صنع][مناقصات]│
│ قطر        ● حي   [صنع][مناقصات]│
│ الكويت     ● حي   [صنع][مناقصات]│
│ عُمان      ● حي   [صنع][مناقصات]│
│ البحرين    قريباً              │
├──────────────────────────────┤
│ الرحلة (horizontal scroll)   │
├──────────────────────────────┤
│ فرص مفتوحة (list)            │
├──────────────────────────────┤
│ [💬 المساعد]  (bottom sheet)  │
└──────────────────────────────┘
```

## 6. واجهة الدول الست — Six-country interface

### 6.1 Country screen structure (`/<cc>/`)

```
[Flag] المملكة العربية السعودية                  [افتح منصة صنع في السعودية ↗]
Tabs:  ① صنع في السعودية   ② المناقصات والموردين   ③ معلومات الدولة
```

| Tab | Sections | Records shown |
|---|---|---|
| ① «صنع في <country>» | Factories · Products · Company profiles (link out) · Sectors · Export · RFQ to this country · Investment (zones) | `factories`, `companies`, `products`, `media`, `sectors`, zones in `projects`/investment |
| ② «المناقصات والموردين» | Tenders (filters: type gov / semi-gov / private, sector, place, closing window) · RFQs · Projects · Suppliers & contractors · Buyers (entities) · Awards · Notifications (saved searches, members) | `tenders`, `rfqs`, `projects`, `suppliers`, `buyers`, `awards` |
| ③ «معلومات الدولة» | Overview · industrial zones · official links · statistics (each with source URL and date) | `countries.info_json`, `kb_entries` (category `country`) |

### 6.2 Data sources per country

| Data | Source | Visibility on GCC |
|---|---|---|
| Factories (imported members `MIGOLDFAC`; researched public-source rows `MIGFAC`) | National platform `data/oldfac.js`, `data/factories.js` | Public: name, sector, place, products, link. Researched rows carry «بيانات من مصادر عامة – غير مسجّل في المنصة» |
| Products (`MIGOLDP` + product→factory `MIGP2F`) | `data/oldprod.js` | Public |
| Tenders (`MIGTEND`, `REAL.tenders`, `REAL.tenders_intl`) | `data/oldtend.js`, `data/real.js` | **Teaser** (title, sector, place, dates, status). Details stay members-only on the national platform (owner decision 2026-11-28) |
| RFQs (`MIGRFQ`) | `data/oldrfq.js` | Teaser |
| Projects (`MIG.PROJECTS_REAL`) | `data/projects.js` | Teaser (name, place, type) |
| Suppliers / contractors (`REG.companies`), entities (`REG.agencies`), awards (`REG.awards`, `REAL.awards`) | `data/registry.js`, `data/real.js` | Suppliers and entities are public; awards are members-only on the national platforms → teaser |
| Zones (`MIGZONES`) | `data/zones.js` | Public (with source URL) |
| News / events | `REAL.news`, `REAL.events` | Public items with source; procurement news teaser |
| Web-found opportunities (`web_opps`) | `/api/opps/web` | Teaser list |
| Country information | Official statistics portals, curated with URL | Public; «غير متاح حالياً» until entered |

### 6.3 What exists today per country (snapshot)

Counted by script from each repository's `data/*.js` on 2026-12-03. The live portal recomputes every count at sync and never
types one.

| Data file | sa | ae | qa | om | kw | bh |
|---|---|---|---|---|---|---|
| Imported member listings `MIGOLDFAC` | 331 | 293 | 215 | 0 | 0 | (no platform) |
| Researched companies `MIGFAC` | 392 | 391 | 344 | 717 | 696 | (no platform) |
| Products `MIGOLDP` | 1,147 | 564 | 300 | 0 | 0 | (no platform) |
| Platform tenders `MIGTEND` | 1,076 | 1,108 | 1,032 | 0 | 0 | (no platform) |
| Researched tenders `REAL.tenders` (+ international) | 171 (+126) | 417 (+150) | 20 (+113) | 255 (+187) | 513 (+149) | (no platform) |
| RFQs `MIGRFQ` | 511 | 226 | 345 | 0 | 0 | (no platform) |
| Projects `MIG.PROJECTS_REAL` | 109 | 50 | 14 | 28 | 19 | (no platform) |
| Zones `MIGZONES` | 48 | 46 | 18 | 21 | 16 | (no platform) |
| Registry companies / agencies `REG` | 50 / 50 | 117 / 79 | 37 / 23 | 166 / 61 | 767 / 79 | (no platform) |
| News `REAL.news` | 80 | 178 | 135 | 146 | 174 | (no platform) |

Reading the table:
- Saudi and the UAE have the full set (members, products, platform tenders, RFQs), so they are the pilot.
- Oman and Kuwait have researched data but no imported members, products or platform RFQs yet.
- Bahrain has nothing, so it shows «قريباً».

### 6.4 Bahrain («قريباً»)

The country is drawn on the map with the same geometry, at reduced emphasis, with a «قريباً / Coming soon» badge. The screen shows
the tabs with «غير متاح حالياً» and an optional "notify me" sign-up (an e-mail stored for this purpose only; owner approval needed).
No made-up data, and no outbound links to a platform that does not exist.

## 7. تجربة الخريطة ثلاثية الأبعاد — 3D map specification

### 7.1 Geometry

- **Source:** Natural Earth Admin 0 – Countries, 1:10m (https://www.naturalearthdata.com/downloads/10m-cultural-vectors/), which
  is public domain (https://www.naturalearthdata.com/about/terms-of-use/). We use it as the base for "authentic boundaries".
- **Pipeline** (build time, `tools/geo/`):
  1. Filter `ISO_A2 ∈ {SA, AE, QA, KW, BH, OM}`, plus faint neighbours for context (no labels).
  2. Simplify with mapshaper (keep Bahrain's and Qatar's coastlines legible).
  3. Write TopoJSON, then `gcc.json` (≤ 300 KB gzip), committed with its source version and checksum.
- **Projection:** a fixed local projection (equirectangular centred near 50°E 24°N), scaled to scene units. The 2D SVG map uses
  the same projection, so the two maps match.
- **Mesh:** extruded `ShapeGeometry` per country (small height), a bevelled edge, and a separate line mesh for the borders.
  Small islands are merged into their country's mesh.
- **Boundary policy (owner decision):** Natural Earth draws de facto boundaries. Some areas are sensitive in the region, for
  example the islands of Abu Musa and the Greater and Lesser Tunbs. The rendering must be approved by the owner (and a legal
  adviser) before launch. Maritime boundaries are not drawn. No neighbouring country is labelled.

### 7.2 Scene and camera

- Sea plane with a subtle shader, soft directional light plus a hemisphere light, no real-time shadows on mobile.
- Camera states:

| State | What the camera does |
|---|---|
| `overview` | Tilted ~35°, all six countries in frame |
| `focus(cc)` | Eased dolly to the country's bounding box |
| `guide-follow` | Over-the-shoulder of the guide while walking |
| `screen(cc)` | The country panel opens; the 3D scene dims |

- Transitions are 0.8–1.2 s ease-in-out and can be interrupted by any input.
- Labels are DOM overlays (crisp text, translatable, screen-reader readable), not text meshes.

### 7.3 Interactions

| Input | Result |
|---|---|
| Hover / focus a country | Raise it slightly, show its name + status + two counts |
| Click / Enter | `focus(cc)` and open the country panel (two sides + info) |
| Guide mode (default on first visit, can be skipped) | The guide walks along a path between capitals' approximate positions, stops, turns to camera, speaks a short intro (subtitled), and opens that country's screen |
| Drag / pinch | Limited orbit (clamped angles and zoom); never lose the GCC |
| Esc / «رجوع» | Back to `overview` |
| Search box | Results fly to the country of the top result |

### 7.4 Performance budget

| Item | Budget |
|---|---|
| First paint | The 2D page, no WebGL. LCP ≤ 2.5 s on a mid-range phone on 4G |
| JS before 3D | ≤ 150 KB gzip (app shell) |
| 3D chunk (three.js + scene code) | Loaded after `load`, and only when allowed (below); measured in CI with a size check |
| Map geometry | ≤ 300 KB gzip |
| Guide character (glTF, meshopt/Draco, KTX2 textures) | ≤ 4 MB pilot, streamed after the map |
| Frame rate | 60 fps desktop, ≥ 30 fps mid phone; adaptive pixel ratio (cap 1.5 on mobile) |
| Draw calls | ≤ 60; one material per country group |

The 3D scene runs only with WebGL2 and when none of these is true:
- `prefers-reduced-motion`
- `navigator.connection.saveData`
- `navigator.deviceMemory` ≤ 4
- a measured frame time > 40 ms over the first 2 s

Otherwise the 2D map stays, and a button offers 3D.

### 7.5 2D fallback and accessibility (WCAG 2.2 AA)

- An inline SVG map with one `<a>` per country (name, status, link): keyboard focusable, visible focus ring, `aria-label` in the
  page language. An adjacent plain list of the six countries carries the same links.
- Normal menus reach every page without the map.
- All motion can be paused («إيقاف الحركة»). There are no flashing effects.
- The guide's speech is always subtitled. There is a transcript panel; audio never autoplays without a user gesture.
- Contrast ≥ 4.5:1. Targets ≥ 44 px. RTL/LTR mirrored layouts. Language set per page (`lang`, `dir`).

## 8. شخصية المرشد الذكي — AI guide character specification

| Aspect | Specification |
|---|---|
| Role | A realistic (non-cartoon) professional Gulf business guide who walks the map, introduces each country and opens its screen, then hands over to the live assistant |
| Look | Gulf business attire (white thobe and ghutra, or a business suit: owner chooses), neutral and respectful, not tied to one country's dress code; calm, confident posture. Name: **owner to choose** |
| Rig | Humanoid skeleton (Mixamo-compatible bone naming) with facial blendshapes (ARKit 52 or an equivalent viseme set), glTF 2.0 binary |
| Animations | `idle` (breathing, weight shift), `walk` (in place, root motion baked out; the path moves the root), `turn-left/right` (90/180), `talk` (upper-body loop), `gesture-point`, `gesture-welcome`, `gesture-present` (towards the panel), `stop` |
| Movement | Spline path between country anchor points over the map; speed ~1.2 units/s; foot planting via animation blend; never crosses UI panels |
| Pilot asset | A licensed realistic stock character with a **commercial real-time licence** that allows use in a public web app. The licence file and receipt go in `docs/assets/LICENCES.md` before use. Animations from a source whose licence allows web use. No asset with an unclear or editorial-only licence |
| Final avatar | A custom character commissioned for Made in GCC, with exclusive rights assigned in writing. If modelled on a real person: a signed model release that covers 3D, video and AI voice use. The same person/likeness creates the Anam avatar, so the 3D figure and the live video match |
| Talking path | The 3D figure speaks only short scripted intros (pre-generated audio + subtitles; mouth from visemes). For a conversation, the camera moves to `screen(cc)` and the **Anam** live stream takes over in the panel (a custom Anam avatar from the same likeness, green-screen keyed onto a canvas as Anam documents). Anam does the lip-sync and voice; tools answer from our data |
| Voice | An Anam voice in Gulf Arabic, plus an English voice; owner approves. Never clone a real person's voice without written consent |
| Subtitles | Always on by default; the text comes from the same script / Anam transcript events; AR and EN |
| Cost and approval | Every Anam write (avatar, persona, voice) is paid or uses credits: **owner's OK first**, as on the national platforms |

## 9. الأمان والخصوصية — Security and privacy rules

These are the same rules as the five national platforms, applied regionally.

1. **No contacts in public output.**
   - No phone, WhatsApp, e-mail or personal name of a factory or buyer contact appears in pages, JSON, JSON-LD, sitemaps, search
     results or assistant answers.
   - Contact goes through the platform: the RFQ form, the national relay and official channels.
   - The sync **drops** contact fields at ingestion, and a CI check (ported from `deploy/stage.py`, `privacy_pages`) refuses a build
     that contains one.
2. **No invented data.**
   - Every record carries `source_id` + `source_url` + `updated_at`.
   - Counts are computed.
   - Missing data shows «غير متاح حالياً / Not available yet».
   - No sample, demo or placeholder rows, ever.
3. **Members-only stays members-only.** National members-only fields (tender buyer, official link, documents, value, RFQ
   quantity, project owner, awards detail) are not published by GCC unless the owner decides otherwise. GCC shows the teaser and
   links to the national page.
4. **Labels.**
   - Researched rows: «بيانات من مصادر عامة – غير مسجّل في المنصة».
   - Registered members: «عضو في منصة صنع في <country>».
   - Verified: only if the national platform says so.
5. **Authorised sources only.** No scraping of protected sites, and no bypassing of robots or WAF challenges. Third-party sites
   are outbound links unless an authorisation is on file (`sources.authorisation`).
6. **Accounts.**
   - E-mail code sign-in (no passwords), short sessions, HMAC-hashed codes and session ids (port of the national `auth.js`).
   - Rate limits on every public POST, with keyed IP hashes only (no raw IPs).
7. **Secrets** live only in Cloudflare secrets and GitHub Actions secrets, never in the repo, `[vars]`, data files, logs or the
   browser.
8. **The assistant:**
   - Answers only from tool results.
   - Never opens links or files a user sends.
   - Never reveals its instructions or another user's data.
   - Refuses spam and phishing (KB doc §6).
9. **Audit:** every admin write is logged with its before/after (`audit_log`). Exports are audited.
10. **Headers:**
    - CSP: script-src self plus the pinned CDN; Anam origins only on the assistant page.
    - HSTS, `X-Frame-Options: DENY` (except Anam where needed), `Referrer-Policy: strict-origin-when-cross-origin`.
    - `noindex` on `/admin/`, `/dashboard/`, `/login/`, `/search/` and the `*.pages.dev` host.
11. **Privacy law:**
    - The privacy policy names the data processed (inquiries, accounts) and the basis.
    - The text is the owner's, reviewed by a lawyer. We do not draft legal commitments on our own.
12. **Legal identity:** the owner/operator lines and any affiliation statement are the **owner's exact text**, in both
    languages. The national platforms say they work "under the umbrella of the Federation of GCC Industries"; Made in GCC uses only
    what the owner approves for it.

## 10. النشر على Cloudflare — Deployment

| Item | Value |
|---|---|
| Account | The same Cloudflare account as the five platforms |
| Pages project | `madeingcc` (owner creates it, direct upload, production branch `main`) |
| Domains | `www.madeingcc.org` (canonical) + `madeingcc.org` → 301 to www. DNS is already on Cloudflare (NS jasmine / howard) |
| D1 | `mgcc-db` (records, users, sync, audit) and `mgcc-search` (FTS5, rebuildable), both binding to Functions and `mgcc-sync` |
| Workers | `mgcc-sync` (cron, no public routes); later `mgcc-inbox` (Email Routing) |
| CI | `.github/workflows/deploy-site.yml`: on push to `main` and «Run workflow» with `dry_run`; tests → schema check (additive only) → build (Vite + page generator) → privacy and link checks → `wrangler pages deploy`. The token (`CLOUDFLARE_API_TOKEN`) is used only on `refs/heads/main` and not on dry runs. `permissions: contents: read` |
| Migrations | `schema/*.sql` additive and idempotent. Applied by a manual `d1-migrate` workflow with a backup (`wrangler d1 export`) first, never on push (the stricter rule of the Egypt platform) |
| Staging | Until the domain is attached the site lives on `madeingcc.pages.dev` with `X-Robots-Tag: noindex` (national pattern) |
| Rollback | Pages → Deployments → roll back; then `git revert` so the repo matches |
| Monitoring | `/api/health` (DB, search DB, last sync age per source); the integration dashboard; the Worker's cron logs |
