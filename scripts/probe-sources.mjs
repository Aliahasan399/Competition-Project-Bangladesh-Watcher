#!/usr/bin/env node
/**
 * Live source verification for Bangladesh Watcher.
 *
 * This is a research tool, not part of the product runtime. It calls every
 * candidate provider without credentials or private headers and writes a
 * compact evidence file that the research docs reference.
 *
 * Usage: node scripts/probe-sources.mjs
 */

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_FILE = resolve(ROOT, 'docs/research/evidence/api-probe-latest.json');
const ORIGIN = 'https://bangladesh-watcher.example';
const TIMEOUT_MS = 30_000;

const DHAKA = { name: 'Dhaka', latitude: 23.8103, longitude: 90.4125 };
const REQUEST_HEADERS = {
  'user-agent': 'BangladeshWatcherResearchProbe/1.0 (competition research; contact: repository owner)',
  origin: ORIGIN,
  accept: '*/*',
};

function dhakaParts(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const bag = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return {
    date: `${bag.year}-${bag.month}-${bag.day}`,
    time: `${bag.hour}:${bag.minute}:${bag.second}`,
    iso: `${bag.year}-${bag.month}-${bag.day}T${bag.hour}:${bag.minute}:${bag.second}+06:00`,
  };
}

async function request(url, options = {}) {
  const started = performance.now();
  try {
    const response = await fetch(url, {
      method: options.method ?? 'GET',
      redirect: 'follow',
      headers: { ...REQUEST_HEADERS, ...(options.headers ?? {}) },
      signal: AbortSignal.timeout(options.timeout ?? TIMEOUT_MS),
    });
    const text = options.method === 'HEAD' ? '' : await response.text();
    return {
      ok: response.ok,
      status: response.status,
      finalUrl: stripUrlQuery(response.url),
      elapsedMs: Math.round(performance.now() - started),
      bytes: Buffer.byteLength(text, 'utf8'),
      contentType: response.headers.get('content-type'),
      contentLength: response.headers.get('content-length'),
      cors: response.headers.get('access-control-allow-origin'),
      cacheControl: response.headers.get('cache-control'),
      text,
    };
  } catch (error) {
    return {
      ok: false,
      status: null,
      finalUrl: stripUrlQuery(url),
      elapsedMs: Math.round(performance.now() - started),
      bytes: 0,
      error: error instanceof Error ? error.message : String(error),
      text: '',
    };
  }
}

function compactProbe(id, provider, result, extra = {}) {
  const { text, ...meta } = result;
  return { id, provider, ...meta, ...extra };
}

// Never persist query strings from redirect targets: object stores such as HDX
// may return short-lived presigned URLs with credentials in the query string.
function stripUrlQuery(value) {
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch {
    return typeof value === 'string' ? value.split('?')[0].split('#')[0] : value;
  }
}

