# Final Build Readiness Review

**Reviewed:** 25 December 2026 (Asia/Dhaka) — pre-build final closeout  
**Build window:** 1–7 January 2027; submission deadline 7 January 2027, 11:59 PM Asia/Dhaka; internal code freeze 6:00 PM.  
**Verdict:** **CONDITIONALLY READY.** Research, architecture, data rules, test specifications and tooling are ready. The remaining day-1 blockers are ordinary build-start actions: confirm host access, run `npm install` with the corrected dependency set, verify TS 6/Vite 8/PWA builds, and implement/test the app. No product code exists before 1 January 2027 by rule.

## 1. Seven-day plan confirmation

| Day | Date | Deliverables (must be demonstrable) | Priority | Exit gate |
|---|---|---|---|---|
| 0 | 25 Dec (done) | Research, API audits, architecture, design, delivery plans, Audit 02, Final Closeout, probes/evidence, gitleaks, reconciled geography, final CAP state-machine spec, build readiness | — | All checks pass; repo private; no product code |
| 1 | 1 Jan | Working Vite 8 + React 19 + TS 6.0.3 shell with 9 routes + 404; Tailwind 4 tokens/fonts; ESLint/Prettier/Vitest/Playwright configured; COD-AB-only geography (`prepare-geography`, `check:geography`) with exact reconciliation; app shell (desktop sidebar, top bar, mobile nav, skip link); first preview deploy attempt | P0: shell/build/geography; P1: responsive shell; P2: polish | lint, format, typecheck, tests, build, `check:geography` pass; routes render; no horizontal overflow at 360/1366; deploy URL or recorded blocker |
| 2 | 2 Jan | `fetchJson`/errors/timeouts; Open-Meteo weather + air adapters, AQI bands/signal; USGS adapter; CAP proxy core (bilingual info, references, limits, partial, empty feed), `/api/bmd-cap` dev middleware + function; `capState.ts` state machine + tests CAP-SM-01…27; Query hooks/freshness/snapshots; provider registry/descriptors | P0: CAP state machine/proxy, adapters, validators; P1: snapshots; P2: extra warnings | Unit/contract tests green; live weather/air/quakes/CAP through app; no CORS/schema errors; build passes |
| 3 | 3 Jan | Location picker (search Bangla/English/aliases, divisions, districts, admin-3 disclosure, favourites, geolocation note, URL sync); live Overview (SituationStrip, WeatherHero, AirQualityCard, AlertsCard, Map preview, Timeline preview, EarthquakeCard, FloodSourceCard, SourceStatusList); Map page (COD-AB districts, selected highlight, regional quakes, `active_confirmed` CAP polygons only if live, legend/toggles/reset, accessible list); Weather detail (48h chart+table, 5-day) | P0: location picker/URL, live Overview, map district/quakes, provenance; P1: CAP polygon layer, weather charts; P2: map animations | Location switch + map click flows pass; responsive screenshots 360/390/1366 reviewed; axe serious/critical = 0 on `/` and `/map` |
| 4 | 4 Jan | Alert Center (scoped counts, chips/range URL sync, grouped timeline, confirmed/unverified/upcoming/expired states, bilingual CAP expandable English, legend, states); Air Quality detail (AQI hero/scale, pollutants, 72h chart+table, model note); Preferences provider (theme, default/last location, favourites, hidden hazards, validation); Settings (appearance, favourites, hazard visibility, reset confirm, storage note) | P0: Alert Center state/copy, no-all-clear, official filter; P1: AQ detail, settings; P2: animations | CAP-SM + timeline tests pass; filters/counts/URL/favourites/default persistence E2E; axe 0 serious/critical; dark theme check |
| 5 | 5 Jan | Earthquakes page (regional/global, filters, distance, caveat); Flood & River final (FFWC honesty, links, related CAP bulletins, helplines; no GloFAS chart); Data Sources final (statuses, licence, limitations); 404/error boundary/skeletons/reduced motion; install prompt/update toast; PWA manifest/icons/SW (shell/static only, CAP NetworkOnly); offline snapshots/stale labels; responsive polish 360→1920; optional print snapshot | P0: 9 routes complete, PWA never caches CAP, offline honesty, no dead controls; P1: install flow, print; P2: visual polish | Offline E2E passes; all routes final; build + first Lighthouse smoke; 5-width visual check |
| 6 | 6 Jan | Full QA: lint/format/typecheck/unit+coverage/E2E; live probes; docs/consistency/gitleaks; axe; Lighthouse mobile+desktop; security review; screenshots 360/390/768/1366/1920; README + test report + FINAL report; release-candidate deploy + production smoke | P0: any P0/P1 bug, CSP/secret issues, broken core flows; P1: a11y/perf budget regressions; P2: visual polish | Zero open P0/P1; live probe core failures 0; public URL verified or exact blocker documented; RC tag |
| 7 | 7 Jan | Code freeze (P0 fixes only) before 12:00 PM; record/edit real ≤60 s demo from script + shot list; upload video; final live probe/smoke; submission checklist + final report; submit by 6:00 PM target; confirm before 11:59 PM | P0: submission links verified, real footage only; P1: captions/audio; P2: optional bumper | Repo/live/demo links verified logged-out; submission confirmed |

