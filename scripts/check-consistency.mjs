#!/usr/bin/env node
/**
 * Lightweight architecture/documentation consistency check for pre-build and build week.
 * Compares key documented facts against live-probe evidence and rejects known overclaims.
 *
 * Usage: node scripts/check-consistency.mjs
 */

import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const checks = [];

function check(name, condition, detail = '') {
  checks.push({ name, ok: Boolean(condition) });
  if (!condition) errors.push(`${name}${detail ? ` — ${detail}` : ''}`);
}

async function readText(rel) {
  return readFile(resolve(ROOT, rel), 'utf8');
}

async function exists(rel) {
  try {
    await stat(resolve(ROOT, rel));
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const required = [
    'README.md',
    'docs/README.md',
    'docs/PRE-BUILD-AUDIT-02.md',
    'docs/FINAL-AGENT-REPORT.md',
    'docs/research/data-source-audit.md',
    'docs/research/api-test-results.md',
    'docs/research/technical-risks.md',
    'docs/research/ffwc-access-request-email.md',
    'docs/architecture/system-architecture.md',
    'docs/architecture/data-flow.md',
    'docs/architecture/api-contracts.md',
    'docs/architecture/design-system.md',
    'docs/architecture/dependency-compatibility.md',
    'docs/architecture/implementation-plan.md',
    'docs/delivery/test-plan.md',
    'docs/delivery/execution-checklist.md',
    'docs/delivery/demo-script.md',
    'docs/delivery/shot-list.md',
    'docs/delivery/submission-checklist.md',
    'docs/research/evidence/api-probe-latest.json',
    'docs/research/evidence/flood-api-probe-latest.json',
    'docs/research/evidence/geography-audit-latest.json',
    '.gitignore',
    '.gitleaksignore',
  ];
  for (const rel of required) check(`exists ${rel}`, await exists(rel));

  const main = JSON.parse(await readText('docs/research/evidence/api-probe-latest.json'));
  const flood = JSON.parse(await readText('docs/research/evidence/flood-api-probe-latest.json'));
  const geography = JSON.parse(await readText('docs/research/evidence/geography-audit-latest.json'));

  // Evidence sanity
  check('main probe core failures = 0', main.summary?.coreFailures?.length === 0, JSON.stringify(main.summary));
  check('main probe has 27 probes', main.summary?.probes === 27, `got ${main.summary?.probes}`);

  const cap = main.extracted?.bmdCap;
  check('CAP feed has 5 items', cap?.itemCount === 5, `got ${cap?.itemCount}`);
  check('CAP active count is 0', cap?.activeCountAtProbe === 0, `got ${cap?.activeCountAtProbe}`);
  check('CAP items have two info blocks', cap?.items?.every((item) => item.infoCount === 2), 'expected bilingual info blocks');
  check('CAP items include en-us + bn-bd', cap?.items?.every((item) => item.languages?.includes('en-us') && item.languages?.includes('bn-bd')));
  check('CAP has Bangla text', cap?.anyBanglaInfo === true);
  check('CAP has 4 alerts + 1 update', cap?.msgTypeCounts?.alert === 4 && cap?.msgTypeCounts?.update === 1, JSON.stringify(cap?.msgTypeCounts));
  const polygonCounts = (cap?.items ?? []).map((item) => item.polygonCount);
  check('CAP per-info polygon counts are not doubled', JSON.stringify(polygonCounts) === JSON.stringify([71, 313, 1, 14, 106]), JSON.stringify(polygonCounts));

  // Flood evidence
  check('flood base points tested = 8', flood.conclusions?.counts?.pointsTested === 8, `got ${flood.conclusions?.counts?.pointsTested}`);
  check('flood base cells below 1% = 6', flood.conclusions?.counts?.baseBelowOnePercentOfLocalMax === 6, `got ${flood.conclusions?.counts?.baseBelowOnePercentOfLocalMax}`);
  check('flood highest-offset base points = 2', flood.conclusions?.counts?.baseIsLocalMaxAmongTestedOffsets === 2);
  check('flood not usable at admin points', flood.conclusions?.usableAtCodAbAdminPoints === false);
  const ffwcStations = flood.ffwcLegacyComparison?.stations?.filter(Boolean) ?? [];
  check('flood probe captured 4 FFWC comparison stations', ffwcStations.length === 4, `got ${ffwcStations.length}`);

  // Geography evidence
  const levels = geography.geojson?.levels ?? {};
  check('geography levels 8/64/507', levels['1']?.featureCount === 8 && levels['2']?.featureCount === 64 && levels['3']?.featureCount === 507, JSON.stringify(Object.fromEntries(Object.entries(levels).map(([k, v]) => [k, v.featureCount]))));
  check('geography P-codes valid and unique', Object.values(levels).every((level) => level.canonicalPcodeUniqueAndValid));
  check('geography parent P-codes resolve', Object.values(levels).every((level) => level.parentPcodesResolve));
  check('geography has 12 city corporations', levels['3']?.cityCorporationCount === 12, `got ${levels['3']?.cityCorporationCount}`);
  const cw = geography.crosswalk ?? {};
  check('capital rows matched: 7/56/443', cw['1']?.capitalRows === 7 && cw['2']?.capitalRows === 56 && cw['3']?.capitalRows === 443);
  check('all 443 matched capital points inside geometry', cw['3']?.capitalPointsInsideGeometry === 443 && cw['3']?.capitalPointsOutsideGeometry === 0);
  check('missing capitals: 1/8/69', cw['1']?.missingUnitsCount === 1 && cw['2']?.missingUnitsCount === 8 && cw['3']?.missingUnitsCount === 69);
  check('duplicate admin-3 capital keys = 5', Object.keys(cw['3']?.duplicateCapitalKeys ?? {}).length === 5);
  check('bbox centre failures 2/16', cw['2']?.bboxCenterOutsideGeometryCount === 2 && cw['3']?.bboxCenterOutsideGeometryCount === 16);
  check('vertex mean failures 1/12', cw['2']?.vertexMeanOutsideGeometryCount === 1 && cw['3']?.vertexMeanOutsideGeometryCount === 12);
  check('COD-AB is sole authoritative dataset', /COD-AB Bangladesh/.test(geography.decisions?.authoritativeDataset ?? ''));

  // Documented facts / claim consistency
  const readme = await readText('README.md');
  const audit = await readText('docs/PRE-BUILD-AUDIT-02.md');
  const finalReport = await readText('docs/FINAL-AGENT-REPORT.md');
  const dataAudit = await readText('docs/research/data-source-audit.md');
  const contracts = await readText('docs/architecture/api-contracts.md');
  const risk = await readText('docs/research/technical-risks.md');

  check('README mentions Audit 02 report', readme.includes('PRE-BUILD-AUDIT-02.md'));
  check('FINAL report links Audit 02 report', finalReport.includes('[PRE-BUILD-AUDIT-02.md](PRE-BUILD-AUDIT-02.md)'));
  check('data-source-audit rejects GloFAS', dataAudit.includes('Do not integrate GloFAS into the MVP'));
  check('contracts use point-on-surface', contracts.includes('point-on-surface') && !contracts.includes("'polygon-centroid'"));
  check('contracts define resolveCapAlerts', contracts.includes('resolveCapAlerts'));
  check('contracts state latest-five is not proof', /not proof that no warnings exist nationwide|not proof that no active warning exists anywhere in Bangladesh/.test(dataAudit + '\n' + contracts));
  check('risk register includes GloFAS, CAP state, geography crosswalk, dependency, secret risks', ['R-21', 'R-22', 'R-23', 'R-24', 'R-25', 'R-26', 'R-27'].every((id) => risk.includes(`| ${id} |`)));

  const forbiddenExact = [
    ['2–626 polygons per alert', 'old doubled/incorrect CAP polygon range'],
    ['English-only content', 'CAP is bilingual en-us + bn-bd'],
    ['English-only and had no active alerts', 'old README overclaim'],
    ['A Bangla-first platform that brings verified Bangladesh weather, flood, river, air quality, earthquake and emergency information into one location-aware monitoring dashboard.', 'old one-line claim implied live river ingestion'],
  ];
  for (const [needle, why] of forbiddenExact) {
    check(`banned phrase absent: ${why}`, !readme.includes(needle) && !finalReport.includes(needle) && !dataAudit.includes(needle));
  }

  // Corrected scoring arithmetic: product-controlled is 90, achievable 69-79; owner + community separated.
  for (const [label, text] of [
    ['audit report', audit],
    ['final report', finalReport],
  ]) {
    check(`${label}: product-controlled max 90`, text.includes('max 90') || text.includes('max **90**') || text.includes('/ 90'));
    check(`${label}: product target 69–79 of 90`, text.includes('69–79 / 90') || text.includes('69–79/90') || text.includes('69–79**'));
    check(`${label}: Telegram poll separated as owner-dependent`, /owner-dependent|owner-dependent participation|Telegram poll participation/i.test(text));
    check(`${label}: community voting separated as outcome`, /community-voting outcome|Community-voting outcome|community voting/i.test(text));
    check(`${label}: no 100-point total falsely labelled 69–79`, !text.includes('69–79 / 100') && !text.includes('69–79/100'));
  }

  const passed = checks.filter((item) => item.ok).length;
  console.log(`Consistency checks: ${passed}/${checks.length} passed.`);
  if (errors.length > 0) {
    console.error(`FAILED with ${errors.length} issue(s):`);
    for (const error of errors) console.error(` - ${error}`);
    process.exitCode = 1;
  } else {
    console.log('Consistency check passed.');
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
