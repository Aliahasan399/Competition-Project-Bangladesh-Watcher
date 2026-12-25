# Final Agent Report — Bangladesh Watcher (Pre-Build Phase)

**Report date:** 25 December 2026, Asia/Dhaka (original pre-build report; updated after Pre-Build Audit 02 on the same day)  
**Competition:** BanglayAI BUILD EVENT #1 (2027) — Problem 01, Bangladesh Watcher  
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Execution phase covered:** Pre-build research, live API verification, architecture, product design and delivery planning  
**Build window:** 1–7 January 2027 (not yet started on report date)

> **Audit 02 update:** this report was revised after the afternoon Pre-Build Audit 02. New live evidence, CAP reliability rules, corrected scoring arithmetic, security/geography/dependency findings and commit records are in [PRE-BUILD-AUDIT-02.md](PRE-BUILD-AUDIT-02.md); the main corrections are also integrated below.

> **Why this is a pre-build report:** the execution rules say that if the current date is before 1 January 2027, complete research, API verification, competitor analysis, documentation, architecture, UI plan, test plan and execution checklist, and **do not implement the competition deliverable's product features before the official build start**. The date in Dhaka was verified as 25 December 2026, so no application code, deployment or demo video was produced. This report records only what was actually done and tested.

---

## A. Executive Summary

**What was built (pre-build deliverables):**

- A cited problem-research brief and competitor analysis covering nine relevant platforms/products.
- A live-verified data-source audit: **27 probes, 25 HTTP 2xx, 2 failures, 0 core-source failures**, with raw evidence in `docs/research/evidence/api-probe-latest.json`.
- A complete architecture package: system architecture, data-flow diagrams, typed API contracts, design system ("Delta Ledger") and a day-by-day 1–7 January implementation plan.
- Delivery package: test plan, execution checklist, monetisation proposal, 60-second bilingual demo script, shot list and submission checklist.
- Re-runnable research tooling: `scripts/probe-sources.mjs` and `scripts/check-docs.mjs`.
- Keenable Web Search MCP added to the owner's global OpenCode configuration and verified connected (research aid only; not an app dependency).

**Problem it addresses:** critical hazard information for Bangladesh is split across multiple official and international portals, with different formats, cadence and language, making it hard for a resident to answer “what is happening in my district, who says so, and how fresh is it?” The planned product is a Bangla-first, district-centric monitoring PWA with provenance on every card.

**What makes it different (planned, to be proven in build week):** a personal watchlist, a unified timeline that keeps official alerts, reported events and model signals separate, visible source/freshness metadata everywhere, honest FFWC flood handling without invented river data, and graceful degradation when a provider fails.

**Current completion status:** **pre-build complete; product 0% built by rule.** No UI, backend function, public URL, screenshots or demo video exist yet. The first build session must begin on or after 1 January 2027.

---

## B. Implementation Summary

**Architecture (planned):**

- React 19 + TypeScript 6.0.3 + Vite 8 single-page PWA.
- Tailwind CSS 4 with semantic CSS custom-property tokens; self-hosted Bangla/Latin fonts.
- TanStack Query for provider state/caching; URL search params for location/filters; versioned `localStorage` for preferences and last-good snapshots.
- Leaflet + bundled simplified COD-AB district geometry; Recharts with table alternatives.
- Direct browser calls to CORS-enabled Open-Meteo (weather and air quality) and USGS; one same-origin serverless function `/api/bmd-cap` for BMD CAP because the feed has no CORS header.
- No accounts, database or unnecessary backend.
- Target host: Vercel static + Node function; Cloudflare Pages + Functions as fallback.

**Technology decisions of note:**

- TypeScript **6.0.3** chosen over npm-latest 7.1.2 because `typescript-eslint@8.77.0` supports `<6.1.0`; avoids forced peer overrides.
- FFWC API **not integrated**: its app endpoints return 403 without a private internal header; that header was not copied or used.
- BMD USF instant-alert endpoint **deferred**: reachable and CORS-enabled, but undocumented with no visible reuse terms.
- Flood module is an honest FFWC source/explanation page with official links; no fake river levels, danger-level comparisons or flood classes.
- Modeled air quality is separated from official warnings; a documented, transparent US EPA threshold rule may produce a clearly labelled “model-derived signal”, never an official alert.
- Service worker will cache only the app shell/static assets and never `/api/bmd-cap`; offline snapshots are shown with original timestamps and stale/offline labels.

