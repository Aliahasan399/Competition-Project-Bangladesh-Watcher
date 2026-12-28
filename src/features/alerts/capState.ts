import {
  getPrimaryInfo,
  type BmdCapResponse,
  type CapAlert,
  type CapFeedStatus,
  type CapInfoText,
  type CapResolution,
  type CapUnresolvedReference,
  type ResolvedCapAlert,
} from '../../types/cap';

const THIRTY_DAYS_MS = 30 * 86_400_000;
const RECENT_BULLETIN_MS = THIRTY_DAYS_MS;

export interface ClassifyFeedInput {
  fetchedAt: string | null;
  now: Date;
  online: boolean;
  hasSnapshot: boolean;
  fetchFailed: boolean;
  alertCount: number;
}

/** Fresh <= 6 min, aging <= 20 min, stale > 20 min; offline/error handled explicitly. */
export function classifyCapFeed(input: ClassifyFeedInput): CapFeedStatus {
  if (input.fetchFailed) return input.hasSnapshot ? 'error' : 'unavailable';
  if (!input.online) return input.hasSnapshot ? 'offline' : 'unavailable';
  if (!input.fetchedAt) return 'stale';
  const fetchedMs = Date.parse(input.fetchedAt);
  if (!Number.isFinite(fetchedMs)) return 'stale';
  const ageMs = input.now.getTime() - fetchedMs;
  if (ageMs > 20 * 60_000) return 'stale';
  if (ageMs > 6 * 60_000) return 'aging';
  if (input.alertCount === 0) return 'empty_feed';
  return 'live';
}

function semanticFingerprint(alert: CapAlert): string {
  return JSON.stringify({
    messageType: alert.messageType,
    status: alert.status,
    scope: alert.scope,
    sentAt: alert.sentAt,
    references: alert.references,
    infos: alert.infos.map((info) => ({
      language: info.language,
      event: info.event,
      category: info.category,
      headline: info.headline,
      description: info.description,
      instruction: info.instruction,
      severity: info.severity,
      urgency: info.urgency,
      certainty: info.certainty,
      effectiveAt: info.effectiveAt,
      onsetAt: info.onsetAt,
      expiresAt: info.expiresAt,
      areas: info.areas,
    })),
  });
}

function emptyResolution(feedStatus: CapFeedStatus): CapResolution {
  return {
    feedStatus,
    activeConfirmed: [],
    activeUnverified: [],
    upcoming: [],
    expiredRecent: [],
    superseded: [],
    cancelled: [],
    ambiguousDuplicates: [],
    unresolvedReferences: [],
    dataQuality: [],
  };
}

