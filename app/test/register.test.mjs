// node --test test/  (no network): /api/register on a local D1 stand-in (node:sqlite running the real app/schema.sql)
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import * as route from "../functions/api/register.js";
import { PLANS, VAT_BP, LIM, FIELD_STEP, quote, validate, hasCardNumber, ipNet, REF_RX, INV_RX, dubaiYear } from "../functions/_lib/register.js";
import { PACKAGES } from "../../seo/countries.mjs";

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");

/* the D1 API the function uses (prepare/bind/first/run/all), over node:sqlite */
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    async first(col) { const r = db.prepare(sql).get(...args); return r == null ? null : col ? r[col] : { ...r }; },
    async run() { db.prepare(sql).run(...args); return { success: true }; },
    async all() { return { results: db.prepare(sql).all(...args).map((r) => ({ ...r })) }; },
  });
  return { prepare: (sql) => stmt(sql), _db: db };
}
const rows = (env) => env.DB._db.prepare("SELECT * FROM registrations ORDER BY created_at").all();

const FIELDS = {
  company: "Gulf Pipes Factory LLC", manager: "Ahmed Saleh", tel: "+971 4 555 0101", pob: "12345", country: "AE", city: "Dubai",
  address: "Jebel Ali Industrial Area 1, Street 5", cr_no: "CN-1234567", industrial_licence: "", tax_no: "", website: "www.example.com",
  email: "Info@Example.com", activity: "PVC and HDPE pipes", products: "PVC pipes\nHDPE fittings",
  categories: ["plastic", "building"], docs: ["cr", "logo", "tax"],
  officer_name: "Sara Ali", officer_mobile: "+971 50 555 0102", officer_email: "sara@example.com", signed: true, stamp: true, terms: true,
};
const body = (over = {}, fields = {}) => ({ plan: "basic", lang: "ar", idem: "rTestKey0123456789abcd", ...over, fields: { ...FIELDS, ...fields } });
let ipN = 1;
const post = (b, headers = {}) => new Request("https://www.madeingcc.org/api/register", {
  method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113." + (ipN++ % 250), ...headers }, body: typeof b === "string" ? b : JSON.stringify(b),
});
const call = async (req, env) => { const r = await route.onRequest({ request: req, env }); return { status: r.status, j: await r.json(), r }; };

test("the plan table: the five packages of the membership page, in its order, 4,000 … 100,000 AED, VAT 5 %", () => {
  assert.deepEqual(Object.keys(PLANS), ["profile", "basic", "premium", "partner", "strategic"]);
  assert.deepEqual(Object.values(PLANS).map((p) => p.fee), [4000, 10000, 25000, 50000, 100000]);
  assert.deepEqual(Object.values(PLANS).map((p) => p.en), PACKAGES.map((p) => p.en));
  assert.deepEqual(Object.values(PLANS).map((p) => p.ar), PACKAGES.map((p) => p.ar));
  assert.equal(VAT_BP, 500);
  const content = readFileSync(new URL("../../seo/content.mjs", import.meta.url), "utf8");
  assert.ok(content.includes("4,000 · 10,000 · 25,000 · 50,000 · 100,000 درهم سنوياً"), "the membership page states the same fees");
  assert.deepEqual(quote("partner"), { plan: "partner", plan_name_ar: "باقة الشريك الأساسي", plan_name_en: "Core Partner", net_minor: 5000000, vat_bp: 500, vat_minor: 250000, total_minor: 5250000, currency: "AED", period_days: 365 });
  assert.throws(() => quote("gold"), /الباقة/);
  assert.throws(() => quote("__proto__"), /الباقة/);
});

test("503 db_off without the DB binding, for an empty body too; 405 for other methods", async () => {
  for (const b of ["", JSON.stringify(body())]) {
    const { status, j, r } = await call(post(b), {});
    assert.equal(status, 503); assert.equal(j.code, "db_off");
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  }
  const g = await call(new Request("https://www.madeingcc.org/api/register"), { DB: d1() });
  assert.equal(g.status, 405); assert.equal(g.r.headers.get("allow"), "POST");
  // a database without the schema: still 503 db_off (the schema is applied by the deploy)
  const bare = new DatabaseSync(":memory:");
  const env = { DB: { prepare: (sql) => ({ bind: () => ({ first: async () => bare.prepare(sql).get(), run: async () => bare.prepare(sql).run() }) }) } };
  const x = await call(post(body()), env);
  assert.equal(x.status, 503); assert.equal(x.j.code, "db_off");
});

test("an empty body is 400 with the DB bound", async () => {
  const { status, j } = await call(post(""), { DB: d1() });
  assert.equal(status, 400); assert.equal(j.code, "no_fields");
  const y = await call(post("{not json"), { DB: d1() });
  assert.equal(y.status, 400); assert.equal(y.j.code, "bad_json");
  const z = await call(post("x", { "content-type": "application/x-www-form-urlencoded" }), { DB: d1() });
  assert.equal(z.status, 415);
});

