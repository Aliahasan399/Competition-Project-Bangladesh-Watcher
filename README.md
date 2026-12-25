# Bangladesh Watcher

**One Platform. Every Critical Update.**  
**এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।**

Bangladesh Watcher is a Bangla-first situation monitoring platform for Bangladesh. It brings verified weather, air-quality, earthquake and official warning information into one location-aware dashboard, with clear labels for what is official, forecast, modeled or reported. It is an informational monitoring product, not an official emergency warning authority.

> **Project status — 25 December 2026: pre-build research and architecture complete.**  
> The BanglayAI BUILD EVENT #1 (2027) build window opens **1 January 2027**. The competition rule for work before that date is research, API verification and planning only, so this repository currently contains verified research, live API evidence, architecture, design, test and delivery plans — **no application code or deployed URL yet**. Product code will be built and committed daily from 1 January 2027.

| Item | Current status |
|---|---|
| Selected problem | Problem 01 — Bangladesh Watcher |
| Competition | BanglayAI BUILD EVENT #1 (2027) |
| Deadline | 7 January 2027, 11:59 PM Asia/Dhaka |
| Participation | Individual developer |
| Repository | Initialised, branch `main`, currently private |
| Live app | Not built or deployed yet (build starts 1 January 2027) |
| Demo video | Not recorded yet (depends on running app) |
| Latest verified research | 25 December 2026, `node scripts/probe-sources.mjs` (27 probes, 0 core failures) |

## 1. Introduction

During a flood, cyclone, heatwave or poor-air day, a Bangladeshi resident may need several government portals and apps, in different formats and languages, to answer a simple question: **what is happening in my district right now, and who says so?** Bangladesh Watcher is designed as the calm layer over that information: one Bangla-first view for a person's district, a saved watchlist, one unified timeline and a source line on every card.

## 2. Problem statement

