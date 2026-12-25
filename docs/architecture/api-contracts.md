# API & Data Contracts — Bangladesh Watcher

**Status:** Contract baseline for build week. Field names here are the contract between providers, pure models and UI. If code must diverge, update this document in the same commit.  
**Related:** [data-flow.md](data-flow.md) · [api-test-results.md](../research/api-test-results.md)

## 1. Shared domain types

```ts
// src/types/domain.ts

export type HazardCategory = 'weather' | 'flood' | 'air_quality' | 'earthquake' | 'official';
export type DataKind = 'observed' | 'forecast' | 'modeled' | 'reported' | 'derived';
export type Freshness = 'fresh' | 'aging' | 'stale';
export type ProviderId = 'open-meteo-weather' | 'open-meteo-air' | 'usgs' | 'bmd-cap' | 'ffwc';

export interface LatLng {
  latitude: number;
  longitude: number;
}

export type AdminLevel = 1 | 2 | 3;

export interface AdminLocation {
  id: string;                       // COD-AB P-code, e.g. "BGD.003.001"
  level: AdminLevel;
  type: 'division' | 'district' | 'upazila' | 'city_corporation';
  nameEn: string;
  nameBn: string | null;            // reviewed Bangla for divisions/districts; null for unsupported admin-3
  divisionId: string;
  districtId: string | null;        // null when level = 1
  parentId: string | null;
  centroid: LatLng;                 // WGS84, validated inside Bangladesh bounds
  centroidSource: 'cod-ab-capitals' | 'polygon-centroid';
  areaSqKm: number | null;
  aliases: string[];
}

export type ProviderHealth = 'ok' | 'degraded' | 'unavailable' | 'not_integrated';

export interface ProviderMeta {
  providerId: ProviderId;
  providerName: string;
  sourceUrl: string;
  fetchedAt: string;                // ISO UTC, our clock
  sourceUpdatedAt: string | null;   // ISO UTC, provider clock
  freshness: Freshness;
  dataKind: DataKind;
  official: boolean;                // true only for BMD CAP
  attribution: string;
  licenceNote: string;
  warnings: string[];               // user-safe notes, e.g. partial CAP detail
}

export interface ProviderResult<T> {
  data: T;
  meta: ProviderMeta;
}

export type ProviderErrorCode =
  | 'timeout'
  | 'network'
  | 'http'
  | 'rate_limited'
  | 'blocked'
  | 'schema'
  | 'unknown';

export class ProviderError extends Error {
  readonly code: ProviderErrorCode;
  readonly providerId: ProviderId;
  readonly status: number | null;
  readonly retryable: boolean;
  constructor(args: {
    code: ProviderErrorCode;
    providerId: ProviderId;
    message: string;
    status?: number | null;
    retryable?: boolean;
  });
}
```

### 1.1 Static provider descriptors

Used on `/sources` and in provenance footers. Kept in `src/lib/providers/registry.ts` so source copy is not scattered in components.

```ts
export interface SourceDescriptor {
  id: ProviderId | 'bmd-usf' | 'ddm-aware' | 'doe' | 'aqibd' | 'usgs' | 'open-meteo' | 'ocha-cod-ab';
  name: string;
  nameBn: string;
  category: 'weather' | 'air_quality' | 'earthquake' | 'flood' | 'official_alerts' | 'geography' | 'reference';
  integration: 'direct' | 'proxy' | 'link_out';
  homepageUrl: string;
  dataUrl: string | null;
  dataKind: DataKind | null;
  official: boolean;
  updateCadence: string;            // human-readable, Bangla + English as appropriate
  licence: string;
  attribution: string;
  whatWeShow: string;
  limitations: string;
  lastVerified: string;             // ISO date, updated when probe runs
}
```

## 2. Open-Meteo weather contract

**Endpoint:** `GET https://api.open-meteo.com/v1/forecast`  
**Request parameters (fixed):**

```text
latitude=<centroid.latitude rounded to 4 dp>
longitude=<centroid.longitude rounded to 4 dp>
current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,is_day
hourly=temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m
daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max
timezone=Asia/Dhaka
forecast_days=5
```

