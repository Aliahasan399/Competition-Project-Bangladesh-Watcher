# Bangladesh Watcher — Final Release Readiness

**Date:** 2 January 2027 (Asia/Dhaka) · **Branch:** `main` · **Mode:** release-quality pass only — no new features, no scope expansion
**Live application:** https://bangladesh-watcher.vercel.app
**Competition:** BanglayAI BUILD EVENT #1 (2027) — Problem 01 · submission deadline 7 January 2027, 11:59 PM Asia/Dhaka

---

## 1. Verdict

**The application is production-live, verified and competition-ready from a technical standpoint.** Every release gate that can be executed by the agent has passed. Competition submission remains an **owner-only** action: the demo must be watched/listened to by a human (playback is **unverified**), uploaded to an accepted host, and the form submitted. Nothing in this report changes that.

| Gate | Status |
|---|---|
| Build / typecheck / lint / format | ✅ Pass |
| Unit & contract tests | ✅ 163/163 (15 files) |
| E2E / PWA / axe (local) | ✅ 26/26 |
| Geography / docs / consistency checks | ✅ 43/43 · pass · 158/158 |
| Git history secret scan | ✅ Clean (19 commits) |
| CI on `main` | ✅ Green (runs 52976307139, 53210012224) |
| Production deployment | ✅ Live, aliased, re-verified 2 Jan 2027 |
| PWA / offline behaviour | ✅ Verified (shell loads, `/api/` never cached, CAP shown unverified offline) |
| Demo — silent master | ✅ Unchanged, ffprobe-verified |
| Demo — Bangla voice/narrated MP4 | ⚠️ Generated and technically validated; **playback NOT verified by a human** |
| Repository | ✅ Public (owner action, not agent-changed) |
| Competition form / video upload | ❌ Owner-only, not done |

---

## 2. Work completed in this pass

1. **Freshness UI review (Phase 1)** — audited every freshness/stale/offline/cached/failed state against `src/lib/freshness.ts`, `src/components/ui.tsx`, page usage and the production DOM. One narrow, meaningful improvement was made (§3). No behavioural state machines were changed.
2. **Deployment-configuration fix** — `vercel.json` now sends `Cache-Control: no-cache` for the **active** worker path `/service-worker.js`; previously only `/sw.js` (which serves the SPA HTML) carried the rule. Committed in `3226a07`.
3. **Regression (Phase 2)** — typecheck, lint, format, 163 unit tests, production build, 26 Playwright tests, geography/docs/consistency checks, security scans — all pass (§5).
4. **Production redeployment and re-verification** — because application code and config changed, production was redeployed (`dpl_HhUqqMLApcZGt1DcQWhBnBa3AbeS`) and the full live verifier re-run against the alias (§6).
5. **Demo review (Phase 3)** — structural and signal-level review of the narration, narrated MP4, subtitles and sync; the silent master was confirmed byte-identical (§7).
6. **Documentation (Phase 4/5)** — README and `docs/README.md` refreshed to current truth (repository public, 2 Jan 2027 status, voice/demo owner status); `FINAL-RELEASE-READINESS.md` created (this file); stale status text in historical documents was marked superseded with banners, not rewritten (§8).

---

## 3. Freshness UI — what it now says and why

### 3.1 The three distinct times shown to the user

| Concept | Label (Bangla) | Source field | Meaning |
|---|---|---|---|
| **Collection time** | `শেষ সংগ্রহ:` (source footer) / `সর্বশেষ সফল সংগ্রহ` (CAP) | `meta.fetchedAt` / `response.fetchedAt` | When the browser/server actually retrieved the data |
| **Source data time** | `সূত্রের সময়:` (footer) · `মডেল সময়` (air) · `সময়:` (weather) · `ফিডের শেষ হালনাগাদ` (CAP RSS `lastBuildDate`) | `meta.sourceUpdatedAt` | Provider-supplied model/feed/bulletin time |
| **Check-time freshness pill** | `শেষ চেক: হালনাগাদ` / `শেষ চেক: কিছুটা পুরোনো` / `শেষ চেক: পুরোনো` | computed from `fetchedAt` + online status | How long ago the app last successfully **checked** the source |

