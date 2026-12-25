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
  centroidSource: 'cod-ab-capitals' | 'point-on-surface'; // never bbox centre/vertex mean; see geography audit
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

**Normative source rules:** [data-source-audit.md](../research/data-source-audit.md) section 2.5. This section defines the code-level contract. Audit 02 corrected two earlier assumptions: BMD CAP items are **bilingual** (`en-us` + `bn-bd` `<info>` blocks), and polygons/areas repeat in both blocks, so only one info block's areas may be used.

### 5.1 Proxy endpoint

`GET /api/bmd-cap` — no parameters, no request body, no cookies required.

**Success response (HTTP 200, `application/json; charset=utf-8`):**

```ts
export interface BmdCapResponse {
  fetchedAt: string;                // ISO UTC, when proxy received RSS
  sourceUpdatedAt: string | null;   // RSS lastBuildDate as ISO UTC; null if missing/invalid (warning added)
  feedTitle: string | null;
  copyright: string | null;
  feedItemCount: number;            // RSS items seen (0..5); 0 is an anomaly, not proof of no alerts
  alerts: CapAlert[];               // max 5, feed order preserved
  warnings: string[];               // user-safe: partial detail, truncation, malformed fields
}

export interface CapPolygon {
  // GeoJSON ring order [longitude, latitude]; closed ring.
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
export type CapMessageType = 'alert' | 'update' | 'cancel' | 'ack' | 'error' | 'unknown';
export type CapStatus = 'actual' | 'exercise' | 'system' | 'test' | 'draft' | 'unknown';
export type CapScope = 'public' | 'restricted' | 'private' | 'unknown';

export interface CapInfoText {
  language: string;                 // e.g. "en-us", "bn-bd"; "und" when absent
  event: string;                    // required non-empty for a complete info block
  category: string | null;
  headline: string | null;
  description: string | null;       // decoded plain text, newlines preserved, capped 4000 chars
  instruction: string | null;       // capped 2000 chars
  severity: CapSeverity;
  urgency: CapUrgency;
  certainty: CapCertainty;
  effectiveAt: string | null;       // ISO UTC or null
  onsetAt: string | null;
  expiresAt: string | null;
  areas: CapArea[];                 // from this info block only; never merged with another language
}

export interface CapReference {
  sender: string;
  identifier: string;               // referenced CAP identifier (for Update/Cancel chains)
  sentAt: string | null;
}

export interface CapAlert {
  id: string;                       // CAP identifier; fallback to RSS guid when identifier missing
  source: 'bmd-cap';
  feedTitle: string | null;         // RSS <title>, kept as fallback/display context
  rssPublishedAt: string | null;    // RSS pubDate as ISO UTC (metadata only, not used as effective/expiry)
  status: CapStatus;                // normalized lowercase
  messageType: CapMessageType;      // normalized lowercase
  scope: CapScope;                  // normalized lowercase
  references: CapReference[];       // parsed from CAP <references>
  sentAt: string | null;            // ISO UTC
  infos: CapInfoText[];             // all language blocks in feed order
  primaryInfoLanguage: string | null; // chosen by rule in 5.2
  webUrl: string;                   // https://cap.bmd.gov.bd/... (allow-listed) or landing page fallback
  capUrl: string;                   // original CAP XML URL (allow-listed)
  detailStatus: 'complete' | 'partial';
}
```

**Client helper (pure, shared by UI/timeline):**

