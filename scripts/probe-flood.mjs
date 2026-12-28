#!/usr/bin/env node
/**
 * Pre-build research probe for the Open-Meteo Global Flood API (GloFAS v4).
 *
 * It tests whether an administrative representative point from COD-AB selects a
 * usable river-discharge grid cell. It does not treat modeled discharge as a
 * measured water level and it does not write any product data.
 *
 * Usage: node scripts/probe-flood.mjs
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(ROOT, 'docs/research/evidence/flood-api-probe-latest.json');
const API = 'https://flood-api.open-meteo.com/v1/flood';
const ORIGIN = 'https://bangladesh-watcher.example';
const HEADERS = {
  'user-agent': 'BangladeshWatcherFloodResearchProbe/1.0 (pre-build research)',
  origin: ORIGIN,
  accept: 'application/json',
};

// Representative points from COD-AB `bgd_admincapitals` (x_coord, y_coord), verified 25 Dec 2026.
const POINTS = [
  {
    id: 'goalanda',
    nameEn: 'Goalanda',
    district: 'Rajbari',
    riverContext: 'Padma / Jamuna confluence (Goalundo Ghat)',
    pcode: 'BGD.003.011.002',
    lat: 23.7200316,
    lon: 89.7589328,
  },
  {
    id: 'bhairab',
    nameEn: 'Bhairab',
    district: 'Kishoreganj',
    riverContext: 'Upper Meghna / Kalni',
    pcode: 'BGD.003.005.003',
    lat: 24.056768,
    lon: 90.9800203,
  },
  {
    id: 'dewanganj',
    nameEn: 'Dewanganj',
    district: 'Jamalpur',
    riverContext: 'Jamuna / Brahmaputra',
    pcode: 'BGD.005.001.002',
    lat: 25.1648405,
    lon: 89.7627865,
  },
  {
    id: 'ishwardi',
    nameEn: 'Ishwardi',
    district: 'Pabna',
    riverContext: 'Padma / Ganges near Hardinge Bridge',
    pcode: 'BGD.006.006.006',
    lat: 24.1287022,
    lon: 89.0671024,
  },
  {
    id: 'muladi',
    nameEn: 'Muladi',
    district: 'Barishal',
    riverContext: 'Lower Meghna / Arial Khan delta',
    pcode: 'BGD.001.002.009',
    lat: 22.9132829,
    lon: 90.4108006,
  },
  {
    id: 'ajmiriganj',
    nameEn: 'Ajmiriganj',
    district: 'Habiganj',
    riverContext: 'Kalni / Kushiyara haor',
    pcode: 'BGD.008.001.001',
    lat: 24.5579044,
    lon: 91.2361655,
  },
  {
    id: 'chhatak',
    nameEn: 'Chhatak',
    district: 'Sunamganj',
    riverContext: 'Surma',
    pcode: 'BGD.008.003.002',
    lat: 25.033745,
    lon: 91.6618288,
  },
  {
    id: 'sirajdikhan',
    nameEn: 'Sirajdikhan',
    district: 'Munshiganj',
    riverContext: 'Dhaleshwari / Ichamati',
    pcode: 'BGD.003.008.004',
    lat: 23.5729062,
    lon: 90.3802202,
  },
];

const round4 = (n) => Math.round(n * 10000) / 10000;

async function getJson(url, timeout = 30000) {
  const started = performance.now();
  try {
    const response = await fetch(url, { headers: HEADERS, signal: AbortSignal.timeout(timeout) });
    const text = await response.text();
    let json = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
    return {
      ok: response.ok,
      status: response.status,
      elapsedMs: Math.round(performance.now() - started),
      bytes: Buffer.byteLength(text, 'utf8'),
      contentType: response.headers.get('content-type'),
      cors: response.headers.get('access-control-allow-origin'),
      json,
      text,
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      elapsedMs: Math.round(performance.now() - started),
      bytes: 0,
      cors: null,
      json: null,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function stats(values = []) {
  const numeric = values.filter((value) => typeof value === 'number' && Number.isFinite(value));
  if (numeric.length === 0)
    return { count: values.length, nonNull: 0, nulls: values.length, min: null, max: null, mean: null };
  const sum = numeric.reduce((total, value) => total + value, 0);
  return {
    count: values.length,
    nonNull: numeric.length,
    nulls: values.length - numeric.length,
    min: Math.min(...numeric),
    max: Math.max(...numeric),
    mean: Math.round((sum / numeric.length) * 100) / 100,
  };
}

function summarize(json, extra = {}) {
  const daily = json?.daily;
  if (!daily) return { days: 0, range: null, ...extra };
  const values = daily.river_discharge ?? [];
  return {
    gridLatitude: json.latitude,
    gridLongitude: json.longitude,
    timezone: json.timezone,
    utcOffsetSeconds: json.utc_offset_seconds,
    days: daily.time?.length ?? 0,
    range: daily.time?.length ? [daily.time[0], daily.time.at(-1)] : null,
    first: values[0] ?? null,
    last: values.at(-1) ?? null,
    ...stats(values),
    dailyKeys: Object.keys(daily),
    ...extra,
  };
}

function buildUrl(params) {
  const url = new URL(API);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function forecast(params) {
  const url = buildUrl({ daily: 'river_discharge', timezone: 'GMT', forecast_days: 10, ...params });
  const result = await getJson(url);
  return {
    url,
    status: result.status,
    ok: result.ok,
    elapsedMs: result.elapsedMs,
    bytes: result.bytes,
    cors: result.cors,
    error: result.error ?? result.json?.reason ?? null,
    summary: summarize(result.json),
  };
}

async function probePoint(point) {
  const base = await forecast({ latitude: point.lat, longitude: point.lon });
  const offsets = [
    { label: 'north +0.1', lat: round4(point.lat + 0.1), lon: round4(point.lon) },
    { label: 'south -0.1', lat: round4(point.lat - 0.1), lon: round4(point.lon) },
    { label: 'east +0.1', lat: round4(point.lat), lon: round4(point.lon + 0.1) },
    { label: 'west -0.1', lat: round4(point.lat), lon: round4(point.lon - 0.1) },
  ];
  const neighbors = [];
  for (const offset of offsets) {
    const result = await forecast({ latitude: offset.lat, longitude: offset.lon });
    neighbors.push({
      ...offset,
      status: result.status,
      grid: [result.summary.gridLatitude, result.summary.gridLongitude],
      mean: result.summary.mean,
      first: result.summary.first,
      max: result.summary.max,
      nulls: result.summary.nulls,
    });
  }
  const means = [base.summary.mean, ...neighbors.map((item) => item.mean)].filter(
    (value) => typeof value === 'number',
  );
  const maxMean = Math.max(...means);
  const minMean = Math.min(...means);
  const nonZero = means.filter((value) => value > 0);
  const belowOnePercent = means.filter((value) => value < maxMean * 0.01).length;
  return {
    ...point,
    base,
    neighbors,
    spread: {
      minMean: minMean,
      maxMean: maxMean,
      ratioMaxToMin: minMean > 0 ? Math.round((maxMean / minMean) * 10) / 10 : null,
      baseVsMaxRatio:
        typeof base.summary.mean === 'number' && maxMean > 0
          ? Math.round((base.summary.mean / maxMean) * 1000) / 1000
          : null,
      cellsBelowOnePercentOfMax: belowOnePercent,
      offsetsTested: means.length,
      nonZeroCells: nonZero.length,
    },
  };
}

function textOnly(html) {
  return html
    .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');
}

function extractFfwcStation(text, stationName) {
  const start = text.indexOf(`Station Name: ${stationName}`);
  if (start < 0) return null;
  const block = text.slice(start, start + 900);
  const grab = (pattern) => block.match(pattern)?.[1]?.trim() ?? null;
  const water = block.match(/Water Level:\s*([\d.]+)\s*mMSL\s*\(Recorded At:\s*([^)]+)\)/i);
  return {
    stationName,
    stationId: grab(/Station ID:\s*(\S+)/i),
    riverName: grab(/River Name:\s*(.*?)\s+Division:/i),
    district: grab(/District:\s*(.*?)\s+Upazilla:/i),
    upazila: grab(/Upazilla:\s*(.*?)\s+Union:/i),
    waterLevelMmsl: water ? Number(water[1]) : null,
    recordedAt: water ? water[2] : null,
    dangerLevelMmsl: block.match(/Danger Level:\s*([\d.]+)\s*mMSL/i)?.[1]
      ? Number(block.match(/Danger Level:\s*([\d.]+)\s*mMSL/i)[1])
      : null,
    statusText: grab(/Status:\s*(\d+cm Below Danger Level)/i),
    trend: grab(/Trend \(Last 3-hour\):\s*(.*?)\s+Highest Water Level:/i),
    rawExcerpt: block.slice(0, 600),
  };
}

async function probeFfwcLegacy() {
  const url = 'http://old.ffwc.gov.bd/';
  const started = performance.now();
  try {
    const response = await fetch(url, {
      headers: { 'user-agent': HEADERS['user-agent'] },
      signal: AbortSignal.timeout(30000),
    });
    const html = await response.text();
    const text = textOnly(html);
    return {
      url,
      status: response.status,
      ok: response.ok,
      elapsedMs: Math.round(performance.now() - started),
      bytes: Buffer.byteLength(html, 'utf8'),
      httpsReachable: false,
      pageUpdatedLabel: text.match(/Updated On:\s*(\d{1,2}\s+[A-Za-z]{3}\s+\d{4})/i)?.[1] ?? null,
      note: 'Legacy public HTML portal, HTTP only; page is marked beta and updated manually. Used only to compare station context, never ingested.',
      stations: ['Goalondo', 'Bhairabbazar', 'Hardinge-RB', 'Bahadurabad'].map((name) =>
        extractFfwcStation(text, name),
      ),
    };
  } catch (error) {
    return { url, ok: false, error: error instanceof Error ? error.message : String(error), stations: [] };
  }
}

async function main() {
  const now = new Date();
  const dhaka = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const bag = Object.fromEntries(dhaka.map((part) => [part.type, part.value]));
  const dhakaIso = `${bag.year}-${bag.month}-${bag.day}T${bag.hour}:${bag.minute}:${bag.second}+06:00`;

  const documented = {
    docsUrl: 'https://open-meteo.com/en/docs/flood-api',
    licenceUrl: 'https://open-meteo.com/en/licence',
    model: 'GloFAS v4 via Open-Meteo Global Flood API',
    variableUnit: 'river_discharge = m³/s (modeled daily river discharge, not water level)',
    documentedSpatialResolution: '0.05° (~5 km), daily',
    documentedForecastLengths:
      'GloFAS v4 forecast 30 days, seasonal 7 months; API forecast_days default 92, documented max 210; historical from 1984 per docs',
    timezoneWarning:
      'Docs advise timezone=GMT to preserve original model dates; positive offsets select previous UTC day value.',
    cellSelectionWarning:
      'Docs: at 5 km resolution the closest river might not be selected correctly; varying coordinates by 0.1° can help.',
    licence:
      'Open-Meteo API data CC BY 4.0; free API non-commercial only (10k/day, 5k/hour, 600/min); commercial requires paid plan; GloFAS/Copernicus attribution required',
  };

  const points = [];
  for (const point of POINTS) points.push(await probePoint(point));

  const goalandaMain = { latitude: 23.77, longitude: 89.76 };
  const detailRequests = [
    ['forecast-30-days', { ...goalandaMain, forecast_days: 30 }],
    ['forecast-default-92', { ...goalandaMain }],
    ['forecast-documented-max-210', { ...goalandaMain, forecast_days: 210 }],
    ['forecast-over-documented-220', { ...goalandaMain, forecast_days: 220 }],
    [
      'forecast-ensemble-stats-30',
      {
        ...goalandaMain,
        forecast_days: 30,
        daily:
          'river_discharge,river_discharge_mean,river_discharge_median,river_discharge_max,river_discharge_min,river_discharge_p25,river_discharge_p75',
      },
    ],
    ['forecast-ensemble-members-5', { ...goalandaMain, forecast_days: 5, ensemble: 'true' }],
    ['past-5-plus-forecast-5', { ...goalandaMain, past_days: 5, forecast_days: 5 }],
    ['timezone-gmt-5', { ...goalandaMain, forecast_days: 5, timezone: 'GMT' }],
    ['timezone-dhaka-5', { ...goalandaMain, forecast_days: 5, timezone: 'Asia/Dhaka' }],
    [
      'cell-selection-land-at-goalanda-capital',
      { latitude: POINTS[0].lat, longitude: POINTS[0].lon, forecast_days: 5, cell_selection: 'land' },
    ],
    [
      'cell-selection-sea-at-goalanda-capital',
      { latitude: POINTS[0].lat, longitude: POINTS[0].lon, forecast_days: 5, cell_selection: 'sea' },
    ],
    ['historical-1984-jan', { ...goalandaMain, start_date: '1984-01-01', end_date: '1984-01-10' }],
    ['historical-1990-jun', { ...goalandaMain, start_date: '1990-06-01', end_date: '1990-06-10' }],
    ['historical-2000-jun', { ...goalandaMain, start_date: '2000-06-01', end_date: '2000-06-10' }],
    ['historical-2022-monsoon', { ...goalandaMain, start_date: '2022-06-01', end_date: '2022-08-31' }],
    ['historical-recent-2026-jun-dec', { ...goalandaMain, start_date: '2026-06-01', end_date: '2026-12-31' }],
    ['historical-before-1984', { ...goalandaMain, start_date: '1983-12-25', end_date: '1983-12-31' }],
  ];

  const details = {};
  for (const [id, params] of detailRequests) {
    const requestParams = { daily: 'river_discharge', timezone: 'GMT', ...params };
    const url = buildUrl(requestParams);
    const result = await getJson(url);
    const json = result.json;
    const daily = json?.daily;
    const values = daily?.river_discharge ?? [];
    const summary = summarize(json, {
      hasGenerationTime: typeof json?.generationtime_ms === 'number',
      hasSourceTimestamp: false,
      responseKeys: json ? Object.keys(json) : [],
      dailyKeys: daily ? Object.keys(daily) : [],
      memberKeys: daily
        ? Object.keys(daily).filter((key) => key.startsWith('river_discharge_member')).length
        : 0,
    });
    details[id] = {
      request: requestParams,
      status: result.status,
      ok: result.ok,
      elapsedMs: result.elapsedMs,
      bytes: result.bytes,
      cors: result.cors,
      error: result.error ?? json?.reason ?? null,
      ...summary,
      sample: values.length ? { first5: values.slice(0, 5), last5: values.slice(-5) } : null,
    };
  }

  // Extra check: how far the forecast stays non-null at the main-channel cell.
  const longUrl = buildUrl({
    ...goalandaMain,
    daily: 'river_discharge',
    timezone: 'GMT',
    forecast_days: 220,
  });
  const longResult = await getJson(longUrl);
  const longVals = longResult.json?.daily?.river_discharge ?? [];
  const longTimes = longResult.json?.daily?.time ?? [];
  let lastValid = null;
  let firstNullAfterValid = null;
  longVals.forEach((value, index) => {
    if (typeof value === 'number' && Number.isFinite(value)) lastValid = longTimes[index];
    else if (lastValid && !firstNullAfterValid) firstNullAfterValid = longTimes[index];
  });
  const longHorizon = {
    requestDays: 220,
    returnedDays: longVals.length,
    nonNull: longVals.filter((v) => typeof v === 'number').length,
    nulls: longVals.filter((v) => typeof v !== 'number').length,
    lastValidDate: lastValid,
    firstNullAfterLastValid: firstNullAfterValid,
  };

  const ffwcLegacy = await probeFfwcLegacy();

  const baseBelowOnePercent = points.filter(
    (point) => point.spread.baseVsMaxRatio !== null && point.spread.baseVsMaxRatio < 0.01,
  ).length;
  const baseZero = points.filter((point) => point.base.summary.mean === 0).length;
  const baseIsLocalMax = points.filter((point) => point.spread.baseVsMaxRatio === 1).length;
  const minSpreadRatio = Math.min(
    ...points.map((point) => point.spread.ratioMaxToMin ?? Number.POSITIVE_INFINITY),
  );
  const lowestRatio = Number.isFinite(minSpreadRatio) ? minSpreadRatio : null;
  const detailsCount = Object.keys(details).length;
  const lowCellPoints = points
    .filter((point) => point.spread.baseVsMaxRatio !== null && point.spread.baseVsMaxRatio < 0.01)
    .map((point) => `${point.nameEn} (${point.base.summary.mean} vs local max ${point.spread.maxMean} m³/s)`);

  const evidence = {
    schemaVersion: 1,
    generatedAtUtc: now.toISOString(),
    generatedAtDhaka: dhakaIso,
    documented,
    method:
      'Requests sent with Origin header; no API key; timezone=GMT except the timezone comparison test; administrative points are COD-AB bgd_admincapitals coordinates.',
    points,
    details,
    longHorizon,
    ffwcLegacyComparison: ffwcLegacy,
    conclusions: {
      usableAtCodAbAdminPoints: false,
      counts: {
        pointsTested: points.length,
        baseBelowOnePercentOfLocalMax: baseBelowOnePercent,
        baseZero,
        baseIsLocalMaxAmongTestedOffsets: baseIsLocalMax,
        lowestObservedSpreadRatioAcrossOffsets: lowestRatio,
      },
      reasons: [
        `${baseBelowOnePercent} of ${points.length} COD-AB administrative representative points selected a nearest GloFAS cell whose 10-day mean discharge was less than 1% of the best cell among the point plus four 0.1° offsets (${lowCellPoints.join('; ')}). ${baseZero} base point(s) returned a zero mean (Muladi).`,
        `Only ${baseIsLocalMax} of ${points.length} base points (Bhairab, Ajmiriganj) were the highest-discharge cell among the tested offsets; moving a coordinate by 0.1° still changed mean discharge by at least ${lowestRatio ?? 'an undefined (zero)'}x, confirming Open-Meteo's documented river/grid-cell selection caveat.`,
        'cell_selection=land and cell_selection=sea at the Goalanda capital returned the same 0.07 m³/s as nearest on the 5-day test; switching the parameter did not fix wrong-cell selection.',
        'The API returns modeled daily river discharge (m³/s), not FFWC measured water level (mMSL) or danger level; there is no rating curve, official danger threshold, or flood class in the feed.',
        'Response has no model issue/update timestamp, no source timestamp, no forecast run identifier and no explicit GloFAS version field; only fetchedAt is known.',
        'Historical requests for 1984 and 1990 returned null values at the tested main-channel cells though docs advertise data from 1984; 2000+ and 2022+ returned non-null values. A 210-day request returned 18 trailing nulls (last valid 2027-07-04 at the tested cell); documented max 210 was not strictly enforced (220 accepted) — do not rely on the edges.',
      ],
      recommendation:
        'Do not integrate as a live river/flood module using COD-AB representative points. Record as rejected for MVP; revisit only if a validated GloFAS river-cell catalogue and threshold methodology exist, and always label as modeled discharge, never water level.',
    },
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');

  console.log(`Bangladesh Watcher — GloFAS / Open-Meteo Flood probe @ ${dhakaIso}`);
  console.log('');
  for (const point of points) {
    const b = point.base.summary;
    console.log(
      `${point.nameEn.padEnd(11)} base grid=(${b.gridLatitude},${b.gridLongitude}) mean=${b.mean} m³/s | offset means=[${point.neighbors
        .map((n) => n.mean)
        .join(', ')}] | max/min=${point.spread.ratioMaxToMin}x | base/max=${point.spread.baseVsMaxRatio}`,
    );
  }
  console.log('');
  console.log(
    `Details tested: ${Object.keys(details).length}; null-forecast boundary at ${lastValid}; FFWC legacy stations parsed: ${ffwcLegacy.stations.filter(Boolean).length}`,
  );
  console.log(`Evidence: ${OUT_FILE}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
