# Demo Shot List — Bangladesh Watcher (60 seconds)

> **Superseded for delivery (30 Dec 2026):** this pre-build planning shot list is kept for history. The final recorded demo and its scene-by-scene shot list are in [demo-shot-list.md](demo-shot-list.md) and [demo/bangladesh-watcher-demo.mp4](demo/bangladesh-watcher-demo.mp4).

**Companion:** [demo-script.md](demo-script.md) · **Capture spec:** 1920×1080, 30/60 fps, clean browser profile, light theme unless noted, timezone Asia/Dhaka, locale bn-BD.  
**Source of truth:** the running release-candidate or production app. Every shot below is a real capture.

## 1. Shot table

| # | Time | Route / screen | Setup before recording | Actions / cursor path | On-screen text overlay | Fallback if data is different |
|---|---|---|---|---|---|---|
| S1 | 0.0–7.0 s | Title card over live map backdrop | `/` loaded, Dhaka selected, map centered on Bangladesh, no dialogs open. Capture a clean 4 s hold of the dashboard map or use a still frame from the real app, slowly zooming 104% → 100%. | No cursor. Add 1 s fade from `#F4EFE3`. | Wordmark: **বাংলাদেশ ওয়াচার** / BANGLADESH WATCHER. Tagline: **এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।** Small line: “তথ্য পর্যবেক্ষণ প্ল্যাটফর্ম — সরকারি সতর্কতা কর্তৃপক্ষ নয়।” | Still frame from the real app; no generated UI. |
| S2 | 7.0–11.5 s | `/` Overview — top half | Dhaka selected, light theme, top of page, weather/air/alerts loaded. Wait for skeletons to resolve. | Cursor enters from right, hovers location switcher for 0.6 s (no click), glides to SituationStrip, pauses, then moves toward WeatherHero. | Lower-third: “এক নজরে আপনার জেলার সব জরুরি তথ্য” / “Your district at a glance”. | If a provider is down, re-record later; do not show error in hero shot unless outage persists. |
| S3 | 11.5–17.0 s | `/` Overview — hazard cards | Same page, scroll down ~250 px smoothly so WeatherHero, AirQualityCard, AlertsCard are in frame. | Cursor circles/points near the WeatherHero source footer (kind + source time), then hovers AirQualityCard AQI band, then AlertsCard. | Optional callout near footer: “সূত্র • ধরন • সময়” / “Source • Type • Time”. | If confirmed active CAP exists (fresh feed), AlertsCard shows the scoped count; otherwise it shows the scoped “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি” state + nationwide caveat + recent expired bulletins. Either is valid; never show a green all-clear. |
| S4 | 17.0–21.5 s | `/map` | Selected district Dhaka; regional earthquakes layer on; CAP layer on only if confirmed active alerts exist while feed is live. Map fits Bangladesh. | Pause 0.5 s on full map. Cursor clicks Rangpur district (or Sylhet if Rangpur label is obscured); page updates selection; cursor rests near district label. | Top-left caption: “জেলা বেছে নিন — বাকি সব তথ্য বদলে যায়” / “Pick a district — everything follows”. | If CAP has no confirmed active layer, the layer panel shows a disabled row with “CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই (BMD CAP)” + scope caveat; do not force it on. Polygons appear only for confirmed active items while feed is live/fresh. |
| S5 | 21.5–25.0 s | `/map` | Rangpur/Sylhet selected; earthquake layer visible. | Cursor opens layer panel (mobile: layer button; desktop: panel already visible), toggles earthquake layer off for 0.5 s, then on. Cursor hovers the nearest regional earthquake marker; tooltip appears. | Small legend stays visible: জেলা / সরকারি সতর্কতা / ভূমিকম্প. | If no regional quake exists, marker absent; skip hover and instead show legend + selected district highlight. Do not use a global unrelated quake as local. |
| S6 | 25.0–29.0 s | `/map` → click district action | Layer panel closed; selected district visible. | Cursor returns to selected district or clicks “এই জেলার সারসংক্ষেপ” button to show continuity (optional navigation back to `/`). | Caption: “মানচিত্র, জেলা ও বিপদের স্তর একসঙ্গে” / “Districts, hazards and legend together”. | Same as S4. |
| S7 | 29.0–34.0 s | `/weather` | Rangpur or Dhaka selected, weather loaded, top of page. | Scroll to show current panel + 48-hour chart; cursor clicks “তালিকায় দেখুন” and hovers table for 0.8 s, then toggles back or cuts before toggle-back. | Callout: “৪৮ ঘণ্টার পূর্বাভাস — চার্ট বা তালিকা” / “48-hour forecast — chart or table”. | If weather fails, re-record; if chart renders slowly, pause after load before recording. |
| S8 | 34.0–40.0 s | `/flood` | Top of page. | Slow scroll from H1/lead paragraph to three official FFWC link cards and related CAP bulletins; cursor hovers “FFWC অ্যাপ দেখুন” (do not open external tab on camera). | Callout: “নদীর তথ্য সরাসরি নেই — সরকারি FFWC সূত্রে দেখুন” / “No direct river feed, no GloFAS discharge — official FFWC links only”. | Always valid; do not add river readings or GloFAS m³/s charts. If CAP related list is empty, show empty explanation and keep links. |
| S9 | 40.0–44.5 s | `/air-quality` | Top of page, data loaded. | Cursor points at AQI number + “মডেলভিত্তিক” badge; scrolls ~300 px to show pollutant grid and 72-hour model chart with 151 threshold line. | Callout: “CAMS মডেল · স্থানীয় সেন্সর নয়” / “CAMS model · not a local monitor”. | If AQI is Good/Moderate on recording day, that is fine; the model caveat is the point. |
| S10 | 44.5–49.0 s | `/earthquakes` | Regional tab selected, magnitude 2.5, sort latest. | Cursor points at nearest/regional event card: magnitude badge, place, distance, time, USGS link. Hover “USGS-এ দেখুন” without opening. | Callout: “ফিল্টার, দূরত্ব ও মূল USGS সূত্র” / “Filters, distance and the original USGS source”. | If no regional events in window, switch to global tab briefly and show the coverage caveat; do not imply a global quake is local. |
| S11 | 49.0–53.0 s | `/alerts` | Top of page, live timeline loaded, filter “সব”. | Cursor clicks “সরকারি” chip, pauses 0.8 s; clicks “সব” back. Expands first official bulletin “বিস্তারিত পড়ুন” for 1 s to show Bangla primary text, expandable English original + instruction block; collapses. | Callout: “সরকারি • জানানো ঘটনা • মডেল সংকেত — আলাদা করে চিহ্নিত” / “Official, reported and modeled items are clearly separated”. | If CAP is healthy with zero confirmed active, official filter shows recent expired bulletins and scoped latest-five caveat; never a nationwide all-clear. If feed is stale, do not record a stale snapshot as live. |
| S12 | 53.0–56.0 s | `/sources` | Top of page, status table loaded. | Cursor moves down from live status rows to first provider card showing licence/limitation/attribution; hover attribution/licence line. | Callout: “প্রতিটি সূত্রের অবস্থা, লাইসেন্স ও সীমাবদ্ধতা” / “Status, licence and limits for every source”. | FFWC row always shows “সংযুক্ত নয়” with link; keep visible. |
| S13 | 56.0–59.5 s | End card over real Overview screenshot | Static frame from S2 or a real Overview capture at 60% opacity behind paper-colour card. | No cursor. Fade in. | **বাংলাদেশ ওয়াচার** / Bangladesh Watcher. Tagline. `এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ।` Real repo URL + real live URL (only if verified that day). Disclaimer + “Problem 01 — BanglayAI BUILD EVENT #1 (2027)” if appropriate. | If public URL is still pending, show repo URL only and add the live URL after deployment is verified, or omit URL line and state it in narration. Never show a dead link. |

