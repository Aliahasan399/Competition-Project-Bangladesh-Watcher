# Live API Test Results — 25 December 2026

**Run timestamp:** 2026-12-25 11:26:27 +06:00 (Asia/Dhaka)  
**Note on the evidence file:** this report describes the 11:26 run. `api-probe-latest.json` is overwritten by every probe run; its latest refresh on 25 Dec was 12:40:36 +06:00, with identical source statuses and counts and slightly newer model/feed numbers (e.g. 348 weekly quakes, air-quality values moved with model time).  
**Environment:** Windows, Node.js v26.5.0, built-in `fetch`, single request per endpoint, 30-second timeout.  
**Script:** [`scripts/probe-sources.mjs`](../../scripts/probe-sources.mjs)  
**Raw evidence:** [`evidence/api-probe-latest.json`](evidence/api-probe-latest.json)  
**Command:** `node scripts/probe-sources.mjs`

## 1. Method

- Every request sent a normal `Origin: https://bangladesh-watcher.example` header and a descriptive user agent. No API keys, cookies, browser sessions, referer tricks or private headers were sent.
- CORS was recorded from `Access-Control-Allow-Origin` on that server-side request. A `*` value is necessary for direct browser access but is not a full browser preflight test; browser verification happens in the build phase.
- Failures were recorded, not retried with altered trust settings. Timing is a single sample on this network and should be read as an order of magnitude, not an SLA.
- Summary: **27 probes, 25 HTTP 2xx, 2 failures, 0 core-source failures.**

## 2. Result table

| Probe | Provider | HTTP | Time | Bytes | CORS | Reading |
|---|---|---:|---:|---:|---|---|
| `open-meteo-forecast` | Open-Meteo | 200 | 961 ms | 5,951 | `*` | Pass; live forecast and current model fields |
| `open-meteo-air-quality` | Open-Meteo / CAMS | 200 | 783 ms | 4,887 | `*` | Pass; CAMS global modeled pollutants returned |
| `open-meteo-geocoding` | Open-Meteo / GeoNames | 200 | 726 ms | 1,653 | `*` | Pass; Dhaka results returned |
| `usgs-earthquake-feed` | USGS | 200 | 546 ms | 245,632 | `*` | Pass; 346 events in M2.5+ weekly feed |
| `usgs-earthquake-fdsn` | USGS | 200 | 341 ms | 1,083 | `*` | Pass; 1 event in 90-day Bangladesh bbox query |
| `bmd-cap-rss` | BMD | 200 | 96 ms | 5,421 | none | Pass with proxy required; 5 items, all expired |
| `bmd-usf-instant-alert` | BMD / RIMES | 200 | 193 ms | 18,888 | `*` | Reachable; undocumented; previous-day data used |
| `ffwc-api-root` | FFWC / BWDB | 200 | 3,598 ms | 2 | none | Empty JSON object `{}` |
| `ffwc-api-messages` | FFWC / BWDB | **403** | 9 ms | 38 | none | Blocked without internal header; expected, not a defect |
| `ffwc-app` | FFWC / BWDB | 200 | 3,530 ms | 11,863 | none | Angular app shell loads |
| `ffwc-public-bulletin-pdf` | FFWC / BWDB | 200 | 44 ms | 612,688 | `*` | Public static bulletin PDF accessible |
| `ffwc-old-site-http` | FFWC / BWDB | 200 | 119 ms | 218,477 | none | Legacy portal works over plain HTTP only |
| `aware-home` | DDM AWARE | 200 | 125 ms | 24,706 | none | Public page loads |
| `aware-incidents` | DDM AWARE | 200 | 61 ms | 483,070 | none | Incident list page with filters and CSV control |
| `aware-hazards` | DDM AWARE | 200 | 28 ms | 12,687 | none | Hazard index page loads |
| `ocha-cod-ab-package` | OCHA / HDX | 200 | 910 ms | 19,218 | `*` | Dataset metadata and resources returned |
| `ocha-cod-ab-xlsx` | OCHA / HDX | 200 | 2,624 ms | 245,939* | `*` | XLSX downloaded and parsed |
| `geoboundaries-adm1` | geoBoundaries | 200 | 503 ms | 2,106 | `*` | 8 divisions, CC0 |
| `geoboundaries-adm2` | geoBoundaries | 200 | 396 ms | 2,178 | `*` | 64 districts, CC BY 3.0 IGO |
| `geoboundaries-adm3` | geoBoundaries | 200 | 384 ms | 2,181 | `*` | 544 units, CC BY 3.0 IGO |
| `aqibd-home` | aqi.bd | 200 | 480 ms | 9,380 | none | Public dashboard loads |
| `aqibd-dashboard-js` | aqi.bd | 200 | 20 ms | 12,994 | none | Client script loads; city centres Dhaka/Gazipur/Khulna |
| `bmd-home` | BMD | 200 | 405 ms | 77,845 | none | Official portal loads |
| `bmd-cap-landing` | BMD | 200 | 1,345 ms | 51,229 | none | CAP landing page loads |
| `bmd-usf-home` | BMD | 200 | 29 ms | 55,674 | `*` | Upazila forecast portal loads |
| `bmd-cyclone-page` | BMD | 200 | 356 ms | 28,172 | none | Cyclone page loads |
| `doe-home` | Department of Environment | **ERR** | 100 ms | 0 | none | Node TLS chain failure; curl with Windows trust store returned 200 |