**Normalised types:**

```ts
export interface WeatherCurrent {
  time: string;                     // ISO UTC, converted from local time + utc_offset_seconds
  intervalSeconds: number;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  humidityPct: number | null;
  precipitationMm: number | null;
  rainMm: number | null;
  weatherCode: number | null;       // WMO code
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  isDay: boolean | null;
}

export interface HourlyWeatherPoint {
  time: string;                     // ISO UTC
  temperatureC: number | null;
  precipitationProbabilityPct: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
  windSpeedKmh: number | null;
}

export interface DailyWeatherPoint {
  date: string;                     // YYYY-MM-DD in Asia/Dhaka
  weatherCode: number | null;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationSumMm: number | null;
  precipitationProbabilityMaxPct: number | null;
  windSpeedMaxKmh: number | null;
}

export interface WeatherData {
  locationId: string;
  requestedPoint: LatLng;
  gridPoint: LatLng;
  elevationM: number | null;
  timezone: string;                 // "Asia/Dhaka"
  utcOffsetSeconds: number;         // 21600
  model: 'best_match';
  current: WeatherCurrent;
  hourly: HourlyWeatherPoint[];     // all returned hours, including earlier hours of today
  daily: DailyWeatherPoint[];       // 5 days, today first
}
```

**Raw → normalised mapping**

| Raw key | Normalised | Rule |
|---|---|---|
| `current.time`, `hourly.time[]` | ISO UTC strings | Parse as local wall time, attach `utc_offset_seconds` from response, then convert to UTC. Never call `new Date("2026-12-25T11:15")` without an offset. |
| `current.temperature_2m` | `current.temperatureC` | finite number or null; unit °C |
| `current.apparent_temperature` | `current.apparentTemperatureC` | finite number or null |
| `current.relative_humidity_2m` | `current.humidityPct` | finite number or null |
| `current.precipitation`, `current.rain` | `current.precipitationMm`, `current.rainMm` | mm |
| `current.weather_code` | `current.weatherCode` | WMO code; map to Bangla text via `format/weatherCodes.ts` |
| `current.wind_speed_10m`, `wind_direction_10m` | `windSpeedKmh`, `windDirectionDeg` | km/h, degrees |
| `current.is_day` | `current.isDay` | 1 → true, 0 → false |
| `daily.*` | `DailyWeatherPoint[]` | Date stays YYYY-MM-DD local; map max/min keys |
| `metadata` absent in API | `meta` | `sourceUpdatedAt = current.time`, `dataKind = 'forecast'`, `official = false` |

**Validation rules**

- `current.time`, `hourly.time`, `daily.time`, `utc_offset_seconds`, `timezone` are required; missing → `schema` error.
- Arrays can be empty individually; a missing hourly variable produces nulls in those points, not a crash.
- Reject any numeric value that is `NaN`, infinite or outside a generous physical range (temperature −20…60 °C, humidity 0…100, wind 0…300 km/h, precipitation 0…1000 mm, probability 0…100).
- Weather-code text map: 0 পরিষ্কার আকাশ; 1–3 আংশিক মেঘলা; 45/48 কুয়াশা; 51–57 গুঁড়ি গুঁড়ি বৃষ্টি; 61–67 বৃষ্টি; 71–77 তুষারপাত; 80–82 বৃষ্টির ঝাপটা; 85–86 তুষার ঝাপটা; 95 বজ্রসহ বৃষ্টি; 96/99 বজ্রসহ শিলাবৃষ্টি; unknown → “অজানা অবস্থা”.

**Cache:** query key `['weather', locationId]`; staleTime 10 min; refetchInterval 15 min; see freshness table in data-flow.

## 3. Open-Meteo air-quality contract

**Endpoint:** `GET https://air-quality-api.open-meteo.com/v1/air-quality`  
**Request parameters (fixed):**

```text
latitude=<centroid.latitude rounded to 4 dp>
longitude=<centroid.longitude rounded to 4 dp>
current=us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone
hourly=us_aqi,pm2_5,pm10
timezone=Asia/Dhaka
forecast_days=5
domains=cams_global
```

**Normalised types:**

