// Registration on Made in GCC itself (the page /register/, seo/register.mjs): POST /api/register → 201 {ref, invoice}.
// Modelled on Made in UAE Gate's signup (its functions/_lib/inquiries.js): every field is validated and bounded here, the fee comes
// from PLANS below (never from the browser), VAT 5 % (the operator is in Dubai), amounts in fils (integers), the reference and the
// invoice number are running numbers per year (Asia/Dubai). No files are accepted (documents are only declared), no card data.
// Stored in the D1 binding DB (app/schema.sql: registrations + the helper tables reg_rl, reg_seq, reg_meta). Fail soft: without the
// binding, or before the schema is applied, the answer is 503 {code: "db_off"} and the page shows the platform's e-mail and phones.
// The sender's network and e-mail are rate-limited by keyed hashes (no raw IP is stored); a repeated send with the same client key
// (`idem`, a random value the page makes once per form, or the Idempotency-Key header) returns the first answer.
// Nothing is logged but an error's name: no field of a request ever reaches the logs.
import { SECURITY, originAllowed } from "./zayed.js";

/* Made in GCC's own packages (seo/content.mjs membership page, seo/countries.mjs PACKAGES): yearly, AED, VAT not included */
export const PLANS = Object.freeze({
  profile:   { fee: 4000,   products: 0,        ar: "تسجيل بيانات الشركة فقط", en: "Company data only" },
  basic:     { fee: 10000,  products: 20,       ar: "الباقة الأساسية", en: "Basic" },
  premium:   { fee: 25000,  products: 80,       ar: "الباقة المميزة", en: "Premium" },
  partner:   { fee: 50000,  products: 200,      ar: "باقة الشريك الأساسي", en: "Core Partner" },
  strategic: { fee: 100000, products: Infinity, ar: "باقة الشريك الاستراتيجي", en: "Strategic Partner" },
});
export const VAT_BP = 500;          // 5 % in basis points
export const CURRENCY = "AED";
export const PERIOD_DAYS = 365;
export const COUNTRIES = ["AE", "SA", "KW", "BH", "QA", "OM"];
export const CATEGORIES = ["steel", "building", "plastic", "food", "paper", "chem", "oil", "wood", "other"];
export const DOCS = ["cr", "lic", "tax", "quality", "logo", "profile"];
export const REQUIRED_DOCS = ["cr", "logo"];
export const LIM = { perNet10min: 6, perNetDay: 30, perEmailDay: 5 };
export const MAX_BODY = 32768;

const H = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY };
export const json = (status, body, extra) => new Response(JSON.stringify(body), { status, headers: extra ? { ...H, ...extra } : H });

export class ApiError extends Error {
  constructor(status, code, msg, extra) { super(msg || code); this.status = status; this.code = code; this.extra = extra || {}; }
}
export const DB_OFF = { error: "التسجيل عبر الموقع غير متاح الآن. / Online registration is not available right now.", code: "db_off" };
export const noTable = (e) => /no such table|no such column/i.test(String((e && e.message) || e || ""));
export function needDb(env) { if (!env || !env.DB || typeof env.DB.prepare !== "function") throw new ApiError(503, "db_off", DB_OFF.error); return env.DB; }

/* any thrown error → a JSON answer (never a stack, never a field of the request, in the answer or the log) */
export function errOut(e) {
  if (e instanceof ApiError) return json(e.status, { error: e.message, code: e.code, ...e.extra }, e.status === 405 ? { allow: "POST" } : undefined);
  if (noTable(e)) return json(503, DB_OFF);
  console.error("register: " + ((e && e.name) || "error"));
  return json(500, { error: "حدث خطأ غير متوقع، حاول مرة أخرى. / Something went wrong, please try again.", code: "server_error" });
}

