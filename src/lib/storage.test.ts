import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  clearLocalData,
  isHazardVisible,
  loadPreferences,
  readSnapshot,
  savePreferences,
  visibleHazardSet,
  writeSnapshot,
  type Preferences,
} from './storage';

class MemoryStorage implements Storage {
  private data = new Map<string, string>();
  get length(): number {
    return this.data.size;
  }
  clear(): void {
    this.data.clear();
  }
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  key(index: number): string | null {
    return [...this.data.keys()][index] ?? null;
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

describe('preferences storage', () => {
  it('returns defaults when storage is empty or unavailable', () => {
    expect(loadPreferences(new MemoryStorage())).toEqual(DEFAULT_PREFERENCES);
    expect(loadPreferences(null)).toEqual(DEFAULT_PREFERENCES);
    const prefs = loadPreferences(new MemoryStorage());
    expect(prefs.theme).toBe('system');
    expect(prefs.visibleHazards).toEqual(['weather', 'air_quality', 'official', 'earthquake', 'flood']);
  });

  it('round-trips valid preferences and normalizes duplicate favourites/hazards', () => {
    const storage = new MemoryStorage();
    const prefs: Preferences = {
      version: 1,
      theme: 'dark',
      defaultLocationId: 'BGD008003',
      lastLocationId: 'BGD008003',
      favoriteDistrictIds: ['BGD008003', 'BGD008003', 'BGD047002'],
      visibleHazards: ['weather', 'weather', 'official'],
    };
    expect(savePreferences(prefs, storage)).toBe(true);
    const loaded = loadPreferences(storage);
    expect(loaded.theme).toBe('dark');
    expect(loaded.favoriteDistrictIds).toEqual(['BGD008003', 'BGD047002']);
    expect(loaded.visibleHazards).toEqual(['weather', 'official']);
    expect(isHazardVisible(loaded, 'weather')).toBe(true);
    expect(isHazardVisible(loaded, 'flood')).toBe(false);
    expect([...visibleHazardSet(loaded)]).toEqual(['weather', 'official']);
  });

  it('falls back to defaults on corrupt or schema-invalid data', () => {
    const storage = new MemoryStorage();
    storage.setItem('bw.prefs.v1', '{not json');
    expect(loadPreferences(storage)).toEqual(DEFAULT_PREFERENCES);
    storage.setItem('bw.prefs.v1', JSON.stringify({ version: 2, theme: 'neon' }));
    expect(loadPreferences(storage)).toEqual(DEFAULT_PREFERENCES);
    storage.setItem(
      'bw.prefs.v1',
      JSON.stringify({
        version: 1,
        theme: 'light',
        defaultLocationId: null,
        lastLocationId: null,
        favoriteDistrictIds: [],
        visibleHazards: [],
      }),
    );
    const loaded = loadPreferences(storage);
    // An empty hazard list would hide every card, so it is restored to all hazards.
    expect(loaded.visibleHazards).toHaveLength(5);
  });

  it('caps favourites at 12 on save', () => {
    const storage = new MemoryStorage();
    const favorites = Array.from({ length: 20 }, (_, index) => `BGD-${index}`);
    savePreferences({ ...DEFAULT_PREFERENCES, favoriteDistrictIds: favorites }, storage);
    expect(loadPreferences(storage).favoriteDistrictIds).toHaveLength(12);
  });

  it('handles storage exceptions gracefully', () => {
    const broken = new MemoryStorage();
    broken.setItem = () => {
      throw new Error('quota exceeded');
    };
    expect(savePreferences(DEFAULT_PREFERENCES, broken)).toBe(false);
    const throwingRead = new MemoryStorage();
    throwingRead.getItem = () => {
      throw new Error('denied');
    };
    expect(loadPreferences(throwingRead)).toEqual(DEFAULT_PREFERENCES);
  });
});

describe('last-good snapshots', () => {
  it('writes and reads a snapshot with fetch/source provenance', () => {
    const storage = new MemoryStorage();
    const payload = { alerts: [{ id: 'a' }] };
    expect(
      writeSnapshot('cap:global', payload, '2026-12-25T08:00:00.000Z', '2026-12-10T08:00:00.000Z', storage),
    ).toBe(true);
    const record = readSnapshot<typeof payload>('cap:global', storage);
    expect(record).toEqual({
      fetchedAt: '2026-12-25T08:00:00.000Z',
      sourceUpdatedAt: '2026-12-10T08:00:00.000Z',
      payload,
    });
    expect(readSnapshot('missing', storage)).toBeNull();
  });

  it('rejects oversized payloads instead of throwing', () => {
    const storage = new MemoryStorage();
    const huge = { data: 'x'.repeat(300_000) };
    expect(writeSnapshot('weather:huge', huge, '2026-12-25T08:00:00.000Z', null, storage)).toBe(false);
    expect(readSnapshot('weather:huge', storage)).toBeNull();
  });

  it('keeps at most five location-scoped snapshots per provider prefix', () => {
    const storage = new MemoryStorage();
    for (let index = 0; index < 8; index += 1) {
      writeSnapshot(
        `weather:loc-${index}`,
        { index },
        new Date(2026, 0, index + 1).toISOString(),
        null,
        storage,
      );
    }
    writeSnapshot('cap:global', { ok: true }, '2026-12-25T08:00:00.000Z', null, storage);
    const keys = [...Array(8).keys()].map((index) => `weather:loc-${index}`);
    const surviving = keys.filter((key) => readSnapshot(key, storage) !== null);
    expect(surviving).toHaveLength(5);
    // Newest saved snapshots win (loc-7 … loc-3).
    expect(surviving).toEqual([
      'weather:loc-3',
      'weather:loc-4',
      'weather:loc-5',
      'weather:loc-6',
      'weather:loc-7',
    ]);
    expect(readSnapshot('cap:global', storage)).not.toBeNull();
  });

  it('recovers from corrupt snapshot stores', () => {
    const storage = new MemoryStorage();
    storage.setItem('bw.snapshots.v1', '{"version":99}');
    expect(readSnapshot('x', storage)).toBeNull();
    storage.setItem('bw.snapshots.v1', 'garbage');
    expect(readSnapshot('x', storage)).toBeNull();
  });

  it('clears preferences and snapshots from local data', async () => {
    const storage = new MemoryStorage();
    savePreferences({ ...DEFAULT_PREFERENCES, theme: 'dark' }, storage);
    writeSnapshot('weather:x', { t: 20 }, '2026-12-25T08:00:00.000Z', null, storage);
    await clearLocalData(storage);
    expect(loadPreferences(storage)).toEqual(DEFAULT_PREFERENCES);
    expect(readSnapshot('weather:x', storage)).toBeNull();
  });
});
