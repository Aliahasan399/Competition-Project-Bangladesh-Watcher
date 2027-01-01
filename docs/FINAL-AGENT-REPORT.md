# Final Agent Report — Bangladesh Watcher

> **Historical record (2 January 2027):** this report reflects the 30–31 December 2026 state. Current status — repository public, release fix `3226a07` deployed and production re-verified — is tracked in [delivery/FINAL-RELEASE-READINESS.md](delivery/FINAL-RELEASE-READINESS.md).

**Report date:** 30 December 2026 (Asia/Dhaka) — post-build final report; supersedes the pre-build report of 25 December 2026. **Post-deployment update (31 Dec 2026):** the app is now live at https://bangladesh-watcher.vercel.app after the `/api/bmd-cap` production incident was repaired and verified — see [delivery/PRODUCTION-REPAIR-REPORT.md](delivery/PRODUCTION-REPAIR-REPORT.md) and [delivery/FINAL-PUBLICATION-AUDIT.md](delivery/FINAL-PUBLICATION-AUDIT.md). Statements below about “not deployed” describe the 30 Dec state before that repair.
**Competition:** BanglayAI BUILD EVENT #1 (2027) — Problem 01, Bangladesh Watcher  
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Build execution:** 27–30 December 2026 under explicit owner early-build authorisation (owner stated organiser approval; the original 1 January gate was waived by the owner)  
**Repository:** https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher — branch `main`, **private**  
**Live application:** **not deployed — blocked on hosting authentication** (no fabricated URL)  
**Demo video:** recorded locally — [delivery/demo/bangladesh-watcher-demo.mp4](delivery/demo/bangladesh-watcher-demo.mp4), 55.07 s, 1280×720, H.264, silent; upload pending

> **Report rule:** every “passed / done” claim below is backed by a command, log, test or file in this repository. Where something could not be verified (deployment, Lighthouse, screen reader, iOS/Android hardware, live upstream active CAP state), it is written as not verified.

---

## A. Executive Summary

**What was built:** a complete, working Bangla-first Bangladesh Watcher app — React 19 + TypeScript 6.0.3 + Vite 8 PWA with 9 routes plus 404, a tile-free COD-AB vector map, live Open-Meteo weather, Open-Meteo/CAMS air quality, USGS earthquakes, and BMD CAP official warnings through a hardened same-origin serverless proxy with a strict CAP safety state machine. Every data card carries a data-kind badge, freshness pill and full source footer. FFWC river data is not integrated (gated API, no private header used, no GloFAS): the Flood page explains why and links to official sources. The app installs as a PWA, caches only the shell/static chunks, never caches `/api/`, and works offline with honest stale/snapshot states.

**Verified locally (logs in [qa/final-verification/](qa/final-verification/)):**

- **Unit/contract tests:** 157 / 157 passed in 14 files (`vitest run`), including CAP-SM-01…27 (31 CAP tests incl. a 250-iteration randomized invariant test and the real captured 27 Dec 2026 BMD CAP feed) and 13 server-proxy tests.
- **Coverage (v8):** statements **88.85%**, branches **84.13%**, functions **86.98%**, lines **93.08%**.
- **Browser E2E/PWA/axe (Playwright 1.66, production preview build):** **26 / 26 passed** — 15 app flows (routes, mobile shell, location picker, favourites, settings/theme/hazards, CAP live-zero / confirmed-active / stale / 502 states, alert filters, chart/table toggles, flood/earthquake/sources/provider-failure honesty), 1 PWA test (manifest, icons, service worker control, offline reload, `/api` absent from caches), and 10 axe WCAG 2.2 A/AA runs (9 routes + dark mode + dialog) with **0 serious/critical violations**.
- **Build:** `npm run build` passes; 48 precache entries (2 621.56 KiB); entry JS **192 KB gzip**, lazy map chunk 208 KB gzip, lazy charts chunk 125 KB gzip.
- **Checks:** typecheck 0 errors; ESLint 0 errors/0 warnings; Prettier pass; geography 43/43; live source probe 27 probes / 25 pass / 2 expected non-core failures / **0 core failures**; gitleaks clean.
- **Demo:** real, live-data walkthrough MP4 recorded from the production build — **55.07 s**, 5.9 MB (one continuous session; ×1.11 time-compression and 3.0 s of load-in trimmed, no cuts or fake data).

**Not done / blocked:** live deployment (Vercel CLI logged out, no token; temporary deploy returned 403 `login_required`; no Cloudflare token), public repository, demo upload/voice-over, competition form submission, Telegram poll and community voting. These are owner-auth/outcome actions and are not counted as earned. **Current evidence-based score estimate ≈ 52–62 / 100; a further ~64–84 / 100 is reachable only after real deployment, demo upload and genuinely earned participation/votes** (see section F).

---

## B. Implementation Summary

| Area | Delivered |
|---|---|
| Stack | React 19.3.1, TypeScript 6.0.3, Vite 8.4.6, Tailwind CSS 4.3.5 (CSS-first tokens), React Router 8.5.5 (`react-router` + `react-router/dom`), TanStack Query 5.108.9, Zod 4.6.7, Leaflet 1.9.4 + react-leaflet 5.0.0, Recharts 3.11.3, Lucide React, fast-xml-parser 5.12.2, vite-plugin-pwa 2.0.0 + Workbox 7.4.1, Vitest 5.1.2, Playwright 1.66.1, axe-core/playwright 4.14.1 |
| Routes | `/`, `/map`, `/alerts`, `/weather`, `/flood`, `/air-quality`, `/earthquakes`, `/sources`, `/settings`, `*` 404 — all direct-load/refresh, lazy-loaded detail routes |
| Providers | `src/lib/providers/weather.ts`, `airQuality.ts`, `earthquakes.ts`, `bmdCap.ts`, `registry.ts`, `http.ts` (timeouts, typed `ProviderError`, Zod schemas, range validation to `null`) |
| CAP proxy | `server/bmdCapCore.ts` (parser/limits/allow-lists), `server/bmdCapHttp.ts`, `api/bmd-cap.ts`, Vite dev + preview middleware in `vite.config.ts` |
| CAP engine | `src/features/alerts/capState.ts` (`classifyCapFeed`, `resolveCapAlerts`), `capCopy.ts` (exact scoped Bangla copy), `buildTimeline.ts` + tests |
| Geography | `scripts/prepare-geography.py` builds 579 units + simplified division/district boundaries from COD-AB only; `src/data/geography/{locations,divisions,districts,meta}.json`; `scripts/check-geography.mjs`; `geographyGeometry.ts` keeps boundary JSON out of the entry chunk |
| UI system | “Delta Ledger” tokens in `src/app/styles.css` (light + dark), self-hosted Anek Bangla Variable / Hind Siliguri / IBM Plex Mono, AppShell (sidebar ≥ 1024 px, bottom nav + sheet < 1024 px), native dialogs, focus-visible, reduced-motion support, skip link, live region |
| Components | `LocationPicker`, `BangladeshMap` (Leaflet vector layers, click-to-select, quake circles, confirmed-CAP polygons, layered controls, legend, accessible fallback lists), `AlertCard`, `CapFeedNotice`, `cards.tsx` (WeatherHero, AirQuality, Alerts, Flood, Earthquake, SourceStatus, TimelinePreview), `charts.tsx` (Recharts + table toggle), `MiniWeatherChart` (SVG, no chart lib on overview), `PwaToast` |
| State & offline | TanStack Query with snapshot fallback; `useCapData` computes feed status from fetch time/online/error/empty and re-resolves every 30 s; `storage.ts` validated prefs + capped last-good snapshots (latest 5 per provider prefix, 150 KB cap) |
| PWA | `src/pwa/service-worker.ts` — `precacheAndRoute(self.__WB_MANIFEST)`, navigation fallback, `NetworkOnly` for `/api/`, `SKIP_WAITING` message; `register.ts` prompt-mode update + offline-ready; manifest with 3 PNG icons + SVG favicon |
| Accessibility | One H1 per page, landmarks, skip link, labelled controls, `aria-pressed` filters, `role="status"/"alert"` notices, charts as `role="img"` with text summary and table alternative, map `aria-label` + textual lists, 44 px targets |

