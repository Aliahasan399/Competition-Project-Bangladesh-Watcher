# Competition Submission Package — Bangladesh Watcher

> **Status update (2 January 2027):** the repository is **public**; production re-verified after the `3226a07` redeploy; a Bangla-narrated demo MP4 exists alongside the silent master (playback unverified). See [FINAL-RELEASE-READINESS.md](FINAL-RELEASE-READINESS.md).

**Event:** BanglayAI BUILD EVENT #1 (2027) — Problem 01, Bangladesh Watcher  
**Deadline:** 7 January 2027, 11:59 PM Asia/Dhaka (recommended internal submission: 6:00 PM)  
**Live app:** https://bangladesh-watcher.vercel.app  
**Repository:** https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (**private at package date — owner to publish**)  
**Demo video (silent master, verified):** `docs/delivery/demo/bangladesh-watcher-demo.mp4` — 55.07 s, 1280×720, H.264, 5.9 MB (upload pending owner)  
**Package date:** 31 December 2026 (Asia/Dhaka)

> Nothing in this package claims an owner-only action is done. Repository visibility change, video upload and competition form submission remain with the owner (see section 7).

---

## 1. Ready-to-use project descriptions

### 1.1 Name, tagline, one-liner

- **Project name:** Bangladesh Watcher
- **Tagline (Bangla):** এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।
- **Tagline (English):** One Platform. Every Critical Update.
- **One-line solution (English):** A Bangla-first, district-aware monitoring PWA that brings live weather, modeled air quality, reported earthquakes and official BMD CAP warnings into one dashboard with provenance on every card — and links honestly to official FFWC sources instead of faking river data.
- **One-line (Bangla):** আবহাওয়া, বায়ুর গুণমান, ভূমিকম্প আর সরকারি BMD CAP সতর্কতা—প্রতিটি তথ্যের সূত্র, ধরন ও সময়সহ, এক জায়গায় দেখার বাংলা-প্রথম প্ল্যাটফর্ম।

### 1.2 Short description (≈ 45 words, English)

Bangladesh Watcher is a free, Bangla-first web app that shows one district's situation at a glance: weather, modeled air quality, USGS earthquakes and official BMD CAP warnings — each labelled with its source, data type and timestamp. Where official river data is gated, it links honestly to FFWC instead of inventing numbers.

### 1.3 Medium description (≈ 115 words, English)

Bangladesh Watcher brings scattered hazard information into one calm, district-aware dashboard designed for Bangladeshi residents, field workers and diaspora families. Pick any of Bangladesh's 8 divisions, 64 districts or 507 upazilas/city corporations and the app updates live weather and forecasts from Open-Meteo, modeled air quality from CAMS, reported earthquakes from USGS, and official BMD CAP warnings via a hardened same-origin proxy. A strict safety state machine keeps official alerts separate from forecasts, models and reported events; stale or unverified CAP items never draw map polygons, and zero active alerts in the latest five are never presented as a nationwide all-clear. It installs as a PWA, works offline with clearly stale-marked snapshots, and explains why FFWC river levels and rejected GloFAS discharge are not shown. No accounts, no ads, no API keys.

### 1.4 Bangla descriptions

**সংক্ষিপ্ত (≤ 45 শব্দ):** বাংলাদেশ ওয়াচার একটি বিনামূল্যের বাংলা-প্রথম ওয়েব ও মোবাইল অ্যাপ, যেখানে ঢাকা বা যেকোনো জেলার আবহাওয়া, বাতাসের মান, ভূমিকম্প আর সরকারি BMD সতর্কতা একসঙ্গে দেখা যায়—প্রতিটির সূত্র, ধরন ও সময়সহ।

