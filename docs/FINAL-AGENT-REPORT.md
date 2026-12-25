# Final Agent Report — Bangladesh Watcher (Pre-Build Phase)

**Report date:** 25 December 2026, Asia/Dhaka  
**Competition:** BanglayAI BUILD EVENT #1 (2027) — Problem 01, Bangladesh Watcher  
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Execution phase covered:** Pre-build research, live API verification, architecture, product design and delivery planning  
**Build window:** 1–7 January 2027 (not yet started on report date)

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
| Final docs commit | `add delivery plan and pre-build report` | README, delivery plans, final report, refreshed evidence |

All commits are pushed to `origin/main` at https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (currently private).

---

## C. Data Source Audit

Values below are from the live probe on 25 December 2026 (latest evidence run 12:40:36 +06:00; detailed field notes in [api-test-results.md](research/api-test-results.md) capture the 11:26 run, whose source statuses and counts matched).

| Provider | Endpoint(s) | Integration status | Actual live test result | HTTP | Last updated / timestamps | Licensing restrictions | Limitations |
|---|---|---|---|---|---|---|---|
| **Open-Meteo Weather** | `https://api.open-meteo.com/v1/forecast` | **Verified — core, planned direct browser integration** | Live current + 120 hourly + 5 daily; CORS `*`; e.g. 24.2 °C, 57% humidity, wind 3.8 km/h at model time 12:30 local | 200 | `current.time` + `hourly.time/daily.time`; 900 s interval; timezone offset 21600 s | Data CC BY 4.0; free API **non-commercial only**; 600/min, 5,000/h, 10,000/day | Model-derived current (not local station); grid cell differs slightly from requested point; paid plan required for commercial use |
| **Open-Meteo Air Quality** | `https://air-quality-api.open-meteo.com/v1/air-quality?domains=cams_global` | **Verified — core, planned direct browser integration** | Live modeled US AQI 180, PM2.5 48, PM10 49.4 µg/m³; CORS `*`; 120 hourly points | 200 | `current.time` 12:00 local, 3600 s interval; 3-hourly CAMS global, updated ~12 h | Same Open-Meteo terms; CAMS attribution required | **CAMS global 0.4° (~45 km) model, not local monitor**; no station/model/issue-time fields in response |
| **Open-Meteo Geocoding** | `https://geocoding-api.open-meteo.com/v1/search` | Verified; **not required** in MVP | Dhaka results returned, CORS `*` | 200 | Result metadata only | Open-Meteo/GeoNames CC BY | Local COD-AB search is better; avoids extra dependency |
| **USGS Earthquake feeds** | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson`; `https://earthquake.usgs.gov/fdsnws/event/1/query` | **Verified — core, planned direct browser integration** | Weekly feed 348 events; nearest Dhaka: M4.8, 15 km NNE Netrakona, 24 Dec 2026 05:23:15 UTC, depth 10 km, 138.6 km away; regional 90-day bbox query returned 1 event; CORS `*` | 200 | `metadata.generated`; feed updated every minute per docs | USGS-authored data U.S. public domain; credit USGS | M2.5+/M4.5+ thresholds; small local events may be absent; not a Bangladesh warning authority |
| **BMD CAP Alerts** | RSS `https://cap.bmd.gov.bd/api/cap/rss.xml`; CAP XML links under `/api/cap/<uuid>.xml` | **Verified — core, requires same-origin proxy** | RSS 5 items, **0 active**, all expired; CAP fields parsed incl. severity, effective/expires, areas, 2–626 polygons per alert; **no CORS** | 200 | RSS lastBuildDate 10 Dec 2026 08:00 UTC; each CAP has sent/effective/onset/expires | RSS declares `public domain`; no formal API terms page found; confirm before commercial redistribution | Latest 5 items only; English text; no CORS; large polygons; expired items must not appear as active |
| **OCHA COD-AB Bangladesh** | HDX `package_show?id=cod-ab-bgd` + GeoJSON/SHP/GDB/XLSX resources | **Verified — core location registry** | Workbook parsed: 8 divisions, 64 districts, 507 admin-3 (495 upazilas + 12 city corporations); capitals rows: 1/7/56/443; CORS `*` | 200 | Dataset valid 2023–2025, reviewed 1 Jun 2025, HDX modified 18 Dec 2026 | **CC BY-IGO** (OCHA ROAP / BBS) | 8 districts + 1 division lack capital coordinates → compute from polygons; admin-3 Bangla names not yet curated |
| **geoBoundaries BGD** | `https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM{1,2,3}/` | Verified reference geometry | ADM1 8 (CC0), ADM2 64, ADM3 544 (CC BY 3.0 IGO); simplified ADM2 1.69 MB, ADM3 3.99 MB; CORS `*` | 200 | Build date 2 Nov 2026; years 2015/2020 | CC0 / CC BY 3.0 IGO | No parent P-codes; ADM3 count differs from COD-AB 507 |
| **BMD USF Instant Alert** | `https://usf.bmd.gov.bd/api/common/instantalert/weatheralert/{param}/{date}` | **Deferred — not in MVP** | Current date returned empty; previous day returned 64 district rainfall rows (all “No Alert”); CORS `*` | 200 | `forecast_date`, `step_start`, `step_end` (24–28 Dec for tested date) | **No documentation, rate limits, licence or attribution terms found** | Undocumented third-party endpoint; no permission; cannot depend on it yet |
| **FFWC / BWDB** | `https://api.ffwc.gov.bd/`; `/data_load/messages/`; `https://ffwc.gov.bd/app`; static PDF `.../ffc5.pdf`; `http://old.ffwc.gov.bd/` | **Not integrated — official link-out only** | Root 200 empty `{}`; app API **403**; app shell 200; PDF 200; legacy site 200 over HTTP only | 200 / **403** / 200 | N/A; static PDFs | No open API licence/terms found | No structured river data usable without private internal header; internal key not used; HTTPS missing on legacy site |
| **DDM AWARE** | `https://aware.ddm.gov.bd/home`, `/hazard/list`, `/incidents/list` | **Link-out only** | Pages 200, incident page has filters + “Download CSV”; AWARE uses BMD USF endpoints; no CORS | 200 | Page content dated 25 Dec 2026 | No documented API/reuse licence found | No automated ingestion; potential future partner |
| **DoE Bangladesh** | `https://doe.gov.bd/` | **Link-out only** | Node fetch failed TLS chain verification; `curl.exe` using Windows trust store returned 200 (269,250 bytes, ~1.0 s) | 200 via curl / ERR in probe | Daily AQI reports referenced; no API | Government content; no API terms | No verified machine-readable AQI API |
| **aqi.bd** | `https://aqi.bd/` + `assets/js/dashboard.js` | **Reference only** | 200; city centres Dhaka, Gazipur, Khulna; low-cost AirGradient sensors via Smart Air Bangladesh; no CORS | 200 | Live sensor dashboard | No documented API/reuse licence | Limited coverage, low-cost sensors (not regulatory-grade) |
| **IQAir / Google Flood Hub** | Public pages | Not integrated | IQAir returned 429 to link check; Flood Hub is single-hazard flood information | — | — | Commercial / no ingestion API evaluated | Adjacent products only |

