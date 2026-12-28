import { useMemo } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type {
  AdminLocation,
  AirQualityData,
  EarthquakeFeed,
  EarthquakeFeedId,
  ProviderId,
  ProviderMeta,
  WeatherData,
} from '../types/domain';
import type { BmdCapResponse, CapFeedStatus, CapResolution } from '../types/cap';
import type { TimelineItem } from '../types/timeline';
import { buildTimeline } from '../features/alerts/buildTimeline';
import { classifyCapFeed, resolveCapAlerts } from '../features/alerts/capState';
import { PROVIDER_FRESHNESS_MS, getFreshness } from '../lib/freshness';
import { fetchAirQuality } from '../lib/providers/airQuality';
import { fetchBmdCapClient } from '../lib/providers/bmdCap';
import { fetchEarthquakeFeed } from '../lib/providers/earthquakes';
import { ProviderError } from '../lib/providers/http';
import { fetchWeather, type ProviderFetchResult } from '../lib/providers/weather';
import { readSnapshot, writeSnapshot } from '../lib/storage';
import { useNow, useOnlineStatus } from './useRuntime';

interface SnapshotEnvelope<T> {
  value: T;
  fallback: boolean;
}

function isProviderResult<T>(value: unknown): value is ProviderFetchResult<T> {
  if (!value || typeof value !== 'object') return false;
  const record = value as { data?: unknown; meta?: unknown };
  return Boolean(record.data && record.meta && typeof record.meta === 'object');
}

function useSnapshotQuery<T>(options: {
  queryKey: readonly unknown[];
  snapshotKey: string;
  providerId: ProviderId;
  fetcher: () => Promise<T>;
  getFetchedAt: (value: T) => string;
  getSourceUpdatedAt: (value: T) => string | null;
  validateCached: (value: unknown) => value is T;
  staleTime: number;
  refetchInterval: number;
}): UseQueryResult<SnapshotEnvelope<T>, Error> {
  return useQuery<SnapshotEnvelope<T>, Error>({
    queryKey: options.queryKey,
    queryFn: async () => {
      const cached = readSnapshot<unknown>(options.snapshotKey);
      const cachedValue = cached && options.validateCached(cached.payload) ? cached.payload : null;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        if (cachedValue) return { value: cachedValue, fallback: true };
        throw new ProviderError({
          code: 'network',
          providerId: options.providerId,
          message: 'Browser is offline and no snapshot exists',
        });
      }
      try {
        const value = await options.fetcher();
        writeSnapshot(
          options.snapshotKey,
          value,
          options.getFetchedAt(value),
          options.getSourceUpdatedAt(value),
        );
        return { value, fallback: false };
      } catch (error) {
        if (cachedValue) return { value: cachedValue, fallback: true };
        throw error;
      }
    },
    staleTime: options.staleTime,
    refetchInterval: options.refetchInterval,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 1,
    retryDelay: 1500,
  });
}

export interface MonitoringResult<T> {
  data: T | null;
  meta: ProviderMeta | null;
  fromFallback: boolean;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  refetch: () => void;
}

function withComputedFreshness(meta: ProviderMeta, now: Date, online: boolean): ProviderMeta {
  const windows = PROVIDER_FRESHNESS_MS[meta.providerId];
  return {
    ...meta,
    freshness: getFreshness({
      fetchedAt: meta.fetchedAt,
      now,
      online,
      freshForMs: windows.freshForMs,
      agingForMs: windows.agingForMs,
    }),
  };
}

function toMonitoringResult<T>(
  query: UseQueryResult<SnapshotEnvelope<ProviderFetchResult<T>>, Error>,
  now: Date,
  online: boolean,
): MonitoringResult<T> {
  const value = query.data?.value ?? null;
  return {
    data: value?.data ?? null,
    meta: value ? withComputedFreshness(value.meta, now, online) : null,
    fromFallback: query.data?.fallback ?? false,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: () => {
      void query.refetch();
    },
  };
}

/* ── Weather ─────────────────────────────────────────────────────────── */
export function useWeather(location: AdminLocation): MonitoringResult<WeatherData> {
  const now = useNow();
  const online = useOnlineStatus();
  const query = useSnapshotQuery<ProviderFetchResult<WeatherData>>({
    queryKey: ['weather', location.id],
    snapshotKey: `weather:${location.id}`,
    providerId: 'open-meteo-weather',
    fetcher: () => fetchWeather(location),
    getFetchedAt: (value) => value.meta.fetchedAt,
    getSourceUpdatedAt: (value) => value.meta.sourceUpdatedAt,
    validateCached: isProviderResult<WeatherData>,
    staleTime: 8 * 60_000,
    refetchInterval: 10 * 60_000,
  });
  return toMonitoringResult(query, now, online);
}