**মাধ্যম (≈ 100 শব্দ):** বাংলাদেশ ওয়াচার একটি জেলা-কেন্দ্রিক তথ্য প্ল্যাটফর্ম। এখানে ৮ বিভাগ, ৬৪ জেলা ও ৫০৭ উপজেলা/সিটি কর্পোরেশনের যেকোনোটি বেছে নিলে Open-Meteo থেকে আবহাওয়া, CAMS মডেল থেকে বাতাসের মান, USGS থেকে ভূমিকম্প আর সরকারি BMD CAP সতর্কতা একসঙ্গে হালনাগাদ হয়। প্রতিটি কার্ডে সূত্র, তথ্যের ধরন ও সময় লেখা থাকে; মডেলভিত্তিক সংকেত বা পুরোনো সতর্কতাকে কখনো সরকারি সক্রিয় সতর্কতা হিসেবে দেখানো হয় না। নদীর সরকারি তথ্য উন্মুক্ত না থাকায় ভুয়া সংখ্যা না দেখিয়ে FFWC-র সরকারি লিংক দেওয়া হয়। এটি ইনস্টলযোগ্য PWA হিসেবে অফলাইনেও সংরক্ষিত সর্বশেষ তথ্য “পুরোনো” চিহ্নসহ দেখায়।

### 1.5 Tech stack & tags (for forms)

React 19 · TypeScript 6 · Vite 8 · Tailwind CSS 4 · React Router 8 · TanStack Query · Zod · Leaflet · Recharts · vite-plugin-pwa / Workbox · Vercel serverless function · Open-Meteo · CAMS · USGS · BMD CAP · OCHA COD-AB.  
Tags: `civic-tech`, `bangladesh`, `pwa`, `react`, `typescript`, `vite`, `open-data`, `weather`, `air-quality`, `earthquakes`, `cap-alerts`, `leaflet`.

---

## 2. Competition presentation summary

### 2.1 The problem

During a flood, cyclone, heatwave or bad-air day, a Bangladeshi resident may need several government portals and apps — different formats, cadences, languages and interfaces — to answer a simple question: *what is happening in my district right now, and who says so?* Mixing official warnings with forecasts and model estimates damages trust.

### 2.2 The solution (what is actually live)

- **9 Bangla-first routes + 404:** Overview, Map, Alerts & updates, Weather, Air quality, Earthquakes, Flood & river, Sources, Settings.
- **Location-aware:** search any division/district/upazila by Bangla or English name (with legacy aliases), favourite districts, default district, URL-shareable `?loc=` state.
- **Live data, visibly separated:** Open-Meteo weather (forecast/model), Open-Meteo/CAMS air quality (modeled, ~45 km grid), USGS earthquakes (reported events), BMD CAP official warnings via a hardened proxy — every card carries a kind badge, freshness pill and source footer (provider, data kind, source time, fetch time, original link).
- **CAP safety state machine:** confirmed active only when the feed is live + `Actual`/`Public`/`Alert` or `Update` + valid effective/expiry window + not superseded/cancelled/ambiguous + (for `Update`) every reference resolved in-feed. Stale/offline/error items become “যাচাইকৃত নয়” with no count and no polygons. A live feed with zero confirmed items shows the exact scoped latest-five message + nationwide caveat + BMD link — never an all-clear.
- **Map:** tile-free Leaflet map drawn from COD-AB boundaries (8 divisions, 64 districts, 507 admin-3 units; 496 accepted capital points + 83 verified point-on-surface fallbacks), clickable districts, regional earthquake markers, CAP polygons only for confirmed active alerts on a live feed.
- **Honest flood page:** FFWC's API is gated (no private header, no scraping); GloFAS/Open-Meteo river discharge was live-tested and rejected (6/8 wrong/tiny river cells, ≥ 98.7× variation). The page explains this and links to three official FFWC sources; no fabricated river levels.
- **PWA & privacy:** installable, precached shell + lazy chunks, `/api/` never cached; offline shows clearly stale snapshots and unverified CAP state. No accounts, analytics or ads; one serverless function exists only for the CORS-less BMD CAP feed.

### 2.3 Why it stands out