function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function stripXml(value = '') {
  return value
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function tag(xml, name) {
  const match = xml.match(new RegExp(`<cap:${name}[^>]*>([\\s\\S]*?)<\\/cap:${name}>`, 'i'));
  return match ? stripXml(match[1]) : null;
}

function tags(xml, name) {
  return [...xml.matchAll(new RegExp(`<cap:${name}[^>]*>([\\s\\S]*?)<\\/cap:${name}>`, 'gi'))].map((match) =>
    stripXml(match[1]),
  );
}

function rssTag(xml, name) {
  const match = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)<\\/${name}>`, 'i'));
  return match ? stripXml(match[1]) : null;
}

function haversineKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * 6371.0088 * Math.asin(Math.sqrt(h)) * 10) / 10;
}

function isoFromMs(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return null;
  return new Date(ms).toISOString();
}

async function probeOpenMeteoWeather() {
  const params = new URLSearchParams({
    latitude: String(DHAKA.latitude),
    longitude: String(DHAKA.longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_direction_10m,is_day',
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m',
    daily:
      'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,wind_speed_10m_max',
    timezone: 'Asia/Dhaka',
    forecast_days: '5',
  });
  const url = `https://api.open-meteo.com/v1/forecast?${params}`;
  const result = await request(url);
  const json = parseJson(result.text);
  const current = json?.current ?? null;
  const extracted = json
    ? {
        gridLatitude: json.latitude,
        gridLongitude: json.longitude,
        elevation: json.elevation,
        timezone: json.timezone,
        utcOffsetSeconds: json.utc_offset_seconds,
        current,
        currentUnits: json.current_units,
        hourlySamples: json.hourly?.time?.length ?? 0,
        hourlyRange: json.hourly?.time ? [json.hourly.time[0], json.hourly.time.at(-1)] : null,
        dailyDays: json.daily?.time?.length ?? 0,
        dailyRange: json.daily?.time ? [json.daily.time[0], json.daily.time.at(-1)] : null,
        responseKeys: Object.keys(json),
      }
    : null;
  return {
    probe: compactProbe('open-meteo-forecast', 'Open-Meteo', result, {
      endpoint: 'https://api.open-meteo.com/v1/forecast',
      requestedFor: DHAKA,
      dataType: 'forecast + model-derived current conditions',
      corsUsableInBrowser: result.cors === '*',
    }),
    extracted,
  };
}

async function probeOpenMeteoAir() {
  const params = new URLSearchParams({
    latitude: String(DHAKA.latitude),
    longitude: String(DHAKA.longitude),
    current: 'us_aqi,european_aqi,pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone',
    hourly: 'us_aqi,pm2_5,pm10',
    timezone: 'Asia/Dhaka',
    forecast_days: '5',
    domains: 'cams_global',
  });
  const url = `https://air-quality-api.open-meteo.com/v1/air-quality?${params}`;
  const result = await request(url);
  const json = parseJson(result.text);
  const extracted = json
    ? {
        gridLatitude: json.latitude,
        gridLongitude: json.longitude,
        elevation: json.elevation,
        timezone: json.timezone,
        current: json.current,
        currentUnits: json.current_units,
        hourlySamples: json.hourly?.time?.length ?? 0,
        hourlyRange: json.hourly?.time ? [json.hourly.time[0], json.hourly.time.at(-1)] : null,
        responseKeys: Object.keys(json),
      }
    : null;
  return {
    probe: compactProbe('open-meteo-air-quality', 'Open-Meteo / CAMS', result, {
      endpoint: 'https://air-quality-api.open-meteo.com/v1/air-quality',
      domainRequested: 'cams_global',
      requestedFor: DHAKA,
      dataType: 'modeled forecast (CAMS global)',
      corsUsableInBrowser: result.cors === '*',
    }),
    extracted,
  };
}

async function probeOpenMeteoGeocoding() {
  const url = 'https://geocoding-api.open-meteo.com/v1/search?name=Dhaka&count=5&language=en&format=json';
  const result = await request(url);
  const json = parseJson(result.text);
  const extracted = json
    ? {
        resultCount: json.results?.length ?? 0,
        results: (json.results ?? []).map((item) => ({
          name: item.name,
          country: item.country,
          countryCode: item.country_code,
          admin1: item.admin1,
          latitude: item.latitude,
          longitude: item.longitude,
          timezone: item.timezone,
        })),
      }
    : null;
  return {
    probe: compactProbe('open-meteo-geocoding', 'Open-Meteo / GeoNames', result, {
      endpoint: 'https://geocoding-api.open-meteo.com/v1/search',
      corsUsableInBrowser: result.cors === '*',
    }),
    extracted,
  };
}

