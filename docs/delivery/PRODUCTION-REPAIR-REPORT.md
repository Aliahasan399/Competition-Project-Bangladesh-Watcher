# Production Repair Report — BMD CAP Serverless Endpoint

**Project:** Bangladesh Watcher — BanglayAI BUILD EVENT #1 (2027), Problem 01  
**Incident date:** 30 December 2026 (Asia/Dhaka)  
**Investigation + repair window:** 30–31 December 2026 (Asia/Dhaka)  
**Production URL:** https://bangladesh-watcher.vercel.app  
**Vercel project / team:** `mlr-hatori/bangladesh-watcher`  
**Final verdict:** **FULLY REPAIRED AND VERIFIED**

---

## A. Incident summary

- **Original error:** `GET https://bangladesh-watcher.vercel.app/api/bmd-cap` returned **HTTP 500** with `Content-Type: text/plain`, `X-Vercel-Error: FUNCTION_INVOCATION_FAILED` and body “A server error has occurred / FUNCTION_INVOCATION_FAILED”. The frontend deployment itself was `● Ready` and aliased normally.
- **Affected deployment:** `https://bangladesh-watcher-aymga49fc-mlr-hatori.vercel.app` (`dpl_DtkoDqpUnQ6Rnu2ALi42E6wbPuSV`, production, created 30 Dec 2026 21:01:52 +06:00; function `api/bmd-cap` listed at 156.09 KB, built with TypeScript 6.0.3 on runtime `nodejs26.x`).
- **Scope of investigation:** git/Vercel state, deployment and function build logs, Vercel runtime logs, API handler and server module graph, TypeScript/ESM module resolution, Vercel CLI deployment, live production API/route/PWA/security verification, local rebuild/tests, and follow-up cleanup of two non-fatal build diagnostics and one CSP console error found during live verification.
- **Not an upstream BMD failure:** BMD's feed was reachable. The local proxy (same code) returned HTTP 200 with 5 alerts, and the production function failed at **module load**, before any upstream request could be made.

## B. Root cause

### Exact cause

Vercel compiles `api/bmd-cap.ts` and its imported `server/*.ts` files to **ESM JavaScript** and runs them on Node (`package.json` has `"type": "module"`; runtime shown as `nodejs26.x`). The emitted `/var/task/api/bmd-cap.js` kept the **extensionless relative import** `../server/bmdCapHttp`. Node's ESM loader requires explicit file extensions, so importing the function crashed immediately:

```text
Error [ERR_MODULE_NOT_FOUND]: Cannot find module '/var/task/server/bmdCapHttp'
imported from /var/task/api/bmd-cap.js
    at finalizeResolution (node:internal/modules/esm/resolve:247:11)
    at moduleResolve (node:internal/modules/esm/resolve:852:5)
```

- Source: Vercel runtime log record captured immediately after reproducing the 500 (timestamp `2026-12-30T15:39:18.649Z`, deployment `dpl_DtkoDqpUnQ6Rnu2ALi42E6wbPuSV`, request path `/api/bmd-cap`, region `bom1`, runtime `nodejs26.x`, level `error`).
- The same defect existed along the full runtime chain: `api/bmd-cap.ts` → `../server/bmdCapHttp`, `server/bmdCapHttp.ts` → `./bmdCapCore`, and `server/bmdCapCore.ts` → `../src/types/cap` (a **value** import for `BMD_CAP_LANDING_URL`, not type-only).
- Vercel's own build log for the failing deployment (30 Dec 2026 15:02 UTC) emitted the matching diagnostics, but they were non-fatal and the build still reported `● Ready`:

```text
Using TypeScript 6.0.3 (local user-provided)
api/bmd-cap.ts(2,34): error TS2835: Relative import paths need explicit file extensions ... Did you mean '../server/bmdCapHttp.js'?
server/bmdCapHttp.ts(2,72): error TS2835: ... Did you mean './bmdCapCore.js'?
server/bmdCapCore.ts(16,8): error TS2835: ... Did you mean '../src/types/cap.js'?
api/bmd-cap.ts(1,54): error TS2591: Cannot find name 'node:http' ...
server/bmdCapHttp.ts(1,54): error TS2591: Cannot find name 'node:http' ...
```

