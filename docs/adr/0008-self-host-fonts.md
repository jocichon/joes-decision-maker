# ADR 0008: Host the fonts with the app

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

The app uses two fonts: Zilla Slab for headings and die faces, and Inter for everything else. Both are free and open-source (SIL Open Font License), so they can be served from Google Fonts or from the app itself.

## Options

### Option A: Load from Google Fonts

- **Pros:** one `<link>` tag; nothing to add to the repo.
- **Cons:** every page load sends the user's IP address to Google, even on the wheel screen, which otherwise contacts no one; text falls back to system fonts without a connection; one more outside dependency.

### Option B: Host the font files in the repo

- **Pros:** no third-party request on page load; the wheel works fully offline once cached; fonts can't change or disappear from under us.
- **Cons:** about 4 `.woff2` files to add, roughly 100–200 KB in total; updates are manual.

## Decision

Use **Option B, host the fonts with the app**.

- Add only the weights we use: Inter 400 and 700, Zilla Slab 700, and Inter 800 if the title keeps it.
- Use only the Latin character subset.
- Declare them with `@font-face` and `font-display: swap`, so text shows immediately in a system font, then swaps.
- Keep each font's license file in `fonts/`, as the Open Font License requires.

## Consequences

- The wheel screen makes no third-party requests at all. Google is contacted only when Dinner Dice is used (ADR 0004).
- ADR 0004's "Who receives data" table drops the Google Fonts row.