/* the request body: JSON only, bounded */
export async function readJson(request, max = MAX_BODY) {
  const len = +(request.headers.get("content-length") || 0);
  if (len > max) throw new ApiError(413, "too_large", "الطلب كبير جداً. / The request is too large.");
  const ct = (request.headers.get("content-type") || "").toLowerCase();
  if (ct && !ct.includes("application/json") && !ct.includes("text/plain")) throw new ApiError(415, "json_only", "أرسل البيانات بصيغة JSON. / Send the data as JSON.");
  const raw = await request.text();
  if (raw.length > max) throw new ApiError(413, "too_large", "الطلب كبير جداً. / The request is too large.");
  let v; try { v = raw ? JSON.parse(raw) : {}; } catch { throw new ApiError(400, "bad_json", "بيانات غير صالحة. / Invalid data."); }
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new ApiError(400, "bad_json", "بيانات غير صالحة. / Invalid data.");
  return v;
}

/* a browser on another website may not post here (a request without Origin is a non-browser client and is allowed) */
export function sameSite(request, env = {}) {
  const o = request.headers.get("origin");
  if ((request.headers.get("sec-fetch-site") || "").toLowerCase() === "cross-site" || (o && !originAllowed(o, env)))
    throw new ApiError(403, "origin", "غير مسموح. / Forbidden.");
}

/* the calendar year in Dubai (UTC+4 all year) */
export const dubaiYear = (ms = Date.now()) => new Date(ms + 4 * 3600000).getUTCFullYear();
export const pad6 = (n) => String(n).padStart(6, "0");
export const refFor = (year, n) => `MGCC-${year}-${pad6(n)}`;
export const invoiceNoFor = (year, n) => `MGCC-INV-${year}-${pad6(n)}`;
export const REF_RX = /^MGCC-\d{4}-\d{6,}$/, INV_RX = /^MGCC-INV-\d{4}-\d{6,}$/;

/* fee, VAT and total of a plan, in fils (integers only) */
export function quote(plan) {
  const p = Object.prototype.hasOwnProperty.call(PLANS, plan) ? PLANS[plan] : null;
  if (!p) throw bad("plan", "invalid");
  const net = p.fee * 100, vat = Math.round(net * VAT_BP / 10000);
  return { plan, plan_name_ar: p.ar, plan_name_en: p.en, net_minor: net, vat_bp: VAT_BP, vat_minor: vat, total_minor: net + vat, currency: CURRENCY, period_days: PERIOD_DAYS };
}
export const fromMinor = (m) => Math.round(m) / 100;

