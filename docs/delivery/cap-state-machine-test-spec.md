# Final CAP State-Machine Test Specification

**Prepared:** 25 December 2026 (pre-build final closeout)  
**Scope:** Test specification for `features/alerts/capState.ts` and its integration with `server/bmdCapCore.ts`, the timeline, Dashboard, Map and Data Sources. No product code exists yet; these tests are implemented on Day 2–4 of build week.  
**Normative rules:** [data-source-audit.md](../research/data-source-audit.md) section 2.5 and [api-contracts.md](../architecture/api-contracts.md) section 5.  
**Fixture sources:** real recorded RSS/CAP XML captured 25 Dec 2026 (5 items: 4 `Alert`, 1 `Update` with 2 `references`; bilingual `en-us` + `bn-bd`; all expired; 0 active) plus clearly test-scoped synthetic CAP messages built from the same shape.

## 1. Deterministic test harness

- Inject a fixed clock (`NOW = 2026-12-25T08:00:00Z`) into provider/adapter functions and `resolveCapAlerts`; never depend on wall-clock time in tests.
- Base fixture (`A_ACTIVE`, test-scoped): `id='cap-active-001'`, `status='actual'`, `messageType='alert'`, `scope='public'`, `sentAt=NOW-10m`, two complete info blocks (`en-us`, `bn-bd`) with `effectiveAt=NOW-5m`, `expiresAt=NOW+6h`, `severity='severe'`, 3 valid polygons in each language block (identical geometry), `detailStatus='complete'`.
- Base window: `NOW-5m <= NOW < NOW+6h`.
- Unless stated otherwise, feed input is `feedStatus='live'` (fetch succeeded, online, `fetchedAt=NOW`).
- Assert both **resolution buckets/counts** and **UI-safe derived outputs**: confirmed active count, unverified count, polygon permission (only `activeConfirmed` when live), timeline items, and exact scoped copy.
- Every case also asserts the invariants in section 4.

## 2. Priority and traceability

- **P0:** any test proving an uncertain/expired/non-public/cancelled/superseded/partial/duplicate-ambiguous/missing-timing item cannot be a confirmed active alert, cannot draw polygons, and cannot produce a nationwide all-clear.
- **P1:** active confirmed flow, upcoming, fresh-feed boundaries, valid Update/Cancel chains, bilingual display, unresolved references.
- **P2:** non-safety copy polish, ordering details.

| Required scenario | Test IDs |
|---|---|
| Active official alert | CAP-SM-01, CAP-SM-20 |
| Expired alert | CAP-SM-03, CAP-SM-23 |
| Future effective time | CAP-SM-04 |
| Cancelled alert | CAP-SM-05, CAP-SM-09 |
| Updated alert | CAP-SM-06, CAP-SM-27 |
| Superseded alert | CAP-SM-07, CAP-SM-06 |
| Missing reference | CAP-SM-08a, CAP-SM-08b, CAP-SM-09, CAP-SM-10 |
| Stale feed | CAP-SM-02, CAP-SM-11 |
| Offline feed | CAP-SM-12, CAP-SM-13, CAP-SM-14 |
| Invalid XML | CAP-SM-15 |
| Duplicate message | CAP-SM-16, CAP-SM-17 |
| Non-public message | CAP-SM-18 |
| Test/exercise message | CAP-SM-19 |
| Multiple language info blocks | CAP-SM-20, CAP-SM-01 |
| Missing expiry | CAP-SM-21, CAP-SM-04 |

## 3. Test cases

### CAP-SM-01 — Active official alert (live feed) — P0/P1

**Given:** `A_ACTIVE`; `feedStatus='live'`; no other CAP items.  
**When:** `resolveCapAlerts({ alerts:[A_ACTIVE], now:NOW, feedStatus:'live' })`.  
**Then:**
- `activeConfirmed = [A_ACTIVE]`; `activeUnverified=[]`; `upcoming=[]`; `expiredRecent=[]`.
- Timeline has one `official_alert`, `status='active'`, `confirmation='confirmed'`, `categories` includes `'official'` and `'weather'`, `officialSeverity='severe'`.
- Primary title/summary/instruction use `bn-bd`; `originalEnglish` populated; `language='bn'`.
- Confirmed count = 1, labelled as scoped to CAP latest five; map polygon layer permitted only for this item.
- No “no active alerts” message shown.

### CAP-SM-02 — Aging feed with otherwise active alert — P0

**Given:** `A_ACTIVE`; `feedStatus='aging'` (fetch succeeded 6–20 min ago; boundary tests at exactly 6 min fresh and 20 min aging).  
**Then:** `activeConfirmed=[]`; `activeUnverified=[A_ACTIVE]`; confirmed count 0; **no polygons**; unverified copy shown; no all-clear wording. Boundary: age ≤6 min → live/confirmed; `6 min < age ≤ 20 min` → aging/unverified; `>20 min` → stale/unverified.

### CAP-SM-03 — Expired alert — P0

**Given:** `A_EXPIRED`: same as active fixture but `effectiveAt=NOW-10h`, `expiresAt=NOW-1s` (and boundary `expiresAt=NOW`); `feedStatus='live'`.  
**Then:** `activeConfirmed=[]`; `activeUnverified=[]`; `expiredRecent=[A_EXPIRED]` (within 30 days); timeline `official_bulletin`/`status='expired'`, neutral styling; no polygons; no active count. If `sentAt/effectiveAt < NOW-30d`, item is dropped from recent list (test-variant CAP-SM-03b).

### CAP-SM-04 — Future effective time — P0

**Given:** `A_FUTURE`: `effectiveAt=NOW+2h`, `expiresAt=NOW+8h`, otherwise valid Actual/Public/Alert; `feedStatus='live'`.  
**Then:** `upcoming=[A_FUTURE]`; `activeConfirmed=[]`; not counted active; no polygons; timeline `official_alert`/`status='upcoming'` with “শুরু হবে” treatment. Variant: `effectiveAt=NOW+2h`, `expiresAt=NOW+1h` (`expires <= effective`) → `timing_unknown`, not upcoming/active.

### CAP-SM-05 — Cancelled alert (in-feed Cancel reference) — P0

**Given:** feed order `[CANCEL_1, A_TARGET]` where `CANCEL_1`: `msgType='cancel'`, `status='actual'`, `scope='public'`, `references=[{identifier:'cap-target', sender:'swc@bmd.gov.bd', sentAt:...}]`; `A_TARGET`: id `'cap-target'`, otherwise valid active with future `expiresAt=NOW+6h`. `feedStatus='live'`.  
**Then:**
- Step 3 marks `cap-target` cancelled before active checks.
- `cancelled` contains `A_TARGET` (and the Cancel message is never an emergency item); `activeConfirmed=[]`; `activeUnverified=[]`; timeline has **no** active emergency item for the target; no active count; no polygons.
- Cancellation wins even though target `expiresAt` is in the future; cancellation still applies on stale/offline feeds (state derivation is independent of feed freshness).
- No nationwide all-clear; scoped latest-five message + BMD link when live.

### CAP-SM-06 — Updated alert (in-feed Update reference) — P1/P0

**Given:** feed order `[UPDATE_2, ALERT_1]`; `ALERT_1` id `'cap-orig'`, otherwise active-looking with `expiresAt=NOW+6h`; `UPDATE_2` id `'cap-updated'`, `msgType='update'`, Actual/Public, `references=[{identifier:'cap-orig'}]` (all references resolved inside the feed), `effectiveAt=NOW-1m`, `expiresAt=NOW+7h`, severe, valid bilingual info + 2 polygons per block; `feedStatus='live'`.  
**Then:**
- `ALERT_1` → `superseded`; `activeConfirmed` does not contain it; its polygons/polygon count never included.
- `UPDATE_2` has a complete, fully resolved reference chain and valid own fields → `activeConfirmed=[UPDATE_2]`; confirmed count = 1; timeline uses Update title/areas/severity; polygons come only from Update primary info (2, not 4 from both languages).
- If any reference of `UPDATE_2` points outside the feed, see CAP-SM-08a: the Update is **not** confirmed.

### CAP-SM-07 — Superseded alert stays inactive — P0

**Given:** `UPDATE_2` references two in-feed old alerts `OLD_A`, `OLD_B` (matching real 23 Sep Update pattern with two references); both old alerts have future `expiresAt`; `UPDATE_2` itself has missing/invalid expiry OR feed is stale.  
**Then:** `OLD_A`, `OLD_B` → `superseded`; `UPDATE_2` → `timing_unknown` or `active_unverified` per its own condition; **`activeConfirmed=[]`** (no uncertain replacement promoted); no polygons.

