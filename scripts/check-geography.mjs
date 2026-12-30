#!/usr/bin/env node
/**
 * Validates the bundled COD-AB geography assets in src/data/geography against
 * the reconciliation evidence and the structural invariants the app relies on.
 * Usage: node scripts/check-geography.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const geoDir = path.join(root, 'src', 'data', 'geography');
const evidencePath = path.join(root, 'docs', 'research', 'evidence', 'geography-reconciliation-latest.json');

const failures = [];
let checks = 0;
function check(name, condition, detail = '') {
  checks += 1;
  if (!condition) failures.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

const locations = JSON.parse(fs.readFileSync(path.join(geoDir, 'locations.json'), 'utf8'));
const meta = JSON.parse(fs.readFileSync(path.join(geoDir, 'meta.json'), 'utf8'));
const divisions = JSON.parse(fs.readFileSync(path.join(geoDir, 'divisions.json'), 'utf8'));
const districts = JSON.parse(fs.readFileSync(path.join(geoDir, 'districts.json'), 'utf8'));
const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8'));

const byId = new Map();
const sourceIds = new Set();
let duplicateIds = 0;
let duplicateSourceIds = 0;
const levels = { 1: 0, 2: 0, 3: 0 };
const types = {};
const sources = {};
const BENGALI = /[\u0980-\u09FF]/;

for (const unit of locations) {
  if (byId.has(unit.id)) duplicateIds += 1;
  byId.set(unit.id, unit);
  if (sourceIds.has(unit.sourceId)) duplicateSourceIds += 1;
  sourceIds.add(unit.sourceId);
  levels[unit.level] = (levels[unit.level] ?? 0) + 1;
  types[unit.type] = (types[unit.type] ?? 0) + 1;
  sources[unit.centroidSource] = (sources[unit.centroidSource] ?? 0) + 1;
}

check('579 bundled units', locations.length === 579, `got ${locations.length}`);
check('unique canonical ids', duplicateIds === 0, `${duplicateIds} duplicates`);
check('unique source ids', duplicateSourceIds === 0, `${duplicateSourceIds} duplicates`);
check('8 divisions', levels[1] === 8, `got ${levels[1]}`);
check('64 districts', levels[2] === 64, `got ${levels[2]}`);
check('507 admin-3 units', levels[3] === 507, `got ${levels[3]}`);
check('495 upazilas', types.upazila === 495, `got ${types.upazila}`);
check('12 city corporations', types.city_corporation === 12, `got ${types.city_corporation}`);
check('496 accepted capitals', sources['cod-ab-capitals'] === 496, `got ${sources['cod-ab-capitals']}`);
check(
  '83 point-on-surface fallbacks',
  sources['point-on-surface'] === 83,
  `got ${sources['point-on-surface']}`,
);

let inBounds = 0;
let validParents = 0;
let validBangla = 0;
let idsPattern = 0;
for (const unit of locations) {
  if (unit.lat > 20.4 && unit.lat < 26.8 && unit.lon > 87.8 && unit.lon < 92.8) inBounds += 1;
  if (/^BGD[.\d]+$/.test(unit.id)) idsPattern += 1;
  const parentOk =
    unit.level === 1
      ? unit.parentId === null && unit.divisionId === unit.id
      : unit.level === 2
        ? byId.get(unit.parentId)?.level === 1 && unit.parentId === unit.divisionId
        : byId.get(unit.parentId)?.level === 2 &&
          byId.get(unit.divisionId)?.level === 1 &&
          byId.get(unit.districtId)?.divisionId === unit.divisionId;
  if (parentOk) validParents += 1;
  if (unit.level === 3 || (unit.nameBn && BENGALI.test(unit.nameBn))) validBangla += 1;
}
check('all coordinates inside Bangladesh bounds', inBounds === 579, `${inBounds}/579`);
check('canonical BGD p-code format', idsPattern === 579, `${idsPattern}/579`);
check('valid parent hierarchy for every unit', validParents === 579, `${validParents}/579`);
check('Bangla names present for divisions and districts', validBangla === 579, `${validBangla}/579`);

check('meta total count', meta.counts?.total === 579);
check(
  'meta division/district/admin3 counts',
  meta.counts?.divisions === 8 && meta.counts?.districts === 64 && meta.counts?.admin3 === 507,
);
check('meta upazila/city split', meta.counts?.upazila === 495 && meta.counts?.cityCorporation === 12);
check(
  'meta capital / fallback split',
  meta.counts?.acceptedCapitalUnits === 496 && meta.counts?.fallbackUnits === 83,
);
check(
  'meta fallback breakdown 78/5',
  meta.counts?.fallbackMissingCapital === 78 && meta.counts?.fallbackDuplicateCapital === 5,
);
check('meta fallback points inside geometry', meta.counts?.fallbackInsideGeometry === 83);
check('meta invalid source geometries', meta.counts?.invalidSourceGeometries === 0);
check('meta COD-AB licence', meta.source?.license === 'CC BY-IGO');
check('meta dataset is COD-AB on HDX', String(meta.source?.datasetUrl).includes('cod-ab-bgd'));
check(
  'meta generated timestamp',
  typeof meta.generatedAtDhaka === 'string' && meta.generatedAtDhaka.includes('+06:00'),
);

function checkCollection(label, collection, expectedCount, expectedLevel) {
  check(`${label}: FeatureCollection`, collection.type === 'FeatureCollection');
  check(
    `${label}: ${expectedCount} features`,
    collection.features?.length === expectedCount,
    `got ${collection.features?.length}`,
  );
  const featureIds = new Set();
  let validProps = 0;
  let validGeometry = 0;
  let knownIds = 0;
  for (const feature of collection.features ?? []) {
    const props = feature.properties ?? {};
    const unit = byId.get(props.id);
    if (unit && unit.level === expectedLevel) knownIds += 1;
    if (props.id && byId.has(props.id)) featureIds.add(props.id);
    if (
      props.level === expectedLevel &&
      props.type === (expectedLevel === 1 ? 'division' : 'district') &&
      typeof props.nameEn === 'string' &&
      props.nameBn &&
      BENGALI.test(props.nameBn) &&
      (expectedLevel === 1 ? props.divisionId === props.id : byId.get(props.divisionId)?.level === 1)
    ) {
      validProps += 1;
    }
    const geometry = feature.geometry;
    if (
      geometry &&
      ['Polygon', 'MultiPolygon'].includes(geometry.type) &&
      Array.isArray(geometry.coordinates) &&
      geometry.coordinates.length > 0 &&
      (!geometry.type || geometry.coordinates.every((part) => Array.isArray(part) && part.length > 0))
    ) {
      validGeometry += 1;
    }
  }
  check(
    `${label}: feature ids map to bundled units`,
    knownIds === expectedCount,
    `${knownIds}/${expectedCount}`,
  );
  check(`${label}: unique feature ids`, featureIds.size === expectedCount, `got ${featureIds.size}`);
  check(`${label}: properties consistent`, validProps === expectedCount, `${validProps}/${expectedCount}`);
  check(
    `${label}: valid polygon/multipolygon geometry`,
    validGeometry === expectedCount,
    `${validGeometry}/${expectedCount}`,
  );
}

checkCollection('divisions.json', divisions, 8, 1);
checkCollection('districts.json', districts, 64, 2);

const totals = evidence.totalsAdm1ToAdm3 ?? {};
check('evidence total models 579', totals.totalFeatures === 579);
check('evidence accepted 496', totals.acceptedSingleCapitalUnits === 496);
check('evidence fallback 83', totals.fallbackUnitsTotal === 83);
check('evidence missing 78', totals.missingCoordinateRecords === 78);
check('evidence duplicate keys 5', totals.duplicateSourceIdKeys === 5);
check(
  'evidence fallback points 83/83 inside',
  evidence.pointOnSurfaceCheck?.fallbackUnits === 83 &&
    evidence.pointOnSurfaceCheck?.fallbackInsideGeometry === 83 &&
    evidence.pointOnSurfaceCheck?.fallbackOutsideGeometry === 0,
);
check('evidence zero invalid geometries', totals.invalidGeometryCount === 0);

if (failures.length > 0) {
  console.error(`Geography check FAILED (${failures.length}/${checks} checks failed):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log(`Geography check passed: ${checks}/${checks} checks.`);
console.log(
  `  Units: ${locations.length} (8 divisions, 64 districts, 507 admin-3 = 495 upazila + 12 city corporations)`,
);
console.log(
  `  Points: 496 accepted COD-AB capitals + 83 point-on-surface fallbacks (78 missing + 5 duplicate-key units)`,
);
console.log(
  `  Boundaries: divisions.json 8 features, districts.json 64 features, all ids/properties/geometry valid`,
);
