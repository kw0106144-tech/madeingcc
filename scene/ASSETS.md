# scene/ — the 3D presentation room: assets, sources, how to rebuild

The room is the homepage of www.madeingcc.org (since 2026-12-04): a Next.js static export (`npm run build` → `out/`) served at `/`,
with the map app (`../app/`) under `/explore/` and the Pages Function `/api/zayed/session` (`../app/functions/`). Both are built into
one folder by `../scripts/build-site.sh` and uploaded by `.github/workflows/deploy-site.yml` (production branch `main`; «Run workflow»
can upload to the preview branch `scene` instead).

```
cd scene && npm ci && npm run build     # prepare.mjs copies the data + textures from ../app/public, then next build
npm run serve                           # http://localhost:4321 (range requests for the videos)
bash ../scripts/build-site.sh           # the whole production folder ../site-dist (/, /explore/), with its checks
SITE=../site-dist node scripts/shots.mjs <dir> [desk-ar,desk-en,phone-ar,explore-desk-ar,…]   # screenshots (Playwright + Chrome; ?shot exposes a debug hook)
```

What happens in the room: the intro card → «ادخل القاعة» (the gesture unlocks his voice) → the camera pushes in and Zayed greets →
the tour: Saudi Arabia, the UAE, Qatar, Kuwait, Oman (each screen rises from its country while he presents it in his own voice, the
tile he speaks about lights), Bahrain («قريباً», a caption only, no clip, no figures) → back to the wide shot. «التالي» skips to the next
country, «أوقف الجولة» stops, any country (on the table, its name, the flag strip) plays its presentation. Captions in Arabic or
English (the English a faithful translation). «🎥 كلّم زايد مباشرة» raises the live call's screen next to him (Anam stream, mute/end,
live captions, the AI note); without the key it says «قريباً». The menu links to the app's sections under `/explore/`.

## Data (copied at build time, not committed)

| In the room | From | Note |
|---|---|---|
| `public/data/gcc-geo.json` | `app/public/data/gcc-geo.json` | Natural Earth 1:10m admin-0 borders (public domain), `app/public/data/GEO-SOURCE.md` |
| `public/textures/*.jpg` | `app/public/textures/` | NOAA ETOPO1 relief, NASA Black Marble city lights (public domain) |
| `public/data/scene-data.json` | `app/public/data/snapshot.json` via `scripts/prepare.mjs` | Only what the screens show: status, platform, counts, top sectors, zones, a few directory names, links, source and dates. Nothing is added or rounded. Every live country's screen says «حسب ما تعرضه المنصة اليوم» with the source and both dates; tenders, RFQs and projects are counts only (🔒 members only), never an issuer, a value or a reference. A count of 0 (Qatar and Oman RFQs, Kuwait and Oman products) is not shown as a number: the tile links to the platform's page instead. Bahrain: «قريباً», no name of a platform, no figures |

## Zayed (Option A: his Anam clips composited over his full-body picture)

