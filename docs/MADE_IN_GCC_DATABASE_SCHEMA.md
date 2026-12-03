# مخطط قاعدة البيانات — Made in GCC database schema

**Engine:**
- D1 (SQLite): database `mgcc-db`, binding `DB`.
- A second D1 `mgcc-search` (binding `SEARCH`) holds only the FTS5 index. It is rebuilt from `mgcc-db`, so the main database
  stays exportable. D1 export does not handle virtual tables; verify against the D1 docs when building.

**Files:** `schema/*.sql`.
- Every statement is additive and idempotent (`CREATE … IF NOT EXISTS`, `INSERT OR IGNORE`).
- A column added later goes in its own file (`ALTER TABLE … ADD COLUMN` alone, so a re-run fails visibly).
- No `DROP` / `DELETE` / `UPDATE` in schema files.

## 1. القواعد الموحّدة — Standard columns

Every content record carries the same provenance block, so any row can answer "where is this from and how fresh is it":

| Column | Type | Meaning |
|---|---|---|
| `id` | TEXT PK | `<cc>:<type>:<source key hash 12>` (stable across syncs) |
| `country` | TEXT NOT NULL → `countries.code` | `sa ae qa kw bh om`, `eg` for the corridor, `gcc` for regional records |
| `category` | TEXT NOT NULL | The record's kind inside its table (e.g. `factory`, `tender:government`, `rfq`, `news`), or a sector slug where noted |
| `source_id` | TEXT NOT NULL → `sources.id` | Which authorised source delivered it |
| `source_url` | TEXT NOT NULL DEFAULT '' | The page that proves it: the national platform's page, or the official page the national platform cites (members-only links are kept with `visibility = 'members'`) |
| `source_key` | TEXT NOT NULL | The dedupe key inside its source (§5) |
| `updated_at` | TEXT NOT NULL | ISO time the source says it changed (or the first sync time that saw the change) |
| `status` | TEXT NOT NULL | Table-specific (`active`, `open`, `closed`, `hidden`, `unavailable`, `removed`, …) |
| `visibility` | TEXT NOT NULL DEFAULT 'public' | `public` · `members` · `admin` (what the API may return to whom) |
| `content_hash` | TEXT NOT NULL DEFAULT '' | sha256 of the normalised payload (change detection) |
| `first_seen_at`, `last_seen_at` | TEXT | Sync bookkeeping (a row missing from a full sync gets `status='removed'`; it is never deleted) |
| `sync_run_id` | INTEGER | The run that last wrote it |
| `created_at` | TEXT NOT NULL | (none) |

System tables carry the same block where it is meaningful:
- `users`, `roles`: `country` = home country or `gcc`; `source_id` = `local`.
- `audit_log` and `sync_runs` are append-only logs.

**Not stored anywhere public:** phone, WhatsApp or e-mail of any company or buyer. The only addresses in this database are the
platform's own users' and RFQ senders' e-mails (`users`, `inquiries`), which have `visibility = 'admin'` and never reach a public
response.

## 2. مخطط العلاقات — ER diagram

```mermaid
erDiagram
  countries ||--o{ platforms : has
  platforms ||--o{ sources : exposes
  sources ||--o{ sync_runs : runs
  sync_runs ||--o{ sync_issues : finds
  countries ||--o{ companies : located
  sectors ||--o{ companies : classifies
  companies ||--o{ factories : operates
  companies ||--o{ products : makes
  factories ||--o{ products : produces
  companies ||--o{ suppliers : "acts as"
  companies ||--o{ media : shows
  products ||--o{ media : shows
  buyers ||--o{ tenders : issues
  buyers ||--o{ rfqs : issues
  buyers ||--o{ projects : owns
  tenders ||--o{ awards : "awarded as"
  companies ||--o{ awards : wins
  users ||--o{ inquiries : sends
  inquiries ||--o{ quotes : receives
  quotes ||--o| purchase_orders : "accepted as"
  users ||--o{ user_roles : has
  roles ||--o{ user_roles : grants
  users ||--o{ audit_log : writes
  kb_entries }o--|| sources : "sourced from"
```

## 3. DDL — `schema/core.sql`

