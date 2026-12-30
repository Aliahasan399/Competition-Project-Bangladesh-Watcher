# Final Demo Script — Bangladesh Watcher

**Recorded file:** [demo/bangladesh-watcher-demo.mp4](demo/bangladesh-watcher-demo.mp4) — H.264, yuv420p, 1280×720, 30 fps, **55.07 s**, 5.9 MB, silent (no audio track). Contact sheet: [demo-contact-sheet.png](../../docs/qa/screenshots/demo-contact-sheet.png).  
**Footage:** real production build of Bangladesh Watcher with **live APIs** (Open-Meteo, Open-Meteo/CAMS, USGS, BMD CAP through the same-origin proxy); no mocked data, no composited UI, no fake alerts. Recorded 29 Dec 2026 (Asia/Dhaka) by `scripts/record-demo.mjs`.  
**Edit disclosure:** the raw Playwright capture (WebM) was uniformly time-compressed ×1.11 (`setpts=0.9*PTS`) and the first **3.0 s of initial page-load skeleton** was trimmed; no content cuts, no inserted frames, no altered numbers. All data on screen is real live data from capture time.  
**Purpose of this file:** (1) document exactly what the recorded footage shows; (2) provide a ready Bangla voice-over + English subtitle script aligned to the recording for the owner to add before upload; (3) list fallback states if re-recorded on a day when data differs.

> Every claim below matches a feature visible in the recording. Do not add claims of live river data, FFWC integration, official-authority status or “AI”. The BMD CAP state shown is the real scoped state on recording day: **zero active items among the feed's latest five**.

---

## 1. Timed narration aligned to the final 55.07 s MP4

The recording is silent. To add narration, record the Bangla VO and mux it (`ffmpeg -i demo.mp4 -i vo.wav -c:v copy -c:a aac -shortest out.mp4`) and/or burn in English subtitles. Read each segment at natural pace inside its window.