- Bangladesh faces recurrent, overlapping hazards — monsoon floods, cyclones, storm surges, riverbank erosion, landslides, heatwaves and droughts — regularly affecting millions ([UN OCHA Country Profile, March 2026](https://www.unocha.org/publications/report/bangladesh/bangladesh-country-profile)).
- The August 2024 eastern flash floods affected 5.8 million people; 502,501 people were displaced in 3,403 shelters ([UN OCHA Situation Report No. 02, 30 August 2024](https://www.unocha.org/publications/report/bangladesh/bangladesh-eastern-flash-floods-2024-situation-report-no-02-30-august-2024)).
- Information is split across FFWC/BWDB, BMD (main site, CAP alerts, upazila forecast), DDM AWARE, DoE and international sources. Formats, cadence, language and interfaces differ; some official feeds are not openly documented or machine-readable for third parties.
- Users cannot easily tell whether a number is an official warning, a forecast, a model estimate or a reported event. Mixing those categories damages trust.

Full evidence: [docs/research/problem-research.md](docs/research/problem-research.md) and [docs/research/competitor-analysis.md](docs/research/competitor-analysis.md).

## 3. Solution overview

A responsive PWA around a selected division/district/upazila:

1. **Overview** — situation summary, weather, air quality, official alerts, flood source panel, map preview, timeline preview and provider health.
2. **Map** — selectable Bangladesh districts, active BMD CAP warning polygons and regional earthquake markers with a clear legend.
3. **Alert Center** — one timeline that distinguishes official CAP alerts, expired official bulletins, reported USGS earthquakes and model-derived air-quality signals.
4. **Detail pages** — Weather, Flood & River, Air Quality, Earthquakes.
5. **Data Sources** — live provider status, licences, attribution and limitations.
6. **Settings** — theme, default location, favourite districts, visible hazards and local data reset.
7. **PWA/offline** — cached app shell, honest stale-state snapshots with original timestamps.

**Planned build-week features** are specified in [docs/architecture/implementation-plan.md](docs/architecture/implementation-plan.md); they are not claimed as finished yet.

### What makes it different

- **Provenance on every card:** source, data type, source timestamp, fetch timestamp, freshness and original link.
- **Honest categories:** official ≠ forecast ≠ modeled ≠ reported ≠ derived.
- **No invented river data:** FFWC's structured API is gated, so the Flood page will explain the gap and link to official FFWC sources instead of faking station readings.
- **Personal Bangladesh watchlist:** save the districts that matter and switch in one tap.
- **Graceful degradation:** a failed provider leaves the rest of the platform useful.
- **Bangla-first, mobile-first, low-bandwidth aware.**

## 4. Features: verified today vs planned

| Area | Planned for the app | Status on 25 Dec 2026 |
|---|---|---|
| Live data source verification | Probe 4 core providers + link-outs | **Done** — 27 probes, 25 HTTP 2xx, 0 core failures; see evidence |
| Weather | Open-Meteo current + 48 h + 5-day forecast | API verified; UI planned Day 2–3 |
| River/flood | Honest FFWC source page + official links | Feasibility verified (API 403 without internal header); UI planned Day 5 |
| Air quality | Open-Meteo/CAMS global modeled AQI, pollutants, signal rule | API verified; UI planned Day 2/4 |
| Earthquakes | USGS weekly global + regional 90-day feeds, filters, distances | API verified, live M4.8 Netrakona event captured; UI planned Day 2/5 |
| Official alerts | BMD CAP RSS + CAP 1.2 via `/api/bmd-cap` proxy | Feed verified, proxy design complete; UI planned Day 2/4 |
| Map / alerts / sources / settings / PWA | All 9 routes | Architecture and design complete; implementation 1–7 January 2027 |

## 5. Screenshots

No product screenshots exist yet. Real app screenshots at 360, 390, 768, 1366 and 1920 px will be stored in `docs/screenshots/` from Day 3 onward and embedded here after visual review. Design references are in [docs/architecture/design-system.md](docs/architecture/design-system.md).

## 6. Technology stack (planned baseline)

| Layer | Choice |
|---|---|
| App | React 19.3 + TypeScript 6.0.3 + Vite 8.4 |
| Styling | Tailwind CSS 4.3 with CSS custom-property tokens |
| Routing / server state | React Router 8.5, TanStack Query 5.108 |
| Validation | Zod 4.6 |
| Map / charts / icons | Leaflet 1.9 + react-leaflet 5, Recharts 3.11, Lucide React |
| CAP XML parsing | fast-xml-parser 5.12 (server-side) |
| PWA | vite-plugin-pwa 2.0 (injectManifest custom service worker) |
| Fonts | Fontsource: Anek Bangla Variable, Hind Siliguri, IBM Plex Mono (self-hosted, OFL) |
| Tests | Vitest 5.1, Playwright 1.66, axe-core/playwright 4.14 |
| Deploy | Static Vite build + one serverless function (`/api/bmd-cap`) on Vercel; Cloudflare Pages Functions as fallback |

**Version note:** npm `latest` TypeScript on 25 Dec 2026 was 7.1.2, but `typescript-eslint@8.77.0` declares peer support `<6.1.0`; the plan pins TypeScript 6.0.3 so lint and typecheck agree. Versions will be re-checked at install; details in [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md).

## 7. Architecture

```mermaid
flowchart LR
    B["Browser: React SPA + PWA shell"] --> Q["TanStack Query cache + localStorage prefs/snapshots"]
    Q -->|direct HTTPS, CORS *| OM["Open-Meteo weather + CAMS air quality"]
    Q -->|direct HTTPS, CORS *| US["USGS earthquake feeds + FDSN"]
    Q -->|same-origin| FN["/api/bmd-cap serverless function"]
    FN -->|server-side fetch| CAP["BMD CAP RSS + CAP 1.2 XML"]
    Q --> GEO["Bundled COD-AB locations + district GeoJSON"]
```

- No account system, database or custom backend. Server state lives in TanStack Query; non-sensitive preferences and capped last-good snapshots live in `localStorage`.
- One serverless proxy exists only because BMD CAP does not send a CORS header. It validates untrusted XML, caps sizes, allow-lists URLs and returns typed JSON with cache headers.
- The client never reads raw provider payloads. Adapters validate and normalise data into typed contracts.
- See [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md), [docs/architecture/data-flow.md](docs/architecture/data-flow.md) and [docs/architecture/api-contracts.md](docs/architecture/api-contracts.md).

## 8. Data sources

| Source | Use | Data type | Licence / terms | MVP status |
|---|---|---|---|---|
| [Open-Meteo Weather Forecast API](https://open-meteo.com/en/docs) | Weather, rainfall, wind, 5-day forecast | Forecast / model-derived current | CC BY 4.0 data; free API **non-commercial only**, 10k/day, 5k/h, 600/min; paid plan for commercial use | Core, verified |
| [Open-Meteo Air Quality API](https://open-meteo.com/en/docs/air-quality-api) | US AQI, PM2.5, PM10, NO₂, SO₂, O₃, CO | Modeled — **CAMS global ~45 km**, 3-hourly, updated every 12 h | Same as Open-Meteo; CAMS/ECMWF attribution | Core, verified |
| [USGS Earthquake feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) + [FDSN API](https://earthquake.usgs.gov/fdsnws/event/1/) | Global M2.5+ weekly feed; Bangladesh bbox 90-day query | Reported observation | U.S. public domain; credit USGS | Core, verified |
| [BMD CAP Alerts](https://cap.bmd.gov.bd/bmd-cap-alerts/) ([RSS](https://cap.bmd.gov.bd/api/cap/rss.xml)) | Official warnings with severity, expiry, areas and polygons | Official alert (CAP 1.2) | RSS declares `public domain`; no formal API terms page; no CORS | Core via proxy, verified |
| [OCHA COD-AB Bangladesh](https://data.humdata.org/dataset/cod-ab-bgd) | 8 divisions, 64 districts, 507 admin-3 units, P-codes, parents, centroids | Reference geography | CC BY-IGO (OCHA ROAP / BBS), reviewed June 2025 | Core, verified |
| [FFWC / BWDB](https://ffwc.gov.bd/app) | River levels, flood forecasts | Official river data | No open structured API; app endpoints 403 without internal header | **Link-out only; not integrated** |
| [DDM AWARE](https://aware.ddm.gov.bd/home) | Official multi-hazard web-GIS and incidents | Official portal | No documented public API or reuse licence found | Link-out |
| [BMD main site](https://www.bmd.gov.bd/) / [USF portal](https://usf.bmd.gov.bd/) | Forecasts, warnings, upazila forecasts | Official | USF instant-alert endpoint undocumented; terms not published | Link-out / deferred |
| [DoE](https://doe.gov.bd/) | Daily AQI reports | Official | No API verified | Link-out |
| [aqi.bd](https://aqi.bd/) | Local low-cost sensor AQI (Dhaka/Gazipur/Khulna) | Observation (low-cost sensors) | No documented API or reuse licence found | Reference/link-out only |

Details, endpoints, rate limits, CORS, timestamps and limitations: [docs/research/data-source-audit.md](docs/research/data-source-audit.md) and [docs/research/api-test-results.md](docs/research/api-test-results.md). Evidence: [api-probe-latest.json](docs/research/evidence/api-probe-latest.json).

## 9. API integration details (verified 25 December 2026)

- **Open-Meteo weather** — `200`, 961 ms, `access-control-allow-origin: *`. Current model timestamp `2026-12-25T12:30` in the latest run with a 900 s interval; 120 hourly steps; 5 daily periods. For Dhaka, the grid point was 23.796133, 90.38055.
- **Open-Meteo air quality** — `200`, 783 ms, CORS `*`, `domains=cams_global`. Dhaka grid point 23.800003, 90.399994; modeled US AQI 180 and PM2.5 48.0 µg/m³ in the latest run (values move with model time; an earlier run gave 59.5). No station identifier in response; must be labelled modeled.
- **USGS** — weekly M2.5+ feed `200`, 348 events in the latest run (346 earlier the same day); nearest to Dhaka: M4.8, 15 km NNE of Netrakona, Bangladesh, 24 Dec 2026 05:23 UTC, depth 10 km, 138.6 km from Dhaka. Regional 90-day M2.5+ query returned that single event. Coverage threshold caveat applies.
- **BMD CAP** — RSS `200`, 5 items, all expired at probe time; active official CAP count = 0. Each CAP XML carried identifier, sender, sent/effective/onset/expires, event, severity, urgency, certainty, headline, description, instruction, web link, areas and polygons (2–626 polygons per alert). No CORS → proxy required. Feed exposes latest 5 items.
- **FFWC** — root `200 {}`; app API endpoint `403` without private internal header. We did **not** use or copy that header. Static bulletin PDF is `200`; legacy site is HTTP-only. No river readings are integrated.
- **COD-AB** — XLSX workbook parsed: 8 divisions, 64 districts, 507 admin-3 (495 upazilas + 12 city corporations); capitals sheet has 1 country, 7 divisions, 56 districts, 443 admin-3 centroid rows — missing centroids will be computed from polygon geometry.

Two non-core failures were recorded: FFWC's protected 403 (expected) and DoE's homepage from Node's default TLS store (curl with the Windows trust store returned 200). Neither blocks the MVP.

## 10. Installation (current repository, pre-build)

Requirements: Node.js 20.19+ or 22.12+ (tested with v26.5.0), Git, network access for live probes.

```powershell
git clone https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher.git
cd Competition-Project-Bangladesh-Watcher
node scripts/probe-sources.mjs
node scripts/check-docs.mjs
```

No application dependencies are installed yet. Day 1 of the build week adds `package.json`, the Vite app and `npm install` instructions; this README will be updated with the real commands.

## 11. Local development (planned, Day 1 onward)

```text
npm install
npm run dev            # Vite app + local /api/bmd-cap middleware
npm run build          # production build
npm run preview        # preview built app
```

The exact scripts and any platform notes will be documented here after Day 1; nothing is claimed before it exists.

## 12. Environment variables

- **Core app: none.** Open-Meteo free endpoints, USGS feeds and BMD CAP need no API key. The CAP proxy is same-origin and needs no secret.
- `.env.example` will list optional future variables. `.env*` files are git-ignored (except `.env.example`).
- If Open-Meteo's commercial plan is adopted later, its API key must live server-side in the host's environment, never in `VITE_*` variables or the client bundle.

## 13. Testing

Current pre-build checks (run 25 Dec 2026):

| Command | Result |
|---|---|
| `node scripts/probe-sources.mjs` | 27 probes; 25 passed, 2 failed (FFWC 403 expected, DoE Node TLS); **0 core failures**; evidence file updated |
| `node scripts/check-docs.mjs` | Passed; local Markdown links, code fences, placeholder/secret checks and evidence JSON validated |
| `node --check scripts/probe-sources.mjs` / `check-docs.mjs` | Passed |

App tests (lint, format, typecheck, unit, E2E, axe, Lighthouse, live browser verification) are planned in [docs/delivery/test-plan.md](docs/delivery/test-plan.md) and will be executed only after the app exists. Real results will be recorded in the final report; no test result is claimed before execution.

## 14. Deployment (planned)

Target: **Vercel** — static Vite output from the repository plus a Node serverless function at `api/bmd-cap.ts`, exposed as `/api/bmd-cap`; SPA rewrite to `/index.html`. No environment variables required for core features. Cloudflare Pages + Functions is the fallback.

No live URL exists yet. Deployment will be attempted on Day 1–2 of the build window; if hosting authorisation is unavailable to the agent, the owner must connect the repository to Vercel and the final report will mark the URL pending.

## 15. Limitations and honest boundaries

- **Not an official warning authority.** Always follow BMD, DDM, FFWC, local administration and emergency services (999, 1090).
- **No live FFWC river data.** The public app API is protected; no open API was verified. The Flood page will link to official FFWC sources; it will not fabricate station readings or flood categories.
- **Weather and air quality are model-based.** Open-Meteo `current` values are model-derived; CAMS global for Bangladesh is a coarse (~45 km) grid, not a local monitoring station.
- **USGS coverage is threshold-based.** Absence from the M2.5+ feed is not proof no earthquake occurred; small local events may be missing.
- **BMD CAP feed is limited to the latest five items**, is English-only and had no active alerts at the probe time. Expired bulletins must not be read as active warnings.
- **Upazila-level Bangla names** are not guaranteed in v1; divisions/districts will have reviewed Bangla names, unsupported admin-3 names stay in English.
- **Mobile connectivity:** online features need internet; offline mode shows cached shell and last-good snapshots explicitly marked stale.
- **Not yet built:** all UI features, deployment, demo video. See [docs/research/technical-risks.md](docs/research/technical-risks.md).

## 16. Privacy and security

- No accounts, analytics, ads or tracking pixels in the MVP.
- Selected district, favourites, theme and last-good public snapshots live in the browser's `localStorage` (validated, versioned, capped).
- Precise geolocation is opt-in only, used in memory to find the nearest district and never stored or sent to our server; weather requests use the district centroid.
- External payloads (JSON/XML) are treated as untrusted: Zod validation, text-only rendering, URL allow-lists, size/time limits on the CAP proxy.
- No secrets committed; `.env*` excluded; no third-party api keys exposed to the browser.
- FFWC's internal header mechanism is not used or reproduced.
- Details: [docs/architecture/system-architecture.md](docs/architecture/system-architecture.md) section 9 and [docs/research/technical-risks.md](docs/research/technical-risks.md).

## 17. Licensing and attribution

No project licence has been selected yet; the owner should choose one before making the repository public (MIT or Apache-2.0 are common for civic-tech code; data remains under its own licences). Planned attribution:

- **Open-Meteo / CAMS / ECMWF** — “Weather data by Open-Meteo.com”; air quality: Open-Meteo + CAMS global atmospheric composition forecasts (CC BY 4.0); free API non-commercial only.
- **USGS Earthquake Hazards Program** — U.S. public domain; credit USGS and link event pages.
- **Bangladesh Meteorological Department (BMD) CAP Alerts** — RSS declares `public domain`; credit BMD and link original alerts; confirm terms before commercial redistribution.
- **OCHA ROAP / Bangladesh Bureau of Statistics** — COD-AB Bangladesh, CC BY-IGO; note simplification/modifications.
- **geoBoundaries** (if used for reference geometry) — ADM1 CC0; ADM2/ADM3 CC BY 3.0 IGO.
- **Leaflet** (BSD-2-Clause), **CARTO / OpenStreetMap** map tiles (ODbL data + CARTO attribution; OSM tile usage policy), **Lucide** icons (ISC), **Anek Bangla / Hind Siliguri / IBM Plex Mono** (SIL OFL 1.1), other dependencies under their respective licences.
- **FFWC/BWDB, DDM AWARE, DoE, aqi.bd, IQAir** — linked only; no content ingested without verified reuse terms.

## 18. Monetization possibilities

The public safety view stays free, with no ads and no paywall on warnings. A realistic institutional path is documented in [docs/delivery/monetization-proposal.md](docs/delivery/monetization-proposal.md): Team Watch for NGOs and media, Operations tier for logistics/insurers with multi-district briefings and exports, institutional white-label and API access. Price points there are hypotheses to validate. Any commercial launch must first move Open-Meteo usage to a paid commercial plan and confirm BMD CAP redistribution terms.

## 19. Roadmap

- **1–7 Jan 2027:** build, test, deploy and submit the MVP described in [docs/architecture/implementation-plan.md](docs/architecture/implementation-plan.md).
- **After submission:** 90-day validation with 2 pilot organisations; pursue written FFWC/BWDB and BMD/RIMES data access; evaluate official upazila forecast layer (BMD USF) if permitted; refine Bangla copy and accessibility with real users.
- **Later:** institutional workspace, scheduled briefings, multi-language toggle, more verified hazards (lightning, dengue) only when trustworthy real-time sources exist.

## 20. Acknowledgements and source links

- UN OCHA, [Bangladesh Country Profile (March 2026)](https://www.unocha.org/publications/report/bangladesh/bangladesh-country-profile) and [Eastern Flash Floods 2024 Situation Report No. 02](https://www.unocha.org/publications/report/bangladesh/bangladesh-eastern-flash-floods-2024-situation-report-no-02-30-august-2024).
- [Bangladesh Meteorological Department](https://www.bmd.gov.bd/) and [BMD CAP Alerts](https://cap.bmd.gov.bd/bmd-cap-alerts/).
- [Flood Forecasting & Warning Centre, BWDB](https://ffwc.gov.bd/app) and [RIMES](https://www.rimes.int/).
- [Department of Disaster Management — AWARE](https://aware.ddm.gov.bd/home) and [PROVATi3](https://provati.ddm.gov.bd/wehave.php).
- [Department of Environment, Bangladesh](https://doe.gov.bd/).
- [Open-Meteo](https://open-meteo.com/), [Copernicus Atmosphere Monitoring Service](https://atmosphere.copernicus.eu/), [USGS Earthquake Hazards Program](https://earthquake.usgs.gov/), [OCHA HDX](https://data.humdata.org/dataset/cod-ab-bgd), [geoBoundaries](https://www.geoboundaries.org/).
- [AMTOB / BTRC industry statistics](https://www.amtob.org.bd/index.php?/home/industrystatics), [DataReportal Digital 2026: Bangladesh](https://datareportal.com/reports/digital-2026-bangladesh), [State of Global Air 2025](https://www.stateofglobalair.org/resources/report/state-global-air-report-2025).
- BanglayAI BUILD EVENT #1 (2027) organisers and the open-source maintainers of the planned stack.

### Documentation index

- Research: [problem](docs/research/problem-research.md) · [competitors](docs/research/competitor-analysis.md) · [data sources](docs/research/data-source-audit.md) · [live API results](docs/research/api-test-results.md) · [technical risks](docs/research/technical-risks.md) · [AI handoff prompts](docs/research/ai-research-handoff-prompts.md)
- Architecture: [system](docs/architecture/system-architecture.md) · [data flow](docs/architecture/data-flow.md) · [API contracts](docs/architecture/api-contracts.md) · [design system](docs/architecture/design-system.md) · [implementation plan](docs/architecture/implementation-plan.md)
- Delivery: [test plan](docs/delivery/test-plan.md) · [execution checklist](docs/delivery/execution-checklist.md) · [monetization proposal](docs/delivery/monetization-proposal.md) · [demo script](docs/delivery/demo-script.md) · [shot list](docs/delivery/shot-list.md) · [submission checklist](docs/delivery/submission-checklist.md)
- [Final pre-build agent report](docs/FINAL-AGENT-REPORT.md)
- [Documentation index](docs/README.md)
