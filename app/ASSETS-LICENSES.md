# Assets and licences

Every third-party file in this prototype, where it came from, and what we did to it.

| Asset | Files | Source | Licence |
|---|---|---|---|
| Zayed's photo: the guide's hologram beside the map (and his frame before a call) | `public/img/zayed.webp`; its silhouette mask `public/img/zayed-mask.webp` (made by us from the photo, `scripts/zayed-mask.py`) | The owner's own Anam avatar of the persona «زايد / Zayed» (avatar `5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d`, persona `f1d379df-763d-413f-8cb3-656b81ea4d62`) | The owner's own asset, made by the owner in Anam Lab; used with the owner's instruction (2026-12-03) |
| Anam JavaScript SDK (the live video call) | `node_modules/@anam-ai/js-sdk` 4.29.3, bundled at build time as a lazy chunk | Anam | MIT |
| Land relief (normal map and tone) | `public/textures/relief-normal.jpg`, `relief-tone.jpg` | NOAA ETOPO1 global relief, through NOAA CoastWatch ERDDAP | Public domain (US government work) |
| City lights at night | `public/textures/lights.jpg` | NASA Black Marble 2016 (VIIRS), through NASA GIBS | Public domain (NASA imagery) |
| Country boundaries | `public/data/gcc-geo.json` | Natural Earth, `ne_10m_admin_0_countries` | Public domain |
| Font | Tajawal, loaded from Google Fonts at run time (not committed) | Boutros Fonts / Google Fonts | SIL Open Font License 1.1 |
| three.js (with its OrbitControls, Line2, post-processing passes) | `node_modules/three` 0.187.0, bundled at build time | three.js authors | MIT |

There are no Mixamo files, no stock photos, no watermarked images and no logos of third parties.

## Zayed's photo: the owner's own Anam avatar

- Downloaded once on 2026-12-03 from `https://lab.anam.ai/api/avatars/5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d/image/landscape?v=8c559090021b23b6`
  (WebP, 1152 × 768, 40,950 bytes, SHA-256 `86ce0076ae77d6518e8240136cba464c01115b299ba2ef74e907b9f04340afec`).
- Resized to 960 × 640 and saved as WebP quality 78 with Pillow → `public/img/zayed.webp`, 22,546 bytes. Nothing else is changed.
- It is the owner's avatar, not a stock photo. It is Zayed, the one guide of the page: his hologram beside the map table, and his
  frame before and after a live call.
- The mask `public/img/zayed-mask.webp` (480 × 320, alpha only, 5,836 bytes) is made from this photo by `scripts/zayed-mask.py`
  (`python3 -I scripts/zayed-mask.py public/img/zayed.webp public/img/zayed-mask.webp preview.png`: OpenCV 4.10 GrabCut seeded with
  a hand-drawn silhouette, then dilated, feathered and faded toward the bottom; Pillow writes the WebP). The page applies it to his
  photo and to the live video, so the office behind him fades away. The photo itself is unchanged.

## History: the Rocketbox 3D figure (no longer used)

- From 2026-12-03 (commit `80535a9`) until the same day, the guide beside the map was a 3D man in a dark suit: Microsoft Rocketbox
  avatar `Business_Male_02` with 6 Rocketbox motion-capture clips (MIT, «Copyright (c) 2020 Microsoft»,
  https://github.com/microsoft/Microsoft-Rocketbox). The file list with sizes and SHA-256, the conversion steps and the MIT text are in
  this file as of commit `641a7f3`.
- The owner then asked for Zayed only («حط زايد متحطش حد تاني»). The asset is **no longer used**: `public/models/guide/` (GLB, textures,
  poster), `scripts/guide/` and its code are deleted (commit `a72a1df` and the one after it), its footer credit is gone, and the
  bundle loads no human 3D model. Nothing of it ships in `dist/`.

## Relief and night lights: NOAA ETOPO1 and NASA Black Marble

`scripts/make-terrain.py` builds the three textures from two downloads; its header has the exact request URLs. Run it with
`python3 -I scripts/make-terrain.py etopo.csv blackmarble.png public/textures`.

- **ETOPO1.** NOAA's 1 arc-minute global relief model, read at 2 arc-minutes for lon 31–64 E, lat 10–36 N from the NOAA CoastWatch
  ERDDAP dataset `etopo180`. It is a US government work, in the public domain. We use land elevation only (the sea is flat). The
  relief is exaggerated 28× for legibility.
- **Black Marble 2016.** NASA's VIIRS night-lights composite, the same frame, from the NASA GIBS WMS layer `VIIRS_Black_Marble`. It
  is NASA imagery, in the public domain. We keep the warm city-light part and remove the dark blue ground.
- Nothing is painted by hand.

## Boundaries: Natural Earth

See `public/data/GEO-SOURCE.md` for the version, the extraction, the simplification and the boundary policy.
