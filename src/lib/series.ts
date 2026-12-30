import type { HourlyAirPoint, HourlyWeatherPoint } from '../types/domain';
import { formatDhakaTime } from './format';

export interface WeatherDatum {
  time: string;
  label: string;
  temp: number | null;
  rainProb: number | null;
  rainMm: number | null;
}

export interface AirDatum {
  time: string;
  label: string;
  aqi: number | null;
  pm25: number | null;
}

/** Hourly weather points from the current hour (UTC floor) for `hours` hours. */
export function buildWeatherSeries(hourly: HourlyWeatherPoint[], now: Date, hours: number): WeatherDatum[] {
  const startFloor = new Date(now);
  startFloor.setUTCMinutes(0, 0, 0);
  const startMs = startFloor.getTime();
  const endMs = startMs + hours * 3_600_000;
  return hourly
    .filter((point) => {
      const time = Date.parse(point.time);
      return Number.isFinite(time) && time >= startMs && time < endMs;
    })
    .slice(0, hours)
    .map((point) => ({
      time: point.time,
      label: formatDhakaTime(point.time),
      temp: point.temperatureC,
      rainProb: point.precipitationProbabilityPct,
      rainMm: point.precipitationMm,
    }));
}

/** Hourly air-quality points from the current hour for `hours` hours (default 72). */
export function buildAirSeries(hourly: HourlyAirPoint[], now: Date, hours = 72): AirDatum[] {
  const startFloor = new Date(now);
  startFloor.setUTCMinutes(0, 0, 0);
  const startMs = startFloor.getTime();
  const endMs = startMs + hours * 3_600_000;
  return hourly
    .filter((point) => {
      const time = Date.parse(point.time);
      return Number.isFinite(time) && time >= startMs && time < endMs;
    })
    .slice(0, hours)
    .map((point) => ({
      time: point.time,
      label: formatDhakaTime(point.time),
      aqi: point.usAqi,
      pm25: point.pm25,
    }));
}