```ts
export type AqiBandKey = 'good' | 'moderate' | 'usg' | 'unhealthy' | 'very_unhealthy' | 'hazardous';

export interface AqiBand {
  key: AqiBandKey;
  labelBn: string;
  labelEn: string;
  min: number;
  max: number;                      // inclusive; hazardous is 301–500 with 500+ clamped to hazardous display
  adviceBn: string;                 // general, non-emergency guidance
}

export interface AirQualityCurrent {
  time: string;                     // ISO UTC
  intervalSeconds: number;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;              // µg/m³
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  co: number | null;
}

export interface HourlyAirPoint {
  time: string;                     // ISO UTC
  usAqi: number | null;
  pm25: number | null;
  pm10: number | null;
}

export interface AirQualityData {
  locationId: string;
  requestedPoint: LatLng;
  gridPoint: LatLng;
  elevationM: number | null;
  timezone: string;
  utcOffsetSeconds: number;
  domain: 'cams_global';
  modelResolutionKm: 45;
  current: AirQualityCurrent;
  hourly: HourlyAirPoint[];
  band: AqiBand | null;             // derived from current.usAqi; null when usAqi null
}
```

**US EPA AQI bands (rule source: US EPA / AirNow AQI breakpoints, applied to Open-Meteo `us_aqi`):**

| Key | Range | Bangla label | English label |
|---|---|---|---|
| `good` | 0–50 | ভালো | Good |
| `moderate` | 51–100 | মাঝারি | Moderate |
| `usg` | 101–150 | সংবেদনশীলদের জন্য অস্বাস্থ্যকর | Unhealthy for Sensitive Groups |
| `unhealthy` | 151–200 | অস্বাস্থ্যকর | Unhealthy |
| `very_unhealthy` | 201–300 | খুব অস্বাস্থ্যকর | Very Unhealthy |
| `hazardous` | 301+ | বিপজ্জনক | Hazardous |

- Band is **derived** from a **modeled** value. Display both badges: “মডেলভিত্তিক” and, where a category is shown, “US EPA AQI অনুযায়ী”.
- Advice copy must be general (e.g., “সংবেদনশীল ব্যক্তিরা বাইরের কাজ কমাতে পারেন; সরকারি পরামর্শ দেখুন”) and never presented as an official medical advisory.
- Missing `us_aqi` → band null; pollutant cards still show available values; signal rule cannot fire.

**Monitoring signal rule (`buildAirSignal`)**

```ts
export interface AirSignalInput {
  locationId: string;
  currentUsAqi: number | null;
  hourly: HourlyAirPoint[];
  now: Date;
}

// Emits at most one monitoring signal per location.
// Window = [now, now + 24h]; trigger = max US AQI in window (including current) >= 151.
// id = `open-meteo-air:air-signal:${locationId}:${windowStartIso}`
// validFrom = now, validUntil = now + 24h
```

- Threshold 151 is the lower bound of “Unhealthy” (US EPA). Only the documented rule triggers a signal; no other air-quality thresholds generate timeline items.
- Signal title: “মডেলভিত্তিক বায়ু মান সংকেত: {band.labelBn}”. Description must state: “Open-Meteo/CAMS মডেল পূর্বাভাস অনুযায়ী; এটি সরকারি সতর্কতা নয়।” and link to Open-Meteo and DoE.
- `itemType = 'monitoring_signal'`, `verification = 'derived_open_meteo_cams'`, `officialSeverity = null`.

**Cache:** query key `['air-quality', locationId]`; staleTime 15 min; refetchInterval 30 min.

## 4. USGS earthquake contract

**Endpoints**

- Global: `GET https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson`
- Regional: `GET https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&starttime=<today-90d>&endtime=<today>&minmagnitude=2.5&minlatitude=20.5&maxlatitude=26.7&minlongitude=88&maxlongitude=92.7&orderby=time&limit=100`

Dates are UTC `YYYY-MM-DD` computed at request time in Dhaka, converted to UTC date.

**Normalised types:**

