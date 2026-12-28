import { z } from 'zod';
import type {
  EarthquakeEvent,
  EarthquakeFeed,
  EarthquakeFeedId,
  ProviderMeta,
  UsgsAlertLevel,
} from '../../types/domain';
import { PROVIDER_FRESHNESS_MS, getFreshness } from '../freshness';
import { isInBangladeshRegion } from '../geo';
import { fetchJson } from './http';
import type { ProviderFetchResult } from './weather';

const GLOBAL_FEED_URL = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_week.geojson';
const FDSN_URL = 'https://earthquake.usgs.gov/fdsnws/event/1/query';
export const REGIONAL_DAYS = 90;

const RawFeatureSchema = z.object({
  id: z.string().min(1),
  properties: z.object({
    mag: z.number().nullable().optional(),
    place: z.string().nullable().optional(),
    time: z.number().nullable().optional(),
    updated: z.number().nullable().optional(),
    url: z.string().nullable().optional(),
    tsunami: z.number().nullable().optional(),
    alert: z.string().nullable().optional(),
    felt: z.number().nullable().optional(),
    sig: z.number().nullable().optional(),
    magType: z.string().nullable().optional(),
    status: z.string().nullable().optional(),
  }),
  geometry: z.object({
    type: z.string().optional(),
    coordinates: z.array(z.number()).min(3),
  }),
});

const EnvelopeSchema = z.object({
  type: z.string().optional(),
  metadata: z
    .object({
      generated: z.number().nullable().optional(),
      count: z.number().optional(),
      title: z.string().optional(),
    })
    .optional(),
  features: z.array(z.unknown()),
});

function sanitizeText(value: string | null | undefined, max = 300): string | null {
  if (typeof value !== 'string') return null;
  let stripped = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    stripped += code < 0x20 || code === 0x7f ? ' ' : ch;
  }
  const cleaned = stripped.replace(/\s+/g, ' ').trim();
  return cleaned ? cleaned.slice(0, max) : null;
}

function safeEventUrl(rawUrl: string | null | undefined, id: string): string | null {
  if (rawUrl) {
    try {
      const url = new URL(rawUrl);
      if (
        url.protocol === 'https:' &&
        (url.hostname === 'earthquake.usgs.gov' || url.hostname === 'usgs.gov')
      ) {
        return url.toString();
      }
    } catch {
      // fall through to fallback
    }
  }
  if (/^[A-Za-z0-9_-]{3,40}$/.test(id)) {
    return `https://earthquake.usgs.gov/earthquakes/eventpage/${id}`;
  }
  return null;
}

function mapAlertLevel(value: string | null | undefined): UsgsAlertLevel | null {
  if (value === 'green' || value === 'yellow' || value === 'orange' || value === 'red') return value;
  return null;
}

export function normalizeEarthquakeFeature(raw: unknown): EarthquakeEvent | null {
  const parsed = RawFeatureSchema.safeParse(raw);
  if (!parsed.success) return null;
  const feature = parsed.data;
  const props = feature.properties;
  const [longitude, latitude, depth] = feature.geometry.coordinates;
  if (longitude === undefined || latitude === undefined || depth === undefined) return null;
  if (!Number.isFinite(longitude) || !Number.isFinite(latitude) || !Number.isFinite(depth)) return null;
  if (longitude < -180 || longitude > 180 || latitude < -90 || latitude > 90 || depth < -20 || depth > 800)
    return null;
  if (typeof props.mag !== 'number' || !Number.isFinite(props.mag) || props.mag < -2 || props.mag > 10)
    return null;
  if (typeof props.time !== 'number' || !Number.isFinite(props.time)) return null;
  const url = safeEventUrl(props.url, feature.id);
  if (!url) return null;
  const updatedAt =
    typeof props.updated === 'number' && Number.isFinite(props.updated)
      ? new Date(props.updated).toISOString()
      : null;
  return {
    id: feature.id,
    magnitude: props.mag,
    magnitudeType: sanitizeText(props.magType, 20),
    place: sanitizeText(props.place) ?? 'অজানা স্থান',
    time: new Date(props.time).toISOString(),
    updatedAt,
    url,
    depthKm: depth,
    latitude,
    longitude,
    status: sanitizeText(props.status, 40),
    tsunami: props.tsunami === 1,
    usgsAlertLevel: mapAlertLevel(props.alert),
    feltReports:
      typeof props.felt === 'number' && Number.isFinite(props.felt) && props.felt >= 0
        ? Math.round(props.felt)
        : null,
    significance: typeof props.sig === 'number' && Number.isFinite(props.sig) ? props.sig : null,
  };
}

export function regionalEarthquakeUrl(now: Date): string {
  const end = now.toISOString().slice(0, 10);
  const start = new Date(now.getTime() - REGIONAL_DAYS * 86_400_000).toISOString().slice(0, 10);
  const params = new URLSearchParams({
    format: 'geojson',
    starttime: start,
    endtime: end,
    minmagnitude: '2.5',
    minlatitude: '20.5',
    maxlatitude: '26.7',
    minlongitude: '88',
    maxlongitude: '92.7',
    orderby: 'time',
    limit: '100',
  });
  return `${FDSN_URL}?${params.toString()}`;
}

export async function fetchEarthquakeFeed(
  feedId: EarthquakeFeedId,
  options: { fetchImpl?: typeof fetch; now?: Date } = {},
): Promise<ProviderFetchResult<EarthquakeFeed>> {
  const now = options.now ?? new Date();
  const url = feedId === 'global_m25_week' ? GLOBAL_FEED_URL : regionalEarthquakeUrl(now);
  const { data: raw, fetchedAt } = await fetchJson({
    url,
    providerId: 'usgs',
    schema: EnvelopeSchema,
    fetchImpl: options.fetchImpl,
    now,
  });
  const events: EarthquakeEvent[] = [];
  for (const feature of raw.features) {
    const event = normalizeEarthquakeFeature(feature);
    if (event) events.push(event);
  }
  events.sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
  const generated = raw.metadata?.generated;
  const generatedAt =
    typeof generated === 'number' && Number.isFinite(generated) ? new Date(generated).toISOString() : null;
  const data: EarthquakeFeed = {
    feed: feedId,
    generatedAt,
    count: events.length,
    events,
    query:
      feedId === 'global_m25_week'
        ? { days: 7, minMagnitude: 2.5 }
        : { days: REGIONAL_DAYS, minMagnitude: 2.5, bbox: [20.5, 26.7, 88, 92.7] },
  };
  const meta: ProviderMeta = {
    providerId: 'usgs',
    providerName: 'USGS Earthquake Hazards Program',
    sourceUrl: feedId === 'global_m25_week' ? GLOBAL_FEED_URL : 'https://earthquake.usgs.gov/fdsnws/event/1/',
    fetchedAt,
    sourceUpdatedAt: generatedAt,
    freshness: getFreshness({ fetchedAt, now, online: true, ...PROVIDER_FRESHNESS_MS.usgs }),
    dataKind: 'reported',
    official: false,
    attribution: 'USGS Earthquake Hazards Program',
    licenceNote: 'USGS-authored data is U.S. public domain. Coverage thresholds apply.',
    warnings: [],
  };
  return { data, meta };
}

export function isRegionalEventNearBangladesh(event: EarthquakeEvent): boolean {
  return isInBangladeshRegion({ latitude: event.latitude, longitude: event.longitude });
}
