import type { AdminLocation, LatLng } from '../types/domain';

const EARTH_RADIUS_KM = 6371.0088;

export function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

export const BANGLADESH_BOUNDS = { minLat: 20.4, maxLat: 26.8, minLon: 87.8, maxLon: 92.8 } as const;
export const BANGLADESH_REGION_BBOX = { minLat: 20.5, maxLat: 26.7, minLon: 88.0, maxLon: 92.7 } as const;

export function isInBangladeshBounds(point: LatLng): boolean {
  return (
    point.latitude >= BANGLADESH_BOUNDS.minLat &&
    point.latitude <= BANGLADESH_BOUNDS.maxLat &&
    point.longitude >= BANGLADESH_BOUNDS.minLon &&
    point.longitude <= BANGLADESH_BOUNDS.maxLon
  );
}

export function isInBangladeshRegion(point: LatLng): boolean {
  return (
    point.latitude >= BANGLADESH_REGION_BBOX.minLat &&
    point.latitude <= BANGLADESH_REGION_BBOX.maxLat &&
    point.longitude >= BANGLADESH_REGION_BBOX.minLon &&
    point.longitude <= BANGLADESH_REGION_BBOX.maxLon
  );
}

export function nearestDistrict(locations: AdminLocation[], point: LatLng): AdminLocation | null {
  let best: AdminLocation | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const location of locations) {
    if (location.level !== 2) continue;
    const distance = haversineKm(point, { latitude: location.lat, longitude: location.lon });
    if (distance < bestDistance) {
      bestDistance = distance;
      best = location;
    }
  }
  return best;
}

const SEARCH_ALIASES: Record<string, string[]> = {
  bogura: ['bogra'],
  barishal: ['barisal'],
  chattogram: ['chittagong', 'ctg'],
  cumilla: ['comilla'],
  jashore: ['jessore'],
  coxsbazar: ["cox's bazar", 'coxs bazar', 'cox bazar'],
  chapainababganj: ['chapai nawabganj', 'nawabganj'],
  jhalokati: ['jhalokathi'],
  khagrachhari: ['khagrachari'],
  moulvibazar: ['maulvibazar', 'moulavi bazar'],
  netrakona: ['netrokona'],
  patuakhali: ['patuakhali'],
  gaibandha: ['gaibanda'],
  kurigram: ['kurigram'],
  lalmonirhat: ['lalmonirhat'],
};

export function normalizeSearch(value: string): string {
  return value
    .toLocaleLowerCase()
    .replace(/['’‘`\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function searchableText(location: AdminLocation): string {
  const aliases = SEARCH_ALIASES[location.nameEn.toLocaleLowerCase().replace(/[^a-z]/g, '')] ?? [];
  return [location.nameEn, location.nameBn ?? '', location.type, ...aliases].join(' ').toLocaleLowerCase();
}

export function searchLocations(locations: AdminLocation[], query: string, limit = 30): AdminLocation[] {
  const q = normalizeSearch(query);
  if (!q) return [];
  const compact = q.replace(/\s+/g, '');
  const tokens = q.split(' ').filter(Boolean);
  const scored: Array<{ location: AdminLocation; score: number }> = [];
  for (const location of locations) {
    const haystack = searchableText(location);
    const compactHay = haystack.replace(/\s+/g, '');
    if (!tokens.every((token) => haystack.includes(token) || compactHay.includes(token))) continue;
    const nameEn = normalizeSearch(location.nameEn);
    const nameBn = location.nameBn ?? '';
    const aliasKey = location.nameEn.toLocaleLowerCase().replace(/[^a-z]/g, '');
    const aliases = SEARCH_ALIASES[aliasKey] ?? [];
    const compactName = nameEn.replace(/\s+/g, '');
    let score = 4;
    if (nameEn === q || nameBn === q || aliases.includes(q)) score = 0;
    else if (nameEn.startsWith(q) || nameBn.startsWith(q) || aliases.some((alias) => alias.startsWith(q)))
      score = 1;
    else if (nameBn.includes(q)) score = 2;
    else if (
      compact &&
      (compactName === compact || aliases.some((alias) => alias.replace(/\s+/g, '') === compact))
    ) {
      score = 0.5;
    } else if (compact && compactHay.includes(compact)) score = 3;
    score += location.level * 0.01;
    scored.push({ location, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.location.nameEn.localeCompare(b.location.nameEn))
    .slice(0, limit)
    .map((item) => item.location);
}