**Day-by-day change from earlier plan:** Day 2 adds explicit reference-safety/duplicate handling in `capState.ts`; Day 1 geography now uses the exact reconciliation evidence; Day 5 PWA uses the required Workbox peer/module set; GloFAS is explicitly absent on all days.

## 2. Priority definitions (P0/P1/P2/P3)

| Priority | Definition | Examples | Handling |
|---|---|---|---|
| **P0 — Critical / safety / integrity** | Data lie, security leak, competition-rule breach, or core safety failure | Building product before 1 Jan 2027; secret committed; fake readings; expired/cancelled/partial/non-public/ambiguous/stale/out-of-feed-reference-incomplete alert shown as confirmed active; polygons from unverified/expired alerts; nationwide all-clear claim; FFWC private header use; “live river data”/GloFAS-as-water-level claims; app crash/XSS; broken build or live URL on submission day | Fix immediately; blocks every commit/release; re-run affected + full checks |
| **P1 — High / core must-ship** | Required user flow, provider integration, accessibility or honesty state | 9 routes; location picker/search/URL/favourites; weather/air/USGS/CAP live with provenance; CAP proxy + bilingual/state machine; map district/quake/CAP confirmed layers; Alert Center filters/timeline; Flood/Data Sources/Settings content; offline snapshots marked stale; no horizontal overflow; axe serious/critical = 0; tests for core logic | Must pass before Day 6 release gate; fix before adding P2 |
| **P2 — Medium / should-ship polish** | Useful but non-critical improvement with workaround | Install prompt, print snapshot, extra chart toggles/legends, visual alignment, microcopy polish, map animation, extra warnings, minor layout edge at 360 px | Ship if schedule allows; otherwise record in known issues; never delay P0/P1 |
| **P3 — Low / backlog** | Cosmetic or future enhancement | Optional dark-theme map tiles, extra icon polish, additional export formats, non-verified hazards, post-MVP Optional GloFAS research | Log only; do not build in MVP |

**Cut order if behind:** drop P2 first (print, install prompt, map animation, extra charts), then reduce P1 polish while keeping all safety/state/copy/provenance requirements. **Never cut P0/P1 core** listed in the implementation plan. If Day 2 slips by a full day: simplify Earthquake page to a single regional feed + global list; remove PWA update toast but keep shell cache/offline banner; never remove CAP state machine, source footers, or honest FFWC handling.

## 3. Node 24 runtime readiness

