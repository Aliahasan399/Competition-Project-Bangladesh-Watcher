import type {
  BmdCapResponse,
  CapAlert,
  CapArea,
  CapInfoText,
  CapMessageType,
  CapPolygon,
  CapScope,
  CapSeverity,
  CapStatus,
} from '../types/cap';

export const MIN = 60_000;
export const HOUR = 3_600_000;
export const DAY = 86_400_000;

/** Fixed clock used by every deterministic test (CAP-SM spec, 25 Dec 2026 08:00Z). */
export const NOW = new Date('2026-12-25T08:00:00.000Z');

export function at(offsetMs: number): Date {
  return new Date(NOW.getTime() + offsetMs);
}

export function isoAt(offsetMs: number): string {
  return at(offsetMs).toISOString();
}

export function makePolygon(lon = 90, lat = 23.8, size = 0.1): CapPolygon {
  return {
    coordinates: [
      [lon, lat],
      [lon + size, lat],
      [lon + size, lat + size],
      [lon, lat + size],
      [lon, lat],
    ],
  };
}

export function makeArea(polygonCount = 3, prefix = 'এলাকা'): CapArea {
  return {
    description: `${prefix} ১`,
    polygons: Array.from({ length: polygonCount }, (_, index) =>
      makePolygon(89.5 + index * 0.2, 23 + (index % 5) * 0.1),
    ),
  };
}

export function makeInfo(overrides: Partial<CapInfoText> = {}): CapInfoText {
  return {
    language: 'bn-bd',
    event: 'ঘূর্ণিঝড় সতর্কতা',
    category: 'Met',
    headline: 'উপকূলে ঘূর্ণিঝড় সতর্কতা',
    description: 'বাংলা বিবরণ: উপকূলীয় এলাকায় ঝড়ো হাওয়া ও ভারী বৃষ্টির সম্ভাবনা রয়েছে।',
    instruction: 'নিরাপদ স্থানে আশ্রয় নিন এবং সরকারি নির্দেশনা অনুসরণ করুন।',
    severity: 'severe',
    urgency: 'immediate',
    certainty: 'likely',
    effectiveAt: isoAt(-5 * MIN),
    onsetAt: null,
    expiresAt: isoAt(6 * HOUR),
    areas: [makeArea(3)],
    ...overrides,
  };
}

export function makeEnglishInfo(overrides: Partial<CapInfoText> = {}): CapInfoText {
  return makeInfo({
    language: 'en-us',
    event: 'Cyclone Warning',
    headline: 'Cyclone warning for the coast',
    description: 'English description: squally wind and heavy rain are likely along the coast.',
    instruction: 'Move to a safe shelter and follow official instructions.',
    ...overrides,
  });
}

/** Bilingual info blocks: English first, Bangla second (matching the real feed order). */
export function makeInfos(
  overrides: Partial<CapInfoText> = {},
  englishOverrides: Partial<CapInfoText> = {},
): CapInfoText[] {
  return [makeEnglishInfo({ ...englishOverrides }), makeInfo({ ...overrides })];
}

export interface AlertOverrides extends Partial<Omit<CapAlert, 'id'>> {
  id: string;
}

export function makeAlert(overrides: AlertOverrides): CapAlert {
  const { id, ...rest } = overrides;
  const base: CapAlert = {
    id,
    source: 'bmd-cap',
    feedTitle: 'BMD CAP Alert',
    rssPublishedAt: isoAt(-10 * MIN),
    status: 'actual',
    messageType: 'alert',
    scope: 'public',
    references: [],
    sentAt: isoAt(-10 * MIN),
    infos: makeInfos(),
    primaryInfoLanguage: 'bn-bd',
    webUrl: 'https://cap.bmd.gov.bd/bmd-cap-alerts/',
    capUrl: 'https://cap.bmd.gov.bd/api/cap/example.xml',
    detailStatus: 'complete',
  };
  return { ...base, ...rest, id };
}

export function activeAlert(id = 'cap-active-001', overrides: Partial<CapAlert> = {}): CapAlert {
  return makeAlert({ id, ...overrides });
}

export function expiredAlert(id = 'cap-expired-001', overrides: Partial<CapAlert> = {}): CapAlert {
  return makeAlert({
    id,
    sentAt: isoAt(-10 * HOUR),
    infos: makeInfos({ effectiveAt: isoAt(-10 * HOUR), expiresAt: isoAt(-1000) }),
    ...overrides,
  });
}

export function updateAlert(id: string, references: string[], overrides: Partial<CapAlert> = {}): CapAlert {
  return makeAlert({
    id,
    messageType: 'update',
    sentAt: isoAt(-2 * MIN),
    references: references.map((identifier) => ({
      sender: 'swc@bmd.gov.bd',
      identifier,
      sentAt: isoAt(-DAY),
    })),
    infos: makeInfos({ effectiveAt: isoAt(-1 * MIN), expiresAt: isoAt(7 * HOUR) }),
    ...overrides,
  });
}

export function cancelAlert(id: string, references: string[], overrides: Partial<CapAlert> = {}): CapAlert {
  return makeAlert({
    id,
    messageType: 'cancel',
    sentAt: isoAt(-1 * MIN),
    references: references.map((identifier) => ({
      sender: 'swc@bmd.gov.bd',
      identifier,
      sentAt: isoAt(-DAY),
    })),
    infos: makeInfos({ effectiveAt: isoAt(-1 * MIN), expiresAt: isoAt(1 * HOUR) }),
    ...overrides,
  });
}

export function makeResponse(
  alerts: CapAlert[],
  fetchedAt: string = NOW.toISOString(),
  overrides: Partial<BmdCapResponse> = {},
): BmdCapResponse {
  return {
    fetchedAt,
    sourceUpdatedAt: isoAt(-DAY),
    feedTitle: 'BMD CAP Alert',
    copyright: 'public domain',
    feedItemCount: alerts.length,
    alerts,
    warnings: [],
    ...overrides,
  };
}

export const ENUM_VARIANTS = {
  statuses: ['actual', 'exercise', 'system', 'test', 'draft', 'unknown'] as CapStatus[],
  messageTypes: ['alert', 'update', 'cancel', 'ack', 'error', 'unknown'] as CapMessageType[],
  scopes: ['public', 'restricted', 'private', 'unknown'] as CapScope[],
  severities: ['minor', 'moderate', 'severe', 'extreme', 'unknown'] as CapSeverity[],
};