\* `bytes` in the evidence file is UTF-8 body size; the downloaded XLSX on disk is 137,424 bytes. The difference comes from transfer/decompression accounting and does not affect parsing.

## 3. Detailed findings by source

### 3.1 Open-Meteo forecast — usable directly

Requested for Dhaka (23.8103, 90.4125) with `timezone=Asia/Dhaka`.

- Response keys: `latitude, longitude, generationtime_ms, utc_offset_seconds, timezone, timezone_abbreviation, elevation, current_units, current, hourly_units, hourly, daily_units, daily`.
- Grid point returned: 23.796133, 90.38055, elevation 19 m. This is ~3.4 km from the requested point.
- `current.time`: `2026-12-25T11:15`, `interval: 900`. Values at test time: temperature 23.3 °C, apparent 25.2 °C, humidity 62%, precipitation 0, weather code 0, wind 3.5 km/h at 348°, daytime.
- Hourly data: 120 points, 25 Dec 00:00 → 29 Dec 23:00 local. Daily data: 5 days, 25–29 Dec.
- Units are included per variable. Timestamps have no offset suffix; they are local to the requested timezone and rely on `utc_offset_seconds`. The client must attach `+06:00` explicitly when parsing for comparisons.
- Missing-field behavior: not all variables are available from every contributing model, so the Zod schema must allow optional numeric fields and reject non-finite values.
- No authentication requirement or rate-limit headers were present in the response.

### 3.2 Open-Meteo air quality — usable with a clear model caveat

Requested with `domains=cams_global`, `timezone=Asia/Dhaka`, `forecast_days=5`.

- Grid point returned: 23.800003, 90.399994, elevation 19 m.
- `current.time`: `2026-12-25T11:00`, `interval: 3600`.
- Modeled values: **US AQI 180**, European AQI 65, PM2.5 **59.5 µg/m³**, PM10 **61 µg/m³**, NO₂ 9.5, SO₂ 9.7, O₃ 119, CO 654 µg/m³.
- Hourly series: 120 points for `us_aqi`, `pm2_5`, `pm10` (25–29 Dec local). No `daily` block is returned; daily summaries must be aggregated by the app.
- The response contains **no station identifier, no model name, no issue time and no update frequency**. Those must come from the documented provider metadata and be shown as source context, not inferred from the numbers.
- The 45 km CAMS global grid explains why the reading must never be labelled “Dhaka station”. An AQI of 180 is “Unhealthy” on the US EPA scale; the category is derived by applying the published AQI breakpoints to the modeled `us_aqi` value and labelled “derived from modeled AQI”.

### 3.3 Open-Meteo geocoding — verified, optional

- `name=Dhaka&count=5&language=en&format=json` returned 200 with a `results[]` array: Dhaka, Bangladesh (Dhaka division, timezone Asia/Dhaka) plus other Dhaka-named places.
- CORS `*`. No key.
- Not required in the MVP because COD-AB already provides every Bangladesh location with P-codes and parent relationships. Keeping Bangladesh search local avoids an extra dependency and gives better Bangla/English matching.

