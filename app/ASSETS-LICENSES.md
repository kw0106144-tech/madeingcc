# Assets and licences

Every third-party file in this prototype, where it came from, and what we did to it.

| Asset | Files | Source | Licence |
|---|---|---|---|
| Zayed's walking 3D figure («زايد / Zayed» beside the map): a man in a dark suit, his textures and his motion-capture clips | `public/models/guide/` (`guide.glb`, 7 WebP textures, `poster.webp`) | Microsoft Rocketbox Avatar Library, avatar `Business_Male_02` and 6 animations of the same library | MIT, «Copyright (c) 2020 Microsoft» |
| Zayed's photo on the live call card (poster and avatar thumbnail) | `public/img/zayed.webp` | The owner's own Anam avatar of the persona «زايد / Zayed» (avatar `5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d`, persona `f1d379df-763d-413f-8cb3-656b81ea4d62`) | The owner's own asset, made by the owner in Anam Lab; used with the owner's instruction (2026-12-03) |
| Anam JavaScript SDK (the live video call) | `node_modules/@anam-ai/js-sdk` 4.29.3, bundled at build time as a lazy chunk | Anam | MIT |
| Land relief (normal map and tone) | `public/textures/relief-normal.jpg`, `relief-tone.jpg` | NOAA ETOPO1 global relief, through NOAA CoastWatch ERDDAP | Public domain (US government work) |
| City lights at night | `public/textures/lights.jpg` | NASA Black Marble 2016 (VIIRS), through NASA GIBS | Public domain (NASA imagery) |
| Country boundaries | `public/data/gcc-geo.json` | Natural Earth, `ne_10m_admin_0_countries` | Public domain |
| Font | Tajawal, loaded from Google Fonts at run time (not committed) | Boutros Fonts / Google Fonts | SIL Open Font License 1.1 |
| three.js (with its GLTFLoader, Meshopt decoder, RoomEnvironment, OrbitControls, Line2, post-processing passes) | `node_modules/three` 0.187.0, bundled at build time | three.js authors | MIT |

There are no Mixamo files, no stock photos, no watermarked images and no logos of third parties.

## Zayed's photo: the owner's own Anam avatar

- Downloaded once on 2026-12-03 from `https://lab.anam.ai/api/avatars/5e5a5f0b-9bba-47e6-b18f-0e4e9b478e4d/image/landscape?v=8c559090021b23b6`
  (WebP, 1152 × 768, 40,950 bytes, SHA-256 `86ce0076ae77d6518e8240136cba464c01115b299ba2ef74e907b9f04340afec`).
- Resized to 960 × 640 and saved as WebP quality 78 with Pillow → `public/img/zayed.webp`, 22,546 bytes. Nothing else is changed.
- It is the owner's avatar, not a stock photo. It is the poster of the live video and the round thumbnail in the card's header.

## Zayed's 3D figure: Microsoft Rocketbox

- Library: Microsoft Rocketbox Avatar Library, https://github.com/microsoft/Microsoft-Rocketbox (branch `master`), licence file
  `LICENSE.md` of that repository (MIT; text below). We credit it in the page footer («مجسّم زايد ثلاثي الأبعاد: Microsoft Rocketbox (MIT)») and here.
- Downloaded on 2026-12-03, file by file from `https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/<path>` (no
  full clone; the library is several GB).

