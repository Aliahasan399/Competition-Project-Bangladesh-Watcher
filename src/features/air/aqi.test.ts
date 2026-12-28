import { describe, expect, it } from 'vitest';
import { AQI_BANDS, airSignalFromData, buildAirSignal, classifyAqi, getAqiBand } from './aqi';
import type { AirQualityData } from '../../types/domain';

describe('US AQI classification', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [50.9, 'moderate'],
    [51, 'moderate'],
    [100, 'moderate'],
    [101, 'usg'],
    [150, 'usg'],
    [151, 'unhealthy'],
    [200, 'unhealthy'],
    [201, 'very_unhealthy'],
    [300, 'very_unhealthy'],
    [301, 'hazardous'],
    [500, 'hazardous'],
    [900, 'hazardous'],
  ] as const)('classifies %s as %s', (value, key) => {
    expect(classifyAqi(value)?.key).toBe(key);
  });

  it('returns null for missing or invalid values instead of guessing', () => {
    expect(classifyAqi(null)).toBeNull();
    expect(classifyAqi(undefined)).toBeNull();
    expect(classifyAqi(Number.NaN)).toBeNull();
    expect(classifyAqi(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it('defines six bands with Bangla labels and advice', () => {
    expect(AQI_BANDS).toHaveLength(6);
    expect(AQI_BANDS.map((band) => band.key)).toEqual([
      'good',
      'moderate',
      'usg',
      'unhealthy',
      'very_unhealthy',
      'hazardous',
    ]);
    for (const band of AQI_BANDS) {
      expect(band.labelBn.length).toBeGreaterThan(1);
      expect(band.adviceBn.length).toBeGreaterThan(5);
    }
    expect(getAqiBand('hazardous').labelBn).toBe('বিপজ্জনক');
  });
});

describe('model air-quality signal rule', () => {
  const now = new Date('2026-12-25T08:00:00.000Z');
  const hour = (offset: number) => new Date(now.getTime() + offset * 3_600_000).toISOString();

  it('emits one signal when current US AQI is 151 or higher', () => {
    const signal = buildAirSignal({ locationId: 'loc-1', currentUsAqi: 151, hourly: [], now });
    expect(signal).not.toBeNull();
    expect(signal!.band.key).toBe('unhealthy');
    expect(signal!.value).toBe(151);
    expect(signal!.validFrom).toBe(now.toISOString());
    expect(signal!.validUntil).toBe(new Date(now.getTime() + 24 * 3_600_000).toISOString());
    expect(signal!.sourceId).toBe(`air-signal:loc-1:${now.toISOString()}`);
    expect(signal!.id).toBe(`open-meteo-air:air-signal:loc-1:${now.toISOString()}`);
    expect(signal!.locationId).toBe('loc-1');
  });

  it('emits a signal for a forecast maximum inside (now, now+24h] but ignores values outside the window', () => {
    const signal = buildAirSignal({
      locationId: 'loc-2',
      currentUsAqi: 80,
      hourly: [
        { time: hour(-1), usAqi: 300, pm25: 100, pm10: 120 },
        { time: hour(1), usAqi: 120, pm25: 44, pm10: 60 },
        { time: hour(5), usAqi: 175, pm25: 90, pm10: 110 },
        { time: hour(24), usAqi: 160, pm25: 70, pm10: 90 },
        { time: hour(25), usAqi: 400, pm25: 200, pm10: 250 },
      ],
      now,
    });
    expect(signal).not.toBeNull();
    expect(signal!.value).toBe(175);
    expect(signal!.band.key).toBe('unhealthy');
  });

  it('does not emit a signal when every value is below 151', () => {
    expect(
      buildAirSignal({
        locationId: 'loc-3',
        currentUsAqi: 150,
        hourly: [
          { time: hour(1), usAqi: 149, pm25: 55, pm10: 70 },
          { time: hour(2), usAqi: 150, pm25: 56, pm10: 71 },
        ],
        now,
      }),
    ).toBeNull();
  });

  it('returns null when there are no usable values', () => {
    expect(
      buildAirSignal({
        locationId: 'loc-4',
        currentUsAqi: null,
        hourly: [
          { time: 'not-a-date', usAqi: 200, pm25: null, pm10: null },
          { time: hour(2), usAqi: null, pm25: null, pm10: null },
        ],
        now,
      }),
    ).toBeNull();
  });

  it('maps AirQualityData through airSignalFromData', () => {
    const data: AirQualityData = {
      locationId: 'loc-5',
      requestedPoint: { latitude: 23.8, longitude: 90.4 },
      gridPoint: { latitude: 23.75, longitude: 90.5 },
      elevationM: 8,
      timezone: 'Asia/Dhaka',
      utcOffsetSeconds: 21600,
      domain: 'cams_global',
      modelResolutionKm: 45,
      current: {
        time: now.toISOString(),
        intervalSeconds: 3600,
        usAqi: 210,
        europeanAqi: 90,
        pm25: 150,
        pm10: 180,
        no2: 20,
        so2: 5,
        o3: 60,
        co: 400,
      },
      hourly: [],
      band: getAqiBand('very_unhealthy'),
    };
    const signal = airSignalFromData(data, now);
    expect(signal?.band.key).toBe('very_unhealthy');
    expect(signal?.value).toBe(210);
  });
});