### 3.4 USGS earthquake feeds — usable directly

**Weekly M2.5+ feed**

- Metadata: generated `1798176099000` ms = 2026-12-25 05:21:39 UTC; title “USGS Magnitude 2.5+ Earthquakes, Past Week”; count 346; API version 2.8.2.
- Feature properties include `mag`, `place`, `time`, `updated`, `url`, `detail`, `felt`, `cdi`, `mmi`, `alert`, `status`, `tsunami`, `sig`, `net`, `code`, `ids`, `sources`, `types`, `nst`, `dmin`, `rms`, `gap`, `magType`, `type`. Coordinates are `[longitude, latitude, depth_km]`.
- Nearest event to Dhaka: `us7000u89s`, **M4.8**, “15 km NNE of Netrakona, Bangladesh”, origin time 2026-12-24 05:23:15.754 UTC, updated 11:54:30 UTC, depth 10 km, status reviewed, tsunami flag 0, `alert` null, **138.6 km** from Dhaka by haversine. This event was also the only event returned by the 90-day Bangladesh-bbox M2.5+ FDSN query.

**Regional FDSN query**

- Query: 90 days ending 25 Dec 2026, bbox lat 20.5–26.7, lon 88–92.7, `minmagnitude=2.5`, ordered by time, limit 100.
- HTTP 200, no CORS issue, 1 feature. This confirms sparse local coverage at this threshold; zero results must be explained as “no events meeting this query”, not “no earthquakes”.

### 3.5 BMD CAP feed — official, but proxy required

- RSS channel title: “Latest alerts from Bangladesh Meteorological Department”; copyright: `public domain`; last build date: 10 Dec 2026 08:00 UTC; 5 items.
- Each CAP XML parsed cleanly: `identifier`, `sender`, `sent`, `status=Actual`, `scope=Public`, two `<info>` blocks (`en-us`, `bn-bd`), `effective`, optional `onset`, `expires`, `headline`, `description`, `instruction`, `web`, `area[]`. Message types: 4 `Alert` + 1 `Update`; the Update carries 2 `references`.
- Items at probe time (counts corrected in Audit 02 ? earlier counts double-counted both language info blocks; the 11:26 regex counted polygons across the whole XML while each language block repeats the same geometry):

| Event (en / bn) | Severity | Effective | Expires | Polygons per info block | Areas | Msg type | Status at probe |
|---|---|---|---:|---:|---|---|---|
| Rain / ?????? (heavy rainfall warning) | Moderate | 2026-12-10 08:00 UTC | 2026-12-14 12:00 UTC | 71 | 8 | Alert | Expired |
| Rain / ?????? (cyclone Akvan) | Severe | 2026-11-19 04:00 UTC | 2026-11-21 04:00 UTC | 313 | 5 | Alert | Expired |
| Wind / ????? (depression in Bay) | Minor | 2026-10-25 00:00 UTC | 2026-10-26 00:00 UTC | 1 | 1 | Alert | Expired |
| Rain / ?????? | Severe | 2026-09-29 12:00 UTC | 2026-10-01 12:00 UTC | 14 | 5 | Alert | Expired |
| Wind / ????? (Special Bulletin No. 05) | Severe | 2026-09-23 00:00 UTC | 2026-09-23 12:00 UTC | 106 | 5 | **Update** (2 refs) | Expired |

`onset` was present only on the first item, so the parser must treat it as optional. `expires`, `effective`, `sent` and `web` were present on all five. Both language blocks carried event, headline, description, instruction and identical timing/severity/area counts on all five.

- **Active official CAP alerts at probe time: 0.** Correct UI copy is ?BMD CAP ????? ??????? ??? ??????? ????? ??????? ??????? ?????? ??????? plus the scope caveat and a clearly separated recent-bulletins list; never ?no warnings anywhere in Bangladesh?. Full rules: [data-source-audit.md](data-source-audit.md) section 2.5.
- No CORS header on RSS or CAP XML. No rate-limit headers. No docs page found beyond the public portal.
- RSS descriptions are plain text; CAP XML descriptions can contain newlines and escaped entities. The parser must decode standard XML entities and preserve paragraph breaks where safe. XML is untrusted input: no HTML rendering; text only.