```sql
-- Made in GCC — D1 mgcc-db. Additive and idempotent only.
PRAGMA foreign_keys = ON;

-- ───────── reference ─────────
CREATE TABLE IF NOT EXISTS countries (
  code          TEXT PRIMARY KEY CHECK (code IN ('sa','ae','qa','kw','bh','om','eg','gcc')),
  is_gcc        INTEGER NOT NULL DEFAULT 1,
  name_ar       TEXT NOT NULL,
  name_en       TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'soon' CHECK (status IN ('live','soon','corridor','region')),
  sort          INTEGER NOT NULL DEFAULT 0,
  accent        TEXT NOT NULL DEFAULT '',          -- UI accent colour from the national platform
  info_json     TEXT NOT NULL DEFAULT '{}',        -- curated facts: [{k, value, unit, source_url, as_of}] — only with a source
  category      TEXT NOT NULL DEFAULT 'country',
  source_id     TEXT NOT NULL DEFAULT 'local',
  source_url    TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL,
  created_at    TEXT NOT NULL
);
INSERT OR IGNORE INTO countries (code,is_gcc,name_ar,name_en,status,sort,updated_at,created_at) VALUES
 ('sa',1,'المملكة العربية السعودية','Saudi Arabia','live',1,'2026-12-03','2026-12-03'),
 ('ae',1,'الإمارات العربية المتحدة','United Arab Emirates','live',2,'2026-12-03','2026-12-03'),
 ('qa',1,'قطر','Qatar','live',3,'2026-12-03','2026-12-03'),
 ('kw',1,'الكويت','Kuwait','live',4,'2026-12-03','2026-12-03'),
 ('om',1,'سلطنة عُمان','Oman','live',5,'2026-12-03','2026-12-03'),
 ('bh',1,'البحرين','Bahrain','soon',6,'2026-12-03','2026-12-03'),
 ('eg',0,'مصر','Egypt','corridor',90,'2026-12-03','2026-12-03'),
 ('gcc',1,'دول مجلس التعاون','GCC','region',0,'2026-12-03','2026-12-03');

CREATE TABLE IF NOT EXISTS platforms (
  id            TEXT PRIMARY KEY,                  -- 'made-in-sa', 'made-in-ae', …, 'gcc-tenders-gate'
  country       TEXT NOT NULL REFERENCES countries(code),
  category      TEXT NOT NULL CHECK (category IN ('made_in','tenders','official_portal','reference')),
  name_ar       TEXT NOT NULL, name_en TEXT NOT NULL,
  base_url      TEXT NOT NULL,                     -- canonical host (outbound links)
  owned         INTEGER NOT NULL DEFAULT 0,        -- 1 = the owner's own platform (first-party)
  status        TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','pending_domain','soon','link_only','paused')),
  source_id     TEXT NOT NULL DEFAULT 'local',
  source_url    TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL, created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sources (
  id              TEXT PRIMARY KEY,                -- 'sa.export', 'ae.lookup', 'eg.export', 'stats.gccstat', 'geo.naturalearth'
  platform_id     TEXT REFERENCES platforms(id),
  country         TEXT NOT NULL REFERENCES countries(code),
  category        TEXT NOT NULL CHECK (category IN ('national_export','national_public_files','national_api','official_stats','geo','manual','reference')),
  method          TEXT NOT NULL,                   -- 'GET json', 'GET js-data (parsed, never executed)', 'POST lookup', 'manual'
  endpoint        TEXT NOT NULL DEFAULT '',
  authorisation   TEXT NOT NULL DEFAULT '',        -- 'first-party (owner)', 'public domain', or the written authorisation ref; empty = may NOT sync
  cadence         TEXT NOT NULL DEFAULT 'daily',
  collections     TEXT NOT NULL DEFAULT '[]',      -- JSON list: ["factories","products","tenders",…]
  status          TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','failing','link_only','planned')),
  last_ok_at      TEXT NOT NULL DEFAULT '',
  last_run_id     INTEGER,
  source_url      TEXT NOT NULL DEFAULT '',
  updated_at      TEXT NOT NULL, created_at TEXT NOT NULL
);
-- 'local' = rows the platform itself creates (forms, accounts, editors' entries); the national sources are seeded by schema/sources.sql
INSERT OR IGNORE INTO sources (id, country, category, method, authorisation, cadence, status, updated_at, created_at)
VALUES ('local', 'gcc', 'manual', 'manual', 'first-party (owner)', 'on write', 'active', '2026-12-03', '2026-12-03');

CREATE TABLE IF NOT EXISTS sync_runs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id     TEXT NOT NULL REFERENCES sources(id),
  country       TEXT NOT NULL,
  category      TEXT NOT NULL DEFAULT 'scheduled' CHECK (category IN ('scheduled','manual','backfill','dry_run')),
  status        TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','ok','partial','failed','skipped_unchanged')),
  started_at    TEXT NOT NULL, finished_at TEXT NOT NULL DEFAULT '',
  source_version TEXT NOT NULL DEFAULT '',         -- the export's build time / etag
  rows_in INTEGER NOT NULL DEFAULT 0, rows_new INTEGER NOT NULL DEFAULT 0, rows_changed INTEGER NOT NULL DEFAULT 0,
  rows_removed INTEGER NOT NULL DEFAULT 0, rows_rejected INTEGER NOT NULL DEFAULT 0,
  duplicates INTEGER NOT NULL DEFAULT 0, missing_fields INTEGER NOT NULL DEFAULT 0,
  quality_score REAL NOT NULL DEFAULT 0,           -- 0..1 (§6)
  error         TEXT NOT NULL DEFAULT '',
  source_url    TEXT NOT NULL DEFAULT '',
  updated_at    TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sync_runs_source ON sync_runs(source_id, started_at);

CREATE TABLE IF NOT EXISTS sync_issues (          -- failures, duplicates, missing fields, privacy rejects
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id      INTEGER NOT NULL REFERENCES sync_runs(id),
  source_id   TEXT NOT NULL, country TEXT NOT NULL,
  category    TEXT NOT NULL CHECK (category IN ('fetch','parse','schema','missing_field','duplicate','privacy_reject','stale','link')),
  coll        TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL DEFAULT '', field TEXT NOT NULL DEFAULT '',
  detail      TEXT NOT NULL DEFAULT '',            -- never the rejected contact value itself
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','ack','fixed','ignored')),
  source_url  TEXT NOT NULL DEFAULT '',
  updated_at  TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sync_issues_open ON sync_issues(status, category, source_id);

CREATE TABLE IF NOT EXISTS sectors (
  slug        TEXT PRIMARY KEY,                    -- 'food', 'building-materials', 'metals', 'chemicals', …
  parent      TEXT NOT NULL DEFAULT '',
  name_ar     TEXT NOT NULL, name_en TEXT NOT NULL,
  aliases     TEXT NOT NULL DEFAULT '[]',          -- national sector labels mapped here (AR/EN strings)
  country     TEXT NOT NULL DEFAULT 'gcc', category TEXT NOT NULL DEFAULT 'sector',
  source_id   TEXT NOT NULL DEFAULT 'local', source_url TEXT NOT NULL DEFAULT '',
  status      TEXT NOT NULL DEFAULT 'active', updated_at TEXT NOT NULL, created_at TEXT NOT NULL
);
```