```ts
export function getPrimaryInfo(alert: CapAlert): CapInfoText | null {
  if (!alert.primaryInfoLanguage) return alert.infos[0] ?? null;
  return alert.infos.find((info) => info.language === alert.primaryInfoLanguage) ?? alert.infos[0] ?? null;
}
// Title = primaryInfo.headline ?? alert.feedTitle ?? primaryInfo.event
// Event = primaryInfo.event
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
- 200 with `feedItemCount: 0` is returned as a parseable response with a warning (`empty_cap_feed`); the client treats it as `empty_feed`, never as “0 active”.

### 5.2 Proxy implementation rules

1. Fetch RSS with 6 s timeout, 200 KB max body, `Accept: application/rss+xml, application/xml, text/xml`. Limit to first 5 `<item>` entries in feed order.
2. Validate RSS channel: missing/unparseable `lastBuildDate` → `sourceUpdatedAt: null` + warning; missing/unparseable `copyright` → null. Empty item list → 200 with `feedItemCount: 0`, `alerts: []`, warning.
3. For each RSS item derive `capUrl` (must be `https://cap.bmd.gov.bd/api/cap/...xml`; RSS `<link>` is the CAP XML URL) and fetch in parallel with 6 s per-request timeout and 600 KB max body. Total function budget target 10 s.
4. Parse CAP XML with `fast-xml-parser` (`ignoreAttributes: true`, `parseTagValue: false`, `trimValues: true`), stripping namespace prefixes so `<cap:info>` and `<info>` behave alike. Always normalise arrays: `info`, `area`, `polygon`, `references`, repeated tags.
5. **Bilingual info blocks:** iterate every `<info>` block into `CapInfoText` (language, event, category, headline, description, instruction, severity, urgency, certainty, effective/onset/expires, areas from that block only). Do not flatten fields from different blocks.
6. **Primary info selection:** first block whose language starts with `bn` and has non-empty `event` plus (`headline` or `description`); else first `en` block meeting that condition; else first block with non-empty `event` + warning; else `primaryInfoLanguage: null` + warning. `detailStatus = 'complete'` when identifier, sentAt, status, messageType, scope, at least one info block and a primary info with non-empty event exist; otherwise `'partial'` (still returned with warnings; timing/status rules in 5.3 decide safety).
7. Normalise enums: `messageType`, `status`, `scope`, `severity`, `urgency`, `certainty` lower-cased; unknown values → `unknown` (never invented). Parse `references` triples `sender,identifier,sent`; invalid triples skipped with warning. Keep top-level `sentAt`.
8. Timestamps: any `Date.parse` result must be finite; convert to ISO UTC; invalid → null + warning. **Never copy RSS `pubDate` into effective/expiry/onset.**
9. Polygons (from the primary info's areas; if primary has zero polygons and another info has areas, use that one info's areas as fallback — never concatenate): split CAP `"lat,lon lat,lon ..."`; each pair finite; lat 10…30, lon 85…97; drop polygons with fewer than 4 points or invalid pairs; close ring if first ≠ last; swap to `[lon, lat]`; cap 700 polygons per alert and 60,000 total coordinates per response (warnings note truncation). Drop empty areas; cap area count while keeping description and a warning.
10. Partial detail: if one CAP detail fetch/parse fails, keep an alert using RSS title/pubDate/description with `detailStatus: 'partial'`, `infos: []`, empty references/areas, neutral unknown enums, `webUrl` = BMD CAP landing page, `capUrl` = RSS link only if allow-listed; add warning. These partial items can never become active because required CAP fields are missing.
11. URL allow-list: `webUrl` only `https://cap.bmd.gov.bd/...`; `capUrl` only `https://cap.bmd.gov.bd/api/cap/...`. Otherwise replace with `https://cap.bmd.gov.bd/bmd-cap-alerts/` for display, and omit disallowed `capUrl` by using the landing page constant (never fetch a URL outside the allow-list).
12. Strip control characters (except `\n` in description/instruction); cap all strings; never render as HTML. Never log upstream XML bodies.

### 5.3 Client-side CAP state resolution (`features/alerts/capState.ts`)

```ts
export type CapFeedStatus =
  | 'live'        // fetch succeeded, freshness fresh <= 6 min, online, >= 1 item
  | 'aging'       // fetch succeeded, 6-20 min
  | 'stale'       // fetch succeeded earlier snapshot, > 20 min or offline
  | 'offline'     // offline with snapshot
  | 'error'       // fetch failed, snapshot exists
  | 'unavailable' // fetch failed, no snapshot
  | 'empty_feed'; // fetch succeeded but RSS had zero items

export type CapResolvedState =
  | 'active_confirmed'   // only when feedStatus === 'live' and all CAP safety checks pass
  | 'active_unverified'  // temporally active, but feed not live (aging/stale/offline/error)
  | 'upcoming'           // valid future effectiveAt, valid future expiresAt, not cancelled/superseded
  | 'expired'            // expiresAt <= now
  | 'superseded'         // referenced by a later Update in the feed
  | 'cancelled'          // msgType Cancel, or referenced by a Cancel in the feed
  | 'non_public'         // status != actual, scope != public, or msgType ack/error
  | 'timing_unknown';    // missing/invalid effectiveAt or expiresAt, or expiresAt <= effectiveAt

export interface CapResolution {
  feedStatus: CapFeedStatus;
  activeConfirmed: ResolvedCapAlert[];   // counted as active; polygons allowed (feed live only)
  activeUnverified: ResolvedCapAlert[];  // warning shown; NOT counted confirmed; NO polygons
  upcoming: ResolvedCapAlert[];          // listed only; no active count/polygons
  expiredRecent: ResolvedCapAlert[];     // sent/effective within 30 days; neutral bulletin style
  superseded: ResolvedCapAlert[];
  cancelled: ResolvedCapAlert[];
  ambiguousDuplicates: ResolvedCapAlert[];   // same CAP id repeated with conflicting content; never active
  unresolvedReferences: Array<{ referencedIdentifier: string; referencedBy: string; messageType: CapMessageType }>; // Update/Cancel reference points outside latest-five/unknown id; no state change applied
  dataQuality: Array<{ alertId: string; state: 'non_public' | 'timing_unknown' | 'missing_primary_info' | 'ambiguous_duplicate'; reason: string }>;
}

export function resolveCapAlerts(input: {
  alerts: CapAlert[];
  now: Date;
  feedStatus: CapFeedStatus;
}): CapResolution;
```

