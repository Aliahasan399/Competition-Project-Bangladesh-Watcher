# Execution Checklist

**How to use:** work top to bottom. Tick an item only when its evidence exists. Push after every completed phase and at the end of every build day.  
**Companions:** [implementation-plan.md](../architecture/implementation-plan.md) · [test-plan.md](test-plan.md) · [submission-checklist.md](submission-checklist.md)

## 0. Pre-build — completed 25 December 2026

- [x] Confirmed date/time in Asia/Dhaka: 25 Dec 2026, 10:47 AM (before build window).
- [x] Inspected repo, Git status/history, Node/npm/Python/Git/gh versions, GitHub login (`Aliahasan399`).
- [x] Created problem research with primary-source citations.
- [x] Completed competitor analysis (9 solutions / adjacent products).
- [x] Live-tested 27 provider/API probes; evidence saved to `docs/research/evidence/api-probe-latest.json`.
- [x] Verified FFWC API is gated and decided not to bypass; flood page will be honest link-out.
- [x] Verified BMD CAP 1.2 RSS/XML, CORS gap and proxy requirement.
- [x] Verified Open-Meteo weather/air terms, limits and CAMS global resolution.
- [x] Verified USGS feeds and captured live M4.8 Netrakona event.
- [x] Verified OCHA COD-AB counts, licence, XLSX structure and centroid gaps.
- [x] Wrote technical risk register and AI research handoff prompts.
- [x] Wrote system architecture, data flow, API contracts, design system and implementation plan.
- [x] Wrote test plan, monetisation proposal, demo script, shot list and this checklist.
- [x] Added Keenable Web Search MCP to global OpenCode config with secret stored in a separate file; verified `connected` and a test search. Not a runtime dependency of the app.
- [x] Pushed research commit `004bc65`, architecture commit `7dedc32`, and delivery/report commit at end of this batch.
- [x] Confirmed no product feature code exists before 1 January 2027.
- [x] **Pre-Build Audit 02 (25 Dec 2026, afternoon):** live-tested Open-Meteo Flood API/GloFAS (rejected: wrong-cell selection at 6/8 COD-AB points; modeled discharge only); researched FFWC authorized access, drafted access-request email (not sent, no private header used); rewrote BMD CAP reliability rules (bilingual `bn-bd`/`en-us` info blocks, Update/Cancel references, timing/scope/status, latest-five scope, stale/offline handling); audited full repo with gitleaks (one expired temporary HDX presigned URL found in probe `finalUrl`, sanitised, history preserved with `.gitleaksignore`); audited COD-AB vs geoBoundaries (COD-AB sole authority, capitals crosswalk via `adm*_srcid`, point-on-surface fallback); rechecked dependency compatibility (TS 6.0.3, React Router 8 imports, react-is, workbox peers, Node engine).
- [x] Audit 02 scripts/evidence committed (`90432dd`): `probe-flood.mjs`, `audit-geography.py`, `.gitleaksignore`, expanded `.gitignore`, refreshed CAP evidence. Docs/contracts/report updated; no product feature code.

## 1. Day 1 — 1 January 2027 — Foundation

**Start checks**
- [ ] Confirm Asia/Dhaka date is on/after 1 Jan 2027 and before 7 Jan 2027 11:59 PM.
- [ ] Re-run `node scripts/probe-sources.mjs`, `node scripts/probe-flood.mjs`, `python scripts/audit-geography.py`, `node scripts/check-docs.mjs`, `node scripts/check-consistency.mjs`; confirm zero core failures and unchanged facts.
- [ ] `git pull --ff-only`; `git status -sb` clean.
- [ ] `node scripts/probe-sources.mjs`; core failures = 0.
- [ ] Confirm hosting option with owner (Vercel preferred; Cloudflare alternative) or record blocker.