test("happy path: 201 {ref, invoice} with the server's own fee, stored once", async () => {
  const env = { DB: d1() };
  const { status, j } = await call(post(body({ plan: "premium", fee: 1, total: 1 }, { fee: 1 })), env);
  assert.equal(status, 201);
  assert.match(j.ref, REF_RX); assert.match(j.invoice.no, INV_RX);
  assert.equal(j.ref, `MGCC-${dubaiYear()}-000001`);
  assert.deepEqual(j.invoice, { no: `MGCC-INV-${dubaiYear()}-000001`, plan: "premium", net: 25000, vat: 1250, total: 26250, currency: "AED" });
  const [r] = rows(env);
  assert.equal(r.company, "Gulf Pipes Factory LLC"); assert.equal(r.country, "AE"); assert.equal(r.email, "info@example.com");
  assert.equal(r.total_minor, 2625000); assert.equal(r.status, "received");
  assert.notEqual(r.ip_hash, "203.0.113.1"); assert.match(r.ip_hash, /^[0-9a-f]{32}$/);
  const p = JSON.parse(r.payload_json);
  assert.deepEqual(p.docs, ["cr", "logo", "tax"]); assert.equal(p.fee, undefined);
  // the next one gets the next numbers
  const b = await call(post(body({ idem: "rOtherKey0123456789abc", plan: "strategic" })), env);
  assert.equal(b.status, 201); assert.equal(b.j.ref, `MGCC-${dubaiYear()}-000002`);
  assert.deepEqual([b.j.invoice.net, b.j.invoice.vat, b.j.invoice.total], [100000, 5000, 105000]);
});

test("idempotency: the same key returns the first answer; the same key with another e-mail is refused", async () => {
  const env = { DB: d1() };
  const a = await call(post(body()), env), b = await call(post(body()), env);
  assert.equal(a.status, 201); assert.equal(b.status, 200);
  assert.equal(b.j.repeated, true); assert.equal(b.j.ref, a.j.ref); assert.deepEqual(b.j.invoice, a.j.invoice);
  assert.equal(rows(env).length, 1);
  const c = await call(post(body({}, { email: "other@example.com" })), env);
  assert.equal(c.status, 409); assert.equal(c.j.code, "duplicate_key");
  // the Idempotency-Key header works the same way
  const h = { "idempotency-key": "hdrKey0123456789abcdefg" };
  const d = await call(post(body({ idem: undefined }), h), env), e = await call(post(body({ idem: undefined }), h), env);
  assert.equal(d.status, 201); assert.equal(e.status, 200); assert.equal(e.j.ref, d.j.ref);
  assert.equal(rows(env).length, 2);
});

test("rate limit: per network and per e-mail", async () => {
  const env = { DB: d1() }, ip = { "cf-connecting-ip": "198.51.100.9" };
  for (let i = 0; i < LIM.perNet10min; i++) {
    const r = await call(post(body({ idem: "rRateKey00000000000" + i }, { email: `a${i}@example.com` }), ip), env);
    assert.equal(r.status, 201, "request " + i);
  }
  const over = await call(post(body({ idem: "rRateKey0000000000099" }, { email: "z@example.com" }), ip), env);
  assert.equal(over.status, 429); assert.equal(over.j.code, "rate_limited");
  const env2 = { DB: d1() };
  for (let i = 0; i < LIM.perEmailDay; i++) assert.equal((await call(post(body({ idem: "rMailKey00000000000" + i })), env2)).status, 201);
  assert.equal((await call(post(body({ idem: "rMailKey0000000000099" })), env2)).status, 429);
});

test("another website's browser is refused; the site's own origins and a client without Origin are not", async () => {
  const env = { DB: d1() };
  for (const h of [{ origin: "https://evil.example" }, { "sec-fetch-site": "cross-site" }]) {
    const r = await call(post(body(), h), env); assert.equal(r.status, 403); assert.equal(r.j.code, "origin");
  }
  let k = 0;
  for (const h of [{ origin: "https://www.madeingcc.org" }, { origin: "https://madeingcc.pages.dev" }, {}]) {
    const r = await call(post(body({ idem: "rOriginKey000000000" + k++ }, { email: `o${k}@example.com` }), h), env); assert.equal(r.status, 201);
  }
  assert.equal(rows(env).length, 3);
});