Event-level timestamps (USGS `event.time` — earthquake origin time; CAP `sentAt`/`effectiveAt`/`expiresAt`) are shown separately and are **never** conflated with feed-generation or fetch time.

### 3.2 Change made in `3226a07`

- `FreshnessPill` previously rendered only `হালনাগাদ / কিছুটা পুরোনো / পুরোনো`, which read like a claim about the source data itself. It now renders **`শেষ চেক:
<label>`** (prefix defined once as `FRESHNESS_PILL_PREFIX` in `src/components/ui.tsx`, exported as `freshnessPillText()` and covered in `src/lib/freshness.test.ts`).
- The source footer previously read `সংগ্রহ:`; it now reads **`শেষ সংগ্রহ:`**, matching the CAP wording and removing ambiguity with `সূত্রের সময়:`.

**Why:** the pill measures check time, not source observation time. Making the label say exactly that prevents a user from reading "হালনাগাদ" as "a fresh observation/model run just happened", which would be false for CAMS (twice-daily runs) and for an unchanging CAP RSS.

### 3.3 Honest unknown / unavailable behaviour (unchanged, verified)

- No trustworthy source timestamp ⇒ the UI shows the honest minimal state (no fabricated time). Weather/air are labelled model-derived (`পূর্বাভাস` / `মডেলভিত্তিক`); CAMS is shown as a ~45 km modeled grid, not a local monitor.
- USGS `metadata.generated` (feed generation) is never presented as an earthquake occurrence time; event origin time is shown per event.
- Offline ⇒ the pill forces `অফলাইন`, cards show snapshot fallback with the **original** `fetchedAt`, and CAP can never appear confirmed-active while offline (snapshots are re-evaluated against the clock and feed status).
- Provider failure with no snapshot ⇒ explicit unavailable state with retry/official-source links — never "0 active" or a fabricated all-clear.
- Stale (`কিছুটা পুরোনো` / `পুরোনো`) cards get stale styling and the fallback notice.

### 3.4 Known semantic boundary (documented, not hidden)

The pill intentionally uses **fetch age**, not source observation age; a model value whose `current.time` is hours old can still show `শেষ চেক: হালনাগাদ` if the browser just fetched it. This is documented in [LIVE-DATA-REFRESH-AUDIT.md](LIVE-DATA-REFRESH-AUDIT.md) (§5.2) and mitigated by always showing `সূত্রের সময়:` / feed build time next to it. USGS/CAP/air/weather cadence vs provider update cadence is tabulated in that audit (§6.1).

---

## 4. Stale, offline, cached and failed states — inspection summary

| State | Behaviour (verified in source, tests and production) |
|---|---|
| Fresh | Pill `শেষ চেক: হালনাগাদ` (weather ≤ 20 min, air ≤ 30 min, USGS ≤ 6 min, CAP ≤ 6 min of fetch) |
| Aging | Pill `শেষ চেক: কিছুটা পুরোনো` (weather ≤ 60, air ≤ 120, USGS/CAP ≤ 20 min) |
| Stale | Pill `শেষ চেক: পুরোনো`; `card-stale` styling; fallback notices |
| Offline | Pill `অফলাইন` forced regardless of age; offline banner; precached shell loads; provider APIs + CAP are network-only; `/api/` never in Cache Storage |
| Cached (browser HTTP) | USGS `max-age=60` reused on refresh within 60 s (observed `fromDiskCache: true`); still labelled with real collection time |
| Cached (Vercel edge) | `/api/bmd-cap` observed `x-vercel-cache: HIT/STALE` with identical origin `fetchedAt` across 3-min polls; service worker `NetworkOnly`; no Cache Storage entry; source `s-maxage=300, stale-while-revalidate=600`, production edge normalises the header |
| Snapshot fallback | localStorage `bw.snapshots.v1`, ≤ 150 000 chars, latest 5 per provider (+ `cap:global`), original `fetchedAt` retained; settings "clear data" purges snapshots + caches |
| Failed (no snapshot) | `StatePanel` unavailable copy + retry + official-source links; CAP shows unavailable, never a zero state |
| CAP confirmed-active | Only with live feed (≤ 6 min) + `actual`/`public` + `alert`/`update` + valid window + resolved references; otherwise downgraded to `যাচাইকৃত নয়`; polygons only for confirmed-active alerts. **Unchanged in this pass.** |

