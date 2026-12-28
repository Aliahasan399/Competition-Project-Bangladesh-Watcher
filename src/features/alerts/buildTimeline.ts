import type { AirQualityData, AdminLocation, EarthquakeFeed, HazardCategory } from '../../types/domain';
import {
  capDisplayTitle,
  getEnglishInfo,
  getPrimaryInfo,
  type BmdCapResponse,
  type CapResolution,
  type CapSeverity,
  type ResolvedCapAlert,
} from '../../types/cap';
import type {
  TimelineFilters,
  TimelineFilterType,
  TimelineItem,
  TimelineRange,
  TimelineStatus,
} from '../../types/timeline';
import { getAqiBand } from '../air/aqi';
import { airSignalFromData } from '../air/aqi';
import { haversineKm } from '../../lib/geo';
import { formatDhakaDateTime, formatNumber } from '../../lib/format';

export interface BuildTimelineInput {
  capResolution: CapResolution | null;
  capResponse: BmdCapResponse | null;
  regionalQuakes: EarthquakeFeed | null;
  air: AirQualityData | null;
  location: AdminLocation;
  now: Date;
  filters?: TimelineFilters;
}

const OPEN_METEO_AIR_DOCS = 'https://open-meteo.com/en/docs/air-quality-api';

function banglaOrUnknown(value: string | null): string {
  return value && value.trim() ? value : 'তথ্য নেই';
}

function mapCapResolved(resolved: ResolvedCapAlert): TimelineItem | null {
  const { alert, state } = resolved;
  const info = resolved.info ?? getPrimaryInfo(alert);
  if (!info) return null;
  const english = getEnglishInfo(alert);
  const issuedAt = alert.sentAt ?? info.effectiveAt ?? info.onsetAt;
  if (!issuedAt) return null;
  const isBulletin = state === 'expired';
  const status: TimelineStatus = state === 'upcoming' ? 'upcoming' : isBulletin ? 'expired' : 'active';
  const confirmation =
    state === 'active_confirmed'
      ? 'confirmed'
      : state === 'active_unverified'
        ? 'unverified'
        : 'not_applicable';
  const language = /^bn/i.test(info.language) ? 'bn' : 'en';
  return {
    id: `bmd-cap:${alert.id}`,
    providerId: 'bmd-cap',
    sourceId: alert.id,
    itemType: isBulletin ? 'official_bulletin' : 'official_alert',
    title: capDisplayTitle(alert),
    summary: info.description ?? info.headline ?? alert.feedTitle ?? null,
    instruction: info.instruction,
    categories: ['official', 'weather'],
    officialSeverity: info.severity,
    derivedLevel: null,
    verification: 'official_bmd_cap',
    status,
    confirmation,
    location: {
      scope: 'national',
      names: info.areas.map((area) => area.description).slice(0, 8),
      point: null,
    },
    issuedAt,
    effectiveAt: info.effectiveAt,
    expiresAt: info.expiresAt,
    sourceUrl: alert.webUrl,
    language,
    originalEnglish:
      language === 'bn' && english
        ? { headline: english.headline, description: english.description, instruction: english.instruction }
        : null,
    referenceIncomplete: resolved.referenceIncomplete,
  };
}

function buildQuakeItems(feed: EarthquakeFeed | null, location: AdminLocation, now: Date): TimelineItem[] {
  if (!feed) return [];
  const nowMs = now.getTime();
  const items: TimelineItem[] = [];
  for (const event of feed.events) {
    const eventMs = Date.parse(event.time);
    if (!Number.isFinite(eventMs)) continue;
    if (eventMs < nowMs - 30 * 86_400_000) continue;
    const distanceKm = haversineKm(
      { latitude: location.lat, longitude: location.lon },
      { latitude: event.latitude, longitude: event.longitude },
    );
    if (distanceKm > 500) continue;
    items.push({
      id: `usgs:${event.id}`,
      providerId: 'usgs',
      sourceId: event.id,
      itemType: 'reported_event',
      title: `ভূমিকম্প: M${formatNumber(event.magnitude, 1)} — ${event.place}`,
      summary: `${formatDhakaDateTime(event.time, { compact: true })}-এ M${formatNumber(event.magnitude, 1)} ভূমিকম্প। গভীরতা ${formatNumber(event.depthKm, 1)} কিমি, ${location.nameBn ?? location.nameEn} থেকে প্রায় ${formatNumber(distanceKm, 1)} কিমি দূরে। USGS-এর প্রতিবেদন অনুযায়ী; এটি সরকারি সতর্কতা নয়।`,
      instruction: null,
      categories: ['earthquake'],
      officialSeverity: null,
      derivedLevel: null,
      verification: 'reported_usgs',
      status: 'reported',
      confirmation: 'not_applicable',
      location: {
        scope: 'point',
        names: [event.place],
        point: { latitude: event.latitude, longitude: event.longitude },
      },
      issuedAt: event.time,
      effectiveAt: null,
      expiresAt: null,
      sourceUrl: event.url,
      language: 'bn',
      originalEnglish: null,
    });
  }
  return items;
}

