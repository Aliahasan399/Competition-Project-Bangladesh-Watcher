# Bangladesh Watcher — Live Data Refresh Audit

**Audit date:** 2027-01-01 (Asia/Dhaka)  
**Production checked:** https://bangladesh-watcher.vercel.app  
**Repository audited:** `F:\BanglaAiCompetation(Bangladesh Watcher )` (branch `main`, HEAD `8f2315f`)  
**Requested companion path inspected:** `F:\FrontendProject(ModuleMesh)`  
**Mode:** Read-only investigation. No application code, configuration, dependencies, Git history, or deployment was changed. This document is the only file added.

> **Post-audit addendum (2 January 2027):** two observations in this audit were fixed in commit `3226a07` and re-verified in production: (1) the **active** worker path `/service-worker.js` now carries `Cache-Control: no-cache` in `vercel.json` (§2.5, §2.6 — previously only `/sw.js`, which serves the SPA HTML); (2) the freshness pill now reads `শেষ চেক: …` and the source footer `শেষ সংগ্রহ: …`, making explicit that the pill measures check time, not source observation time (§3.1–3.5, §5.1–5.2). The audit body below is unchanged — it records the state on 2027-01-01. See [FINAL-RELEASE-READINESS.md](FINAL-RELEASE-READINESS.md).

> **Bottom line:** Bangladesh Watcher is **periodically refreshed / near-real-time**, not a second-by-second real-time monitor. While a relevant page is open, its configured request intervals are **Open-Meteo weather 10 min, Open-Meteo/CAMS air 20 min, USGS 6 min, and BMD CAP 3 min**. Those are *our request intervals*. Provider publication is slower or event-driven: Open-Meteo weather is model output with model-dependent runs (the observed `current` step was 15 min), CAMS global updates about twice daily with 3-hour forecast steps, USGS earthquake feeds publish/are cached at minute granularity, and BMD CAP is event-driven with no guaranteed schedule. Vercel edge caching also meant that two observed CAP requests 3 minutes apart received the same origin payload.

---

## 1. Project state and audit scope

### 1.1 Project-state check

- `F:\FrontendProject(ModuleMesh)` exists, is a separate pnpm monorepo, is on `main`, and has **no commits yet** (`git status`: all files untracked). It is unrelated to the Bangladesh Watcher production repository and was not modified.
- `F:\BanglaAiCompetation(Bangladesh Watcher )` exists and is the production project. At the start of the audit it was on `main` tracking `origin/main`, HEAD `8f2315f` (`docs: add publication audit, competition package, Bangla VO/SRT and CI workflow`).
- Three pre-existing untracked items were present before the audit and were left untouched:
  - `docs/delivery/VOICE-GENERATION-FINAL-REPORT.md`
  - `docs/delivery/demo/bangladesh-watcher-demo-bn-voice.mp4`
  - `docs/delivery/demo/voice/`
- **Local build is not identical to production.** Local `dist/index.html` referenced `/assets/index-321bXvn3.js`; production HTML during the audit referenced `/assets/index-DYS91sOH.js`. The deployed bundle was inspected separately and its polling/staleness constants match the source. The local `dist/` copy is therefore stale relative to the deployed build, and the exact deployment commit cannot be proven from this checkout alone.

### 1.2 What was inspected

Source and configuration:

- TanStack Query setup: `src/main.tsx`, `src/hooks/useMonitoringData.ts`.
- Provider adapters: `src/lib/providers/weather.ts`, `airQuality.ts`, `earthquakes.ts`, `bmdCap.ts`, `http.ts`, `registry.ts`.
- Freshness, runtime timing, storage, and service worker: `src/lib/freshness.ts`, `src/lib/storage.ts`, `src/hooks/useRuntime.ts`, `src/pwa/service-worker.ts`, `src/pwa/register.ts`, `vite.config.ts`.
- API/server cache: `server/bmdCapCore.ts`, `server/bmdCapHttp.ts`, `api/bmd-cap.ts`, `vercel.json`.
- UI and routes: `src/components/AppShell.tsx`, `src/components/cards.tsx`, `src/components/CapFeedNotice.tsx`, `src/components/ui.tsx`, relevant pages, `src/pages/SourcesPage.tsx`, `src/pages/EarthquakesPage.tsx`.
- Built artifacts: local `dist/service-worker.js`, local `dist/index.html`, and the **production** HTML, entry bundle, and `/service-worker.js` served on 2027-01-01.

Runtime evidence:

- One production browser session against `https://bangladesh-watcher.vercel.app` using a normal cached browser profile, service worker active, CDP Network instrumentation, and default Dhaka location.
- Initial overview load, 5-minute active observation, multiple inactive-tab attempts (120–210 seconds), return-to-page attempts, initial `/earthquakes` load, and one controlled manual refresh.
- No artificial polling, cache clearing, or traffic stress was used.

### 1.3 Evidence boundary and interrupted run

- An extended 21-minute active capture was started after the five-minute capture to observe the longer 10-minute and 20-minute weather/air intervals end-to-end. **It was interrupted before completion and is not used as evidence in this report.** Those intervals are therefore established from the source and from the deployed production bundle, not from a completed second request in the extended run.
- The completed active observation was **5 minutes**, satisfying the requested 3–5 minute minimum. In that window the configured 3-minute CAP and 6-minute USGS intervals produced the only due repeats. Weather (10 min) and air (20 min) initial requests were captured separately on first load; their next repeats were not due inside that window.
- Browser automation did not consistently reproduce a true `document.hidden` background tab. The inactive-tab limitation is documented in §6 rather than overstated.

---

## 2. Global refresh and cache architecture

### 2.1 TanStack Query configuration

Source locations: `src/main.tsx:18-28`, `src/hooks/useMonitoringData.ts:36-80`, `127-141`, `145-160`, `163-182`, `211-237`.

| Setting | Global default | Weather override | Air quality override | USGS override | BMD CAP override |
|---|---:|---:|---:|---:|---:|
| `staleTime` | 5 min | **8 min** | **15 min** | **4 min** | **2 min** |
| `gcTime` (in-memory) | **24 h** | inherited | inherited | inherited | inherited |
| `refetchInterval` | none | **10 min** | **20 min** | **6 min** | **3 min** |
| `refetchIntervalInBackground` | not set → **false** | not set → false | not set → false | not set → false | not set → false |
| `refetchOnWindowFocus` | true | **true** | **true** | **true** | **true** |
| `refetchOnReconnect` | true | **true** | **true** | **true** | **true** |
| `retry` / delay | 1 / 1,500 ms | 1 / 1,500 ms | 1 / 1,500 ms | 1 / 1,500 ms | 1 / 1,500 ms |

Confirmed in the **deployed** production bundle (`/assets/index-DYS91sOH.js`) on 2027-01-01:

- `refetchInterval` values: `6e5` (600,000 ms = 10 min), `12e5` (1,200,000 ms = 20 min), `36e4` (360,000 ms = 6 min), `18e4` (180,000 ms = 3 min).
- `staleTime` values: `48e4` (8 min), `9e5` (15 min), `24e4` (4 min), `12e4` (2 min), plus `3e5` (5 min) default.
- `gcTime: 864e5` (24 h); focus and reconnect flags are `true`.

**Meaning:** When a provider query has an active mounted observer and the page is visible/focused, TanStack schedules the next request at that interval. If a tab is hidden, TanStack Query’s default `refetchIntervalInBackground: false` stops interval callbacks because `focusManager.isFocused()` requires the document to be visible (installed `@tanstack/query-core` `focusManager.js`, `isFocused()` checks `document.visibilityState !== "hidden"`). On refocus/reconnect, a refetch happens only when the query is stale (old data age exceeds the per-query `staleTime`). All per-query `staleTime` values are shorter than their poll intervals, so a due refetch on focus/reconnect is expected after enough time away.