Provider request intervals while mounted/visible: weather 10 min, air 20 min, USGS 6 min (both feeds), CAP 3 min (global app-shell poll); staleTime 8/15/4/2 min; `refetchIntervalInBackground` not enabled; `refetchOnWindowFocus`/`refetchOnReconnect` true (stale-gated). Full evidence: [LIVE-DATA-REFRESH-AUDIT.md](LIVE-DATA-REFRESH-AUDIT.md) §2–§7.

---

## 5. Test and verification results

| Check | Result |
|---|---|
| `npm run typecheck` | ✅ Pass, 0 errors |
| `npm run lint` | ✅ Pass, 0 errors / 0 warnings |
| `npm run format:check` | ✅ Pass |
| `npx vitest run` | ✅ **163/163 passed**, 15 files (CAP-SM-01…CAP-SM-27, real captured feed fixture, 250-iteration invariant checks, freshness pill tests) |
| `npx vitest run --coverage` | 88.86% statements · 84.13% branches · 86.98% functions · 93.09% lines |
| `npm run build` | ✅ Pass — 48 precache entries (2,621.56 KiB); entry JS ≈ 192 KB gzip; lazy map ≈ 208 KB; lazy charts ≈ 125 KB; `service-worker.js` generated |
| `npx playwright test` | ✅ **26/26 passed** (15 app flows, 1 PWA/manifest/offline, 10 axe WCAG 2.2 A/AA) — results: `docs/qa/playwright-results.json` |
| `node scripts/check-geography.mjs` | ✅ 43/43 |
| `node scripts/check-docs.mjs` | ✅ Pass |
| `node scripts/check-consistency.mjs` | ✅ 158/158 |
| `gitleaks git . --log-opts="--all"` | ✅ Clean across 19 commits (re-checked 2 Jan 2027) |
| `gitleaks dir .` | 2 known matches — both untracked, git-ignored local env files (`.env.local`, `.vercel/.env.production.local`); never staged or committed; expected and previously documented |
| Working tree before the final docs commit | Only tracked docs/QA-evidence modifications + the new readiness/audit documents; no application source changes beyond `3226a07` |

**CAP safety behaviour is unchanged.** No source under `src/features/alerts/`, `server/`, or `api/` was modified in this pass. CAP state machine is covered by unit tests (CAP-SM-01…27, fixture + randomized invariants) and E2E fixture tests (confirmed-active count/card/polygon rendering; stale ⇒ unverified ⇒ no count/polygons; 502-no-snapshot ⇒ unavailable), all passing.

---

## 6. Production status (re-verified after the 2 Jan 2027 redeploy)