**Algorithm (order matters; pure and clock-driven at render time):**

1. If `feedStatus` is `unavailable`, return empty arrays (data layer shows unavailable state, never “0 active”). If `empty_feed`, return empty active arrays + warning (UI shows anomaly + BMD link).
2. **Duplicate ids:** group alerts by `id`. If a group has multiple alerts, compare a deterministic hash of normalized semantic content (`messageType,status,scope,sentAt,references,infos` incl. areas). Exact duplicates → keep the first, drop the rest. Conflicting duplicates → every copy goes to `ambiguousDuplicates`/`dataQuality` (`ambiguous_duplicate`) and **never** active/upcoming/expired-emergency; add warning. If an Update/Cancel references an ambiguous id, record it in `unresolvedReferences`; do not pick a copy or change ambiguous state.
3. **Reference resolution (safe, non-speculative):** build `idsInFeed` from deduplicated alerts. For every unique alert with `messageType === 'update'` or `'cancel'`, inspect each `references[].identifier`: if it matches an in-feed alert id, mark that target `superseded` (Update) or `cancelled` (Cancel). If it does **not** match any in-feed alert id (older than the latest-five window, partial/unknown, or ambiguous), push `{ referencedIdentifier, referencedBy: alert.id, messageType }` to `unresolvedReferences` and change **no** item state. A reference never applies to a different alert, name or partial source id. Never infer that an older out-of-feed alert is inactive; never infer that it is active; keep the “latest five only — check BMD CAP page” caveat. A Cancel message itself is never an emergency item. **An Update can be `active_confirmed` only when it has at least one reference and every referenced identifier resolves to a unique, non-ambiguous alert inside the current feed.** If an Update has zero references or any unresolved reference, it is reference-incomplete: it may never be confirmed; when its own status/scope/timing are otherwise active-valid and the feed is live, place it in `active_unverified` with an unresolved-reference caveat + BMD CAP link (no confirmed count, no polygons). Never promote an uncertain Update to confirmed.
4. For each unique alert in feed order (after dedupe and ambiguous quarantine):
   - `messageType === 'cancel'` → `cancelled` bucket (if it references in-feed items, those items were already put there by step 2).
   - `messageType` is `ack`/`error`/`unknown`, or `status !== 'actual'`, or `scope !== 'public'` → `dataQuality` (`non_public`); never active.
   - alert id in superseded set → `superseded`; alert id in cancelled set → `cancelled`.
   - primary info missing / event empty (including `detailStatus: 'partial'`) → `dataQuality` (`missing_primary_info`); never active/upcoming/emergency.
   - Parse `effectiveAt` and `expiresAt` from the primary info. If either missing/invalid, or `expiresAt <= effectiveAt` → `dataQuality` (`timing_unknown`); never active.
   - If `now >= expiresAt` → `expiredRecent` only when `sentAt`/`effectiveAt` is within 30 days; else drop.
   - If `now < effectiveAt` → `upcoming` (valid future window; no active count/polygon).
   - Else (`effectiveAt <= now < expiresAt`): if `feedStatus === 'live'` and the alert is **not** a reference-incomplete Update → `active_confirmed`; if `feedStatus` is `aging`/`stale`/`offline`/`error` **or** the alert is an Update with zero references or any unresolved reference → `active_unverified`.
