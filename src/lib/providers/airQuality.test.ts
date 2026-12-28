import { describe, expect, it } from 'vitest';
import { airRequestUrl, fetchAirQuality, normalizeAir } from './airQuality';
import { DEFAULT_LOCATION } from '../geography';
import type { AdminLocation } from '../../types/domain';

const raw = {
  latitude: 23.75,
  longitude: 90.5,
  elevation: 9,
  utc_offset_seconds: 21600,
  timezone: 'Asia/Dhaka',
  current: {
    time: '2026-12-25T14:00',
    interval: 3600,
    us_aqi: 156,
    european_aqi: 88,
    pm10: 112.3,
    pm2_5: 61.8,
    carbon_monoxide: 540,
    nitrogen_dioxide: 24.5,
    sulphur_dioxide: 6.1,
    ozone: 74.2,
  },
  hourly: {
    time: ['2026-12-25T14:00', '2026-12-25T15:00', '2026-12-25T16:00'],
    us_aqi: [156, 162, 149],
    pm2_5: [61.8, 66.2, 57.1],
    pm10: [112.3, 118.4, 105.2],
  },
};

const location: AdminLocation = { ...DEFAULT_LOCATION, id: 'BGD-AIR', lat: 23.8, lon: 90.4 };

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('Open-Meteo air quality provider (CAMS global)', () => {
  it('builds a request for the CAMS global domain with pollutant fields', () => {
    const url = new URL(airRequestUrl({ latitude: 23.8, longitude: 90.4 }));
    expect(url.origin + url.pathname).toBe('https://air-quality-api.open-meteo.com/v1/air-quality');
    expect(url.searchParams.get('domains')).toBe('cams_global');
    expect(url.searchParams.get('forecast_days')).toBe('5');
    expect(url.searchParams.get('timezone')).toBe('Asia/Dhaka');
    expect(url.searchParams.get('current')).toContain('us_aqi');
    expect(url.searchParams.get('current')).toContain('pm2_5');
    expect(url.searchParams.get('hourly')).toBe('us_aqi,pm2_5,pm10');
  });

  it('normalizes readings, band and model provenance fields', () => {
    const data = normalizeAir(raw, 'BGD-AIR', { latitude: 23.8, longitude: 90.4 });
    expect(data.domain).toBe('cams_global');
    expect(data.modelResolutionKm).toBe(45);
    expect(data.locationId).toBe('BGD-AIR');
    expect(data.gridPoint).toEqual({ latitude: 23.75, longitude: 90.5 });
    expect(data.current.time).toBe('2026-12-25T08:00:00.000Z');
    expect(data.current.intervalSeconds).toBe(3600);
    expect(data.current.usAqi).toBe(156);
    expect(data.current.europeanAqi).toBe(88);
    expect(data.current.pm25).toBe(61.8);
    expect(data.current.pm10).toBe(112.3);
    expect(data.current.co).toBe(540);
    expect(data.current.no2).toBe(24.5);
    expect(data.current.so2).toBe(6.1);
    expect(data.current.o3).toBe(74.2);
    expect(data.band?.key).toBe('unhealthy');
    expect(data.hourly).toHaveLength(3);
    expect(data.hourly[1]?.usAqi).toBe(162);
    expect(data.hourly[1]?.pm25).toBe(66.2);
  });

  it('turns invalid pollutant values into null and leaves the band null', () => {
    const data = normalizeAir(
      {
        ...raw,
        current: {
          ...raw.current,
          us_aqi: -3,
          pm2_5: -10,
          pm10: 99999,
          european_aqi: 500,
          carbon_monoxide: -1,
          ozone: null,
        },
      },
      'x',
      { latitude: 0, longitude: 0 },
    );
    expect(data.current.usAqi).toBeNull();
    expect(data.current.pm25).toBeNull();
    expect(data.current.pm10).toBeNull();
    expect(data.current.europeanAqi).toBeNull();
    expect(data.current.co).toBeNull();
    expect(data.current.o3).toBeNull();
    expect(data.band).toBeNull();
  });

  it('returns modeled-data metadata and flags the provider honestly', async () => {
    const now = new Date('2026-12-25T08:03:00.000Z');
    const fetchImpl: typeof fetch = async () => jsonResponse(raw);
    const { data, meta } = await fetchAirQuality(location, { fetchImpl, now });
    expect(data.locationId).toBe('BGD-AIR');
    expect(meta.providerId).toBe('open-meteo-air');
    expect(meta.providerName).toBe('Open-Meteo / CAMS');
    expect(meta.dataKind).toBe('modeled');
    expect(meta.official).toBe(false);
    expect(meta.freshness).toBe('fresh');
    expect(meta.sourceUpdatedAt).toBe('2026-12-25T08:00:00.000Z');
    expect(meta.fetchedAt).toBe('2026-12-25T08:03:00.000Z');
    expect(meta.attribution).toContain('CAMS');
    expect(meta.licenceNote).toContain('45 km');
  });

  it('fails with schema error on malformed payloads', async () => {
    const fetchImpl: typeof fetch = async () => jsonResponse({ latitude: 1, longitude: 2 });
    await expect(fetchAirQuality(location, { fetchImpl })).rejects.toMatchObject({ code: 'schema' });
  });
});
