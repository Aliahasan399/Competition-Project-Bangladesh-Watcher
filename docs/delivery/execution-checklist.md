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

## 1. Day 1 — 1 January 2027 — Foundation

**Start checks**
- [ ] Confirm Asia/Dhaka date is on/after 1 Jan 2027 and before 7 Jan 2027 11:59 PM.
- [ ] `git pull --ff-only`; `git status -sb` clean.
- [ ] `node scripts/probe-sources.mjs`; core failures = 0.
- [ ] Confirm hosting option with owner (Vercel preferred; Cloudflare alternative) or record blocker.

**Scaffold and tooling**
- [ ] Scaffold Vite + React + TypeScript 6.0.3 without overwriting `docs/`, `scripts/`, `.gitignore`.
- [ ] Install stack; check peer deps; record resolved versions; no forced overrides.
- [ ] Configure Tailwind v4 tokens, Fontsource fonts, base styles, focus and reduced-motion CSS.
- [ ] Configure ESLint, Prettier, Vitest, Playwright; npm scripts (`dev`, `build`, `preview`, `lint`, `format:check`, `typecheck`, `test`, `test:e2e`, `verify:sources`, `check:docs`, `check:geography`).
- [ ] Add `.env.example` (no secrets required), `vercel.json`, manifest/icon foundation, theme bootstrap script.

**Geography**
- [ ] `scripts/prepare-geography.mjs` downloads COD-AB, generates locations + simplified district/division GeoJSON + metadata.
- [ ] Add reviewed Bangla names + aliases for 8 divisions and 64 districts; compute missing centroids from polygons.
- [ ] `scripts/check-geography.mjs` passes counts, bounds, parents, P-codes, file budget.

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
- [ ] CAP proxy core + schemas + XML parsing + limits + tests with recorded real fixtures.
- [ ] Vite dev middleware for `/api/bmd-cap`; `api/bmd-cap.ts` function; local + preview 200 verified.
- [ ] Query hooks, keys, stale/refetch intervals, manual refresh throttle, freshness helper, snapshots + tests.
- [ ] Provider registry/descriptors with licence, attribution, limitation, link.

**Day 2 gate**
- [ ] Unit + contract tests pass (including partial CAP, malformed XML, oversized body, 405, timeout).
- [ ] Running app receives live weather, air, quakes, and same-origin CAP; no CORS/schema errors in console.
- [ ] `npm run build` passes; `node scripts/probe-sources.mjs` core failures = 0.
- [ ] Commit + push.

## 3. Day 3 — 3 January 2027 — Monitoring experience

- [ ] Location picker: search (Bangla/English/aliases), division chips, district list, upazila disclosure, favourite star, geolocation + privacy note, keyboard/focus.
- [ ] URL `?loc=` sync + saved default/last location.
- [ ] Overview live: SituationStrip, WeatherHero, AirQualityCard, AlertsCard, Map preview, Timeline preview, EarthquakeCard, FloodSourceCard, SourceStatusList.
- [ ] Map page: district polygons, selected highlight, regional quakes, active CAP polygons, layers, legend, reset, click-to-select, accessible list fallback.
- [ ] Weather detail page: current panel, model note, 48 h chart + table toggle, 5-day outlook, provenance.
- [ ] Every data card has KindBadge + SourceFooter; no placeholder values.

**Day 3 gate**
- [ ] Browser: switch Dhaka → Rangpur → Sylhet → one upazila; map click updates Overview; reload keeps location.
- [ ] Mobile 360/390 and desktop 1366 screenshots reviewed against design system; no overflow.
- [ ] Playwright smoke (location switch, map layer toggle) passes; axe serious/critical = 0 on `/` and `/map`.
- [ ] Commit + push.

## 4. Day 4 — 4 January 2027 — Alerts & personalisation

- [ ] `buildTimeline` + tests per api-contracts section 6.
- [ ] Alert Center: summary counts, chips, date ranges, URL sync, grouped timeline, AlertCard variants, legend, expand CAP details (`lang="en"`), flood empty state.
- [ ] Air Quality detail: AQI hero/scale, pollutants, 72 h chart + table, scale explanation, DoE/aqi.bd links.
- [ ] Preferences provider: theme, default/last location, favourites, visible hazards, validation + migration tests.
- [ ] Settings: appearance, location/favourites, hazard visibility, reset confirm, storage note.
- [ ] Overview honours favourites chips and hidden hazards.

**Day 4 gate**
- [ ] Timeline tests cover real 25 Dec state (5 expired CAP, 0 active), active fixture, regional quake, air signal, combined.
- [ ] Browser: filters update URL and counts; flood filter shows FFWC state; official excludes signal/quake; favourites/default persist; settings reset works.
- [ ] Keyboard pass on filters/settings; axe serious/critical = 0; dark theme visual check.
- [ ] Commit + push.

## 5. Day 5 — 5 January 2027 — Completeness & PWA

- [ ] Earthquakes page final: regional/global tabs, region/magnitude/sort filters, URL sync, coverage caveat, links.
- [ ] Flood & River page final: honest FFWC explanation + official links + related CAP bulletins + helplines.
- [ ] Data Sources page final: status table, provider cards, licence register, last-verified date.
- [ ] 404, error boundary, loading skeletons, reduced-motion, install prompt/update toast.
- [ ] PWA manifest + icons + custom service worker (vite-plugin-pwa injectManifest); `/api/bmd-cap` NetworkOnly; update prompt.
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
- [ ] Security review: `npm audit`, client bundle secret grep, CSP/headers, external links, proxy limits, no `dangerouslySetInnerHTML`.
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