5. Only `messageType` `alert` or `update` can reach active/upcoming/expired buckets. `upcoming` is only valid when `expiresAt > effectiveAt` (already checked).
6. Feed freshness: `fresh <= 6 min`, `aging <= 20 min`, `stale > 20 min`; offline/fetch error forces stale/error regardless of age. `lastBuildDate` is not used for freshness.
7. Client React Query key `['bmd-cap']`; staleTime 5 min; refetchInterval 5 min; service worker NetworkOnly. Whenever CAP data or `now` changes (at least when crossing effective/expiry boundaries), call `resolveCapAlerts` again. Stored offline snapshots never skip these rules.
8. **Safety invariant:** `activeConfirmed` may contain only items that are unique, non-ambiguous, Actual, Public, Alert/Update (and for Update: `references.length > 0` with every reference resolved to a unique non-ambiguous in-feed alert), primary-info complete, timing-valid and strictly within `[effectiveAt, expiresAt)`, not superseded/cancelled, while `feedStatus === 'live'`. Every other/uncertain record is excluded from `activeConfirmed`, never counted as confirmed and never drawn as an active polygon.

**Mandatory UI/state copy**

| State | Copy / rule |
|---|---|
| `feedStatus === 'live'` and `activeConfirmed.length === 0` | “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি।” + “এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।” + link. Never green all-clear. |
| `activeConfirmed.length > 0` | Count is scoped: “{n}টি সক্রিয় BMD সতর্কতা (CAP ফিডের সর্বশেষ ৫টির মধ্যে)”. Polygons drawn only for these, only while `live`. |
| `aging`/`stale`/`offline`/`error` with temporally active items | “সর্বশেষ সফল যাচাই অনুযায়ী সক্রিয় থাকতে পারে, তবে ফিড এখন যাচাইকৃত নয়।” No confirmed count, no polygons. Show last fetch time. |
| `live` feed with an `Update` that has zero references or unresolved/out-of-feed references | “হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না। BMD CAP পেজে দেখুন।” Item appears as `active_unverified`: no confirmed count, no polygons, no inference about the older out-of-feed message. |
| `error` with snapshot | Error notice + “সর্বশেষ সংরক্ষিত তথ্য, যাচাই করা যায়নি” + retry + BMD link. |
| `unavailable` | Honest unavailable state + BMD link; never “0 active”. |
| `empty_feed` | “BMD CAP ফিড খালি এসেছে — সতর্কতা নেই বলা যাচ্ছে না” + BMD link. |
| `expiredRecent` | Neutral/dashed “মেয়াদোত্তীর্ণ বুলেটিন”; never red/active, never on map. |

**Bilingual display:** use `getPrimaryInfo(alert)` for title/event/description/instruction/areas (Bangla primary when available). If an English block exists, offer “ইংরেজি মূল পাঠ দেখুন” in an expandable block with `lang="en"`; Bangla block uses `lang="bn"`. Do not machine-translate; the source supplies both languages.

### 5.4 Explicitly out of contract

- No GloFAS / Open-Meteo Flood API fields, adapters or discharge charts (rejected in Audit 02; see data-source-audit section 3.8).
- No FFWC river readings, forecast levels or danger-status fields until written authorisation + documentation exist. `Water level` display is “not integrated”; never fabricate.
- No scraping of the BMD CAP landing page to infer active status; the latest-five feed is the only automated CAP source.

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
export type TimelineConfirmation = 'confirmed' | 'unverified' | 'not_applicable';