test("validation: every field on the server, the first bad one named with its step", async () => {
  const env = { DB: d1() };
  const cases = [
    [{ plan: "gold" }, {}, "plan"], [{ plan: "" }, {}, "plan"],
    [{}, { company: "" }, "company"], [{}, { manager: "  " }, "manager"], [{}, { tel: "abc" }, "tel"], [{}, { pob: "12a" }, "pob"],
    [{}, { country: "EG" }, "country"], [{}, { country: "" }, "country"], [{}, { city: "" }, "city"], [{}, { address: "" }, "address"],
    [{}, { cr_no: "" }, "cr_no"], [{}, { cr_no: "<script>" }, "cr_no"], [{}, { tax_no: "12;34" }, "tax_no"], [{}, { website: "javascript:alert(1)" }, "website"],
    [{}, { email: "not-an-email" }, "email"], [{}, { activity: "" }, "activity"], [{}, { products: "" }, "products"],
    [{}, { categories: [] }, "categories"], [{}, { categories: ["steel", "gold"] }, "categories"], [{}, { categories: "steel" }, "categories"],
    [{}, { docs: ["cr"] }, "docs"], [{}, { docs: ["cr", "logo", "passport"] }, "docs"],
    [{}, { officer_name: "" }, "officer_name"], [{}, { officer_mobile: "1" }, "officer_mobile"], [{}, { officer_email: "x@" }, "officer_email"],
    [{}, { signed: false }, "signed"], [{}, { stamp: "yes" }, "stamp"], [{}, { terms: false }, "terms"], [{}, { company: { a: 1 } }, "company"],
    [{}, { company: "x".repeat(161) }, "company"],
  ];
  for (const [over, fields, field] of cases) {
    const r = await call(post(body(over, fields)), env);
    assert.equal(r.status, 400, JSON.stringify(fields)); assert.equal(r.j.field, field, JSON.stringify(fields));
    assert.match(r.j.error, / \/ /, "a bilingual message");
    if (field !== "plan") assert.ok(FIELD_STEP[field] >= 1 && FIELD_STEP[field] <= 4, field);
  }
  assert.equal(rows(env).length, 0);
  // the six GCC countries, never Egypt; a tax number of any length (no 15-digit rule)
  for (const c of ["AE", "SA", "KW", "BH", "QA", "OM", "sa"]) assert.equal(validate(body({}, { country: c })).fields.country, c.toUpperCase());
  for (const t of ["300012345600003", "12345", "A-1234/5"]) assert.equal(validate(body({}, { tax_no: t })).fields.tax_no, t);
  assert.equal(validate(body({}, { cr_no: "سجل ١٢٣٤" })).fields.cr_no, "سجل ١٢٣٤");
});

test("the package's product limit; a pasted card number is refused", async () => {
  const env = { DB: d1() };
  const many = Array.from({ length: 21 }, (_, i) => "Product " + i).join("\n");
  const r = await call(post(body({ plan: "basic" }, { products: many })), env);
  assert.equal(r.status, 400); assert.equal(r.j.code, "too_many_products"); assert.equal(r.j.limit, 20);
  assert.equal(validate(body({ plan: "premium" }, { products: many })).plan, "premium");
  assert.equal(validate(body({ plan: "strategic" }, { products: Array(500).fill("p").join("\n") })).plan, "strategic");
  assert.equal(validate(body({ plan: "profile" }, { products: many })).plan, "profile");
  const card = await call(post(body({}, { products: "pipes\n4111 1111 1111 1111" })), env);
  assert.equal(card.status, 400); assert.equal(card.j.code, "card_data");
  assert.equal(hasCardNumber("+971 4 555 0101 · P.O. Box 80744"), false);
  assert.equal(validate(body({}, { tax_no: "4111111111111111" })).fields.tax_no, "4111111111111111", "the tax number is not scanned (digits by design)");
});

test("the body is bounded; network hashes group an IPv6 /64", async () => {
  const big = await call(post(body({}, { products: "x".repeat(40000) })), { DB: d1() });
  assert.equal(big.status, 413);
  assert.equal(ipNet("2001:db8:1:2:3:4:5:6"), ipNet("2001:db8:1:2:ffff::1"));
  assert.equal(ipNet("203.0.113.5"), "203.0.113.5");
});

test("nothing of the request reaches the logs", async () => {
  const seen = [], orig = { log: console.log, error: console.error, warn: console.warn };
  for (const k of Object.keys(orig)) console[k] = (...a) => seen.push(a.join(" "));
  try {
    const env = { DB: { prepare: () => ({ bind: () => ({ first: async () => { throw new TypeError("boom"); }, run: async () => { throw new TypeError("boom"); } }) }) } };
    const r = await call(post(body()), env);
    assert.equal(r.status, 500); assert.equal(r.j.code, "server_error");
  } finally { Object.assign(console, orig); }
  assert.ok(seen.length >= 1);
  for (const s of seen) for (const v of ["example.com", "Gulf Pipes", "Ahmed", "203.0.113", "+971"]) assert.ok(!s.includes(v), s);
});
