# MADE IN GCC: interactive prototype (Phase 1)

«منصة صنع في الخليج» / MADE IN GCC (www.madeingcc.org): *Connecting GCC Industries, Manufacturers, Suppliers, Buyers and
Opportunities.* This folder is the first working prototype of the home page: a 3D map of the six GCC countries with its guide «زايد / Zayed» standing beside it as a moving, talking hologram,
country panels built from the national «Made in …» platforms' real data, and a text assistant. It is a static site (Vite +
TypeScript + three.js) with no backend.

## Run it

Node 22 (22.12 or newer).

```bash
cd app
npm ci              # three 0.187.0, typescript 6.0.3, vite 8.3.8, @types/three (pinned, lockfile committed)
npm run snapshot    # optional: re-read the five national repos → public/data/snapshot.json + search-index.json
npm run dev         # http://localhost:5173
npm run build       # type check + static build → dist/
npm run preview     # serves dist/ on http://localhost:4173 (no Pages Function: live Zayed shows «قريباً»)
npm test            # the /api/zayed/session tests (mocked Anam)
```

`npm run snapshot` expects the national repositories next to this one, in `/home/user/madeinsaudigate`, `madeinuaegate`,
`madeinqatargate`, `madeinkuwaitgate` and `madeinomangate`. Each path can be overridden with `MIG_REPO_SA`, `MIG_REPO_AE`,
`MIG_REPO_QA`, `MIG_REPO_KW` or `MIG_REPO_OM`, and `MIG_TODAY=YYYY-MM-DD` builds the snapshot as of a given date. The committed
snapshot was made on **2026-12-03**, so the site works without the repos.

URL switches: `?lang=en`, `?view=2d`, `?country=SA` (or AE, QA, KW, BH, OM), `?eco=tenders`.

## What works

