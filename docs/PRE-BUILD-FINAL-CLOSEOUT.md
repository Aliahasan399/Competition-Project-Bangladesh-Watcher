# Pre-Build Final Closeout — Bangladesh Watcher

**Date:** 25 December 2026 (Asia/Dhaka), afternoon closeout session  
**Phase:** Pre-build only. **No application or product code was created.** The build window still opens 1 January 2027.  
**Status:** Final pre-build document. After this closeout, research scope is closed and the next milestone is implementation.

## 1. Closeout summary

| Task | Outcome |
|---|---|
| 1. Reconcile COD-AB geography counts | **Complete.** Exact table below; invalid geometries **0**; unexplained/unmatched **0**; **443** ADM3 verified rows = **433** single-capital units + **10** rows covering **5 duplicated keys**; **69** units missing; `433 + 5 + 69 = 507`. **83** fallback units across ADM1–3, all **83/83** point-on-surface points inside geometry. |
| 2. Historical secret finding (SEC-01) | **Disposed as expired/accepted in preserved history; 0 current-tree findings.** Committed URLs expired **05:45:48Z (`004bc65`)** and **06:43:50Z (`ab6f09b`)**; both return **HTTP 403 AccessDenied** now. No confidential object metadata; target is a public HDX dataset object; no other credentials in history; history rewrite **not necessary** and not performed; repo remains private. |
| 3. Final CAP state-machine test spec | **Complete:** [docs/delivery/cap-state-machine-test-spec.md](delivery/cap-state-machine-test-spec.md) — CAP-SM-01…CAP-SM-27 + global invariants; all 15 required scenarios mapped. Missing/out-of-feed references are non-speculative; reference-incomplete Updates are **never confirmed**. |
| 4. Final build readiness | **Conditionally ready.** Seven-day deliverables, P0/P1/P2 priorities, Node 24.24.0 LTS readiness, dependency matrix, deployment access, probe/test commands and provider fallback plan confirmed in [docs/delivery/build-readiness.md](delivery/build-readiness.md). Day-1 blockers are normal first-build actions (host login, `npm install`/build verification, implementation). |
| 5. Final report | This document. Repository remains **private**. No product functionality implemented. |

**Date check at start:** 2026-12-25 15:14 Asia/Dhaka (Friday) — before 1 January 2027. Final verification was still on 25 December 2026.

---

## 2. Task 1 — Exact COD-AB administrative-level reconciliation

**Evidence:** [geography-reconciliation-latest.json](research/evidence/geography-reconciliation-latest.json) · script `scripts/reconcile-geography.py` · run **2026-12-25T15:17:34+06:00** · tooling Python 3.12 + **Shapely 2.2.0 / GEOS** (validity, covers, representative point). Cached COD-AB files: XLSX 137,424 bytes, GeoJSON zip 25,108,816 bytes. No record was guessed or silently dropped.

### 2.1 Reconciliation table (ADM1–ADM3)

| Level | Total features | Unique feature source IDs | Capital rows | Unique capital source keys | Matched capital rows | Missing coordinate records | Duplicate source IDs (keys / extra rows) | Invalid geometries | Points/rows verified inside polygons | Unexplained / unmatched | Accepted single-capital units | Fallback units (missing + duplicate) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Division (ADM1) | 8 | 8 | 7 | 7 | 7 | 1 (Dhaka) | 0 / 0 | 0 | 7 / 7 | 0 | 7 | 1 (1 + 0) |
| District (ADM2) | 64 | 64 | 56 | 56 | 56 | 8 | 0 / 0 | 0 | 56 / 56 | 0 | 56 | 8 (8 + 0) |
| Upazila / city corp. (ADM3) | 507 | 507 | 443 | 438 | 443 | 69 | 5 / 5 | 0 | 443 / 443 | 0 | 433 | 74 (69 + 5) |
| **Total ADM1–ADM3** | **579** | **579** | **506** | **501** | **506** | **78** | **5 / 5** | **0** | **506 / 506** | **0** | **496** | **83 (78 + 5)** |

**Capital layers check:** XLSX `bgd_admincapitals` has **507 data rows**; `bgd_admincapitals.geojson` has **507 features**. Both include **1 ADM0 Bangladesh country row/feature** excluded from ADM1–3 reconciliation: `507 − 1 = 506` administrative capital rows, exactly matching the table total. Key counters between XLSX and GeoJSON are equal; coordinate mismatches between them = **0**.

