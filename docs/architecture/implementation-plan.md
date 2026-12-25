# Implementation Plan — Build Week 1–7 January 2027

**Prepared:** 25 December 2026 (Asia/Dhaka)  
**Competition deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Internal code freeze:** 7 January 2027, 6:00 PM Asia/Dhaka  
**Team:** one developer  
**Status today:** pre-build research, live API audit, architecture and design complete; Pre-Build Final Closeout done (25 Dec 2026). No product feature code has been written, respecting the competition rule against building before 1 January 2027.  
**Final closeout companions:** [build-readiness.md](../delivery/build-readiness.md) (final seven-day confirmation, P0/P1/P2 priorities, Node 24 readiness, deployment access, probe/test commands, emergency fallbacks) · [cap-state-machine-test-spec.md](../delivery/cap-state-machine-test-spec.md) (CAP-SM-01…27) · [PRE-BUILD-FINAL-CLOSEOUT.md](../PRE-BUILD-FINAL-CLOSEOUT.md).

## 1. Scope lock

### Must ship (the MVP promise)

1. Bangla-first responsive PWA shell with 9 working routes: Overview, Map, Alerts, Weather, Flood & River, Air Quality, Earthquakes, Data Sources, Settings.
2. COD-AB **only** location registry (8 divisions, 64 districts, 507 admin-3 units), canonical P-codes, capitals crosswalked via `adm*_srcid`, point-on-surface fallback for 1 division + 8 districts + 69 missing/5 duplicated admin-3 units; English + Bangla search; reviewed Bangla names for divisions/districts; district favourites; explicit-geolocation nearest district.
3. Live Open-Meteo weather page + overview card with forecast/model badges, 48-hour chart + table, 5-day outlook.
4. Live Open-Meteo/CAMS modeled air quality page + overview card with AQI scale, pollutants, 72-hour forecast, model caveat, derived signal rule.
5. Live USGS regional + global earthquake feeds with filters, distance from selected district, coverage caveat.
6. Live BMD CAP official alerts through `/api/bmd-cap` proxy: bilingual `<info>` parsing (prefer `bn-bd`), `resolveCapAlerts` state machine, **active_confirmed only when feed is live/fresh and CAP status/msgType/scope/timing pass**, unverified/stale treatment, scoped latest-five copy (never “no warnings nationwide”), expired recent bulletins, polygons only for confirmed active.
7. Unified Alert Center merging official CAP alerts (confirmed/unverified/upcoming/expired), reported USGS events and model air signals, with category + date filters, scoped counts, honest flood empty state, legend.
8. Leaflet map with selectable district layer, `active_confirmed` CAP polygons only while feed is live, regional earthquake markers, legend, layer toggles, accessible list fallback.
9. Flood & River source page: honest FFWC explanation + official links + related CAP rain/wind bulletins; no fabricated readings; **GloFAS discharge not shown** (rejected in Audit 02).
10. Data Sources page: live provider status, licences, attribution, limitations, link-outs.
11. Settings: theme, default district, favourites, hazard visibility, clear local data, install app; persisted locally.
12. PWA shell cache, offline banner, last-good snapshots with original timestamps and stale states.
13. Honest error, empty and stale states for every provider; source footer on every data card.
14. Automated tests: unit/contract (Vitest), E2E + accessibility (Playwright + axe), live source probe, production build.
15. Deployment to a public URL with serverless function; README, docs, demo video, final report.

### Should ship if time allows (in this order)

1. Manual refresh throttle + visible refresh result announcement.
2. Upazila selection in the location picker under districts (with model-grid note).
3. Install-app prompt handling and update-available toast.
4. Dark-mode screenshot pass and contrast check.
5. Per-hazard tile visibility in Settings applied to Overview.
6. Downloadable/printable “today snapshot” for the selected district (print CSS only, no PDF library).

### Not in build week

- FFWC ingestion (access request drafted, not sent), GloFAS/Open-Meteo Flood API integration (rejected: wrong-cell selection at 6/8 COD-AB points, modeled discharge is not water level), BMD USF ingestion, aqi.bd ingestion, DDM AWARE scraping.
- Accounts, database, push notifications, server APIs beyond `/api/bmd-cap`.
- Full English UI toggle (UI is Bangla-first; source names/official text remain English; dictionary keys kept ready).
- Lightning/fire/road/dengue modules.
- Payment, ads, institutional tiers.

