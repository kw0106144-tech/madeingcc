# MADE IN GCC: interactive prototype (Phase 1)

«منصة صنع في الخليج» / MADE IN GCC (www.madeingcc.org): *Connecting GCC Industries, Manufacturers, Suppliers, Buyers and
Opportunities.* This folder is the first working prototype of the home page: a 3D map of the six GCC countries with a walking guide,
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
npm run preview     # serves dist/ on http://localhost:4173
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
| Guide | **Model.** «المرشد / The Guide»: a realistic grey-haired man with glasses in a dark navy suit, white shirt and dark tie: Microsoft Rocketbox `Business_Male_02` (MIT, `ASSETS-LICENSES.md`) with Rocketbox's own motion-capture clips. 0.7 MB meshopt GLB + 1.3 MB WebP textures, loaded after the map, with a still (`poster.webp`) where he will stand while it loads.<br>**Scene.** He has his own camera and lights over the map: a warm key light with soft shadow, a cool rim light from the hologram, a contact shadow at his feet. On a desktop he stands at about 70 % of the map's height at the side of the table; on a phone, smaller, in a bottom corner.<br>**Movement.** On a country pick the camera flies there, he walks along the table edge to that country's side (`Walk`), leans over the table with his hands on it (`Table`), presents the country with the hand on its side (`PresentL`/`PresentR`), then turns to the visitor and talks (`Talk`, jaw and blinks).<br>**Speech.** A speech bubble and a subtitle bar show the line word by word in Arabic or English. Voice is optional («الصوت / Voice», the browser's speechSynthesis); with voice on, the words follow the speech.<br>**Tour.** «ابدأ الجولة الإرشادية / Start guided tour» visits all six countries in order (Kuwait → Saudi Arabia → Bahrain → Qatar → UAE → Oman), with a short intro at each; «إيقاف الجولة / Stop tour» ends it.<br>**Swap him.** Put another rigged avatar in `public/models/guide/` with the same file names and the same clip names (`Idle`, `Walk`, `Table`, `PresentL`, `PresentR`, `Talk`), converted with `scripts/guide/` (any Rocketbox avatar works as it is: same skeleton). |
| Country panel | **Overview.** A short factual overview with no unsourced figures.<br>**Two switches.** «صنع في <الدولة> / Made in …» and «المناقصات والموردون / Tenders & Suppliers», with an animated gold → blue change of the panel and the map.<br>**Saudi Arabia and the UAE.** Full panels with counts, top sectors, up to 6 sample factories (canonical profile URLs) and sample open tenders/RFQs.<br>**Qatar, Kuwait, Oman.** The same structure with their real counts and sectors.<br>**Bahrain.** «قريباً / Coming soon», with no numbers.<br>Every panel says «المصدر: <platform> · محدَّث <date>». |
| Members only (owner, 2026-12-03) | Tenders and RFQs are shown as teasers only: title, sector, city and closing date, a «🔒 للأعضاء فقط / Members only» badge, and a link to the national platform's list page. The issuing body, value, documents and official links are never shown. A «الباقات / Plans» menu item opens the GCC plans (`config/plans.json`, the UAE plans with GCC in place of UAE). |
| Footer | The owner's identity lines, word for word: «تعمل تحت مظلة اتحاد الصناعات لدول مجلس التعاون الخليجي» · «المشغّل: مجمع للتعامل الإلكتروني ايتندر جيت شركة الشخص الواحد ذ.م.م – دبي» (and the English). The data and asset credits follow. GCC Tenders Gate (gcctendersgate.org) appears only as a sister-platform link; there is no API integration. |
| Assistant | **Search.** Text only, over the snapshot and the search index only. Arabic and English keywords and synonyms (cables/كابلات, construction/مقاولات, …), with country and intent detection. Answers come as result cards that link to the national platforms.<br>**Honesty.** With no match, it says so and offers the platform links. Bahrain → coming soon.<br>**Identity.** «د. محمد حمزة الحسيني، المطوّر التقني العالمي» / "Dr. Mohamed Hamza ElHouseni, the global technical developer".<br>**Links.** It never opens pasted links and says so, for safety. |
| Languages | Arabic by default (RTL), English (LTR). The toggle switches every string, the map labels and the document direction, and the choice is remembered. Font: Tajawal. |
| Accessibility and fallback | **Menu and keyboard.** A normal top menu; the country list works with the keyboard (arrow keys, Home/End, Enter).<br>**2D map.** An SVG map, chosen from the menu or used automatically when WebGL is missing or the device is low-end (under 2 GB of memory or a single CPU core). A notice explains the switch.<br>**Reduced motion.** `prefers-reduced-motion` turns off camera flights and walking.<br>**Phone (390 px).** Map on top, a two-column country grid and bottom sheets below, no horizontal scroll. |
| Performance | The first load is about 1.0 MB before compression (JS 765 KB, about 197 KB gzip; CSS 38 KB; geo 62 KB; snapshot 24 KB; textures 360 KB). The guide (code 82 KB, model and textures 2.0 MB) and the chat's search index (1.2 MB, about 236 KB gzip) load lazily. The pixel ratio is capped at 1.5 on phones and 2 on desktops; phones get a smaller shadow map and no bloom. `dist/` totals 4.7 MB. |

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
  His name is «المرشد / The Guide» until the owner names him.
- **Voice.** It is the browser's speechSynthesis, off by default, and its quality depends on the device.
- **Plans.** Registration and payment are not active. The plans dialog only lists the plans.
- **The assistant.** It is a keyword and synonym matcher in the browser, not an AI model. It knows only the snapshot.
- **The page.** It is `noindex`: this is a prototype, not the production site.

## Next phases

1. **Phase 2.** Live data instead of the committed snapshot: a scheduled job that rebuilds the snapshot, or the platforms' read APIs, and member sign-in for the members-only details. Also the GCC plans' registration and payment, and the Bahrain platform when it launches.
2. **Phase 3.** The final realistic avatar: a photoreal, speaking guide (Anam, as approved by the owner) in place of the Rocketbox model, with real voice and lip sync, and an AI assistant with tools over the same data.
3. **Later.** Industry and sector layers on the map (industrial zones, free zones), and a cross-border search across the five platforms.

## Files

```
app/
  index.html                 the page (menu, map layers, panel, chat, subtitles, footer, plans dialog)
  src/main.ts                state, selection, tour, 3D/2D switch, language, chat and plans wiring
  src/map3d.ts               three.js scene: extruded countries, edges, labels, picking, camera flights
  src/map2d.ts               the SVG fallback map
  src/guide.ts               the guide: model, materials, glasses, his own camera and lights, walk / lean / present / talk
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
  ASSETS-LICENSES.md         sources and licences of the assets
```
