# Data Flow — Bangladesh Watcher

**Companion docs:** [system-architecture.md](system-architecture.md) · [api-contracts.md](api-contracts.md)

## 1. End-to-end read path

```mermaid
flowchart TD
    A["Route loads (e.g. / or /alerts)"] --> B["Resolve location from ?loc → saved default → Dhaka"]
    B --> C["Read Preferences + TanStack Query cache"]
    C --> D1["useWeather(location)"]
    C --> D2["useAirQuality(location)"]
    C --> D3["useEarthquakes()"]
    C --> D4["useBmdCap()"]
    C --> D5["Local geography index (bundled)"]

    D1 --> E1["Adapter: Open-Meteo forecast"]
    D2 --> E2["Adapter: Open-Meteo air quality"]
    D3 --> E3["Adapter: USGS weekly + regional"]
    D4 --> E4["fetch('/api/bmd-cap')"]
    E4 --> F["Serverless proxy → BMD RSS + 5 CAP XML"]

    E1 --> G["Zod validate → normalise → ProviderResult<T>"]
    E2 --> G
    E3 --> G
    F --> H["Server validate → CapResponse JSON"]
    H --> G

    G --> I["Query cache (data, status, error, dataUpdatedAt)"]
    I --> J["Derived view models: freshness, AQI band, distances, timeline"]
    D5 --> J
    J --> K["Dashboard cards / Map layers / Alert timeline / Source status"]
    I -. "on failure or offline" .-> L["Last-good snapshot (localStorage) + stale banner"]
    L --> J
```

Each provider is an independent branch. A failure in one branch never blocks the others. The page composes partial results; it does not wait for all providers before showing first paint.

## 2. Location resolution flow

```mermaid
flowchart LR
    U["URL ?loc=BGD.003.001"] --> V{"Valid COD-AB id?"}
    V -- yes --> S["Selected location"]
    V -- no/missing --> P{"Saved defaultLocationId valid?"}
    P -- yes --> S
    P -- no --> D["Default: Dhaka district"]
    S --> L["Coordinate = location.centroid (WGS84)"]
    L --> W["Weather + air queries keyed by location.id"]
    S --> M["Highlight district on map; compute quake distances"]
    S --> PREF["Write lastLocationId + ?loc to URL"]
```

### Location registry

- Built offline from COD-AB: 8 divisions, 64 districts, 507 admin-3 units (495 upazilas, 12 city corporations).
- `id` is the COD-AB P-code (`BGD.xxx...`). It is the only key used in URLs, queries and storage.
- Search index: English name, reviewed Bangla name (all divisions/districts), aliases (older spellings such as Bogra/Bogura, Barisal/Barishal, Chittagong/Chattogram, Comilla/Cumilla, Jessore/Jashore), and parent names. Admin-3 units without a verified Bangla name show their English name inside the Bangla UI.
- Selecting a district sets `location.centroid`; selecting an upazila sets the upazila centroid and shows a note that weather/air values come from the nearest model grid cell.
- “Use my location” flow: user clicks → browser permission prompt → coordinates held in component memory → nearest district by haversine distance among district centroids (or point-in-polygon if available) → district selected → raw coordinates discarded. No raw coordinates reach our server or localStorage. Weather requests use the district centroid, not the raw fix.

## 3. Provider request flows

### 3.1 Open-Meteo weather

1. Inputs: `location.centroid` rounded to 4 decimal places, `timezone=Asia/Dhaka`.
2. Request `https://api.open-meteo.com/v1/forecast` with the fixed variable lists from [api-contracts.md](api-contracts.md).
3. `fetchJson` applies a 10 s timeout and classifies errors (`timeout`, `network`, `http`, `rate_limited`, `schema`).
4. Raw Zod schema validates the envelope; required pieces are `current.time`, `current_units`, `hourly.time[]`, `daily.time[]`. Individual numeric readings may be absent/null.
5. Convert every local timestamp to UTC ISO using `utc_offset_seconds` from the response. Example: request timezone +21600 s → `2026-12-25T11:15:00+06:00` → `2026-12-25T05:15:00.000Z`.
6. Normalise into `WeatherData`; `sourceUpdatedAt = current.time` (UTC). `fetchedAt = new Date().toISOString()` at response receipt.
7. Store through React Query under `['weather', location.id]`.

