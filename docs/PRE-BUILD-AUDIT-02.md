# Pre-Build Audit 02 — Bangladesh Watcher

**Audit date:** 25 December 2026 (Asia/Dhaka), afternoon session  
**Phase:** Pre-build (competition build window opens 1 January 2027)  
**Date check at start:** 25 Dec 2026, 12:56 PM Asia/Dhaka — **before 1 January 2027**, so no product code, frontend, serverless function or deployment was started.  
**Scope:** Flood-data alternatives, FFWC authorised access, BMD CAP reliability, claim/scoring corrections, repository security, geography consistency, dependency compatibility, documentation updates and verification.

## 0. Verdict at a glance

| Area | Outcome |
|---|---|
| GloFAS / Open-Meteo Flood API | **Rejected for MVP.** Live API works, but nearest grid cell picked wrong/tiny river cells at 6 of 8 COD-AB points; modeled discharge (m³/s) is not water level/danger level; no source timestamp or threshold. Not integrated. |
| FFWC authorised access | **Not granted; request drafted, not sent.** Live API landing `{}`; protected routes 403; indexed official page lists `api.support@bwdb.gov.bd` and docs upon registration. No private header used. |
| BMD CAP reliability | **Rewritten and stricter.** Bilingual `en-us` + `bn-bd` `<info>` blocks found (earlier polygon counts were doubled); 4 Alert + 1 Update with 2 references; latest-five zero-active is never a nationwide all-clear; active confirmation requires fresh feed + Actual/Public/Alert-or-Update + valid effective/expiry + no supersede/cancel; stale/offline items unverified, no polygons. |
| Competition scoring | **Corrected arithmetic.** Product-controlled max **90**, current **17/90**, achievable target **69–79/90**. Owner-dependent Telegram poll **(0–5)** and community-voting outcome **(0–5)** are separate, not product-controlled. Current total **17/100**; possible total after build week **69–89/100** only if owner/vote items are genuinely earned. |
| Claims | One-line description no longer implies live river-level integration; GloFAS and FFWC are described only as rejected/link-out; CAP is described bilingual with scoped latest-five wording. |
| Repository security | **One historical finding (SEC-01):** expired temporary HDX/S3 presigned URLs in old probe evidence (commits `004bc65`, `ab6f09b`); committed URLs expired **2026-12-25T05:45:48Z** and **2026-12-25T06:43:50Z**, both now return **403 AccessDenied** (an uncommitted 12:40 working-tree URL expired 07:20:35Z and was never committed). Probe fixed, current evidence sanitised, `.gitleaksignore` documents history; current tree + full-history gitleaks scans clean. Keenable key outside repo; no FFWC internal header value in repo. Closeout detail: `docs/PRE-BUILD-FINAL-CLOSEOUT.md`. |
| Geography | **COD-AB sole authority; geoBoundaries reference only.** Capitals crosswalk via `adm*_srcid`; missing/duplicate capital cases and naive-centroid failures quantified; point-on-surface fallback required. |
| Dependency compatibility | **Compatible with six adjustments:** TS 6.0.3, React Router 8 imports/engine, explicit `react-is`, required Workbox peers, Node >=22.22 / host Node 24, no `@vercel/node`. No packages installed pre-build. |
| Product code | **Still none by rule.** |

---

## 1. New research findings

1. **BMD CAP is bilingual, not English-only.** Every RSS item's CAP XML contains two `<info>` blocks (`en-us`, `bn-bd`) with identical timing/severity and identical area/polygon geometry. This is an opportunity for Bangla-first alert display without machine translation. It also means earlier polygon/area counts (counting the whole XML with a regex) were doubled.
2. **BMD CAP includes `Update` messages with `references`.** The 25 Dec feed has 4 `Alert` + 1 `Update`; the Update carries two sender/identifier/sent references. Active-status logic must handle supersede/cancel chains, not just expiry.
3. **GloFAS is not usable at administrative representative points without river-cell calibration.** Moving a coordinate by 0.1° changed 10-day mean discharge by ≥98.7× at all tested points; at 6 of 8 COD-AB capital points the nearest cell was <1% of the local best.
4. **FFWC's official API page is indexed but gated live.** The indexed copy (acquired 15 Dec 2026) confirms an API service, support email `api.support@bwdb.gov.bd`, and “Developer Documentation: (Link will be provided upon registration)”; no public registration steps, auth method, rate limits or licence are exposed.
5. **COD-AB capitals have naming and completeness traps.** Canonical boundary files use P-codes like `BGD.001.001`; capitals files misuse `adm*_pcode` for source IDs like `BD10040009`. Capitals cover only 438 unique admin-3 units (443 rows, 5 duplicates) and miss Dhaka division, 8 divisional districts and 69 admin-3 units. All 443 matched points are inside geometry; naive centroid methods are not safe.
6. **Dependency tooling lags npm-latest TypeScript.** TypeScript 7.1.2 is latest but `typescript-eslint@8.77.0` supports `<6.1.0`; React Router 8 requires Node >=22.22.0 and removes `react-router-dom`; Recharts needs `react-is`; vite-plugin-pwa needs explicit Workbox peers.
7. **A presigned URL leak was caught and remediated.** The probe stored HDX's redirect target including temporary S3 query credentials; gitleaks detected it. The token is expired, current evidence is sanitised and the script no longer stores URL queries.

