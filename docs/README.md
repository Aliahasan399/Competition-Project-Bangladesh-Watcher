# Documentation Index

**Project:** Bangladesh Watcher — BanglayAI BUILD EVENT #1 (2027), Problem 01  
**Status:** application built, tested and **live in production** at https://bangladesh-watcher.vercel.app (verified 31 December 2026 and re-verified 2 January 2027 after the release-fix redeploy; see [delivery/FINAL-RELEASE-READINESS.md](delivery/FINAL-RELEASE-READINESS.md)); the repository is public; demo playback review, upload and the competition form remain owner actions
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka

Start with the root [README](../README.md) for setup, verification results and screenshots. For the submission journey read the [final release readiness report](delivery/FINAL-RELEASE-READINESS.md), the [publication audit](delivery/FINAL-PUBLICATION-AUDIT.md) and the [competition submission package](delivery/COMPETITION-SUBMISSION-PACKAGE.md); the [Final agent report](FINAL-AGENT-REPORT.md) (sections A–T) is the full evidence-based record.

## Final delivery artifacts

| Document | What it contains |
|---|---|
| [delivery/FINAL-RELEASE-READINESS.md](delivery/FINAL-RELEASE-READINESS.md) | 2 Jan 2027 final release pass: freshness wording, cache header, test/production re-verification, demo review, owner actions — current status |
| [delivery/LIVE-DATA-REFRESH-AUDIT.md](delivery/LIVE-DATA-REFRESH-AUDIT.md) | 1 Jan 2027 live-data refresh investigation: request cadence vs provider update cadence, cache/edge behaviour, timestamp semantics (+2 Jan addendum) |
| [FINAL-AGENT-REPORT.md](FINAL-AGENT-REPORT.md) | Final post-build report (A–T), 30 Dec 2026 (historical): implementation, data audit, tests, known issues, scoring, deployment, demo, security, traceability, commands, evidence index |
| [delivery/FINAL-SUBMISSION-CHECKLIST.md](delivery/FINAL-SUBMISSION-CHECKLIST.md) | Current readiness gates, evidence links, blocked deployment steps, submission-form text, owner-only actions |
| [delivery/PRODUCTION-REPAIR-REPORT.md](delivery/PRODUCTION-REPAIR-REPORT.md) | Post-deployment incident report (31 Dec 2026): `FUNCTION_INVOCATION_FAILED` root cause, fix, tests, live verification; production is live at https://bangladesh-watcher.vercel.app |
| [delivery/FINAL-PUBLICATION-AUDIT.md](delivery/FINAL-PUBLICATION-AUDIT.md) | Final security/publication audit (31 Dec 2026): findings register, gitleaks + dependency results, README/demo/production review, task split, owner checklist |
| [delivery/COMPETITION-SUBMISSION-PACKAGE.md](delivery/COMPETITION-SUBMISSION-PACKAGE.md) | Ready-to-paste project descriptions (EN/BN), presentation summary, submission fields, video title/description/tags/thumbnail kit, owner action list |
| [delivery/DEMO-VOICEOVER-BN.md](delivery/DEMO-VOICEOVER-BN.md) | Natural Bangla voice-over script (115 words, 11 timed windows) for the 55.07 s silent demo + non-destructive mux/burn-in steps |
| [delivery/DEMO-SUBTITLES-BN.srt](delivery/DEMO-SUBTITLES-BN.srt) | Validated Bangla SRT subtitles (15 cues, 0–55.0 s) matching the voice-over |
| [qa/screenshots-live/](qa/screenshots-live/) | Live production verification evidence (`live-report.json`, screenshots; refreshed 2 Jan 2027) |
| [delivery/demo-script.md](delivery/demo-script.md) | Recorded 55.07 s demo: what is shown, aligned Bangla VO + English subtitle script, contingencies, re-record/upload steps |
| [delivery/demo-shot-list.md](delivery/demo-shot-list.md) | Shot-by-shot account of the recorded MP4 with timestamps, actions, proof points, fallback shots |
| [delivery/demo/bangladesh-watcher-demo.mp4](delivery/demo/bangladesh-watcher-demo.mp4) | Real app footage, 1280×720, 30 fps, 55.07 s, H.264, silent (5.9 MB) |
| `delivery/demo/bangladesh-watcher-demo-bn-voice.mp4` | Narrated demo (Bangla TTS, IndicF5) — **untracked, playback unverified**; the silent master above is unchanged |
| [qa/final-verification/](qa/final-verification/) | Raw logs: typecheck, lint, format, unit/coverage, build, Playwright E2E, probe, geography, docs, consistency, gitleaks |
| [qa/playwright-results.json](qa/playwright-results.json), [qa/screenshots/](qa/screenshots/) | Playwright JSON results + 20 route screenshots (1366×900 and 390×844) + demo contact/timeline sheets |

## Research (pre-build, evidence refreshed 30 Dec 2026)