**Missing coordinate records:** ADM1 — Dhaka (`BGD.003`); ADM2 — Barishal, Chattogram, Dhaka, Khulna, Mymensingh, Rajshahi, Rangpur, Sylhet; ADM3 — 69 units (list in evidence JSON, including many `* Sadar` upazilas and city corporations).  
**Duplicate capital source keys (ADM3 only, each appears twice = 10 rows):**

| Unit | Canonical P-code | Source ID | Two capital coordinates (both inside geometry) | Representative fallback point |
|---|---|---|---|---|
| Fatikchhari | BGD.002.004.005 | BD20150033 | (91.7939061, 22.6309341), (91.7902571, 22.6873648) | (91.7055701, 22.7746370) |
| Gazipur Sadar | BGD.003.003.001 | BD30330030 | (90.48138047, 23.97665021), (90.38694587, 24.12392782) | (90.4006367, 24.1193754) |
| Kalihati | BGD.003.013.007 | BD30930047 | (89.9948451, 24.3873346), (89.9252011, 24.3351648) | (89.9449569, 24.3576125) |
| Dighalia | BGD.004.005.004 | BD40470040 | (89.50140289, 22.89920233), (89.56712673, 22.99083157) | (89.5488091, 22.9218877) |
| Bera | BGD.006.006.002 | BD50760016 | (89.6103537, 24.0779947), (89.68356133, 23.95517629) | (89.6496474, 23.9540568) |

### 2.2 Why “443 verified points” is not 443 unique usable units

1. The capital layer has **443 ADM3 rows** (after excluding the country row) grouped under **438 unique source keys**. The difference is **5 extra rows** from 5 keys that each appear twice.
2. `matchedCapitalRows = 443` means every one of those **443 rows** matches a canonical ADM3 feature by `adm*_srcid` and is geometrically inside its feature (`geom.covers(point)`). All **443/443** pass. So “443 verified points” counts **capital rows**, not unique administrative units.
3. For application selection, duplicate rows are conflicting records and are not auto-picked:
   - **433 units** have exactly one matched capital row → accepted (`centroidSource='cod-ab-capitals'`).
   - **5 units** have two matched rows each → **10 rows** in total → rejected from direct use and sent to point-on-surface fallback. Rows classification check: `433 single-row units + 10 rows on duplicate keys = 443 rows`.
   - **69 units** have zero rows → point-on-surface fallback.
   - Canonical ADM3 total: `433 accepted + 5 duplicate-unit fallback + 69 missing fallback = 507`.
   - Unique ADM3 units with at least one capital row: `433 + 5 = 438`; plus 69 missing = 507.
4. Invalid geometries: **0** across all 579 features according to GEOS `is_valid` (closed valid polygon rings, finite coordinates, no self-intersection/validity errors reported). Unexplained/unmatched capital keys: **0**; every capital row maps to a canonical ADM1–ADM3 feature.
5. Across all three levels: **506 matched capital rows inside / 506**; **496** accepted single-capital units + **83** fallback units (78 missing + 5 duplicate) = **579** canonical units.

### 2.3 Verified point-on-surface strategy

- **Rule:** use a capital point only when **exactly one** capital row matches the unit's canonical source id (`adm*_srcid`) and `geometry.covers(point)` is true. If zero rows or more than one row match, do **not** choose any row: compute a guaranteed point inside the canonical polygon and verify containment.
- **Pre-build verification:** Shapely/GEOS `representative_point()` (point-on-surface) on every fallback unit; checked with `geometry.covers(point)`. Result: **83 / 83 inside**, **0 outside** (also recorded per-unit distance to boundary and geometry validity in evidence JSON).
- **Build-week implementation:** Turf `@turf/point-on-feature@7.5.1` (equivalent point-on-surface) on the simplified/canonical COD-AB geometry; re-verify with point-in-polygon in `check:geography`. Never use bounding-box centre, vertex mean, capital-of-neighbour, or search-engine geocoding. Distances/coordinates are WGS84 (EPSG:4326 / CRS84).
- **Do not simplify before choosing the representative point?** Representative point should be computed on canonical COD-AB geometry first, then stored; simplification only affects display geometry. Both must be checked for containment of the final stored points.

