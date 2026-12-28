import type { Freshness, ProviderId } from '../types/domain';

export interface FreshnessInput {
  fetchedAt: string;
  now: Date;
  online: boolean;
  freshForMs: number;
  agingForMs: number;
}

export function getFreshness(input: FreshnessInput): Freshness {
  if (!input.online) return 'stale';
  const fetched = Date.parse(input.fetchedAt);
  if (!Number.isFinite(fetched)) return 'stale';
  const age = input.now.getTime() - fetched;
  if (age <= input.freshForMs) return 'fresh';
  if (age <= input.agingForMs) return 'aging';
  return 'stale';
}

export const PROVIDER_FRESHNESS_MS: Record<ProviderId, { freshForMs: number; agingForMs: number }> = {
  'open-meteo-weather': { freshForMs: 20 * 60_000, agingForMs: 60 * 60_000 },
  'open-meteo-air': { freshForMs: 30 * 60_000, agingForMs: 120 * 60_000 },
  usgs: { freshForMs: 6 * 60_000, agingForMs: 20 * 60_000 },
  'bmd-cap': { freshForMs: 6 * 60_000, agingForMs: 20 * 60_000 },
  ffwc: { freshForMs: 0, agingForMs: 0 },
};

export const FRESHNESS_LABEL_BN: Record<Freshness, string> = {
  fresh: 'হালনাগাদ',
  aging: 'কিছুটা পুরোনো',
  stale: 'পুরোনো',
};