### 3.2 Open-Meteo air quality

1. Same coordinate input; `domains=cams_global`, `timezone=Asia/Dhaka`, `forecast_days=5`.
2. Validate; map `us_aqi`, `european_aqi`, `pm2_5`, `pm10`, `carbon_monoxide`, `nitrogen_dioxide`, `sulphur_dioxide`, `ozone`.
3. Compute current AQI band and 24-hour signal candidate in `features/air/aqi.ts`:
   - Band rule: US EPA AQI breakpoints applied to `us_aqi`.
   - Signal rule: emit a monitoring signal when current `us_aqi ≥ 151` or any hourly `us_aqi ≥ 151` within the next 24 hours. Signal severity uses the highest band in that window; label explicitly “মডেলভিত্তিক সংকেত, সরকারি সতর্কতা নয়”.
4. `sourceUpdatedAt = current.time`; `dataKind = modeled`; fixed model note: CAMS global, 0.4° (~45 km), 3-hourly, not a local monitor.
5. Query key `['air-quality', location.id]`.

### 3.3 USGS earthquakes

1. Two requests in parallel:
   - Global context: `2.5_week.geojson` (past 7 days, M2.5+).
   - Regional: FDSN query for Bangladesh bbox (20.5–26.7°N, 88–92.7°E), past 90 days, M2.5+, ordered by time, limit 100.
2. Validate GeoJSON envelope and each feature; skip features with invalid coordinates, invalid time or missing magnitude. Do not discard the whole feed for one bad feature.
3. Normalise: `time` and `updated` from Unix ms → UTC ISO; `coordinates` `[lon, lat, depth]`; keep `url`, `place`, `status`, `tsunami`, `usgsAlert`.
4. `sourceUpdatedAt = metadata.generated` (UTC ISO).
5. For a selected location, compute `distanceKm = haversine(location.centroid, event)` in the view model. Never store distance as a source fact.
6. Timeline relevance: regional events from the last 30 days within 500 km of the selected district. Global feed is shown on the Earthquakes page and may be filtered; it is not dumped into the local timeline.
7. Query keys `['earthquakes', 'global-week']` and `['earthquakes', 'regional-90d']`; both are location-independent.

### 3.4 BMD CAP through the proxy

```mermaid
sequenceDiagram
    participant B as Browser
    participant CDN as Host CDN
    participant F as /api/bmd-cap
    participant R as BMD CAP RSS
    participant C as BMD CAP XML

    B->>CDN: GET /api/bmd-cap
    alt fresh edge cache
        CDN-->>B: 200 JSON (Age header)
    else cache miss
        CDN->>F: invoke function
        F->>R: GET rss.xml (≤ 200 KB, 6 s timeout)
        R-->>F: RSS with latest 5 items
        F->>F: Parse + validate RSS fields
        par up to 5 detail requests in parallel
            F->>C: GET cap/<uuid>.xml (≤ 600 KB, 6 s)
            C-->>F: CAP 1.2 XML
        end
        F->>F: Parse fields, whitelist URLs, cap text lengths
        F-->>CDN: 200 CapResponse JSON + s-maxage=300, SWR=600
        CDN-->>B: 200 JSON
    end
    Note over F,C: On RSS failure → 502 error envelope. On single CAP failure → item kept as partial with warning.
```

- Browser calls only the same-origin `/api/bmd-cap`. It never attempts a direct cross-origin call to `cap.bmd.gov.bd`.
- The proxy is stateless. Cache is the CDN's HTTP cache, not an in-memory function cache.
- The proxy returns timestamps only; the client derives `active | upcoming | expired | unknown` at render time so cached responses cannot freeze status.
- Service worker bypasses `/api/bmd-cap` completely (`NetworkOnly`); no alert response is stored by the PWA cache.
- Browser React Query key `['bmd-cap']`; `sourceUpdatedAt = feed lastBuildDate`; freshness uses `fetchedAt` (see section 4).

