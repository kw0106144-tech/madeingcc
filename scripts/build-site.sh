#!/usr/bin/env bash
# The production site www.madeingcc.org, built from both parts into one folder (default: site-dist/, git-ignored):
#   /            the 3D presentation room with Zayed (scene/, Next.js static export: scene/out)
#   /explore/    the interactive map app (app/, Vite, built with VITE_BASE=/explore/)
#   /en/, /countries/…, /about/ … and their /en/ twins, sitemap.xml, robots.txt, 404.html: the SEO layer (seo/build.mjs, checked by
#                seo/check.mjs; seo/README.md)
# The Pages Functions /api/zayed/session and /api/register (D1 binding DB, app/schema.sql) live in app/functions: deploy from app/
# so wrangler picks them up:
#   cd app && npx wrangler@4.164.0 pages deploy ../site-dist --project-name madeingcc --branch main
# (CI does this: .github/workflows/deploy-site.yml.) Usage: bash scripts/build-site.sh [out dir] ; SKIP_INSTALL=1 skips npm ci.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/site-dist}"
case "$OUT" in /*) ;; *) OUT="$PWD/$OUT" ;; esac

echo "== app/ (tests, build under /explore/)"
cd "$ROOT/app"
[ "${SKIP_INSTALL:-0}" = 1 ] || npm ci --no-audit --no-fund
npm test
VITE_BASE=/explore/ npm run build

echo "== scene/ (static export)"
cd "$ROOT/scene"
[ "${SKIP_INSTALL:-0}" = 1 ] || npm ci --no-audit --no-fund
npm run build
npx tsc --noEmit

echo "== assemble $OUT"
rm -rf "$OUT"; mkdir -p "$OUT"
cp -R "$ROOT/scene/out/." "$OUT/"
test ! -e "$OUT/explore" || { echo "scene/out already has /explore"; exit 1; }
cp -R "$ROOT/app/dist" "$OUT/explore"

echo "== SEO layer (seo/: the crawlable AR/EN pages, the homepage's head and summary, sitemap, robots, 404, _headers)"
node "$ROOT/seo/build.mjs" "$OUT"
# protection (owner 2026-12-04): the anti-copy guard on every page, the security headers merged into _headers, no source maps or
# repository files (security/harden.mjs); before the SEO checks, so they check the final pages
node "$ROOT/security/harden.mjs" "$OUT"
node "$ROOT/seo/check.mjs" "$OUT"

# what the homepage needs, and the size budget of Zayed's clips (12 MB in all)
for f in index.html data/scene-data.json data/gcc-geo.json brand/icon-32.png brand/og.jpg img/zayed-full.webp \
         media/zayed/zayed-full-idle.mp4 media/zayed/zayed-full-home.mp4 media/zayed/zayed-full-saudi.mp4 \
         media/zayed/zayed-full-uae.mp4 media/zayed/zayed-full-qatar.mp4 media/zayed/zayed-full-kuwait.mp4 media/zayed/zayed-full-oman.mp4 \
         explore/index.html explore/data/snapshot.json explore/data/search-index.json explore/brand/logo-light-128.webp \
         en/index.html sitemap.xml robots.txt 404.html _headers countries/index.html countries/uae/index.html en/countries/uae/index.html \
         about/index.html en/about/index.html membership/index.html register/index.html en/register/index.html faq/index.html protect/guard.js protect/guard.css; do
  test -s "$OUT/$f" || { echo "missing $f"; exit 1; }
done
grep -q '/explore/assets/' "$OUT/explore/index.html" || { echo "explore/index.html does not load /explore/assets/"; exit 1; }
media=$(du -cb "$OUT"/media/zayed/zayed-full-*.mp4 | tail -1 | cut -f1)
echo "Zayed's clips: $media bytes"; [ "$media" -lt 12600000 ] || { echo "Zayed's clips are over 12 MB"; exit 1; }
files=$(find "$OUT" -type f | wc -l); big=$(find "$OUT" -type f -size +25M | wc -l)
echo "files: $files ; over 25 MiB: $big ; total $(du -sh "$OUT" | cut -f1)"
[ "$files" -lt 20000 ] && [ "$big" = 0 ] || { echo "over the Pages limits"; exit 1; }
echo "site ready: $OUT"
