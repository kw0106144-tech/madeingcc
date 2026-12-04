#!/usr/bin/env python3
"""Cloudflare firewall of www.madeingcc.org (Made in GCC · صنع في الخليج), the same layers as the six national platforms
   (madeinsaudigate deploy/firewall.py, owner 2026-11-29 «وزود الحماية في كل المنصات»), and the owner's request of 2026-12-04
   «متنساش تعمل ال firewall لصنع في الخليج وتقفل ان اي حد يعمل كوبي لاي حاجه في الموقع او يشوف السورس كود».
   MODE=check (default) reads and prints only; MODE=apply sets; MODE=remove takes OUR rules away again; MODE=lint (offline).
   - zone settings: Always Use HTTPS on, minimum TLS 1.2, TLS 1.3 on (the site sends HSTS itself: security/_headers);
   - WAF managed rules: the Cloudflare Free Managed Ruleset (updated by Cloudflare);
   - WAF custom rules (ours start with "MGC-"; any other rule on the zone is kept as it is; 5 = the Free plan's limit, so each rule
     holds several conditions):
       MGC-1 block the IPs of the account's shared block list (public abuse feeds, kept current by the Egypt platform);
       MGC-2 block exploit scanners and secret-file probes (.env, .git, source maps, *.php, wp-login, backups …);
       MGC-3 block unusual HTTP methods, and site copiers / scraping libraries / headless browsers / curl without browser headers on
            the pages and data files (never /api/, never a crawler Cloudflare verifies: cf.client.bot);
       MGC-4 block Zayed's session API (/api/zayed/) when it is asked without a User-Agent, from another website (Origin), or as a
            POST without the site's own Origin, and other websites hot-linking the data files;
       MGC-5 managed challenge on pages / data files asked from a hosting network without Accept-Language (a script, not a person),
            never for verified crawlers, the welcome search and AI crawlers (Googlebot, Bingbot, Applebot, GPTBot, OAI-SearchBot,
            PerplexityBot, ClaudeBot, Google-Extended …) or link previews;
     every rule keeps a narrower fallback expression, sent when Cloudflare refuses the full set; MODE=lint checks the set offline;
   - rate limiting (the Free plan's one rule): at most 60 requests per 10 s per IP on the pages and /api/ (blocked 10 s);
     the Pages Function adds its own limit of 5 call tokens per 10 minutes per IP.
   Token: CLOUDFLARE_API_TOKEN (never printed): Zone WAF / Zone Settings: Edit on the zone, Account Filter Lists: Read."""
import ipaddress, json, os, re, sys, urllib.request, urllib.error

ZONE_NAME = "madeingcc.org"
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "88c77c2b7595dd0ce510270175f69143")
TOKEN = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
MODE = os.environ.get("MODE", "check").strip().lower()
SUM = os.environ.get("GITHUB_STEP_SUMMARY") or ""
LIST = "mgcc_blocklist"
SHARED = "migate_blocklist"   # the account already has this list (Made in Egypt Gate): one list on the Free plan, so it is reused
FREE_MANAGED = "efb7b8c949ac4650a09736fc376e9aee"   # Cloudflare Free Managed Ruleset
FEEDS = ["https://www.spamhaus.org/drop/drop.txt", "https://feodotracker.abuse.ch/downloads/ipblocklist.txt",
         "https://rules.emergingthreats.net/blockrules/compromised-ips.txt"]
out = []
failed = []   # (step, result) of every apply / remove step that did not succeed: the run then ends red


def say(s=""):
    print(s, flush=True)
    out.append(s)


def fail(step, res):
    failed.append((step, res))


def _gh(v, prop=False):
    v = str(v).replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")
    return v.replace(":", "%3A").replace(",", "%2C") if prop else v


def finish(rc=1):
    """0 when every step succeeded; else one GitHub ::error:: line per failed step (shown on the run) and exit code rc"""
    if not failed:
        return 0
    say("")
    say("#### %d step(s) FAILED: the run is red" % len(failed))
    for step, res in failed:
        say("- %s: %s" % (step, res))
        print("::error title=%s::%s" % (_gh("firewall " + ZONE_NAME + ": " + step, True), _gh(res)), flush=True)
    return rc