### 3.5 FFWC source page

- No runtime request. Static `SourceDescriptor` explains the provider, why structured data is unavailable, and links to `ffwc.gov.bd/app`, the legacy portal and public bulletin PDF.
- The Flood & River page may display recent BMD CAP rain bulletins from the CAP query as “related official weather bulletins”, clearly separated from river data.

## 4. Freshness, caching and refresh policy

### Freshness rules

Freshness describes **our copy of the data**, not whether the weather is calm.

```ts
type Freshness = 'fresh' | 'aging' | 'stale';

function getFreshness(input: {
  fetchedAt: string;
  now: Date;
  online: boolean;
  freshForMs: number;
  agingForMs: number;
}): Freshness {
  if (!input.online) return 'stale';
  const age = input.now.getTime() - Date.parse(input.fetchedAt);
  if (age <= input.freshForMs) return 'fresh';
  if (age <= input.agingForMs) return 'aging';
  return 'stale';
}
```

| Provider | Query staleTime | Auto refetch while visible | `freshForMs` | `agingForMs` | `gcTime` | Source timestamp shown |
|---|---:|---:|---:|---:|---:|---|
| Weather | 10 min | 15 min | 20 min | 60 min | 24 h | `current.time` (model current) |
| Air quality | 15 min | 30 min | 30 min | 120 min | 24 h | `current.time` (CAMS current) |
| USGS earthquakes | 5 min | 5 min | 6 min | 20 min | 2 h | `metadata.generated` |
| BMD CAP (via proxy) | 5 min | 5 min | 6 min | 20 min | 2 h | RSS `lastBuildDate` + each CAP `sent/effective/expires` |
| Geography | ∞ | none | n/a (static, versioned) | n/a | n/a | Dataset build date in footer |

- `fetchedAt` is always our clock at the moment the HTTP response is accepted. `sourceUpdatedAt` is always the provider's timestamp. Both are shown in the provenance footer (source time primary, fetch time secondary).
- BMD CAP can have a `lastBuildDate` days old while the fetch is perfectly fresh. That is normal event-driven behaviour; never mark the CAP integration stale because the last alert was old.
- If the browser is offline or a request fails and we fall back to a snapshot, freshness is forced to `stale` regardless of age.
- Manual refresh button: refetches active queries, disabled while any refresh is in flight, throttled to one refresh per 30 seconds; always respects browser offline state.
- No polling in background tabs (`refetchIntervalInBackground: false`). Returning to the tab may refetch stale queries.
- Rate budget per active user: weather 4/h, air 2/h, quakes 12–24/h, CAP 12/h — far below Open-Meteo's 600/min, 5,000/h and 10,000/day free-tier limits. Favourites never trigger background batch calls.

## 5. Unified timeline assembly

Inputs: CAP feed, regional USGS events, air-quality snapshot, selected location, current time, active filters.

```mermaid
flowchart LR
    CAP["BMD CAP items"] --> A["Official adapter"]
    USGS["USGS regional events"] --> B["Reported-event adapter"]
    AIR["Open-Meteo/CAMS snapshot"] --> C["AQ signal rule"]
    LOC["Selected location"] --> B
    A --> M["Merge"]
    B --> M
    C --> M
    M --> D["Dedupe by provider:id"]
    D --> S["Sort by issuedAt desc"]
    S --> F["Apply category + date filters"]
    F --> UI["Timeline groups by Dhaka date"]
```

### Item rules

| Source | Item type | Category tags | Official severity | Status | Counts as warning? |
|---|---|---|---|---|---|
| BMD CAP active/upcoming | `official_alert` | `official`, `weather` | CAP `severity` (Minor/Moderate/Severe/Extreme/Unknown) | `active` if effective ≤ now < expires; `upcoming` if effective > now; `unknown` if expires missing | Yes — official authority |
| BMD CAP expired (within 30 days) | `official_bulletin` | `official`, `weather` | CAP `severity` (kept) | `expired` | No — shown as recent bulletin |
| USGS regional event (within 500 km, last 30 days) | `reported_event` | `earthquake` | `null` (USGS `alert` PAGER level kept separately as `usgsAlertLevel`) | `reported` | No — reported event |
| Modeled US AQI ≥ 151 now or in next 24 h | `monitoring_signal` | `air_quality` | `null` | `active` (valid for 24 h window) | No — explicitly labeled model signal |
| No flood/river items | — | `flood` filter | — | — | Filter shows honest empty state with FFWC link |

