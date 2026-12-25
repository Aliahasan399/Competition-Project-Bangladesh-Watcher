# Design System — Bangladesh Watcher

**Concept name:** *Delta Ledger* — a calm public-information desk meets a modern map room.  
**Prepared:** 25 December 2026  
**Purpose:** Give the build one coherent visual, interaction and copy language so pages feel authored by the same product, not assembled from a template.

## 1. Direction

### Who it is for

A student in Dhaka checking air before class, a parent in Rangpur checking rain, a diaspora user watching a family district during cyclone season, a field officer scanning several districts before a site visit.

### What it should feel like

- **Trustworthy before dramatic.** Warm paper surfaces, deep river-green ink, measured signal colours. Calm enough to read during a stressful day.
- **Editorial, not "command centre".** Strong typographic hierarchy, a written situation summary, ledger-like provenance lines, one clear hero reading per hazard.
- **Made for Bangladesh.** Bangla typography leads. Units, dates and locations are familiar. Helplines are easy to reach. It works on an ordinary phone connection.
- **Honest by design.** Data-type badges and source lines are visible parts of the visual language, not fine print hidden in a modal.

### Explicitly avoid

- Neon-on-black cyber dashboards, glassmorphism cards, purple/blue gradient hero sections.
- Five identical KPI cards in a row with oversized numbers and no context.
- Decorative charts, fake trend lines, random sparklines, "AI-powered" badges, fake live indicators.
- Huge decorative headings that push the actual situation below the fold.
- Emojis as icons, mixed icon families, pill-shaped everything.
- Red everywhere. Red is reserved for severity/danger; ordinary data uses ink, teal and terracotta.

## 2. Visual identity

### Logo / wordmark

