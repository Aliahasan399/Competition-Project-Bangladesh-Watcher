# Final Submission Checklist — Bangladesh Watcher

> **Status update (2 January 2027):** repository publication is complete (public) and production was re-verified after the `3226a07` redeploy. Wording below about repository publication pending is superseded — see [FINAL-RELEASE-READINESS.md](FINAL-RELEASE-READINESS.md).

**Competition:** BanglayAI BUILD EVENT #1 (2027) — Problem 01, Bangladesh Watcher  
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Checklist date:** 30 December 2026 (Asia/Dhaka) — supersedes the pre-build [submission-checklist.md](submission-checklist.md)  
**Current completion:** code, tests, local demo video and documentation are **done**; production is **live** at https://bangladesh-watcher.vercel.app (repaired and verified 31 Dec 2026 — see [PRODUCTION-REPAIR-REPORT.md](PRODUCTION-REPAIR-REPORT.md)). Repository publication, demo upload, competition form and participation/voting remain owner actions — current status is tracked in [COMPETITION-SUBMISSION-PACKAGE.md](COMPETITION-SUBMISSION-PACKAGE.md) and [FINAL-PUBLICATION-AUDIT.md](FINAL-PUBLICATION-AUDIT.md).

Legend: `[x]` verified with evidence · `[ ]` pending · `[!]` blocked externally

---

## 1. Product readiness

- [x] All 9 routes + 404 implemented and directly loadable/refreshable: `/`, `/map`, `/alerts`, `/weather`, `/flood`, `/air-quality`, `/earthquakes`, `/sources`, `/settings`, `*`.
- [x] Bangla-first interface; English original CAP text rendered in `lang="en"`; Bangla dates/times (`Asia/Dhaka`).
- [x] Live sources only: Open-Meteo weather, Open-Meteo/CAMS air, USGS weekly + regional, BMD CAP via same-origin proxy `/api/bmd-cap`.
- [x] No fake readings, no fake alerts, no placeholder gauges; missing values show “তথ্য নেই”; source footer (provider, data kind, source time, fetch time, freshness, original link) on every data card.
- [x] FFWC link-out only; no GloFAS; no private header/scraping; flood page explains the gap.
- [x] CAP safety: bilingual parsing, strict state machine, exact scoped Bangla copy, never a nationwide all-clear, polygons only for confirmed active items on a live feed, stale/offline/error never confirmed.
- [x] Geography: COD-AB only — 8 divisions, 64 districts, 507 admin-3 (495 upazilas + 12 city corporations); 496 accepted capitals + 83 point-on-surface fallbacks; 43/43 geography checks pass.
- [x] PWA: manifest, icons, service worker precache, offline shell + snapshots, update prompt, `/api/` never cached.
- [x] Dark mode, reduced-motion support, responsive 360/390/768/1366/1920 (no horizontal overflow verified on 10 routes at 1366 & 390; 360 tested during development).
- [x] Security: CSP + headers in `vercel.json`, allow-listed CAP URLs, size/time caps, Zod validation, no secrets in repo, `.env*` ignored, gitleaks clean.

## 2. Verification evidence (all run 29–30 December 2026)

