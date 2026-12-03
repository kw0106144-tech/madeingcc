# Assets and licences

Every third-party file in this prototype, where it came from, and what we did to it.

| Asset | Files | Source | Licence |
|---|---|---|---|
| Zayed's moving figure: the guide beside the map (his idle loop, his welcome with his own voice, his still picture) and the live call's mask | `public/media/zayed/zayed-cut-idle.mp4`, `public/media/zayed/zayed-cut-home.mp4`, `public/img/zayed-cut.webp`, `public/img/zayed-mask.webp` (cut out and packed by us, `scripts/zayed-clips.py`) | The platform's own renders of the owner's Anam avatar «ZAYED» (avatar `5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d`, persona `f1d379df-763d-413f-8cb3-656b81ea4d62`): the avatar's idle video and the avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` | The owner's own asset, rendered in the owner's Anam organisation with the owner's approval (2026-12-03, «زايد لازم يتكلم زي باقي المساعدين ويتحرك ويمشي على الصفحة»), like Reem's and Sheikha's clips on the national platforms |
| Anam JavaScript SDK (the live video call) | `node_modules/@anam-ai/js-sdk` 4.29.3, bundled at build time as a lazy chunk | Anam | MIT |
| Land relief (normal map and tone) | `public/textures/relief-normal.jpg`, `relief-tone.jpg` | NOAA ETOPO1 global relief, through NOAA CoastWatch ERDDAP | Public domain (US government work) |
| City lights at night | `public/textures/lights.jpg` | NASA Black Marble 2016 (VIIRS), through NASA GIBS | Public domain (NASA imagery) |
| Country boundaries | `public/data/gcc-geo.json` | Natural Earth, `ne_10m_admin_0_countries` | Public domain |
| Font | Tajawal, loaded from Google Fonts at run time (not committed) | Boutros Fonts / Google Fonts | SIL Open Font License 1.1 |
| three.js (with its OrbitControls, Line2, post-processing passes) | `node_modules/three` 0.187.0, bundled at build time | three.js authors | MIT |

There are no Mixamo files, no stock photos, no watermarked images and no logos of third parties.

## Zayed's clips: the owner's own Anam avatar renders

Both sources were downloaded on 2026-12-03 from Anam's signed links (they expire after an hour; `anam_avatar_get` and
`anam_avatar_video_get` give new ones). They are kept out of the repository; only the processed files are committed.

| Source | What | File | Size, SHA-256 |
|---|---|---|---|
| The avatar's idle video (`anam_avatar_get` → `idleVideoUrl`, `idling_video.mp4`) | 1152 × 768, 25 fps, 17.24 s, no sound | `idling_video.mp4` | 723,262 bytes, `355fc58db5872be4e60ac030c15ac48135fab1ecf2ef7f1ba9f12fff7da073dc` |
| Avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` (Anam session `5e02c291-526f-4741-b743-791e84e0dc65`), made with `personaId` only, so the persona's own avatar and voice exactly as the owner set them; the script is the four paragraphs of «OPENING GREETING» in `docs/zayed/system-prompt.md`, word for word | 1152 × 768, 25 fps, 34.17 s, AAC 48 kHz | `recording.mp4` | 11,429,658 bytes, `36a6ff3d6463a7bd6328090f9a663cae440e0d19df15a6650a10e1169119e8a4` |

`python3 -I scripts/zayed-clips.py --idle idling_video.mp4 --home recording.mp4 --work <scratch> --out public` (ffmpeg 6.1,
numpy, OpenCV 4.10, Pillow, rembg 2.0.87 with its `u2net_human_seg` model on onnxruntime):

- **The cut.** rembg finds him in every frame (`u2net_human_seg`); the masks get a 3-frame median (no flicker), the faint halo of the
  office is cut, one pixel eroded and feathered (Gaussian 1.4 px); the edge colours are taken from inside him, not from the office.
  His bust dissolves over its lowest 16 % (he stands on the light ring) and the tips of his shoulders soften at the crop's sides.
- **The packing.** The crop x 132–1032 of 1152 (all of him in both clips), scaled to 580 × 494; the colour on top, the alpha as grey
  below: 580 × 988, H.264 High, yuv420p, BT.709, `+faststart`.
- `public/media/zayed/zayed-cut-idle.mp4`: 16.76 s, muted; its last 12 frames cross-fade into its first, so it loops without a jump.
  312,378 bytes, SHA-256 `c5abec208c341d592bde624f332ddecfdbbfabbff0fe5bbd716337d1a2758647`.
- `public/media/zayed/zayed-cut-home.mp4`: the welcome from 1.2 s to 32.2 s (the render's silence at both ends trimmed), his voice as
  mono AAC 64 kbit/s, untouched otherwise. 31.0 s, 1,125,384 bytes, SHA-256
  `466e0f02aa1621b22ac82f0ed662c0685fb33545d74fbad1b84037dada884fc6`.
- `public/img/zayed-cut.webp`: the idle loop's first frame with transparency, 580 × 494. 19,010 bytes, SHA-256
  `e7530c15ad7c58a02884aed90136c779dab4158126e863c1db095331dd71f9d9`.
- `public/img/zayed-mask.webp`: the live call's mask, 576 × 384 alpha: everywhere he is in any frame of the two clips, widened and
  soft, faded at the bottom. The page lays it over the Anam stream (the same 3:2 framing), so the office fades away around him. 7,442
  bytes, SHA-256 `29f249d01c0c28fbf3f259f83fc4279f501fa21a58079970921983b20abdfa0b`.
- Replaced on the same day: his photo `public/img/zayed.webp` (the avatar's landscape image, 960 × 640, 22,546 bytes, SHA-256 of its
  source `86ce0076ae77d6518e8240136cba464c01115b299ba2ef74e907b9f04340afec`) and its hand-seeded GrabCut mask (`scripts/zayed-mask.py`)
  are deleted; they are in the history at commit `02dbfa8`.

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