### 2.4 Stable identifier rules

| Rule | Detail |
|---|---|
| Unit primary key | Canonical COD-AB P-code from `bgd_admin1/2/3.geojson`: `adm1_pcode`, `adm2_pcode`, `adm3_pcode` (e.g. `BGD.003.001.001`). Unique in all 579 features; used in URLs (`?loc=`), storage and query keys. |
| Source key | `adm1_srcid`, `adm2_srcid`, `adm3_srcid` (e.g. `BD10040009`) — used **only** to join identities/capitals, not as the app's primary id. |
| Capitals join | Boundary `adm*_srcid` == capital key: XLSX columns `W` (ADM1), `R` (ADM2), `M` (ADM3); capitals GeoJSON fields `adm1_pcode`, `adm2_pcode`, `adm3_pcode` hold **source-ID values** (e.g. `BD10040009`), not canonical P-codes. Never join canonical `BGD.*` P-codes directly to the capitals `*_pcode` fields. |
| Name handling | Names are display/search labels only (with curated Bangla names + aliases for 8 divisions + 64 districts). Never join by name; spellings vary. |
| Country row | ADM0 Bangladesh row in capitals is excluded from ADM1–ADM3 counts and selection. |
| Cross-dataset | No geoBoundaries ids/geometry are mixed in; geoBoundaries remains reference only (544 ADM3 vs 507, no P-codes/parents). |
| Admin-3 types | 12 units are city corporations, 495 upazilas; label separately. |

---

## 3. Task 2 — Historical secret finding (SEC-01) disposition

**Evidence:** [security-audit-2026-12-25.json](research/evidence/security-audit-2026-12-25.json) · `.gitleaks.toml` · `.gitleaksignore` · tool gitleaks 8.30.1 (`--redact`; no secret values printed or stored).

### 3.1 Finding categories

| Category | Count / detail |
|---|---:|
| **Current tree findings** | **0** — `gitleaks dir . --config .gitleaks.toml --redact` → no leaks (working tree after closeout docs). |
| **Historical findings** | **1 rule finding (`aws-access-token`)** in `docs/research/evidence/api-probe-latest.json` line 288, appearing in **2 commits** (`004bc65`, `ab6f09b`). Same class of temporary HDX/S3 presigned URL; each commit's URL is a separate presigned link. |
| **Expired / accepted findings** | **SEC-01 (1)**: both committed URLs expired and returned **HTTP 403 AccessDenied** when tested during closeout. Accepted for preserved history; no credential remains usable. |
| **Explicitly ignored fingerprints** | **2** in `.gitleaksignore` (exact fingerprints below; also copied into security evidence JSON). |
| **Any other credentials in history** | **0** — added-line regex scan across all commits for GitHub tokens (`ghp_`, `github_pat_`), `sk-`-style keys, Keenable-shaped keys, FFWC internal header literal, private key blocks: 0. AWS key id / presigned query / security-token patterns occur only on SEC-01 lines in `004bc65` and `ab6f09b`. |

**Explicitly ignored fingerprints (`.gitleaksignore`):**

```text
ab6f09b4d6efe5be5d0514b927ad9f923a63b147:docs/research/evidence/api-probe-latest.json:aws-access-token:288
004bc65627a9dc79201c528e2e835d030f8eaacd:docs/research/evidence/api-probe-latest.json:aws-access-token:288
```

`gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact` → **0 findings** after those two documented fingerprints. Ignoring them is a triage decision for expired URLs, not suppression of an active secret.

### 3.2 Expiry and live access verification

| Commit / occurrence | Expires epoch (query) | Expiry UTC | Status at closeout | Current HTTP GET test |
|---|---:|---|---|---|
| `004bc65` (line 288) | 1798177548 | **2026-12-25T05:45:48Z** | Expired | **403 AccessDenied** |
| `ab6f09b` (line 288) | 1798181030 | **2026-12-25T06:43:50Z** | Expired | **403 AccessDenied** |
| Audit 02 working probe ~12:40 +06:00 (uncommitted, overwritten) | 1798183235 | 2026-12-25T07:20:35Z | Expired; never committed | Not applicable |

