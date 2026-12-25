# Data Source Audit

**Audit date:** 25 December 2026 (Asia/Dhaka). Updated after Pre-Build Audit 02.  
**Evidence:** [api-probe-latest.json](evidence/api-probe-latest.json) · [flood-api-probe-latest.json](evidence/flood-api-probe-latest.json) · [geography-audit-latest.json](evidence/geography-audit-latest.json) · raw interpretation in [api-test-results.md](api-test-results.md). The main probe file is refreshed on each run (latest run 13:17 +06:00); provider statuses and item counts stayed stable while model values moved.  
**Re-run commands:** `node scripts/probe-sources.mjs` · `node scripts/probe-flood.mjs` · `python scripts/audit-geography.py`

## 1. Decision summary

| Provider | Role in MVP | Live status | Why |
|---|---|---|---|
| Open-Meteo Weather Forecast API | **Core** | 200, CORS `*` | No key, district-level forecast, five-day hourly/daily data, clear model caveats |
| Open-Meteo Air Quality API (CAMS global) | **Core** | 200, CORS `*` | Nationwide modeled PM2.5/PM10/AQI; must be labelled modeled, ~45 km grid |
| USGS Earthquake GeoJSON feeds + FDSN API | **Core** | 200, CORS `*` | Live M2.5+ weekly feed and regional query; open, documented |
| BMD CAP RSS + CAP 1.2 XML | **Core (via proxy)** | 200, no CORS | Official bilingual CAP 1.2 alerts with severity, expiry and polygons; feed exposes latest 5 items only and needs a same-origin proxy |
| OCHA COD-AB Bangladesh (HDX) | **Core — sole authoritative geography** | 200, CORS `*` | 8 divisions, 64 districts, 507 admin-3 units with canonical P-codes, parent codes and boundaries; capitals need crosswalk + point-on-surface fallback |
| Open-Meteo Global Flood API (GloFAS v4) | **Not integrated — rejected for MVP** | 200, CORS `*` | Modeled river discharge only; nearest grid cell selected a tiny/wrong river at 6 of 8 tested COD-AB points, orders-of-magnitude local variation, no source timestamp/threshold. See 3.8 |
| geoBoundaries BGD ADM1/ADM2/ADM3 | Reference only — **not bundled or mixed** | 200, CORS `*` | Different ADM3 count (544 vs 507), no COD P-codes or parent hierarchy; using it would create an unverified crosswalk |
| BMD USF Instant Alert API | **Deferred** | 200, CORS `*` | Data exists, but endpoint is undocumented and has no visible reuse terms |
| BMD main site, cyclone page, bulletins | Official link-out | 200 | Authoritative context and fallback links |
| DDM AWARE | Official link-out | 200 | Public web-GIS and incident pages, but no documented public API |
| FFWC / BWDB | Official link-out only; **access request drafted, not sent** | App 200; protected API 403; API landing live `{}` / indexed copy available | No public structured river data or registration form verified; private internal header is not used |
| Open-Meteo Geocoding | Verified, not required | 200, CORS `*` | Local COD-AB search is enough; avoids extra third-party dependency |
| aqi.bd | Reference only | 200 | Local low-cost sensor dashboard; no documented API or reuse licence |
| DoE Bangladesh | Official link-out | curl 200; Node fetch TLS failure | Daily AQI reports exist; no documented API verified |
| IQAir / AirVisual | Not integrated | Public page returned 429 to probe | Commercial terms, air-quality only |