```ts
export type UsgsAlertLevel = 'green' | 'yellow' | 'orange' | 'red';

export interface EarthquakeEvent {
  id: string;                       // USGS feature id
  magnitude: number;
  magnitudeType: string | null;
  place: string;
  time: string;                     // ISO UTC from properties.time (ms)
  updatedAt: string | null;         // ISO UTC from properties.updated
  url: string;                      // https://earthquake.usgs.gov/...
  depthKm: number;
  latitude: number;
  longitude: number;
  status: string | null;            // reviewed | automatic
  tsunami: boolean;
  usgsAlertLevel: UsgsAlertLevel | null; // PAGER alert, kept separate from official CAP severity
  feltReports: number | null;
  significance: number | null;
}

export type EarthquakeFeedId = 'global_m25_week' | 'regional_m25_90d';

export interface EarthquakeFeed {
  feed: EarthquakeFeedId;
  generatedAt: string | null;       // ISO UTC from metadata.generated
  count: number;
  events: EarthquakeEvent[];
  query: {
    days: number;
    minMagnitude: number;
    bbox?: [number, number, number, number]; // minLat, maxLat, minLon, maxLon for regional
  };
}
```

**Raw → normalised mapping**

| Raw | Normalised | Rule |
|---|---|---|
| `metadata.generated` (ms) | `generatedAt` | valid number → ISO UTC, else null |
| `features[].id` | `id` | non-empty string; skip feature otherwise |
| `properties.mag` | `magnitude` | finite number; skip feature if missing |
| `properties.place` | `place` | string capped at 300 chars, strip control chars |
| `properties.time` | `time` | finite ms → ISO UTC; skip feature if invalid |
| `properties.updated` | `updatedAt` | finite ms → ISO UTC or null |
| `properties.url` | `url` | https URL on `earthquake.usgs.gov` (or `usgs.gov`); else build event page from id or drop feature |
| `geometry.coordinates[0..2]` | `longitude`, `latitude`, `depthKm` | finite; lat −90…90, lon −180…180, depth −10…800 km; skip feature if invalid |
| `properties.tsunami` | `tsunami` | 1 → true, 0 → false |
| `properties.alert` | `usgsAlertLevel` | only green/yellow/orange/red, else null |
| `properties.felt` | `feltReports` | finite non-negative integer or null |

**Derived event view (not part of provider payload):**

```ts
export interface EarthquakeView extends EarthquakeEvent {
  distanceKm: number | null;        // haversine from selected location centroid; null if no location
  isInBangladeshRegion: boolean;    // lat 20.5–26.7, lon 88–92.7
}
```

**Cache:** keys `['earthquakes', 'global-week']` and `['earthquakes', 'regional-90d']`; staleTime 5 min; refetchInterval 5 min.

**Timeline rule:** regional event qualifies if `time >= now - 30 days` and `distanceKm <= 500`. No qualifying event → no item (not an error). Earthquakes page shows the full regional feed and global feed with filters.

## 5. BMD CAP contract (proxy + client)

### 5.1 Proxy endpoint

`GET /api/bmd-cap` — no parameters, no request body, no cookies required.

**Success response (HTTP 200, `application/json; charset=utf-8`):**

```ts
export interface BmdCapResponse {
  fetchedAt: string;                // ISO UTC, when proxy received RSS
  sourceUpdatedAt: string | null;   // RSS lastBuildDate as ISO UTC
  feedTitle: string | null;
  copyright: string | null;
  alerts: CapAlert[];
  warnings: string[];               // user-safe: partial CAP details, cap reached, etc.
}

export interface CapPolygon {
  // GeoJSON ring order [longitude, latitude]; each ring is a closed polygon ring.
  // CAP XML gives "lat,lon" pairs, so the proxy swaps to [lon, lat] and closes the ring if needed.
  coordinates: Array<[number, number]>;
}

export interface CapArea {
  description: string;
  polygons: CapPolygon[];
}

export type CapSeverity = 'minor' | 'moderate' | 'severe' | 'extreme' | 'unknown';
export type CapUrgency = 'immediate' | 'expected' | 'future' | 'past' | 'unknown';
export type CapCertainty = 'observed' | 'likely' | 'possible' | 'unlikely' | 'unknown';

export interface CapAlert {
  id: string;                       // CAP identifier; fallback to RSS guid if identifier missing
  source: 'bmd-cap';
  title: string;                    // RSS title, fallback CAP headline
  event: string;                    // e.g. "Rain", "Wind"
  category: string | null;          // CAP category e.g. "Met"
  severity: CapSeverity;
  urgency: CapUrgency;
  certainty: CapCertainty;
  status: string | null;            // "Actual"
  messageType: string | null;       // "Alert"
  scope: string | null;             // "Public"
  sentAt: string | null;            // ISO UTC
  effectiveAt: string | null;
  onsetAt: string | null;
  expiresAt: string | null;
  headline: string | null;
  description: string | null;       // decoded plain text, newlines preserved, capped 4000 chars
  instruction: string | null;       // capped 2000 chars
  webUrl: string;                   // https://cap.bmd.gov.bd/... (allow-listed)
  capUrl: string;                   // original CAP XML URL (allow-listed)
  areas: CapArea[];
  detailStatus: 'complete' | 'partial';
}
```