**Major components specified:** 9 routes (Overview, Map, Alerts, Weather, Flood & River, Air Quality, Earthquakes, Data Sources, Settings) plus 404; provider adapters for weather/air/USGS/CAP; CAP proxy core; timeline builder; AQI/signal rule; location picker with COD-AB search; map layers; preference store; offline snapshot store; PWA service worker.

**Implemented application code:** none yet, by competition date rule. Files added so far are documentation, research scripts, `.gitignore` and (since this report) delivery documentation.

**Repository & commits before this report:**

| Commit | Message | Content |
|---|---|---|
| `cb557e9` | `chore: init repo` | README, repository, branch `main`, private GitHub repo |
| `004bc65` | `add problem research and live API audit` | `.gitignore`, research docs, probe evidence, research scripts |
| `7dedc32` | `draft architecture, data contracts and design system` | 5 architecture docs, docs checker refinement |
| `ab6f09b` | `add delivery plans and pre-build report` | README, delivery plans, final report, refreshed evidence |
| `90432dd` | `add flood and geography probes, harden ignore rules` | `probe-flood.mjs`, `audit-geography.py`, flood/geography evidence, CAP bilingual evidence, `.gitleaksignore`, expanded `.gitignore` |
| Audit 02 research docs commit | `update research after pre-build audit 02` | Research docs, FFWC access draft, dependency compatibility, security evidence |
| Audit 02 docs commit | `align architecture and delivery docs with audit 02` | Architecture, delivery copy, README, final report updates |
| Audit 02 report commit | `add pre-build audit 02 report` | `docs/PRE-BUILD-AUDIT-02.md`, docs index links |

All commits are pushed to `origin/main` at https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (currently private).

---

## C. Data Source Audit

Values below combine the 25 December 2026 source probes (latest main probe 13:17 +06:00; flood probe 13:10 +06:00; geography audit 13:39 +06:00). Detailed field notes are in [api-test-results.md](research/api-test-results.md); full Audit 02 analysis is in [PRE-BUILD-AUDIT-02.md](PRE-BUILD-AUDIT-02.md).

