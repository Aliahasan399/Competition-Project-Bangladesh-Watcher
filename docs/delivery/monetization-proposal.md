# Monetization Research & Proposal

**Prepared:** 25 December 2026  
**Status:** proposal and validation plan, not a launched commercial offer. Prices are hypotheses to test with real buyers. No paid feature exists in the MVP and no advertising is planned.

## 1. Principles

1. **Public safety stays free.** Every verified official alert, hazard overview, map layer and source link is available to everyone without login, ads or subscription. Nothing in the MVP will be paywalled.
2. **Sell workflow, not warnings.** Institutions pay for multi-location workflows, team briefings, exports, integrations and support — not for access to emergency information.
3. **Do not resell raw data.** We redistribute provider data under its licence and terms, with attribution. We do not claim ownership of Open-Meteo, CAMS, USGS, BMD, OCHA or any government data.
4. **Never sound official.** Paid reports and APIs state clearly that they are informational, not official warnings. Customers must keep official channels in their escalation procedures.
5. **Licence compliance comes before revenue.** No commercial launch on Open-Meteo's free API; no resale of BMD CAP, aqi.bd or AWARE content without confirmed terms.

## 2. Who would pay, and for what

| Segment | Trigger / pain | What we could sell | Willingness-to-pay signal (hypothesis) |
|---|---|---|---|
| NGOs, humanitarian agencies, development programmes | Field teams move across districts; staff assemble updates from several portals before convoys or distributions | Team workspace: multi-district watchlist, morning/evening briefing export, shift handover, source log, priority support | Budgets exist for field security and information management tools; value tied to staff time and duty-of-care |
| Logistics, transport, freight, ride-hailing, delivery | Routes and warehouses affected by flooding, heat, air quality, road disruption; operations teams need one screen | Operations dashboard: up to 20 districts, SMS/webhook notifications, CSV/PDF shift report, SLA, onboarding | Highest commercial willingness if it saves route delays or protects drivers; likely per-vehicle/per-site or flat team plan |
| Insurance, microfinance, agri-lending, agri-input | Need local hazard context for field visits, claims triage or crop advisories | Regional risk briefs, historical event exports, custom area watchlists, co-branded reports | Pays for decision support if linked to claims or credit workflows; regulated claims decisions need audit trails |
| Local government, utilities, construction, event organisers | Need an easy common operating picture for staff who are not GIS specialists | Private instance or white-label workspace, custom districts/facilities, training | Procurement cycles may be slow; suitable for pilot after public traction |
| Media, research, think tanks | Need quick, attributable context and source links | Pro reports, data export, citation-ready summaries, API | Smaller budgets; good for credibility and distribution more than revenue |
| Development partners / donors | Fund pilots for last-mile early warning; want measurable uptake | Sponsored public deployments for partner districts, M&E dashboard, co-branded Bangla content | Grant/CSR-funded; requires strong safeguarding, transparency and evaluation design |

### Jobs-to-be-done that justify payment

- “Give my field team one Bangla/English briefing for the five districts we operate in before 8 AM.”
- “Tell our control room when an official BMD warning or a nearby M4.5+ event touches our facilities.”
- “Keep a timestamped source log so we can explain what we knew and when.”
- “Let our staff use a clean dashboard without maintaining scraping scripts or reading five portals.”

## 3. Proposed product ladder

