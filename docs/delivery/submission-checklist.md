# Submission Checklist — BanglayAI BUILD EVENT #1 (2027)

> **Superseded for delivery (30 Dec 2026):** use [FINAL-SUBMISSION-CHECKLIST.md](FINAL-SUBMISSION-CHECKLIST.md) for current status, evidence and remaining owner actions. This pre-build checklist is kept for history.

**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka  
**Internal target:** submit by 6:00 PM Asia/Dhaka on 7 January 2027  
**Last checked:** 25 December 2026 (pre-build, updated after Pre-Build Audit 02; most items are necessarily open)

## 1. Fixed submission facts

| Field | Value | Status |
|---|---|---|
| Project name | **Bangladesh Watcher** | Confirmed |
| Selected problem | **Problem 01 — Bangladesh Watcher** | Confirmed |
| Participation | Individual developer | Confirmed |
| One-line solution | A Bangla-first platform that brings verified Bangladesh weather, air-quality, earthquake and official warning information into one location-aware monitoring dashboard, and links users to official flood and river sources. | Corrected in Audit 02; does not claim live river-level integration |
| Repository | https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher | Exists; **currently private** — owner must make public before submission if required |
| Live application | Pending deployment | Not yet deployed; requires host authorisation |
| Demo video | Pending recording + upload | Not yet recorded; needs running app |
| Competition submission form / entry | Owner action | Details not available in this environment |

## 2. Build and release

- [ ] Build start date confirmed on/after 1 January 2027; no product code committed before then.
- [ ] All must-ship features from `docs/architecture/implementation-plan.md` implemented.
- [ ] App deployed to a public HTTPS URL with working `/api/bmd-cap` serverless function.
- [ ] Production URL opens in a logged-out/incognito browser with no auth wall.
- [ ] Production URL works on mobile network and desktop; 360 px/390 px mobile, 768 tablet, 1366/1920 desktop verified.
- [ ] `/api/bmd-cap` returns real livestream data (active or honest empty recent bulletins) with cache headers.
- [ ] Latest `main` pushed; `git status -sb` shows `main...origin/main` clean; no uncommitted changes.
- [ ] Tag `v1.0.0` created and pushed for the submitted commit (optional but useful).

## 3. Repository quality

- [ ] README updated with real features, screenshots, stack, setup, tests, deployment, limitations, licences and attribution.
- [ ] No secrets, API keys, `.env` files, private keys, tokens or personal location data in repo or history.
- [ ] `.env.example` documents any variables (core app requires none).
- [ ] `docs/FINAL-AGENT-REPORT.md` completed with actual test results, not planned results.
- [ ] `docs/delivery/test-report.md` (build week) includes real command output summaries and links to evidence.
- [ ] Screenshots in `docs/screenshots/` are from the real app and contain no personal data.
- [ ] Live probe evidence refreshed on submission day (`docs/research/evidence/api-probe-latest.json`).
- [ ] Licence/attribution section covers Open-Meteo/CAMS, USGS, BMD CAP, OCHA COD-AB, Leaflet, CARTO/OSM, fonts.
- [ ] Repository visibility is public (or whatever the organisers require) — **owner action**.
- [ ] GitHub repository description and topics set: `bangladesh`, `disaster-monitoring`, `open-data`, `react`, `typescript`, `pwa`, `civic-tech`.

## 4. Demo video

- [ ] Recorded from real running app following `demo-script.md` and `shot-list.md`.
- [ ] Duration ≤ 60.0 seconds (verified with ffprobe).
- [ ] 1920×1080 MP4, clear audio/subtitles, legible Bangla text, no dead frames.
- [ ] Does not show fake alerts, fake readings, fake API data or unverified URLs.
- [ ] Uploaded to organiser-accepted platform with link access enabled — **owner action**.
- [ ] Playback checked logged-out on desktop and phone.
- [ ] Final video URL recorded in README, `FINAL-AGENT-REPORT.md` and this checklist.

## 5. Evidence and judging readiness

- [ ] Live probe: zero core failures on submission day; external failures documented.
- [ ] Unit/contract tests, production build, lint, format, typecheck pass.
- [ ] Playwright E2E + offline + provider-failure tests pass.
- [ ] Axe serious/critical = 0 on all routes; manual keyboard pass done.
- [ ] Lighthouse mobile/desktop scores recorded with URL/date.
- [ ] No P0/P1 defects open; known P2/P3 listed in final report.
- [ ] Final report includes all nine scoring criteria with evidence and honest gaps.
- [ ] Final report's next-actions section is concrete for the owner.

## 6. Owner-only actions

- [ ] Confirm hosting account/login (Vercel recommended) before Day 1 deploy; or choose Cloudflare Pages + Functions.
- [ ] Make repository public when ready (or provide judge access as rules require).
- [ ] Submit demo video link in the required format.
- [ ] Post/participate in the required Telegram poll genuinely; do not simulate votes.
- [ ] Encourage genuine community voting if desired; do not claim results before they happen.
- [ ] Submit the official competition entry with the verified links before 11:59 PM, 7 January 2027.
- [ ] Keep proof of submission (confirmation email/screenshot).

## 7. Final 30-minute verification before submitting

1. Open live URL in incognito: homepage loads with live data; no console errors; map works; location switch works; alerts page loads; sources page shows real status.
2. Open repo URL in incognito: README renders; latest commit is the submitted one; repo is public.
3. Open demo video URL in incognito: plays with sound, ≤ 60 s, correct project.
4. Run `node scripts/probe-sources.mjs` one last time; check core failures = 0.
5. Confirm `git status -sb` clean and `origin/main` matches local.
6. Fill submission links exactly as verified; no shortened/unverified mirrors.
7. Save the submission confirmation.