| Provider | Endpoint(s) | Integration status | Actual live test result | HTTP | Last updated / timestamps | Licensing restrictions | Limitations |
|---|---|---|---|---|---|---|---|
| **Open-Meteo Weather** | `https://api.open-meteo.com/v1/forecast` | **Verified — core, planned direct browser integration** | Live current + 120 hourly + 5 daily; CORS `*`; e.g. 24.2 °C, 57% humidity, wind 3.8 km/h at model time 12:30 local | 200 | `current.time` + `hourly.time/daily.time`; 900 s interval; timezone offset 21600 s | Data CC BY 4.0; free API **non-commercial only**; 600/min, 5,000/h, 10,000/day | Model-derived current (not local station); grid cell differs slightly from requested point; paid plan required for commercial use |
| **Open-Meteo Air Quality** | `https://air-quality-api.open-meteo.com/v1/air-quality?domains=cams_global` | **Verified — core, planned direct browser integration** | Live modeled US AQI 180, PM2.5 48, PM10 49.4 µg/m³; CORS `*`; 120 hourly points | 200 | `current.time` 12:00 local, 3600 s interval; 3-hourly CAMS global, updated ~12 h | Same Open-Meteo terms; CAMS attribution required | **CAMS global 0.4° (~45 km) model, not local monitor**; no station/model/issue-time fields in response |
| **Open-Meteo Flood API (GloFAS v4)** | `https://flood-api.open-meteo.com/v1/flood` | **Evaluated — rejected for MVP** | 8 COD-AB points × capital + four 0.1° offsets: at **6/8** capital cells <1% of best nearby mean (Goalanda 0.01 vs 14,578.17 m³/s; Ishwardi 0.04 vs 4,838.62; Dewanganj 1.64 vs 3,736.59; Muladi 0 vs 1.53; Chhatak 0.78 vs 122.84; Sirajdikhan 0.25 vs 74.50); only Bhairab/Ajmiriganj picked highest cell; min spread 98.7×; `cell_selection=land/sea` did not help; CORS `*` | 200 (pre-1984 test 400) | Daily dates only; **no source/issue timestamp or model-version field**; use GMT; 210-day request had 18 trailing nulls (last valid 2027-07-04); 220 accepted with 28 nulls; 1984/1990 historical all null at tested cells | Modeled daily river **discharge (m³/s)**, not water level; Open-Meteo CC BY 4.0 + GloFAS/Copernicus attribution; free API non-commercial | Wrong/tiny river cell at admin points; no danger threshold/rating curve; not comparable to FFWC mMSL — **no adapter/chart in MVP** |
| **Open-Meteo Geocoding** | `https://geocoding-api.open-meteo.com/v1/search` | Verified; **not required** in MVP | Dhaka results returned, CORS `*` | 200 | Result metadata only | Open-Meteo/GeoNames CC BY | Local COD-AB search is better; avoids extra dependency |
| **USGS Earthquake feeds** | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson`; `https://earthquake.usgs.gov/fdsnws/event/1/query` | **Verified — core, planned direct browser integration** | Weekly feed 348 events; nearest Dhaka: M4.8, 15 km NNE Netrakona, 24 Dec 2026 05:23:15 UTC, depth 10 km, 138.6 km away; regional 90-day bbox query returned 1 event; CORS `*` | 200 | `metadata.generated`; feed updated every minute per docs | USGS-authored data U.S. public domain; credit USGS | M2.5+/M4.5+ thresholds; small local events may be absent; not a Bangladesh warning authority |
| **BMD CAP Alerts** | RSS `https://cap.bmd.gov.bd/api/cap/rss.xml`; CAP XML links under `/api/cap/<uuid>.xml` | **Verified — core, requires same-origin proxy** | RSS 5 items (4 `Alert`, 1 `Update` with 2 `references`), **0 active among latest 5**, all expired; every item has two `<info>` blocks (`en-us`, `bn-bd`) with identical geometry; corrected per-info polygons/areas: 71/8, 313/5, 1/1, 14/5, 106/5; **no CORS** | 200 | RSS lastBuildDate 10 Dec 2026 08:00 UTC; `effective`/`expires` on all 5, `onset` only on item 1 | RSS declares `public domain`; no formal API terms page found; confirm before commercial redistribution | **Latest 5 only — zero active is never proof of no warnings nationwide**; bilingual; Update/Cancel references must be resolved; stale/offline active items unverified with no polygons; expired never active |
| **OCHA COD-AB Bangladesh** | HDX `package_show?id=cod-ab-bgd` + GeoJSON zip (25,108,816 bytes) + XLSX (137,424 bytes) | **Verified — sole authoritative geography** | 8 divisions, 64 districts, 507 admin-3 (495 upazilas + 12 city corporations; names confirm 12 “City Corporation”); canonical P-codes unique, parents resolve, coordinates in bounds; capitals 507 rows = 1 + 7 + 56 + 443 admin-3 rows, but only **438 unique admin-3 source keys** (5 duplicate pairs); CORS `*` | 200 | Dataset valid 2023–2025, reviewed 1 Jun 2025, HDX modified 18 Dec 2026 | **CC BY-IGO** (OCHA ROAP / BBS) | Missing unique capitals: **1 division (Dhaka), 8 districts (Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet), 69 admin-3** (+5 duplicated keys: Fatikchhari, Gazipur Sadar, Kalihati, Dighalia, Bera). Capitals files misuse `adm*_pcode` for source IDs (`BD3026`), crosswalk only via `adm*_srcid`. All 443 matched points fall inside geometry; bbox centres/vertex means fail for 2+16 and 1+12 units → use verified point-on-surface. Admin-3 Bangla names uncurated |
| **geoBoundaries BGD** | `https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM{1,2,3}/` | **Reference only — not bundled or mixed** | ADM1 8 (CC0), ADM2 64, ADM3 544 (CC BY 3.0 IGO); simplified ADM2 1.69 MB, ADM3 3.99 MB; CORS `*` | 200 | Build date 2 Nov 2026; years 2015/2020 | CC0 / CC BY 3.0 IGO | No COD P-codes/parent hierarchy; 544 vs 507 admin-3; mixing would require unverified name matching, so COD-AB is used alone |
| **BMD USF Instant Alert** | `https://usf.bmd.gov.bd/api/common/instantalert/weatheralert/{param}/{date}` | **Deferred — not in MVP** | Current date returned empty; previous day returned 64 district rainfall rows (all “No Alert”); CORS `*` | 200 | `forecast_date`, `step_start`, `step_end` (24–28 Dec for tested date) | **No documentation, rate limits, licence or attribution terms found** | Undocumented third-party endpoint; no permission; cannot depend on it yet |
| **FFWC / BWDB** | `https://api.ffwc.gov.bd/` (`/?format=api`, `/register`, `/docs/`), `/data_load/messages/`, `https://ffwc.gov.bd/app`, static PDF, legacy HTTP portal | **Not integrated — access request drafted, not sent** | Live root/`?format=api` `200 {}`; app API and `/register`/docs **403**; indexed copy of official API landing describes real-time water levels, 24/48h forecasts, support `api.support@bwdb.gov.bd`, docs after registration; app shell PDF 200; legacy site 200 HTTP-only | 200 / **403** / 200 | Legacy page updated 20 Dec 2026; station blocks recorded 20 Dec 2026 09:00 | No open API licence/terms; no registration steps/auth details public | No structured river data usable without private internal header (not used); no registration form found; email draft in `docs/research/ffwc-access-request-email.md`; HTTPS missing on legacy site |
| **DDM AWARE** | `https://aware.ddm.gov.bd/home`, `/hazard/list`, `/incidents/list` | **Link-out only** | Pages 200, incident page has filters + “Download CSV”; AWARE uses BMD USF endpoints; no CORS | 200 | Page content dated 25 Dec 2026 | No documented API/reuse licence found | No automated ingestion; potential future partner |
| **DoE Bangladesh** | `https://doe.gov.bd/` | **Link-out only** | Node fetch failed TLS chain verification; `curl.exe` using Windows trust store returned 200 (269,250 bytes, ~1.0 s) | 200 via curl / ERR in probe | Daily AQI reports referenced; no API | Government content; no API terms | No verified machine-readable AQI API |
| **aqi.bd** | `https://aqi.bd/` + `assets/js/dashboard.js` | **Reference only** | 200; city centres Dhaka, Gazipur, Khulna; low-cost AirGradient sensors via Smart Air Bangladesh; no CORS | 200 | Live sensor dashboard | No documented API/reuse licence | Limited coverage, low-cost sensors (not regulatory-grade) |
| **IQAir / Google Flood Hub** | Public pages | Not integrated | IQAir returned 429 to link check; Flood Hub is single-hazard flood information | — | — | Commercial / no ingestion API evaluated | Adjacent products only |

