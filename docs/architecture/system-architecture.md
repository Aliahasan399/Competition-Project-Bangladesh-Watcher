# System Architecture — Bangladesh Watcher

**Prepared:** 25 December 2026  
**Status:** Architecture approved for the 1–7 January 2027 build window. No product code exists yet.  
**Companion docs:** [data-flow.md](data-flow.md) · [api-contracts.md](api-contracts.md) · [design-system.md](design-system.md) · [implementation-plan.md](implementation-plan.md)

## 1. What we are building

A Bangla-first, mobile-friendly monitoring PWA that combines four verified live sources — Open-Meteo weather, Open-Meteo/CAMS modeled air quality, USGS earthquakes and BMD CAP official alerts — around a selected Bangladesh district/upazila. Flood and river monitoring is represented by an honest FFWC source page because structured FFWC data is not openly available. Every reading carries its provider, data kind, source timestamp, fetch time, freshness and original link.

### Goals

- Make the current situation for one place readable in under ten seconds on a phone.
- Never blur official warnings, forecasts, modeled values, reported events and derived signals.
- Keep the app useful when one provider fails or the connection drops.
- Ship a small, typed, testable codebase that one developer can finish and defend.
- Meet WCAG 2.2 AA where practical and load quickly on mid-range mobile devices.

### Non-goals for the first release

- Accounts, server database, push notifications, native apps.
- River gauge ingestion, flood classification or in-app emergency instructions.
- GloFAS/Open-Meteo Flood API discharge ingestion (rejected in Audit 02: wrong-cell selection at 6/8 COD-AB points, modeled discharge is not water level).
- Unauthorised FFWC or BMD USF ingestion; no scraping of gated or undocumented endpoints.
- Lightning, fire, road-accident or dengue modules.
- Paid tiers, ads, institutional APIs or white-labelling.
- A full replacement for DDM AWARE, BMD, FFWC or USGS.

## 2. Architecture at a glance

```mermaid
flowchart LR
    subgraph Browser["User's browser"]
        UI["React SPA + PWA shell"]
        Q["TanStack Query cache"]
        LS["localStorage: prefs + last-good snapshots"]
        SW["Service worker: shell + static assets"]
        UI --> Q
        Q --> LS
        SW -.-> UI
    end

    subgraph Host["Static host + one function (Vercel target)"]
        CDN["Static build: HTML / JS / CSS / local geography"]
        FN["/api/bmd-cap serverless function"]
    end

    subgraph Direct["Direct provider APIs (CORS enabled)"]
        OM1["Open-Meteo Forecast API"]
        OM2["Open-Meteo Air Quality API (CAMS global)"]
        USGS["USGS Earthquake feeds + FDSN"]
    end

    Official["BMD CAP RSS + CAP 1.2 XML"]
    LinkOut["FFWC / AWARE / DoE / BMD web: link-out only"]

    CDN --> UI
    Q -->|"HTTPS JSON"| OM1
    Q -->|"HTTPS JSON"| OM2
    Q -->|"HTTPS JSON"| USGS
    Q -->|"same-origin JSON"| FN
    FN -->|"server-side fetch (no CORS needed)"| Official
    UI -.->|"external links"| LinkOut
```

**Key architectural decisions**

1. **Single deployable web app + one serverless proxy.** The proxy exists for one concrete reason: BMD CAP sends no CORS header. Putting every provider behind a custom backend would add cost and failure modes without user value.
2. **Client-side data orchestration.** TanStack Query handles caching, deduplication, retries and background refresh. No database is needed for public data or single-user preferences.
3. **Local-first geography.** A processed COD-AB dataset is bundled with the app: no runtime geocoding, no external map-data dependency for district polygons, and offline location selection still works.
4. **Adapters isolate providers.** Each provider has one adapter that validates raw payloads, normalises timestamps/units and returns a typed `ProviderResult`. Pages never read raw API shapes.
5. **Derived data is explicit.** Values such as distance from a district, AQI category and air-quality signals are computed in pure functions with documented rules. They are never labelled official.
6. **Honest omissions are part of the design.** FFWC, BMD USF and GloFAS are not integrated and appear as source/link-out entries with clear explanations. FFWC access is pending a written request that has not been sent.

