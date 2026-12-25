# Technical & Delivery Risk Register

**Prepared:** 25 December 2026  
**Scope:** Pre-build assessment for the 1–7 January 2027 competition build window  
**Scale:** Likelihood (L) and impact (I): Low / Medium / High. Score is a conversation aid, not a probability model.

## 1. Risk register

| ID | Risk | L | I | Mitigation | Early warning signal |
|---|---|---|---|---|---|
| R-01 | FFWC river/flood data stays gated, leaving the flood module without live readings | High | High | Treat as a known product boundary, not a coding problem. Build an honest Flood & River source panel with links to FFWC; never scrape private endpoints or fake levels. Pursue written API access and document the request. | No documented endpoint by 2 Jan; probe still returns 403 |
| R-02 | BMD CAP feed changes shape, goes down, or has no active alerts during judging | Medium | High | Zod-validate RSS and CAP XML; cap item count; proxy with 5-minute cache; show “no active alerts” and recent expired bulletins separately; always link to BMD CAP. Re-probe daily and keep recorded real fixtures for tests. | Feed non-200, unparsable XML, expiry formats missing, CORS change |
| R-03 | CAP polygons are very large and slow the map on mobile | Medium | Medium | Render polygons only for active or explicitly selected alerts; simplify rings for display while preserving closure; lazy-load the map and cap GeoJSON size. | Initial map payload over ~300 KB or long main-thread tasks |
| R-04 | A judge or user reads modeled weather/air quality as local sensor readings | Medium | High | Permanent type badges and plain Bangla notes: “মডেল পূর্বাভাস, স্থানীয় সেন্সর নয়”. Show grid note (~45 km CAMS), source time and fetch time separately. Air-quality page explains US EPA scale. | Screenshot review finds any unlabeled model number |
| R-05 | Open-Meteo free tier is non-commercial and rate-limited | Medium | Medium | MVP stays non-commercial, single selected location, 10–15 minute cache, no background polling. Monetisation proposal budgets a paid plan before any commercial launch. | Call volume approaches 1,000/day or terms change |
| R-06 | Deployment needs authorisation (Vercel/Cloudflare/etc.) which may not be available | Medium | High | Choose Vite + same-origin serverless function architecture; keep a Cloudflare Pages Functions alternative and a locally testable proxy. Prepare deploy config and ask owner to authenticate early. | No host token/CLI session by 31 Dec; deploy blocked on 1 Jan |
| R-07 | Low-bandwidth/mobile performance degrades because of map, charts and fonts | Medium | Medium | Route-level code splitting; lazy-load Leaflet and Recharts; subset fonts (Bangla/Latin) with `font-display: swap`; compress and simplify district geometry; test on throttled network and 360 px viewport. | LCP > 2.5 s on mobile profile; initial JS > 250 KB gzip |
| R-08 | Service worker serves stale HTML or hides fresh alerts | Medium | High | Network-first for navigation and API data; cache-first only for hashed static assets; update prompt and skipWaiting strategy; always show source timestamp and stale banner; never cache CAP responses in the service worker. | Users see old build after deploy; timestamps absent offline |
| R-09 | Mis-parsed local timestamps shift readings by 6 hours | Medium | High | Attach `utc_offset_seconds` from Open-Meteo responses; parse CAP ISO timestamps as UTC; format all UI in `Asia/Dhaka` using `Intl`; unit-test date boundaries (midnight, month end). | Tests fail around 00:00 Dhaka or events show future times |
| R-10 | Admin names/P-codes/centroids mismatch or missing | Medium | Medium | Use COD-AB P-codes as canonical keys; compute missing centroids from polygons and validate within Bangladesh bounds; reviewed Bangla table for 8 divisions + 64 districts; never invent upazila Bangla names. | District count ≠ 64; centroid outside country polygon |
| R-11 | Untrusted provider text creates XSS or layout breakage | Low | High | Never use `dangerouslySetInnerHTML`; React text rendering only; strip control characters; cap text length; URL allow-list for source links; CSP; validate response schemas. | Any external HTML rendered; unexpected script tags in fixtures |
| R-12 | Scope creep: nine pages + PWA + map + charts in seven days by one developer | High | High | Freeze MVP scope in the implementation plan. Build vertical slice first: location → weather → dashboard → alerts → map. Defer BMD USF, FFWC, accounts, push notifications, extra hazards. | By end of 3 Jan dashboard still not using live data |
| R-13 | Network-dependent tests are flaky or accidentally pass on mocks | Medium | Medium | Separate deterministic unit/E2E tests (recorded real fixtures, route interception) from live contract checks (`probe-sources.mjs`); CI runs deterministic suite; live checks run manually and before submission. | Tests fail only when offline; no fixture provenance |
| R-14 | Accessibility regressions in charts, map and Bangla contrast | Medium | Medium | Use semantic landmarks, labelled controls, keyboard-operable location picker and filters, table/list alternatives for charts, visible focus, 44 px touch targets, axe + keyboard pass, contrast checks on both themes. | axe violations; controls only respond to mouse |
| R-15 | Legal/licence breach from reusing FFWC, AWARE, aqi.bd or map tiles | Low | High | Only integrate sources with verified terms. Link-out the rest. Register attribution in Data Sources page and README. Re-check before making repository public. | Data copied without licence or attribution |
| R-16 | Competition rule breach: building before 1 January 2027 | Low | High | This repository only contains research, evidence and planning before 1 Jan. Product code starts in the official build window. Keep commit history as evidence. | Any `src/` app feature committed before 1 Jan 2027 |
| R-17 | Human-sounding code/documentation still reads as generic AI output | Medium | Low | Small focused modules, project-specific naming, comments only for non-obvious decisions, honest limitations, no buzzword padding, no invented metrics. | Reviewer cannot explain why a feature exists |
| R-18 | Losing work or polluting Git history | Low | Medium | Small commits per phase, conventional/plain messages, push after each verified step, no force push, no secret commits, `.gitignore` before app scaffold. | Uncommitted work across sessions; secret appears in diff |
| R-19 | Time-sink from optional research platforms (NotebookLM/ChatGPT/Claude) | Medium | Low | Use them only if already accessible; otherwise continue with primary sources. Handoff prompts are prepared in [ai-research-handoff-prompts.md](ai-research-handoff-prompts.md). | Waiting on external AI access instead of building |
| R-20 | “No active alerts” or zero earthquakes is misread as an error | Medium | Low | Distinct empty states explain what was checked, the time window and threshold, and link to the official source. Tests cover the empty-feed case using the real 25 Dec CAP state. | UI shows a generic error when feed is healthy but empty |

