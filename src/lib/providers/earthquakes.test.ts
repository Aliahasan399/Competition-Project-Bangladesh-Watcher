import { describe, expect, it } from 'vitest';
import {
  REGIONAL_DAYS,
  fetchEarthquakeFeed,
  isRegionalEventNearBangladesh,
  normalizeEarthquakeFeature,
  regionalEarthquakeUrl,
} from './earthquakes';
import { PROVIDER_FRESHNESS_MS, getFreshness } from '../freshness';

const now = new Date('2026-12-25T08:00:00.000Z');

function feature(
  overrides: {
    id?: string;
    mag?: number | null;
    place?: string | null;
    time?: number | null;
    updated?: number | null;
    url?: string | null;
    coordinates?: number[];
    tsunami?: number;
    alert?: string | null;
    felt?: number | null;
    sig?: number | null;
    magType?: string | null;
    status?: string | null;
  } = {},
) {
  return {
    type: 'Feature',
    id: overrides.id ?? 'us7000abcd',
    properties: {
      mag: overrides.mag === undefined ? 5.4 : overrides.mag,
      place: overrides.place === undefined ? '15 km NNE of Netrakona, Bangladesh' : overrides.place,
      time: overrides.time === undefined ? Date.parse('2026-12-24T18:00:00.000Z') : overrides.time,
      updated: overrides.updated === undefined ? Date.parse('2026-12-24T18:10:00.000Z') : overrides.updated,
      url:
        overrides.url === undefined
          ? 'https://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd'
          : overrides.url,
      tsunami: overrides.tsunami ?? 0,
      alert: overrides.alert === undefined ? null : overrides.alert,
      felt: overrides.felt === undefined ? 12 : overrides.felt,
      sig: overrides.sig === undefined ? 432 : overrides.sig,
      magType: overrides.magType === undefined ? 'mww' : overrides.magType,
      status: overrides.status === undefined ? 'reviewed' : overrides.status,
    },
    geometry: { type: 'Point', coordinates: overrides.coordinates ?? [90.6, 24.75, 14.2] },
  };
}

