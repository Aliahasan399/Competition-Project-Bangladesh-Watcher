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
        F->>F: Parse both info blocks (bn/en), msgType/references, URLs, caps
        F-->>CDN: 200 CapResponse JSON + s-maxage=300, SWR=600
        CDN-->>B: 200 JSON
    end
    Note over F,C: On RSS failure → 502 error envelope. On single CAP failure → item kept as partial with warning.
```

- Browser calls only the same-origin `/api/bmd-cap`. It never attempts a direct cross-origin call to `cap.bmd.gov.bd`.
- The proxy is stateless. Cache is the CDN's HTTP cache, not an in-memory function cache.
- The proxy parses every `<info>` block. Observed BMD items carry two identical-geometry blocks (`en-us`, `bn-bd`); the client picks `primaryInfo` preferring `bn-bd` and keeps the English block for optional expansion. Never concatenate areas/polygons from both language blocks.
- The proxy returns raw CAP semantics (status, msgType, scope, references, info[], timestamps) and never returns a frozen “active” flag. A pure `resolveCapAlerts(alerts, now, feedState)` runs at render time (and when the clock crosses an effective/expiry boundary) to produce `active_confirmed`, `active_unverified`, `upcoming`, `expired`, `superseded`, `cancelled`, `non_public`, `timing_unknown` buckets. Normative rules: [data-source-audit.md](../research/data-source-audit.md) section 2.5.
- Service worker bypasses `/api/bmd-cap` completely (`NetworkOnly`); no alert response is stored by the PWA cache.
- Browser React Query key `['bmd-cap']`; `sourceUpdatedAt = feed lastBuildDate`; freshness uses `fetchedAt` (see section 4). `lastBuildDate` being old is normal event-driven behaviour, not staleness.
- **Active confirmation:** an item counts as active and draws polygons only when `feedState = live` (fetch succeeded, freshness fresh ≤ 6 min, online), `status = Actual`, `scope = Public`, `msgType` is `Alert` or `Update`, it is not superseded/cancelled by a later message in the feed, is not a conflicting duplicate, `effectiveAt` is valid and `<= now`, and `expiresAt` is valid and `> now`. For `Update`, it must have at least one reference and **every** reference must resolve to a unique non-ambiguous alert inside the current feed; a reference-incomplete Update (zero or any unresolved/out-of-feed/ambiguous reference) is never confirmed. If the feed is aging/stale/offline/error, temporally active items are `active_unverified`; reference-incomplete Updates on a live feed are also `active_unverified`. In both cases: warning shown, no confirmed count, no map polygons. Missing/invalid timing is never active. References to out-of-feed identifiers are recorded in `unresolvedReferences` and change no item state.
- **Latest-five scope:** zero active items among the five feed entries is never proof that no warnings exist nationwide. The state is `no_active_in_feed`: “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি” + scope caveat + link to the full BMD CAP page. Fetch error + no snapshot = `unavailable`; empty parsed feed = `empty_feed` anomaly, not “0 active”.

### 3.5 FFWC source page

- No runtime request. Static `SourceDescriptor` explains the provider, why structured data is unavailable, and links to `ffwc.gov.bd/app`, the legacy portal and public bulletin PDF.
- The Flood & River page may display recent BMD CAP rain bulletins from the CAP query as “related official weather bulletins”, clearly separated from river data.
- **GloFAS / Open-Meteo Flood API is not fetched anywhere.** Audit 02 found wrong/tiny-cell selection at 6 of 8 COD-AB representative points, orders-of-magnitude local variation and modeled discharge only (m³/s, not water level or danger threshold). No flood-discharge adapter or chart exists in the MVP.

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
| BMD CAP (via proxy) | 5 min | 5 min | 6 min | 20 min | 2 h | RSS `lastBuildDate` + each CAP `sent/effective/expires`; active count/polygons require `fresh` feed |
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
| BMD CAP `active_confirmed` (fresh feed) | `official_alert` | `official`, `weather` | CAP `severity` (Minor/Moderate/Severe/Extreme/Unknown) | `active` | Yes — official authority |
| BMD CAP `active_unverified` (aging/stale/offline/error feed) | `official_alert` (unverified) | `official`, `weather` | CAP `severity` kept | `active` but flagged unverified | No — warning shown, no polygons, not counted confirmed |
| BMD CAP `upcoming` | `official_alert` | `official`, `weather` | CAP `severity` | `upcoming` (valid future effectiveAt/expiresAt) | No — starts later |
| BMD CAP expired (within 30 days) | `official_bulletin` | `official`, `weather` | CAP `severity` (kept) | `expired` | No — shown as recent bulletin |
| USGS regional event (within 500 km, last 30 days) | `reported_event` | `earthquake` | `null` (USGS `alert` PAGER level kept separately as `usgsAlertLevel`) | `reported` | No — reported event |
| Modeled US AQI ≥ 151 now or in next 24 h | `monitoring_signal` | `air_quality` | `null` | `active` (valid for 24 h window) | No — explicitly labeled model signal |
| No flood/river items | — | `flood` filter | — | — | Filter shows honest empty state with FFWC link |

- `superseded`, `cancelled`, `non_public`, `ack/error`, and `timing_unknown` items never count as active and never draw polygons; cancelled/superseded items may appear only as neutral replaced/cancelled bulletins, and timing-unknown items only as data-quality notes. Expired CAP items are never drawn on the map. They appear in the timeline only if the selected date range includes them, with a neutral “মেয়াদোত্তীর্ণ বুলেটিন” treatment, not a red alarm.
- Deduplication key: `${providerId}:${sourceId}` (CAP identifier UUID, USGS event id, synthetic air signal id `open-meteo-air:air-signal:<locationId>:<windowStart>`).
- Date filters: `24h`, `7d`, `30d`, `all` applied to `issuedAt` (CAP `sent`, USGS `time`, AQ window start). CAP expired bulletins older than 30 days are dropped from the feed before mapping.
- Category filters are union-friendly: an official rain warning appears under both “All” and “Official” and “Weather”; it does not appear under “Flood”.
- If `selectedLocation` is outside Bangladesh (not possible through the picker), timeline quake radius still applies unchanged.
- **No-all-clear rule:** when CAP is healthy but has no confirmed active items, the timeline/official filter shows the scoped latest-five caveat and a link to the BMD CAP page; it never says warnings do not exist nationwide. The flood filter shows an FFWC source-panel empty state, not a generic “no results”.

### Situation summary

The Dashboard “আজকের সারসংক্ষেপ” sentence is composed from available result states, never hardcoded:

1. Weather: “{location} এখন {temp}°সে, {condition}” or “আবহাওয়ার তথ্য এখন পাওয়া যাচ্ছে না”.
2. Air: “মডেল অনুযায়ী বাতাসের মান {band} (US AQI {value})” or unavailable.
3. Official alerts: if confirmed active items > 0: “{n}টি সক্রিয় BMD সতর্কতা (CAP ফিডের সর্বশেষ ৫টির মধ্যে)”; if healthy with none: “BMD CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই — পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয়”; if aging/stale/offline: “CAP ফিডের সর্বশেষ সফল যাচাই অনুযায়ী সক্রিয় থাকতে পারে, তবে এখন যাচাইকৃত নয়”; if unavailable: “BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না”.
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
    SRC["COD-AB GeoJSON zip + XLSX + HDX metadata"] --> DL["scripts/prepare-geography.mjs (COD-AB only)"]
    DL --> PARSE["Parse ADM1/ADM2/ADM3 canonical P-codes + parents"]
    PARSE --> SIMP["Simplify COD-AB boundaries directly (documented tolerance)"]
    PARSE --> CAP["Match capitals via adm*_srcid"]
    CAP --> PICK{"Exactly one valid capital row for unit?"}
    PICK -- "yes, point-in-polygon passes" --> USE["Use capital point"]
    PICK -- "no (Dhaka division; 8 districts; 69 missing + 5 duplicate admin-3)" --> POS["Point-on-surface inside polygon + point-in-polygon check"]
    USE --> LOCS["src/data/bd-locations.json"]
    POS --> LOCS
    SIMP --> FILES["src/data/bd-districts.geojson, bd-divisions.geojson"]
    CUR["Reviewed Bangla names + search aliases (8 divisions, 64 districts)"] --> LOCS
    FILES --> META["geography-meta.json: licence, source, build date, checksums, tolerance, modifications"]
    LOCS --> META
    META --> TEST["check:geography + geography audit assertions"]
```