If a should-ship item threatens a must-ship item, drop it without discussion.

## 2. Day-by-day plan

### Day 0 — Pre-build (25 December 2026) — DONE

- Date/time check in Asia/Dhaka; confirmed before the build window.
- Environment: Node v26.5.0, npm 11.17.0, Python 3.12.10, Git 2.55, gh 2.106.1, account `Aliahasan399`.
- Five research docs, live probe script + evidence, architecture docs, design system, this plan.
- Added Keenable Web Search MCP globally in OpenCode and verified it (research aid only; not a runtime dependency).
- Commit `004bc65` (research/API audit) pushed; architecture docs committed separately at the end of this batch.
- **Pre-Build Audit 02:** added `probe-flood.mjs`, `audit-geography.py`, CAP bilingual evidence and security guards (commit `90432dd`); docs/contracts/report updated before build window.

### Day 1 — 1 January 2027: Foundation

**Goal:** a deployable, styled, route-complete shell with geography ready. No dead controls.

Tasks:

1. Re-run date check and `node scripts/probe-sources.mjs`; verify source status has not changed.
2. Scaffold Vite 8 + React 19 + TypeScript 6.0.3 project in the repository root (keep existing `docs/`, `scripts/`, `.gitignore`; do not overwrite history).
3. Install the exact stack from [system-architecture.md](system-architecture.md) using [dependency-compatibility.md](dependency-compatibility.md): TypeScript **6.0.3** (not 7.x), `react-router@8.5.5` only (import `RouterProvider` from `react-router/dom`; other APIs from `react-router`), explicit `react-is@19.3.1`, `vite-plugin-pwa@2.0.0` with required `workbox-build@7.4.1` + `workbox-window@7.4.1` + SW Workbox modules, `@types/node@24.19.5`, no `@vercel/node`, no `--force`/`--legacy-peer-deps`. Set `engines.node >=22.22.0`; use Node 24 LTS on the host. Confirm peers and record resolved versions; if a package fails, choose the nearest compatible version and note it.
4. Configure ESLint 10 flat config, Prettier, `npm` scripts: `dev`, `build`, `preview`, `lint`, `format:check`, `typecheck`, `test`, `test:coverage`, `test:e2e`, `verify:sources`, `verify:flood`, `check:docs`, `check:consistency`, `check:geography`, `check:security`. TS 6 config: `moduleResolution: bundler`, no `baseUrl`, explicit `types: ["vite/client", "vite-plugin-pwa/client"]` for app and `["node"]` for server; strict + noUncheckedIndexedAccess; no deprecated options or `ignoreDeprecations`.
5. Implement design tokens and Tailwind v4 entry (`src/app/styles.css`), fonts via Fontsource, base typography, focus styles, reduced-motion styles.
6. Build `scripts/prepare-geography.mjs` + `scripts/check-geography.mjs` from **COD-AB only** (GeoJSON zip + XLSX): canonical P-codes from `bgd_admin1/2/3.geojson`; capitals matched via `adm*_srcid` (capitals misuse `adm*_pcode` for source IDs); unique capital only if point-in-polygon passes, else Turf `pointOnFeature` + point-in-polygon; **no geoBoundaries geometry**. Generate `bd-locations.json`, simplified `bd-districts.geojson`/`bd-divisions.geojson`, `geography-meta.json`; add reviewed Bangla names + aliases for 8 divisions and 64 districts. Baseline pre-build audit: `python scripts/audit-geography.py` → [geography-audit-latest.json](../research/evidence/geography-audit-latest.json) (8/64/507; missing/duplicate 1 / 8 / 69+5).
7. Implement app shell: providers, error boundary, router with 9 routes, sidebar (desktop), top bar + mobile nav, theme bootstrap script; pages initially render real layout shells with `StatePanel` “তথ্য লোড হচ্ছে” states, no fake numbers.
8. Implement UI primitives: `Button`, `Card`, `KindBadge`, `FreshnessPill`, `SourceFooter`, `StatePanel`, `Skeleton`, `Metric`, `SegmentedControl`, `Dialog/Sheet`.
9. Create `vercel.json`, `api/bmd-cap.ts` stub sharing handler contract (or defer function implementation to Day 2 while keeping deploy config); add `.env.example` and `public/` icon/manifest placeholders using real brand SVG.
10. First preview deploy attempt. If hosting auth is unavailable, record the blocker and continue; set a reminder to ask the owner in the Day 1 status commit.