**Most important sourcing conclusion:** four trustworthy, legally usable live data paths are enough for a strong MVP (Open-Meteo weather, Open-Meteo/CAMS modeled air, USGS earthquakes, BMD CAP official alerts) plus COD-AB geography. GloFAS discharge failed live reliability checks and is not integrated. The missing authoritative river feed is handled honestly as an official FFWC source page, with a drafted access-request email not yet sent — never fabricated readings.

---

## D. Testing Report

### D.1 Tests actually executed in this phase

| Test | Result | Evidence / actual output |
|---|---|---|
| Live API / source probe | **Pass for core** — 27 probes: 25 passed, 2 failed, **0 core failures** | `node scripts/probe-sources.mjs` at 2026-12-25 13:17:20 +06:00; evidence `api-probe-latest.json`; failures: FFWC protected endpoint 403 (expected) and DoE Node TLS chain (curl 200). CAP evidence enhanced: 4 Alert + 1 Update, 2 references, bilingual info blocks, corrected per-info counts |
| GloFAS flood probe | **Completed — API works, product reliability fails** | `node scripts/probe-flood.mjs` at 13:10:22 +06:00; evidence `flood-api-probe-latest.json`; 6/8 COD-AB capital cells <1% of local max; 17 detail tests + FFWC legacy comparison; decision: **not integrated** |
| Geography audit | **Pass** | `python scripts/audit-geography.py` at 13:39:47 +06:00; evidence `geography-audit-latest.json`; 8/64/507; capitals 1/7/56/443 rows (438 unique admin-3 + 5 duplicate keys); missing 1 division + 8 districts + 69 admin-3; 443/443 matched capital points inside geometry; bbox centres outside 2 districts + 16 admin-3 |
| Script syntax | **Pass** | `node --check scripts/probe-sources.mjs`, `node --check scripts/probe-flood.mjs`, `python -m py_compile scripts/audit-geography.py` → exit 0 |
| Docs / consistency / security checks | **Pass** | `node scripts/check-docs.mjs`: 23 Markdown files, 140 local links, 102 external occurrences; `node scripts/check-consistency.mjs`: 70/70 checks; gitleaks 8.30.1 current tree + full history with custom Keenable/FFWC-header rules (redacted): 0 findings after documented expired-token triage |
| Documentation external link check | **Pass with 1 link-check rate limit** | 35 unique external URLs across README + docs checked via curl: 34 returned 200/202, IQAir returned 429 (link-check rate limit) |
| Keenable MCP connectivity | **Pass** | Global config, key in separate secret file outside repo; connected; 3 tools; used for fresh search/page fetch (FFWC indexed API landing, TS 6 release notes) |
### D.2 Application tests — not yet run because no app exists

