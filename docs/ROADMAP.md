# خارطة الطريق — Made in GCC roadmap (ten phases)

Each phase ends with a short report to the owner covering three things:
- what is done;
- how it was tested, with the test output;
- what is NOT done yet.

Nothing unfinished is called finished. A phase is accepted only when its acceptance tests pass on the deployed site.

Pilot first: **Saudi Arabia + UAE** (the owner's advice). Then the same pattern goes to Qatar, Oman and Kuwait, and Bahrain stays
«قريباً» until its platform exists.

## 0. ما يوفّره صاحب المنصة — What the owner provides

| # | Item | Status | Needed by |
|---|---|---|---|
| 1 | GitHub repo `kw0106144-tech/madeingcc` | ✅ **Done**, created 2026-12-03 | Phase 1 |
| 2 | Cloudflare Pages project `madeingcc` on the same account as the national platforms (direct upload, production branch `main`) | ⏳ To do | Phase 1 |
| 3 | `CLOUDFLARE_API_TOKEN` as a repo secret (Pages + D1 + Workers edit on the account) | ⏳ To do | Phase 1 |
| 4 | Attach the domain `madeingcc.org` (DNS already on Cloudflare, NS jasmine / howard): `www.madeingcc.org` as the canonical host + the apex `madeingcc.org` (301 → www). The five national platforms already link to `https://madeingcc.org`, which fails TLS today | ⏳ To do | End of phase 1 |
| 5 | The Anam persona for the GCC guide (paid: avatar, voice, persona; the owner's OK for the cost and the look) | ⏳ To do | Phase 5 |
| 6 | Any GCC Tenders Gate API or export access (written authorisation from its operator) | ⏳ Open; until then a link only | Phase 7 (optional) |
| 7 | The owner/operator lines and the platform identity text for Made in GCC, AR + EN, word for word | ⏳ To do | Phase 1 (footer), phase 10 (legal) |
| 8 | Merging the export PRs in the five national repos (API plan §6) | ⏳ When phase 2 opens them | Phase 2 |

## 1. المرحلة 1 — Pilot foundations: Saudi + UAE

| | |
|---|---|
| Deliverables | Repo scaffold (Vite + TS, `functions/`, `schema/`, `workers/sync/`, CI `deploy-site.yml` with dry run), D1 `mgcc-db` + `mgcc-search`, schema v1 (DATABASE_SCHEMA), the **P1 sync** for `sa` and `ae` (public data files, parsed and never executed), the homepage with the **2D map** (all six countries; Bahrain «قريباً»), the country screens `/sa/` and `/ae/` with both sides and their lists (teasers, links to the national pages), GCC lists `/factories/` `/tenders/` …, unified search (FTS5), AR + `/en/`, header and footer with the owner's lines, `/platforms/` (including GCC Tenders Gate as a link) |
| Dependencies | Owner items 2, 3, 7 |
| Owner decisions | Neutral GCC palette and logo; the identity text; the members-only policy on GCC (recommended: as on the national platforms) |
| Acceptance tests | CI green: schema check, privacy check (no phone / e-mail), link check, bundle size budget. Every count on `/sa/` and `/ae/` equals the synced row count (test compares DB vs page). A tender closing today shows closed. No members-only field in any public response (test over the API). Pages work without JavaScript (hubs). 390 px layout, AR and EN. Lighthouse accessibility ≥ 95 on `/` and `/sa/` |

## 2. المرحلة 2 — Integration v2 + integration dashboard

| | |
|---|---|
| Deliverables | PRs to the five national repos: `gcc_export.mjs` + stable ids (API plan §2.2 P2). `mgcc-sync` switches to `/_export/gcc-v1.json` for `sa` and `ae`, with `sync_runs` / `sync_issues`, dedupe clusters and the quality score. `/admin/` sign-in (e-mail code) with the roles owner / admin / data. The **integration dashboard** (API plan §5) |
| Dependencies | Phase 1; owner merges the national PRs |
| Owner decisions | Sync times after the national daily builds; who gets the `data` role |
| Acceptance tests | A dry run reports the diff without writing. A collection that shrinks by > 50 % is refused. A row with a contact is dropped and logged as `privacy_reject` (field name only). Run now / pause are audited. The dashboard numbers equal the `sync_runs` rows |

## 3. المرحلة 3 — AI assistant, text (Saudi + UAE data)

| | |
|---|---|
| Deliverables | `/api/assistant/chat` + the tools of KB §3 over D1, the chat panel on every page and `/assistant/`, `kb_entries` with the twelve sections (approved entries only), the editor flow «مسودة ← معتمد», the server-side anti-abuse of KB §6 |
| Dependencies | Phase 2 data quality; choice of the LLM provider and its key (Cloudflare secret) |
| Owner decisions | The guide's name; the dialect; the transcript retention period |
| Acceptance tests | The ten tests of KB §7 pass. Every company named in a sample of 50 answers exists in the DB with the same country. No answer contains a contact |

## 4. المرحلة 4 — The cinematic 3D map

| | |
|---|---|
| Deliverables | `tools/geo/` pipeline from Natural Earth 1:10m (version and checksum recorded), the Three.js scene (extruded countries, camera states, hover / focus / screen), DOM labels AR/EN, automatic fallback to 2D, a pause-motion control |
| Dependencies | Phase 1 shell |
| Owner decisions | **Approval of the rendered boundaries** (disputed areas, islands) before going public |
| Acceptance tests | Performance budget of ARCHITECTURE §7.4 measured on a mid-range Android phone and a desktop. No WebGL / reduced motion / Save-Data → 2D with all functions. Keyboard: every country reachable and openable. Bundle size check in CI |

## 5. المرحلة 5 — The AI guide character (pilot asset) + Anam voice and video

| | |
|---|---|
| Deliverables | A licensed realistic pilot character (licence on file), the animation set (idle, walk, turn, talk, gesture), the path walk between countries, subtitled scripted intros AR/EN, then the **Anam persona** with the same tools as webhook tools, session tokens minted by `/api/anam/session`, a green-screen keyed stream in the country panel |
| Dependencies | Phases 3, 4; owner item 5 |
| Owner decisions | Look (thobe and ghutra or a suit); voice; the Anam cost; whether the final avatar is modelled on a real person (model release) |
| Acceptance tests | 30 fps on the mid-range phone while the guide walks; subtitles for every spoken line; the Anam persona passes KB §7 in AR and EN; no API key in the browser (only the short-lived token) |

## 6. المرحلة 6 — The journey: accounts, cross-border RFQ, tracking

| | |
|---|---|
| Deliverables | User accounts (e-mail code), `/rfq/` with an items table and target countries, the **P3 hand-off** to the national pipelines (`POST /api/gcc/rfq` in `sa` and `ae`, signed), the status callback, the buyer's timeline (routed → quoted → accepted → PO → shipped → delivered → received → rated), saved-search notifications by e-mail (opt-in, stop link) |
| Dependencies | Phase 2; the owner merges the national P3 PRs |
| Owner decisions | Is there a GCC membership or plan, or do companies register on their national platform only (recommended for v1)? Notification frequency |
| Acceptance tests | An RFQ sent on GCC appears in the Saudi and UAE national admins as a normal request with `source=gcc`. A message with a phone number is refused whole. The buyer sees each country's status. No contact appears in any e-mail sent to the other side |

## 7. المرحلة 7 — Rollout: Qatar, Oman, Kuwait

| | |
|---|---|
| Deliverables | Phases 1–6 repeated for `qa`, `om`, `kw`: export PRs, sync, screens, assistant data, RFQ hand-off. Qatar's host follows its domain move (madeinqatargate.pages.dev → madeinqatar.qa). Oman and Kuwait show the sections their platforms have (no imported members, products or platform RFQs in the 2026-12-03 snapshot) and «غير متاح حالياً» for the rest. Optional: GCC Tenders Gate integration, only with written authorisation (owner item 6) |
| Dependencies | Phases 1–6 accepted for the pilot |
| Owner decisions | The order of the three; GCC Tenders Gate |
| Acceptance tests | The same tests as the pilot, per country; the coverage matrix of the dashboard shows each country's real sources |

## 8. المرحلة 8 — Export and investment: the Egypt corridor + Bahrain

| | |
|---|---|
| Deliverables | `/export/` and `/export/egypt/` (Egypt export S6: verified Egyptian companies matched to open GCC demand by sector), `/investment/` (zones, free zones, sourced projects, official investment portals as links), curated country information with sources (`/<cc>/info/`), the Bahrain screen with «قريباً» and an optional waitlist |
| Dependencies | Phase 7 data; owner approval of the Egypt export PR |
| Owner decisions | Bahrain waitlist yes / no; which official statistics portals to cite |
| Acceptance tests | Every fact on an info page has a `source_url` and `as_of`. No Egyptian company is labelled a GCC member. Bahrain shows no data and no dead links |

## 9. المرحلة 9 — The full admin dashboard + analytics

| | |
|---|---|
| Deliverables | `/admin/` sections: countries, factories, companies, products, sectors, tenders, projects, suppliers, buyers, RFQs, AI knowledge base, data integrations, users/permissions, analytics, content. Edits as overlays (hide / correct / feature) that never delete synced rows. Every write audited. Analytics: privacy-friendly (no raw IPs), honest counts only |
| Dependencies | Phases 2, 3, 6 |
| Owner decisions | The roles and who holds them; the analytics tool |
| Acceptance tests | Each role sees only its sections (permission tests). Every write appears in `audit_log` with before/after. Hidden items disappear from the pages and the assistant within the overlay's delay |

## 10. المرحلة 10 — Hardening and public launch

| | |
|---|---|
| Deliverables | Security review (headers, CSP, rate limits, secrets scan), load test of search and the assistant, SEO (sitemaps, hreflang, canonical to the national pages, Search Console), legal centre (the owner's text, reviewed by a lawyer), the **final custom avatar** (rights assigned in writing), the backup / restore drill (`d1-migrate` with backup), the runbook |
| Dependencies | All phases |
| Owner decisions | Legal texts; the launch date |
| Acceptance tests | A clean security checklist. The restore drill succeeds on a copy. All pages are 200 in AR and EN. No `noindex` left on public pages, and `noindex` stays on private pages. The national platforms' links to madeingcc.org reach the live site |

## الأسئلة المفتوحة — Open questions for the owner

1. **Members-only on GCC:** keep the national rule, so tenders, RFQs, projects and awards show a teaser plus the national link? (Recommended.) Or allow full details to some GCC members?
2. **Membership:** is there a Made in GCC plan, or does every company register on its own national platform (recommended for v1)?
3. **Identity text:** the owner/operator lines and the description of Made in GCC, word for word in AR + EN. The national platforms say they work "under the umbrella of the Federation of GCC Industries". Should Made in GCC say the same?
4. **GCC Tenders Gate:** who operates it? Its contact line matches the UAE platform's business number. If it is yours, an export makes it a first-party source.
5. **Map and guide:** approval of the boundary rendering (disputed islands), the guide's look and name, and the Anam cost.