**Most important sourcing conclusion:** four trustworthy, legally usable data paths are enough for a strong MVP (Open-Meteo weather, Open-Meteo/CAMS modeled air, USGS earthquakes, BMD CAP official alerts) plus COD-AB geography. The missing all-important river feed is handled honestly as an official FFWC source page, not filled with fabricated readings.

---

## D. Testing Report

### D.1 Tests actually executed in this phase

| Test | Result | Evidence / actual output |
|---|---|---|
| Live API / source probe | **Pass for core** — 27 probes: 25 passed, 2 failed, **0 core failures** | `node scripts/probe-sources.mjs` at 2026-12-25 12:40:36 +06:00; output stored in `docs/research/evidence/api-probe-latest.json`; failures: FFWC protected endpoint 403 (expected/known) and DoE Node TLS chain (curl 200) |
| Probe script syntax | **Pass** | `node --check scripts/probe-sources.mjs` → exit 0 |
| Docs checker syntax | **Pass** | `node --check scripts/check-docs.mjs` → exit 0 |
| Docs link/fence/placeholder/secret check | **Pass after this report is added** | `node scripts/check-docs.mjs` → checked 20 Markdown files, local links, 96 external link occurrences, evidence JSON; final run result recorded in the last commit log/summary |
| Documentation external link spot-check | **Pass with 1 link-check rate limit** | 33 unique external URLs across README + docs checked via curl with redirects: 32 returned 200/202, IQAir returned 429 (anti-bot rate limit, link valid per search index). |
| Primary-source citations | **Verified** | OCHA 2026 profile, OCHA 2024 SitRep, AMTOB/BTRC Oct 2026, DataReportal 2026, SOGA 2025, provider docs/pages opened; URLs and figures recorded in research docs |
| Keenable MCP connectivity | **Pass** | Added globally; `opencode mcp list` → `✓ keenable connected`; protocol `initialize` 200, `tools/list` returned 3 tools, billing/search tool calls succeeded (real search results returned) |

