# منصة صنع في الخليج · Made in GCC

**www.madeingcc.org**

منصة خليجية تجمع الدول الست (السعودية، الإمارات، قطر، الكويت، عُمان، البحرين): خريطة تفاعلية ثلاثية الأبعاد، مرشد ذكي يتنقّل بين الدول، وفي كل دولة «صنع في» والمناقصات والموردين — من المصنع إلى المنتج والمشتري وطلب السعر والمناقصة والتعاقد والتصدير.

A GCC platform for the six countries: an interactive 3D map, an AI guide that walks between countries, and in each country its Made in directory, tenders and suppliers — the journey factory → product → buyer → RFQ → tender → procurement → contract → export.

## الحالة · Status

المرحلة الأولى قيد التنفيذ (phase 1 in progress):

- `docs/` — التحليل والمعمارية وقاعدة البيانات وقاعدة معرفة المساعد (architecture, database schema, AI knowledge base, roadmap)
- `scene/` — الصفحة الرئيسية: قاعة العرض ثلاثية الأبعاد، زايد بجوار طاولة خريطة الخليج يعرض كل دولة بصوته (the homepage `/`: the 3D presentation room, Next.js static export; `scene/ASSETS.md`)
  Without WebGL 2, or when the browser loses the GPU context, the page shows the room's poster and the countries' screens as HTML
  (`scene/src/components/Fallback.tsx`; `/?nogl` forces it for checks).
- `app/` — الخريطة التفاعلية والمساعد والأقسام، على `/explore/` (the interactive map app under `/explore/`, Vite; `app/README.md`), ومعه دالة مكالمة زايد المباشرة `/api/zayed/session` (`app/functions/`)
- `seo/` — طبقة SEO: صفحات HTML عربية وإنجليزية قابلة للزحف (الدول، من نحن، القطاعات، الموردون والمشتريات، التصدير، العضوية، الأسئلة الشائعة…)، وبيانات وصفية مركزية، وخريطة الموقع وrobots و404 (the SEO layer: crawlable AR/EN pages, central metadata, sitemap, robots, 404; `seo/README.md`; keyword map and editorial roadmap in `docs/seo/`)
- `docs/brand/` — شعار «صنع في الخليج» الرسمي من المالك (the owner's official logo; `make-assets.py` makes the site's sized variants)

## البناء والنشر · Build and deploy

```bash
bash scripts/build-site.sh          # app tests + app build (base /explore/) + scene build → site-dist/ (checks: files, clips ≤ 12 MB, Pages limits)
node scene/scripts/serve.mjs site-dist 4321    # look at it locally (no Pages Function: the live call says «قريباً»)
```

A push to `main` runs `.github/workflows/deploy-site.yml`: it builds `site-dist/` and uploads it from `app/` (so `app/functions/` goes
with it) to the Cloudflare Pages project `madeingcc`, branch `main` (www.madeingcc.org), then checks `/`, `/explore/`, the data, the
clips and `/api/zayed/session` (200 or 503). «Run workflow» can build only, or upload to the preview branch `scene`.

البيانات حقيقية فقط من مصادرها، بدون أرقام أو صفوف تجريبية. (Real data only: no sample rows or invented numbers.)