**Error response:**

```json
{
  "error": {
    "code": "cap_upstream_unavailable",
    "message": "BMD CAP feed could not be reached."
  },
  "fetchedAt": "2026-12-25T05:26:27.000Z"
}
```

- HTTP 502 for RSS/upstream failure; 405 for non-GET; 500 for unexpected internal errors. No stack traces or upstream bodies in responses.
- Headers: `Cache-Control: public, s-maxage=300, stale-while-revalidate=600` on success; `no-store` on errors; `X-Content-Type-Options: nosniff`.

### 5.2 Proxy implementation rules

1. Fetch RSS with 6 s timeout, 200 KB max body, `Accept: application/rss+xml, application/xml, text/xml`.
2. Validate channel fields; extract at most the first 5 `<item>` entries in feed order.
3. For each item derive `capUrl` (must be `https://cap.bmd.gov.bd/api/cap/...xml`; RSS `<link>` is the CAP XML URL) and fetch in parallel with 6 s per-request timeout and 600 KB max body. Total function budget target 10 s.
4. Parse CAP XML with `fast-xml-parser` (`ignoreAttributes: true`, `parseTagValue: false`, `trimValues: true`). Normalise single-object vs array nodes.
5. Validate with Zod:
   - Required for `complete`: RSS title or CAP headline, valid `sentAt`, valid `expiresAt` or explicit null, non-empty event, valid `webUrl` host (`cap.bmd.gov.bd`).
   - `severity`, `urgency`, `certainty` lower-cased and mapped; unknown values → `unknown` (never invented).
   - Timestamps: `Date.parse` must be finite; convert to ISO UTC.
   - Polygons: split CAP `"lat,lon lat,lon ..."` pairs; each pair finite; lat 10…30, lon 85…97 (generous Bangladesh region bounds); drop polygons with fewer than 4 points or invalid pairs; close ring if first ≠ last; swap to `[lon, lat]`; cap polygons per alert at 700 and total coordinates per response at 60,000 to bound payload size (warnings note if truncated). These bounds are implementation limits; geometry outside them is discarded rather than guessed.
6. If RSS succeeds but one CAP detail fails validation/fetch: keep an alert using RSS title/pubDate/description, `detailStatus: 'partial'`, no polygons, neutral unknown fields; add a warning. If `fetchedAt`/item link absent, skip item.
7. URL allow-list: `webUrl` only `https://cap.bmd.gov.bd/...`; `capUrl` only `https://cap.bmd.gov.bd/api/cap/...`. Otherwise drop URL (link to BMD CAP landing page as fallback).
8. Strip control characters (except `\n` in description/instruction); cap all strings; never render as HTML.

### 5.3 Client-side CAP normalisation

```ts
export type CapTemporalStatus = 'active' | 'upcoming' | 'expired' | 'unknown';

export function capTemporalStatus(alert: CapAlert, now: Date): CapTemporalStatus {
  if (!alert.expiresAt) return 'unknown';
  const expires = Date.parse(alert.expiresAt);
  if (!Number.isFinite(expires) || expires <= now.getTime()) return 'expired';
  const startsAt = alert.effectiveAt ?? alert.onsetAt ?? alert.sentAt;
  if (startsAt && Date.parse(startsAt) > now.getTime()) return 'upcoming';
  return 'active';
}
```

