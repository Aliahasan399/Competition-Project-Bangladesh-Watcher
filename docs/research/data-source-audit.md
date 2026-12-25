# Data Source Audit

**Audit date:** 25 December 2026 (Asia/Dhaka)  
**Evidence:** [api-probe-latest.json](evidence/api-probe-latest.json) · raw interpretation in [api-test-results.md](api-test-results.md). Quoted readings and event counts are from the 11:26 probe run; the evidence file is refreshed on each run (latest 12:40 +06:00) and keeps the same statuses/counts while model values move.  
**Re-run command:** `node scripts/probe-sources.mjs`

## 1. Decision summary

| Provider | Role in MVP | Live status | Why |
|---|---|---|---|
| Open-Meteo Weather Forecast API | **Core** | 200, CORS `*` | No key, district-level forecast, five-day hourly/daily data, clear model caveats |
| Open-Meteo Air Quality API (CAMS global) | **Core** | 200, CORS `*` | Nationwide modeled PM2.5/PM10/AQI; must be labelled modeled, ~45 km grid |
| USGS Earthquake GeoJSON feeds + FDSN API | **Core** | 200, CORS `*` | Live M2.5+ weekly feed and regional query; open, documented |
| BMD CAP RSS + CAP 1.2 XML | **Core (via proxy)** | 200, no CORS | Official machine-readable warnings with severity, expiry and polygons; needs same-origin proxy |
| OCHA COD-AB Bangladesh (HDX) | **Core (location registry)** | 200, CORS `*` | 8 divisions, 64 districts, 507 admin-3 units with P-codes, parent codes and coordinates |
| geoBoundaries BGD ADM1/ADM2/ADM3 | Reference / geometry validation | 200, CORS `*` | Simplified district geometry is small; ADM3 lacks parent codes |
| BMD USF Instant Alert API | **Deferred** | 200, CORS `*` | Data exists, but endpoint is undocumented and has no visible reuse terms |
| BMD main site, cyclone page, bulletins | Official link-out | 200 | Authoritative context and fallback links |
| DDM AWARE | Official link-out | 200 | Public web-GIS and incident pages, but no documented public API |
| FFWC / BWDB | Official link-out only | App 200; protected API 403 | No open structured river data; private internal header is not used |
| Open-Meteo Geocoding | Verified, not required | 200, CORS `*` | Local COD-AB search is enough; avoids extra third-party dependency |
| aqi.bd | Reference only | 200 | Local low-cost sensor dashboard; no documented API or reuse licence |
| DoE Bangladesh | Official link-out | curl 200; Node fetch TLS failure | Daily AQI reports exist; no documented API verified |
| IQAir / AirVisual | Not integrated | Public page returned 429 to probe | Commercial terms, air-quality only |

Live status counts from the latest probe: **25 of 27 requests succeeded**. The two failures were the protected FFWC endpoint (403, expected) and the DoE homepage from Node's default certificate store (curl with the system trust store reached it with 200). Neither is a core source.

## 2. Core providers

### 2.1 Open-Meteo — Weather Forecast API