1. **Trust is the feature:** provenance and data-kind separation are on every card, not buried in footnotes.
2. **Safety-first CAP handling:** a tested state machine (CAP-SM-01…27 + randomized invariants) prevents stale, unresolved, duplicate or expired alerts from ever looking confirmed.
3. **Radical honesty about gaps:** no fake river data, no GloFAS chart, explicit scoped wording instead of a green “all clear”.
4. **Real engineering, not a mockup:** 163 unit/contract tests, 26 local Playwright E2E/PWA/axe tests, 43 geography checks, live production verified with 0 console errors, and a real production incident diagnosed and fixed (Node ESM module resolution in the Vercel function).
5. **Made for Bangladesh:** Bangla-first typography/copy, COD-AB geography, BDT-free/no-key design, works on low-bandwidth phones and offline.

### 2.4 60-second walkthrough (matches the demo video)

Dhaka overview (live weather, modeled air, scoped CAP state, map/timeline/flood/quake/source cards) → switch location to Rangpur via search → Rangpur overview refreshes → Alerts timeline & filters → Map layers → Weather 48-hour chart/table + 5-day outlook → Air quality pollutants & 72-hour model chart → Flood honest FFWC page → Sources status/licences → Settings dark theme → dark overview close.

### 2.5 Evidence to cite if judges ask

| Claim | Evidence |
|---|---|
| Live & healthy | https://bangladesh-watcher.vercel.app, `/api/bmd-cap` 200 JSON (4 alert + 1 update, bilingual, warnings `[]`); `docs/qa/screenshots-live/live-report.json` (0 console/page errors) |
| CAP safety | `src/features/alerts/capState.ts` + `capState.test.ts` (CAP-SM-01…27, 250-iteration invariants) |
| Geography | `scripts/check-geography.mjs` 43/43; `docs/research/evidence/geography-reconciliation-latest.json` |
| Production repair | `docs/delivery/PRODUCTION-REPAIR-REPORT.md` (root cause, fix, deployments, live verification) |
| Quality gates | README section 6; `docs/qa/final-verification/`; 163 tests, 88.86% statements / 93.09% lines coverage |
| Security | `docs/delivery/FINAL-PUBLICATION-AUDIT.md` — gitleaks history clean, production deps 0 advisories, no secrets tracked |

### 2.6 Limitations (say them plainly)

Weather/air are modeled (not local station readings); USGS has M2.5+ thresholds; BMD CAP covers only the latest five items and had zero active alerts at recording time; FFWC river data is link-out only; admin-3 Bangla names are not curated; no Lighthouse score or real screen-reader/physical-device test yet; competition participation/voting are not product features.

---

## 3. Submission form — copy-paste fields

| Field | Value to paste |
|---|---|
| Project name | `Bangladesh Watcher` |
| Selected problem | `Problem 01 — Bangladesh Watcher` |
| Tagline | `এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ। / One Platform. Every Critical Update.` |
| One-line solution | `A Bangla-first, district-aware monitoring PWA bringing live weather, modeled air quality, reported earthquakes and official BMD CAP warnings into one provenance-first dashboard — linking honestly to official FFWC sources instead of faking river data.` |
| Short description | Section 1.2 (English) or 1.4 (Bangla) |
| Long description | Section 1.3 (English) or 1.4 (Bangla) + section 2.2 bullets |
| Repository URL | `https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher` — **confirm it is public before submitting** |
| Live app URL | `https://bangladesh-watcher.vercel.app` |
| Demo video URL | **[OWNER TO UPLOAD — paste verified public URL]** (local master: `docs/delivery/demo/bangladesh-watcher-demo.mp4`) |
| Tech stack | `React 19, TypeScript 6, Vite 8, Tailwind CSS 4, TanStack Query, Leaflet, Recharts, vite-plugin-pwa (Workbox), Vercel serverless function; Open-Meteo, CAMS, USGS, BMD CAP, OCHA COD-AB` |
| Team | Individual developer (owner: Ali Ahasan / GitHub `Aliahasan399`) |
| Country / language | Bangladesh · Bangla-first (`bn`) with original English CAP text preserved in `lang="en"` |