| Test | Result | Evidence |
|---|---|---|
| Production build (`npm run build`) | **Not run — no application** | Build week Day 1+; no `package.json` yet |
| TypeScript (`tsc --noEmit` / typecheck) | **Not run — no application** | Planned Day 1+ |
| Lint / format check | **Not run — no application** | Planned Day 1+ |
| Unit tests (Vitest) | **Not run — no application** | Matrices ready in [test-plan.md](delivery/test-plan.md) |
| API live tests through app adapters | **Not run — no adapters yet** | Raw provider live checks passed as above; end-to-end app wiring planned Day 2 |
| Proxy `/api/bmd-cap` tests + CAP state | **Not run — not implemented** | Contract test cases C-01…C-20 and S-01…S-15 ready |
| Browser E2E (Playwright) | **Not run — no UI** | 32 scenarios E2E-01…E2E-32 planned |
| Mobile/tablet/desktop visual testing | **Not run — no UI** | 360/390/768/1366/1920 checks planned Day 3–6 |
| Accessibility (axe, keyboard) | **Not run — no UI** | Planned Day 3 onward |
| Performance (Lighthouse) | **Not run — no UI** | Budgets defined in architecture |
| Security review of app | **Pre-build repo audit passed after remediation** | Gitleaks found one historical temporary HDX presigned URL pattern in commits `004bc65` (expired 2026-12-25T05:45:48Z) and `ab6f09b` (expired 2026-12-25T06:43:50Z); both return 403 AccessDenied at closeout. Probe now strips URL query strings, current tree clean, history clean with documented `.gitleaksignore`; no Keenable key/FFWC header in repo; app-bundle/as-built checks still due Day 6 |

No green checkmark is claimed for any test that has not actually run.

### D.3 Live probe result detail

- Main probe: 27 requests, 25 passed, 2 failed (FFWC protected 403; DoE Node TLS), 0 core failures.
- Core passing probes: Open-Meteo forecast, Open-Meteo air quality, Open-Meteo geocoding, USGS weekly feed, USGS FDSN regional query, BMD CAP RSS, OCHA COD-AB package, OCHA COD-AB XLSX.
- CAP: 5 items (4 Alert + 1 Update with 2 references), all expired, 0 active; both `en-us` and `bn-bd` info blocks on every item; 0 active among latest five is not a nationwide all-clear.
- GloFAS: 8 points × 5 coordinates; 6/8 capital cells <1% of nearby best; only 2/8 picked highest tested cell; forecast/history edge nulls documented; rejected for MVP.
- Geography: 443/443 matched capital points inside geometry; 1 division + 8 districts + 69 admin-3 missing unique capitals; 5 duplicate admin-3 keys; naive bbox centre/vertex mean failures documented.
- History: FFWC legacy water levels (20 Dec 2026 09:00) vs GloFAS discharge are different quantities; no rating curve or validation.

---

## E. Known Issues