| Field | Finding |
|---|---|
| Provider | Open-Meteo (OpenMeteo GmbH, Switzerland), aggregating national weather models |
| Official URL | [open-meteo.com](https://open-meteo.com/) |
| API endpoint | `https://api.open-meteo.com/v1/forecast` |
| Data type | **Forecast**; `current` values are model-derived, not local station observations (the response interval was 900 seconds) |
| Geographic coverage | Global; tested at Dhaka coordinates (23.8103, 90.4125) |
| Model / resolution | `best_match` combines DWD ICON, NOAA GFS and ECMWF IFS with regional models where available ([docs](https://open-meteo.com/en/docs)). For Bangladesh the selected grid point was 23.796133, 90.38055 at 19 m elevation. |
| Update frequency | Model-dependent; global models update every 1–6 hours, some models hourly. `current` refreshed at 15-minute intervals in the test. |
| Timestamps | ISO local time with `utc_offset_seconds`; request `timezone=Asia/Dhaka`. `current.time` is the model timestamp, not fetch time. |
| Authentication | None for the free non-commercial API |
| CORS | `access-control-allow-origin: *` observed |
| Rate limits | Free tier: 600/minute, 5,000/hour, 10,000/day; limits applied per IP/application. Serverless hosts may be limited sooner ([terms](https://open-meteo.com/en/terms)). |
| Licensing | Data under CC BY 4.0; **free API for non-commercial use only**. Commercial use requires a paid plan and customer endpoint/API key. |
| Attribution | Must credit Open-Meteo with a link near displayed data, e.g. “Weather data by Open-Meteo.com”, and attribute the underlying model providers. |
| Live test | `200`, 961 ms, 5,951 bytes. Returned current conditions, 120 hourly steps and 5 daily periods; 120 hourly samples from 2026-12-25 00:00 to 2026-12-29 23:00 local. |
| Fallback | Show stale last-good data with its original timestamp, then an unavailable state linking to Open-Meteo and BMD (`bmd.gov.bd`). |

**MVP use:** temperature, feels-like, humidity, precipitation, rain, precipitation probability, wind speed/direction, WMO weather code and five-day daily summary. Request one location at a time and cache for 10 minutes.

### 2.2 Open-Meteo — Air Quality API (CAMS global)

| Field | Finding |
|---|---|
| Provider | Open-Meteo, serving Copernicus Atmosphere Monitoring Service (CAMS) model data |
| Official URL | [Air Quality API docs](https://open-meteo.com/en/docs/air-quality-api) |
| API endpoint | `https://air-quality-api.open-meteo.com/v1/air-quality` |
| Data type | **Modeled forecast**; explicitly not a reading from a local monitoring station |
| Geographic coverage | Global. For Bangladesh the applicable product is **CAMS Global Atmospheric Composition Forecasts**, 0.4° (~45 km), 3-hourly, 5-day forecast, updated every 12 hours per docs. |
| Grid in test | 23.800003, 90.399994; 19 m elevation; requested `domains=cams_global` |
| Update frequency | CAMS global updates every 12 hours; `current` values are model-interpolated (interval 3600 s in the response) |
| Timestamps | `current.time` (hourly), `hourly.time[]`; use `Asia/Dhaka` |
| Authentication | None for free non-commercial API |
| CORS | `*` observed |
| Rate limits | Same Open-Meteo free-tier limits as above |
| Licensing | CC BY 4.0; free tier non-commercial only for API access |
| Attribution | Credit Open-Meteo and CAMS/ECMWF as data providers; link to licence and indicate modifications (normalisation) |
| Live test | `200`, 783 ms, 4,887 bytes. At 11:00 Dhaka time on 25 Dec 2026 the modeled grid returned US AQI 180, PM2.5 59.5 µg/m³, PM10 61 µg/m³, NO₂ 9.5, SO₂ 9.7, O₃ 119, CO 654 µg/m³. |
| Fallback | Show last-good modeled reading with model time and a clear stale badge; otherwise unavailable state linking to Open-Meteo and DoE. |

**MVP use:** US AQI (explain the US EPA scale), PM2.5, PM10, NO₂, SO₂, O₃, CO, 3-day hourly AQI/PM trend. Always label “CAMS global model • 45 km grid • not a local sensor”.

**Licensing note:** the free tier cannot be used for a commercial service, advertising-supported site or paid subscription. Any future paid institutional tier must budget for an Open-Meteo commercial plan before launch.

### 2.3 USGS Earthquake Hazards Program

| Field | Finding |
|---|---|
| Provider | U.S. Geological Survey (USGS) Earthquake Hazards Program |
| Official URL | [Earthquake feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) · [FDSN event web service](https://earthquake.usgs.gov/fdsnws/event/1/) |
| API endpoints | `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson` (global M2.5+ past 7 days); `https://earthquake.usgs.gov/fdsnws/event/1/query` |
| Data type | **Reported observation** by seismic networks; event magnitude/depth are source estimates |
| Geographic coverage | Global; FDSN query tested for Bangladesh bounding box (20.5–26.7°N, 88–92.7°E) |
| Update frequency | Summary feeds updated every minute per USGS docs |
| Timestamps | `properties.time` and `updated` are Unix milliseconds UTC; `metadata.generated` is the feed generation time |
| Authentication | None |
| CORS | `*` observed |
| Rate limits | No published hard limit encountered; FDSN query returned 200. Keep requests cached and avoid aggressive polling. |
| Licensing | USGS-authored data is U.S. public domain; credit USGS and link event pages. Confirm agency credit requirements before redistribution. |
| Live test | Weekly feed `200`, 546 ms, 346 events. Nearest event to Dhaka: M4.8, “15 km NNE of Netrakona, Bangladesh”, 24 Dec 2026 05:23:15 UTC, depth 10 km, 138.6 km from Dhaka, reviewed, [event page](https://earthquake.usgs.gov/earthquakes/eventpage/us7000u89s). Regional 90-day M2.5+ query returned 1 event. |
| Fallback | Keep last feed with generation timestamp; link to USGS latest earthquakes and BMD. |

**MVP use:** global M2.5+ 7-day feed for world/regional context; regional query for Bangladesh-view events. Provide filters: 7-day global, Bangladesh region, magnitude range, distance from selected district. Always show feed coverage and thresholds. Do not claim completeness below the threshold.

### 2.4 BMD CAP Alerts (Bangladesh Meteorological Department)

| Field | Finding |
|---|---|
| Provider | Bangladesh Meteorological Department (BMD), Storm Warning Centre |
| Official URL | [BMD CAP Alerts](https://cap.bmd.gov.bd/bmd-cap-alerts/) |
| API endpoints | RSS: `https://cap.bmd.gov.bd/api/cap/rss.xml`; each item links to CAP 1.2 XML under `https://cap.bmd.gov.bd/api/cap/<uuid>.xml` |
| Data type | **Official alert / bulletin** (CAP 1.2: `status=Actual`, `msgType=Alert`, `scope=Public`) |
| Geographic coverage | Bangladesh; divisions/districts listed in `areaDesc` plus CAP polygons (example feed items had 2–626 polygons per alert) |
| Update frequency | Event-driven; RSS `lastBuildDate` was 10 Dec 2026 08:00 UTC on the audit date. Latest five items are exposed. |
| Timestamps | `sent`, `effective`, `onset`, `expires` in ISO 8601 UTC; RSS `pubDate` in RFC 822 |
| Authentication | None |
| CORS | **No `Access-Control-Allow-Origin` header** on RSS or CAP XML. Browser fetch from another origin will fail; proxy required. |
| Rate limits | Not documented. Feed is small; cache 5 minutes and fetch only latest 5 CAP files. |
| Licensing | RSS channel declares `<copyright>public domain</copyright>`. No formal API terms page found. Treat as public-domain official content, attribute BMD and link to the original, and re-confirm before commercial redistribution. |
| Attribution | “Bangladesh Meteorological Department (BMD) — CAP Alerts” with original CAP/web links |
| Live test | RSS `200`, 96 ms, 5,421 bytes, 5 items. All 5 were expired at probe time. Fields parsed: event (Rain/Wind), severity (Moderate/Severe/Minor), urgency, certainty, effective/onset/expires, headline, description, instruction, web link, areas, polygons. |
| Fallback | Proxy returns structured error; UI shows last-good CAP items with source timestamps and labels them stale/expired; link to BMD CAP landing page. |

**MVP use:** the official alert backbone. Show active items at the top; place expired items in a clearly labelled “recent bulletins” section. Do not show expired polygons on the map. Feed text is English; keep original wording intact and frame it with Bangla context.

### 2.5 BMD CAP — feed caveats

- The RSS returns only the latest five items. Older active warnings could exist outside the feed; always link to the full BMD CAP page.
- At audit time all five items were expired, so “0 active official CAP alerts” was the correct reading, not an error.
- The CAP polygons can be large (626 polygons in one alert). The proxy should pass through only what the client needs, and the map should render polygons only for active or explicitly selected alerts, simplifying geometry if needed.
- The BMD CAP landing page loads but has no CORS either; proxy both feed and detail data.

### 2.6 OCHA COD-AB Bangladesh — location registry

| Field | Finding |
|---|---|
| Provider | UN OCHA Regional Office for Asia and the Pacific, via HDX |
| Official URL | [COD-AB Bangladesh](https://data.humdata.org/dataset/cod-ab-bgd) |
| Download package | `https://data.humdata.org/api/3/action/package_show?id=cod-ab-bgd`; resources include GeoJSON zip (25.1 MB), SHP zip (25.4 MB), GDB zip (12.2 MB), XLSX (137 KB) |
| Data type | Reference administrative boundaries and capitals |
| Geographic coverage | Bangladesh: ADM0 + 8 divisions + 64 districts + 507 admin-3 units (495 upazilas + 12 city corporations, per dataset notes) |
| Version / date | Reviewed 1 June 2025; valid for humanitarian use since 21 May 2023; HDX last modified 18 Dec 2026 |
| Fields (XLSX inspected) | Admin 1–3 names, `adm*_pcode`, parent P-codes, `adm*_srcid`, area; `bgd_admincapitals` has `x_coord`/`y_coord` for 507 rows: 1 country, 7 divisions, 56 districts and 443 admin-3 units. Missing centroids must be computed from boundary geometry, not guessed. |
| Update frequency | Occasional; treat as static and pin a downloaded version with its checksum |
| Timestamps | Dataset metadata only; no live data |
| Authentication | None |
| CORS | `*` observed on HDX API and XLSX download |
| Rate limits | Not documented; download once during build, do not fetch at runtime |
| Licensing | **Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)** |
| Attribution | “Administrative boundaries: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB v01 (2025), CC BY-IGO” |
| Live test | HDX API `200`, 910 ms; XLSX `200`, 2,624 ms, 137,424 bytes on disk. Workbook sheets: admin0 (1 row), admin1 (8), admin2 (64), admin3 (507), capitals (507 data rows: 1 country, 7 divisions, 56 districts, 443 admin-3), adminlines, adminpoints. |
| Fallback | Bundle the processed, versioned geography in the app; no runtime download needed |

**MVP use:** primary registry for division/district/admin-3 selection, search, parent hierarchy, centroids and map boundaries. Build a small static mapping of Bangla names for 8 divisions + 64 districts, checked against a public source; keep English names and P-codes as canonical keys. The 507 admin-3 units are selectable for local context, but the UI must say weather is from the nearest model grid cell and no upazila-specific observations are implied.

### 2.7 geoBoundaries BGD (reference geometry)

| Field | Finding |
|---|---|
| Provider | geoBoundaries (William & Mary geoLab) |
| API | `https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM1/` (also ADM2, ADM3) |
| Counts / licence | ADM1: 8, CC0 1.0, source Wikimedia Commons (2015). ADM2: 64, CC BY 3.0 IGO, source BBS/OCHA ROAP (2020). ADM3: 544, CC BY 3.0 IGO, source BBS/OCHA ROAP (2020). |
| Simplified downloads | ADM2 1.69 MB, ADM3 3.99 MB; full ADM2 46.55 MB, ADM3 124.74 MB |
| CORS | `*` observed |
| Limitation | No parent P-code hierarchy; ADM3 count (544) differs from current COD-AB (507) |
| Use | Optional lightweight district geometry if processing COD-AB produces a larger file; attribute BBS/OCHA/geoBoundaries |

## 3. Candidates assessed but not integrated

### 3.1 BMD USF upazila forecast / instant-alert service

| Field | Finding |
|---|---|
| Observed endpoints | `https://usf.bmd.gov.bd/` and `https://usf.bmd.gov.bd/api/common/instantalert/weatheralert/{param}/{fdate}` |
| How found | Linked from the public DDM AWARE weather page; AWARE calls `/api/common/instantalert/weatheralert/...` and related `weatheralertdata` endpoints |
| Data type | Official district/upazila forecast alert layers (rainfall, temperature, etc.) |
| Live test | `GET .../weatheralert/1/2026-12-25` → 200 with empty result; `GET .../weatheralert/1/2026-12-24` → 200, 18,888 bytes, 64 district rows, fields include `forecast_date`, `step_start`, `step_end`, `val_min/avg/max`, `unit`, `category`, `threshold`, `ADM2_PCODE`. All 64 rows were category “No Alert” on the date tested. CORS `*`. |
| Authentication | None observed |
| Licensing / terms | No published API documentation, rate limits, licence or attribution terms found |
| Decision | **Deferred.** Do not depend on an undocumented endpoint without written permission or published terms. Revisit after contacting BMD/RIMES; could add official upazila forecast layers if cleared. |

### 3.2 FFWC / BWDB river and flood data

| Field | Finding |
|---|---|
| Provider | Flood Forecasting & Warning Centre, Bangladesh Water Development Board (implemented with RIMES) |
| Official URL | [ffwc.gov.bd/app](https://ffwc.gov.bd/app); legacy portal [old.ffwc.gov.bd](http://old.ffwc.gov.bd/) |
| Structured API | `https://api.ffwc.gov.bd/` returned `200 {}`. App endpoint `/data_load/messages/` returned **403** with no CORS. A `main.*.js` bundle contains an internal-header mechanism used by the first-party app. |
| Probe ethics | No credentials, cookies, referer tricks or private headers were sent. The internal key visible in the public bundle was **not copied or used**. |
| Accessible public assets | Static bulletin PDF `https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf` returned 200 (CORS `*`). Legacy site returned 200 over plain HTTP only (not HTTPS). |
| Data needed | Station list, water level, danger level, 1/3/5-day forecasts, warning status, observation history |
| Licensing | No open API licence or developer terms found |
| Decision | **Not integrated.** Build an honest Flood & River source panel with links to FFWC. No river readings, danger levels or flood classifications will be invented or scraped from private endpoints. |

### 3.3 DDM AWARE and PROVATi3

| Field | Finding |
|---|---|
| Provider | Department of Disaster Management (DDM), Ministry of Disaster Management and Relief |
| Official URL | [aware.ddm.gov.bd](https://aware.ddm.gov.bd/home) · [PROVATi3 services](https://provati.ddm.gov.bd/wehave.php) |
| Public pages tested | Home (200), hazards (200), incidents (200, includes filter UI and a “Download CSV” control) |
| Features observed | Multi-hazard web-GIS (flood, flash flood, cyclone, lightning, landslide, earthquake, rain, heat/cold, wind), incident reports, emergency numbers; PROVATi3 page describes Bangla/English AWARE mobile app with offline guidance and incident photo reporting |
| API / CORS | No documented public API found; pages returned no CORS header |
| Licensing | Government content; no open reuse licence found for automated ingestion |
| Decision | **Official link-out** and benchmark. No scraping in the MVP. Potential partner for post-MVP data-sharing. |

### 3.4 Department of Environment (DoE) air quality

| Field | Finding |
|---|---|
| Provider | Department of Environment, Ministry of Environment, Forest and Climate Change |
| Official URL | [doe.gov.bd](https://doe.gov.bd/) |
| What exists | Daily Air Quality Index reports published as web/PDF reports; media regularly cite DoE daily AQI figures |
| API test | Node fetch failed at TLS chain verification with default CA store; `curl.exe` using the Windows trust store returned `200` in 1.0 s with 269,250 bytes. This is a TLS-store discrepancy, not a confirmed outage. |
| Decision | **Link-out only.** No documented API verified; official reports are not ingested automatically. |

### 3.5 aqi.bd

| Field | Finding |
|---|---|
| Provider | Smart Air Bangladesh, powered by AirGradient; author Tahmid Noor Rahman |
| URL | [aqi.bd](https://aqi.bd/) · [dashboard.js](https://aqi.bd/assets/js/dashboard.js) |
| What it shows | Live US EPA AQI, PM2.5, PM10, temperature and humidity from low-cost sensors; city centres in the script cover Dhaka, Gazipur and Khulna |
| Live test | Home 200 (9,380 bytes), script 200 (12,994 bytes), no CORS header |
| Licensing / API | No public API or reuse licence found; code is client-side only and sensor data is embedded via its own endpoints |
| Decision | **Reference and optional link-out**, not a data source. Low-cost sensors are not regulatory-grade; do not copy readings without permission. |

### 3.6 IQAir / AirVisual and other commercial AQI sites

- [IQAir Bangladesh](https://www.iqair.com/air-quality/bangladesh) is a commercial global air-quality product with historical data and APIs sold separately. The public page returned HTTP 429 to the link check (rate limiting), so no detailed audit is claimed.
- **Decision:** not integrated. Commercial terms and coverage would need review if an institutional air-quality product is considered later.

### 3.7 Google Flood Hub

- [Flood Hub](https://sites.research.google/floods/) gives approximate flood conditions and direct users to official sources; Google Research describes up to seven-day AI flood forecasting and alerts.
- **Decision:** adjacent channel and inspiration for forward-looking warnings, not a data source for this MVP; no public ingestion API was evaluated.

## 4. Geography pipeline decision

1. Download the COD-AB GeoJSON zip and XLSX once during build week; store the raw archive under a documented data folder or fetch via a pinned script (not committed if size is unreasonable).
2. Convert boundaries to simplified GeoJSON/TopoJSON with a documented simplification tolerance; keep district polygons lightweight enough for mobile (target under ~600–800 KB gzipped for the default map layer).
3. Merge the XLSX capitals table for available coordinates and P-codes, and compute centroids from polygon geometry for the missing units (notably 1 division and 8 districts). Do not geocode district coordinates from a search engine.
4. Keep a manual, reviewed Bangla name table for the 8 divisions and 64 districts. Admin-3 Bangla names are optional; if not reliably sourced, show English admin-3 names inside the Bangla UI rather than inventing transliterations.
5. Verify counts and sample districts (Dhaka, Chattogram, Rangpur, Sylhet, Barishal, Khulna, Mymensingh, Rajshahi) during the build.
6. Note admin-3 nuance: COD-AB includes 12 city corporations in addition to 495 upazilas. Label those 12 as city corporations, not upazilas.

## 5. Attribution and licence register

| Source | Licence / terms | Required attribution or action |
|---|---|---|
| Open-Meteo weather & air quality | CC BY 4.0 data; free API non-commercial only; paid plan for commercial use | “Weather data by Open-Meteo.com” link; CAMS/ECMWF credit for air quality; paid plan before any commercial launch |
| USGS earthquakes | U.S. public domain (USGS-authored) | Credit USGS and link each event page |
| BMD CAP | RSS declares `public domain`; no formal API terms page | Credit “Bangladesh Meteorological Department (BMD) — CAP Alerts” and link original alert; confirm before commercial redistribution |
| OCHA COD-AB | CC BY-IGO | Credit OCHA ROAP / BBS and link dataset; indicate modifications (simplification) |
| geoBoundaries (if used) | ADM1 CC0; ADM2/ADM3 CC BY 3.0 IGO | Credit geoBoundaries / BBS / OCHA ROAP |
| Leaflet | BSD-2-Clause | Keep licence notice in dependency metadata |
| Map tiles (CARTO / OpenStreetMap) | CARTO basemaps: OSM data ODbL + CARTO attribution; OpenStreetMap tiles have a usage policy | In-map attribution and link; no bulk tile scraping; keep usage modest, consider a tile-free district base if limits are a concern |
| Fonts: Anek Bangla, Hind Siliguri, IBM Plex Mono | SIL OFL 1.1 | Keep font licence files in the bundle; no resale of fonts |
| aqi.bd, DDM AWARE, FFWC, DoE | No open reuse licence found / protected endpoints | Link-out only; no automated ingestion |

## 6. Re-verification checklist

Run these checks on 1 January 2027 and again before final submission:

- `node scripts/probe-sources.mjs` exits with zero **core** failures.
- BMD CAP feed still returns CAP 1.2 and still needs a proxy.
- FFWC API has not opened a documented public endpoint (if it has, capture its docs and licence terms before adding river data).
- Open-Meteo free-tier terms have not changed.
- COD-AB has no newer version that changes counts or P-codes.
- External links in README and Data Sources page resolve.