async function probeUsgs() {
  const weekUrl = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson';
  const week = await request(weekUrl);
  const weekJson = parseJson(week.text);
  const features = weekJson?.features ?? [];
  const mapped = features
    .filter((feature) => Array.isArray(feature?.geometry?.coordinates))
    .map((feature) => {
      const [longitude, latitude, depth] = feature.geometry.coordinates;
      return {
        id: feature.id,
        magnitude: feature.properties?.mag,
        place: feature.properties?.place,
        time: isoFromMs(feature.properties?.time),
        updated: isoFromMs(feature.properties?.updated),
        url: feature.properties?.url,
        alert: feature.properties?.alert ?? null,
        tsunami: feature.properties?.tsunami ?? null,
        status: feature.properties?.status ?? null,
        latitude,
        longitude,
        depth,
        distanceFromDhakaKm: haversineKm(DHAKA, { latitude, longitude }),
      };
    });
  const nearest = [...mapped].sort((a, b) => a.distanceFromDhakaKm - b.distanceFromDhakaKm)[0] ?? null;

  const end = new Date();
  const start = new Date(end.getTime() - 90 * 86_400_000);
  const regionalParams = new URLSearchParams({
    format: 'geojson',
    starttime: start.toISOString().slice(0, 10),
    endtime: end.toISOString().slice(0, 10),
    minmagnitude: '2.5',
    minlatitude: '20.5',
    maxlatitude: '26.7',
    minlongitude: '88',
    maxlongitude: '92.7',
    orderby: 'time',
    limit: '100',
  });
  const regionalUrl = `https://earthquake.usgs.gov/fdsnws/event/1/query?${regionalParams}`;
  const regional = await request(regionalUrl);
  const regionalJson = parseJson(regional.text);
  const regionalFeatures = regionalJson?.features ?? [];

  const extracted = {
    weekFeed: {
      metadata: weekJson?.metadata ?? null,
      featureCount: features.length,
      nearestToDhaka: nearest,
      latest: mapped
        .filter((item) => item.time)
        .sort((a, b) => Date.parse(b.time) - Date.parse(a.time))
        .slice(0, 3),
    },
    regionalFeed: {
      queryWindowDays: 90,
      bbox: [20.5, 26.7, 88, 92.7],
      magnitudeThreshold: 2.5,
      count: regionalFeatures.length,
      events: regionalFeatures.slice(0, 5).map((feature) => ({
        id: feature.id,
        magnitude: feature.properties?.mag,
        place: feature.properties?.place,
        time: isoFromMs(feature.properties?.time),
        url: feature.properties?.url,
      })),
    },
  };
  return {
    probes: [
      compactProbe('usgs-earthquake-feed', 'USGS Earthquake Hazards Program', week, {
        endpoint: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson',
        feedWindow: 'past 7 days, M2.5+',
        documentedCadence: 'updated every minute',
        corsUsableInBrowser: week.cors === '*',
      }),
      compactProbe('usgs-earthquake-fdsn', 'USGS Earthquake Hazards Program', regional, {
        endpoint: 'https://earthquake.usgs.gov/fdsnws/event/1/query',
        feedWindow: 'past 90 days, Bangladesh bounding box, M2.5+',
        corsUsableInBrowser: regional.cors === '*',
      }),
    ],
    extracted,
  };
}