**Important operational qualification:** Interval timers are tied to mounted queries, not a background daemon.

- `['bmd-cap']` is mounted globally by `AppShell` (`src/components/AppShell.tsx:168`, plus `SidebarHealth` at `129`): **CAP is polled on every route while the app is open.**
- Weather (`['weather', location.id]`), air (`['air', location.id]`), and regional USGS (`['earthquakes','regional_m25_90d', dayKey]`) are mounted by the overview route; weather/air also on their dedicated pages and Sources; regional USGS also on Map, Earthquakes, and Sources.
- The **weekly USGS feed** (`['earthquakes', 'global_m25_week', 'static']`) is mounted only on `/earthquakes`.
- Navigating away from a route unmounts its observers and stops those interval timers. Returning before `staleTime` expires can reuse the in-memory query without a network request. After 24 hours without an observer, TanStack garbage-collects the in-memory entry. `localStorage` snapshots persist independently (see §2.4).
- Multiple `useCapData()` callers (for example `SidebarHealth`, `AppShell`, and `CapFeedNotice`/alerts consumers) share the same query key and deduplicate into **one** request per trigger. The initial browser load confirmed exactly one `/api/bmd-cap` request.

### 2.2 Polling timers and visibility handling

`src/hooks/useRuntime.ts`:

- `useNow(intervalMs = 30_000)` is a **clock ticker**, not a network fetch. It updates `now` every 30 seconds by default, every 60 seconds on weather/air/earthquake pages, and every 5 minutes in `useEarthquakes` for the regional feed day key. It makes fresh/stale labels, CAP state transitions, and timeline ages recompute.
- `useOnlineStatus()` listens to browser `online` and `offline` events.
- No other `setInterval` exists in application source. Other `setTimeout` uses are UI-only: live-region message dismissal (3.2 s / 3.8 s), PWA offline-ready toast (6 s), location-picker focus (30 ms), and settings reload (400 ms).
- No `visibilitychange` listener is written in application source. TanStack Query’s own `FocusManager` listens to `document` visibility and uses `visibilityState !== "hidden"`.
- There is no provider-specific manual timer, WebSocket, SSE, long-poll, or background worker that fetches provider data. Service worker precaching happens only on install/update.

### 2.3 Fetch and HTTP cache behavior

`src/lib/providers/http.ts`:

- `fetchWithTimeout` calls `fetchImpl(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(timeoutMs) })`.
- No explicit `cache` option is set; the browser’s default request cache mode applies. No custom `ETag`/`If-None-Match` handling is written.
- Default provider timeout is 10 s; BMD CAP client timeout is 12 s.

Provider response headers observed in production on 2027-01-01:

| Endpoint | Observed HTTP cache headers | Browser cache observation |
|---|---|---|
| Open-Meteo forecast | No `Cache-Control`, `Expires`, or `ETag`; `access-control-max-age: 600` only (CORS, not response freshness) | Normal network responses; `fromDiskCache: false` on captured fetches |
| Open-Meteo air quality | No `Cache-Control`, `Expires`, or `ETag`; `access-control-max-age: 600` only | Normal network responses; `fromDiskCache: false` on captured fetches |
| USGS FDSN query | `cache-control: public, max-age=60`, `expires` +60 s, `last-modified`, `date`; preflight `access-control-max-age: 86400` | Manual refresh within 60 s returned **`fromDiskCache: true`** |
| USGS weekly feed | `cache-control: public, max-age=60`, `expires` +60 s | Same 60 s HTTP cache policy; not part of the completed repeated capture |
| `/api/bmd-cap` | Source sets `public, s-maxage=300, stale-while-revalidate=600`; production exposed **`cache-control: public`** with `x-vercel-cache: HIT` / `STALE` and `age: 180` / `360` | Service worker route `NetworkOnly`; response marked `fromServiceWorker: true` when controlled; no Cache Storage entry for `/api/` |

The Vercel edge cache for `/api/bmd-cap` is described fully in §4.5 and §6.

### 2.4 In-memory Query cache vs `localStorage` snapshots vs offline mode

`src/lib/storage.ts`:

- TanStack Query holds fetched results in memory with `gcTime` 24 hours after the last active observer unmounts.
- Separately, successful results (and CAP responses) are written to `localStorage` key `bw.snapshots.v1` as a snapshot envelope with `fetchedAt`, `sourceUpdatedAt`, and full normalized `payload`.
- Each snapshot must serialize to ≤ **150,000 characters** (the code uses `serialized.length`, not a byte counter). If larger, `writeSnapshot` returns false and the snapshot is not stored.
- Per provider prefix (`weather:`, `air:`, `usgs:`, `cap:`), only the **latest 5 location-scoped** entries are retained; `cap:global` is excluded from that pruning and is retained as a global snapshot. There is no expiry timestamp on stored snapshots; they remain until overwritten, pruned, or cleared.
- On a successful online fetch, the new result is stored. If a later fetch fails **and a valid snapshot exists**, the query resolves with `{ value: cachedValue, fallback: true }`; if offline (`navigator.onLine === false`), the query returns that snapshot immediately or throws if none exists.
- Snapshot fallback retains the original `fetchedAt`, so the UI’s age/freshness pill is based on when the data was originally fetched, not when the fallback was read.
- `SettingsPage` clear-data clears preferences, snapshots, and all Cache API caches, then reloads.

**Snapshots are not a scheduled refresh mechanism.** They are failure/offline fallback data. A snapshot can be much older than 24 hours even though TanStack’s in-memory cache is gone, because `localStorage` has no TTL. The UI can therefore show old snapshots while online-but-provider-failed; `FallbackNote` and the stale/aging pill communicate that state.

### 2.5 Service worker and PWA caching

`src/pwa/service-worker.ts`:

```ts
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/api\//],
  }),
);

registerRoute(({ url }) => url.pathname.startsWith('/api/'), new NetworkOnly());
```

`vite.config.ts` sets `strategies: 'injectManifest'`, `registerType: 'prompt'`, and precaches JS, CSS, HTML, SVG, PNG, ICO, WOFF2, JSON, and webmanifest files. At audit time:

- Production service worker was registered at **`/service-worker.js`** and active: `navigator.serviceWorker.controller.scriptURL === "https://bangladesh-watcher.vercel.app/service-worker.js"`.
- Cache Storage contained only `workbox-precache-v2-https://bangladesh-watcher.vercel.app/`; **no `/api/` URLs** were found in caches.
- `/api/bmd-cap` is handled by a `NetworkOnly` route: the service worker does not serve a cached CAP response from Cache Storage, although CDP marks the request `fromServiceWorker: true` because it passes through the worker’s `respondWith` fetch. The actual reuse came from Vercel’s edge cache, not from the service worker.
- Navigation requests fall back to precached `/index.html` for offline shell loading. Provider fetches are cross-origin (`api.open-meteo.com`, `air-quality-api.open-meteo.com`, `earthquake.usgs.gov`) and are not intercepted by any Workbox runtime cache rule. CAP is same-origin and explicitly `NetworkOnly`.
- **Deployment drift found:** `vercel.json` configures a `no-cache` header for `/sw.js`, but the deployed app registers `/service-worker.js`. Production `/sw.js` returned the SPA `index.html` (HTTP 200, `text/html`) due the catch-all rewrite, while `/service-worker.js` returned valid JavaScript (HTTP 200, `application/javascript`, `cache-control: public, max-age=0, must-revalidate`). The `/sw.js` header rule currently does not target the active worker path. This does not change the polling intervals, but it is a real caching/rollout observation for the owner.

