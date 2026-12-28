import { describe, expect, it } from 'vitest';
import { fetchWeather, localWallTimeToUtcIso, normalizeWeather, weatherRequestUrl } from './weather';
import { ProviderError } from './http';
import type { AdminLocation } from '../../types/domain';
import { DEFAULT_LOCATION } from '../geography';

const raw = {
  latitude: 23.75,
  longitude: 90.5,
  elevation: 8,
  utc_offset_seconds: 21600,
  timezone: 'Asia/Dhaka',
  current: {
    time: '2026-12-25T14:00',
    interval: 900,
    temperature_2m: 24.5,
    apparent_temperature: 26.1,
    relative_humidity_2m: 65,
    precipitation: 0.4,
    rain: 0.4,
    weather_code: 2,
    wind_speed_10m: 8.4,
    wind_direction_10m: 180,
    is_day: 1,
  },
  hourly: {
    time: ['2026-12-25T14:00', '2026-12-25T15:00', '2026-12-25T16:00'],
    temperature_2m: [24.5, 24.1, 23.8],
    precipitation_probability: [20, 35, 10],
    precipitation: [0.4, 0.8, 0],
    weather_code: [2, 3, 2],
    wind_speed_10m: [8.4, 9.1, 7.5],
  },
  daily: {
    time: ['2026-12-25', '2026-12-26'],
    weather_code: [2, 61],
    temperature_2m_max: [25.2, 23.4],
    temperature_2m_min: [14.8, 13.9],
    precipitation_sum: [0.8, 6.2],
    precipitation_probability_max: [35, 80],
    wind_speed_10m_max: [10.2, 14.4],
  },
};

const location: AdminLocation = { ...DEFAULT_LOCATION, id: 'BGD-TEST', lat: 23.8, lon: 90.4 };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('Open-Meteo weather provider', () => {
  it('converts local wall-clock model times to UTC using the returned offset', () => {
    expect(localWallTimeToUtcIso('2026-12-25T14:00', 21600)).toBe('2026-12-25T08:00:00.000Z');
    expect(localWallTimeToUtcIso('2026-12-25T14:00:00', 21600)).toBe('2026-12-25T08:00:00.000Z');
    expect(() => localWallTimeToUtcIso('bad', 21600)).toThrow();
  });

  it('normalizes the response into the domain WeatherData shape', () => {
    const data = normalizeWeather(raw, 'BGD-TEST', { latitude: 23.8, longitude: 90.4 });
    expect(data.locationId).toBe('BGD-TEST');
    expect(data.gridPoint).toEqual({ latitude: 23.75, longitude: 90.5 });
    expect(data.elevationM).toBe(8);
    expect(data.timezone).toBe('Asia/Dhaka');
    expect(data.utcOffsetSeconds).toBe(21600);
    expect(data.current.time).toBe('2026-12-25T08:00:00.000Z');
    expect(data.current.intervalSeconds).toBe(900);
    expect(data.current.temperatureC).toBe(24.5);
    expect(data.current.isDay).toBe(true);
    expect(data.hourly).toHaveLength(3);
    expect(data.hourly[1]?.precipitationProbabilityPct).toBe(35);
    expect(data.daily).toHaveLength(2);
    expect(data.daily[1]?.weatherCode).toBe(61);
    expect(data.daily[0]?.precipitationProbabilityMaxPct).toBe(35);
  });

  it('replaces physically implausible values with null instead of displaying them', () => {
    const weird = {
      ...raw,
      current: {
        ...raw.current,
        temperature_2m: 999,
        apparent_temperature: -200,
        relative_humidity_2m: -5,
        precipitation: -1,
        weather_code: 500,
        wind_speed_10m: 9999,
        wind_direction_10m: 999,
        is_day: 7,
      },
    };
    const data = normalizeWeather(weird, 'x', { latitude: 0, longitude: 0 });
    expect(data.current.temperatureC).toBeNull();
    expect(data.current.apparentTemperatureC).toBeNull();
    expect(data.current.humidityPct).toBeNull();
    expect(data.current.precipitationMm).toBeNull();
    expect(data.current.weatherCode).toBeNull();
    expect(data.current.windSpeedKmh).toBeNull();
    expect(data.current.windDirectionDeg).toBeNull();
    expect(data.current.isDay).toBeNull();
  });

  it('builds a request URL with the selected point, Dhaka timezone and forecast fields', () => {
    const url = new URL(weatherRequestUrl({ latitude: 23.8, longitude: 90.4 }));
    expect(url.origin + url.pathname).toBe('https://api.open-meteo.com/v1/forecast');
    expect(url.searchParams.get('latitude')).toBe('23.8000');
    expect(url.searchParams.get('longitude')).toBe('90.4000');
    expect(url.searchParams.get('timezone')).toBe('Asia/Dhaka');
    expect(url.searchParams.get('forecast_days')).toBe('5');
    expect(url.searchParams.get('current')).toContain('temperature_2m');
    expect(url.searchParams.get('hourly')).toContain('precipitation_probability');
    expect(url.searchParams.get('daily')).toContain('temperature_2m_max');
  });

  it('fetches and returns data with honest provenance metadata', async () => {
    const now = new Date('2026-12-25T08:05:00.000Z');
    const fetchImpl: typeof fetch = async () => jsonResponse(raw);
    const { data, meta } = await fetchWeather(location, { fetchImpl, now });
    expect(data.locationId).toBe('BGD-TEST');
    expect(data.requestedPoint).toEqual({ latitude: 23.8, longitude: 90.4 });
    expect(meta.providerId).toBe('open-meteo-weather');
    expect(meta.providerName).toBe('Open-Meteo');
    expect(meta.dataKind).toBe('forecast');
    expect(meta.official).toBe(false);
    expect(meta.sourceUrl).toBe('https://open-meteo.com/en/docs');
    expect(meta.attribution).toBe('Weather data by Open-Meteo.com');
    expect(meta.sourceUpdatedAt).toBe('2026-12-25T08:00:00.000Z');
    expect(meta.fetchedAt).toBe('2026-12-25T08:05:00.000Z');
    expect(meta.freshness).toBe('fresh');
    expect(meta.warnings).toEqual([]);
  });

  it('maps HTTP, schema and network failures to typed ProviderError codes', async () => {
    const cases: Array<[typeof fetch, string]> = [
      [async () => jsonResponse({ error: true }, 500), 'http'],
      [async () => jsonResponse({ error: true }, 429), 'rate_limited'],
      [async () => jsonResponse({ error: true }, 403), 'blocked'],
      [async () => new Response('not json', { status: 200 }), 'schema'],
      [async () => jsonResponse({ latitude: 23.75 }), 'schema'],
      [
        async () => {
          throw new TypeError('fetch failed');
        },
        'network',
      ],
      [
        async () => {
          const error = new Error('timed out');
          error.name = 'TimeoutError';
          throw error;
        },
        'timeout',
      ],
    ];
    for (const [fetchImpl, expected] of cases) {
      await expect(fetchWeather(location, { fetchImpl })).rejects.toMatchObject({
        code: expected,
        providerId: 'open-meteo-weather',
      });
    }
    await expect(fetchWeather(location, { fetchImpl: cases[0]![0] })).rejects.toBeInstanceOf(ProviderError);
  });
});