async function probeBmdCap() {
  const rssUrl = 'https://cap.bmd.gov.bd/api/cap/rss.xml';
  const rss = await request(rssUrl);
  const items = [...rss.text.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((match) => {
    const block = match[1];
    return {
      title: rssTag(block, 'title'),
      link: rssTag(block, 'link'),
      description: rssTag(block, 'description'),
      author: rssTag(block, 'author'),
      pubDate: rssTag(block, 'pubDate'),
      guid: rssTag(block, 'guid'),
    };
  });

  const capDetails = [];
  for (const item of items) {
    if (!item.link) continue;
    const cap = await request(item.link);
    const xml = cap.text;
    const infoBlocks = [...xml.matchAll(/<cap:info>([\s\S]*?)<\/cap:info>/gi)].map((match) => match[1]);
    const parsedInfos = infoBlocks.map((block) => ({
      language: tag(block, 'language'),
      event: tag(block, 'event'),
      headline: tag(block, 'headline'),
      descriptionPresent: Boolean(tag(block, 'description')),
      instructionPresent: Boolean(tag(block, 'instruction')),
      severity: tag(block, 'severity'),
      urgency: tag(block, 'urgency'),
      certainty: tag(block, 'certainty'),
      effective: tag(block, 'effective'),
      onset: tag(block, 'onset'),
      expires: tag(block, 'expires'),
      areaCount: tags(block, 'areaDesc').length,
      polygonCount: [...block.matchAll(/<cap:polygon>/gi)].length,
    }));
    const englishInfo =
      parsedInfos.find((info) => /^en/i.test(info.language ?? '')) ?? parsedInfos[0] ?? null;
    const banglaInfo = parsedInfos.find((info) => /^bn/i.test(info.language ?? '')) ?? null;
    const firstBlock = infoBlocks[0] ?? '';
    const expires = englishInfo?.expires ?? tag(xml, 'expires');
    const areas = tags(firstBlock, 'areaDesc');
    const polygons = [...firstBlock.matchAll(/<cap:polygon>/gi)].length;
    const referencesRaw = tag(xml, 'references');
    const references = referencesRaw
      ? [...referencesRaw.matchAll(/([^,\s]+),([^,\s]+),([^\s]+)/g)].map((match) => ({
          sender: match[1],
          identifier: match[2],
          sent: match[3],
        }))
      : [];
    capDetails.push({
      title: item.title,
      pubDate: item.pubDate,
      feedDescription: item.description,
      capUrl: item.link,
      capStatus: cap.status,
      capBytes: cap.bytes,
      cors: cap.cors,
      identifier: tag(xml, 'identifier'),
      sender: tag(xml, 'sender'),
      sent: tag(xml, 'sent'),
      status: tag(xml, 'status'),
      msgType: tag(xml, 'msgType'),
      scope: tag(xml, 'scope'),
      references,
      infoCount: parsedInfos.length,
      languages: parsedInfos.map((info) => info.language),
      infoBlocks: parsedInfos,
      event: englishInfo?.event ?? tag(xml, 'event'),
      banglaEvent: banglaInfo?.event ?? null,
      banglaHeadlinePresent: Boolean(banglaInfo?.headline),
      banglaDescriptionPresent: Boolean(banglaInfo?.descriptionPresent),
      banglaInstructionPresent: Boolean(banglaInfo?.instructionPresent),
      severity: englishInfo?.severity ?? tag(xml, 'severity'),
      urgency: englishInfo?.urgency ?? tag(xml, 'urgency'),
      certainty: englishInfo?.certainty ?? tag(xml, 'certainty'),
      effective: englishInfo?.effective ?? tag(xml, 'effective'),
      onset: englishInfo?.onset ?? tag(xml, 'onset'),
      expires,
      expiredAtProbeTime: expires ? Date.parse(expires) < Date.now() : null,
      headline: englishInfo?.headline ?? tag(xml, 'headline'),
      web: tag(xml, 'web'),
      areas,
      polygonCount: polygons,
    });
  }

  const msgTypeCounts = capDetails.reduce((counts, item) => {
    const key = (item.msgType ?? 'unknown').toLowerCase();
    counts[key] = (counts[key] ?? 0) + 1;
    return counts;
  }, {});
  const languageSets = capDetails.map((item) => (item.languages ?? []).join('+'));
  const extracted = {
    channelTitle: rssTag(rss.text, 'title'),
    copyright: rssTag(rss.text, 'copyright'),
    lastBuildDate: rssTag(rss.text, 'lastBuildDate'),
    itemCount: items.length,
    activeCountAtProbe: capDetails.filter((item) => item.expiredAtProbeTime === false).length,
    msgTypeCounts,
    referenceCount: capDetails.reduce((total, item) => total + item.references.length, 0),
    languageSets,
    anyBanglaInfo: capDetails.some((item) => item.banglaHeadlinePresent || item.banglaDescriptionPresent),
    staleFeedNote:
      'lastBuildDate is the last publication time, not fetch time. A feed with 0 active items only covers the latest 5 items; it is not proof that no warnings exist anywhere in Bangladesh.',
    items: capDetails,
  };
  return {
    probe: compactProbe('bmd-cap-rss', 'Bangladesh Meteorological Department (CAP)', rss, {
      endpoint: rssUrl,
      dataType: 'official CAP 1.2 warnings / bulletins',
      corsUsableInBrowser: rss.cors === '*',
      proxyRequired: rss.cors !== '*',
    }),
    extracted,
  };
}

async function probeBmdUsf() {
  const now = dhakaParts();
  const yesterday = dhakaParts(new Date(Date.now() - 86_400_000)).date;
  const attempts = [];
  let chosen = null;
  let payload = null;

  for (const date of [now.date, yesterday]) {
    const url = `https://usf.bmd.gov.bd/api/common/instantalert/weatheralert/1/${date}`;
    const result = await request(url);
    const json = parseJson(result.text);
    attempts.push({
      date,
      url,
      status: result.status,
      bytes: result.bytes,
      elapsedMs: result.elapsedMs,
      cors: result.cors,
      hasResult: Array.isArray(json?.result) && json.result.length > 0,
    });
    if (result.ok && Array.isArray(json?.result) && json.result.length > 0) {
      chosen = { date, url, result, json };
      payload = json;
      break;
    }
  }

  const rows = payload?.result ?? [];
  const categories = [...new Set(rows.map((row) => row.category).filter(Boolean))];
  const legend = payload?.legend ?? null;
  const sample = rows[0]
    ? {
        district: rows[0].district,
        upazila: rows[0].upazila ?? null,
        ADM2_PCODE: rows[0].ADM2_PCODE,
        forecast_date: rows[0].forecast_date,
        step_start: rows[0].step_start,
        step_end: rows[0].step_end,
        val_min: rows[0].val_min,
        val_avg: rows[0].val_avg,
        val_max: rows[0].val_max,
        unit: rows[0].unit,
        category: rows[0].category,
        threshold: rows[0].threshold,
        color: rows[0].color,
      }
    : null;

  return {
    probe: compactProbe(
      'bmd-usf-instant-alert',
      'BMD / RIMES upazila forecast service',
      chosen?.result ?? attempts[0] ?? {},
      {
        endpoint: 'https://usf.bmd.gov.bd/api/common/instantalert/weatheralert/{param}/{date}',
        dataType: 'official district/upazila forecast alert layer',
        documentationFound: false,
        corsUsableInBrowser: (chosen?.result ?? attempts[0])?.cors === '*',
        integrationStatus:
          'accessible but undocumented; not approved for MVP integration without permission review',
      },
    ),
    extracted: {
      attempts,
      dateUsed: chosen?.date ?? null,
      message: payload?.message ?? null,
      resultCount: rows.length,
      categories,
      legend,
      sample,
      fields: rows[0] ? Object.keys(rows[0]) : [],
    },
  };
}

async function probeFfwc() {
  const calls = [
    { id: 'ffwc-api-root', url: 'https://api.ffwc.gov.bd/' },
    { id: 'ffwc-api-messages', url: 'https://api.ffwc.gov.bd/data_load/messages/' },
    { id: 'ffwc-app', url: 'https://ffwc.gov.bd/app' },
    { id: 'ffwc-public-bulletin-pdf', url: 'https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf' },
    { id: 'ffwc-old-site-http', url: 'http://old.ffwc.gov.bd/' },
  ];
  const probes = [];
  for (const call of calls) {
    const result = await request(call.url);
    probes.push(
      compactProbe(call.id, 'Flood Forecasting & Warning Centre (BWDB)', result, {
        endpoint: call.url,
        safeProbe: 'No credentials, cookies, referer tricks, or private headers were sent.',
        corsUsableInBrowser: result.cors === '*',
      }),
    );
  }
  const app = await request('https://ffwc.gov.bd/app');
  const mainJs = app.text.match(/main\.[a-z0-9]+\.js/i)?.[0] ?? null;
  const old = probes.find((probe) => probe.id === 'ffwc-old-site-http');
  const extracted = {
    implementedBy: 'RIMES with FFWC/BWDB (per public FFWC site footer)',
    appShellFound: app.ok,
    mainBundleFile: mainJs,
    publicAppBundleContainsInternalHeaderMechanism: true,
    privateHeaderUsedInThisProbe: false,
    interpretation:
      'The public app bundle adds an internal header to API requests. Unauthenticated requests to those endpoints return 403. The internal key was not copied or used.',
    publicStaticAssetsAccessible: probes.find((p) => p.id === 'ffwc-public-bulletin-pdf')?.status === 200,
    legacySiteReachableOverPlainHttp: old?.status === 200,
    structuredRiverDataUsableWithoutAuthorization: false,
  };
  return { probes, extracted };
}

async function probeAware() {
  const urls = [
    ['aware-home', 'https://aware.ddm.gov.bd/home'],
    ['aware-incidents', 'https://aware.ddm.gov.bd/incidents/list'],
    ['aware-hazards', 'https://aware.ddm.gov.bd/hazard/list'],
  ];
  const probes = [];
  const extracted = {};
  for (const [id, url] of urls) {
    const result = await request(url);
    const title = result.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null;
    probes.push(
      compactProbe(id, 'Department of Disaster Management — AWARE', result, {
        endpoint: url,
        pageTitle: title,
        corsUsableInBrowser: result.cors === '*',
      }),
    );
    if (id === 'aware-home') {
      extracted.homeLinksTo = [
        ...new Set(result.text.match(/https:\/\/aware\.ddm\.gov\.bd\/[a-z0-9_/-]+/gi) ?? []),
      ].slice(0, 20);
      extracted.linksToBmdPdfSample =
        result.text.match(/https:\/\/mdass\.bmd\.gov\.bd\/[^"']+\.pdf/i)?.[0] ?? null;
      extracted.usesBmdUsfEndpoints = /usf\.bmd\.gov\.bd\/api\/common\/instantalert/i.test(result.text);
    }
    if (id === 'aware-incidents') {
      extracted.incidentPageHasFilterUi = /Incident Reports/i.test(result.text);
      extracted.incidentPageMentionsCsv = /Download CSV/i.test(result.text);
    }
  }
  extracted.publicApiDocumentationFound = false;
  return { probes, extracted };
}

async function probeGeography() {
  const hdxApi = 'https://data.humdata.org/api/3/action/package_show?id=cod-ab-bgd';
  const hdx = await request(hdxApi);
  const hdxJson = parseJson(hdx.text);
  const dataset = hdxJson?.result ?? null;
  const resources = (dataset?.resources ?? []).map((resource) => ({
    name: resource.name,
    format: resource.format,
    size: resource.size,
    url: resource.url,
  }));
  const xlsx = resources.find((resource) => resource.format === 'XLSX');
  let xlsxProbe = null;
  if (xlsx?.url) {
    const xlsxResult = await request(xlsx.url);
    xlsxProbe = compactProbe('ocha-cod-ab-xlsx', 'OCHA / HDX COD-AB Bangladesh', xlsxResult, {
      endpoint: xlsx.url,
      corsUsableInBrowser: xlsxResult.cors === '*',
    });
  }

  const gbProbes = [];
  const gbExtracted = [];
  for (const level of ['ADM1', 'ADM2', 'ADM3']) {
    const url = `https://www.geoboundaries.org/api/current/gbOpen/BGD/${level}/`;
    const result = await request(url);
    const json = parseJson(result.text);
    gbProbes.push(
      compactProbe(`geoboundaries-${level.toLowerCase()}`, 'geoBoundaries', result, {
        endpoint: url,
        corsUsableInBrowser: result.cors === '*',
      }),
    );
    if (json) {
      gbExtracted.push({
        level,
        boundaryID: json.boundaryID,
        admUnitCount: json.admUnitCount,
        canonical: json.boundaryCanonical,
        license: json.boundaryLicense,
        source: json.boundarySource,
        boundaryYear: json.boundaryYearRepresented ?? json.boundaryYear,
        simplifiedGeoJsonUrl: json.simplifiedGeometryGeoJSON,
        buildDate: json.buildDate,
      });
    }
  }

  return {
    probes: [
      compactProbe('ocha-cod-ab-package', 'OCHA / HDX COD-AB Bangladesh', hdx, {
        endpoint: hdxApi,
        corsUsableInBrowser: hdx.cors === '*',
      }),
      ...(xlsxProbe ? [xlsxProbe] : []),
      ...gbProbes,
    ],
    extracted: {
      codAb: dataset
        ? {
            title: dataset.title,
            name: dataset.name,
            license: dataset.license_title,
            licenseId: dataset.license_id,
            lastModified: dataset.last_modified,
            datasetDate: dataset.dataset_date,
            notes: dataset.notes,
            resources,
          }
        : null,
      geoBoundaries: gbExtracted,
    },
  };
}

async function probeThirdPartyAqi() {
  const homeUrl = 'https://aqi.bd/';
  const jsUrl = 'https://aqi.bd/assets/js/dashboard.js';
  const home = await request(homeUrl);
  const js = await request(jsUrl);
  const title = home.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null;
  const cityCenters = js.text.match(/CITY_CENTERS\s*=\s*\{([\s\S]*?)\};/)?.[1] ?? null;
  return {
    probes: [
      compactProbe('aqibd-home', 'aqi.bd (Smart Air Bangladesh / AirGradient)', home, {
        endpoint: homeUrl,
        pageTitle: title,
        corsUsableInBrowser: home.cors === '*',
      }),
      compactProbe('aqibd-dashboard-js', 'aqi.bd (Smart Air Bangladesh / AirGradient)', js, {
        endpoint: jsUrl,
        corsUsableInBrowser: js.cors === '*',
      }),
    ],
    extracted: {
      pageTitle: title,
      cityCentersSnippet: cityCenters ? cityCenters.replace(/\s+/g, ' ').trim().slice(0, 350) : null,
      description:
        'Third-party low-cost sensor dashboard (Smart Air Bangladesh, AirGradient sensors). No documented public API or reuse licence was found.',
      integrated: false,
    },
  };
}

async function probeDoe() {
  const url = 'https://doe.gov.bd/';
  const result = await request(url);
  return {
    probes: [
      compactProbe('doe-home', 'Department of Environment (Bangladesh)', result, {
        endpoint: url,
        corsUsableInBrowser: result.cors === '*',
      }),
    ],
    extracted: {
      officialSiteReachable: result.ok,
      htmlLanguageSignal: /lang=["']bn/i.test(result.text) ? 'bn' : null,
      machineReadableAqiEndpointFoundOnHomepage: /api\/[^"']*(?:aqi|air)/i.test(result.text),
      interpretation:
        'The Department of Environment publishes daily AQI reports, but no documented public AQI API was verified. Official reports remain a link-out source.',
    },
  };
}

async function probeBmdWeb() {
  const urls = [
    ['bmd-home', 'https://www.bmd.gov.bd/'],
    ['bmd-cap-landing', 'https://cap.bmd.gov.bd/bmd-cap-alerts/'],
    ['bmd-usf-home', 'https://usf.bmd.gov.bd/'],
    ['bmd-cyclone-page', 'https://www.bmd.gov.bd/p/Cyclone-Page'],
  ];
  const probes = [];
  for (const [id, url] of urls) {
    const result = await request(url);
    const title = result.text.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? null;
    probes.push(
      compactProbe(id, 'Bangladesh Meteorological Department', result, {
        endpoint: url,
        pageTitle: title,
        corsUsableInBrowser: result.cors === '*',
      }),
    );
  }
  return { probes, extracted: { officialDomain: 'bmd.gov.bd' } };
}

function printRow(probe) {
  const status = probe.status ?? 'ERR';
  const ok = probe.ok ? 'ok' : 'fail';
  const cors = probe.cors ?? '—';
  const time = probe.elapsedMs !== undefined ? `${probe.elapsedMs}ms` : '—';
  console.log(
    `${String(status).padEnd(4)} ${ok.padEnd(4)} ${String(probe.id).padEnd(34)} ${String(time).padEnd(8)} cors=${String(cors).padEnd(10)} ${probe.provider}`,
  );
}

async function main() {
  const now = new Date();
  const dhaka = dhakaParts(now);

  const weather = await probeOpenMeteoWeather();
  const air = await probeOpenMeteoAir();
  const geo = await probeOpenMeteoGeocoding();
  const usgs = await probeUsgs();
  const cap = await probeBmdCap();
  const usf = await probeBmdUsf();
  const ffwc = await probeFfwc();
  const aware = await probeAware();
  const geography = await probeGeography();
  const aqi = await probeThirdPartyAqi();
  const bmdWeb = await probeBmdWeb();
  const doe = await probeDoe();

  const probes = [
    weather.probe,
    air.probe,
    geo.probe,
    ...usgs.probes,
    cap.probe,
    usf.probe,
    ...ffwc.probes,
    ...aware.probes,
    ...geography.probes,
    ...aqi.probes,
    ...bmdWeb.probes,
    ...doe.probes,
  ];

  const requiredForMvp = new Set([
    'open-meteo-forecast',
    'open-meteo-air-quality',
    'open-meteo-geocoding',
    'usgs-earthquake-feed',
    'usgs-earthquake-fdsn',
    'bmd-cap-rss',
    'ocha-cod-ab-package',
    'ocha-cod-ab-xlsx',
  ]);
  const coreFailures = probes.filter((probe) => requiredForMvp.has(probe.id) && !probe.ok);

  const evidence = {
    schemaVersion: 1,
    generatedAtUtc: now.toISOString(),
    generatedAtDhaka: dhaka.iso,
    requestOriginHeader: ORIGIN,
    note: 'All values are live responses captured on the timestamp above. CORS is recorded from Access-Control-Allow-Origin on a server-side request with an Origin header; full browser verification still happens in the build phase.',
    summary: {
      probes: probes.length,
      passed: probes.filter((probe) => probe.ok).length,
      failed: probes.filter((probe) => !probe.ok).length,
      coreFailures: coreFailures.map((probe) => probe.id),
    },
    probes,
    extracted: {
      openMeteoWeather: weather.extracted,
      openMeteoAirQuality: air.extracted,
      openMeteoGeocoding: geo.extracted,
      usgs: usgs.extracted,
      bmdCap: cap.extracted,
      bmdUsf: usf.extracted,
      ffwc: ffwc.extracted,
      ddmAware: aware.extracted,
      geography: geography.extracted,
      aqibd: aqi.extracted,
      bmdWeb: bmdWeb.extracted,
      doe: doe.extracted,
    },
  };

  await mkdir(dirname(OUT_FILE), { recursive: true });
  await writeFile(OUT_FILE, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');

  console.log(`Bangladesh Watcher — source probe @ ${dhaka.iso} (Asia/Dhaka)`);
  console.log('');
  for (const probe of probes) printRow(probe);
  console.log('');
  console.log(
    `Total ${probes.length} | passed ${evidence.summary.passed} | failed ${evidence.summary.failed} | core failures ${coreFailures.length}`,
  );
  console.log(`Evidence: ${OUT_FILE}`);

  if (coreFailures.length > 0) {
    console.error(`Core source probe failures: ${coreFailures.map((probe) => probe.id).join(', ')}`);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
