// The session-token endpoint of Zayed's live video call (Anam). Cloudflare Pages Function, used by
// functions/api/zayed/session.js. The browser never sees the Anam API key: this function exchanges it for a short-lived
// session token bound to Zayed's persona (Anam docs: POST https://api.anam.ai/v1/auth/session-token,
// body { personaConfig: { personaId } }), and returns only { sessionToken }.
//
// Settings (Cloudflare dashboard → Pages project → Settings → Variables and Secrets):
//   ANAM_API_KEY      secret, set by the owner. Without it: 503 { code: "zayed_off" } and the page shows «قريباً».
//   ZAYED_PERSONA_ID  optional; default below (the owner's persona «زايد / Zayed»).
//   ZAYED_DICTIONARY_ID optional; the Anam pronunciation dictionary of the call (default below: «صنع في الخليج», so that
//                     «صنع» is said «صَنْع», not «صُنع»). "off" sends none. Anam applies it to this session only; the voice is the persona's.
//   PAGES_PROJECT     optional; the Pages project name, for its *.pages.dev origins (default "madeingcc").
// Nothing here is logged except a status number.

export const ANAM_TOKEN_URL = "https://api.anam.ai/v1/auth/session-token";
export const DEFAULT_PERSONA = "f1d379df-763d-413f-8cb3-656b81ea4d62";
export const DEFAULT_DICTIONARY = "f4b7d0be-9137-47bb-a917-09e56af0902a";
export const RATE = { max: 5, windowMs: 10 * 60 * 1000 };   // per IP and per isolate (in memory: a v1 limit, not a global one)

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// the site's security headers (security/_headers covers the static files; Pages does not apply that file to Functions)
export const SECURITY = {
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
  "referrer-policy": "strict-origin-when-cross-origin",
  "strict-transport-security": "max-age=31536000",
};

function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SECURITY, ...extra },
  });
}

/* madeingcc.org, www.madeingcc.org, the project's own pages.dev host and its preview hosts, and localhost for development */
export function originAllowed(origin, env = {}) {
  if (!origin) return false;
  let u;
  try { u = new URL(origin); } catch { return false; }
  if (u.origin !== origin) return false;                          // no paths, no credentials, the exact origin only
  const host = u.hostname.toLowerCase();
  if (u.protocol === "http:") return host === "localhost" || host === "127.0.0.1";
  if (u.protocol !== "https:") return false;
  if (host === "madeingcc.org" || host === "www.madeingcc.org" || host === "localhost") return true;
  const project = String(env.PAGES_PROJECT || "madeingcc").toLowerCase().replace(/[^a-z0-9-]/g, "");
  if (!project) return false;
  if (host === `${project}.pages.dev`) return true;
  const pre = host.slice(0, -(`.${project}.pages.dev`).length);
  return host.endsWith(`.${project}.pages.dev`) && /^[a-z0-9-]+$/.test(pre);    // one label: a deployment or branch preview
}

/* a request a browser sent from another website: Sec-Fetch-Site cross-site, or an Origin / Referer that is not the site's own */
export function foreign(request, env = {}) {
  const h = request.headers;
  if ((h.get("sec-fetch-site") || "").toLowerCase() === "cross-site") return true;
  const origin = h.get("origin");
  if (origin && !originAllowed(origin, env)) return true;
  const ref = h.get("referer");
  if (ref) {
    let o = "";
    try { o = new URL(ref).origin; } catch { return true; }
    if (!originAllowed(o, env)) return true;
  }
  return false;
}

/* the persona, plus the pronunciation dictionary (Anam: personaConfig.voiceGenerationOptions.pronunciationDictionaryId, the only
   voice option a saved persona takes; it changes how words are said, never the voice) */
export function tokenConfig(personaId, env = {}) {
  const d = String(env.ZAYED_DICTIONARY_ID || "").trim();
  if (d.toLowerCase() === "off") return { personaId };
  return { personaId, voiceGenerationOptions: { pronunciationDictionaryId: UUID.test(d) ? d : DEFAULT_DICTIONARY } };
}

export function createZayed({ now = () => Date.now(), fetchImpl } = {}) {
  const hits = new Map();   // ip -> timestamps (ms) inside the window

  function limited(ip) {
    const t = now(), from = t - RATE.windowMs;
    const list = (hits.get(ip) || []).filter((x) => x > from);
    if (list.length >= RATE.max) { hits.set(ip, list); return Math.ceil((list[0] + RATE.windowMs - t) / 1000); }
    list.push(t); hits.set(ip, list);
    if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((x) => x > from)) hits.delete(k);
    return 0;
  }

  // GET: is the live call available? (no token is made, Anam is not called). Scripts on other websites are refused; a request
  // without any browser header (the deploy's smoke test) still gets its answer.
  function get({ request, env = {} }) {
    if (request && foreign(request, env)) return json(403, { code: "origin_refused" });
    if (!env.ANAM_API_KEY) return json(503, { code: "zayed_off" });
    return json(200, { live: true });
  }

  // POST: one session token for one call
  async function post({ request, env = {} }) {
    if (!env.ANAM_API_KEY) return json(503, { code: "zayed_off" });
    const origin = request.headers.get("origin");
    if (!originAllowed(origin, env) || foreign(request, env)) return json(403, { code: "origin_refused" });
    const ip = request.headers.get("cf-connecting-ip") || "unknown";
    const wait = limited(ip);
    if (wait) return json(429, { code: "rate_limited" }, { "retry-after": String(wait) });
    const personaId = UUID.test(String(env.ZAYED_PERSONA_ID || "")) ? env.ZAYED_PERSONA_ID : DEFAULT_PERSONA;
    let r;
    try {
      r = await (fetchImpl || fetch)(ANAM_TOKEN_URL, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.ANAM_API_KEY}` },
        body: JSON.stringify({ personaConfig: tokenConfig(personaId, env) }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      console.log("zayed: upstream unreachable");
      return json(502, { code: "zayed_upstream" });
    }
    if (!r.ok) { console.log("zayed: upstream status " + r.status); return json(502, { code: "zayed_upstream" }); }
    let data;
    try { data = await r.json(); } catch { data = null; }
    const token = data && typeof data.sessionToken === "string" ? data.sessionToken : "";
    if (!token) { console.log("zayed: upstream answer without a token"); return json(502, { code: "zayed_upstream" }); }
    return json(200, { sessionToken: token });
  }

  return { get, post, _hits: hits };
}