### 3.6 BMD USF instant-alert endpoint — technically reachable, not approved

- Today's date `2026-12-25` for `weatheralert/1/` returned 200 with no rows (494 bytes). Yesterday `2026-12-24` returned 64 district rows.
- Sample row: Barguna, `ADM2_PCODE=1004`, forecast date 2026-12-24, valid 2026-12-24 → 2026-12-28, `val_min=0.00`, `val_avg=0.00`, `val_max=0.03`, unit mm, category “No Alert”, threshold 0.
- Legend ranks rainfall categories from “No Alert” to “Very Heavy”; all 64 rows were “No Alert” on this date.
- Fields: `forecast_date, step_start, step_end, val_min, val_avg, val_max, parameter_id, source_id, ADM2_PCODE, district, alert, color, category, threshold, unit`.
- CORS `*`, but no documentation, stability promise, licence or attribution terms. It is a forecast alert layer, not a live gauge.
- **Decision:** keep out of the MVP. Revisit only with permission or published terms. It could become a strong official forecast layer later.

### 3.7 FFWC / BWDB — structured data unavailable

- `https://api.ffwc.gov.bd/` → 200 but body `{}` (2 bytes); it is not a discovery document.
- `https://api.ffwc.gov.bd/data_load/messages/` → 403. The public Angular bundle adds an internal header before calling API routes. We did not extract, store or send that internal key.
- `https://ffwc.gov.bd/app` → 200 Angular shell. Main bundle loads from `https://ffwc.gov.bd/main.a76d2a7d27561833.js` (3.77 MB) and confirms the app is implemented for FFWC by RIMES.
- Static PDF `https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf` → 200, 612 KB, CORS `*`. This is a bulletin document, not structured station data.
- Legacy site `http://old.ffwc.gov.bd/` → 200 over HTTP only; HTTPS fails. It contains public tables and bulletins but is not a secured API.
- **Decision:** no water-level readings, no danger-level thresholding, no “flood stage” labels from FFWC in the MVP. Flood page is a verified source explanation with links.

### 3.8 DDM AWARE

- Public pages returned 200 without CORS. AWARE's weather page calls `usf.bmd.gov.bd` endpoints and loads district GeoJSON from its own origin. The incidents page renders filters, summary counters and a “Download CSV” control in the HTML.
- No documented public API or reuse licence found.
- **Decision:** link-out, not ingestion. Do not parse the incident HTML into our timeline.

### 3.9 COD-AB geography

- HDX package metadata: dataset `cod-ab-bgd`, title “Bangladesh - Subnational Administrative Boundaries”, licence “Creative Commons Attribution for Intergovernmental Organisations (CC BY-IGO)”, last modified 18 Dec 2026, dataset dates 21 May 2023 → 1 June 2025.
- XLSX parsed from the live download:

| Sheet | Data rows | Notes |
|---|---:|---|
| `bgd_admin0` | 1 | Bangladesh |
| `bgd_admin1` | 8 | Divisions, P-codes like `BGD.003`, source IDs like `BD30` |
| `bgd_admin2` | 64 | Districts, parent `adm1_pcode`, source IDs like `BD1004` |
| `bgd_admin3` | 507 | 495 upazilas + 12 city corporations per dataset notes; parent `adm2_pcode` |
| `bgd_admincapitals` | 507 | Level 0: 1, level 1: 7, level 2: 56, level 3: 443 rows = 438 unique admin-3 source keys + 5 duplicate pairs |
| `bgd_adminpoints` | 580 | Additional point layer |

- Code crosswalk notes: (1) BMD USF uses `ADM2_PCODE` values such as `1004`; COD-AB `adm2_srcid` is `BD1004` — strip `BD` to match later if BMD USF is approved. (2) Within COD-AB, capitals rows/features label **source-ID** codes as `adm*_pcode` (e.g. `BD10040009`), while canonical boundary files use `BGD.001.001.001` — crosswalk capitals only through `adm*_srcid`. Full audit: [geography-audit-latest.json](evidence/geography-audit-latest.json).
- The geoBoundaries simplified ADM2 file is 1.69 MB and has 64 features, but only English shape names, no parent P-codes and ADM3 544 vs 507; it is **reference only, not bundled**.