/* ── Air quality ─────────────────────────────────────────────────────── */
export function useAirQuality(location: AdminLocation): MonitoringResult<AirQualityData> {
  const now = useNow();
  const online = useOnlineStatus();
  const query = useSnapshotQuery<ProviderFetchResult<AirQualityData>>({
    queryKey: ['air', location.id],
    snapshotKey: `air:${location.id}`,
    providerId: 'open-meteo-air',
    fetcher: () => fetchAirQuality(location),
    getFetchedAt: (value) => value.meta.fetchedAt,
    getSourceUpdatedAt: (value) => value.meta.sourceUpdatedAt,
    validateCached: isProviderResult<AirQualityData>,
    staleTime: 15 * 60_000,
    refetchInterval: 20 * 60_000,
  });
  return toMonitoringResult(query, now, online);
}

/* ── Earthquakes ─────────────────────────────────────────────────────── */
export function useEarthquakes(feedId: EarthquakeFeedId): MonitoringResult<EarthquakeFeed> {
  const now = useNow(5 * 60_000);
  const online = useOnlineStatus();
  const dayKey = feedId === 'regional_m25_90d' ? now.toISOString().slice(0, 10) : 'static';
  const query = useSnapshotQuery<ProviderFetchResult<EarthquakeFeed>>({
    queryKey: ['earthquakes', feedId, dayKey],
    snapshotKey: `usgs:${feedId}`,
    providerId: 'usgs',
    fetcher: () => fetchEarthquakeFeed(feedId, { now: new Date() }),
    getFetchedAt: (value) => value.meta.fetchedAt,
    getSourceUpdatedAt: (value) => value.meta.sourceUpdatedAt,
    validateCached: (value): value is ProviderFetchResult<EarthquakeFeed> => {
      if (!isProviderResult<EarthquakeFeed>(value)) return false;
      return Array.isArray(value.data.events);
    },
    staleTime: 4 * 60_000,
    refetchInterval: 6 * 60_000,
  });
  return toMonitoringResult(query, now, online);
}

/* ── BMD CAP (same-origin proxy) ─────────────────────────────────────── */
interface CapQueryValue {
  response: BmdCapResponse | null;
  fetchFailed: boolean;
}

function isCapResponse(value: unknown): value is BmdCapResponse {
  if (!value || typeof value !== 'object') return false;
  const record = value as { alerts?: unknown; fetchedAt?: unknown; feedItemCount?: unknown };
  return (
    typeof record.fetchedAt === 'string' &&
    typeof record.feedItemCount === 'number' &&
    Array.isArray(record.alerts)
  );
}

export interface CapMonitoringResult {
  response: BmdCapResponse | null;
  fetchFailed: boolean;
  feedStatus: CapFeedStatus;
  resolution: CapResolution;
  lastCheckedAt: string | null;
  isLoading: boolean;
  isFetching: boolean;
  refetch: () => void;
}

export function useCapData(): CapMonitoringResult {
  const now = useNow();
  const online = useOnlineStatus();
  const query = useQuery<CapQueryValue, Error>({
    queryKey: ['bmd-cap'],
    queryFn: async () => {
      const cached = readSnapshot<unknown>('cap:global');
      const cachedValue = cached && isCapResponse(cached.payload) ? cached.payload : null;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        return { response: cachedValue, fetchFailed: false };
      }
      try {
        const response = await fetchBmdCapClient();
        writeSnapshot('cap:global', response, response.fetchedAt, response.sourceUpdatedAt);
        return { response, fetchFailed: false };
      } catch {
        return { response: cachedValue, fetchFailed: true };
      }
    },
    staleTime: 2 * 60_000,
    refetchInterval: 3 * 60_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: 1,
    retryDelay: 1500,
  });

  const response = query.data?.response ?? null;
  const fetchFailed = query.data?.fetchFailed ?? false;
  const feedStatus = classifyCapFeed({
    fetchedAt: response?.fetchedAt ?? null,
    now,
    online,
    hasSnapshot: Boolean(response),
    fetchFailed,
    alertCount: response?.alerts.length ?? 0,
  });
  const resolution = useMemo(
    () =>
      resolveCapAlerts({
        alerts: response?.alerts ?? [],
        now,
        feedStatus,
      }),
    [response, now, feedStatus],
  );

  return {
    response,
    fetchFailed,
    feedStatus,
    resolution,
    lastCheckedAt: response?.fetchedAt ?? null,
    isLoading: query.isLoading,
    isFetching: query.isFetching,
    refetch: () => {
      void query.refetch();
    },
  };
}

/* ── Unified timeline ────────────────────────────────────────────────── */
export interface TimelineData {
  items: TimelineItem[];
  cap: CapMonitoringResult;
  quakes: MonitoringResult<EarthquakeFeed>;
  air: MonitoringResult<AirQualityData>;
  now: Date;
}

export function useTimelineData(location: AdminLocation): TimelineData {
  const cap = useCapData();
  const quakes = useEarthquakes('regional_m25_90d');
  const air = useAirQuality(location);
  const now = useNow();
  const items = useMemo(
    () =>
      buildTimeline({
        capResolution: cap.resolution,
        capResponse: cap.response,
        regionalQuakes: quakes.data,
        air: air.data,
        location,
        now,
      }),
    [cap.resolution, cap.response, quakes.data, air.data, location, now],
  );
  return { items, cap, quakes, air, now };
}