export interface TimelineItem {
  id: string;                       // `${providerId}:${sourceId}`
  providerId: ProviderId;
  sourceId: string;                 // CAP identifier, USGS event id, or air signal id
  itemType: TimelineItemType;
  title: string;                    // primaryInfo headline (bn preferred) / feedTitle fallback; generated Bangla for USGS/air
  summary: string | null;           // plain text from primaryInfo description excerpt or generated Bangla line
  instruction: string | null;       // CAP primaryInfo instruction only; null for non-official items
  categories: HazardCategory[];     // CAP: ['official','weather']; USGS: ['earthquake']; air: ['air_quality']
  officialSeverity: CapSeverity | null; // only from CAP primaryInfo; null for all non-CAP items
  derivedLevel: AqiBandKey | null;  // only for air signals
  verification: TimelineVerification;
  status: TimelineStatus;
  confirmation: TimelineConfirmation; // official active_confirmed -> confirmed; official active_unverified -> unverified; else not_applicable
  location: {
    scope: 'national' | 'division' | 'district' | 'point';
    names: string[];                // primaryInfo areaDesc values, or [place] for USGS, or [location.nameEn]
    point: LatLng | null;           // USGS epicentre; null for CAP
  };
  issuedAt: string;                 // ISO UTC: CAP sent, USGS time, air window start
  effectiveAt: string | null;
  expiresAt: string | null;
  sourceUrl: string;
  language: 'en' | 'bn';            // language of title/summary (primaryInfo language; generated Bangla for signals/quakes)
  originalEnglish?: { headline: string | null; description: string | null; instruction: string | null } | null; // optional expansion for bilingual CAP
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
  capFeedStatus: CapFeedStatus;      // from classifyCapFeed; 'unavailable' when cap is null after failure
  regionalQuakes: EarthquakeFeed | null;
  air: AirQualityData | null;
  location: AdminLocation;
  now: Date;
  filters: TimelineFilters;
}): TimelineItem[]
```

1. **CAP:** run `resolveCapAlerts({ alerts: cap.alerts, now, feedStatus: capFeedStatus })`.
   - `activeConfirmed` → `official_alert`, `status: 'active'`, `confirmation: 'confirmed'`.
   - `activeUnverified` → `official_alert`, `status: 'active'`, `confirmation: 'unverified'`.
   - `upcoming` → `official_alert`, `status: 'upcoming'`, `confirmation: 'not_applicable'`.
   - `expiredRecent` → `official_bulletin`, `status: 'expired'`.
   - `superseded`/`cancelled`/`non_public`/`timing_unknown` are **not** timeline emergency items; they remain in resolution buckets/data quality and are surfaced only in Data Sources warnings or neutral recent-bulletin metadata. They never increment counts.
   - Build title/summary/instruction/areas from `getPrimaryInfo(alert)` (Bangla preferred). If an English info also exists, populate `originalEnglish`; never merge area/polygon geometry across languages.
2. **USGS:** filter regional events by `time >= now - 30 days` and haversine distance ≤ 500 km; map to `reported_event`; `categories = ['earthquake']`; `issuedAt = event.time`; `sourceUrl = event.url`; `language: 'bn'`; `confirmation: 'not_applicable'`.
3. **Air signal:** if `buildAirSignal` returns a signal, map to `monitoring_signal`; `categories = ['air_quality']`; `issuedAt = validFrom`; `expiresAt = validUntil`; `sourceUrl = Open-Meteo air docs`; `verification = 'derived_open_meteo_cams'`; `language: 'bn'`.
4. Sort by `issuedAt` descending; tie-break by `id` ascending; deduplicate by `id` before filtering.
5. Apply type filter: `all` → all items; `official` → `categories.includes('official')`; `weather` → includes `weather`; `earthquake` → includes `earthquake`; `air_quality` → includes `air_quality`; `flood` → includes `flood` (always empty in MVP → dedicated FFWC source state, not generic “no results”). Note: `activeUnverified` CAP items remain under `official` with confirmation `unverified`; only `activeConfirmed` contributes to confirmed active counts.
6. Apply range filter to `issuedAt`: `24h` = now − 24 h, `7d`, `30d`, `all`.
7. Chip counts are computed **before** the type filter but **after** the range filter. Official active count is `resolution.activeConfirmed.length` (scope wording: among latest 5 CAP items); unverified items are counted separately/labelled, never added into confirmed active count.
8. **No-all-clear rule:** if CAP is healthy and `activeConfirmed.length === 0`, show the scoped latest-five message + caveat + BMD link. Fetch error without snapshot must never render an empty timeline as if no alerts existed.
9. **Reference-incomplete Updates:** `msgType='update'` with zero references or with any unresolved/out-of-feed/ambiguous reference is never `activeConfirmed`; when its own status/scope/timing are active-valid on a live feed it appears in `activeUnverified` with no confirmed count/polygons and the BMD CAP caveat. References to out-of-feed ids never change any state. Full final spec: [cap-state-machine-test-spec.md](../delivery/cap-state-machine-test-spec.md).

### 6.2 Timeline UI labels

| itemType / state | Bangla badge | English source term |
|---|---|---|
| `official_alert` + confirmed + active | সরকারি সতর্কতা | BMD CAP alert (confirmed active) |
| `official_alert` + unverified + active | যাচাই করা যায়নি | BMD CAP alert (last known active, feed not live) |
| `official_alert` + upcoming | আসন্ন সরকারি সতর্কতা | BMD CAP upcoming |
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
| Water level / river discharge | **not integrated** | — | never fabricated; no GloFAS m³/s shown; Flood page links to FFWC |
| User-facing timezone | Asia/Dhaka | UTC in storage | `Intl.DateTimeFormat('bn-BD', { timeZone: 'Asia/Dhaka', ... })` with Bangla date; tabular Latin digits for timestamps to match official bulletins |
| CAP official times | UTC in source | ISO UTC | Convert to Dhaka time and label “ঢাকা সময়”; keep source text untouched |
| CAP alert text | source en + bn | plain text, capped | `bn-bd` primary when available, English `originalEnglish` expandable (`lang="en"`), Bangla block `lang="bn"` |

- Naive timestamps from Open-Meteo are converted with the response's `utc_offset_seconds`; CAP timestamps are ISO with offsets. Never use the browser's local timezone for conversion.
- Null values render as “তথ্য নেই”, never 0, “N/A” alone, or a dash with no explanation.

## 8. Proxy and state tests that must exist

- Parses recorded real RSS + CAP XML fixtures (all 5 items) into `BmdCapResponse`; all timestamps ISO UTC; both `en-us` and `bn-bd` info blocks retained; polygon counts per info block are 71/313/1/14/106 (not doubled); areas/polygons only from primary info (fallback single other info only if primary empty) and swapped to `[lon, lat]`.
- `primaryInfoLanguage` picks `bn-bd` when complete, falls back to `en-us`, then first; partial detail never becomes active.
- Single CAP item failure produces `detailStatus: 'partial'` and a warning while other items stay complete; partial alerts have no info and never active.
- RSS non-200, timeout, oversized body, malformed XML → 502 error envelope, no upstream body leak. RSS with zero items → 200, `feedItemCount: 0`, warning; client `empty_feed`.
- Non-GET method → 405.
- Configurable limits (max 5 items, 700 polygons/alert, 60k coordinates) enforced; warnings added when truncated; invalid polygons dropped.
- URLs outside allowed hosts are replaced/omitted; no upstream URL fetched from untrusted input.
- Response headers: `Cache-Control`, `X-Content-Type-Options`.
- `classifyCapFeed` covers live/aging/stale/offline/error/unavailable/empty_feed boundaries at 6 and 20 minutes and missing `lastBuildDate` (not stale by itself).
- `resolveCapAlerts` tests (full final specification in [cap-state-machine-test-spec.md](../delivery/cap-state-machine-test-spec.md), IDs CAP-SM-01…CAP-SM-27): current real feed (5 expired, 0 active_confirmed, no polygons); active Alert with live feed → confirmed; active Alert with aging/stale/offline/error feed → active_unverified (no confirmed count/polygons); future effectiveAt → upcoming; expiresAt <= effectiveAt → timing_unknown; missing/invalid effectiveAt or expiresAt → timing_unknown (never active); status Exercise/Test/Draft/System → non_public; scope Restricted/Private → non_public; msgType Cancel/Ack/Error → cancelled/non_public; Update referencing in-feed alert(s) with all references resolved and own fields valid on live feed → old target superseded and Update confirmed normally; Update with zero references or any unresolved/out-of-feed/ambiguous reference → reference-incomplete, never confirmed, active_unverified on live feed (no polygons/count); Cancel referencing an in-feed alert cancels it even if its own expiry is future; Update/Cancel reference to identifier outside latest-five → unresolvedReferences, no state change, never inferred; conflicting duplicate same id → ambiguousDuplicates, never active; exact duplicates deduped once; partial/missing info → missing_primary_info, never active; clock crossing expiry moves active→expired at render time; expired older than 30 days dropped; latest-five copy never says no warnings exist nationwide.
- `buildTimeline` dedupes, filters and counts correctly for empty-feed anomaly, expired-only feed, confirmed active + regional quake + AQ signal, active_unverified item, cancelled/superseded items excluded, flood-filter FFWC state, category/range counts consistent, bilingual `originalEnglish` populated.
