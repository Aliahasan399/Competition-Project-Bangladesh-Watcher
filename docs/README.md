# Documentation Index

**Project:** Bangladesh Watcher — BanglayAI BUILD EVENT #1 (2027), Problem 01  
**Pre-build snapshot:** 25 December 2026 (Asia/Dhaka)  
**Build window:** 1–7 January 2027

Start with the root [README](../README.md) for the project overview and current status. The [Final pre-build agent report](FINAL-AGENT-REPORT.md) gives the full evidence-based status, test results, risks and next actions.

## Research

| Document | What it answers |
|---|---|
| [problem-research.md](research/problem-research.md) | Why the product should exist, who needs it, priority hazards, MVP boundary, cited evidence |
| [competitor-analysis.md](research/competitor-analysis.md) | Nine competitors/adjacent products, capability comparison, gaps and differentiation |
| [data-source-audit.md](research/data-source-audit.md) | Provider-by-provider endpoints, cadence, auth, CORS, rate limits, licences, live tests, decisions |
| [api-test-results.md](research/api-test-results.md) | What the 25 December live probe actually returned, field by field |
| [api-probe-latest.json](research/evidence/api-probe-latest.json) | Machine-readable evidence from `scripts/probe-sources.mjs` |
| [technical-risks.md](research/technical-risks.md) | Risk register (incl. GloFAS, CAP state/expiry, geography crosswalk, dependency and secret-leak risks), provider failure behaviour, security/privacy checklist |
| [ffwc-access-request-email.md](research/ffwc-access-request-email.md) | FFWC authorised-access research findings + professional draft email (not sent) |
| [flood-api-probe-latest.json](research/evidence/flood-api-probe-latest.json) | GloFAS/Open-Meteo Flood API live evidence (rejected for MVP) |
| [geography-audit-latest.json](research/evidence/geography-audit-latest.json) | COD-AB vs geoBoundaries counts, capital crosswalk, missing/duplicate units, centroid failure checks |
| [ai-research-handoff-prompts.md](research/ai-research-handoff-prompts.md) | Ready prompts for NotebookLM / ChatGPT / Claude / Gemini; none executed or claimed |

## Architecture

| Document | What it answers |
|---|---|
| [system-architecture.md](architecture/system-architecture.md) | Stack, runtime topology, source tree, routes, state, performance, security, ADR summary |
| [data-flow.md](architecture/data-flow.md) | Request paths, location resolution, freshness/caching, timeline assembly, offline state machine, geography pipeline |
| [api-contracts.md](architecture/api-contracts.md) | TypeScript contracts, raw→normalised mappings, proxy spec, CAP rules, timeline builder, display rules |
| [design-system.md](architecture/design-system.md) | "Delta Ledger" visual direction, tokens, contrast, typography, components, page wireframes, Bangla copy deck, accessibility |
| [dependency-compatibility.md](architecture/dependency-compatibility.md) | Audit 02 package/engine/peer review, TypeScript 6 config, React Router v8 imports, Tailwind 4 Vite, PWA Workbox requirements |
| [implementation-plan.md](architecture/implementation-plan.md) | Locked scope, day-by-day 1–7 January plan, gates, commit policy, cut rules, owner actions |

## Delivery

| Document | What it answers |
|---|---|
| [test-plan.md](delivery/test-plan.md) | Unit/contract/E2E/accessibility/performance/security test matrices and release criteria |
| [execution-checklist.md](delivery/execution-checklist.md) | Tickable pre-build and daily build-week checklist |
| [monetization-proposal.md](delivery/monetization-proposal.md) | Segments, product ladder, cost/licence constraints, pricing hypotheses, 90-day validation |
| [demo-script.md](delivery/demo-script.md) | 60-second bilingual narration, data-state contingencies, recording/editing rules |
| [shot-list.md](delivery/shot-list.md) | Scene-by-scene capture plan with actions, overlays and fallbacks |
| [cap-state-machine-test-spec.md](delivery/cap-state-machine-test-spec.md) | Final CAP-SM-01…CAP-SM-27 test specification, reference-safety rules, global invariants |
| [build-readiness.md](delivery/build-readiness.md) | Final seven-day confirmation, P0/P1/P2 priorities, Node 24 readiness, deployment access, probe/test commands, emergency fallbacks |
| [submission-checklist.md](delivery/submission-checklist.md) | Fixed submission fields, release checks, owner actions, final 30-minute verification |

## Current test commands

```powershell
node scripts/probe-sources.mjs   # live provider verification; writes docs/research/evidence/api-probe-latest.json
node scripts/probe-flood.mjs     # GloFAS flood API research probe; writes flood-api-probe-latest.json
python scripts/audit-geography.py  # COD-AB geography/crosswalk audit; writes geography-audit-latest.json
python scripts/audit-geography.py --xlsx <cached.xlsx> --zip <cached.zip>  # COD-AB audit
python scripts/reconcile-geography.py --xlsx <cached.xlsx> --zip <cached.zip>  # exact level reconciliation
node scripts/check-docs.mjs      # Markdown links, fences, placeholder/secret checks, evidence JSON
node scripts/check-consistency.mjs  # documented counts/claims vs evidence, banned overclaims
gitleaks dir . --config .gitleaks.toml --redact
gitleaks git . --config .gitleaks.toml --log-opts="--all" --redact
```

## Audit 02 and Final Closeout

- [Pre-Build Final Closeout](PRE-BUILD-FINAL-CLOSEOUT.md) — geography count reconciliation, historical SEC-01 disposition, final CAP state-machine test spec, build readiness, evidence/commits. **Final pre-build document.**
- [Pre-Build Audit 02 report](PRE-BUILD-AUDIT-02.md) — new research, live tests, security/geography/dependency audits, corrected scoring, commits and owner actions.
- [Final pre-build agent report (with Audit 02 updates)](FINAL-AGENT-REPORT.md).
