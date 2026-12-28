import { describe, expect, it } from 'vitest';
import {
  BMD_CAP_LANDING_URL,
  getEnglishInfo,
  getPrimaryInfo,
  type CapAlert,
  type CapResolution,
  type ResolvedCapAlert,
} from '../../types/cap';
import { buildTimeline, countTimelineByType, filterTimeline } from './buildTimeline';
import { classifyCapFeed, resolveCapAlerts } from './capState';
import { CAP_COPY, canDrawCapPolygons, capDataQualityWarnings } from './capCopy';
import { DEFAULT_LOCATION } from '../../lib/geography';
import realFeedJson from '../../test/fixtures/cap/real-bmd-cap-2026-12-27.json';
import {
  DAY,
  HOUR,
  MIN,
  NOW,
  activeAlert,
  at,
  cancelAlert,
  expiredAlert,
  isoAt,
  makeAlert,
  makeArea,
  makeInfo,
  makeInfos,
  makeResponse,
  updateAlert,
  type AlertOverrides,
} from '../../test/capBuilders';
import type { BmdCapResponse } from '../../types/cap';

/* ── Helpers ─────────────────────────────────────────────────────────── */
function resolve(
  alerts: CapAlert[],
  feedStatus: Parameters<typeof resolveCapAlerts>[0]['feedStatus'],
  now: Date = NOW,
): CapResolution {
  return resolveCapAlerts({ alerts, now, feedStatus });
}

function primaryPolygonCount(alert: CapAlert): number {
  const info = getPrimaryInfo(alert);
  return info ? info.areas.reduce((sum, area) => sum + area.polygons.length, 0) : 0;
}

function timelineFor(
  resolution: CapResolution,
  now: Date = NOW,
  capResponse: BmdCapResponse | null = makeResponse([]),
) {
  return buildTimeline({
    capResolution: resolution,
    capResponse,
    regionalQuakes: null,
    air: null,
    location: DEFAULT_LOCATION,
    now,
  });
}

function ids(list: ResolvedCapAlert[]): string[] {
  return list.map((item) => item.alert.id);
}

/** Global invariants that must hold for every resolution (test spec section 4). */
function assertInvariants(res: CapResolution, now: Date = NOW): void {
  // 1. Confirmed-active safety
  for (const resolved of res.activeConfirmed) {
    const info = resolved.info ?? getPrimaryInfo(resolved.alert);
    expect(res.feedStatus).toBe('live');
    expect(resolved.state).toBe('active_confirmed');
    expect(resolved.alert.status).toBe('actual');
    expect(resolved.alert.scope).toBe('public');
    expect(['alert', 'update']).toContain(resolved.alert.messageType);
    expect(resolved.alert.detailStatus).toBe('complete');
    expect(info).not.toBeNull();
    expect(info!.event.trim().length).toBeGreaterThan(0);
    expect(resolved.alert.messageType === 'update' ? resolved.alert.references.length > 0 : true).toBe(true);
    const effective = Date.parse(info!.effectiveAt ?? '');
    const expires = Date.parse(info!.expiresAt ?? '');
    expect(Number.isFinite(effective)).toBe(true);
    expect(Number.isFinite(expires)).toBe(true);
    expect(effective).toBeLessThanOrEqual(now.getTime());
    expect(now.getTime()).toBeLessThan(expires);
  }

  // 2. No stale polygons
  expect(canDrawCapPolygons(res)).toBe(res.feedStatus === 'live' && res.activeConfirmed.length > 0);

  // Buckets are disjoint from activeConfirmed and internally unique
  const confirmedIds = new Set(ids(res.activeConfirmed));
  const otherBuckets: Array<[string, ResolvedCapAlert[], boolean]> = [
    ['activeConfirmed', res.activeConfirmed, true],
    ['activeUnverified', res.activeUnverified, true],
    ['upcoming', res.upcoming, true],
    ['expiredRecent', res.expiredRecent, true],
    ['superseded', res.superseded, true],
    ['cancelled', res.cancelled, true],
    ['ambiguousDuplicates', res.ambiguousDuplicates, false],
  ];
  for (const [name, list, unique] of otherBuckets) {
    if (unique) expect(new Set(ids(list)).size, `${name} has duplicate ids`).toBe(list.length);
    if (name !== 'activeConfirmed') {
      for (const resolved of list) {
        expect(
          confirmedIds.has(resolved.alert.id),
          `${resolved.alert.id} in ${name} and activeConfirmed`,
        ).toBe(false);
      }
    }
  }
  if (res.feedStatus !== 'live') expect(res.activeConfirmed).toHaveLength(0);
}

