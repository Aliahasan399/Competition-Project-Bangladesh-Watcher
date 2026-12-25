# Problem Research — Bangladesh Watcher

**Prepared:** 25 December 2026 (Asia/Dhaka)  
**Stage:** Pre-build research (competition build window opens 1 January 2027)  
**Author:** Bangladesh Watcher product research

## 1. Why this product should exist

Bangladesh does not lack hazard information. It lacks a calm, consistent way for an ordinary person to read that information across hazards.

During a flood, cyclone, heatwave or air-quality episode, a resident may need to open several government portals and apps, interpret English bulletins or map layers, work out whether a warning applies to their district, and check whether the information is current. Each source uses its own layout, wording and data format. Some are official and authoritative; some are model forecasts; some are reported incidents. On a phone during an emergency, that difference matters.

Bangladesh Watcher starts from a narrow product promise: **one Bangla-first place that shows what is happening, where it applies, who says so, and how fresh the information is.** It is a monitoring and explanation layer, not a replacement for official warning authorities.

## 2. What the evidence says

| Finding | Evidence | Product implication |
|---|---|---|
| Bangladesh faces recurrent, overlapping hazards. Seasonal monsoon floods, tropical cyclones, storm surges, riverbank erosion, landslides, heatwaves and droughts regularly affect millions of people. | [UN OCHA, Bangladesh Country Profile, March 2026](https://www.unocha.org/publications/report/bangladesh/bangladesh-country-profile) | A single-hazard app is not enough. The overview must let a user scan several hazards quickly, while individual detail pages carry the depth. |
| The August 2024 eastern flash floods affected 5.8 million people across 11 districts; more than 1 million were cut off and 502,501 people were displaced in 3,403 shelters. | [UN OCHA, Eastern Flash Floods 2024 Situation Report No. 02, 30 August 2024](https://www.unocha.org/publications/report/bangladesh/bangladesh-eastern-flash-floods-2024-situation-report-no-02-30-august-2024) | Local relevance is critical. A national total is not actionable; a district or upazila view is. The product should also work when connectivity is weak. |
| Mobile connectivity is widespread, but unique internet use is lower than subscription counts suggest. BTRC data republished by AMTOB reports 124.24 million mobile internet subscriptions and 139.95 million total internet subscriptions in October 2026. DataReportal estimates 82.8 million internet users (47.0% of the population) in late 2025. | [AMTOB Industry Statistics (source: BTRC), October 2026](https://www.amtob.org.bd/index.php?/home/industrystatics); [DataReportal, Digital 2026: Bangladesh](https://datareportal.com/reports/digital-2026-bangladesh) | Design mobile-first and keep pages lightweight. Do not assume every person has a fast or continuous connection. Subscriptions are not the same as people. |
| Air pollution is a large public-health burden. The State of Global Air 2025 report estimates more than 200,000 deaths in Bangladesh attributable to air pollution in 2023; press summaries put the figure at about 271,000. | [State of Global Air 2025](https://www.stateofglobalair.org/resources/report/state-global-air-report-2025); [The Daily Star summary, 22 October 2025](https://www.thedailystar.net/environment/pollution/air-pollution/news/over-27-lakh-deaths-linked-air-pollution-2023-4015786) | Air quality deserves a permanent place on the dashboard, not a hidden extra. Modeled estimates must be labelled as modeled, because Bangladesh's official monitoring network is limited. |
| Earthquake risk is regional, not only local. During the 25 December 2026 source probe, the USGS M2.5+ weekly feed contained a magnitude 4.8 event 15 km north-northeast of Netrakona, Bangladesh, on 24 December 2026. | [USGS Earthquake Hazards Program feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php); live result recorded in [api-probe-latest.json](evidence/api-probe-latest.json) | Show recent regional and Bangladesh-area events with distance from the selected district. State clearly that the feed only includes events meeting USGS magnitude and network criteria. |
| Official data is split across agencies and interfaces. BMD runs a main portal, a CAP alert portal and a separate upazila forecast portal. DDM runs AWARE. BWDB runs FFWC. DoE publishes daily air-quality reports. | [BMD](https://www.bmd.gov.bd/), [BMD CAP](https://cap.bmd.gov.bd/bmd-cap-alerts/), [DDM AWARE](https://aware.ddm.gov.bd/home), [FFWC](https://ffwc.gov.bd/app), [DoE](https://doe.gov.bd/) | Aggregation is useful only if provenance is preserved. Every card needs its source and data type, and unavailable sources need an honest fallback. |

### 2.1 What we observed directly

These are observations from this repository's own checks on 25 December 2026, not claims from secondary articles.

- FFWC's public web app loads, and its public PDF bulletins are reachable, but the structured endpoints called by its app returned **403** without a private internal header. We did not copy or use that header. There is no verified open river-data API for this project.
- BMD's CAP RSS feed returns valid CAP 1.2 alerts with severity, effective/expiry times and district/division polygons. The sample checked on 25 December 2026 contained five items; all had expired. The feed does not send a CORS header, so a small same-origin proxy is required.
- Open-Meteo's weather and air-quality APIs are directly callable from a browser, validate cleanly and return `Asia/Dhaka` timestamps. The air-quality response for Dhaka is a **45 km CAMS global model grid**, not a reading from a Dhaka monitoring station.
- OCHA's COD-AB dataset for Bangladesh (reviewed June 2025) provides 8 divisions, 64 districts and 507 admin-3 units (495 upazilas plus 12 city corporations), with parent codes and capital coordinates. The older geoBoundaries ADM3 layer has 544 units and lacks parent codes, so it is less suitable as the primary location registry.
- DDM's AWARE web pages are public and useful as a reference and link-out. No documented public API was found. Its weather map obtains forecast alerts from an undocumented BMD/RIMES endpoint, which is accessible but has no published terms or licence; it is not part of the MVP.

The full request log and extracted response details are in [api-test-results.md](api-test-results.md) and [api-probe-latest.json](evidence/api-probe-latest.json).

## 3. Who needs it

| User group | Moment of need | What they need first |
|---|---|---|
| Households and students in cities | Hot day, heavy rain, poor air, tremor felt | A quick, plain-Bangla answer for their district, plus a link to the official source |
| Farmers, fishers and river-side communities | Monsoon rain, river rise, cyclone season | Rainfall and wind forecast, official alerts, and clear links to FFWC/DDM/helplines |
| Coastal residents and diaspora worrying about family | Cyclone or flood news | A reliable place-based view for a saved district, with timestamps |
| NGO field teams and local government | Planning field movement or response | Multi-district watchlist, at-a-glance status, exportable briefing in a later institutional tier |
| Logistics and transport teams | Route and schedule decisions | Location-based weather, air quality and reported earthquake events, with a clear uncertainty label |
| Journalists and researchers | Verifying what is known | Provenance, data type, source timestamps and original links |

## 4. User jobs to be done

1. **"When I open the app, tell me what matters today for my district."** Show the selected location, local date/time, one summary of active hazards and the freshness of each source.
2. **"Don't mix forecasts with warnings."** Label every number as observed, forecast, modeled, reported or official. A BMD CAP alert is not the same thing as a CAMS air-quality estimate.
3. **"Let me watch the places I care about."** A student in Dhaka should be able to save their home district in Barishal and check it in one tap.
4. **"If a source is down, say so and send me to the right official page."** A blank card or a spinner forever is worse than a clear unavailable state.
5. **"Show me what to do next."** For official alerts, surface the instruction from the source. For model data, avoid inventing emergency instructions.
6. **"Make it readable in Bangla on a normal phone."** Bangla-first labels, readable numerals, large touch targets, low data use and an offline screen that tells the truth about stale data.

## 5. Priority locations and hazards

**Location hierarchy:** 8 divisions → 64 districts → upazila/city corporation where the selected data actually supports it.

**Priority hazards for the MVP:**

1. **Weather and rainfall** — most frequent, most local, and available from a reliable forecast API.
2. **Official weather warnings** — BMD CAP gives authoritative warnings with polygons and expiry times; this is the anchor for the Unified Alert Center.
3. **Air quality** — a daily reality in Dhaka and other cities; modeled data is available nationwide with a clear limitation.
4. **Earthquakes** — low-frequency, high-attention; USGS gives a credible global feed with honest coverage caveats.
5. **Flood and rivers** — essential to the mission, but structured FFWC data is not openly available today. The MVP will show an official-source panel, explain the limitation and link to FFWC. It will not scrape private endpoints or invent station readings.

**Deferred hazards:** lightning, fire, road accidents and dengue. Each matters, but no credible, accessible and legally clear real-time public source was verified within the research window. Adding them as decorative cards would weaken trust.

## 6. Product principles that follow from the research

- **Separate facts by kind.** Every datum has a `kind`: `observed`, `forecast`, `modeled`, `reported`, `derived` or `official`. `official` describes authority; it does not replace `kind`.
- **Freshness is part of the reading.** Show the source's timestamp, our fetch time and a freshness state. "Current conditions" from a model is still model output.
- **Local first, national second.** The district selector is a primary control, not a settings afterthought.
- **Bangla first, English where it helps.** UI labels, empty states and explanations are written in natural Bangla. Official alert text is shown in the language the authority published; an explanatory note is in Bangla.
- **No decorative data.** A chart, badge or metric appears only when it carries a real reading or a real source status.
- **Graceful degradation by default.** Each provider is independent. One failing API must not blank the dashboard.
- **Public safety is not paywalled.** The free public view always includes every verified hazard. Any monetisation applies to team workflows and reporting, never to emergency warnings.
- **Privacy by design.** Location selection and favourites stay in the browser. Precise geolocation is opt-in and never stored on a server.

## 7. MVP boundary

**In the first release (build window 1–7 January 2027):**

- Bangla-first responsive PWA shell with Dashboard, Map, Alert Center, Weather, Flood & River, Air Quality, Earthquakes, Data Sources and Settings.
- District selection, search, saved watchlist and optional browser geolocation mapped to the nearest district.
- Live Open-Meteo weather, Open-Meteo/CAMS modeled air quality, USGS earthquake feeds and BMD CAP official alerts (through a same-origin proxy).
- Interactive Leaflet map with district polygons, CAP warning polygons, earthquake markers and layer filters.
- Unified timeline that distinguishes official alerts, reported events and model-derived monitoring signals.
- Transparent source cards, fresh/stale/unavailable states, error boundaries, offline shell and last-known data with original timestamps.
- Unit, contract, browser, accessibility and performance testing with evidence in the repository.

**Not in the first release:**

- River gauge readings or flood forecasts from FFWC (no verified public API).
- Upazila-level weather from the undocumented BMD/RIMES endpoint.
- User accounts, server database, push notifications or paid plans.
- Lightning, fire, road accident or dengue modules.

## 8. Open questions for the build week

1. Will Vercel (or another host with serverless functions) be authorised for deployment? BMD CAP needs a same-origin proxy; static-only hosting is not enough for live official alerts.
2. Can the team obtain written confirmation from FFWC/BWDB or DDM about public API access? If yes, a river-gauge module can be added after the core is stable.
3. Which upazila-level readings can be supported honestly by the weather API? Open-Meteo accepts upazila centroids, but the displayed reading is still the nearest model grid cell; the UI must say so.
4. Should the official alert text remain English only, with Bangla context around it? Machine translation of warnings risks changing meaning; showing the original plus a clear Bangla summary is safer.

## 9. Research limitations

- Some official sources do not publish API documentation, licences or stability commitments. Accessibility today is not permission for permanent reuse.
- The DoE website is reachable with the system trust store, but Node's default certificate store rejected its chain during the probe. It remains a link-out source only.
- Air-quality and weather readings from Open-Meteo are model outputs. Local validation against Bangladesh monitoring stations is out of scope for the MVP.
- This document records the situation on 25 December 2026. Source availability can change and must be re-tested before build and before submission.

## 10. References

- UN OCHA, [Bangladesh Country Profile — March 2026](https://www.unocha.org/publications/report/bangladesh/bangladesh-country-profile).
- UN OCHA, [Bangladesh: Eastern Flash Floods 2024 Situation Report No. 02](https://www.unocha.org/publications/report/bangladesh/bangladesh-eastern-flash-floods-2024-situation-report-no-02-30-august-2024), 30 August 2024.
- AMTOB, [Industry Statistics](https://www.amtob.org.bd/index.php?/home/industrystatics), data attributed to BTRC, October 2026.
- DataReportal, [Digital 2026: Bangladesh](https://datareportal.com/reports/digital-2026-bangladesh), 8 November 2025.
- Health Effects Institute / State of Global Air, [State of Global Air 2025](https://www.stateofglobalair.org/resources/report/state-global-air-report-2025).
- USGS, [Earthquake GeoJSON feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) and [FDSN event API](https://earthquake.usgs.gov/fdsnws/event/1/).
- BMD, [CAP Alerts](https://cap.bmd.gov.bd/bmd-cap-alerts/) and [CAP RSS feed](https://cap.bmd.gov.bd/api/cap/rss.xml).
- BWDB FFWC, [public app](https://ffwc.gov.bd/app) and [older public portal](http://old.ffwc.gov.bd/).
- DDM, [AWARE](https://aware.ddm.gov.bd/home) and [PROVATi3 services](https://provati.ddm.gov.bd/wehave.php).
- OCHA HDX, [Bangladesh — Subnational Administrative Boundaries (COD-AB)](https://data.humdata.org/dataset/cod-ab-bgd).
- Open-Meteo, [Weather Forecast API](https://open-meteo.com/en/docs), [Air Quality API](https://open-meteo.com/en/docs/air-quality-api), [Terms](https://open-meteo.com/en/terms).