### 2.6 Vercel and static cache headers

`vercel.json` applies:

- `/assets/(.*)`: `Cache-Control: public, max-age=31536000, immutable` (confirmed on production asset responses).
- `/sw.js`: `Cache-Control: no-cache` (does not match the active `/service-worker.js` path; see above).
- No global `Cache-Control` header for `/api/` in `vercel.json`; `/api/bmd-cap` sets its own header in `server/bmdCapHttp.ts:48-50`.
- Rewrites: `/api/(.*)` to `/api/$1`; other paths to `/index.html` (SPA fallback).

Production HTML was observed with `cache-control: public, max-age=0, must-revalidate`, so normal navigation revalidates the HTML. Hashed assets are immutable for one year. This affects fresh app shell/chunk delivery, not provider data cadence.

### 2.7 Manual refresh and route-level freshness controls

`src/components/AppShell.tsx:183-186`:

```ts
const refreshAll = async () => {
  await queryClient.refetchQueries({ type: 'active' });
  announce('তথ্য হালনাগাদ করার চেষ্টা সম্পন্ন হয়েছে');
};
```

- The top-bar refresh button (`aria-label="সব সক্রিয় তথ্য হালনাগাদ করুন"`) refetches **all active queries** for the currently mounted route, not every provider in the application.
- It is disabled while `useIsFetching() > 0` and shows a spinning refresh icon.
- The completion announcement is shown in the live region for about 3.2 seconds; there is no persistent “last manually refreshed” timestamp.
- Individual cards expose `আবার চেষ্টা করুন` retry buttons (`weather.refetch`, `air.refetch`, `active.refetch`, etc.), and the CAP notice has `আবার চেক করুন` disabled while CAP is fetching.
- Manual refresh still obeys HTTP cache rules: a provider response within its browser `max-age` may be reused (observed for USGS), and CAP still passes through the service worker network route and Vercel edge cache.

---

---

## 3. Individual provider audits

### 3.1 Open-Meteo Weather Forecast

**Endpoint used by the app** (`src/lib/providers/weather.ts:77-90`):

`https://api.open-meteo.com/v1/forecast` with `current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,is_day`, `hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m`, `daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max`, `timezone=Asia/Dhaka`, `forecast_days=5`. Latitude/longitude are the selected district’s representative point, rounded to 4 decimals. No `models=` parameter is supplied, so Open-Meteo selects its default suitable model blend.

| Field | Required result |
|---|---|
| Initial fetch | On first mount of an active weather consumer: overview route, `/weather`, `/sources`, or when a new location is selected and its query key `['weather', location.id]` has no cached entry. The first production overview load showed one forecast request at 13:34:32 UTC. |
| Automatic polling | **Every 10 minutes** (`refetchInterval: 10 * 60_000`) while the query is mounted and the tab is visible/focused. No background polling when hidden (`refetchIntervalInBackground` defaults false). |
| staleTime | **8 minutes** (`8 * 60_000`). After 8 minutes, the query is stale; its scheduled refetch still occurs at the 10-minute interval. |
| Browser cache | `fetch` with default request cache mode, only `Accept: application/json` and a 10 s timeout. Open-Meteo response had no `Cache-Control`, `ETag`, or `Expires`; the `access-control-max-age: 600` header is CORS preflight caching, not data freshness. Observed responses had `fromDiskCache: false`. |
| Server cache | None operated by Bangladesh Watcher. Direct browser → `api.open-meteo.com`; no Vercel proxy. |
| Window focus | **Yes, conditionally.** `refetchOnWindowFocus: true`; TanStack refetches when the query is stale (older than 8 min). It does not force a request if the data is younger than 8 min. |
| Network reconnect | **Yes, conditionally.** `refetchOnReconnect: true`; refetches when stale (older than 8 min). |
| Manual refresh | **Yes.** Global active-query refresh button refetches the mounted weather query; weather card/page also has an error-state retry button. |
| Data timestamp | Displayed as **“সূত্রের সময়”** from `meta.sourceUpdatedAt`, which is `current.time` parsed from Open-Meteo’s local wall time using `utc_offset_seconds` and formatted in Dhaka time. The `/weather` current panel also shows `সময়: …` from `current.time`. A separate **“সংগ্রহ”** time is `meta.fetchedAt`, generated by the browser after the response is parsed. The overview weather card footer shows both. |
| Stale-data behavior | Freshness pill is based on `fetchedAt`, not `sourceUpdatedAt`: `≤20 min` = **হালনাগাদ** (fresh), `>20 min and ≤60 min` = **কিছুটা পুরোনো** (aging), `>60 min` = **পুরোনো** (stale); offline always forces **stale**. When fallback snapshot is shown, cards show a “সংরক্ষিত সর্বশেষ তথ্য … সর্বশেষ সংগ্রহ: …” warning and the sources page labels it “সংরক্ষিত সর্বশেষ তথ্য.” When stale, cards add `card-stale` styling. The `/weather` page also explicitly states the “current” value is model-based, not a local station reading. |

**Provider-side update cadence and freshness limitation:**

- Open-Meteo documents that the standard forecast endpoint automatically selects suitable models; most global models update every 6 hours, while high-resolution regional models update every 1–3 hours. The default endpoint does not guarantee a single fixed model update cadence for every location. Open-Meteo also documents model update timings through `/v1/models` (`update_interval_seconds`).
- In the production weather response inspected during the manual-refresh check, `current.time` was `2027-01-01T20:15` Asia/Dhaka with **`current.interval: 900` seconds (15 minutes)**. That is the step of the returned “current” value, not the model-run frequency and not proof that a fresh observation was produced at 20:15. The app’s data kind badge is **পূর্বাভাস / forecast**, and the UI says “মডেল পূর্বাভাস.”
- Therefore, the app’s 10-minute request cadence does **not** imply new weather observations every 10 minutes. A 10-minute poll will often fetch the same model step or same model run. Model initialization/processing delay and grid resolution also add lag; “current” is not a live local thermometer reading.

**Classification:** **Periodically refreshed, model-derived forecast.** Request cadence is 10 min while mounted; underlying provider/model update is slower and model-dependent; displayed `current.time` is a model-valid time, not browser fetch time.

### 3.2 Open-Meteo / CAMS Air Quality

**Endpoint used by the app** (`src/lib/providers/airQuality.ts:54-65`):

`https://air-quality-api.open-meteo.com/v1/air-quality` with `domains=cams_global`, `current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone`, `hourly=us_aqi,pm2_5,pm10`, `timezone=Asia/Dhaka`, `forecast_days=5`. No explicit `models=` parameter; `domains=cams_global` selects the CAMS global air-quality domain.

| Field | Required result |
|---|---|
| Initial fetch | On first mount of overview, `/air-quality`, `/sources`, or a new selected location’s query key. First overview production load made one air-quality request at 13:34:32 UTC. |
| Automatic polling | **Every 20 minutes** (`refetchInterval: 20 * 60_000`) while mounted and visible/focused. No hidden-tab polling. |
| staleTime | **15 minutes** (`15 * 60_000`). |
| Browser cache | Default `fetch` cache mode; no explicit `cache` option. Open-Meteo air response had no `Cache-Control`, `ETag`, or `Expires`; `access-control-max-age: 600` is CORS preflight only. Captured responses had `fromDiskCache: false`. |
| Server cache | None operated by Bangladesh Watcher; direct browser → `air-quality-api.open-meteo.com`; no Vercel proxy. |
| Window focus | **Yes, conditionally.** `refetchOnWindowFocus: true`, refetching if stale (>15 min). |
| Network reconnect | **Yes, conditionally.** `refetchOnReconnect: true`, refetching if stale (>15 min). |
| Manual refresh | **Yes.** Global active-query refresh and error-state retry. |
| Data timestamp | **“সূত্রের সময়”** from `meta.sourceUpdatedAt = current.time`, parsed with `utc_offset_seconds` and displayed in Dhaka time. `/air-quality` labels it **“মডেল সময়”**. Separate **“সংগ্রহ”** is browser `fetchedAt`. |
| Stale-data behavior | Freshness from `fetchedAt`: `≤30 min` fresh, `>30 min and ≤120 min` aging, `>120 min` stale; offline forces stale. Fallback snapshot warning shows last collection time; cards use stale styling. UI labels the data **মডেলভিত্তিক** and states it is CAMS global modeled air quality, ~45 km grid, not a local monitoring station or official warning. |

