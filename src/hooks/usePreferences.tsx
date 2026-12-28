import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  DEFAULT_PREFERENCES,
  HAZARD_PREFERENCE_KEYS,
  loadPreferences,
  savePreferences,
  type HazardPreference,
  type Preferences,
  type ThemePreference,
} from '../lib/storage';

interface PreferencesContextValue {
  preferences: Preferences;
  setTheme: (theme: ThemePreference) => void;
  setDefaultLocation: (locationId: string | null) => void;
  setLastLocation: (locationId: string) => void;
  toggleFavorite: (districtId: string) => void;
  removeFavorite: (districtId: string) => void;
  setHazardVisible: (hazard: HazardPreference, visible: boolean) => void;
  resetPreferences: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function resolveTheme(theme: ThemePreference): 'light' | 'dark' {
  if (theme !== 'system') return theme;
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches)
    return 'dark';
  return 'light';
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [preferences, setPreferences] = useState<Preferences>(() => loadPreferences());

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    const apply = () => {
      document.documentElement.dataset.theme = resolveTheme(preferences.theme);
      document.documentElement.style.colorScheme = resolveTheme(preferences.theme);
    };
    apply();
    if (preferences.theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [preferences.theme]);

  const setTheme = useCallback((theme: ThemePreference) => {
    setPreferences((current) => ({ ...current, theme }));
  }, []);
  const setDefaultLocation = useCallback((locationId: string | null) => {
    setPreferences((current) => ({ ...current, defaultLocationId: locationId }));
  }, []);
  const setLastLocation = useCallback((locationId: string) => {
    setPreferences((current) =>
      current.lastLocationId === locationId ? current : { ...current, lastLocationId: locationId },
    );
  }, []);
  const toggleFavorite = useCallback((districtId: string) => {
    setPreferences((current) => {
      const exists = current.favoriteDistrictIds.includes(districtId);
      const favoriteDistrictIds = exists
        ? current.favoriteDistrictIds.filter((id) => id !== districtId)
        : [...current.favoriteDistrictIds, districtId].slice(0, 12);
      return { ...current, favoriteDistrictIds };
    });
  }, []);
  const removeFavorite = useCallback((districtId: string) => {
    setPreferences((current) => ({
      ...current,
      favoriteDistrictIds: current.favoriteDistrictIds.filter((id) => id !== districtId),
    }));
  }, []);
  const setHazardVisible = useCallback((hazard: HazardPreference, visible: boolean) => {
    setPreferences((current) => {
      const has = current.visibleHazards.includes(hazard);
      if (has === visible) return current;
      const next = visible
        ? HAZARD_PREFERENCE_KEYS.filter((key) => key === hazard || current.visibleHazards.includes(key))
        : current.visibleHazards.filter((key) => key !== hazard);
      return { ...current, visibleHazards: next.length > 0 ? next : [...HAZARD_PREFERENCE_KEYS] };
    });
  }, []);
  const resetPreferences = useCallback(() => {
    setPreferences({ ...DEFAULT_PREFERENCES, visibleHazards: [...HAZARD_PREFERENCE_KEYS] });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      preferences,
      setTheme,
      setDefaultLocation,
      setLastLocation,
      toggleFavorite,
      removeFavorite,
      setHazardVisible,
      resetPreferences,
    }),
    [
      preferences,
      setTheme,
      setDefaultLocation,
      setLastLocation,
      toggleFavorite,
      removeFavorite,
      setHazardVisible,
      resetPreferences,
    ],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesContextValue {
  const context = useContext(PreferencesContext);
  if (!context) throw new Error('usePreferences must be used inside PreferencesProvider');
  return context;
}
