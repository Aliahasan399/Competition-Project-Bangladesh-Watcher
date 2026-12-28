import locationsData from '../data/geography/locations.json';
import metaData from '../data/geography/meta.json';
import divisionsData from '../data/geography/divisions.json';
import districtsData from '../data/geography/districts.json';
import type { AdminLocation } from '../types/domain';

export const LOCATIONS = locationsData as unknown as AdminLocation[];
export const GEOGRAPHY_META = metaData;

export interface GeoFeatureProperties {
  id: string;
  nameEn: string;
  nameBn: string | null;
  level: 1 | 2;
  type: 'division' | 'district';
  divisionId: string;
  districtId: string | null;
}

export interface GeoCollection {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    properties: GeoFeatureProperties;
    geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown };
  }>;
}

export const DIVISIONS_GEOJSON = divisionsData as unknown as GeoCollection;
export const DISTRICTS_GEOJSON = districtsData as unknown as GeoCollection;

const BY_ID = new Map(LOCATIONS.map((location) => [location.id, location]));
const DISTRICTS_BY_DIVISION = new Map<string, AdminLocation[]>();
const ADMIN3_BY_DISTRICT = new Map<string, AdminLocation[]>();

for (const location of LOCATIONS) {
  if (location.level === 2) {
    const list = DISTRICTS_BY_DIVISION.get(location.divisionId) ?? [];
    list.push(location);
    DISTRICTS_BY_DIVISION.set(location.divisionId, list);
  } else if (location.level === 3) {
    const key = location.districtId ?? location.parentId ?? '';
    const list = ADMIN3_BY_DISTRICT.get(key) ?? [];
    list.push(location);
    ADMIN3_BY_DISTRICT.set(key, list);
  }
}

export const DIVISIONS = LOCATIONS.filter((location) => location.level === 1);
export const DISTRICTS = LOCATIONS.filter((location) => location.level === 2);

export const DEFAULT_LOCATION: AdminLocation =
  LOCATIONS.find((location) => location.level === 2 && location.nameEn === 'Dhaka') ?? LOCATIONS[0]!;

export function getLocationById(id: string | null | undefined): AdminLocation | null {
  if (!id) return null;
  return BY_ID.get(id) ?? null;
}

export function getDistricts(divisionId: string): AdminLocation[] {
  return [...(DISTRICTS_BY_DIVISION.get(divisionId) ?? [])].sort((a, b) =>
    displayName(a).localeCompare(displayName(b), 'bn'),
  );
}

export function getAdmin3Units(districtId: string): AdminLocation[] {
  return [...(ADMIN3_BY_DISTRICT.get(districtId) ?? [])].sort((a, b) => a.nameEn.localeCompare(b.nameEn));
}

export function getDivisionFor(location: AdminLocation): AdminLocation | null {
  return getLocationById(location.divisionId);
}

export function getDistrictFor(location: AdminLocation): AdminLocation | null {
  if (location.level === 2) return location;
  return getLocationById(location.districtId);
}

export function displayName(location: AdminLocation): string {
  return location.nameBn ?? location.nameEn;
}

export function locationTypeBn(location: AdminLocation): string {
  if (location.level === 1) return 'বিভাগ';
  if (location.level === 2) return 'জেলা';
  return location.type === 'city_corporation' ? 'সিটি কর্পোরেশন' : 'উপজেলা';
}

export function locationFullLabel(location: AdminLocation): string {
  if (location.level === 1) return `${displayName(location)} বিভাগ`;
  const district = getDistrictFor(location);
  const division = getDivisionFor(location);
  if (location.level === 2) {
    return division
      ? `${displayName(location)} জেলা, ${displayName(division)} বিভাগ`
      : `${displayName(location)} জেলা`;
  }
  const districtName = district ? displayName(district) : '';
  const typeLabel = location.type === 'city_corporation' ? 'সিটি কর্পোরেশন' : 'উপজেলা';
  return `${location.nameEn} ${typeLabel}${districtName ? `, ${districtName} জেলা` : ''}`;
}

export function locationShortLabel(location: AdminLocation): string {
  return location.nameBn ?? location.nameEn;
}

export const GEOGRAPHY_COUNTS = {
  divisions: DIVISIONS.length,
  districts: DISTRICTS.length,
  admin3: LOCATIONS.filter((location) => location.level === 3).length,
  total: LOCATIONS.length,
  capitalPoints: LOCATIONS.filter((location) => location.centroidSource === 'cod-ab-capitals').length,
  fallbackPoints: LOCATIONS.filter((location) => location.centroidSource === 'point-on-surface').length,
};
