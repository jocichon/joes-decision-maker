# ADR 0003: Call Google Places from the browser, with no proxy

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Dinner Dice calls Google Places (see ADR 0002). The API key must live either in the page or in a small server-side function. The app is for family and extended family, at most about 100 users.

## Options

### Option A: Browser-only key

The page loads Google's Maps JavaScript API with the key, and the phone calls Google directly.

- **Pros:** no backend; the site stays fully static on GitHub Pages; the least code to review.
- **Cons:** the key is visible in the page source. Its website restriction can be faked outside a browser, so a copied key can spend the quota.

### Option B: Serverless proxy (for example, a Cloudflare Worker)

A function holds the key as a secret. The page calls the function, and the function calls Google.

- **Pros:** the key is never exposed; the function controls which fields are requested; it can rate-limit each visitor.
- **Cons:** a second service and account to run; more code; the function's address is still public, so it still needs rate limits and a quota cap; the user's location passes through our code.

## Decision

Use **Option A, a browser-only key**. At about 100 users, the quota cap gives the same protection as a proxy for far less work.

## Safeguards

1. **Restrict the key to the website:** `https://jocichon.github.io/joes-decision-maker/*` (plus a localhost address for development, if needed).
2. **Restrict the key to two APIs:** Maps JavaScript API and Places API.
3. **Set a daily quota cap at the free-tier level:** 33 requests a day if lookups are billed at the Enterprise tier, or 166 if they're billed at Pro. Abuse then stops Dinner Dice for the day instead of producing a bill.
4. **Set a budget alert at $1.** An alert only sends a notification; the quota cap is what stops spending.
5. **Handle a hit cap gracefully:** show a friendly "The dice are tired, try again tomorrow" message instead of an error.
6. **Use this key only for this app.** Never reuse it elsewhere, and never commit an unrestricted key.

## When to revisit

Move to Option B if any of these happen:

- The quota cap is hit by traffic we don't recognize.
- The app is shared publicly, beyond family.
- We need features that require a secret, such as per-user accounts.

## References

- Restricting a browser key: https://developers.google.com/maps/documentation/javascript/get-api-key
- Google Maps Platform security guidance: https://developers.google.com/maps/api-security-best-practices
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits
