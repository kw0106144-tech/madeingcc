# MADE IN GCC: interactive prototype (Phase 1)

«منصة صنع في الخليج» / MADE IN GCC (www.madeingcc.org): *Connecting GCC Industries, Manufacturers, Suppliers, Buyers and
Opportunities.* This folder is the first working prototype of the home page: a holographic map table of the six GCC countries with its guide «زايد / Zayed» standing behind it, moving and talking,
country panels built from the national «Made in …» platforms' real data, and a text assistant. It is a static site (Vite +
TypeScript + three.js) with no backend.

**Where it runs (2026-12-04).** The homepage of www.madeingcc.org is now the 3D presentation room (`../scene/`); this app is served
under **`/explore/`** (the room's menu links to its sections, `/explore/?lang=…#sec-…`). `scripts/build-site.sh` at the repository
root builds it with `VITE_BASE=/explore/` and puts both parts in one folder; `.github/workflows/deploy-site.yml` uploads that folder
from `app/`, so `functions/` (`/api/zayed/session`) stays at the site root. Data, textures and media are read relative to the page
(`/explore/data/…`); the live call's API is absolute (`/api/zayed/session`). The logo is the owner's official Made in GCC logo
(`public/brand/`, made by `../docs/brand/make-assets.py` from `../docs/brand/logo.png`; the light variant has a cream wordmark on the dark
header, the emblem keeps its colours).

## Run it

Node 22 (22.12 or newer).

```bash
cd app
npm ci              # three 0.187.0, typescript 6.0.3, vite 8.3.8, @types/three (pinned, lockfile committed)
npm run snapshot    # optional: re-read the five national repos → public/data/snapshot.json + search-index.json
npm run dev         # http://localhost:5173
npm run build       # type check + static build → dist/ (relative paths; VITE_BASE=/explore/ for the production site)
npm run preview     # serves dist/ on http://localhost:4173 (no Pages Function: live Zayed shows «قريباً»)
npm test            # the /api/zayed/session tests (mocked Anam) and the /api/register tests (node:sqlite stand-in for D1)
```

`npm run snapshot` expects the national repositories next to this one, in `/home/user/madeinsaudigate`, `madeinuaegate`,
`madeinqatargate`, `madeinkuwaitgate` and `madeinomangate`. Each path can be overridden with `MIG_REPO_SA`, `MIG_REPO_AE`,
`MIG_REPO_QA`, `MIG_REPO_KW` or `MIG_REPO_OM`, and `MIG_TODAY=YYYY-MM-DD` builds the snapshot as of a given date. The committed
snapshot was made on **2026-12-03**, so the site works without the repos.

URL switches: `?lang=en`, `?view=2d`, `?country=SA` (or AE, QA, KW, BH, OM), `?eco=tenders`.

## What works

| Area | What is there |
|---|---|
| 3D scene | **The table** (owner, 2026-12-03: «أنا قولتلك عايز زايد واقف وقدامه طربيزه والطربيزه عليها الخريطه»). A glowing holographic map table in a dark command room, seen from the front and slightly from above. The map is its top: the six countries extruded with a bevel from Natural Earth boundaries (`public/data/GEO-SOURCE.md`), real relief (NOAA ETOPO1), real city lights (NASA Black Marble) in gold, gold coasts and borders, the industrial zones as pins, the capitals as one network; the neighbours are dim, unlabelled and stop at the table's edge (clipping planes); no maritime lines. The table has a thick bevelled edge of dark metal (soft room reflections) with a cyan light strip and a gold inner line, an apron of dark glass with the buttons on it, a pedestal and a glow on the floor; a deep blue glow in the room behind him. Bloom on desktops only.<br>**Zayed behind it.** He stands behind the far edge, centred, sized like a man at a table: his head and shoulders over it, the table hiding the rest (the depth test; his clips are a bust and their bottom dissolves into the table's back edge, so no cut edge ever shows). He is one plane in the scene (`src/presenter.ts`, a ShaderMaterial) that shows his still picture, then his moving clips (the canvas of `src/figure.ts`), or his live call. The hologram touch is subtle so he reads as a real man: a soft cyan rim on his outline (brighter while he talks), faint scanlines, a light sweep every 9 s, a cool uplight from the table and a soft glow where he rises over it. He always faces the visitor.<br>**The camera** fits Zayed and the whole table into the part of the canvas the panels leave free. Picking a country never flies away from him: the country lifts and glows on the table with a lit pin label and its capital's beam, Zayed slides a little along the back edge toward it with a step's bob and turns toward it as he presents it, and the camera moves gently toward it (never closer than about 0.84 of the home shot, a slight turn, him always in shot). The tour does the same country by country. Orbit and zoom within limits (always from the front, never behind him).<br>**Labels** in Arabic or English; hover highlights, click selects. |
| Guide | **Zayed, nobody else** (owner, 2026-12-03: «حط زايد متحطش حد تاني»; then «زايد لازم يتكلم زي باقي المساعدين ويتحرك ويمشي على الصفحة، ميبقاش واقف»). «زايد / Zayed» is the owner's own photoreal Anam avatar (a white kandura, ghutra and black agal), the same face and voice as his live call. There is no 3D human model.<br>**His clips, like Reem and Sheikha.** Pre-rendered clips of his own Anam avatar, the office removed frame by frame, packed as «colour over alpha» H.264 and unpacked to a canvas (`src/figure.ts`, clips by `scripts/zayed-clips.py`, the method of Made in Oman Gate `data/reem-live.js`); the scene uploads each new frame to his plane. His avatar's idle loop (`public/media/zayed/zayed-cut-idle.mp4`, muted, seamless) always plays while the page is in view; it rests after 30 s without a sign of the visitor or in a hidden tab.<br>**His welcome, with his own voice.** At the visitor's first tap or key anywhere on an Arabic page (the browsers' autoplay rule; once per tab), or with «▶ اسمع زايد / Hear Zayed» on the table's front (in the hero strip on phones), or a tap on him, he says his approved opening greeting (`docs/zayed/system-prompt.md`, OPENING GREETING) with his own Anam voice and lip-sync (`zayed-cut-home.mp4`, 31 s). The speech bubble at his head (beside it when there is no room above) and the subtitle bar follow the clip's clock paragraph by paragraph (English subtitles on English pages, where the welcome starts only with the button). The same button stops it. If his picture does not reach the canvas while the voice runs, the voice stops (never a voice without his face moving).<br>**Speech.** While a country is narrated he keeps his idle loop (no fake lip-sync): the bubble and the subtitle bar show the line word by word in Arabic or English, his rim glows and a small voice wave moves on his name plate (on the table's back edge). Voice is optional («الصوت / Voice», the browser's speechSynthesis). While his welcome plays, a country pick does not start a second line: he keeps talking as he turns to it.<br>**Tour.** «ابدأ الجولة الإرشادية / Start guided tour» (it stops his welcome) visits all six countries in order (Kuwait → Saudi Arabia → Bahrain → Qatar → UAE → Oman), with a short intro at each; «إيقاف الجولة / Stop tour» ends it. |
| Live Zayed (Anam) | **Button.** «🎥 كلّم زايد مباشرة / Talk to Zayed live» on the table's front (in the hero strip on phones), in every country panel and in the AI Business Assistant section.<br>**In his place, behind the table.** Once the call is live the Anam video stream (Anam JS SDK 4.29.3, a lazy chunk) becomes the texture of his plane in the scene, at his clips' framing, with the office faded by a soft mask (`public/img/zayed-mask.webp`, where he is in any frame of his clips): he talks live from behind the table. The controls stay HTML: the state chip (connecting / live / ended / error), the live captions and the AI note beside him, mute and end call on the table's front. His clips rest meanwhile; his welcome, the tour and the narration stop. On a phone the camera moves closer to him for the call and its controls run along the bottom of the map.<br>**Off.** Without the Anam key (or with no Pages Function, as in `npm run preview`) he stays as he is, the buttons read «زايد المباشر قريباً / Live Zayed coming soon» and a note beside him offers the text assistant. See «Live Zayed» below. |
| Country panel | **Overview.** A short factual overview with no unsourced figures.<br>**Two switches.** «صنع في <الدولة> / Made in …» and «المناقصات والموردون / Tenders & Suppliers», with an animated gold → blue change of the panel and the map.<br>**Saudi Arabia and the UAE.** Full panels with counts, top sectors, up to 6 sample factories (canonical profile URLs) and sample open tenders/RFQs.<br>**Qatar, Kuwait, Oman.** The same structure with their real counts and sectors.<br>**Bahrain.** «قريباً / Coming soon», with no numbers.<br>Every panel says «المصدر: <platform> · محدَّث <date>». |
| Members only (owner, 2026-12-03) | Tenders and RFQs are shown as teasers only: title, sector, city and closing date, a «🔒 للأعضاء فقط / Members only» badge, and a link to the national platform's list page. The issuing body, value, documents and official links are never shown. A «الباقات / Plans» menu item opens the GCC plans (`config/plans.json`, the UAE plans with GCC in place of UAE). |
| Footer | The owner's identity lines, word for word: «تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي» · «المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي» (and the English). The data and asset credits follow. GCC Tenders Gate (gcctendersgate.org) appears only as a sister-platform link; there is no API integration. |
| Assistant | **Search.** Text only, over the snapshot and the search index only. Arabic and English keywords and synonyms (cables/كابلات, construction/مقاولات, …), with country and intent detection. Answers come as result cards that link to the national platforms.<br>**Honesty.** With no match, it says so and offers the platform links. Bahrain → coming soon.<br>**Identity.** «د. محمد حمزة الحسيني، المطوّر التقني العالمي» / "Dr. Mohamed Hamza ElHouseni, the global technical developer".<br>**Links.** It never opens pasted links and says so, for safety. |
| Languages | Arabic by default (RTL), English (LTR). The toggle switches every string, the map labels and the document direction, and the choice is remembered. Font: Tajawal. |
| Accessibility and fallback | **Menu and keyboard.** A normal top menu; the country list works with the keyboard (arrow keys, Home/End, Enter).<br>**2D map: the static layered table.** An SVG map drawn as the table top (a card with a bezel, gold and cyan edges, a slight tilt) in front of Zayed, whose picture stands behind its far edge, his bottom hidden by it. It is chosen from the menu, used automatically when WebGL is missing or the device is low-end (under 2 GB of memory or a single CPU core; a notice explains the switch), and it is the default with reduced motion. His clips and welcome play there too (not with reduced motion); the live call shows over his picture.<br>**Reduced motion.** `prefers-reduced-motion` opens the static layered view with his still picture (`public/img/zayed-cut.webp`): no clips, no camera moves, no slide, no animations. The 3D view stays available from the menu, without motion.<br>**Phone (390 px).** The same scene, the camera fitted so that Zayed and the table both fit (he is smaller; room above him for the speech bubble); the country window and the sections below the map, no horizontal scroll. |
| Performance | The first load is about 1.3 MB before compression (JS 752 KB, about 200 KB gzip; CSS 48 KB; Zayed's still picture and call mask 26 KB; his idle loop 312 KB; geo 62 KB; snapshot 24 KB; textures 360 KB). His welcome clip (1.1 MB) loads only when it is asked for (the first tap or the button). The Anam SDK (122 KB, about 31 KB gzip, only when a live call starts) and the chat's search index (1.2 MB, about 236 KB gzip) load lazily. The canvas unpacks his clip at 20–25 frames a second and the scene uploads only new frames; the pixel ratio is capped at 1.5 on phones and 1.75 on desktops; phones get no bloom. |

## Registration: `/api/register`

The page `/register/` (built by `seo/register.mjs`) posts its six-step form to `functions/api/register.js` (logic in
`functions/_lib/register.js`, tests in `test/register.test.mjs`). POST only: every field is validated on the server, the fee comes
from the server's own plan table (4,000 · 10,000 · 25,000 · 50,000 · 100,000 AED a year, VAT 5 %), and the answer is
`201 {ref: "MGCC-YYYY-NNNNNN", invoice: {no, plan, net, vat, total, currency}}`. A repeated send with the same `idem` key returns the
first answer; senders are rate-limited by keyed hashes (no raw IP is stored); no files and no card data are accepted; nothing of a
request is logged. The requests are stored in the D1 binding `DB` (database `madeingcc-db`, table `registrations`, `schema.sql`:
`CREATE … IF NOT EXISTS` only). Without the binding or the schema the function answers `503 {code: "db_off"}` and the page shows the
platform's e-mail and phones. CI creates the database, applies `schema.sql` and binds it (`.github/workflows/deploy-site.yml`). No
e-mail is sent by the function: the team reads new rows in Cloudflare → D1 → `madeingcc-db` and e-mails the invoice and payment details.

## Live Zayed: the session-token endpoint

The browser never holds the Anam API key. `functions/api/zayed/session.js` is a Cloudflare Pages Function (logic in
`functions/_lib/zayed.js`, tests in `test/zayed-session.test.mjs`, `npm test`):

- `GET /api/zayed/session` → `200 {"live":true}` when the key is set, else `503 {"code":"zayed_off"}`. It makes no token.
- `POST /api/zayed/session` → `200 {"sessionToken":"…"}` and nothing else. It calls Anam's `POST https://api.anam.ai/v1/auth/session-token`
  with `Authorization: Bearer $ANAM_API_KEY` and the body `{"personaConfig":{"personaId":"<Zayed>"}}`. Refusals:
  - `503 zayed_off` without the key;
  - `403 origin_refused` unless the `Origin` is https://madeingcc.org, https://www.madeingcc.org, `https://<project>.pages.dev` or one
    of its preview hosts, or `http://localhost` / `http://127.0.0.1`;
  - `429 rate_limited` (with `Retry-After`) after 5 tokens per IP in 10 minutes. The limit is in memory, per isolate: a v1 limit, not a
    global one;
  - `502 zayed_upstream` when Anam fails. Only the status number is logged, never the key or Anam's answer.

Deployment (the owner, in Cloudflare → Workers & Pages → the Pages project): build from this folder (root directory `app`, build
command `npm run build`, output `dist`; Pages finds `functions/` next to `dist/`). Then, under Settings → Variables and Secrets:

| Name | Kind | Value |
|---|---|---|
| `ANAM_API_KEY` | **Secret** (encrypted) | the owner's Anam API key. Never in the repository, in `wrangler.toml` `[vars]` or in logs |
| `ZAYED_PERSONA_ID` | optional variable | default `f1d379df-763d-413f-8cb3-656b81ea4d62` (persona «زايد / Zayed») |
| `PAGES_PROJECT` | optional variable | the Pages project name, for its `*.pages.dev` origins (default `madeingcc`) |

Locally, `npx wrangler pages dev dist` with a `.dev.vars` file holding `ANAM_API_KEY=…` serves the page and the function together
(`.dev.vars` is git-ignored). Zayed's prompt and knowledge live in Anam (`docs/zayed/`); this page does not change them.

## Data: what is real, what is sample

- All figures are computed by `scripts/snapshot.mjs` from the national repositories' own data files, using each platform's own list
  code, so the counts match what the platforms show. "Open" means the closing date is strictly after today in that country's time
  zone.
- Only public fields are copied. The script refuses to write if any output looks like an e-mail address or a phone number. Fields
  the platforms keep for members (issuing body, value, reference, documents) are never copied.
- «عينة / sample» in the UI means *a small selection of real records*, not invented ones: up to 6 factories (one per sector) and
  open tenders/RFQs, for Saudi Arabia and the UAE. The factories are the platforms' public-source directory rows and carry their
  label «بيانات من مصادر عامة – غير مسجّل في المنصة».
- Snapshot of 2026-12-03:

  | Country | Factories | Products | Open tenders | Open RFQs | Projects | Data updated |
  |---|---|---|---|---|---|---|
  | Saudi Arabia | 713 | 1,147 | 81 | 17 | 109 | 2026-11-29 |
  | UAE | 677 | 561 | 36 | 21 | 50 | 2026-12-03 |
  | Qatar | 551 | 300 | 17 | 0 | 14 | 2026-12-03 |
  | Kuwait | 696 | 0 | 168 | 188 | 19 | 2026-12-03 |
  | Oman | 711 | 0 | 158 | 0 | 28 | 2026-11-29 |
  | Bahrain | coming soon: no figures | | | | | |

- The open counts are as of the snapshot day. The panel re-checks each sample's closing date in the browser, so an item that has
  closed since is hidden. Re-run `npm run snapshot` to refresh.

## What is placeholder in this prototype

- **Zayed behind the table.** He is a flat picture in the scene, always turned to the camera; the orbit is limited to the front so his flatness never shows. He moves and speaks only in his two recorded clips: his idle loop and his welcome. While the page narrates
  a country his face keeps its idle motion and his lips do not form the narrated words (no fake lip-sync); the live call is the
  Zayed who answers. The live call's mask is drawn from his clips' framing: if Anam's stream ever frames him differently, the edges of
  the office can show around him during a call.
- **Voice.** It is the browser's speechSynthesis, off by default, and its quality depends on the device.
- **Plans.** Registration and payment are not active. The plans dialog only lists the plans.
- **The assistant.** It is a keyword and synonym matcher in the browser, not an AI model. It knows only the snapshot.
- **The page.** It is `noindex`: this is a prototype, not the production site.

## Next phases

1. **Live Zayed.** The owner sets `ANAM_API_KEY` on the Pages project; the button then opens the real call. Later: one shared rate limit (KV or a Durable Object) instead of the per-isolate one, and Turnstile before a token is made.
2. **Phase 2.** Live data instead of the committed snapshot: a scheduled job that rebuilds the snapshot, or the platforms' read APIs, and member sign-in for the members-only details. Also the GCC plans' registration and payment, and the Bahrain platform when it launches.
3. **Phase 3.** Anam tools over the same data, so the live Zayed can fly to a country, open a panel and search the snapshot himself.
4. **Later.** Industry and sector layers on the map (industrial zones, free zones), and a cross-border search across the five platforms.

## Files

```
app/
  index.html                 the page (menu, map layers, panel, chat, subtitles, footer, plans dialog)
  src/main.ts                state, selection, tour, 3D/2D switch, language, chat and plans wiring
  src/map3d.ts               three.js scene: the map table (top, bezel, apron, pedestal, floor), countries, labels, picking, the camera fit
  src/presenter.ts           Zayed in the scene: his plane behind the table (still / clips / live stream), rim, fade, slide, turn
  src/map2d.ts               the SVG map: the table top of the static layered view
  src/guide.ts               the HTML over his place: hit area, name plate, the call's chip and captions, the buttons on the table's front
  src/figure.ts              his moving figure: the packed-alpha clips on a canvas, his idle loop, his welcome, the first-tap rule
  src/zayed.ts               the live call in his place: the button, states, controls, captions (Anam SDK, loaded on the first call)
  src/narrator.ts            word-by-word subtitles + optional speech
  src/sections.ts            the six cards, the sections below the map and the holo panels (real totals)
  src/panel.ts               the country panel (overview, Made in …, Tenders & Suppliers)
  src/chat.ts                the text assistant
  src/countries.ts           the six countries (names, capitals, overview, label/guide positions), projection
  src/data.ts, src/i18n.ts   data types and helpers; every UI string in Arabic and English
  src/style.css              styles (desktop, phone ≤ 760 px, reduced motion)
  config/plans.json          the GCC plans (copied from Made in UAE, owner decision 2026-12-03)
  public/data/               gcc-geo.json, GEO-SOURCE.md, snapshot.json, search-index.json
  public/textures/           relief and night lights (scripts/make-terrain.py)
  scripts/                   snapshot.mjs, extract-geo.mjs, make-terrain.py, zayed-clips.py (run by hand)
  functions/                 the Pages Function /api/zayed/session (functions/_lib/zayed.js)
  test/                      node --test tests of that function (npm test)
  public/media/zayed/        his clips: zayed-cut-idle.mp4 (idle loop), zayed-cut-home.mp4 (welcome), packed colour over alpha
  public/img/                zayed-cut.webp (his still picture, the loop's first frame), zayed-mask.webp (the live call's mask)
  ASSETS-LICENSES.md         sources and licences of the assets
```