**Scaffold and tooling**
- [ ] Scaffold Vite 8 + React 19 + TypeScript **6.0.3** (not TS 7.x) without overwriting `docs/`, `scripts/`, `.gitignore`.
- [ ] Install stack per [dependency-compatibility.md](../architecture/dependency-compatibility.md): `react-router@8.5.5` only (import `RouterProvider` from `react-router/dom`, rest from `react-router`; no `react-router-dom`), explicit `react-is@19.3.1`, `vite-plugin-pwa@2.0.0` + required `workbox-build@7.4.1`, `workbox-window@7.4.1`, SW modules `workbox-core/precaching/routing/strategies@7.4.1`, `@types/node@24.19.5`, no `@vercel/node`; `engines.node >=22.22.0`; never use `--force`/`--legacy-peer-deps`; record resolved versions.
- [ ] Configure Tailwind v4 tokens, Fontsource fonts, base styles, focus and reduced-motion CSS.
- [ ] Configure ESLint 10 flat config, Prettier, Vitest 5, Playwright 1.66; TS 6 config (`moduleResolution: bundler`, no `baseUrl`, explicit `types` app `[vite/client, vite-plugin-pwa/client]` / server `[node]`, strict, no `ignoreDeprecations`); Tailwind 4 `@tailwindcss/vite` + CSS-first `@theme`; npm scripts (`dev`, `build`, `preview`, `lint`, `format:check`, `typecheck`, `test`, `test:coverage`, `test:e2e`, `verify:sources`, `verify:flood`, `check:docs`, `check:consistency`, `check:geography`, `check:security`).
- [ ] Add `.env.example` (no secrets required), `vercel.json`, manifest/icon foundation, theme bootstrap script.

**Geography**
- [ ] `scripts/prepare-geography.mjs` downloads COD-AB **only** (GeoJSON zip + XLSX), uses canonical `adm1/2/3_pcode` from boundary files, crosswalks capitals via `adm*_srcid` (capitals misuse `adm*_pcode` for source IDs), unique capital only if point-in-polygon passes else Turf `pointOnFeature` + point-in-polygon; **no geoBoundaries geometry**; generates locations + simplified district/division GeoJSON + metadata.
- [ ] Add reviewed Bangla names + aliases for 8 divisions and 64 districts; handle missing/duplicate capital cases (Dhaka division; Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet districts; 69 missing + 5 duplicate admin-3 units); never use bbox centre/vertex mean.
- [ ] `scripts/check-geography.mjs` passes counts 8/64/507, unique canonical P-codes, parent resolution, bounds, 12 city corporations, every representative point inside own polygon, missing/duplicate fallback presence, file budget, attribution/modification note.

**Shell**
- [ ] Providers, error boundary, router with 9 routes + 404.
- [ ] App shell: desktop sidebar, top bar, mobile nav, skip link, footer disclaimer + helplines.
- [ ] UI primitives: Button, Card, KindBadge, FreshnessPill, SourceFooter, StatePanel, Skeleton, Metric.
- [ ] No fake readings; pages show honest loading/planned states only for Day 1.

**Day 1 gate**
- [ ] `npm run lint && npm run format:check && npm run typecheck && npm run test && npm run build && npm run check:geography` pass.
- [ ] Browser: all routes render; keyboard mobile nav works; theme toggle no flash; 360 px and 1366 px no overflow.
- [ ] First preview deploy attempted and result recorded (URL or exact blocker).
- [ ] Commit + push. Log day summary in final report notes.

## 2. Day 2 — 2 January 2027 — API & data layer

- [ ] `fetchJson` with 10 s timeout, error classification, no hidden retries.
- [ ] Weather adapter + schema + normaliser + unit tests.
- [ ] Air adapter + AQI bands + signal rule + unit tests.
- [ ] USGS adapter (global weekly + regional 90-day) + unit tests.
- [ ] CAP proxy core + schemas + XML parsing of **both `en-us` and `bn-bd` info blocks**, `primaryInfoLanguage` (bn preferred), msgType/status/scope/references, limits/allow-lists, partial-detail rule; tests with recorded real fixtures (per-info polygons 71/313/1/14/106, not doubled).
- [ ] `features/alerts/capState.ts` (`classifyCapFeed`, `resolveCapAlerts`) + tests for live/aging/stale/offline/error/unavailable/empty_feed and active_confirmed/active_unverified/upcoming/expired/superseded/cancelled/non_public/timing_unknown.
- [ ] Vite dev middleware for `/api/bmd-cap`; `api/bmd-cap.ts` function; local + preview 200 verified.
- [ ] Query hooks, keys, stale/refetch intervals, manual refresh throttle, freshness helper, snapshots + tests.
- [ ] Provider registry/descriptors with licence, attribution, limitation, link.