| Area | What is there |
|---|---|
| 3D map | **Map.** The six countries are extruded with a bevel from Natural Earth boundaries (`public/data/GEO-SOURCE.md`) on a dark holographic console with cyan and gold lit edges, seen in perspective. The neighbours are dim and unlabelled; no maritime lines are drawn.<br>**Look.** A night map: real relief (NOAA ETOPO1) and real city lights (NASA Black Marble) in gold; holo glass panels with real totals; bloom on desktops only.<br>**Interaction.** Labels in Arabic or English; hover highlights, click selects; orbit and zoom within limits; smooth camera flights that keep the country clear of the panel and of the guide. |
| Guide | **Zayed, nobody else** (owner, 2026-12-03: «حط زايد متحطش حد تاني»; then «زايد لازم يتكلم زي باقي المساعدين ويتحرك ويمشي على الصفحة، ميبقاش واقف»). «زايد / Zayed» is the owner's own photoreal Anam avatar (a white kandura, ghutra and black agal), the same face and voice as his live call. There is no 3D human model.<br>**A moving figure, like Reem and Sheikha.** He is no longer a framed photo: he stands on the page beside the map table as a cut-out video, made the way the national assistants are made (Made in Oman Gate `data/reem-live.js`): pre-rendered clips of his own Anam avatar, the office removed frame by frame, packed as «colour over alpha» H.264 and drawn to a canvas (`src/figure.ts`, clips by `scripts/zayed-clips.py`). His avatar's idle loop (`public/media/zayed/zayed-cut-idle.mp4`, muted, seamless) always plays while the page is in view; it rests after 30 s without a sign of the visitor or in a hidden tab.<br>**His welcome, with his own voice.** At the visitor's first tap or key anywhere on an Arabic page (the browsers' autoplay rule; once per tab), or with «▶ اسمع زايد / Hear Zayed» under him (in the hero strip on phones), he says his approved opening greeting (`docs/zayed/system-prompt.md`, OPENING GREETING) with his own Anam voice and lip-sync (`zayed-cut-home.mp4`, 31 s). The bubble from his head and the subtitle bar follow the clip's clock paragraph by paragraph (English subtitles on English pages, where the welcome starts only with the button). The same button stops it. If his picture does not reach the canvas while the voice runs, the voice stops (never a voice without his face moving).<br>**Hologram.** A cyan rim of light that follows his outline, scanlines and a light sweep on him only (drawn on the canvas), gold corner brackets, a cone of light from a floor ring, a slow float; his bust dissolves into the ring. About a quarter of the stage width on a desktop (start side), a smaller figure in a bottom corner on a phone. Reduced motion: his still picture (`public/img/zayed-cut.webp`, the loop's first frame), nothing plays or moves. Save-Data: nothing loads before a tap on him.<br>**He walks.** On a country pick the camera flies there, then he walks along the table edge to that country's side (a step's bob and sway, a lean into the walk, turned toward where he goes), then turns toward the table to present it; on a phone he takes the bottom corner that does not cover the country. A big country that already fills the space beside him (Saudi Arabia, Oman in Arabic) leaves him where he stands. It is HTML over the map, so the 3D view and the 2D fallback show the same Zayed.<br>**Speech.** While a country is narrated he keeps his idle loop (no fake lip-sync): the bubble and the subtitle bar show the line word by word in Arabic or English, his rim glows and a small voice wave moves on his name plate. Voice is optional («الصوت / Voice», the browser's speechSynthesis). While his welcome plays, a country pick does not start a second line: he keeps talking as he walks over.<br>**Tour.** «ابدأ الجولة الإرشادية / Start guided tour» (it stops his welcome) visits all six countries in order (Kuwait → Saudi Arabia → Bahrain → Qatar → UAE → Oman), with a short intro at each; «إيقاف الجولة / Stop tour» ends it. |
| Live Zayed (Anam) | **Button.** «🎥 كلّم زايد مباشرة / Talk to Zayed live» under him (in the hero strip on phones), in every country panel and in the AI Business Assistant section.<br>**In his place.** A hologram frame opens around him; once the call is live the Anam video stream takes the place of his cut-out at the same framing (Anam JS SDK 4.29.3, a lazy chunk), with the office faded by a soft mask (`public/img/zayed-mask.webp`, where he is in any frame of his clips), and small controls on the frame: the state chip (connecting / live / ended / error), mute, end call, live captions and the AI note. His clips rest meanwhile; his welcome, the tour and the narration stop. On a phone the frame opens as a bottom sheet for the call.<br>**Off.** Without the Anam key (or with no Pages Function, as in `npm run preview`) he stays as he is, the buttons read «زايد المباشر قريباً / Live Zayed coming soon» and the frame offers the text assistant. See «Live Zayed» below. |
| Country panel | **Overview.** A short factual overview with no unsourced figures.<br>**Two switches.** «صنع في <الدولة> / Made in …» and «المناقصات والموردون / Tenders & Suppliers», with an animated gold → blue change of the panel and the map.<br>**Saudi Arabia and the UAE.** Full panels with counts, top sectors, up to 6 sample factories (canonical profile URLs) and sample open tenders/RFQs.<br>**Qatar, Kuwait, Oman.** The same structure with their real counts and sectors.<br>**Bahrain.** «قريباً / Coming soon», with no numbers.<br>Every panel says «المصدر: <platform> · محدَّث <date>». |
| Members only (owner, 2026-12-03) | Tenders and RFQs are shown as teasers only: title, sector, city and closing date, a «🔒 للأعضاء فقط / Members only» badge, and a link to the national platform's list page. The issuing body, value, documents and official links are never shown. A «الباقات / Plans» menu item opens the GCC plans (`config/plans.json`, the UAE plans with GCC in place of UAE). |
| Footer | The owner's identity lines, word for word: «تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي» · «المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي» (and the English). The data and asset credits follow. GCC Tenders Gate (gcctendersgate.org) appears only as a sister-platform link; there is no API integration. |
| Assistant | **Search.** Text only, over the snapshot and the search index only. Arabic and English keywords and synonyms (cables/كابلات, construction/مقاولات, …), with country and intent detection. Answers come as result cards that link to the national platforms.<br>**Honesty.** With no match, it says so and offers the platform links. Bahrain → coming soon.<br>**Identity.** «د. محمد حمزة الحسيني، المطوّر التقني العالمي» / "Dr. Mohamed Hamza ElHouseni, the global technical developer".<br>**Links.** It never opens pasted links and says so, for safety. |
| Languages | Arabic by default (RTL), English (LTR). The toggle switches every string, the map labels and the document direction, and the choice is remembered. Font: Tajawal. |
| Accessibility and fallback | **Menu and keyboard.** A normal top menu; the country list works with the keyboard (arrow keys, Home/End, Enter).<br>**2D map.** An SVG map, chosen from the menu or used automatically when WebGL is missing or the device is low-end (under 2 GB of memory or a single CPU core). A notice explains the switch.<br>**Reduced motion.** `prefers-reduced-motion` turns off camera flights, Zayed's clips, his walk and his hologram's animations (his still picture stays).<br>**Phone (390 px).** Map on top, a two-column country grid and bottom sheets below, no horizontal scroll. |
| Performance | The first load is about 1.3 MB before compression (JS 742 KB, about 196 KB gzip; CSS 49 KB; Zayed's still picture and call mask 26 KB; his idle loop 312 KB; geo 62 KB; snapshot 24 KB; textures 360 KB). His welcome clip (1.1 MB) loads only when it is asked for (the first tap or the button). The Anam SDK (122 KB, about 31 KB gzip, only when a live call starts) and the chat's search index (1.2 MB, about 236 KB gzip) load lazily. The canvas draws his clip at 20–25 frames a second; the pixel ratio is capped at 1.5 on phones and 2 on desktops; phones get no bloom. |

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

- **Zayed beside the map.** He moves and speaks only in his two recorded clips: his idle loop and his welcome. While the page narrates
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
  src/map3d.ts               three.js scene: extruded countries, edges, labels, picking, camera flights
  src/map2d.ts               the SVG fallback map
  src/guide.ts               Zayed beside the table: size, his walk to a country (bob, sway, turn), present, talk, the bubble's anchor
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
