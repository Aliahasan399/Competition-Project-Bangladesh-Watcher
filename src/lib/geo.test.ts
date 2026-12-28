import { describe, expect, it } from 'vitest';
import {
  BANGLADESH_BOUNDS,
  haversineKm,
  isInBangladeshBounds,
  isInBangladeshRegion,
  nearestDistrict,
  normalizeSearch,
  searchLocations,
} from './geo';
import { DISTRICTS, LOCATIONS } from './geography';

describe('distance and bounds helpers', () => {
  it('computes great-circle distances close to known values', () => {
    const dhaka = { latitude: 23.8103, longitude: 90.4125 };
    const chattogram = { latitude: 22.3569, longitude: 91.7832 };
    const distance = haversineKm(dhaka, chattogram);
    expect(distance).toBeGreaterThan(210);
    expect(distance).toBeLessThan(225);
    expect(haversineKm(dhaka, dhaka)).toBe(0);
  });

  it('recognizes points inside and outside Bangladesh bounds', () => {
    expect(isInBangladeshBounds({ latitude: 23.8, longitude: 90.4 })).toBe(true);
    expect(isInBangladeshBounds({ latitude: 51.5, longitude: -0.12 })).toBe(false);
    expect(isInBangladeshBounds({ latitude: 19.0, longitude: 90.4 })).toBe(false);
    expect(BANGLADESH_BOUNDS.maxLat).toBeGreaterThan(26);
    expect(isInBangladeshRegion({ latitude: 23.0, longitude: 90.0 })).toBe(true);
    expect(isInBangladeshRegion({ latitude: 28.0, longitude: 90.0 })).toBe(false);
  });

  it('finds the nearest district to a point', () => {
    const nearChattogram = nearestDistrict(LOCATIONS, { latitude: 22.36, longitude: 91.8 });
    expect(nearChattogram?.nameEn).toBe('Chattogram');
    const nearRangpur = nearestDistrict(LOCATIONS, { latitude: 25.75, longitude: 89.25 });
    expect(nearRangpur?.nameEn).toBe('Rangpur');
    expect(nearRangpur?.level).toBe(2);
  });
});

describe('Bangla-first location search', () => {
  it('normalizes punctuation and spacing', () => {
    expect(normalizeSearch("  Cox's   Bazar ")).toBe('cox s bazar');
    expect(normalizeSearch('Chattogram-')).toBe('chattogram');
  });

  it('finds districts by Bangla name, English name and legacy aliases', () => {
    expect(searchLocations(LOCATIONS, 'ঢাকা', 5)[0]?.nameEn).toBe('Dhaka');
    expect(searchLocations(LOCATIONS, 'কক্সবাজার', 5)[0]?.nameEn).toBe("Cox's Bazar");
    expect(searchLocations(LOCATIONS, 'coxs bazar', 5)[0]?.nameEn).toBe("Cox's Bazar");
    expect(searchLocations(LOCATIONS, 'chittagong', 5)[0]?.nameEn).toBe('Chattogram');
    expect(searchLocations(LOCATIONS, 'comilla', 5).some((loc) => loc.nameEn === 'Cumilla')).toBe(true);
    expect(searchLocations(LOCATIONS, 'bogra', 5).some((loc) => loc.nameEn === 'Bogura')).toBe(true);
    expect(searchLocations(LOCATIONS, 'jessore', 5).some((loc) => loc.nameEn === 'Jashore')).toBe(true);
    expect(searchLocations(LOCATIONS, 'barisal', 5)[0]?.nameEn).toBe('Barishal');
  });

  it('finds upazilas (English names; Bangla admin-3 names are not yet verified)', () => {
    const results = searchLocations(LOCATIONS, 'Sadar', 40);
    expect(results.length).toBeGreaterThan(10);
    expect(results.every((loc) => loc.level === 3 || loc.nameEn.includes('Sadar'))).toBe(true);
    const dhaka = DISTRICTS.find((district) => district.nameEn === 'Dhaka')!;
    const savar = searchLocations(LOCATIONS, 'Savar', 10);
    expect(
      savar.some((loc) => loc.level === 3 && loc.nameEn === 'Savar' && loc.districtId === dhaka.id),
    ).toBe(true);
  });

  it('returns an empty list for empty or unmatched queries', () => {
    expect(searchLocations(LOCATIONS, '   ', 10)).toEqual([]);
    expect(searchLocations(LOCATIONS, 'zzzzzzzz', 10)).toEqual([]);
  });

  it('ranks exact district matches before partial upazila matches', () => {
    const results = searchLocations(LOCATIONS, 'যশোর', 10);
    expect(results[0]?.nameEn).toBe('Jashore');
    expect(results[0]?.level).toBe(2);
    expect(DISTRICTS.length).toBe(64);
  });
});