function buildAirItems(air: AirQualityData | null, location: AdminLocation, now: Date): TimelineItem[] {
  if (!air) return [];
  const signal = airSignalFromData(air, now);
  if (!signal) return [];
  const band = getAqiBand(signal.band.key);
  return [
    {
      id: signal.id,
      providerId: 'open-meteo-air',
      sourceId: signal.sourceId,
      itemType: 'monitoring_signal',
      title: `মডেলভিত্তিক বায়ু মান সংকেত: ${band.labelBn}`,
      summary: `Open-Meteo/CAMS মডেল অনুযায়ী আগামী ২৪ ঘণ্টায় সর্বোচ্চ US AQI ${Math.round(signal.value)} — ${band.labelBn}। এটি মডেলভিত্তিক সংকেত, সরকারি সতর্কতা নয়। ${band.adviceBn}`,
      instruction: null,
      categories: ['air_quality'],
      officialSeverity: null,
      derivedLevel: band.key,
      verification: 'derived_open_meteo_cams',
      status: 'active',
      confirmation: 'not_applicable',
      location: {
        scope: 'district',
        names: [location.nameBn ?? location.nameEn],
        point: null,
      },
      issuedAt: signal.validFrom,
      effectiveAt: signal.validFrom,
      expiresAt: signal.validUntil,
      sourceUrl: OPEN_METEO_AIR_DOCS,
      language: 'bn',
      originalEnglish: null,
    },
  ];
}

export function buildTimeline(input: BuildTimelineInput): TimelineItem[] {
  const capItems: TimelineItem[] = [];
  const resolution = input.capResolution;
  if (input.capResponse && resolution) {
    for (const resolved of [
      ...resolution.activeConfirmed,
      ...resolution.activeUnverified,
      ...resolution.upcoming,
      ...resolution.expiredRecent,
    ]) {
      const item = mapCapResolved(resolved);
      if (item) capItems.push(item);
    }
  }
  const all = [
    ...capItems,
    ...buildQuakeItems(input.regionalQuakes, input.location, input.now),
    ...buildAirItems(input.air, input.location, input.now),
  ];
  const deduped = new Map<string, TimelineItem>();
  for (const item of all) if (!deduped.has(item.id)) deduped.set(item.id, item);
  const sorted = [...deduped.values()].sort(
    (a, b) => Date.parse(b.issuedAt) - Date.parse(a.issuedAt) || a.id.localeCompare(b.id),
  );
  return input.filters ? filterTimeline(sorted, input.filters, input.now) : sorted;
}

export function getRangeCutoffMs(range: TimelineRange, now: Date): number | null {
  switch (range) {
    case '24h':
      return now.getTime() - 24 * 60 * 60_000;
    case '7d':
      return now.getTime() - 7 * 24 * 60 * 60_000;
    case '30d':
      return now.getTime() - 30 * 24 * 60 * 60_000;
    default:
      return null;
  }
}

export function matchesTypeFilter(item: TimelineItem, type: TimelineFilterType): boolean {
  return type === 'all' || item.categories.includes(type as HazardCategory);
}

export function filterTimeline(items: TimelineItem[], filters: TimelineFilters, now: Date): TimelineItem[] {
  const cutoff = getRangeCutoffMs(filters.range, now);
  return items.filter((item) => {
    const issuedMs = Date.parse(item.issuedAt);
    if (!Number.isFinite(issuedMs)) return false;
    if (cutoff !== null && issuedMs < cutoff) return false;
    return matchesTypeFilter(item, filters.type);
  });
}

export type TimelineTypeCounts = Record<TimelineFilterType, number>;

export function countTimelineByType(
  items: TimelineItem[],
  range: TimelineRange,
  now: Date,
): TimelineTypeCounts {
  const cutoff = getRangeCutoffMs(range, now);
  const counts: TimelineTypeCounts = {
    all: 0,
    weather: 0,
    flood: 0,
    earthquake: 0,
    air_quality: 0,
    official: 0,
  };
  for (const item of items) {
    const issuedMs = Date.parse(item.issuedAt);
    if (!Number.isFinite(issuedMs)) continue;
    if (cutoff !== null && issuedMs < cutoff) continue;
    counts.all += 1;
    for (const category of item.categories) counts[category] += 1;
  }
  return counts;
}

export function resolveCapSeverityLabel(severity: CapSeverity): string {
  switch (severity) {
    case 'minor':
      return 'মৃদু';
    case 'moderate':
      return 'মাঝারি';
    case 'severe':
      return 'তীব্র';
    case 'extreme':
      return 'চরম';
    default:
      return 'অজানা মাত্রা';
  }
}

export function resolveTimelineSourceName(item: TimelineItem): string {
  if (item.providerId === 'bmd-cap') return 'BMD CAP • সরকারি সতর্কতা';
  if (item.providerId === 'usgs') return 'USGS • জানানো ভূমিকম্প';
  return 'Open-Meteo / CAMS • মডেলভিত্তিক সংকেত';
}

export { banglaOrUnknown };