- Expired CAP items are never drawn on the map. They appear in the timeline only if the selected date range includes them, with a neutral “মেয়াদোত্তীর্ণ বুলেটিন” treatment, not a red alarm.
- Deduplication key: `${providerId}:${sourceId}` (CAP identifier UUID, USGS event id, synthetic air signal id `open-meteo-air:air-signal:<locationId>:<windowStart>`).
- Date filters: `24h`, `7d`, `30d`, `all` applied to `issuedAt` (CAP `sent`, USGS `time`, AQ window start). CAP expired bulletins older than 30 days are dropped from the feed before mapping.
- Category filters are union-friendly: an official rain warning appears under both “All” and “Official” and “Weather”; it does not appear under “Flood”.
- If `selectedLocation` is outside Bangladesh (not possible through the picker), timeline quake radius still applies unchanged.

### Situation summary

The Dashboard “আজকের সারসংক্ষেপ” sentence is composed from available result states, never hardcoded:

1. Weather: “{location} এখন {temp}°সে, {condition}” or “আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না”.
2. Air: “মডেল অনুযায়ী বাতাসের মান {band} (US AQI {value})” or unavailable.
3. Official alerts: “{n}টি সক্রিয় BMD সতর্কতা” / “BMD-তে সক্রিয় সতর্কতা নেই” / “BMD সতর্কতা এখন পাওয়া যাচ্ছে না”.
4. Earthquakes: “নিকটতম সাম্প্রতিক ভূমিকম্প {place}, M{mag}, {distance} কিমি দূরে” or “গত ৩০ দিনে ৫০০ কিমি মধ্যে উল্লেখযোগ্য ভূমিকম্প নেই” or unavailable.
5. Flood: never included as a live claim; a link chip says “নদীর তথ্য: FFWC-তে দেখুন”.

## 6. Offline and failure state flow

```mermaid
stateDiagram-v2
    [*] --> Loading
    Loading --> Live: query success
    Loading --> Failed: query error, no snapshot
    Loading --> LastGood: query error, snapshot exists
    Live --> Refreshing: timer/manual refresh
    Refreshing --> Live: success
    Refreshing --> Aging: failure but age ≤ agingForMs
    Refreshing --> Stale: failure and age > agingForMs
    Live --> Offline: browser offline
    Offline --> Live: online + successful refetch
    Offline --> Stale: reads last-good snapshot
    Failed --> Retry: user clicks
    Retry --> Loading
    Stale --> Refreshing: refresh or reconnect
    Aging --> Refreshing: timer/manual refresh
```

- Each query is seeded with its last-good snapshot (if any) as `initialData`, but `initialDataUpdatedAt` is set to the snapshot's original `fetchedAt` so TanStack Query knows it is old and refetches immediately when online.
- Snapshot storage shape: `{ version: 1, entries: { "<providerId>:<locationId|global>": { savedAt, fetchedAt, sourceUpdatedAt, payload } } }`, capped at 5 location keys per location-scoped provider; oldest evicted first. Size checked before write (skip snapshot if serialised payload > 150 KB).
- Offline banner: persistent, high-contrast, dismissible only when back online: “আপনি অফলাইনে আছেন — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে।”
- Per-card offline/stale treatment: freshness pill switches to “পুরোনো” and source footer adds fetch time. Cards without snapshots show `UnavailableState` with explanation and official link.
- Service worker caches only app shell and build assets; it does not cache API responses or snapshots.

## 7. Preferences and local storage

`bw.prefs.v1` shape (validated with Zod; invalid values reset individually, never crash):