| Item | Status / evidence |
|---|---|
| Node 24 LTS release | Latest v24 line checked from `https://nodejs.org/dist/index.json` on 25 Dec 2026: **v24.24.0** (codename Krypton, released 2026-12-07; npm 11.21.3). Node 26 is also LTS (“Lithium”); local machine has **v26.5.0** (npm 11.17.0). |
| Engine requirements checked | Vite 8: `^20.19.0 || >=22.12.0`; React Router 8.5.5: `>=22.22.0`; Vitest 5.1.2: `^22.12 || ^24 || >=26`; @axe-core/playwright: `>=22.12.0`; vite-plugin-pwa: `>=20.19`; ESLint 10: `^20.19 || ^22.13 || >=24`; jsdom (optional): `^22.22.2 || ^24.15 || >=26`. **Node 24.24.0 satisfies all of them.** |
| Project engine | Set `"engines": { "node": ">=22.22.0" }` in `package.json` (planned Day 1). Recommend pinning host runtime to **Node 24.x** (24.24.0 or newer 24 LTS patch); add `.nvmrc` with `24` on Day 1. Do **not** target Node 22.0–22.21 (React Router/Vitest fail) or Node 20 (React Router fails). |
| TypeScript types | Pin `@types/node@24.19.5` (Node 24 line) rather than latest 26.x, matching host runtime while local Node 26 still runs the code. |
| Vercel runtime | Select Node **24.x** in project settings/`engines` at deploy; verify function runs standard `(req, res)` Node handler. Actual Vercel Node 24 availability must be confirmed at Day 1–2 deploy. |
| Local vs host difference | Local verification uses Node 26.5.0; Node 24.24.0 is the target host line. On Day 1, run install/build/tests on Node 24 if available (nvm/fnm/volta or CI) or verify on Vercel preview and record the difference. `node:sqlite`/newer APIs are not used, so no Node-26-only features are planned. |
| Not yet verified | Actual Node 24 install/build/browser tests — build week Day 1; cannot install before 1 January by rule. |

## 4. Dependency version compatibility (summary)

Full matrix: [dependency-compatibility.md](../architecture/dependency-compatibility.md). Baseline (checked 25 Dec 2026; re-check `npm view` on Day 1 before install):

- **Runtime/deps:** React 19.3.1, ReactDOM 19.3.1, React Router 8.5.5 (`react-router` only; `RouterProvider` from `react-router/dom`), TanStack Query 5.108.9, Zod 4.6.7, Leaflet 1.9.4, react-leaflet 5.0.0, Recharts 3.11.3, **react-is 19.3.1 (required peer)**, lucide-react 1.96.0, fast-xml-parser 5.12.2, Fontsource fonts.
- **Dev/build:** Vite 8.4.6, `@vitejs/plugin-react` 6.4.0, **TypeScript 6.0.3** (not 7.1.2; typescript-eslint peer `<6.1.0`), Tailwind 4.3.5 + `@tailwindcss/vite` 4.3.5, vite-plugin-pwa 2.0.0 + **workbox-build/workbox-window/workbox-core/workbox-precaching/workbox-routing/workbox-strategies 7.4.1**, `@types/react` 19.3.4, `@types/react-dom` 19.3.0, `@types/leaflet` 1.9.23, `@types/node` 24.19.5; **no `@vercel/node`**.
- **Quality/test:** Vitest 5.1.2, `@vitest/coverage-v8` 5.1.2, `@playwright/test` 1.66.1, `@axe-core/playwright` 4.14.1, ESLint 10.17.0, `@eslint/js` 10.0.1, typescript-eslint 8.77.0, react-hooks 7.1.1, react-refresh 0.5.8, globals 17.15.1, Prettier 3.10.3; geography dev tools `@turf/simplify` 7.5.1, `@turf/point-on-feature` 7.5.1, `adm-zip` 0.6.1.
- **Config essentials:** TS 6 `moduleResolution: bundler`, no `baseUrl`, explicit `types` (`["vite/client","vite-plugin-pwa/client"]` app; `["node"]` server), strict; Tailwind v4 CSS-first `@import "tailwindcss"` + `@theme` + Vite plugin; PWA `injectManifest`, `registerType:'prompt'`, `virtual:pwa-register`; no `--force`/`--legacy-peer-deps`.
- **Not verified until Day 1:** actual npm 11 peer resolution, TS 6 compile, Vite/PWA build, Playwright browser install, Vercel function build. These are Day 1 P0 gates.

## 5. Deployment access requirements