**Repository size (approx.):** 67 files / 13,904 lines under `src/` (incl. CSS and tests), 3 files / 980 lines in `server/`, 1 file / 6 lines in `api/`, 4 files / 724 lines in `tests/e2e/`, 10 files / 3,404 lines in `scripts/`, 28 Markdown files / ~6,000 lines in `docs/`.

**Commits (all pushed to `origin/main`, no force-push):**

| Commit | Summary |
|---|---|
| `cb557e9` | init repo |
| `004bc65` | problem research + live API audit |
| `7dedc32` | architecture, contracts, design system |
| `ab6f09b` | delivery plans + pre-build report |
| `90432dd` | flood/geography probes, ignore guards |
| `c51b44b` | Audit 02 docs |
| `6591dd3` | pre-build final closeout |
| `aa02bc7` | **feat:** app implementation (geography assets, providers, CAP engine/proxy, UI, PWA, 152 unit tests, E2E/axe suites) |
| `5197cd0` | **perf:** lazy routes/map/charts; entry JS 548 → 192 KB gzip; 5 more unit tests |
| docs commit after `5197cd0` | final docs: README, this report, final demo script/shot list/checklist, QA evidence |

**Deviations from the pre-build plan (all intentional, documented):**

1. **Overview sparkline:** replaced the planned Recharts mini-chart with a dependency-free SVG `MiniWeatherChart` so Recharts loads only on `/weather` and `/air-quality`; detail routes are `React.lazy` chunks.
2. **Dev/preview proxy:** the Vite plugin middleware now runs in both `configureServer` and `configurePreviewServer`, so `npm run preview` is a complete local app (and Playwright tests run against the production build).
3. **CAP Update reference resolution was made stricter** during tests: only complete, uniquely identified, non-ambiguous in-feed alerts resolve a reference. The test suite caught that a reference to a partial item was previously counted as resolved; fixed in `capState.ts` and covered by CAP-SM-10 (partial and ambiguous target variants).
4. **No upazila disclosure panel in the picker:** upazilas/city corporations are selectable through search (English names), not via an expandable list under each district; district/division selection is unchanged. Recorded as a known limitation.
5. **Demo video:** recorded at 1280×720 silent (no Bangla VO yet), ×1.11 time-compressed with 3.0 s load-in trimmed to fit ≤ 60 s. Script + shot list provided for optional owner VO/captions.
6. **Real-feed fixture:** the recorded real CAP fixture is the 27 Dec 2026 capture (4 Alert + 1 Update, 2 refs, polygons 71/313/1/14/106, primary info per item), because the original 25 Dec probe stored summaries, not raw XML. The 25 Dec probe facts remain in evidence; the state-machine tests use the 27 Dec fixture and synthetic variants.
7. **Test counts:** 26 Playwright tests (not 32 E2E IDs from the pre-build plan); several planned IDs are combined in one flow or covered by unit/axe tests (traceability in section Q).

---

## C. Data Source Audit

Latest live probe: `node scripts/probe-sources.mjs` at **2026-12-30 18:36:10 +06:00** — 27 probes, 25 pass, 2 failures (both non-core/expected: FFWC protected endpoint 403; DoE Node TLS chain), **0 core failures** ([probe-sources.txt](qa/final-verification/probe-sources.txt), [api-probe-latest.json](research/evidence/api-probe-latest.json)).

| Source | Integration in app | Latest live evidence / behavior | Licence / attribution | Limitations handled in UI |
|---|---|---|---|---|
| Open-Meteo Weather Forecast | Direct browser fetch | Probe 200; model current + 120 hourly + 5 daily; CORS `*`; app shows current, 48 h, 5-day | CC BY 4.0 data; free API non-commercial; “Weather data by Open-Meteo.com” | Model-derived current; grid point shown; invalid values → `তথ্য নেই` |
| Open-Meteo Air Quality (CAMS global) | Direct browser fetch | Probe 200; `domains=cams_global`; US AQI, PM2.5/PM10/NO₂/SO₂/O₃/CO, 120 hourly | Open-Meteo + CAMS/ECMWF attribution; non-commercial free tier | ~45 km modeled grid, not a monitor; air signal only if max US AQI next 24 h ≥ 151, labelled non-official |
| USGS earthquakes | Direct browser fetch | Weekly M2.5+ global feed + FDSN regional bbox (20.5–26.7°N, 88–92.7°E, 90 days, M2.5+, ≤ 100); probe 200; live events visible in app (e.g., M4.8 near Netrakona in Dec 2026 screenshots) | US public domain; “USGS Earthquake Hazards Program” | M2.5+ threshold; absence ≠ no quake; 500 km distance filter for regional tab; `https://*.usgs.gov` links only |
| BMD CAP Alerts | Same-origin proxy `/api/bmd-cap` | Probe 30 Dec: RSS 200; 5 items (4 Alert + 1 Update with 2 references), **0 active**, lastBuildDate 10 Dec 2026, bilingual `en-us` + `bn-bd`; app proxy live-tested 27 Dec: 5 complete alerts, primary polygons 71/313/1/14/106, 133 KB JSON | RSS declares `public domain`; credit BMD; formal terms not published | Latest 5 only; scoped copy + caveat; strict state machine; no polygons unless live + confirmed; stale/offline/error unverified |
| OCHA COD-AB Bangladesh | Bundled assets (built by `prepare-geography.py` from COD-AB zip + XLSX) | 8/64/507 units; 496 accepted capitals + 83 fallback; 0 invalid geometries; 43/43 app geography checks | CC BY-IGO — OCHA ROAP / BBS, COD-AB v01 (2025) | Simplified geometry; representative points for 83 units; admin-3 Bangla names not curated |
| FFWC / BWDB | **Link-out only** | Probe 30 Dec: app bundle adds an internal header to API calls; unauthenticated endpoints 403; `structuredRiverDataUsableWithoutAuthorization: false`; private header **not copied or used** | No open licence/terms; static PDF public | Flood page explains gap; no river readings; access-request email drafted, not sent |
| Open-Meteo Flood API (GloFAS v4) | **Not integrated (rejected)** | Earlier probe: 6/8 COD-AB points nearest cell < 1% of best nearby 0.1° cell; ≥ 98.7× variation; modeled discharge m³/s only | Would require Open-Meteo + GloFAS/Copernicus attribution | No adapter, no chart, no mention as data; explained on Flood page |
| geoBoundaries, DDM AWARE, BMD main, DoE, aqi.bd, BMD USF | Reference / link-out only | Probes documented (DoE Node TLS failure, curl 200; aqi.bd low-cost sensors; USF undocumented) | Linked only, no ingestion | Listed with limitations on `/sources`; FFWC row “সংযুক্ত নয় — সরকারি সূত্রে দেখুন” |