def cf(method, path, body=None):
    req = urllib.request.Request("https://api.cloudflare.com/client/v4" + path, method=method,
                                 data=None if body is None else json.dumps(body).encode(),
                                 headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try:
            return json.loads(e.read().decode() or "{}")
        except Exception:
            return {"success": False, "errors": [{"code": e.code, "message": str(e)}]}


def errs(j):
    return "; ".join("%s %s" % (x.get("code"), x.get("message")) for x in (j.get("errors") or [])) or "?"


# ---- the rules. Search engines and AI search crawlers are never touched: cf.client.bot is Cloudflare's own verification of the known
# crawlers (Googlebot, Bingbot, Applebot, DuckDuckBot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot …), and the welcome names
# below are exempt from the challenge by name as well.
PATH = "http.request.uri.path"
LPATH = "lower(http.request.uri.path)"
LUA = "lower(http.user_agent)"
NOT_API = 'not starts_with(%s, "/api/")' % PATH


def any_of(field, words, op="contains"):
    return "(" + " or ".join(('%s %s "%s"' % (field, op, w)) if op == "contains" else ('%s(%s, "%s")' % (op, field, w)) for w in words) + ")"


# secret files and exploit scanners (this site has no PHP / ASP, no dot-folders, no backups, and ships no source maps)
PROBE_IN = ["/wp-login", "/xmlrpc.php", "/wp-admin", "/wp-content", "/wp-includes", "/wp-config", "/.env", "/.git", "/.svn", "/.hg", "/.aws",
            "/.ssh", "/.docker", "/.ds_store", "/.vscode", "/.idea", "/.htaccess", "/.htpasswd", "/.npmrc", "/phpmyadmin", "/pma/", "/adminer",
            "/phpunit", "/phpinfo", "/cgi-bin", "/server-status", "/vendor/", "/actuator", "/node_modules", "/id_rsa", "/package.json",
            "/package-lock.json", "/tsconfig", "/web.config", "/next.config", "/vite.config", "/wrangler.toml"]
PROBE_END = [".map", ".php", ".php5", ".phtml", ".asp", ".aspx", ".jsp", ".cgi", ".sql", ".sqlite", ".bak", ".old", ".orig", ".swp", ".tar",
             ".tgz", ".gz", ".zip", ".7z", ".rar", ".log", ".ini", ".pem", ".key", ".ts", ".tsx", ".py", ".sh", ".yml", ".yaml"]
PROBE = any_of(LPATH, PROBE_IN) + " or " + any_of(LPATH, PROBE_END, "ends_with")
PROBE_OLD = ('(http.request.uri.path contains "/.env") or (http.request.uri.path contains "/.git") or (http.request.uri.path contains "/wp-login") or '
             '(http.request.uri.path contains "/xmlrpc.php") or (http.request.uri.path contains "/wp-admin") or (ends_with(http.request.uri.path, ".map")) or '
             '(ends_with(http.request.uri.path, ".php")) or (ends_with(http.request.uri.path, ".sql")) or (ends_with(http.request.uri.path, ".bak"))')
# site copiers, scraping libraries and headless browsers, and the SEO crawlers the platforms never wanted
COPIERS = ["httrack", "webcopier", "webcopy", "sitesucker", "wget", "webzip", "offline explorer", "offline downloader", "teleport", "webreaper",
           "webstripper", "sitesnagger", "webwhacker", "website extractor", "website downloader", "grab-site", "wpull", "scrapy", "python-requests",
           "python-urllib", "aiohttp", "python-httpx", "pycurl", "go-http-client", "colly", "libwww-perl", "java/", "apache-httpclient", "okhttp",
           "guzzlehttp", "node-fetch", "axios/", "undici", "phantomjs", "slimerjs", "headlesschrome", "puppeteer", "selenium",
           "ahrefsbot", "semrushbot", "mj12bot", "dotbot", "petalbot", "megaindex", "blexbot", "bytespider", "dataforseobot", "barkrowler",
           "screaming frog"]
METHODS = 'not (http.request.method in {"GET" "HEAD" "POST" "OPTIONS"})'
NO_AL = 'not any(http.request.headers.names[*] == "accept-language")'
# curl and other bare HTTP tools: blocked on the pages when they send no browser header (Accept-Language)
BARE = '(starts_with(%s, "curl/") or starts_with(%s, "libcurl") or len(http.user_agent) eq 0) and %s' % (LUA, LUA, NO_AL)
WELCOME = ["googlebot", "google-inspectiontool", "googleother", "google-extended", "storebot-google", "adsbot-google", "apis-google",
           "feedfetcher-google", "chrome-lighthouse", "bingbot", "bingpreview", "applebot", "duckduckbot", "duckassistbot", "yandex", "gptbot",
           "oai-searchbot", "chatgpt-user", "perplexitybot", "perplexity-user", "claudebot", "claude-searchbot", "claude-user", "ccbot",
           "facebookexternalhit", "facebot", "whatsapp", "twitterbot", "linkedinbot", "slackbot", "telegrambot", "discordbot", "skypeuripreview",
           "pinterestbot", "redditbot", "uptimerobot", "pingdom", "statuscake"]
# hosting / cloud networks where scrapers run (AWS, Azure, DigitalOcean, OVH, Hetzner, Linode, Vultr, Contabo, Alibaba, Tencent, Huawei,
# Oracle, Scaleway, Leaseweb, M247, Datacamp, ColoCrossing …). Google's own AS15169 is NOT here (Translate, Gmail's image proxy).
HOSTING_ASN = "{16509 14618 8075 396982 14061 16276 24940 213230 63949 20473 51167 45102 37963 132203 45090 136907 55990 31898 12876 60781 9009 212238 36352 200019 197540}"
STATIC = '{"/robots.txt" "/sitemap.xml" "/llms.txt" "/favicon.ico" "/manifest.webmanifest"}'
OWN = '{"https://www.madeingcc.org" "https://madeingcc.org"}'
ZAYED = 'starts_with(%s, "/api/zayed/")' % PATH
HOTLINK = ('((starts_with(%s, "/data/") or starts_with(%s, "/explore/data/")) and len(http.referer) gt 0 and not http.referer contains "madeingcc" '
           'and not http.referer contains "translate.goog" and not cf.client.bot)') % (PATH, PATH)
RULES = [
    {"description": "MGC-1 block the IPs of the list " + LIST, "action": "block", "expression": "(ip.src in $" + LIST + ")"},
    {"description": "MGC-2 block exploit scanners and secret-file / source probes (.env, .git, *.map, *.php, backups …)", "action": "block",
     "expression": PROBE, "fallback": PROBE_OLD},
    {"description": "MGC-3 block unusual HTTP methods, site copiers, scraping tools, headless browsers and bare curl (pages and data, never /api/)",
     "action": "block",
     "expression": METHODS + " or (" + NOT_API + " and not cf.client.bot and (" + any_of(LUA, COPIERS) + " or (" + BARE + ")))",
     "fallback": METHODS + " or (" + NOT_API + " and not cf.client.bot and " + any_of(LUA, ["httrack", "wget", "python-requests", "scrapy", "go-http-client", "webcopier", "sitesucker"]) + ")"},
    {"description": "MGC-4 block Zayed's session API without a User-Agent, from other websites or a POST without the site's Origin; and data hot-linking",
     "action": "block",
     "expression": ("(%s and (len(http.user_agent) eq 0 or (any(http.request.headers.names[*] == \"origin\") and not any(http.request.headers[\"origin\"][*] in %s)) "
                    "or (http.request.method eq \"POST\" and not any(http.request.headers[\"origin\"][*] in %s)))) or %s") % (ZAYED, OWN, OWN, HOTLINK),
     "fallback": "(%s and len(http.user_agent) eq 0)" % ZAYED},
    {"description": "MGC-5 managed challenge on pages / data asked from hosting networks without Accept-Language (never verified or welcome crawlers)",
     "action": "managed_challenge",
     "expression": ('(ip.src.asnum in %s and not cf.client.bot and %s and not starts_with(%s, "/media/") and not starts_with(%s, "/brand/") '
                    'and not starts_with(%s, "/.well-known/") and not %s in %s and %s and not %s)') % (HOSTING_ASN, NOT_API, PATH, PATH, PATH, PATH, STATIC, NO_AL, any_of(LUA, WELCOME)),
     "fallback": '(ip.src.asnum in %s and not cf.client.bot and %s and %s)' % (HOSTING_ASN, NOT_API, NO_AL)},
]
# 60 per 10 s: generous on purpose, many Gulf mobile users share one carrier IP (CGNAT); a page view is ONE counted request (assets,
# images, clips and the data files are not counted)
RATE = {"description": "MGC-RL at most 60 requests per 10 s per IP on the pages and the API",
        "action": "block",
        "expression": '(starts_with(%(p)s, "/api/") or ends_with(%(p)s, "/") or ends_with(%(p)s, ".html"))' % {"p": PATH},
        "ratelimit": {"characteristics": ["ip.src", "cf.colo.id"], "period": 10, "requests_per_period": 60, "mitigation_timeout": 10},
        "fallback": 'starts_with(http.request.uri.path, "/api/")'}
MAX_EXPR = 4096   # Cloudflare's limit for one rule expression


def lint():
    """offline (MODE=lint): the rule set fits the Free plan — at most 5 custom rules, 1 rate-limit rule, every expression within MAX_EXPR"""
    bad = 0
    say("### rules of %s (offline lint, nothing sent)" % ZONE_NAME)
    for r in RULES + [RATE]:
        for k in ("expression", "fallback"):
            if k in r:
                n = len(r[k])
                ok = n <= MAX_EXPR and r[k].count("(") == r[k].count(")") and r[k].count('"') % 2 == 0
                bad += 0 if ok else 1
                say("- %s [%s]: %d characters%s" % (r["description"][:48], k, n, "" if ok else "  <-- TOO LONG / UNBALANCED"))
    if len(RULES) > 5:
        bad += 1
        say("- more than 5 custom rules")
    return 1 if bad else 0


def entry(zid, phase):
    j = cf("GET", "/zones/%s/rulesets/phases/%s/entrypoint" % (zid, phase))
    if j.get("success"):
        return j["result"].get("rules") or []
    return None if any(e.get("code") in (10003,) for e in j.get("errors") or []) else ("ERR", errs(j))


def strip_ids(rules):
    keep = ("action", "expression", "description", "enabled", "action_parameters", "ratelimit", "logging")
    return [{k: v for k, v in r.items() if k in keep} for r in rules]


def put_phase(zid, phase, rules):
    j = cf("PUT", "/zones/%s/rulesets/phases/%s/entrypoint" % (zid, phase), {"rules": rules})
    return "ok" if j.get("success") else "FAILED " + errs(j)


def feed_ips():
    ips = set()
    for u in FEEDS:
        try:
            with urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "mgcc-firewall/1"}), timeout=40) as r:
                txt = r.read().decode("utf-8", "replace")
        except Exception as e:
            say("- feed %s: unreachable" % u.split("/")[2])
            continue
        n0 = len(ips)
        for line in txt.splitlines():
            m = re.match(r"\s*(\d{1,3}(?:\.\d{1,3}){3}(?:/\d{1,2})?)", line)
            if not m:
                continue
            try:
                net = ipaddress.ip_network(m.group(1), strict=False)
            except ValueError:
                continue
            if net.version == 4 and net.is_global and 8 <= net.prefixlen <= 32:
                ips.add(str(net) if net.prefixlen < 32 else str(net.network_address))
        say("- feed %s: %d entries" % (u.split("/")[2], len(ips) - n0))
    return sorted(ips)[:9500]