| Tier | Who | What is included | Price hypothesis (validate with buyers) |
|---|---|---|---|
| **Public** | Everyone | All MVP features: 9 pages, selected-location monitoring, official CAP alerts, map, alerts timeline, sources, offline shell | Free, no ads, no login |
| **Team Watch** | NGOs, media, small logistics teams | Up to 5 user seats; 10–20 saved districts; daily briefing export (PDF/CSV); morning/evening digest email; shared watchlists; 1 custom hazard rule from approved set | ৳7,500–15,000 per organisation per month (USD 65–130) |
| **Operations** | Logistics, insurers, utilities, larger NGOs | Up to 25 seats; 50+ districts/facilities; webhook/SMS/email alerts on official CAP and USGS events; CSV/PDF reports; SLA target 99.5%; onboarding; priority support | ৳25,000–60,000 per organisation per month (USD 220–520) |
| **Institution / White-label** | Government partners, utilities, development programmes | Private branded workspace; selected custom layers; SSO if required; training; quarterly review; data-sharing integrations | ৳1.5–5 lakh per year or grant-funded pilot; scoped per project |
| **API access** | Developers, research, platforms | Metered/contracted JSON API for normalised alerts and readings with attribution requirements; rate limits; no raw BMD CAP redisplay without confirmation | Usage tier from ৳15,000/month; enterprise custom |

Pricing logic: anchor against the cost of one field officer's day or one delayed shipment, not against consumer app subscriptions. Annual prepay discount (2 months free) is a hypothesis. All prices exclude VAT/taxes. No plan gates public safety information.

## 4. Cost structure and licence dependencies

| Cost | Nature | MVP impact | Notes before charging money |
|---|---|---|---|
| Open-Meteo commercial API plan | Fixed monthly subscription, tier by monthly calls (API Standard 1M calls, Professional 5M; prices via checkout/quote) | MVP uses free non-commercial tier (10k/day, 5k/hour, 600/min) | **Mandatory before any commercial use, ads or paid tier.** Move to `customer-api.open-meteo.com` with server-side key. Verify current price and terms with Open-Meteo. |
| Hosting + serverless function | Usage-based; free/low tiers on Vercel/Cloudflare | One function `/api/bmd-cap` plus CDN static | Commercial plans need paid host capacity + monitoring; include egress/function invocations. |
| BMD CAP data | Public-domain RSS/CAP feed, no fee observed | Free | No formal API terms; confirm redistribution/API resale with BMD before putting CAP data in a paid API. Always attribute and link original. |
| USGS earthquakes | Public domain, no fee | Free | Attribute USGS; don't imply USGS endorsement. |
| OCHA COD-AB | CC BY-IGO, no fee | Free | Attribution required; derived simplified geometry must note modification. |
| BMD USF / FFWC / DDM AWARE / aqi.bd / DoE | No open commercial licence verified | Not integrated | Would need written permission or licence before commercial use. |
| Monitoring, error tracking, uptime | Recurring SaaS or self-hosted | Not in MVP | Needed before selling an SLA. |
| Support, sales, content translation | People/time | Solo founder initially | Biggest hidden cost; templates and self-serve onboarding reduce it. |
| Legal review (terms, privacy, disclaimers) | One-off/recurring | Not in MVP | Needed for institutional contracts; keep claims modest. |
| Insurance / liability | Possibly required by enterprise customers | Not in MVP | Position as informational; contracts should cap liability and require customers to keep official channels. |

**Margin shape:** software gross margin is high if API calls stay below paid tiers and support is templated; institutional white-label work is more services-heavy and should be priced per project. The public non-commercial tier can remain free because its call volume is small and cached; one powered user makes roughly 20–30 API calls/hour at peak, well inside free limits per user, but each browser calls Open-Meteo directly under the user's IP. For a commercial paid tier, direct browser calls to the free endpoint must stop and traffic must move to a server-side key under the commercial plan.

## 5. Illustrative unit economics (hypothetical, not a forecast)

Assumptions for a 12-month post-pilot scenario: 8 Team Watch customers at ৳10,000/month + 3 Operations customers at ৳35,000/month = ৳1,85,000/month revenue. Costs illustrative: Open-Meteo commercial plan (verify exact), hosting/monitoring ~৳8,000–15,000/month, support/tools ~৳15,000/month, content/translation ~৳10,000/month. That leaves a modest positive contribution before founder salary. This shows the model can be viable with a small customer base; it is not evidence of demand.