Main probe status counts (latest run 13:17 +06:00): **25 of 27 requests succeeded**. The two failures were the protected FFWC endpoint (403, expected) and the DoE homepage from Node's default certificate store (curl with the system trust store reached it with 200). Neither is a core source. The separate Flood API probe passed HTTP-wise (all forecast/detail requests returned 200 except the deliberate pre-1984 date test, which returned 400) but failed the product-reliability test.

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
| Data type | **Official alert / bulletin** — CAP 1.2. Feed observed: 4 `Alert` + 1 `Update`; all `status=Actual`, `scope=Public`. |
| Geographic coverage | Bangladesh; each alert carries **two `<info>` blocks** (`en-us` and `bn-bd`), each with its own areas and polygons. Per-info polygon counts in the latest 5 items: 71, 313, 1, 14, 106 (the earlier doubled counts 142/626/… came from counting both language blocks). |
| Update frequency | Event-driven; RSS `lastBuildDate` was 10 Dec 2026 08:00 UTC on the audit date. Latest five items are exposed. |
| Timestamps | `sent`, `effective`, `onset`, `expires` in ISO 8601 UTC; RSS `pubDate` in RFC 822. `effective` and `expires` were present on all 5 items; `onset` only on item 1. |
| Authentication | None |
| CORS | **No `Access-Control-Allow-Origin` header** on RSS or CAP XML. Browser fetch from another origin will fail; proxy required. |
| Rate limits | Not documented. Feed is small; cache 5 minutes and fetch only latest 5 CAP files. |
| Licensing | RSS channel declares `<copyright>public domain</copyright>`. No formal API terms page found. Treat as public-domain official content, attribute BMD and link to the original, and re-confirm before commercial redistribution. |
| Attribution | “Bangladesh Meteorological Department (BMD) — CAP Alerts” with original CAP/web links |
| Live test | RSS `200`, 96 ms, 5,421 bytes, 5 items (13:17 run: 4 Alert + 1 Update; 2 references on the Update; both `en-us` and `bn-bd` present on all 5). All 5 were expired at probe time. Every extracted English and Bangla info block had event, headline, description and instruction; Bangla events were বৃষ্টি / বায়ু. |
| Fallback | Proxy returns structured error; UI shows last-good CAP items only in a clearly marked stale/unverified state (freshness forced stale, no map polygons, no “confirmed active” count), link to BMD CAP landing page. Offline/expired items never render as active. |

**MVP use:** the official alert backbone. Parse both `<info>` languages; prefer `bn-bd` for the primary display and keep `en-us` as an expandable original. Show active items only when status/message/timing/scope and feed freshness pass the rules in 2.5; place expired items in a clearly labelled “recent bulletins” section. Do not show expired or unverified polygons on the map.

### 2.5 BMD CAP — reliability, expiry and feed-state rules

These rules are normative for the future alert engine and must be reflected in the proxy, contracts and tests.

**What the feed can and cannot prove**

- The RSS exposes only the **latest five items**. Zero active items among those five means exactly that: none of the latest five is active at this moment. It is **not proof that no active warning exists anywhere in Bangladesh**. The UI must say “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি” and link to the full BMD CAP page; it must never say “সারাদেশে কোনো সতর্কতা নেই” or show a green all-clear.
- A healthy feed with five expired items (the state on 25 Dec 2026) is not an error. A fetch failure, an empty RSS item list or unparseable XML is an error/anomaly and must **not** be rendered as “0 active alerts”.
- `lastBuildDate` is the last feed publication time, not fetch time. It can be days old during quiet periods; freshness is based on `fetchedAt`, while `lastBuildDate` is shown as source metadata. If `lastBuildDate` is missing/invalid, set `sourceUpdatedAt = null` and keep going with a warning.

**CAP 1.2 parsing requirements**

- Some nodes are repeated (`info`, `area`, `polygon`); a parser must treat single and repeated nodes consistently. Namespace prefixes may vary, so match local names.
- **Bilingual info:** every item in the 25 Dec feed has two `<info>` blocks with equal timing/severity but separate `language`, `event`, `headline`, `description`, `instruction` and `area` lists. Select `primaryInfo` = `bn-bd` when complete enough, else `en-us`, else the first block; fall back field-by-field and record the chosen language. Use only the primary info's polygons on the map (never concatenate both languages' identical areas).
- Message fields: `status` (`Actual`, `Exercise`, `System`, `Test`, `Draft`), `msgType` (`Alert`, `Update`, `Cancel`, `Ack`, `Error`), `scope` (`Public`, `Restricted`, `Private`), `references` (space-separated `sender,identifier,sent` triples). The 25 Dec feed includes one `Update` carrying two references. **Reference safety:** an in-feed Update supersedes the referenced in-feed alert(s); an in-feed Cancel cancels them; references to identifiers outside the latest-five feed (or to partial/ambiguous ids) are recorded as `unresolvedReferences` and change no item state. Never infer that an out-of-feed message is active or inactive. A reference-incomplete Update (no references, or any unresolved reference) can never be `active_confirmed`; on a live feed it is shown as `active_unverified` with the BMD CAP caveat. Conflicting duplicate ids are quarantined as `ambiguous_duplicate`, never active; exact duplicates are deduplicated once.
- Timing: `effective`, `onset` (optional), `expires`; `sent` top-level. All must parse as valid ISO timestamps or be treated as absent. A missing/invalid expiry or effective time must never be guessed from RSS `pubDate` for emergency display; mark the item timing-unknown/data-quality and exclude it from active counts, polygons and emergency styling.
- Entities and newlines in descriptions/instructions are decoded to plain text; upstream HTML is never rendered. Strings are capped; URLs restricted to `https://cap.bmd.gov.bd/...`; polygons are validated against generous Bangladesh bounds, closed, converted `[lat,lon] → [lon,lat]`, and capped per alert/response.