**Correction to Audit 02:** the earlier report quoted `07:20:35Z` for SEC-01; that was the **uncommitted 12:40 working-tree URL**. The actual committed URLs expired earlier (`05:45:48Z` in `004bc65`, `06:43:50Z` in `ab6f09b`). Audit 02 and the final report are corrected to state both committed expiries; `.gitleaksignore`, technical risks and security evidence now carry the exact values.

### 3.3 What the historical URL contains

- **Host / object path:** `s3.us-east-1.amazonaws.com/hdx-production-filestore/resources/a71eb301-7447-41d0-8f08-202d83e6432e/bgd_admin_boundaries.xlsx`. This is the public HDX COD-AB XLSX resource, not a private or personal object.
- **Query parameters:** `AWSAccessKeyId` (temporary `ASIA...` key id, 20 chars), `Signature`, `x-amz-security-token` (temporary session token, 380 chars), `Expires`. These are temporary request-signing credentials, not object metadata.
- **Confidential object metadata:** **none** found — no personal data, custom object metadata, ACL/policy secrets or private bucket path beyond the public HDX resource URL. The sensitive part is the expired temporary credential query; no durable IAM key or session token is valid now.
- **Access still possible?** **No** — GET returned `403 AccessDenied` for both historical URLs at closeout.

### 3.4 History rewrite decision

**History rewriting is NOT necessary** and was **not performed**:

1. Both committed URLs are expired and fail with `403 AccessDenied`; the object is publicly downloadable from HDX anyway.
2. No other credentials exist in history (custom + default gitleaks rules and manual added-line regex scans).
3. Keenable key never entered the repo or history; it stays in `~/.config/opencode/secrets/keenable-api-key` outside the repo (global config uses a `{file:...}` reference).
4. Repository is **private**; no force-push, amend, rebase or history rewrite was done.
5. Rewriting would change every commit hash and require force-push, adding risk without security benefit. If the owner later wants a zero-history clean public repo, that requires explicit owner authorization and is an optional, separate decision (e.g., fresh orphan repo/clean export); until then, preserve history + `.gitleaksignore` + closeout evidence.
6. Re-run gitleaks before making repo public and after build-week pushes; never print unredacted findings.

---

## 4. Task 3 — Final CAP state-machine test specification

**Full specification:** [docs/delivery/cap-state-machine-test-spec.md](delivery/cap-state-machine-test-spec.md) · normative rules: [api-contracts.md](architecture/api-contracts.md) section 5, [data-source-audit.md](research/data-source-audit.md) section 2.5.

### 4.1 Coverage of all 15 required scenarios

| Required scenario | Tests |
|---|---|
| Active official alert | CAP-SM-01, CAP-SM-20 |
| Expired alert | CAP-SM-03, CAP-SM-23 |
| Future effective time | CAP-SM-04 |
| Cancelled alert | CAP-SM-05, CAP-SM-09 |
| Updated alert | CAP-SM-06, CAP-SM-27 |
| Superseded alert | CAP-SM-06, CAP-SM-07 |
| Missing reference | CAP-SM-08a, CAP-SM-08b, CAP-SM-09, CAP-SM-10 |
| Stale feed | CAP-SM-02, CAP-SM-11 |
| Offline feed | CAP-SM-12, CAP-SM-13, CAP-SM-14 |
| Invalid XML | CAP-SM-15 |
| Duplicate message | CAP-SM-16 (exact dedupe), CAP-SM-17 (conflicting quarantine) |
| Non-public message | CAP-SM-18 |
| Test/exercise message | CAP-SM-19 |
| Multiple language info blocks | CAP-SM-20, CAP-SM-01 |
| Missing expiry | CAP-SM-21, CAP-SM-04 |

Plus CAP-SM-22 (empty feed), CAP-SM-23 (real 25 Dec feed), CAP-SM-24 (clock rollover), CAP-SM-25 (missing `lastBuildDate`), CAP-SM-26 (counts/order integration), CAP-SM-27 (real Update with out-of-feed references), and 7 global invariants.

### 4.2 Reference safety and the “never confirm uncertain records” rule