**Day 2 gate**
- [ ] Unit + contract tests pass (partial CAP, bilingual info, repeated nodes, empty RSS, malformed XML, oversized body, 405, timeout, references/Update/Cancel, timing/scope/status matrix).
- [ ] Running app receives live weather, air, quakes, same-origin CAP; live CAP (0 active among 5 expired) renders scoped latest-five copy and no polygons; no CORS/schema errors in console.
- [ ] `npm run build` passes; `node scripts/probe-sources.mjs` core failures = 0.
- [ ] Commit + push.

## 3. Day 3 — 3 January 2027 — Monitoring experience

- [ ] Location picker: search (Bangla/English/aliases), division chips, district list, upazila disclosure, favourite star, geolocation + privacy note, keyboard/focus.
- [ ] URL `?loc=` sync + saved default/last location.
- [ ] Overview live: SituationStrip, WeatherHero, AirQualityCard, AlertsCard, Map preview, Timeline preview, EarthquakeCard, FloodSourceCard, SourceStatusList.
- [ ] Map page: COD-AB district polygons, selected highlight, regional quakes, `active_confirmed` CAP polygons only while feed live, layers, legend, reset, click-to-select, accessible list fallback.
- [ ] Weather detail page: current panel, model note, 48 h chart + table toggle, 5-day outlook, provenance.
- [ ] Every data card has KindBadge + SourceFooter; no placeholder values.

**Day 3 gate**
- [ ] Browser: switch Dhaka → Rangpur → Sylhet → one upazila; map click updates Overview; reload keeps location.
- [ ] Mobile 360/390 and desktop 1366 screenshots reviewed against design system; no overflow.
- [ ] Playwright smoke (location switch, map layer toggle) passes; axe serious/critical = 0 on `/` and `/map`.
- [ ] Commit + push.

## 4. Day 4 — 4 January 2027 — Alerts & personalisation

- [ ] `buildTimeline` + tests per api-contracts sections 5–6; uses `resolveCapAlerts`; confirmed/unverified/upcoming/expired handling; scoped active counts; no all-clear.
- [ ] Alert Center: scoped summary counts, chips, date ranges, URL sync, grouped timeline, AlertCard variants (confirmed/unverified/upcoming/expired), legend, stale/error/empty states, bilingual CAP details (Bangla primary + expandable `lang="en"` English), instruction block.
- [ ] Air Quality detail: AQI hero/scale, pollutants, 72 h chart + table, scale explanation, DoE/aqi.bd links.
- [ ] Preferences provider: theme, default/last location, favourites, visible hazards, validation + migration tests.
- [ ] Settings: appearance, location/favourites, hazard visibility, reset confirm, storage note.
- [ ] Overview honours favourites chips and hidden hazards.

**Day 4 gate**
- [ ] Timeline/state tests cover real 25 Dec state (5 expired, 0 active among latest 5), live active fixture (confirmed), stale/offline active fixture (unverified, no polygons), Update/Cancel chains, missing/invalid expiry, non-public status/scope, regional quake, air signal, combined, scoped copy.
- [ ] Browser: filters update URL and counts; flood filter shows FFWC state; official excludes signal/quake; favourites/default persist; settings reset works.
- [ ] Keyboard pass on filters/settings; axe serious/critical = 0; dark theme visual check.
- [ ] Commit + push.

## 5. Day 5 — 5 January 2027 — Completeness & PWA