/* ── Tests ───────────────────────────────────────────────────────────── */
describe('CAP state machine (CAP-SM-01…27)', () => {
  it('CAP-SM-01: an active official alert on a live feed is confirmed with bilingual display', () => {
    const alert = activeAlert();
    const res = resolve([alert], 'live');
    expect(ids(res.activeConfirmed)).toEqual([alert.id]);
    expect(res.activeUnverified).toEqual([]);
    expect(res.upcoming).toEqual([]);
    expect(res.expiredRecent).toEqual([]);
    expect(res.ambiguousDuplicates).toEqual([]);
    assertInvariants(res);

    const items = timelineFor(res);
    expect(items).toHaveLength(1);
    const item = items[0]!;
    expect(item.itemType).toBe('official_alert');
    expect(item.status).toBe('active');
    expect(item.confirmation).toBe('confirmed');
    expect(item.categories).toEqual(expect.arrayContaining(['official', 'weather']));
    expect(item.officialSeverity).toBe('severe');
    expect(item.language).toBe('bn');
    expect(item.title).toBe('উপকূলে ঘূর্ণিঝড় সতর্কতা');
    expect(item.summary).toContain('বাংলা বিবরণ');
    expect(item.instruction).toContain('নিরাপদ স্থানে আশ্রয়');
    expect(item.originalEnglish?.headline).toBe('Cyclone warning for the coast');
    expect(item.originalEnglish?.description).toContain('English description');
    expect(primaryPolygonCount(alert)).toBe(3);
    expect(canDrawCapPolygons(res)).toBe(true);
    const copy = CAP_COPY.scopedNone(false);
    expect(copy).not.toBe(item.title);
    expect(res.activeConfirmed).toHaveLength(1);
  });

  it('CAP-SM-02: aging/stale feeds never confirm an active-looking alert; boundaries are exact', () => {
    const alert = activeAlert();
    for (const [ageMs, expected] of [
      [0, 'live'],
      [6 * MIN, 'live'],
      [6 * MIN + 1_000, 'aging'],
      [20 * MIN, 'aging'],
      [20 * MIN + 1_000, 'stale'],
    ] as const) {
      const status = classifyCapFeed({
        fetchedAt: at(-ageMs).toISOString(),
        now: NOW,
        online: true,
        hasSnapshot: true,
        fetchFailed: false,
        alertCount: 1,
      });
      expect(status, `age ${ageMs}`).toBe(expected);
    }

    for (const feedStatus of ['aging', 'stale'] as const) {
      const res = resolve([alert], feedStatus);
      expect(res.activeConfirmed).toEqual([]);
      expect(ids(res.activeUnverified)).toEqual([alert.id]);
      expect(canDrawCapPolygons(res)).toBe(false);
      assertInvariants(res);
      const item = timelineFor(res)[0]!;
      expect(item.confirmation).toBe('unverified');
      expect(CAP_COPY.unverifiedActive).toContain('মানচিত্রে এলাকা দেখানো হচ্ছে না');
    }
    expect(CAP_COPY.scopedNone(true)).not.toContain('সব নিরাপদ');
  });

  it('CAP-SM-03: expired alerts become neutral bulletins and old ones drop after 30 days', () => {
    const expired = expiredAlert();
    const res = resolve([expired], 'live');
    expect(res.activeConfirmed).toEqual([]);
    expect(res.activeUnverified).toEqual([]);
    expect(ids(res.expiredRecent)).toEqual([expired.id]);
    expect(canDrawCapPolygons(res)).toBe(false);
    const item = timelineFor(res)[0]!;
    expect(item.itemType).toBe('official_bulletin');
    expect(item.status).toBe('expired');
    assertInvariants(res);

    // Boundary: expiresAt == now counts as expired.
    const boundary = activeAlert('cap-boundary', { infos: makeInfos({ expiresAt: NOW.toISOString() }) });
    const boundaryRes = resolve([boundary], 'live');
    expect(boundaryRes.activeConfirmed).toEqual([]);
    expect(ids(boundaryRes.expiredRecent)).toEqual(['cap-boundary']);

    // CAP-SM-03b: older than 30 days is dropped from expiredRecent.
    const old = makeAlert({
      id: 'cap-old',
      sentAt: isoAt(-31 * DAY),
      infos: makeInfos({ effectiveAt: isoAt(-31 * DAY), expiresAt: isoAt(-10 * DAY) }),
    });
    const oldRes = resolve([old], 'live');
    expect(oldRes.expiredRecent).toEqual([]);
    expect(oldRes.activeConfirmed).toEqual([]);
    assertInvariants(oldRes);
  });

  it('CAP-SM-04: future effective alerts are upcoming, never active; invalid windows are timing_unknown', () => {
    const future = activeAlert('cap-future', {
      infos: makeInfos({ effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(8 * HOUR) }),
    });
    const res = resolve([future], 'live');
    expect(ids(res.upcoming)).toEqual(['cap-future']);
    expect(res.activeConfirmed).toEqual([]);
    expect(canDrawCapPolygons(res)).toBe(false);
    const item = timelineFor(res)[0]!;
    expect(item.status).toBe('upcoming');
    expect(item.itemType).toBe('official_alert');
    assertInvariants(res);

    const invalid = activeAlert('cap-invalid-window', {
      infos: makeInfos({ effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(1 * HOUR) }),
    });
    const invalidRes = resolve([invalid], 'live');
    expect(invalidRes.upcoming).toEqual([]);
    expect(invalidRes.activeConfirmed).toEqual([]);
    expect(invalidRes.activeUnverified).toEqual([]);
    expect(invalidRes.dataQuality).toEqual([
      {
        alertId: 'cap-invalid-window',
        state: 'timing_unknown',
        reason: 'missing_or_invalid_effective_or_expiry_time',
      },
    ]);
    expect(timelineFor(invalidRes)).toEqual([]);
    assertInvariants(invalidRes);
  });

  it('CAP-SM-05: an in-feed Cancel cancels the target even with a future expiry, on live and stale feeds', () => {
    const cancel = cancelAlert('cap-cancel-1', ['cap-target']);
    const target = activeAlert('cap-target');
    for (const feedStatus of ['live', 'stale'] as const) {
      const res = resolve([cancel, target], feedStatus);
      expect(ids(res.cancelled)).toEqual(expect.arrayContaining(['cap-target', 'cap-cancel-1']));
      expect(res.activeConfirmed).toEqual([]);
      expect(res.activeUnverified).toEqual([]);
      expect(timelineFor(res)).toEqual([]);
      expect(canDrawCapPolygons(res)).toBe(false);
      assertInvariants(res);
    }
  });

  it('CAP-SM-06: an Update with fully resolved in-feed references supersedes the old alert and is confirmed from its own primary info', () => {
    const original = activeAlert('cap-orig');
    const update = updateAlert('cap-updated', ['cap-orig'], {
      infos: makeInfos(
        {
          headline: 'হালনাগাদ ঘূর্ণিঝড় সতর্কতা',
          areas: [{ description: 'খুলনা', polygons: [makeArea(2).polygons[0]!, makeArea(2).polygons[1]!] }],
        },
        {
          areas: [
            {
              description: 'Khulna',
              polygons: [
                makeArea(5).polygons[0]!,
                makeArea(5).polygons[1]!,
                makeArea(5).polygons[2]!,
                makeArea(5).polygons[3]!,
                makeArea(5).polygons[4]!,
              ],
            },
          ],
        },
      ),
    });
    const res = resolve([update, original], 'live');
    expect(ids(res.superseded)).toEqual(['cap-orig']);
    expect(ids(res.activeConfirmed)).toEqual(['cap-updated']);
    expect(res.activeConfirmed[0]!.alert.id).toBe('cap-updated');
    expect(res.activeUnverified).toEqual([]);
    expect(primaryPolygonCount(res.activeConfirmed[0]!.alert)).toBe(2);
    expect(canDrawCapPolygons(res)).toBe(true);
    const items = timelineFor(res);
    expect(items).toHaveLength(1);
    expect(items[0]!.title).toBe('হালনাগাদ ঘূর্ণিঝড় সতর্কতা');
    expect(items[0]!.confirmation).toBe('confirmed');
    assertInvariants(res);
  });

  it('CAP-SM-07: superseded alerts stay inactive even when the replacement is uncertain', () => {
    const oldA = activeAlert('cap-old-a');
    const oldB = activeAlert('cap-old-b');
    const noExpiry = updateAlert('cap-update-x', ['cap-old-a', 'cap-old-b'], {
      infos: makeInfos({ expiresAt: null }),
    });
    const liveRes = resolve([noExpiry, oldA, oldB], 'live');
    expect(ids(liveRes.superseded).sort()).toEqual(['cap-old-a', 'cap-old-b']);
    expect(liveRes.activeConfirmed).toEqual([]);
    expect(liveRes.activeUnverified).toEqual([]);
    expect(liveRes.upcoming).toEqual([]);
    expect(liveRes.expiredRecent).toEqual([]);
    expect(
      liveRes.dataQuality.some(
        (issue) => issue.alertId === 'cap-update-x' && issue.state === 'timing_unknown',
      ),
    ).toBe(true);
    expect(canDrawCapPolygons(liveRes)).toBe(false);
    assertInvariants(liveRes);

    const validUpdate = updateAlert('cap-update-y', ['cap-old-a', 'cap-old-b']);
    const staleRes = resolve([validUpdate, oldA, oldB], 'stale');
    expect(ids(staleRes.superseded).sort()).toEqual(['cap-old-a', 'cap-old-b']);
    expect(staleRes.activeConfirmed).toEqual([]);
    expect(ids(staleRes.activeUnverified)).toEqual(['cap-update-y']);
    assertInvariants(staleRes);
  });

  it('CAP-SM-08a: an Update referencing items outside the latest five is never confirmed (even on a live feed)', () => {
    const update = updateAlert('cap-update-x', ['outside-feed-id-1', 'outside-feed-id-2'], {
      sentAt: isoAt(-2 * MIN),
    });
    const res = resolve([update], 'live');
    expect(res.unresolvedReferences).toEqual([
      { referencedIdentifier: 'outside-feed-id-1', referencedBy: 'cap-update-x', messageType: 'update' },
      { referencedIdentifier: 'outside-feed-id-2', referencedBy: 'cap-update-x', messageType: 'update' },
    ]);
    expect(res.activeConfirmed).toEqual([]);
    expect(ids(res.activeUnverified)).toEqual(['cap-update-x']);
    const unverified = res.activeUnverified[0]!;
    expect(unverified.referenceIncomplete).toBe(true);
    expect(unverified.unresolvedReferenceIds).toEqual(['outside-feed-id-1', 'outside-feed-id-2']);
    expect(unverified.info?.headline).toBe('উপকূলে ঘূর্ণিঝড় সতর্কতা');
    expect(canDrawCapPolygons(res)).toBe(false);
    const item = timelineFor(res)[0]!;
    expect(item.confirmation).toBe('unverified');
    expect(item.referenceIncomplete).toBe(true);
    expect(CAP_COPY.referenceIncomplete).toBe(
      'হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না; মানচিত্রে এলাকা দেখানো হচ্ছে না। BMD CAP পেজে দেখুন।',
    );
    expect(CAP_COPY.referenceIncomplete).toContain('BMD CAP পেজে দেখুন');
    assertInvariants(res);

    // Variant: zero references is also reference-incomplete.
    const zeroRefs = updateAlert('cap-update-zero', []);
    const zeroRes = resolve([zeroRefs], 'live');
    expect(zeroRes.activeConfirmed).toEqual([]);
    expect(ids(zeroRes.activeUnverified)).toEqual(['cap-update-zero']);
    expect(zeroRes.activeUnverified[0]!.referenceIncomplete).toBe(true);
    assertInvariants(zeroRes);
  });

  it('CAP-SM-08b: unresolved references plus uncertain own fields cannot be promoted to confirmed', () => {
    const update = updateAlert('cap-update-x', ['outside-feed-id-1'], {
      infos: makeInfos({ expiresAt: null }),
    });
    const res = resolve([update], 'live');
    expect(res.unresolvedReferences).toHaveLength(1);
    expect(res.activeConfirmed).toEqual([]);
    expect(res.activeUnverified).toEqual([]);
    expect(res.upcoming).toEqual([]);
    expect(
      res.dataQuality.some((issue) => issue.alertId === 'cap-update-x' && issue.state === 'timing_unknown'),
    ).toBe(true);
    assertInvariants(res);

    const validUpdate = updateAlert('cap-update-x', ['outside-feed-id-1']);
    const staleRes = resolve([validUpdate], 'stale');
    expect(staleRes.activeConfirmed).toEqual([]);
    expect(ids(staleRes.activeUnverified)).toEqual(['cap-update-x']);
    expect(staleRes.activeUnverified[0]!.referenceIncomplete).toBe(true);
    assertInvariants(staleRes);
  });

  it('CAP-SM-09: a Cancel referencing an out-of-feed id changes nothing else and never appears as an emergency', () => {
    const cancel = cancelAlert('cap-cancel-outside', ['cap-older-not-in-feed']);
    const other = activeAlert('cap-other-active');
    const res = resolve([cancel, other], 'live');
    expect(res.unresolvedReferences).toEqual([
      {
        referencedIdentifier: 'cap-older-not-in-feed',
        referencedBy: 'cap-cancel-outside',
        messageType: 'cancel',
      },
    ]);
    expect(ids(res.activeConfirmed)).toEqual(['cap-other-active']);
    const items = timelineFor(res);
    expect(items.map((item) => item.sourceId)).toEqual(['cap-other-active']);
    expect(ids(res.cancelled)).toContain('cap-cancel-outside');
    assertInvariants(res);

    const staleRes = resolve([cancel, other], 'stale');
    expect(staleRes.activeConfirmed).toEqual([]);
    expect(ids(staleRes.activeUnverified)).toEqual(['cap-other-active']);
    assertInvariants(staleRes);
  });

  it('CAP-SM-10: a reference to a partial or ambiguous target is unresolved and never changes state', () => {
    const partial = makeAlert({
      id: 'cap-partial',
      detailStatus: 'partial',
      infos: [],
      primaryInfoLanguage: null,
    });
    const update = updateAlert('cap-update-y', ['cap-partial']);
    const res = resolve([update, partial], 'live');
    expect(res.activeConfirmed).toEqual([]);
    // Own fields are valid and the feed is live, but the target is partial → reference-incomplete.
    expect(ids(res.activeUnverified)).toEqual(['cap-update-y']);
    expect(res.activeUnverified[0]!.referenceIncomplete).toBe(true);
    expect(res.unresolvedReferences).toEqual([
      { referencedIdentifier: 'cap-partial', referencedBy: 'cap-update-y', messageType: 'update' },
    ]);
    expect(res.dataQuality).toEqual(
      expect.arrayContaining([
        {
          alertId: 'cap-partial',
          state: 'missing_primary_info',
          reason: 'alert_detail_incomplete_or_missing_primary_info',
        },
      ]),
    );
    expect(
      res.dataQuality.some((issue) => issue.alertId === 'cap-update-y' && issue.state === 'timing_unknown'),
    ).toBe(false);
    assertInvariants(res);

    // Ambiguous target variant: conflicting duplicates cannot resolve a reference either.
    const conflictA = activeAlert('cap-amb');
    const conflictB = activeAlert('cap-amb', { sentAt: isoAt(-15 * MIN) });
    const updateAmb = updateAlert('cap-update-z', ['cap-amb']);
    const resAmb = resolve([updateAmb, conflictA, conflictB], 'live');
    expect(resAmb.activeConfirmed).toEqual([]);
    expect(ids(resAmb.activeUnverified)).toEqual(['cap-update-z']);
    expect(resAmb.activeUnverified[0]!.referenceIncomplete).toBe(true);
    expect(resAmb.unresolvedReferences).toEqual([
      { referencedIdentifier: 'cap-amb', referencedBy: 'cap-update-z', messageType: 'update' },
    ]);
    expect(resAmb.ambiguousDuplicates).toHaveLength(2);
    assertInvariants(resAmb);
  });

  it('CAP-SM-11: stale feed with previously active snapshot downgrades to unverified and removes polygons', () => {
    const alert = activeAlert();
    const stale = resolve([alert], 'stale');
    expect(stale.activeConfirmed).toEqual([]);
    expect(ids(stale.activeUnverified)).toEqual([alert.id]);
    expect(canDrawCapPolygons(stale)).toBe(false);
    expect(timelineFor(stale)[0]!.confirmation).toBe('unverified');
    assertInvariants(stale);
  });

  it('CAP-SM-12: offline feed is never confirmed; expired snapshot items become expired', () => {
    const alert = activeAlert();
    const offline = resolve([alert], 'offline');
    expect(offline.activeConfirmed).toEqual([]);
    expect(ids(offline.activeUnverified)).toEqual([alert.id]);
    expect(canDrawCapPolygons(offline)).toBe(false);
    assertInvariants(offline);

    const later = at(7 * HOUR);
    const offlineExpired = resolve([alert], 'offline', later);
    expect(offlineExpired.activeUnverified).toEqual([]);
    expect(ids(offlineExpired.expiredRecent)).toEqual([alert.id]);
    assertInvariants(offlineExpired, later);

    expect(
      classifyCapFeed({
        fetchedAt: NOW.toISOString(),
        now: NOW,
        online: false,
        hasSnapshot: true,
        fetchFailed: false,
        alertCount: 1,
      }),
    ).toBe('offline');
    expect(
      classifyCapFeed({
        fetchedAt: null,
        now: NOW,
        online: false,
        hasSnapshot: false,
        fetchFailed: false,
        alertCount: 0,
      }),
    ).toBe('unavailable');
  });

  it('CAP-SM-13/14: fetch error uses a saved snapshot as unverified, or is unavailable with no snapshot', () => {
    const alert = activeAlert();
    expect(
      classifyCapFeed({
        fetchedAt: at(-8 * MIN).toISOString(),
        now: NOW,
        online: true,
        hasSnapshot: true,
        fetchFailed: true,
        alertCount: 1,
      }),
    ).toBe('error');
    const withSnapshot = resolve([alert], 'error');
    expect(withSnapshot.activeConfirmed).toEqual([]);
    expect(ids(withSnapshot.activeUnverified)).toEqual([alert.id]);
    expect(CAP_COPY.errorWithSnapshot).toContain('সর্বশেষ সংরক্ষিত তথ্য');
    assertInvariants(withSnapshot);

    expect(
      classifyCapFeed({
        fetchedAt: null,
        now: NOW,
        online: true,
        hasSnapshot: false,
        fetchFailed: true,
        alertCount: 0,
      }),
    ).toBe('unavailable');
    const unavailable = resolve([], 'unavailable');
    expect(unavailable.activeConfirmed).toEqual([]);
    expect(timelineFor(unavailable)).toEqual([]);
    expect(CAP_COPY.unavailable).toBe('BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন।');
    assertInvariants(unavailable);
  });

  it('CAP-SM-15: partial alerts are excluded from every emergency bucket', () => {
    const partial = makeAlert({
      id: 'cap-partial',
      detailStatus: 'partial',
      infos: [],
      primaryInfoLanguage: null,
    });
    const valid = activeAlert('cap-valid');
    const res = resolve([partial, valid], 'live');
    expect(ids(res.activeConfirmed)).toEqual(['cap-valid']);
    expect(res.activeUnverified).toEqual([]);
    expect(res.upcoming).toEqual([]);
    expect(res.expiredRecent).toEqual([]);
    expect(
      res.dataQuality.some(
        (issue) => issue.alertId === 'cap-partial' && issue.state === 'missing_primary_info',
      ),
    ).toBe(true);
    expect(timelineFor(res).map((item) => item.sourceId)).toEqual(['cap-valid']);
    assertInvariants(res);
  });

  it('CAP-SM-16: exact duplicate ids with identical content collapse to one alert', () => {
    const copyA = activeAlert('cap-dup');
    const copyB = activeAlert('cap-dup');
    const res = resolve([copyA, copyB], 'live');
    expect(res.activeConfirmed).toHaveLength(1);
    expect(res.activeConfirmed[0]!.alert).toBe(copyA);
    expect(res.ambiguousDuplicates).toEqual([]);
    expect(primaryPolygonCount(res.activeConfirmed[0]!.alert)).toBe(3);
    expect(timelineFor(res)).toHaveLength(1);
    assertInvariants(res);
  });

  it('CAP-SM-17: duplicate ids with conflicting content are quarantined and cannot confirm or resolve references', () => {
    const copyA = activeAlert('cap-conflict');
    const copyB = activeAlert('cap-conflict', { sentAt: isoAt(-11 * MIN) });
    const update = updateAlert('cap-update-ref', ['cap-conflict']);
    const res = resolve([copyA, copyB, update], 'live');
    expect(res.activeConfirmed).toEqual([]);
    expect(res.ambiguousDuplicates).toHaveLength(2);
    expect(res.dataQuality.filter((issue) => issue.state === 'ambiguous_duplicate')).toHaveLength(2);
    expect(res.unresolvedReferences).toEqual([
      { referencedIdentifier: 'cap-conflict', referencedBy: 'cap-update-ref', messageType: 'update' },
    ]);
    expect(res.activeUnverified.map((item) => item.alert.id)).toEqual(['cap-update-ref']);
    expect(res.activeUnverified[0]!.referenceIncomplete).toBe(true);
    expect(canDrawCapPolygons(res)).toBe(false);
    expect(capDataQualityWarnings(res)).toContain(CAP_COPY.ambiguousWarning);
    assertInvariants(res);
  });

  it('CAP-SM-18: non-public scope/status never appears as an alert', () => {
    const variants: Array<[string, AlertOverrides]> = [
      ['restricted', { id: 'cap-scope-r', scope: 'restricted' }],
      ['private', { id: 'cap-scope-p', scope: 'private' }],
      ['system', { id: 'cap-status-s', status: 'system' }],
      ['draft', { id: 'cap-status-d', status: 'draft' }],
    ];
    for (const [label, overrides] of variants) {
      const alert = makeAlert(overrides);
      const res = resolve([alert], 'live');
      expect(res.activeConfirmed, label).toEqual([]);
      expect(res.activeUnverified, label).toEqual([]);
      expect(res.upcoming, label).toEqual([]);
      expect(res.expiredRecent, label).toEqual([]);
      expect(
        res.dataQuality.some((issue) => issue.alertId === alert.id && issue.state === 'non_public'),
        label,
      ).toBe(true);
      expect(timelineFor(res), label).toEqual([]);
      assertInvariants(res);
    }
  });

  it('CAP-SM-19: test/exercise/ack/error/unknown messages are never emergency items', () => {
    const variants: CapAlert[] = [
      makeAlert({ id: 'cap-exercise', status: 'exercise' }),
      makeAlert({ id: 'cap-test', status: 'test' }),
      makeAlert({ id: 'cap-ack', messageType: 'ack' }),
      makeAlert({ id: 'cap-error', messageType: 'error' }),
      makeAlert({ id: 'cap-unknown-type', messageType: 'unknown' }),
    ];
    const res = resolve(variants, 'live');
    expect(res.activeConfirmed).toEqual([]);
    expect(res.activeUnverified).toEqual([]);
    expect(res.upcoming).toEqual([]);
    expect(res.expiredRecent).toEqual([]);
    expect(res.cancelled).toEqual([]);
    expect(res.dataQuality.filter((issue) => issue.state === 'non_public')).toHaveLength(5);
    expect(timelineFor(res)).toEqual([]);
    assertInvariants(res);
  });

  describe('CAP-SM-20: multiple language info blocks', () => {
    it('(a) chooses the Bangla block first regardless of order and keeps English as original', () => {
      const bnFirst = activeAlert('cap-bn-first', { infos: makeInfos() });
      const enFirst = activeAlert('cap-en-first', { infos: [...makeInfos()] });
      for (const alert of [bnFirst, enFirst]) {
        // Built with en-us then bn-bd; reversed variant tested below.
        const res = resolve([alert], 'live');
        const confirmed = res.activeConfirmed[0]!;
        expect(confirmed.alert.primaryInfoLanguage).toBe('bn-bd');
        expect(confirmed.info?.language).toBe('bn-bd');
        const item = timelineFor(res)[0]!;
        expect(item.language).toBe('bn');
        expect(item.title).toBe('উপকূলে ঘূর্ণিঝড় সতর্কতা');
        expect(item.originalEnglish?.headline).toBe('Cyclone warning for the coast');
        expect(getEnglishInfo(alert)?.language).toBe('en-us');
      }
      const reversed = activeAlert('cap-reversed', { infos: [makeInfos()[1]!, makeInfos()[0]!] });
      const reversedRes = resolve([reversed], 'live');
      expect(reversedRes.activeConfirmed[0]!.info?.language).toBe('bn-bd');
      assertInvariants(reversedRes);
    });

    it('(b) falls back to English only when the Bangla block lacks required event/headline-description', () => {
      const alert = activeAlert('cap-bn-incomplete', {
        infos: makeInfos({ event: '', headline: null, description: null }),
        primaryInfoLanguage: 'en-us',
      });
      const res = resolve([alert], 'live');
      const confirmed = res.activeConfirmed[0]!;
      expect(confirmed.info?.language).toBe('en-us');
      const item = timelineFor(res)[0]!;
      expect(item.language).toBe('en');
      expect(item.title).toBe('Cyclone warning for the coast');
      expect(item.summary).toContain('English description');
      expect(item.originalEnglish).toBeNull();
      assertInvariants(res);
    });

    it('(c) never borrows expiry from the other language block', () => {
      const alert = activeAlert('cap-bn-no-expiry', {
        infos: [
          makeInfo({ language: 'en-us', event: 'Cyclone Warning', expiresAt: isoAt(6 * HOUR) }),
          makeInfo({ language: 'bn-bd', expiresAt: null }),
        ],
      });
      const res = resolve([alert], 'live');
      expect(res.activeConfirmed).toEqual([]);
      expect(res.activeUnverified).toEqual([]);
      expect(res.upcoming).toEqual([]);
      expect(
        res.dataQuality.some(
          (issue) => issue.alertId === 'cap-bn-no-expiry' && issue.state === 'timing_unknown',
        ),
      ).toBe(true);
      assertInvariants(res);
    });

    it('(d) uses polygons from the primary info block only, never doubled', () => {
      const alert = activeAlert('cap-polygons', {
        infos: makeInfos(
          { areas: [{ description: 'বাংলা', polygons: makeArea(7).polygons }] },
          { areas: [{ description: 'English', polygons: makeArea(5).polygons }] },
        ),
      });
      const res = resolve([alert], 'live');
      expect(res.activeConfirmed).toHaveLength(1);
      expect(getPrimaryInfo(res.activeConfirmed[0]!.alert)?.areas[0]!.polygons).toHaveLength(7);
      expect(getEnglishInfo(alert)?.areas[0]!.polygons).toHaveLength(5);
      expect(primaryPolygonCount(res.activeConfirmed[0]!.alert)).toBe(7);
      assertInvariants(res);
    });
  });

  it('CAP-SM-21: missing/invalid effective or expiry times are timing_unknown and never active', () => {
    const variants: Array<[string, Partial<{ effectiveAt: string | null; expiresAt: string | null }>]> = [
      ['missing-expiry', { expiresAt: null }],
      ['invalid-expiry', { expiresAt: 'not-a-date' }],
      ['missing-effective', { effectiveAt: null }],
      ['expires-equals-effective', { effectiveAt: isoAt(HOUR), expiresAt: isoAt(HOUR) }],
      ['expires-before-effective', { effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(HOUR) }],
    ];
    for (const [label, infoOverrides] of variants) {
      const alert = activeAlert(`cap-${label}`, {
        infos: makeInfos(infoOverrides),
        rssPublishedAt: isoAt(-10 * MIN),
      });
      const res = resolve([alert], 'live');
      expect(res.activeConfirmed, label).toEqual([]);
      expect(res.activeUnverified, label).toEqual([]);
      expect(res.upcoming, label).toEqual([]);
      expect(res.expiredRecent, label).toEqual([]);
      expect(
        res.dataQuality.some((issue) => issue.alertId === alert.id && issue.state === 'timing_unknown'),
        label,
      ).toBe(true);
      expect(timelineFor(res), label).toEqual([]);
      assertInvariants(res);
    }
  });

  it('CAP-SM-22: an empty RSS feed is an anomaly, not a healthy zero-active state', () => {
    const status = classifyCapFeed({
      fetchedAt: NOW.toISOString(),
      now: NOW,
      online: true,
      hasSnapshot: true,
      fetchFailed: false,
      alertCount: 0,
    });
    expect(status).toBe('empty_feed');
    const res = resolve([], 'empty_feed');
    expect(res.activeConfirmed).toEqual([]);
    expect(CAP_COPY.emptyFeed).toBe(
      'BMD CAP ফিড খালি এসেছে — সতর্কতা নেই বলা যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন।',
    );
    expect(BMD_CAP_LANDING_URL).toBe('https://cap.bmd.gov.bd/bmd-cap-alerts/');
    expect(CAP_COPY.emptyFeed).not.toContain('০টি');
    assertInvariants(res);
  });

  it('CAP-SM-23: real captured feed (27 Dec 2026) is live, has zero active alerts, and never produces a nationwide all-clear', () => {
    const feed = realFeedJson as unknown as BmdCapResponse;
    const fetchedAt = feed.fetchedAt;
    const clock = new Date(fetchedAt);
    const status = classifyCapFeed({
      fetchedAt,
      now: clock,
      online: true,
      hasSnapshot: true,
      fetchFailed: false,
      alertCount: feed.alerts.length,
    });
    expect(feed.alerts).toHaveLength(5);
    expect(status).toBe('live');
    const res = resolveCapAlerts({ alerts: feed.alerts, now: clock, feedStatus: status });
    expect(res.activeConfirmed).toEqual([]);
    expect(res.activeUnverified).toEqual([]);
    expect(res.upcoming).toEqual([]);
    expect(canDrawCapPolygons(res)).toBe(false);
    // 10 Dec bulletin is within 30 days of the 27 Dec capture; older items fall outside the window.
    expect(res.expiredRecent).toHaveLength(1);
    expect(res.dataQuality.some((issue) => issue.state === 'missing_primary_info')).toBe(false);

    const update = feed.alerts.find((alert) => alert.messageType === 'update')!;
    expect(update.id).toBe('6b32ae0d-0d31-4283-b237-a76916f15060');
    expect(update.references).toHaveLength(2);
    const unresolvedForUpdate = res.unresolvedReferences.filter((ref) => ref.referencedBy === update.id);
    expect(unresolvedForUpdate).toHaveLength(2);

    for (const alert of feed.alerts) {
      expect(alert.primaryInfoLanguage).toBe('bn-bd');
      expect(alert.infos.map((info) => info.language)).toEqual(['en-us', 'bn-bd']);
      const english = getEnglishInfo(alert);
      expect(english?.headline).toBeTruthy();
    }
    expect(feed.alerts.map(primaryPolygonCount)).toEqual([71, 313, 1, 14, 106]);

    const items = timelineFor(res, clock, feed);
    expect(items).toHaveLength(1);
    expect(items[0]!.itemType).toBe('official_bulletin');
    expect(items[0]!.language).toBe('bn');
    expect(items[0]!.originalEnglish?.headline).toBeTruthy();

    const copy = CAP_COPY.scopedNone(true);
    expect(copy).toContain('BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি।');
    expect(copy).toContain('এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।');
    expect(copy).toContain('সাম্প্রতিক মেয়াদোত্তীর্ণ বুলেটিন নিচে আলাদা করে দেখানো হয়েছে।');
    expect(copy).not.toMatch(/সব নিরাপদ|নিরাপদ|all clear/i);
    assertInvariants(res, clock);

    // Stale evaluation of the same snapshot: identical buckets except feed-level status.
    const stale = resolveCapAlerts({ alerts: feed.alerts, now: clock, feedStatus: 'stale' });
    expect(stale.activeConfirmed).toEqual([]);
    expect(ids(stale.expiredRecent)).toEqual(ids(res.expiredRecent));
    assertInvariants(stale, clock);
  });

  it('CAP-SM-24: clock rollover expires a confirmed alert immediately and polygons disappear', () => {
    const alert = activeAlert('cap-short', {
      infos: makeInfos({ effectiveAt: isoAt(-1 * MIN), expiresAt: isoAt(1000) }),
    });
    const before = resolve([alert], 'live', NOW);
    expect(ids(before.activeConfirmed)).toEqual(['cap-short']);
    expect(canDrawCapPolygons(before)).toBe(true);

    const after = resolve([alert], 'live', at(1001));
    expect(after.activeConfirmed).toEqual([]);
    expect(ids(after.expiredRecent)).toEqual(['cap-short']);
    expect(canDrawCapPolygons(after)).toBe(false);
    const itemLater = timelineFor(after, at(1001))[0]!;
    expect(itemLater.itemType).toBe('official_bulletin');
    expect(itemLater.status).toBe('expired');
    assertInvariants(after, at(1001));

    const muchLater = resolve([alert], 'stale', at(31 * DAY));
    expect(muchLater.activeConfirmed).toEqual([]);
    expect(muchLater.expiredRecent).toEqual([]);
    assertInvariants(muchLater, at(31 * DAY));
  });

  it('CAP-SM-25: an old or missing lastBuildDate does not make a freshly fetched feed stale', () => {
    const fresh = classifyCapFeed({
      fetchedAt: NOW.toISOString(),
      now: NOW,
      online: true,
      hasSnapshot: true,
      fetchFailed: false,
      alertCount: 5,
    });
    expect(fresh).toBe('live');
    // SourceUpdatedAt is intentionally not an input to freshness classification.
    expect(
      classifyCapFeed({
        fetchedAt: at(-10 * MIN).toISOString(),
        now: NOW,
        online: true,
        hasSnapshot: true,
        fetchFailed: false,
        alertCount: 5,
      }),
    ).toBe('aging');
  });

  it('CAP-SM-26: mixed timeline keeps buckets separate, sorts deterministically, and counts consistently', () => {
    const confirmed = activeAlert('cap-confirmed-001');
    const unverifiedUpdate = updateAlert('cap-unverified-update', ['outside-1']);
    const upcoming = activeAlert('cap-upcoming-1', {
      infos: makeInfos({ effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(7 * HOUR) }),
    });
    const expired = expiredAlert('cap-expired-1');
    const supersededOld = activeAlert('cap-superseded-old');
    const superseding = updateAlert('cap-superseding', ['cap-superseded-old'], {
      infos: makeInfos({
        headline: 'নতুন হালনাগাদ',
        effectiveAt: isoAt(-1 * MIN),
        expiresAt: isoAt(8 * HOUR),
      }),
    });
    const cancelledTarget = activeAlert('cap-cancelled-target');
    const cancelling = cancelAlert('cap-cancelling', ['cap-cancelled-target']);
    const nonPublic = makeAlert({ id: 'cap-private', scope: 'private' });
    const noTiming = activeAlert('cap-no-expiry', { infos: makeInfos({ expiresAt: null }) });
    const conflictA = activeAlert('cap-conflict');
    const conflictB = activeAlert('cap-conflict', { sentAt: isoAt(-12 * MIN) });

    const alerts = [
      confirmed,
      unverifiedUpdate,
      upcoming,
      expired,
      supersededOld,
      superseding,
      cancelledTarget,
      cancelling,
      nonPublic,
      noTiming,
      conflictA,
      conflictB,
    ];
    const res = resolve(alerts, 'live');
    expect(ids(res.activeConfirmed).sort()).toEqual(['cap-confirmed-001', 'cap-superseding']);
    expect(ids(res.activeUnverified)).toEqual(['cap-unverified-update']);
    expect(ids(res.upcoming)).toEqual(['cap-upcoming-1']);
    expect(ids(res.expiredRecent)).toEqual(['cap-expired-1']);
    expect(ids(res.superseded)).toEqual(['cap-superseded-old']);
    expect(ids(res.cancelled).sort()).toEqual(['cap-cancelled-target', 'cap-cancelling']);
    expect(res.ambiguousDuplicates).toHaveLength(2);
    expect(
      res.dataQuality.filter((issue) => issue.alertId === 'cap-private' && issue.state === 'non_public'),
    ).toHaveLength(1);
    expect(
      res.dataQuality.filter(
        (issue) => issue.alertId === 'cap-no-expiry' && issue.state === 'timing_unknown',
      ),
    ).toHaveLength(1);
    assertInvariants(res);

    const items = timelineFor(res);
    const sourceIds = items.map((item) => item.sourceId).sort();
    expect(sourceIds).toEqual(
      [
        'cap-confirmed-001',
        'cap-expired-1',
        'cap-superseding',
        'cap-unverified-update',
        'cap-upcoming-1',
      ].sort(),
    );
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length);
    for (let index = 1; index < items.length; index += 1) {
      const prev = items[index - 1]!;
      const curr = items[index]!;
      const prevMs = Date.parse(prev.issuedAt);
      const currMs = Date.parse(curr.issuedAt);
      expect(prevMs > currMs || (prevMs === currMs && prev.id.localeCompare(curr.id) <= 0)).toBe(true);
    }
    const counts = countTimelineByType(items, '30d', NOW);
    expect(counts.official).toBe(items.length);
    expect(counts.all).toBe(items.length);
    const confirmedOnly = filterTimeline(items, { type: 'official', range: '30d' }, NOW).filter(
      (item) => item.confirmation === 'confirmed',
    );
    expect(confirmedOnly).toHaveLength(2);
  });

  it('CAP-SM-27: real 23 Sep Update with out-of-feed references evaluated on its own fields', () => {
    const feed = realFeedJson as unknown as BmdCapResponse;
    const update = feed.alerts.find((alert) => alert.messageType === 'update')!;
    expect(update.id).toBe('6b32ae0d-0d31-4283-b237-a76916f15060');
    expect(update.references).toHaveLength(2);

    // (a) At 2026-09-23T06:00Z its own window is active and the feed is live,
    // but both references point outside the feed → reference-incomplete, never confirmed.
    const insideWindow = new Date('2026-09-23T06:00:00.000Z');
    const live = resolveCapAlerts({ alerts: [update], now: insideWindow, feedStatus: 'live' });
    expect(live.activeConfirmed).toEqual([]);
    expect(ids(live.activeUnverified)).toEqual([update.id]);
    expect(live.activeUnverified[0]!.referenceIncomplete).toBe(true);
    expect(live.unresolvedReferences).toHaveLength(2);
    expect(live.unresolvedReferences.map((ref) => ref.referencedIdentifier).sort()).toEqual(
      update.references.map((ref) => ref.identifier).sort(),
    );
    expect(canDrawCapPolygons(live)).toBe(false);
    assertInvariants(live, insideWindow);

    // (b) Same time, stale feed → still unverified, no polygons.
    const stale = resolveCapAlerts({ alerts: [update], now: insideWindow, feedStatus: 'stale' });
    expect(stale.activeConfirmed).toEqual([]);
    expect(ids(stale.activeUnverified)).toEqual([update.id]);
    expect(canDrawCapPolygons(stale)).toBe(false);
    assertInvariants(stale, insideWindow);

    // (c) At the 27 Dec capture time the Update is ~95 days old → dropped from expiredRecent.
    const captureClock = new Date(feed.fetchedAt);
    const late = resolveCapAlerts({ alerts: [update], now: captureClock, feedStatus: 'live' });
    expect(late.activeConfirmed).toEqual([]);
    expect(late.activeUnverified).toEqual([]);
    expect(late.expiredRecent).toEqual([]);
    expect(late.unresolvedReferences).toHaveLength(2);
    assertInvariants(late, captureClock);
  });

  it('global invariants hold across randomized combinations of inputs', () => {
    let seed = 20261225;
    const next = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const pick = <T>(items: readonly T[]): T => items[Math.floor(next() * items.length)]!;
    const now = NOW;
    for (let iteration = 0; iteration < 250; iteration += 1) {
      const count = 1 + Math.floor(next() * 4);
      const alerts: CapAlert[] = [];
      for (let index = 0; index < count; index += 1) {
        const id =
          next() < 0.15 && alerts.length > 0
            ? alerts[alerts.length - 1]!.id
            : `cap-rand-${iteration}-${index}`;
        const messageType = pick(['alert', 'update', 'cancel', 'ack', 'unknown'] as const);
        const timeVariant = pick(['active', 'future', 'expired', 'missing-expiry', 'inverted'] as const);
        const timing =
          timeVariant === 'active'
            ? { effectiveAt: isoAt(-5 * MIN), expiresAt: isoAt(6 * HOUR) }
            : timeVariant === 'future'
              ? { effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(8 * HOUR) }
              : timeVariant === 'expired'
                ? { effectiveAt: isoAt(-10 * HOUR), expiresAt: isoAt(-1000) }
                : timeVariant === 'missing-expiry'
                  ? { expiresAt: null }
                  : { effectiveAt: isoAt(2 * HOUR), expiresAt: isoAt(1 * HOUR) };
        const references =
          messageType === 'update' || messageType === 'cancel'
            ? Array.from({ length: Math.floor(next() * 3) }, () =>
                next() < 0.5 ? `cap-rand-${iteration}-${Math.floor(next() * count)}` : 'outside-ref',
              )
            : [];
        alerts.push(
          makeAlert({
            id,
            messageType,
            status: pick(['actual', 'actual', 'exercise', 'test', 'system', 'draft'] as const),
            scope: pick(['public', 'public', 'restricted', 'private'] as const),
            sentAt: isoAt(-10 * MIN),
            references: references.map((identifier) => ({
              sender: 's@bmd.gov.bd',
              identifier,
              sentAt: isoAt(-DAY),
            })),
            detailStatus: next() < 0.1 ? 'partial' : 'complete',
            infos: next() < 0.05 ? [] : makeInfos(timing),
          }),
        );
      }
      const feedStatus = pick([
        'live',
        'aging',
        'stale',
        'offline',
        'error',
        'unavailable',
        'empty_feed',
      ] as const);
      const res = resolve(alerts, feedStatus);
      assertInvariants(res, now);
      const timeline = timelineFor(res);
      const confirmedSourceIds = new Set(res.activeConfirmed.map((item) => item.alert.id));
      for (const item of timeline) {
        if (item.confirmation === 'confirmed') {
          expect(confirmedSourceIds.has(item.sourceId)).toBe(true);
          expect(res.feedStatus).toBe('live');
        }
      }
      if (res.feedStatus !== 'live') {
        expect(timeline.some((item) => item.confirmation === 'confirmed')).toBe(false);
      }
    }
  });
});