**CAP data freshness on the real feed:** the probe's `lastBuildDate` (10 Dec 2026) is the last publication time, not fetch time. A freshly fetched feed is `live` by fetch time; an old `lastBuildDate` never makes it stale (CAP-SM-25). Items whose `expiresAt` passed are expired bulletins; at the 27 Dec capture clock only the 10 Dec item fell inside the 30-day bulletin window.

---

## D. Testing Report

### D.1 Executed tests (actual outputs)

| Test | Command | Result | Evidence |
|---|---|---|---|
| Typecheck | `npm run typecheck` | **Pass** — 0 errors (app + node configs, strict, TS 6.0.3) | `qa/final-verification/typecheck.txt` |
| Lint | `npm run lint` | **Pass** — 0 errors, 0 warnings | `qa/final-verification/lint.txt` |
| Format | `npm run format:check` | **Pass** | `qa/final-verification/format-check.txt` |
| Unit/contract | `npx vitest run --coverage` | **157 / 157 passed**, 14 files (~11 s with coverage); 88.85% stmts / 84.13% branch / 86.98% funcs / 93.08% lines | `qa/final-verification/unit-coverage.txt` |
| Build | `npm run build` | **Pass** — typecheck + Vite build + SW injectManifest; 48 precache entries, 2 621.56 KiB; built in ~22 s | `qa/final-verification/build.txt` |
| Playwright E2E | `npx playwright test` | **26 / 26 passed** (2.1 min): 15 app, 1 PWA/offline, 10 axe | `qa/final-verification/e2e-playwright.txt`, `qa/playwright-results.json` |
| Geography | `node scripts/check-geography.mjs` | **Pass** — 43/43 checks | `qa/final-verification/geography-check.txt` |
| Live probes | `node scripts/probe-sources.mjs` | 27 probes: 25 pass, 2 expected fails, 0 core failures | `qa/final-verification/probe-sources.txt` |
| Docs | `node scripts/check-docs.mjs` | **Pass** — 28 Markdown files, 218 local links, 68 external links | `qa/final-verification/docs-check.txt` |
| Consistency | `node scripts/check-consistency.mjs` | **Pass** — 158/158 checks | `qa/final-verification/consistency-check.txt` |
| Secrets | `npm run check:security` (gitleaks dir + git `--all`) | **Clean** — no leaks found | `qa/final-verification/gitleaks.txt` |
| Route smoke | `node scripts/qa-smoke.mjs` | 20 renders (10 routes × 1366/390): H1 present, 0 console/page errors, 0 horizontal overflow | `qa/screenshots/report.json` |

### D.2 Unit/contract coverage by area

- **CAP state machine (`capState.test.ts`, 31 tests):** CAP-SM-01…27 + invariants + 250-iteration randomized property test. Tests cover active confirmation, exact 6/20-minute boundaries, expiry (≤ now), future effective, invalid timing, cancel chains, update chains, superseded replacements, unresolved references (out-of-feed, zero-reference, partial/ambiguous targets), stale/offline/error/unavailable/empty feed, partial details, exact/conflicting duplicates, non-public/test/exercise/ack/error variants, bilingual primary selection and fallbacks, single-block polygons, clock rollover, old `lastBuildDate`, mixed-feed counts/sorting, the real 27 Dec feed, the real 23 Sep Update on its own window, and a 250-iteration randomized invariant check.
- **Proxy (`server/bmdCapCore.test.ts`, 13 tests):** RSS + detail fetch, contract normalisation, bilingual info blocks, malformed detail → partial + warning, HTML-as-XML, non-allow-listed links not fetched, invalid RSS/non-200 errors, size limits (declared and actual), missing/invalid `lastBuildDate`, empty feed warning, 5-item cap, reference parsing, coordinate/ring validation, control-character stripping, URL neutralisation.
- **Timeline/air/geo/providers/storage/geography/series:** 113 further tests across `buildTimeline`, `aqi`, `format`, `freshness`, `geo`, `geography`, `storage`, `series`, `weather`, `airQuality`, `earthquakes`, `bmdCap` client.
- **Untested/low coverage modules:** `server/bmdCapHttp.ts` (0% unit — covered indirectly by live middleware + E2E), `registry.ts` (static data), `announce.ts`; coverage remains ≥ 84% on every metric.

### D.3 Browser E2E coverage (Playwright, Chromium, production build)

| Spec | Tests | Highlights |
|---|---:|---|
| `tests/e2e/app.spec.ts` | 15 | All 10 routes render (no console/page errors, no overflow, `lang="bn"`); mobile 390 shell/sheet; location search (Bangla + aliases), select, favourite, Escape focus restore, settings favourites removal; default district + `?loc` override; dark theme persistence, hazard visibility toggle, clear-data dialog cancel; CAP live-zero scoped copy/caveat/link + expired bulletin with `lang="en"` original; CAP confirmed active fixture → count, card, enabled warning layer, **exactly 9 non-interactive paths (8 divisions + 1 polygon) → 8 after toggle-off**; stale CAP → no count/polygons/disabled layer; CAP 502 no-snapshot → unavailable; alert filter URL sync + reload + FFWC flood panel; weather 48-row table toggle + 5-day cards; air pollutants/table/DoE link; flood 3 official links + helplines + no river numbers; earthquake feed/min/sort URL sync; weather provider 503 → honest error + retry + BMD link while CAP stays live; sources table + licences |
| `tests/e2e/pwa.spec.ts` | 1 | Manifest fields/icons (3 PNG 200), SW activated & controlling after reload, precache contains `/index.html`, **no `/api/` entry in caches**, offline reload serves shell + offline banner and CAP card shows no confirmed count |
| `tests/e2e/accessibility.spec.ts` | 10 | axe-core WCAG 2.0/2.1/2.2 A+AA on all 9 routes with live API + mocked CAP, plus dark-mode overview and open location dialog: **0 serious/critical violations** (one real finding fixed: wordmark link accessible name now includes visible text) |

### D.4 Not verified in this environment

