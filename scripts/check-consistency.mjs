#!/usr/bin/env node
/**
 * Lightweight architecture/documentation consistency check for pre-build and build week.
 * Compares key documented facts against evidence JSON and rejects known overclaims.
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
    'docs/PRE-BUILD-FINAL-CLOSEOUT.md',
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
    'docs/delivery/cap-state-machine-test-spec.md',
    'docs/delivery/build-readiness.md',
    'docs/delivery/execution-checklist.md',
    'docs/delivery/demo-script.md',
    'docs/delivery/shot-list.md',
    'docs/delivery/submission-checklist.md',
    'docs/research/evidence/api-probe-latest.json',
    'docs/research/evidence/flood-api-probe-latest.json',
    'docs/research/evidence/geography-audit-latest.json',
    'docs/research/evidence/geography-reconciliation-latest.json',
    'docs/research/evidence/security-audit-2026-12-25.json',
    '.gitignore',
    '.gitleaksignore',
    '.gitleaks.toml',
  ];
  for (const rel of required) check(`exists ${rel}`, await exists(rel));

  const main = JSON.parse(await readText('docs/research/evidence/api-probe-latest.json'));
  const flood = JSON.parse(await readText('docs/research/evidence/flood-api-probe-latest.json'));
  const geography = JSON.parse(await readText('docs/research/evidence/geography-audit-latest.json'));
  const reconciliation = JSON.parse(
    await readText('docs/research/evidence/geography-reconciliation-latest.json'),
  );
  const security = JSON.parse(await readText('docs/research/evidence/security-audit-2026-12-25.json'));

  // Evidence sanity
  check(
    'main probe core failures = 0',
    main.summary?.coreFailures?.length === 0,
    JSON.stringify(main.summary),
  );
  check('main probe has 27 probes', main.summary?.probes === 27, `got ${main.summary?.probes}`);

  const cap = main.extracted?.bmdCap;
  check('CAP feed has 5 items', cap?.itemCount === 5, `got ${cap?.itemCount}`);
  check('CAP active count is 0', cap?.activeCountAtProbe === 0, `got ${cap?.activeCountAtProbe}`);
  check(
    'CAP items have two info blocks',
    cap?.items?.every((item) => item.infoCount === 2),
    'expected bilingual info blocks',
  );
  check(
    'CAP items include en-us + bn-bd',
    cap?.items?.every((item) => item.languages?.includes('en-us') && item.languages?.includes('bn-bd')),
  );
  check('CAP has Bangla text', cap?.anyBanglaInfo === true);
  check(
    'CAP has 4 alerts + 1 update',
    cap?.msgTypeCounts?.alert === 4 && cap?.msgTypeCounts?.update === 1,
    JSON.stringify(cap?.msgTypeCounts),
  );
  const polygonCounts = (cap?.items ?? []).map((item) => item.polygonCount);
  check(
    'CAP per-info polygon counts are not doubled',
    JSON.stringify(polygonCounts) === JSON.stringify([71, 313, 1, 14, 106]),
    JSON.stringify(polygonCounts),
  );

  // Flood evidence
  check(
    'flood base points tested = 8',
    flood.conclusions?.counts?.pointsTested === 8,
    `got ${flood.conclusions?.counts?.pointsTested}`,
  );
  check(
    'flood base cells below 1% = 6',
    flood.conclusions?.counts?.baseBelowOnePercentOfLocalMax === 6,
    `got ${flood.conclusions?.counts?.baseBelowOnePercentOfLocalMax}`,
  );
  check(
    'flood highest-offset base points = 2',
    flood.conclusions?.counts?.baseIsLocalMaxAmongTestedOffsets === 2,
  );
  check('flood not usable at admin points', flood.conclusions?.usableAtCodAbAdminPoints === false);
  const ffwcStations = flood.ffwcLegacyComparison?.stations?.filter(Boolean) ?? [];
  check(
    'flood probe captured 4 FFWC comparison stations',
    ffwcStations.length === 4,
    `got ${ffwcStations.length}`,
  );

  // Geography evidence (initial audit)
  const levels = geography.geojson?.levels ?? {};
  check(
    'geography levels 8/64/507',
    levels['1']?.featureCount === 8 && levels['2']?.featureCount === 64 && levels['3']?.featureCount === 507,
  );
  check(
    'geography P-codes valid and unique',
    Object.values(levels).every((level) => level.canonicalPcodeUniqueAndValid),
  );
  check(
    'geography parent P-codes resolve',
    Object.values(levels).every((level) => level.parentPcodesResolve),
  );
  check(
    'geography has 12 city corporations',
    levels['3']?.cityCorporationCount === 12,
    `got ${levels['3']?.cityCorporationCount}`,
  );

  // Exact geography reconciliation
  const recLevels = reconciliation.levels ?? {};
  const expectLevels = {
    1: {
      total: 8,
      uniqueSrc: 8,
      capRows: 7,
      uniqueCap: 7,
      matched: 7,
      missing: 1,
      dupKeys: 0,
      invalid: 0,
      inside: 7,
      unexplained: 0,
      accepted: 7,
      fallback: 1,
    },
    2: {
      total: 64,
      uniqueSrc: 64,
      capRows: 56,
      uniqueCap: 56,
      matched: 56,
      missing: 8,
      dupKeys: 0,
      invalid: 0,
      inside: 56,
      unexplained: 0,
      accepted: 56,
      fallback: 8,
    },
    3: {
      total: 507,
      uniqueSrc: 507,
      capRows: 443,
      uniqueCap: 438,
      matched: 443,
      missing: 69,
      dupKeys: 5,
      invalid: 0,
      inside: 443,
      unexplained: 0,
      accepted: 433,
      fallback: 74,
    },
  };
  for (const [level, e] of Object.entries(expectLevels)) {
    const r = recLevels[level] ?? {};
    check(
      `reconcile L${level} total/uniqueSrc`,
      r.totalFeatures === e.total && r.uniqueFeatureSourceIds === e.uniqueSrc,
      JSON.stringify({ total: r.totalFeatures, unique: r.uniqueFeatureSourceIds }),
    );
    check(
      `reconcile L${level} capital rows/unique keys`,
      r.capitalRowsForLevel === e.capRows && r.uniqueCapitalSourceKeys === e.uniqueCap,
      JSON.stringify({ rows: r.capitalRowsForLevel, uniqueKeys: r.uniqueCapitalSourceKeys }),
    );
    check(
      `reconcile L${level} matched/missing`,
      r.matchedCapitalRows === e.matched && r.missingCoordinateRecords === e.missing,
      JSON.stringify({ matched: r.matchedCapitalRows, missing: r.missingCoordinateRecords }),
    );
    check(
      `reconcile L${level} dup/invalid/inside/unexplained`,
      r.duplicateSourceIdKeys === e.dupKeys &&
        r.invalidGeometryCount === e.invalid &&
        r.pointsVerifiedInsidePolygons === e.inside &&
        r.unexplainedUnmatchedCapitalKeys === e.unexplained,
      JSON.stringify({
        dup: r.duplicateSourceIdKeys,
        invalid: r.invalidGeometryCount,
        inside: r.pointsVerifiedInsidePolygons,
        unexplained: r.unexplainedUnmatchedCapitalKeys,
      }),
    );
    check(
      `reconcile L${level} accepted+fallback=total`,
      r.acceptedSingleCapitalUnits === e.accepted &&
        r.fallbackUnitsTotal === e.fallback &&
        r.acceptedSingleCapitalUnits + r.fallbackUnitsTotal === e.total,
      JSON.stringify({ accepted: r.acceptedSingleCapitalUnits, fallback: r.fallbackUnitsTotal }),
    );
    check(
      `reconcile L${level} capital rows classified`,
      r.capitalRowsClassification?.sumEqualsCapitalRows === true,
    );
  }
  const tot = reconciliation.totalsAdm1ToAdm3 ?? {};
  check(
    'reconcile totals 579/506/78/5/0/506/0/496/83',
    tot.totalFeatures === 579 &&
      tot.matchedCapitalRows === 506 &&
      tot.missingCoordinateRecords === 78 &&
      tot.duplicateSourceIdKeys === 5 &&
      tot.duplicateExtraRows === 5 &&
      tot.invalidGeometryCount === 0 &&
      tot.pointsVerifiedInsidePolygons === 506 &&
      tot.unexplainedUnmatchedCapitalKeys === 0 &&
      tot.acceptedSingleCapitalUnits === 496 &&
      tot.fallbackUnitsTotal === 83,
    JSON.stringify(tot),
  );
  const ex = reconciliation.explanationOf443?.admin3Breakdown ?? {};
  check(
    '443 reconciliation: 433 + 5 + 69 = 507',
    ex.unitsWithSingleCapitalRowAccepted === 433 &&
      ex.unitsWithDuplicateCapitalRowsFallback === 5 &&
      ex.unitsWithNoCapitalRowFallback === 69 &&
      ex.unitsWithSingleCapitalRowAccepted +
        ex.unitsWithDuplicateCapitalRowsFallback +
        ex.unitsWithNoCapitalRowFallback ===
        507,
  );
  check(
    '443 reconciliation rows: 433 + 10 = 443',
    ex.capitalRowsTotal === 443 &&
      ex.uniqueAdmin3UnitsWithAnyCapitalRow === 438 &&
      ex.duplicateExtraRows === 5 &&
      ex.rowsInsidePolygons === 443,
  );
  check(
    'all fallback representative points validated inside',
    reconciliation.pointOnSurfaceCheck?.fallbackUnits === 83 &&
      reconciliation.pointOnSurfaceCheck?.fallbackInsideGeometry === 83 &&
      reconciliation.pointOnSurfaceCheck?.fallbackOutsideGeometry === 0,
  );
  check(
    'capital XLSX and GeoJSON layers align',
    reconciliation.capitalLayers?.xlsxCapitalDataRows === 507 &&
      reconciliation.capitalLayers?.geojsonCapitalFeatures === 507 &&
      reconciliation.capitalLayers?.xlsxAndGeoJsonKeyCountersEqual === true &&
      reconciliation.capitalLayers?.coordinateMismatchesBetweenXlsxAndGeoJson === 0,
  );
  check(
    'duplicateAdmin3Units lists 5 named units',
    reconciliation.duplicateAdmin3Units?.length === 5 &&
      ['Fatikchhari', 'Gazipur Sadar', 'Kalihati', 'Dighalia', 'Bera'].every((name) =>
        reconciliation.duplicateAdmin3Units.some((unit) => unit.name === name),
      ),
  );

  // Security disposition
  check(
    'security: current tree 0, history 1, expired accepted 1',
    security.findingsSummary?.currentTreeFindings === 0 &&
      security.findingsSummary?.historicalFindings === 1 &&
      security.findingsSummary?.expiredAcceptedFindings === 1,
  );
  check(
    'security: exactly two ignored fingerprints',
    security.findingsSummary?.explicitlyIgnoredFingerprints?.length === 2,
  );
  const sec01 = security.findings?.find((f) => f.id === 'SEC-01');
  check(
    'SEC-01 both committed URLs expired + 403 AccessDenied',
    sec01?.commits?.length === 2 &&
      sec01.commits.every(
        (c) => c.expired === true && c.httpGetAtCloseout === 403 && c.httpErrorCode === 'AccessDenied',
      ),
  );
  check(
    'SEC-01 expiries 05:45:48Z and 06:43:50Z',
    sec01?.commits?.some((c) => c.expiresUtc === '2026-12-25T05:45:48Z') &&
      sec01?.commits?.some((c) => c.expiresUtc === '2026-12-25T06:43:50Z'),
  );
  check(
    'SEC-01 no confidential object metadata + rewrite not necessary',
    sec01?.objectMetadataAssessment?.containsConfidentialObjectMetadata === false &&
      sec01?.historyRewriteNecessary === false,
  );
  check(
    'security: no other credential findings in history',
    security.findingsSummary?.otherCredentialFindingsInHistory === 0 &&
      security.checks?.keenableKeyInRepoOrHistory === false &&
      security.checks?.ffwcInternalHeaderLiteralInRepoOrHistory === false,
  );

  // Documented facts / claim consistency
  const readme = await readText('README.md');
  const audit = await readText('docs/PRE-BUILD-AUDIT-02.md');
  const closeout = await readText('docs/PRE-BUILD-FINAL-CLOSEOUT.md');
  const finalReport = await readText('docs/FINAL-AGENT-REPORT.md');
  const dataAudit = await readText('docs/research/data-source-audit.md');
  const contracts = await readText('docs/architecture/api-contracts.md');
  const capSpec = await readText('docs/delivery/cap-state-machine-test-spec.md');
  const readiness = await readText('docs/delivery/build-readiness.md');
  const risk = await readText('docs/research/technical-risks.md');

  check('README mentions Final Closeout report', readme.includes('PRE-BUILD-FINAL-CLOSEOUT.md'));
  check(
    'FINAL report links Final Closeout report',
    finalReport.includes('[PRE-BUILD-FINAL-CLOSEOUT.md](PRE-BUILD-FINAL-CLOSEOUT.md)'),
  );
  check(
    'docs/README links Final Closeout report',
    (await readText('docs/README.md')).includes('PRE-BUILD-FINAL-CLOSEOUT.md'),
  );
  check('data-source-audit rejects GloFAS', dataAudit.includes('Do not integrate GloFAS into the MVP'));
  check(
    'contracts use point-on-surface',
    contracts.includes('point-on-surface') && !contracts.includes("'polygon-centroid'"),
  );
  check(
    'contracts define resolveCapAlerts + unresolved/ambiguous buckets',
    contracts.includes('resolveCapAlerts') &&
      contracts.includes('unresolvedReferences') &&
      contracts.includes('ambiguousDuplicates'),
  );
  check(
    'contracts forbid confirming reference-incomplete Update',
    /Update can be `active_confirmed` only when it has at least one reference/.test(contracts),
  );
  check(
    'risk register includes R-21..R-27',
    ['R-21', 'R-22', 'R-23', 'R-24', 'R-25', 'R-26', 'R-27'].every((id) => risk.includes(`| ${id} |`)),
  );

  const forbiddenExact = [
    ['2–626 polygons per alert', 'old doubled/incorrect CAP polygon range'],
    ['English-only content', 'CAP is bilingual en-us + bn-bd'],
    ['English-only and had no active alerts', 'old README overclaim'],
    [
      'A Bangla-first platform that brings verified Bangladesh weather, flood, river, air quality, earthquake and emergency information into one location-aware monitoring dashboard.',
      'old one-line claim implied live river ingestion',
    ],
    ['69–79 / 100', 'old scoring arithmetic mixing controlled/owner/outcome'],
    ['69–79/100', 'old scoring arithmetic mixing controlled/owner/outcome'],
  ];
  for (const [needle, why] of forbiddenExact) {
    check(
      `banned phrase absent: ${why}`,
      !readme.includes(needle) &&
        !finalReport.includes(needle) &&
        !dataAudit.includes(needle) &&
        !closeout.includes(needle),
    );
  }

  // Corrected scoring arithmetic
  for (const [label, text] of [
    ['audit report', audit],
    ['final report', finalReport],
    ['closeout report', closeout],
  ]) {
    check(
      `${label}: product-controlled max 90`,
      text.includes('max 90') || text.includes('max **90**') || text.includes('/ 90'),
    );
    check(
      `${label}: product target 69–79 of 90`,
      text.includes('69–79 / 90') || text.includes('69–79/90') || text.includes('69–79**'),
    );
    check(
      `${label}: Telegram poll separated as owner-dependent`,
      /owner-dependent|owner-dependent participation|Telegram poll participation/i.test(text),
    );
    check(
      `${label}: community voting separated as outcome`,
      /community-voting outcome|Community-voting outcome|community voting/i.test(text),
    );
  }

  // CAP final specification coverage
  const capScenarios = [
    'Active official alert',
    'Expired alert',
    'Future effective time',
    'Cancelled alert',
    'Updated alert',
    'Superseded alert',
    'Missing reference',
    'Stale feed',
    'Offline feed',
    'Invalid XML',
    'Duplicate message',
    'Non-public message',
    'Test/exercise message',
    'Multiple language info blocks',
    'Missing expiry',
  ];
  for (const scenario of capScenarios)
    check(`CAP spec covers: ${scenario}`, capSpec.toLowerCase().includes(scenario.toLowerCase()));
  for (let i = 1; i <= 27; i += 1) {
    const id = `CAP-SM-${String(i).padStart(2, '0')}`;
    check(`CAP spec contains ${id}`, capSpec.includes(id));
  }
  check(
    'CAP spec forbids confirming reference-incomplete Update',
    /never `active_confirmed`/.test(capSpec) && /reference-incomplete/i.test(capSpec),
  );
  check(
    'CAP spec references outside latest five cause no state change',
    /no state change/i.test(capSpec) && /unresolvedReferences/.test(capSpec),
  );

  // Build readiness coverage
  for (const phrase of [
    'P0',
    'P1',
    'P2',
    'Node 24',
    '24.24.0',
    'Deployment access requirements',
    'API probe commands',
    'Testing commands',
    'Emergency fallback plan',
    'Dependency version compatibility',
  ]) {
    check(`build-readiness covers: ${phrase}`, readiness.toLowerCase().includes(phrase.toLowerCase()));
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