### CAP-SM-08a — Missing reference: Update references an item outside latest five — P0

**Given:** `[UPDATE_X]` only; `UPDATE_X`: `msgType='update'`, Actual/Public, own `effectiveAt=NOW-1m`, `expiresAt=NOW+5h`, valid bilingual info; `references=[{identifier:'outside-feed-id-1'},{identifier:'outside-feed-id-2'}]`; `feedStatus='live'`.  
**Then:**
- `unresolvedReferences` contains both references with `referencedBy='cap-update-x'`, `messageType='update'`.
- **No** other item state changes; no synthetic item is created for the outside ids; no “older warning is cancelled/inactive” inference; no all-clear beyond scoped latest-five wording.
- `UPDATE_X` is reference-incomplete → **never `active_confirmed`** even though its own fields look active and the feed is live. It goes to `activeUnverified` with `confirmation='unverified'`; confirmed count = 0; **no polygons**; warning “হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না। BMD CAP পেজে দেখুন।”
- Variant: Update with zero references (no reference chain at all) behaves the same: reference-incomplete, `active_unverified`, never confirmed.

### CAP-SM-08b — Missing reference + uncertain own fields — P0

**Given:** same as 08a but `UPDATE_X` has missing `expiresAt` (or feed is stale/offline).  
**Then:** `unresolvedReferences` recorded; `UPDATE_X` is `timing_unknown` (missing expiry) or `active_unverified` (stale/offline); **`activeConfirmed=[]`**; no polygons. Neither a valid-looking Update nor an unresolved reference can promote an uncertain record to confirmed.

### CAP-SM-09 — Missing reference: Cancel references item outside latest five — P0

**Given:** `[CANCEL_OUTSIDE, A_OTHER_ACTIVE]`; `CANCEL_OUTSIDE` references `'cap-older-not-in-feed'`; `A_OTHER_ACTIVE` has a different id and valid active fields; `feedStatus='live'`.  
**Then:**
- `unresolvedReferences` records the outside identifier from `CANCEL_OUTSIDE`.
- `CANCEL_OUTSIDE` never appears as an emergency; `A_OTHER_ACTIVE` remains `activeConfirmed` (reference must not cancel an unrelated id).
- No inference that `'cap-older-not-in-feed'` is cancelled or inactive in reality; scoped latest-five caveat + BMD link required.
- On a stale/offline feed, `A_OTHER_ACTIVE` → `activeUnverified`, not confirmed.

### CAP-SM-10 — Reference targets partial/ambiguous item — P0

**Given:** `[UPDATE_Y, PARTIAL_Z]` where `PARTIAL_Z` has `id='cap-partial'`, `detailStatus='partial'`, `infos=[]`; `UPDATE_Y.references` targets `'cap-partial'`; or target id belongs to conflicting duplicates (CAP-SM-17).  
**Then:** partial/ambiguous target stays in `dataQuality`/`ambiguousDuplicates`, never active; the reference is recorded in `unresolvedReferences` (ambiguous or incomplete target) and no state change is applied; no crash. `UPDATE_Y` is reference-incomplete → never `active_confirmed`; if own fields are active-valid and feed live it is `active_unverified` with no count/polygons, otherwise its own timing/feed state applies.

### CAP-SM-11 — Stale feed with previously active snapshot — P0

**Given:** `A_ACTIVE` in cached snapshot; `fetchedAt=NOW-25min` (>20 min), online; `feedStatus='stale'`.  
**Then:** `activeConfirmed=[]`; `activeUnverified=[A_ACTIVE]`; confirmed count 0; **no map polygons**; stale warning with last fetch time; timeline item has `confirmation='unverified'`; even if it was previously confirmed, re-resolution downgrades it. At `fetchedAt=NOW-20min` exact boundary it is aging (unverified); at `NOW-6min` exact boundary it is fresh (confirmed).

### CAP-SM-12 — Offline feed — P0

**Given:** `A_ACTIVE` in last-good snapshot; browser offline; `feedStatus='offline'` (freshness forced stale).  
**Then:** `activeConfirmed=[]`; `activeUnverified=[A_ACTIVE]`; offline banner shown; no polygons; item re-evaluated against current clock (if `NOW >= expiresAt`, it is `expired`, not even unverified); scoped caveat; never presented as live/confirmed.