---

## 4. Demo video upload kit

### 4.1 Recommended upload title

- **Primary (Bangla):** `বাংলাদেশ ওয়াচার — এক প্ল্যাটফর্মে সব জরুরি হালনাগাদ | Bangladesh Watcher Demo (55s)`
- **Alternative (English):** `Bangladesh Watcher — Live Weather, Air, Earthquakes & Official BMD Warnings in One Bangla-First App (55s demo)`

### 4.2 Recommended description (paste and edit only the links/placeholders you verify)

```text
বাংলাদেশ ওয়াচার — এক প্ল্যাটফর্মে সব জরুরি হালনাগাদ।
BanglayAI BUILD EVENT #1 (2027) · Problem 01 · Bangladesh Watcher

Live app: https://bangladesh-watcher.vercel.app
Source code: https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher

এই ৫৫ সেকেন্ডের ডেমোতে বাস্তব অ্যাপের স্ক্রিন রেকর্ডিং দেখানো হয়েছে (কোনো মকআপ বা বানানো ডেটা নয়):
0:04 — ঢাকার সারসংক্ষেপ: আবহাওয়া, বায়ুর মান, BMD CAP ফিডের সর্বশেষ ৫টির স্কোপসহ অবস্থা, মানচিত্র ও সূত্র
0:09 — এলাকা বদলে রংপুর বাছাই
0:14 — রংপুরের হালনাগাদ আবহাওয়া ও বায়ুর মান
0:19 — সতর্কতা ও হালনাগাদ: সরকারি বার্তা, মেয়াদোত্তীর্ণ বুলেটিন, ভূমিকম্প ও মডেল সংকেত আলাদা
0:24 — মানচিত্র: COD-AB সীমানা, ভূমিকম্প স্তর, নিশ্চিত সক্রিয় সতর্কতা থাকলেই কেবল এলাকা
0:30 — আবহাওয়া: ৪৮ ঘণ্টার পূর্বাভাস (চার্ট/তালিকা) ও ৫ দিনের পূর্বাভাস
0:36 — বায়ুর গুণমান: CAMS মডেলভিত্তিক তথ্য ও ৭২ ঘণ্টার পূর্বাভাস
0:40 — বন্যা ও নদী: FFWC-র সরকারি লিংক; কোনো ভুয়া নদীর সংখ্যা নেই
0:42 — তথ্যসূত্র: সূত্রের অবস্থা, লাইসেন্স ও সীমাবদ্ধতা
0:46 — সেটিংস: গাঢ় থিম ও সংরক্ষিত পছন্দ
0:50 — গাঢ় থিমে সারসংক্ষেপ

What it is: a Bangla-first PWA showing one district's weather (Open-Meteo), modeled air quality (CAMS), reported earthquakes (USGS) and official BMD CAP warnings via a hardened proxy — with source, data type and timestamp on every card. It installs as a PWA, works offline with clearly stale-marked snapshots, and never turns zero active alerts in the CAP feed's latest five into a nationwide all-clear. FFWC river data is not integrated (gated API, no private header used); GloFAS modeled discharge was rejected after reliability checks, so the Flood page links to official FFWC sources instead.

Credits / data sources: Weather data by Open-Meteo.com · Air quality: Open-Meteo + CAMS global atmospheric composition forecasts (ECMWF/Copernicus) · USGS Earthquake Hazards Program · Bangladesh Meteorological Department (BMD) CAP Alerts · Administrative boundaries: OCHA ROAP / Bangladesh Bureau of Statistics (BBS), COD-AB Bangladesh v01, CC BY-IGO (simplified geometry; representative points where needed).

সতর্কতা: বাংলাদেশ ওয়াচার একটি তথ্য পর্যবেক্ষণ প্ল্যাটফর্ম; এটি সরকারি সতর্কতা কর্তৃপক্ষ নয়। জরুরি অবস্থায় সরকারি সূত্র ও ৯৯৯ / ১০৯০ অনুসরণ করুন। ডেমোর সব তথ্য রেকর্ডিংয়ের সময়কার (২৯ ডিসেম্বর ২০২৬); রেকর্ডিংটি ১.১১ গুণ সময়-সংকুচিত ও প্রথম ৩ সেকেন্ডের লোড-ইন বাদ দেওয়া, কোনো তথ্য বদলানো হয়নি।

#Bangladesh #CivicTech #OpenData #PWA #React #OpenMeteo #USGS #BMD #CAPAlerts
```