| Path in the repository | Bytes | SHA-256 |
|---|---|---|
| `Assets/Avatars/Professions/Business_Male_02/Export/Business_Male_02.fbx` | 521,088 | `8f00396b5038034bfa69d2f48b33d473ac2a99c915c9e265cb34f4e1ecea3374` |
| `Assets/Avatars/Professions/Business_Male_02/Textures/m008_body_color.tga` | 12,582,956 | `63155667b314dd4a3352dd6652ff47ac007010468c020fb4ae9cc7ed5b6c8065` |
| `…/Textures/m008_body_normal.tga` | 12,582,956 | `c0c2156e63f06a5a32c53e85fc1f78b6671f3e5a23855ffd1f76f370f9714c50` |
| `…/Textures/m008_body_specular.tga` | 12,582,956 | `dea983f32df77af793fe218b4bc95c5a079af9c13ca03b187b82cba807dec55b` |
| `…/Textures/m008_head_color.tga` | 12,582,956 | `4a8a1591ef002a79518913fe47f33018341886bc956096a6f63f9fdace4b478b` |
| `…/Textures/m008_head_normal.tga` | 12,582,956 | `b68a53588ad659a21046ef9dd687671f41efa7745d1e4ebd1d6f86e3adcef46d` |
| `…/Textures/m008_head_specular.tga` | 12,582,956 | `ef346dd86f49f2ca9d8fa088f9107f82067c8ff75121dde1cf034c62cd443782` |
| `…/Textures/m008_opacity_color.tga` | 16,777,260 | `a17361aecc6a53a6b0cede4bebddb36f3a8cb67ed6f469814d5a511e2eef4dd2` |
| `Assets/Animations/all_animations_max_motextr_static/m_idle_neutral_01.max.fbx` → clip `Idle` | 2,418,544 | `818cc185af21390575f7fbfdeb3012ba2ce5969fbcb220ea725a2617b339a6e2` |
| `Assets/Animations/all_animations_max_motextr_xy/m_walk_neutral_01.max.fbx` → clip `Walk` | 994,336 | `e6805ae6b6b49fe10f06c1b17b14ddde90d09b9fea689ac34793df252f44dcd0` |
| `Assets/Animations/all_animations_max_motextr_static/m_gestic_presentation_left_01.max.fbx` → `PresentL` | 4,049,664 | `968bf455d5fb80172a4cff903456b9dcff2f0dca91d7b812f36b33ee651d917c` |
| `…/all_animations_max_motextr_static/m_gestic_presentation_right_01.max.fbx` → `PresentR` | 4,451,072 | `ba9a1e0bdf3dff77a7283d549c5eb69c95d676412069f0566c9d6021baf2760c` |
| `…/all_animations_max_motextr_static/m_gestic_talk_neutral_01.max.fbx` → `Talk` | 5,977,648 | `4c2b9ff481a9538dafbbe7f6aa6ffd6b948b5d34bb16a1e2052e943bbbbd3cd8` |
| `…/all_animations_max_motextr_static/m_work_table.max.fbx` → `Table` (leaning over a table, hands on it) | 2,405,424 | `4dca2de964fec11c05c2083f3d9bdf7e36b7d51406d76e1d4704220c27071b90` |

The avatar and the clips share Rocketbox's «Bip01» skeleton, so the clips play on it directly; no retargeting to another rig is
needed. The source is a 2020 real-time avatar (about 7,400 triangles, 81 bones with face bones for the jaw and the eyelids).

### Conversion (by hand, once; not part of the build)

The scripts are in `scripts/guide/`. No downloaded program is run: the FBX files are parsed as data.

1. `node scripts/guide/convert.mjs <download dir> raw.glb`: the FBXLoader and GLTFExporter of this app's pinned three.js in Node.
   - The six clips are cut to their useful part at 30 fps (`Idle` 0–11.6 s, `Walk` one 1.2 s cycle, `PresentL` 0–6 s, `PresentR`
     0–7 s, `Talk` 0–12 s, `Table` 0–6.5 s); scale tracks and the position tracks of every bone but the root are dropped.
   - The walk's root motion along the floor is removed (the page moves him), the clip keeps the vertical bob.
   - The lights the FBX carries are removed; centimetres become metres.
2. `node scripts/guide/pack.mjs raw.glb public/models/guide/guide.glb` (glTF-Transform 4.2.1 and meshoptimizer 0.22.0, a temporary
   install outside the project, not a dependency): dedup, resample of the animation keys, prune, quantization, meshopt compression
   → **713,804 bytes**, SHA-256 `9c95d4935998bba8dadd0d6cb878a59894d9af9f0b9612b881a6c1faadf0c896`. The page decodes it with
   three.js' `MeshoptDecoder`.
3. `python3 -I scripts/guide/textures.py <download dir>/Textures public/models/guide` (Pillow) → WebP:
   - `body_color` and `head_color` at 2048 px, the normal maps at 1024 px;
   - Rocketbox's specular maps become roughness, in the green channel of `body_orm` / `head_orm`;
   - his dark brown hair is turned salt-and-pepper grey, in the head texture and in the hair cards (`hair.webp`, RGBA 1024 px). This
     is the only change to the look.
   - We used WebP, not KTX2: no KTX2 encoder (`toktx`, `basisu`) could be installed or run in this environment. All
     the textures together are 1.3 MB.
4. In the page (`src/guide.ts`):
   - the materials are rebuilt by name. The suit is double-sided, because one patch of the sleeve's source mesh is inside-out. The
     skin has a soft sheen. The hair cards use an alpha test.
   - The skin weights are re-normalised, and tangents are computed for the normal maps.
   - **The glasses are ours:** a thin metal frame drawn in code from the eye bones (the Rocketbox avatar has none).
   - The jaw moves while he talks, and the eyelids blink.
5. `poster.webp` (416 × 1100, 33 KB) is a still of the rendered guide, desaturated, with a soft mask. It shows where he will stand
   while the model loads.

Total of `public/models/guide/`: 2.06 MB. It loads lazily, after the map is on screen.

### The MIT licence of the Rocketbox library

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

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
