import { describe, expect, it } from 'vitest';
import { buildAirSeries, buildWeatherSeries } from './series';
import type { HourlyAirPoint, HourlyWeatherPoint } from '../types/domain';

const now = new Date('2026-12-25T08:30:00.000Z');

const FLOOR_MS = Date.UTC(2026, 11, 25, 8, 0, 0); // 08:00Z = 14:00 Dhaka

function weatherAt(hour: number): HourlyWeatherPoint {
  return {
    time: new Date(FLOOR_MS + (hour - 8) * 3_600_000).toISOString(),
    temperatureC: 20 + hour * 0.5,
    precipitationProbabilityPct: hour * 5,
    precipitationMm: hour * 0.1,
    weatherCode: 1,
    windSpeedKmh: 5,
  };
}

function airAt(hour: number): HourlyAirPoint {
  return {
    time: new Date(FLOOR_MS + (hour - 8) * 3_600_000).toISOString(),
    usAqi: 100 + hour,
    pm25: 40 + hour,
    pm10: 80 + hour,
  };
}

describe('chart series windows', () => {
  it('starts at the current UTC hour floor and excludes the end boundary', () => {
    const hourly = [weatherAt(6), weatherAt(7), weatherAt(8), weatherAt(9), weatherAt(10), weatherAt(11)];
    const series = buildWeatherSeries(hourly, now, 3);
    expect(series).toHaveLength(3);
    expect(series.map((point) => point.temp)).toEqual([24, 24.5, 25]);
    expect(series.map((point) => point.rainProb)).toEqual([40, 45, 50]);
    // Labels are Dhaka wall-clock times (UTC+6): 08:00Z → 14:00
    expect(series[0]?.label).toBe('১৪:০০');
    expect(series[0]?.time).toBe('2026-12-25T08:00:00.000Z');
  });

  it('keeps null readings as null rather than inventing values', () => {
    const hourly: HourlyWeatherPoint[] = [
      { ...weatherAt(8), temperatureC: null, precipitationProbabilityPct: null, precipitationMm: null },
      weatherAt(9),
    ];
    const series = buildWeatherSeries(hourly, now, 2);
    expect(series[0]?.temp).toBeNull();
    expect(series[0]?.rainProb).toBeNull();
    expect(series[1]?.temp).toBe(24.5);
  });

  it('returns an empty series when no hourly points fall in the window', () => {
    expect(buildWeatherSeries([weatherAt(1), weatherAt(2)], now, 3)).toEqual([]);
    expect(buildWeatherSeries([], now, 24)).toEqual([]);
  });

  it('builds the 72-hour air-quality window with AQI and PM2.5', () => {
    const hourly: HourlyAirPoint[] = [];
    for (let hour = 0; hour < 120; hour += 1) hourly.push(airAt(hour));
    const series = buildAirSeries(hourly, now);
    expect(series).toHaveLength(72);
    expect(series[0]?.aqi).toBe(108);
    expect(series[0]?.pm25).toBe(48);
    expect(series[71]?.aqi).toBe(179);
    expect(new Date(series[0]!.time).toISOString()).toBe('2026-12-25T08:00:00.000Z');
  });

  it('honours an explicit air-series window shorter than 72 hours', () => {
    const hourly: HourlyAirPoint[] = [];
    for (let hour = 0; hour < 120; hour += 1) hourly.push(airAt(hour));
    expect(buildAirSeries(hourly, now, 12)).toHaveLength(12);
  });
});
