# MADE IN GCC: interactive prototype (Phase 1)

«منصة صنع في الخليج» / MADE IN GCC (www.madeingcc.org): *Connecting GCC Industries, Manufacturers, Suppliers, Buyers and
Opportunities.* This folder is the first working prototype of the home page: a 3D map of the six GCC countries with a walking guide, «زايد / Zayed»,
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
| Guide | **Name.** «زايد / Zayed», the owner's guide persona (also live on Anam, next row).<br>**Model.** Beside the map he is a realistic grey-haired man with glasses in a dark navy suit, white shirt and dark tie: Microsoft Rocketbox `Business_Male_02` (MIT, `ASSETS-LICENSES.md`) with Rocketbox's own motion-capture clips. 0.7 MB meshopt GLB + 1.3 MB WebP textures, loaded after the map, with a still (`poster.webp`) where he will stand while it loads.<br>**Scene.** He has his own camera and lights over the map: a warm key light with soft shadow, a cool rim light from the hologram, a contact shadow at his feet. On a desktop he stands at about 70 % of the map's height at the side of the table; on a phone, smaller, in a bottom corner.<br>**Movement.** On a country pick the camera flies there, he walks along the table edge to that country's side (`Walk`), leans over the table with his hands on it (`Table`), presents the country with the hand on its side (`PresentL`/`PresentR`), then turns to the visitor and talks (`Talk`, jaw and blinks).<br>**Speech.** A speech bubble and a subtitle bar show the line word by word in Arabic or English. Voice is optional («الصوت / Voice», the browser's speechSynthesis); with voice on, the words follow the speech.<br>**Tour.** «ابدأ الجولة الإرشادية / Start guided tour» visits all six countries in order (Kuwait → Saudi Arabia → Bahrain → Qatar → UAE → Oman), with a short intro at each; «إيقاف الجولة / Stop tour» ends it.<br>**Swap him.** Put another rigged avatar in `public/models/guide/` with the same file names and the same clip names (`Idle`, `Walk`, `Table`, `PresentL`, `PresentR`, `Talk`), converted with `scripts/guide/` (any Rocketbox avatar works as it is: same skeleton). |
| Live Zayed (Anam) | **Button.** «🎥 كلّم زايد مباشرة / Talk to Zayed live» over the map (in the hero strip on phones), in every country panel and in the AI Business Assistant section.<br>**Card.** A hologram call card with Zayed's live video (Anam JS SDK 4.29.3, a lazy chunk), its state (connecting / live / ended / error), mute, end call and live captions of what he says. While it is open the 3D figure stops, idles and turns toward it.<br>**Off.** Without the Anam key (or with no Pages Function, as in `npm run preview`) the button reads «زايد المباشر قريباً / Live Zayed coming soon» and the card offers the text assistant. See «Live Zayed» below. |
| Country panel | **Overview.** A short factual overview with no unsourced figures.<br>**Two switches.** «صنع في <الدولة> / Made in …» and «المناقصات والموردون / Tenders & Suppliers», with an animated gold → blue change of the panel and the map.<br>**Saudi Arabia and the UAE.** Full panels with counts, top sectors, up to 6 sample factories (canonical profile URLs) and sample open tenders/RFQs.<br>**Qatar, Kuwait, Oman.** The same structure with their real counts and sectors.<br>**Bahrain.** «قريباً / Coming soon», with no numbers.<br>Every panel says «المصدر: <platform> · محدَّث <date>». |
| Members only (owner, 2026-12-03) | Tenders and RFQs are shown as teasers only: title, sector, city and closing date, a «🔒 للأعضاء فقط / Members only» badge, and a link to the national platform's list page. The issuing body, value, documents and official links are never shown. A «الباقات / Plans» menu item opens the GCC plans (`config/plans.json`, the UAE plans with GCC in place of UAE). |
| Footer | The owner's identity lines, word for word: «تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي» · «المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي» (and the English). The data and asset credits follow. GCC Tenders Gate (gcctendersgate.org) appears only as a sister-platform link; there is no API integration. |
| Assistant | **Search.** Text only, over the snapshot and the search index only. Arabic and English keywords and synonyms (cables/كابلات, construction/مقاولات, …), with country and intent detection. Answers come as result cards that link to the national platforms.<br>**Honesty.** With no match, it says so and offers the platform links. Bahrain → coming soon.<br>**Identity.** «د. محمد حمزة الحسيني، المطوّر التقني العالمي» / "Dr. Mohamed Hamza ElHouseni, the global technical developer".<br>**Links.** It never opens pasted links and says so, for safety. |
| Languages | Arabic by default (RTL), English (LTR). The toggle switches every string, the map labels and the document direction, and the choice is remembered. Font: Tajawal. |
| Accessibility and fallback | **Menu and keyboard.** A normal top menu; the country list works with the keyboard (arrow keys, Home/End, Enter).<br>**2D map.** An SVG map, chosen from the menu or used automatically when WebGL is missing or the device is low-end (under 2 GB of memory or a single CPU core). A notice explains the switch.<br>**Reduced motion.** `prefers-reduced-motion` turns off camera flights and walking.<br>**Phone (390 px).** Map on top, a two-column country grid and bottom sheets below, no horizontal scroll. |
| Performance | The first load is about 1.0 MB before compression (JS 773 KB, about 203 KB gzip; CSS 42 KB; geo 62 KB; snapshot 24 KB; textures 360 KB). The guide (code 82 KB, model and textures 2.0 MB), the Anam SDK (122 KB, about 31 KB gzip, only when a live call starts) and the chat's search index (1.2 MB, about 236 KB gzip) load lazily. The pixel ratio is capped at 1.5 on phones and 2 on desktops; phones get a smaller shadow map and no bloom. `dist/` totals 4.7 MB. |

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

- **The guide.** A realistic real-time avatar, not a photoreal human. Rocketbox avatars date from 2020: up close his face, hands and
  hair cards read as a good game character, not a person; the face is small at the scene's scale, his lips do not form words (only
  the jaw moves), and the glasses are drawn in code. There is still a small shading fold at the back of his left sleeve in some poses.
  Beside the map, Zayed is this suited 3D figure; on the live call he is the owner's Anam avatar in a kandura and ghutra. The two do not
  look alike yet (the owner's choice for now: the 3D figure stays the walking guide).
- **Voice.** It is the browser's speechSynthesis, off by default, and its quality depends on the device.
- **Plans.** Registration and payment are not active. The plans dialog only lists the plans.
- **The assistant.** It is a keyword and synonym matcher in the browser, not an AI model. It knows only the snapshot.
- **The page.** It is `noindex`: this is a prototype, not the production site.

## Next phases

1. **Live Zayed.** The owner sets `ANAM_API_KEY` on the Pages project; the button then opens the real call. Later: one shared rate limit (KV or a Durable Object) instead of the per-isolate one, and Turnstile before a token is made.
2. **Phase 2.** Live data instead of the committed snapshot: a scheduled job that rebuilds the snapshot, or the platforms' read APIs, and member sign-in for the members-only details. Also the GCC plans' registration and payment, and the Bahrain platform when it launches.
3. **Phase 3.** One Zayed: his photoreal Anam presence as the guide of the map too (in place of the Rocketbox figure), and Anam tools over the same data (fly to a country, open a panel, search the snapshot).
4. **Later.** Industry and sector layers on the map (industrial zones, free zones), and a cross-border search across the five platforms.

## Files

```
app/
  index.html                 the page (menu, map layers, panel, chat, subtitles, footer, plans dialog)
  src/main.ts                state, selection, tour, 3D/2D switch, language, chat and plans wiring
  src/map3d.ts               three.js scene: extruded countries, edges, labels, picking, camera flights
  src/map2d.ts               the SVG fallback map
  src/guide.ts               the guide: model, materials, glasses, his own camera and lights, walk / lean / present / talk
  src/zayed.ts               the live Zayed button and call card (Anam SDK, loaded on the first call)
  src/narrator.ts            word-by-word subtitles + optional speech
  src/sections.ts            the six cards, the sections below the map and the holo panels (real totals)
  src/panel.ts               the country panel (overview, Made in …, Tenders & Suppliers)
  src/chat.ts                the text assistant
  src/countries.ts           the six countries (names, capitals, overview, label/guide positions), projection
  src/data.ts, src/i18n.ts   data types and helpers; every UI string in Arabic and English
  src/style.css              styles (desktop, phone ≤ 760 px, reduced motion)
  config/plans.json          the GCC plans (copied from Made in UAE, owner decision 2026-12-03)
  public/data/               gcc-geo.json, GEO-SOURCE.md, snapshot.json, search-index.json
  public/models/guide/       the guide: guide.glb, WebP textures, poster.webp
  public/textures/           relief and night lights (scripts/make-terrain.py)
  scripts/                   snapshot.mjs, extract-geo.mjs, make-terrain.py, guide/ (convert, pack, textures; run by hand)
  functions/                 the Pages Function /api/zayed/session (functions/_lib/zayed.js)
  test/                      node --test tests of that function (npm test)
  public/img/zayed.webp      Zayed's photo (the owner's Anam avatar)
  ASSETS-LICENSES.md         sources and licences of the assets
```
