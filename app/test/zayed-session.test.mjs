// node --test test/  (no network: Anam is a mocked fetch)
import { test } from "node:test";
import assert from "node:assert/strict";
import { createZayed, originAllowed, ANAM_TOKEN_URL, DEFAULT_PERSONA, DEFAULT_DICTIONARY, RATE } from "../functions/_lib/zayed.js";
import * as route from "../functions/api/zayed/session.js";

const KEY = "test-key-not-real";
const req = (origin, ip = "203.0.113.7") => new Request("https://madeingcc.org/api/zayed/session", {
  method: "POST", headers: { ...(origin ? { origin } : {}), "cf-connecting-ip": ip },
});
const okFetch = (calls) => async (url, init) => { calls.push({ url, init }); return new Response(JSON.stringify({ sessionToken: "tok-123", other: "x" }), { status: 200 }); };

test("the route file exports GET and POST", () => {
  assert.equal(typeof route.onRequestGet, "function");
  assert.equal(typeof route.onRequestPost, "function");
});

test("503 zayed_off without the secret (GET and POST), and Anam is not called", async () => {
  const calls = [], z = createZayed({ fetchImpl: okFetch(calls) });
  for (const r of [await z.get({ env: {} }), await z.post({ request: req("https://madeingcc.org"), env: {} })]) {
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), { code: "zayed_off" });
    assert.equal(r.headers.get("cache-control"), "no-store");
  }
  assert.equal(calls.length, 0);
  const g = await z.get({ env: { ANAM_API_KEY: KEY } });
  assert.equal(g.status, 200); assert.deepEqual(await g.json(), { live: true });
});

test("origins: the site, its pages.dev hosts and localhost only", async () => {
  for (const o of ["https://madeingcc.org", "https://www.madeingcc.org", "https://madeingcc.pages.dev", "https://3f2a1b.madeingcc.pages.dev",
    "http://localhost:5173", "http://127.0.0.1:4173"]) assert.equal(originAllowed(o), true, o);
  for (const o of [null, "", "null", "https://evil.example", "https://madeingcc.org.evil.example", "http://madeingcc.org", "https://other.pages.dev",
    "https://a.b.madeingcc.pages.dev", "https://madeingcc.pages.dev.evil.example", "https://madeingcc.org/path"]) assert.equal(originAllowed(o), false, String(o));
  assert.equal(originAllowed("https://gcc-proto.pages.dev", { PAGES_PROJECT: "gcc-proto" }), true);
  const calls = [], z = createZayed({ fetchImpl: okFetch(calls) });
  for (const o of ["https://evil.example", null]) {
    const r = await z.post({ request: req(o), env: { ANAM_API_KEY: KEY } });
    assert.equal(r.status, 403); assert.deepEqual(await r.json(), { code: "origin_refused" });
  }
  assert.equal(calls.length, 0);
});

