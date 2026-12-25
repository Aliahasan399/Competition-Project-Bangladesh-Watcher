# Test Plan — Bangladesh Watcher

**Prepared:** 25 December 2026  
**Applies to:** build week 1–7 January 2027  
**Status:** plan only. No application exists yet, so no app tests have been executed. Live API research tests were executed and are recorded in [api-test-results.md](../research/api-test-results.md).

## 1. Test objectives

1. Prove that every displayed value comes from a verified source and is labelled with the correct data type, time and freshness.
2. Prove the main user flows work in real browsers at mobile, tablet and desktop widths.
3. Prove the app stays honest and usable when a provider fails, the browser is offline, or the BMD CAP feed has no active alerts.
4. Prove the pure rules (time conversion, AQI bands, signal rule, timeline merge, freshness, nearest district) are correct and deterministic.
5. Provide reproducible evidence for the final report and competition judging.

## 2. Test levels and ownership

| Level | Tool | Runs in CI/local | Network | What it protects |
|---|---|---|---|---|
| Static checks | ESLint, Prettier check, `tsc --noEmit` | every gate | none | Syntax, types, formatting, import boundaries |
| Unit tests | Vitest | every gate | none | Pure functions, schemas, adapters with fixtures |
| Contract tests | Vitest + mocked `fetch` | every gate | none | Proxy, provider parsing, error classification, timeline builder |
| Geography checks | `scripts/check-geography.mjs` | every gate | none (bundled output) | Counts, P-codes, bounds, size budget |
| Live source probe | `scripts/probe-sources.mjs` | start of day + release gate | real | Provider availability, CORS, payload shape, evidence snapshot |
| Browser E2E | Playwright (Chromium desktop + mobile; WebKit/Firefox smoke if available) | every gate from Day 3 | dev/preview server; live data or deterministic routes | Routing, controls, state, persistence, offline, accessibility hooks |
| Accessibility | axe-core/playwright + manual keyboard pass | Day 3 onward | same as E2E | WCAG 2.2 AA practical compliance |
| Performance | Lighthouse CLI / Chrome trace | Day 5–6 | preview/production | Budgets in [system-architecture.md](../architecture/system-architecture.md) |
| Security review | manual checklist + `npm audit` + built-asset grep | Day 6 | none | No secrets in client, XSS surface, headers, dependency risk |

Deterministic tests never depend on live providers. The live probe is separate and never used as a substitute for unit/E2E coverage.

## 3. Planned npm scripts (created Day 1)

| Script | Command intent |
|---|---|
| `lint` | ESLint flat config over `src`, `server`, `api`, `scripts`, tests |
| `format:check` | Prettier check |
| `typecheck` | `tsc --noEmit` (app + server configs) |
| `test` | Vitest run (unit + contract) |
| `test:coverage` | Vitest run with V8 coverage summary |
| `test:e2e` | Playwright test against built preview |
| `verify:sources` | `node scripts/probe-sources.mjs` |
| `check:docs` | `node scripts/check-docs.mjs` |
| `check:geography` | `node scripts/check-geography.mjs` |
| `build` | Vite production build + typecheck where configured |

The final report records the actual scripts and outputs as implemented; if a script changes, the report uses the real one.

## 4. Unit and contract test matrix

### 4.1 Time and formatting (`lib/format/date.ts`)

| ID | Case | Expected |
|---|---|---|
| T-01 | Parse Open-Meteo naive local time `2026-12-25T11:15` with `utc_offset_seconds=21600` | `2026-12-25T05:15:00.000Z` |
| T-02 | Parse CAP ISO strings with `+00:00`, `Z`, offsets | Same instant, ISO UTC output |
| T-03 | Invalid or missing date | `null`/rejected field, never `Invalid Date` shown |
| T-04 | Format instant in `bn-BD` + `Asia/Dhaka` near midnight UTC | Correct Dhaka calendar day and Bangla month |
| T-05 | User in New York timezone viewing Dhaka data | Still displays Dhaka time/date (test with explicit TZ env) |
| T-06 | Rounding/units: PM2.5 9.54 vs 59.5 vs 180; wind 3.5; temp 23.3; mag 4.8 | Stable formatter output, no locale-dependent comma surprises |
| T-07 | Null reading | “তথ্য নেই”, not 0 or “NaN” |