**Provider-side update cadence and freshness limitation:**

- Open-Meteo’s Air Quality API documentation lists **CAMS Global: 0.4° (~45 km), 3-hourly temporal resolution, 5-day forecast, updated every 12 hours**. ECMWF/CAMS documentation likewise states CAMS global atmospheric composition forecasts are produced **twice daily (00 and 12 UTC)** with 3-hourly output.
- The production response inspected at the manual-refresh check returned `current.time: 2027-01-01T20:00` Asia/Dhaka and **`current.interval: 3600` seconds (1 hour)** for the selected `current` fields, while the documented CAMS product is 3-hourly forecast data. In either case, the underlying model run changes only about twice a day, not every 20 minutes. The 20-minute app poll often repeats the same CAMS run/time step.
- The displayed AQI is a **model-derived** value computed/classified from modeled pollutant fields, not a reading from a Dhaka ground monitor. Data can be up to hours old even when the freshness pill says “হালনাগাদ” because that pill measures browser fetch age, not model-run or observation age.

**Classification:** **Periodically refreshed, modeled / delayed near-real-time data.** Request cadence 20 min; provider model cadence about 12 h with 3-hourly steps.

### 3.3 USGS Earthquake FDSN regional query

**Endpoint used by the app** (`src/lib/providers/earthquakes.ts:128-144`):

`https://earthquake.usgs.gov/fdsnws/event/1/query` with `format=geojson`, `starttime` = UTC date 90 days before now, `endtime` = current UTC date, `minmagnitude=2.5`, bbox `minlatitude=20.5`, `maxlatitude=26.7`, `minlongitude=88`, `maxlongitude=92.7`, `orderby=time`, `limit=100`. The UI further filters to within 500 km of the selected location for regional lists. The source comment says 90 days; the code uses `REGIONAL_DAYS = 90`.

| Field | Required result |
|---|---|
| Initial fetch | On first mount of overview, `/map`, `/earthquakes`, or `/sources` (and when a new day key or location-relevant query key is created). The first overview production load made one FDSN request at 13:34:32 UTC. `/earthquakes` later made both regional FDSN and weekly feed requests on initial load. |
| Automatic polling | **Every 6 minutes** (`refetchInterval: 6 * 60_000`) while mounted and visible/focused. In the completed 5-minute active capture, the first repeat occurred at 13:40:31 UTC, **359.92 s (5 min 59.92 s)** after the first 13:34:32 UTC request. |
| staleTime | **4 minutes** (`4 * 60_000`). |
| Browser cache | Default `fetch`; provider response `cache-control: public, max-age=60`, `expires` +60 s, `last-modified`, `date`; CORS preflight cache `access-control-max-age: 86400` is separate. Manual refresh within 60 s returned **`fromDiskCache: true`** in the browser. No service-worker interception for this cross-origin endpoint. |
| Server cache | USGS/CDN-side cache policy (`public, max-age=60`); no Bangladesh Watcher proxy or server cache. |
| Window focus | **Yes, conditionally.** `refetchOnWindowFocus: true`; refetches when query is stale (>4 min). |
| Network reconnect | **Yes, conditionally.** `refetchOnReconnect: true`; refetches when stale (>4 min). |
| Manual refresh | **Yes.** Global active-query refresh and earthquake error-state retry. |
| Data timestamp | Feed-level **“সূত্রের সময়”** is `meta.sourceUpdatedAt = metadata.generated` from the USGS GeoJSON envelope, converted to ISO and displayed in Dhaka time. Each event shows its own `event.time` (origin time in Dhaka time); event `updated` is parsed into the normalized event but not separately displayed in the card/footer. **“সংগ্রহ”** is browser `fetchedAt`. On the overview, the displayed M4.8 event was 24 Dec 2026 while the feed’s source time was 1 Jan 2027, clearly showing feed generation time differs from event time. |
| Stale-data behavior | Freshness from `fetchedAt`: `≤6 min` fresh, `>6 min and ≤20 min` aging, `>20 min` stale; offline forces stale. Fallback snapshot warning shows last collection time. Event absence is explicitly not “no earthquakes,” and M2.5+ threshold/network coverage limitations are stated. |

**Provider-side update cadence and freshness limitation:**

- USGS GeoJSON summary feeds are documented as **“Updated every minute”** (for example the Past Hour/Past 7 Days M2.5+ feeds). USGS FAQ says GeoJSON 7-day-and-less feeds are cached for **1 minute**; other 7-day-and-less feeds 5 minutes. This app uses a **90-day FDSN query**, not a USGS summary feed, so the exact publication/cache cadence of that custom FDSN response is not separately guaranteed by the USGS summary-feed wording. Its observed response had `cache-control: public, max-age=60`, consistent with a 60-second cache.
- USGS earthquake information is event/reported data: detection, automatic solution, human review, and updates occur on USGS/network timelines, not every 6 minutes. `metadata.generated` reflects when the feed/query result was generated, not when every event occurred; event origin times can be days or weeks old in this 90-day window.
- The app’s 6-minute polling is **slower than USGS’s documented minute-level summary-feed publication** and faster than most real-world regional earthquake occurrence. It is not a real-time seismic alert system; missing events, M2.5 cutoff, bbox, limit 100, and 500 km UI filter all limit coverage.

**Classification:** **Periodically refreshed reported-event feed.** Request cadence 6 min; USGS summary publication minute-level; displayed events are past reported events with event times separate from feed generation time.

### 3.4 USGS Earthquake weekly feed (global M2.5+)

**Endpoint** (`src/lib/providers/earthquakes.ts:14`):

`https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson`

**Used?** **Yes, but only on `/earthquakes`.** `EarthquakesPage.tsx:37-38` mounts both regional and global feeds unconditionally, even though the default tab is regional; the weekly feed is displayed when the user selects `feed=global`. Overview uses only the regional FDSN query, not the weekly feed. The local source registry describes both; the deployed `/earthquakes` initial-load capture confirmed both requests.

| Field | Required result |
|---|---|
| Initial fetch | On first mount of `/earthquakes` regardless of active tab, because `useEarthquakes('global_m25_week')` is called unconditionally. Production `/earthquakes` load made one weekly request at 14:01:13.923 UTC alongside the FDSN request. |
| Automatic polling | **Every 6 minutes** while `/earthquakes` is mounted and visible/focused (`refetchInterval: 6 * 60_000`, same `useEarthquakes` hook). It does not poll on other routes unless another mounted consumer uses this feed (none found). |
| staleTime | **4 minutes** (same `useEarthquakes` hook). |
| Browser cache | Default `fetch`; observed `cache-control: public, max-age=60`, `expires` +60 s. Not intercepted by service worker (cross-origin). |
| Server cache | USGS/CDN `public, max-age=60`; no Bangladesh Watcher server cache. |
| Window focus | **Yes, conditionally** (`refetchOnWindowFocus: true`, stale >4 min). |
| Network reconnect | **Yes, conditionally** (`refetchOnReconnect: true`, stale >4 min). |
| Manual refresh | **Yes** through global active-query refresh when `/earthquakes` is mounted; the active feed's error-state retry button refetches the currently selected feed. |
| Data timestamp | Feed-level **“সূত্রের সময়”** from `metadata.generated`; each event shows its origin `event.time` in Dhaka time. **“সংগ্রহ”** is browser `fetchedAt`. The weekly feed's query metadata in the adapter records `days: 7, minMagnitude: 2.5`; it is global, not location-bboxed. |
| Stale-data behavior | Same freshness rules as regional USGS: `≤6 min` fresh, `≤20 min` aging, `>20 min` stale based on `fetchedAt`; fallback snapshot warnings; explicit M2.5+ coverage caveat and USGS-reported, not official Bangladesh warning. |