## 3. Technology stack

Versions below were checked against npm registry metadata and official documentation on **25 December 2026** (Pre-Build Audit 02). They are the intended baseline, not a lockfile. On 1 January 2027, re-run the version check, install, and record the resolved versions in the README. Do not force peer overrides. Full details and required peers: [dependency-compatibility.md](dependency-compatibility.md).

| Layer | Choice | Latest checked | Why this choice |
|---|---|---|---|
| Runtime | Node.js | Local 26.5.0; host **24 LTS** | Vite 8 needs `^20.19 \|\| >=22.12`; React Router 8 needs `>=22.22.0`; Vitest 5 supports `^22.12 \|\| ^24 \|\| >=26`. Set `engines.node >=22.22.0`; use Node 24 on the host |
| Build tool | Vite | 8.4.6 | Fast static SPA build, first-class TS/React support, simple static output with one `api/` function; `@vitejs/plugin-react@6.4.0` peers `vite ^8`, extra Oxc/Babel peers optional |
| UI runtime | React + ReactDOM | 19.3.1 | Required by React Router 8 and react-leaflet 5; modern concurrent rendering |
| Language | TypeScript | **6.0.3** (chosen) | npm `latest` is 7.1.2, but `typescript-eslint@8.77.0` declares peer range `<6.1.0`. Pin 6.0.3 so lint and typecheck agree; revisit TS 7 when ESLint tooling supports it |
| Styling | Tailwind CSS + `@tailwindcss/vite` | 4.3.5 | CSS-first config, small output, design tokens live in one CSS file |
| Routing | React Router (data router) | 8.5.5 | Nine routes, nested shell, URL search params. **Install `react-router` only** (no `react-router-dom` in v8); import `RouterProvider` from `react-router/dom` and everything else from `react-router`. Package requires Node **>=22.22.0** |
| Server state | TanStack Query | 5.108.9 | Per-provider staleness, deduplication, retries, manual refresh, status inspection |
| Runtime validation | Zod | 4.6.7 | Validate untrusted JSON/XML conversions at the provider boundary |
| Maps | Leaflet + react-leaflet | 1.9.4 / 5.0.0 | Lightweight, mobile touch support, GeoJSON layers for districts and CAP polygons; add `@types/leaflet@1.9.23` |
| Charts | Recharts + `react-is` | 3.11.3 + 19.3.1 | Small set of accessible SVG charts; table alternative always available. **`react-is` is a required peer and must be installed explicitly** |
| Icons | Lucide React | 1.96.0 | Consistent 1.75 px stroke icon family, tree-shakeable |
| CAP XML parsing | fast-xml-parser | 5.12.2 | Server-side parsing of CAP 1.2, no DOM dependency |
| PWA | vite-plugin-pwa (injectManifest) + Workbox | 2.0.0 + 7.4.1 | Custom service worker caches shell/static assets only; `/api/bmd-cap` is NetworkOnly. Required peers `workbox-build@7.4.1` and `workbox-window@7.4.1`; SW imports `workbox-core/precaching/routing/strategies`. App types include `vite-plugin-pwa/client` |
| Fonts | Fontsource: Anek Bangla Variable, Hind Siliguri, IBM Plex Mono | 5.3.x | Self-hosted, OFL, offline-safe Bangla + Latin pairing (3 families) |
| Tests | Vitest + Playwright + axe-core/playwright | 5.1.2 / 1.66.1 / 4.14.1 | Unit/contract tests plus real-browser E2E and automated accessibility checks |
| Quality | ESLint 10 + typescript-eslint 8.77 + Prettier 3.10.3 | checked | Flat config lint + formatting check |
| Deployment | Vercel static + `/api` Node function | Node handler typed with `@types/node@24.19.5` | Free tier, CDN, same-origin function; **do not install `@vercel/node`** (peer on `@vercel/build-utils`); Cloudflare Pages Functions is the fallback |