| Requirement | Needed for | Owner action | If unavailable |
|---|---|---|---|
| Vercel account/login (recommended) or Cloudflare account | Host static build + `/api/bmd-cap` serverless function + public URL | Sign in / authorise CLI or import repo in dashboard | Local app + all direct providers still testable; live CAP proxy unavailable publicly; record pending, use Cloudflare fallback |
| Hosted project Node runtime = Node 24.x | React Router 8/Vite 8 build + function compatibility | Confirm setting on import | Use Node 24.24+ build environment locally/CI before deploy |
| GitHub repo access (currently private) | Push commits, deploy from repo, judges open repo | Make repo public when ready (Day 6–7) | Keep private until ready; submission blocked if public required |
| Build command / output | `npm run build` → `dist`; function in `api/` | Confirm on import | Configure manually |
| Environment variables | None required for core features | `.env.example` only | — |
| Demo video platform + submission form | Upload video, submit entry | Owner login/action on 7 Jan | Submission blocked; prepare local MP4 and ready links |
| Telegram poll / community voting | Genuine participation/outcome points | Owner action on/around deadline | Lose opportunity for those points; never simulate |
| Optional FFWC/BMD permission | Future river/upazila data | Review/send email (not sent) | MVP remains official link-out; no river data module |

**Shortest deploy path:** Vercel → import `Aliahasan399/Competition-Project-Bangladesh-Watcher` → Framework Vite, build `npm run build`, output `dist`, root `/`, Node 24.x → SPA rewrite non-API routes to `/index.html` → deploy → verify `/` and `/api/bmd-cap` (200 JSON) → verify all 9 routes in fresh incognito + logged-out mobile. If function route conflicts with SPA rewrite, put `/api/(.*)` before catch-all rewrite. Never claim a live URL until verified from a logged-out browser.

## 6. API probe commands (pre-build; re-run on Day 1 and Day 6)

```powershell
# Main provider probe (27 requests; writes docs/research/evidence/api-probe-latest.json)
node scripts/probe-sources.mjs

# GloFAS / Open-Meteo Flood API research probe (rejected; writes flood-api-probe-latest.json)
node scripts/probe-flood.mjs

# COD-AB geography audit + exact reconciliation (Shapely 2.2.0 / GEOS)
python scripts/audit-geography.py --xlsx <cached>\bgd_admin_boundaries.xlsx --zip <cached>\bgd_admin_boundaries.geojson.zip
python scripts/reconcile-geography.py --xlsx <cached>\bgd_admin_boundaries.xlsx --zip <cached>\bgd_admin_boundaries.geojson.zip
# Without cached paths, both Python scripts download the pinned HDX resources.

# Docs / links / fact consistency / security
node scripts/check-docs.mjs
node scripts/check-consistency.mjs
gitleaks dir . --config .gitleaks.toml --redact
gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact
```

Expected pre-build results: main probe 27 probes/25 pass/2 expected non-core failures/0 core; flood probe HTTP 200 for tests except deliberate pre-1984 400; geography 8/64/507 and 443 matched ADM3 rows (433 accepted + 5 duplicate fallback + 69 missing fallback = 507); docs/consistency/gitleaks pass. **External APIs may change** — a probe failure at Day 1 is triaged by severity, not ignored.

## 7. Testing commands (pre-build actual vs build-week planned)

**Runnable now (pre-build):** commands in section 6 plus syntax checks (`node --check scripts/*.mjs`, `python -m py_compile scripts/*.py`). No app tests exist yet.

**Planned once app is scaffolded on Day 1 (implement these exact npm scripts):**

```powershell
npm run lint
npm run format:check
npm run typecheck
npm run test                # Vitest unit/contract (incl. CAP-SM-01…27)
npm run test:coverage       # Vitest + @vitest/coverage-v8@5.1.2
npm run build               # vite build (+ tsc check where configured)
npm run test:e2e            # Playwright against production preview
npm run check:geography     # geography assertions
npm run check:docs
npm run check:consistency
npm run check:security      # gitleaks via .gitleaks.toml (or direct commands)
npm run verify:sources      # main probe
npm run verify:flood        # GloFAS research probe
```

**One-time setup on Day 1:** `npm install` (no force/legacy flags), `npx playwright install chromium` (optionally webkit/firefox), `npm run build`, `npm run preview`. Day 6 Lighthouse via installed CLI or Chrome DevTools MCP; axe via `@axe-core/playwright` inside E2E; screenshots in `docs/screenshots/`.