### 4.2 Freshness (`lib/freshness.ts`)

| ID | Case | Expected |
|---|---|---|
| F-01 | Age 0, online | `fresh` |
| F-02 | Age exactly `freshForMs` | `fresh`; +1 ms → `aging` |
| F-03 | Age exactly `agingForMs` | `aging`; +1 ms → `stale` |
| F-04 | Offline with age 1 minute | `stale` (offline overrides age) |
| F-05 | Future fetchedAt (clock skew −30 s) | Clamped to fresh, no negative age display |
| F-06 | Per-provider thresholds | Weather 20/60, air 30/120, quakes 6/20, CAP 6/20 minutes |

### 4.3 AQI and air signal (`features/air/aqi.ts`)

| ID | Case | Expected |
|---|---|---|
| A-01 | US AQI boundaries: 0, 50, 51, 100, 101, 150, 151, 200, 201, 300, 301, 500, 600 | Correct band per US EPA range; >500 clamped to hazardous display, rule uses raw value |
| A-02 | `us_aqi` null, other pollutants present | Band null; no signal; page renders other values |
| A-03 | Current 120, next 24 h max 160 | One signal, `derivedLevel='unhealthy'` |
| A-04 | Current 180, next 24 h max 180 | One signal using current |
| A-05 | Current 90, hourly max 120 inside 24 h | No signal (below 151) |
| A-06 | Hourly max 180 at now + 24 h + 1 min | Excluded from window; no signal if nothing else qualifies |
| A-07 | Multiple hourly points ≥151 | Single alert, highest band in window |
| A-08 | Signal id/validity | Deterministic id with location + window start; validUntil = start + 24 h |
| A-09 | Text safety | Signal summary includes “সরকারি সতর্কতা নয়” and source link |

### 4.4 Weather adapter

| ID | Case | Expected |
|---|---|---|
| W-01 | Real captured Dhaka response | Correct current, 120 hourly, 5 daily, grid point 23.796133/90.38055, timezone offset 21600 |
| W-02 | Missing optional numeric variable | Null in that field; rest of payload accepted |
| W-03 | Out-of-range humidity 140 or wind −5 | Field set null (or schema error if required shape invalid); no crash |
| W-04 | Missing `current.time` / `hourly.time` | `ProviderError('schema')` |
| W-05 | HTTP 500 / 429 / network failure / 10 s timeout | Correct error code/retryable flag |
| W-06 | WMO codes incl. unknown 42 | Bangla label map fallback “অজানা অবস্থা” |
| W-07 | `is_day` 0/1/missing | false/true/null |

### 4.5 Air adapter

| ID | Case | Expected |
|---|---|---|
| Q-01 | Real captured CAMS global response | US AQI 180, PM2.5 59.5, PM10 61, grid 23.800003/90.399994, domain cams_global |
| Q-02 | Unit and field mapping | `pm2_5 → pm25`; nulls preserved |
| Q-03 | `domains=cams_global` always requested | URL assertion in fetch mock |
| Q-04 | No `daily` block | Normaliser does not expect one |
| Q-05 | Malformed JSON / timeout / 429 | Classified errors |

### 4.6 USGS adapter

| ID | Case | Expected |
|---|---|---|
| E-01 | Real captured weekly feed | 346 features accepted, metadata generated converted to ISO UTC |
| E-02 | First regional event | M4.8 Netrakona parsed; depth 10; lat 25.0111, lon 90.7791; distance from Dhaka 138.6 ± 0.2 km |
| E-03 | Feature missing magnitude / null geometry / bad time / bad coordinates | Feature skipped; valid features preserved |
| E-04 | Non-USGS URL in `properties.url` | Replaced with event page built from id if possible, else feature dropped |
| E-05 | `alert: "green"` vs null vs unknown | Mapped `'green'` vs null |
| E-06 | `tsunami: 1` | true |
| E-07 | Negative/zero depth allowed within bounds | Accepted (depth can be slightly negative in some catalogs) |
| E-08 | Region/bbox query date in UTC computed from Dhaka date | Query URL contains expected start/end (unit test with fixed clock) |

