import { describe, expect, it } from 'vitest';
import {
  buildTimeline,
  countTimelineByType,
  filterTimeline,
  getRangeCutoffMs,
  resolveCapSeverityLabel,
  resolveTimelineSourceName,
} from './buildTimeline';
import { resolveCapAlerts } from './capState';
import { DEFAULT_LOCATION } from '../../lib/geography';
import type { AdminLocation, AirQualityData, EarthquakeFeed } from '../../types/domain';
import {
  activeAlert,
  makeInfos,
  makeResponse,
  NOW,
  HOUR,
  MIN,
  isoAt,
  expiredAlert,
} from '../../test/capBuilders';

const dhaka: AdminLocation = { ...DEFAULT_LOCATION, lat: 23.8, lon: 90.4 };

const regionalFeed: EarthquakeFeed = {
  feed: 'regional_m25_90d',
  generatedAt: isoAt(-10 * MIN),
  count: 2,
  query: { days: 90, minMagnitude: 2.5, bbox: [20.5, 26.7, 88, 92.7] },
  events: [
    {
      id: 'near-quake',
      magnitude: 4.8,
      magnitudeType: 'mb',
      place: '15 km NNE of Netrakona, Bangladesh',
      time: isoAt(-3 * HOUR),
      updatedAt: isoAt(-3 * HOUR),
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/near-quake',
      depthKm: 12,
      latitude: 24.75,
      longitude: 90.6,
      status: 'reviewed',
      tsunami: false,
      usgsAlertLevel: null,
      feltReports: 10,
      significance: 380,
    },
    {
      id: 'far-quake',
      magnitude: 6.1,
      magnitudeType: 'mww',
      place: 'Somewhere far away',
      time: isoAt(-5 * HOUR),
      updatedAt: isoAt(-5 * HOUR),
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/far-quake',
      depthKm: 40,
      latitude: 34.0,
      longitude: 74.0,
      status: 'reviewed',
      tsunami: false,
      usgsAlertLevel: 'green',
      feltReports: null,
      significance: 500,
    },
    {
      id: 'old-quake',
      magnitude: 5.0,
      magnitudeType: 'mb',
      place: 'Old event',
      time: isoAt(-45 * 24 * HOUR),
      updatedAt: isoAt(-45 * 24 * HOUR),
      url: 'https://earthquake.usgs.gov/earthquakes/eventpage/old-quake',
      depthKm: 10,
      latitude: 23.5,
      longitude: 90.5,
      status: 'reviewed',
      tsunami: false,
      usgsAlertLevel: null,
      feltReports: null,
      significance: 300,
    },
  ],
};

const air: AirQualityData = {
  locationId: dhaka.id,
  requestedPoint: { latitude: 23.8, longitude: 90.4 },
  gridPoint: { latitude: 23.75, longitude: 90.5 },
  elevationM: 8,
  timezone: 'Asia/Dhaka',
  utcOffsetSeconds: 21600,
  domain: 'cams_global',
  modelResolutionKm: 45,
  current: {
    time: isoAt(-1 * HOUR),
    intervalSeconds: 3600,
    usAqi: 162,
    europeanAqi: 90,
    pm25: 66,
    pm10: 118,
    no2: 20,
    so2: 5,
    o3: 60,
    co: 400,
  },
  hourly: [
    { time: isoAt(2 * HOUR), usAqi: 170, pm25: 70, pm10: 120 },
    { time: isoAt(3 * HOUR), usAqi: 140, pm25: 50, pm10: 90 },
  ],
  band: null,
};