## 2. Capture checklist

- [ ] Latest `main` deployed; live URL returns 200 in a fresh incognito window; `/api/bmd-cap` returns 200 JSON.
- [ ] `node scripts/probe-sources.mjs` run on recording day; capture saved.
- [ ] Browser: 1920×1080, 100% zoom, clean profile, no bookmarks bar, no notifications, no personal tabs; OS notifications muted.
- [ ] App theme light; Dhaka selected for S2/S3; location switch in S4 works; all pages visited once to warm cache, then hard reload before recording each clean take.
- [ ] No browser extension overlays, no "OpenCode" panels, no devtools, no console visible, no autofill popups.
- [ ] Cursor size/highlight readable after 1080p → 720p compression; click highlights enabled if recorder supports.
- [ ] Each shot recorded as a separate clip named `s01_title`, `s02_overview_top`, … with 1 s handles at start/end.
- [ ] Real URLs captured for S13 only after verification; do not add placeholder text in the video.

## 3. Post-production checklist

- [ ] Assemble order S1–S13; total ≤ 60.0 s (ffprobe verify).
- [ ] VO recorded and synced; loudness normalized; music ducked or omitted; no clipping.
- [ ] Subtitles/captions burned in or uploaded; no typos; Bangla conjuncts render correctly in the chosen caption font (use Noto Sans Bengali/Hind Siliguri).
- [ ] Colour/contrast: UI text legible after compression; no crushed dark theme.
- [ ] End card URLs tested by clicking from a second device/incognito.
- [ ] Export H.264/AAC MP4 1920×1080; filename `bangladesh-watcher-demo-60s.mp4`; keep project files out of git unless small and licensed.
- [ ] Upload to organiser-required platform; set access to “anyone with link”; verify logged-out playback and copy final URL.
- [ ] Add final video URL to README, submission checklist, and `docs/FINAL-AGENT-REPORT.md`.
