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
| [technical-risks.md](research/technical-risks.md) | Risk register, provider failure behaviour, security/privacy checklist |
| [ai-research-handoff-prompts.md](research/ai-research-handoff-prompts.md) | Ready prompts for NotebookLM / ChatGPT / Claude / Gemini; none executed or claimed |

## Architecture

| Document | What it answers |
|---|---|
| [system-architecture.md](architecture/system-architecture.md) | Stack, runtime topology, source tree, routes, state, performance, security, ADR summary |
| [data-flow.md](architecture/data-flow.md) | Request paths, location resolution, freshness/caching, timeline assembly, offline state machine, geography pipeline |
| [api-contracts.md](architecture/api-contracts.md) | TypeScript contracts, raw→normalised mappings, proxy spec, CAP rules, timeline builder, display rules |
| [design-system.md](architecture/design-system.md) | "Delta Ledger" visual direction, tokens, contrast, typography, components, page wireframes, Bangla copy deck, accessibility |
| [implementation-plan.md](architecture/implementation-plan.md) | Locked scope, day-by-day 1–7 January plan, gates, commit policy, cut rules, owner actions |

## Delivery

| Document | What it answers |
|---|---|
| [test-plan.md](delivery/test-plan.md) | Unit/contract/E2E/accessibility/performance/security test matrices and release criteria |
| [execution-checklist.md](delivery/execution-checklist.md) | Tickable pre-build and daily build-week checklist |
| [monetization-proposal.md](delivery/monetization-proposal.md) | Segments, product ladder, cost/licence constraints, pricing hypotheses, 90-day validation |
| [demo-script.md](delivery/demo-script.md) | 60-second bilingual narration, data-state contingencies, recording/editing rules |
| [shot-list.md](delivery/shot-list.md) | Scene-by-scene capture plan with actions, overlays and fallbacks |
| [submission-checklist.md](delivery/submission-checklist.md) | Fixed submission fields, release checks, owner actions, final 30-minute verification |

## Current test commands

```powershell
node scripts/probe-sources.mjs   # live provider verification; writes docs/research/evidence/api-probe-latest.json
node scripts/check-docs.mjs      # Markdown links, fences, placeholder/secret checks, evidence JSON
node --check scripts/probe-sources.mjs
node --check scripts/check-docs.mjs
```

Build-week test files (`docs/delivery/test-report.md`, `docs/screenshots/`, Lighthouse reports) will be created when the application exists; they are not claimed now.