### 3.1 `schema/directory.sql`: companies, factories, products, media, suppliers, buyers

```sql
-- the shared provenance block is written out in every table (SQLite has no inheritance)
CREATE TABLE IF NOT EXISTS companies (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'company',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','hidden','removed')),
  visibility TEXT NOT NULL DEFAULT 'public', content_hash TEXT NOT NULL DEFAULT '',
  first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  name_ar TEXT NOT NULL DEFAULT '', name_en TEXT NOT NULL DEFAULT '',
  sector_slug TEXT REFERENCES sectors(slug), sector_label TEXT NOT NULL DEFAULT '',   -- the national label as given
  region_code TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '',
  about_ar TEXT NOT NULL DEFAULT '', about_en TEXT NOT NULL DEFAULT '',
  website_domain TEXT NOT NULL DEFAULT '',          -- a domain only (public), never a contact
  listing TEXT NOT NULL CHECK (listing IN ('member','public_source','verified')),   -- drives the label (ARCHITECTURE §9.4)
  national_url TEXT NOT NULL DEFAULT '',            -- the canonical profile page on the national platform
  cluster_id TEXT NOT NULL DEFAULT ''               -- cross-source dedupe cluster (§5)
);
CREATE UNIQUE INDEX IF NOT EXISTS companies_src ON companies(source_id, source_key);
CREATE INDEX IF NOT EXISTS companies_browse ON companies(country, sector_slug, status);
CREATE INDEX IF NOT EXISTS companies_cluster ON companies(cluster_id) WHERE cluster_id != '';

CREATE TABLE IF NOT EXISTS factories (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'factory',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  company_id TEXT NOT NULL REFERENCES companies(id),
  kind TEXT NOT NULL DEFAULT 'factory',             -- national "type": مصنع / مورد / شركة
  zone_id TEXT NOT NULL DEFAULT '',                 -- industrial / free zone, if the source says so
  main_products TEXT NOT NULL DEFAULT '[]',         -- JSON list (AR), from the source
  main_products_en TEXT NOT NULL DEFAULT '[]',
  sector_slug TEXT REFERENCES sectors(slug), region_code TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS factories_src ON factories(source_id, source_key);
CREATE INDEX IF NOT EXISTS factories_browse ON factories(country, sector_slug, status);
CREATE INDEX IF NOT EXISTS factories_company ON factories(company_id);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT '',  -- national product category
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  name_ar TEXT NOT NULL DEFAULT '', name_en TEXT NOT NULL DEFAULT '',
  about_ar TEXT NOT NULL DEFAULT '', about_en TEXT NOT NULL DEFAULT '',
  sector_slug TEXT REFERENCES sectors(slug), hs_code TEXT NOT NULL DEFAULT '',   -- only when the source gives it
  company_id TEXT REFERENCES companies(id), factory_id TEXT REFERENCES factories(id),
  national_url TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS products_src ON products(source_id, source_key);
CREATE INDEX IF NOT EXISTS products_browse ON products(country, sector_slug, status);
CREATE INDEX IF NOT EXISTS products_company ON products(company_id);

CREATE TABLE IF NOT EXISTS media (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL CHECK (category IN ('logo','photo','video','document')),
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('company','product','country','project','news')),
  owner_id TEXT NOT NULL,
  url TEXT NOT NULL,                                -- hot-linked from the national platform (no copy) unless licensed
  credit TEXT NOT NULL DEFAULT '', licence TEXT NOT NULL DEFAULT '', alt_ar TEXT NOT NULL DEFAULT '', alt_en TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS media_src ON media(source_id, source_key);
CREATE INDEX IF NOT EXISTS media_owner ON media(owner_type, owner_id);

CREATE TABLE IF NOT EXISTS suppliers (               -- a company acting as supplier / contractor / consultant / service provider
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code),
  category TEXT NOT NULL CHECK (category IN ('supplier','contractor','consultant','service','support_entity')),
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  company_id TEXT REFERENCES companies(id),
  name_ar TEXT NOT NULL DEFAULT '', name_en TEXT NOT NULL DEFAULT '',
  activity TEXT NOT NULL DEFAULT '', region_code TEXT NOT NULL DEFAULT '', sector_slug TEXT REFERENCES sectors(slug)
);
CREATE UNIQUE INDEX IF NOT EXISTS suppliers_src ON suppliers(source_id, source_key);
CREATE INDEX IF NOT EXISTS suppliers_browse ON suppliers(country, category, sector_slug);

CREATE TABLE IF NOT EXISTS buyers (                  -- purchasing entities: government, semi-government, private
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code),
  category TEXT NOT NULL CHECK (category IN ('government','semi_government','private','international')),
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  name_ar TEXT NOT NULL DEFAULT '', name_en TEXT NOT NULL DEFAULT '',
  sector_slug TEXT REFERENCES sectors(slug), region_code TEXT NOT NULL DEFAULT '',
  portal_url TEXT NOT NULL DEFAULT '',             -- the entity's official procurement page (public)
  company_id TEXT REFERENCES companies(id)          -- a private buyer that is also a listed company
);
CREATE UNIQUE INDEX IF NOT EXISTS buyers_src ON buyers(source_id, source_key);
CREATE INDEX IF NOT EXISTS buyers_browse ON buyers(country, category);
```

