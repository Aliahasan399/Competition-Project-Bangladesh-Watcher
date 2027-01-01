# Bangladesh Watcher

**One Platform. Every Critical Update.**  
**এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।**

Bangladesh Watcher is a Bangla-first situation-monitoring PWA for Bangladesh. It brings live weather, modeled air quality, reported earthquakes and official BMD CAP warnings into one district-aware dashboard — and keeps official warnings, forecasts, models and reported events visibly separate. It is an information product, **not** an official warning authority.

| Item | Status (2 January 2027, Asia/Dhaka) |
|---|---|
| Competition | BanglayAI BUILD EVENT #1 (2027) — Problem 01 |
| Deadline | 7 January 2027, 11:59 PM Asia/Dhaka |
| Application | **Built, verified and deployed** — React 19 + TypeScript 6 + Vite 8 PWA, 9 routes + 404, serverless CAP proxy |
| Live URL | **https://bangladesh-watcher.vercel.app** — Vercel production (`mlr-hatori/bangladesh-watcher`); `/api/bmd-cap` repaired and verified 200 OK. Incident + repair: [docs/delivery/PRODUCTION-REPAIR-REPORT.md](docs/delivery/PRODUCTION-REPAIR-REPORT.md). Latest release fix `3226a07` (check-time freshness wording + active-worker cache header) deployed as `dpl_HhUqqMLApcZGt1DcQWhBnBa3AbeS` and re-verified 2 Jan 2027 |
| Live data | Open-Meteo weather, Open-Meteo/CAMS air quality, USGS earthquakes, BMD CAP via same-origin proxy — all live-verified from production |
| Unit tests | **163 passed / 163**, 15 files; coverage: 88.86% statements, 84.13% branches, 86.98% functions, 93.09% lines |
| Browser E2E + PWA + axe | **26 passed / 26** locally (Playwright 1.66, production preview build; controlled CAP fixtures, offline reload, 10 axe WCAG 2.2 A/AA runs) + production live verification (10 routes, 0 console/page errors, PWA/SW/offline checks) |
| Demo video | **Recorded locally** — real, unedited app footage, 55.07 s (final trimmed MP4), 1280×720 H.264: [docs/delivery/demo/bangladesh-watcher-demo.mp4](docs/delivery/demo/bangladesh-watcher-demo.mp4). A Bangla voice-over (IndicF5 TTS) and a narrated MP4 were generated 1 Jan 2027 (`docs/delivery/VOICE-GENERATION-FINAL-REPORT.md`, untracked); **playback unverified** and voice files uncommitted (owner approval required). Upload pending owner |
| Repository | https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher — **public** (it is visible on GitHub as confirmed in the 31 December publication audit; visibility was not changed by the agent) |
| Build authorisation | Owner granted explicit early-build authorisation (organizer approval claimed by owner); work executed Dec 27–30, 2026 |

Full evidence-based report: [docs/FINAL-AGENT-REPORT.md](docs/FINAL-AGENT-REPORT.md) (30 December, historical).  
Final release-readiness pass: [docs/delivery/FINAL-RELEASE-READINESS.md](docs/delivery/FINAL-RELEASE-READINESS.md) (2 January 2027).  
Pre-build research and plans: [PRE-BUILD-FINAL-CLOSEOUT.md](docs/PRE-BUILD-FINAL-CLOSEOUT.md), [PRE-BUILD-AUDIT-02.md](docs/PRE-BUILD-AUDIT-02.md).

---

## 1. What is built

| Route | What it does |
|---|---|
| `/` **Overview** | Situation strip composed only from loaded data; weather hero with a 24-hour temperature/rain spark; modeled US AQI card with six-band scale; BMD CAP card; vector map preview; latest timeline items; flood link-out card; nearest USGS earthquakes; provider health; helplines |
| `/map` **Map** | Tile-free Leaflet map drawn from bundled COD-AB division + district boundaries; clickable districts update `?loc=`; regional earthquake markers; **confirmed active CAP polygons only while the CAP feed is live**; layer toggles, legend, keyboard/zoom controls, accessible text lists below the map |
| `/alerts` **Alerts & updates** | One timeline separating confirmed active CAP alerts, unverified CAP items (`যাচাইকৃত নয়`), upcoming, expired official bulletins, reported USGS quakes and derived CAMS air signals; URL-synced type/range filters; bulb details with original English CAP text in `lang="en"`; flood chip shows the FFWC gap honestly |
| `/weather` | Modeled current conditions, triad metrics, 48-hour chart with table alternative, five-day outlook, provenance and limitations |
| `/air-quality` | Modeled US AQI hero, six pollutants with Bangla helpers, 72-hour chart/table, US EPA scale explanation, model-vs-monitor limitations |
| `/earthquakes` | Regional 90-day bbox feed (events within 500 km of the selected district, with distance) and global M2.5+ weekly feed; magnitude/sort filters synced to URL; USGS links |
| `/flood` | Honest explanation of why FFWC river levels/forecasts are **not** integrated (gated API, no private header used, GloFAS rejected after reliability tests); three official FFWC links; related BMD CAP weather bulletins labelled as not river data; 999/1090 |
| `/sources` | Live provider-status table for this session, grouped provider cards, attribution/licence register, limitations, last-verified date |
| `/settings` | Light/dark/system theme, default district, favourites, dashboard hazard visibility, privacy & local-data explanation with confirmation-gated clear, PWA install guidance, about |
| `*` | Bangla 404 with links back |