### 4.7 CAP proxy core (`server/`)

Fixture provenance: real RSS and CAP XML retrieved on 25 Dec 2026, sanitised of nothing (public data) and stored with capture URL/time in a fixtures README.

| ID | Case | Expected |
|---|---|---|
| C-01 | Real RSS + 5 CAP XML fixtures | 5 alerts complete; fields, areas, polygons, web URLs, times mapped; all expired; sorted feed order preserved |
| C-02 | CAP polygon parsing | 142 polygons in first item; pairs swapped lat,lon → lon,lat; rings closed; coordinates finite/in bounds |
| C-03 | One detail 500/timeout | 4 complete + 1 partial; partial has RSS title/fallback fields, no polygons; warning added |
| C-04 | RSS 500 / timeout | 502 envelope, `cap_upstream_unavailable`; no stack/body leak |
| C-05 | RSS oversized (>200 KB) or XML oversized (>600 KB) | Rejected with error/partial; fetch body reading aborts |
| C-06 | Malformed XML | No crash; item skipped/partial; warning |
| C-07 | Single vs array XML nodes (`area`, `polygon`, `info`) | Normalised correctly |
| C-08 | Hostile XML: script tag, external URL, 50k-char description, control chars | HTML not executed/returned as HTML; URL dropped/replaced with landing page; strings capped and cleaned |
| C-09 | Polygon cap exceeded | Truncated at 700 polygons/alert or 60k coordinates, warning included |
| C-10 | Non-GET method | 405 |
| C-11 | Success headers | `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`, `no-store` on error, `nosniff` |
| C-12 | Only `cap.bmd.gov.bd` URL allow-list | Foreign `web` or `link` values never returned |

### 4.8 Timeline builder

| ID | Case | Expected |
|---|---|---|
| L-01 | CAP temporal status: active, upcoming, expired, missing expiry, invalid expiry | active/upcoming/expired/unknown/expired (invalid treated safely) |
| L-02 | Real 25 Dec feed (5 expired) | 5 `official_bulletin` items, 0 official active; counts correct |
| L-03 | Active CAP + expired CAP + regional quake + air signal | Items typed/tagged correctly; CAP in official + weather; quake in earthquake; air in air_quality |
| L-04 | Type filter `official` | CAP only; not USGS, not air signal |
| L-05 | Type filter `weather` | CAP only; not quake/air |
| L-06 | Type filter `flood` | Empty array; page shows FFWC-specific state |
| L-07 | Range 24h/7d/30d/all | Applied to issuedAt; counts per chip computed before type filter, after range filter |
| L-08 | Quake 499 km vs 501 km; 29 days vs 31 days | Included vs excluded boundaries |
| L-09 | Same input order shuffled | Deterministic sort (issuedAt desc, id asc) and dedupe |
| L-10 | Air signal absent | No synthetic item |

### 4.9 Geography, distance, nearest district

| ID | Case | Expected |
|---|---|---|
| G-01 | Bundled location counts | 8 divisions, 64 districts, 507 admin-3; unique P-codes; parents valid |
| G-02 | All locations inside Bangladesh bounds | lat 20.4–26.8, lon 87.8–92.8 |
| G-03 | Bangla names | 8 divisions + 64 districts non-null, no duplicate/empty strings |
| G-04 | Dhaka, Chattogram, Rangpur, Sylhet, Barishal, Khulna, Mymensingh, Rajshahi | Present, district parents correct |
| G-05 | City corporations | 12 admin-3 entries typed `city_corporation`; upazilas typed `upazila` |
| G-06 | District GeoJSON | 64 features, size within budget, feature ids match location ids |
| G-07 | Nearest district: Dhaka point; Barishal point; Cox's Bazar point; ocean point | Expected district returned; max distance sanity |
| G-08 | Haversine vs known Dhaka–Chattogram (~216 km) | Within ±1 km |
| G-09 | Search “Bogura” and “Bogra” | Both return Bogura district |
| G-10 | Search “ঢাকা” | Returns Dhaka division/district |

### 4.10 Preferences and snapshots