### Alternatives considered and rejected

| Alternative | Why not now |
|---|---|
| Next.js App Router | Server components, caching layers and framework conventions add complexity for a four-provider dashboard. A Vite SPA plus one function is easier to test, reason about and deploy statically. |
| MapLibre GL | Nicer vector maps but heavier bundle and WebGL requirements. Leaflet + simplified GeoJSON is enough for districts, CAP polygons and point markers. |
| Custom Node/Express server | Requires a long-running host; more operational surface than a single serverless function. |
| Redux / Zustand | Preference state is small; React context + `useReducer` + localStorage is sufficient. Server state belongs to TanStack Query. |
| Database / auth | No multi-user features in MVP; favourites and last-good snapshots are local. |
| Zustand-style global store for API data | Duplicates TanStack Query and creates stale-data bugs. |
| BMD USF / FFWC / GloFAS scraping or integration | FFWC/BMD USF are gated or undocumented. GloFAS failed live reliability tests: at 6/8 COD-AB administrative points the nearest cell returned <1% of the best nearby cell; 0.1? offsets changed discharge at least 98.7?. Not acceptable for a trustworthy flood display. |

## 4. Runtime topology and deployment

### Local development

- `npm run dev` serves the Vite app on localhost.
- A Vite dev middleware mounts the same `/api/bmd-cap` handler from `server/` so the CAP flow works without deploying.
- Unit tests and Playwright run against the local dev/preview server with network interception for deterministic failure cases; live provider checks are separate (`npm run verify:sources`).

### Production (target: Vercel)

- Build output from Vite is served from the CDN.
- `api/bmd-cap.ts` is a Node serverless function, rewritten/served at `/api/bmd-cap`.
- SPA fallback rewrites non-API routes to `/index.html`.
- Response headers: long-lived immutable caching for hashed assets, no-cache for `index.html` and the service worker, basic security headers.
- No environment variables are required for core features. Optional future keys stay server-side; only `.env.example` is committed.

**Deployment timing:** attempt the first preview deploy on Day 1–2 of the build window. If the owner's hosting account is not authorised, continue local development and testing, and mark deployment pending in the final report. Do not claim a live URL without verifying it publicly.

### Alternative host

Cloudflare Pages + Pages Functions can serve the same static build and function logic (Web Fetch API wrapper around the shared CAP core). Keep host-specific code limited to the thin wrapper so switching costs hours, not days.

## 5. Source tree

Only create folders when a file belongs in them. The tree below is the target shape.