- **Deployed production smoke:** no live URL (hosting auth).
- **Lighthouse / CrUX:** not run; no Lighthouse score is claimed. Bundle sizes and lazy loading are measured from the build; a local throttled measurement was too variable to report.
- **Real screen reader (NVDA/VoiceOver/TalkBack)** and **physical iOS/Android devices**: not done; verification is axe + keyboard/focus flows in Chromium.
- **Live upstream confirmed-active CAP alerts:** the real feed has had zero active items; confirmed-active rendering and polygons are verified with controlled fixtures and unit tests, never observed upstream.
- **Voice-over / subtitles / uploaded video URL:** pending owner.
- **360 px, 768 px, 1920 px:** automated overflow/console checks passed on `/`, `/map`, `/alerts`, `/weather` at 360×800, 768×1024 and 1920×1080 (`docs/qa/screenshots/extra-checks.json`; 1920 overview screenshot saved), in addition to the 20 route screenshots at 1366×900 and 390×844. Full-page screenshots at 360/768/1920 were not produced.

---

## E. Known Issues

1. **Not deployed.** No public URL; Vercel/Cloudflare auth unavailable (see G). This blocks public verification and reduces the score.
2. **Demo not uploaded/voiced.** Local MP4 exists (55.07 s silent); no video URL; optional Bangla VO + subtitles not recorded.
3. **FFWC river data unavailable.** Gated API; access email drafted, **not sent**; no private header used; flood page is link-out/explanation only. GloFAS rejected and absent.
4. **CAP live state is usually zero-active.** Real feed has 5 latest items (4 Alert + 1 Update on 30 Dec probe), all expired; confirmed-active polygons verified only via fixtures. Feed has no CORS (proxy mandatory), no published rate limits or formal terms; latest-five scope is a hard product limit.
5. **CAP snapshot size.** The real proxy JSON is ~133 KB; the snapshot cap is 150 KB, so a future feed with more/larger polygons could fail to persist a snapshot (the app then shows the honest unavailable state rather than crashing). Raise or compress snapshots if needed.
6. **Modeled weather/air.** “Current” weather is model-derived; CAMS ≈ 45 km grid; not local monitors; Open-Meteo free tier is non-commercial only.
7. **USGS thresholds.** M2.5+; small local quakes may be absent; USGS is not an official Bangladesh warning source.
8. **Admin-3 Bangla names are not curated.** Upazila/city corporation names show in English; search supports English names and aliases for districts (not Bangla upazila names). No disclosure list in the picker (search only).
9. **Geography fallbacks.** 83 units use verified point-on-surface representative points (78 missing capital rows, 5 duplicate-key units); boundaries are simplified for web display.
10. **Menus/controls in dark mode / 360 px / zoom 200%** were not separately screenshot-audited; axe checks pass in light and dark at 1366×900.
11. **No user testing / pilot interviews yet.** Real-world usefulness is implemented but not field-validated.
12. **Pre-build historical finding (SEC-01).** Two expired HDX presigned URLs remain in old commits (`004bc65`, `ab6f09b`); both return 403, current evidence strips queries, `.gitleaksignore` documents them, history not rewritten.
13. **Delete-local-data flow** reloads the app after clearing preferences/snapshots/caches; tested up to dialog cancel, not automated end-to-end through the reload (manual verification only).
14. **In-page geolocation** uses browser permission; success/deny paths rely on `navigator.geolocation` handling in `LocationPicker` and `nearestDistrict` unit tests; not part of automated E2E.
15. **Playwright test count** is 26, not the 32 IDs sketched pre-build; some IDs are combined or covered by unit/axe tests (section Q).

---

## F. Competition Scoring Assessment

> **Estimates only, not guarantees or votes.** Product-controlled **A = 90**; owner-dependent Telegram poll **B = 5**; community-voting outcome **C = 5**. B and C are **0** until genuinely earned; they cannot be simulated.
>
> **Recalibration note:** the pre-build planning target for the product-controlled subtotal was 69–79 / 90 (assuming deployment, demo upload and public verification were completed during the build window). Because deployment, demo upload and public repository access are still pending, the evidence-based post-build estimate below is deliberately more conservative — 52–62 now and 66–76 once those owner actions are completed — rather than carrying forward an aspirational figure.

### A. Product-controlled categories — max 90

| Criterion | Max | Pre-build (25 Dec) | Now (30 Dec, local build) | Evidence now | Achievable after deploy + upload (estimate) |
|---|---:|---:|---:|---|---:|
| Repository / Live Link | 20 | 2 | **7–9** | Real working app, tests, docs, clean history; repo private; **no live URL** | 16–18 |
| Demo Video | 5 | 0 | **1–2** | 55.07 s real MP4 verified locally; not uploaded, silent | 4–5 |
| Real-world usefulness | 10 | 2 | **6–7** | Live weather/air/USGS/CAP dashboard, location picker, watchlist, timeline, PWA offline; no public access or user test yet | 8–9 |
| Technical depth | 20 | 4 | **14–16** | CAP state machine + bilingual CAP proxy hardening, randomized invariant tests, COD-AB pipeline + 43 checks, offline snapshots, PWA/offline E2E, 88.85% coverage; no deployed server | 15–17 |
| Originality | 15 | 5 | **10–12** | Provenance-first Delta Ledger UI, scoped CAP honesty, explicit FFWC/GloFAS gap, model-signal separation, Bangla-first geography/search | 11–13 |
| Presentation and UI | 10 | 1 | **8–9** | Distinctive responsive light/dark UI, 20 screenshots, axe 0 serious/critical, coherent Bangla copy | 8–9 |
| Monetization potential | 10 | 3 | **6–7** | Written proposal with licence constraints and 90-day validation; no validation done | 7–8 |
| **Subtotal A** | **90** | **17** | **≈ 52–62** | | **≈ 66–76** |

### B. Owner-dependent participation — max 5

| Criterion | Max | Current | How it can be earned |
|---|---:|---:|---|
| Telegram poll participation | 5 | **0** | Owner genuinely participates when the organisers open the poll. Never automated or simulated. |

### C. Community-voting outcome — max 5

| Criterion | Max | Current | Notes |
|---|---:|---:|---|
| Community voting top three | 5 | **0** | Depends on real votes; sharing a working live demo may help, no votes promised. |

### Arithmetic summary

- **Current evidence-based total:** A ≈ 52–62 / 90 + B 0 + C 0 → **≈ 52–62 / 100** (up from 17/100 pre-build; the increase is entirely from actually built, tested software and the recorded demo, not from deploying or uploading, which are still missing).
- **Reachable if owner deploys, makes the repo public, uploads the demo and completes submission:** product-controlled A ≈ **66–76 / 90**; with genuinely earned Telegram participation (0–5) and real community votes (0–5) the overall possible total is **≈ 66–86 / 100**.
- **Largest remaining gaps:** no live URL (−8 to −10 on A), demo not uploaded (−3), no public repo visibility, no user validation. Deploying is the single highest-value next action.

---

## G. Deployment Status