**Exit tests (must pass before push):**

- `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test` (foundation tests), `npm run check:geography`.
- Open the dev app in a browser: all 9 routes render, mobile nav opens/closes with keyboard, theme toggle works without flash, 360 px and 1366 px show no horizontal overflow.
- Geography tests confirm 8/64/507 counts, unique canonical P-codes, parents resolve, valid bounds, 12 city corporations, every representative point inside its own polygon, missing/duplicate fallback cases present, correct Dhaka district ID, file size within budget.
- Commit and push (`day 1: scaffold app shell and geography` or similarly plain message).

**Expected blockers:** peer resolution/npm install, React Router v8 import path (`react-router/dom`), TS 6 `types` defaults and CSS side-effect declaration, COD-AB simplification size, PWA module-SW browser support (fallback IIFE), hosting auth. Use [dependency-compatibility.md](dependency-compatibility.md) first.

### Day 2 — 2 January 2027: API integration and data layer

**Goal:** live, validated, normalised data from all core providers, testable in isolation.

Tasks:

1. `lib/providers/http.ts`: timeout (10 s), error classification, JSON fetch, provider-specific headers, no retries inside adapter (Query retries once).
2. Open-Meteo weather adapter + Zod schema + normaliser + tests (real captured fixture + null/out-of-range cases + local-to-UTC conversion).
3. Open-Meteo air adapter + AQI bands + signal rule + tests.
4. USGS adapter (global weekly + regional 90-day) + tests (bad feature skipped, ms timestamps, distance helper).
5. `server/bmdCapCore.ts`, CAP/RSS schemas, XML parsing with **both `en-us` and `bn-bd` info blocks**, `primaryInfoLanguage` selection, `msgType`/`status`/`scope`/`references` normalisation, limits/allow-lists, partial-detail rule, handler tests with recorded real RSS + CAP fixtures (per-info polygons 71/313/1/14/106, not doubled); Vite dev middleware + `api/bmd-cap.ts` (typed with `@types/node`, no `@vercel/node`); verify locally and (if deployed) on preview.
6. Implement `features/alerts/capState.ts` (`classifyCapFeed`, `resolveCapAlerts`) with the full state matrix and unit tests per [cap-state-machine-test-spec.md](../delivery/cap-state-machine-test-spec.md) CAP-SM-01…CAP-SM-27 (bilingual, Update/Cancel references incl. out-of-feed/missing references → reference-incomplete Update never confirmed, conflicting duplicate quarantine, expiry boundaries, feed stale/offline/error/empty, active_confirmed vs active_unverified, no false all-clear).
7. React Query hooks for all providers, query keys, stale/refetch intervals, freshness helper + tests, manual refresh throttle, last-good snapshot persistence + tests (CAP snapshot re-resolved at render; never treated as confirmed).
8. First live browser verification of direct providers and proxy; record real console/network results.
9. Data-source registry/descriptors with licences and limitations (used by `/sources`); include FFWC link-out, GloFAS rejected note and BMD CAP latest-five limitation.

**Exit tests:**

- Unit/contract suite green, including proxy error cases (timeout, 502, oversized, malformed XML, partial CAP), bilingual info parsing, and `resolveCapAlerts` state matrix.
- `npm run build` green; preview/dev server returns live weather, air, quakes and CAP JSON through the app's own adapters.
- Browser network tab shows CAP same-origin 200, Open-Meteo/USGS direct 200; no CORS/schema errors. Live CAP state (currently 0 active among 5 expired) renders scoped copy, no polygons.
- Simulated offline/failed routes produce classified errors, not crashes.
- Commit and push (`day 2: wire live data providers` etc.).

**Expected blockers:** XML single vs repeated nodes (info/area/polygon/references), CAP polygon size caps, Open-Meteo timezone parsing, Node/Vercel function typing, PWA peer setup. Timebox each to 45 minutes before a documented fallback.

### Day 3 — 3 January 2027: Monitoring experience

**Goal:** a live Overview and Map that already tell the product story.

Tasks:

1. Location picker dialog: search (Bangla/English/aliases), division chips, district list, upazila disclosure, favourite star, geolocation button + privacy note; URL `?loc=` sync; focus trap and keyboard tests.
2. Overview page live: SituationStrip, WeatherHero (24 h mini chart), AirQualityCard (AQI band), AlertsCard, Map preview, Timeline preview, EarthquakeCard, FloodSourceCard, SourceStatusList.
3. MapCanvas + MapPage: local COD-AB district GeoJSON, selected district highlight, regional earthquake layer, `active_confirmed` CAP polygon layer only when feed is live, layer panel/toggles, legend, reset view, district click-to-select, accessible list fallback.
4. Weather detail page: current readings, model note, 48 h chart with table toggle, 5-day outlook, provenance.
5. Source footer + kind badges applied consistently; verify every number has provenance.

**Exit tests:**

- Browser: select Dhaka → Rangpur → Sylhet → Netrakona area (upazila via Khulna? choose a verified upazila from data) and observe all panels update; reload preserves via URL; map selection updates Overview.
- All five hazard areas visible on Overview; no placeholder text; FFWC panel links valid.
- Mobile 360/390 and desktop 1366 screenshots reviewed against design system; no overflow.
- Playwright smoke for location change + map layer toggle passes; axe has no serious/critical issues on Overview/Map.
- Commit and push (`day 3: live dashboard and district map` etc.).

**Expected blockers:** district GeoJSON size/rendering speed, Leaflet marker/polygon typing, Bangla search normalisation, Overview data loading states. Cut map polish before cutting correctness.

### Day 4 — 4 January 2027: Alert Center and personalization

**Goal:** the differentiated unified timeline and preferences are fully functional.

Tasks:

1. `buildTimeline.ts` implementing [api-contracts.md](api-contracts.md) sections 5–6 with tests: `resolveCapAlerts` states, confirmed/unverified/upcoming/expired, USGS 500 km/30 days, air signal, dedupe, scoped counts, range/type filters, flood empty state.
2. Alert Center UI: scoped summary counts (§5.3 copy), filter chips + date range with URL sync, grouped timeline, AlertCard variants (confirmed/unverified/upcoming/expired), legend, empty/error/stale states, bilingual CAP details (Bangla primary, expandable English block with `lang="en"`), instruction block.
3. Air Quality detail page: AQI hero/scale, pollutants, forecast chart with table, scale explanation, links to DoE and aqi.bd, licence note.
4. Preferences provider: theme, default location, last location, favourites (max 12 districts), visible hazards; persistence + migration tests; corrupt storage recovery.
5. Settings page: appearance, location/favourites, dashboard hazard visibility, local data reset with confirmation, install placeholder if event not yet wired.
6. Overview respects hidden hazards and favourites chips.

**Exit tests:**

- Timeline/state tests cover the real 25 Dec state (5 expired, 0 active among latest 5), synthetic active CAP with live feed (confirmed), active CAP with stale/offline feed (unverified, no polygons), Update/Cancel reference chains, missing/invalid expiry, non-public status/scope, regional quake, air signal, combined set, and exact scoped copy (no all-clear).
- Browser: filters update URL and counts consistently; flood filter shows FFWC state; official filter excludes model signal and earthquake; reload preserves filters; favourites persist after reload/new context with storage state; default location works.
- Keyboard-only pass on Alert Center filters and Settings; axe no serious/critical.
- Visual check dark theme on Overview/Alerts/Settings.
- Commit and push (`day 4: unified alerts and preferences`).

**Expected blockers:** CAP detail expansion layout on mobile, auto-refresh re-render focus loss on timeline (ensure focus stability), URL filter edge cases. Drop expandable animation if it costs stability.

### Day 5 — 5 January 2027: Product completeness and PWA

**Goal:** all routes finished, mobile refined, offline honest.

Tasks:

1. Earthquakes page: regional/global tabs, filters (region, magnitude, sort) URL-synced, event cards, distance, coverage caveat, USGS links.
2. Flood & River page final: explanation, official link cards, CAP rain/wind related bulletins, helplines; explicitly no river readings and no GloFAS discharge charts.
3. Data Sources page final: live status table + provider cards + licence register + last-verified date; wire latest probe date from a constant updated by the probe script if simple.
4. Settings install-app flow + update toast; finish secondary states (404, error boundary, loading skeletons everywhere, reduced-motion).
5. PWA: manifest, icons (192/512/maskable/apple-touch), custom service worker via vite-plugin-pwa 2.0 injectManifest with required workbox peers/modules — precache app shell/static assets, navigation network-first fallback, `/api/bmd-cap` NetworkOnly, no external API caching; update prompt; verify module-SW browser support or switch SW output to IIFE.
6. Offline experience: last-good snapshot seeding, persistent offline banner, per-card stale labels, “clear local data” removes caches; test offline via Playwright context.
7. Responsive polish at 360, 390, 768, 1366, 1920; fix layout issues; check all tap targets.
8. Optional should-ship: print snapshot or install prompt if not done.

**Exit tests:**

- Playwright offline test: load app online → go offline → reload → shell renders from SW, snapshot cards show stale/offline labels and original timestamps, no CAP response served from SW cache.
- All 9 routes have final content and no placeholder/disabled decorative controls; every button/link either works or is properly disabled with reason.
- Build preview + Lighthouse smoke (first run, expect fixes); mobile screenshots reviewed.
- Commit and push (`day 5: finish pages and offline mode`).

**Expected blockers:** service worker caching too aggressively during development (use dev SW disabled), precache size, stale build after deploy, offline hydration bugs. Keep the SW simple; do not cache external requests.

### Day 6 — 6 January 2027: QA, performance, security and release candidate

**Goal:** release candidate passes all gates with evidence.

Tasks:

1. Full deterministic test run: lint, format check, typecheck, unit/contract tests with coverage summary, production build, Playwright E2E across desktop + mobile projects.
2. Live API probe re-run; verify every integrated provider in the running preview (status, timestamps, data rendered).
3. E2E flows: first load, location switch + search + favourites persist, upazila select, map select/layers, alert filters + URL, each detail page, settings reset, offline, provider failure fallbacks (route interception), 404, 404-free internal links, zero console errors.
4. Accessibility: axe on all routes light + dark at desktop and mobile; manual keyboard pass; focus trap; contrast spot-check; reduced motion.
5. Performance: Lighthouse (mobile + desktop) on deployed preview, record LCP/CLS/INP/TBT; inspect bundle sizes, lazy loading; fix regressions (geometry, fonts, JS).
6. Security review: dependency audit, CSP/headers check, no secrets in bundle/logs, external links, storage validation, proxy limits re-check.
7. Visual regression: screenshots at 360, 390, 768, 1366, 1920 for key pages into `docs/screenshots/`; review yourself against design system and fix weak spots.
8. Update README fully (features, screenshots, stack, architecture, sources, setup, env, tests, deployment, limitations, privacy, licence, attribution, monetisation, roadmap, acknowledgements); create/update docs as needed.
9. Deploy release candidate; verify public URL from a fresh browser context; re-run smoke on production.

**Exit criteria:**

- All quality gates pass or every exception is explicitly recorded in the final report with impact and mitigation.
- No P0/P1 bug open; no broken link or dead primary action; no fake data.
- Live public URL verified; if hosting is still blocked, final report marks it pending and provides exact steps.

### Day 7 — 7 January 2027: Submission preparation

**Goal:** freeze code early, produce demo and submit with buffer.

Tasks:

1. **Before 12:00 PM:** final code freeze except P0 fixes; final deploy; verify URL, repo access/visibility (owner action), latest commit pushed.
2. Record the one-minute demo using real running app at 1920×1080 (or 1440×900 scaled): follow `docs/delivery/demo-script.md` and `docs/delivery/shot-list.md`. Use real live data; if CAP has zero confirmed active alerts among its latest five, show the honest scoped “latest-five feed has no active alert” state + recent expired bulletins and the M2.5+ earthquake marker (if still in feed); never mock an emergency warning or claim there are no warnings nationwide in the final cut.
3. Edit video: 1920×1080 MP4, clean audio or captions, legible Bangla/Latin text, no dead time; upload to the required platform (owner account action) and set link access. If an AI-generated intro is used, it must not depict fake app UI; real capture is mandatory. Any video/3D generation follows the owner's Kaggle workflow, but is optional and must not delay the real demo.
4. Final live probe + production smoke; save evidence.
5. Complete `docs/delivery/execution-checklist.md` and `docs/FINAL-AGENT-REPORT.md`; include real scores only for criteria with evidence; mark Telegram poll and community voting as owner actions not completed unless they genuinely happen.
6. **Before 6:00 PM:** submit repository/live link + demo link + required details (owner action or confirmed automation). **Before 11:59 PM:** confirm submission received; keep a buffer.

