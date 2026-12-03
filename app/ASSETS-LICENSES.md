# Assets and licences

Every third-party file in this prototype, where it came from, and what we did to it.

| Asset | File | Source | Licence |
|---|---|---|---|
| The 3D guide (a man in a suit, Idle and Walk animations) | `public/models/guide.glb` | Quaternius, «Animated Men» pack, file `Smooth_Male_Suit.fbx` | CC0 1.0 Universal (public domain dedication) |
| Country boundaries | `public/data/gcc-geo.json` | Natural Earth, `ne_10m_admin_0_countries` | Public domain |
| Font | Tajawal, loaded from Google Fonts at run time (not committed) | Boutros Fonts / Google Fonts | SIL Open Font License 1.1 |
| three.js (and its GLTFLoader, Meshopt decoder, OrbitControls, Line2) | `node_modules/three` 0.187.0, bundled at build time | three.js authors | MIT |

There are no Mixamo files, no stock photos and no logos of third parties.

## The guide: Quaternius «Animated Men»

- Author: Quaternius (https://quaternius.com). The pack's own licence file says «CC0 1.0 Universal (CC0 1.0) Public Domain Dedication,
  https://creativecommons.org/publicdomain/zero/1.0/». No attribution is required; we credit it anyway, in the page footer and here.
- Downloaded on 2026-12-03 from the author's public Google Drive folder for the pack (folder id `17LibivOaUidsQhSkcxP3YYvDr0n7wIwu`,
  FBX file id `1fooYrXMABwPK2il3xV54d0gdxX1mqD_4`).
- Source file: `Smooth_Male_Suit.fbx`, 2,158,204 bytes, SHA-256 `cb3a29f5e3c8a35ba16439b56054305d7890a4efb629e3668ea20912937f4508`.
- Look: a realistic-proportioned man in a dark suit, not a cartoon. Its name in the UI is «المرشد / The guide»: the owner chooses the
  final name (docs/OWNER-DECISIONS.md).

Conversion (by hand, once; not part of the build):

1. `node scripts/convert-guide.mjs Smooth_Male_Suit.fbx public/models/guide.glb`. It uses the FBXLoader and GLTFExporter of the
   pinned three.js package in Node (no external converter binary). It does the following:
   - keeps only the `Idle` and `Walk` clips;
   - sets flat colours by material name: charcoal suit, white shirt details, and a gold tie in the platform's colours;
   - merges the groups of each material and welds duplicate vertices (26,316 → 17,442 vertices), and drops the unused UVs.
   - Result: 1.07 MB.
2. Meshopt compression with gltf-transform 4.2.1 (`gltf-transform meshopt in.glb out.glb --level medium`, a temporary tool install,
   not a project dependency) → **300,108 bytes**, SHA-256 `4fcc09b908f8d3c03b41bcb860373f049b195444ce50025b9a8be4004e6d5118`.
3. The page decodes it with three.js' `MeshoptDecoder` and loads it lazily, after the map is on screen.

The final realistic, speaking avatar is Phase 3 (README «Next phases»): this model is a placeholder for it.

## Boundaries: Natural Earth

See `public/data/GEO-SOURCE.md` for the version, the extraction, the simplification and the boundary policy.