```text
api/
  bmd-cap.ts                  # Vercel Node function wrapper
server/
  bmdCapCore.ts               # fetch RSS/CAP, parse, validate, shape response
  bmdCapHttp.ts               # shared Node HTTP handler for Vercel + Vite middleware
  capSchemas.ts               # CAP/RSS Zod schemas
src/
  main.tsx
  app/
    App.tsx                   # shell + routes
    providers.tsx             # QueryClient, Preferences, ErrorBoundary
    styles.css                # Tailwind entry + design tokens
  components/
    layout/                   # AppShell, SideNav, TopBar, MobileNav, Footer
    ui/                       # Button, Badge, Card, Dialog, Skeleton, states...
    provenance/               # KindBadge, FreshnessPill, SourceFooter
    locations/                # LocationPicker, LocationSearch, FavoriteButton
    maps/                     # MapCanvas, layers, legend, controls
    charts/                   # ForecastChart, AqiChart, DataTableToggle
    dashboard/                # WeatherHero, AirQualityCard, AlertsCard, etc.
    alerts/                   # AlertCard, AlertFilters, AlertLegend
  features/
    dashboard/DashboardPage.tsx
    alerts/AlertsPage.tsx
    alerts/buildTimeline.ts   # official CAP + USGS + AQ signal merge/filter
    alerts/capState.ts        # pure CAP state resolution: active_confirmed/active_unverified/upcoming/expired/etc.
    map/MapPage.tsx
    weather/WeatherPage.tsx
    flood/FloodPage.tsx      # honest FFWC source page; no GloFAS discharge
    air/AirQualityPage.tsx
    air/aqi.ts                # US EPA band + signal rule
    earthquakes/EarthquakesPage.tsx
    sources/SourcesPage.tsx
    settings/SettingsPage.tsx
  lib/
    providers/                # openMeteoWeather, openMeteoAir, usgs, bmdCap, http, errors
    freshness.ts
    format/                   # Dhaka date/time, numbers, weather-code text
    geo/                      # distance, nearest district, bangla names merge
    storage/                  # versioned preferences + snapshot persistence
  hooks/
  types/
    domain.ts                 # Location, ProviderResult, Reading, errors
    timeline.ts               # TimelineItem + filters
    cap.ts                    # shared CAP shapes (also used by server)
  data/
    bd-locations.json         # generated from COD-AB + reviewed Bangla names/aliases
    bd-districts.geojson      # simplified for map
    geography-meta.json       # source, licence, checksum, generated date
  pwa/
    service-worker.ts
  test/
    fixtures/                 # sanitized real payload captures + provenance
    setup.ts
tests/
  e2e/                        # Playwright specs
scripts/
  prepare-geography.mjs       # offline build-time data preparation
  probe-sources.mjs           # live source verification
  check-docs.mjs
  check-geography.mjs
docs/
  research/ architecture/ delivery/ FINAL-AGENT-REPORT.md
```

**Boundary rules**

- `features/*` may import from `components/`, `lib/`, `hooks/`, `types/`; they must not call `fetch` directly.
- `lib/providers/*` owns network + validation + normalisation. No React imports.
- `server/*` and `api/*` never import browser code; `src/types/cap.ts` is shared type-only/schema code safe in Node.
- Pure calculations (`freshness`, `aqi`, `distance`, `buildTimeline`) live outside components and are unit-tested.
- No barrel `index.ts` files unless they remove real friction; no abstractions for one-off UI.

## 6. Routing and page responsibilities

| Route | Page | Primary job | Key data |
|---|---|---|---|
| `/` | Overview | Ten-second scan for selected district + situation summary + map preview + timeline preview + source health | All core providers |
| `/map` | Map | Explore districts, active CAP warning polygons, earthquakes; select a district | Local geography, CAP, USGS |
| `/alerts` | Alert Center | Unified, filterable timeline of official alerts, reported events, model signals | CAP, USGS, air quality |
| `/weather` | Weather | Current forecast conditions, 48-hour chart, five-day outlook | Open-Meteo weather |
| `/flood` | Flood & River | Explain FFWC/BWDB products and why live structured data is unavailable; link out; related BMD rain bulletins | Static source info, CAP |
| `/air-quality` | Air Quality | AQI band, pollutants, modeled forecast, scale/limitation explanation | Open-Meteo air |
| `/earthquakes` | Earthquakes | Regional/global event list, filters, map link, coverage caveat | USGS |
| `/sources` | Data Sources | Provider cards, status, licences, attribution, limitations, link-outs | Query statuses + static descriptors |
| `/settings` | Settings | Theme, default location, favourites, hazard visibility, privacy/reset, install | Local preferences |
| `*` | Not Found | Friendly Bangla 404 with links | None |

**URL state:** `?loc=<pcode>` carries the selected location; alert filters use `?type=&range=`; earthquake filters use `?region=&minmag=`. URL parameters win over saved defaults so shared links open the same view. Invalid parameters fall back to the saved default and show a small non-blocking notice.