### 3.10 Other checked pages

- **aqi.bd:** home and dashboard script load. Script centres on Dhaka, Gazipur and Khulna; no documented API or reuse licence. Reference only.
- **DoE:** `curl.exe` returned 200 in ~1.0 s (269,250 bytes); Node's fetch failed with a TLS leaf-chain verification error using its bundled CA store. We did not disable TLS verification. The site remains a link-out.
- **BMD main, CAP landing, cyclone page, USF home:** all 200. These are linked from the Data Sources page.
- **IQAir:** returned HTTP 429 to the documentation link check, so no live data claim is made.

## 4. Contract implications for the build

1. **Parse local timestamps explicitly.** Open-Meteo timestamps are local wall times without an offset; attach the response's `utc_offset_seconds` before converting to UTC epoch.
2. **Allow nullable/optional numerics.** Validate every provider payload with Zod, coerce numeric strings only where the provider documents them as strings (BMD USF does), and reject `NaN`/`Infinity`.
3. **Do not trust XML/HTML.** Decode entities only for plain text, never insert upstream HTML into the page, and cap string lengths.
4. **Validate timestamps.** An invalid or missing timestamp makes that item unusable; keep the rest of the response.
5. **Do not derive official status.** Official severity only comes from CAP fields. Derived categories (for example, US AQI band) must name their rule and rule source.
6. **Keep fetch time separate.** Store `fetchedAt` (our clock) independently from `sourceUpdatedAt` (provider clock).
7. **Proxy only where required.** BMD CAP needs `/api/bmd-cap`; Open-Meteo and USGS can be called directly.
8. **Re-test live before every build phase.** External sources changed status during research alone (FFWC gated, BMD USF empty for today), so cached assumptions are unsafe.

## 5. What is still unverified

- Real browser CORS behaviour, preflights and cache behaviour — build phase, with Playwright network inspection.
- Long-running rate-limit behaviour and provider error payloads for Open-Meteo (400 for invalid variable is documented; not triggered here).
- BMD CAP behaviour during an active event (the 25 Dec feed had only expired items).
- CAP polygon validity and geometry simplification strategy under an active alert.
- Whether BMD/RIMES permits reuse of the USF instant-alert endpoint.
- Whether FFWC/BWDB offers a documented partner API on request.

## 6. Audit 02 live addendum ? 25 December 2026 (13:10?13:40 Asia/Dhaka)

Previous sections remain as the record of the morning run. This addendum records new live tests and corrections made during Pre-Build Audit 02.

### 6.1 Main source probe (13:17:20 +06:00)

- 27 probes: 25 passed, 2 failed (FFWC protected 403, DoE Node TLS), **0 core failures**.
- BMD CAP: 5 items (4 `Alert`, 1 `Update` with 2 `references`); every item has two `<info>` blocks (`en-us`, `bn-bd`); all 5 expired; 0 active. Correct per-info polygon/area counts: 71/8, 313/5, 1/1, 14/5, 106/5. Earlier 142/626/? counts were double-counted across the two language blocks and are corrected in section 3.5.
- Evidence file `api-probe-latest.json` now also records `msgTypeCounts`, `referenceCount`, `languageSets`, `anyBanglaInfo`, `infoBlocks[]` (language, event, severity, timing, area/polygon counts) and per-alert Bangla field flags.

### 6.2 Open-Meteo Global Flood API (GloFAS v4) ? 13:10:22 +06:00

Full details and comparison tables are in [data-source-audit.md](data-source-audit.md) section 3.8; raw evidence is [flood-api-probe-latest.json](evidence/flood-api-probe-latest.json). Headline results:

- 8 COD-AB administrative points ? (capital + four 0.1? offsets) tested. At **6 of 8** points the nearest GloFAS cell returned < 1% of the best nearby cell's 10-day mean discharge (Goalanda 0.01 vs 14,578.17 m?/s; Dewanganj 1.64 vs 3,736.59; Ishwardi 0.04 vs 4,838.62; Muladi 0 vs 1.53; Chhatak 0.78 vs 122.84; Sirajdikhan 0.25 vs 74.50). Only Bhairab (1,091.27 max) and Ajmiriganj (619.93 max) had the capital cell as the highest among tested offsets. Minimum observed spread ratio was 98.7?.
- `cell_selection=land` and `cell_selection=sea` at Goalanda capital matched the default nearest cell (0.07 m?/s on the 5-day test), so the parameter did not fix selection.
- Forecast: 30 days and default 92 days returned no nulls; 210-day request returned 18 trailing nulls (last non-null 2027-07-04); 220-day request was accepted with 28 trailing nulls. Ensemble stats and 50 members were returned. `timezone=Asia/Dhaka` shifts selected daily values versus `GMT`.
- History: 1984 and 1990 requests returned all nulls at three tested main-channel cells; 2000 and 2022+ returned non-null; before 1984 returns 400 with allowed range from 1984-01-01. Response has no source/issue timestamp or model version field.
- FFWC legacy comparison (same day): Goalondo 2.45 mMSL (danger 8.20), Bhairab Bazar 0.57 (5.80), Hardinge-RB 6.49 (13.80), Bahadurabad 12.56 (19.05), recorded 20 Dec 2026 09:00 on the HTTP-only beta portal. Water level vs modeled discharge are not equivalent; no rating curve is available.
- **Verdict:** unreliable at administrative representative points and not a water-level/warning product ? **not integrated**.

### 6.3 FFWC / BWDB authorised access

- Live: `https://api.ffwc.gov.bd/`, `/?format=api`, `/register`, `/accounts/register` ? 200 `{}` or 403; `/docs/`, `/redoc/`, `/swagger/`, `/openapi.json` ? 403; `/data_load/messages/`, `/data_load/scroller-messages/` ? 403. No private header used.
- Indexed copy retrieved via Keenable (`max_age_hours=-1`) of the official API landing page describes real-time water levels, warnings, 24/48-hour forecasts, historical data and geospatial information; support email `api.support@bwdb.gov.bd`; ?Developer Documentation: (Link will be provided upon registration)?. No registration steps, auth method, rate limits or licence appear.
- Legacy live contact page and public PDFs give general contacts: `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`, `ffwc05@yahoo.com`, phone +88-02-2222-30070 / 30071.
- Draft access-request email prepared: [ffwc-access-request-email.md](ffwc-access-request-email.md). **Not sent.**

### 6.4 Geography audit (13:39:47 +06:00)

- COD-AB GeoJSON zip 25,108,816 bytes; XLSX 137,424 bytes. Canonical geometry counts 8/64/507; all canonical P-codes unique, all parents resolve, all coordinates within bounds, 12 city corporations.
- Capitals: 507 rows = 1 + 7 + 56 + 443 admin-3 rows, but admin-3 rows cover only **438 unique units** (5 duplicate source keys: Fatikchhari, Gazipur Sadar, Kalihati, Dighalia, Bera). Missing unique capital points: 1 division (Dhaka), 8 districts (Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet), 69 admin-3 units.
- Crosswalk: all 7 + 56 + 443 capital rows matched canonical units through `adm*_srcid`; all 443 level-3 capital points fall inside their polygons. Capitals files misuse `adm*_pcode` for source-ID codes; never join on that field directly.
- Naive centroid failures: bbox centre outside geometry for 2/64 districts and 16/507 admin-3; vertex mean outside for 1/64 and 12/507. Representative points must use a verified point-on-surface for units without a unique capital.
- Evidence: [geography-audit-latest.json](evidence/geography-audit-latest.json); script `scripts/audit-geography.py`. Decision: COD-AB is the sole authoritative dataset; geoBoundaries is reference only.

### 6.5 Security and compatibility checks

See [FINAL-AGENT-REPORT.md](../FINAL-AGENT-REPORT.md) addendum and the upcoming Audit 02 report for full results; scripts and dependency review live in [dependency-compatibility.md](../architecture/dependency-compatibility.md). Gitleaks found and triaged one historical temporary HDX presigned URL; the current probe strips URL query strings and current tree + history scans are clean after expiry/ignore.