### CAP-SM-13 — Fetch error with snapshot — P0

**Given:** `fetchedAt=NOW-8min` snapshot has `A_ACTIVE`; latest fetch failed; `feedStatus='error'`.  
**Then:** `activeConfirmed=[]`; `activeUnverified=[A_ACTIVE]`; error notice + “সর্বশেষ সংরক্ষিত তথ্য, যাচাই করা যায়নি” + retry + BMD CAP link; no polygons; no “0 active” empty state.

### CAP-SM-14 — Fetch error with no snapshot / unavailable — P0

**Given:** `alerts=[]`, no snapshot, fetch failed; `feedStatus='unavailable'`.  
**Then:** `activeConfirmed=[]`; no timeline emergency section; unavailable state + BMD CAP link; **never** “0 active alerts”, never green all-clear.

### CAP-SM-15 — Invalid XML / malformed detail — P0

**Given (a):** RSS valid with 2 items; one CAP XML request returns malformed XML/500. Proxy returns the failed item `detailStatus='partial'`, `infos=[]`, neutral enums, no areas/references, allow-listed fallback links + warning; other item complete.  
**Then:** partial item stays excluded from active/upcoming/expired; `missing_primary_info` data-quality; other item resolves normally; no crash.  
**Given (b):** RSS itself invalid XML/non-200/timeout → proxy 502 error envelope; client `unavailable`/`error` per snapshot; never “0 active”.  
**Given (c):** host/HTML error page returned as XML → parser rejects, no exception leaked, same partial/error handling.

### CAP-SM-16 — Duplicate message (exact duplicate id + identical content) — P1

**Given:** two items with same `id='cap-dup'` and identical normalized semantic content (`messageType,status,scope,sentAt,references,infos` incl. identical areas/polygons); otherwise active-valid; `feedStatus='live'`.  
**Then:** deduplicated to one item; `activeConfirmed` length 1; polygon set appears once; timeline one card; no duplicate count; deterministic first occurrence kept.

### CAP-SM-17 — Duplicate message id with conflicting content — P0

**Given:** two items share `id='cap-conflict'` but differ in `sentAt`/`effectiveAt`/`expiresAt` or `infos`/areas; `feedStatus='live'`.  
**Then:** both copies → `ambiguousDuplicates` + `dataQuality` reason `ambiguous_duplicate`; **`activeConfirmed=[]`**; not upcoming/expired emergency; no polygons; warning + BMD CAP link. References targeting `'cap-conflict'` → `unresolvedReferences`, no state change. Even if both copies individually look active, neither is confirmed.

### CAP-SM-18 — Non-public message (scope/status) — P0

**Given variants:** (a) `scope='restricted'`; (b) `scope='private'`; (c) `status='system'`; (d) `status='draft'`; each with otherwise active-valid fields and `feedStatus='live'`.  
**Then:** each goes to `dataQuality` (`non_public`); `activeConfirmed=[]`; `activeUnverified=[]`; no timeline emergency card; no polygons; no public unverified wording that would imply an official public warning.

### CAP-SM-19 — Test/exercise message and Ack/Error — P0

**Given variants:** `status='exercise'`; `status='test'`; `msgType='ack'`; `msgType='error'`; `msgType='unknown'`; each with active-looking timing; `feedStatus='live'`.  
**Then:** Exercise/Test → `non_public` data-quality only; Ack/Error/unknown → `non_public` (or `cancelled` for explicit Cancel variant) data-quality only; never active/unverified/upcoming/expired emergency; no polygons; no public alert count. Not shown as an official warning in the demo.

### CAP-SM-20 — Multiple language info blocks — P1/P0