function validTime(value: string | null): number | null {
  if (!value) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

export interface ResolveCapInput {
  alerts: CapAlert[];
  now: Date;
  feedStatus: CapFeedStatus;
}

/**
 * Pure, clock-driven CAP state resolution. Uncertain records never enter
 * activeConfirmed. Reference-incomplete Updates are withheld from confirmed
 * status even on a live feed.
 */
export function resolveCapAlerts(input: ResolveCapInput): CapResolution {
  const { now, feedStatus } = input;
  const resolution = emptyResolution(feedStatus);
  if (feedStatus === 'unavailable' || feedStatus === 'empty_feed') return resolution;
  const nowMs = now.getTime();

  // 1. Group by id: exact duplicates collapse; conflicting duplicates quarantine.
  const byId = new Map<string, CapAlert[]>();
  for (const alert of input.alerts) {
    const list = byId.get(alert.id);
    if (list) list.push(alert);
    else byId.set(alert.id, [alert]);
  }
  const uniqueAlerts: CapAlert[] = [];
  const ambiguousIds = new Set<string>();
  const seenIds = new Set<string>();
  for (const alert of input.alerts) {
    const group = byId.get(alert.id) ?? [alert];
    const first = group[0] ?? alert;
    if (group.length > 1) {
      const fingerprints = new Set(group.map(semanticFingerprint));
      if (fingerprints.size > 1) {
        if (!ambiguousIds.has(alert.id) && !seenIds.has(`amb:${alert.id}`)) {
          ambiguousIds.add(alert.id);
          seenIds.add(`amb:${alert.id}`);
          for (const copy of group) {
            resolution.ambiguousDuplicates.push({
              alert: copy,
              state: 'ambiguous_duplicate',
              info: getPrimaryInfo(copy),
            });
            resolution.dataQuality.push({
              alertId: copy.id,
              state: 'ambiguous_duplicate',
              reason: 'same_identifier_with_conflicting_content',
            });
          }
        }
        continue;
      }
      // Exact duplicate: keep only the first occurrence.
      if (seenIds.has(`dup:${alert.id}`)) continue;
      seenIds.add(`dup:${alert.id}`);
      uniqueAlerts.push(first);
      seenIds.add(`item:${alert.id}`);
      continue;
    }
    if (markedSeen(seenIds, alert.id)) continue;
    uniqueAlerts.push(alert);
  }

  function markedSeen(set: Set<string>, id: string): boolean {
    if (set.has(`item:${id}`)) return true;
    set.add(`item:${id}`);
    return false;
  }

  // Only complete, uniquely identified in-feed alerts can resolve a reference.
  // Partial/ambiguous/incomplete targets stay unresolved and never change state.
  const resolvableIds = new Set(
    uniqueAlerts
      .filter((alert) => alert.detailStatus === 'complete' && Boolean(getPrimaryInfo(alert)?.event.trim()))
      .map((alert) => alert.id),
  );
  const supersededIds = new Set<string>();
  const cancelledIds = new Set<string>();
  const incompleteUpdateIds = new Set<string>();
  const updateUnresolved = new Map<string, string[]>();

  // 2. Reference resolution — only exact ids inside the current deduplicated feed.
  for (const alert of uniqueAlerts) {
    if (alert.messageType !== 'update' && alert.messageType !== 'cancel') continue;
    const unresolved: CapUnresolvedReference[] = [];
    let resolvedCount = 0;
    for (const reference of alert.references) {
      const target = reference.identifier;
      if (target !== alert.id && resolvableIds.has(target) && !ambiguousIds.has(target)) {
        resolvedCount += 1;
        if (alert.messageType === 'update') supersededIds.add(target);
        else cancelledIds.add(target);
      } else {
        unresolved.push({
          referencedIdentifier: target,
          referencedBy: alert.id,
          messageType: alert.messageType,
        });
      }
    }
    resolution.unresolvedReferences.push(...unresolved);
    if (alert.messageType === 'update') {
      const referenceIncomplete =
        alert.references.length === 0 || resolvedCount !== alert.references.length || unresolved.length > 0;
      if (referenceIncomplete) {
        incompleteUpdateIds.add(alert.id);
        updateUnresolved.set(
          alert.id,
          unresolved.map((item) => item.referencedIdentifier),
        );
      }
    }
  }

  // 3. Per-alert state machine.
  for (const alert of uniqueAlerts) {
    if (supersededIds.has(alert.id)) {
      resolution.superseded.push({ alert, state: 'superseded', info: getPrimaryInfo(alert) });
      continue;
    }
    if (cancelledIds.has(alert.id)) {
      resolution.cancelled.push({ alert, state: 'cancelled', info: getPrimaryInfo(alert) });
      continue;
    }
    if (alert.messageType === 'cancel') {
      resolution.cancelled.push({ alert, state: 'cancelled', info: getPrimaryInfo(alert) });
      continue;
    }
    const primary = getPrimaryInfo(alert);
    if (
      alert.detailStatus !== 'complete' ||
      !primary ||
      !primary.event.trim() ||
      alert.primaryInfoLanguage === null
    ) {
      resolution.dataQuality.push({
        alertId: alert.id,
        state: 'missing_primary_info',
        reason: 'alert_detail_incomplete_or_missing_primary_info',
      });
      continue;
    }
    if (
      (alert.messageType !== 'alert' && alert.messageType !== 'update') ||
      alert.status !== 'actual' ||
      alert.scope !== 'public'
    ) {
      resolution.dataQuality.push({
        alertId: alert.id,
        state: 'non_public',
        reason: 'not_actual_public_alert_or_update',
      });
      continue;
    }
    const effectiveMs = validTime(primary.effectiveAt);
    const expiresMs = validTime(primary.expiresAt);
    if (effectiveMs === null || expiresMs === null || expiresMs <= effectiveMs) {
      resolution.dataQuality.push({
        alertId: alert.id,
        state: 'timing_unknown',
        reason: 'missing_or_invalid_effective_or_expiry_time',
      });
      continue;
    }
    const base: ResolvedCapAlert = { alert, state: 'active_confirmed', info: primary };
    if (nowMs >= expiresMs) {
      const sentMs = validTime(alert.sentAt) ?? effectiveMs;
      if (nowMs - sentMs <= RECENT_BULLETIN_MS) {
        resolution.expiredRecent.push({ ...base, state: 'expired' });
      }
      continue;
    }
    if (nowMs < effectiveMs) {
      resolution.upcoming.push({ ...base, state: 'upcoming' });
      continue;
    }
    const isIncompleteUpdate = alert.messageType === 'update' && incompleteUpdateIds.has(alert.id);
    if (feedStatus === 'live' && !isIncompleteUpdate) {
      resolution.activeConfirmed.push({ ...base, state: 'active_confirmed' });
    } else {
      resolution.activeUnverified.push({
        ...base,
        state: 'active_unverified',
        referenceIncomplete: isIncompleteUpdate,
        unresolvedReferenceIds: updateUnresolved.get(alert.id) ?? [],
      });
    }
  }

  return resolution;
}

export interface CapSnapshot {
  response: BmdCapResponse;
  fetchedAt: string;
}

export function capInfoLabel(info: CapInfoText | null): string {
  if (!info) return 'BMD CAP বার্তা';
  return info.headline || info.event || 'BMD CAP বার্তা';
}