## 7. State management

| State type | Owner | Persistence |
|---|---|---|
| Selected location, filters | URL search params + small location hook | URL; last selected district in preferences |
| User preferences (theme, default district, favourites, hidden hazards) | `PreferencesProvider` (context + reducer) | `localStorage["bw.prefs.v1"]`, Zod-validated on read, versioned migration |
| Provider data, loading/error/fetch status | TanStack Query | In-memory; last-good normalised snapshots in `localStorage["bw.snapshots.v1"]` (cap: 5 locations) |
| Online/offline | `useOnlineStatus` + service worker state | None |
| UI-only state (dialog open, expanded card) | Local component state | None |

No global store library. No server-side user state.

## 8. Performance budget

| Metric / asset | Budget | How |
|---|---:|---|
| Initial JS (app entry, gzip) | ≤ 220 KB | Route-level `React.lazy`, defer Leaflet/Recharts, tree-shake Lucide |
| Initial CSS (gzip) | ≤ 35 KB | Tailwind v4 content scanning, no unused UI kit |
| Fonts | ≤ 3 families / 6 files, woff2, subset where available | Fontsource; `font-display: swap`; preload only the two above-the-fold faces |
| Default district GeoJSON | ≤ 500 KB raw (≤ 180 KB gzip) | Simplify COD-AB with tolerance tuned during build; quantise coordinates if needed |
| LCP (mobile, throttled) | ≤ 2.5 s | Server-rendered static shell, text-first dashboard, map lazy-loaded below fold |
| CLS | ≤ 0.1 | Fixed chart/map heights, skeleton placeholders, no layout-shifting banners |
| INP | ≤ 200 ms | Light DOM, memoised map layers, no heavy work on keystrokes |
| Lighthouse accessibility | ≥ 95 | Semantic markup, contrast tokens, labels, axe pass |

The map is the heaviest visual component. It loads lazily with `React.lazy` and renders only visible layers. Charts render only on detail pages or below-the-fold dashboard areas. If a budget is missed, cut map animation, chart complexity or font weights — not correctness or accessibility.

## 9. Security, privacy and trust boundaries

- **Untrusted input:** all external JSON/XML is validated; text rendered as React text only, never as HTML. External URLs are restricted to `https:` and known domains for official links.
- **Proxy hardening:** `/api/bmd-cap` is a fixed-URL GET with no user-controlled target. It enforces upstream timeouts, response-size caps (RSS ≤ 200 KB, each CAP ≤ 600 KB), maximum 5 CAP fetches and a total time budget. No request data is logged beyond aggregate status.
- **Secrets:** none required for MVP. `.env*` ignored except `.env.example`; no keys in client bundles. The Keenable research MCP key remains in `~/.config/opencode/secrets/`, outside the repo; project `.opencode/` and `opencode.json*` are git-ignored. Probe scripts strip URL query strings before writing evidence so temporary presigned URLs (e.g. HDX/S3) never enter new commits. Gitleaks (default rules + custom Keenable/FFWC-header rules) must pass current tree and full history before pushes/public release; historical expired token is documented in `.gitleaksignore` and the Audit 02 report.
- **Headers:** CSP (`default-src 'self'`; connect to Open-Meteo and USGS; img/tile origins for CARTO/OSM; style/font self), `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` disabling camera/microphone. Geolocation needs no policy allow beyond self.
- **Geolocation:** explicit button only; `navigator.geolocation.getCurrentPosition`; nearest district computed locally; precise coordinates are not persisted; weather requests use the district centroid, not raw device coordinates. This keeps location privacy simple and predictable.
- **Local storage:** no sensitive data; only preferences and public snapshots. A “Clear local data” action resets both stores and caches.
- **Dependencies:** minimal set; `npm audit` and licence check before submission; avoid packages with install scripts where possible. Apply [dependency-compatibility.md](dependency-compatibility.md) (peer/engine checks, no forced overrides).