## 3. Daily working rhythm

1. **Start:** date check, `git status`, `node scripts/probe-sources.mjs`, skim open risks.
2. **Build in vertical slices:** data → model → UI → test. No page left with fake numbers “for later”.
3. **Test as you go:** unit tests for pure logic; browser check for every visible flow; axe on new routes.
4. **End of day:** `npm run lint && npm run typecheck && npm run test && npm run build`; update docs; commit with a plain descriptive message; `git push`; verify `git status -sb`.
5. **Do not** start a new day with failing tests from yesterday; fix or revert first.

## 4. Branching and commit policy

- Work on `main` only (single developer, small repo), or short-lived `day-N` branches merged by fast-forward. Never force-push. Never rewrite pushed history.
- Commit per coherent change, not per file. Push at least once per completed phase and at the end of each day.
- Commit messages: plain, lowercase, human: `add weather adapter`, `wire live dashboard cards`, `fix mobile nav overlap`, `write test plan and demo script`. Avoid noisy robotic prefixes everywhere; a few conventional prefixes are fine if natural.
- No secrets, `.env` files, raw huge datasets, screenshots with personal location data, or generated junk in Git. Keep evidence compact.
- Tag release candidates and final submission if useful: `v0.1.0`, `v1.0.0`.

## 5. Verification gates by phase

| Phase | Gate | Evidence |
|---|---|---|
| Foundation | build + lint + typecheck + geography validation + shell browser check | command output, screenshot |
| Data layer | contract tests + real live requests through app + proxy tests | test output, network notes, probe evidence |
| Monitoring UX | location/map/dashboard E2E smoke + responsive screenshots | Playwright output, screenshots |
| Alerts/prefs | timeline unit tests + filter/persistence E2E + keyboard/axe | test output, axe report |
| Completeness/PWA | offline E2E + all-route functional audit + build | Playwright offline result, link audit |
| QA | full suite, Lighthouse, live probe, security audit, production smoke | docs/delivery/test report, screenshots, JSON |
| Submission | URL checks, demo link, checklist, final report | links, report |

## 6. Timeboxing and cut rules

- Any single blocker gets 45 minutes. Then choose: documented alternative, simpler subset, or explicit deferral in the final report.
- If Day 2 slips by half a day: cut `should ship` items only. If it slips by a full day: simplify Earthquake page to one regional feed + list (still real), remove PWA update toast, keep offline banner + shell cache minimal.
- Never cut: source footers, kind badges, honest FFWC state, error/empty states, accessibility labels, live API verification, tests for core logic.
- Never add: new hazards, auth, database, chart libraries beyond Recharts, animation libraries, component kits.

## 7. Owner actions (cannot be completed by the agent alone)

| Action | When | Why |
|---|---|---|
| Confirm hosting account (Vercel recommended; Cloudflare alternative) or provide CLI auth | Before Day 1 deploy | `/api/bmd-cap` needs a serverless function for live official alerts |
| Decide repository visibility (currently private) and make public before submission if required | Day 6–7 | Judges need to open repo link; do not expose before ready if private preferred |
| Participate in Telegram poll and invite genuine community votes | Before deadline | 10 points across two criteria; cannot be simulated |
| Upload demo video to the required platform/account and copy public link | Day 7 | Submission needs a video link; recording/editing can be automated locally |
| Submit the final form/entry with repo + live + demo links | Before 11:59 PM, 7 Jan 2027 | Only the participant can submit |
| Optional: review and send the prepared FFWC access-request email (or authorise the agent to send it) | Before or after build week | Could unlock authorised river data; draft is `docs/research/ffwc-access-request-email.md`; not sent yet |

## 8. Deliverables at the end of build week

- Working deployed app + GitHub repository with meaningful history.
- Complete source code with no `any` escapes or ignored type errors.
- Test suites and saved evidence (unit, E2E, axe, Lighthouse, live probe, screenshots).
- Updated README, architecture-as-built note if anything changed, data-source audit refresh, test report, demo script + shot list, demo video link, final agent report, submission checklist.
