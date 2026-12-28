import { z } from 'zod';
import type {
  AdminLocation,
  AirQualityCurrent,
  AirQualityData,
  HourlyAirPoint,
  LatLng,
  ProviderMeta,
} from '../../types/domain';
import { classifyAqi } from '../../features/air/aqi';
import { PROVIDER_FRESHNESS_MS, getFreshness } from '../freshness';
import { fetchJson } from './http';
import { localWallTimeToUtcIso } from './weather';
import type { ProviderFetchResult } from './weather';

const numberLike = z.union([z.number(), z.null()]).optional();
const numberArray = z.array(numberLike).default([]);
const stringArray = z.array(z.string()).default([]);

const RawAirSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().nullable().optional(),
  utc_offset_seconds: z.number(),
  timezone: z.string(),
  current: z.object({
    time: z.string(),
    interval: z.number().optional(),
    us_aqi: numberLike,
    european_aqi: numberLike,
    pm10: numberLike,
    pm2_5: numberLike,
    carbon_monoxide: numberLike,
    nitrogen_dioxide: numberLike,
    sulphur_dioxide: numberLike,
    ozone: numberLike,
  }),
  hourly: z.object({
    time: stringArray,
    us_aqi: numberArray,
    pm2_5: numberArray,
    pm10: numberArray,
  }),
});

type RawAir = z.infer<typeof RawAirSchema>;

function validNumber(value: number | null | undefined, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

export function airRequestUrl(point: LatLng): string {
  const params = new URLSearchParams({
    latitude: point.latitude.toFixed(4),
    longitude: point.longitude.toFixed(4),
    current: 'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
    hourly: 'us_aqi,pm2_5,pm10',
    timezone: 'Asia/Dhaka',
    forecast_days: '5',
    domains: 'cams_global',
  });
  return `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`;
}

export function normalizeAir(raw: RawAir, locationId: string, requestedPoint: LatLng): AirQualityData {
  const offset = raw.utc_offset_seconds;
  const current: AirQualityCurrent = {
    time: localWallTimeToUtcIso(raw.current.time, offset),
    intervalSeconds: raw.current.interval ?? 0,
    usAqi: validNumber(raw.current.us_aqi, 0, 1000),
    europeanAqi: validNumber(raw.current.european_aqi, 0, 200),
    pm25: validNumber(raw.current.pm2_5, 0, 2000),
    pm10: validNumber(raw.current.pm10, 0, 3000),
    no2: validNumber(raw.current.nitrogen_dioxide, 0, 3000),
    so2: validNumber(raw.current.sulphur_dioxide, 0, 3000),
    o3: validNumber(raw.current.ozone, 0, 2000),
    co: validNumber(raw.current.carbon_monoxide, 0, 50000),
  };
  const hourly: HourlyAirPoint[] = raw.hourly.time.map((time, index) => ({
    time: localWallTimeToUtcIso(time, offset),
    usAqi: validNumber(raw.hourly.us_aqi[index], 0, 1000),
    pm25: validNumber(raw.hourly.pm2_5[index], 0, 2000),
    pm10: validNumber(raw.hourly.pm10[index], 0, 3000),
  }));
  return {
    locationId,
    requestedPoint,
    gridPoint: { latitude: raw.latitude, longitude: raw.longitude },
    elevationM: raw.elevation ?? null,
    timezone: raw.timezone,
    utcOffsetSeconds: offset,
    domain: 'cams_global',
    modelResolutionKm: 45,
    current,
    hourly,
    band: classifyAqi(current.usAqi),
  };
}

export async function fetchAirQuality(
  location: AdminLocation,
  options: { fetchImpl?: typeof fetch; now?: Date } = {},
): Promise<ProviderFetchResult<AirQualityData>> {
  const point = { latitude: location.lat, longitude: location.lon };
  const now = options.now ?? new Date();
  const { data: raw, fetchedAt } = await fetchJson({
    url: airRequestUrl(point),
    providerId: 'open-meteo-air',
    schema: RawAirSchema,
    fetchImpl: options.fetchImpl,
    now,
  });
  const data = normalizeAir(raw, location.id, point);
  const meta: ProviderMeta = {
    providerId: 'open-meteo-air',
    providerName: 'Open-Meteo / CAMS',
    sourceUrl: 'https://open-meteo.com/en/docs/air-quality-api',
    fetchedAt,
    sourceUpdatedAt: data.current.time,
    freshness: getFreshness({ fetchedAt, now, online: true, ...PROVIDER_FRESHNESS_MS['open-meteo-air'] }),
    dataKind: 'modeled',
    official: false,
    attribution:
      'Air quality: Open-Meteo + CAMS global atmospheric composition forecasts (ECMWF/Copernicus).',
    licenceNote:
      'CC BY 4.0 data; free API non-commercial only. CAMS global 0.4° (~45 km) modeled grid, not a local monitor.',
    warnings: [],
  };
  return { data, meta };
}