| Document | What it answers |
|---|---|
| [problem-research.md](research/problem-research.md) | Why the product should exist, who needs it, priority hazards, MVP boundary, cited evidence |
| [competitor-analysis.md](research/competitor-analysis.md) | Nine competitors/adjacent products, capability comparison, gaps and differentiation |
| [data-source-audit.md](research/data-source-audit.md) | Provider-by-provider endpoints, cadence, auth, CORS, rate limits, licences, live tests, decisions |
| [api-test-results.md](research/api-test-results.md) | Field-by-field probe results from 25 December 2026 |
| [api-probe-latest.json](research/evidence/api-probe-latest.json) | Machine-readable evidence from the latest `scripts/probe-sources.mjs` run (30 Dec 2026) |
| [technical-risks.md](research/technical-risks.md) | Risk register, provider failure behaviour, security/privacy checklist |
| [ffwc-access-request-email.md](research/ffwc-access-request-email.md) | FFWC authorised-access research + draft email (not sent) |
| [flood-api-probe-latest.json](research/evidence/flood-api-probe-latest.json) | GloFAS/Open-Meteo Flood API evidence (rejected) |
| [geography-audit-latest.json](research/evidence/geography-audit-latest.json), [geography-reconciliation-latest.json](research/evidence/geography-reconciliation-latest.json) | COD-AB counts, capital crosswalk, missing/duplicate units, 83 fallback points, centroid failure checks |

## Architecture

| Document | What it answers |
|---|---|
| [system-architecture.md](architecture/system-architecture.md) | Stack, topology, source tree, routes, state, performance, security, ADR summary |
| [data-flow.md](architecture/data-flow.md) | Request paths, location resolution, freshness/caching, timeline assembly, offline state machine, geography pipeline |
| [api-contracts.md](architecture/api-contracts.md) | TypeScript contracts, raw→normalised mappings, proxy spec, CAP rules, timeline builder, display rules |
| [design-system.md](architecture/design-system.md) | “Delta Ledger” direction, tokens, contrast, typography, components, wireframes, Bangla copy deck, accessibility |
| [dependency-compatibility.md](architecture/dependency-compatibility.md) | Installed versions, engine/peer constraints, TypeScript 6 config, React Router 8 imports, Tailwind 4, Workbox requirements |
| [implementation-plan.md](architecture/implementation-plan.md) | Original 1–7 January plan and gates (historical; actual delivery 27–30 Dec 2026) |

## Delivery & QA

| Document | What it answers |
|---|---|
| [delivery/test-plan.md](delivery/test-plan.md) | Unit/contract/E2E/accessibility/performance/security test matrices and release criteria |
| [delivery/cap-state-machine-test-spec.md](delivery/cap-state-machine-test-spec.md) | CAP-SM-01…CAP-SM-27 test specification + global invariants (implemented in `capState.test.ts`) |
| [delivery/build-readiness.md](delivery/build-readiness.md) | Pre-build readiness review, P0/P1/P2, Node/deploy readiness |
| [delivery/execution-checklist.md](delivery/execution-checklist.md) | Pre-build and daily build-week checklist |
| [delivery/monetization-proposal.md](delivery/monetization-proposal.md) | Segments, product ladder, cost/licence constraints, pricing hypotheses, 90-day validation |
| [delivery/demo-script.md](delivery/demo-script.md) | Final demo script + narration (see Final delivery artifacts) |
| [delivery/demo-shot-list.md](delivery/demo-shot-list.md) | Final shot list (see Final delivery artifacts) |
| [delivery/FINAL-SUBMISSION-CHECKLIST.md](delivery/FINAL-SUBMISSION-CHECKLIST.md) | Final submission checklist (current) |
| [delivery/shot-list.md](delivery/shot-list.md), [delivery/submission-checklist.md](delivery/submission-checklist.md) | Pre-build planning versions (superseded; kept for history) |

## Pre-build closeout (historical)

- [Pre-Build Final Closeout](PRE-BUILD-FINAL-CLOSEOUT.md) — geography count reconciliation, historical SEC-01 disposition, final CAP state-machine test spec, build readiness.
- [Pre-Build Audit 02](PRE-BUILD-AUDIT-02.md) — research, live tests, security/geography/dependency audits, corrected scoring.
- The pre-build report text was replaced by the post-build [Final Agent Report](FINAL-AGENT-REPORT.md) on 30 Dec 2026; its pre-build findings remain linked above.

## Commands

```powershell
npm install
npm run dev            # http://127.0.0.1:5173 (app + /api/bmd-cap middleware)
npm run build          # typecheck + production build (PWA)
npm run preview        # http://127.0.0.1:4173 (production build + /api/bmd-cap middleware)
npm run typecheck; npm run lint; npm run format:check
npx vitest run; npx vitest run --coverage
npx playwright test    # 26 E2E/PWA/axe tests; auto-starts preview
node scripts/check-geography.mjs
node scripts/qa-smoke.mjs http://127.0.0.1:4173 docs/qa/screenshots
node scripts/record-demo.mjs http://127.0.0.1:4173
node scripts/probe-sources.mjs; node scripts/probe-flood.mjs
python scripts/prepare-geography.py   # regenerate COD-AB assets (cached/downloads source zip + xlsx)
node scripts/check-docs.mjs; node scripts/check-consistency.mjs
gitleaks dir . --config .gitleaks.toml --redact; gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact
```
