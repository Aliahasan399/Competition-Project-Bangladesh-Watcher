import { describe, expect, it } from 'vitest';
import { FRESHNESS_LABEL_BN, PROVIDER_FRESHNESS_MS, getFreshness } from './freshness';
import { freshnessPillText } from '../components/ui';

describe('freshness computation', () => {
  const now = new Date('2026-12-25T08:00:00.000Z');
  const fetched = (msAgo: number) => new Date(now.getTime() - msAgo).toISOString();

  it('returns fresh at the boundary and aging/stale just after', () => {
    const freshMs = 6 * 60_000;
    const agingMs = 20 * 60_000;
    const at = (ago: number, online = true) =>
      getFreshness({ fetchedAt: fetched(ago), now, online, freshForMs: freshMs, agingForMs: agingMs });
    expect(at(0)).toBe('fresh');
    expect(at(freshMs)).toBe('fresh');
    expect(at(freshMs + 1)).toBe('aging');
    expect(at(agingMs)).toBe('aging');
    expect(at(agingMs + 1)).toBe('stale');
  });

  it('forces stale when offline or when fetchedAt is unparseable', () => {
    expect(
      getFreshness({ fetchedAt: fetched(0), now, online: false, freshForMs: 1000, agingForMs: 2000 }),
    ).toBe('stale');
    expect(
      getFreshness({ fetchedAt: 'garbage', now, online: true, freshForMs: 1000, agingForMs: 2000 }),
    ).toBe('stale');
  });

  it('exposes provider freshness windows and Bangla labels', () => {
    expect(PROVIDER_FRESHNESS_MS['open-meteo-weather'].freshForMs).toBe(20 * 60_000);
    expect(PROVIDER_FRESHNESS_MS['open-meteo-air'].freshForMs).toBe(30 * 60_000);
    expect(PROVIDER_FRESHNESS_MS.usgs.agingForMs).toBe(20 * 60_000);
    expect(PROVIDER_FRESHNESS_MS['bmd-cap'].freshForMs).toBe(6 * 60_000);
    expect(FRESHNESS_LABEL_BN).toEqual({ fresh: 'হালনাগাদ', aging: 'কিছুটা পুরোনো', stale: 'পুরোনো' });
    expect(freshnessPillText('fresh')).toBe('শেষ চেক: হালনাগাদ');
    expect(freshnessPillText('fresh', true)).toBe('অফলাইন');
    expect(freshnessPillText('stale', false, 'পুরোনো — যাচাইকৃত নয়')).toBe('পুরোনো — যাচাইকৃত নয়');
  });
});
