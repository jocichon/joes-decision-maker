# ADR 0001: Static site on GitHub Pages, with no build step and no framework

- **Status:** Accepted
- **Date:** 2026-12-19
- **Deciders:** jocichon

## Context

Joe's Decision Maker is a small, mobile-first app with two screens: the wheel and Dinner Dice. It's for family use, built by one person, and every change is read, edited and pasted locally before it goes into a PR. The code should be easy to review line by line and cheap to host.

## Options

### Option A: Plain HTML, CSS and JavaScript on GitHub Pages

The files in the repo are the files that get served.

- **Pros:** nothing to install or build; every line in a PR is exactly what runs; free hosting with HTTPS, which location access requires; easy for anyone to read later.
- **Cons:** no components, so shared UI is handled by hand; no automatic optimisation; adding a third screen or a lot of shared state will take more discipline.

### Option B: A framework with a build step (for example, Vite with React), deployed by GitHub Actions

- **Pros:** components, a dev server with live reload, a larger ecosystem.
- **Cons:** dependencies to install and keep updated; the deployed code differs from what's reviewed; a CI pipeline to maintain; more code to review for a two-screen app.

## Decision

Use **Option A**: plain HTML, CSS and JavaScript, served from the `main` branch by GitHub Pages.

## Consequences

- No `package.json`, no bundler, no `node_modules`.
- The only outside code is the Google Maps JavaScript API, loaded at runtime for Dinner Dice (ADR 0002). Fonts are hosted with the app (ADR 0008).
- JavaScript is organised as plain ES modules (`<script type="module">`), one file per concern, for example `wheel.js`, `dice.js` and `places.js`.
- To run it locally, serve the folder, for example with `python3 -m http.server`. Opening `index.html` directly from disk won't work once ES modules or location access are used.
- The site is served from `https://jocichon.github.io/joes-decision-maker/`. That address is what the API key is restricted to (ADR 0003).

## When to revisit

- The app grows past a few screens, or shared state becomes hard to follow.
- A dependency is needed that can't be loaded as a plain script or module.
- A server-side piece is added, such as the proxy described in ADR 0003.

## References

- GitHub Pages documentation: https://docs.github.com/en/pages
- MDN, JavaScript modules: https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
