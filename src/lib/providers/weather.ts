import { z } from 'zod';
import type {
  AdminLocation,
  DailyWeatherPoint,
  HourlyWeatherPoint,
  LatLng,
  ProviderMeta,
  WeatherCurrent,
  WeatherData,
} from '../../types/domain';
import { PROVIDER_FRESHNESS_MS, getFreshness } from '../freshness';
import { fetchJson } from './http';

const numberLike = z.union([z.number(), z.null()]).optional();
const numberArray = z.array(numberLike).default([]);
const stringArray = z.array(z.string()).default([]);

const RawWeatherSchema = z.object({
  latitude: z.number(),
  longitude: z.number(),
  elevation: z.number().nullable().optional(),
  utc_offset_seconds: z.number(),
  timezone: z.string(),
  current_units: z.record(z.string(), z.string()).optional(),
  current: z.object({
    time: z.string(),
    interval: z.number().optional(),
    temperature_2m: numberLike,
    apparent_temperature: numberLike,
    relative_humidity_2m: numberLike,
    precipitation: numberLike,
    rain: numberLike,
    weather_code: numberLike,
    wind_speed_10m: numberLike,
    wind_direction_10m: numberLike,
    is_day: numberLike,
  }),
  hourly: z.object({
    time: stringArray,
    temperature_2m: numberArray,
    precipitation_probability: numberArray,
    precipitation: numberArray,
    weather_code: numberArray,
    wind_speed_10m: numberArray,
  }),
  daily: z.object({
    time: stringArray,
    weather_code: numberArray,
    temperature_2m_max: numberArray,
    temperature_2m_min: numberArray,
    precipitation_sum: numberArray,
    precipitation_probability_max: numberArray,
    wind_speed_10m_max: numberArray,
  }),
});

type RawWeather = z.infer<typeof RawWeatherSchema>;

function validNumber(value: number | null | undefined, min: number, max: number): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  if (value < min || value > max) return null;
  return value;
}

export function localWallTimeToUtcIso(localTime: string, offsetSeconds: number): string {
  const base = Date.parse(`${localTime.length === 16 ? `${localTime}:00` : localTime}Z`);
  if (!Number.isFinite(base)) throw new Error(`Invalid local timestamp: ${localTime}`);
  return new Date(base - offsetSeconds * 1000).toISOString();
}

function boolOrNull(value: number | null | undefined): boolean | null {
  if (value === 1) return true;
  if (value === 0) return false;
  return null;
}

export function weatherRequestUrl(point: LatLng): string {
  const params = new URLSearchParams({
    latitude: point.latitude.toFixed(4),
    longitude: point.longitude.toFixed(4),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'Asia/Dhaka',
    forecast_days: '5',
  });
  return `https://api.open-meteo.com/v1/forecast?${params.toString()}`;
}

export function normalizeWeather(raw: RawWeather, locationId: string, requestedPoint: LatLng): WeatherData {
  const offset = raw.utc_offset_seconds;
  const current: WeatherCurrent = {
    time: localWallTimeToUtcIso(raw.current.time, offset),
    intervalSeconds: raw.current.interval ?? 0,
    temperatureC: validNumber(raw.current.temperature_2m, -20, 60),
    apparentTemperatureC: validNumber(raw.current.apparent_temperature, -20, 60),
    humidityPct: validNumber(raw.current.relative_humidity_2m, 0, 100),
    precipitationMm: validNumber(raw.current.precipitation, 0, 1000),
    rainMm: validNumber(raw.current.rain, 0, 1000),
    weatherCode: validNumber(raw.current.weather_code, 0, 99),
    windSpeedKmh: validNumber(raw.current.wind_speed_10m, 0, 300),
    windDirectionDeg: validNumber(raw.current.wind_direction_10m, 0, 360),
    isDay: boolOrNull(raw.current.is_day),
  };

  const hourly: HourlyWeatherPoint[] = raw.hourly.time.map((time, index) => ({
    time: localWallTimeToUtcIso(time, offset),
    temperatureC: validNumber(raw.hourly.temperature_2m[index], -20, 60),
    precipitationProbabilityPct: validNumber(raw.hourly.precipitation_probability[index], 0, 100),
    precipitationMm: validNumber(raw.hourly.precipitation[index], 0, 1000),
    weatherCode: validNumber(raw.hourly.weather_code[index], 0, 99),
    windSpeedKmh: validNumber(raw.hourly.wind_speed_10m[index], 0, 300),
  }));

  const daily: DailyWeatherPoint[] = raw.daily.time.map((date, index) => ({
    date,
    weatherCode: validNumber(raw.daily.weather_code[index], 0, 99),
    temperatureMaxC: validNumber(raw.daily.temperature_2m_max[index], -20, 60),
    temperatureMinC: validNumber(raw.daily.temperature_2m_min[index], -20, 60),
    precipitationSumMm: validNumber(raw.daily.precipitation_sum[index], 0, 1000),
    precipitationProbabilityMaxPct: validNumber(raw.daily.precipitation_probability_max[index], 0, 100),
    windSpeedMaxKmh: validNumber(raw.daily.wind_speed_10m_max[index], 0, 300),
  }));

  return {
    locationId,
    requestedPoint,
    gridPoint: { latitude: raw.latitude, longitude: raw.longitude },
    elevationM: raw.elevation ?? null,
    timezone: raw.timezone,
    utcOffsetSeconds: offset,
    current,
    hourly,
    daily,
  };
}

export interface ProviderFetchResult<T> {
  data: T;
  meta: ProviderMeta;
}

export async function fetchWeather(
  location: AdminLocation,
  options: { fetchImpl?: typeof fetch; now?: Date } = {},
): Promise<ProviderFetchResult<WeatherData>> {
  const point = { latitude: location.lat, longitude: location.lon };
  const now = options.now ?? new Date();
  const { data: raw, fetchedAt } = await fetchJson({
    url: weatherRequestUrl(point),
    providerId: 'open-meteo-weather',
    schema: RawWeatherSchema,
    fetchImpl: options.fetchImpl,
    now,
  });
  const data = normalizeWeather(raw, location.id, point);
  const meta: ProviderMeta = {
    providerId: 'open-meteo-weather',
    providerName: 'Open-Meteo',
    sourceUrl: 'https://open-meteo.com/en/docs',
    fetchedAt,
    sourceUpdatedAt: data.current.time,
    freshness: getFreshness({ fetchedAt, now, online: true, ...PROVIDER_FRESHNESS_MS['open-meteo-weather'] }),
    dataKind: 'forecast',
    official: false,
    attribution: 'Weather data by Open-Meteo.com',
    licenceNote: 'CC BY 4.0 data; free API for non-commercial use only.',
    warnings: [],
  };
  return { data, meta };
}
