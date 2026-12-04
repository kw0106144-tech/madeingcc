-- D1 madeingcc-db (binding DB of the Pages project madeingcc): the registrations of /register/ (app/functions/_lib/register.js).
-- Additive and idempotent: CREATE … IF NOT EXISTS only, safe to run again. CI applies it on every deploy
-- (.github/workflows/deploy-site.yml: wrangler d1 execute madeingcc-db --remote --file schema.sql).
-- By hand: cd app && npx wrangler@4.164.0 d1 execute madeingcc-db --remote --file schema.sql

-- one row per registration request; payload_json holds the validated form (documents are only declared, no files)
CREATE TABLE IF NOT EXISTS registrations (
  id TEXT PRIMARY KEY,
  ref TEXT NOT NULL UNIQUE,                 -- MGCC-YYYY-NNNNNN
  invoice_no TEXT NOT NULL UNIQUE,          -- MGCC-INV-YYYY-NNNNNN
  status TEXT NOT NULL DEFAULT 'received',
  plan TEXT NOT NULL,
  plan_name_ar TEXT NOT NULL,
  plan_name_en TEXT NOT NULL,
  period_days INTEGER NOT NULL,
  net_minor INTEGER NOT NULL,               -- fils
  vat_bp INTEGER NOT NULL,                  -- 500 = 5 %
  vat_minor INTEGER NOT NULL,
  total_minor INTEGER NOT NULL,
  currency TEXT NOT NULL,
  company TEXT NOT NULL,
  country TEXT NOT NULL,
  email TEXT NOT NULL,
  email_key TEXT NOT NULL,                  -- keyed hash of the e-mail (rate limit, idempotency)
  payload_json TEXT NOT NULL,
  lang TEXT NOT NULL,
  ip_hash TEXT NOT NULL,                    -- keyed hash of the sender's network, never the raw IP
  client_key TEXT UNIQUE,                   -- the page's idempotency key
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS registrations_created ON registrations (created_at);
CREATE INDEX IF NOT EXISTS registrations_status ON registrations (status, created_at);

-- rate-limit windows, running numbers, and the salt of the keyed hashes (made once, random)
CREATE TABLE IF NOT EXISTS reg_rl (k TEXT PRIMARY KEY, n INTEGER NOT NULL, exp TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS reg_seq (k TEXT PRIMARY KEY, n INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS reg_meta (k TEXT PRIMARY KEY, v TEXT NOT NULL);
