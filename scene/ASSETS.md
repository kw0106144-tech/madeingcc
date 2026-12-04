# scene/ — the 3D presentation room: assets, sources, how to rebuild

The room is a Next.js static export (`npm run build` → `out/`), previewed at https://scene.madeingcc.pages.dev by
`.github/workflows/deploy-scene.yml`. The live site (www.madeingcc.org, `app/`) is not touched.

```
cd scene && npm ci && npm run build     # prepare.mjs copies the data + textures from ../app/public, then next build
npm run serve                           # http://localhost:4321 (range requests for the videos)
node scripts/shots.mjs <dir> [desk-ar,desk-en,phone-ar]   # screenshots (Playwright + Chrome; ?shot exposes a debug hook)
```

## Data (copied at build time, not committed)

| In the room | From | Note |
|---|---|---|
| `public/data/gcc-geo.json` | `app/public/data/gcc-geo.json` | Natural Earth 1:10m admin-0 borders (public domain), `app/public/data/GEO-SOURCE.md` |
| `public/textures/*.jpg` | `app/public/textures/` | NOAA ETOPO1 relief, NASA Black Marble city lights (public domain) |
| `public/data/scene-data.json` | `app/public/data/snapshot.json` via `scripts/prepare.mjs` | Only what the screens show: status, platform, counts, top sectors, links, source and dates. Nothing is added or rounded. The Saudi screen says «حسب ما تعرضه المنصة اليوم» with the source and both dates; tenders, RFQs and projects are counts only (members only), never an issuer, a value or a reference |

## Zayed (Option A: the Anam bust clips composited over his full-body picture)

| File | Made from | SHA-256 |
|---|---|---|
| `public/media/zayed/zayed-full-idle.mp4` | the avatar's idle video (`idling_video.mp4`, 1152×768, 17.24 s, 723,262 B, `355fc58d…a073dc`) | `0db8baae337ab391d2177c3180bf5f5db28c3122a61bc69daedd88b6c00dca4d` |
| `public/media/zayed/zayed-full-home.mp4` | the greeting, avatar video `avv_eb1d5f7d-1920-4801-ba32-4019a731543d` (made earlier for `app/`, `app/ASSETS-LICENSES.md`; 11,429,658 B, `36a6ff3d…19e8a4`), trimmed 1.2–32.2 s | `363bfdc58c4057f8908191e18b9ed6b3b84ee2164189e8776afd2c65d6f0abdf` |
| `public/media/zayed/zayed-full-saudi.mp4` | the Saudi presentation, avatar video `avv_e58790d4-2e4e-40d1-8c27-37995ae6329e` (made for this room, see below; 16,118,682 B, `3ff2ad4b8b4643cfd527793354106c02ecb988a468b29822e2a4f32ed5d59371`), trimmed 0.9–46.8 s | `746a7b541b0ee21f9c144d3f2546e26406204c55f9107892973d83ea9cbc4f3c` |
| `public/img/zayed-full.webp`, `zayed-full-small.webp` | the still (loading frame, no-WebGL fallback) | `6f77b0cd…acb10`, `d634f555…94095` |
| full body | `docs/scene-refs/ref2-zayed-full-body.jpg` (the owner's reference picture of Zayed) | |

`scripts/zayed-fullbody.py` (rerunnable) cuts the figure out of ref2 and out of every video frame (rembg `u2net_human_seg`),
finds where the avatar's face sits on ref2 (template match: scale 0.3375, offset 416,587, score 0.945), matches the colour once
on the idle frame 0, and lays each frame's head and shoulders over ref2's body with a soft seam (rows 772–812 of the 496×1408
figure). The output is "packed alpha": colour on the left half, the mask as grey on the right half (H.264, 25 fps), decoded in
`src/components/ZayedCharacter.tsx`.

```
python3 -I scripts/zayed-fullbody.py --picture ../docs/scene-refs/ref2-zayed-full-body.jpg \
  --idle idling_video.mp4 --home welcome.mp4 --saudi saudi.mp4 --work <scratch>/fb-work --masks <scratch>/masks --out public
```

The Saudi clip (`avv_e58790d4-2e4e-40d1-8c27-37995ae6329e`, Anam session `e2b32315-27e8-41e1-bd35-28e92ca5dde6`) was made with
the ZAYED `personaId` only (his own avatar and voice; the persona itself was not changed), metadata
`{"use":"scene saudi clip","site":"www.madeingcc.org","persona":"zayed","approved_by_owner":"2026-12-03"}`. Its script is the
Arabic text of the `SAUDI` cues in `src/lib/script.ts`, word for word: only facts of `docs/zayed/system-prompt.md` and the counts
of `snapshot.json` as of 2026-12-03 («حسب ما تعرضه المنصة اليوم»). Those spoken counts are frozen in the clip; the screen's
numbers follow the data at each build. No new avatar was created (Option B was not needed).

## Other assets

| Asset | Source | Licence |
|---|---|---|
| `public/flags/{sa,ae,qa,kw,bh,om}.svg` | flag-icons 7.6.0 (npm tarball sha256 `99d6feb80562dcaa83700ef184094d7c7b6587cc216b3fab1546cb1643e611a9`) | MIT, © 2013 Panayiotis Lipiridis |
| Tajawal (Arabic + Latin) | Google Fonts stylesheet (loaded at run time) | SIL Open Font License 1.1 |
| three, @react-three/fiber, @react-three/drei, Next.js, React | npm, versions pinned in `package.json` / `package-lock.json` | MIT |
| Room, table, screens, textures of the walls and the name plate | drawn in code (`src/components/*`) | the platform's own |
| References | `docs/scene-refs/ref1` (room), `ref2` (Zayed), `ref3`/`ref3b` (map table, screens), `ref5` (Gulf desert palette) | the owner's references, used only as design guides |

Colours: the Gulf desert palette of ref5 (`src/lib/palette.ts`): cream `#f7ede5` / `#f1e1d2`, sand `#c49970`, gold `#d9a35e`,
amber `#b87a3d`, bronze `#7a4e26`, warm dark browns for the room. No blue.
