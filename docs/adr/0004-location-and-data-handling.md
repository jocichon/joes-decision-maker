# ADR 0004: Location and data handling

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Dinner Dice needs the user's location to find nearby restaurants. That location goes to Google (see ADR 0002). The app is for Joe and his family and extended family, all adults. Google's Maps Platform terms add these requirements:

- Users must be told in advance what data is collected, and location may only be obtained with express, prior, revocable consent (section 4.4(c)(iii)).
- The app's terms must say it uses Google Maps and link to Google's Maps terms and Google's privacy policy (section 3.2.2(a)(i)).
- The app must not be a "website or online service directed to children" under COPPA (section 3.2.1(c)(vi)). See Audience.

## Options

### Option A: Device location, requested on demand

The browser asks for location when Dinner Dice is opened.

- **Pros:** one tap, and accurate results.
- **Cons:** precise location is shared with Google.

### Option B: Typed location only (neighborhood or ZIP code)

The user types where they are, and the device's location is never read.

- **Pros:** shares much less, and needs no permission prompt.
- **Cons:** slower, and results are less accurate.

## Decision

Use **Option A, with Option B as the fallback** if the user declines or location is unavailable.

### When to ask

- Ask only when the user opens Dinner Dice. Never ask on page load, and never on the wheel screen.
- Show a one-line explanation before the browser's prompt: "Dinner Dice uses your location to find nearby restaurants. It's sent to Google and never saved."
- Read the location once per roll. Never track it continuously (`watchPosition`).
- Ask for low accuracy, and round coordinates to 3 decimal places (about 100 m) before sending them. That's precise enough to rank restaurants and shares less.

### What is never stored

- Location or coordinates, in any form.
- Restaurant results beyond the current session, which Google's terms also forbid.
- No analytics, no cookies, no accounts, and no logs of rolls.

### What is stored

- The wheel's options and the Dinner Dice price and rating choices, in the browser's local storage on the user's own device only.

### Who receives data

| Recipient | What | When |
|---|---|---|
| Google (Places) | Rounded location and IP address | Each Dinner Dice roll |
| GitHub Pages | IP address, in server logs | Every page load |

Fonts are hosted with the app (ADR 0008), so loading the page contacts no third party.

### Disclosure

Add a short "Privacy & terms" page, linked from the footer. It says what's in this ADR in plain words and links to Google's Maps terms and Google's privacy policy.

## Audience

The app is for adults: Joe (27) and his family. It is a general-audience tool, not directed to children, so Google's COPPA restriction doesn't apply. Keep it that way: no child-targeted content or branding. If that ever changes, revisit this ADR before adding child-focused features.

## References

- Google Maps Platform Terms of Service: https://cloud.google.com/maps-platform/terms
- MDN, Geolocation API: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation_API
