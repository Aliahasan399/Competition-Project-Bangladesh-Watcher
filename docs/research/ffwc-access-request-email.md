# Request for Authorized FFWC API Access

**Status:** Draft prepared during Pre-Build Audit 02 on 25 December 2026. **Not sent.** The project owner must review it, add any preferred sender details, and send it from their own email account.

## 1. What we found before writing

| Question | Finding | Evidence quality |
|---|---|---|
| Is there an official API landing page? | Yes, `https://api.ffwc.gov.bd/?format=api` is described in search indexes as the FFWC API Service, developed by BWDB, covering real-time water levels, flood warnings, short-term forecasts, historical data and station geospatial information. | **Indexed page copy only** (Keenable fetch of `https://api.ffwc.gov.bd/?format=api`, acquired 2026-12-15; retrieved 25 Dec 2026). The live request to the same URL on 25 Dec 2026 returned `200` with body `{}` (2 bytes). |
| Is there public developer documentation? | The indexed landing page lists “Developer Documentation: (Link will be provided upon registration)”. No public endpoint reference, OpenAPI schema or parameter list was found. Standard paths (`/docs/`, `/redoc/`, `/swagger/`, `/openapi.json`, `/api/schema/`) returned 403 on 25 Dec 2026. | Indexed copy + live probes; no authenticated access attempted. |
| How does registration work? | No public registration form or application steps were found. `/register` and `/accounts/register` returned 403 live. The indexed page only says documentation is provided upon registration. Email to the support contact is the practical first step. | Indexed copy + live probes |
| What authentication is required? | Unknown. No public auth documentation was found. The live app API returns 403 without a private internal header used by FFWC's own frontend. We did **not** read, copy or use that header. | Live probes + prior audit observation |
| Official API support contact? | `api.support@bwdb.gov.bd` is listed under “Support & Contact” in the indexed FFWC API landing page. | Indexed page copy; not independently confirmed live because the live page returns `{}`. |
| Other official FFWC contacts? | General FFWC email: `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`, `ffwc05@yahoo.com`; telephone `+88-02-2222-30070`, `+88-02-2222-30071`; address Pani Bhaban, Level 2, Block G, Office 214, Panthapath/72 Green Road, Dhaka-1205. These appear on the live legacy contact page (`http://old.ffwc.gov.bd/index.php/contact`, HTTP only) and public FFWC PDFs. | Live legacy contact page + public PDFs |
| Publicly available alternatives? | (1) FFWC public web app (`https://ffwc.gov.bd/app`) and mobile apps; (2) static public bulletin PDFs such as `https://api.ffwc.gov.bd/assets/uploads/ffc5.pdf`; (3) legacy portal `http://old.ffwc.gov.bd/` (HTTP only, beta, manually refreshed; showed station readings recorded 20 Dec 2026 when accessed 25 Dec 2026); (4) phone/email updates from FFWC. | Live checks |
| May we automate the alternatives? | No open licence or API terms were found for the legacy HTML portal, and it is HTTP-only. We will treat it as link-out/reference only. Static PDFs are public bulletins, not a structured live feed. | Research decision |

**Decision:** FFWC stays **not integrated** in the MVP. We will not bypass authentication, scrape the gated app endpoints, or copy internal headers. The request below asks for documented authorised access. Until a written answer arrives, the Flood & River page remains an honest source/explanation page with official links.

## 2. Email draft

**To:** `api.support@bwdb.gov.bd`  
**Cc:** `ffwcbwdb@gmail.com`, `ffwc@bwdb.gov.bd`  
**Subject:** Request for authorized API access and developer documentation — Bangladesh Watcher flood-monitoring project

Dear FFWC API Support Team,

I am Ali Ahasan, an individual developer building **Bangladesh Watcher**, a non-commercial, Bangla-first public-information dashboard for Bangladesh. The project is being prepared for the BanglayAI BUILD EVENT #1 (2027), Problem 01 — Bangladesh Watcher, and will remain a public-interest prototype. The repository is https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher.

Our goal is to show people clear, location-aware information about weather, air quality, earthquakes and official warnings, and to direct them to the responsible authority for river and flood status. The Flood Forecasting & Warning Centre is the authoritative source for river levels and flood forecasts, so we would like to request authorised access to your API rather than relying on the public web app.

We found the FFWC API landing page (https://api.ffwc.gov.bd/?format=api), which says developer documentation is provided upon registration, but we could not find a public registration form or documentation. I would be grateful if you could help with the following:

1. **Registration / access:** What is the official process to apply for API access as an individual developer or research project? Which form, documents or approvals are required?
2. **Developer documentation:** Please share the API documentation (endpoints, request/response formats, station identifiers and example responses) once registration is available.
3. **Authentication and security:** What authentication method is required, and what are the rules for storing and using any credentials?
4. **Permitted data:** We are interested in station metadata (name, river, district/upazila, coordinates), observed water level, danger level, warning status and any available 1-day, 3-day and 5-day forecasts, with timestamps and units.
5. **Terms of use:** May the data be displayed in a free public-interest dashboard with clear “Source: FFWC/BWDB” attribution and links to your official pages? Please let us know any restrictions on caching, rate limits, redistribution, commercial use or derived displays.
6. **Update cadence and operational details:** How often are observations and forecasts updated, and how should we handle station downtime, missing data or revised bulletins?
7. **Contact and support:** Is there a preferred technical contact or support channel for integration questions?

To be clear about how we would use the data:

- We will use only documented, authorised endpoints.
- We will not scrape the FFWC web app, bypass authentication, or reuse any internal headers or keys from the client application.
- We will show FFWC values with their original units and timestamps, and we will not convert modelled discharge or other sources into official water-level or danger-level claims.
- We will label FFWC outputs as official FFWC/BWDB data and link users to the original FFWC source.
- Emergency information in the prototype will remain free to the public, with no advertising or paywall.

If API access is not available to individual developers at this time, guidance on any permitted public data format (for example an RSS feed, GeoJSON endpoint or downloadable bulletin) would be very helpful.

Thank you for your time and for the work FFWC and BWDB do for flood preparedness in Bangladesh. I look forward to your guidance.

Kind regards,

Ali Ahasan  
Individual Developer, Bangladesh Watcher  
Project repository: https://github.com/Aliahasan399/Competition-Project-Bangladesh-Watcher

## 3. Owner checklist before sending

- [ ] Confirm the owner is happy to use their name and email account for this request.
- [ ] Send from the owner's email to `api.support@bwdb.gov.bd`; keep `ffwcbwdb@gmail.com` and `ffwc@bwdb.gov.bd` in cc if appropriate.
- [ ] Do not attach identity documents or personal information unless FFWC requests them.
- [ ] Log the date sent and any reply in this file or in the project notes.
- [ ] If access is granted with credentials, keep keys in the host's server-side environment variables only; never commit them.
- [ ] Only after written terms + technical docs are received: update the data-source audit, contract and implementation plan, then add a river module behind the provider interface.