| ID | Case | Expected |
|---|---|---|
| P-01 | Default prefs | theme system, no favourites, all hazards visible |
| P-02 | Invalid JSON / invalid schema / wrong version | Fallback defaults, no crash; valid fields kept where safe |
| P-03 | Favourites duplicates, invalid ids, >12 | Deduped, invalid removed, capped 12 |
| P-04 | Snapshot write/read/eviction | Max 5 location keys per provider; largest/oldest evicted deterministically; oversize payload skipped |
| P-05 | `initialDataUpdatedAt` from snapshot | Query refetches when online and stale |
| P-06 | Clear local data | Both keys and caches removed; defaults restored after reload |

**Coverage target:** ≥ 85% statements/functions on pure modules (`lib/`, `features/air/aqi.ts`, `features/alerts/buildTimeline.ts`, `server/bmdCapCore.ts`). UI components are covered by E2E and targeted unit tests; coverage is a guide, not a goal to game.

## 5. Browser E2E plan (Playwright)

### Projects

| Project | Viewport | Notes |
|---|---|---|
| `desktop-chromium` | 1366×900 | Primary flow suite |
| `desktop-wide` | 1920×1080 | Layout/screenshot + smoke |
| `tablet` | 768×1024 | Navigation + reflow suite |
| `mobile-360` | 360×844 | Full critical flow suite, touch, bottom nav, overflow check |
| `mobile-390` | 390×844 | Visual + smoke |
| Extra browsers (should) | WebKit/Firefox desktop + mobile smoke | If installed; otherwise record as not run |

### Deterministic route strategy

- By default E2E runs against the app with **live** providers where available; tests that assert values use response shape checks (timestamps valid, fields present) rather than brittle temperatures.
- Failure/offline tests use Playwright `context.route` / `page.route` to abort or return controlled errors for Open-Meteo/USGS/CAP endpoints. Recorded fixtures are used only for these controlled states and are clearly test-scoped.
- One tagged `@live` smoke suite calls real providers and the real `/api/bmd-cap` to verify end-to-end integration; it is allowed to fail only for external outages and the failure is recorded, never silently skipped.

### Scenario matrix