- “Active” requires a valid future `expiresAt`; missing expiry is `unknown` and never counted as active.
- `sourceUpdatedAt` for the feed is `BmdCapResponse.sourceUpdatedAt`; freshness uses `fetchedAt` age (see data-flow).
- Hazard mapping for categories: CAP alerts are always tagged `official`; additionally tagged `weather` in the timeline (official CAP feed is meteorological). Never auto-tag as `flood`.
- Client React Query key `['bmd-cap']`; staleTime 5 min; refetchInterval 5 min; service worker NetworkOnly.

## 6. Unified timeline contract

```ts
// src/types/timeline.ts

export type TimelineItemType =
  | 'official_alert'
  | 'official_bulletin'
  | 'reported_event'
  | 'monitoring_signal';

export type TimelineVerification =
  | 'official_bmd_cap'
  | 'reported_usgs'
  | 'derived_open_meteo_cams';

export type TimelineStatus = 'active' | 'upcoming' | 'expired' | 'reported';

export interface TimelineItem {
  id: string;                       // `${providerId}:${sourceId}`; air signal uses its documented id
  providerId: ProviderId;
  sourceId: string;                 // CAP identifier, USGS event id, or air signal id
  itemType: TimelineItemType;
  title: string;                    // original CAP headline/title or Bangla generated title for signals/USGS summary
  summary: string | null;           // plain text; CAP description excerpt or generated Bangla line
  instruction: string | null;       // CAP instruction only; null for derived items
  categories: HazardCategory[];     // includes 'official' for CAP items
  officialSeverity: CapSeverity | null; // only from CAP; null for non-official items
  derivedLevel: AqiBandKey | null;  // only for air signals
  verification: TimelineVerification;
  status: TimelineStatus;
  location: {
    scope: 'national' | 'division' | 'district' | 'point';
    names: string[];                // CAP areaDesc values, or [place] for USGS, or [location.nameEn]
    point: LatLng | null;           // USGS epicentre; null for CAP
  };
  issuedAt: string;                 // ISO UTC: CAP sent, USGS time, air window start
  effectiveAt: string | null;
  expiresAt: string | null;
  sourceUrl: string;
  language: 'en' | 'bn';
}

export type TimelineFilterType = 'all' | HazardCategory; // 'all' | weather | flood | earthquake | air_quality | official
export type TimelineRange = '24h' | '7d' | '30d' | 'all';

export interface TimelineFilters {
  type: TimelineFilterType;
  range: TimelineRange;
}
```

### 6.1 Builder rules (`features/alerts/buildTimeline.ts`)

```ts
buildTimeline(input: {
  cap: BmdCapResponse | null;
  regionalQuakes: EarthquakeFeed | null;
  air: AirQualityData | null;
  location: AdminLocation;
  now: Date;
  filters: TimelineFilters;
}): TimelineItem[]
```

1. **CAP:** map every alert whose `capTemporalStatus` is `active` or `upcoming` to `official_alert`; `expired` maps to `official_bulletin` only if `sentAt >= now - 30 days`; `unknown` maps to `official_alert` with status `upcoming`? No — map to `official_alert` with `status = 'reported'` is wrong. Instead `unknown` is omitted from counts and shown only as a bulletin-style item with `status: 'reported'`? **Final rule:** any `unknown` temporal status is omitted from the timeline to avoid misstating urgency; it still appears on `/flood`? No — it is listed in the CAP feed warnings. This edge case is documented in tests. (CAP profile requires expiry; expected rare.)
2. **USGS:** filter regional events by `time >= now - 30 days` and haversine distance ≤ 500 km; map to `reported_event`; title `ভূমিকম্প: M{magnitude} — {place}`; summary generated in Bangla with depth, local time and distance; `categories = ['earthquake']`; `issuedAt = event.time`; `sourceUrl = event.url`.
3. **Air signal:** if `buildAirSignal` returns a signal, map to `monitoring_signal`; `categories = ['air_quality']`; `issuedAt = validFrom`; `expiresAt = validUntil`; `sourceUrl = Open-Meteo air docs`; `verification = 'derived_open_meteo_cams'`.
4. Sort by `issuedAt` descending; tie-break by `id` ascending for determinism.
5. Apply type filter: `all` → all items; `official` → `categories.includes('official')`; `weather` → `categories.includes('weather')`; `earthquake` → `categories.includes('earthquake')`; `air_quality` → includes `air_quality`; `flood` → includes `flood` (currently always empty → UI shows dedicated FFWC empty state, not generic “no results”).
6. Apply range filter to `issuedAt`: `24h` = now − 24 h, `7d`, `30d`, `all`.
7. Counts for filter chips are computed **before** the type filter but **after** the range filter, so chip counts match what clicking them would show. Official active count is computed separately from unfiltered CAP active alerts.
8. Deduplicate by `id` before filtering.

