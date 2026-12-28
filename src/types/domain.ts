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
  id: string;
  sourceId: string;
  level: AdminLevel;
  type: 'division' | 'district' | 'upazila' | 'city_corporation';
  nameEn: string;
  nameBn: string | null;
  divisionId: string;
  districtId: string | null;
  parentId: string | null;
  lat: number;
  lon: number;
  centroidSource: 'cod-ab-capitals' | 'point-on-surface';
  areaSqKm: number | null;
}

export interface ProviderMeta {
  providerId: ProviderId;
  providerName: string;
  sourceUrl: string;
  fetchedAt: string;
  sourceUpdatedAt: string | null;
  freshness: Freshness;
  dataKind: DataKind;
  official: boolean;
  attribution: string;
  licenceNote: string;
  warnings: string[];
}

export interface WeatherCurrent {
  time: string;
  intervalSeconds: number;
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  humidityPct: number | null;
  precipitationMm: number | null;
  rainMm: number | null;
  weatherCode: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  isDay: boolean | null;
}

export interface HourlyWeatherPoint {
  time: string;
  temperatureC: number | null;
  precipitationProbabilityPct: number | null;
  precipitationMm: number | null;
  weatherCode: number | null;
  windSpeedKmh: number | null;
}

export interface DailyWeatherPoint {
  date: string;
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
  timezone: string;
  utcOffsetSeconds: number;
  current: WeatherCurrent;
  hourly: HourlyWeatherPoint[];
  daily: DailyWeatherPoint[];
}

export type AqiBandKey = 'good' | 'moderate' | 'usg' | 'unhealthy' | 'very_unhealthy' | 'hazardous';

export interface AqiBand {
  key: AqiBandKey;
  labelBn: string;
  labelEn: string;
  min: number;
  max: number;
  color: string;
  adviceBn: string;
}

export interface AirQualityCurrent {
  time: string;
  intervalSeconds: number;
  usAqi: number | null;
  europeanAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  o3: number | null;
  co: number | null;
}

export interface HourlyAirPoint {
  time: string;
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
  band: AqiBand | null;
}

export type UsgsAlertLevel = 'green' | 'yellow' | 'orange' | 'red';

export interface EarthquakeEvent {
  id: string;
  magnitude: number;
  magnitudeType: string | null;
  place: string;
  time: string;
  updatedAt: string | null;
  url: string;
  depthKm: number;
  latitude: number;
  longitude: number;
  status: string | null;
  tsunami: boolean;
  usgsAlertLevel: UsgsAlertLevel | null;
  feltReports: number | null;
  significance: number | null;
}

export type EarthquakeFeedId = 'global_m25_week' | 'regional_m25_90d';

export interface EarthquakeFeed {
  feed: EarthquakeFeedId;
  generatedAt: string | null;
  count: number;
  events: EarthquakeEvent[];
  query: {
    days: number;
    minMagnitude: number;
    bbox?: [number, number, number, number];
  };
}