1. **The product is not built yet.** By competition date rule, no app features, UI, proxy, app tests, deployment or demo video exist. Resolved only by executing the 1–7 January plan.
2. **FFWC/BWDB river data is unavailable.** Live API landing returns `{}` and protected endpoints/register/docs return 403 without a private internal header (not used). No public registration form found; indexed official copy lists `api.support@bwdb.gov.bd` and docs on registration. Access-request email is drafted in [ffwc-access-request-email.md](research/ffwc-access-request-email.md) and **not sent**. Flood page is link-out/explanation only.
3. **GloFAS/Open-Meteo Flood API rejected.** At 6/8 COD-AB points the nearest cell returned <1% of the best nearby 0.1° cell (Goalanda 0.01 vs 14,578.17 m³/s; minimum spread 98.7×); `cell_selection=land/sea` did not fix it; 210-day forecast had 18 trailing nulls; 1984/1990 history all null; no source timestamp; modeled discharge (m³/s) is not water level/danger level. Not displayed in the app.
4. **BMD CAP constraints:** no CORS (proxy mandatory); latest **5** items only; no documented rate limit/formal API terms; **bilingual** (`en-us` + `bn-bd`) with repeated geometry per info block (per-info polygons 71/313/1/14/106, not 626/142 doubled); `Update`/`Cancel` references must be resolved; zero active among latest five is **not** proof of no warnings nationwide; stale/offline/error feed states make active items unverified with no map polygons; all 5 probe items expired, so active-event live rendering remains unverified.
5. **Air quality is modeled, not observed.** CAMS global grid ~45 km; no station data; DoE reports exist but no API verified; aqi.bd has no reuse licence and only limited low-cost sensors.
6. **USGS coverage is incomplete for local events.** M2.5+ threshold and sparse regional catalogue (1 regional event in 90 days); absence must not be presented as “no earthquake”.
7. **BMD USF endpoint is undocumented.** Works today but no terms; excluded pending permission.
8. **DoE site fails Node's default TLS trust store** though curl with Windows trust store returns 200. Link-out only.
9. **Geography gaps/crosswalk traps:** COD-AB capitals layer/table mislabels source IDs as `adm*_pcode`; join via `adm*_srcid`. Missing unique capitals for Dhaka division, 8 districts and 69 admin-3 units; 5 duplicate admin-3 keys; need verified point-on-surface inside geometry (bbox centre/vertex mean fail for some units). Admin-3 Bangla names not curated.
10. **No hosting authorisation yet.** Vercel/Cloudflare login is an owner action; repo is private; no public URL/live proxy.
11. **No demo video and no submission-form access;** both depend on owner/platform actions on Day 7.
12. **Telegram poll and community voting** are genuine participation/outcome items; not done and cannot be simulated or counted as earned.
13. **Security finding (expired/accepted):** gitleaks found temporary HDX/S3 presigned download URLs stored in probe `finalUrl` in commits `004bc65` and `ab6f09b` (path `docs/research/evidence/api-probe-latest.json`). The committed URLs expired **2026-12-25T05:45:48Z** (`004bc65`) and **2026-12-25T06:43:50Z** (`ab6f09b`); both return HTTP 403 AccessDenied at closeout. Probe was fixed to strip URL queries, current evidence is clean, `.gitleaksignore` documents the two expired historical fingerprints, and history was not force-pushed (rewrite not necessary). Current tree + history scans pass. No Keenable key, other credentials or FFWC internal header value exists in repo/history. Full disposition: `docs/PRE-BUILD-FINAL-CLOSEOUT.md`.
14. **Dependency pitfalls identified:** TS 6.0.3 (not 7.x) for typescript-eslint `<6.1.0`; `react-router` v8 only, DOM APIs from `react-router/dom`, Node >=22.22.0; explicit `react-is`; required Workbox peers; skip `@vercel/node`. Actual install/build/browser behaviour still needs Day 1 verification.
15. **Keenable MCP** is global OpenCode research tooling, not a product dependency; key lives in `~/.config/opencode/secrets/keenable-api-key`, outside the repo. Removing the file disconnects the MCP.

---

## F. Competition Scoring Assessment

> Evidence-based **estimates**, not promises or votes. Audit 02 separated scoring into **A. product-controlled categories (90 points)**, **B. owner-dependent participation (Telegram poll, 5 points)** and **C. community-voting outcome (5 points)** so arithmetic cannot mix them.

### A. Product-controlled categories — max 90

| Criterion | Max | Current (25 Dec, pre-build) | Evidence today | Achievable after build week (estimate) | Key actions / weaknesses |
|---|---:|---:|---|---:|---|
| Repository / Live Link | 20 | 2 | Repo with meaningful commits, docs, evidence; currently private; **no live app** | 16–18 | Deploy working public app + `/api/bmd-cap`; make repo public; add screenshots, release; verify logged out |
| Demo Video | 5 | 0 | No app/video | 4–5 | Record ≤60 s real demo; upload public; verify playback; show provenance + honest FFWC + scoped CAP + map |
| Real-world usefulness | 10 | 2 | Strong cited research, live source verification; no working user tool yet | 8–9 | Ship live weather/AQ/quake/CAP overview + watchlist + scoped CAP honesty; quick user test; fix friction |
| Technical depth | 20 | 4 | Rigorous audit/architecture incl. CAP state machine, bilingual parsing, geography fallback, security; no implementation | 15–17 | Build proxy/state machine/timeline/PWA offline; real fault-injection + contract tests; show evidence |
| Originality | 15 | 5 | Provenance-first, district-centric, Bangla-first concept; CAP reliability + honest FFWC gap | 11–13 | Make differentiators visible in first 30 s of demo: source footer, kind badges, scoped latest-five state, no fake river data |
| Presentation and UI | 10 | 1 | Detailed design system + verified contrast + wireframes; no UI | 8–9 | Implement faithfully; responsive + dark verification; screenshots; no generic dashboard patterns |
| Monetization potential | 10 | 3 | Proposal with segments, ladder, costs/licence constraints, 90-day validation | 7–8 | Mention realistic model + free public core in README/demo; pursue interviews/pilots after submission; no fake paywall |
| **Subtotal A** | **90** | **17** | | **69–79** | |