### 3.2 `schema/opportunities.sql`: tenders, rfqs, projects, awards

```sql
CREATE TABLE IF NOT EXISTS tenders (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code),
  category TEXT NOT NULL CHECK (category IN ('government','semi_government','private','international')),
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','awarded','cancelled','hidden','removed')),
  visibility TEXT NOT NULL DEFAULT 'public', content_hash TEXT NOT NULL DEFAULT '',
  first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '',                      -- the issuer's reference (e.g. 'OFF:2052600143')
  kind TEXT NOT NULL DEFAULT 'tender',               -- مناقصة / ممارسة / مزايدة … as given
  title_ar TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '',
  sector_slug TEXT REFERENCES sectors(slug), region_code TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '',
  publish_date TEXT NOT NULL DEFAULT '', closing_date TEXT NOT NULL DEFAULT '',
  national_url TEXT NOT NULL DEFAULT '',             -- the national platform's page (public teaser)
  -- members-only details (visibility rule applies field by field in the API; empty until the owner allows them on GCC)
  buyer_id TEXT REFERENCES buyers(id), official_url TEXT NOT NULL DEFAULT '', booklet_price TEXT NOT NULL DEFAULT '',
  bond TEXT NOT NULL DEFAULT '', est_value_minor INTEGER, currency TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS tenders_src ON tenders(source_id, source_key);
CREATE INDEX IF NOT EXISTS tenders_open ON tenders(country, status, closing_date);
CREATE INDEX IF NOT EXISTS tenders_sector ON tenders(sector_slug, closing_date);
-- status is recomputed at read time from closing_date: a notice that closes TODAY (the country's local day) is closed (national rule, open.js)

CREATE TABLE IF NOT EXISTS rfqs (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'rfq',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'open', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  ref TEXT NOT NULL DEFAULT '', title_ar TEXT NOT NULL DEFAULT '', title_en TEXT NOT NULL DEFAULT '',
  sector_slug TEXT REFERENCES sectors(slug), region_code TEXT NOT NULL DEFAULT '',
  posted_date TEXT NOT NULL DEFAULT '', closing_date TEXT NOT NULL DEFAULT '', national_url TEXT NOT NULL DEFAULT '',
  details_ar TEXT NOT NULL DEFAULT '', delivery TEXT NOT NULL DEFAULT '', quantity TEXT NOT NULL DEFAULT '',   -- members-only
  origin TEXT NOT NULL DEFAULT 'national' CHECK (origin IN ('national','gcc_form'))   -- gcc_form = sent on Made in GCC (§3.3)
);
CREATE UNIQUE INDEX IF NOT EXISTS rfqs_src ON rfqs(source_id, source_key);
CREATE INDEX IF NOT EXISTS rfqs_open ON rfqs(country, status, closing_date);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code),
  category TEXT NOT NULL DEFAULT 'project',          -- or 'investment' / 'zone' for the investment side
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'public',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  name_ar TEXT NOT NULL DEFAULT '', name_en TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT '', stage TEXT NOT NULL DEFAULT '', region_code TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '',
  lat REAL, lon REAL, approx INTEGER NOT NULL DEFAULT 1, national_url TEXT NOT NULL DEFAULT '',
  owner_name TEXT NOT NULL DEFAULT '', contractor TEXT NOT NULL DEFAULT '', materials TEXT NOT NULL DEFAULT '[]',  -- members-only
  value_text TEXT NOT NULL DEFAULT ''                -- as published, with its source; never estimated
);
CREATE UNIQUE INDEX IF NOT EXISTS projects_src ON projects(source_id, source_key);
CREATE INDEX IF NOT EXISTS projects_browse ON projects(country, category, status);

CREATE TABLE IF NOT EXISTS awards (
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'award',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active', visibility TEXT NOT NULL DEFAULT 'members',
  content_hash TEXT NOT NULL DEFAULT '', first_seen_at TEXT NOT NULL, last_seen_at TEXT NOT NULL, sync_run_id INTEGER, created_at TEXT NOT NULL,
  title_ar TEXT NOT NULL DEFAULT '', award_date TEXT NOT NULL DEFAULT '', sector_slug TEXT REFERENCES sectors(slug),
  tender_id TEXT REFERENCES tenders(id), winner_company_id TEXT REFERENCES companies(id),
  winner_name TEXT NOT NULL DEFAULT '', awarding_entity TEXT NOT NULL DEFAULT '',
  value_million REAL, currency TEXT NOT NULL DEFAULT '', market TEXT NOT NULL DEFAULT ''   -- as published
);
CREATE UNIQUE INDEX IF NOT EXISTS awards_src ON awards(source_id, source_key);
CREATE INDEX IF NOT EXISTS awards_browse ON awards(country, award_date);
```

