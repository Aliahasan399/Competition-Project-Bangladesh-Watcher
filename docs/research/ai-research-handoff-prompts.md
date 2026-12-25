# AI Research Handoff Prompts

**Status:** These prompts were prepared but not executed during the 25 December 2026 pre-build session. No NotebookLM notebook, ChatGPT Deep Research run, Claude Research run or Gemini Deep Research run is claimed. The research in this folder is based on primary sources, live HTTP checks and repository evidence.

Use these prompts only if a team member or the project owner chooses to cross-check the research later. Treat any AI output as secondary evidence and verify material claims against the original source.

## 1. NotebookLM — source-grounded problem brief

**Setup:** Create a notebook named “Bangladesh Watcher — Evidence Base”. Add these sources:

- UN OCHA, Bangladesh Country Profile, March 2026 — https://www.unocha.org/publications/report/bangladesh/bangladesh-country-profile
- UN OCHA, Eastern Flash Floods 2024 Situation Report No. 02 — https://www.unocha.org/publications/report/bangladesh/bangladesh-eastern-flash-floods-2024-situation-report-no-02-30-august-2024
- AMTOB Industry Statistics (BTRC data, October 2026) — https://www.amtob.org.bd/index.php?/home/industrystatics
- DataReportal, Digital 2026: Bangladesh — https://datareportal.com/reports/digital-2026-bangladesh
- State of Global Air 2025 — https://www.stateofglobalair.org/resources/report/state-global-air-report-2025
- DDM AWARE — https://aware.ddm.gov.bd/home and PROVATi3 services — https://provati.ddm.gov.bd/wehave.php
- FFWC public portal — https://ffwc.gov.bd/app
- BMD CAP Alerts — https://cap.bmd.gov.bd/bmd-cap-alerts/
- USGS Earthquake feeds — https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php

**Prompt:**

> Using only the sources in this notebook, answer in English with inline source references for every factual claim.
>
> 1. Which three findings best explain why a Bangla-first, multi-hazard monitoring dashboard is useful in Bangladesh? Quote the exact numbers and dates from the sources.
> 2. What gaps exist in how a household in a flood- or cyclone-prone district gets information today? Distinguish between what the sources directly prove and what is your inference.
> 3. List every limitation of connectivity and air-quality data that should influence a mobile-first design.
> 4. Produce a one-page “problem statement” for a competition judge, with no unsupported claims and no marketing language.
>
> If a source does not support a point, say “not supported by the provided sources” instead of filling the gap.

## 2. ChatGPT Deep Research — competitor and gap cross-check

**Prompt:**

> Research the Bangladesh hazard-monitoring landscape as of December 2026. Prioritise primary sources: official government portals, API documentation, app store listings from the publisher, and licence pages. I need a decision-grade competitor analysis, not a list.
>
> Scope: (a) BWDB Flood Forecasting & Warning Centre, (b) DDM AWARE and PROVATi3, (c) Bangladesh Meteorological Department main site, CAP Alerts and upazila forecast portal, (d) USGS Earthquake Hazards Program, (e) Open-Meteo weather and air-quality APIs, (f) aqi.bd and at least one commercial AQI service, (g) Google Flood Hub.
>
> For each product, separate observed facts from inference. Report: hazard coverage, data sources, whether a public API is documented, reuse licence, Bangla-language support, offline support, personal location/watchlist features, and the most important limitation. Include dates and direct URLs.
>
> Then answer:
> 1. Which three gaps are genuinely unaddressed by existing products, and which apparent gaps are already solved well?
> 2. What would make a new dashboard look redundant instead of useful?
> 3. What claims about competitors would be unfair or unsupported and should be avoided?
>
> Do not assume every platform has an API. Do not invent pricing or user numbers. If a fact cannot be verified, label it unverified.

## 3. Claude Research — architecture stress-test

**Prompt:**

> Act as a skeptical senior reviewer. Stress-test this architecture for a seven-day solo competition build:
>
> - Vite + React + TypeScript SPA, Tailwind CSS, React Router, TanStack Query, Zod, Leaflet, Recharts
> - Static app plus one same-origin serverless function `/api/bmd-cap` that fetches BMD CAP RSS + latest 5 CAP XML files, validates and normalises them
> - Direct browser calls to Open-Meteo weather and air quality plus USGS earthquake feeds
> - Location registry built from OCHA COD-AB Bangladesh (8 divisions, 64 districts, 507 admin-3 units)
> - Fabricated-free fallback: FFWC flood page is an official source panel because no open API exists
> - PWA shell with last-good normalised snapshots marked stale offline
>
> Evaluate specifically:
> 1. Where will this fail under real network errors, CORS, timezone bugs or offline transitions?
> 2. Is a single serverless proxy justified, or is there a simpler reliable alternative?
> 3. How should the client cache and freshness model work across four providers with different update rates?
> 4. What are the five most likely security or privacy mistakes in this build?
> 5. Which parts are over-engineered for seven days and should be cut?
>
> Return concrete changes in priority order. Distinguish must-fix issues from nice-to-have advice.

## 4. Optional Gemini Deep Research — data source change watch

**Prompt:**

> Find any public, documented API or official RSS/GeoJSON/XML feed for river water levels, danger levels or flood forecasts in Bangladesh from BWDB FFWC or another government authority, as of December 2026. Check for partner/registration programmes, terms of use and public documentation. Do not use or report private keys or undocumented internal headers. For each lead, give the exact URL, access conditions, licence and whether you could verify it with a live unauthenticated request. If nothing documented exists, state that clearly.

## 5. How to use the results safely

- A research model's answer is a lead, not evidence. Open the original link and record the access date.
- Do not paste API keys, private headers, user data or unpublished personal location data into any research tool.
- If an AI tool contradicts the live probe, re-run `node scripts/probe-sources.mjs` and inspect the actual response before changing the product.
- Record any material change in [data-source-audit.md](data-source-audit.md) and [api-test-results.md](api-test-results.md) so future decisions have a trail.