| Gate | Command | Result | Evidence |
|---|---|---|---|
| Typecheck | `npm run typecheck` | **Pass** (0 errors) | [docs/qa/final-verification/typecheck.txt](../qa/final-verification/typecheck.txt) |
| Lint | `npm run lint` | **Pass** (0 errors, 0 warnings) | [lint.txt](../qa/final-verification/lint.txt) |
| Format | `npm run format:check` | **Pass** | [format-check.txt](../qa/final-verification/format-check.txt) |
| Unit/contract tests | `npx vitest run` | **157 / 157 passed** (14 files) | [unit-coverage.txt](../qa/final-verification/unit-coverage.txt) |
| Coverage (v8) | `npx vitest run --coverage` | Statements **88.85%**, branches **84.13%**, functions **86.98%**, lines **93.08%** | [unit-coverage.txt](../qa/final-verification/unit-coverage.txt) |
| Production build | `npm run build` | **Pass** — 48 precache entries (2 621.56 KiB); entry JS 192 KB gzip, lazy map 208 KB gzip, lazy charts 125 KB gzip | [build.txt](../qa/final-verification/build.txt) |
| Browser E2E + PWA + axe | `npx playwright test` | **26 / 26 passed** (15 app, 1 PWA/offline, 10 axe WCAG 2.2 A/AA) | [e2e-playwright.txt](../qa/final-verification/e2e-playwright.txt), [playwright-results.json](../qa/playwright-results.json) |
| Geography check | `node scripts/check-geography.mjs` | **Pass** — 43/43 | [geography-check.txt](../qa/final-verification/geography-check.txt) |
| Live provider probe | `node scripts/probe-sources.mjs` | 27 probes: 25 pass, 2 expected failures (FFWC protected 403, DoE Node TLS), **0 core failures** | [probe-sources.txt](../qa/final-verification/probe-sources.txt), [api-probe-latest.json](../research/evidence/api-probe-latest.json) |
| Docs / consistency | `node scripts/check-docs.mjs`, `node scripts/check-consistency.mjs` | See final run below (re-run after doc edits) | [docs-check.txt](../qa/final-verification/docs-check.txt), [consistency-check.txt](../qa/final-verification/consistency-check.txt) |
| Secrets scan | `gitleaks dir` + `gitleaks git --all` | **Clean** | [gitleaks.txt](../qa/final-verification/gitleaks.txt) |
| Route screenshots | `node scripts/qa-smoke.mjs <preview-url> docs/qa/screenshots` | 20 route renders (1366×900, 390×844): H1 present, 0 console/page errors, 0 overflow | [report.json](../qa/screenshots/report.json) |

**Not run / not available:** Lighthouse score, real screen-reader pass, iOS/Android physical-device test, live upstream confirmed-active CAP state (upstream feed had zero active; controlled fixtures cover it), production deployment smoke (no URL yet).

## 3. Repository & security

- [x] App committed on `main` with descriptive commits; pushed to private GitHub `Aliahasan399/Competition-Project-Bangladesh-Watcher`.
- [x] No force-push / no history rewrite; historical expired presigned-URL finding documented in `.gitleaksignore` and pre-build docs.
- [x] No secrets/API keys in repo or client bundle; Keenable key outside repo (`~/.config/opencode/secrets/`).
- [ ] Make repository **public** after final secret check and once live URL exists (owner action — currently private by policy).
- [ ] Confirm GitHub repository description/topics and add the final live URL + demo URL to the About section (owner).

## 4. Deployment — **BLOCKED on hosting authentication**