**Provider-side cadence:** USGS GeoJSON summary feeds are documented **“Updated every minute”**; the observed response’s `cache-control: public, max-age=60` matches USGS’s 1-minute cache policy for 7-day-and-less GeoJSON feeds. The app’s 6-minute polling is slower than the provider’s minute-level feed updates.

**Classification:** **Periodically refreshed reported-event feed.** Request cadence 6 min on `/earthquakes`; USGS publication minute-level; events can be up to 7 days old by definition.

### 3.5 BMD CAP through `/api/bmd-cap`

**Client path:** `fetchBmdCapClient()` in `src/lib/providers/bmdCap.ts:49-87` calls same-origin `/api/bmd-cap` with `Accept: application/json` and a 12 s timeout, validates the response with Zod, and throws typed errors on failure.

**Server path:** `api/bmd-cap.ts` → `server/bmdCapHttp.ts` → `server/bmdCapCore.ts:419-480`. The serverless function fetches:

1. `https://cap.bmd.gov.bd/api/cap/rss.xml` (RSS, latest items);
2. up to the first **5** RSS items’ CAP XML links in parallel (`CAP_LIMITS.maxItems = 5`, `Promise.allSettled`), with allow-listed `https://cap.bmd.gov.bd/api/cap/*.xml` URLs;
3. normalizes bilingual `info` blocks, CAP fields, references, polygons (budgets: 700 polygons per alert, 60,000 coordinates total), and returns `fetchedAt`, `sourceUpdatedAt` (RSS `lastBuildDate`), `feedItemCount`, `alerts`, and `warnings`.

| Field | Required result |
|---|---|
| Initial fetch | **On every app mount**, because `AppShell` mounts `useCapData()` globally; one request is deduplicated across all CAP consumers. Production overview first load made one `/api/bmd-cap` request at 13:34:30.798 UTC; the response came back around 13:34:33 UTC with `x-vercel-cache: MISS`, `age: 0`, and JSON `fetchedAt` at the function execution time. |
| Automatic polling | **Every 3 minutes** (`refetchInterval: 3 * 60_000`) on every route while the app is open and visible/focused. Completed active observation: initial request ~13:34:30.8 UTC; automatic requests at **13:37:33.536 UTC** and **13:40:33.715 UTC**. Gaps: **182.74 s** (first gap spans the timed phase start, so not a pure full-cycle measurement) and **180.18 s** between the two observed automatic requests. |
| staleTime | **2 minutes** (`2 * 60_000`). |
| Browser cache | Default `fetch` cache mode; no explicit `cache` option. Service worker explicitly routes `/api/` to `NetworkOnly`; no Cache Storage entry for `/api/` was found. Browser does not reuse a service-worker-cached CAP body. |
| Server cache | Source response header: `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` on 200; `no-store` on 405/502/500. **Production observed response header was `cache-control: public`**, with `x-vercel-cache: HIT`, `age: 180` at 13:37:33 and `x-vercel-cache: STALE`, `age: 360` at 13:40:33. Both responses carried the same JSON `fetchedAt` (`2027-01-01T13:34:30.827Z`) and `sourceUpdatedAt` (`2026-12-10T08:00:00.000Z`). Thus the edge/CDN reused the same origin function result for at least those two client polls; the client request did not cause a new BMD fetch on the second poll. Vercel’s runtime rewrote/normalized the source cache header; `s-maxage=300` was not visible to the browser. This is consistent with edge caching for roughly 5 minutes, but production did not expose a simple `s-maxage` header, so the exact TTL should not be overstated beyond the observed `HIT`/`STALE` and age values. |
| Window focus | **Yes, conditionally.** `refetchOnWindowFocus: true`; CAP becomes stale after 2 min, so returning after a longer absence is expected to refetch. Browser automation’s focus limitation is noted in §6; source behavior is explicit. |
| Network reconnect | **Yes, conditionally.** `refetchOnReconnect: true`; refetching when stale (>2 min). |
| Manual refresh | **Yes.** Global active-query refresh and CAP notice `আবার চেক করুন` (disabled while fetching); CAP fetch failure/error states expose retry. Manual refresh still goes through `NetworkOnly` + Vercel edge cache, so it can return the same cached origin payload. |
| Data timestamp | Two different times are displayed: **“সর্বশেষ সফল সংগ্রহ”** = `response.fetchedAt` (when the serverless function produced the normalized response); **“ফিডের শেষ হালনাগাদ”** = `response.sourceUpdatedAt` (RSS `lastBuildDate`). On 2027-01-01, `fetchedAt` was 1 Jan 2027 while `lastBuildDate` was **10 Dec 2026 14:00 Dhaka**, and the latest five items included an expired 12 Dec bulletin. Per-alert cards show CAP `sentAt`/`effectiveAt`/`expiresAt`/RSS publish times as applicable. |
| Stale-data behavior | CAP uses a separate `classifyCapFeed()` state machine (`src/features/alerts/capState.ts:25-36`), based primarily on **`fetchedAt` age**, not RSS `lastBuildDate`: `≤6 min` live, `>6 and ≤20 min` aging, `>20 min` stale; offline/error/unavailable/empty are explicit. If aging/stale/offline/error, temporally active alerts become **যাচাইকৃত নয়** (unverified), are not counted as confirmed active, and **no CAP polygons are drawn**. UI shows stale/error notices, last successful collection time, and last feed build time. An old `lastBuildDate` by itself does not make a freshly fetched feed stale (event-driven feed), but it is displayed to the user. Empty latest-five is scoped wording, never a nationwide all-clear. |

**Provider-side update cadence and freshness limitation:**

- BMD’s RSS is an **event-driven latest-alerts feed**, limited to the latest five items. The app source registry describes it as “ঘটনাভিত্তিক; RSS সর্বশেষ ৫টি আইটেম দেখায়” (event-driven; RSS shows latest 5 items).
- No official guaranteed publication/polling interval was found in BMD CAP documentation or RSS metadata. The RSS at audit time carried a `lastBuildDate` of 10 Dec 2026 while the app fetched on 1 Jan 2027; this proves the feed content can remain unchanged for weeks when no new bulletin is published, but does not establish a guaranteed BMD schedule. The server’s successful fetch timestamp is **not** the alert issuance time.
- The CAP freshness threshold (`fetchedAt` ≤6 min) measures how recently the app/server retrieved the feed, not how recently BMD issued an alert. The UI separately displays `lastBuildDate` and bulletin dates, which is the correct distinction, but “লাইভ — ফিড হালনাগাদ” can still be misleading if read as “new warning issued recently.”
- The app is not a real-time official warning channel: it is a periodic proxy retrieval with latest-five scope, event-driven provider updates, a 3-minute app poll, a 2-minute query stale threshold, and an edge cache that can serve the same origin result across adjacent polls.