def main():
    if MODE == "lint":
        return lint()
    if not TOKEN:
        say("no CLOUDFLARE_API_TOKEN (main branch only)")
        return 3
    z = cf("GET", "/zones?name=" + ZONE_NAME)
    if not z.get("success") or not z.get("result"):
        say("zone not reachable: " + errs(z))
        fail("read zone " + ZONE_NAME, errs(z))
        return finish(2)
    zid = z["result"][0]["id"]
    say("### firewall of %s (mode %s)" % (ZONE_NAME, MODE))
    for s in ("always_use_https", "min_tls_version", "tls_1_3", "security_level"):
        j = cf("GET", "/zones/%s/settings/%s" % (zid, s))
        say("- setting %s = %s" % (s, j["result"].get("value") if j.get("success") else "cannot read (" + errs(j) + ")"))
    lists = cf("GET", "/accounts/%s/rules/lists" % ACCOUNT)
    all_lists = (lists.get("result") or []) if lists.get("success") else []
    shared = next((l for l in all_lists if l.get("name") == SHARED), None)
    lst = shared or next((l for l in all_lists if l.get("name") == LIST), None)
    say("- IP list %s: %s" % (lst["name"] if lst else LIST, ("%d items%s" % (lst.get("num_items", 0), " (the account's shared list, refreshed by the weekly firewall run of madeinuaegate: used, never rewritten here)" if shared else "")) if lst else ("not created yet" if lists.get("success") else "cannot read (" + errs(lists) + ")")))
    phases = {}
    for ph in ("http_request_firewall_custom", "http_ratelimit", "http_request_firewall_managed"):
        r = entry(zid, ph)
        if isinstance(r, tuple):
            say("- %s: cannot read (%s)" % (ph, r[1]))
            fail("read " + ph, r[1])
            return finish(2)
        phases[ph] = r or []
        say("- %s: %d rule(s)%s" % (ph, len(phases[ph]), "".join("\n  · " + (x.get("description") or x.get("action", "")) for x in phases[ph])))
    if MODE == "check":
        say("")
        say("(check only: nothing was changed)")
        return 0
    ours = lambda r: str(r.get("description") or "").startswith("MGC-")
    if MODE == "remove":
        for ph in ("http_request_firewall_custom", "http_ratelimit"):
            res = put_phase(zid, ph, strip_ids([r for r in phases[ph] if not ours(r)]))
            say("- %s without our rules: %s" % (ph, res))
            if res != "ok":
                fail("remove our rules from " + ph, res)
        say("- managed ruleset and zone settings left as they are")
        return finish()
    say("")
    say("#### apply")
    for s, v in (("always_use_https", "on"), ("min_tls_version", "1.2"), ("tls_1_3", "on")):
        j = cf("PATCH", "/zones/%s/settings/%s" % (zid, s), {"value": v})
        res = "ok" if j.get("success") else "FAILED " + errs(j)
        say("- %s = %s: %s" % (s, v, res))
        if res != "ok":
            fail("zone setting %s = %s" % (s, v), res)
    if not lists.get("success"):
        fail("read the account's IP lists", "FAILED " + errs(lists) + " (rule 1, the IP block list, is left out of the custom rules)")
    if not lst and lists.get("success"):
        j = cf("POST", "/accounts/%s/rules/lists" % ACCOUNT, {"name": LIST, "kind": "ip", "description": "Made in GCC: public block lists (deploy/firewall.py)"})
        lst = j.get("result") if j.get("success") else None
        say("- create list %s: %s" % (LIST, "ok" if lst else "FAILED " + errs(j)))
        if not lst:
            fail("create IP list " + LIST, "FAILED " + errs(j) + " (rule 1, the IP block list, is left out of the custom rules)")
    if lst and not shared:
        ips = feed_ips()
        if len(ips) >= 50:
            j = cf("PUT", "/accounts/%s/rules/lists/%s/items" % (ACCOUNT, lst["id"]), [{"ip": ip} for ip in ips])
            say("- list %s: %d entries %s" % (LIST, len(ips), "sent" if j.get("success") else "FAILED " + errs(j)))
            if not j.get("success"):
                fail("IP list %s entries" % LIST, "FAILED " + errs(j))
        else:
            say("- list %s: feeds gave %d entries, list kept as it is" % (LIST, len(ips)))
    rules = [dict(r, expression=r["expression"].replace("$" + LIST, "$" + lst["name"]), description=r["description"].replace(LIST, lst["name"])) for r in RULES] if lst else RULES[1:]
    keep = strip_ids([r for r in phases["http_request_firewall_custom"] if not ours(r)])
    res = put_phase(zid, "http_request_firewall_custom", keep + strip_ids(rules))
    say("- custom rules (%d, ours: MGC-): %s" % (len(keep) + len(rules), res))
    if res != "ok":
        fb = [dict(r, expression=r.get("fallback", r["expression"])) for r in rules]
        fres = put_phase(zid, "http_request_firewall_custom", keep + strip_ids(fb))
        say("- custom rules, the narrower fallback set: %s" % fres)
        fail("custom rules", res + " (the narrower fallback set: " + fres + ")")
    rate = strip_ids([r for r in phases["http_ratelimit"] if not ours(r)])
    if rate:
        say("- rate limiting: kept (the zone already has its own rate-limit rule)")
    else:
        res = put_phase(zid, "http_ratelimit", strip_ids([RATE]))
        say("- rate limiting: %s" % res)
        if res != "ok":
            fres = put_phase(zid, "http_ratelimit", strip_ids([dict(RATE, expression=RATE["fallback"])]))
            say("- rate limiting, the narrower fallback: %s" % fres)
            fail("rate limiting", res + " (the narrower fallback: " + fres + ")")
    rs = cf("GET", "/zones/%s/rulesets" % zid)
    avail = [r for r in (rs.get("result") or []) if r.get("kind") == "managed" and r.get("phase") == "http_request_firewall_managed"]
    say("- managed rulesets this zone may run: " + (", ".join("%s (%s)" % (r.get("name"), r.get("id")) for r in avail) or "none listed"))
    free = next((r["id"] for r in avail if "free" in str(r.get("name", "")).lower()), None) or (avail[0]["id"] if len(avail) == 1 else FREE_MANAGED)
    if not any((r.get("action_parameters") or {}).get("id") == free for r in phases["http_request_firewall_managed"]):
        managed = strip_ids(phases["http_request_firewall_managed"]) + [{"action": "execute", "expression": "true", "description": "MGC-M Cloudflare Free Managed Ruleset", "action_parameters": {"id": free}}]
        res = put_phase(zid, "http_request_firewall_managed", managed)
        say("- managed rules: %s" % res)
        if res != "ok":
            fail("managed rules", res)
    else:
        say("- managed rules: already deployed")
    return finish()


rc = main()
if SUM:
    try:
        with open(SUM, "a", encoding="utf-8") as f:
            f.write("\n".join(out) + "\n")
    except Exception:
        pass
sys.exit(rc)