### 3.3 `schema/journey.sql`: inquiries, quotes, purchase_orders

The national platforms already run the full lifecycle: RFQ → routed to members → quote → accepted → PO → shipped → delivered →
received → rating, with a contact-free relay (`orders.sql`, `relay.sql`, `mail-center.sql`). **Made in GCC does not duplicate
it.** A GCC RFQ is stored here and fanned out to each chosen country's national pipeline. The tables below mirror the state that
the national platforms report back.

```sql
CREATE TABLE IF NOT EXISTS inquiries (
  id TEXT PRIMARY KEY, country TEXT NOT NULL DEFAULT 'gcc' REFERENCES countries(code),   -- the BUYER's country (or gcc)
  category TEXT NOT NULL CHECK (category IN ('rfq','contact','signup_interest','bahrain_waitlist')),
  source_id TEXT NOT NULL DEFAULT 'local', source_url TEXT NOT NULL DEFAULT '',    -- the page it was sent from
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'received'
    CHECK (status IN ('received','routed','partly_routed','quoted','ordered','closed','rejected')),
  visibility TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL,
  ref TEXT NOT NULL UNIQUE,                          -- MGCC-<yyyy>-<000001>, shown to the sender
  user_id TEXT REFERENCES users(id),
  name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '', email_key TEXT NOT NULL DEFAULT '',
  target_countries TEXT NOT NULL DEFAULT '[]',       -- ["sa","ae"] — fan-out targets
  sector_slug TEXT, subject TEXT NOT NULL DEFAULT '', message TEXT NOT NULL DEFAULT '',
  items_json TEXT NOT NULL DEFAULT '[]',             -- [{item, spec, qty, unit}] validated, no contacts (contacts.ts refuses)
  routes_json TEXT NOT NULL DEFAULT '{}',            -- {"sa":{"ref":"MSA-2026-…","status":"routed","at":"…"}, …}
  lang TEXT NOT NULL DEFAULT 'ar', ip_hash TEXT NOT NULL DEFAULT '', client_key TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS inquiries_kind ON inquiries(category, created_at);
CREATE UNIQUE INDEX IF NOT EXISTS inquiries_client ON inquiries(client_key) WHERE client_key != '';

CREATE TABLE IF NOT EXISTS quotes (                  -- mirror of a national rfq_quotes row (price from the member only)
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'quote',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('sent','accepted','declined','expired')),
  visibility TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id), supplier_company_id TEXT REFERENCES companies(id),
  national_ref TEXT NOT NULL DEFAULT '', amount_minor INTEGER, currency TEXT NOT NULL DEFAULT '', valid_until TEXT NOT NULL DEFAULT ''
);
CREATE UNIQUE INDEX IF NOT EXISTS quotes_src ON quotes(source_id, source_key);
CREATE INDEX IF NOT EXISTS quotes_inquiry ON quotes(inquiry_id);

CREATE TABLE IF NOT EXISTS purchase_orders (         -- mirror of a national purchase_orders row (PO-<ref>)
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code), category TEXT NOT NULL DEFAULT 'po',
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '', source_key TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'issued' CHECK (status IN ('issued','shipped','delivered','received','rated','cancelled')),
  visibility TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL,
  inquiry_id TEXT NOT NULL REFERENCES inquiries(id), quote_id TEXT REFERENCES quotes(id),
  po_no TEXT NOT NULL DEFAULT '', issued_at TEXT NOT NULL DEFAULT '', shipped_at TEXT NOT NULL DEFAULT '',
  delivered_at TEXT NOT NULL DEFAULT '', received_at TEXT NOT NULL DEFAULT '', rating INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS po_src ON purchase_orders(source_id, source_key);
CREATE INDEX IF NOT EXISTS po_status ON purchase_orders(status, updated_at);
```