**Alert-state derivation (`resolveCapAlerts(alerts, now, feedState)`)**

| Condition | Result | Active count? | Map polygons? | UI treatment |
|---|---|---|---|---|
| `status` not `Actual`, `scope` not `Public`, or `msgType` not `Alert/Update` (e.g. `Cancel`, `Ack`, `Error`, `Exercise`, `Test`, `Draft`) | `non_public` / `cancelled` | No | No | Cancelled/superseded items may appear in recent bulletins labelled “প্রত্যাহৃত/প্রতিস্থাপিত”; Ack/Error/Test/Draft are omitted or shown only as data-quality notes |
| `msgType` is `Update`/`Alert` but a later message in the same feed references its identifier (an `Update` supersedes it or a `Cancel` cancels it) | `superseded` / `cancelled` | No | No | Shown only as a neutral replaced/cancelled bulletin; never active |
| `msgType` is `Cancel`/`Ack`/`Error` and it has no earlier item in the feed | not an emergency item | No | No | Data-quality note only; references to items outside the latest five cannot be applied retroactively |
| `effectiveAt` missing/invalid, or `expiresAt` missing/invalid, or `expiresAt <= effectiveAt` | `timing_unknown` | No | No | Data-quality warning; excluded from timeline emergency sections |
| `effectiveAt > now` and valid `expiresAt > effectiveAt` | `upcoming` | No | No | “শুরু হবে” chip in timeline only |
| `effectiveAt <= now < expiresAt`, feed freshness is **fresh** (≤ 6 min, online, fetch succeeded), and (for `msgType=Update`) at least one reference exists and every reference resolves to a unique non-ambiguous in-feed alert | `active_confirmed` | **Yes** | **Yes** (CAP severity style) | Official alert card, active count, map polygons |
| `msgType=Update` with zero references or with any unresolved/out-of-feed/ambiguous reference; own status/scope/timing otherwise active-valid and feed live | `active_unverified` (reference-incomplete) | No | **No** | “হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না। BMD CAP পেজে দেখুন।” Never confirmed |
| Same timing valid, but feed freshness is **aging** (6–20 min), **stale** (> 20 min), offline, or last fetch errored | `active_unverified` | No | **No** | “সর্বশেষ সফল যাচাই অনুযায়ী সক্রিয়; ফিড এখন যাচাইকৃত নয়” warning; not counted as confirmed, no polygons |
| `expiresAt <= now` | `expired` | No | No | “মেয়াদোত্তীর্ণ বুলেটিন” neutral/dashed styling; recent list only (max 30 days); never red/alarm |

**Feed-level UI states**

| Feed state | Condition | Dashboard / Alert Center behaviour |
|---|---|---|
| `live` | Fetch succeeded, freshness fresh, ≥1 parsed item | Normal timeline; active counts only from `active_confirmed` |
| `aging` | Fetch succeeded, freshness aging | Show warning “CAP ফিড কিছুটা পুরোনো”; temporally active items become `active_unverified` |
| `stale` | Snapshot exists but freshness stale/offline | Persistent stale/offline notice; no confirmed active count; no polygons; snapshot items re-evaluated against `now` |
| `error` | Fetch failed but a snapshot exists | Error notice + “সর্বশেষ সংরক্ষিত তথ্য, যাচাই করা যায়নি”; all items unverified; no polygons; retry + BMD link |
| `unavailable` | Fetch failed and no snapshot | Honest unavailable state; never show “0 active” |
| `empty_feed` | RSS parses but has zero `<item>` | Anomaly warning; not proof of no alerts; link to BMD CAP page |
| `no_active_in_feed` | Live/aging, items parsed, zero `active_confirmed` | “ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই” + scope caveat + recent expired bulletins; never “no warnings anywhere” |

Other rules: the BMD CAP landing page also lacks CORS and is not scraped for active status; feed items are re-evaluated whenever the component renders or the clock crosses `effectiveAt`/`expiresAt`; cached/offline snapshots never bypass these rules; map polygons render only for `active_confirmed` items while feed freshness is fresh.

### 2.6 OCHA COD-AB Bangladesh — location registry