```ts
interface PreferencesV1 {
  version: 1;
  theme: 'light' | 'dark' | 'system';
  defaultLocationId: string;      // validated COD-AB id; fallback Dhaka district
  lastLocationId: string | null;
  favoriteDistrictIds: string[];  // unique, valid district ids, max 12
  visibleHazards: Array<'weather' | 'flood' | 'air_quality' | 'earthquake' | 'official'>;
  reduceMotion?: boolean;         // mirrors OS preference by default; optional override
}
```

- Updates write through synchronously; storage failures (quota/private mode) are caught and the app continues in memory with a non-blocking note in Settings.
- “Clear local data” removes `bw.prefs.v1`, `bw.snapshots.v1` and Cache Storage, then reloads with defaults.
- Theme applied before first paint via a tiny inline script in `index.html` to avoid a flash of wrong theme.

## 8. Build-time geography flow

```mermaid
flowchart LR
    SRC["COD-AB GeoJSON zip + XLSX + HDX metadata"] --> DL["scripts/prepare-geography.mjs"]
    DL --> PARSE["Parse ADM1/ADM2/ADM3 + P-codes + parents"]
    PARSE --> SIMP["Simplify district geometry (documented tolerance)"]
    PARSE --> CENT["Centroids: capitals table when present, else polygon centroid"]
    SIMP --> FILES["src/data/bd-divisions.geojson, bd-districts.geojson"]
    CENT --> LOCS["src/data/bd-locations.json"]
    CUR["Reviewed Bangla names + search aliases"] --> LOCS
    FILES --> META["geography-meta.json: licence, source, build date, checksums"]
    LOCS --> META
    META --> TEST["scripts/check-geography.mjs: counts, bbox, sample ids"]
```

- The raw 25 MB archive is not committed. The preparation script downloads, verifies, generates derived files and writes checksums; generated files are committed for deterministic builds.
- `check-geography.mjs` asserts: 8 divisions; 64 districts; 507 admin-3 (495 upazila + 12 city corporation); every district has a parent division and valid centroid inside 20.4–26.8°N, 87.8–92.8°E; all P-codes unique; Dhaka/Chattogram/Rangpur/Sylhet/Barishal/Khulna/Mymensingh/Rajshahi present; district GeoJSON feature count = 64 and size under budget.
- Admin-3 display names for 12 city corporations are labelled correctly, not called upazilas.

## 9. Error classification and display

| Error class | Trigger | Retry by Query? | Card state | Detail page |
|---|---|---|---|---|
| `timeout` | No response in 10 s (adapter) / 6 s (proxy upstream) | Yes, once | Unavailable + retry | Unavailable panel + source link |
| `network` | Browser offline / DNS / connection reset | Yes, once | Offline banner + snapshot if present | Same |
| `http` 5xx | Upstream server error | Yes, once | Unavailable + official link | Same |
| `rate_limited` (429) | Provider throttling | No auto retry | Unavailable + explanation “পরে আবার চেষ্টা করুন” | Same |
| `http` 4xx other | Bad request/config | No | Unavailable | Same |
| `schema` | Payload fails validation | No | “সূত্রের তথ্য বোঝা যায়নি” + source link | Same |
| `blocked` | 403/401 | No | Unavailable (never bypass) | Same |

Raw upstream error messages are never shown to users. They are mapped to short Bangla messages; technical details are limited to a sanitised error code in development logs. Official source links always remain available.

## 10. Privacy data flow

| Data | Where it lives | Leaves the device? |
|---|---|---|
| Selected district and favourites | URL + localStorage | Only the district centroid coordinates are sent to Open-Meteo as query parameters |
| Raw device coordinates | Component memory only, after explicit action | No — nearest district computed locally, then discarded |
| Theme and hazard preferences | localStorage | No |
| Provider requests | Direct to Open-Meteo / USGS; CAP via our proxy | IP address and request metadata are visible to those providers/host as in any web request |
| CAP proxy logs | Host function logs | Aggregate status only; no cookies, no user identifiers |

No analytics, ads, fingerprinting or third-party scripts are included in the MVP.