## 10. Reliability and observability

- Client error boundary at route level; provider failures are contained per query and rendered as honest card states, never thrown to the boundary.
- `QueryClient` default: `retry: 1` with short delay, `refetchOnWindowFocus: false` (avoid surprise calls), explicit `refetchInterval` only while the tab is visible, `retryOnMount: false` when snapshot initial data exists.
- Manual refresh is throttled to once per 30 seconds and refetches only active queries; buttons show progress and are disabled during fetch.
- No analytics or third-party tracking. Provider status on `/sources` shows last attempt, last success, response time and error class from the current session.
- Service worker update: show a non-blocking “নতুন সংস্করণ পাওয়া গেছে — রিফ্রেশ করুন” prompt rather than silently swapping code mid-session.

## 11. Testing strategy mapped to architecture

| Layer | Tool | What it proves |
|---|---|---|
| Pure logic | Vitest | Schema parsing, freshness, AQI bands/signal rule, time parsing/formatting, distance, nearest district, timeline merge/filter/dedupe, preference migration |
| Server proxy | Vitest + mocked fetch | RSS/CAP parsing from recorded real bodies, timeouts, oversized payload rejection, malformed XML, partial CAP detail, cache headers |
| Client adapters | Vitest + mocked fetch | Field mapping, optional/null handling, local timestamp offset attachment, error classification |
| Browser flows | Playwright | Live app loading, location switching and searching, saving favourites, alert filters, map layer toggles, detail pages, settings, offline fallback, provider-failure fallbacks, no console errors |
| Accessibility | axe-core/playwright + keyboard pass | Headings/landmarks, labels, contrast, focus order, dialog focus trap, touch target sizes |
| Live contracts | `scripts/probe-sources.mjs` | Actual provider reachability, HTTP status, CORS, payload fields, timestamp validity, evidence snapshot |
| Performance | Lighthouse / Chrome trace | Budgets in section 8 |

Mocks never replace live verification. Deterministic tests use recorded real payload fixtures (stored with capture date and source URL); the evidence bundle and final report carry the live results.

## 12. Architecture decision record summary

| # | Decision | Consequence |
|---|---|---|
| ADR-01 | Vite + React SPA + one Vercel function | Simple static hosting; CORS proxy only for CAP; needs host with functions for official alerts |
| ADR-02 | TypeScript 6.0.3 instead of latest 7.1.2 | Compatible lint toolchain today; revisit after build |
| ADR-03 | Direct Open-Meteo/USGS calls from browser | No extra server load; requires clear per-provider error handling and rate budget |
| ADR-04 | COD-AB as canonical geography | Stable P-codes and parent hierarchy; needs offline processing and curated Bangla names |
| ADR-05 | No FFWC ingestion | Honest product gap; flood page is source explanation + link-out |
| ADR-06 | No BMD USF ingestion | Avoids undocumented API dependency |
| ADR-07 | LocalStorage for preferences and snapshots; no database | Zero backend state cost; cap snapshot size, validate on read |
| ADR-08 | Leaflet + simplified GeoJSON from COD-AB | Small, predictable map; geoBoundaries not mixed; representative points use capital if unique and verified, else point-on-surface inside polygon |
| ADR-11 | CAP active-confirmation state machine | Active count/polygons require fresh feed + Actual/Public + Alert/Update + valid effective/expires + not superseded/cancelled; latest-five zero-active is scoped wording, never all-clear; bilingual `info` preferred `bn-bd` |
| ADR-12 | No GloFAS flood module | Wrong-cell selection and modeled discharge make it unreliable for public flood status; FFWC stays link-out pending written access |
| ADR-09 | Model-derived AQ signal separated from official alerts | Keeps alert centre useful without impersonating an authority |
| ADR-10 | PWA shell cache only; never cache CAP in service worker | Offline shell is safe; stale data is visible with timestamps |