- **Only OCHA COD-AB is used** (HDX `cod-ab-bgd`; CC BY-IGO). Raw archives (GeoJSON zip 25.1 MB, XLSX 137 KB) are not committed; the preparation script downloads pinned URLs, verifies checksums, generates derived files and keeps raw data out of Git. geoBoundaries is **not** mixed into the hierarchy or geometry.
- **Canonical ids** come from `bgd_admin1/2/3.geojson`: `adm1_pcode`, `adm2_pcode`, `adm3_pcode` (`BGD.001...`). Parent checks use parent P-codes. Capitals crosswalk uses `adm*_srcid` from geometry features matched to capitals `adm*_pcode`/XLSX keys (e.g. `BD10040009`), because COD-AB's capitals layer mislabels source IDs as `adm*_pcode`.
- **Representative points:** unique validated capital point if one exists and point-in-polygon passes (all 443 matched capitals pass); otherwise a guaranteed point-on-surface (Turf `pointOnFeature`) verified inside the canonical geometry. Never bbox centre or vertex mean (they fail for 2 + 16 and 1 + 12 units respectively). Store `centroidSource: 'cod-ab-capitals' | 'point-on-surface'`.
- **Checks (`check:geography` + build audit):** 8 divisions, 64 districts, 507 admin-3 (495 upazila + 12 city corporations); canonical P-codes unique; every parent resolves; attributes and representative points within Bangladesh bounds and inside their own polygon; all capital/fallback points present; district GeoJSON feature count = 64 and size within budget; attribution includes modification note. Pre-build evidence: [geography-audit-latest.json](../research/evidence/geography-audit-latest.json), produced by `python scripts/audit-geography.py`.
- Admin-3 display names for 12 city corporations are labelled correctly, not called upazilas. Admin-3 Bangla names stay English unless reviewed.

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