| ID | Flow | Steps | Assertions |
|---|---|---|---|
| E2E-01 | First load | Open `/` | H1, shell, SituationStrip, weather, air, alerts, flood source, map preview, timeline preview, source status visible; no console errors/page errors; no failed requests except expected; no horizontal overflow |
| E2E-02 | Location switch | Open picker → search “Rangpur” → select district | URL `?loc=` updates; top bar and all cards update; weather/air queries use Rangpur centroid; title/focus return to switcher |
| E2E-03 | Bangla + alias search | Search “ঢাকা”, “Chattogram”, “Chittagong”, “Bogura”, “Bogra” | Expected districts appear; keyboard arrows/Enter work; Escape closes dialog and restores focus |
| E2E-04 | Upazila selection | Pick district → expand upazila list → select a verified upazila | Selection label shows upazila; model-grid note visible; weather request uses upazila centroid; URL id is admin-3 P-code |
| E2E-05 | Favourite + watchlist | Favourite Dhaka and Rangpur; reload | Stars stay selected; Overview chips show both; removing from Settings updates Overview |
| E2E-06 | Default location | Settings → set default Rangpur; open `/` without `?loc` | Rangpur selected; opening `?loc=<Dhaka id>` still shows Dhaka |
| E2E-07 | Geolocation (granted) | Mock geolocation near Chattogram → click “আমার অবস্থান ব্যবহার করুন” | Chattogram district selected; no raw coordinates in localStorage or request URLs to app origin |
| E2E-08 | Geolocation (denied) | Deny permission | Non-blocking Bangla message, dialog stays usable, manual selection still works |
| E2E-09 | Map layers | Open `/map`; toggle earthquake layer off/on; click a district | Layer visibility changes; legend matches; district selection updates `?loc=`; reset view works; keyboard list alternative present |
| E2E-10 | Active CAP rendering | Route CAP to controlled active fixture with polygons | Polygon layer on; red/amber severity legend; active alert count and map polygons reflect fixture; card labels official |
| E2E-11 | Empty CAP state | Live or controlled expired-only feed | “No active alerts” message, recent bulletins listed as expired, no red alarm, no polygons drawn |
| E2E-12 | Alert filters | `/alerts` → click category chips, switch date ranges | URL params update; counts match visible cards; official excludes air signal/quake; flood shows FFWC state; reload keeps filters |
| E2E-13 | CAP details | Expand an official bulletin | Full description/instruction visible, `lang="en"`, original link opens in new tab with rel noopener; no HTML injection |
| E2E-14 | Weather page | `/weather` | Current values match API display rules; chart and table toggle contain same row count; forecast/model note visible; 5-day rows; source footer |
| E2E-15 | Air quality page | `/air-quality` | AQI band consistent with value; model note visible; all 6 pollutants handled including null; chart/table toggle; DoE + aqi.bd links |
| E2E-16 | Flood page | `/flood` | No river numbers; explanation visible; three FFWC links resolve (link check); related CAP bulletins labelled weather; helplines tel: links |
| E2E-17 | Earthquakes page | `/earthquakes` | Regional/global tabs; magnitude filter; sort; links to USGS; coverage caveat; distance shown for regional events |
| E2E-18 | Data sources | `/sources` | All live providers show real status/timestamps; FFWC marked not connected; licences/attribution visible; no fake last-sync time |
| E2E-19 | Settings + theme | Toggle light/dark/system; hide a hazard; clear data | Theme persists without flash after reload; hidden tile disappears/reappears; reset confirmation works; success messages announced |
| E2E-20 | Provider failures | Abort weather; 500 air; 403 quake; 502 CAP (separate cases) | Each affected card/page shows honest error + retry + official link; other providers remain live; no crash/blank page |
| E2E-21 | Offline reload | Load online → set offline → reload | Service worker serves shell; offline banner; snapshots show stale labels + original timestamps; no CAP/snapshot shown as fresh; retry disabled or explained |
| E2E-22 | PWA manifest/SW | Build preview; inspect manifest, icons, SW activation | Manifest valid (name, start_url, display, theme, icons); SW controls page after activation; update prompt path works on new build (manual test) |
| E2E-23 | 404 + links | Visit unknown route; click nav/cards across all pages | Bangla 404 with links; no broken internal links; no external link missing rel |
| E2E-24 | Keyboard-only | Tab through shell, picker, alerts, settings, map controls | Logical order, visible focus, activation with Enter/Space, no focus traps except dialogs, Escape works |
| E2E-25 | Reduced motion | Emulate reduced motion; load pages | No stagger/transform/flyTo animation; content complete |
| E2E-26 | 200% zoom / reflow | Set viewport 640×512 with zoom equivalent or 320 CSS px | No horizontal scrolling of content; primary actions visible |
| E2E-27 | Live contract smoke (@live) | Load all routes against real providers and real proxy | Real responses render; source times within expected bounds; CAP feed either active or empty-but-healthy; no console errors |

Every E2E test fails on any `console.error`, `pageerror`, or unexpected failed request; allowed external failures (for example blocked tile request in offline test) are explicitly whitelisted per test.

## 6. Accessibility test plan

- Automated: axe-core scan on all 9 routes + 404, in light and dark themes, at 1366×900 and 390×844. Target: 0 violations of impact serious or critical; moderate/minor triaged and recorded.
- Manual keyboard walk-through per page: skip link, tab order, focus visibility, dialogs, combobox, filters, map controls, chart table toggle, settings controls, reset confirm.
- Landmarks/headings snapshot check; `html lang="bn"`, English CAP blocks `lang="en"`.
- Touch target audit in mobile project: every interactive element bounding box ≥ 44×44 CSS px (or justified inline link exception per WCAG 2.2 target-size minimum).
- Contrast: verified palette pairs in design system; axe checks rendered states; spot-check disabled/placeholder/secondary text and alert badges.
- Screen-reader status checks: role/live regions exist for refresh, offline, save/reset, location change; error alerts have `role="alert"`.
- Reduced motion and 200% zoom/reflow as E2E-25/26.
- Record results in `docs/delivery/test-report.md` (created during build week) with counts, tool versions and route screenshots.

## 7. Performance test plan