Break-even intuition: one Operations customer can cover hosting and API infrastructure at MVP scale; the main constraint is founder time for sales and support, so focus on a narrow beachhead (humanitarian field teams + regional logistics operators) instead of many segments at once.

## 6. Go-to-market hypothesis

1. **Beachhead:** 2–3 NGOs or development programmes in Dhaka/Cox's Bazar/Rajshahi with field teams, plus 2 regional logistics operators. Sell a 60-day pilot with a simple success metric (weekly active staff, briefings exported, time saved).
2. **Credibility assets:** open public repo, transparent data-source register, honest FFWC limitation, competition demo, short case study with pilot partner.
3. **Distribution:** LinkedIn/Facebook professional networks, humanitarian information-management communities, university/ICT innovation networks, BanglayAI community, direct outreach with a 60-second demo and one-page institutional brief.
4. **Offer for pilot:** free public core + paid or sponsored Team Watch pilot (৳5,000–10,000/month or grant-covered). No long exclusivity.
5. **Expansion:** API/white-label only after 2 successful pilots and written clarity on data provider commercial terms.

## 7. Validation plan (90 days post-competition)

| Week | Action | Evidence of demand / rejection |
|---|---|---|
| 1–2 | 10 problem interviews (3 NGOs, 3 logistics, 2 local govt, 2 media/research) | Frequency of multi-source checking, current tools, time spent, budget owner |
| 2–3 | Show clickable prototype + pricing card; ask for letter of intent / pilot commitment | Number willing to sign a paid or sponsored pilot; objections |
| 3–4 | Confirm Open-Meteo commercial price, BMD CAP reuse terms in writing, host costs | Signed terms or documented uncertainty; update cost model |
| 4–8 | Run 2 pilots; measure usage, digest exports, alert response | Weekly active seats, briefings sent, retention, qualitative value |
| 8–12 | Convert pilots to paid or sponsored contracts; decide on API/white-label | Actual revenue/LOIs, not surveys. If <2 pilots convert, narrow segment or keep as public-good project funded by grants. |

Key metrics: pilot-to-paid conversion, weekly active organisational seats, briefings/exports per week, alert acknowledgement time, support minutes per customer, API cost per active seat, gross margin.

## 8. Ethical, legal and operational risks

| Risk | Mitigation |
|---|---|
| Users treat paid reports as official warnings | Persistent disclaimer, never call derived signals “official”, terms require customers to keep official channels, no guaranteed safety claims |
| Free API used for a commercial service by accident | Public site remains non-commercial, no ads; commercial features gated behind a separate plan using paid Open-Meteo endpoint; revisit before launch |
| BMD CAP terms unclear for resale | Use CAP in public informational view with attribution; do not resell raw CAP in API tier until confirmed in writing |
| `public domain` RSS label may not equal unrestricted endorsement | Link to BMD, do not use BMD logo as endorsement, confirm before commercial redistribution |
| Low-cost sensor/model data over-interpreted | Never resell modeled AQI as station-grade; carry model notes into exports and APIs |
| Privacy of institutional users | Minimise collected data (email only for digest), no precise personal location tracking, clear privacy notice, deletion on request |
| SLA expectations exceed solo capacity | Sell best-effort first; offer SLA only after monitoring/on-call exists |
| Mission drift toward ads or paywalled safety info | Written product principle: public hazard info always free; revisit only with explicit governance |
| Dependency on one API or founder | Keep adapter boundaries; document provider alternatives; retain open-source repo and data-source register |

## 9. Why this matters for the competition score

The monetisation criterion rewards realistic potential, not a pretend checkout button. This proposal gives judges:

- specific paying segments and the job each hires the product for;
- a product ladder with price hypotheses and the reason buyers might pay;
- awareness of hard cost/licence constraints (especially Open-Meteo's non-commercial free tier);
- an ethical boundary protecting free public safety information;
- a concrete 90-day validation plan with conversion evidence.

No paid feature will be added to the MVP merely to look commercial. The next real step after the competition is customer interviews and two pilots, not building a billing system.
