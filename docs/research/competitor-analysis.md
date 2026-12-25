# Competitor & Adjacent Product Analysis

**Review date:** 25 December 2026  
**Method:** Public web pages were opened and checked directly. API behaviour was tested separately in [api-test-results.md](api-test-results.md). Where a claim comes from documentation or a third party rather than direct observation, it is marked. This is a product-level scan, not a full UX audit or a security assessment.

## 1. The landscape in one paragraph

The Bangladesh hazard-information landscape has two halves. On one side are **authoritative public agencies**: FFWC/BWDB for rivers and flood forecasting, BMD for weather and warnings, DDM for disaster management and AWARE, and DoE for air-quality reporting. On the other are **global data platforms and developer APIs** such as USGS, Open-Meteo, Google Flood Hub and commercial AQI dashboards. Neither half, on its own, gives a Bangla-first user a single place to follow a few districts across hazards while seeing what kind of information each item is.

## 2. Direct comparison

| Solution | Primary user | Hazards covered | Data source | Strength we should respect | Gap we can address |
|---|---|---|---|---|---|
| **FFWC / BWDB** ([app](https://ffwc.gov.bd/app), [legacy portal](http://old.ffwc.gov.bd/)) | Officials, field staff, flood-affected communities | River level, rainfall, flood forecast and warnings | Own gauge network and forecasting models; implemented with RIMES per public site footer | National hydrological authority; station-level detail; 5-day and longer-range products | Structured API is gated (403 without an internal header), legacy portal is HTTP-only, river information sits apart from weather, air, earthquakes and a personal watchlist |
| **DDM AWARE** ([web](https://aware.ddm.gov.bd/home), [PROVATi3 description](https://provati.ddm.gov.bd/wehave.php)) | Officials, citizens, volunteers | Flood, flash flood, cyclone, lightning, landslide, earthquake, rain, heat/cold, wind; incident reports | Multiple government and partner feeds; weather layers include BMD/RIMES data | Official multi-hazard web-GIS; incident reporting; Bangla/English mobile app with offline guidance and emergency numbers | Portal-style GIS with dense navigation; no documented public API; no unified cross-hazard personal timeline with per-item type and freshness labels |
| **BMD CAP Alerts** ([portal](https://cap.bmd.gov.bd/bmd-cap-alerts/), [RSS](https://cap.bmd.gov.bd/api/cap/rss.xml)) | Public, media, developers | Official weather warnings (rain, wind and other CAP events) | Bangladesh Meteorological Department | Authoritative CAP 1.2 XML with severity, effective/expiry times and polygons; RSS marks content as public domain | Separate site; no CORS; latest-five feed only; English-language CAP text; no monitoring of air, earthquakes or personal locations |
| **BMD main site & USF** ([bmd.gov.bd](https://www.bmd.gov.bd/), [usf.bmd.gov.bd](https://usf.bmd.gov.bd/)) | General public, farmers, media | Forecasts, warnings, radar, cyclone bulletins, upazila forecasts | BMD observations and forecast products | Trusted national met service; upazila forecast product exists | Information is spread across several subdomains; the USF alert endpoint is undocumented and has no visible reuse terms |
| **USGS Earthquake Hazards Program** ([feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php)) | Global public, researchers, developers | Earthquakes | USGS and contributing seismic networks | Fast, credible, machine-readable GeoJSON; polygons not needed for point events; public domain; CORS enabled | Global threshold feeds (M2.5+ / M4.5+); small local events may be missing; no local language, local context or other hazards |
| **Open-Meteo** ([weather](https://open-meteo.com/en/docs), [air quality](https://open-meteo.com/en/docs/air-quality-api)) | Developers | Weather forecast, modeled air quality, geocoding | National weather models; CAMS global/EU air-quality models | No API key, clear docs, CORS, predictable parameters, multiple models | Not an official warning authority; weather "current" values are model-derived; air quality for Bangladesh is a ~45 km CAMS grid, not a local monitor; free tier is non-commercial and rate-limited |
| **aqi.bd** ([site](https://aqi.bd/), [dashboard script](https://aqi.bd/assets/js/dashboard.js)) | Dhaka, Gazipur and Khulna residents | Air quality and basic weather | Low-cost AirGradient sensors via Smart Air Bangladesh | Real local sensor readings where sensors exist; simple US EPA AQI presentation | Sensor-based and limited to a few city areas; no documented public API or reuse licence was found; low-cost sensors are not regulatory-grade |
| **IQAir / AirVisual** ([Bangladesh page](https://www.iqair.com/air-quality/bangladesh)) | Global consumers, businesses | Air quality, weather | Commercial network and third-party data | Mature visualisation, history and commercial offering | Commercial air-quality focus, not a Bangladesh multi-hazard monitor; reuse requires commercial terms; not reviewed in depth beyond public positioning |
| **Google Flood Hub** ([Flood Hub](https://sites.research.google/floods/), [Google Research](https://sites.research.google/floodforecasting/)) | Global public, partners | Flood forecasting | AI/ML models, weather and hydrological data | Long-lead flood forecasts; strong research backing; useful alerting channel in Bangladesh (reported by [Rest of World, 14 October 2025](https://restofworld.org/2025/google-flood-hub-cash-aid/)) | Single-hazard; approximate conditions; encourages checking official sources; no unified personal dashboard for weather, air quality and earthquakes |

## 3. Capability checks that matter for positioning

The table is a qualitative reading of public interfaces on the review date. "Partial" means the capability exists in some form but is not the product's centre of gravity.

| Capability | FFWC | DDM AWARE | BMD CAP | USGS | Open-Meteo | aqi.bd | Bangladesh Watcher (target) |
|---|---|---|---|---|---|---|---|
| Official authoritative source | Yes | Yes | Yes | Yes (global seismic) | No | No | Aggregates official + open sources with labels |
| Multi-hazard view | River/flood only | Yes | Weather warnings only | Earthquakes only | Weather/air API | Air only | Weather, air, earthquake, official warnings; flood source panel |
| Bangla-first explanation | Partial (legacy bilingual) | Yes | No | No | No | No | Yes |
| Personal district watchlist | No public feature found | No public feature found | No | No | No | No | Yes |
| Per-item data-type and freshness labels | Partial | Partial | Yes (CAP fields) | Partial | In raw payload only | Partial | Yes, at card level |
| Public documented API | Not verified | Not found | RSS/CAP (undocumented, no CORS) | Yes | Yes | Not found | Internal typed adapters; public API not planned for MVP |
| Unified cross-hazard timeline | No | Separate hazard views | No | No | No | No | Yes |
| Offline-aware shell | Not assessed | Yes (mobile app guidance) | No | No | No | No | Yes (PWA shell + clearly stale last-good data) |
| Free public access | Yes | Yes | Yes | Yes | Free non-commercial tier | Yes | Yes, core safety view always free |

## 4. What each competitor teaches us

### FFWC
FFWC is the reference for river and flood credibility. Its station and forecast language should inform our Flood & River page, even if the MVP cannot ingest live station values. The product mistake to avoid is pretending a map with invented river levels is "monitoring". Instead, the page will explain what FFWC publishes, show that structured access is unavailable, and give direct links to the official app and bulletins.

### DDM AWARE
AWARE proves that a multi-hazard, Bangla-English, offline-capable product is a real public need in Bangladesh. It is also the benchmark for official trust. We should not try to reproduce its full web-GIS. Our angle is the daily personal check: a quieter dashboard, one selected district, saved places and a single timeline. Where AWARE is stronger — official incident reporting, volunteer networks, mobile offline guidance — we link to it rather than compete.

### BMD CAP
CAP is a gift for a transparent alert centre: it already separates event, severity, urgency, certainty, onset, expiry and area polygons. Our job is to present those fields without flattening them into a generic red badge, and to be explicit when the feed has no active alerts. Because CAP sits on a separate host without CORS, a server-side proxy is needed.

### USGS
USGS shows how open data should behave: documented fields, stable feeds, plain GeoJSON and no key. Its limitation is coverage. A magnitude 4.8 event near Netrakona appeared in the live feed on 24 December 2026, which is useful, but absence from the feed is not proof that nothing happened. The UI must say that.

### Open-Meteo
Open-Meteo is the most practical way for a solo builder to offer weather and modeled air quality across all 64 districts without an API key. The licence and model caveats are significant. Weather "current" values are model output, and CAMS global for Bangladesh is coarse. The product must show the grid/status note and never call it a local sensor reading.

### aqi.bd
aqi.bd is a useful reminder that low-cost local sensors exist and people care about street-level air. It is not a substitute for nationwide coverage, and we should link to it as an additional local resource on the Air Quality page rather than copy its readings without a licence.

### Google Flood Hub
Google's flood forecasting is an adjacent channel, not a direct replacement for a multi-hazard monitor. It reinforces the value of forward-looking warnings and of directing people to official authorities.

## 5. Gap analysis and differentiation

Existing tools are strong within their mandates. The gap is at the **intersection of everyday usability and provenance**:

1. **Personal Bangladesh Watchlist.** Save home, family and workplace districts; switch between them in one tap. None of the reviewed public tools centres the experience on a small personal watchlist.
2. **Unified Hazard Timeline.** One river of items for a selected location, with filters for weather, flood, earthquake, air quality and official alerts. Each item states whether it is an official alert, a reported event or a model-derived signal.
3. **Transparent Data Intelligence.** Every card has a provenance footer: provider, type, source timestamp, fetch timestamp, freshness and original link. The Data Sources page goes further and shows live provider status and known limitations.
4. **Bangla-first, plain-language framing.** Bangla labels, Bangla numerals where readable, natural empty and error states, and original-language warning text kept intact next to contextual explanation.
5. **Graceful degradation as a feature.** If BMD CAP, USGS or Open-Meteo fails, the other cards keep working. The failing card shows an honest error, last attempt time and an official link. FFWC unavailability is handled as a first-class source state, not hidden.
6. **A map that explains, not decorates.** District selection, BMD warning polygons, earthquake points and layer filters share one visual system and legend. Only real data is drawn.

The combination is the original contribution: **a provenance-first, district-centric, Bangla-first monitoring desk** built for the way people actually check on their families and their routes during a normal week and a bad one.

## 6. What we deliberately will not do

- Claim to be an official warning authority or issue emergency instructions on behalf of BMD, DDM or FFWC.
- Reuse FFWC's private internal header or scrape its gated endpoints.
- Present modeled weather or CAMS air quality as local sensor observations.
- Copy data from aqi.bd or AWARE without a documented licence or permission.
- Add lightning, fire, road-accident or dengue cards without a verified real-time source.
- Put ads, subscriptions or login walls in front of public safety information.

## 7. Competitive risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| DDM AWARE expands its public web/API surface | A strong official incumbent could cover the same ground | Stay complementary: personal watchlist, provenance-first timeline, simpler daily UX, and link out to AWARE for official services |
| Open-Meteo free tier cannot be used commercially | A future paid tier would need a commercial plan | Public core remains non-commercial; commercial plans include Open-Meteo subscription cost before charging institutions |
| BMD CAP feed is undocumented and can change | Official alerts could disappear from the app | Proxy validates every field, fails softly, caches briefly, and always links to the BMD CAP page; re-test each build day |
| Perceived as "just another dashboard" | Judges may see five cards and a map as familiar | Lead with the timeline, provenance strip, honest FFWC state and watchlist; demonstrate them in the first 30 seconds of the demo |
| Data gaps reduce usefulness during a flood | The most important hazard lacks live structured data | Be explicit; provide official FFWC links; pursue written API access as a post-MVP step |