| Field | Finding |
|---|---|
| Provider | UN OCHA Regional Office for Asia and the Pacific, via HDX |
| Official URL | [COD-AB Bangladesh](https://data.humdata.org/dataset/cod-ab-bgd) |
| Download package | `https://data.humdata.org/api/3/action/package_show?id=cod-ab-bgd`; resources include GeoJSON zip (25.1 MB), SHP zip (25.4 MB), GDB zip (12.2 MB), XLSX (137 KB) |
| Data type | Reference administrative boundaries and capitals |
| Geographic coverage | Bangladesh: ADM0 + 8 divisions + 64 districts + 507 admin-3 units (495 upazilas + 12 city corporations, per dataset notes) |
| Version / date | Reviewed 1 June 2025; valid for humanitarian use since 21 May 2023; HDX last modified 18 Dec 2026 |
| Fields (COD-AB files inspected) | Canonical boundaries: `bgd_admin1/2/3.geojson` contain `adm*_pcode` (e.g. `BGD.003.001`), `adm*_srcid` (e.g. `BD3026`), parent P-codes, names, `area_sqkm`; GeoJSON CRS is `urn:ogc:def:crs:OGC:1.3:CRS84`. Capitals: XLSX `bgd_admincapitals` has 507 rows (1 country, 7 divisions, 56 districts, 443 admin-3 rows = **438 unique admin-3 source keys + 5 duplicate pairs**). **Field-name trap:** the capitals layer/table stores source-ID codes under `adm*_pcode` (e.g. `BD10040009`, not canonical `BGD.001.001.001`); crosswalk only via `adm*_srcid` ↔ capitals `adm*_pcode`/XLSX column, never by matching P-code strings directly. |
| Missing/duplicate capital points | No unique capital point for **1 division (Dhaka), 8 districts (Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet)** and **74 admin-3 units** (69 missing + 5 duplicated source keys: Fatikchhari, Gazipur Sadar, Kalihati, Dighalia, Bera). All 443 capital points that do match fall inside their canonical geometry. A bounding-box centre falls outside geometry for 2/64 districts and 16/507 admin-3 units; a vertex mean falls outside for 1/64 and 12/507 — neither is a valid fallback. Use a guaranteed point-on-surface algorithm (e.g. Turf `pointOnFeature`) and verify point-in-polygon. |
| Update frequency | Occasional; treat as static and pin a downloaded version with checksums |
| Timestamps | Dataset metadata only (`updated: 2026-12-18` in GeoJSON, `valid_from: 2023-05-21`); no live data |
| Authentication | None |
| CORS | `*` observed on HDX API and downloads |
| Rate limits | Not documented; download once during build, do not fetch at runtime |
| Licensing | **Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)** |
| Attribution | “Administrative boundaries: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB v01 (2025), CC BY-IGO”; note simplification/representative points/Bangla-name modifications |
| Live test | HDX API `200`; XLSX `200` (137,424 bytes on disk); GeoJSON zip `200` (25,108,816 bytes): `bgd_admin1.geojson` 8, `bgd_admin2.geojson` 64, `bgd_admin3.geojson` 507, `bgd_admincapitals.geojson` 507, `bgd_adminpoints.geojson` 580, `bgd_adminlines.geojson` 1,339. No duplicate canonical P-codes; all parent P-codes resolve; all coordinates inside Bangladesh bounds; 12 admin-3 names contain “City Corporation”. Full check: [geography-audit-latest.json](evidence/geography-audit-latest.json). |
| Fallback | Bundle the processed, versioned COD-AB geography in the app; no runtime download needed |

**MVP use (sole authoritative dataset):** COD-AB supplies divisions, districts, admin-3 units, canonical P-codes, parent hierarchy, boundaries and capital points. Do not mix geoBoundaries geometry or hierarchy into the primary registry. Curate reviewed Bangla names for 8 divisions + 64 districts; admin-3 Bangla names remain uncurated (show English admin-3 names inside the Bangla UI rather than inventing transliterations). Selection of admin-3 units is for local context; weather/air values remain nearest-model-grid values.

### 2.7 geoBoundaries BGD — reference only (not used)