- **Deployment:** `dpl_HhUqqMLApcZGt1DcQWhBnBa3AbeS` (`bangladesh-watcher-1q88sa3r0-mlr-hatori.vercel.app`), aliased to **https://bangladesh-watcher.vercel.app**; project `mlr-hatori/bangladesh-watcher`. CI for the release fix: run [53210012224](https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher/actions/runs/53210012224) ✅.
- **Verifier:** `node scripts/verify-production.mjs` at **2027-01-01T22:40:17Z** (2 Jan 2027, 04:40 Asia/Dhaka) — evidence: `docs/qa/screenshots-live/live-report.json` (+ per-route PNGs).
- **Routes:** 10/10 HTTP 200 (9 routes + unknown route → Bangla 404), correct H1, `lang="bn"`, no horizontal overflow, 0 console errors, 0 page errors, 0 failed requests.
- **Providers:** `/api/bmd-cap` 200 (GET; POST → 405 `Allow: GET`, `no-store`); Open-Meteo weather 200; Open-Meteo air 200; USGS FDSN 200; USGS weekly feed 200.
- **Freshness labels live in production DOM:** `শেষ চেক: হালনাগাদ` and `শেষ সংগ্রহ:` present (asserted via provider footers in `live-report.json`).
- **PWA:** manifest 200 (`standalone`), all icons 200; service worker `/service-worker.js` **activated and controlling the page**; precache 44 entries; `/api/` **absent** from Cache Storage; **`/service-worker.js` now served with `Cache-Control: no-cache`** (previously `max-age=0, must-revalidate`; `/sw.js` retains `no-cache`).
- **Offline reload:** app shell loads, offline notice shown, CAP never rendered as confirmed-active.
- **Security headers:** CSP (`default-src 'self'`, connect-src limited to the three API hosts, `frame-ancestors 'none'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), payment=(), usb=(), geolocation=(self)`.
- **Not run / not claimed:** Lighthouse; screen-reader pass; real-device pass; live confirmed-active BMD CAP event (upstream feed has been empty of temporally-active alerts; confirmed-active rendering is verified with fixtures).

---

## 7. Demo review status

**The original demo was not modified, and the voice-over was not regenerated.**

| Item | Status |
|---|---|
| Silent master `docs/delivery/demo/bangladesh-watcher-demo.mp4` | ✅ Unchanged — sha256 `a2aa7a07e55d4e0a90291d88e52ad506b97aeceb711a2add626ee22345de3a42` (5 909 231 bytes), H.264 1280×720, 30 fps, 55.07 s, silent |
| Bangla voice master `docs/delivery/demo/voice/bangladesh-watcher-voiceover-bn.wav` | sha256 `9552eab415da50dc87bf9cc8ce0fa1a20de9af925fd2900e62d35ce993ae3263` — 24 kHz mono PCM24, 55.0667 s, −16.64 LUFS, −1.27 dBTP, 0 clipped samples |
| MP3 review copy | sha256 `dc8503c557fbd066ca21252a6f987837b46e54cbd521d5275d15a8d966c26da0` |
| Narrated MP4 `docs/delivery/demo/bangladesh-watcher-demo-bn-voice.mp4` | H.264 (stream-copied from master) 1280×720 30 fps + AAC-LC 48 kHz stereo, language tag `ben`, embedded `mov_text` Bangla subtitles (`ben`), 55.0667 s, 0 black frames, `+faststart`; sha256 `10f61b439a382c38ab20d41d93d7e8534b29da16c5dbfa6c014032a647039267` |
| Bangla subtitles `docs/delivery/DEMO-SUBTITLES-BN.srt` | ✅ Validated — 15 cues, monotonic, within 0–55.0 s |
| Audio/video sync | ✅ Signal-level only: max cue drift **0.51 s** (row 8's source window is 0.84 s too short; wording deliberately unchanged; reported, not hidden); silence pattern matches the voice report’s intended schedule; duration equals video length exactly |
| ASR cross-check | ⚠️ Whisper large-v3 char similarity 0.58 — Bengali ASR is unreliable; diagnostic, not a gate |
| **Playback / listening** | ❌ **NOT PERFORMED. Nobody has watched or listened to the narration or the narrated MP4.** Signal metrics, ffprobe and alignment are all that was executed. The owner must watch/listen before publishing. |
| Upload | ❌ Not done (owner-only) |
| Voice files in repo | ❌ Not committed — `docs/delivery/VOICE-GENERATION-FINAL-REPORT.md`, the narrated MP4 and `docs/delivery/demo/voice/` remain untracked pending owner approval (they are not part of this commit) |

**Audio language:** Bangla (`ben`), generated with `ai4bharat/IndicF5` (MIT) on Kaggle T4 from a synthetic reference voice; no real person’s voice is cloned; no words were added/removed; three pronunciation-only normalisations (`৪৮`→`আটচল্লিশ`, `CAMS`→`ক্যামস`, `FFWC`→`এফএফডব্লিউসি`).

---

## 8. Documentation and git state

**Updated to current truth in this pass** (historical documents were bannered, not rewritten):

- `README.md` — status date 2 Jan 2027; repository **public**; release-fix row in the status table; deployment section records `3226a07` and its deployment id; verification section adds the 2 Jan re-verification; CI no longer listed as "not yet executed"; demo section records the generated narration with **playback unverified**; owner actions rewritten (deploy/publish removed as completed); `.env` findings (now 19 commits) refreshed; doc links added.
- `docs/README.md` — status line and index updated (readiness report + refresh audit + screenshots-live refresh date + narrated-MP4 note).
- `docs/delivery/LIVE-DATA-REFRESH-AUDIT.md` — 2 Jan addendum noting the two fixed observations; body preserved as the 1 Jan record.
- Historical banners added (not rewritten): `docs/FINAL-AGENT-REPORT.md`, `docs/delivery/FINAL-PUBLICATION-AUDIT.md`, `docs/delivery/FINAL-SUBMISSION-CHECKLIST.md`, `docs/delivery/COMPETITION-SUBMISSION-PACKAGE.md`.
- QA evidence refreshed (`docs/qa/playwright-results.json`, `docs/qa/screenshots-live/*`) and committed with this report.
- **Not committed:** generated voice/narrated-media artifacts and their report — awaiting owner approval.

**Synchronization:** `main` was clean and synchronized with `origin/main` at `3226a07` before this documentation commit; this commit (readiness report + doc refresh + QA evidence) is pushed to `origin/main`, after which CI runs. Canonical application/config change for this pass: **`3226a07`** (`fix(release): clarify check-time freshness and worker cache header`).

**Security/privacy posture:** no secrets in tracked files or reachable history (gitleaks clean, 19 commits); `.env*` ignored except `.env.example`; no accounts/analytics; attribution and licences documented; no licence file chosen yet (owner decision); author name/email in public commit metadata (normal git metadata; owner decision documented in the publication audit).

---

## 9. Remaining owner-only actions

1. **Listen to/watch the demo before publishing** — `docs/delivery/demo/voice/bangladesh-watcher-voiceover-bn.wav`, the narrated MP4, or the silent master. Decide: (a) accept the 0.51 s segment-8 drift or shorten row 8; (b) `এফএফডব্লিউসি` pronunciation; (c) whether to commit the voice files (~5 MB WAV + ~1.3 MB MP3).
2. **Upload the chosen MP4** to an organiser-accepted host with public/logged-out access; add the URL to the submission form and README. Include TTS disclosure (“বাংলা ভয়েস: TTS”) if the narrated version is used. No uploaded URL exists at the time of this report.
3. **Submit the competition form** before **7 January 2027, 11:59 PM Asia/Dhaka** with repository URL + live URL + demo URL; keep the confirmation.
4. **Telegram poll / community voting** — 0 until genuinely earned; never to be simulated.
5. **Decide on the code licence** (e.g., MIT) — repository is public.
6. Optional: request Hugging Face access for Indic-Speak / Indic Parler-TTS (both 403 for the current token; prepared audition notebook can then re-run).
7. Optional: send the drafted FFWC access-request email (not sent); add river data only after written approval.
8. Optional: decide whether the public commit-author email is acceptable, and whether to add a Lighthouse/screen-reader/real-device pass.

---

## 10. What is not claimed

Real-time push warnings; official warning authority status; live confirmed-active BMD CAP alert observation; local station weather/AQI readings; river-level data; Lighthouse score; screen-reader or physical-device testing; 100% provider availability; hidden-tab polling pause as a runtime-observed production fact (source-verified only); demo naturalness/acceptability (no human listening pass).

---

## 11. Final competition readiness verdict

**Bangladesh Watcher is built, deployed, publicly accessible, security-scanned, documented and verified to the limit of what can be verified without a human in the loop.** The competition submission is **blocked only on owner actions**: watch/listen to the demo, upload it, and submit the form before 7 January 2027, 11:59 PM Asia/Dhaka. Everything else on the readiness checklist is green.