**Given:** real-shape bilingual CAP message with `<info>` blocks `en-us` then `bn-bd`; both contain event/headline/description/instruction/areas/polygons; test variants: (a) both complete; (b) `bn-bd` missing description/event; (c) `bn-bd` has `expiresAt=null` while `en-us` has future `expiresAt`; (d) `en-us` has 5 polygons, `bn-bd` has 7 polygons (artificial mismatch to prove single-block use).  
**Then:**
- (a) `primaryInfoLanguage='bn-bd'`; title/summary/instruction/areas from Bangla block; `originalEnglish` populated from `en-us`; language attributes `bn`/`en` correct; polygons = Bangla block only; real fixture counts per item are 71/313/1/14/106, never doubled.
- (b) fallback to `en-us` when Bangla block lacks required event/headline-description; record chosen language; no field-by-field language mixing.
- (c) `timing_unknown` — **never borrow expiry from another language block to become active**.
- (d) polygons = 7 only (primary block); en-us 5 ignored; no concatenation.
- Changing language order in XML does not change selection (selection by language, not position).

### CAP-SM-21 — Missing expiry / missing effective / invalid timing — P0

**Given variants:** `expiresAt=null`; `expiresAt='not-a-date'`; `effectiveAt=null`; `expiresAt <= effectiveAt`; each with otherwise active-valid fields, Actual/Public/Alert, live feed.  
**Then:** every variant → `timing_unknown`, data-quality only; `activeConfirmed=[]`; `activeUnverified=[]`; `upcoming=[]`; no polygons; no emergency styling. `sentAt` and RSS `pubDate` are **never** substituted for missing effective/expiry. No all-clear inference.

### CAP-SM-22 — Empty CAP feed — P0

**Given:** fetch succeeds, RSS parses, `feedItemCount=0`, `alerts=[]`, `feedStatus='empty_feed'`.  
**Then:** `activeConfirmed=[]`; UI anomaly copy “BMD CAP ফিড খালি এসেছে — সতর্কতা নেই বলা যাচ্ছে না” + BMD CAP link; **never** “0 active alerts”/green all-clear; not treated as healthy zero-active state.

### CAP-SM-23 — Real 25 Dec feed: healthy live, 5 expired, zero active — P0

**Given:** recorded real RSS + all 5 CAP XML fixtures; `feedStatus='live'` at NOW=2026-12-25T08:00Z.  
**Then:**
- `activeConfirmed=[]`; `activeUnverified=[]`; `upcoming=[]`; `expiredRecent` length 5 (4 Alert + 1 Update).
- Update item (23 Sep) has 2 `unresolvedReferences` (targets outside latest five) and is itself expired; no state changes; no crash.
- Item counts/areas: polygons per item 71/313/1/14/106; primary language `bn-bd` with English `originalEnglish`.
- Exact copy includes “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি” + “পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।” + link; zero polygons; no green all-clear.
- If the same fixture is evaluated offline/stale (`feedStatus='stale'`), result is identical except the feed-level stale/offline notice; expired items remain expired.

### CAP-SM-24 — Clock rollover and expiry while open — P0/P1

**Given:** `A_ACTIVE` confirmed at `NOW`; advance clock 1 s past `expiresAt` (without new fetch).  
**Then:** re-resolution on clock tick moves `A_ACTIVE` from activeConfirmed to expiredRecent; active count drops to 0; polygons removed immediately; scoped latest-five copy shown (if feed still live) or stale notice if feed stale; it never remains confirmed past `expiresAt`. Advancing 31 days past sent/effective drops it from `expiredRecent`.

### CAP-SM-25 — Missing/invalid `lastBuildDate` — P1

**Given:** RSS with missing or unparsable `lastBuildDate`; fetch succeeded at NOW; 5 items parsed.  
**Then:** `sourceUpdatedAt=null` + warning; feed freshness still `live` by `fetchedAt`; no crash; provenance footer shows source time unavailable, fetch time present. Old-but-valid `lastBuildDate` (e.g., 10 Dec) does **not** make a freshly fetched feed stale.

### CAP-SM-26 — Ordering / dedupe / counts integration — P1

**Given:** mixed feed with confirmed active, unverified active, upcoming, expired, superseded, cancelled, non-public, timing-unknown, ambiguous duplicate, unresolved references, one regional quake and one air signal.  
**Then:** counts: confirmed active only from activeConfirmed; unverified separately; official chip count consistent with type filter and range rules; superseded/cancelled/non-public/timing-unknown/ambiguous absent from emergency timeline; polygons only activeConfirmed; sorted deterministic `issuedAt desc, id asc`; no duplicate ids.

### CAP-SM-27 — Real Update fixture with out-of-feed references (23 Sep item) evaluated on its own fields — P0/P1