Other features:

- **Location picker** (native `<dialog>`): Bangla-first search across 579 COD-AB units with English/legacy aliases (`Chittagong`, `Comilla`, `Bogra`, `Jessore`, `Barisal` …), division chips, favourite stars (≤ 12), optional “আমার অবস্থান ব্যবহার করুন” (browser-only nearest-district lookup; coordinates never stored or sent to our origin).
- **URL-addressable state**: `?loc=<p-code>` plus filter params on alerts/earthquakes; every route loads directly and survives refresh.
- **Offline & snapshots**: capped, validated `localStorage` last-good snapshots for weather/air/USGS/CAP (5 locations per provider); failed/offline fetches show snapshots with original fetch time and stale labels. CAP snapshots are re-evaluated against the current clock and feed status, so they can never appear confirmed while offline.
- **PWA**: `vite-plugin-pwa@2.0.0` injectManifest service worker; precaches the shell, fonts and all lazy route chunks; `NetworkOnly` for `/api/`; explicit update prompt and offline-ready toast.
- **Provenance everywhere**: each data card carries a `KindBadge` (government alert / forecast / modeled / reported / model signal), freshness pill and source footer (provider, data kind, source time, fetch time, original link).
- **Dark mode**: “Delta Ledger” tokens for light and dark; same contrast rules and axe checks.

## 2. Screenshots (real app, live data)

| Overview (1366×900) | Map | Alerts |
|---|---|---|
| ![Overview desktop](docs/qa/screenshots/desktop-overview.png) | ![Map desktop](docs/qa/screenshots/desktop-map.png) | ![Alerts desktop](docs/qa/screenshots/desktop-alerts.png) |

| Weather | Air quality | Overview (390×844) | Map (390×844) |
|---|---|---|---|
| ![Weather](docs/qa/screenshots/desktop-weather.png) | ![Air quality](docs/qa/screenshots/desktop-air-quality.png) | ![Overview mobile](docs/qa/screenshots/mobile-overview.png) | ![Map mobile](docs/qa/screenshots/mobile-map.png) |

All 20 route screenshots at 1366×900 and 390×844 are in [docs/qa/screenshots/](docs/qa/screenshots/) with machine-readable [report.json](docs/qa/screenshots/report.json). Demo contact sheet: [demo-contact-sheet.png](docs/qa/screenshots/demo-contact-sheet.png).

## 3. Live data sources and honesty rules

| Source | Integration | Data type | Key rule |
|---|---|---|---|
| Open-Meteo Weather Forecast API | Direct browser fetch (CORS `*`) | Forecast / modeled “current” | Labelled `পূর্বাভাস`; never described as a local station reading; model grid point shown |
| Open-Meteo Air Quality API (`domains=cams_global`) | Direct browser fetch | Modeled, ~45 km CAMS grid | Labelled `মডেলভিত্তিক`; derived air signal only when max US AQI in next 24 h ≥ 151, explicitly “সরকারি সতর্কতা নয়” |
| USGS Earthquake feeds | Direct browser fetch (weekly global + 90-day regional FDSN bbox) | Reported event | M2.5+ thresholds; absence is never “no earthquake”; event URLs restricted to `https://*.usgs.gov` |
| BMD CAP Alerts | Same-origin proxy `/api/bmd-cap` (Vercel function or Vite dev/preview middleware; no CORS on upstream) | Official CAP 1.2 alert | Latest 5 RSS items only; bilingual `bn-bd` primary + original `en-us`; strict state machine (below) |
| OCHA COD-AB Bangladesh | Bundled, versioned assets | Reference geography | **Sole geography**: 8/64/507 units; 496 accepted capital points + 83 verified point-on-surface fallbacks (78 missing + 5 duplicate-key units); Bangla names curated for divisions and districts only |
| FFWC / BWDB | Link-out only | Official river portal | No ingestion, no scraping, no private header, **no GloFAS**; no river numbers anywhere |
| DDM AWARE, BMD, DoE, aqi.bd | Link-out / reference | Official/sensor context | Not integrated |