### 3.4 `schema/access.sql`: users, roles, kb_entries, audit_log

```sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, country TEXT NOT NULL DEFAULT 'gcc' REFERENCES countries(code),
  category TEXT NOT NULL DEFAULT 'visitor' CHECK (category IN ('visitor','buyer','national_member','staff')),
  source_id TEXT NOT NULL DEFAULT 'local', source_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','deleted_request')),
  visibility TEXT NOT NULL DEFAULT 'admin', created_at TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,                        -- lower case; sign-in by e-mailed code (no passwords)
  name TEXT NOT NULL DEFAULT '', company TEXT NOT NULL DEFAULT '', lang TEXT NOT NULL DEFAULT 'ar',
  national_member_of TEXT NOT NULL DEFAULT '[]',     -- ["sa"] when a national platform confirms membership (signed check)
  last_login_at TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS auth_codes (id TEXT PRIMARY KEY, email TEXT NOT NULL, code_hash TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL, used_at TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS auth_sessions (id_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL, expires_at TEXT NOT NULL, revoked_at TEXT NOT NULL DEFAULT '');

CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY,                               -- 'owner','admin','editor','data','support','viewer'
  country TEXT NOT NULL DEFAULT 'gcc', category TEXT NOT NULL DEFAULT 'role',
  source_id TEXT NOT NULL DEFAULT 'local', source_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active', updated_at TEXT NOT NULL, created_at TEXT NOT NULL,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL,
  perms TEXT NOT NULL DEFAULT '[]'                   -- ["sync.run","content.edit","kb.approve","users.manage",…]
);
CREATE TABLE IF NOT EXISTS user_roles (user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
  scope_country TEXT NOT NULL DEFAULT 'gcc', created_at TEXT NOT NULL, PRIMARY KEY (user_id, role_id, scope_country));

CREATE TABLE IF NOT EXISTS kb_entries (               -- the assistant's knowledge base (KB doc §1)
  id TEXT PRIMARY KEY, country TEXT NOT NULL REFERENCES countries(code),
  category TEXT NOT NULL CHECK (category IN ('countries','national_platforms','factories','products','sectors','tenders',
    'projects','suppliers','buyers','export','investment','platform_guide')),
  source_id TEXT NOT NULL REFERENCES sources(id), source_url TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','retired')),  -- only 'approved' reaches the assistant
  visibility TEXT NOT NULL DEFAULT 'public', created_at TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'ar', title TEXT NOT NULL, body TEXT NOT NULL,
  as_of TEXT NOT NULL DEFAULT '',                    -- date the fact is true for
  approved_by TEXT NOT NULL DEFAULT '', approved_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS kb_live ON kb_entries(status, category, country);

CREATE TABLE IF NOT EXISTS audit_log (               -- append-only
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  country TEXT NOT NULL DEFAULT 'gcc', category TEXT NOT NULL,   -- 'sync','content','kb','user','export','setting'
  source_id TEXT NOT NULL DEFAULT 'local', source_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ok', updated_at TEXT NOT NULL,
  actor_id TEXT NOT NULL DEFAULT '', action TEXT NOT NULL, target_type TEXT NOT NULL DEFAULT '', target_id TEXT NOT NULL DEFAULT '',
  before_json TEXT NOT NULL DEFAULT '', after_json TEXT NOT NULL DEFAULT '', ip_hash TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS audit_at ON audit_log(created_at);
CREATE TABLE IF NOT EXISTS rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp TEXT NOT NULL);   -- rate limits (hashed keys)
```