## 2. Highest-priority risks in detail

### R-01 — The flood data gap

Flood and river monitoring is central to the selected problem, so this is the most consequential gap. The danger is not only having no river data; it is being tempted to fill the gap with brittle scraping or invented categories.

**Decision:** the MVP shows a Flood & River page that a judge can trust:

- what FFWC/BWDB publishes and why it matters;
- a visible source-status panel stating that structured river data is not openly available to this app;
- direct links to the FFWC app, legacy portal and public bulletin PDF;
- explanatory copy that this app is not an official flood warning service.

If a documented endpoint or written permission arrives later, add a `FfwcProvider` behind the existing provider interface without changing the page structure.

### R-06 — Deployment depends on an account action

BMD CAP does not send CORS headers. A static-only deployment (for example GitHub Pages alone) cannot fetch live CAP alerts from the browser. The architecture therefore uses one small same-origin serverless proxy (`/api/bmd-cap`) alongside the static Vite build.

Before the build starts, the owner should confirm one of:

1. Vercel account/login available for deployment, or
2. Cloudflare account available for Pages + Functions, or
3. another host that supports a Node/serverless function.

If no host is authorised, the app still runs locally and all non-CAP providers work directly. The final report must mark live deployment and live official alerts as pending rather than claiming success.

### R-08 — Offline mode that lies

An offline app can be more dangerous than an online-only one if it makes old data look current. The rules are:

- cache the app shell and local geography only;
- never cache BMD CAP responses in the service worker;
- keep the last successful normalised snapshot in local storage with `fetchedAt` and `sourceUpdatedAt`;
- when offline or stale, show a persistent banner and per-card timestamp: “সর্বশেষ হালনাগাদ: … • এই তথ্য পুরোনো হতে পারে”;
- do not show a green “live” indicator unless the last fetch succeeded within the provider's freshness window.

## 3. Provider failure matrix

| Failure | Dashboard behaviour | Detail page behaviour | What must not happen |
|---|---|---|---|
| Open-Meteo weather timeout/500 | Weather tile shows unavailable; other tiles stay live; source status turns red | Weather page shows retry, last-good snapshot if any, BMD link | Blank whole dashboard, fabricated temperature |
| Open-Meteo air quality timeout/429 | AQ tile shows unavailable | Air page shows retry, stale snapshot, DoE link | Calling an old AQI “live” |
| USGS feed down | Earthquake tile shows unavailable; last feed kept with timestamp | Earthquake page explains and links to USGS | Treating empty error as “no earthquakes” |
| BMD CAP proxy error | Official alerts card shows unavailable with BMD CAP link | Alert Center shows error state for official alerts, other timeline items still listed | Hiding the error behind an empty timeline |
| BMD CAP healthy but 0 active | “No active alerts in BMD CAP feed” + recent bulletins | Same, with explanation and link | Red badge or “all clear” claim |
| FFWC (by design) | Flood tile shows “structured data unavailable”, link to FFWC | Flood page shows source explanation | Fake station readings |

## 4. Security and privacy checklist for build week

- No secrets required for core providers. If any key is added later, it stays server-side in environment variables; `.env` is git-ignored and `.env.example` documents names only.
- `npm audit` / dependency review before submission; avoid packages with unclear maintenance.
- Content Security Policy allows only required origins (self, Open-Meteo, USGS, map tiles, fonts if not self-hosted); no `unsafe-eval`.
- External links use `rel="noopener noreferrer"` and open in a new tab only when appropriate.
- Favourites, theme and last location live in versioned localStorage keys; validate on read; handle corrupt JSON without crashing.
- Browser geolocation runs only after an explicit button click; coordinates are rounded for nearest-district matching, sent only to weather providers as the selected point, and never stored on our server.
- No account system, no analytics, no tracking pixels in MVP.
- Service worker scope limited to app shell; cache version bumped on every deploy.

## 5. What would make us stop or reshape scope

- Core API contract breaks on more than one source and no honest fallback remains: reduce scope to working sources, document the gap, do not fake.
- Deployment authorisation unavailable: deliver fully tested local app and deployment-ready config; mark public URL pending.
- Build week time lost: protect the vertical slice (Dashboard + location + weather + AQ + earthquakes + official alerts + sources + settings) and drop PWA polish, extra charts and map animation before dropping correctness or accessibility.