| Situation | Required resolution |
|---|---|
| Update references in-feed alert(s), all references resolve to unique non-ambiguous in-feed ids, feed live, own status/scope/timing valid, **and update's own state valid** | Referenced old alert(s) → `superseded`; Update may be `active_confirmed`; polygons from Update primary info only |
| Update has **zero references** OR **any reference outside latest-five** OR unresolved/partial/ambiguous target | **Reference-incomplete** → never `active_confirmed`. On a live feed with own active-valid state: `activeUnverified`, confirmed count 0, no polygons, caveat “হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না। BMD CAP পেজে দেখুন।” If own timing missing/stale, its own unverified/timing_unknown state applies |
| Cancel references in-feed alert | Target → `cancelled` even if target expiry is future; Cancel itself is never an emergency item |
| Cancel references out-of-feed id | Recorded in `unresolvedReferences`; **no state change** to any in-feed alert; Cancel never emergency; no inference that out-of-feed message is inactive or active; latest-five caveat + BMD link |
| Reference targets partial/ambiguous id | Recorded in `unresolvedReferences`; target remains excluded; no state change; Update becomes reference-incomplete (never confirmed) |
| Exact duplicate id + identical normalized content | Deduplicate, keep one; active count/polygons once |
| Duplicate id with conflicting content | Both copies → `ambiguousDuplicates` + `dataQuality` (`ambiguous_duplicate`), never active/upcoming/expired emergency, no polygons; references to id unresolved |
| Stale/offline/error snapshot with temporally active item | `activeUnverified` only: no confirmed count, no polygons, stale/offline notice + last fetch time |
| Partial detail (`infos=[]`), non-public status/scope, test/exercise/ack/error, missing/invalid effective or expiry, `expiresAt <= effectiveAt` | Never in `activeConfirmed`; data-quality/non-public/timing-unknown; no emergency styling/polygons |
| Empty RSS feed / fetch error with no snapshot | `empty_feed` anomaly / `unavailable`; never “0 active” or all-clear |
| Healthy live feed, zero confirmed active | Scoped latest-five copy + “পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয়” + full BMD CAP link; never green all-clear |

An Update with unresolved references is intentionally treated as **uncertain** for confirmation; it is visible only as unverified with a clear BMD verification link. This is more conservative than a plain “own fields look valid” evaluation and is now consistent across contract, test spec, design copy and closeout.

---

## 5. Task 4 — Final build readiness confirmation

**Full readiness review:** [docs/delivery/build-readiness.md](delivery/build-readiness.md).

| Area | Confirmation |
|---|---|
| Seven-day deliverables | Day-by-day table confirmed (Day 1 foundation/geography/shell/deploy attempt; Day 2 adapters/proxy/CAP state machine; Day 3 Overview/map/weather/location; Day 4 Alert Center/air/preferences/settings; Day 5 remaining pages/PWA/offline/polish; Day 6 QA/accessibility/perf/security/RC deploy; Day 7 freeze/demo/upload/submit). |
| P0/P1/P2 priorities | Defined in build-readiness section 2. **P0** = data lies, uncertain alert confirmed, all-clear, secret/security, competition-rule breach, crash/build/live-URL failure; **P1** = core must-ship flows/accessibility/provenance/offline honesty; **P2** = should-ship polish (install prompt, print, animations); **P3** = backlog. Cut P2 first, never P0/P1 safety rules. |
| Node 24 runtime readiness | Latest Node 24 LTS checked 25 Dec 2026: **v24.24.0** (Krypton, 2026-12-07, npm 11.21.3). It satisfies Vite 8 (`^20.19 || >=22.12`), React Router 8 (`>=22.22`), Vitest 5 (`^22.12 || ^24 || >=26`), axe (`>=22.12`), ESLint 10, etc. Set `engines.node >=22.22.0`, target host **Node 24.x**, use `@types/node@24.19.5`. Local Node is **26.5.0** (also LTS); Node-24 install/build/browser tests still to run on Jan 1 because no packages/app exist yet. No Node-26-only APIs planned. |
| Dependency compatibility | Confirmed summary in build-readiness section 4 and [dependency-compatibility.md](architecture/dependency-compatibility.md): TS 6.0.3, React Router 8.5.5 only + `react-router/dom`, explicit `react-is@19.3.1`, Workbox 7.4.1 peers/modules, Tailwind 4 Vite plugin, Vitest/Playwright/axe versions, no `@vercel/node`. Actual `npm install`/TS/Vite/PWA/PW build verification remains Day 1 P0. |
| Deployment access requirements | Vercel login/import (preferred) or Cloudflare; Node 24.x runtime; repo public when ready (currently private); build `npm run build` → `dist`; function `api/bmd-cap`; SPA rewrites; no core env vars; verify `/` + `/api/bmd-cap` + all routes logged out; fallback path documented. |
| API probe commands | `node scripts/probe-sources.mjs`; `node scripts/probe-flood.mjs`; `python scripts/audit-geography.py --xlsx ... --zip ...`; `python scripts/reconcile-geography.py --xlsx ... --zip ...`; `node scripts/check-docs.mjs`; `node scripts/check-consistency.mjs`; `gitleaks dir . --config .gitleaks.toml --redact`; `gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact`. |
| Testing commands | Pre-build runnable commands above + syntax checks. Build-week planned npm scripts: `lint`, `format:check`, `typecheck`, `test`, `test:coverage`, `build`, `test:e2e`, `check:geography`, `check:docs`, `check:consistency`, `check:security`, `verify:sources`, `verify:flood` (to be implemented Day 1; not claimed run). |
| Provider emergency fallback | Per-provider table in build-readiness section 8: weather/air/USGS down → honest stale/unavailable states + links, rest live; CAP down/invalid/empty → error/unavailable or scoped empty anomaly, no confirmed active/polygons, no all-clear; FFWC/GloFAS never integrated; hosting failure → rollback/Cloudflare/local preview + owner escalation; network/demo outage → real per-shot clips or re-record, never fake live UI. |