| Field | Finding |
|---|---|
| Provider | geoBoundaries (William & Mary geoLab) |
| API | `https://www.geoboundaries.org/api/current/gbOpen/BGD/ADM1/` (also ADM2, ADM3) |
| Counts / licence | ADM1: 8, CC0 1.0, source Wikimedia Commons (2015). ADM2: 64, CC BY 3.0 IGO, source BBS/OCHA ROAP (2020). ADM3: 544, CC BY 3.0 IGO, source BBS/OCHA ROAP (2020). |
| Simplified downloads | ADM2 1.69 MB, ADM3 3.99 MB; full ADM2 46.55 MB, ADM3 124.74 MB |
| CORS | `*` observed |
| Limitation | No P-code or parent hierarchy; ADM3 count (544) differs from current COD-AB (507); different geometry vintage; mixing would require an unverified probabilistic name match |
| Decision | **Reference benchmark only.** Not bundled as geometry or hierarchy. COD-AB full-resolution boundaries are simplified directly during build (attribution updated for the modification). |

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
| Structured API — live | `https://api.ffwc.gov.bd/` and `https://api.ffwc.gov.bd/?format=api` returned `200` with body `{}` (2 bytes) without auth. App endpoint `/data_load/messages/` and `/data_load/scroller-messages/` returned **403**. `/register` and `/accounts/register` also returned 403. `/docs/`, `/swagger/`, `/openapi.json` returned 403. A `main.*.js` bundle contains an internal-header mechanism used by the first-party app. |
| Official API landing — indexed copy | A Keenable indexed copy of `https://api.ffwc.gov.bd/?format=api` (acquired 15 Dec 2026, retrieved 25 Dec 2026 via `max_age_hours=-1`) describes: real-time water levels, flood warnings, 24/48-hour forecasts, historical data, station geospatial data; support email **`api.support@bwdb.gov.bd`**; and “Developer Documentation: (Link will be provided upon registration)”. It does **not** publish registration steps, auth details, endpoint paths, rate limits or licence. Live verification of those claims is blocked by the gated landing page. |
| Registration / access process | No public registration form or process found. Live `/register` and `/accounts/register` return 403. The practical route is an email to `api.support@bwdb.gov.bd` (cc general FFWC contacts) requesting registration and documentation. A ready-to-send draft is in [ffwc-access-request-email.md](ffwc-access-request-email.md) — **not sent**. |
| Official contacts | API support (indexed page): `api.support@bwdb.gov.bd`. General FFWC (live legacy contact page `http://old.ffwc.gov.bd/index.php/contact` and public PDFs): `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`, `ffwc05@yahoo.com`; phone `+88-02-2222-30070`, `+88-02-2222-30071`; Pani Bhaban, Level 2, Block G, Office 214, Panthapath/72 Green Road, Dhaka-1205. |
| Probe ethics | No credentials, cookies, referer tricks or private headers were sent. The internal key visible in the public bundle was **not copied or used**. |
| Publicly available alternatives | (1) Static bulletin PDFs such as `https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf` returned 200 (CORS `*`); (2) legacy portal `http://old.ffwc.gov.bd/` returned 200 over plain HTTP only (HTTPS fails) — page labelled “Updated On: 20 Dec 2026 Beta version”, station blocks recorded 20 Dec 2026 09:00; (3) FFWC public Angular web app `https://ffwc.gov.bd/app` (interactive, not an open API); (4) official contact channels above. |
| Data needed | Station list, water level, danger level, 1/3/5-day forecasts, warning status, observation history |
| Licensing | No open API licence, terms or rate limits published on the indexed landing page; none found live. |
| Decision | **Not integrated.** Flood & River page remains an honest source panel with links to FFWC. No river readings, danger levels or flood classifications will be invented, scraped from the legacy HTML portal, or taken from private endpoints. Revisit only after written authorization + documentation arrive. |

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

### 3.8 Open-Meteo Global Flood API (GloFAS v4) — evaluated and rejected for MVP

**Question:** can Open-Meteo's Global Flood API supplement the flood module at Bangladesh locations using COD-AB representative points? **Answer: no, not reliably.** Keep it out of the live MVP.

