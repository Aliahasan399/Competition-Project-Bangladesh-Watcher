export type CapSeverity = 'minor' | 'moderate' | 'severe' | 'extreme' | 'unknown';
export type CapUrgency = 'immediate' | 'expected' | 'future' | 'past' | 'unknown';
export type CapCertainty = 'observed' | 'likely' | 'possible' | 'unlikely' | 'unknown';
export type CapMessageType = 'alert' | 'update' | 'cancel' | 'ack' | 'error' | 'unknown';
export type CapStatus = 'actual' | 'exercise' | 'system' | 'test' | 'draft' | 'unknown';
export type CapScope = 'public' | 'restricted' | 'private' | 'unknown';

export interface CapPolygon {
  /** GeoJSON ring order [longitude, latitude]; closed ring. */
  coordinates: Array<[number, number]>;
}

export interface CapArea {
  description: string;
  polygons: CapPolygon[];
}

export interface CapInfoText {
  language: string;
  event: string;
  category: string | null;
  headline: string | null;
  description: string | null;
  instruction: string | null;
  severity: CapSeverity;
  urgency: CapUrgency;
  certainty: CapCertainty;
  effectiveAt: string | null;
  onsetAt: string | null;
  expiresAt: string | null;
  areas: CapArea[];
}

export interface CapReference {
  sender: string;
  identifier: string;
  sentAt: string | null;
}

export interface CapAlert {
  id: string;
  source: 'bmd-cap';
  feedTitle: string | null;
  rssPublishedAt: string | null;
  status: CapStatus;
  messageType: CapMessageType;
  scope: CapScope;
  references: CapReference[];
  sentAt: string | null;
  infos: CapInfoText[];
  primaryInfoLanguage: string | null;
  webUrl: string;
  capUrl: string;
  detailStatus: 'complete' | 'partial';
}

export interface BmdCapResponse {
  fetchedAt: string;
  sourceUpdatedAt: string | null;
  feedTitle: string | null;
  copyright: string | null;
  feedItemCount: number;
  alerts: CapAlert[];
  warnings: string[];
}

export const BMD_CAP_LANDING_URL = 'https://cap.bmd.gov.bd/bmd-cap-alerts/';

export type CapFeedStatus = 'live' | 'aging' | 'stale' | 'offline' | 'error' | 'unavailable' | 'empty_feed';

export type CapResolvedState =
  | 'active_confirmed'
  | 'active_unverified'
  | 'upcoming'
  | 'expired'
  | 'superseded'
  | 'cancelled'
  | 'non_public'
  | 'timing_unknown'
  | 'ambiguous_duplicate';

export interface ResolvedCapAlert {
  alert: CapAlert;
  state: CapResolvedState;
  info: CapInfoText | null;
  referenceIncomplete?: boolean;
  unresolvedReferenceIds?: string[];
}

export interface CapUnresolvedReference {
  referencedIdentifier: string;
  referencedBy: string;
  messageType: CapMessageType;
}

export interface CapDataQualityIssue {
  alertId: string;
  state: 'non_public' | 'timing_unknown' | 'missing_primary_info' | 'ambiguous_duplicate';
  reason: string;
}

export interface CapResolution {
  feedStatus: CapFeedStatus;
  activeConfirmed: ResolvedCapAlert[];
  activeUnverified: ResolvedCapAlert[];
  upcoming: ResolvedCapAlert[];
  expiredRecent: ResolvedCapAlert[];
  superseded: ResolvedCapAlert[];
  cancelled: ResolvedCapAlert[];
  ambiguousDuplicates: ResolvedCapAlert[];
  unresolvedReferences: CapUnresolvedReference[];
  dataQuality: CapDataQualityIssue[];
}

export function getPrimaryInfo(alert: CapAlert): CapInfoText | null {
  if (alert.infos.length === 0) return null;
  if (alert.primaryInfoLanguage) {
    const byLanguage = alert.infos.find((info) => info.language === alert.primaryInfoLanguage);
    if (byLanguage) return byLanguage;
  }
  return alert.infos[0] ?? null;
}

export function capDisplayTitle(alert: CapAlert): string {
  const info = getPrimaryInfo(alert);
  return info?.headline?.trim() || alert.feedTitle?.trim() || info?.event?.trim() || 'BMD CAP বার্তা';
}

export function getEnglishInfo(alert: CapAlert): CapInfoText | null {
  const primary = getPrimaryInfo(alert);
  const english = alert.infos.find((info) => /^en/i.test(info.language) && info !== primary);
  return english ?? null;
}