**Given:** recorded real Update item (severe Wind, `msgType=update`, 2 references to 21/22 Sep identifiers not in feed, effective 2026-09-23T00:00Z, expires 2026-09-23T12:00Z). Evaluate (a) at 2026-09-23T06:00Z with live feed, (b) at 2026-09-23T06:00Z with stale feed, (c) at 2026-12-25T08:00Z live.  
**Then:** (a) own fields are active-valid and feed live, but references are unresolved/outside feed → reference-incomplete, so **`activeConfirmed=[]`** and `activeUnverified=[Update]` with both unresolved references recorded, no confirmed count, no polygons, BMD CAP page caveat; nothing else changed; (b) stale feed → `activeUnverified`, no polygons; (c) at 25 Dec 2026 the Update is ~93 days old → dropped from `expiredRecent` (>30 days), `activeConfirmed=[]`; no crash; no fabricated target items. It is never confirmed solely because its own fields look active.

## 4. Global invariants (assert in every case or dedicated property tests)

1. **Confirmed-active safety:** `activeConfirmed.every(a => feedStatus === 'live' && a.status === 'actual' && a.scope === 'public' && (a.messageType === 'alert' || (a.messageType === 'update' && a.references.length > 0 && a.references.every(r => r.identifier is in-feed unique non-ambiguous))) && primaryInfo(a) has non-empty event && valid effectiveAt <= now < valid expiresAt && not superseded && not cancelled && not ambiguous && complete detail)`. In particular, an Update with zero references or any unresolved/out-of-feed reference is never confirmed.
2. **No stale polygons:** polygon render permission is `feedStatus === 'live' && activeConfirmed.length > 0`; `activeUnverified`, `upcoming`, `expiredRecent`, `superseded`, `cancelled`, `ambiguousDuplicates` never draw map polygons.
3. **No partial/ambiguous/reference-incomplete confirmations:** `infos=[]`/partial, conflicting duplicate ids, non-public status/scope, missing/invalid timing, and Updates with zero references or any unresolved/ambiguous/out-of-feed reference never appear in `activeConfirmed`; reference-incomplete Updates that are otherwise active-valid on a live feed appear only in `activeUnverified` (no count, no polygons).
4. **Reference isolation:** an `Update`/`Cancel` reference can only change the state of the alert with exactly that identifier **within the current feed**; it never changes another alert, never creates an item for an out-of-feed identifier, and never proves anything about older messages outside the latest five.
5. **No false all-clear:** any live healthy feed with `activeConfirmed.length === 0` renders scoped latest-five copy + nationwide caveat + BMD CAP link; unavailable/error/empty-feed states never render “0 active”; no green “all clear”/“safe” text exists anywhere.
6. **Single-language geometry:** areas/polygons come from exactly one info block; real bilingual fixtures produce no doubled polygon counts.
7. **Time honesty:** status changes immediately at `effectiveAt` and `expiresAt` boundaries based on injected `now`; no alert remains confirmed past expiry; old `lastBuildDate` alone never makes a feed stale.

## 5. Fixtures and test-file plan (build week)

| Fixture / test | Location | Provenance |
|---|---|---|
| `rss-2026-12-25.xml`, 5 CAP XML files | `src/test/fixtures/cap/` | Real public captures 25 Dec 2026; capture URLs + timestamp in fixtures README |
| Synthetic CAP variants (`A_ACTIVE`, `A_FUTURE`, `UPDATE_2`, `CANCEL_1`, duplicates, non-public, etc.) | `src/test/fixtures/cap/synthetic/` | Test-scoped, generated by builder helpers; never used as production data |
| `capState.test.ts` | `src/features/alerts/` | Vitest; CAP-SM-01…27 + invariants |
| `bmdCapCore.test.ts` | `server/` | Vitest; proxy parsing/limits + partial/duplicate/bilingual XML tests |
| `buildTimeline.test.ts` | `src/features/alerts/` | Vitest; timeline integration, counts, filters, copy |
| E2E-10/11/28/29/30 | `tests/e2e/` | Playwright against preview with live real feed or route-intercepted recorded fixtures |

**Definition of done for CAP safety:** all P0 cases pass, invariants hold as property tests across generated alert combinations, real 25 Dec fixture passes CAP-SM-23, and E2E-29 (stale/offline/error) never shows a confirmed active item or polygon from an unverified snapshot.