// ---------- text ----------
const line = (v, max) => String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const lines = (v, max) => String(v == null ? "" : v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
const EMAIL_RX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$/;
export const isEmail = (s) => typeof s === "string" && s.length <= 254 && EMAIL_RX.test(s) && /\.[A-Za-z]{2,}$/.test(s);
export const isPhone = (s) => typeof s === "string" && /^[+]?[\d\s().-]{7,24}$/.test(s) && s.replace(/\D/g, "").length >= 7 && s.replace(/\D/g, "").length <= 15;
const URL_RX = /^(?:https?:\/\/)?[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9-]{1,63})+(?:[/?#][^\s<>"'`]*)?$/;
/* a 13–19 digit run that passes the Luhn check: a pasted card number */
function luhn(s) { let sum = 0, alt = false; for (let i = s.length - 1; i >= 0; i--) { let n = +s[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } sum += n; alt = !alt; } return sum % 10 === 0; }
export function hasCardNumber(text) {
  for (const m of String(text || "").match(/(?:\d[ -]?){13,19}/g) || []) { const s = m.replace(/\D/g, ""); if (s.length >= 13 && s.length <= 19 && luhn(s) && !/^(\d)\1+$/.test(s)) return true; }
  return false;
}

/* field rules: [name, required, max, kind] */
const RULES = [
  ["company", 1, 160, "text"], ["manager", 1, 120, "text"], ["tel", 1, 24, "phone"], ["pob", 0, 12, "digits"],
  ["country", 1, 2, "country"], ["city", 1, 100, "text"], ["address", 1, 300, "text"],
  ["cr_no", 1, 60, "code"], ["industrial_licence", 0, 60, "code"], ["tax_no", 0, 30, "code"], ["website", 0, 200, "url"],
  ["email", 1, 254, "email"], ["activity", 1, 300, "text"], ["products", 1, 6000, "multi"],
  ["officer_name", 1, 120, "text"], ["officer_mobile", 1, 24, "phone"], ["officer_email", 1, 254, "email"],
];
const LABEL = {
  plan: ["الباقة", "Package"], company: ["اسم الشركة", "Company name"], manager: ["اسم المدير", "Manager name"], tel: ["رقم الهاتف", "Telephone"],
  pob: ["ص.ب", "P.O. Box"], country: ["الدولة", "Country"], city: ["المدينة", "City"], address: ["العنوان", "Address"],
  cr_no: ["رقم السجل التجاري / الرخصة", "Commercial registration / licence number"], industrial_licence: ["الرخصة الصناعية", "Industrial licence"],
  tax_no: ["الرقم الضريبي", "Tax number"], website: ["الموقع الإلكتروني", "Website"], email: ["البريد الإلكتروني", "E-mail"],
  activity: ["النشاط", "Activity"], products: ["المنتجات", "Products"], categories: ["القطاعات", "Sectors"], docs: ["المستندات", "Documents"],
  officer_name: ["اسم مسؤول التسجيل", "Registration officer's name"], officer_mobile: ["رقم متحرك مسؤول التسجيل", "Registration officer's mobile"],
  officer_email: ["بريد مسؤول التسجيل", "Registration officer's e-mail"], signed: ["التوقيع", "Signature"], stamp: ["ختم الشركة", "Company stamp"],
  terms: ["الإقرار والموافقة", "Declaration and consent"],
};
/* the page's step of each field (the page opens that step when the server names a field) */
export const FIELD_STEP = { company: 1, manager: 1, tel: 1, pob: 1, country: 1, city: 1, address: 1, cr_no: 1, industrial_licence: 1, tax_no: 1, website: 1, email: 1,
  activity: 2, products: 2, categories: 2, docs: 3, officer_name: 4, officer_mobile: 4, officer_email: 4, signed: 4, stamp: 4, terms: 4 };
function bad(field, why) {
  const l = LABEL[field] || [field, field], w = why === "missing" ? ["مطلوب", "is required"] : why === "long" ? ["أطول من المسموح", "is too long"] : ["غير صحيح", "is not valid"];
  return new ApiError(400, "invalid_field", `${l[0]} ${w[0]} / ${l[1]} ${w[1]}`, { field, why });
}
const strOrNum = (v) => typeof v === "string" || typeof v === "number";

/* validates a request body → {plan, fields, email, lang, idem}; throws ApiError(400) naming the first bad field */
export function validate(body, idemHeader = "") {
  const src = body && body.fields && typeof body.fields === "object" && !Array.isArray(body.fields) ? body.fields : null;
  if (!src) throw new ApiError(400, "no_fields", "أرسل بيانات الاستمارة. / Send the form's data.");
  const plan = String(body.plan || "");
  if (!Object.prototype.hasOwnProperty.call(PLANS, plan)) throw bad("plan", "invalid");
  const f = {};
  for (const [name, req, max, kind] of RULES) {
    const raw = src[name];
    if (raw != null && !strOrNum(raw)) throw bad(name, "invalid");
    let v = kind === "multi" ? lines(raw, 100000) : line(raw, 100000);
    if (kind === "email") v = v.toLowerCase();
    if (kind === "digits") v = v.replace(/[\s-]/g, "");
    if (kind === "country") v = v.toUpperCase();
    if (!v) { if (req) throw bad(name, "missing"); f[name] = ""; continue; }
    if (v.length > max) throw bad(name, "long");
    if (kind === "email" && !isEmail(v)) throw bad(name, "invalid");
    if (kind === "phone" && !isPhone(v)) throw bad(name, "invalid");
    if (kind === "digits" && !/^\d{1,12}$/.test(v)) throw bad(name, "invalid");
    if (kind === "country" && !COUNTRIES.includes(v)) throw bad(name, "invalid");
    if (kind === "code" && !/^[\p{L}\p{N}][\p{L}\p{N} ./-]*$/u.test(v)) throw bad(name, "invalid");
    if (kind === "url" && !URL_RX.test(v)) throw bad(name, "invalid");
    f[name] = v;
  }
  const n = f.products.split("\n").filter((x) => x.trim()).length, lim = PLANS[plan].products;
  if (lim > 0 && lim !== Infinity && n > lim)
    throw new ApiError(400, "too_many_products", `عدد المنتجات (${n}) أكبر من حد الباقة (${lim}). / ${n} products is more than the package allows (${lim}).`, { field: "products", limit: lim });
  const cats = Array.isArray(src.categories) ? src.categories : [];
  if (!cats.length) throw bad("categories", "missing");
  if (cats.length > CATEGORIES.length || cats.some((c) => typeof c !== "string" || !CATEGORIES.includes(c))) throw bad("categories", "invalid");
  f.categories = [...new Set(cats)];
  const docs = Array.isArray(src.docs) ? src.docs : [];
  if (docs.some((d) => typeof d !== "string" || !DOCS.includes(d))) throw bad("docs", "invalid");
  f.docs = [...new Set(docs)];
  if (REQUIRED_DOCS.some((d) => !f.docs.includes(d))) throw bad("docs", "missing");
  for (const k of ["signed", "stamp", "terms"]) { if (src[k] !== true) throw bad(k, "missing"); f[k] = true; }
  if (hasCardNumber([f.products, f.activity, f.address, f.company, f.city].join("\n")))
    throw new ApiError(400, "card_data", "يبدو أن أحد الحقول يحتوي رقم بطاقة؛ لا ترسل بيانات البطاقة هنا. / A field looks like a card number; do not send card details here.");
  const idem = String(body.idem || idemHeader || "");
  return { plan, fields: f, email: f.email, lang: body.lang === "en" ? "en" : "ar", idem: /^[A-Za-z0-9_-]{16,64}$/.test(idem) ? idem : "" };
}

// ---------- D1 helpers ----------
const enc = new TextEncoder();
const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(String(s))))].map((b) => b.toString(16).padStart(2, "0")).join("");
const RID = "23456789abcdefghjkmnpqrstuvwxyz";
export function rid(n) { let s = ""; while (s.length < n) for (const b of crypto.getRandomValues(new Uint8Array(n * 2))) if (b < 248 && s.length < n) s += RID[b % 31]; return s; }
/* the network an address belongs to: IPv4 as is, IPv6 as its /64 */
export function ipNet(raw) {
  const ip = String(raw || "").split(",")[0].trim().toLowerCase().replace(/^\[|\](:\d+)?$/g, "").replace(/%.*$/, "");
  const v4 = ip.match(/(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (v4) return v4[1];
  if (!ip.includes(":")) return ip;
  const [h, t] = ip.split("::"), hs = h ? h.split(":") : [], ts = t ? t.split(":") : [];
  const g = t !== undefined ? [...hs, ...Array(Math.max(0, 8 - hs.length - ts.length)).fill("0"), ...ts] : hs;
  return g.slice(0, 4).map((x) => (x || "0").replace(/^0+(?=.)/, "")).join(":") + "::/64";
}
/* the salt of the keyed hashes: a random value made once and kept in the database (never in the repository) */
const SALT = new WeakMap();
async function salt(db) {
  if (SALT.has(db)) return SALT.get(db);
  await db.prepare("INSERT OR IGNORE INTO reg_meta (k, v) VALUES ('salt', ?)").bind(rid(48)).run();
  const v = await db.prepare("SELECT v FROM reg_meta WHERE k = 'salt'").first("v");
  SALT.set(db, v); return v;
}
const keyHash = async (db, s) => (await sha256((await salt(db)) + "|" + s)).slice(0, 32);
/* fixed-window counter: true while this call is within `limit` per `windowSec` */
export async function rateOk(db, key, limit, windowSec, nowMs = Date.now()) {
  const win = Math.floor(nowMs / 1000 / windowSec), k = key + "|" + win;
  const n = await db.prepare("INSERT INTO reg_rl (k, n, exp) VALUES (?, 1, ?) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n").bind(k, new Date((win + 1) * windowSec * 1000).toISOString()).first("n");
  if (Math.random() < 0.02) { try { await db.prepare("DELETE FROM reg_rl WHERE exp < ?").bind(new Date(nowMs).toISOString()).run(); } catch { /* housekeeping only */ } }
  return (n || 0) <= limit;
}
async function nextSeq(db, k) {
  const n = await db.prepare("INSERT INTO reg_seq (k, n) VALUES (?, 1) ON CONFLICT(k) DO UPDATE SET n = n + 1 RETURNING n").bind(k).first("n");
  if (!(n > 0)) throw new Error("sequence failed");
  return n;
}

const answer = (r) => ({ ref: r.ref, invoice: { no: r.invoice_no, plan: r.plan, net: fromMinor(r.net_minor), vat: fromMinor(r.vat_minor), total: fromMinor(r.total_minor), currency: r.currency } });
async function existing(db, v, ek) {
  if (!v.idem) return null;
  const r = await db.prepare("SELECT ref, invoice_no, plan, net_minor, vat_minor, total_minor, currency, email_key FROM registrations WHERE client_key = ?").bind(v.idem).first();
  if (!r) return null;
  if (r.email_key !== ek) throw new ApiError(409, "duplicate_key", "أعد تحميل الصفحة وأرسل الاستمارة من جديد. / Reload the page and send the form again.");
  return answer(r);
}

/* POST /api/register → {status, body} */
export async function createRegistration(env, request, body, nowMs = Date.now()) {
  const db = needDb(env);
  const v = validate(body, request.headers.get("idempotency-key") || "");
  const ek = await keyHash(db, "email|" + v.email);
  const dup = await existing(db, v, ek); if (dup) return { status: 200, body: { ...dup, repeated: true } };
  const net = await keyHash(db, "ip|" + ipNet(request.headers.get("cf-connecting-ip") || request.headers.get("x-forwarded-for") || ""));
  if (!(await rateOk(db, "r10|" + net, LIM.perNet10min, 600, nowMs)) || !(await rateOk(db, "rday|" + net, LIM.perNetDay, 86400, nowMs)) || !(await rateOk(db, "rmail|" + ek, LIM.perEmailDay, 86400, nowMs)))
    throw new ApiError(429, "rate_limited", "طلبات كثيرة خلال وقت قصير، حاول بعد قليل. / Too many requests in a short time, please try again later.");
  const year = dubaiYear(nowMs), t = new Date(nowMs).toISOString(), q = quote(v.plan);
  const row = { id: rid(16), ref: refFor(year, await nextSeq(db, "ref:" + year)), invoice_no: invoiceNoFor(year, await nextSeq(db, "inv:" + year)), ...q };
  try {
    await db.prepare("INSERT INTO registrations (id, ref, invoice_no, status, plan, plan_name_ar, plan_name_en, period_days, net_minor, vat_bp, vat_minor, total_minor, currency, company, country, email, email_key, payload_json, lang, ip_hash, client_key, created_at, updated_at) VALUES (?, ?, ?, 'received', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(row.id, row.ref, row.invoice_no, q.plan, q.plan_name_ar, q.plan_name_en, q.period_days, q.net_minor, q.vat_bp, q.vat_minor, q.total_minor, q.currency,
        v.fields.company, v.fields.country, v.email, ek, JSON.stringify(v.fields), v.lang, net, v.idem || null, t, t).run();
  } catch (e) {
    if (!noTable(e) && v.idem && /unique/i.test(String(e && e.message))) { const again = await existing(db, v, ek); if (again) return { status: 200, body: { ...again, repeated: true } }; }
    throw e;
  }
  return { status: 201, body: answer(row) };
}

/* the route (functions/api/register.js) */
export async function handle(context) {
  const { request, env = {} } = context;
  try {
    if (request.method !== "POST") throw new ApiError(405, "method", "POST فقط. / POST only.");
    sameSite(request, env);
    needDb(env);
    const body = await readJson(request);
    const r = await createRegistration(env, request, body);
    return json(r.status, r.body);
  } catch (e) { return errOut(e); }
}