If a narrated version is uploaded, add: `বাংলা ভয়েস-ওভার: [মানুষের কণ্ঠ / TTS — যেটি সত্যি তাই লিখুন]` and do not claim a human voice if TTS was used.

### 4.3 Recommended tags / category

`Bangladesh`, `Bangladesh Watcher`, `civic tech`, `open data`, `weather`, `air quality`, `earthquake`, `BMD CAP`, `PWA`, `React`, `Open-Meteo`, `USGS`, `hackathon demo`, `BanglayAI`. Category: Science & Technology / Nonprofits & Activism (or the organiser's closest category).

### 4.4 Thumbnail guidance

- **Format:** 1280×720 (16:9), PNG or JPG, keep under ~2 MB; text large enough to read at phone size.
- **Use real app imagery only:** crop from the verified live screenshot [`docs/qa/screenshots-live/live-overview.png`](../qa/screenshots-live/live-overview.png) (Dhaka overview: 21.7 °C, US AQI 188, scoped CAP card, map below) or a frame from the actual demo MP4 — do not use fake alerts, fake active warnings, fake maps or stock AI imagery.
- **Suggested layout:** left 62% = real UI screenshot (no browser chrome); right 38% = warm-paper/teal panel (`#F4EFE3` / `#0B5D52`) with the wordmark **বাংলাদেশ ওয়াচার** in Anek Bangla 700, a short line “আবহাওয়া · বাতাস · ভূমিকম্প · সরকারি সতর্কতা”, and small text “লাইভ ডেমো · ৫৫ সেকেন্ড”. Keep text ≥ 44 px high on the 1280×720 canvas.
- **Do not put** “all clear”, “100% safe”, “real-time river data”, official-seal/flag graphics, or invented numbers on the thumbnail. A real frame with a clear “LIVE DEMO” tag is the most defensible option.
- **Alt text:** `বাংলাদেশ ওয়াচার অ্যাপের ঢাকা জেলার সারসংক্ষেপ — আবহাওয়া, বায়ুর মান, সরকারি সতর্কতা কার্ড ও বাংলাদেশের মানচিত্র` (or English equivalent).

### 4.5 Upload & visibility checklist

- [ ] (Optional) record VO + mux to a **new** file using `DEMO-VOICEOVER-BN.md` (master stays untouched); if subtitles are desired, burn in `DEMO-SUBTITLES-BN.srt` or add as a `bn` subtitle track.
- [ ] Confirm duration ≤ 60 s (`ffprobe`), no blank/skeleton frames, audio/video in sync.
- [ ] Upload to the organiser-accepted platform, set visibility **Public** or **Unlisted with link access** as accepted; never “Private”.
- [ ] Verify playback from a logged-out / incognito browser and on a phone-sized window.
- [ ] Copy the real URL into the submission form and README; do not invent or placeholder a URL in the form.

---

## 5. Final verification snapshot (31 Dec 2026, 17:11 +06:00)

- **Live:** https://bangladesh-watcher.vercel.app → homepage 200, 10/10 routes HTTP 200 with correct H1s, **0 console errors / 0 page errors / 0 failed requests**, PWA + offline verified.
- **API:** `GET /api/bmd-cap` → **200 OK** JSON, 5 alerts (4 alert + 1 update), bilingual, `warnings: []`, no error envelope; `POST` → 405 `Allow: GET, no-store`; edge cache HIT on repeat.
- **Providers:** Open-Meteo weather 200, Open-Meteo/CAMS air 200, USGS FDSN 200, USGS weekly 200.
- **Tests (local):** 163/163 unit/contract tests (15 files), coverage 88.86% stmts / 84.13% branch / 86.98% funcs / 93.09% lines; 26/26 Playwright E2E/PWA/axe (30 Dec run); 43/43 geography checks; typecheck/lint/format/build pass.
- **Security:** gitleaks full history clean (17 commits); production deps 0 vulnerabilities; tracked files contain no secrets; see [FINAL-PUBLICATION-AUDIT.md](FINAL-PUBLICATION-AUDIT.md).

---

## 6. Links to include in the submission

- Live app — https://bangladesh-watcher.vercel.app
- Repository — https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher (public after owner action)
- README — repository root
- Demo video — **[owner uploads; paste verified URL]**
- Repair report — [PRODUCTION-REPAIR-REPORT.md](PRODUCTION-REPAIR-REPORT.md)
- Publication audit — [FINAL-PUBLICATION-AUDIT.md](FINAL-PUBLICATION-AUDIT.md)
- Voice-over script / subtitles — [DEMO-VOICEOVER-BN.md](DEMO-VOICEOVER-BN.md) · [DEMO-SUBTITLES-BN.srt](DEMO-SUBTITLES-BN.srt)

---

## 7. Task split & owner action list

### 7.1 Completed by the agent (verified)

- Security audit (gitleaks history clean; ignored-local-file findings classified; historical SEC-01 URLs rechecked 403; regex/PII/host/debug scans; dependency audit).
- Publication-readiness review of README/docs/screenshots/attribution/limitations; stale status cleanup; new CI workflow file; refreshed production evidence.
- Demo technical audit + SHA-256; natural Bangla VO script (115 words, 11 timed windows); validated Bangla SRT (15 cues, 0–55.0 s); upload title/description/tags/thumbnail guidance.
- Production re-verification (no deployment made); audit report + this submission package; checks run; safe changes committed and pushed (see final response for commit hash).
- **Not done (intentionally):** repository visibility change, history rewrite, video recording/upload, form submission, Telegram poll/community voting.

### 7.2 Requires the repository owner's approval / decision

1. Approve making the repository **public** (and add description/topics/website URL).
2. Decide on the commit-author email already visible in Git history (the owner's personal Gmail in existing commit metadata — P-03 in `FINAL-PUBLICATION-AUDIT.md`); if it must not be public, handle history rewrite separately before publishing (agent did not rewrite history).
3. Optionally add a source-code licence (e.g., MIT) before publication.
4. (Optional) approve dependency updates for the 4 dev-only moderate `npm audit` advisories.

### 7.3 Requires the owner's browser / account interaction (ordered)

| # | Action | Where | Est. time |
|---:|---|---|---:|
| 1 | Flip repository visibility to Public; confirm README images and the new CI workflow (`.github/workflows/ci.yml`) run green | GitHub repo → Settings → General → Danger Zone; Actions tab | 3 min |
| 2 | (Optional) Record Bangla VO from `DEMO-VOICEOVER-BN.md`; mux to a new MP4; optionally burn `DEMO-SUBTITLES-BN.srt`; check ≤ 60 s | Local + ffmpeg (commands in VO doc) | 15–30 min |
| 3 | Upload demo (silent master or narrated variant) with the title/description above; set public/unlisted link access; add thumbnail; verify playback logged out | Organiser-accepted video host | 10 min |
| 4 | Paste live URL, public repo URL, demo URL and description into the competition form; submit before **7 Jan 2027, 11:59 PM Asia/Dhaka** (target 6 PM); keep confirmation | Competition submission form | 5 min |
| 5 | Participate genuinely in the organiser's Telegram poll when it opens; share the live app for genuine community votes | Telegram / community channels | as available |
| 6 | (Optional, post-submission) Send the drafted FFWC access-request email from your account; integrate river data only after written approval | Owner email | — |