| File | Made from | Bytes | SHA-256 |
|---|---|---|---|
| `public/media/zayed/zayed-full-idle.mp4` | the avatar's idle video (`idling_video.mp4`, 1152×768, 17.24 s, 723,262 B, `355fc58d…a073dc`) | 763,676 | `231761d617a5730bb866b21ecd4b66398dd5723b7dd1884a0a79f637c8d25f78` |
| `public/media/zayed/zayed-full-home.mp4` | the greeting, avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` (made earlier for `app/`; 11,429,658 B, `36a6ff3d…19e8a4`), trimmed 1.2–32.2 s | 1,652,269 | `f31616346ce1660561e5d15007436975be63e2d6fce70045adfd84308dcdf367` |
| `public/media/zayed/zayed-full-saudi.mp4` | Saudi Arabia, `avv_e58790d4-2e4e-40d1-8c27-37995ae6329e` (2026-12-03; 16,118,682 B, `3ff2ad4b…5d59371`), trimmed 0.9–46.8 s | 2,430,748 | `8a54d855b16ba05c1241fb1e0da0e00a67a4dc8bdefcb062ec615e96c3bce0f5` |
| `public/media/zayed/zayed-full-uae.mp4` | the UAE, `avv_f40ccc47-98d1-444f-b27d-1c42d7326c64` (2026-12-04; 12,776,951 B, `17b44073…ce2241`), trimmed 1.2–36.2 s | 1,852,790 | `db038e2bf7ab230e8a0d5f7ec008de3cc9882145774b99724790a9cf6eaca09b` |
| `public/media/zayed/zayed-full-qatar.mp4` | Qatar, `avv_2ac38d85-08e2-4808-b4b6-9635b1d968cf` (2026-12-04; 11,749,914 B, `077adc05…045410`), trimmed 0.85–33.1 s | 1,720,697 | `4bdf115c2325acd2908fc04de56796b13565b291422ad0b4479ea03bcf34067b` |
| `public/media/zayed/zayed-full-kuwait.mp4` | Kuwait, `avv_91843774-2973-4ec1-ab1c-c8eaf013689a` (2026-12-04; 12,599,784 B, `e306e9ec…69ce350a`), trimmed 1.0–36.0 s | 1,885,588 | `bdc23cc893411cd1ddfa7ca8b6dfc29be34ed15b2989563cdcc2a3ee5276275b` |
| `public/media/zayed/zayed-full-oman.mp4` | Oman, `avv_acbf5d98-d470-4bca-9eac-5a42c3172805` (2026-12-04; 11,921,253 B, `55edd738…e6ff`), trimmed 0.85–34.3 s | 1,788,413 | `2cb40b65d1c10072e9535130a6f63754bce32c91d8773056533a1159f7161f15` |
| `public/img/zayed-full.webp` | the still (loading frame, the live screen's cover) | 37,010 | `b7d06c1bcf9ed80779ed0cb3d1e45c118518337eba4548d206b6b1eb5d250299` |
| `public/img/zayed-full-small.webp` | the same, small | 8,758 | `4ad050a1c2e084531a929e784e5c5f6062dacf471add22e8f1a37be97ee02b13` |
| `public/img/room-poster.webp` | the poster of the no-WebGL / lost-context page (`src/components/Fallback.tsx`): the room's establishing shot, Arabic map names, 1600×1000 | 42,812 | `f2ccaf543cd399a4f72425a7f1a93ce5ed52db45643c252991dc7d9fe3a34b58` |
| `public/img/room-poster-en.webp` | the same, English map names | 42,942 | `663deaeea08bd1fb80426431cbc6e94990a82f665ddd23600d46e7e5d79128dc` |
| `public/img/room-poster-phone.webp` | the same for phones (390×844 at 2×), Arabic | 33,278 | `98b3acb82c1de74a0ee8486c7b409a80c74f612a03d3e60fd572902f1bf817a0` |
| `public/img/room-poster-phone-en.webp` | the same for phones, English | 34,174 | `1981c0939769088304b7a0f148cd463842820b4ff02fb67ce5bd5433c198d708` |
| full body | `docs/scene-refs/ref2-zayed-full-body.jpg` (the owner's reference picture of Zayed) | | |

All seven clips: 12,094,181 bytes (the budget is 12,600,000 bytes, checked by `scripts/build-site.sh`). Only the idle loop loads with the page; each talking clip is fetched when it is
about to play (the tour preloads the next country's clip into the player that is not speaking; two players, both unlocked for sound
in the visitor's first gesture, `src/components/ZayedCharacter.tsx`).

`scripts/zayed-fullbody.py` (rerunnable) cuts the figure out of ref2 and out of every video frame (rembg `u2net_human_seg`, masks
cached as PNG in `--work`), finds where the avatar's face sits on ref2 (template match: scale 0.3375, offset 416,587, score 0.945),
matches the colour once on the idle frame 0, and lays each frame's head and shoulders over ref2's body. The figure is 560×1600
(packed 1120×1600: colour on the left half, the mask as grey on the right half; H.264 veryslow, tune film, CRF 23, the idle loop
CRF 22; AAC 48 kb/s mono; re-encoded 2026-12-04 from the same frames, sharper than the first CRF 25/24 encode; 720 px wide would
need about 29 MB, over the budget, and the body is ref2 up-scaled, so more pixels would add little detail). The seam (rows 772–812 and a 46-row ramp above it) is drawn with the picture's own outline: each video row
there is stretched to the picture's edges and the band takes the picture's alpha, so the arms and the right shoulder have no
ghost or notch; the colour gets a light unsharp mask, the alpha a tighter edge, and the shader a light sharpen (`uSharp`).

In the room he is a natural, solid person (owner, 2026-12-04: «زايد طالع باهت كده خليه طبيعي»): his plane is drawn in the clip's own
colours at full opacity (only the matte cuts him out), with no tint, rim light, glow, scanlines or fog. He is part of the normal
scene pass (a depth pre-pass where he is solid, then his colour: the table hides him where it is in front, holograms behind him never
draw over him). The scene's last pass tone-maps everything with ACES; his shader applies the exact inverse of three's ACES curve
first, so the screen shows the clip's colours (checked against ref2), and keeps his values under the bloom's threshold
(`BLOOM_SAFE`: only the brightest folds of the white kandura are a touch darker, about 0.88 instead of 0.94 in sRGB), so he never
glows (`src/components/Effects.tsx`). A soft contact shadow stays at his feet.

```
python3 -I scripts/zayed-fullbody.py --picture ../docs/scene-refs/ref2-zayed-full-body.jpg --idle idling_video.mp4 \
  --clip home=welcome.mp4 --clip saudi=saudi.mp4 --clip uae=uae.mp4 --clip qatar=qatar.mp4 --clip kuwait=kuwait.mp4 \
  --clip oman=oman.mp4 --work <scratch>/masks --out public          # --only, --masks-only, --preview-only, --crf