- [ ] Earthquakes page final: regional/global tabs, region/magnitude/sort filters, URL sync, coverage caveat, links.
- [ ] Flood & River page final: honest FFWC explanation + official links + related CAP bulletins + helplines; explicitly no river readings and no GloFAS/discharge charts.
- [ ] Data Sources page final: status table, provider cards, licence register, last-verified date.
- [ ] 404, error boundary, loading skeletons, reduced-motion, install prompt/update toast.
- [ ] PWA manifest + icons + custom service worker via vite-plugin-pwa 2.0 `injectManifest` with required workbox peers/modules (`workbox-core/precaching/routing/strategies@7.4.1`); `/api/bmd-cap` NetworkOnly; update prompt; verify module-SW support across browsers or output IIFE.
- [ ] Offline last-good snapshots, offline banner, stale labels; clear local data clears caches.
- [ ] Responsive polish at 360, 390, 768, 1366, 1920; 44 px touch targets; optional print snapshot if time.

**Day 5 gate**
- [ ] Playwright offline: load online → offline → reload → shell renders, snapshots stale with original timestamps, no CAP from SW cache.
- [ ] All 9 routes final; every visible control works or is honestly disabled with reason.
- [ ] Build + first Lighthouse smoke; no horizontal overflow at 5 widths.
- [ ] Commit + push.

## 6. Day 6 — 6 January 2027 — QA & release candidate

- [ ] `npm run lint && npm run format:check && npm run typecheck && npm run test:coverage && npm run build && npm run test:e2e`.
- [ ] `node scripts/probe-sources.mjs` and `node scripts/check-docs.mjs` pass; evidence refreshed.
- [ ] Live production/preview checks for all integrated providers.
- [ ] E2E flows E2E-01…E2E-27 executed; failures fixed and re-run.
- [ ] Axe all routes light/dark desktop/mobile; manual keyboard + focus; reduced motion; 200% zoom.
- [ ] Lighthouse mobile + desktop recorded; budgets reviewed; bundle sizes reviewed.
- [ ] Security review: `npm audit`, gitleaks current tree + full history (default + custom Keenable/FFWC-header rules, redacted), client bundle secret grep, CSP/headers, external links, proxy limits, URL-query stripping in evidence scripts, no `dangerouslySetInnerHTML`.
- [ ] Screenshots at 360, 390, 768, 1366, 1920 saved to `docs/screenshots/`; visual review fixed weak spots.
- [ ] README complete; architecture-as-built note if changed; test report `docs/delivery/test-report.md` written with real numbers.
- [ ] Release candidate deployed; public URL verified in fresh context; smoke passed.
- [ ] Commit + push; tag `v1.0.0-rc.1` if appropriate.

**Day 6 gate:** zero P0/P1, all must-ship tests pass (or documented external outage), live probe core failures 0, public URL verified OR blocker documented with exact steps.

## 7. Day 7 — 7 January 2027 — Submission

- [ ] Before 12:00 PM: code freeze (P0 fixes only after); final deploy verified.
- [ ] Owner/agent confirms repo visibility satisfies submission rules; latest commit pushed.
- [ ] Demo recorded following `demo-script.md` + `shot-list.md`; real app footage; duration ≤ 60.0 s; audio/subtitles checked.
- [ ] Demo uploaded; link opens logged-out; URL added to README/report/checklist.
- [ ] Final live probe + production smoke; evidence committed.
- [ ] `submission-checklist.md` complete; `FINAL-AGENT-REPORT.md` complete with actual results.
- [ ] Owner performs submission form/entry by 6:00 PM internal target; confirm receipt before 11:59 PM Dhaka.
- [ ] Final commit + push; confirm `main` = `origin/main`.

## 8. Continuous guardrails

- [ ] Never commit secrets, `.env`, tokens, private headers or personal location data.
- [ ] Never bypass FFWC's protected API or use undocumented internal keys.
- [ ] Never show invented readings, fake alerts, fake station data or fake test results.
- [ ] Always label official / forecast / modeled / reported / derived items distinctly.
- [ ] Always push after a tested phase; no force pushes; preserve history.
- [ ] Before claiming completion, re-read `FINAL-AGENT-REPORT.md` against real command output.