## 4. البحث النصي — FTS5 (`mgcc-search`, `schema/search.sql`)

```sql
-- Rebuilt by mgcc-sync after each run (delete + insert per changed row; full rebuild weekly). Never the source of truth.
CREATE VIRTUAL TABLE IF NOT EXISTS search USING fts5(
  title, body, sector, place,                        -- normalised text (see below)
  entity UNINDEXED,                                  -- 'factory','company','product','tender','rfq','project','supplier','buyer','award','kb'
  ref_id UNINDEXED, country UNINDEXED, lang UNINDEXED, visibility UNINDEXED, closing UNINDEXED,
  tokenize = "unicode61 remove_diacritics 2",
  prefix = '2 3'
);
CREATE TABLE IF NOT EXISTS search_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);   -- 'built_at', 'source_db_version'
```

- **Arabic normalisation**, in code before insert and before query, ported from the national `functions/_lib/text.js`:
  - strip tashkeel and tatweel;
  - fold `أ إ آ ٱ → ا`, `ة → ه`, `ى → ي`, `ؤ → و`, `ئ → ي`;
  - map Arabic-Indic digits to ASCII;
  - lower-case Latin.
  - FTS5 does not stem Arabic, so the national `lookup-words.js` synonym and word-form lists are applied at query time.
- **Visitor queries** search only teaser fields. Locked fields never decide whether an item is found (the national rule in
  `lookup.js`). The `body` column of a `members` record holds its teaser text only.
- **Ranking:** `bm25(search, 10, 3, 2, 2)`, then open-first for tenders and RFQs, then closing date.
- A trigram tokenizer for substring matches is an option to test on D1 before relying on it.

## 5. مفاتيح منع التكرار — Dedupe keys

| Table | `source_key` inside a source | Cross-source cluster (`companies.cluster_id`) |
|---|---|---|
| companies / factories | National stable id, once the export adds one. Today: the old platform URL (`MIGOLDFAC[7]`), or `slug` / `source_url` (`MIGFAC`). The page index `company.html#N` is **not** stable and must never be a key | `norm(name_en)` + country, or the website domain + country; a match on both = the same company |
| products | National product URL (`MIGOLDP[5]`) or the export id | (none) |
| tenders | `country + issuer ref` (`MIGTEND[0]`, `REAL.tenders.ref`); else sha1(`norm(title)` + entity + closing_date) | The same tender seen in `MIGTEND` and `REAL.tenders` → keep one, prefer `MIGTEND` |
| rfqs | National RFQ no (`MIGRFQ[0]`) | (none) |
| projects | National id (`r001`) | `norm(name)` + city |
| awards | `ref` or sha1(title + winner + date) | (none) |
| buyers | National agency id; else `norm(name)` + country | (none) |
| news / kb | Canonical source URL hash | (none) |

## 6. الجودة — Quality score per run

`quality_score = 0.4·required_present + 0.2·has_source_url + 0.2·bilingual_title + 0.2·(1 − duplicate_rate)`.

Required fields per table:
- company: name and sector;
- tender: title, country and closing_date;
- product: name and company.

A row without a required field is stored with `status='unavailable'` (not shown) and logged in `sync_issues` as `missing_field`.

## 7. ربط الحقول من المنصات الوطنية — Field mapping

