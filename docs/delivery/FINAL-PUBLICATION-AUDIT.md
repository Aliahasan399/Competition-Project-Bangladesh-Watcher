# Final Publication Audit — Bangladesh Watcher

> **Status update (2 January 2027):** the repository is now **public** (it was found visible during the audit window; the agent did not change visibility). The "private" wording below reflects audit time only. See [FINAL-RELEASE-READINESS.md](FINAL-RELEASE-READINESS.md) for current status.

**Audit date:** 31 December 2026 (Asia/Dhaka)  
**Repository:** https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher — branch `main`, **private at audit time**  
**Audit base commit:** `0358033` (17 commits, one branch, no tags, no stashes)  
**Production:** https://bangladesh-watcher.vercel.app (deployment `dpl_8AhSiWB6qwi5sbeXN2rvLnAcPHfX`, verified live 31 Dec 2026)  
**Scope:** tracked files, complete reachable Git history, ignored/local files (metadata only), deployment configuration, demo assets, documentation accuracy, production health.  
**Outcome:** **Ready for public release and competition submission after the owner-only decisions/actions in section 8.** No confirmed secret is present in tracked files or reachable history. Repository visibility was **not** changed, history was **not** rewritten, and nothing was uploaded or submitted.

---

## 1. Security audit

### 1.1 Method

| Check | Tool / method | Scope |
|---|---|---|
| Secret scan — history | `gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact` | All 17 reachable commits |
| Secret scan — working directory | `gitleaks dir . --config .gitleaks.toml --redact` | All files on disk, including ignored/local files (not git-aware) |
| Custom regex audit | Python scan of `git ls-files` text files | AWS keys/presigned URLs, private keys, token assignments, Bearer literals, Keenable key pattern, FFWC internal-header literal, temp object-store URLs, personal paths, emails, localhost URLs |
| Ignore integrity | `git check-ignore -v`, `git ls-files` | `.env.local`, `.vercel/`, `.vercel/.env.production.local`, `.vercel/project.json` |
| Historical URL recheck | `git show <commit>:<file>` + HEAD request (URLs never printed) | Commits `004bc65`, `ab6f09b` (SEC-01) |
| Dependency advisories | `npm audit --omit=dev --json`, `npm audit --json` | Production + dev dependency trees |
| Config / workflow review | Manual review | `vercel.json`, `api/`, `server/`, `.env.example`, `.nvmrc`, `.github/` |
| Binary / media review | `ffprobe`, SHA-256, screenshot inspection | Demo MP4, 20 local route screenshots, 12 live screenshots, contact sheets |

At audit start: **202 tracked files** (86 docs, 72 `src/`, 12 scripts, 4 server, 4 tests, 4 public, 1 api, configs), **1 branch (`main`)**, **no tags**, **no stashes**, remote `origin/main` in sync, clean working tree. 17 commits scanned. No GitHub Actions workflows existed before this audit; one CI workflow was added during release preparation (section 1.4).

### 1.2 Findings register

Classification legend: **Confirmed secret** (real credential exposed) · **False positive** · **Informational** (non-secret but worth recording) · **Safe** (reviewed, no issue).