describe('unified timeline builder', () => {
  it('maps CAP resolved states into official alerts/bulletins with confirmation labels', () => {
    const confirmed = activeAlert('cap-confirmed');
    const upcoming = activeAlert('cap-upcoming', {
      infos: makeInfos({ effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(7 * HOUR) }),
    });
    const expired = expiredAlert('cap-expired');
    const resolution = resolveCapAlerts({
      alerts: [confirmed, upcoming, expired],
      now: NOW,
      feedStatus: 'live',
    });
    const items = buildTimeline({
      capResolution: resolution,
      capResponse: makeResponse([confirmed, upcoming, expired]),
      regionalQuakes: null,
      air: null,
      location: dhaka,
      now: NOW,
    });
    expect(items).toHaveLength(3);
    const confirmedItem = items.find((item) => item.sourceId === 'cap-confirmed')!;
    expect(confirmedItem).toMatchObject({
      itemType: 'official_alert',
      status: 'active',
      confirmation: 'confirmed',
      verification: 'official_bmd_cap',
      providerId: 'bmd-cap',
      language: 'bn',
      sourceUrl: 'https://cap.bmd.gov.bd/bmd-cap-alerts/',
    });
    expect(confirmedItem.originalEnglish?.headline).toBe('Cyclone warning for the coast');
    expect(confirmedItem.categories).toEqual(expect.arrayContaining(['official', 'weather']));
    const upcomingItem = items.find((item) => item.sourceId === 'cap-upcoming')!;
    expect(upcomingItem.status).toBe('upcoming');
    expect(upcomingItem.itemType).toBe('official_alert');
    const expiredItem = items.find((item) => item.sourceId === 'cap-expired')!;
    expect(expiredItem.status).toBe('expired');
    expect(expiredItem.itemType).toBe('official_bulletin');
    expect(expiredItem.confirmation).toBe('not_applicable');
    // Sorted newest issuedAt first.
    expect(items.map((item) => item.issuedAt)).toEqual(
      [...items.map((item) => item.issuedAt)].sort().reverse(),
    );
  });

  it('marks unverified CAP items as unverified and keeps them out of confirmed counts', () => {
    const alert = activeAlert('cap-stale');
    const resolution = resolveCapAlerts({ alerts: [alert], now: NOW, feedStatus: 'stale' });
    const items = buildTimeline({
      capResolution: resolution,
      capResponse: makeResponse([alert], isoAt(-25 * MIN)),
      regionalQuakes: null,
      air: null,
      location: dhaka,
      now: NOW,
    });
    expect(items).toHaveLength(1);
    expect(items[0]!.confirmation).toBe('unverified');
    expect(items[0]!.status).toBe('active');
  });

  it('includes regional quakes within 500 km and 30 days, with distance from the selected district', () => {
    const items = buildTimeline({
      capResolution: null,
      capResponse: null,
      regionalQuakes: regionalFeed,
      air: null,
      location: dhaka,
      now: NOW,
    });
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item.providerId).toBe('usgs');
    expect(item.itemType).toBe('reported_event');
    expect(item.status).toBe('reported');
    expect(item.confirmation).toBe('not_applicable');
    expect(item.categories).toEqual(['earthquake']);
    expect(item.title).toContain('M4.8');
    expect(item.title).toContain('Netrakona');
    expect(item.summary).toContain('গভীরতা 12 কিমি');
    expect(item.summary).toContain('USGS');
    expect(item.summary).toContain('সরকারি সতর্কতা নয়');
    expect(item.originalEnglish).toBeNull();
    expect(item.location.scope).toBe('point');
    expect(item.location.point).toEqual({ latitude: 24.75, longitude: 90.6 });
    expect(item.issuedAt).toBe(isoAt(-3 * HOUR));
  });

  it('adds a model air signal only when the forecast maximum is 151+', () => {
    const withSignal = buildTimeline({
      capResolution: null,
      capResponse: null,
      regionalQuakes: null,
      air: { ...air, hourly: [] },
      location: dhaka,
      now: NOW,
    });
    expect(withSignal).toHaveLength(1);
    const signal = withSignal[0]!;
    expect(signal.providerId).toBe('open-meteo-air');
    expect(signal.itemType).toBe('monitoring_signal');
    expect(signal.derivedLevel).toBe('unhealthy');
    expect(signal.confirmation).toBe('not_applicable');
    expect(signal.verification).toBe('derived_open_meteo_cams');
    expect(signal.title).toContain('মডেলভিত্তিক বায়ু মান সংকেত');
    expect(signal.summary).toContain('সরকারি সতর্কতা নয়');
    expect(signal.summary).toContain('162');
    expect(signal.expiresAt).toBe(new Date(NOW.getTime() + 24 * HOUR).toISOString());
    expect(signal.categories).toEqual(['air_quality']);

    const withoutSignal = buildTimeline({
      capResolution: null,
      capResponse: null,
      regionalQuakes: null,
      air: { ...air, current: { ...air.current, usAqi: 90 }, hourly: [] },
      location: dhaka,
      now: NOW,
    });
    expect(withoutSignal).toEqual([]);
  });

  it('deduplicates by id and yields nothing when CAP response is missing', () => {
    const resolution = resolveCapAlerts({ alerts: [activeAlert('cap-x')], now: NOW, feedStatus: 'live' });
    const items = buildTimeline({
      capResolution: resolution,
      capResponse: null,
      regionalQuakes: null,
      air: null,
      location: dhaka,
      now: NOW,
    });
    expect(items).toEqual([]);
  });
});

