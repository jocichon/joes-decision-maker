# ADR 0002: Use Google Places for Dinner Dice

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Dinner Dice needs the six closest restaurants that are **open now**. The app is a static site on GitHub Pages with no backend, so the lookup must run in the browser. Expected use is a few rolls a day, roughly 100–300 lookups a month.

## Options

### Option A: Google Places API (New), through the Maps JavaScript API

- **Fit:** it has strong US hours data, so "open now" filtering is reliable.
- **Static-site support:** yes. The key is restricted to the GitHub Pages address and to the Maps JavaScript and Places APIs.
- **Cost:** asking for opening hours bills each lookup at the Enterprise tier, which is free for 1,000 lookups a month and $35 per 1,000 after that. Without hours, lookups are Pro tier: 5,000 free a month, then $32 per 1,000.
- **Requirements:** a Google Cloud billing account with a card on file. Results must show the Google logo, and place data can't be stored past the session.

### Option B: Foursquare Places API

- **Fit:** good coverage, but opening hours may be a Premium field. That needs checking.
- **Static-site support:** unclear. Its current Service Keys are bearer tokens sent in a request header, which is the pattern for server-side use. Whether a key can be safely locked to a website needs checking.
- **Cost:** 10,000 free calls a month on Pro endpoints, then $15 per 1,000, falling with volume.
- **Requirements:** a Foursquare developer account.

### Cost comparison

| Lookups per month | Google (with hours) | Foursquare (Pro) |
|---|---|---|
| 300 (expected) | $0 | $0 |
| 1,000 | $0 | $0 |
| 5,000 (shared widely or abused) | ~$140 | $0 |

## Decision

Use **Option A, Google Places**. It is the only option confirmed to work safely from a static site, and its hours data is the most reliable. At expected use, both options cost $0.

## Risks and mitigations

| Risk | Mitigation |
|---|---|
| The key is visible in the page source | Restrict it to the site's address and to the two APIs it needs. Referrer checks can be faked outside a browser, so also set a daily quota cap, which turns abuse into an outage instead of a bill. |
| Usage runs past the free tier | Set a daily quota cap (for example, 50 requests) and a $1 budget alert. |
| Google changes its pricing | Keep all lookups in one small module, so Foursquare can replace Google later. |
| The user's location goes to Google on every roll | Ask for location only when Dinner Dice opens, and never store it (see ADR 0004). |

## Open question

Can Text Search with an `openNow` filter find open places without requesting hours data? If so, lookups stay on the Pro tier, with 5,000 free a month.

## References

- Pricing: https://developers.google.com/maps/billing-and-pricing/pricing
- Fields and their tiers: https://developers.google.com/maps/documentation/places/web-service/data-fields
- Policies (attribution, caching): https://developers.google.com/maps/documentation/places/web-service/policies
- Restricting a browser key: https://developers.google.com/maps/documentation/javascript/get-api-key
- Foursquare pricing: https://foursquare.com/pricing/
- Foursquare authentication: https://docs.foursquare.com/fsq-developers-users/reference/authentication
