import type { AirQualityData, AqiBand, AqiBandKey, HourlyAirPoint } from '../../types/domain';

export const AQI_BANDS: AqiBand[] = [
  {
    key: 'good',
    labelBn: 'ভালো',
    labelEn: 'Good',
    min: 0,
    max: 50,
    color: '#2E7D4F',
    adviceBn: 'বাতাসের মান ভালো। স্বাভাবিক কার্যক্রম চালিয়ে যেতে পারেন।',
  },
  {
    key: 'moderate',
    labelBn: 'মাঝারি',
    labelEn: 'Moderate',
    min: 51,
    max: 100,
    color: '#A66A00',
    adviceBn: 'সংবেদনশীল ব্যক্তিরা দীর্ঘ সময় বাইরে থাকলে সতর্ক থাকুন।',
  },
  {
    key: 'usg',
    labelBn: 'সংবেদনশীলদের জন্য অস্বাস্থ্যকর',
    labelEn: 'Unhealthy for Sensitive Groups',
    min: 101,
    max: 150,
    color: '#C9552A',
    adviceBn: 'শিশু, বয়স্ক ও শ্বাসকষ্টের রোগীরা বাইরের ভারী কাজ কমাতে পারেন।',
  },
  {
    key: 'unhealthy',
    labelBn: 'অস্বাস্থ্যকর',
    labelEn: 'Unhealthy',
    min: 151,
    max: 200,
    color: '#A82E24',
    adviceBn: 'দীর্ঘ সময় বাইরে থাকা কমিয়ে দিন; মাস্ক ব্যবহার ও সরকারি পরামর্শ অনুসরণ করুন।',
  },
  {
    key: 'very_unhealthy',
    labelBn: 'খুব অস্বাস্থ্যকর',
    labelEn: 'Very Unhealthy',
    min: 201,
    max: 300,
    color: '#7A3E8C',
    adviceBn: 'বাইরের কাজ যথাসম্ভব এড়িয়ে চলুন; সরকারি স্বাস্থ্য পরামর্শ দেখুন।',
  },
  {
    key: 'hazardous',
    labelBn: 'বিপজ্জনক',
    labelEn: 'Hazardous',
    min: 301,
    max: 500,
    color: '#6B1D2A',
    adviceBn: 'বাইরে বের হওয়া এড়িয়ে চলুন; শ্বাসকষ্ট হলে চিকিৎসকের পরামর্শ নিন।',
  },
];

const BAND_BY_KEY: Record<AqiBandKey, AqiBand> = Object.fromEntries(
  AQI_BANDS.map((band) => [band.key, band]),
) as Record<AqiBandKey, AqiBand>;

export function getAqiBand(key: AqiBandKey): AqiBand {
  return BAND_BY_KEY[key];
}

export function classifyAqi(value: number | null | undefined): AqiBand | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  if (value <= 50) return BAND_BY_KEY.good;
  if (value <= 100) return BAND_BY_KEY.moderate;
  if (value <= 150) return BAND_BY_KEY.usg;
  if (value <= 200) return BAND_BY_KEY.unhealthy;
  if (value <= 300) return BAND_BY_KEY.very_unhealthy;
  return BAND_BY_KEY.hazardous;
}

export interface AirSignal {
  id: string;
  sourceId: string;
  locationId: string;
  band: AqiBand;
  value: number;
  validFrom: string;
  validUntil: string;
}

export interface AirSignalInput {
  locationId: string;
  currentUsAqi: number | null;
  hourly: HourlyAirPoint[];
  now: Date;
}

/** Transparent rule: emit one model signal when max US AQI in [now, now+24h] >= 151. */
export function buildAirSignal(input: AirSignalInput): AirSignal | null {
  const startMs = input.now.getTime();
  const endMs = startMs + 24 * 60 * 60_000;
  const windowValues: number[] = [];
  if (typeof input.currentUsAqi === 'number' && Number.isFinite(input.currentUsAqi)) {
    windowValues.push(input.currentUsAqi);
  }
  for (const point of input.hourly) {
    const time = Date.parse(point.time);
    if (!Number.isFinite(time) || time < startMs || time > endMs) continue;
    if (typeof point.usAqi === 'number' && Number.isFinite(point.usAqi)) windowValues.push(point.usAqi);
  }
  if (windowValues.length === 0) return null;
  const max = Math.max(...windowValues);
  if (max < 151) return null;
  const band = classifyAqi(max);
  if (!band) return null;
  const validFrom = input.now.toISOString();
  const validUntil = new Date(endMs).toISOString();
  const sourceId = `air-signal:${input.locationId}:${validFrom}`;
  return {
    id: `open-meteo-air:${sourceId}`,
    sourceId,
    locationId: input.locationId,
    band,
    value: max,
    validFrom,
    validUntil,
  };
}

export function airSignalFromData(data: AirQualityData, now: Date): AirSignal | null {
  return buildAirSignal({
    locationId: data.locationId,
    currentUsAqi: data.current.usAqi,
    hourly: data.hourly,
    now,
  });
}