### 6.2 Timeline UI labels

| itemType | Bangla badge | English source term |
|---|---|---|
| `official_alert` | সরকারি সতর্কতা | BMD CAP alert |
| `official_bulletin` | মেয়াদোত্তীর্ণ সরকারি বুলেটিন | Expired BMD CAP bulletin |
| `reported_event` | জানানো ভূমিকম্প | Reported USGS event |
| `monitoring_signal` | মডেলভিত্তিক সংকেত | Model-derived signal |

## 7. Display rules: numbers, units and dates

| Data | Unit | Storage precision | Display |
|---|---|---|---|
| Temperature | °C | one decimal | one decimal, e.g. 23.3°C |
| Feels-like | °C | one decimal | one decimal |
| Humidity | % | integer | integer |
| Precipitation / rain | mm | two decimals from API, display one or two if < 1 | up to one decimal unless small |
| Precipitation probability | % | integer | integer |
| Wind speed | km/h | one decimal | integer or one decimal |
| Wind direction | degrees | integer | 8-point Bangla compass (উত্তর, উত্তর-পূর্ব, পূর্ব, …) + degrees on detail |
| PM2.5 / PM10 / gases | µg/m³ | API value | one decimal when < 10, else integer; keep one consistent formatter |
| US AQI | index | integer | integer |
| Magnitude | M | one decimal | one decimal, e.g. M4.8 |
| Depth / distance | km | source / derived | one decimal for distance; depth integer or one decimal |
| Water level | not integrated | — | never fabricated |
| User-facing timezone | Asia/Dhaka | UTC in storage | `Intl.DateTimeFormat('bn-BD', { timeZone: 'Asia/Dhaka', ... })` with Bangla date; tabular Latin digits for timestamps to match official bulletins |
| CAP official times | UTC in source | ISO UTC | Convert to Dhaka time and label “ঢাকা সময়”; keep source text untouched |

- Naive timestamps from Open-Meteo are converted with the response's `utc_offset_seconds`. Never use the browser's local timezone for conversion (a diaspora user in another timezone must still see Dhaka time).
- Null values render as “তথ্য নেই” (data unavailable), never 0, “N/A” alone, or a dash with no explanation.

## 8. Proxy tests that must exist

- Parses recorded real RSS + CAP XML fixtures into `BmdCapResponse`; all timestamps ISO UTC; polygons swapped to `[lon, lat]`.
- Single CAP item failure produces `detailStatus: 'partial'` and a warning while other items stay complete.
- RSS non-200, timeout, oversized body, malformed XML → 502 error envelope, no upstream body leak.
- Non-GET method → 405.
- Configurable limits (max 5 items, 700 polygons/alert, 60k coordinates) enforced; warnings added when truncated.
- URLs outside `cap.bmd.gov.bd` are dropped/replaced.
- Response headers: `Cache-Control`, `X-Content-Type-Options`.
- Client `capTemporalStatus` handles active, upcoming, expired, missing expiry, invalid expiry, timezone boundaries.
- `buildTimeline` dedupes, filters and counts correctly for empty CAP feed, expired-only feed, active CAP + regional quake + AQ signal, and flood-filter empty state.