### B. Owner-dependent participation — max 5

| Criterion | Max | Current | How it can be earned |
|---|---:|---:|---|
| Telegram poll participation | 5 | **0** | Owner genuinely participates when organisers open the poll. Not product-controlled, cannot be automated or simulated; no points counted in target until actually done. |

### C. Community-voting outcome — max 5

| Criterion | Max | Current | How it relates to product work |
|---|---:|---:|---|
| Community voting top three | 5 | **0** | Outcome depends on real community votes. Genuine sharing of a working demo may help, but no votes or points are promised or simulated. |

### Arithmetic summary

- **Current evidence-based score:** A **17/90** + B **0/5** + C **0/5** = **17/100** (pre-build only).
- **Achievable product-controlled score after build week:** **69–79 / 90** (estimate if all must-ship work and evidence are delivered).
- **Overall possible total:** **69–89 / 100** depending on owner genuinely earning Telegram participation (0–5) and community-voting outcome (0–5). The earlier report's “69–79” figure applied only to product-controlled categories; it was not a 100-point total and is corrected here.
- The largest gaps are still the missing live app, public URL and demo video. Only shipped, tested software moves these estimates.

---

## G. Deployment Status

- **Public application URL:** none yet — not deployed.
- **Repository URL:** https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (private; owner `Aliahasan399`).
- **Branch:** `main`; latest pushed tooling/evidence commit before this Audit 02 report: `90432dd`; Audit 02 research, architecture/delivery doc updates and `docs/PRE-BUILD-AUDIT-02.md` follow in the final commits. No application build exists yet.
- **Deployment test result:** not run — no app build exists.
- **Why:** competition date rule prohibits product implementation before 1 January 2027, and hosting account/CLI authorisation has not been confirmed for the agent.

**Shortest practical deployment procedure (build week):**

1. Owner signs in to Vercel (or confirms CLI auth) and authorises the GitHub repository; or imports `Aliahasan399/Competition-Project-Bangladesh-Watcher` in the Vercel dashboard.
2. Framework preset: Vite; build command `npm run build`; output directory `dist`.
3. Serverless function `api/bmd-cap.ts` is detected automatically from the `api/` folder; no environment variables are required for core features.
4. Ensure SPA rewrite for non-API routes to `/index.html` (`vercel.json`).
5. Deploy, then verify: `GET /` 200; `GET /api/bmd-cap` 200 JSON; all 9 routes load directly; headers/CSP okay; fresh incognito smoke.
6. Fallback if Vercel is unavailable: Cloudflare Pages with Pages Functions wrapping the shared CAP core. Record the real URL only after external verification.

---

## H. Demo Preparation

- Full 60-second bilingual script (Bangla VO + English subtitles): [docs/delivery/demo-script.md](delivery/demo-script.md).
- Scene-by-scene capture plan with routes, actions, overlays and data-state fallbacks: [docs/delivery/shot-list.md](delivery/shot-list.md).
- **Screens to show:** Overview (Dhaka) → Map (district selection, layers, regional earthquake marker) → Weather (48 h chart/table) → Flood & River (honest FFWC links) → Air Quality (modeled badge + CAMS note + 72 h chart) → Earthquakes (filtered regional list) → Alerts (official/reported/model legend + filters) → Sources (status, licence, limitations) → closing card.
- **Important behaviours to demonstrate:** source footer/kind/freshness on every card; location change updating everything; scoped “BMD CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই — পুরো দেশে নেই এমন নিশ্চয়তা নয়” state (or real confirmed active alert if present); no GloFAS discharge chart; no fabricated FFWC readings; differentiate official vs model signal.
- **Recording instructions (summary):** 1920×1080, clean profile, `Asia/Dhaka`, `bn-BD`, light theme, separate clips per shot, total ≤ 60.0 s, real app only, export H.264/AAC MP4, upload to organiser-accepted platform, verify logged-out playback, add real link to README/report. No video URL exists yet.
- If the owner wants an AI-generated branding bumper via Kaggle, keep it ≤ 2 s and never depict fake UI/data; real screen capture is mandatory.