**Readiness verdict:** **CONDITIONALLY READY.** No open pre-build research/design blocker. Build start (1 January 2027) is gated only by normal Day-1 actions (host auth, install/build verification, implementation + tests). **Stop expanding research scope now.**

**Scoring arithmetic remains as corrected in Audit 02:** product-controlled categories — **max 90**; current estimate **17/90**; achievable product target **69–79 / 90**. Owner-dependent **Telegram poll participation** (0–5) and **community-voting outcome** (0–5) are separate; current total 17/100, possible overall 69–89/100 only if those owner/vote items are genuinely earned. No claim is inflated by this closeout.

---

## 6. Tests and evidence (final closeout verification)

All checks run 25 December 2026 (Asia/Dhaka) before commit; evidence files refreshed where applicable.

| Check | Command | Result | Evidence |
|---|---|---|---|
| Main live provider probe | `node scripts/probe-sources.mjs` | 27 probes; 25 passed; 2 expected/non-core failures (FFWC 403, DoE Node TLS); **0 core failures**; CAP 5 items (4 Alert + 1 Update, 2 refs), bilingual, 0 active among expired | `docs/research/evidence/api-probe-latest.json` |
| GloFAS flood probe | `node scripts/probe-flood.mjs` | 8 COD-AB points × 5 coords; 6/8 base cells <1% local max; only 2/8 max; rejected | `flood-api-probe-latest.json` |
| COD-AB geography audit | `python scripts/audit-geography.py --xlsx ... --zip ...` | 8/64/507; capitals 1/7/56/443 rows; 443/443 matched cap points inside; bbox/vertex failures documented | `geography-audit-latest.json` |
| Exact COD-AB reconciliation | `python scripts/reconcile-geography.py --xlsx ... --zip ...` | 8/64/507; total 579; unique source 579; cap rows 506 (excl. 1 country); unique cap keys 501; matched 506; missing 78; duplicate keys 5 / extra rows 5; invalid geom 0; inside 506/506; unexplained 0; accepted 496; fallback 83; fallback point-on-surface inside 83/83; XLSX vs GeoJSON coord mismatches 0 | `geography-reconciliation-latest.json` |
| Script syntax | `node --check scripts/probe-sources.mjs`, `probe-flood.mjs`, `check-docs.mjs`, `check-consistency.mjs`; `python -m py_compile scripts/audit-geography.py scripts/reconcile-geography.py` | Pass (generated `__pycache__` removed; ignored) | command exit codes |
| Docs validation | `node scripts/check-docs.mjs` | **Pass** — 26 Markdown files, 166 local links, 102 external link occurrences, code fences, placeholder/secret patterns and evidence JSON validated | command output (recorded at commit) |
| Consistency validation | `node scripts/check-consistency.mjs` | **Pass** — 158/158 checks (reconciliation mathematics, SEC-01 disposition, CAP-SM coverage/invariants, scoring arithmetic, banned claims, build-readiness sections) | command output |
| Gitleaks current tree | `gitleaks dir . --config .gitleaks.toml --redact` | **0 findings** | security evidence JSON / redacted report |
| Gitleaks full history | `gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact` | **0 findings** after 2 documented expired fingerprints | security evidence JSON |
| Other credential patterns in history | added-line regex scan all commits | 0 GitHub/sk-/Keenable/FFWC-header/private-key; AWS patterns only SEC-01 in 2 commits | security evidence JSON |
| Historical URL access test | Node `fetch(oldUrl)` for both committed URLs (values not printed) | both **403 AccessDenied** | security evidence JSON |
| External documentation URLs | curl across README + docs links | **35 unique URLs: 34 returned 200/202**; IQAir returned 429 (link-check rate limit) | local curl log |
| App build/lint/typecheck/unit/E2E/axe/Lighthouse/deploy | not run | **Not run — no application exists before 1 Jan 2027 by rule** | — |