**Release gate:** zero open P0/P1; lint/format/typecheck/unit/build/E2E pass; live probe core failures 0; axe serious/critical 0; PWA offline test passes; public URL verified; CAP P0 tests + invariants pass; no secret in gitleaks; docs/consistency pass.

## 8. Emergency fallback plan (provider / platform unavailable)

| Failure | Detection | Runtime behaviour (already specified) | Build/demo response | Must not happen |
|---|---|---|---|---|
| Open-Meteo weather down/5xx/timeout | Query error/timeout 10 s | WeatherHero/details show unavailable or last-good snapshot marked stale + Open-Meteo/BMD links; other cards keep working | Re-run probe; if demo-day outage persists, show honest error state or re-record when restored | Blank dashboard; fabricated temperature |
| Open-Meteo air down/429 | Query error/429 | AQ card unavailable/stale snapshot + DoE link; other sources live; backoff/no auto-retry loop | Use cached last-good with stale timestamp or wait/retry later | Calling old AQI live or station data |
| USGS feed down/schema change | Query error/schema | Earthquake card unavailable; last feed kept with generatedAt; link to USGS; other sources live | Link-out only in demo if outage persists; record external failure | Treat empty error as “no earthquakes” |
| BMD CAP RSS/CAP XML down/invalid/empty | Proxy 502/partial/empty warning | Unavailable/error with snapshot → no confirmed active, no polygons; empty feed anomaly; latest-five caveat + BMD link | Demo shows honest CAP unavailable/empty state or re-record if temporary; verify `/api/bmd-cap` before recording | Showing stale polygon as live; “0 active/all clear”; fabricated alert |
| FFWC (always) | Not connected | Static source panel + official links; no readings | Explain gap honestly | Bypassing header/scraping/inventing river data |
| GloFAS (rejected) | Not called | Not displayed | Do not add during build week | Presenting modeled discharge as water level/FFWC |
| Vercel/host function issue | Deploy/health check | Local preview + direct weather/air/quakes still work; CAP unavailable without proxy | Redeploy rollback; Cloudflare Pages Functions fallback; if still blocked, submit live URL pending is a major gap — escalate to owner immediately | Claiming public URL/function works when 502 |
| Hosting auth not granted by Day 1 | Owner check | Build/test locally; mark deployment pending | Ask owner immediately; prepare deploy config/Cloudflare alternative; Day 6 final deploy push | Spending days blocked without notifying owner |
| Network outage during demo recording | Live probe fails | App shows stale/offline states honestly | Record per-shot clips; retry when network returns; use real clips only; never fake live UI | Mocking API responses in final demo |
| Time loss / major blocker | End-of-day gate fails | Cut P2 items first; protect P0/P1 vertical slice | Simplify non-safety features, keep core live + CAP state machine + sources + tests; document cuts | Shipping broken build or fake data to look complete |

**Data-rule non-negotiables under pressure:** no uncited/static fake values in production; no top-level catch that silently turns provider errors into empty/zero; no CAP all-clear copy; no confirmed status for uncertain records; no secret commits; every provider failure shows source/status/fallback link.

## 9. Go / No-Go checklist for 1 January 2027

- [ ] Date confirmed on/after 1 Jan 2027 and before 7 Jan 23:59 Asia/Dhaka.
- [ ] Repo `main` clean and synced; latest closeout commit pushed; repo private (until owner makes public).
- [ ] Run all probe/audit/security/docs commands in section 6; review any external changes.
- [ ] Hosting login confirmed (Vercel or Cloudflare) or blocker explicitly recorded/communicated.
- [ ] Node 24.24+ available for build/host; local Node 26.5.0 acceptable for dev with host check.
- [ ] `npm install` without force succeeds; resolved versions recorded in README.
- [ ] TS 6/Vite 8/Tailwind 4/PWA build succeeds; fix compatibility before writing many features.
- [ ] No product code exists before this point (confirmed by `git log`).
- [ ] Build CAP state machine + geography ingestion first (P0); no feature work starts before foundation checks pass.

**After Final Closeout:** stop expanding research scope. The next milestone is implementation on 1 January 2027.
