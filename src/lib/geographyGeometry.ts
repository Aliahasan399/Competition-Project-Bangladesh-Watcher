import divisionsData from '../data/geography/divisions.json';
import districtsData from '../data/geography/districts.json';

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

// Kept in a separate module so the simplified boundary JSON only ships with
// the lazy-loaded map chunk, not with the dashboard entry bundle.
export const DIVISIONS_GEOJSON = divisionsData as unknown as GeoCollection;
export const DISTRICTS_GEOJSON = districtsData as unknown as GeoCollection;
