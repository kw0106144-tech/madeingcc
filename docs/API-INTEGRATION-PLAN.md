# خطة الربط والتكامل — API integration plan

The rule for every source: **authorised only**. A source syncs only when `sources.authorisation` is filled in. It is one of:
- `first-party (owner)`: the owner's own platforms;
- `public domain`;
- a written authorisation reference.

Everything else is an outbound link. No scraping of protected sites. No bypassing of robots rules or WAF challenges. No downloaded
code is ever executed. Sync client user agent: `MadeInGCC-Sync/1.0 (+https://www.madeingcc.org/about/)`.

## 1. نظرة عامة — Sources at a glance

| # | Source | Owner | Authorisation | Method (phase) | Cadence |
|---|---|---|---|---|---|
| S1 | Made in Saudi Gate | owner | first-party | P1: public data files · P2: `/_export/gcc-v1.json` · P3: signed RFQ hand-off | daily + 6-hourly freshness check |
| S2 | Made in UAE Gate | owner | first-party | same | same |
| S3 | Made in Qatar Gate | owner | first-party | same (host `madeinqatargate.pages.dev` until madeinqatar.qa moves) | same |
| S4 | Made in Oman Gate | owner | first-party | same | same |
| S5 | Made in Kuwait Gate | owner | first-party | same | same |
| S6 | Made in Egypt Gate | owner | first-party | P2 export of verified companies + export markets | daily |
| S7 | GCC Tenders Gate | not confirmed | **none** | outbound link only | (none) |
| S8 | Official statistics (GCC-Stat https://www.gccstat.org/ and national statistics portals) | public bodies | per site terms | manual curated entries with source URL; an API only where the publisher offers one and its terms allow | when published |
| S9 | Natural Earth boundaries | public domain | public domain | build-time asset | on release |
| S10 | Official government tender portals | public bodies | not needed for links | **outbound links only.** Their notices reach GCC through S1–S5, which already cite them | (none) |
| S11 | Bahrain | (none) | (none) | «قريباً». When a Bahrain platform exists it joins as S1–S5 do | (none) |

## 2. المنصات الوطنية — S1–S5 in detail

### 2.1 What exists today (read from the repos on 2026-12-03)

All five run the same code base:
- `site.py` generator;
- `functions/_lib/*.js`;
- D1 schema in `schema/*.sql`;
- GitHub Actions `deploy-site.yml` (main only) and scheduled workflows (`member-daily`, `owner-report`, `rfq-followup`, `<advisor>-daily`, `firewall`, `dns-switch`).

| Interface | Path | Access | What it gives |
|---|---|---|---|
| Public data files | `/data/oldfac.js`, `factories.js`, `oldprod.js`, `oldtend.js`, `oldrfq.js`, `projects.js`, `real.js`, `registry.js`, `zones.js`, `regions.js` | Public GET | `window.X = <JSON>` globals. In the **built** site, `tools/opps_split.mjs` has already reduced tenders, RFQs, projects and awards to their teaser (details moved to `functions/_gen/opps.js`, never served) |
| Visitor lookup | `POST /api/<visitor>/lookup` (UAE `sheikha`, Saudi `fatima`, Qatar `maryam`, Oman `reem`, Kuwait `dana`) | Public (Anam tool) | `{section: factories\|products\|tenders\|rfqs\|projects\|news\|zones\|buyers, query, place, limit≤10, page, lang, include_closed}` → `{ok, section, total, page, has_more, text, results:[{id, open_url, …}]}`. Visitors get the teaser fields and `members_only: true`; a member's Bearer gets full records |
| Members' details | `GET/POST /api/opps` | Member Bearer + plan | Locked fields of the opportunities |
| Web-found opportunities | `GET /api/opps/web` | Public | Teaser list of `web_opps` (official source, future closing date) |
| Owner's live edits | UAE / Qatar / Oman / Kuwait `GET /api/overlay`; Saudi `/api/site/overlay.json` | Public | Published `/admin` edits (hide / fix an item) |
| RFQ intake | `POST /api/inquiries` (kind `rfq`, items table) | Public form (Turnstile / rate limits) | Ref `M<cc>-<yyyy>-<n>`, routing to matching members (`rfq_routes`), follow-up, quotes, PO, relay |
| Health | `GET /api/health` | Public | `{ok, <persona>: bool}` |

### 2.2 Authorised method, in three steps

**P1 (pilot, no change to the national repos): public data files, parsed and never executed.**
- `mgcc-sync` GETs each built `data/*.js` from the national host.
- It extracts the JSON literal after `window.<NAME>=` with a strict parser and rejects the file if anything other than one JSON
  value plus `;` follows.
- Files that contain code (`regions.js` is an IIFE; `projects.js` assigns several `MIG.*` values) are read by a per-file extractor
  that accepts only the known assignments. If a file does not match, it is a `parse` issue: nothing is imported and the previous
  rows are kept.
- Since the files on the live site are already the teaser, GCC can never leak members-only fields in P1.

**P2 (target): a versioned export written by each national build.** Add to each national repo (a PR per repo, owner merges):
- `tools/gcc_export.mjs`, run by `deploy/build.sh` after `opps_split.mjs`, writes `/_export/gcc-v1.json`:
  ```json
  { "schema": "gcc-v1", "country": "sa", "built": "2026-12-03T06:10:00Z", "site": "https://madeinsaudigate.com",
    "collections": { "companies": [ { "id": "sa-c-…", "name_ar": "…", "name_en": "…", "sector": "…", "region_code": "…",
      "listing": "member|public_source|verified", "products": ["…"], "url": "https://madeinsaudigate.com/factories/<slug>/",
      "source_url": "…", "updated": "…", "hash": "…" } ],
      "products": [], "tenders": [], "rfqs": [], "projects": [], "suppliers": [], "buyers": [], "awards": [], "zones": [] } }
  ```
- Teaser fields only, stable ids, a content hash per row, and the clean URL of the national page.
- The export is checked in the national CI by the same privacy check that guards the pages (no phone / e-mail / WhatsApp).
- The file is public (it holds only what the pages show) and is served with `Cache-Control: max-age=300`.
- Members-only fields are **not** exported unless the owner decides that GCC members may see them (open question). If he does, a
  second, server-to-server endpoint is needed: `GET /api/gcc/export?coll=&since=` with `Authorization: HMAC-SHA256` over
  method + path + timestamp using the secret `GCC_EXPORT_KEY`. It would hold a Cloudflare secret on both sides, a 5-minute clock
  window, and no browser access (`Origin` refused).

**P3: the journey hand-off (cross-border RFQ).**
- New national endpoint `POST /api/gcc/rfq`, HMAC-signed as above.
- It creates a normal national inquiry (`kind='rfq'`, `source='gcc'`, `page='https://www.madeingcc.org/rfq/'`), so the existing
  routing, follow-up, quote, PO, relay and rating all apply unchanged.
- It returns the national ref.
- Status flows back through a signed callback `POST https://www.madeingcc.org/api/hooks/national` with events `routed`, `quoted`,
  `accepted`, `po_issued`, `shipped`, `delivered`, `received`, `rated`. These events carry refs and states only: no prices to
  third parties, no contacts.
- GCC stores the events in `quotes` / `purchase_orders` (mirrors) and shows the buyer one timeline across countries.

**Lookup API use.** The assistant may call a national lookup live for freshness on a single question, but the GCC index (D1) is
the primary path. Live calls are rate-limited, with a 3 s timeout and a fallback to D1.

### 2.3 Cadence

- The national platforms run a daily content update: their repos show "Daily update: … news, … tenders, … RFQs" commits.
- `mgcc-sync` runs a **full sync per source once a day**, timed after the national daily builds (the times are set when the
  owner confirms the national schedules). It runs a **freshness check every 6 hours**: a HEAD / ETag check of the export or the data
  files, and a full sync only if the file changed.
- The overlay (owner edits) is checked hourly; a hidden item disappears on GCC within the hour.
- Tender and RFQ status is recomputed at read time from `closing_date` in the country's local day, so a notice never shows open after
  it closes.

### 2.4 Dedupe keys

These are listed in full in DATABASE_SCHEMA §5. In short:

| Collection | Key |
|---|---|
| companies | national id (P2) / old URL / slug |
| products | URL |
| tenders | country + issuer ref, else hash(title, entity, closing) |
| rfqs | national no |
| projects | national id |
| awards | ref or hash |
| buyers | agency id or norm(name) + country |

Cross-platform company clusters use norm(name_en) + country, or website domain + country.

### 2.5 Failure rules

| Event | Behaviour |
|---|---|
| HTTP error / timeout | Retry twice (30 s, 120 s); then `sync_runs.status='failed'` and keep all previous rows |
| Parse / schema error | Import nothing from that file; issue `parse` / `schema` |
| A collection shrinks by > 50 % | Refuse the run (`partial`) unless an admin confirms (the Egypt CI index rule) |
| A row with a contact | Drop the row; issue `privacy_reject`, recording the field name only, never the value |
| A row missing a required field | `status='unavailable'`; issue `missing_field` |
| Source stale > 48 h | `sources.status='failing'`; the country screen shows "last updated <date>" |

## 3. مصر — S6 Egypt → GCC export corridor

- **What exists:** the Egypt platform has its own Worker (`janna-lookup`), data files (`data/factories.js` = the companies verified
  by its team, `data/exportmap.js`, `/export/<market>/` pages) and an intel centre.
- **Method:** a P2-style export from the Egypt build. It contains the verified companies (name, sector, products, the Egypt profile
  URL) and the export-market entries that concern the six GCC countries.
- **Use on GCC:** `/export/egypt/` matches Egyptian sectors and products against open GCC demand (tender and RFQ teasers by
  sector).
- **What it never does:** contact anyone, or present an Egyptian company as a GCC member.
- **Cadence:** daily.

## 4. بوابة الخليج للمناقصات — S7 GCC Tenders Gate

- **What exists:** a live site at `gcctendersgate.org` with tenders, a companies directory, plans and legal pages. Its pages load
  their own static JSON (`/data/tenders.json`, `/data/companies.json`, `/data/platforms.json`). Its `robots.txt` disallows `/api/`.
- **Authorisation:** none. We have no repo, no API and no reuse terms. **Treat it as a reference and an outbound link only**, from
  `/platforms/` and the Tenders & Suppliers side ("more Gulf tenders on GCC Tenders Gate ↗").
- **To integrate later:** the operator gives written authorisation and an export (ideally the `gcc-v1` shape above). The sync then
  adds `source_id='gtg'` with `category` per tender type and dedupes against S1–S5 by `country + issuer ref`.

## 5. لوحة التكامل — Integration dashboard (`/admin/integrations/`)

Visible to the `owner`, `admin` and `data` roles. Read-only for `data`, except "ack issue".

### 5.1 Overview (one card per source)

```
┌ Made in Saudi Gate · sa.export ─────────────── ● OK ┐
│ Last sync   <time> (<age>)        v=built <time>      │
│ Rows        companies <n> · products <n> · tenders <n>│   ← from the last run, never typed
│ Changes     +<n> new · <n> changed · <n> removed      │
│ Failures <n>    Duplicates <n>    Missing fields <n>  │
│ Quality     <0..1>  ▁▂▃▅▇ (last 14 runs)              │
│ [Run now] [Pause] [View log] [Open issues (<n>)]      │
└───────────────────────────────────────────────────────┘
```

Status colours:
- **OK:** last run ok and fresh.
- **Stale:** more than 24 h since the last ok run.
- **Failing:** the last run failed, or the source is stale for more than 48 h.
- **Paused:** paused by an admin.
- **Link only:** S7, S10.
- **Planned:** S11.

### 5.2 Views

| View | Content |
|---|---|
| Sources | Table: source, country, method, authorisation, cadence, status, last ok, last run, quality; filter by country / status |
| Run log | `sync_runs` for a source: start, duration, version, in / new / changed / removed / rejected, duplicates, missing, error |
| Issues | `sync_issues` grouped by category (fetch, parse, schema, missing_field, duplicate, privacy_reject, stale, link) with the record key and field; actions **ack / mark fixed / ignore** (audited) |
| Duplicates | Clusters with more than one member: side-by-side fields; **merge** (sets `cluster_id`) or **keep apart**; audited, never deletes |
| Missing fields | Per table and field: count, and the share of rows; a link to the national admin to fix it at the source |
| Coverage | Country × collection matrix of row counts (computed), with «غير متاح» where a source has none |
| Freshness | Age of the newest record per country and collection; tenders closing in 7 days |

### 5.3 Actions and safety

- **Run now:** owner and admin only. It is rate-limited to one per source per 10 minutes and writes to `audit_log`.
- **Pause:** stops the scheduled run. The existing rows stay as they are.
- **Dry run:** fetches and validates, then reports the diff without writing.
- No action deletes data. Removal is `status='removed'` or `hidden`.

### 5.4 API (`functions/api/admin/integrations/*`)

| Method | Path | Does |
|---|---|---|
| GET | `/sources` | List the sources with their status |
| GET | `/sources/:id/runs?limit=` | The run log of one source |
| GET | `/issues?source=&category=&status=` | Filter the open issues |
| POST | `/sources/:id/run` | Start a run: `{dry_run}` |
| POST | `/sources/:id/pause` | Pause the scheduled run |
| POST | `/issues/:id/{ack\|fix\|ignore}` | Settle one issue |
| GET | `/duplicates` | List the clusters with more than one member |
| POST | `/duplicates/merge` | Merge a cluster (audited, never deletes) |
| GET | `/coverage` | The country × collection matrix |

All need a staff session with the matching permission (`sync.view`, `sync.run`, `sync.resolve`).

## 6. ما يحتاجه كل مستودع وطني — Changes needed in the national repos

Each item is one PR per repo. The owner merges, and nothing changes there without his OK.

1. `tools/gcc_export.mjs` + the step in `deploy/build.sh` + its privacy check (P2).
2. Stable ids in the data files (companies and products have none today; the page index `#N` is not stable).
3. (P3) `functions/api/gcc/rfq.js` + `GCC_EXPORT_KEY` secret + the status callback in `orders.js` / `mail-center.js`.
4. The «المنصات الدولية» card that links to `https://madeingcc.org` keeps working once the domain is attached (apex → www 301).
