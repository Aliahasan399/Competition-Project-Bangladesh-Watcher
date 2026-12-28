import type { AqiBandKey, HazardCategory } from './domain';
import type { CapSeverity } from './cap';

export type TimelineItemType =
  'official_alert' | 'official_bulletin' | 'reported_event' | 'monitoring_signal';
export type TimelineVerification = 'official_bmd_cap' | 'reported_usgs' | 'derived_open_meteo_cams';
export type TimelineStatus = 'active' | 'upcoming' | 'expired' | 'reported';
export type TimelineConfirmation = 'confirmed' | 'unverified' | 'not_applicable';

export interface TimelineOriginalEnglish {
  headline: string | null;
  description: string | null;
  instruction: string | null;
}

export interface TimelineItem {
  id: string;
  providerId: 'bmd-cap' | 'usgs' | 'open-meteo-air';
  sourceId: string;
  itemType: TimelineItemType;
  title: string;
  summary: string | null;
  instruction: string | null;
  categories: HazardCategory[];
  officialSeverity: CapSeverity | null;
  derivedLevel: AqiBandKey | null;
  verification: TimelineVerification;
  status: TimelineStatus;
  confirmation: TimelineConfirmation;
  location: {
    scope: 'national' | 'division' | 'district' | 'point';
    names: string[];
    point: { latitude: number; longitude: number } | null;
  };
  issuedAt: string;
  effectiveAt: string | null;
  expiresAt: string | null;
  sourceUrl: string;
  language: 'en' | 'bn';
  originalEnglish: TimelineOriginalEnglish | null;
  referenceIncomplete?: boolean;
}

export type TimelineFilterType = 'all' | HazardCategory;
export type TimelineRange = '24h' | '7d' | '30d' | 'all';

export interface TimelineFilters {
  type: TimelineFilterType;
  range: TimelineRange;
}
