# Map data: source and licence

`gcc-geo.json` (62,463 bytes, SHA-256 `8a54b91d82ae1d5a71156519235e43637c53d573a7af0eaec1dbb7963a3a3402`) is extracted from
**Natural Earth** admin-0 countries at 1:10m, file `ne_10m_admin_0_countries.geojson` from the
[natural-earth-vector](https://github.com/nvkelso/natural-earth-vector) repository (its `VERSION` file read `5.2.0-pre` when it was
downloaded on 2026-12-03). Natural Earth is in the **public domain** (https://www.naturalearthdata.com/about/terms-of-use/).

## How it was made

`node scripts/extract-geo.mjs ne_10m_admin_0_countries.geojson public/data/gcc-geo.json`:

- **The six GCC countries** (`SAU`, `ARE`, `QAT`, `KWT`, `BHR`, `OMN`, by `ADM0_A3`): Douglas–Peucker simplification with a tolerance
  of 0.0035° (about 350 m). Islands smaller than about 4 km² are dropped; Bahrain's main islands stay. Coordinates are rounded to 3 decimals.
- **Neighbours, as dim context only**: Iraq, Iran, Jordan, Yemen, Egypt, Syria, Israel, Palestine, Lebanon, Sudan, Eritrea, Djibouti,
  Ethiopia, Somalia, Somaliland, Türkiye. Tolerance 0.03°, small islands dropped, clipped to the scene frame
  (lon 31–64, lat 10–36), 2 decimals.
- Output: a GeoJSON FeatureCollection of MultiPolygons with `{id, iso2, name_en, name_ar, role: "gcc" | "context"}`.

No vertex is drawn by hand: every point is a Natural Earth point, simplified and rounded. To update the data, download the newer
Natural Earth file and run the script again. The 13 MB source is not committed.

## Boundary policy (docs/MADE_IN_GCC_ARCHITECTURE.md §7.1; approved by the owner on 2026-12-03)

- Land boundaries are Natural Earth's default ("de facto") admin-0 lines, used as they are.
- Natural Earth's default file places the Gulf islands of Abu Musa and the Greater and Lesser Tunbs with Iran. The map draws them
  as the data has them and labels none of them. The project's position on disputed areas is the owner's to set; this file takes no
  position.
- **Maritime boundaries are not drawn.**
- **No neighbouring country is labelled.** Only the six GCC countries and three water bodies (the Arabian Gulf, the Red Sea and the
  Arabian Sea) carry names.
- The projection is a plain equirectangular projection centred on 49.5° E, 23.5° N, with x scaled by cos 23.5°. It is good enough
  for a regional overview, but it is not for measuring distances.