| Field | Finding |
|---|---|
| Official docs | [Global Flood API](https://open-meteo.com/en/docs/flood-api) |
| Endpoint | `https://flood-api.open-meteo.com/v1/flood` |
| Model / data type | **Modeled** daily river discharge from GloFAS v4 (reanalysis/forecast/seasonal), in **m³/s** — not measured water level, not a warning, no danger threshold |
| Documented resolution | 0.05° (~5 km), daily; docs warn “the closest river might not be selected correctly” and suggest varying coordinates by 0.1° |
| Documented lengths | API default 92 forecast days, documented max 210; GloFAS forecast 30 days, seasonal up to 7 months; historical advertised from 1984 |
| Timestamps | `daily.time[]` dates only (no time-of-day); **no model issue time, no source timestamp, no forecast-run ID, no explicit model-version field** in the response. Use `timezone=GMT`; docs warn positive offsets select the previous UTC day's value. `timezone=Asia/Dhaka` changed the 5-day values (e.g. first value 15,811.48 vs 15,594.52 at the tested cell). |
| Response keys | `latitude, longitude, generationtime_ms, utc_offset_seconds, timezone, timezone_abbreviation, daily_units, daily` (plus daily variable arrays; no metadata/source-time block) |
| Auth / CORS | No key; CORS `*` observed. Same free-tier limits/terms as other Open-Meteo APIs. |
| Licensing | Open-Meteo API data CC BY 4.0; free API non-commercial only; GloFAS/Copernicus attribution required; paid Open-Meteo plan required for commercial use |
| Live test evidence | [flood-api-probe-latest.json](evidence/flood-api-probe-latest.json); script `scripts/probe-flood.mjs`; run 25 Dec 2026 13:10 +06:00 |

**Live test 1 — eight COD-AB administrative points (capital coordinates), 10-day forecast mean discharge and four 0.1° offsets:**

| COD-AB point (district, river context) | Capital-cell grid | Capital mean (m³/s) | Offset means N / S / E / W (m³/s) | Local max/min ratio | Capital / local max |
|---|---|---:|---|---:|---:|
| Goalanda, Rajbari (Padma/Jamuna confluence) | 23.725, 89.775 | **0.01** | 0.25 / 0.41 / 14,578.17 / 0.09 | 1,457,817× | 0.000 |
| Bhairab, Kishoreganj (Upper Meghna) | 24.075, 90.975 | **1,091.27** | 669.53 / 0.07 / 0.43 / 0.52 | 15,589.6× | 1.000 |
| Dewanganj, Jamalpur (Jamuna) | 25.175, 89.775 | **1.64** | 0.09 / 1.85 / 0.19 / 3,736.59 | 41,517.7× | 0.000 |
| Ishwardi, Pabna (Padma/Ganges) | 24.125, 89.075 | **0.04** | 0.57 / 0.09 / 0.17 / 4,838.62 | 120,965.5× | 0.000 |
| Muladi, Barishal (Lower Meghna/delta) | 22.925, 90.425 | **0.00** | 1.53 / 0.00 / 0.04 / 0.00 | undefined (zero) | 0.000 |
| Ajmiriganj, Habiganj (Kalni/Kushiyara haor) | 24.575, 91.225 | **619.93** | 24.66 / 34.90 / 6.28 / 26.76 | 98.7× | 1.000 |
| Chhatak, Sunamganj (Surma) | 25.025, 91.675 | **0.78** | 2.09 / 8.67 / 0.76 / 122.84 | 161.6× | 0.006 |
| Sirajdikhan, Munshiganj (Dhaleshwari/Ichamati) | 23.575, 90.375 | **0.25** | 21.25 / 0.31 / 74.50 / 0.07 | 1,064.3× | 0.003 |

- At **6 of 8** COD-AB points the nearest cell returned less than 1% of the best nearby cell's mean; only Bhairab and Ajmiriganj selected the highest-discharge cell among tested offsets. Moving 0.1° changed mean discharge by **at least 98.7×** across every point with non-zero values.
- Setting `cell_selection=land` or `cell_selection=sea` at Goalanda capital returned the same 0.07 m³/s 5-day series as the default `nearest`; the parameter did not fix selection.
- A human picking Goalanda town (23.72, 89.76) gets 0.01–0.07 m³/s; a cell ~5–10 km away yields ~15,600 m³/s. Without river-cell calibration, any app display would be misleading.

**Live test 2 — behaviour of forecast/history (main-channel cell 23.77, 89.76):**

| Test | Result |
|---|---|
| 30-day forecast | 200; 30 days (25 Dec 2026 → 23 Jan 2027), no nulls; 15,594.52 → 4,622.81 m³/s |
| Default forecast (no `forecast_days`) | 200; 92 days (25 Dec 2026 → 26 Mar 2027), no nulls |
| 210-day forecast (documented max) | 200; 210 days returned, but **18 trailing nulls**; last non-null 4 Jul 2027; max 79,249.17 m³/s |
| 220-day request (over documented max) | 200; 220 days accepted (not strictly rejected), 28 trailing nulls — do not rely on undocumented edge behaviour |
| Ensemble statistics (30 days) | 200; `river_discharge_mean/median/max/min/p25/p75` available |
| Ensemble members (`ensemble=true`, 5 days) | 200; 50 member arrays + `river_discharge` |
| `past_days=5&forecast_days=5` | 200; 20 Dec → 29 Dec 2026, no nulls |
| Historical 1984-01-01..10 and 1990-06-01..10 | 200 but **all values null** at three tested main-channel cells (Goalanda, Bhairab, Ishwardi), contradicting the advertised 1984 start for practical use |
| Historical 1986/1990 at Bhairab | All null; 2000-06 and 2022-06+ non-null (reanalysis availability varies) |
| Historical before 1984 (1983-12-25..31) | 400: “start_date is out of allowed range from 1984-01-01 to 2027-12-25” |
| 2022 monsoon and 2026 Jun–Dec history | 200; non-null daily values (e.g. 2026 Jun–Dec 214 days, max 86,098 m³/s) |
| Timezone `Asia/Dhaka` vs `GMT` (5 days) | Both 200 with same date labels 25–29 Dec, but Dhaka values differ (15,811.48 vs 15,594.52 first day) per docs' warning — use GMT for model dates |

**Comparison with official FFWC information (context only, not validation):**

On 25 Dec 2026 the legacy FFWC public portal (HTTP only, beta, page updated 20 Dec 2026) showed station blocks recorded at **20 Dec 2026 09:00**:

| FFWC station (river, upazila) | FFWC water level / danger level (mMSL) | Open-Meteo GloFAS at corresponding COD-AB capital point |
|---|---|---|
| Goalondo (Ganges, Goalanda) | 2.45 / 8.20, 575 cm below danger, rising | Goalanda capital: 0.01 m³/s mean; a nearby main-channel cell gave thousands (cell selection unstable) |
| Bhairab Bazar (Upper Meghna, Bhairab) | 0.57 / 5.80, 523 cm below danger, falling | Bhairab capital: 1,091.27 m³/s mean, declining in 10-day forecast |
| Hardinge-RB (Ganges, Ishwardi/Pakshi) | 6.49 / 13.80, 731 cm below danger, steady | Ishwardi capital: 0.04 m³/s mean; main-channel cell 4,838 m³/s nearby |
| Bahadurabad (Jamuna, Islampur) | 12.56 / 19.05, 649 cm below danger, falling | Not directly comparable to a COD-AB capital point; no reliable cell match attempted |

These quantities are **not interchangeable**: FFWC reports measured water level against a gauge datum/danger level, while GloFAS reports modelled discharge (m³/s). There is no rating curve, no FFWC danger threshold, no flood class and no validation dataset in the API. A low December discharge and a below-danger water level are seasonally consistent, but this does not validate the GloFAS values or cell selection.

**Decision:** **Do not integrate GloFAS into the MVP.** It fails the reliability requirement at administrative coordinates without a validated GloFAS river-cell catalogue and threshold methodology; it would also add a second flood narrative that could be mistaken for official FFWC water-level status. Revisit only as a research module with curated/validated cells, uncertainty ranges, a clear “modeled discharge — not water level or flood warning” label, and no equivalence to FFWC danger levels.

## 4. Geography pipeline decision

1. **Authoritative dataset: OCHA COD-AB Bangladesh only** ([HDX cod-ab-bgd](https://data.humdata.org/dataset/cod-ab-bgd), reviewed 1 Jun 2025, CC BY-IGO). Use its canonical `bgd_admin1/2/3.geojson` for hierarchy, P-codes, parents and boundaries. Do **not** bundle geoBoundaries or mix it into the registry; geoBoundaries remains a research benchmark only.
2. Download the GeoJSON zip (25,108,816 bytes) and XLSX (137,424 bytes) with pinned URLs during build; store checksums in `geography-meta.json`; raw archives stay out of Git. Process at build time into compact app data (`bd-locations.json`, simplified district/division GeoJSON, metadata with attribution/modifications).
3. **Crosswalk carefully:** canonical unit keys are `adm1_pcode`, `adm2_pcode`, `adm3_pcode` from `bgd_admin1/2/3.geojson` (for example `BGD.003.001`). Capitals rows/features carry source-ID style codes in their `adm*_pcode` fields (`BD3026`, `BD10040009`). Match capitals to units by `adm*_srcid` (units) ↔ capitals `adm*_pcode` / XLSX column, never by string-matching a canonical P-code to the capitals field called `_pcode`.
4. **Representative points:** use a capital point only when **exactly one** valid capital row exists for the unit and the point lies inside the canonical polygon. All 443 matched capital points (7 divisions, 56 districts, 443 admin-3 rows) pass point-in-polygon. For units without a unique capital point — **1 division (Dhaka), 8 districts (Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet), 69 missing admin-3 units and 5 admin-3 units with duplicate capital rows (Fatikchhari, Gazipur Sadar, Kalihati, Dighalia, Bera)** — compute a guaranteed point-on-surface inside the canonical geometry (e.g. Turf `pointOnFeature`) and verify it with point-in-polygon. Never use a bounding-box centre (fails for 2 districts + 16 admin-3) or vertex mean (fails for 1 district + 12 admin-3), and never geocode from a search engine.
5. Store `centroidSource: 'cod-ab-capitals' | 'point-on-surface'` (not `'polygon-centroid'`). Validate every output point lies inside Bangladesh bounds and inside its own polygon.
6. Simplify boundaries directly from COD-AB for the web map (target district layer ≤ 500 KB raw / ≤ 180 KB gzip; meta must note the simplification tolerance). Keep canonical P-codes as GeoJSON feature ids. Do not substitute geoBoundaries polygons.
7. **Names:** curate reviewed Bangla names + search aliases for the 8 divisions and 64 districts; source names must be traceable. COD-AB contains English names only (`*_name1..3` are null). Admin-3 Bangla names are optional; show English admin-3 names inside the Bangla UI rather than inventing transliterations. Label the 12 city corporations separately from the 495 upazilas.
8. **Verification:** `python scripts/audit-geography.py` (pre-build evidence) and build-week `check:geography` must assert 8/64/507 counts, unique canonical P-codes, parent resolution, attribute bounds, city-corporation count 12, representative-point containment, and file-size budgets. Evidence: [geography-audit-latest.json](evidence/geography-audit-latest.json).

## 5. Attribution and licence register

| Source | Licence / terms | Required attribution or action |
|---|---|---|
| Open-Meteo weather, air quality & flood API | CC BY 4.0 data; free API non-commercial only; paid plan for commercial use | “Weather data by Open-Meteo.com” link; CAMS/ECMWF credit for air quality; GloFAS/Copernicus credit if flood API ever used (not used in MVP); paid plan before any commercial launch |
| USGS earthquakes | U.S. public domain (USGS-authored) | Credit USGS and link each event page |
| BMD CAP | RSS declares `public domain`; no formal API terms page | Credit “Bangladesh Meteorological Department (BMD) — CAP Alerts” and link original alert; confirm before commercial redistribution |
| OCHA COD-AB | CC BY-IGO | Credit OCHA ROAP / BBS and link dataset; indicate modifications (simplification, representative points, Bangla names) |
| geoBoundaries (reference only) | ADM1 CC0; ADM2/ADM3 CC BY 3.0 IGO | Not bundled; if ever quoted in docs, credit geoBoundaries / BBS / OCHA ROAP |
| Leaflet | BSD-2-Clause | Keep licence notice in dependency metadata |
| Map tiles (CARTO / OpenStreetMap) | CARTO basemaps: OSM data ODbL + CARTO attribution; OpenStreetMap tiles have a usage policy | In-map attribution and link; no bulk tile scraping; keep usage modest, consider a tile-free district base if limits are a concern |
| Fonts: Anek Bangla, Hind Siliguri, IBM Plex Mono | SIL OFL 1.1 | Keep font licence files in the bundle; no resale of fonts |
| aqi.bd, DDM AWARE, FFWC, DoE | No open reuse licence found / protected endpoints | Link-out only; no automated ingestion |

## 6. Re-verification checklist

Run these checks on 1 January 2027 and again before final submission:

- `node scripts/probe-sources.mjs` exits with zero **core** failures; verify CAP still returns bilingual `info` blocks and the latest-five limit.
- `node scripts/probe-flood.mjs` confirms whether GloFAS cell selection has changed; do not integrate unless a validated cell catalogue exists.
- `node scripts/check-docs.mjs`, `node scripts/check-consistency.mjs` and gitleaks scans pass.
- BMD CAP feed still returns CAP 1.2 and still needs a proxy.
- FFWC API/registration status: if a reply to the access-request email or a new public endpoint appears, capture docs + written terms before adding river data.
- Open-Meteo free-tier terms have not changed.
- `python scripts/audit-geography.py` shows no newer COD-AB version that changes counts, P-codes or capital rows.
- External links in README and Data Sources page resolve.