### CAP safety state machine (implemented in `src/features/alerts/capState.ts`)

An alert is **confirmed active** only when all hold: feed `live` (fetched ≤ 6 min ago, online, no fetch error, non-empty), `status=actual`, `scope=public`, `messageType=alert` or `update`, complete primary info with non-empty event/headline, valid `effectiveAt ≤ now < expiresAt`, not superseded/cancelled/ambiguous, and — for `update` — **every** reference resolves to a unique, complete, non-ambiguous in-feed alert. Everything else is downgraded honestly:

- `aging` (6–20 min), `stale` (> 20 min), `offline`, `error` (with snapshot) → temporally active items become **`active_unverified`** (`যাচাইকৃত নয়`): no confirmed count, no polygons.
- `unavailable` / `error` without snapshot → explicit unavailable state, never “0 active”.
- `empty_feed` → anomaly copy, not a calm zero state.
- Live feed, zero confirmed → exact scoped copy: “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি। এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।” — never a nationwide all-clear.
- Conflicting duplicate IDs are quarantined (`ambiguousDuplicates`); exact duplicates collapse; references to partial/ambiguous/out-of-feed items are recorded as `unresolvedReferences` and change no state.
- Polygons are drawn **only** from confirmed active alerts on a live feed (primary info block only, never doubled across languages); superseded, cancelled, upcoming, expired, unverified and ambiguous items never draw polygons.
- Clock ticks re-resolve state every 30 s (expiry removes polygons immediately).

Tests: CAP-SM-01…CAP-SM-27 (incl. real captured feed `src/test/fixtures/cap/real-bmd-cap-2026-12-27.json`, 5 items / 4 alert + 1 update / 5 expired-window check / zero active) plus 250-iteration randomized invariant checks in `src/features/alerts/capState.test.ts`.

## 4. Architecture

```mermaid
flowchart LR
  B["Browser: React 19 SPA + PWA shell"] --> Q["TanStack Query cache + localStorage prefs/snapshots"]
  Q -->|HTTPS, CORS *| OM["Open-Meteo weather + CAMS air quality"]
  Q -->|HTTPS, CORS *| US["USGS weekly + FDSN regional feeds"]
  Q -->|same-origin| FN["/api/bmd-cap (Vercel function / Vite dev+preview middleware)"]
  FN -->|server-side fetch, limits, allow-list| CAP["BMD CAP RSS + CAP 1.2 XML"]
  Q --> GEO["COD-AB locations JSON + lazy map chunk (districts/divisions)"]
```