test("happy path: the persona id goes to Anam with the key, only the token comes back", async () => {
  const calls = [], z = createZayed({ fetchImpl: okFetch(calls) });
  const r = await z.post({ request: req("https://www.madeingcc.org"), env: { ANAM_API_KEY: KEY } });
  assert.equal(r.status, 200);
  assert.deepEqual(await r.json(), { sessionToken: "tok-123" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, ANAM_TOKEN_URL);
  assert.equal(calls[0].init.method, "POST");
  assert.equal(calls[0].init.headers.authorization, `Bearer ${KEY}`);
  assert.deepEqual(JSON.parse(calls[0].init.body), { personaConfig: { personaId: DEFAULT_PERSONA, voiceGenerationOptions: { pronunciationDictionaryId: DEFAULT_DICTIONARY } } });
  // a persona id from the settings, when it is a UUID
  const other = "00000000-1111-2222-3333-444444444444";
  await z.post({ request: req("https://www.madeingcc.org", "198.51.100.1"), env: { ANAM_API_KEY: KEY, ZAYED_PERSONA_ID: other } });
  assert.deepEqual(JSON.parse(calls[1].init.body), { personaConfig: { personaId: other, voiceGenerationOptions: { pronunciationDictionaryId: DEFAULT_DICTIONARY } } });
  await z.post({ request: req("https://www.madeingcc.org", "198.51.100.2"), env: { ANAM_API_KEY: KEY, ZAYED_PERSONA_ID: "not-a-uuid" } });
  assert.deepEqual(JSON.parse(calls[2].init.body), { personaConfig: { personaId: DEFAULT_PERSONA, voiceGenerationOptions: { pronunciationDictionaryId: DEFAULT_DICTIONARY } } });
  // the dictionary from the settings, or none with "off"
  await z.post({ request: req("https://www.madeingcc.org", "198.51.100.3"), env: { ANAM_API_KEY: KEY, ZAYED_DICTIONARY_ID: other } });
  assert.deepEqual(JSON.parse(calls[3].init.body), { personaConfig: { personaId: DEFAULT_PERSONA, voiceGenerationOptions: { pronunciationDictionaryId: other } } });
  await z.post({ request: req("https://www.madeingcc.org", "198.51.100.4"), env: { ANAM_API_KEY: KEY, ZAYED_DICTIONARY_ID: "off" } });
  assert.deepEqual(JSON.parse(calls[4].init.body), { personaConfig: { personaId: DEFAULT_PERSONA } });
});

test("rate limit per IP, with Retry-After, and the window slides", async () => {
  let t = 1_000_000;
  const calls = [], z = createZayed({ now: () => t, fetchImpl: okFetch(calls) });
  const env = { ANAM_API_KEY: KEY };
  for (let i = 0; i < RATE.max; i++) assert.equal((await z.post({ request: req("https://madeingcc.org"), env })).status, 200);
  const r = await z.post({ request: req("https://madeingcc.org"), env });
  assert.equal(r.status, 429); assert.deepEqual(await r.json(), { code: "rate_limited" });
  assert.ok(Number(r.headers.get("retry-after")) > 0);
  assert.equal((await z.post({ request: req("https://madeingcc.org", "192.0.2.99"), env })).status, 200);   // another IP is not affected
  assert.equal(calls.length, RATE.max + 1);
  t += RATE.windowMs + 1;
  assert.equal((await z.post({ request: req("https://madeingcc.org"), env })).status, 200);
});

test("Anam errors become 502 zayed_upstream without details", async () => {
  const env = { ANAM_API_KEY: KEY };
  const bad = createZayed({ fetchImpl: async () => new Response(JSON.stringify({ error: "secret detail" }), { status: 401 }) });
  let r = await bad.post({ request: req("https://madeingcc.org"), env });
  assert.equal(r.status, 502); assert.deepEqual(await r.json(), { code: "zayed_upstream" });
  const down = createZayed({ fetchImpl: async () => { throw new Error("network"); } });
  r = await down.post({ request: req("https://madeingcc.org"), env });
  assert.equal(r.status, 502);
  const empty = createZayed({ fetchImpl: async () => new Response("{}", { status: 200 }) });
  r = await empty.post({ request: req("https://madeingcc.org"), env });
  assert.equal(r.status, 502);
});

test("other websites are refused (Sec-Fetch-Site, Origin, Referer) on GET and POST; the security headers are on every answer", async () => {
  const calls = [], z = createZayed({ fetchImpl: okFetch(calls) });
  const env = { ANAM_API_KEY: KEY };
  const mk = (method, headers) => new Request("https://www.madeingcc.org/api/zayed/session", { method, headers: { "cf-connecting-ip": "198.51.100.9", ...headers } });
  for (const h of [{ "sec-fetch-site": "cross-site" }, { origin: "https://evil.example" }, { referer: "https://evil.example/page" }, { referer: "not a url" }]) {
    const g = await z.get({ request: mk("GET", h), env });
    assert.equal(g.status, 403, JSON.stringify(h));
    const p = await z.post({ request: mk("POST", { origin: "https://www.madeingcc.org", ...h, ...(h.origin ? { origin: h.origin } : {}) }), env });
    assert.equal(p.status, 403, JSON.stringify(h));
  }
  assert.equal(calls.length, 0);
  const own = await z.get({ request: mk("GET", { "sec-fetch-site": "same-origin", referer: "https://www.madeingcc.org/explore/" }), env });
  assert.equal(own.status, 200);
  const bare = await z.get({ request: mk("GET", {}), env });       // the deploy's smoke test: no browser headers
  assert.equal(bare.status, 200);
  const p = await z.post({ request: mk("POST", { origin: "https://www.madeingcc.org", "sec-fetch-site": "same-origin", referer: "https://www.madeingcc.org/" }), env });
  assert.equal(p.status, 200);
  for (const r of [own, p]) {
    assert.equal(r.headers.get("x-frame-options"), "DENY");
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.match(r.headers.get("content-security-policy"), /frame-ancestors 'none'/);
    assert.ok(r.headers.get("strict-transport-security"));
  }
});