Attempts (30 Dec 2026): no `VERCEL_TOKEN`; no `~/.vercel/auth.json`; `npx vercel whoami` → Logged out; `npx vercel deploy --temporary --yes` → 403 `login_required` (“temporary deployments aren't available for this request”); no Cloudflare API token. No live URL exists; nothing is claimed.

Owner steps:
- [ ] `npx vercel login` (browser approval) in the repo directory.
- [ ] `npx vercel link` (create/link project) — or import the GitHub repo in the Vercel dashboard: Framework **Vite**, build command `npm run build`, output `dist`, no env vars.
- [ ] `npx vercel deploy --prod` (uses `vercel.json`; function `api/bmd-cap.ts` → `/api/bmd-cap`).
- [ ] Verify logged-out in a fresh incognito window:
  - [ ] `GET /` 200 and all nine routes load directly, including `/alerts?type=official`, `/map?loc=BGD.007.007`, `/weather` + refresh.
  - [ ] `GET /api/bmd-cap` 200 JSON; UI shows either scoped zero-active copy or a confirmed alert; **never** “0 active”/all-clear on failure.
  - [ ] Security headers present (CSP, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`).
  - [ ] Service worker installs; `/api/bmd-cap` never appears in Cache Storage; offline reload shows shell + offline banner and no confirmed CAP claim.
  - [ ] Location switch, filters, PWA manifest and icons work on the deployed origin.
  - [ ] Run `node scripts/qa-smoke.mjs https://<live-url> docs/qa/screenshots-live` and store the report.
- [ ] Record the real live URL in README, `docs/FINAL-AGENT-REPORT.md` section I, and submission form. If `/api/bmd-cap` fails on Vercel, check the function logs (Node runtime, imports from `server/` + `src/types/cap.ts`); fallback is Cloudflare Pages Functions wrapping `server/bmdCapHttp.ts`.

## 5. Demo video

- [x] Real, silent walkthrough recorded from the production build with live APIs: [docs/delivery/demo/bangladesh-watcher-demo.mp4](../delivery/demo/bangladesh-watcher-demo.mp4) — H.264, 1280×720, 30 fps, **55.07 s**, 5.9 MB.
- [x] Duration ≤ 60 s (ffprobe); no loading/skeleton frames; real data only; no fake UI/alerts/URLs.
- [x] Script, timing table and shot list: [demo-script.md](../delivery/demo-script.md), [demo-shot-list.md](../delivery/demo-shot-list.md).
- [ ] Optional: add Bangla VO + English subtitles per the script (if added, keep ≤ 60 s).
- [ ] Upload to an organiser-accepted host with public/logged-out playback.
- [ ] Verify playback on a phone-sized window and add the real video URL to README, final report and submission form.

## 6. Submission form data (copy-paste ready)

| Field | Value |
|---|---|
| **Project Name** | Bangladesh Watcher |
| **Selected Problem** | Problem 01 — Bangladesh Watcher |
| **Competition** | BanglayAI BUILD EVENT #1 (2027) |
| **One-line solution** | A Bangla-first, district-aware monitoring PWA that brings live weather, modeled air quality, reported earthquakes and official BMD CAP warnings into one dashboard with provenance on every card — and links honestly to official FFWC sources instead of faking river data. |
| **Repository / Live Link** | Repo: `https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher` (verify public before submitting). Live: **[PENDING DEPLOYMENT — insert verified URL]** |
| **Demo Video** | **[PENDING UPLOAD — local file verified at `docs/delivery/demo/bangladesh-watcher-demo.mp4`; insert verified URL]** |
| **Deadline** | 7 January 2027, 11:59 PM Asia/Dhaka |

## 7. Owner-only actions (cannot be done by the agent)

- [ ] Hosting login + production deploy + live URL verification (section 4).
- [ ] Publish repository + add URLs/topics.
- [ ] Upload demo video (optionally add VO/subtitles first) and verify logged-out playback.
- [ ] Genuinely participate in the organiser's Telegram poll when it opens (worth up to 5 owner-dependent points; **0 until actually done**, never automated/simulated).
- [ ] Share the working demo for genuine community voting (worth up to 5 outcome points; no votes promised or simulated).
- [ ] Submit the competition entry form before **7 Jan 2027, 11:59 PM Asia/Dhaka** (internal target 6:00 PM) and keep the confirmation screenshot/email.
- [ ] Optional: send the drafted FFWC access-request email from your account ([ffwc-access-request-email.md](../research/ffwc-access-request-email.md)); add river data only after written approval + documentation.
- [ ] Optional: choose a project code licence (e.g., MIT) before making the repo public.

## 8. Final 30-minute verification (run after deploy + upload)

```powershell
# In the repo, after deploy:
npx vercel whoami
curl.exe -sS -o NUL -w "home %{http_code}\n" https://<live-url>/
curl.exe -sS -o NUL -w "cap %{http_code}\n" https://<live-url>/api/bmd-cap
curl.exe -sS -I https://<live-url>/ | Select-String -Pattern "content-security-policy|x-frame-options|x-content-type-options"
node scripts/qa-smoke.mjs https://<live-url> docs/qa/screenshots-live
gitleaks dir . --config .gitleaks.toml --redact --no-banner
gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact --no-banner
```

Then in a logged-out incognito window: open the live URL, all 9 routes, `/api/bmd-cap`, demo video link, and repository link. Confirm the submission form shows the correct repo/live/demo URLs and submit before the deadline. Keep the confirmation.