- **Stack:** React 19.3.1, TypeScript 6.0.3, Vite 8.4.6, Tailwind CSS 4.3.5 (CSS-first `@import "tailwindcss"` + tokens), React Router 8.5.5 (`react-router` + `react-router/dom` only), TanStack Query 5.108.9, Zod 4.6.7, Leaflet 1.9.4 + react-leaflet 5.0.0, Recharts 3.11.3, Lucide React, fast-xml-parser 5.12.2, vite-plugin-pwa 2.0.0 + Workbox 7.4.1, Vitest 5.1.2, Playwright 1.66.1, axe-core/playwright 4.14.1. `react-is@19.3.1` is explicit; no `@vercel/node`; Node engine `>=22.22.0` (verified locally on Node 26.5.0).
- **No database, no accounts, no analytics.** Only one serverless function exists, to work around BMD CAP's missing CORS and to sanitise untrusted XML.
- **Code splitting:** entry `index` ≈ 192 KB gzip; map chunk (Leaflet + boundary JSON) ≈ 208 KB gzip and Recharts chunk ≈ 125 KB gzip load lazily; 48 precache entries ≈ 2.62 MB total for offline.
- **CAP proxy security:** allow-lists `https://cap.bmd.gov.bd/api/cap/*.xml` and `https://cap.bmd.gov.bd/*` URLs (neutral fallback to the landing page), caps RSS (200 KB), XML (600 KB/request), 5 items, 700 polygons/alert, 60 000 coordinates/response, reference count, string lengths, timeouts (6 s/fetch, 12 s total), strips control characters, converts CAP `lat,lon` to GeoJSON `[lon,lat]`, returns `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` on success and `no-store` on errors.
- **Security headers (Vercel):** CSP (`default-src 'self'`; connect-src limited to the three API hosts; `frame-ancestors 'none'`), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`.

### Source tree

```text
api/bmd-cap.ts                 Vercel Node function entry
server/bmdCapCore.ts           CAP fetch/parse/normalise (allow-lists, limits) + tests
server/bmdCapHttp.ts           HTTP adapter shared by Vercel + Vite dev/preview middleware
src/app/                       router (lazy routes) + Delta Ledger styles.css tokens
src/components/                AppShell, LocationPicker, BangladeshMap, CapFeedNotice, AlertCard, cards, charts, MiniWeatherChart, ui, PwaToast
src/features/alerts/           capState.ts, capCopy.ts (exact Bangla copy), buildTimeline.ts + tests
src/features/air/aqi.ts        US AQI bands + transparent air-signal rule + tests
src/hooks/                     useMonitoringData (queries + snapshot fallback + CAP feed status), usePreferences, useSelectedLocation, useRuntime
src/lib/                       providers (weather, airQuality, earthquakes, bmdCap, registry, http), geography, geo, storage, format, freshness, series, announce + tests
src/pages/                     Overview, Map, Alerts, Weather, AirQuality, Earthquakes, Flood, Sources, Settings, NotFound
src/pwa/                       service-worker.ts (precache + NavigationRoute + NetworkOnly /api/), register.ts
src/data/geography/            locations.json (579), divisions.json (8), districts.json (64), meta.json
src/test/                      CAP builders + real captured BMD CAP fixture (27 Dec 2026)
tests/e2e/                     app.spec.ts (15), pwa.spec.ts (1), accessibility.spec.ts (10), helpers.ts
scripts/                       prepare-geography.py, check-geography.mjs, probes, audits, check-docs, check-consistency, qa-smoke, record-demo
```

## 5. Quick start

Requirements: Node.js ≥ 22.22.0 (CI targets Node 24; developed on 26.5.0), npm 11, internet access for live data; Python 3.12 + Shapely only if regenerating geography.

```powershell
git clone https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher.git
cd Competition-Project-Bangladesh-Watcher
npm ci
npm run dev        # http://127.0.0.1:5173 — Vite app + working /api/bmd-cap middleware
npm run build      # typecheck + production build (PWA service worker included)
npm run preview    # http://127.0.0.1:4173 — production build + /api/bmd-cap middleware
```

No API keys or environment variables are required for core features (`.env.example` explains the optional future paid Open-Meteo key, which must stay server-side).

### Scripts

| Command | What it does |
|---|---|
| `npm run typecheck` | `tsc --noEmit` for app and node/test configs (strict, explicit `types`, no `baseUrl`) |
| `npm run lint` | ESLint 10 flat config + typescript-eslint 8.77 |
| `npm run format` / `format:check` | Prettier 3.10 |
| `npm test` / `npm run test:coverage` | Vitest 5.1 unit/contract tests (163 in 15 files) + v8 coverage |
| `npm run test:e2e` | Playwright 26 tests (`webServer` starts preview; HTML + JSON reports) |
| `npm run prepare:geography` | Rebuild COD-AB assets from cached/downloaded source files (`python scripts/prepare-geography.py`) |
| `npm run check:geography` | 43 structural/reconciliation checks on bundled geography |
| `npm run check:docs` / `check:consistency` | Documentation link/claim checks against evidence |
| `npm run check:security` | gitleaks current tree + full history with custom rules |
| `npm run verify:sources` / `verify:flood` | Live provider probe (writes `docs/research/evidence/api-probe-latest.json`) / GloFAS evaluation probe |
| `node scripts/qa-smoke.mjs <url> <outDir>` | Route screenshots + console/error/overflow report at desktop and mobile |
| `node scripts/record-demo.mjs <url>` | Records the live walkthrough to `docs/delivery/demo/*.webm` |

## 6. Verification results (31 December 2026; re-verified 2 January 2027)

Raw logs are stored in [docs/qa/final-verification/](docs/qa/final-verification/), live production evidence in [docs/qa/screenshots-live/live-report.json](docs/qa/screenshots-live/live-report.json), and Playwright JSON in [docs/qa/playwright-results.json](docs/qa/playwright-results.json).

| Check | Result |
|---|---|
| `npm run typecheck` | **Pass** (0 errors) |
| `npm run lint` | **Pass** (0 errors, 0 warnings) |
| `npm run format:check` | **Pass** |
| `npx vitest run` | **163/163 tests passed**, 15 files |
| `npx vitest run --coverage` | Statements **88.86%**, branches **84.13%**, functions **86.98%**, lines **93.09%** |
| `npm run build` | **Pass** — 48 precache entries, 2,621.56 KiB; entry JS 192 KB gzip, lazy map 208 KB, lazy charts 125 KB; `service-worker.js` generated |
| `npx playwright test` (local run, 30 Dec 2026) | **26/26 passed** (15 app flows, 1 PWA/manifest/offline, 10 axe WCAG 2.2 AA) |
| `node scripts/verify-production.mjs` (31 Dec 2026) | **10/10 routes** HTTP 200 with correct H1, 0 console errors, 0 page errors, 0 failed requests; providers 200; SW active; offline shell + CAP unverified; no `/api/` cached |
| `node scripts/check-geography.mjs` | **Pass** — 43/43 checks |
| `node scripts/probe-sources.mjs` (30 Dec 2026) | 27 probes: 25 pass, 2 expected failures (FFWC protected 403; DoE Node TLS), **0 core failures** |
| `node scripts/check-docs.mjs` | **Pass** — see [docs-check.txt](docs/qa/final-verification/docs-check.txt) for current file/link counts |
| `node scripts/check-consistency.mjs` | **Pass** — 158/158 checks against evidence |
| `gitleaks git --all` (committed history) | **Clean** — 19 commits scanned (re-checked 2 Jan 2027), no leaks. A raw working-directory scan (not git-aware) additionally matches the untracked, git-ignored local `.env.local` and `.vercel/.env.production.local` files; they are never staged, read or committed |
| `scripts/qa-smoke.mjs` (1366×900 + 390×844, 10 paths) | 20/20 routes render with H1, 0 console/page errors, 0 horizontal overflow |
| Extra breakpoint check (`docs/qa/screenshots/extra-checks.json`) | No overflow or console errors at 360×800, 768×1024 and 1920×1080 on `/`, `/map`, `/alerts`, `/weather`; dark overview captured |

### 2 January 2027 release-fix re-verification

- Freshness wording fix (`3226a07`): the pill now reads `শেষ চেক: হালনাগাদ / কিছুটা পুরোনো / পুরোনো` and the source footer reads `শেষ সংগ্রহ:` — a check-time label, never a source-observation time. Unit tests updated; 163/163 still pass.
- `vercel.json` now sends `Cache-Control: no-cache` for the **active** worker path `/service-worker.js` (previously only `/sw.js`, which serves the SPA HTML); both paths carry the rule.
- CI run [53210012224](https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher/actions/runs/53210012224) passed on `3226a07`; production redeployed as `dpl_HhUqqMLApcZGt1DcQWhBnBa3AbeS` and aliased to https://bangladesh-watcher.vercel.app.
- `node scripts/verify-production.mjs` re-run 2027-01-01T22:40:17Z: 10/10 routes HTTP 200 (freshness labels present in the rendered DOM), 0 console/page errors, 0 failed requests, all providers 200, `/service-worker.js` activated with `no-cache`, no `/api/` in Cache Storage, offline shell + CAP shown as unverified. Evidence: [docs/qa/screenshots-live/live-report.json](docs/qa/screenshots-live/live-report.json).
- Full details: [docs/delivery/FINAL-RELEASE-READINESS.md](docs/delivery/FINAL-RELEASE-READINESS.md).

**E2E coverage highlights (`tests/e2e/`):** all routes + 404; mobile bottom nav/sheet at 390; location search (Bangla, aliases), selection, favourites, Escape focus restoration; default district; theme persistence + hazard visibility + clear-data dialog cancel; CAP live zero-active scoped copy + caveat + bulletin details (`lang="en"`); CAP confirmed-active fixture → count, card, enabled warning layer and exactly one extra map polygon (toggling removes it); stale CAP → no count/polygons; CAP 502 no-snapshot → unavailable; alert filters URL sync + reload + FFWC flood state; weather/air chart-table toggle and row counts; flood page no river numbers + 3 official links + helplines; earthquake filters; weather failure honesty; sources statuses/licences; PWA manifest/icons/SW/offline reload with `/api` absent from caches; axe on all 9 routes plus dark mode and picker dialog.

**Not verified / not claimed:** Lighthouse score (not run — bundle sizes, route loading, axe and production browser checks are verified, but no Lighthouse number is claimed); real screen-reader testing (axe + semantic/keyboard checks only); physical iOS/Android device testing; a live *confirmed-active* BMD CAP event (the real upstream feed has had zero temporally active alerts; confirmed-active rendering and polygons are verified with controlled fixtures and unit tests); the GitHub Actions CI workflow has since executed on push — runs [53210012224](https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher/actions/runs/53210012224) (release fix) and 52976307139 (docs), both green.

## 7. Deployment

**Status: LIVE in production on Vercel** — project `mlr-hatori/bangladesh-watcher`, production alias **https://bangladesh-watcher.vercel.app**.

- **First deployment (30 Dec 2026, commit `0c916d2`):** frontend `● Ready`, but `GET /api/bmd-cap` returned HTTP 500 `FUNCTION_INVOCATION_FAILED`. Root cause: the compiled ESM serverless entry imported `../server/bmdCapHttp` without a file extension, which Node's ESM loader rejects at module load (`ERR_MODULE_NOT_FOUND`). Not an upstream BMD outage.
- **Repair (31 Dec 2026):** explicit `.js` specifiers across the serverless import chain (`df7cff4`), a compiled-handler Node-ESM regression test, structural HTTP types removing `node:http` type diagnostics (`26f7594`), and CSP `font-src 'self' data:` so Vite's inlined Latin-ext font subset loads (`da71f8d`, found during live verification). Full incident report: [docs/delivery/PRODUCTION-REPAIR-REPORT.md](docs/delivery/PRODUCTION-REPAIR-REPORT.md).
- **Final deployment:** commit `da71f8d` → `https://bangladesh-watcher-88infgcxu-mlr-hatori.vercel.app` (`dpl_8AhSiWB6qwi5sbeXN2rvLnAcPHfX`), aliased to `https://bangladesh-watcher.vercel.app`; build log clean (0 TS diagnostics), function `λ api/bmd-cap (154.22KB) [iad1]`, 48 precache entries.
- **Release fix (2 Jan 2027):** commit `3226a07` — freshness wording (`শেষ চেক:` pill prefix, `শেষ সংগ্রহ:` footer) + `Cache-Control: no-cache` for the **active** worker path `/service-worker.js`; deployed as `dpl_HhUqqMLApcZGt1DcQWhBnBa3AbeS` (`bangladesh-watcher-1q88sa3r0-mlr-hatori.vercel.app`), aliased to `https://bangladesh-watcher.vercel.app`; CI run 53210012224 green; live re-verified. Full record: [docs/delivery/FINAL-RELEASE-READINESS.md](docs/delivery/FINAL-RELEASE-READINESS.md).
- **Verified live (31 Dec 2026):** `GET /api/bmd-cap` → **200 OK** JSON (5 parsed BMD CAP alerts: 4 alert + 1 update, bilingual, 0 warnings, no error envelope); `POST /api/bmd-cap` → 405 `Allow: GET`, `no-store`; all 9 routes + 404 load directly; Open-Meteo weather/air and USGS requests HTTP 200; service worker active, prefetched shell, `/api/` absent from caches; offline reload shows the shell + unverified CAP notice; HTTPS/HSTS/CSP/security headers present; browser console has 0 errors across the checks. Evidence: [docs/qa/screenshots-live/live-report.json](docs/qa/screenshots-live/live-report.json) and `docs/qa/screenshots-live/*.png`.

**Redeploying future changes:**

```powershell
cd Competition-Project-Bangladesh-Watcher     # your local clone
npm run typecheck; npm run lint; npx vitest run; npm run build
git add -A; git commit -m "..."; git push origin main
npx vercel deploy --prod --yes          # existing linked project; no new project needed
node scripts/verify-production.mjs https://bangladesh-watcher.vercel.app docs/qa/screenshots-live
```

No environment variables are required. `vercel.json` sets the Vite build (`npm run build` → `dist`), SPA fallback rewrite for non-API routes, immutable asset caching, `no-cache` for `/service-worker.js` and `/sw.js`, and security headers (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`). Cloudflare Pages + Functions remains an unused fallback.

**Still pending (owner):** demo video playback review and upload, competition form submission, Telegram poll and community voting (see section 12). Repository publication is complete — it is public.

## 8. Demo video

- **File:** [docs/delivery/demo/bangladesh-watcher-demo.mp4](docs/delivery/demo/bangladesh-watcher-demo.mp4) — H.264, 1280×720, 30 fps, **55.07 s**, silent (the Bangla voice-over is a separate file — see below).
- **How it was made:** Playwright recorded the production build against live APIs with no route mocking (`scripts/record-demo.mjs`); the 64.5 s WebM capture was transcoded with a constant 1.11× time-compression (`setpts=0.9*PTS`) and the first 3.0 s of initial page load trimmed, with no content cuts and no composited UI, to fit the ≤ 60 s limit. All numbers, cards, warnings and states on screen are real live responses from recording time (29 Dec 2026).
- **Shown in order:** Overview (Dhaka, live weather/air/CAP scoped state/map/timeline/flood/earthquakes/sources) → location picker search “Rangpur” → Rangpur overview → Alerts filters → Map with quake layer toggle → Weather chart/table toggle + 5-day outlook → Air quality → Flood honest FFWC page → Sources status/licences → Settings dark theme → dark Overview.
- **Bangla voice-over (generated 1 Jan 2027, not published):** a natural Bangla narration was synthesised with IndicF5 TTS on a Kaggle T4 (55.0667 s, −16.64 LUFS, 0 clipped samples) and muxed into a **new** file `docs/delivery/demo/bangladesh-watcher-demo-bn-voice.mp4` (sha256 `10f61b43…`). The silent master above is byte-identical. **Nobody has listened to it; playback is unverified.** Details: `docs/delivery/VOICE-GENERATION-FINAL-REPORT.md` and `docs/delivery/demo/voice/` (both untracked, kept out of the repo pending owner approval).
- **Still to do (owner):** listen to the narration (or watch the narrated MP4) before publishing; decide on the 0.51 s segment-8 drift and `এফএফডব্লিউসি` FFWC pronunciation; approve committing the voice files if desired; upload either MP4 to an organiser-accepted host with public/logged-out access and add the real URL to the report/README. No uploaded video URL exists yet. Upload kit: [docs/delivery/COMPETITION-SUBMISSION-PACKAGE.md](docs/delivery/COMPETITION-SUBMISSION-PACKAGE.md).

## 9. Known limitations and honest boundaries

- **No live river data.** FFWC app APIs return 403 without a private internal header (not used); no public registration route found; access-request email is drafted in [docs/research/ffwc-access-request-email.md](docs/research/ffwc-access-request-email.md) and **not sent**. GloFAS/Open-Meteo Flood was live-tested and rejected (6/8 COD-AB points picked a cell < 1% of the local maximum; 98.7× variation after a 0.1° shift; modeled discharge m³/s, not water level). The Flood page explains this and links to official FFWC sources only.
- **BMD CAP:** latest five RSS items only; no documented rate limits/formal API terms; 0 active items on the real feed at build time (so live confirmed-active rendering is covered by controlled fixtures, not observed upstream); polygons can be large (the current feed's five primary info blocks carry 71/313/1/14/106 polygons).
- **Weather and air are modeled.** Open-Meteo “current” is model-derived; CAMS global ≈ 45 km grid, not a local monitor; free Open-Meteo tier is non-commercial.
- **USGS:** M2.5+ thresholds; small local quakes can be missing; not a Bangladesh warning authority.
- **Geography:** boundaries simplified for web display; admin-3 Bangla names are not curated (English names shown for upazilas/city corporations); 83 units use representative points inside their polygon (not a capital).
- **Accessibility:** axe reports 0 serious/critical across routes and dialogs, keyboard navigation and focus management verified in Chromium; no screen-reader or real-device pass yet.
- **Performance:** no Lighthouse score measured; initial entry 192 KB gzip + lazy map/chart chunks; local throttled measurement was variable and is not claimed as a score.
- **Repository visibility:** the GitHub repository is **public** (it was found visible during the 31 December publication audit; visibility was not changed by the agent). The publication audit is kept for history; see [docs/delivery/FINAL-RELEASE-READINESS.md](docs/delivery/FINAL-RELEASE-READINESS.md) for current status.
- **Public-release metadata:** all 19 commits in the public history carry the owner's Git author name/email in commit metadata; this is normal Git metadata, not a credential, but the owner should decide whether that email may be public (rewriting history is not done by the agent). Details in the publication audit.
- **Participation/outcome:** Telegram poll and community voting are owner actions and are counted as 0 until genuinely earned.
- **Historical security note:** two expired HDX presigned URLs from pre-build probe evidence (25 Dec 2026) remain in git history; both return 403, current evidence is clean, `.gitleaksignore` documents them, and history was intentionally not rewritten. See [PRE-BUILD-FINAL-CLOSEOUT.md](docs/PRE-BUILD-FINAL-CLOSEOUT.md).

## 10. Privacy, security, licensing

- No accounts, analytics, ads or tracking; preferences and last-good snapshots live only in browser storage; geolocation is opt-in, in-memory, browser-only, and never sent to the app origin.
- All external JSON/XML is validated (Zod for JSON; allow-lists, size caps and sanitisation for CAP XML); text is rendered as React text (no `dangerouslySetInnerHTML`); external links use `rel="noopener noreferrer"`.
- No secrets in the repo or client bundle; `.env*` ignored except `.env.example`; gitleaks (default + custom Keenable/FFWC-header rules) clean on committed history; local `.env.local` and `.vercel/` files remain untracked and ignored.
- **Attribution:** “Weather data by Open-Meteo.com”; “Air quality: Open-Meteo + CAMS global atmospheric composition forecasts (ECMWF/Copernicus)”; USGS Earthquake Hazards Program; Bangladesh Meteorological Department (BMD) CAP Alerts; “Administrative boundaries and capitals: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB Bangladesh v01, CC BY-IGO” (simplified geometry, representative points, curated Bangla names for divisions/districts); Leaflet (BSD-2-Clause); Lucide (ISC); Anek Bangla, Hind Siliguri, IBM Plex Mono (SIL OFL 1.1). No map tiles are used.
- No project code licence has been chosen yet; the owner should add one (e.g., MIT) now that the repository is public. Data remains under its own licences.

## 11. Documentation

- **Production repair:** [docs/delivery/PRODUCTION-REPAIR-REPORT.md](docs/delivery/PRODUCTION-REPAIR-REPORT.md) — root cause, fix, tests, deployments, live verification of the `/api/bmd-cap` incident (31 Dec 2026)
- **Final release readiness:** [docs/delivery/FINAL-RELEASE-READINESS.md](docs/delivery/FINAL-RELEASE-READINESS.md) - 2 Jan 2027 pass: freshness wording, cache header, test/production re-verification, demo review, owner actions
- **Final report:** [docs/FINAL-AGENT-REPORT.md](docs/FINAL-AGENT-REPORT.md) (30 December, historical; sections A–T, actual results and evidence)
- **Production repair:** see section 7 and [docs/delivery/PRODUCTION-REPAIR-REPORT.md](docs/delivery/PRODUCTION-REPAIR-REPORT.md)
- **Final submission checklist:** [docs/delivery/FINAL-SUBMISSION-CHECKLIST.md](docs/delivery/FINAL-SUBMISSION-CHECKLIST.md)
- **Demo script:** [docs/delivery/demo-script.md](docs/delivery/demo-script.md) · **Shot list:** [docs/delivery/demo-shot-list.md](docs/delivery/demo-shot-list.md)
- **Verification logs:** [docs/qa/final-verification/](docs/qa/final-verification/) · **Playwright report data:** [docs/qa/playwright-results.json](docs/qa/playwright-results.json)
- Pre-build research: [problem](docs/research/problem-research.md) · [competitors](docs/research/competitor-analysis.md) · [data sources](docs/research/data-source-audit.md) · [API test results](docs/research/api-test-results.md) · [technical risks](docs/research/technical-risks.md) · [FFWC access email](docs/research/ffwc-access-request-email.md)
- Architecture: [system](docs/architecture/system-architecture.md) · [data flow](docs/architecture/data-flow.md) · [API contracts](docs/architecture/api-contracts.md) · [design system](docs/architecture/design-system.md) · [dependency compatibility](docs/architecture/dependency-compatibility.md) · [implementation plan](docs/architecture/implementation-plan.md)
- Delivery plans: [test plan](docs/delivery/test-plan.md) · [CAP state-machine test spec](docs/delivery/cap-state-machine-test-spec.md) · [build readiness](docs/delivery/build-readiness.md) · [monetization proposal](docs/delivery/monetization-proposal.md)
- [Documentation index](docs/README.md) · [Pre-build final closeout](docs/PRE-BUILD-FINAL-CLOSEOUT.md) · [Pre-build Audit 02](docs/PRE-BUILD-AUDIT-02.md)

## 12. Owner actions before submission

1. **Repository is public and production is live** (verified 31 Dec 2026 and re-verified 2 Jan 2027). Keep the public URL verified logged-out before submitting.
2. **Finish the demo:** listen to the generated Bangla narration (or watch `docs/delivery/demo/bangladesh-watcher-demo-bn-voice.mp4`); decide on the 0.51 s segment-8 drift and `এফএফডব্লিউসি` FFWC pronunciation; approve committing the voice files if wanted; upload the chosen MP4 publicly with the TTS disclosure ("বাংলা ভয়েস: TTS"), and put the URL in the submission form. Playback is currently **unverified**.
3. **Genuinely participate** in the organiser's Telegram poll and invite real community votes if you choose to; these are 0 until earned and are never simulated.
4. **Submit** the form with repository + live URL + demo URL before 7 Jan 2027, 11:59 PM Asia/Dhaka (internal target 6:00 PM) and keep the confirmation.
5. Optional post-submission: send the drafted FFWC access-request email from your account; add river data only after written approval and documentation.
