import { z } from 'zod';
import type { HazardCategory } from '../types/domain';

export type ThemePreference = 'light' | 'dark' | 'system';
export const HAZARD_PREFERENCE_KEYS = ['weather', 'air_quality', 'official', 'earthquake', 'flood'] as const;
export type HazardPreference = (typeof HAZARD_PREFERENCE_KEYS)[number];

export interface Preferences {
  version: 1;
  theme: ThemePreference;
  defaultLocationId: string | null;
  lastLocationId: string | null;
  favoriteDistrictIds: string[];
  visibleHazards: HazardPreference[];
}

export const DEFAULT_PREFERENCES: Preferences = {
  version: 1,
  theme: 'system',
  defaultLocationId: null,
  lastLocationId: null,
  favoriteDistrictIds: [],
  visibleHazards: [...HAZARD_PREFERENCE_KEYS],
};

const PreferencesSchema = z.object({
  version: z.literal(1),
  theme: z.enum(['light', 'dark', 'system']),
  defaultLocationId: z.string().nullable(),
  lastLocationId: z.string().nullable(),
  favoriteDistrictIds: z.array(z.string()).max(12),
  visibleHazards: z.array(z.enum(HAZARD_PREFERENCE_KEYS)),
});

const PREFS_KEY = 'bw.prefs.v1';
const SNAPSHOTS_KEY = 'bw.snapshots.v1';
const SNAPSHOT_VERSION = 1;
const MAX_LOCATION_SNAPSHOTS = 5;
const MAX_SNAPSHOT_BYTES = 150_000;

function safeStorage(): Storage | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return localStorage;
  } catch {
    return null;
  }
}

function normalizePreferences(input: Preferences): Preferences {
  const uniqueFavorites = [...new Set(input.favoriteDistrictIds)].slice(0, 12);
  const uniqueHazards = [...new Set(input.visibleHazards)].filter((hazard): hazard is HazardPreference =>
    (HAZARD_PREFERENCE_KEYS as readonly string[]).includes(hazard),
  );
  return {
    ...input,
    favoriteDistrictIds: uniqueFavorites,
    visibleHazards: uniqueHazards.length > 0 ? uniqueHazards : [...HAZARD_PREFERENCE_KEYS],
  };
}

export function loadPreferences(storage: Storage | null = safeStorage()): Preferences {
  if (!storage) return { ...DEFAULT_PREFERENCES };
  try {
    const raw = storage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_PREFERENCES };
    const parsed = PreferencesSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { ...DEFAULT_PREFERENCES };
    return normalizePreferences(parsed.data);
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}

export function savePreferences(preferences: Preferences, storage: Storage | null = safeStorage()): boolean {
  if (!storage) return false;
  try {
    storage.setItem(PREFS_KEY, JSON.stringify(normalizePreferences(preferences)));
    return true;
  } catch {
    return false;
  }
}

export function visibleHazardSet(preferences: Preferences): Set<HazardPreference> {
  return new Set(preferences.visibleHazards);
}

export function isHazardVisible(preferences: Preferences, hazard: HazardCategory): boolean {
  if (hazard === 'weather' || hazard === 'air_quality' || hazard === 'earthquake') {
    return preferences.visibleHazards.includes(hazard);
  }
  if (hazard === 'official') return preferences.visibleHazards.includes('official');
  return preferences.visibleHazards.includes('flood');
}

interface SnapshotEntry {
  savedAt: string;
  fetchedAt: string;
  sourceUpdatedAt: string | null;
  payload: unknown;
}

interface SnapshotStore {
  version: 1;
  entries: Record<string, SnapshotEntry>;
}

function readStore(storage: Storage | null): SnapshotStore {
  if (!storage) return { version: 1, entries: {} };
  try {
    const raw = storage.getItem(SNAPSHOTS_KEY);
    if (!raw) return { version: 1, entries: {} };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return { version: 1, entries: {} };
    const record = parsed as { version?: unknown; entries?: unknown };
    if (record.version !== SNAPSHOT_VERSION || !record.entries || typeof record.entries !== 'object') {
      return { version: 1, entries: {} };
    }
    return { version: 1, entries: record.entries as Record<string, SnapshotEntry> };
  } catch {
    return { version: 1, entries: {} };
  }
}

export interface SnapshotRecord<T> {
  fetchedAt: string;
  sourceUpdatedAt: string | null;
  payload: T;
}

export function readSnapshot<T>(
  key: string,
  storage: Storage | null = safeStorage(),
): SnapshotRecord<T> | null {
  const store = readStore(storage);
  const entry = store.entries[key];
  if (!entry || typeof entry !== 'object') return null;
  if (typeof entry.fetchedAt !== 'string' || !entry.payload || typeof entry.payload !== 'object') return null;
  return {
    fetchedAt: entry.fetchedAt,
    sourceUpdatedAt: entry.sourceUpdatedAt ?? null,
    payload: entry.payload as T,
  };
}

export function writeSnapshot<T>(
  key: string,
  payload: T,
  fetchedAt: string,
  sourceUpdatedAt: string | null,
  storage: Storage | null = safeStorage(),
): boolean {
  if (!storage) return false;
  try {
    const serialized = JSON.stringify(payload);
    if (serialized.length > MAX_SNAPSHOT_BYTES) return false;
    const store = readStore(storage);
    store.entries[key] = { savedAt: fetchedAt, fetchedAt, sourceUpdatedAt, payload };
    // Cap location-scoped snapshots per provider prefix (keep newest by savedAt).
    const prefix = `${key.split(':')[0]}:`;
    const samePrefix = Object.entries(store.entries)
      .filter(([entryKey]) => entryKey.startsWith(prefix) && entryKey !== `${prefix}global`)
      .sort((a, b) => Date.parse(b[1].savedAt) - Date.parse(a[1].savedAt));
    for (const [oldKey] of samePrefix.slice(MAX_LOCATION_SNAPSHOTS)) delete store.entries[oldKey];
    storage.setItem(SNAPSHOTS_KEY, JSON.stringify(store));
    return true;
  } catch {
    return false;
  }
}

export async function clearLocalData(storage: Storage | null = safeStorage()): Promise<void> {
  try {
    if (storage) {
      storage.removeItem(PREFS_KEY);
      storage.removeItem(SNAPSHOTS_KEY);
    }
    if (typeof caches !== 'undefined') {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
  } catch {
    // Storage/caches may be unavailable; caller still reloads with defaults.
  }
}