python3 -I scripts/cues.py public/media/zayed --write src/lib/script.ts   # the four countries' caption times
```

Caption times: Anam keeps no word or segment timings for these videos (the session transcript is one message with its total
speaking time), so `scripts/cues.py` places each line at the pauses of the clip's own audio (silence detection), split in proportion
to the text where a line has no pause.

The country clips were made with the ZAYED `personaId` only (`f1d379df-763d-413f-8cb3-656b81ea4d62`: his own avatar and voice; no
voice id, options or speed passed; the persona, voice and avatar were not changed; nothing was deleted), metadata
`{"use":"scene <country> clip","site":"www.madeingcc.org","persona":"zayed","approved_by_owner":"2026-12-03"|"2026-12-04"}`, idempotency
keys `madeingcc-zayed-scene-<country>-2026-12-04` (the four re-rendered with that day's counts: `…-2026-12-04-data`); Anam sessions in `docs/zayed/README.md`. Each script is the Arabic of that country's
cues in `src/lib/script.ts` (`scripts/cues.py` CHUNKS), word for word: only facts of `docs/zayed/system-prompt.md` (the platform's
name and site, its assistants, five yearly packages) and the counts of `snapshot.json` of the day of the render (2026-12-04 for Saudi Arabia, the UAE, Kuwait and Oman, owner «اعمل انت»; 2026-12-03 for Qatar, whose counts did not change) («حسب ما تعرضه المنصة اليوم»;
a 0 is not spoken). Those spoken counts are frozen in the clips; the screens' numbers follow the data at each build.

## Other assets

| Asset | Source | Licence |
|---|---|---|
| `public/brand/*` (logo lockup, light variant, emblem, icons, `og.jpg`) | the owner's official Made in GCC logo, `docs/brand/logo.png` / `logo-mark.png` (green `#346b43`, red `#9d3826`), sized by `docs/brand/make-assets.py` (also into `app/public/brand/`). On the dark room it sits on a cream plate (top bar, table plate) or as the light variant (wall screen: the wordmark cream, the emblem in its own colours, never recoloured) | the owner's |
| `public/flags/{sa,ae,qa,kw,bh,om}.svg` | flag-icons 7.6.0 (npm tarball sha256 `99d6feb80562dcaa83700ef184094d7c7b6587cc216b3fab1546cb1643e611a9`) | MIT, © 2013 Panayiotis Lipiridis |
| Tajawal (Arabic + Latin) | Google Fonts stylesheet (loaded at run time) | SIL Open Font License 1.1 |
| three, @react-three/fiber, @react-three/drei, Next.js, React | npm, versions pinned in `package.json` / `package-lock.json` | MIT |
| Room, table, screens, textures of the walls and the name plate | drawn in code (`src/components/*`) | the platform's own |
| References | `docs/scene-refs/ref1` (room), `ref2` (Zayed), `ref3`/`ref3b` (map table, screens), `ref5` (Gulf desert palette) | the owner's references, used only as design guides |

Colours: the Gulf desert palette of ref5 (`src/lib/palette.ts`): cream `#f7ede5` / `#f1e1d2`, sand `#c49970`, gold `#d9a35e`,
amber `#b87a3d`, bronze `#7a4e26`, warm dark browns for the room. No blue.