- Deployment inspection confirmed the function was present (`λ api/bmd-cap (156.09KB) [iad1]`), so this was not missing routing, missing function detection, a missing environment variable, or an upstream timeout.

### Why the local build did not detect it

- `npm run dev` and `npm run preview` load the handler through Vite's config bundler/loader, which resolves extensionless imports and `.js` → `.ts`.
- Vitest resolves extensionless imports; `npm run typecheck` used `moduleResolution: "bundler"`, which allows extensionless relative imports.
- `npm run build` typechecked the app/node configs and built the frontend, but **never executed the compiled serverless entry under Node ESM**, so runtime module resolution was never exercised.
- No test imported a transpiled `api/bmd-cap.js` graph before this repair.

### Secondary findings

1. **Vercel function-build `TS2591` diagnostics** for `import type { IncomingMessage, ServerResponse } from 'node:http'` in `api/bmd-cap.ts` and `server/bmdCapHttp.ts` (Vercel's function TypeScript pass could not resolve `node:http` types; non-fatal, but noisy).
2. **CSP font console error** discovered during live browser verification: Vite inlines Anek Bangla's small Latin-ext WOFF2 subset as a `data:` font URL, which the production CSP `font-src 'self'` blocked (`Loading the font 'data:font/woff2;base64,…' … Refused … "font-src 'self'"`). This produced one console error per page load (pre-existing, unrelated to the 500).

## C. Repair

### Changed files

| File | Change |
|---|---|
| `api/bmd-cap.ts` | Import `handleBmdCapHttp` from `'../server/bmdCapHttp.js'` (explicit Node-ESM extension). Replaced `node:http` type imports with structural `HttpRequestLike` / `HttpResponseLike` types exported by `server/bmdCapHttp.ts`. |
| `server/bmdCapHttp.ts` | Import `CapUpstreamError`, `fetchBmdCap`, `BmdCapFetchOptions` from `'./bmdCapCore.js'`. Added minimal structural `HttpRequestLike` / `HttpResponseLike` interfaces (real `IncomingMessage` / `ServerResponse` satisfy them at runtime) so the function build no longer needs `node:http` types. |
| `server/bmdCapCore.ts` | Import from `'../src/types/cap.js'` as **type-only** (`import type`) so nothing from `src/` is loaded at runtime; the landing URL fallback (`https://cap.bmd.gov.bd/bmd-cap-alerts/`) is now a server-local constant with a note to keep it in sync with `src/types/cap.ts`. CAP parsing, limits, allow-lists, error classes and response semantics are unchanged. |
| `server/serverlessEntry.test.ts` (new) | Regression test that transpiles the real module graph (`api/bmd-cap.ts`, `server/bmdCapHttp.ts`, `server/bmdCapCore.ts`) with TypeScript's `transpileModule` (preserving import specifiers, as Vercel does), emits it under `node_modules/.cache/bw-serverless-entry-*`, imports the compiled `api/bmd-cap.js` under Node ESM and invokes the exported default handler with fake HTTP objects and stubbed `fetch`. |
| `vercel.json` | CSP `font-src 'self'` → `font-src 'self' data:` (only change) so the Vite-inlined Latin-ext WOFF2 subset loads. No other header/rewrite changes. |
| `scripts/verify-production.mjs` (new) | Read-only production verification script (Playwright Chromium): routes, live data state, provider HTTP statuses, console/page errors, PWA manifest/icons/SW, cache contents, offline reload, headers; writes `docs/qa/screenshots-live/live-report.json` + screenshots. |

### Why this fix is reliable

- It addresses the exact runtime error (`ERR_MODULE_NOT_FOUND` at module load): every relative runtime specifier in the serverless import chain now carries `.js`, matching the emitted file names Node resolves (`api/bmd-cap.js` → `server/bmdCapHttp.js` → `server/bmdCapCore.js`).
- The serverless graph no longer imports anything outside `api/` and `server/` at runtime (`src/types/cap` is type-only and erased); the only external runtime dependency is the production dependency `fast-xml-parser`.
- The regression test runs the **compiled** entry under Node's real ESM loader, reproducing the production failure mode before the fix and exercising successful/error paths after it. It would have failed with `ERR_MODULE_NOT_FOUND` on the pre-fix code.
- `tsc --module nodenext --moduleResolution nodenext --strict` (without `--types node`) passes on `api/bmd-cap.ts`, confirming clean NodeNext resolution and no `node:http` type dependency.
- CAP safety logic was **not modified**: no change to `capState.ts`, CAP thresholds, reference rules, copy, or response contracts. The handler still returns 200 with parsed alerts on success, 502 with a safe `{ error: { code, message }, fetchedAt }` envelope on upstream failure/invalid XML, 405 with `Allow: GET` and `Cache-Control: no-store` for non-GET, and never converts an upstream failure into a success/alert payload.
- Local preview proxy verified after the fix: `GET http://127.0.0.1:4173/api/bmd-cap` → **200**, 133,284 bytes, 5 alerts, `Cache-Control: public, s-maxage=300, stale-while-revalidate=600`.

## D. Test results

All commands run locally on 30–31 Dec 2026 from `F:\BanglaAiCompetation(Bangladesh Watcher )` (Node v26.5.0, npm 11.17.0, Vercel CLI 69.11.1).

| Check | Command | Actual result |
|---|---|---|
| TypeScript typecheck | `npm run typecheck` | **Pass** — exit 0, 0 errors |
| NodeNext / Vercel-style typecheck | `npx tsc --ignoreConfig --noEmit --module nodenext --moduleResolution nodenext --target ES2023 --strict --skipLibCheck --verbatimModuleSyntax api/bmd-cap.ts` | **Pass** — exit 0 with no `@types/node` in scope (before fix: TS2835 on the extensionless import) |
| Lint | `npm run lint` | **Pass** — 0 errors, 0 warnings |
| Format check | `npm run format:check` | **Pass** — all matched files formatted |
| Unit / contract / CAP / serverless tests | `npx vitest run` | **163 / 163 passed**, 15 test files (was 157 / 14; +6 new compiled-entry tests) |
| Coverage (v8) | `npx vitest run --coverage` | Statements **88.86%** (902/1015), branches **84.13%** (732/870), functions **86.98%** (147/169), lines **93.09%** (782/840) |
| Server tests only | `npx vitest run server` | **19 / 19 passed** (13 existing `bmdCapCore.test.ts` + 6 new `serverlessEntry.test.ts`) |
| Production build | `npm run build` | **Pass** — typecheck + Vite client build + SW injectManifest; `dist/service-worker.js` generated; **48 precache entries (2,621.56 KiB)** |
| Local preview proxy smoke | `npm run preview` + `GET /api/bmd-cap` | **200**, JSON, 133,284 bytes, 5 alerts, 0 warnings, cache header as designed |
| Local PWA E2E (preview) | `npx playwright test tests/e2e/pwa.spec.ts` | **1 / 1 passed** (52.7 s) — manifest, icons, SW control, no `/api/` in caches, offline reload; passed after the `.js` import fix and before the type-only `node:http` cleanup |
| Secret scan | `gitleaks` | No secrets introduced; `.env.local` and `.vercel/` remain ignored and untracked; no credential values read or printed |

### New regression coverage (`server/serverlessEntry.test.ts`, 6 tests)

1. Compiled entry **loads under Node ESM** and returns 200 + contract JSON for an empty valid RSS feed (`feedItemCount: 0`, `alerts: []`, warning `empty_cap_feed`, `Cache-Control` with `s-maxage=300`, JSON content type, `nosniff`).
2. Compiled entry fetches a CAP **detail XML** through `fast-xml-parser`, keeps both `en-us` and `bn-bd` info blocks, chooses `bn-bd` primary, detail complete, and converts polygon coordinates to `[lon, lat]` (`[89, 23]`).
3. **Malformed RSS XML** → 502 `cap_upstream_invalid` envelope, `Cache-Control: no-store`.
4. **Upstream HTTP 503** → 502 `cap_upstream_unavailable` envelope.
5. **Upstream timeout/network rejection** → 502 `cap_upstream_unavailable` envelope; body has no `alerts` key, no stack traces, no `/var/task` or `Cannot find module` diagnostics.
6. **Non-GET (POST)** → 405, `Allow: GET`, `no-store`, `method_not_allowed`, upstream fetch not called.

Existing CAP state-machine tests (31 tests incl. CAP-SM-01…27, real 27 Dec feed fixture, 250-iteration randomized invariants) and proxy parser tests (13) remain unchanged and passing.

**Not run / not available locally:** `vercel build` on this Windows host fails with `EPERM: operation not permitted, symlink …` inside Vercel CLI's builder cache (`%LOCALAPPDATA%\com.vercel.cli\Cache\builders-vlt`), an environment limitation unrelated to the code; the compiled-handler regression test and the real Vercel deployments were used instead. Full Playwright app+axe suite was not re-run after the final CSP change (live browser verification covers the production build; no UI code changed).

## E. Git delivery

| Commit | Message | Pushed to `origin/main` |
|---|---|---|
| `df7cff4` | `fix: repair BMD CAP serverless production endpoint` — `.js` import specifiers across the runtime graph, type-only `src/types/cap.js` import, serverless compiled-entry regression test | Yes |
| `26f7594` | `fix: make CAP serverless function build free of node:http type diagnostics` — structural HTTP types, no `node:http` type imports | Yes |
| `da71f8d` | `fix: allow the inlined font subset in production CSP; add live verification script` — CSP `font-src 'self' data:` + `scripts/verify-production.mjs` | Yes |
| docs commit after `da71f8d` | `docs: add production repair report, live verification evidence and deployment status` — this report, README/docs updates, `docs/qa/screenshots-live/`, formatted verification script, updated live probe evidence (if refreshed) | Yes (see `git log -1`) |

- Pre-existing commit before the incident: `0c916d2 chore: ignore local Vercel and environment files`.
- No force-push, no history rewrite, no reset; no unrelated user work was present or discarded.
- `.env.local`, `.vercel/` (including pulled `.env.production.local`) were never staged or printed; `.gitignore` protections remain unchanged.
- Secret scan: `gitleaks git . --all` (committed history) is clean. A raw working-directory `gitleaks dir` scan (not git-aware) matches only the untracked, git-ignored local `.env.local` and `.vercel/.env.production.local` files; their values were never read, printed or staged (tracked env/vercel files: 0).
- Working tree clean at the end of the docs commit (`git status -sb` → `## main...origin/main`).

## F. Production deployment

Deployments were made with the existing linked project (no new project created or reconnected) using Vercel CLI 69.11.1 and the existing authenticated session.

| Order | Commit | Deployment URL | Deployment ID | Result |
|---|---|---|---|---|
| Original (failed) | `0c916d2` | `bangladesh-watcher-aymga49fc-mlr-hatori.vercel.app` | `dpl_DtkoDqpUnQ6Rnu2ALi42E6wbPuSV` | `● Ready` but `/api/bmd-cap` 500 `FUNCTION_INVOCATION_FAILED` |
| Fix 1 | `df7cff4` | `bangladesh-watcher-8c1br80u0-mlr-hatori.vercel.app` | (superseded) | Ready; API **200**; build log still had 2 non-fatal `TS2591` diagnostics |
| Fix 2 | `26f7594` | `bangladesh-watcher-m8mk8b44w-mlr-hatori.vercel.app` | `dpl_AuSXT7kiF2WXVsYssHZqqT1wQjEU` | Ready; API 200; **0 `error TS`** lines in build log; `api/bmd-cap` 154.22 KB `[iad1]` |
| **Final / current production** | `da71f8d` | `https://bangladesh-watcher-88infgcxu-mlr-hatori.vercel.app` | `dpl_8AhSiWB6qwi5sbeXN2rvLnAcPHfX` | **`● Ready`**, aliased to `https://bangladesh-watcher.vercel.app`; build log **0 `error TS`**; 48 precache entries (2,626.07 KiB); function `λ api/bmd-cap (154.22KB) [iad1]` |

- **Production alias:** `https://bangladesh-watcher.vercel.app` → `bangladesh-watcher-88infgcxu-mlr-hatori.vercel.app` (`dpl_8AhSiWB6qwi5sbeXN2rvLnAcPHfX`).
- Build log details (final): `Using TypeScript 6.0.3 (local user-provided)`, `Build Completed in /vercel/output [22s]`, `Deployment completed`, **status `● Ready`**, zero TypeScript diagnostics.
- Node runtime used by the function: `nodejs26.x` (from the earlier invocation log); `package.json` engine `>=22.22.0` (Vercel emits a non-blocking advisory that the range auto-upgrades across majors).
- The build log still emits the pre-existing Vite warning about extensionless imports in `vite.config.ts` (`./server/bmdCapHttp` for the Vite config loader); this is a future `configLoader: 'native'` advisory only and does not affect the Vercel function (which was rebuilt and verified clean). No environment variables or secrets were added.

## G. Live verification

All checks below were executed against the final deployment (31 Dec 2026, ~04:18–04:40 UTC / 10:18–10:40 Asia/Dhaka). Evidence: `docs/qa/screenshots-live/live-report.json`, `docs/qa/screenshots-live/*.png`, and command outputs in the session.

### 1. Main website

- `GET https://bangladesh-watcher.vercel.app/` → **HTTP 200**, `Content-Type: text/html; charset=utf-8`, 1,172 bytes, `Cache-Control: public, max-age=0, must-revalidate`.
- Title in HTML/JS: **“বাংলাদেশ ওয়াচার — এক প্ল্যাটফর্মে সব জরুরি হালনাগাদ”**; SPA rendered `h1` “আজকের সারসংক্ষেপ”.
- Main JS/CSS assets load (page rendered with live data, fonts and styling in Playwright screenshot `live-overview.png`).
- Browser console on final deployment: **0 console errors, 0 page errors, 0 failed requests** across 10 routes + PWA reload + offline reload (the earlier CSP font error is gone after `font-src 'self' data:`).
- No blank screen; homepage screenshot shows live Dhaka weather (21.7 °C, পরিষ্কার আকাশ), modeled air quality (US AQI 188, অস্বাস্থ্যকর, PM2.5 88 µg/m³), BMD CAP scoped latest-five notice, map preview, timeline and source footers.

### 2. API endpoint

- `curl.exe -i https://bangladesh-watcher.vercel.app/api/bmd-cap` → **HTTP 200 OK**, no `FUNCTION_INVOCATION_FAILED`.
- Headers observed: `Content-Type: application/json; charset=utf-8`, `Content-Length: 140752`, `Cache-Control: public` (Vercel normalises the handler's `public, s-maxage=300, stale-while-revalidate=600`), `X-Content-Type-Options: nosniff`, `X-Vercel-Cache: MISS` on first fetch and `HIT` with `Age` on a subsequent fetch (edge cache as designed); security headers present.
- Payload classification (parsed): top-level keys exactly `alerts, copyright, feedItemCount, feedTitle, fetchedAt, sourceUpdatedAt, warnings`; **no `error` key**; `feedItemCount: 5`; `alerts.length: 5`; `fetchedAt` current at fetch time (e.g. `2026-12-31T04:38:52.941Z` on the cached hit, `2026-12-31T04:18:46.115Z` on fresh call), `sourceUpdatedAt: 2026-12-10T08:00:00.000Z`, `warnings: []`.
- Alerts: **4 `alert` + 1 `update`**, all `status=actual`, `scope=public`, `detailStatus=complete`, primary info `bn-bd` with both `en-us` and `bn-bd` blocks, primary-info polygon counts **71 / 313 / 1 / 14 / 106**, all `expiresAt` in the past → **zero temporally active alerts** on this real feed at verification time. The endpoint therefore did not and cannot present fake active alerts; the app resolves them as expired bulletins/scoped latest-five state.
- `POST /api/bmd-cap` → **HTTP 405 Method Not Allowed**, `Allow: GET`, `Cache-Control: no-store`, JSON `{ "error": { "code": "method_not_allowed", … } }` (verified live; handler does not call upstream for non-GET).
- Upstream failure behaviour (502 with safe `cap_upstream_unavailable` / `cap_upstream_invalid` envelope, no-store, no alert payload, no leaks) is covered by the compiled-entry regression tests; no live upstream failure occurred during verification.
- Runtime log evidence from the repaired deployment: no `ERR_MODULE_NOT_FOUND` / invocation errors observed on fresh requests; function executes and returns parsed data.

### 3. Other live data providers (observed from production origin in Chromium)

| Provider | Request | Status |
|---|---|---|
| Open-Meteo Weather | `https://api.open-meteo.com/v1/forecast` | **200** — homepage/weather page rendered live values (21.7 °C, source footer with model time ৩১ ডিসে, ১০:৩০ ঢাকা) |
| Open-Meteo Air Quality (CAMS) | `https://air-quality-api.open-meteo.com/v1/air-quality` | **200** — homepage air card US AQI 188, 6 pollutants on `/air-quality` |
| USGS Earthquakes | `https://earthquake.usgs.gov/fdsnws/event/1/query` and `…/summary/2.5_week.geojson` | **200** — 1 regional event listed; homepage shows M4.8 Netrakona-area entry |
| BMD CAP proxy | `https://bangladesh-watcher.vercel.app/api/bmd-cap` | **200** — 5 parsed alerts |

No provider showed an application-side failure during verification.

### 4. Routes (HTTP + rendered H1)

| Path | HTTP | Rendered H1 | Overflow |
|---|---|---|---|
| `/` | 200 | আজকের সারসংক্ষেপ | no |
| `/map` | 200 | বাংলাদেশের মানচিত্র | no |
| `/alerts` | 200 | সতর্কতা ও হালনাগাদ | no |
| `/weather` | 200 | আবহাওয়া — ঢাকা | no |
| `/air-quality` | 200 | বায়ুর গুণমান — ঢাকা | no |
| `/earthquakes` | 200 | ভূমিকম্প | no |
| `/flood` | 200 | বন্যা ও নদী | no |
| `/sources` | 200 | তথ্যসূত্র ও স্বচ্ছতা | no |
| `/settings` | 200 | সেটিংস | no |
| `/definitely-missing-route` | 200 (SPA) | এই পাতাটি খুঁজে পাওয়া যায়নি (Bangla 404 page) | no |

Deep links with query parameters (`/map?loc=BGD.007.007`, `/alerts?type=official&range=7d`) also returned HTTP 200 with the app shell. Each route loaded directly and refreshed correctly through Vercel's SPA rewrite.

### 5. PWA

- `GET /manifest.webmanifest` → **200** `application/manifest+json`; `name: বাংলাদেশ ওয়াচার — Bangladesh Watcher`, `short_name: বাংলাদেশ ওয়াচার`, `start_url: /`, `display: standalone`, `lang: bn`, `theme_color: #0B5D52`; icons `/icons/icon-192.png`, `/icons/icon-512.png`, `/icons/icon-maskable-512.png` all **200** `image/png`.
- `GET /service-worker.js` → **200**, `application/javascript`, 20,248 bytes.
- In Chromium on the production origin: service worker reached `activated`; after a reload `navigator.serviceWorker.controller` was `true`.
- Cache Storage: Workbox precache `workbox-precache-v2-https://bangladesh-watcher.vercel.app/` contains 44 cached paths including `/index.html`; **zero paths start with `/api/`** (the proxy is registered as `NetworkOnly`).
- Offline reload (`context.setOffline(true)` + reload): app shell rendered (`h1` “আজকের সারসংক্ষেপ”), offline banner shown (“আপনি অফলাইনে আছেন …”), the CAP card showed the **unverified** notice (“ফিড এখন যাচাইকৃত নয় …”) and **never** a confirmed active count; no fake polygons/active alerts. Screenshot: `docs/qa/screenshots-live/live-offline-home.png`.

### 6. Security

- HTTPS enforced: `http://bangladesh-watcher.vercel.app/` → **308 Permanent Redirect** to `https://…`; HSTS `max-age=63072000; includeSubDomains; preload`.
- Headers present on `/`: `Content-Security-Policy` (`default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self' https://api.open-meteo.com https://air-quality-api.open-meteo.com https://earthquake.usgs.gov; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), payment=(), usb=(), geolocation=(self)`.
- Error envelopes contain no stack traces, file paths or upstream diagnostics; the 405 live response and the 502 test envelopes are generic JSON.
- No environment secret values were read, printed or committed; `.env.local` and `.vercel/` are ignored (`git check-ignore` confirms) and were never staged. The deployed client bundle contains no credentials (the app requires none for core features).
- CAP response caching: first `GET /api/bmd-cap` returned `X-Vercel-Cache: MISS`, a later request returned `HIT` with `Age` — consistent with the intended short edge cache (`s-maxage=300`, stale-while-revalidate=600); `POST` responses use `no-store`. No unintended permanent caching of dynamic CAP responses.

### 7. Live evidence files

- `docs/qa/screenshots-live/live-report.json` — machine-readable results (routes, H1s, data snapshots, provider statuses, PWA/cache/offline, security headers).
- `docs/qa/screenshots-live/live-overview.png`, `live-map.png`, `live-alerts.png`, `live-weather.png`, `live-air-quality.png`, `live-earthquakes.png`, `live-flood.png`, `live-sources.png`, `live-settings.png`, `live-not-found.png`, `live-offline-home.png`.

## H. Remaining limitations

- **No physical-device or real screen-reader testing** was performed during this repair; browser verification used Playwright Chromium on desktop 1366×900 and the earlier local E2E/axe suites were not re-run in full after the final CSP-only change.
- **Real upstream CAP feed currently has zero temporally active alerts** (latest five items are expired bulletins), so the live production site correctly shows the scoped latest-five state. Confirmed-active alert rendering and map polygons are covered by existing controlled-fixture E2E tests and CAP unit tests, not observed against a live upstream active alert.
- **Lighthouse score was not measured.** Bundle sizes, route rendering and zero console errors were verified.
- **Local `vercel build` could not run on this Windows host** due to an `EPERM` symlink error inside Vercel CLI's builder cache (`%LOCALAPPDATA%\com.vercel.cli\Cache\builders-vlt`). Vercel-compatible verification was achieved with the TypeScript NodeNext check, the compiled-entry Node ESM regression test, and four real Vercel deployments.
- **Non-blocking upstream/tooling advisories remain:** Vercel suggests pinning the Node engine (currently `>=22.22.0`, runtime `nodejs26.x`); Vite warns that `vite.config.ts`'s `./server/bmdCapHttp` import lacks an extension for a future native config loader (Vite config bundler resolves it today; the serverless function chain is fully `.js`-specified). Neither affects runtime behaviour, build completion, or the repaired endpoint.
- **No new secret, environment variable, billing change or external service** was needed.

## I. Final verdict

**FULLY REPAIRED AND VERIFIED.**

The production failure was a deterministic Node ESM module-resolution crash in the Vercel serverless function, not an upstream BMD outage. After the fix, the existing Vercel project was redeployed to production, the build log is clean, the production alias points at the final deployment, `/api/bmd-cap` returns HTTP 200 with the correctly classified live BMD CAP payload, all user routes load directly, PWA/offline behaviour is intact, security headers are present, and live browser verification shows zero console errors, zero page errors and zero failed requests. Remaining limitations are verification-scope notes (physical devices, screen reader, Lighthouse, live upstream confirmed-active CAP state) rather than unresolved defects.