- Text wordmark: **বাংলাদেশ ওয়াচার** set in Anek Bangla 700, with a compact Latinate lockup **BANGLADESH WATCHER** in small caps/uppercase mono below or beside it.
- Mark: a simple 24×24 river-gauge glyph — three horizontal water lines inside a rounded vertical tick, drawn as SVG stroke in brand teal. No flag clip-art, no globe.
- Clear space: at least the height of the wordmark's first letter. Minimum wordmark width: 128 px.
- Favicon/PWA icon: the gauge glyph in warm paper on deep teal (#0B5D52); maskable safe zone respected.

### Colour tokens

Define as CSS custom properties in `src/app/styles.css` under `:root` and `[data-theme="dark"]`. Components use semantic tokens only; no raw hex in component files.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | `#F4EFE3` | `#0B1A18` | App background (warm rice paper / night river) |
| `--color-surface` | `#FBF8F0` | `#112522` | Cards, sheets, top bar |
| `--color-surface-2` | `#ECE5D5` | `#17302C` | Tinted panels, table headers, hover fills |
| `--color-surface-raised` | `#FFFDF7` | `#162E2A` | Popovers, dialogs |
| `--color-ink` | `#102A26` | `#F3EEDF` | Primary text |
| `--color-ink-2` | `#3F524C` | `#C4D1CA` | Secondary text |
| `--color-muted` | `#55675F` | `#96AAA2` | Metadata, helper text |
| `--color-line` | `#D8D0BF` | `#27433D` | Hairline borders, dividers |
| `--color-line-strong` | `#B8AD96` | `#3B5A53` | Input borders, map district strokes |
| `--color-brand` | `#0B5D52` | `#5FD0BC` | Primary actions, links, selected states |
| `--color-brand-hover` | `#084A42` | `#7ADCCB` | Hover |
| `--color-brand-soft` | `#DCEBE6` | `#14332F` | Soft brand background |
| `--color-on-brand` | `#FFFFFF` | `#06201C` | Text on brand fill |
| `--color-accent` | `#C9552A` | `#F08B5B` | Terracotta highlights, temperature line, earthquake markers; non-text fills |
| `--color-accent-text` | `#A8431F` | `#F08B5B` | Small accent text on light surfaces |
| `--color-accent-soft` | `#F3DCCF` | `#3B2A22` | Accent tint backgrounds |
| `--color-danger` | `#A82E24` | `#FF9384` | Severe/extreme warning text, errors, destructive actions |
| `--color-danger-soft` | `#F6E0DB` | `#3D211F` | Danger tint backgrounds |
| `--color-warning` | `#8A5200` | `#F2B95C` | Moderate/unhealthy states, cautions |
| `--color-warning-soft` | `#F7ECD5` | `#3A2F1C` | Warning tint backgrounds |
| `--color-success` | `#1E6B45` | `#74D6A0` | Fresh status, good AQI text |
| `--color-success-soft` | `#DFEEE4` | `#17382A` | Success tint backgrounds |
| `--color-info` | `#1F5C8A` | `#7CB8E8` | Informational badges, links inside prose |
| `--color-info-soft` | `#E0EBF4` | `#1A3042` | Info tint backgrounds |
| `--color-focus` | `#C9552A` | `#F2B95C` | 2 px focus outline with 2 px offset |

**Contrast check (WCAG 2.2, computed 25 Dec 2026):**

| Pair | Light | Dark | Result |
|---|---:|---:|---|
| Ink on bg | 13.25:1 | 15.41:1 | AAA |
| Ink-2 on surface | 7.84:1 | 10.16:1 | AAA |
| Muted on bg | 5.24:1 | 7.29:1 | AA |
| Muted on surface-2 | 4.79:1 | 5.73:1 | AA |
| Brand link on surface | 7.32:1 | 8.57:1 | AAA |
| On-brand text on brand fill | 7.77:1 | 9.13:1 | AAA |
| Accent text on bg / surface-2 | 5.25 / 4.80:1 | 7.27 / 5.72:1 | AA |
| Danger on surface | 6.42:1 | 7.44:1 | AA+ |
| Warning on surface | 6.02:1 | 9.05:1 | AA+ |
| Info on surface | 6.69:1 | 7.53:1 | AA+ |

Rules: never use `--color-accent` for small text on light surfaces (3.8–4.1:1); use `--color-accent-text`. Never put `--color-muted` text on `--color-brand-soft` without re-checking. Soft tints pair with `--color-ink` text and a coloured icon/border, not coloured body text.

### Data-visualisation palette

| Meaning | Light | Dark | Notes |
|---|---|---|---|
| AQI Good (0–50) | `#2E7D4F` | `#74D6A0` | Always paired with label/icon |
| AQI Moderate (51–100) | `#A66A00` | `#F2B95C` | |
| AQI Unhealthy for Sensitive Groups (101–150) | `#C9552A` | `#F08B5B` | |
| AQI Unhealthy (151–200) | `#A82E24` | `#FF9384` | |
| AQI Very Unhealthy (201–300) | `#7A3E8C` | `#C79BE0` | |
| AQI Hazardous (301+) | `#6B1D2A` | `#F08A9A` | |
| CAP Minor | `#3F7A8C` | `#7CB8E8` | On map fill alpha 0.16 |
| CAP Moderate | `#8A5200` | `#F2B95C` | |
| CAP Severe | `#C9552A` | `#F08B5B` | |
| CAP Extreme | `#A82E24` | `#FF9384` | |
| Temperature line | `#C9552A` | `#F08B5B` | 2 px stroke |
| Rain / precipitation | `#2F6FA3` | `#7CB8E8` | Bars 6 px radius top |
| Selected district | `#0B5D52` | `#5FD0BC` | Fill alpha 0.22, 2 px stroke |
| Earthquake marker | `#A8431F` | `#F08B5B` | Fill alpha 0.28, 1.5 px stroke; radius scales with magnitude |

Charts use ink-coloured axes/text, light grid lines (`--color-line` at 60–70% opacity), and direct labels where possible. Never rely on colour alone: include value labels, patterns or table alternatives.

### Typography

| Role | Family | Weights | Notes |
|---|---|---|---|
| Display & headings | **Anek Bangla Variable** | 600, 700 | Self-hosted via `@fontsource-variable/anek-bangla`; supports Bangla + Latin |
| Body (Bangla + Latin) | **Hind Siliguri** | 400, 500, 600 | `@fontsource/hind-siliguri`; generous line-height |
| Data, timestamps, source tags | **IBM Plex Mono** | 400, 500 | `@fontsource/ibm-plex-mono`; tabular numerals |

Three families, woff2 only, `font-display: swap`. Preload only the variable Bangla face and Hind Siliguri 400. Use `unicode-range` files from Fontsource so pages do not download unused weights. Font licence files (SIL OFL 1.1) are retained in the dependency notices.

**Scale (mobile → desktop):**

| Token | Size / line-height | Use |
|---|---|---|
| `text-display` | 32/42 → 40/50 | Page hero titles on detail pages, demo cover |
| `text-h1` | 26/36 → 32/42 | Overview greeting, detail page H1 |
| `text-h2` | 20/30 → 24/34 | Section headings, card titles |
| `text-h3` | 17/28 → 18/28 | Card subheads |
| `text-body-lg` | 17/30 → 18/32 | Situation summary, lead paragraphs |
| `text-body` | 16/28 | Default copy, list items |
| `text-sm` | 14/24 | Secondary labels, table cells, helper text |
| `text-micro` | 12/18 | Badges, source tags, chart ticks (never long body copy) |
| `text-metric-xl` | 40/46 → 52/56 | Primary reading (temperature, AQI) |
| `text-metric` | 28/34 → 32/38 | Secondary readings |

- No negative letter-spacing on Bangla text; keep `letter-spacing: 0` for Bangla and at most `0.01em` on uppercase mono labels.
- `text-wrap: balance` on headings, `text-wrap: pretty` on summaries; no justified text.
- Measurements use **Latin digits and tabular numerals** (IBM Plex Mono or Anek Bangla) so users can compare directly with official bulletins. Dates and times use `Intl.DateTimeFormat('bn-BD', { timeZone: 'Asia/Dhaka' })` → Bangla month names and numerals, e.g. “২৫ ডিসেম্বর ২০২৬, ১১:২৬ (ঢাকা)”.
- English source names and official alert text remain untranslated inside a Bangla frame.

### Spacing, radius, elevation

- Base unit 4 px. Scale: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.
- Card padding: 16 px mobile, 20–24 px ≥ md. Section gap: 24 px mobile, 32 px desktop. Page gutter: 16 px mobile, 24 px tablet, 32 px desktop.
- Radius: `sm 6px` inputs/badges, `md 10px` buttons/small cards, `lg 14px` primary cards/sheets, `pill 999px` only chips/freshness pills.
- Borders do most of the structure: 1 px `--color-line`. Shadow only for raised layers: `0 1px 2px rgb(16 42 38 / 0.06), 0 8px 24px rgb(16 42 38 / 0.08)` (light), stronger dark equivalent using black alpha. No glow.
- Max content width: 1440 px; readable prose columns capped near 70ch (Bangla ~60–65 characters).

### Iconography & motion

- Lucide React only, 1.75 px stroke, sizes 16/20/24. Icons always paired with text for status/navigation except universally understood controls (close, zoom) which keep `aria-label`.
- Motion is functional: 150–200 ms ease-out for hover/focus/press, 240 ms for dialog/sheet, one 300 ms fade-up on initial dashboard cards (stagger max 4 items). Map `flyTo` optional; replaced by instant `fitBounds` when reduced motion is preferred.
- Live/refreshing indicator: small dot that pulses max 2 times after a refresh, never an infinite attention-seeking blink.
- Honour `prefers-reduced-motion: reduce`: no transforms, no stagger, no map fly animations, instant transitions. Also respect the Settings reduce-motion override if stored.

## 3. Layout system

### Breakpoints

| Name | Width | Layout |
|---|---:|---|
| `base` | 360–639 px | 4-column grid, 16 px gutter, top bar + bottom nav |
| `sm` | ≥ 480 px | 4-column grid, 20 px gutter |
| `md` | ≥ 768 px | 8-column grid, 24 px gutter, two-column cards begin |
| `lg` | ≥ 1024 px | 12-column grid, persistent 248 px left sidebar, 24 px gutter |
| `xl` | ≥ 1366 px | 12-column grid, max content 1440 px, 32 px outer margin |
| `2xl` | ≥ 1920 px | Same max width, centred; no stretched lines or giant cards |

### App shell

- **Desktop ≥ 1024 px:** fixed left sidebar (248 px, `--color-surface`, right hairline). Contains wordmark, primary navigation (9 items with icons), “জরুরি নম্বর” block (৯৯৯, ১০৯০), compact source-health indicator, theme toggle. Main column: sticky top bar (64 px) with location switcher, Dhaka date/time, refresh, online/offline status.
- **Mobile/tablet < 1024 px:** sticky top bar with menu button (opens full navigation sheet), wordmark, location switcher, refresh icon. Bottom navigation with 5 items: **সারসংক্ষেপ, মানচিত্র, সতর্কতা, সূত্র, সেটিংস**; hazard detail pages are reached from dashboard cards, alert items and the “সব পাতা” sheet in the top bar. Bottom nav respects `env(safe-area-inset-bottom)` and each target is ≥ 44 px.
- Skip link “মূল বিষয়বস্তুতে যান” is the first focusable element.
- Content region uses the 12/8/4-column grid; cards align to the grid, no absolute-positioned canvases.

## 4. Core components

| Component | Spec | States / rules |
|---|---|---|
| `Button` | Primary (brand fill), Secondary (surface + 1 px border), Ghost, Danger (only destructive). Heights 40 (sm), 44 (md default), 48 (lg). Icon 18 px + 8 px gap. | default, hover, active, focus-visible, disabled, loading (spinner + text remains). Minimum touch target 44×44 for icon-only buttons. |
| `Card` | `surface`, 1 px line, radius 14, padding responsive. Optional header (title + icon + action) and mandatory `SourceFooter` for data cards. | loading skeleton; error; unavailable; stale treatment adds subtle dashed top accent and freshness pill. |
| `KindBadge` | Small outlined chip with icon: সরকারি সতর্কতা (shield), পূর্বাভাস (cloud-sun), মডেলভিত্তিক (grid), জানানো ঘটনা (activity), মডেল সংকেত (waves), পর্যবেক্ষণ (dot). | Never colour-only. Official badge uses `--color-ink` border on `--color-surface-2`, not red by default. |
| `FreshnessPill` | Dot + short label: হালনাগাদ (success), কিছুটা পুরোনো (warning), পুরোনো (accent/danger text), পাওয়া যায়নি (muted), অফলাইন (info). | `title`/tooltip explains age and fetch time. Stale/offline also marked in source footer. |
| `SourceFooter` | Two rows separated by hairline. Row 1: “সূত্র: {provider} · {data kind}”. Row 2: “সূত্রের সময়: {source time} · সংগ্রহ: {fetch time}” + text link “মূল সূত্রে দেখুন ↗”. | Always present on data cards. External link `target="_blank" rel="noopener noreferrer"`. Unknown time → “সময় পাওয়া যায়নি”. |
| `Metric` | Label (`text-sm`, muted) + value (`text-metric` mono) + unit (`text-sm`) + optional context line. | Missing value renders “তথ্য নেই” with muted styling, not 0. |
| `SituationStrip` | Full-width editorial sentence summarising current location state with inline source marks and a timestamp. Background `--color-surface-2`, left 3 px brand bar, `text-body-lg`. | Composed only from loaded/available data; updates when location changes. Never says “সব নিরাপদ”. |
| `LocationSwitcher` | Top-bar button with pin icon, district name (Bangla), chevron; opens `LocationPicker`. Shows “এলাকা বদলান” when no selection. | 44 px height; truncates long names with title; `aria-haspopup="dialog"`. |
| `LocationPicker` | Dialog (desktop 560 px centred; mobile full-height bottom sheet). Search combobox at top; division chips; scrollable district list with Bangla + English name; upazila disclosure under selected district; “আমার অবস্থান ব্যবহার করুন” button with privacy note; favourite star per district. | Instant selection closes dialog and updates URL; Escape closes; focus returns to switcher; search matches English, Bangla, aliases; no results state suggests clearing query. |
| `HazardCard` variants | WeatherHero, AirQualityCard, AlertsCard, FloodSourceCard, EarthquakeCard, TimelinePreview, SourceStatusList. Each has its own composition; share Card + provenance primitives, not a rigid equal-card template. | See page specs. |
| `AlertCard` | Left severity/type bar; badges (item type, category, severity if official); title; plain summary; location chips; time row (issued/expires in Dhaka time); instruction block only for official CAP; source link. Expandable “বিস্তারিত পড়ুন” for long CAP description/instruction. | Active official: solid left bar in severity colour. Upcoming: outlined bar + “শুরু হবে” chip. Expired bulletin: neutral dashed border, muted title, “মেয়াদোত্তীর্ণ” chip. Reported/signal: ink border, kind badge leads. Never use official-severity colour for derived signals. |
| `ChartCard` | Header with title, kind badge and legend; SVG chart fixed height 240–280 px; footer with source + toggle “তালিকায় দেখুন”. | Toggle swaps chart for a scrollable semantic `<table>` with the same data. No chart without a table alternative. |
| `MapCanvas` | Lazy-loaded Leaflet map, fixed height: 320 px preview, 520 px page, `min(70vh, 720px)` desktop. Custom layer panel, legend, zoom/fit buttons 44 px. | Tiles fail → polygons still visible on neutral surface with fallback note. Map focusable; keyboard pan/zoom; list of layers/events rendered below map for screen readers. |
| `StatePanel` | Shared shell for empty, error, offline and unavailable states: icon, short title, one explanatory paragraph, one or two actions. | Never a dead end. Every provider error includes official link + retry where sensible. |
| `Skeleton` | Shape-matched blocks with subtle static tint (no endless shimmer). | Respects reduced motion; disappears as soon as query settles (success or error). |
| Form controls | Label above control, helper text below, error text in danger colour with icon + `aria-describedby`. Native `<dialog>` for modals where possible. | 44 px min height; visible focus; no placeholder-only labels. |

## 5. Page compositions

### 5.1 Overview (`/`)

**Desktop ≥ 1024 px (12 columns):**

```text
┌────────────┬──────────────────────────────────────────────────────────────┐
│ Sidebar    │ TopBar: [ঢাকা ▾]  ২৫ ডিসেম্বর ২০২৬, ১১:২৬   [হালনাগাদ]  [●] │
│ wordmark   ├──────────────────────────────────────────────────────────────┤
│ nav        │ SituationStrip — আজকের সারসংক্ষেপ (২–৩ লাইন)                 │
│ helplines  ├──────────────────────────┬──────────────┬────────────────────┤
│ source     │ WeatherHero  (span 5)    │ Air (span 3) │ Alerts (span 4)    │
│ health     │ temp + condition + 24h   │ AQI + band   │ active count /     │
│ theme      │ rain strip + source      │ + scale bar  │ none + latest CAP  │
│            ├──────────────────────────┴──────────────┼────────────────────┤
│            │ Map preview (span 7, lazy, 320px)        │ Timeline (span 5)  │
│            │ selected district + quakes + CAP polys   │ 4 latest items     │
│            ├──────────────────┬───────────────────────┼────────────────────┤
│            │ Flood & River    │ Earthquakes (span 4)  │ Source status (4)  │
│            │ source panel (4) │ 2 nearest regional    │ 5 provider rows    │
└────────────┴──────────────────┴───────────────────────┴────────────────────┘
```

- First viewport on 1366×768 must show TopBar, SituationStrip, WeatherHero, AirQualityCard and AlertsCard without scrolling.
- WeatherHero is the widest tile: big temperature, weather condition in Bangla, feels-like/humidity/wind triad, 24-hour temperature line + precipitation bars, “পূর্বাভাস” badge, source footer.
- AirQualityCard: large US AQI numeral, coloured band pill + Bangla band label, a compact six-segment scale with marker, PM2.5 as secondary, “মডেলভিত্তিক” badge, source footer.
- AlertsCard: if confirmed active official alerts exist, show the count scoped as “CAP ফিডের সর্বশেষ ৫টির মধ্যে” + most severe title + expiry; if the live feed is healthy with none, show the scoped calm state “BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি” + “পুরো দেশে সতর্কতা নেই এমন নিশ্চয়তা নয়” + BMD CAP page link + last feed check; if aging/stale/offline with temporally active items, show the unverified warning (“যাচাইকৃত নয়”, no polygons); if the feed failed, show the error state + BMD link. Never green “all clear” and never claim there are no warnings nationwide.
- FloodSourceCard: river-gauge glyph, “নদীর পানির স্তর এখন এখানে নেই”, one sentence why, buttons “FFWC অ্যাপ দেখুন” and “কেন?” linking to `/flood`.
- SourceStatusList: provider name, status dot, last success/fetch age, link to `/sources`; includes FFWC as “সংযুক্ত নয়”.
- Hazard visibility from Settings hides the corresponding tile(s) but never removes the route from navigation.

**Mobile (360–639 px) order:** TopBar → SituationStrip → WeatherHero → AirQualityCard → AlertsCard → TimelinePreview (3 items + “সব সতর্কতা”) → Map preview → EarthquakeCard → FloodSourceCard → SourceStatusList → disclaimer + helplines. Bottom nav fixed.

### 5.2 Alert Center (`/alerts`)

- H1 “সতর্কতা ও হালনাগাদ”, subtitle explains three kinds of items in one sentence.
- Summary row: confirmed active official alerts (scoped to the latest-five feed), unverified active (if feed not live, shown separately), recent official bulletins (expired), reported regional earthquakes, model air signals. Small counts with labels, not big KPI cards.
- Sticky filter bar below page header: category chips (সব, সরকারি, আবহাওয়া, ভূমিকম্প, বায়ুর গুণমান, বন্যা ও নদী) with counts; date range segmented control (২৪ ঘণ্টা, ৭ দিন, ৩০ দিন, সব). Chips wrap on mobile, horizontally scroll only if necessary with visible fade.
- Legend row explaining item types and colours; link to `/sources`.
- Timeline grouped by Dhaka date with a left rail and date labels. Each item is an `AlertCard`.
- Flood filter selected: dedicated `StatePanel` — “FFWC-এর নদীর তথ্য এই মুহূর্তে যুক্ত করা যায়নি” + explanation + “FFWC-তে দেখুন” + “সব সতর্কতা দেখুন”.
- Empty range/type with healthy sources: “এই সময়সীমায় কোনো{item type} নেই” + action to widen range.
- URL sync: `?type=official&range=7d`.

### 5.3 Map (`/map`)

- H1 “বাংলাদেশের মানচিত্র”, short instruction “জেলা বেছে নিন, স্তর চালু-বন্ধ করুন, সূত্রের সঙ্গে দেখুন।”
- Full-width map (desktop: left 320 px layer/legend panel + map; mobile: map first at ~60vh, layer button opens bottom sheet with toggles and legend).
- Layers: Districts (always base, selectable), Official warnings (`active_confirmed` only, only while the CAP feed is live/fresh; default on if present), Earthquakes (regional 90 days, default on), Selected location highlight. Upcoming, expired, unverified, superseded and cancelled CAP items never draw map polygons.
- Clicking/tapping a district selects it (updates `?loc=` and shows a small “এই জেলার সারসংক্ষেপ” action linking to `/`); selected marker/label visible.
- Legend always visible on desktop, behind “চিহ্ন” button on mobile. “বাংলাদেশে ফিরুন” reset control. If there are 0 confirmed active CAP alerts: layer row states “CAP ফিডের সর্বশেষ ৫টির মধ্যে সক্রিয় সতর্কতা নেই (BMD CAP)” with toggle disabled + scope caveat; if the feed is not live, row states “CAP ফিড যাচাইকৃত নয় — সতর্কতার এলাকা দেখানো হচ্ছে না”.
- Below map: accessible text list of active warnings/events; map container has `aria-label` and keyboard instructions.

### 5.4 Weather (`/weather`)

- Breadcrumb-like back link + H1 “আবহাওয়া”, location name, “পূর্বাভাস” badge, source time.
- Note banner: “এই তথ্য মডেল পূর্বাভাস; স্থানীয় আবহাওয়া স্টেশনের সরাসরি পাঠ নয়।”
- Current reading panel: temperature, condition, feels-like, humidity, wind (direction + km/h), precipitation, rain, daytime icon. No fake "observed at station".
- Forecast chart card: 48 hours from current hour, temperature line (accent) + precipitation bars/probability; toggle table.
- Five-day outlook: five compact day cards/table rows with condition, max/min, rain probability/sum, wind max.
- Provenance + limitations + link to BMD forecast page.

### 5.5 Flood & River (`/flood`)

- H1 “বন্যা ও নদী”, honest lead: “FFWC-এর নদীর পানির স্তর ও পূর্বাভাস এই অ্যাপে সরাসরি যুক্ত নেই।”
- Explanation of what FFWC/BWDB publishes (river levels, danger levels, 1/3/5-day forecasts, warnings) and what we found (no open structured API; link to official sources).
- Three official link cards: FFWC app/web, public bulletin PDF, legacy portal (labelled legacy, plain HTTP).
- Related section: recent BMD CAP rain/wind bulletins from the live CAP query, labelled as weather bulletins, not river data.
- Emergency helplines block (999, 1090).
- No river cards with numbers, no placeholder gauges, no disabled fake filters.

### 5.6 Air Quality (`/air-quality`)

- H1 “বায়ুর গুণমান”, location, “মডেলভিত্তিক” badge.
- Model note: “CAMS global মডেল · প্রায় ৪৫ কিমি গ্রিড · স্থানীয় মনিটরিং স্টেশনের পাঠ নয়।”
- AQI hero: large number, band label, scale bar with six bands and a marker; short general advice; link to official DoE reports.
- Pollutant grid: PM2.5, PM10, NO₂, SO₂, O₃, CO with units and a one-line “কী?” helper in Bangla.
- 72-hour (available hourly window) forecast chart of US AQI with threshold band at 151 (Unhealthy) and 101 (USG); clearly titled “মডেল পূর্বাভাস”; toggle table.
- Explanation accordion/section: US EPA AQI scale table, why modeled data differs from monitors, local sensor reference aqi.bd, sources and licence.

### 5.7 Earthquakes (`/earthquakes`)

- H1 “ভূমিকম্প”, coverage note: “USGS-এর M2.5+ ফিড ও বাংলাদেশ অঞ্চলের ৯০ দিনের তালিকা; ছোট স্থানীয় কম্পন এই ফিডে নাও থাকতে পারে।”
- Summary: nearest regional event (magnitude, place, local time, distance) and count in last 30 days within 500 km.
- Filter bar: region (বাংলাদেশ ও ৫০০ কিমি / বৈশ্বিক M2.5+ ৭ দিন), minimum magnitude (2.5 / 4.5), sort (latest / nearest) — URL-synced. Global tab shows weekly feed; regional tab shows 90-day bbox feed with distance.
- Event list cards/rows: magnitude badge, place, date/time Dhaka, depth, distance (regional), USGS PAGER level only if present, “USGS-এ দেখুন”. No alarmist colour for distant global events.
- Optional mini map if time allows; primary map lives on `/map`.

### 5.8 Data Sources (`/sources`)

- H1 “তথ্যসূত্র ও স্বচ্ছতা”, short explanation of why provenance matters.
- Live status table at top: provider, integration mode (direct/proxy/link-out/not connected), current session status, last source time, last fetch time. FFWC row shows “সংযুক্ত নয় — সরকারি সূত্রে দেখুন”.
- Provider cards grouped: Live data sources (Open-Meteo weather, Open-Meteo/CAMS air, USGS, BMD CAP); Reference/geography (OCHA COD-AB, geoBoundaries note); Official link-outs (FFWC, DDM AWARE, BMD, DoE); Not integrated (BMD USF, aqi.bd, IQAir/Google Flood Hub notes).
- Each card: what we show, data kind, update cadence, licence/attribution, limitations, official link. No fake last-sync timestamps before data loads.
- Attribution & licence register; app disclaimer; “সর্বশেষ যাচাই: ২৫ ডিসেম্বর ২০২৬” (updated when probe runs).

### 5.9 Settings (`/settings`)

- Sections as cards: Appearance (theme radio group: হালকা / গাঢ় / সিস্টেম; motion respect note), Location (default district picker, favourites list with remove buttons), Dashboard (hazard visibility checkboxes: আবহাওয়া, বায়ুর গুণমান, সরকারি সতর্কতা, ভূমিকম্প, বন্যা/নদী সূত্র), Privacy & storage (explain localStorage, “আমার অবস্থান” behaviour, “স্থানীয় তথ্য মুছুন” destructive button with confirmation dialog), Install app (button appears when `beforeinstallprompt` available; otherwise instructions), About (version, disclaimer, helplines).
- Every control has an immediate visible effect and persists across reloads. Reset does not silently succeed without feedback.

## 6. Bangla-first copy deck

| Context | Copy |
|---|---|
| Tagline | এক প্ল্যাটফর্ম। সব জরুরি হালনাগাদ। |
| Header date | ২৫ ডিসেম্বর ২০২৬, ১১:২৬ (ঢাকা) |
| Situation strip label | আজকের সারসংক্ষেপ |
| Change location | এলাকা বদলান |
| Search placeholder | জেলা বা উপজেলার নাম লিখুন |
| Use my location | আমার অবস্থান ব্যবহার করুন |
| Geolocation note | অবস্থান শুধু নিকটতম জেলা বের করতে এই ব্রাউজারেই ব্যবহৃত হয়; কোথাও সংরক্ষণ করা হয় না। |
| Favourites | প্রিয় এলাকা |
| Empty CAP (healthy, live, zero active among latest 5) | BMD CAP ফিডের সর্বশেষ ৫টি আইটেমের মধ্যে সক্রিয় সতর্কতা পাওয়া যায়নি। এটি পুরো দেশে কোনো সতর্কতা নেই এমন নিশ্চয়তা নয় — BMD CAP-এর পূর্ণ তালিকা দেখুন। সাম্প্রতিক মেয়াদোত্তীর্ণ বুলেটিন নিচে আলাদা করে দেখানো হয়েছে। |
| CAP feed aging/stale/offline | সর্বশেষ সফল যাচাই অনুযায়ী সক্রিয় থাকতে পারে, তবে ফিড এখন যাচাইকৃত নয়। CAP ফিডের সর্বশেষ যাচাই: {সময়}। |
| Feed error (snapshot exists) | BMD CAP সতর্কতা এখন যাচাই করা যাচ্ছে না। সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে; সরাসরি BMD CAP পেজে দেখুন। |
| Feed unavailable (no snapshot) | BMD CAP সতর্কতা এখন পাওয়া যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন। |
| CAP unverified active (stale/offline/error) | সর্বশেষ যাচাই অনুযায়ী সক্রিয় — ফিড এখন যাচাইকৃত নয়; মানচিত্রে এলাকা দেখানো হচ্ছে না। |
| CAP reference-incomplete Update (live feed) | হালনাগাদ বার্তার আগের রেফারেন্স সম্পূর্ণ যাচাই করা যায়নি — এটি নিশ্চিত সক্রিয় সতর্কতা হিসেবে গণনা করা হচ্ছে না; মানচিত্রে এলাকা দেখানো হচ্ছে না। BMD CAP পেজে দেখুন। |
| CAP feed empty (0 RSS items) | BMD CAP ফিড খালি এসেছে — সতর্কতা নেই বলা যাচ্ছে না। সরাসরি BMD CAP পেজে দেখুন। |
| Weather model note | পূর্বাভাস ও বর্তমান মান মডেলভিত্তিক; স্থানীয় স্টেশনের সরাসরি পাঠ নয়। |
| Air model note | CAMS global মডেলের প্রায় ৪৫ কিমি গ্রিড; স্থানীয় মনিটরিং স্টেশনের পাঠ নয়। |
| Air signal | মডেলভিত্তিক বায়ু মান সংকেত — সরকারি সতর্কতা নয়। |
| Flood unavailable | FFWC-এর নদীর পানির স্তর বা বন্যার পূর্বাভাস এই অ্যাপে সরাসরি যুক্ত নেই। মডেলভিত্তিক নদীর প্রবাহ (GloFAS) প্রদর্শিত হয় না। সরকারি FFWC সূত্রে দেখুন। |
| Earthquake empty | এই সময়সীমায় নির্বাচিত শর্তে কোনো ভূমিকম্প পাওয়া যায়নি। এর অর্থ এই নয় যে ভূমিকম্প হয়নি। |
| Offline banner | আপনি অফলাইনে আছেন — সর্বশেষ সংরক্ষিত তথ্য দেখানো হচ্ছে, যা পুরোনো হতে পারে। |
| Stale card | এই তথ্য পুরোনো হতে পারে। সর্বশেষ সংগ্রহ: {সময়}। |
| Retry | আবার চেষ্টা করুন |
| Source link | মূল সূত্রে দেখুন |
| Disclaimer | বাংলাদেশ ওয়াচার একটি তথ্য পর্যবেক্ষণ প্ল্যাটফর্ম; এটি সরকারি সতর্কতা কর্তৃপক্ষ নয়। জরুরি অবস্থায় সরকারি সূত্র ও ৯৯৯ / ১০৯০ অনুসরণ করুন। |
| Saved toast | সেটিংস সংরক্ষিত হয়েছে |
| Reset confirm | স্থানীয় সব পছন্দ ও সংরক্ষিত সর্বশেষ তথ্য মুছে যাবে। চালিয়ে যাবেন? |

Tone rules: calm and specific; no exclamation marks; no fear-based verbs; no promises of safety; no “AI” claims. When data is missing, say what is missing and where to go, not “কিছু সমস্যা হয়েছে” alone.

## 7. Accessibility requirements (WCAG 2.2 AA target)

- One `<h1>` per page; heading levels sequential; landmark elements `header`, `nav`, `main`, `aside`, `footer`.
- Skip link visible on focus. Focus-visible outline meets 3:1 against adjacent colours; never remove outlines without replacement.
- All controls keyboard reachable in logical order; dialogs trap focus, close on Escape, restore focus; mobile navigation sheet behaves the same.
- Touch targets ≥ 44×44 px; bottom nav items 48 px tall; map buttons 44 px.
- Status changes (refresh finished, offline/online, settings saved, location changed) announced through a polite `aria-live` region; errors use `role="alert"`.
- Charts have text summaries and a data-table toggle; maps have a textual list of layers/events and keyboard instructions.
- Colour not sole carrier: freshness has text + dot, alert types have text + icon + border style, AQI bands have labels.
- `prefers-reduced-motion` disables transitions, stagger and map flights.
- Form fields use real `<label>`; errors linked with `aria-describedby` and `aria-invalid`.
- Language attributes: `<html lang="bn">`; English-only blocks (official CAP text) wrapped with `lang="en"`.
- Zoom to 200% must not clip content or force horizontal scrolling at 1280 px (reflow at 320 CSS px equivalent).
- Contrast targets in section 2; axe-core zero serious/critical violations at mobile and desktop.

## 8. Design QA checklist

- [ ] Overview fits weather, air and official-alert cards in the first 1366×768 viewport.
- [ ] Mobile 360 px and 390 px have no horizontal scroll; bottom nav does not cover footer or last card (safe-area padding present).
- [ ] Every data card has `KindBadge` + `SourceFooter`; official vs modeled vs reported is visually unmistakable.
- [ ] Expired bulletins cannot be mistaken for active alerts; zero active CAP is calm, not green “safe”.
- [ ] Any missing/null reading shows “তথ্য নেই” and a source link, never 0 or a blank.
- [ ] Dark mode passes the same contrast and screenshot checks as light mode.
- [ ] Focus order and dialog behaviour tested by keyboard only.
- [ ] Charts readable at 360 px (ticks not overlapping; table alternative works).
- [ ] Map legend readable, layer toggles functional, no layer draws fake data.
- [ ] All Bangla copy reviewed for natural phrasing; no untranslated generic error strings.
- [ ] Reduced-motion pass reveals no transforms, flights or pulsing indicators.