**Classification:** **Periodically refreshed, event-driven official-alert feed with cached proxy responses.** App request cadence 3 min; BMD publication event-driven/not guaranteed; displayed alerts are latest five with explicit source/feed times.

---

---

## 4. Production browser observations

### 4.1 Session setup

- Browser automation: isolated ego-browser task space on Windows, normal browser profile/cache and active service worker.
- Page: `https://bangladesh-watcher.vercel.app/` (overview route) for the timed capture.
- Network observation: Chrome DevTools Protocol `Network.requestWillBeSent` and `Network.responseReceived`; wall-clock request times converted to UTC; response headers/cache flags retained.
- Location: default Dhaka district (request coordinates `23.7862, 90.3565` in the initial weather/air requests).
- Service worker: `/service-worker.js`, controller active, one Workbox precache; no `/api/` cache entries.
- No throttling, no synthetic provider mocking, no cache clearing, no stress traffic.

### 4.2 Initial overview load — observed requests

Initial production load on 2027-01-01:

| Provider | Endpoint | First request time (UTC) | Result |
|---|---|---:|---|
| BMD CAP | `https://bangladesh-watcher.vercel.app/api/bmd-cap` | 13:34:30.799 | 200; first observed edge response at 13:34:33 with `x-vercel-cache: MISS`, `age: 0` |
| Open-Meteo weather | `https://api.open-meteo.com/v1/forecast?...` | 13:34:30.799 | 200; no response `Cache-Control`; `fromDiskCache: false` |
| Open-Meteo/CAMS air | `https://air-quality-api.open-meteo.com/v1/air-quality?...domains=cams_global` | 13:34:30.800 | 200; no response `Cache-Control`; `fromDiskCache: false` |
| USGS regional FDSN | `https://earthquake.usgs.gov/fdsnws/event/1/query?...minmagnitude=2.5...limit=100` | 13:34:30.800 | 200; `cache-control: public, max-age=60`; `fromDiskCache: false` |

Request count on initial overview: **one per endpoint** (four provider requests total), confirming React StrictMode/global CAP consumers did not create duplicate network requests.

### 4.3 Completed five-minute active observation

Capture interval: from the first automatic-poll window after initial load through approximately **13:34:33–13:41 UTC**. The timed script began at about 13:35:33 UTC; initial requests were captured immediately before it. The window was more than five minutes long and captured all repeats that were due under the 3-minute and 6-minute intervals.

| Provider endpoint | Requests observed in timed phase | Request timestamps (UTC) | Measured gap | Cache observation |
|---|---:|---|---:|---|
| `/api/bmd-cap` | **2** automatic repeats (plus 1 initial before phase) | 13:37:33.536; 13:40:33.715 | **180.18 s** (3 min 0.18 s) between repeats; initial-to-first ≈182.74 s including phase boundary | First repeat: `x-vercel-cache: HIT`, `age: 180`; second: `x-vercel-cache: STALE`, `age: 360`. Both response JSON bodies had `fetchedAt: 2027-01-01T13:34:30.827Z`, `sourceUpdatedAt: 2026-12-10T08:00:00.000Z`; response header `cache-control: public`. `fromDiskCache: false`, `fromServiceWorker` not used in this uncaptured-worker CDP window. |
| USGS FDSN regional | **1** automatic repeat (plus 1 initial) | 13:40:31.716 | **359.92 s** (5 min 59.92 s) from 13:34:30.800 initial | 200; `cache-control: public, max-age=60`; `fromDiskCache: false` in this timed response. |
| Open-Meteo weather | **0** repeats in window | initial 13:34:30.799 only | Next due ≈10 min after initial; outside 5-min window | Initial response 200, no `Cache-Control`, no disk/service-worker cache. |
| Open-Meteo air | **0** repeats in window | initial 13:34:30.800 only | Next due ≈20 min after initial; outside 5-min window | Initial response 200, no `Cache-Control`, no disk/service-worker cache. |

**Important interpretation:** the observed gaps are not rounded into a claim of “exactly 180.000 seconds”; they are the measured browser event times. TanStack schedules from observer setup/interval, so normal timer jitter is expected. The source and deployed bundle specify exact millisecond intervals (180,000 / 360,000 / 600,000 / 1,200,000 ms).

### 4.4 Additional initial `/earthquakes` observation

On the same production browser session, navigating to `/earthquakes` on 2027-01-01 produced:

| Endpoint | Request time (UTC) | Result/cache |
|---|---:|---|
| `/api/bmd-cap` | 14:01:13.799 | 200; `x-vercel-cache: HIT`, `age: 203`, `cache-control: public`, response marked `fromServiceWorker: true` (worker `NetworkOnly` pass-through; no Cache Storage entry) |
| USGS FDSN regional | 14:01:13.923 | 200; `cache-control: public, max-age=60`; `fromDiskCache: false` |
| USGS weekly `2.5_week.geojson` | 14:01:13.923 | 200; `cache-control: public, max-age=60`; `age: 25`; `fromDiskCache: false` |

This confirms the weekly feed is requested on `/earthquakes` initial load even when the default UI tab is regional, and CAP remains a global app-shell poll.

### 4.5 Controlled manual refresh observation

One manual click of the top-bar refresh button was performed after the timed runs. Network responses:

- Open-Meteo weather: fresh request, 200, response `current.time: 2027-01-01T20:15` Dhaka, `current.interval: 900`, `fromDiskCache: false`.
- Open-Meteo/CAMS air: fresh request, 200, `current.time: 2027-01-01T20:00` Dhaka, `current.interval: 3600`, `fromDiskCache: false`.
- USGS FDSN regional: request returned **`fromDiskCache: true`**, response `cache-control: public, max-age=60`, `metadata.generated: 1798813195000`; no service-worker cache.
- `/api/bmd-cap`: returned through the service worker (`fromServiceWorker: true`), response `x-vercel-cache: HIT`, `age: 191`, `cache-control: public`, with the same `fetchedAt: 2027-01-01T14:16:55.748Z` and `sourceUpdatedAt: 2026-12-10T08:00:00.000Z` as the prior origin payload.
- UI after the refresh showed fresh pills for weather/air/USGS and displayed source times `20:15`, `20:00`, `20:19` Dhaka with collection time `20:20` Dhaka. The CAP notice remained in its current state with no confirmed active count; its `lastBuildDate` remained 10 Dec 2026.

The manual refresh therefore causes active queries to issue fetch attempts, but **does not bypass browser or edge caching** automatically.

### 4.6 Inactive-tab and return behavior

Two inactive-tab attempts were made using a second page while the production page remained open:

1. **120-second attempt:** second page active for 120 s; the production page reported `document.visibilityState: "visible"` and `document.hasFocus(): false`; **0 provider requests** during that interval. Calling `Page.bringToFront` on the production page caused CAP and regional USGS requests at **13:57:47.935/13:57:47.936 UTC** (the timers had become due), while the page still reported `focused: false` but visible.
2. **210-second attempt:** production page inactive with `visibilityState: "visible"`, `hasFocus: false` for 210 s; only requests due under the configured intervals occurred: air at 13:49:52.490 UTC, regional USGS at 13:52:33.824 UTC, CAP at 13:52:34.039 UTC. The second page was then closed and the production page brought forward; no additional provider requests were captured during the subsequent 15 s, consistent with timers having already fired while the page was still technically visible to the browser harness.
3. An earlier 210-second attempt produced **0 requests** in its first background segment when the capture began at a different phase; this is not treated as a hidden-tab proof.