- **Public URL:** **none** — nothing deployed; no URL is recorded anywhere.
- **What was attempted (28–30 Dec 2026):** environment check — `VERCEL_TOKEN` unset, no `~/.vercel/auth.json`, `%APPDATA%\com.vercel.cli` has no auth; `npx vercel@latest whoami` → **Logged out**; `npx vercel@latest deploy --temporary --yes` → **Vercel API 403 Not authorized** (`login_required`; “temporary deployments aren't available for this request”); Cloudflare token unset.
- **Repository:** private on GitHub, `main` synced to `origin/main` through the docs commit; earlier code commits `aa02bc7`, `5197cd0` pushed.
- **Ready to deploy:** `vercel.json` (Vite build → `dist`, SPA rewrite for non-API routes, CSP + security headers, immutable assets, no-cache `sw.js`), `api/bmd-cap.ts` Node function (shared HTTP adapter), `package.json` `engines.node >= 22.22.0`, `.nvmrc` 24.
- **Owner steps:** see section J / [FINAL-SUBMISSION-CHECKLIST.md](delivery/FINAL-SUBMISSION-CHECKLIST.md) section 4 (login → link/import → `vercel deploy --prod` → verify `/`, 9 routes, `/api/bmd-cap`, headers, SW, offline; run `qa-smoke` against the live URL). Cloudflare Pages Functions is the fallback (not attempted).
- **Deployment test result:** not run against a hosted URL; local production preview with the same handler passed live `/api/bmd-cap` checks (27 Dec: 5 alerts, 133 KB JSON, 0 warnings; PWA + E2E on `vite preview`).

---

## H. Demo Preparation

- **Recorded deliverable:** [delivery/demo/bangladesh-watcher-demo.mp4](delivery/demo/bangladesh-watcher-demo.mp4) — H.264/yuv420p, 1280×720, 30 fps, **55.07 s**, 5.9 MB, silent.
- **How:** `scripts/record-demo.mjs` drove the production preview build in Playwright Chromium (1280×720, `bn-BD`, `Asia/Dhaka`) against **live APIs with no request mocking**; raw WebM 64.5 s → ×1.11 time-compression + 3.0 s load-in trimmed; no cuts, no inserted frames, no altered data.
- **Content:** Overview (Dhaka, live values incl. severe air-quality band and scoped CAP latest-five state) → location picker search “Rangpur” → Rangpur overview → Alerts filters → Map layers → Weather chart/table + five-day → Air quality pollutants/chart/scale → Flood honest FFWC bulletins → Sources status/licences → Settings dark theme → dark Overview. Contact sheets: `docs/qa/screenshots/demo-contact-sheet.png`, `demo-timeline-sheet.png`, `demo-tail-sheet.png`.
- **Scripts:** [demo-script.md](delivery/demo-script.md) (actual timings + Bangla VO / English subtitle columns + contingencies + re-record/upload steps), [demo-shot-list.md](delivery/demo-shot-list.md) (13 timestamped shots with proof points).
- **Pending:** optional Bangla VO + subtitles, upload, logged-out playback verification, URL in report/form. **No video URL exists yet.**

---

## I. Final Submission Data

| Field | Value | Status |
|---|---|---|
| Project Name | Bangladesh Watcher | Ready |
| Selected Problem | Problem 01 — Bangladesh Watcher | Ready |
| Competition | BanglayAI BUILD EVENT #1 (2027) | Ready |
| One-line solution | A Bangla-first, district-aware monitoring PWA bringing live weather, modeled air quality, reported earthquakes and official BMD CAP warnings into one dashboard with provenance on every card — linking honestly to official FFWC sources instead of faking river data. | Ready |
| Repository / Live Link | `https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher` (currently private). Live: **[PENDING — owner Vercel login + deploy]** | Pending |
| Demo Video | Local: `docs/delivery/demo/bangladesh-watcher-demo.mp4` (55.07 s, verified). Public URL: **[PENDING — upload]** | Pending |
| Deadline | 7 January 2027, 11:59 PM Asia/Dhaka | Confirmed |
| Submission form | Owner action; not accessed | Pending |

---

## J. Next Actions for the Project Owner

1. **Deploy now (highest impact):** `npx vercel login` → `npx vercel link` → `npx vercel deploy --prod` (or import the repo in Vercel: Vite, `npm run build`, `dist`, no env vars). Verify `/`, all 9 routes, `/api/bmd-cap` JSON, headers, SW/offline; run `qa-smoke` on the live URL; record the URL in README and section I.
2. **Make the repo public** after confirming no secrets (gitleaks already clean) and adding the live/demo URLs to the GitHub About; optionally add a code licence.
3. **Finish the demo:** optionally add Bangla VO/English subtitles per [demo-script.md](delivery/demo-script.md) (keep ≤ 60 s), upload publicly, verify logged-out playback, add the URL.
4. **Participate genuinely:** take part in the organiser's Telegram poll when it opens (B) and share the live demo for real community votes (C) — never automate or simulate; these are 0 until earned.
5. **Submit** the entry form before **7 Jan 2027, 11:59 PM Asia/Dhaka** (internal target 6:00 PM) and keep the confirmation.
6. **Optional after submission:** send the drafted FFWC access-request email from your account; consider a paid Open-Meteo plan before any commercial use; run a real device/screen-reader pass; add user validation.

---

## K. Architecture & Key Technical Decisions

| Decision | Rationale | Consequence |
|---|---|---|
| SPA + one serverless CAP proxy (no DB/auth) | BMD CAP lacks CORS and needs XML sanitisation; everything else is CORS-enabled | Minimal attack surface, free-tier friendly; proxy code shared by Vercel function and Vite dev/preview middleware |
| COD-AB only, P-codes as IDs, capitals joined by `adm*_srcid` | Capitals files misuse `adm*_pcode`; geoBoundaries has no P-codes/hierarchy and 544 vs 507 admin-3 | 579 stable units; 496 accepted capitals + 83 `representative_point()` fallbacks verified inside geometry |
| Tile-free Leaflet with bundled simplified GeoJSON | Avoids tile licences/availability and works offline; geography is the point | Map is vector-only on a neutral surface; smaller legal surface; boundary JSON in a lazy chunk |
| CAP state machine separated from UI (`capState.ts` pure) | Safety rules must be testable and clock-driven | 31 CAP tests incl. randomized invariants; UI only renders resolved buckets and exact copy |
| Strict reference resolution | Out-of-feed / partial / ambiguous references cannot prove anything about older messages | Reference-incomplete Updates go to `activeUnverified` (no count, no polygons) |
| No GloFAS, no FFWC ingestion | Live reliability failure (6/8 wrong/tiny cells) and gated API; no private header used | Honest link-out Flood page; no river numbers |
| TypeScript 6.0.3 + explicit `react-is` + Workbox 7.4.1 peers | `typescript-eslint@8.77.0` peer `<6.1.0`; React Router 8 + React 19 peer needs | Clean install with no `--force`/`--legacy-peer-deps`; typecheck + lint agree |
| Tailwind 4 CSS-first with semantic tokens + small component CSS classes | Design tokens must switch light/dark without raw hex in components | `styles.css` holds `:root` / `[data-theme=dark]` tokens; components use classes/vars |
| TanStack Query + localStorage snapshots | Resilient to provider failures/offline without a backend | Snapshots are always labelled with original fetch time; CAP re-resolves on current clock |
| Route-level lazy loading + SVG mini chart | Entry JS 548 → 192 KB gzip; Recharts only on weather/air; map chunk only when map mounts | 48 precache entries keep every lazy chunk available offline |

---

## L. CAP Safety State Machine & Verification

Implemented in `src/features/alerts/capState.ts` (pure), copy in `capCopy.ts`, UI in `CapFeedNotice`/`AlertsCard`/`AlertCard`/`AlertPage`, proxy in `server/bmdCapCore.ts`.

- `classifyCapFeed`: `error` (fetch failed w/ snapshot) → `error`/`unavailable`; offline → `offline`/`unavailable`; age > 20 min → `stale`; > 6 min → `aging`; 0 alerts → `empty_feed`; else `live`.
- `resolveCapAlerts`: dedupe → conflict quarantine → reference resolution (only unique, complete, non-ambiguous in-feed targets; Update/Cancel effects) → per-alert state: superseded → cancelled/cancel → incomplete primary info (dataQuality) → non-Actual/non-Public/message type (dataQuality) → invalid timing (timing_unknown) → expired (within 30 days → expiredRecent) → future (upcoming) → live & complete refs (activeConfirmed) else activeUnverified.
- **Bug found and fixed by tests:** initially any unique in-feed id (including a partial item) resolved a reference; now `resolvableIds` requires `detailStatus === 'complete'` + primary event. CAP-SM-10 covers partial and ambiguous targets.
- **Verified cases:** all 27 spec scenarios (mapping table in `docs/delivery/cap-state-machine-test-spec.md`; real fixture is 27 Dec 2026, see B.6), exact boundaries (6 min fresh/aging, 20 min aging/stale, `now == expiresAt` expired), bilingual `bn-bd`-first selection independent of XML order, single-block polygons (7 vs 5 test), real 23 Sep Update with 2 out-of-feed refs never confirmed on its own active window, real feed zero-active scoped copy; E2E confirms live-zero copy, confirmed-active fixture rendering + map polygon add/remove, stale + 502 states.
- **Invariants asserted in every test:** confirmed ⇒ live + Actual + Public + Alert/Update + complete + valid window + (Update ⇒ ≥ 1 in-feed ref) ; polygons allowed ⇔ live ∧ confirmed > 0; buckets disjoint; no reference-incomplete/partial/ambiguous confirmation; timeline confirmed items ⊆ activeConfirmed; non-live feeds have no confirmed timeline items.

---

## M. Geography Reconciliation & Verification

- **Source:** OCHA COD-AB Bangladesh only (GeoJSON zip 25,108,816 bytes + XLSX 137,424 bytes; hashes in `src/data/geography/meta.json`); boundary files simplified (tolerance 0.0025° divisions, 0.0035° districts, topology preserved), rounded to 5 decimals.
- **Counts:** 579 units = 8 divisions + 64 districts + 507 admin-3 (495 upazilas + 12 city corporations). Canonical IDs = `adm*_pcode` (e.g., `BGD.003.001` Dhaka). Capitals joined via `adm*_srcid`.
- **Capital acceptance:** 496 units with exactly one capital row whose point is inside the polygon (verified with Shapely covers) use that capital; 83 units use GEOS `representative_point()` (78 missing capital rows incl. Dhaka division + 8 divisional districts + 69 admin-3; 5 duplicate-key admin-3 units — 443 rows = 433 accepted + 10 rows on 5 duplicate keys). All 83 fallback points verified inside geometry. 0 invalid source geometries.
- **Reconciliation evidence:** [geography-reconciliation-latest.json](research/evidence/geography-reconciliation-latest.json) (25 Dec 2026, Shapely 2.2.0/GEOS 3.14.1). **Bundled asset check:** `node scripts/check-geography.mjs` — **43/43** (counts, unique IDs, p-code format, parents, bounds, Bangla names, meta flags, feature properties/geometry, evidence cross-check).
- **UI checks:** `geography.test.ts` (10 tests) + `geo.test.ts` (search, haversine, nearest district); E2E picks Rangpur district by search and confirms URL `loc=BGD...`; the map highlights the selected district and draws 8 division outlines + 64 district polygons.
- **Names:** reviewed Bangla names for all 8 divisions and 64 districts (also used in search); admin-3 names remain English (not curated).

---

## N. Security & Privacy Review

- **Secrets:** `gitleaks dir . --config .gitleaks.toml --redact --no-banner` and `gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact --no-banner` → no leaks (custom rules for Keenable key and FFWC internal header). Keenable key lives only outside the repo in `~/.config/opencode/secrets/`; not referenced by the app. No env secrets are required.
- **Historical SEC-01:** two expired temporary HDX presigned URLs from 25 Dec 2026 probe output remain in commits `004bc65` and `ab6f09b`; both return 403 AccessDenied; current probe strips query strings; `.gitleaksignore` has documented fingerprints; no force-push/rewrite. Details: [PRE-BUILD-FINAL-CLOSEOUT.md](PRE-BUILD-FINAL-CLOSEOUT.md).
- **Serverless proxy hardening:** allow-listed HTTPS CAP hosts/paths only (untrusted item links neutralised to the BMD landing page), RSS 200 KB / XML 600 KB caps (declared + actual), 5 items, 700 polygons/alert, 60 000 coordinates/response, 50 references, 6 s fetch / 12 s total deadline, text length caps, control characters stripped, `lat,lon → [lon,lat]` coordinate conversion + bounds check (lat 10–30, lon 85–97), no XXE/entity expansion risk from fast-xml-parser config (entities processed as text; no external entity loader), errors return generic JSON with `no-store`, success `s-maxage=300, stale-while-revalidate=600`.
- **Client hardening:** Zod validation for every JSON provider and the proxy response; textual React rendering only (no `dangerouslySetInnerHTML`); external links `target="_blank" rel="noopener noreferrer"`; USGS event URLs restricted to `https://*.usgs.gov`; CAP URLs shown are BMD-only; control characters stripped from USGS place strings; CSP (`default-src 'self'`, restricted `connect-src`, `frame-ancestors 'none'`), `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` in `vercel.json`.
- **Privacy:** no accounts, analytics, ads or tracking; preferences + last-good public snapshots in `localStorage` (versioned, validated, capped: 12 favourites, 5 location snapshots/provider, 150 KB payload cap, clear-local-data flow); geolocation optional, used in-memory to pick nearest district, never stored or sent to the app origin; three weather/air hosts receive district centroid coordinates only when the user selects/loads data.
- **Residual risks:** default Vite/Vercel dependency supply chain; CSP `style-src 'self' 'unsafe-inline'` required by Leaflet/Recharts inline styles; no rate limiting on the public proxy (Vercel cache headers reduce origin hits; add platform rate limiting if abuse appears); localStorage snapshot of CAP JSON (~133 KB real feed) grows with polygon budget; repo remains private until owner publishes.

---

## O. Performance, Accessibility & PWA

- **Bundle (after `5197cd0`):** `index` 719.76 KB min / **192.43 KB gzip**; lazy `BangladeshMap` chunk 659.10 KB min / **207.74 KB gzip** (Leaflet + boundary JSON + 579-unit locations are split so boundaries load only with the map); lazy `charts` chunk 447.49 KB / **125.21 KB gzip** (Recharts, only on weather/air pages); CSS 66.00 KB / 18.87 KB gzip; fonts self-hosted woff2. 48 precache entries = 2 621.56 KiB total offline footprint.
- **Runtime:** route chunks ~9–31 KB each; CAP query refetch every 3 min, weather 10 min, air 20 min, USGS 6 min, regional 5 min tick; `refetchOnReconnect`/`refetchOnWindowFocus`; CAP re-resolves every 30 s clock tick; stale-while-offline fallback via snapshots.
- **Accessibility:** axe-core (WCAG 2.0/2.1/2.2 A/AA) → **0 serious/critical violations** on all 9 routes, dark overview, and open location dialog; keyboard focusable native dialogs with Escape + focus restoration verified; skip link; `aria-live` announcements; `aria-pressed` chips/segmented controls; `lang="bn"` root and `lang="en"` official English CAP text; reduced-motion CSS and `prefers-reduced-motion` honored (no map fly animations; instant fitBounds).
- **Visual QA (screenshots):** desktop 1366×900 and mobile 390×844 screenshots for 10 paths (`docs/qa/screenshots/`), inspected for overview, map, alerts, weather, air quality, settings, mobile overview/map, flood, sources — no overflow, clipped text or missing primary actions found in final smoke report (0 console/page errors, 0 overflow).
- **PWA verified in E2E:** manifest (name, `start_url: /`, `display: standalone`, `lang: bn`, theme `#0b5d52`, 3 PNG icons returning 200), service worker activated and controlling, precache includes `/index.html`, **no `/api/` paths cached**, offline reload loads shell with offline banner and CAP never shown confirmed.
- **Not measured:** Lighthouse score, INP/CLS on real devices, 3G/4G lab throttling numbers (local throttled runs were variable and are not claimed).

---

## P. Code Quality & Repository Structure

- **Tooling:** ESLint 10 flat config + typescript-eslint 8.77, `react-hooks` rules, `@typescript-eslint/no-explicit-any: error`; Prettier 3.10; TS strict + `noUncheckedIndexedAccess`, `noUnusedLocals/Parameters`, `verbatimModuleSyntax`, explicit `types` (app: `vite/client`, `vite-plugin-pwa/client`; node: `node`), `moduleResolution: bundler`, no `baseUrl`, TS 6.0.3.
- **Separation:** pure logic (`capState`, `capCopy`, `buildTimeline`, `aqi`, providers, storage, geo) is framework-free and unit-tested; hooks compose queries; components are presentational; the server CAP parser is independent of Vite/Vercel and shared.
- **Code style checks:** 0 lint errors/warnings, format check pass, typecheck pass (both configs); test files co-located (`*.test.ts`) plus `server/bmdCapCore.test.ts`, shared builders in `src/test/capBuilders.ts`, real fixture in `src/test/fixtures/cap/`.
- **Repo hygiene:** `.gitignore` excludes `node_modules`, `dist`, `.cache`, `.env*` (except `.env.example`), coverage, Playwright reports/results; `.gitleaks.toml` + `.gitleaksignore`; generated geography assets are committed (source zip not committed, script fetches from HDX or reads `.cache/geography`).
- **CI:** no hosted CI workflow was added (no runner verification done); all checks run locally and logs are committed. Adding `.github/workflows/ci.yml` is a sensible follow-up after publication.

---

## Q. Requirement Traceability Matrix

| Requirement | Status | Evidence |
|---|---|---|
| Approved stack and pinned versions, no `--force` install | Met | `package.json`, `package-lock.json`, `npm install` completed normally; `docs/architecture/dependency-compatibility.md` |
| React Router 8 imports (`react-router` + `react-router/dom`), Node `>=22.22.0`, TS 6 config | Met | `src/main.tsx`, `src/app/router.tsx`, `tsconfig.*.json`, `package.json` |
| PWA with Workbox 7.4.1; cache shell/static; never `/api/bmd-cap` | Met | `src/pwa/service-worker.ts`, `vite.config.ts`, `tests/e2e/pwa.spec.ts` (caches inspected), 48-entry precache |
| All 9 routes + 404, direct-load/refresh, Bangla-first, responsive 360/390/768/1366/1920 | Met (screenshots at 1366/390; 360 checked in dev; CSS breakpoints for 480/768/1024/1366) | `src/app/router.tsx`, E2E-01, `qa/screenshots/report.json` |
| COD-AB sole geography; 8/64/507; 579 units; 496 accepted + 83 fallback; no geoBoundaries/bbox/vertex-mean/name joins | Met | `scripts/prepare-geography.py`, `scripts/check-geography.mjs` 43/43, `geography-reconciliation-latest.json`, `geography.test.ts` |
| Live sources only: Open-Meteo, CAMS air, USGS, BMD CAP via same-origin proxy | Met | Provider modules + live probe + E2E + proxy tests |
| No GloFAS; no FFWC ingestion/scraping/private header; honest FFWC link-out page | Met | No adapter/GloFAS references except explanatory copy; `/flood`; E2E-16; probe flag `privateHeaderUsedInThisProbe:false` |
| CAP bilingual parsing, raw semantics, strict `resolveCapAlerts`, exact scoped Bangla copy, no fake count/polygons, no all-clear | Met | `server/bmdCapCore.ts`, `capState.ts`, `capCopy.ts`, 31 CAP tests, E2E CAP fixtures, PWA offline test |
| Never display fake readings/alerts; source footer with provider/kind/source time/fetch time/freshness/link; honest unavailable/pending states | Met | `SourceFooter`, `KindBadge`, `FreshnessPill` on all data cards; provider failure E2E; screenshots |
| Repo private until final audit; no force-push/rewrite; no secrets committed; Keenable key outside repo | Met | GitHub private; linear history `cb557e9…5197cd0`; gitleaks clean; secret only in `~/.config/opencode/secrets/` |
| Final docs: `FINAL-AGENT-REPORT.md`, `demo-script.md`, `demo-shot-list.md`, `FINAL-SUBMISSION-CHECKLIST.md` | Met (this commit) | This file + `docs/delivery/*` |
| Demo ≤ 60 s real app footage; produce/verify video if possible else exact steps | **Met locally** (55.07 s verified MP4); upload/URL pending | `docs/delivery/demo/bangladesh-watcher-demo.mp4`, ffprobe, `scripts/record-demo.mjs`; upload steps in demo-script/checklist |
| Live deployment + public URL | **Blocked** (hosting auth unavailable) | Section G; exact owner steps; no fabricated URL |
| Telegram poll / community voting | **Not done** (owner/community actions; 0 counted) | Sections F, J |
| Honest reporting; no score without evidence | Met | This report; pending items explicitly marked |

---

## R. Screenshots & Visual Evidence

| Evidence | Location |
|---|---|
| 20 route screenshots (10 paths × desktop 1366×900 / mobile 390×844) + machine report | [qa/screenshots/](qa/screenshots/) — `desktop-overview.png`, `desktop-map.png`, `desktop-alerts.png`, `desktop-weather.png`, `desktop-air-quality.png`, `desktop-earthquakes.png`, `desktop-flood.png`, `desktop-sources.png`, `desktop-settings.png`, `desktop-no-such-page.png`, matching `mobile-*.png`, `report.json` |
| Demo contact sheet (8 frames) | [qa/screenshots/demo-contact-sheet.png](qa/screenshots/demo-contact-sheet.png) |
| Demo timeline sheet (every 2 s) | [qa/screenshots/demo-timeline-sheet.png](qa/screenshots/demo-timeline-sheet.png) |
| Demo tail sheet (air → dark overview) | [qa/screenshots/demo-tail-sheet.png](qa/screenshots/demo-tail-sheet.png) |
| Demo start sheet (trim analysis, pre-trim file) | [qa/screenshots/demo-start-sheet.png](qa/screenshots/demo-start-sheet.png) |
| Dark overview, 1920 wide overview, extra breakpoint checks | [desktop-overview-dark.png](qa/screenshots/desktop-overview-dark.png), [wide1920-overview.png](qa/screenshots/wide1920-overview.png), [extra-checks.json](qa/screenshots/extra-checks.json) |
| Real captured CAP fixture (27 Dec 2026) | `src/test/fixtures/cap/real-bmd-cap-2026-12-27.json` |
| Final verification logs | [qa/final-verification/](qa/final-verification/) |
| Playwright JSON results | [qa/playwright-results.json](qa/playwright-results.json) |

Visual observations from the final screenshots: Delta Ledger warm-paper/teal identity is consistent across pages; weather/air/CAP cards are visually distinct by kind badge; the map fills the viewport with COD-AB districts, selected district highlight and real quake circles; Bangla line-height and numerals render cleanly; dark mode preserves hierarchy and contrast. The demo starts directly on loaded data (load-in trimmed).

---

## S. Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation / status |
|---|---|---|---|
| Owner does not deploy before deadline | Medium | High (loses ~8–10 A points and public verification) | Exact 3-command Vercel steps + checklist; `vercel.json` ready; preview-tested proxy; deadline reminder in section J |
| Vercel function fails on first deploy (imports/runtime) | Low | High | Shared handler tested in Node/Vite; `api/bmd-cap.ts` is plain Node `IncomingMessage/ServerResponse`; verify `/api/bmd-cap` immediately; Cloudflare Pages Functions fallback with `server/bmdCapHttp.ts` |
| BMD CAP upstream changes or blocks the proxy | Low–Medium | Medium (alerts unavailable) | Honest unavailable state + BMD link; 502 envelope; allow-listed parsing; proxy tests; no scraping/private headers |
| Real CAP active event occurs during judging | Possible | Opportunity | State machine + fixtures cover confirmed-active count/cards/polygons; E2E-10 verifies map polygon add/remove |
| Snapshot write fails for larger future CAP feeds (150 KB cap) | Low | Low–Medium | Honest unavailable fallback; raise/compress snapshot cap if needed; 133 KB real feed currently fits |
| Admin-3 Bangla names/UX gap noticed | Medium | Low | English names + clear labels; documented limitation; future data curation |
| Open-Meteo non-commercial terms violated by monetisation | Low now | Medium later | Stated in README/sources; paid plan required before commercial launch; monetisation proposal addresses it |
| Demo without narration/uploads feels incomplete | Medium | Medium | Clean real-footage MP4 + full VO/subtitle script; owner can upload silent or add VO |
| Playwright `serviceWorkers: 'block'` hides SW issues in app specs | Low | Low | Dedicated PWA spec opts in (`serviceWorkers: 'allow'`) and verifies SW control, precache and offline reload |
| Historical expired presigned URLs remain in git history | Low | Low | Expired/403, documented in `.gitleaksignore`; repo private; owner may rewrite only if required before publication (not done to respect no-rewrite rule) |
| Server restart / environment loss during long runs | Observed | Low | Work committed/pushed after each feature; logs saved to `docs/qa/final-verification/`; demo MP4 stored in repo |

---

## T. Appendices

### T.1 Commit history and synchronisation

Pre-build: `cb557e9` → `004bc65` → `7dedc32` → `ab6f09b` → `90432dd` → `c51b44b` → `6591dd3`.  
Build: `aa02bc7` (feat: app, tests, QA screenshots), `5197cd0` (perf: lazy routes/map/charts; unit tests 157), docs commit adding final README/report/demo/checklist/logs (pushed to `origin/main`). No force-push; repository private.

### T.2 Verification log index

- `docs/qa/final-verification/typecheck.txt`, `lint.txt`, `format-check.txt`, `unit-coverage.txt`, `build.txt`, `e2e-playwright.txt`, `probe-sources.txt`, `geography-check.txt`, `docs-check.txt`, `consistency-check.txt`, `gitleaks.txt`
- `docs/qa/playwright-results.json` (Playwright JSON reporter), `docs/qa/screenshots/report.json` (route smoke)
- `docs/research/evidence/api-probe-latest.json` (last live probe 30 Dec 2026 18:36 +06:00), `flood-api-probe-latest.json`, `geography-audit-latest.json`, `geography-reconciliation-latest.json`, `security-audit-2026-12-25.json`

### T.3 Re-run everything

```powershell
npm install
npm run typecheck; npm run lint; npm run format:check
npx vitest run --coverage
npm run build
npx playwright test                       # auto-starts preview on 4173 (reuse if already running)
node scripts/check-geography.mjs
node scripts/probe-sources.mjs
node scripts/check-docs.mjs; node scripts/check-consistency.mjs
npm run check:security
# optional:
node scripts/qa-smoke.mjs http://127.0.0.1:4173 docs/qa/screenshots
node scripts/record-demo.mjs http://127.0.0.1:4173
```

### T.4 Glossary

- **CAP:** Common Alerting Protocol (BMD publishes CAP 1.2 XML; RSS lists the latest five).
- **COD-AB:** Common Operational Datasets – Administrative Boundaries (OCHA HDX), the sole geography source.
- **Scope words:** confirmed active (live + valid + resolved), unverified (`যাচাইকৃত নয়`), expired bulletin, upcoming, superseded, cancelled, ambiguous duplicate.
- **Point-on-surface:** GEOS `representative_point()` guaranteed inside the polygon; used for 83 units without a unique valid capital point.
- **A / B / C:** product-controlled score (90), Telegram poll participation (5), community-voting outcome (5).

*End of final report. Pending items are limited to owner-authenticated deployment, repository publication, demo voice-over/upload, competition submission and genuine participation/voting; all code, tests, local demo, and documentation deliverables are in this repository.*

### T.5 Deliberate non-claims

- No live URL, demo upload URL, Lighthouse score, screen-reader certification, physical-device result, user-adoption metric, FFWC integration, GloFAS data, or confirmed-active live CAP observation is claimed.
- The 55.07 s demo MP4 is a real capture with uniform time-compression and load-in trimming; it is silent and has not been uploaded.
- Score ranges are estimates for planning, not promises of judges' scores or community votes.