---

## 2. Flood API live-test results (Open-Meteo Global Flood API / GloFAS v4)

**Evidence:** [flood-api-probe-latest.json](research/evidence/flood-api-probe-latest.json) · script `scripts/probe-flood.mjs` · run 2026-12-25 13:10:22 +06:00 · docs [Open-Meteo Flood API](https://open-meteo.com/en/docs/flood-api) and [licence](https://open-meteo.com/en/licence).

### 2.1 What the API is

- Endpoint `https://flood-api.open-meteo.com/v1/flood`; CORS `*`; no key on free tier.
- GloFAS v4 modeled **daily river discharge in m³/s** at 0.05° (~5 km); not water level, not a warning, no danger threshold.
- Docs warn the nearest river may not be selected correctly; vary coordinates by 0.1°. Use `timezone=GMT` to preserve model dates (positive offsets shift values; Dhaka 5-day first value 15,811.48 vs GMT 15,594.52 at the tested cell).
- Response contains grid lat/lon, timezone, daily dates and arrays; **no model issue time, no source timestamp, no forecast run id, no explicit model-version field**.
- Licensing: Open-Meteo CC BY 4.0 data; free API non-commercial only; GloFAS/Copernicus attribution; paid plan for commercial use.

### 2.2 Cell-selection test — 8 COD-AB administrative points

COD-AB `bgd_admincapitals` coordinates (verified) were used as base points; four ±0.1° offsets were tested for each. Values are 10-day forecast mean discharge (m³/s).

| Point (district, river context) | Capital-cell grid | Capital mean | Offset means N / S / E / W | Local max/min | Capital / local max |
|---|---|---:|---|---:|---:|
| Goalanda, Rajbari (Padma/Jamuna confluence) | 23.725, 89.775 | **0.01** | 0.25 / 0.41 / 14,578.17 / 0.09 | 1,457,817× | 0.000 |
| Bhairab, Kishoreganj (Upper Meghna) | 24.075, 90.975 | **1,091.27** | 669.53 / 0.07 / 0.43 / 0.52 | 15,589.6× | 1.000 |
| Dewanganj, Jamalpur (Jamuna) | 25.175, 89.775 | **1.64** | 0.09 / 1.85 / 0.19 / 3,736.59 | 41,517.7× | 0.000 |
| Ishwardi, Pabna (Padma/Ganges) | 24.125, 89.075 | **0.04** | 0.57 / 0.09 / 0.17 / 4,838.62 | 120,965.5× | 0.000 |
| Muladi, Barishal (Lower Meghna/delta) | 22.925, 90.425 | **0.00** | 1.53 / 0.00 / 0.04 / 0.00 | undefined (zero) | 0.000 |
| Ajmiriganj, Habiganj (Kalni/Kushiyara haor) | 24.575, 91.225 | **619.93** | 24.66 / 34.90 / 6.28 / 26.76 | 98.7× | 1.000 |
| Chhatak, Sunamganj (Surma) | 25.025, 91.675 | **0.78** | 2.09 / 8.67 / 0.76 / 122.84 | 161.6× | 0.006 |
| Sirajdikhan, Munshiganj (Dhaleshwari/Ichamati) | 23.575, 90.375 | **0.25** | 21.25 / 0.31 / 74.50 / 0.07 | 1,064.3× | 0.003 |

**Findings:** 6 of 8 base cells returned <1% of the best nearby cell; only Bhairab and Ajmiriganj picked the highest cell among tested offsets; minimum spread was 98.7×. `cell_selection=land` and `cell_selection=sea` at Goalanda capital returned the same 0.07 m³/s 5-day series as the default — the parameter does not fix selection.

### 2.3 Forecast, historical and response behaviour (main-channel cell 23.77, 89.76)

| Test | Result |
|---|---|
| 30-day forecast | 200; 30 days 2026-12-25→2027-01-23, no nulls; 15,594.52→4,622.81 m³/s |
| Default forecast | 200; 92 days to 2027-03-26, no nulls |
| 210-day forecast (documented max) | 200; 210 days returned, **18 trailing nulls**; last non-null 2027-07-04; max 79,249.17 m³/s |
| 220-day request (over documented max) | 200; 220 days accepted (not rejected), 28 trailing nulls — documentation/limit mismatch; do not rely on edge |
| Ensemble stats 30 days | 200; mean/median/max/min/p25/p75 available |
| Ensemble members 5 days | 200; 50 member arrays + river_discharge |
| `past_days=5&forecast_days=5` | 200; 20–29 Dec 2026, no nulls |
| Historical 1984-01/1990-06 | 200 but **all values null** at three tested main-channel cells (Goalanda, Bhairab, Ishwardi); 1986/1990 at Bhairab also null; 2000/2022+ non-null |
| Before 1984 | 400: `start_date` out of allowed range 1984-01-01…2027-12-25 |
| 2022 monsoon / 2026 Jun–Dec | 200; non-null series (2026: 214 days, max 86,098.37 m³/s) |
| timezone Dhaka vs GMT | Same labels 25–29 Dec, different values (15,811.48 vs 15,594.52) per docs' warning — use GMT |

### 2.4 Comparison with official FFWC information (context only)

Legacy FFWC portal `http://old.ffwc.gov.bd/` (HTTP-only, beta, page updated 20 Dec 2026, station blocks recorded **20 Dec 2026 09:00**):

| FFWC station (river, upazila) | FFWC water / danger (mMSL) | GloFAS at corresponding COD-AB capital |
|---|---|---|
| Goalondo (Ganges, Goalanda) | 2.45 / 8.20; 575 cm below danger; rising | Goalanda capital 0.01 m³/s mean; nearby main channel thousands — cell unstable |
| Bhairab Bazar (Upper Meghna, Bhairab) | 0.57 / 5.80; 523 cm below; falling | Bhairab capital 1,091.27 m³/s mean, declining forecast |
| Hardinge-RB (Ganges, Ishwardi/Pakshi) | 6.49 / 13.80; 731 cm below; steady | Ishwardi capital 0.04 m³/s; nearby cell 4,838 m³/s |
| Bahadurabad (Jamuna, Islampur) | 12.56 / 19.05; 649 cm below; falling | No reliable direct COD-AB point/cell match attempted |

FFWC reports measured water level against gauge datum/danger level; GloFAS reports modeled discharge. No rating curve or official threshold exists in the feed, so they are **not interchangeable** and no validation of GloFAS against danger level is claimed.

### 2.5 Decision

**Do not integrate GloFAS into the MVP.** It fails reliability at administrative coordinates, lacks a time-of-issuance/source timestamp and danger thresholds, and could mislead users about river flood status. No GloFAS adapter, card, chart or copy claim was added to the product plan/contracts. Revisit only with a validated GloFAS river-cell catalogue, uncertainty ranges and explicit “modeled discharge — not water level or flood warning” labeling.

---

## 3. FFWC authorised access findings

**Draft email:** [ffwc-access-request-email.md](research/ffwc-access-request-email.md) — **not sent**. No private header, credential or bypass was used.

| Question | Finding | Evidence |
|---|---|---|
| Live API landing | `https://api.ffwc.gov.bd/` and `/?format=api` → 200 with `{}` (2 bytes); not a usable discovery document live | Live probes 25 Dec 2026 |
| Indexed API landing | Keenable indexed copy (acquired 15 Dec 2026) describes FFWC API Service: real-time water levels, flood warnings, 24/48h forecasts, historical data, geospatial data; support `api.support@bwdb.gov.bd`; “Developer Documentation: (Link will be provided upon registration)” | Keenable fetch with `max_age_hours=-1`; mark as indexed copy, not live-verified content |
| Public developer docs | None live: `/docs/`, `/redoc/`, `/swagger/`, `/openapi.json`, `/api/schema/` → 403 | Live probes |
| Registration | No registration form/process found; `/register`, `/accounts/register` → 403 | Live probes |
| Authentication | Unknown — no public auth docs. First-party Angular app uses an internal header; not copied/used | Prior bundle observation + live probes |
| App API | `/data_load/messages/`, `/data_load/scroller-messages/` → 403 without private header | Live probes |
| Official contacts | API: `api.support@bwdb.gov.bd` (indexed landing page). General FFWC: `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`, `ffwc05@yahoo.com`; +88-02-2222-30070 / 30071; Pani Bhaban, Level 2, Block G, Office 214, Panthapath/72 Green Road, Dhaka-1205 | Live legacy contact page + public PDFs |
| Public alternatives | Static bulletin PDF `ffc5.pdf` (200, CORS `*`); legacy HTTP-only beta portal with station readings; FFWC web app; phone/email. No open licence for automated reuse of the legacy portal | Live checks |
| Decision | Official link-out only; email to support is the practical route to registration/docs. If sent and approved, add `FfwcProvider` behind existing interface + update audit/contracts/tests | — |

---

## 4. CAP reliability review

Normative rules are now in [data-source-audit.md](research/data-source-audit.md) section 2.5 and [api-contracts.md](architecture/api-contracts.md) section 5. Key corrections and safeguards:

1. **Bilingual parsing:** every CAP item has two `<info>` blocks (`en-us`, `bn-bd`); parse both into `infos[]`, select `primaryInfo` preferring `bn-bd` when it has event + headline/description, fallback `en-us`, then first. Areas/polygons come from one info block only; earlier counts 142/626/2/28/212 were double-counted — correct per-info counts are **71/313/1/14/106** (areas 8/5/1/5/5).
2. **Message semantics:** feed has 4 `Alert` + 1 `Update` (2 references). Parser normalises `status` (`Actual/Exercise/System/Test/Draft`), `msgType` (`Alert/Update/Cancel/Ack/Error`), `scope` (`Public/Restricted/Private`) and parses `references` triples. Partial detail alerts (`infos: []`) can never be active.
3. **Expiry/timing:** active requires valid `effectiveAt <= now < expiresAt` (expires > effective), never RSS `pubDate` substituted for timing. Missing/invalid effective or expiry, or `expiresAt <= effectiveAt` → `timing_unknown` (never active, no emergency styling/polygons). `onset` is optional. Expired items are neutral recent bulletins (max 30 days), never active, never on map.
4. **Active confirmation requires a fresh feed:** `feedStatus='live'` (fetch succeeded, online, freshness ≤6 min) + `status=Actual` + `scope=Public` + `msgType=Alert|Update` + not superseded/cancelled + valid timing. If feed is aging (6–20 min), stale (>20 min), offline, or last fetch errored, temporally active items become `active_unverified`: warning shown, not counted as confirmed, **no map polygons**. Stored offline snapshots are re-resolved at render time.
5. **Update/Cancel chains:** `Update` referencing an in-feed alert supersedes it; `Cancel` referencing an in-feed alert cancels it even if its own expiry is future. References to identifiers outside the latest five cannot be applied in-app (documented limitation). `Cancel/Ack/Error/Exercise/Test/Draft` and non-public scopes never count active.
6. **Latest-five limitation:** RSS exposes latest 5 items only. Healthy feed with zero confirmed active shows exact scoped copy: “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি।” + “এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।” + link. Never green all-clear. Empty RSS (`feedItemCount: 0`) is an anomaly `empty_feed`, not “0 active”. Fetch error with no snapshot is `unavailable`, not empty.
7. **Stale-feed behaviour:** `lastBuildDate` old is normal event-driven behaviour; freshness uses `fetchedAt`. Missing/invalid `lastBuildDate` → `sourceUpdatedAt: null` + warning. Aging/stale/offline/error states flip active items to unverified and hide polygons; error with snapshot shows stale notice + retry + BMD link.
8. **Proxy limits:** max 5 items, 500 KB each RSS/CAP caps, 6 s timeouts, 700 polygons/alert and 60,000 coordinates/response caps, URL allow-list `https://cap.bmd.gov.bd/...`, control-char stripping, no HTML rendering, no upstream body logging. Response exposes raw semantics, not a frozen “active” flag.

**Residual unverified:** live rendering during an actual active BMD alert (feed has only expired items on 25 Dec); polygon rendering performance under active alerts; possible future CAP schema changes. Tests C-01…C-20, S-01…S-15, L-01…L-10, E2E-10/11/28–30 are ready in [test-plan.md](delivery/test-plan.md).

---

## 5. Corrected competition scoring

**Earlier error:** the first report placed all nine criteria in one table and called “69–79” the “target on controllable 90” beside a 100-point total. That mixed product-controlled points with owner-dependent/community points. Corrected separation:

### A. Product-controlled categories — max 90

| Criterion | Max | Current (25 Dec) | Achievable after build week (estimate) |
|---|---:|---:|---:|
| Repository / Live Link | 20 | 2 | 16–18 |
| Demo Video | 5 | 0 | 4–5 |
| Real-world usefulness | 10 | 2 | 8–9 |
| Technical depth | 20 | 4 | 15–17 |
| Originality | 15 | 5 | 11–13 |
| Presentation and UI | 10 | 1 | 8–9 |
| Monetization potential | 10 | 3 | 7–8 |
| **Subtotal A** | **90** | **17** | **69–79** |

### B. Owner-dependent participation — max 5

| Criterion | Max | Current | Notes |
|---|---:|---:|---|
| Telegram poll participation | 5 | **0** | Requires genuine participation by the owner when organisers open the poll; cannot be automated/simulated; not counted as achievable until done. |

### C. Community-voting outcome — max 5

| Criterion | Max | Current | Notes |
|---|---:|---:|---|
| Community voting top three | 5 | **0** | Outcome depends on real community votes; genuine sharing of a working demo may help, but no points are promised. |

**Correct arithmetic:**

- Current: **A 17/90 + B 0/5 + C 0/5 = 17/100**.
- Product-controlled target: **69–79 / 90** (estimate, not promise).
- Overall possible after build week: **69–89 / 100**, only if B and C genuinely earn 0–5 each. **69–79 is not a 100-point total.**

### Claim corrections applied

- **One-line solution** now reads: “A Bangla-first platform that brings verified Bangladesh weather, air-quality, earthquake and official warning information into one location-aware monitoring dashboard, and clearly links users to official flood and river sources.” It no longer implies live river-level ingestion.
- README/data-source/FINAL report: removed “English-only” CAP claims, corrected per-info polygon counts, scoped zero-active wording, added GloFAS rejection and FFWC access-request status.
- Demo script/shot list: zero-active state now uses scoped latest-five wording + nationwide caveat; flood shot says no GloFAS discharge and no invented numbers; VO final checks forbid “FFWC integration”/“live flood data” claims.

---

## 6. Security audit results

**Evidence:** [security-audit-2026-12-25.json](research/evidence/security-audit-2026-12-25.json) · tool: gitleaks **8.30.1** with default + custom `keenable-api-key` and `ffwc-internal-header-value` rules, reports redacted (`--redact`).

### 6.1 Scope and checks

- Full local repo: 29 tracked files before Audit 02 docs commit; 4 commits in history before Audit 02 (`cb557e9`, `004bc65`, `7dedc32`, `ab6f09b`) + Audit 02 tooling commit `90432dd`; one branch `main`, one remote `origin`, no tags, no stashes.
- Untracked/modified and ignored files inspected (`git status --short --ignored`); no env/config/secret files tracked in any commit; no `.env*`, `opencode.json*`, `.opencode/` or crypto key files.
- Largest history object ~44 KB; no large raw archives committed.
- `git log --all -p` custom regex for Keenable-shaped keys: 0 matches; gitleaks custom rules: 0 matches.
- Global `~/.config/opencode/opencode.json` MCP entry for Keenable uses `{file:~/.config/opencode/secrets/keenable-api-key}`; plaintext key is not in global config and the secret file is outside repo. No literal Keenable key or FFWC header value in repo/history.
- No local Windows paths (`C:\Users\...`, drive temp paths) or author email misuse found in tracked docs/scripts; Git commit author identity (`Ali Ahasan <mdmasum399222@gmail.com>`) is normal Git metadata visible on commits.
- No `eval`, `child_process`, or private-header usage in scripts.

### 6.2 Finding SEC-01 — temporary presigned URL in probe evidence (resolved/expired)

| Field | Detail |
|---|---|
| Rule | `aws-access-token` (gitleaks default) |
| File / line in old commits | `docs/research/evidence/api-probe-latest.json` line 288, commits `004bc65` and `ab6f09b` |
| What it was | HDX XLSX download redirected to a **presigned S3 URL**; probe stored `finalUrl` including temporary `AWSAccessKeyId`, `Signature`, `x-amz-security-token` query parameters. Not a durable AWS secret. |
| Secret value in report? | **No — never reproduced.** Gitleaks reports were redacted. |
| Lifetime | **Corrected in Final Closeout:** the two committed URLs have different expiries — `004bc65` (epoch 1798177548) expired **2026-12-25T05:45:48Z**; `ab6f09b` (epoch 1798181030) expired **2026-12-25T06:43:50Z**. Both return HTTP 403 `AccessDenied` now. The uncommitted 12:40 working-tree URL (epoch 1798183235) expired 07:20:35Z and was never committed. |
| Remediation | `stripUrlQuery()` added to `probe-sources.mjs`; evidence regenerated (current `finalUrl` has origin+path only); `.gitleaksignore` documents the two historical fingerprints + expiry; `.gitignore` expanded for env/secrets/caches/host/tool configs; no force-push or history rewrite. |
| Verification | `gitleaks dir` on current tree: **clean (0)**; `gitleaks git --log-opts=--all` with `.gitleaksignore`: **clean (0)**; custom Keenable regex across history: 0. |
| Residual risk | Low — expired ephemeral signature remains in private history; no active credential. If the repo becomes public, value is expired/useless. Re-run gitleaks before public release. |

**Keenable key:** remains in `~/.config/opencode/secrets/keenable-api-key` only; never committed, never printed in reports. `.gitignore` now ignores `.opencode/`, `opencode.json(c)`, `.env*` (except `.env.example`), `*.pem/*.key/*.p12/*.pfx`, `.vercel/`, `.wrangler/`, `.cache/`.

---

## 7. Dependency compatibility results

**Full details:** [dependency-compatibility.md](architecture/dependency-compatibility.md) · checked 25 Dec 2026 via npm registry metadata + official docs (Context7: React Router, Tailwind CSS, vite-plugin-pwa; TypeScript 6 release notes via Keenable). **No packages were installed.**

| Package | Checked version | Key finding |
|---|---|---|
| React / ReactDOM | 19.3.1 | Meets React Router peer >=19.2.7; react-leaflet 5, Recharts 3, TanStack Query 5, lucide-react 1.96 accept React 19 |
| TypeScript | **6.0.3** (latest 7.1.2) | `typescript-eslint@8.77.0` peer `<6.1.0` → use 6.0.3. TS 6 config: `moduleResolution: bundler`, no `baseUrl`, explicit `types` (`vite/client`, `vite-plugin-pwa/client`; server `node`), `strict`/`noUncheckedSideEffectImports` defaults; no deprecated options |
| Vite / `@vitejs/plugin-react` | 8.4.6 / 6.4.0 | Node `^20.19 \|\| >=22.12`; plugin peer `vite ^8`; Oxc/Babel peers optional — do not install |
| Tailwind CSS / `@tailwindcss/vite` | 4.3.5 / 4.3.5 | Peer `vite ^5.2–^8`; CSS-first `@import "tailwindcss"`, `@theme`, Vite plugin; no tailwind.config.js/PostCSS/autoprefixer |
| React Router | 8.5.5 | Node **>=22.22.0**; React >=19.2.7; **`react-router-dom` removed** — import `RouterProvider` from `react-router/dom`, all else from `react-router`; do not install `react-router-dom` (latest there is old v7 7.18.8) |
| TanStack Query / Zod | 5.108.9 / 4.6.7 | Compatible peers; no extra config |
| Leaflet / react-leaflet / `@types/leaflet` | 1.9.4 / 5.0.0 / 1.9.23 | Compatible; import Leaflet CSS; types needed |
| Recharts / `react-is` | 3.11.3 / 19.3.1 | Recharts requires `react-is` peer → install explicitly 19.3.1 |
| vite-plugin-pwa + Workbox | 2.0.0 + 7.4.1 | Required peers `workbox-build@7.4.1`, `workbox-window@7.4.1`; custom SW imports `workbox-core/precaching/routing/strategies@7.4.1`; `registerType: prompt`, injectManifest, `virtual:pwa-register`; verify module SW browser support or output IIFE |
| Vitest / coverage / Playwright / axe | 5.1.2 / 5.1.2 / 1.66.1 / 4.14.1 | Vitest Node `^22.12 \|\| ^24 \|\| >=26`, Vite peer `^6.4–^8`; jsdom optional (skip); coverage package must match 5.1.2; axe needs `playwright-core >=1.0.0` provided by Playwright |
| ESLint stack | 10.17.0 / @eslint/js 10.0.1 / typescript-eslint 8.77.0 / hooks 7.1.1 / refresh 0.5.8 / Prettier 3.10.3 / globals 17.15.1 | Flat config; peer ranges align with TS 6.0.3 & ESLint 10 |
| Node engine | local 26.5.0; host **Node 24 LTS** | React Router needs >=22.22.0; Vitest excludes 22.0–22.11; set `engines.node >=22.22.0`, Node 24.19.5 types (`@types/node@24.19.5`), local 26 works |
| `@vercel/node` | 44.0.0 | Peer `@vercel/build-utils=15.17.0`; **omit** and type handler with `@types/node` |
| Geography dev tools | `@turf/simplify` 7.5.1, `@turf/point-on-feature` 7.5.1, `adm-zip` 0.6.1 | Build-time only |

**Still unverified until build week Day 1:** actual `npm install` peer resolution under npm 11, `tsc --noEmit` with TS 6 config, Vite 8 + Tailwind 4 + PWA production build, service-worker registration across browsers, Playwright browser binaries, Vercel Node 24 function build. No forced peer overrides allowed.

---

## 8. Remaining technical risks

New/updated risks are recorded as **R-21…R-27** in [technical-risks.md](research/technical-risks.md). Highest remaining:

1. **Active-alert live behaviour untested** — BMD CAP had only expired items on 25 Dec; the state machine is fully specified/test-planned but must be proven with real or faithfully recorded fixtures in build week.
2. **CAP stale/offline semantics** — risk of showing cached active warnings as confirmed or drawing polygons from stale data; tests S-02→S-04, S-09, S-12, E2E-29 must gate release.
3. **FFWC access dependency** — no authorised river feed; UI/demo/submission must never imply live river integration. Email remains unsent pending owner approval.
4. **Geography build script still to be implemented** — audit proves the data and rules; Day 1's `prepare-geography` must implement the crosswalk, point-on-surface fallback and post-checks without mixing geoBoundaries.
5. **Dependency install/build work** — six adjustments above must be applied on Day 1; npm peer output and TS 6 config must be verified cleanly.
6. **Secret hygiene in build week** — never repeat SEC-01 pattern (presigned query URLs, tokens in logs/evidence); gitleaks must run before pushes. Keenable key stays outside repo.
7. **Deployment authorisation** — hosting login still pending; serverless `/api/bmd-cap` requires a host with functions.
8. **Scoring/claims drift** — README/demo/submission must stay aligned with actual functionality; do not reintroduce “live river data”, “FFWC integration”, “English-only CAP”, or a nationwide all-clear.
9. **GloFAS temptation** — if revisited post-MVP, require validated river cells + thresholds; do not convert discharge to water-level claims.
10. **Time** — all product code, tests, deployment, demo and submission remain for 1–7 January 2027.

---

## 9. Changed files

**Commit `90432dd` (tooling, evidence, guards):**

- `M .gitignore`
- `A .gitleaksignore`
- `M scripts/probe-sources.mjs` (strip URL queries; bilingual CAP info/msgType/references evidence)
- `A scripts/probe-flood.mjs`
- `A scripts/audit-geography.py`
- `M docs/research/evidence/api-probe-latest.json`
- `A docs/research/evidence/flood-api-probe-latest.json`
- `A docs/research/evidence/geography-audit-latest.json`

**Audit 02 documentation commit (this commit):**

- `A docs/PRE-BUILD-AUDIT-02.md`
- `A docs/architecture/dependency-compatibility.md`
- `A docs/research/ffwc-access-request-email.md`
- `A docs/research/evidence/security-audit-2026-12-25.json`
- `A scripts/check-consistency.mjs`
- `M README.md`
- `M docs/README.md`
- `M docs/FINAL-AGENT-REPORT.md`
- `M docs/research/data-source-audit.md`
- `M docs/research/api-test-results.md`
- `M docs/research/technical-risks.md`
- `M docs/architecture/system-architecture.md`
- `M docs/architecture/data-flow.md`
- `M docs/architecture/api-contracts.md`
- `M docs/architecture/design-system.md`
- `M docs/architecture/implementation-plan.md`
- `M docs/delivery/test-plan.md`
- `M docs/delivery/execution-checklist.md`
- `M docs/delivery/demo-script.md`
- `M docs/delivery/shot-list.md`
- `M docs/delivery/submission-checklist.md`

No product code, package.json, app frontend, serverless function or deployment configuration was created.

---

## 10. Git commits

| Commit | Message | Notes |
|---|---|---|
| `cb557e9` | `chore: init repo` | Initial README / repo |
| `004bc65` | `add problem research and live API audit` | Initial research + probe evidence (contains historical SEC-01 line, expired) |
| `7dedc32` | `draft architecture, data contracts and design system` | Architecture batch |
| `ab6f09b` | `add delivery plans and pre-build report` | Delivery docs + first final report (contains historical SEC-01 line, expired) |
| `90432dd` | `add flood and geography probes, harden ignore rules` | Audit 02 tooling/evidence/guards; pushed `main -> origin/main` |
| Final Audit 02 docs commit | `update docs after pre-build audit 02` | All Audit 02 doc/README/FINAL report changes, consistency script and this report; pushed to `origin/main`. Hash is the latest commit in `git log -1` and in the final chat response. |

No force-push, history rewrite, destructive Git action, or public visibility change was performed. Repository remains **private**.

---

## 11. Tests and evidence

All commands run 25 Dec 2026, Windows, Node v26.5.0, Python 3.12.10, gitleaks 8.30.1. Full-doc counts/consistency/gitleaks numbers are refreshed after this report is added; final values are in the final chat summary and commit record.

| Check | Command | Result | Evidence |
|---|---|---|---|
| Main live source probe | `node scripts/probe-sources.mjs` | **Pass core**: 27 probes, 25 passed, 2 expected/non-core failures, 0 core failures; CAP 4 Alert + 1 Update, bilingual, 0 active among 5 expired | `docs/research/evidence/api-probe-latest.json` (latest run recorded there) |
| GloFAS probe | `node scripts/probe-flood.mjs` | Completed; all forecast/detail HTTP 200 except deliberate pre-1984 400; 6/8 capital cells <1% local max; rejected | `docs/research/evidence/flood-api-probe-latest.json` |
| Geography audit | `python scripts/audit-geography.py --xlsx ... --zip ...` | Passed; 8/64/507; capitals 1/7/56/443 rows = 5 duplicates in admin-3 (438 unique); missing 1/8/69; 443/443 matched points inside geometry; bbox-centre failures 2/16, vertex-mean 1/12 | `docs/research/evidence/geography-audit-latest.json` |
| Script syntax | `node --check scripts/probe-sources.mjs`, `node --check scripts/probe-flood.mjs`, `node --check scripts/check-consistency.mjs`, `python -m py_compile scripts/audit-geography.py` | Pass (generated `__pycache__` removed; not committed) | command exit codes |
| Docs validation | `node scripts/check-docs.mjs` | **Pass**: 23 Markdown files, 140 local links, 102 external link occurrences, code fences, placeholder/secret patterns and evidence JSON checked | command output |
| Consistency validation | `node scripts/check-consistency.mjs` | **Pass**: 70/70 checks (evidence facts, Geo/Flood/CAP counts, scoring arithmetic, banned claims) | command output |
| Secret scan — current tree | `gitleaks dir . --config .gitleaks.toml --redact` | **0 findings** | redacted report; security evidence JSON |
| Secret scan — full history | `gitleaks git . --config .gitleaks.toml --log-opts='--all' --redact` | **0 findings** after documented `.gitleaksignore` triage of expired SEC-01 | redacted report; security evidence JSON |
| External link spot-check | curl across unique README/docs URLs | 35 unique URLs: **34 returned 200/202**, IQAir returned 429 (link-check rate limit) | curl result log (local, not committed) |
| FFWC live/API checks | included in probes + targeted commands | root/format `{}`; app/register/docs/register paths 403; legacy contact 200; indexed API landing retrieved via Keenable | probe evidence + FFWC section |
| Dependency review | `npm view` metadata + Context7 + Keenable | Findings recorded; no packages installed | `docs/architecture/dependency-compatibility.md` |
| App build/lint/typecheck/unit/E2E/axe/Lighthouse | not run | **Not run — no application exists before 1 Jan 2027** | — |

---

## 12. Remaining owner actions

1. **Confirm hosting login (Vercel preferred, or Cloudflare)** before/at Day 1 so `/api/bmd-cap` can run and a public URL can be verified. No live URL exists yet.
2. **Decide when to make repository public** (currently private; needed for judges).
3. **Optional — review and send FFWC access-request email** from your own email to `api.support@bwdb.gov.bd` (cc `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`). Draft: `docs/research/ffwc-access-request-email.md`. Do not send identity documents unless requested; never share private credentials.
4. **On 7 January:** genuine Telegram poll participation, genuine community sharing/voting, upload demo video, submit official entry with verified repo + live + demo links before 11:59 PM Asia/Dhaka (internal target 6:00 PM).
5. **Before making repo public:** re-run gitleaks current tree + full history and confirm `.gitleaksignore`/evidence remain clean; note commit author email is visible by Git design.
6. **Do not start product features before 1 January 2027.** At build start, re-run `probe-sources`, `probe-flood`, `audit-geography`, `check-docs`, `check-consistency`, gitleaks, and `npm view` version checks.

---

## Concise next-action list

1. **Now → 31 Dec:** owner confirms Vercel/Cloudflare login; optionally approves/sends FFWC email; keep repo private; no product code.
2. **1 Jan (Day 1):** re-run probes/audits; scaffold app with corrected dependency set (TS 6.0.3, React Router 8 imports, react-is, Workbox peers, Node 24, no `@vercel/node`); build COD-AB-only geography with `adm*_srcid` crosswalk + point-on-surface; deploy preview.
3. **2–5 Jan:** build data layer + CAP bilingual/state machine + dashboard/map/alerts/detail pages + PWA; obey scoped latest-five CAP copy, stale = unverified/no polygons, no GloFAS, no fake river data.
4. **6 Jan:** full tests + axe + Lighthouse + gitleaks + screenshots; verify public URL; write real final report.
5. **7 Jan:** freeze code early; record real ≤60 s demo (no fake alerts/URLs); upload; submit by 6 PM target; confirm before 11:59 PM.