**Conclusion from runtime evidence:** the browser automation could not force a reliable `document.hidden` transition; it exposed an inactive page that remained `visibilityState: "visible"`. The production observation therefore **does not independently prove pause behavior for a truly hidden tab**. Source and installed TanStack Query code do prove the mechanism: `refetchIntervalInBackground` is not enabled (default false), and `focusManager.isFocused()` is false when `document.visibilityState === "hidden"`, so interval callbacks are skipped while hidden. A normal hidden tab should stop polling until it becomes visible again; this remains a source-level conclusion, not a fully reproduced runtime observation.

**Return/focus:** Source sets `refetchOnWindowFocus: true`, but TanStack only refetches if the query is stale. In the 120-second attempt, the due requests occurred at the attempted bring-to-front because the timers were due while the page remained visible; that is not a clean proof of focus-triggered behavior. In a real hidden tab, returning after the stale window (weather >8 min, air >15 min, USGS >4 min, CAP >2 min) should trigger a stale query refetch. No completed browser attempt was able to produce a clean focus transition, so this conditional behavior is documented as source-verified and browser-limitation-flagged.

### 4.7 Cache reuse and service-worker observations

- Workbox Cache Storage contained only the precache for the app shell and assets. Filtering all cached request URLs for `/api/`, `/service-worker.js`, and `/sw.js` returned **no matches** (the active worker script itself was not in the inspected cache URL list).
- The production service worker was active at `/service-worker.js`; `/sw.js` returned HTML due to the SPA rewrite. The service worker source has `NetworkOnly` for `/api/` and a navigation denylist for `/api/`; this matches the absence of `/api/` cache entries.
- Open-Meteo weather/air responses had no response-level cache headers; the app did not set `cache`, and CDP did not mark them as disk-cached.
- USGS `max-age=60` produced a real browser disk-cache reuse on the manual refresh (`fromDiskCache: true`).
- CAP’s reuse was at Vercel’s edge, not in the browser or service worker: the `x-vercel-cache` and `age` headers plus identical JSON `fetchedAt` across 3-minute-spaced polls establish this.

---

---

## 5. UI freshness indicators and timestamp semantics

### 5.1 What the interface displays

- **Last fetched/collection time:** yes. `SourceFooter` in `src/components/ui.tsx:103-126` displays **“সংগ্রহ:”** from `meta.fetchedAt`; CAP shows **“সর্বশেষ সফল সংগ্রহ”** from `response.fetchedAt`; fallback notes show the last collection time; the Sources page has separate **“সংগ্রহের সময়”** column.
- **Source observation/update time:** yes. `SourceFooter` displays **“সূত্রের সময়:”** from `meta.sourceUpdatedAt`; `/weather` shows `current.time`; `/air-quality` labels **“মডেল সময়”**; USGS footer shows `metadata.generated`; CAP shows **“ফিডের শেষ হালনাগাদ”** from RSS `lastBuildDate`. Event cards also show event origin time (`event.time`) or CAP bulletin times.
- **Updated/stale status:** yes. `FreshnessPill` uses `getFreshness()` based on `fetchedAt` and online status. Thresholds: weather fresh ≤20 min / aging ≤60 min; air fresh ≤30 min / aging ≤120 min; USGS fresh ≤6 min / aging ≤20 min; CAP fresh/live ≤6 min / aging ≤20 min. Offline forces stale. Cards use `card-stale` styling; fallback snapshots show a warning.
- **Offline/unavailable status:** yes. `useOnlineStatus()` drives an **অনলাইন / অফলাইন** pill, an offline notice in `AppShell`, and `OfflineNotice` text: saved latest data may be old. Provider errors render `StatePanel` with unavailable copy and retry/official-source links; CAP has distinct error/unavailable/empty states.
- **Manual refresh feedback:** yes, but brief. Top-bar button spins while `useIsFetching() > 0` and disables; a live-region announcement appears after completion. CAP notice shows spinner and disables its retry button while fetching. There is no persistent manual-refresh completion timestamp.

### 5.2 Whether timestamps are measurement time or fetch time

They are **explicitly separated**, with an important caveat:

- `fetchedAt` is browser/server collection time; it is used for freshness labels and collection display.
- `sourceUpdatedAt` is provider-supplied model/feed time: weather/air `current.time`, USGS `metadata.generated`, CAP RSS `lastBuildDate`.
- Individual event time is event origin time, separate from feed generation time.
- The UI is honest that weather/air are **model-based forecast** values, not station readings, and that CAMS is a coarse modeled grid.
- **Caveat:** freshness pills and CAP state use **fetch age**, not source observation age. A model value whose `current.time` is hours old can still show “হালনাগাদ” if the browser just fetched it. The UI mitigates this by displaying the source time, model badge, and notes, but the pill should not be interpreted as “new measurement just observed.” For CAP, “ফিড হালনাগাদ” means the latest-five RSS was retrieved recently; `lastBuildDate` and bulletin dates show that the alert content itself may be old.

### 5.3 Offline/fallback and error states

- `useSnapshotQuery` returns a validated `localStorage` snapshot on offline or fetch failure and sets `fromFallback: true`. Cards show the fallback note and source timestamp; stale styling and pills apply. `CapFeedNotice` for CAP shows stale/error/unverified wording and disables polygon drawing; CAP never claims a confirmed active count when feed is not fresh.
- If no snapshot exists and the request fails/offline, UI shows unavailable/retry states rather than fabricated data.
- Offline app shell can load from the precache, while provider APIs and CAP are network-only (CAP same-origin NetworkOnly; external providers cross-origin not cached by the worker).

---

## 6. Provider update frequency, evidence, and data freshness limits

### 6.1 Summary matrix

| Provider | Our request cadence (mounted + visible) | Provider publication / update cadence | Typical age when displayed | Classification |
|---|---:|---|---|---|
| Open-Meteo weather | **10 min** | Model-dependent; global models commonly ~6 h, regional 1–3 h; default endpoint selects suitable model. Observed `current.interval` 15 min is a model-valid step, not observation cadence. | Usually current model-valid time at fetch; can be up to model step/run delay (minutes to hours) and grid lag; not a live station reading. | **Periodically refreshed, model-derived forecast** |
| Open-Meteo/CAMS air | **20 min** | CAMS Global ~**12 h** (twice daily, 00/12 UTC), 3-hourly forecast steps, ~45 km grid. Observed `current.interval` 3600 s is a current-field step. | Often the same CAMS run for many polls; model time can be hours old; not local monitoring. | **Periodically refreshed, modeled / delayed** |
| USGS FDSN regional | **6 min** | Custom 90-day FDSN query; observed `max-age=60`; USGS summary feeds documented “Updated every minute” and 1-min cache for ≤7-day GeoJSON. Event reports are event-driven and can be revised. | New events arrive on USGS detection/reporting timeline; event times can be days old; `metadata.generated` is feed generation time. | **Periodically refreshed reported-event feed** |
| USGS weekly M2.5+ | **6 min on `/earthquakes` only** | USGS GeoJSON summary feed documented “Updated every minute”; observed `max-age=60`; events span past 7 days. | Up to 7 days by feed definition; feed metadata may be minute-level while events are old. | **Periodically refreshed reported-event feed** |
| BMD CAP via `/api/bmd-cap` | **3 min** globally while app open | Event-driven latest-five RSS/CAP feed; **no guaranteed schedule** found; `lastBuildDate` can remain unchanged for days/weeks (10 Dec 2026 observed on 1 Jan 2027). | Alert issuance/expiry can be old; `fetchedAt` is server collection time, `lastBuildDate` is feed build time. Edge cache can repeat same origin payload across 3-min polls. | **Periodically refreshed, event-driven official feed with cached proxy** |

### 6.2 Provider-side evidence