- Lighthouse on the production preview/URL: mobile (default throttling) and desktop presets, for `/` and at least one detail route per hazard.
- Record: Performance, Accessibility, Best Practices, SEO scores; LCP, CLS, INP/TBT, total byte weight, initial JS/CSS gzip, font bytes, largest requests.
- Budgets from [system-architecture.md](../architecture/system-architecture.md): initial JS ≤ 220 KB gzip, CSS ≤ 35 KB gzip, district GeoJSON ≤ 500 KB raw, mobile LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, accessibility ≥ 95.
- Bundle check: `vite build` output table reviewed; route chunks exist for map/charts; no accidental full-library import.
- Map performance: measure with CPU 4× slowdown; layers render under 300 ms after load; no long task > 200 ms attributed to our code.
- Rate/caching check: network panel confirms no polling in background tab, no duplicate requests on mount, query dedupe works, manual refresh throttled.
- If a budget is missed, record the real number and fix the largest contributor; do not hide failures by removing the measurement.

## 8. Security and privacy test plan

- `npm audit --omit=dev` (and full audit) reviewed; no unresolved critical/high with reachable impact.
- Grep built client assets for `KEENABLE`, `x-ffwc-internal`, `apiKey`, `Bearer`, secret-shaped strings → none.
- Confirm `.env`, localStorage snapshot keys and repo history contain no secrets or raw personal location data.
- Proxy abuse checks: non-GET 405, oversized upstream, huge XML, malformed XML, SSRF impossible (fixed host), no upstream body in errors, timeouts enforced.
- XSS: import hostile fixture in CAP parser test; rendered text stays text; no `dangerouslySetInnerHTML` in codebase (grep).
- CSP/headers verified on preview with curl / browser console (no CSP violations); check external links rel; check mixed content (no http resources; legacy FFWC link is link-out only).
- Storage validation: corrupt preferences/snapshots are recovered; geolocation raw coords absent from storage/requests to own origin.
- Dependency/licence review: all runtime packages have compatible licences; font OFL notices kept; map attribution present.

## 9. Defect severity and release criteria

| Severity | Definition | Examples | Release rule |
|---|---|---|---|
| P0 | Data lie, security leak, unusable app | Fake alert/reading; secret in bundle; app crashes on load; official alert shown as derived/official mismatch | Must fix before any push/release |
| P1 | Core flow broken or misleading state | Location switch fails; alert filter wrong; offline shows “live”; proxy returns raw upstream error; mobile nav unusable | Must fix before release |
| P2 | Noticeable defect with workaround | Chart tick overlap at 360 px; missing skeleton; minor spacing; non-critical copy mismatch | Fix in Day 6 if time; record if not |
| P3 | Cosmetic | Tiny alignment, optional icon polish | Record in backlog only |

**Release gate for Day 6–7:** zero open P0/P1; all must-ship E2E tests pass (or documented external outage); lint, format, typecheck, unit tests, build pass; live probe has zero core failures; axe serious/critical zero; public URL verified.

## 10. Evidence storage

| Evidence | Location |
|---|---|
| Research live probe JSON + command | `docs/research/evidence/api-probe-latest.json` |
| Unit/contract output summary | `docs/delivery/test-report.md` + CI/terminal log excerpt |
| Playwright HTML/JSON results | local `playwright-report/` (git-ignored); summary copied into test report |
| Screenshots (real app) | `docs/screenshots/` (created during build; only non-personal data, default Dhaka location) |
| axe results | summary per route in test report; screenshots where useful |
| Lighthouse reports | `docs/delivery/lighthouse/` (HTML/JSON) |
| Final report | `docs/FINAL-AGENT-REPORT.md` |
| Live probe at release | refreshed `api-probe-latest.json` committed before final report |

## 11. Known limitations of testing

- Live provider tests depend on external networks and providers; an outage is recorded as an external failure, not hidden, and fallback behaviour is tested deterministically.
- Upazila-level model values are approximations from a grid cell; tests verify routing/display, not meteorological accuracy.
- Accessibility automation catches only part of WCAG; manual keyboard/screen-reader checks are recorded separately. A full screen-reader audit with NVDA/JAWS is desirable but may not be available in this environment; any gap is stated in the final report.
- Performance numbers depend on host, network and device; Lighthouse scores are recorded with date, URL and preset.
- No load/scale testing is planned because there is no custom backend under load apart from the cached CAP function; rate limiting is the host's and BMD's responsibility.