No application test result is claimed. The CAP test specification is a plan for Day 2–4; it has not been executed because no app code exists.

---

## 7. Remaining risks

1. **No app yet / time:** all implementation, tests, deploy, demo and submission occur 1–7 January 2027. Scope discipline (P0/P1 first) remains the main execution risk.
2. **Unverified actual toolchain install/build on Node 24:** compatibility verified from metadata/docs only; `npm install`, TS 6 compile, Vite 8/PWA/Workbox build, Playwright browser install and Vercel Node 24 function must be proven Day 1. Local Node 26.5.0 differs from host Node 24.24.0.
3. **Deployment authorization:** hosting login still not confirmed; no public URL/function exists. If owner doesn't authorize on Day 1, public link/CAP live integration is blocked.
4. **CAP active-event live behaviour:** 25 Dec feed has only expired items; active-probability paths are fully specified/test-planned with synthetic/real-shape fixtures but not seen live. Strictly follow CAP-SM-01…27 + invariants; never promote uncertain/reference-incomplete records.
5. **CAP source instability:** BMD feed has no CORS, no formal API terms/rate limits, latest-5 limit, possible schema changes. Proxy limits, tests and cached-warning rules mitigate; re-probe daily.
6. **FFWC river data:** still unavailable; email not sent (needs owner approval). No live river readings; claims must stay official link-out only.
7. **GloFAS rejected:** do not reintroduce discharge as water-level/flood status during build week; only revisit with validated river cells + thresholds post-MVP.
8. **Geography build implementation:** reconciliation/rules are verified; Day 1 `prepare-geography` still must implement `adm*_srcid` crosswalk, unique-capital acceptance, Turf point-on-surface fallback for 83 units, canonical P-codes, simplification and `check:geography` assertions without mixing geoBoundaries.
9. **SEC-01 expired URLs remain in preserved private history:** accepted because expired/403/public HDX object/no other secrets; do not make repo public without re-running gitleaks and owner approval. History rewrite is unnecessary unless owner explicitly requests it. Keenable key stays outside repo.
10. **Scoring/claims:** current 17/100 pre-build; achievable product target 69–79/90; Telegram (0–5) and community outcome (0–5) are separate. Do not inflate target or claim integration that does not exist.
11. **External APIs can change** (Open-Meteo, USGS, BMD CAP, HDX). Re-probe Day 1 and Day 6; document external failures honestly.
12. **Owner actions on Day 7** (video upload, Telegram poll participation, genuine community voting, submission form) remain outside agent control.

---

## 8. Changed files in Final Closeout

**Added:**

- `docs/PRE-BUILD-FINAL-CLOSEOUT.md` (this report)
- `docs/research/evidence/geography-reconciliation-latest.json`
- `scripts/reconcile-geography.py`
- `docs/delivery/cap-state-machine-test-spec.md`
- `docs/delivery/build-readiness.md`
- `.gitleaks.toml` (reproducible audit config; no secrets)

**Modified:**