### D.2 Application tests — not yet run because no app exists

| Test | Result | Evidence |
|---|---|---|
| Production build (`npm run build`) | **Not run — no application** | Build week Day 1+; no `package.json` yet |
| TypeScript (`tsc --noEmit` / typecheck) | **Not run — no application** | Planned Day 1+ |
| Lint / format check | **Not run — no application** | Planned Day 1+ |
| Unit tests (Vitest) | **Not run — no application** | Matrices ready in [test-plan.md](delivery/test-plan.md) |
| API live tests through app adapters | **Not run — no adapters yet** | Raw provider live checks passed as above; end-to-end app wiring planned Day 2 |
| Proxy `/api/bmd-cap` tests | **Not run — not implemented** | Contract test cases C-01…C-12 ready |
| Browser E2E (Playwright) | **Not run — no UI** | 27 scenarios E2E-01…E2E-27 planned |
| Mobile/tablet/desktop visual testing | **Not run — no UI** | 360/390/768/1366/1920 checks planned Day 3–6 |
| Accessibility (axe, keyboard) | **Not run — no UI** | Planned Day 3 onward |
| Performance (Lighthouse) | **Not run — no UI** | Budgets defined in architecture |
| Security review of app | **Pre-build only** | No app bundle to audit yet; no secrets in repo; `.env*` ignored; probe used no private headers; CI-style client secret grep and proxy abuse tests planned Day 6 |

No green checkmark is claimed for any test that has not actually run.

### D.3 Live probe result detail (latest run)

- 27 probes: 25 HTTP 2xx/ok, 2 failures, core failures = 0.
- Core passing probes: Open-Meteo forecast, Open-Meteo air quality, Open-Meteo geocoding, USGS weekly feed, USGS FDSN regional query, BMD CAP RSS, OCHA COD-AB package, OCHA COD-AB XLSX.
- Non-core failures: `ffwc-api-messages` 403 (protected; expected), `doe-home` Node TLS leaf-chain failure (environment trust-store issue; curl 200).
- No HTTP 4xx/5xx appeared for core sources; no rate-limit response (429) was triggered.
- Live observations on 25 Dec 2026: BMD CAP 5 items all expired (0 active); USGS weekly feed 348 events incl. M4.8 Netrakona (24 Dec); modeled Dhaka US AQI 180; Open-Meteo weather 24.2 °C at 12:30 local.

---

## E. Known Issues

1. **The product is not built yet.** By competition date rule, no app features, UI, proxy, tests, deployment or demo video exist. This is the largest gap and is resolved only by executing the 1–7 January plan.
2. **FFWC/BWDB river data is unavailable.** Structured API returns 403 without a private internal header; no open API verified. The planned Flood page is link-out/explanation only. No river levels, danger-level comparisons or flood-stage categories can be shown in the MVP.
3. **BMD CAP constraints:** no CORS (proxy mandatory), latest 5 feed items only, no documented rate limit or formal API terms, English-only content, polygons can be large (626 in one sample), all 5 probe items were expired (0 active); active-event rendering could not be tested live.
4. **Air quality is modeled, not observed.** CAMS global grid ~45 km; no station data; DoE publishes reports but no API was verified; aqi.bd has no reuse licence and only limited low-cost sensors.
5. **USGS coverage is incomplete for local events.** M2.5+ threshold and sparse regional catalogue (1 regional event in 90 days); absence of an event must not be presented as “no earthquake”.
6. **BMD USF endpoint is undocumented.** It works today but has no terms; excluded from MVP pending permission.
7. **DoE site fails Node's default TLS trust store** though curl with Windows trust store returns 200. Link-out only; no ingestion.
8. **Geography data gaps:** COD-AB capitals table lacks centroid rows for 1 division and 8 districts; must be computed from polygons. Admin-3 includes 12 city corporations plus 495 upazilas; Bangla names for 507 admin-3 units are not yet curated (only divisions/districts planned for reviewed Bangla names).
9. **No hosting authorisation yet.** Vercel/Cloudflare account login is an owner action; without it no public URL or live `/api/bmd-cap` can exist. Repo is currently **private**; must be made public before submission if required.
10. **No demo video** and no submission form access; both depend on owner/platform actions on Day 7.
11. **Telegram poll and community voting** are genuine participation actions; not done and cannot be simulated.
12. **Latest evidence JSON is refreshed each probe**, so numeric weather/air readings and event counts in the JSON may differ slightly from the 11:26 snapshot described in `api-test-results.md`; source statuses and counts matched across runs.
13. **Keenable MCP** is configured globally in OpenCode and useful for fresh web search/page extraction, but it is not part of the product and must not be added as a runtime dependency or exposed in client code. Its API key is stored in `~/.config/opencode/secrets/keenable-api-key`, outside the repo; if that file is removed the MCP disconnects.