describe('timeline filters and labels', () => {
  const items = buildTimeline({
    capResolution: resolveCapAlerts({
      alerts: [activeAlert('cap-1'), expiredAlert('cap-2')],
      now: NOW,
      feedStatus: 'live',
    }),
    capResponse: makeResponse([]),
    regionalQuakes: regionalFeed,
    air: { ...air, hourly: [] },
    location: dhaka,
    now: NOW,
  });

  it('computes range cutoffs', () => {
    expect(getRangeCutoffMs('24h', NOW)).toBe(NOW.getTime() - 24 * HOUR);
    expect(getRangeCutoffMs('7d', NOW)).toBe(NOW.getTime() - 7 * 24 * HOUR);
    expect(getRangeCutoffMs('30d', NOW)).toBe(NOW.getTime() - 30 * 24 * HOUR);
    expect(getRangeCutoffMs('all', NOW)).toBeNull();
  });

  it('filters by hazard category and range', () => {
    expect(items.map((item) => item.providerId).sort()).toEqual([
      'bmd-cap',
      'bmd-cap',
      'open-meteo-air',
      'usgs',
    ]);
    expect(
      filterTimeline(items, { type: 'all', range: '24h' }, NOW)
        .map((item) => item.providerId)
        .sort(),
    ).toEqual(['bmd-cap', 'bmd-cap', 'open-meteo-air', 'usgs']);
    expect(filterTimeline(items, { type: 'official', range: 'all' }, NOW)).toHaveLength(2);
    expect(filterTimeline(items, { type: 'earthquake', range: 'all' }, NOW)).toHaveLength(1);
    expect(filterTimeline(items, { type: 'air_quality', range: 'all' }, NOW)).toHaveLength(1);
    expect(filterTimeline(items, { type: 'flood', range: 'all' }, NOW)).toEqual([]);
    const later = new Date(NOW.getTime() + 5 * 24 * HOUR);
    expect(filterTimeline(items, { type: 'earthquake', range: '24h' }, later)).toEqual([]);
  });

  it('counts by type within the selected range', () => {
    const counts = countTimelineByType(items, '30d', NOW);
    expect(counts.all).toBe(4);
    expect(counts.official).toBe(2);
    expect(counts.weather).toBe(2);
    expect(counts.earthquake).toBe(1);
    expect(counts.air_quality).toBe(1);
    expect(counts.flood).toBe(0);
    expect(countTimelineByType(items, '24h', NOW).earthquake).toBe(1);
  });

  it('labels CAP severity and source names in Bangla', () => {
    expect(resolveCapSeverityLabel('minor')).toBe('মৃদু');
    expect(resolveCapSeverityLabel('moderate')).toBe('মাঝারি');
    expect(resolveCapSeverityLabel('severe')).toBe('তীব্র');
    expect(resolveCapSeverityLabel('extreme')).toBe('চরম');
    expect(resolveCapSeverityLabel('unknown')).toBe('অজানা মাত্রা');
    expect(resolveTimelineSourceName(items.find((item) => item.providerId === 'bmd-cap')!)).toContain(
      'BMD CAP',
    );
    expect(resolveTimelineSourceName(items.find((item) => item.providerId === 'usgs')!)).toContain('USGS');
    expect(resolveTimelineSourceName(items.find((item) => item.providerId === 'open-meteo-air')!)).toContain(
      'CAMS',
    );
  });
});