| Time | What is on screen | Bangla voice-over | English subtitle |
|---|---|---|---|
| **0.0–8.5 s** | Overview for **ঢাকা** (light): loaded situation strip, weather hero (live temperature, condition, triad, 24-hour spark), air card with US AQI + six-band scale, BMD CAP card with the scoped latest-five message. Scrolls to map preview with a real USGS marker, timeline, flood card (“নদীর পানির স্তর এখন এখানে নেই”), earthquake card and source-status list; returns to top. | শুরু হচ্ছে ঢাকা জেলা দিয়ে। সারসংক্ষেপে আবহাওয়া, বাতাসের মান আর সরকারি সতর্কতা—প্রতিটির পাশে সূত্র, ধরন আর সময়। মানচিত্রে জেলা সীমানা ও সাম্প্রতিক ভূমিকম্প; নদীর তথ্য উন্মুক্ত না থাকায় ভুয়া সংখ্যা না দেখিয়ে সরকারি FFWC সূত্র দেখাই। | Starting with Dhaka: today's summary of weather, air quality and official alerts — each with its source, data type and time. The map shows district boundaries and recent earthquakes; because river data is not open, we link to official FFWC instead of inventing numbers. |
| **8.5–13.5 s** | Opens **এলাকা বদলান**; search shows “Rangpur” typed; district result **রংপুর জেলা** is selected. | এলাকা বদলান—জেলা বেছে নিলেই পুরো ড্যাশবোর্ড বদলে যায়। | Change location — pick a district and the whole dashboard follows. |
| **13.5–18.5 s** | Overview now for **রংপুর** with updated live weather & air cards; toast “এলাকা বদলানো হয়েছে”. | যেমন রংপুর—আবহাওয়া ও বাতাসের মান সঙ্গে সঙ্গে হালনাগাদ। | Here, Rangpur — weather and air quality update immediately. |
| **18.5–24.0 s** | **সতর্কতা ও হালনাগাদ**: summary counts, CAP feed notice, category chips (সরকারি selected, then সব), range (২৪ ঘণ্টা, then সব), timeline cards. | সব হালনাগাদ এক টাইমলাইনে—সরকারি সতর্কতা, মেয়াদোত্তীর্ণ বুলেটিন, জানানো ভূমিকম্প আর মডেলভিত্তিক বায়ু সংকেত আলাদা চিহ্নিত। | Every update in one timeline — official alerts, expired bulletins, reported quakes and model air signals clearly separated. |
| **24.0–30.0 s** | **মানচিত্র**: vector Bangladesh map fitted, Rangpur selected, earthquake circles; earthquake layer toggled off and on; scrolls to the accessible warning/earthquake lists. | মানচিত্রের স্তর চালু-বন্ধ করা যায়। শুধু লাইভ ফিডে নিশ্চিত সক্রিয় BMD সতর্কতা থাকলে তার এলাকা আঁকা হয়; পুরোনো বা যাচাইকৃত নয় বলে কিছু আঁকা হয় না। | Map layers toggle. Only confirmed active BMD warnings on a live feed draw areas; stale or unverified items never do. |
| **30.0–36.0 s** | **আবহাওয়া — রংপুর**: model conditions, triad, 48-hour chart → **তালিকায় দেখুন** table → **চার্টে দেখুন**; five-day outlook and provenance/limitations. | আবহাওয়ার পেজে ৪৮ ঘণ্টার পূর্বাভাস চার্টে বা তালিকায়, সঙ্গে পাঁচ দিনের পূর্বাভাস; সব মডেলভিত্তিক, স্টেশনের সরাসরি পাঠ নয়। | A 48-hour forecast as chart or table plus five-day outlook — modeled, not a station reading. |
| **36.0–39.5 s** | **বায়ুর গুণমান — রংপুর**: US AQI hero, “মডেলভিত্তিক” badge, CAMS ~45 km note, six pollutants, 72-hour chart and US EPA table. | বাতাসের মান CAMS মডেলের প্রায় ৪৫ কিমি গ্রিড থেকে—স্থানীয় মনিটর নয়, তাও স্পষ্ট লেখা। | Air quality comes from the CAMS model's ~45 km grid — clearly labelled modeled, not a local monitor. |
| **39.5–42.0 s** | **বন্যা ও নদী**: related official BMD CAP weather bulletins labelled as not river data; honest FFWC explanation and official links. | বন্যার পেজে সরকারি FFWC সূত্র; GloFAS-এর মডেল প্রবাহ যাচাইয়ে ব্যর্থ হওয়ায় বাদ। | The flood page links to official FFWC; GloFAS modeled discharge was rejected after reliability checks. |
| **42.0–46.0 s** | **তথ্যসূত্র ও স্বচ্ছতা**: live status table (Open-Meteo, CAMS, USGS, BMD CAP, FFWC not connected), provider cards, attribution/licence register. | সূত্র পেজে প্রতিটি সোর্সের অবস্থা, লাইসেন্স ও সীমাবদ্ধতা খোলাখুলি দেখা যায়। | The sources page openly shows each provider's status, licence and limitations. |
| **46.0–50.0 s** | **সেটিংস**: theme options; chooses **গাঢ়**; theme switches to dark; toast “থিম সংরক্ষিত হয়েছে”. | থিম থেকে শুরু করে সব পছন্দ ব্রাউজারে সংরক্ষিত থাকে। | Theme and other preferences are saved in the browser. |
| **50.0–55.07 s** | Overview in **dark mode** for Rangpur: scrolled map/timeline area, then hero cards; ends on the dark overview. | বাংলাদেশ ওয়াচার—এক প্ল্যাটফর্মে সব জরুরি হালনাগাদ। | Bangladesh Watcher — every critical update, one platform. |

**Word counts:** Bangla VO ≈ 150 words (≈ 2.8 words/s over 55 s; slightly brisk — trim the third sentence of the 0–8.5 s row first if needed). English subtitle ≈ 115 words (≈ 2.1 words/s), comfortable.

---

## 2. What the recording deliberately shows (and never shows)