---

## F. Competition Scoring Assessment

> These are evidence-based **estimates**, not promises and not votes. Telegram poll and community voting depend on real people and the owner; no points are claimed there. The "achievable" column estimates what the planned build could earn if executed and verified, assuming no Telegram/voting points unless the owner genuinely earns them.

| Criterion | Max | Current defensible estimate (25 Dec) | Evidence today | Target after build week (estimate) | Remaining weaknesses / actions |
|---|---:|---:|---|---:|---|
| Repository / Live Link | 20 | **2** | Repo exists with meaningful commits, README/docs/evidence pushed, but currently private and **no live app** | 16–18 | Deploy working public app with `/api/bmd-cap`; make repo public; add live URL, screenshots, releases; verify both logged out |
| Demo Video | 5 | **0** | No app, no video | 4–5 | Record ≤60 s real demo with script; upload public link; verify playback; show provenance + honest FFWC + map |
| Real-world usefulness | 10 | **2** | Strong cited problem research; no working tool for a user yet | 8–9 | Ship live weather/AQ/quake/CAP overview + watchlist + honest fallback; user-test with 3–5 people in build week; fix top friction |
| Technical depth | 20 | **4** | Rigorous API audit, CAP proxy design, typed contracts, timeline rules, freshness/offline model; no implementation | 15–17 | Execute proxy + tests + timeline + PWA offline; show test evidence; add live fault-injection results; keep data contracts honest |
| Originality | 15 | **5** | Distinct provenance-first, district-centric, Bangla-first concept; competitor gap analysis; FFWC gap handled transparently | 11–13 | Make differentiation visible in UI (source footer, kind badges, alert legend, no-active-CAP state, model signals); demo it clearly; avoid looking like generic dashboard |
| Presentation and UI | 10 | **1** | Detailed "Delta Ledger" design system with verified contrast, wireframes, Bangla copy deck; no UI built | 8–9 | Implement design faithfully; capture responsive screenshots; polish spacing/typography; test dark mode; no template/AI-slop patterns |
| Telegram poll participation | 5 | **0** | Not performed; owner/community action | 0–5 (not controllable) | Owner genuinely participates when organisers open poll; follow rules |
| Monetization potential | 10 | **3** | Researched proposal with segments, ladder, cost/licence constraints and 90-day validation; no customer evidence | 7–8 | Mention realistic model in README/demo briefly; gather 2–3 interview/LOI signals after submission; do not add fake pricing/paywall |
| Community voting top three | 5 | **0** | No public release or community campaign yet | 0–5 (not controllable) | After public launch, share demo genuinely in communities; no vote-buying/simulation |
| **Total** | **100** | **17** | Pre-build only | **69–79 on controllable 90** (+ genuine owner/vote items) | Focus on live product, tests, UI polish, demo clarity |

**Honest reading:** the project currently earns nothing near its potential because the app, live link and video do not exist yet. The research and architecture reduce build-week risk; the score moves only when working software and evidence are shipped.

---

## G. Deployment Status