---

## I. Final Submission Data

| Field | Value | Status |
|---|---|---|
| **Project Name** | Bangladesh Watcher | Ready |
| **Selected Problem** | Problem 01 — Bangladesh Watcher | Ready |
| **Competition** | BanglayAI BUILD EVENT #1 (2027) | Ready |
| **One-line Solution** | A Bangla-first platform that brings verified Bangladesh weather, air-quality, earthquake and official warning information into one location-aware monitoring dashboard, and clearly links users to official flood and river sources. | Corrected in Audit 02 — no claim of live river-level integration |
| **Repository / Live Link** | Repository: https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (private, verify public access before submission). **Live application link: pending deployment.** | Pending owner + build week |
| **Demo Video** | **Pending** — not recorded or uploaded | Pending build week + owner upload |
| **Deadline** | 7 January 2027, 11:59 PM Asia/Dhaka | Confirmed |
| **Build window** | 1–7 January 2027 (not started on report date) | Confirmed |
| **Submission form/entry** | Owner action; not accessed in this environment | Pending |

---

## J. Next Actions for the Project Owner

1. **Completed:** initial research/architecture/report + Audit 02: GloFAS evaluation (rejected), FFWC authorized-access research + email draft (not sent), CAP reliability rewrite (bilingual info, state machine, latest-five scope, stale handling), corrected scoring/claims, full repo gitleaks audit + presigned-URL remediation, COD-AB vs geoBoundaries decision + geography audit, dependency compatibility review, docs/contracts updated, scripts/evidence pushed.
2. **Passed testing (pre-build):** main probe 27 (25 pass, 2 expected/non-core fails, 0 core failures); flood probe HTTP 200 except deliberate pre-1984 400; geography audit; script syntax; docs/consistency checks; gitleaks current tree + full history (after documented expired-token triage); Keenable MCP connectivity.
3. **Failed / not done:** FFWC protected endpoints 403 (expected), DoE Node TLS failure (curl 200), GloFAS rejected on reliability (not a test crash), temporary HDX presigned URL leaked into old evidence (expired; fixed in current tree; history documented). **All app-level build/lint/typecheck/unit/E2E/accessibility/performance tests, deployment, demo video and submission remain undone** (date rule).
4. **Requires your account/authorisation:** hosting login (Vercel recommended; Cloudflare fallback); make repo public when ready; upload demo video; competition submission login; optional: review/send the FFWC access-request email from your account (not sent; no private headers used). Keenable MCP already works; its key is outside the repo.
5. **Must do manually:** confirm hosting login before/at Day 1; on 7 Jan participate genuinely in Telegram poll, invite genuine community votes, submit entry with verified repo + live + demo links before 11:59 PM (internal target 6:00 PM); keep confirmation.
6. **Next to improve score:**
   - Start build on **1 January 2027**; do not add product code before then. Re-run all pre-build scripts at start.
   - Get a public URL live by Day 1–2; a working link outweighs extra docs.
   - Implement CAP state machine/copy exactly as specified; never show a nationwide all-clear or stale polygon as live; never add fake river data or GloFAS discharge.
   - Build with the corrected dependency set (TS 6.0.3, React Router 8 imports, react-is, Workbox peers, no `@vercel/node`) and Node 24 host.
   - Day 6: run every test for real, paste actual numbers, capture screenshots/Lighthouse, rerun gitleaks + `check-docs` + `check-consistency`, verify production URL logged out.
   - After submission: run 90-day validation; only send FFWC email if owner approves, and add river data only with written terms/docs.
---

**Audit 02 report:** [PRE-BUILD-AUDIT-02.md](PRE-BUILD-AUDIT-02.md) — detailed findings, evidence, changed files, commits, residual risks and owner actions.  
**Final closeout:** [PRE-BUILD-FINAL-CLOSEOUT.md](PRE-BUILD-FINAL-CLOSEOUT.md) — exact COD-AB count reconciliation, SEC-01 disposition, final CAP state-machine test spec, build-readiness confirmation and final commits. This is the last pre-build document; next milestone is implementation on 1 January 2027.

*End of pre-build report. The next report must be based on the built, tested and deployed application; no planned item above should be upgraded to “done” without command output, browser evidence or a verified URL.*