| Shown | Why it matters |
|---|---|
| `পূর্বাভাস`, `মডেলভিত্তিক`, `জানানো ঘটনা`, `সরকারি সতর্কতা` badges plus a source footer on every card | Official ≠ forecast ≠ modeled ≠ reported is the product's core promise |
| “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি … পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন।” | Honest scope of the real 5-item CAP feed; never a green all-clear or “সারাদেশে কোনো সতর্কতা নেই” |
| “নদীর পানির স্তর এখন এখানে নেই” + FFWC links | No fabricated river data, no GloFAS discharge |
| Derived air-quality signal labelled “সরকারি সতর্কতা নয়” | A model signal is not promoted to an official warning |
| USGS events labelled “জানানো ঘটনা” with “সরকারি সতর্কতা নয়” | Reported events are not official Bangladesh warnings |
| Dark-mode toggle and persisted preferences | Theme parity is real, not a mockup |
| No active CAP polygons drawn on the map in this recording | The real feed had zero temporally active alerts; confirmed-active polygon rendering is verified by controlled E2E fixtures instead (never faked in the demo) |

---

## 3. Re-recording and finishing instructions

1. **Re-record (optional, needs a running app):**
   ```powershell
   npm run build
   npm run preview -- --host 127.0.0.1 --port 4173   # terminal 1 (serves /api/bmd-cap too)
   node scripts/record-demo.mjs http://127.0.0.1:4173  # terminal 2 → docs/delivery/demo/*.webm
   ffmpeg -y -i docs/delivery/demo/bangladesh-watcher-demo.webm -ss 3.0 -filter:v "setpts=0.9*PTS" -r 30 -c:v libx264 -preset medium -crf 23 -pix_fmt yuv420p -movflags +faststart -an docs/delivery/demo/bangladesh-watcher-demo.mp4
   ```
   If the final duration exceeds 60 s, reduce the `wait` multiplier in `scripts/record-demo.mjs` (currently `0.5`) rather than compressing further. If recorded after deployment, pass the public URL to the script so it records the live site.
2. **Data-state contingencies on a future recording day:**

| Situation | Show | Do not |
|---|---|---|
| Real BMD CAP has a confirmed active alert | Confirmed count “CAP ফিডের সর্বশেষ ৫টির মধ্যে ১টি নিশ্চিত সক্রিয় সতর্কতা”, alert card, map polygon layer enabled | Inflate severity or call a model signal official |
| Real feed still has zero active | Scoped latest-five copy + caveat + expired bulletins marked মেয়াদোত্তীর্ণ | Say “সব নিরাপদ”, “all clear”, or “সারাদেশে কোনো সতর্কতা নেই” |
| A provider fails during recording | Honest unavailable card with retry + official link | Show a cached snapshot as live or hide the failure |
| No regional earthquake in 30 days | Empty-state copy “এর অর্থ এই নয় যে ভূমিকম্প হয়নি” + global tab available | Zoom an unrelated global quake as if local |
| FFWC still gated | Same honest flood page and links | Add GloFAS or invented river levels |

3. **Voice-over (Bangla VO + English subtitles recommended):** record on a quiet mic or use a natural Bangla TTS voice; avoid a poor robotic voice. If adding music, use only licence-free tracks at −24 to −28 LUFS under speech with no clipping. If a VO is not ready, upload the silent real-footage MP4 with on-screen captions; do not fabricate narration claims.
4. **Burn-in subtitles (optional):** English subtitle column above; 2 lines max, ≥ 28 px at 720p, high contrast, placed away from the bottom nav, map legend and toasts.
5. **Export:** H.264 MP4, yuv420p, 30 fps, 1280×720 (or re-record at 1920×1080), AAC 48 kHz if audio added, duration ≤ 60.0 s (verify with `ffprobe`). Current file: **55.07 s**.
6. **Upload & verify:** upload to an organiser-accepted host with public/logged-out access, check playback on a phone-sized window, then put the real URL in the submission form, README and `docs/FINAL-AGENT-REPORT.md` section I. **No upload URL exists yet.**

---

## 4. Final checks before upload

- [x] Duration ≤ 60.0 s — **55.07 s** (ffprobe: h264, 1280×720, 30 fps, 5.9 MB, no audio).
- [x] Every visible number/state is a real capture (live feed from 29 Dec 2026, Asia/Dhaka).
- [x] No “live flood data”, “FFWC integrated”, “official authority” or “AI-powered” claims.
- [x] No skeleton/loading frames remain (first 3.0 s of page load trimmed).
- [ ] Voice-over / subtitles added (optional owner step).
- [ ] Uploaded publicly and URL verified logged out (owner step; pending).
