import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { DEFAULT_LOCATION, getLocationById } from '../lib/geography';
import type { AdminLocation } from '../types/domain';
import { usePreferences } from './usePreferences';

export function useSelectedLocation(): {
  location: AdminLocation;
  selectLocation: (locationId: string) => void;
} {
  const [searchParams, setSearchParams] = useSearchParams();
  const { preferences, setLastLocation } = usePreferences();
  const locParam = searchParams.get('loc');
  const fromUrl = getLocationById(locParam);
  const fromLast = getLocationById(preferences.lastLocationId);
  const fromDefault = getLocationById(preferences.defaultLocationId);
  const location = fromUrl ?? fromLast ?? fromDefault ?? DEFAULT_LOCATION;

  const selectLocation = useCallback(
    (locationId: string) => {
      const target = getLocationById(locationId);
      if (!target) return;
      const next = new URLSearchParams(searchParams);
      next.set('loc', target.id);
      setSearchParams(next);
      setLastLocation(target.id);
    },
    [searchParams, setSearchParams, setLastLocation],
  );

  return useMemo(() => ({ location, selectLocation }), [location, selectLocation]);
}