- `.gitleaksignore` (correct committed-URL expiries + closeout rationale)
- `docs/research/evidence/security-audit-2026-12-25.json` (v2 disposition: current vs historical vs expired/accepted vs ignored fingerprints; URL access tests; no other credentials; rewrite not necessary)
- `docs/research/data-source-audit.md` (reference-incomplete Update rule; duplicate/reference safety)
- `docs/architecture/api-contracts.md` (unresolvedReferences, ambiguousDuplicates, missing_primary_info, reference-incomplete Update never confirmed, updated resolver steps/tests)
- `docs/architecture/data-flow.md` (reference-incomplete Update → active_unverified; out-of-feed references no state change)
- `docs/architecture/design-system.md` (CAP reference-incomplete Update copy)
- `docs/architecture/implementation-plan.md` (final closeout companions; CAP-SM test spec reference)
- `docs/delivery/test-plan.md` (pointer to final CAP spec; S-09/S-10 updated)
- `docs/research/technical-risks.md` (R-26 corrected expiries/access result)
- `docs/PRE-BUILD-AUDIT-02.md` (corrected SEC-01 expiry/access statements)
- `docs/FINAL-AGENT-REPORT.md` (corrected security finding figures; final closeout pointer)
- `README.md` (final closeout status link, exact reconciliation row/test, docs index)
- `docs/README.md` (new documents/commands links)
- `scripts/check-consistency.mjs` (now validates reconciliation, SEC-01 disposition, CAP-SM coverage/invariants, build readiness; 70+ checks)

**No product code, frontend, serverless function, `package.json`, app dependencies, deployment config or product data was created.**

---

## 9. Git commits

| Commit | Message | Notes |
|---|---|---|
| `cb557e9` | `chore: init repo` | Initial repo |
| `004bc65` | `add problem research and live API audit` | Research + initial probe evidence (SEC-01 URL later expired) |
| `7dedc32` | `draft architecture, data contracts and design system` | Architecture batch |
| `ab6f09b` | `add delivery plans and pre-build report` | Delivery docs + first final report (SEC-01 URL later expired) |
| `90432dd` | `add flood and geography probes, harden ignore rules` | Audit 02 scripts/evidence/guards |
| `c51b44b` | `update docs after pre-build audit 02` | Audit 02 docs/report/security evidence |
| Final closeout commit | `add final pre-build closeout` | This report, reconciliation script/evidence, CAP spec, build readiness, gitleaks config, doc corrections. Hash = latest `git log -1` and final chat summary. |

All commits pushed to `origin/main`; repository remains **PRIVATE**; no force-push or history rewrite occurred.

---

## 10. Remaining owner actions (unchanged, minimal)

1. Confirm **hosting access** (Vercel preferred / Cloudflare fallback) before or on Day 1.
2. Make repository **public** when ready for judges (after re-running gitleaks); currently private.
3. Optional: review/send FFWC access-request email (`docs/research/ffwc-access-request-email.md`); not sent, not required for MVP.
4. On 7 January: genuine Telegram poll participation, genuine community sharing/voting, upload demo video, submit official entry before 11:59 PM Asia/Dhaka (internal target 6:00 PM).
5. Do **not** start product features before 1 January 2027. On Day 1, re-run probes/audits, install with the corrected dependency set, verify Node 24 build, and begin implementation.

---

## 11. Concise next-action list

1. **Now → 31 Dec:** owner confirms Vercel/Cloudflare login; optionally approves FFWC email; keep repo private; **no product code**; research scope closed.
2. **1 Jan (Day 1):** re-run probe/audit/security commands; scaffold with TS 6.0.3/React Router 8/workbox peers/Node 24 target; build COD-AB-only geography via reconciliation rules; shell + deploy preview attempt.
3. **2–5 Jan:** implement adapters → CAP proxy + CAP-SM-01…27 state machine → live Overview/map/alerts/detail pages → PWA/offline; no GloFAS, no fake river data, no uncertain alert confirmed, no all-clear.
4. **6 Jan:** full test matrix (unit/contract/E2E/axe/Lighthouse/gitleaks/probes/screenshots), production verification, real final report; zero open P0/P1.
5. **7 Jan:** freeze code early, record real ≤60 s demo, upload, submit by 6 PM target, confirm before 11:59 PM.

**Final closeout complete. Repository private. No product functionality implemented. Stop expanding research scope; prepare for the 1 January 2027 implementation milestone.**