| ID | Finding | Location | Classification | Evidence / disposition |
|---|---|---|---|---|
| P-01 | Gitleaks `jwt` rule matches in local environment files | `.env.local` line 2; `.vercel/.env.production.local` line 21 | **Informational — not a repo exposure (safe)** | Both files are untracked and git-ignored (`.gitignore:42–43`; `git check-ignore` confirms). `git ls-files` shows **0** tracked `.env`/`.vercel` files except `.env.example`. Values were never read, printed, redacted into docs or staged. No action needed for the repository; keep these local files out of any shared archive. |
| P-02 | Historical `SEC-01`: temporary HDX/S3 presigned URL in early probe evidence | Commits `004bc65` and `ab6f09b`, `docs/research/evidence/api-probe-latest.json` | **Safe — expired, non-usable; false-positive for current risk** | `.gitleaksignore` records the two fingerprints (commit/path/rule/line; no secret values). Rechecked on 31 Dec 2026: HEAD request to the historical signed URL in each commit returned **HTTP 403** (expired 25 Dec 2026). Current evidence file contains only the plain unsigned HDX S3 URL (132 chars, no query string, no `X-Amz-*`). History preserved; no rewrite. |
| P-03 | Git commit author personal email visible in commit metadata and mentioned in two older docs | All 17 commits (owner's name + personal Gmail address as Git author identity); `docs/PRE-BUILD-AUDIT-02.md`; `docs/research/evidence/security-audit-2026-12-25.json` | **Informational — personal data, owner decision required** | Normal Git author metadata, not a credential. It is already in every commit and therefore visible if the repository becomes public, regardless of doc edits; removing it requires a history rewrite, which the agent did **not** perform. The address is intentionally not repeated in this new audit file. Owner must decide whether that email may be public before publishing (see section 6.2). Recommendation: configure a GitHub `noreply` email for future commits. |
| P-04 | Owner GitHub handle in repository URL/docs | `README.md`, docs index, submission/checklist docs | **Safe** | `Aliahasan399` is the public GitHub username that forms the repository URL; expected to be visible once public. |
| P-05 | Local Windows drive path in docs / generated Playwright report | `README.md` and `docs/delivery/PRODUCTION-REPAIR-REPORT.md` (now corrected to generic clone paths); `docs/qa/playwright-results.json` (5 occurrences of local project root) | **Informational** | No username or secret, only the project folder path on drive `F:`. README and repair report paths were generalized during this prep; generated `playwright-results.json` is test evidence and still records the local Playwright root path — harmless, optionally regenerable. |
| P-06 | Public agency/third-party email addresses in docs, evidence and tests | `swc@bmd.gov.bd`, `api.support@bwdb.gov.bd`, `ffwc@bwdb.gov.bd`, `ffwcbwdb@gmail.com`, `ffwc05@yahoo.com`, `s@bmd.gov.bd` (test fixture), `i@izs.me` (npm maintainer in lockfile) | **Safe** | Public contact addresses published by BMD/BWDB/FFWC for official correspondence, a synthetic test address, and standard npm registry metadata. No private individual's contact data introduced by the project. |
| P-07 | `.env.example` is tracked | `.env.example` | **Safe** | Contains only comments and an empty `OPEN_METEO_API_KEY=` placeholder; no secret value. Core features require no environment variables. |
| P-08 | No GitHub Actions workflows were present | `.github/` absent | **Informational → addressed** | Release prep adds `.github/workflows/ci.yml` (Node 24: `npm ci`, typecheck, lint, format check, Vitest, geography/docs/consistency checks, production build; `permissions: contents: read`; no secrets). It has **not yet run on GitHub** — the first run happens after the owner pushes/enables Actions. Playwright E2E is not in CI (needs browser binaries and live network providers). |
| P-09 | Deployment/runtime configuration review | `vercel.json`, `api/bmd-cap.ts`, `server/bmdCapHttp.ts`, `server/bmdCapCore.ts`, `.nvmrc` (24), `package.json` engines (`>=22.22.0`) | **Safe** | No secrets or private URLs. Vercel target is the existing `mlr-hatori/bangladesh-watcher` project; function uses allow-listed CAP hosts, size/time limits, stripped control characters, safe error envelopes; CSP/HSTS/`X-Frame-Options: DENY`/`nosniff`/Referrer-Policy/Permissions-Policy verified live. `.vercel/` remains ignored. |
| P-10 | Host / URL inventory in tracked text files | 45 external hostnames scanned | **Safe** | Only public data providers/docs/npm/GitHub/own Vercel deployment plus documented placeholders (`bangladesh-watcher.example`, `evil.example` in tests/docs). No private or credential-bearing URLs. `s3.us-east-1.amazonaws.com` appears once in evidence as an unsigned public HDX URL (P-02). |
| P-11 | Runtime debug statements / leftover task-marker comments | `src/`, `server/`, `api/` (non-test) | **Safe** | 0 debug print statements, 0 debugger statements and 0 leftover task-marker comments found in runtime code. |
| P-12 | Dependency advisories | `package-lock.json` | **Informational — accepted dev-only** | `npm audit --omit=dev`: **0 vulnerabilities** (production runtime clean). Full `npm audit`: **4 moderate, 0 high, 0 critical**, all in the build/PWA tooling chain (`workbox-build` → `glob` → `minimatch`); not shipped to the browser runtime. Versions are pinned per the documented compatibility baseline; monitor `vite-plugin-pwa`/`workbox-build` for an upstream fix rather than forcing overrides before submission. |
| P-13 | Demo/media metadata and screenshots | `docs/delivery/demo/*.mp4`, `docs/qa/screenshots*`, contact sheets | **Safe** | MP4 has only `encoder=Lavf63.16.100` (no author/GPS/title/location tags), no audio track. Screenshots show the app UI and public live data only; no personal data, accounts, notifications or desktop chrome. |
| P-14 | `.gitleaksignore` / `.gitleaks.toml` contents | Repo root | **Safe** | Custom rules contain regex patterns only (no literal secrets). `.gitleaksignore` contains commit hashes/path/rule/line fingerprints + explanatory comments; no secret values. |
| P-15 | `.vercel/` and `.env.local` ignore protection | `.gitignore:42–43` | **Safe** | Verified ignored by `git check-ignore -v`; only `.env.example` is tracked. Files were left in place untouched. |

### 1.3 Commands and actual results

| Command | Actual result |
|---|---|
| `gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact --no-banner` | **exit 0 — 17 commits scanned, no leaks found** |
| `gitleaks dir . --config .gitleaks.toml --redact --no-banner` | exit 1 — **2 findings, both in git-ignored local files** `.env.local` and `.vercel/.env.production.local` (P-01); **0 findings in tracked files** |
| Python regex audit over 202 tracked files (150 text files scanned) | AWS key/presign 0, private-key block 0, token assignment 0, Bearer literal 0, Keenable key 0, FFWC header literal 0, temp object-store URL 0; non-secret hits classified in P-03–P-06 |
| `git check-ignore -v .env.local .vercel/project.json .vercel/.env.production.local` | all three ignored via `.gitignore:42–43` |
| `git ls-files '.env*' '.vercel/*'` | `.env.example` only |
| `git log --all --format='%an <%ae>' \| sort -u` | One author identity across all commits — `Ali Ahasan` + personal Gmail (P-03; intentionally not repeated here) |
| Historical SEC-01 HEAD requests (URLs not printed) | `004bc65` → `s3.us-east-1.amazonaws.com` **HTTP 403**; `ab6f09b` → **HTTP 403** |
| `npm audit --omit=dev --json` | `{"info":0,"low":0,"moderate":0,"high":0,"critical":0,"total":0}` |
| `npm audit --json` | 4 moderate, 0 high, 0 critical (dev-only `workbox-build` → `glob`/`minimatch`, P-12) |
| Runtime debug / leftover task-marker scan (non-test `src/`, `server/`, `api/`) | 0 hits |
| `ffprobe` demo MP4 | H.264 High, yuv420p, 1280×720, 30 fps, 1652 frames, **55.066667 s**, 5,909,231 bytes, 858 kbps, video-only; tags: `encoder=Lavf63.16.100` only |

**Confirmed secrets in tracked files or reachable history: 0.** All findings are classified above as safe / informational; none blocks publication except the owner decision on commit-author metadata (P-03) if the owner wants the email private.

---

## 2. Publication readiness review

### 2.1 README (`README.md`)

Reviewed end-to-end on 31 Dec 2026 against the live deployment and current test state. Corrected during this prep:

- **Setup instructions** now start with a generic `git clone` + `cd Competition-Project-Bangladesh-Watcher` + `npm ci` (no owner-specific drive path), Node requirement `≥ 22.22.0` (CI Node 24, developed on 26.5.0), and explain that no API keys/env vars are required.
- **Status table** now shows the live URL https://bangladesh-watcher.vercel.app, production repair link, 163 tests / 15 files, updated coverage (88.86 / 84.13 / 86.98 / 93.09), live verification, and current demo duration (55.07 s).
- **Verification section** updated: 163/163 unit tests; Playwright 26/26 marked as the 30 Dec local run; new live production verification row; check-docs row points to the latest log; gitleaks wording distinguishes committed history (clean) from ignored local env files; “not verified” list no longer says the deployed URL is unverified and now lists the real remaining gaps (Lighthouse, screen reader, physical devices, live upstream active CAP event, CI first run).
- **Deployment section** documents the production incident/repair, current deployment ID, redeploy commands (generic clone path), and the remaining owner-only steps.
- **Demo section** corrected to the final 55.07 s MP4 (time-compressed ×1.11 + 3.0 s load-in trimmed), links the voice-over/subtitle/upload package.
- **Known limitations** corrected: hosting is live; repository remains private pending owner approval; commit-author metadata note added; FFWC/GloFAS/air/weather/USGS/CAP/geography limitation statements verified against `/sources` and code.

**Accuracy / no-misleading-claims check:** README states FFWC is not integrated, GloFAS is not displayed, weather/air are modeled, USGS is not an official warning source, zero active among the latest five is not a nationwide all-clear, and the product is not an official warning authority. No claim of live river data, official authority, “AI-powered” features, or fabricated metrics was found.

### 2.2 Links and documentation

- Local Markdown links/fences/placeholders: `node scripts/check-docs.mjs` → **pass** (result recorded in `docs/qa/final-verification/docs-check.txt`; counts include this audit and the new package docs).
- Consistency vs evidence: `node scripts/check-consistency.mjs` → **158/158 pass**.
- External links in README + release docs were checked with HTTP requests on 31 Dec 2026: 22 unique external URLs found, 14 public links checked → **12 reachable (HTTP 200/202/…)**, **2 expected unauthenticated 404s** for the still-private GitHub repository, **0 unexpected failures**; 8 entries were skipped as local dev URLs, documented placeholders/test domains, wildcard patterns or API base endpoints that require query parameters. Evidence: `docs/qa/final-verification/external-links-publication.json`.
- Documentation index `docs/README.md` updated with the production repair report and release-package docs.

### 2.3 Screenshots & demo evidence

- 20 local route screenshots (10 routes × 1366×900 / 390×844) in `docs/qa/screenshots/`, plus dark overview, 1920 overview, extra-breakpoint checks, and four demo contact/timeline sheets.
- 12 live production screenshots + `live-report.json` in `docs/qa/screenshots-live/` (refreshed 31 Dec 2026).
- Screenshots show real app UI with live public data (Dhaka weather/air/CAP scoped state, COD-AB map, alerts timeline, sources status) — no mockups or fabricated values. Image links in README resolve.

### 2.4 Feature descriptions, attribution, disclaimers

- Feature list matches implemented routes and components (9 routes + 404, map, alerts, weather, air, earthquakes, flood link-out, sources, settings, PWA/offline).
- Data-source attribution is present in README, `/sources`, and footers: Open-Meteo + CAMS/ECMWF, USGS, BMD CAP, OCHA COD-AB (CC BY-IGO), Leaflet, Lucide, Fontsource (OFL).
- Disclaimers (“not an official warning authority”; helplines 999/1090; CAP scope caveat; FFWC explanation; model notes) are present in README and in the UI, and are reflected in the demo script/voice-over.
- No project source-code licence has been chosen yet — **owner decision** before public release (section 8).

---

## 3. Demo video audit (Phase 3)

| Property | Value |
|---|---|
| File | `docs/delivery/demo/bangladesh-watcher-demo.mp4` (silent master — left untouched) |
| SHA-256 | `a2aa7a07e55d4e0a90291d88e52ad506b97aeceb711a2add626ee22345de3a42` |
| Size / bitrate | 5,909,231 bytes (~5.9 MB), 858,483 bps |
| Video | H.264 High, yuv420p, 1280×720, 30 fps, 1652 frames, **55.066667 s** |
| Audio | none (silent) |
| Metadata tags | only `encoder=Lavf63.16.100`; no author/GPS/location/title tags |
| Content | Real production preview build with live APIs, recorded 29 Dec 2026; time-compressed ×1.11 with 3.0 s load-in trim; no cuts, no inserted frames, no mocked data |
| Script / shot list | [demo-script.md](demo-script.md) (11 timed VO windows) and [demo-shot-list.md](demo-shot-list.md) (13 timestamped shots + fallbacks) — consistent with the final 55.07 s MP4 |
| Voice-over script (new) | [DEMO-VOICEOVER-BN.md](DEMO-VOICEOVER-BN.md) — **115 Bangla words ≈ 2.1 w/s**, aligned to the same 11 windows; natural standard Bangla, delivery/pronunciation/audio specs, non-destructive mux + optional burn-in commands |
| Bangla subtitles (new) | [DEMO-SUBTITLES-BN.srt](DEMO-SUBTITLES-BN.srt) — **15 cues**, valid SRT (numbering/format/monotonic, last cue ends 55.000 s, ≤ 2 lines, max reading speed ≈ 2.81 words/s), wording matches the VO and only claims what is on screen |
| Not claimed | Live flood data, FFWC integration, official warning authority, AI. Meanwhile the silent MP4 remains upload-ready; narrated/subtitled variants are optional owner steps and must not overwrite the master. |

**Upload kit** (title, description with chapters, tags, thumbnail guidance, visibility checks) is in [COMPETITION-SUBMISSION-PACKAGE.md](COMPETITION-SUBMISSION-PACKAGE.md).

---

## 4. Production verification (Phase 4, re-run 31 Dec 2026 17:11 +06:00)

Performed read-only with `node scripts/verify-production.mjs https://bangladesh-watcher.vercel.app docs/qa/screenshots-live` plus `curl.exe` checks. No deployment was made during this phase. Evidence: `docs/qa/screenshots-live/live-report.json` (verifiedAt `2026-12-31T11:11:52.395Z`) and screenshots.

| Area | Result |
|---|---|
| Homepage | **200**, title “বাংলাদেশ ওয়াচার — এক প্ল্যাটফর্মে সব জরুরি হালনাগাদ”, SPA H1 “আজকের সারসংক্ষেপ”, 0 console errors, 0 page errors, 0 failed requests; live cards render |
| Routes | `/`, `/map`, `/alerts`, `/weather`, `/air-quality`, `/earthquakes`, `/flood`, `/sources`, `/settings`, `/definitely-missing-route`: all **HTTP 200**, correct H1s (404 page: “এই পাতাটি খুঁজে পাওয়া যায়নি”), no horizontal overflow |
| `/api/bmd-cap` | **200 OK** JSON (140,752 bytes on cached edge response; `X-Vercel-Cache: HIT`), keys `fetchedAt, sourceUpdatedAt, feedTitle, copyright, feedItemCount, alerts, warnings`, no `error` key; `feedItemCount: 5`, 5 alerts (4 `alert` + 1 `update`), primary polygons 71/313/1/14/106, warnings `[]`, `sourceUpdatedAt: 2026-12-10T08:00:00.000Z`; all items expired → no fabricated active alerts |
| API method safety | `POST /api/bmd-cap` → **405**, `Allow: GET`, `no-store` |
| Live providers (browser, production origin) | Open-Meteo weather **200**, Open-Meteo/CAMS air **200**, USGS FDSN regional **200**, USGS weekly feed **200**, own `/api/bmd-cap` **200** |
| PWA | `/manifest.webmanifest` 200 (`standalone`, `start_url /`, `lang bn`, 3 PNG icons 200); `/service-worker.js` 200; SW `activated` and controlling after reload; Workbox precache contains `/index.html` and **0 `/api/` paths** |
| Offline | Offline reload renders shell (`আজকের সারসংক্ষেপ`), offline banner shown, CAP card stays **unverified** (no confirmed count/polygons) |
| Security headers | CSP (incl. `font-src 'self' data:`), HSTS, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, Referrer-Policy, Permissions-Policy; HTTP→HTTPS redirect (verified in repair run); no stack traces/secret exposure |
| Browser console | **0 errors / 0 page errors / 0 failed requests** across the 10 routes + SW reload + offline reload |

---

## 5. Release-prep files added/updated in this pass

| File | Change |
|---|---|
| `.github/workflows/ci.yml` | New: read-only CI workflow (Node 24) — install, typecheck, lint, format check, Vitest, geography/docs/consistency checks, production build. Not yet run on GitHub. |
| `README.md` | Clone/cd/`npm ci` quick start; live status; 163 tests & coverage; verification table; generic redeploy path; demo/VO/subtitle/upload links; limitations updated (hosting live; repo private; commit-author metadata note). |
| `docs/README.md` | Index entries for production repair report, publication audit, submission package, voice-over, subtitles. |
| `docs/FINAL-AGENT-REPORT.md`, `docs/delivery/FINAL-SUBMISSION-CHECKLIST.md` | Top notes pointing to the post-deploy repair report and current owner-action list (historical 30 Dec statements kept as dated record). |
| `docs/delivery/DEMO-VOICEOVER-BN.md` | New natural Bangla VO script (115 words, 11 windows), delivery notes, non-destructive mux/burn-in commands, checks. |
| `docs/delivery/DEMO-SUBTITLES-BN.srt` | New Bangla SRT (15 cues, validated 0–55.0 s). |
| `docs/delivery/FINAL-PUBLICATION-AUDIT.md` | This report. |
| `docs/delivery/COMPETITION-SUBMISSION-PACKAGE.md` | Submission text, video upload kit, task split, owner action list. |
| `docs/qa/screenshots-live/*` | Refreshed live verification evidence (31 Dec 2026). |

No application code, API handler, CAP logic, deployment configuration, dependency, commit history, or repository visibility was changed in this pass.

---

## 6. Task split

### 6.1 Completed by the agent (verified)

- Full tracked-file + reachable-history audit (gitleaks git clean, custom regex scan, ignored-file verification, historical SEC-01 403 recheck).
- Dependency audit (`npm audit --omit=dev` 0 vulnerabilities; dev-only moderate advisories classified).
- Deployment/workflow configuration review + new CI workflow file.
- README/publication readiness corrections and stale-status cleanup; consistency between README, docs, and live production.
- Demo video technical audit, hash record, Bangla VO script, Bangla SRT, upload kit.
- Live production verification (routes, API, providers, PWA/SW/offline, security headers, console) with refreshed evidence.
- Final publication audit and competition submission package written; local docs/link/consistency checks run.

### 6.2 Requires the repository owner's approval / decision

- Approve making the GitHub repository **public** (agent did not change visibility).
- Decide on **commit-author email visibility** (P-03): accept that the owner's Git author name + personal Gmail address are public in all 17 commits (visible via `git log`), or arrange a history rewrite separately before publication (not performed here). Optionally set a GitHub `noreply` email for future commits.
- Choose and add a **source-code licence** (e.g., MIT) if desired before public release.
- Approve optional cleanup of local-path noise in generated `docs/qa/playwright-results.json` (not required; no username present).
- Approve any future dependency update to clear the 4 dev-only moderate advisories (not required for submission).

### 6.3 Requires the owner's browser / account interaction

1. **Publish the repository:** GitHub → repository Settings → change visibility to Public (after 6.2 decisions); optionally add description, topics (`bangladesh`, `civic-tech`, `pwa`, `react`, `vite`, `open-meteo`, `usgs`, `bmd-cap`), website URL, and confirm the first GitHub Actions CI run passes.
2. **Optional voice-over / subtitles:** record the Bangla VO from `DEMO-VOICEOVER-BN.md`; mux to a new file (do not overwrite the silent master); optionally burn in `DEMO-SUBTITLES-BN.srt`.
3. **Upload the demo video** (silent MP4 or narrated variant) to an organiser-accepted platform with public/logged-out viewing; copy the real URL into the submission form/README.
4. **Competition submission form:** paste the fields from `COMPETITION-SUBMISSION-PACKAGE.md` (live URL, public repo URL, demo video URL, description) before **7 January 2027, 11:59 PM Asia/Dhaka** (internal target 6:00 PM); keep the confirmation.
5. **Genuine participation:** take part in the organiser's Telegram poll when it opens and share the live app for genuine community votes (both are 0 until actually earned; never automated or simulated).
6. **Optional post-submission:** send the drafted FFWC access-request email from the owner's account; no river data is integrated until written approval exists.

---

## 7. Pre-publication checklist (owner quick pass)

- [ ] Decide P-03 (commit-author email) and add a licence if wanted.
- [ ] Flip repository visibility to public; confirm GitHub renders README images and the CI workflow runs green.
- [ ] Open https://bangladesh-watcher.vercel.app logged out (homepage, `/api/bmd-cap`, one district switch).
- [ ] (Optional) Record/mux VO + subtitles; verify duration ≤ 60 s and playback.
- [ ] Upload demo; verify logged-out playback; copy URL.
- [ ] Submit the form; save confirmation.
- [ ] Genuinely participate in Telegram poll / share for votes.

---

## 8. Verdict

**PUBLICATION-READY — pending owner-only approval and account actions.**  
No confirmed secret exists in tracked files or reachable Git history; production is live and verified (0 console errors, API 200, PWA/offline/security checks pass); documentation, demo assets, Bangla VO/subtitles and the submission package are prepared and internally consistent. The only personal-data consideration is the owner's own Git commit-author email already embedded in history (P-03), which is an owner decision; repository visibility, video upload and form submission were intentionally left to the owner.
