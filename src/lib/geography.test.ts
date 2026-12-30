import { describe, expect, it } from 'vitest';
import { DISTRICTS_GEOJSON, DIVISIONS_GEOJSON } from './geographyGeometry';
import {
  DEFAULT_LOCATION,
  DISTRICTS,
  DIVISIONS,
  GEOGRAPHY_COUNTS,
  GEOGRAPHY_META,
  LOCATIONS,
  displayName,
  getAdmin3Units,
  getDistricts,
  getDivisionFor,
  getLocationById,
  locationFullLabel,
  locationTypeBn,
} from './geography';

describe('COD-AB geography assets', () => {
  it('contains exactly 579 units: 8 divisions, 64 districts, 507 admin-3', () => {
    expect(LOCATIONS).toHaveLength(579);
    expect(DIVISIONS).toHaveLength(8);
    expect(DISTRICTS).toHaveLength(64);
    const admin3 = LOCATIONS.filter((location) => location.level === 3);
    expect(admin3).toHaveLength(507);
    expect(admin3.filter((location) => location.type === 'upazila')).toHaveLength(495);
    expect(admin3.filter((location) => location.type === 'city_corporation')).toHaveLength(12);
    expect(GEOGRAPHY_COUNTS).toEqual({
      divisions: 8,
      districts: 64,
      admin3: 507,
      total: 579,
      capitalPoints: 496,
      fallbackPoints: 83,
    });
  });

  it('uses unique canonical COD-AB p-codes and valid parent links', () => {
    const ids = LOCATIONS.map((location) => location.id);
    expect(new Set(ids).size).toBe(579);
    const byId = new Map(LOCATIONS.map((location) => [location.id, location]));
    for (const location of LOCATIONS) {
      expect(location.id).toMatch(/^BGD/);
      expect(location.sourceId.length).toBeGreaterThan(0);
      if (location.level === 1) {
        expect(location.parentId).toBeNull();
        expect(location.divisionId).toBe(location.id);
      } else if (location.level === 2) {
        expect(byId.get(location.divisionId)?.level).toBe(1);
        expect(location.parentId).toBe(location.divisionId);
        expect(location.districtId).toBe(location.id);
      } else {
        const district = byId.get(location.districtId ?? '');
        const division = byId.get(location.divisionId ?? '');
        expect(district?.level).toBe(2);
        expect(division?.level).toBe(1);
        expect(district?.divisionId).toBe(location.divisionId);
        expect(location.parentId).toBe(location.districtId);
      }
    }
  });

  it('keeps the 496 accepted capital points and 83 point-on-surface fallbacks', () => {
    const accepted = LOCATIONS.filter((location) => location.centroidSource === 'cod-ab-capitals');
    const fallback = LOCATIONS.filter((location) => location.centroidSource === 'point-on-surface');
    expect(accepted).toHaveLength(496);
    expect(fallback).toHaveLength(83);
    expect(GEOGRAPHY_META.counts.fallbackInsideGeometry).toBe(83);
    expect(GEOGRAPHY_META.counts.fallbackMissingCapital).toBe(78);
    expect(GEOGRAPHY_META.counts.fallbackDuplicateCapital).toBe(5);
    expect(GEOGRAPHY_META.counts.invalidSourceGeometries).toBe(0);
  });

  it('places every representative point inside Bangladesh bounds', () => {
    for (const location of LOCATIONS) {
      expect(location.lat).toBeGreaterThan(20.4);
      expect(location.lat).toBeLessThan(26.8);
      expect(location.lon).toBeGreaterThan(87.8);
      expect(location.lon).toBeLessThan(92.8);
      expect(Number.isFinite(location.lat)).toBe(true);
      expect(Number.isFinite(location.lon)).toBe(true);
    }
  });

  it('provides reviewed Bangla names for all divisions and districts', () => {
    for (const location of [...DIVISIONS, ...DISTRICTS]) {
      expect(location.nameBn, location.nameEn).toBeTruthy();
      expect(/[\u0980-\u09FF]/.test(location.nameBn ?? '')).toBe(true);
    }
    expect(getLocationById(DEFAULT_LOCATION.id)?.nameEn).toBe('Dhaka');
    expect(displayName(DEFAULT_LOCATION)).toBe('ঢাকা');
    expect(locationFullLabel(DEFAULT_LOCATION)).toContain('ঢাকা জেলা');
    expect(locationTypeBn(DEFAULT_LOCATION)).toBe('জেলা');
  });

  it('keeps every district inside exactly one division (64 districts across 8 divisions)', () => {
    // Division sizes are not uniform (e.g., Sylhet has 4 districts, Rangpur 8).
    let total = 0;
    for (const division of DIVISIONS) {
      const districts = getDistricts(division.id);
      expect(districts.length, division.nameEn).toBeGreaterThanOrEqual(3);
      total += districts.length;
      for (const district of districts) {
        expect(getDivisionFor(district)?.id).toBe(division.id);
      }
    }
    expect(total).toBe(64);
  });

  it('attaches admin-3 units to their parent districts', () => {
    const dhaka = DISTRICTS.find((district) => district.nameEn === 'Dhaka')!;
    const units = getAdmin3Units(dhaka.id);
    expect(units.length).toBeGreaterThan(0);
    for (const unit of units) {
      expect(unit.level).toBe(3);
      expect(locationFullLabel(unit)).toContain('ঢাকা জেলা');
      expect(locationTypeBn(unit)).toMatch(/উপজেলা|সিটি কর্পোরেশন/);
    }
    const totalAdmin3 = DISTRICTS.reduce((sum, district) => sum + getAdmin3Units(district.id).length, 0);
    expect(totalAdmin3).toBe(507);
  });

  it('ships simplified division and district boundary collections (COD-AB only)', () => {
    expect(DIVISIONS_GEOJSON.type).toBe('FeatureCollection');
    expect(DIVISIONS_GEOJSON.features).toHaveLength(8);
    expect(DISTRICTS_GEOJSON.features).toHaveLength(64);
    const ids = new Set<string>();
    for (const feature of DISTRICTS_GEOJSON.features) {
      expect(['Polygon', 'MultiPolygon']).toContain(feature.geometry.type);
      expect(feature.properties.nameBn).toBeTruthy();
      ids.add(feature.properties.id);
    }
    expect(ids.size).toBe(64);
    expect(GEOGRAPHY_META.source.datasetUrl).toContain('cod-ab-bgd');
    expect(GEOGRAPHY_META.source.license).toBe('CC BY-IGO');
  });

  it('returns null for unknown ids', () => {
    expect(getLocationById(null)).toBeNull();
    expect(getLocationById('NOT-A-REAL-ID')).toBeNull();
  });
});
