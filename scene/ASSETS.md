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
| `public/media/zayed/zayed-full-idle.mp4` | the avatar's idle video (`idling_video.mp4`, 1152×768, 17.24 s, 723,262 B, `355fc58d…a073dc`) | 532,760 | `6e6a51394db47feaaf1e1f673b543fcb6d41adec970b68561618298cf0509a0e` |
| `public/media/zayed/zayed-full-home.mp4` | the greeting, avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` (made earlier for `app/`; 11,429,658 B, `36a6ff3d…19e8a4`), trimmed 1.2–32.2 s | 1,353,933 | `7479f61741bcdce49a1e1480a7064e5a42082d996a3f009339c29c04de152883` |
| `public/media/zayed/zayed-full-saudi.mp4` | Saudi Arabia, `avv_e58790d4-2e4e-40d1-8c27-37995ae6329e` (2026-12-03; 16,118,682 B, `3ff2ad4b…5d59371`), trimmed 0.9–46.8 s | 1,985,218 | `bcae3d1f9dabb9b4b19f582c14fc5a8ae768de789154291c4a146f461fdbc471` |
| `public/media/zayed/zayed-full-uae.mp4` | the UAE, `avv_f40ccc47-98d1-444f-b27d-1c42d7326c64` (2026-12-04; 12,776,951 B, `17b44073…ce2241`), trimmed 1.2–36.2 s | 1,515,159 | `fab0d2c9999fe011c41a8271af69c2cf2e7b1c8b32eef78a8daa7f6ee2aa78e7` |
| `public/media/zayed/zayed-full-qatar.mp4` | Qatar, `avv_2ac38d85-08e2-4808-b4b6-9635b1d968cf` (2026-12-04; 11,749,914 B, `077adc05…045410`), trimmed 0.85–33.1 s | 1,409,729 | `392624899530cb768cf7235123df8a2e32b6281a6eaecf0bd7fefc3d8705a356` |
| `public/media/zayed/zayed-full-kuwait.mp4` | Kuwait, `avv_91843774-2973-4ec1-ab1c-c8eaf013689a` (2026-12-04; 12,599,784 B, `e306e9ec…69ce350a`), trimmed 1.0–36.0 s | 1,541,929 | `e02a878c7e93ee8fd9837218f0f9c1abe672d72e0581799bc9e4f1fec089ec7e` |
| `public/media/zayed/zayed-full-oman.mp4` | Oman, `avv_acbf5d98-d470-4bca-9eac-5a42c3172805` (2026-12-04; 11,921,253 B, `55edd738…e6ff`), trimmed 0.85–34.3 s | 1,460,480 | `dbc8d9c076a345948bf0b63798625cf046f05b3860992aad35e7a42715c1a582` |
| `public/img/zayed-full.webp` | the still (loading frame, no-WebGL fallback, the live screen's cover) | 37,010 | `b7d06c1bcf9ed80779ed0cb3d1e45c118518337eba4548d206b6b1eb5d250299` |
| `public/img/zayed-full-small.webp` | the same, small | 8,758 | `4ad050a1c2e084531a929e784e5c5f6062dacf471add22e8f1a37be97ee02b13` |
| full body | `docs/scene-refs/ref2-zayed-full-body.jpg` (the owner's reference picture of Zayed) | | |

All seven clips: 9,799,208 bytes (the budget is 12 MB). Only the idle loop loads with the page; each talking clip is fetched when it is
about to play (the tour preloads the next country's clip into the player that is not speaking; two players, both unlocked for sound
in the visitor's first gesture, `src/components/ZayedCharacter.tsx`).

`scripts/zayed-fullbody.py` (rerunnable) cuts the figure out of ref2 and out of every video frame (rembg `u2net_human_seg`, masks
cached as PNG in `--work`), finds where the avatar's face sits on ref2 (template match: scale 0.3375, offset 416,587, score 0.945),
matches the colour once on the idle frame 0, and lays each frame's head and shoulders over ref2's body. The figure is 560×1600
(packed 1120×1600: colour on the left half, the mask as grey on the right half; H.264 veryslow, tune film, CRF 25, the idle loop
CRF 24; AAC 48 kb/s mono). The seam (rows 772–812 and a 46-row ramp above it) is drawn with the picture's own outline: each video row
there is stretched to the picture's edges and the band takes the picture's alpha, so the arms and the right shoulder have no
ghost or notch; the colour gets a light unsharp mask, the alpha a tighter edge, and the shader a light sharpen (`uSharp`).

In the room he is a natural, solid person (owner, 2026-12-04: «زايد طالع باهت كده خليه طبيعي»): his plane is drawn in the clip's own
colours at full opacity (only the matte cuts him out), with no tint, rim light, glow, scanlines, fog or bloom. The scene's last pass
tone-maps everything with ACES; his shader applies the exact inverse of three's ACES curve first, and he is drawn after the bloom
(`src/components/Effects.tsx`, `FIGURE_LAYER`), so the screen shows the clip's colours (checked against ref2). A soft contact shadow
stays at his feet.

```
python3 -I scripts/zayed-fullbody.py --picture ../docs/scene-refs/ref2-zayed-full-body.jpg --idle idling_video.mp4 \
  --clip home=welcome.mp4 --clip saudi=saudi.mp4 --clip uae=uae.mp4 --clip qatar=qatar.mp4 --clip kuwait=kuwait.mp4 \
  --clip oman=oman.mp4 --work <scratch>/masks --out public          # --only, --masks-only, --preview-only, --crf
python3 -I scripts/cues.py public/media/zayed --write src/lib/script.ts   # the four countries' caption times
```

The country clips were made with the ZAYED `personaId` only (`f1d379df-763d-413f-8cb3-656b81ea4d62`: his own avatar and voice; no
voice id, options or speed passed; the persona, voice and avatar were not changed; nothing was deleted), metadata
`{"use":"scene <country> clip","site":"www.madeingcc.org","persona":"zayed","approved_by_owner":"2026-12-03"|"2026-12-04"}`, idempotency
keys `madeingcc-zayed-scene-<country>-2026-12-04`; Anam sessions in `docs/zayed/README.md`. Each script is the Arabic of that country's
cues in `src/lib/script.ts` (`scripts/cues.py` CHUNKS), word for word: only facts of `docs/zayed/system-prompt.md` (the platform's
name and site, its assistants, five yearly packages) and the counts of `snapshot.json` as of 2026-12-03 («حسب ما تعرضه المنصة اليوم»;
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