function geojson(features: unknown[], generated = Date.parse('2026-12-25T07:58:00.000Z')) {
  return {
    type: 'FeatureCollection',
    metadata: { generated, count: features.length, title: 'Test feed' },
    features,
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

describe('USGS earthquake normalization', () => {
  it('maps a valid feature into the EarthquakeEvent contract', () => {
    const event = normalizeEarthquakeFeature(feature({ alert: 'yellow', tsunami: 1 }));
    expect(event).not.toBeNull();
    expect(event!.id).toBe('us7000abcd');
    expect(event!.magnitude).toBe(5.4);
    expect(event!.magnitudeType).toBe('mww');
    expect(event!.place).toBe('15 km NNE of Netrakona, Bangladesh');
    expect(event!.time).toBe('2026-12-24T18:00:00.000Z');
    expect(event!.updatedAt).toBe('2026-12-24T18:10:00.000Z');
    expect(event!.url).toBe('https://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd');
    expect(event!.depthKm).toBe(14.2);
    expect(event!.latitude).toBe(24.75);
    expect(event!.longitude).toBe(90.6);
    expect(event!.tsunami).toBe(true);
    expect(event!.usgsAlertLevel).toBe('yellow');
    expect(event!.feltReports).toBe(12);
    expect(event!.significance).toBe(432);
    expect(event!.status).toBe('reviewed');
  });

  it('rejects missing magnitude, bad coordinates, and non-numeric times', () => {
    expect(normalizeEarthquakeFeature(feature({ mag: null }))).toBeNull();
    expect(normalizeEarthquakeFeature(feature({ mag: 12 }))).toBeNull();
    expect(normalizeEarthquakeFeature(feature({ coordinates: [500, 24, 10] }))).toBeNull();
    expect(normalizeEarthquakeFeature(feature({ coordinates: [90, 24] }))).toBeNull();
    expect(normalizeEarthquakeFeature(feature({ time: null }))).toBeNull();
    expect(normalizeEarthquakeFeature(null)).toBeNull();
    expect(normalizeEarthquakeFeature({ foo: 'bar' })).toBeNull();
  });

  it('only keeps https USGS event URLs, falling back to a constructed USGS page', () => {
    const replaced = normalizeEarthquakeFeature(feature({ url: 'https://evil.example/phish' }));
    expect(replaced?.url).toBe('https://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd');
    const javascript = normalizeEarthquakeFeature(feature({ url: 'javascript:alert(1)' }));
    expect(javascript?.url.startsWith('https://earthquake.usgs.gov/')).toBe(true);
    const badId = normalizeEarthquakeFeature(feature({ id: '../evil', url: 'https://evil.example' }));
    expect(badId).toBeNull();
    const httpUsgs = normalizeEarthquakeFeature(
      feature({ url: 'http://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd' }),
    );
    expect(httpUsgs?.url).toBe('https://earthquake.usgs.gov/earthquakes/eventpage/us7000abcd');
  });

  it('sanitizes place text and ignores unknown alert levels', () => {
    const event = normalizeEarthquakeFeature(feature({ place: 'Near\u0000 Dhaka\nRegion', alert: 'purple' }));
    expect(event?.place).toBe('Near Dhaka Region');
    expect(event?.usgsAlertLevel).toBeNull();
    expect(event?.place.length).toBeLessThanOrEqual(300);
  });

  it('flags events inside the Bangladesh region bounding box', () => {
    expect(isRegionalEventNearBangladesh(normalizeEarthquakeFeature(feature())!)).toBe(true);
    expect(
      isRegionalEventNearBangladesh(normalizeEarthquakeFeature(feature({ coordinates: [95, 28, 10] }))!),
    ).toBe(false);
  });
});

describe('USGS feeds', () => {
  it('builds the regional 90-day bbox query with the right dates', () => {
    const url = new URL(regionalEarthquakeUrl(now));
    expect(url.origin + url.pathname).toBe('https://earthquake.usgs.gov/fdsnws/event/1/query');
    expect(url.searchParams.get('format')).toBe('geojson');
    expect(url.searchParams.get('starttime')).toBe('2026-09-26');
    expect(url.searchParams.get('endtime')).toBe('2026-12-25');
    expect(url.searchParams.get('minlatitude')).toBe('20.5');
    expect(url.searchParams.get('maxlatitude')).toBe('26.7');
    expect(url.searchParams.get('minlongitude')).toBe('88');
    expect(url.searchParams.get('maxlongitude')).toBe('92.7');
    expect(url.searchParams.get('minmagnitude')).toBe('2.5');
    expect(url.searchParams.get('orderby')).toBe('time');
    expect(REGIONAL_DAYS).toBe(90);
  });

  it('fetches the weekly global feed, drops invalid features and sorts newest first', async () => {
    let requestedUrl = '';
    const fetchImpl: typeof fetch = async (input) => {
      requestedUrl = typeof input === 'string' ? input : input.toString();
      return jsonResponse(
        geojson([
          feature({ id: 'old-event', time: Date.parse('2026-12-20T00:00:00.000Z') }),
          feature({ id: 'bad-mag', mag: null }),
          feature({ id: 'new-event', time: Date.parse('2026-12-24T23:59:00.000Z') }),
        ]),
      );
    };
    const { data, meta } = await fetchEarthquakeFeed('global_m25_week', { fetchImpl, now });
    expect(requestedUrl).toBe('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson');
    expect(data.feed).toBe('global_m25_week');
    expect(data.count).toBe(2);
    expect(data.events.map((event) => event.id)).toEqual(['new-event', 'old-event']);
    expect(data.generatedAt).toBe('2026-12-25T07:58:00.000Z');
    expect(data.query).toEqual({ days: 7, minMagnitude: 2.5 });
    expect(meta.providerId).toBe('usgs');
    expect(meta.dataKind).toBe('reported');
    expect(meta.official).toBe(false);
    expect(meta.attribution).toBe('USGS Earthquake Hazards Program');
    expect(meta.sourceUpdatedAt).toBe('2026-12-25T07:58:00.000Z');
    expect(meta.freshness).toBe('fresh');
  });

  it('fetches the regional feed and records its bbox query metadata', async () => {
    let requestedUrl = '';
    const fetchImpl: typeof fetch = async (input) => {
      requestedUrl = typeof input === 'string' ? input : input.toString();
      return jsonResponse(geojson([feature()]));
    };
    const { data, meta } = await fetchEarthquakeFeed('regional_m25_90d', { fetchImpl, now });
    expect(requestedUrl).toContain('starttime=2026-09-26');
    expect(requestedUrl).toContain('minlatitude=20.5');
    expect(data.feed).toBe('regional_m25_90d');
    expect(data.query).toEqual({ days: 90, minMagnitude: 2.5, bbox: [20.5, 26.7, 88, 92.7] });
    expect(meta.sourceUrl).toBe('https://earthquake.usgs.gov/fdsnws/event/1/');
  });

  it('rejects malformed feed envelopes', async () => {
    const fetchImpl: typeof fetch = async () => jsonResponse({ type: 'FeatureCollection', features: 'nope' });
    await expect(fetchEarthquakeFeed('global_m25_week', { fetchImpl, now })).rejects.toMatchObject({
      code: 'schema',
    });
  });

  it('marks feeds aging when older than the fresh window', () => {
    expect(
      getFreshness({
        fetchedAt: new Date(now.getTime() - 7 * 60_000).toISOString(),
        now,
        online: true,
        ...PROVIDER_FRESHNESS_MS.usgs,
      }),
    ).toBe('aging');
  });
});