- **Public application URL:** none yet — not deployed.
- **Repository URL:** https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (private; owner `Aliahasan399`).
- **Branch:** `main`; latest pushed code/architecture commit before this report: `7dedc32`; this report and delivery docs are added in the final commit that follows.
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
- **Important behaviours to demonstrate:** source footer/kind/freshness on every card; location change updating everything; “no active CAP” honest state (or real active alert if present); no fabricated FFWC readings; differentiate official vs model signal.
- **Recording instructions (summary):** 1920×1080, clean profile, `Asia/Dhaka`, `bn-BD`, light theme, separate clips per shot, total ≤ 60.0 s, real app only, export H.264/AAC MP4, upload to organiser-accepted platform, verify logged-out playback, add real link to README/report. No video URL exists yet.
- If the owner wants an AI-generated branding bumper via Kaggle, keep it ≤ 2 s and never depict fake UI/data; real screen capture is mandatory.

---

## I. Final Submission Data

| Field | Value | Status |
|---|---|---|
| **Project Name** | Bangladesh Watcher | Ready |
| **Selected Problem** | Problem 01 — Bangladesh Watcher | Ready |
| **Competition** | BanglayAI BUILD EVENT #1 (2027) | Ready |
| **One-line Solution** | A Bangla-first platform that brings verified Bangladesh weather, flood, river, air quality, earthquake and emergency information into one location-aware monitoring dashboard. | Ready (matches planned MVP; note river data is official link-out, not live ingestion) |
| **Repository / Live Link** | Repository: https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (private, verify public access before submission). **Live application link: pending deployment.** | Pending owner + build week |
| **Demo Video** | **Pending** — not recorded or uploaded | Pending build week + owner upload |
| **Deadline** | 7 January 2027, 11:59 PM Asia/Dhaka | Confirmed |
| **Build window** | 1–7 January 2027 (not started on report date) | Confirmed |
| **Submission form/entry** | Owner action; not accessed in this environment | Pending |

---

## J. Next Actions for the Project Owner

1. **What was completed:** date/environment check; problem and competitor research; live API audit (27 probes) with evidence; data-source/licence register; system architecture, data flow, API contracts, design system and implementation plan; test plan, execution checklist, monetisation proposal, demo script, shot list, submission checklist; repo commits pushed; Keenable Web Search MCP configured and tested.
2. **What passed testing:** core live source probes (Open-Meteo weather/air/geocoding, USGS feeds, BMD CAP feed/XML parse, COD-AB metadata/XLSX) with 0 core failures; script syntax checks; documentation checks (rerun before final commit); external link spot-check (27 URLs, one IQAir 429); Keenable MCP connection + test search.
3. **What failed or is not done:** FFWC protected endpoint 403 (expected; no river integration), DoE Node TLS probe failure (curl 200; link-out only); **all app-level build/lint/typecheck/unit/E2E/accessibility/performance tests, deployment, demo video and submission are not done** because the app is not built yet (date rule).
4. **What requires your account/authorisation:** hosting account (Vercel recommended, or Cloudflare); making the GitHub repo public when ready; uploading the demo video to the required platform/account; any competition form login; if FFWC/BMD data access is desired, contacting those agencies; Keenable MCP is already added to your global OpenCode config using the secret file, so no further action is needed unless you change/remove that key.
5. **What you must do manually:** confirm hosting login before 1 January if possible; on 7 January post the Telegram poll participation and invite genuine community votes; submit the official entry with verified repo + live + demo links before 11:59 PM (internal target 6:00 PM); keep submission confirmation.
6. **What to do next to improve the competition score:**
   - Start the Day 1 build on **1 January 2027** (or trigger a new agent session with this repo and the plan); do not build product features before then.
   - Get the first deploy live on Day 1–2; a working public URL is worth more than any extra document.
   - Day 6: execute every test for real and paste actual numbers into the final report; fix P0/P1 bugs; capture responsive screenshots; record Lighthouse.
   - Demo must clearly show the differentiators in the first 30 seconds: provenance on every card, location switching, honest FFWC gap, model-vs-official separation, and the unified alert timeline.
   - After submission: run the 90-day validation plan, pursue FFWC/BWDB and BMD/RIMES data permission, and add a real river module only once access is legitimate.
   - Use Keenable MCP (now connected) for fresh provider/pricing/docs checks during build week instead of relying on memory.

---

*End of pre-build report. The next report must be based on the built, tested and deployed application; no planned item above should be upgraded to “done” without command output, browser evidence or a verified URL.*