The positional arrays below are as documented in each data file's header comment. The UAE and Saudi layouts were read on
2026-12-03. Qatar, Oman and Kuwait use the same files; Oman and Kuwait have no `MIGOLDFAC` / `MIGOLDP` / `MIGTEND` / `MIGRFQ` rows yet.

| National data | Field(s) | → Made in GCC |
|---|---|---|
| `data/oldfac.js` `MIGOLDFAC` (array) | 0 name · 1 sector · 2 location · 3 type · 4 verified · 5–6 logo sprite · 7 old URL · 8 description · 9 products · 10 region code (UAE; Saudi has 8 fields) | `companies` (`listing='member'`, `verified` → `listing='verified'` only if the platform's flag is set) + `factories` (`kind` = 3, `main_products` = 9) · `source_key` = 7 · `national_url` = the national profile URL |
| `data/factories.js` `MIGFAC` (object) | `name_ar name_en city region_code sector_ar main_products_ar website source_url notes slug` (+ `description_ar/en`, `sources` in Kuwait) | `companies` (`listing='public_source'`, `website_domain` = `website`) + `factories` · `source_key` = `slug` or `source_url` |
| `data/oldprod.js` `MIGOLDP` (array) + `MIGP2F` | 0 name · 1 description · 2 category · 3–4 image sprite · 5 URL; `MIGP2F[i]` = the maker's URL | `products` (`category` = 2, `company_id` via `MIGP2F`) + `media` (sprite → URL on the national host) |
| `data/oldtend.js` `MIGTEND` (array) | 0 ref · 1 type · 2 status · 3 title · 4 entity · 5 region name · 6 sector · 7 booklet · 8 bond · 9 deadline · 10 region code · 11 source URL | `tenders` (`ref` 0, `kind` 1, `title_ar` 3, `closing_date` 9, `region_code` 10) · entity 4 → `buyers` + `buyer_id` (members) · 7, 8, 11 → members-only columns |
| `data/real.js` `REAL.tenders` / `tenders_intl` (object) | `ref kind title_ar title_original entity_ar entity_en region_code city sector_ar publish_date closing_date procurement_type estimated_value_<cur> source_url detail_url via category` | `tenders` (`category` from `procurement_type`; `_intl` → `category='international'`, `country` per row) |
| `data/oldrfq.js` `MIGRFQ` (array) | 0 no · 1 date · 2 title · 3 details · 4 delivery · 5 qty · 6 deadline · 7 region code · 8 URL · 9 sector (UAE) | `rfqs` (`ref` 0, `posted_date` 1, `title_ar` 2, `closing_date` 6) · 3, 4, 5 members-only |
| `data/projects.js` `MIG.PROJECTS_REAL` (array) | id · name · region · city · sector · stage(0–6) · value · owner · contractor · consultant · start · end · progress% · packages · updates | `projects` (`source_key` = id; owner / contractor / packages → members-only columns); `MIG.LEADS` is empty by owner decision and is not imported |
| `data/registry.js` `REG.companies` / `REG.agencies` / `REG.awards` | companies [id, name, type, region, …, products, url] · agencies [id, name, …] | `suppliers` (`category` from type) · `buyers` · `awards` |
| `data/real.js` `REAL.awards` | `title_ar winner_ar awarding_entity_ar value_million currency region_code date source_url market kind ref sector_ar` | `awards` (`visibility='members'` for value / winner on GCC unless the owner allows) |
| `data/zones.js` `MIGZONES` | `id name_ar name_en type region_code city lat lon approx coord_source area_text focus_sectors_ar operator_ar website status_ar source_url` | `projects` with `category='zone'` (investment side), `approx` kept |
| `data/real.js` `REAL.news` / `events` | `title_ar summary_ar source_name date category_ar region_code url image_*` | `kb_entries` (`category` per topic, `source_url` = url, `status='approved'` once reviewed) |
| `/api/opps/web` (`web_opps` table) | kind, title, sector, place, closing date (teaser) | `tenders` / `rfqs` with `source_id='<cc>.webopps'` |
| National D1 `members` / `inquiries` / `rfq_quotes` / `purchase_orders` | (private) | **Not synced.** Only the status of a GCC-originated RFQ flows back (`quotes`, `purchase_orders` mirrors) through the signed callback (API plan §3) |
| Egypt `data/factories.js` `MIGFAC` (91 platform-verified companies) | Same object shape | `companies` with `country='eg'`, `listing='verified'`, for `/export/egypt/` only |

**Region codes** are kept as the national platforms define them: emirates `AUH DXB SHJ AJM UAQ RAK FUJ`, and the regions and
governorates of the other countries from their `data/regions.js`. `region_code` + `country` make the place key.