- **Open-Meteo Weather Forecast:** official docs at https://open-meteo.com/en/docs describe `/v1/forecast` selecting suitable weather models automatically and returning `current`/`hourly`/`daily`; the model-updates page https://open-meteo.com/en/docs/model-updates describes `update_interval_seconds` per model. Official summaries state global models update about every 6 h and high-resolution regional models every 1–3 h. The app does not pin a model in its request, so a single universal provider update interval cannot be asserted for Dhaka; the observed response exposed `current.interval: 900` s.
- **Open-Meteo Air Quality:** official docs https://open-meteo.com/en/docs/air-quality-api list CAMS Global at 0.4° (~45 km), 3-hourly, 5-day forecast, updated every 12 h. ECMWF/CAMS official documentation (https://www.ecmwf.int/en/forecasts/datasets/cams-global-atmospheric-composition-forecasts) states global atmospheric composition forecasts are produced twice daily, with 00 and 12 UTC runs and 3-hourly output. This is much slower than the app’s 20-minute polling.
- **USGS:** official GeoJSON summary page https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php and USGS feed/FAQ material state GeoJSON summary feeds are “Updated every minute” and GeoJSON 7-day-and-less feeds are cached for 1 minute (longer periods have different cache behavior). The app’s FDSN query is a custom 90-day query; its observed response header is `cache-control: public, max-age=60`, but the app does not use the prebuilt weekly summary for the regional query. Earthquake occurrence and report revision are event-driven, not a periodic “measurement” every 6 minutes.
- **BMD CAP:** official feed at https://cap.bmd.gov.bd/api/cap/rss.xml and portal https://cap.bmd.gov.bd/bmd-cap-alerts/; no guaranteed polling/publication schedule was found in the RSS metadata or official documentation. The source registry explicitly says event-driven/latest five. The feed’s old `lastBuildDate` proves content persistence, not an app error.

### 6.3 Data freshness limitations the owner should state plainly

1. **Request cadence ≠ new data.** The app’s 10/20/6/3-minute polling is how often the browser attempts retrieval, not how often weather/air models update, earthquakes occur, or BMD issues warnings.
2. **Weather “current” is model output.** It is not a local station observation; model selection is default and model initialization/distribution delay plus grid resolution can make it older than the displayed fetch time.
3. **Air quality is a coarse CAMS model.** About 45 km grid, twice-daily global runs, 3-hourly steps; it is not a local monitor and should not be described as real-time AQI.
4. **USGS is reported events with thresholds and revision.** M2.5+, bbox, limit 100, 500 km UI filter, and 90-day window limit coverage; absence is not an all-clear. USGS is not a Bangladesh official warning source.
5. **CAP is latest-five and event-driven.** It cannot see alerts outside the latest five; old bulletins can remain while fetched recently. A fresh `fetchedAt` only proves recent retrieval. Production edge caching can serve identical origin payloads across multiple app polls, and the active worker path `/service-worker.js` is not covered by the `/sw.js` no-cache rule.
6. **Snapshots can be arbitrarily old.** `localStorage` snapshots have no TTL and are used on provider failure/offline; freshness uses original `fetchedAt`, and UI labels them, but a user who ignores labels could mistake old data for current.
7. **Hidden-tab behavior is source-verified but not fully runtime-reproduced here.** TanStack defaults pause interval polling while `document.visibilityState === "hidden"`; the automation harness only produced visible-but-inactive pages. Do not claim from this report that a hidden-tab pause was experimentally observed in production.

---

## 7. Overall conclusion and owner-facing answer

**How often does Bangladesh Watcher actually fetch fresh data?**

While the relevant page is open and the tab is visible/focused, the configured browser request intervals are:

- **Open-Meteo weather: every 10 minutes** (stale after 8 min; 15-min observed current step; provider models slower).
- **Open-Meteo/CAMS air: every 20 minutes** (stale after 15 min; provider CAMS global about 12-hourly with 3-hourly steps).
- **USGS regional FDSN: every 6 minutes** (stale after 4 min; USGS summary feeds minute-level, response cached 60 s).
- **USGS weekly feed: every 6 minutes only while `/earthquakes` is mounted** (stale after 4 min).
- **BMD CAP `/api/bmd-cap`: every 3 minutes globally while the app is open** (stale after 2 min; event-driven BMD source, latest five; Vercel edge cache observed serving the same origin payload on consecutive 3-minute polls).

**How current is the data?**

- Weather and air quality are **model-derived and not real-time station observations**. Weather is often model-valid to a recent step/run but may lag; CAMS air can be based on a twice-daily run and hours-old forecast data. The UI shows source/model time separately from fetch time and labels these as modeled/forecast.
- USGS is **reported event data** with a 6-minute app poll, minute-level provider summary publication/cache, but event times can be old and reports can be revised; it is not a Bangladesh official alert source.
- BMD CAP is **official but event-driven**, limited to the latest five RSS items. App polling every 3 minutes does not guarantee a new official warning every 3 minutes, and the production edge cache can repeat the same origin response. The 10 Dec 2026 feed `lastBuildDate` observed on 1 Jan 2027 is a concrete example that recent retrieval does not mean a recent warning was issued.

**Final classification:** **Periodically refreshed / near-real-time monitoring dashboard, with model-derived weather and air, reported earthquake feeds, and event-driven cached official alerts.** It is **not** second-by-second real-time data, not a local weather/AQI monitoring station, and not a real-time push warning system.

**Evidence limitations:** The completed active browser window was five minutes; it directly observed CAP and regional USGS repeats. Weather/air longer intervals and the weekly feed repeat cadence are verified in source and the deployed production bundle, but not by a completed second request in the interrupted 21-minute run. The browser harness could not reliably create a hidden tab; the no-background-polling mechanism is verified from installed TanStack Query focus-manager source. The production deployment is newer than the local `dist/` artifact; the deployed bundle was checked separately and its timing constants match source.

---

## 8. Evidence index

| Evidence | Location / source |
|---|---|
| TanStack Query defaults and intervals | `src/main.tsx:18-28`; `src/hooks/useMonitoringData.ts:36-80`, `127-237` |
| Weather request/normalization | `src/lib/providers/weather.ts:77-90`, `145-173` |
| Air request/normalization | `src/lib/providers/airQuality.ts:54-65`, `102-132` |
| USGS FDSN/weekly URLs and timestamps | `src/lib/providers/earthquakes.ts:14-15`, `128-192` |
| CAP client/server | `src/lib/providers/bmdCap.ts:49-87`; `server/bmdCapCore.ts:419-480`; `server/bmdCapHttp.ts:32-69`; `api/bmd-cap.ts` |
| Freshness thresholds | `src/lib/freshness.ts:11-33`; `src/features/alerts/capState.ts:24-36` |
| Snapshot storage | `src/lib/storage.ts:35-39`, `147-171` |
| Service worker rules | `src/pwa/service-worker.ts:9-20`; `vite.config.ts:40-50` |
| Static/Vercel headers | `vercel.json:10-35`; production header observations in §2.3/§4 |
| UI timestamps/states | `src/components/ui.tsx:103-126`; `src/components/cards.tsx` freshness/fallback sections; `src/components/CapFeedNotice.tsx`; `src/pages/SourcesPage.tsx` |
| Manual refresh | `src/components/AppShell.tsx:183-186`, `280-291` |
| Browser runtime evidence | Completed 5-min active capture (§4.3), inactive attempts (§4.6), initial `/earthquakes` (§4.4), manual refresh (§4.5), production headers/bundle (§2) |
| Provider official documentation | Open-Meteo docs/model-updates/air-quality API; ECMWF CAMS global forecast docs; USGS GeoJSON summary/FAQ; BMD CAP RSS/portal (links in §6.2) |

No application code, config, dependencies, Git history, or deployment was changed. Only this report was created.

